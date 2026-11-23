import { ApiError, apiDelete, apiGet, apiPatch, apiPatchFormData, apiPost } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { makeSession } from '@test-utils/factories';
import type { SupabaseMock } from '@test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));

const mockSupabase = supabase as unknown as SupabaseMock;
const originalFetch = globalThis.fetch;
const fetchMock = jest.fn();

type FakeResponse = {
  ok: boolean;
  status: number;
  statusText: string;
  headers: { get: (name: string) => string | null };
  json: () => Promise<unknown>;
  text: () => Promise<string>;
};

function jsonResponse(body: unknown, status = 200, statusText = 'OK'): FakeResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: { get: () => null },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function emptyResponse(
  status: number,
  options: { contentLength?: string; json?: () => Promise<unknown>; text?: () => Promise<string> } = {}
): FakeResponse {
  return {
    ok: true,
    status,
    statusText: status === 204 ? 'No Content' : 'OK',
    headers: { get: (name) => (name === 'Content-Length' ? (options.contentLength ?? null) : null) },
    json:
      options.json ??
      (async () => {
        throw new SyntaxError('Unexpected end of JSON input');
      }),
    text: options.text ?? (async () => ''),
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject');
}

function lastInit(): RequestInit {
  return fetchMock.mock.calls[fetchMock.mock.calls.length - 1][1];
}

const authHeaders = { Accept: 'application/json', Authorization: 'Bearer token-user-1' };

beforeAll(() => {
  globalThis.fetch = fetchMock as unknown as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

beforeEach(() => {
  mockSupabase.auth.getSession.mockResolvedValue({ data: { session: makeSession() }, error: null });
  fetchMock.mockResolvedValue(jsonResponse({ ok: true }));
});

describe('authentication', () => {
  test('rejects with a 401 ApiError without calling fetch when signed out', async () => {
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

    const error = await captureError(apiGet('/driver/route'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, message: 'Not signed in.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('requests the base URL without its trailing slash and sends the bearer token', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ route_id: 'route-1' }));

    await expect(apiGet('/driver/route')).resolves.toEqual({ route_id: 'route-1' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('https://api.test/driver/route', {
      method: 'GET',
      headers: authHeaders,
    });
  });

  test('uses the current session token on every request', async () => {
    await apiGet('/a');
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: makeSession('user-2') }, error: null });
    await apiGet('/a');

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token-user-1');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer token-user-2');
  });

  test('keeps the Authorization header alongside caller-provided headers', async () => {
    await apiPost('/x', {});

    expect(lastInit().headers).toEqual({ ...authHeaders, 'Content-Type': 'application/json' });
  });
});

describe('error responses', () => {
  test('uses a string detail from a JSON error body', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Driver access required' }, 403, 'Forbidden'));

    const error = await captureError(apiGet('/driver/route'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: 'ApiError', status: 403, message: 'Driver access required' });
  });

  test.each([
    ['a non-JSON body', { json: () => Promise.reject(new SyntaxError('Unexpected token <')) }],
    ['a non-string detail', { json: async () => ({ detail: [{ msg: 'field required' }] }) }],
    ['a body without detail', { json: async () => ({ error: 'boom' }) }],
    ['a null body', { json: async () => null }],
  ])('falls back to the status text for %s', async (_label, body) => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 502,
      statusText: 'Bad Gateway',
      headers: { get: () => null },
      text: async () => '',
      ...body,
    });

    const error = await captureError(apiPost('/manager/jobs', {}));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, message: 'Bad Gateway' });
  });

  test('propagates network failures from fetch', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));

    await expect(apiPatch('/x')).rejects.toThrow(new TypeError('Network request failed'));
  });
});

