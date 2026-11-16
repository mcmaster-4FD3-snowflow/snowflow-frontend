import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';

import JobDetailsScreen from '@/features/routes/JobDetailsScreen';
import type { StopStatus } from '@/features/routes/types';
import { useActiveRoute } from '@/features/routes/useActiveRoute';
import { ApiError, apiGet, apiPatch } from '@/lib/api';
import { makeJob, makeLocation, makeRoute, makeStop } from '@test-utils/factories';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('expo-linking', () => ({ ...jest.requireActual('expo-linking'), openURL: jest.fn() }));
jest.mock('@/features/routes/useActiveRoute', () => ({ useActiveRoute: jest.fn() }));
jest.mock('@/features/routes/components/RouteMap', () => ({ RouteMap: () => null }));

const mockedGet = jest.mocked(apiGet);
const mockedPatch = jest.mocked(apiPatch);
const mockedOpenURL = jest.mocked(Linking.openURL);

beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('active job', () => {
  const refresh = jest.fn(() => Promise.resolve());

  function mockRoute(selectedStatus: StopStatus = 'PENDING', selectedStopId = 'stop-2') {
    const stops = [
      makeStop({ sequence_order: 1, status: 'CLEARED' }),
      makeStop({ sequence_order: 2, status: selectedStatus, name: 'Plaza Lot', address: '22 Snow Rd' }),
      makeStop({ sequence_order: 3, status: 'PENDING' }),
    ];
    jest.mocked(useLocalSearchParams).mockReturnValue({ stopId: selectedStopId });
    jest.mocked(useActiveRoute).mockReturnValue({
      state: { status: 'success', route: makeRoute({ stops }) },
      isRefreshing: false,
      refresh,
      retry: jest.fn(),
    });
  }

  test('starts the next stop and refreshes the route', async () => {
    let resolveStart!: (value: unknown) => void;
    mockedPatch.mockReturnValue(new Promise((resolve) => (resolveStart = resolve)));
    const user = userEvent.setup();
    mockRoute();
    await render(<JobDetailsScreen />);

    expect(screen.getByRole('header', { name: 'Plaza Lot' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /^Start job/ }));

    expect(mockedPatch).toHaveBeenCalledWith('/driver/stops/stop-2/start');
    const starting = screen.getByRole('button', { name: /^Starting job\.\.\./ });
    expect(starting).toBeBusy();
    expect(starting).toBeDisabled();

    resolveStart(undefined);

    expect(await screen.findByRole('button', { name: /^Start job/ })).toBeEnabled();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['an API error', new ApiError(409, 'Stop already started'), 'Stop already started'],
    [
      'a network error',
      new TypeError('Network request failed'),
      "Couldn't start this job. Check your connection and try again.",
    ],
  ])('shows %s when starting fails', async (_label, error, message) => {
    mockedPatch.mockRejectedValue(error);
    const user = userEvent.setup();
    mockRoute();
    await render(<JobDetailsScreen />);

    await user.press(screen.getByRole('button', { name: /^Start job/ }));

    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Start job/ })).toBeEnabled();
    expect(refresh).not.toHaveBeenCalled();
  });

  test.each([
    ['is not the next stop', 'PENDING', 'stop-3'],
    ['is already in progress', 'IN_PROGRESS', 'stop-2'],
  ] as const)('hides Start job when the stop %s', async (_label, status, stopId) => {
    mockRoute(status, stopId);
    await render(<JobDetailsScreen />);

    expect(screen.getByRole('button', { name: 'Start Navigation' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Start job/ })).not.toBeOnTheScreen();
  });

  test.each<[StopStatus, string]>([
    ['PENDING', 'Pending'],
    ['EN_ROUTE', 'In progress'],
    ['IN_PROGRESS', 'In progress'],
  ])('shows %s stops as "%s"', async (status, label) => {
    mockRoute(status);
    await render(<JobDetailsScreen />);

    expect(screen.getByText(label)).toBeOnTheScreen();
  });

  test('opens turn-by-turn directions in the maps app', async () => {
    mockedOpenURL.mockResolvedValue(true);
    const user = userEvent.setup();
    mockRoute();
    await render(<JobDetailsScreen />);

    await user.press(screen.getByRole('button', { name: 'Start Navigation' }));

    expect(mockedOpenURL).toHaveBeenCalledWith('https://maps.apple.com/?daddr=43.27,-79.87&dirflg=d');
    expect(await screen.findByRole('button', { name: 'Start Navigation' })).toBeEnabled();
  });

  test('shows an error when the maps app cannot be opened', async () => {
    mockedOpenURL.mockRejectedValue(new Error('No handler'));
    const user = userEvent.setup();
    mockRoute();
    await render(<JobDetailsScreen />);

    await user.press(screen.getByRole('button', { name: 'Start Navigation' }));

    expect(
      await screen.findByText("Couldn't open your map app. Check that a maps app is installed and try again.")
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Start Navigation' })).toBeEnabled();
  });
});

