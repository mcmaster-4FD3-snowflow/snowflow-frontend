import { render, screen, userEvent } from '@testing-library/react-native';

import { StopCard } from '@/features/routes/components/StopCard';
import type { StopStatus } from '@/features/routes/types';
import { makeStop } from '@test-utils/factories';

test('describes the stop and opens it when pressed', async () => {
  const user = userEvent.setup();
  const onPress = jest.fn();
  await render(<StopCard stop={makeStop({ sequence_order: 3, address: '12 King St' })} onPress={onPress} />);

  const card = screen.getByRole('button', { name: 'Stop 3, 12 King St, Pending' });
  expect(card).toHaveTextContent(/#3/);
  expect(card).toHaveTextContent(/12 King St/);

  await user.press(card);

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('falls back to the stop name when the address is empty', async () => {
  await render(<StopCard stop={makeStop({ address: '', name: 'Plaza Lot' })} onPress={jest.fn()} />);

  expect(screen.getByRole('button', { name: 'Stop 1, Plaza Lot, Pending' })).toBeOnTheScreen();
  expect(screen.getByText('Plaza Lot')).toBeOnTheScreen();
});

test.each<[StopStatus, string]>([
  ['PENDING', 'Pending'],
  ['EN_ROUTE', 'In Progress'],
  ['IN_PROGRESS', 'In Progress'],
  ['CLEARED', 'Cleared'],
  ['SKIPPED', 'Skipped'],
])('labels %s stops as "%s"', async (status, label) => {
  await render(<StopCard stop={makeStop({ status })} onPress={jest.fn()} />);

  expect(screen.getByRole('button', { name: `Stop 1, 1 Main St, ${label}` })).toBeOnTheScreen();
  expect(screen.getByText(label)).toBeOnTheScreen();
});