describe('apiGet de-duplication', () => {
  test('shares one request between concurrent identical GETs', async () => {
    const response = deferred<FakeResponse>();
    fetchMock.mockReturnValueOnce(response.promise);

    const first = apiGet('/manager/jobs/assigned');
    const second = apiGet('/manager/jobs/assigned');
    const data = [{ id: 'job-1' }];
    response.resolve(jsonResponse(data));

    const [a, b] = await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(a).toEqual(data);
  });

  test('does not share requests between different paths', async () => {
    await Promise.all([apiGet('/manager/jobs/assigned'), apiGet('/manager/jobs/completed')]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('fetches again once the previous request has settled', async () => {
    await apiGet('/manager/drivers');
    await apiGet('/manager/drivers');

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('clears the shared request after it rejects so the next call retries', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'Server error' }, 500, 'Internal Server Error'));

    const results = await Promise.allSettled([apiGet('/manager/drivers'), apiGet('/manager/drivers')]);
    expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValueOnce(jsonResponse(['driver-1']));
    await expect(apiGet('/manager/drivers')).resolves.toEqual(['driver-1']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('clears the shared request when signed out so the next call retries', async () => {
    mockSupabase.auth.getSession.mockResolvedValueOnce({ data: { session: null }, error: null });

    await expect(apiGet('/manager/drivers')).rejects.toMatchObject({ status: 401 });
    await expect(apiGet('/manager/drivers')).resolves.toEqual({ ok: true });
  });

  test('bypasses de-duplication when given an AbortSignal and forwards it to fetch', async () => {
    const pending = deferred<FakeResponse>();
    fetchMock.mockReturnValueOnce(pending.promise);
    const controller = new AbortController();

    const shared = apiGet('/driver/route');
    const withSignal = apiGet('/driver/route', controller.signal);
    await withSignal;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('signal');
    expect(fetchMock.mock.calls[1][1]).toEqual({ method: 'GET', signal: controller.signal, headers: authHeaders });

    pending.resolve(jsonResponse({ route_id: 'route-1' }));
    await expect(shared).resolves.toEqual({ route_id: 'route-1' });
  });

  test('does not share a signalled request with later unsignalled callers', async () => {
    const pending = deferred<FakeResponse>();
    fetchMock.mockReturnValueOnce(pending.promise);

    const withSignal = apiGet('/driver/route', new AbortController().signal);
    await apiGet('/driver/route');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    pending.resolve(jsonResponse({}));
    await withSignal;
  });
});

describe('request bodies', () => {
  test('apiPost sends a JSON body with a Content-Type header', async () => {
    const body = { job_id: 'job-1', reason: 'Blocked' };

    await apiPost('/driver/report-issue', body);

    expect(fetchMock).toHaveBeenCalledWith('https://api.test/driver/report-issue', {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  });

  test('apiPatch with a body sends JSON', async () => {
    await apiPatch('/manager/drivers/driver-1', { is_active: false });

    expect(lastInit()).toEqual({
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: '{"is_active":false}',
    });
  });

  test.each([
    ['null', null, 'null'],
    ['false', false, 'false'],
  ])('apiPatch serializes a %s body instead of omitting it', async (_label, body, expected) => {
    await apiPatch('/x', body);

    expect(lastInit().body).toBe(expected);
  });

  test('apiPatch without a body sends neither a body nor a Content-Type', async () => {
    await apiPatch('/driver/stops/stop-1/complete');

    const init = lastInit();
    expect(init).toEqual({ method: 'PATCH', headers: authHeaders });
    expect(init).not.toHaveProperty('body');
  });

  test('apiPatchFormData passes FormData through without a Content-Type', async () => {
    const form = new FormData();
    form.append('note', 'done');

    await apiPatchFormData('/driver/stops/stop-1/photo', form);

    const init = lastInit();
    expect(init.method).toBe('PATCH');
    expect(init.body).toBe(form);
    expect(init.headers).toEqual(authHeaders);
  });
});

describe('empty success bodies', () => {
  test.each([
    ['a 204 POST', () => apiPost('/manager/devices', {}), 204, {}],
    ['a 204 DELETE', () => apiDelete('/manager/devices/id-1'), 204, {}],
    ['Content-Length 0', () => apiPost('/manager/devices', {}), 200, { contentLength: '0' }],
    ['an empty text body', () => apiDelete('/manager/devices/id-1'), 200, { text: async () => '' }],
  ])('returns undefined for %s without calling json()', async (_label, request, status, options) => {
    const json = jest.fn(async () => {
      throw new SyntaxError('Unexpected end of JSON input');
    });
    fetchMock.mockResolvedValueOnce(emptyResponse(status, { json, ...options }));

    await expect(request()).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
  });
});

test('throws at import time when EXPO_PUBLIC_API_URL is missing', () => {
  const original = process.env.EXPO_PUBLIC_API_URL;
  delete process.env.EXPO_PUBLIC_API_URL;
  try {
    jest.isolateModules(() => {
      expect(() => jest.requireActual('@/lib/api')).toThrow('Missing EXPO_PUBLIC_API_URL');
    });
  } finally {
    process.env.EXPO_PUBLIC_API_URL = original;
  }
});
