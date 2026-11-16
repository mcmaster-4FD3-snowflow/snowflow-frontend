import { render, screen } from '@testing-library/react-native';

import { Banner } from '@/components/ui/Banner';

// The alert role sits on a non-`accessible` View, so `getByRole('alert')` cannot find it; assert on the container instead.
test('marks error messages with the alert role', async () => {
  await render(<Banner tone="error" message="Invalid credentials" />);

  const message = screen.getByText('Invalid credentials');
  expect(message.parent).toHaveProp('accessibilityRole', 'alert');
});

test('shows success messages without the alert role', async () => {
  await render(<Banner tone="success" message="Password updated" />);

  const message = screen.getByText('Password updated');
  expect(message.parent).not.toHaveProp('accessibilityRole', 'alert');
  expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
});
