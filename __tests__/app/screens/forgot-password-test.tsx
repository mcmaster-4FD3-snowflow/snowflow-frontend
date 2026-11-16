import { render, screen, userEvent } from '@testing-library/react-native';
import { renderRouter, screen as routerScreen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import ForgotPasswordScreen from '@/app/forgot-password';
import { useAuth, type AuthResult } from '@/features/auth/AuthProvider';

jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: jest.fn() }));

const sendPasswordReset = jest.fn<Promise<AuthResult>, [string]>();
const successMessage =
  'If that email belongs to a SnowFlow account, a reset link is on its way. Check your inbox and spam folder.';

beforeEach(() => {
  sendPasswordReset.mockResolvedValue({ ok: true });
  jest.mocked(useAuth).mockReturnValue({
    session: null,
    profile: null,
    isLoading: false,
    isProfileLoading: false,
    signIn: jest.fn(),
    signOut: jest.fn(),
    sendPasswordReset,
    updatePassword: jest.fn(),
  });
});

const emailInput = () => screen.getByPlaceholderText('snowflow@example.com');

test('rejects an invalid email without sending a reset', async () => {
  const user = userEvent.setup();
  await render(<ForgotPasswordScreen />);

  await user.press(screen.getByRole('button', { name: 'Send reset link' }));
  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();

  await user.type(emailInput(), 'ada@example');
  await user.press(screen.getByRole('button', { name: 'Send reset link' }));
  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();

  expect(sendPasswordReset).not.toHaveBeenCalled();
});

test('sends the reset link and shows a generic confirmation', async () => {
  let resolveReset!: (result: AuthResult) => void;
  sendPasswordReset.mockReturnValue(new Promise((resolve) => (resolveReset = resolve)));
  const user = userEvent.setup();
  await render(<ForgotPasswordScreen />);

  await user.type(emailInput(), 'ada@example.com');
  await user.press(screen.getByRole('button', { name: 'Send reset link' }));

  expect(sendPasswordReset).toHaveBeenCalledTimes(1);
  expect(sendPasswordReset).toHaveBeenCalledWith('ada@example.com');
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();
  expect(emailInput()).toBeDisabled();

  resolveReset({ ok: true });

  expect(await screen.findByText(successMessage)).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Resend link' })).toBeEnabled();
  expect(emailInput()).toBeEnabled();

  await user.press(screen.getByRole('button', { name: 'Resend link' }));
  expect(sendPasswordReset).toHaveBeenCalledTimes(2);
});

test('shows the AuthResult error and keeps the form usable', async () => {
  sendPasswordReset.mockResolvedValueOnce({ ok: false, message: 'Too many requests. Try again later.' });
  const user = userEvent.setup();
  await render(<ForgotPasswordScreen />);

  await user.type(emailInput(), 'ada@example.com');
  await user.press(screen.getByRole('button', { name: 'Send reset link' }));

  expect(await screen.findByText('Too many requests. Try again later.')).toBeOnTheScreen();
  expect(screen.queryByText(successMessage)).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Send reset link' })).toBeEnabled();
  expect(emailInput()).toHaveDisplayValue('ada@example.com');
});

test('links back to sign in', async () => {
  const user = userEvent.setup();
  await renderRouter(
    { 'forgot-password': ForgotPasswordScreen, 'sign-in': () => <Text>Sign in screen</Text> },
    { initialUrl: '/forgot-password' }
  );

  await user.press(routerScreen.getByRole('link', { name: 'Back to sign in' }));

  expect(await routerScreen.findByText('Sign in screen')).toBeOnTheScreen();
  expect(routerScreen).toHavePathname('/sign-in');
});
