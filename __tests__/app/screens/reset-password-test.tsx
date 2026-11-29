import { render, screen, userEvent, waitFor } from '@testing-library/react-native';
import type { Session } from '@supabase/supabase-js';
import { renderRouter, screen as routerScreen } from 'expo-router/testing-library';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

import ResetPasswordScreen from '@/app/reset-password';
import { useAuth, type AuthResult } from '@/features/auth/AuthProvider';
import { MIN_PASSWORD_LENGTH } from '@/lib/validation';
import { makeSession } from '@test-utils/factories';

jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: jest.fn() }));

const updatePassword = jest.fn<Promise<AuthResult>, [string]>();
const validPassword = 'p'.repeat(MIN_PASSWORD_LENGTH);

function mockAuth(session: Session | null = makeSession()) {
  jest.mocked(useAuth).mockReturnValue({
    session,
    profile: null,
    isLoading: false,
    isProfileLoading: false,
    signIn: jest.fn(),
    signOut: jest.fn(),
    sendPasswordReset: jest.fn(),
    updatePassword,
  });
}

beforeEach(() => {
  updatePassword.mockResolvedValue({ ok: true });
  jest.mocked(useLocalSearchParams).mockReturnValue({});
  mockAuth();
});

const passwordInput = () => screen.getByPlaceholderText(`At least ${MIN_PASSWORD_LENGTH} characters`);
const confirmationInput = () => screen.getByPlaceholderText('Re-enter your new password');

async function fillAndSubmit(password: string, confirmation: string) {
  const user = userEvent.setup();
  await user.type(passwordInput(), password);
  await user.type(confirmationInput(), confirmation);
  await user.press(screen.getByRole('button', { name: 'Update password' }));
  return user;
}

test('enforces the minimum password length', async () => {
  await render(<ResetPasswordScreen />);

  const tooShort = 'p'.repeat(MIN_PASSWORD_LENGTH - 1);
  await fillAndSubmit(tooShort, tooShort);

  expect(screen.getByText(`Use at least ${MIN_PASSWORD_LENGTH} characters.`)).toBeOnTheScreen();
  expect(updatePassword).not.toHaveBeenCalled();
});

test('requires both passwords to match', async () => {
  await render(<ResetPasswordScreen />);

  await fillAndSubmit(validPassword, `${validPassword}x`);

  expect(screen.getByText('Both passwords must match.')).toBeOnTheScreen();
  expect(updatePassword).not.toHaveBeenCalled();
});

test('updates the password and replaces the route on success', async () => {
  let resolveUpdate!: (result: AuthResult) => void;
  updatePassword.mockReturnValue(new Promise((resolve) => (resolveUpdate = resolve)));
  await render(<ResetPasswordScreen />);

  await fillAndSubmit(validPassword, validPassword);

  expect(updatePassword).toHaveBeenCalledTimes(1);
  expect(updatePassword).toHaveBeenCalledWith(validPassword);
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();
  expect(passwordInput()).toBeDisabled();
  expect(confirmationInput()).toBeDisabled();
  expect(router.replace).not.toHaveBeenCalled();

  resolveUpdate({ ok: true });

  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
});

test('shows the AuthResult error and stays on the screen', async () => {
  updatePassword.mockResolvedValueOnce({ ok: false, message: 'New password should be different.' });
  await render(<ResetPasswordScreen />);

  await fillAndSubmit(validPassword, validPassword);

  expect(await screen.findByText('New password should be different.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Update password' })).toBeEnabled();
  expect(router.replace).not.toHaveBeenCalled();
});

test('shows the expired-link state without a recovery session', async () => {
  mockAuth(null);
  const user = userEvent.setup();
  await renderRouter(
    { 'reset-password': ResetPasswordScreen, 'forgot-password': () => <Text>Forgot password screen</Text> },
    { initialUrl: '/reset-password' }
  );

  expect(
    routerScreen.getByText('This reset link is invalid or has expired. Request a new one to continue.')
  ).toBeOnTheScreen();
  expect(routerScreen.queryByPlaceholderText('Re-enter your new password')).not.toBeOnTheScreen();

  await user.press(routerScreen.getByRole('link', { name: 'Request a new link' }));

  expect(await routerScreen.findByText('Forgot password screen')).toBeOnTheScreen();
});

describe('demo mode', () => {
  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ demo: 'true' });
  });

  test('requires the demo verification code before showing the password form', async () => {
    const user = userEvent.setup();
    await render(<ResetPasswordScreen />);
    const codeInput = screen.getByPlaceholderText('6-digit code');

    await user.type(codeInput, '12a3456');
    expect(codeInput).toHaveDisplayValue('123456');
    await user.press(screen.getByRole('button', { name: 'Verify code' }));
    expect(screen.getByText('That verification code is incorrect.')).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('Re-enter your new password')).not.toBeOnTheScreen();

    await user.clear(codeInput);
    await user.type(codeInput, '111111');
    await user.press(screen.getByRole('button', { name: 'Verify code' }));
    expect(screen.queryByText('That verification code is incorrect.')).not.toBeOnTheScreen();

    await fillAndSubmit(validPassword, validPassword);

    expect(updatePassword).toHaveBeenCalledWith(validPassword);
    expect(router.replace).toHaveBeenCalledWith('/more');
  });

  test('cancel returns to the More tab', async () => {
    const user = userEvent.setup();
    await render(<ResetPasswordScreen />);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(router.replace).toHaveBeenCalledWith('/more');
    expect(updatePassword).not.toHaveBeenCalled();
  });
});

describe('from settings', () => {
  beforeEach(() => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ from: 'settings' });
  });

  test('shows the password form without a verification code', async () => {
    await render(<ResetPasswordScreen />);

    expect(screen.getByText('Choose a new password')).toBeOnTheScreen();
    expect(screen.queryByPlaceholderText('6-digit code')).not.toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeOnTheScreen();
  });

  test('updates the password and returns to Settings', async () => {
    await render(<ResetPasswordScreen />);

    await fillAndSubmit(validPassword, validPassword);

    expect(updatePassword).toHaveBeenCalledWith(validPassword);
    expect(router.replace).toHaveBeenCalledWith('/settings');
  });

  test('cancel returns to Settings', async () => {
    const user = userEvent.setup();
    await render(<ResetPasswordScreen />);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(router.replace).toHaveBeenCalledWith('/settings');
    expect(updatePassword).not.toHaveBeenCalled();
  });
});
