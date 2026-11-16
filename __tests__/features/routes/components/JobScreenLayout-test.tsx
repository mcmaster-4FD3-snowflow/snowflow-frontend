import { render, screen, userEvent } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import { JobScreenLayout } from '@/features/routes/components/JobScreenLayout';
import type { ActiveRoute, ActiveRouteStop, StopStatus } from '@/features/routes/types';
import { useActiveRoute, type ActiveRouteState } from '@/features/routes/useActiveRoute';
import { makeRoute, makeStop } from '@test-utils/factories';

jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/routes/useActiveRoute', () => ({ useActiveRoute: jest.fn() }));

const refresh = jest.fn(() => Promise.resolve());
const retry = jest.fn();

function mockRouteState(state: ActiveRouteState) {
  jest.mocked(useActiveRoute).mockReturnValue({ state, isRefreshing: false, refresh, retry });
}

function mockStop(status: StopStatus) {
  const stop = makeStop({ stop_id: 'stop-2', sequence_order: 2, status, address: '22 Snow Rd' });
  mockRouteState({ status: 'success', route: makeRoute({ stops: [makeStop(), stop] }) });
  return stop;
}

async function renderLayout(proof = false) {
  const children = jest.fn((route: ActiveRoute, stop: ActiveRouteStop) => (
    <Text>{`Content for ${stop.stop_id} on ${route.route_id}`}</Text>
  ));
  await render(<JobScreenLayout proof={proof}>{children}</JobScreenLayout>);
  return children;
}

beforeEach(() => {
  jest.mocked(useLocalSearchParams).mockReturnValue({ stopId: 'stop-2' });
});

test('shows the selected stop and passes it to children', async () => {
  mockStop('PENDING');
  const children = await renderLayout();

  expect(screen.getByRole('header', { name: 'Jobs - #2' })).toBeOnTheScreen();
  expect(screen.getByText('Selected job')).toBeOnTheScreen();
  expect(screen.getByText('22 Snow Rd')).toBeOnTheScreen();
  expect(screen.getByText('Content for stop-2 on route-1')).toBeOnTheScreen();
  expect(children).toHaveBeenLastCalledWith(
    expect.objectContaining({ route_id: 'route-1' }),
    expect.objectContaining({ stop_id: 'stop-2' }),
    refresh
  );
});

test.each([
  ['no active route', { status: 'success', route: null } as const],
  ['a route without the stop', { status: 'success', route: makeRoute() } as const],
])('shows "Job unavailable" for %s', async (_label, state) => {
  mockRouteState(state);
  const children = await renderLayout();

  expect(screen.getByRole('header', { name: 'Jobs' })).toBeOnTheScreen();
  expect(screen.getByText('Job unavailable')).toBeOnTheScreen();
  expect(children).not.toHaveBeenCalled();
});

test('retries from the error state', async () => {
  const user = userEvent.setup();
  mockRouteState({ status: 'error', message: "Couldn't load your route." });
  await renderLayout();

  expect(screen.getByText("Couldn't load your route.")).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Try again' }));

  expect(retry).toHaveBeenCalledTimes(1);
});

test('returns to all jobs from the details screen', async () => {
  const user = userEvent.setup();
  mockStop('PENDING');
  await renderLayout();

  await user.press(screen.getByRole('button', { name: 'All jobs' }));

  expect(router.dismissTo).toHaveBeenCalledWith('/jobs');
});

test('returns to the job details from the proof screen', async () => {
  const user = userEvent.setup();
  mockStop('IN_PROGRESS');
  await renderLayout(true);

  expect(screen.getByText('Selected job - upload proof')).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Job details' }));

  expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/jobs/[stopId]', params: { stopId: 'stop-2' } });
});

test('returns to all jobs from the proof screen when the stop is missing', async () => {
  const user = userEvent.setup();
  mockRouteState({ status: 'success', route: makeRoute() });
  await renderLayout(true);

  await user.press(screen.getByRole('button', { name: 'Job details' }));

  expect(router.dismissTo).toHaveBeenCalledWith('/jobs');
});

test('opens the proof screen from the camera button for in-progress jobs', async () => {
  const user = userEvent.setup();
  mockStop('IN_PROGRESS');
  await renderLayout();

  await user.press(screen.getByRole('button', { name: 'Add cleanup photo for job 2' }));

  expect(router.push).toHaveBeenCalledWith({ pathname: '/jobs/[stopId]/proof', params: { stopId: 'stop-2' } });
});

test.each<StopStatus>(['PENDING', 'EN_ROUTE', 'CLEARED'])('hides the camera button for %s jobs', async (status) => {
  mockStop(status);
  await renderLayout();

  expect(screen.queryByRole('button', { name: /Add cleanup photo/ })).not.toBeOnTheScreen();
});

test('hides the camera button on the proof screen', async () => {
  mockStop('IN_PROGRESS');
  const children = await renderLayout(true);

  expect(screen.queryByRole('button', { name: /Add cleanup photo/ })).not.toBeOnTheScreen();
  expect(children).toHaveBeenCalled();
});

test.each<[StopStatus, string]>([
  ['PENDING', 'Start this job first'],
  ['EN_ROUTE', 'Start this job first'],
  ['CLEARED', 'Job already finished'],
  ['SKIPPED', 'Job already finished'],
])('blocks proof upload for %s jobs with "%s"', async (status, title) => {
  mockStop(status);
  const children = await renderLayout(true);

  expect(screen.getByText(title)).toBeOnTheScreen();
  expect(children).not.toHaveBeenCalled();
});
