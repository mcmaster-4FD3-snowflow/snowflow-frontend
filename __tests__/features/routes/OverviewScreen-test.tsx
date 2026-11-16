import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';

import OverviewScreen from '@/features/routes/OverviewScreen';
import { useActiveRoute, type ActiveRouteState } from '@/features/routes/useActiveRoute';
import { makeRoute, makeStop } from '@test-utils/factories';

jest.mock('@/lib/api', () => require('@test-utils/apiMock').createApiMock());
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/routes/useActiveRoute', () => ({ useActiveRoute: jest.fn() }));
jest.mock('@/features/routes/components/RouteMap', () => {
  const { Text } = require('react-native');
  return { RouteMap: () => <Text>Route map</Text> };
});

const retry = jest.fn();

function mockRouteState(state: ActiveRouteState) {
  jest.mocked(useActiveRoute).mockReturnValue({ state, isRefreshing: false, refresh: jest.fn(), retry });
}

test('shows only the title while the route loads', async () => {
  mockRouteState({ status: 'loading' });
  await render(<OverviewScreen />);

  expect(screen.getByRole('header', { name: 'Overview' })).toBeOnTheScreen();
  expect(screen.queryByText('Current job')).not.toBeOnTheScreen();
});

test('retries after a load error', async () => {
  const user = userEvent.setup();
  mockRouteState({ status: 'error', message: "Can't reach the SnowFlow server. Check your connection." });
  await render(<OverviewScreen />);

  expect(screen.getByText("Can't reach the SnowFlow server. Check your connection.")).toBeOnTheScreen();
  await user.press(screen.getByRole('button', { name: 'Try again' }));

  expect(retry).toHaveBeenCalledTimes(1);
});

test('shows the earliest active stop as the current job and opens its details', async () => {
  const user = userEvent.setup();
  mockRouteState({
    status: 'success',
    route: makeRoute({
      stops: [
        makeStop({ sequence_order: 1, status: 'CLEARED' }),
        makeStop({ sequence_order: 3, status: 'IN_PROGRESS' }),
        makeStop({ sequence_order: 2, status: 'EN_ROUTE', name: 'Plaza Lot', address: '22 Snow Rd' }),
        makeStop({ sequence_order: 4, status: 'PENDING' }),
      ],
    }),
  });
  await render(<OverviewScreen />);

  const currentJob = screen.getByRole('button', { name: 'Current job, stop 2, 22 Snow Rd' });
  expect(currentJob).toHaveTextContent(/#2/);
  expect(currentJob).toHaveTextContent(/Plaza Lot/);
  expect(screen.getByRole('button', { name: 'Report an issue' })).toBeOnTheScreen();
  expect(screen.getByText('Route map')).toBeOnTheScreen();

  await user.press(currentJob);

  expect(router.push).toHaveBeenCalledWith({ pathname: '/jobs/[stopId]', params: { stopId: 'stop-2' } });
});

test('explains that pending jobs appear once a stop is en route', async () => {
  mockRouteState({
    status: 'success',
    route: makeRoute({ stops: [makeStop({ status: 'CLEARED' }), makeStop({ sequence_order: 2 })] }),
  });
  await render(<OverviewScreen />);

  expect(screen.getByText('No job in progress')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /^Current job/ })).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Report an issue' })).not.toBeOnTheScreen();
  expect(screen.getByText('Route map')).toBeOnTheScreen();
});

test('shows a completed route without the map', async () => {
  mockRouteState({
    status: 'success',
    route: makeRoute({ stops: [makeStop({ status: 'CLEARED' }), makeStop({ sequence_order: 2, status: 'SKIPPED' })] }),
  });
  await render(<OverviewScreen />);

  expect(screen.getByText('Route complete')).toBeOnTheScreen();
  expect(screen.queryByText('Route map')).not.toBeOnTheScreen();
});

test('explains when no route is assigned', async () => {
  mockRouteState({ status: 'success', route: null });
  await render(<OverviewScreen />);

  expect(screen.getByText('No route assigned')).toBeOnTheScreen();
  expect(screen.getByText("You don't have an active route yet. Pull down to check again.")).toBeOnTheScreen();
  expect(screen.queryByText('Route map')).not.toBeOnTheScreen();
});