describe('completed job history', () => {
  const completedAt = new Date(2026, 0, 14, 13, 22).toISOString();
  const createdAt = new Date(2026, 0, 2, 9, 5).toISOString();
  const completedJob = makeJob({ id: 'job-9', status: 'COMPLETED', created_at: createdAt });

  function mockHistory({
    completed = [completedJob],
    assigned = [makeJob({ id: 'job-9', location: makeLocation({ name: 'Plaza Lot', address: '9 Frost Ave' }) })],
    stops = [
      {
        job_id: 'job-9',
        photo_url: 'https://cdn.test/proof.jpg',
        name: 'Stop name',
        address: 'Stop address',
        completed_at: completedAt,
        sequence_order: 4,
      },
    ],
  }: { completed?: unknown[]; assigned?: unknown[]; stops?: unknown[] } = {}) {
    const responses: Record<string, unknown[]> = {
      '/driver/jobs/completed': completed,
      '/driver/jobs': assigned,
      '/driver/stops/completed': stops,
    };
    mockedGet.mockImplementation((path: string) => Promise.resolve(responses[path]));
  }

  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ stopId: 'job-9', history: 'true' });
  });

  test('loads the completed job with its proof photo', async () => {
    const user = userEvent.setup();
    mockHistory();
    await render(<JobDetailsScreen />);

    expect(await screen.findByRole('header', { name: 'History - #4' })).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledWith('/driver/jobs/completed');
    expect(mockedGet).toHaveBeenCalledWith('/driver/jobs');
    expect(mockedGet).toHaveBeenCalledWith('/driver/stops/completed');
    expect(screen.getByText('#4')).toBeOnTheScreen();
    expect(screen.getByText('9 Frost Ave')).toBeOnTheScreen();
    expect(screen.getByText('Plaza Lot')).toBeOnTheScreen();
    expect(screen.getByLabelText('Completion proof photo')).toBeOnTheScreen();
    expect(screen.getByText('01/14/2026 01:22 PM')).toBeOnTheScreen();
    expect(screen.getByText('Job created 01/02/2026 09:05 AM')).toBeOnTheScreen();
    expect(useActiveRoute).not.toHaveBeenCalled();

    await user.press(screen.getByRole('button', { name: 'History' }));
    await user.press(screen.getByRole('button', { name: 'Back to History' }));

    expect(router.navigate).toHaveBeenCalledTimes(2);
    expect(router.navigate).toHaveBeenNthCalledWith(1, '/history');
    expect(router.navigate).toHaveBeenNthCalledWith(2, '/history');
  });

  test('falls back to the completed stop location when the job is no longer assigned', async () => {
    mockHistory({
      assigned: [],
      stops: [{ job_id: 'job-9', photo_url: null, name: 'Stop name', address: 'Stop address' }],
    });
    await render(<JobDetailsScreen />);

    expect(await screen.findByText('Stop address')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'History' })).toBeOnTheScreen();
    expect(screen.getByText('Done')).toBeOnTheScreen();
    expect(screen.getByText('No completion photo was uploaded.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Retry photo' })).not.toBeOnTheScreen();
  });

  test('lets the driver retry a proof photo that fails to load', async () => {
    const user = userEvent.setup();
    mockHistory();
    await render(<JobDetailsScreen />);
    await fireEvent(await screen.findByLabelText('Completion proof photo'), 'error', {
      nativeEvent: { error: 'Failed to load' },
    });

    expect(screen.getByText("Couldn't load the completion photo.")).toBeOnTheScreen();
    expect(screen.queryByLabelText('Completion proof photo')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Retry photo' }));

    expect(screen.getByLabelText('Completion proof photo')).toBeOnTheScreen();
    expect(screen.queryByText("Couldn't load the completion photo.")).not.toBeOnTheScreen();
  });

  test('reports a missing completed job and reloads on retry', async () => {
    const user = userEvent.setup();
    mockHistory({ completed: [] });
    await render(<JobDetailsScreen />);

    expect(await screen.findByText('This completed job could not be found.')).toBeOnTheScreen();

    mockHistory();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('9 Frost Ave')).toBeOnTheScreen();
    expect(mockedGet).toHaveBeenCalledTimes(6);
  });

  test.each([
    ['an expired session', new ApiError(401, 'Unauthorized'), 'Your session expired. Sign in again.'],
    ['a server error', new ApiError(500, 'Boom'), "Couldn't load this completed job. Try again in a moment."],
    [
      'a network error',
      new TypeError('Network request failed'),
      "Couldn't load this completed job. Try again in a moment.",
    ],
  ])('shows an error for %s', async (_label, error, message) => {
    mockedGet.mockRejectedValue(error);
    await render(<JobDetailsScreen />);

    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeOnTheScreen();
  });
});
