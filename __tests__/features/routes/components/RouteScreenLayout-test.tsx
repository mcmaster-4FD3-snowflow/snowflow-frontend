import { render, screen, userEvent } from '@testing-library/react-native';
import { Text } from 'react-native';

import { RouteScreenLayout } from '@/features/routes/components/RouteScreenLayout';
import type { ActiveRoute } from '@/features/routes/types';
import { makeRoute, makeStop } from '@test-utils/factories';

function renderChildren(route: ActiveRoute | null) {
  return <Text>{route ? `Route ${route.route_id}` : 'No route'}</Text>;
}

test('shows a loading indicator without rendering children', async () => {
  const children = jest.fn(renderChildren);
  await render(
    <RouteScreenLayout title="Jobs" state={{ status: 'loading' }} onRetry={jest.fn()}>
      {children}
    </RouteScreenLayout>
  );

  expect(screen.getByRole('header', { name: 'Jobs' })).toBeOnTheScreen();
  expect(children).not.toHaveBeenCalled();
  expect(screen.queryByText('Route Progress')).not.toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeOnTheScreen();
});

test('shows the error message and retries on request', async () => {
  const user = userEvent.setup();
  const onRetry = jest.fn();
  const children = jest.fn(renderChildren);
  await render(
    <RouteScreenLayout title="Jobs" state={{ status: 'error', message: "Can't reach the server." }} onRetry={onRetry}>
      {children}
    </RouteScreenLayout>
  );

  expect(screen.getByText('Something went wrong')).toBeOnTheScreen();
  expect(screen.getByText("Can't reach the server.")).toBeOnTheScreen();
  expect(children).not.toHaveBeenCalled();

  await user.press(screen.getByRole('button', { name: 'Try again' }));

  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('renders children with the route and shows progress', async () => {
  const route = makeRoute({
    stops: [
      makeStop({ sequence_order: 1, status: 'CLEARED' }),
      makeStop({ sequence_order: 2, status: 'SKIPPED' }),
      makeStop({ sequence_order: 3, status: 'IN_PROGRESS' }),
    ],
  });
  await render(
    <RouteScreenLayout title="Jobs" state={{ status: 'success', route }} onRetry={jest.fn()}>
      {renderChildren}
    </RouteScreenLayout>
  );

  expect(screen.getByText('Route route-1')).toBeOnTheScreen();
  expect(screen.getByText('2 of 3 Completed')).toBeOnTheScreen();
});

test('can hide route progress', async () => {
  await render(
    <RouteScreenLayout
      title="Jobs"
      state={{ status: 'success', route: makeRoute() }}
      onRetry={jest.fn()}
      showProgress={false}
    >
      {renderChildren}
    </RouteScreenLayout>
  );

  expect(screen.getByText('Route route-1')).toBeOnTheScreen();
  expect(screen.queryByText('Route Progress')).not.toBeOnTheScreen();
});

test('passes null to children and hides progress when no route is assigned', async () => {
  await render(
    <RouteScreenLayout title="Jobs" state={{ status: 'success', route: null }} onRetry={jest.fn()}>
      {renderChildren}
    </RouteScreenLayout>
  );

  expect(screen.getByText('No route')).toBeOnTheScreen();
  expect(screen.queryByText('Route Progress')).not.toBeOnTheScreen();
});
