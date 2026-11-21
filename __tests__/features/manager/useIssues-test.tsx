import { act, render, renderHook, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ManagerHomeScreen from '@/features/manager/ManagerHomeScreen';
import { presentIssues, useIssues } from '@/features/manager/useIssues';
import { ApiError, apiGet } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Issue } from '@/types/database';
import { makeDriver, makeJob } from '@test-utils/factories';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());

const mockedGet = jest.mocked(apiGet);

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function SafeAreaWrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

function makeIssue(overrides: Partial<Issue> = {}): Issue {
  return {
    id: 'issue-1',
    creator_id: 'driver-1',
    job_id: 'job-1',
    created_at: '2026-11-21T13:42:00.000Z',
    status: 'OPEN',
    reason: 'Lot Blocked by Car',
    additional_details: 'Customer car is parked in the bay.',
    ...overrides,
  };
}

test('joins each issue to its driver and job, newest first', () => {
  const drivers = [
    makeDriver({ id: 'driver-1', first_name: 'Marcus', last_name: 'Velez' }),
    makeDriver({ id: 'driver-2', first_name: 'Sarah', last_name: 'Tran' }),
  ];
  const jobs = [
    makeJob({
      id: 'job-1',
      location: { ...makeJob().location, name: '842 Winter Alpine', address: '842 Winter Alpine' },
    }),
    makeJob({
      id: 'job-2',
      location: { ...makeJob().location, id: 'location-2', name: '', address: '57 Coxwell Ave' },
    }),
  ];
  const older = makeIssue();
  const newer = makeIssue({
    id: 'issue-2',
    creator_id: 'driver-2',
    job_id: 'job-2',
    created_at: '2026-11-21T14:05:00.000Z',
    status: 'ACKNOWLEDGED',
    reason: 'Heavy Black Ice',
    additional_details: '   ',
  });

  expect(presentIssues([older, newer], drivers, jobs)).toEqual([
    {
      id: 'issue-2',
      driverName: 'Sarah T.',
      locationName: '57 Coxwell Ave',
      createdAt: formatDateTime(new Date(newer.created_at)),
      status: 'ACKNOWLEDGED',
      reason: 'Heavy Black Ice',
      additionalDetails: null,
    },
    {
      id: 'issue-1',
      driverName: 'Marcus V.',
      locationName: '842 Winter Alpine',
      createdAt: formatDateTime(new Date(older.created_at)),
      status: 'OPEN',
      reason: 'Lot Blocked by Car',
      additionalDetails: 'Customer car is parked in the bay.',
    },
  ]);
});

test('falls back when the driver or job is missing and keeps an unparseable timestamp', () => {
  const issue = makeIssue({ creator_id: 'missing', job_id: 'missing', created_at: 'not-a-date' });

  expect(presentIssues([issue], [], [])).toEqual([
    expect.objectContaining({
      driverName: 'Unknown driver',
      locationName: 'Unknown location',
      createdAt: 'not-a-date',
    }),
  ]);
});

test('loads issues from GET /manager/issues', async () => {
  const issues = [makeIssue()];
  mockedGet.mockResolvedValue(issues);

  const { result } = await renderHook(() => useIssues());

  await waitFor(() => expect(result.current.state).toEqual({ status: 'success', issues }));
  expect(mockedGet).toHaveBeenCalledWith('/manager/issues');
});

test.each([
  ['a 401', () => new ApiError(401, 'Unauthorized'), 'Session expired.'],
  ['a server error', () => new ApiError(500, 'Boom'), "Couldn't load issues."],
  ['a network failure', () => new TypeError('Network request failed'), "Can't reach the server."],
])('maps %s to a user-facing error', async (_label, makeError, message) => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockedGet.mockRejectedValue(makeError());

  const { result } = await renderHook(() => useIssues());

  await waitFor(() => expect(result.current.state).toEqual({ status: 'error', message }));
});

test('shows Issues and reloads the list from the refresh button', async () => {
  const user = userEvent.setup();
  mockedGet.mockImplementation(async (path: string) => {
    if (path === '/manager/issues') {
      return [makeIssue()];
    }
    if (path === '/manager/drivers') {
      return [makeDriver({ id: 'driver-1', first_name: 'Marcus', last_name: 'Velez' })];
    }
    if (
      path === '/manager/jobs/assigned' ||
      path === '/manager/jobs/unassigned' ||
      path === '/manager/jobs/completed'
    ) {
      return [makeJob({ id: 'job-1' })];
    }
    return [];
  });

  await render(<ManagerHomeScreen />, { wrapper: SafeAreaWrapper });

  expect(await screen.findByText('Issues')).toBeOnTheScreen();
  expect(screen.queryByText('Live Flags & Issues')).not.toBeOnTheScreen();
  expect(await screen.findByText('Lot Blocked by Car')).toBeOnTheScreen();
  const callsBeforeRefresh = mockedGet.mock.calls.filter(([path]) => path === '/manager/issues').length;

  await user.press(screen.getByRole('button', { name: 'Refresh issues' }));

  await waitFor(() => {
    const callsAfterRefresh = mockedGet.mock.calls.filter(([path]) => path === '/manager/issues').length;
    expect(callsAfterRefresh).toBeGreaterThan(callsBeforeRefresh);
  });
});

test('retry reloads the issues list', async () => {
  mockedGet.mockResolvedValueOnce([makeIssue({ id: 'first' })]).mockResolvedValueOnce([makeIssue({ id: 'second' })]);

  const { result } = await renderHook(() => useIssues());
  await waitFor(() => expect(result.current.state.status).toBe('success'));

  await act(async () => {
    result.current.retry();
  });

  await waitFor(() =>
    expect(result.current.state).toEqual({ status: 'success', issues: [expect.objectContaining({ id: 'second' })] })
  );
});
