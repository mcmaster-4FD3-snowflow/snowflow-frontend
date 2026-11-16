import { render, screen, userEvent } from '@testing-library/react-native';

import { CompletedStopCard } from '@/features/routes/components/CompletedStopCard';
import { makeStop } from '@test-utils/factories';

test('shows the completion time and opens the proof photo', async () => {
  const user = userEvent.setup();
  const onViewImage = jest.fn();
  const completedAt = new Date(2026, 0, 14, 13, 22).toISOString();
  await render(
    <CompletedStopCard
      stop={makeStop({
        sequence_order: 2,
        status: 'CLEARED',
        completed_at: completedAt,
        photo_url: 'https://cdn.test/proof.jpg',
      })}
      onViewImage={onViewImage}
    />
  );

  expect(screen.getByText('#2')).toBeOnTheScreen();
  expect(screen.getByText('2 Main St')).toBeOnTheScreen();
  expect(screen.getByText('01/14/2026 01:22 PM')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'View image for stop 2' }));

  expect(onViewImage).toHaveBeenCalledWith('https://cdn.test/proof.jpg');
});

test('hides the image button when the stop has no photo', async () => {
  await render(<CompletedStopCard stop={makeStop({ status: 'CLEARED' })} onViewImage={jest.fn()} />);

  expect(screen.getByText('Completed')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});

test('labels skipped stops as skipped even when a completion time exists', async () => {
  await render(
    <CompletedStopCard
      stop={makeStop({ status: 'SKIPPED', address: '', name: 'Plaza Lot', completed_at: '2026-01-14T13:22:00Z' })}
      onViewImage={jest.fn()}
    />
  );

  expect(screen.getByText('Plaza Lot')).toBeOnTheScreen();
  expect(screen.getByText('Skipped')).toBeOnTheScreen();
  expect(screen.queryByText(/2026/)).not.toBeOnTheScreen();
});
