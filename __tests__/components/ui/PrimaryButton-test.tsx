import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { PrimaryButton } from '@/components/ui/PrimaryButton';

test('calls onPress when pressed', async () => {
  const user = userEvent.setup();
  const onPress = jest.fn();
  await render(<PrimaryButton label="Sign in" onPress={onPress} />);

  const button = screen.getByRole('button', { name: 'Sign in' });
  expect(button).toBeEnabled();
  expect(button).not.toBeBusy();

  await user.press(button);

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('exposes disabled state and ignores presses when disabled', async () => {
  const onPress = jest.fn();
  await render(<PrimaryButton label="Sign in" onPress={onPress} disabled />);

  const button = screen.getByRole('button', { name: 'Sign in' });
  expect(button).toBeDisabled();
  expect(button).not.toBeBusy();

  await fireEvent.press(button);

  expect(onPress).not.toHaveBeenCalled();
});

test('shows a busy, disabled button without its label while loading', async () => {
  const onPress = jest.fn();
  await render(<PrimaryButton label="Sign in" onPress={onPress} loading />);

  const button = screen.getByRole('button', { busy: true });
  expect(button).toBeDisabled();
  expect(screen.queryByText('Sign in')).not.toBeOnTheScreen();

  await fireEvent.press(button);

  expect(onPress).not.toHaveBeenCalled();
});
