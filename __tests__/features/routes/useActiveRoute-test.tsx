import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { ActiveRouteResponse } from '@/features/routes/types';
import { useActiveRoute } from '@/features/routes/useActiveRoute';
import { ApiError, apiGet } from '@/lib/api';
import { makeRoute, makeStop } from '@test-utils/factories';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());

const mockedGet = jest.mocked(apiGet);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let warnSpy: jest.SpyInstance;

beforeEach(() => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
});

test('starts in the loading state while the route request is pending', async () => {
  mockedGet.mockReturnValue(new Promise(() => {}));

  const { result } = await renderHook(() => useActiveRoute());

  expect(result.current.state).toEqual({ status: 'loading' });
  expect(result.current.isRefreshing).toBe(false);
});

test('loads the driver route on focus and normalizes stop ids', async () => {
  const { stop_id: _unused, ...stopWithoutId } = makeStop({ sequence_order: 2 });
  const response: ActiveRouteResponse = makeRoute({ stops: [] });
  response.stops = [makeStop({ sequence_order: 1 }), { ...stopWithoutId, id: 'stop-from-id' }];
  mockedGet.mockResolvedValue(response);

  const { result } = await renderHook(() => useActiveRoute());

  await waitFor(() => expect(result.current.state.status).toBe('success'));
  expect(mockedGet).toHaveBeenCalledWith('/driver/route');
  expect(result.current.state).toEqual({
    status: 'success',
    route: expect.objectContaining({
      route_id: 'route-1',
      stops: [
        expect.objectContaining({ stop_id: 'stop-1' }),
        expect.objectContaining({ stop_id: 'stop-from-id', job_id: 'job-2' }),
      ],
    }),
  });
});

test('treats a 404 as having no active route', async () => {
  mockedGet.mockRejectedValue(new ApiError(404, 'No active route'));

  const { result } = await renderHook(() => useActiveRoute());

  await waitFor(() => expect(result.current.state).toEqual({ status: 'success', route: null }));
  expect(warnSpy).not.toHaveBeenCalled();
});

test.each([
  ['a 401', () => new ApiError(401, 'Unauthorized'), 'Your session expired. Sign in again.'],
  ['a server error', () => new ApiError(500, 'Boom'), "Couldn't load your route. Try again in a moment."],
  [
    'a network failure',
    () => new TypeError('Network request failed'),
    "Can't reach the SnowFlow server. Check your connection.",
  ],
])('maps %s to a user-facing error', async (_label, makeError, message) => {
  mockedGet.mockRejectedValue(makeError());

  const { result } = await renderHook(() => useActiveRoute());

  await waitFor(() => expect(result.current.state).toEqual({ status: 'error', message }));
  expect(warnSpy).toHaveBeenCalled();
});

test('ignores an earlier response that resolves after a newer one', async () => {
  const first = deferred<ActiveRouteResponse>();
  const second = deferred<ActiveRouteResponse>();
  mockedGet.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const { result } = await renderHook(() => useActiveRoute());

  let refreshing!: Promise<void>;
  await act(async () => {
    refreshing = result.current.refresh();
  });
  await act(async () => {
    second.resolve(makeRoute({ route_id: 'fresh' }));
    await refreshing;
  });
  expect(result.current.state).toEqual({ status: 'success', route: expect.objectContaining({ route_id: 'fresh' }) });

  await act(async () => {
    first.resolve(makeRoute({ route_id: 'stale' }));
  });

  expect(result.current.state).toEqual({ status: 'success', route: expect.objectContaining({ route_id: 'fresh' }) });
});

test('ignores an earlier failure that settles after a newer request', async () => {
  const first = deferred<ActiveRouteResponse>();
  mockedGet.mockReturnValueOnce(first.promise).mockResolvedValueOnce(makeRoute({ route_id: 'fresh' }));
  const { result } = await renderHook(() => useActiveRoute());

  await act(async () => {
    result.current.retry();
  });
  await waitFor(() => expect(result.current.state.status).toBe('success'));

  await act(async () => {
    first.reject(new ApiError(500, 'late failure'));
  });

  expect(result.current.state).toEqual({ status: 'success', route: expect.objectContaining({ route_id: 'fresh' }) });
  expect(warnSpy).not.toHaveBeenCalled();
});

test('refresh flags isRefreshing until the request settles', async () => {
  mockedGet.mockResolvedValueOnce(makeRoute());
  const { result } = await renderHook(() => useActiveRoute());
  await waitFor(() => expect(result.current.state.status).toBe('success'));

  const request = deferred<ActiveRouteResponse>();
  mockedGet.mockReturnValueOnce(request.promise);
  let refreshing!: Promise<void>;
  await act(async () => {
    refreshing = result.current.refresh();
  });

  expect(result.current.isRefreshing).toBe(true);
  // The previous route stays visible during a pull-to-refresh.
  expect(result.current.state.status).toBe('success');

  await act(async () => {
    request.resolve(makeRoute({ route_id: 'route-2' }));
    await refreshing;
  });

  expect(result.current.isRefreshing).toBe(false);
  expect(result.current.state).toEqual({ status: 'success', route: expect.objectContaining({ route_id: 'route-2' }) });
});

test('retry returns to loading and then shows the reloaded route', async () => {
  mockedGet.mockRejectedValueOnce(new TypeError('Network request failed'));
  const { result } = await renderHook(() => useActiveRoute());
  await waitFor(() => expect(result.current.state.status).toBe('error'));

  const request = deferred<ActiveRouteResponse>();
  mockedGet.mockReturnValueOnce(request.promise);
  await act(async () => {
    result.current.retry();
  });

  expect(result.current.state).toEqual({ status: 'loading' });
  expect(mockedGet).toHaveBeenCalledTimes(2);

  await act(async () => {
    request.resolve(makeRoute());
  });

  expect(result.current.state).toEqual({ status: 'success', route: expect.objectContaining({ route_id: 'route-1' }) });
});
