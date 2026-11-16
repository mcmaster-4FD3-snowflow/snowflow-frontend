import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { renderRouter, screen as routerScreen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import SignInScreen from '@/app/sign-in';
import { useAuth, type AuthResult } from '@/features/auth/AuthProvider';
import { getRememberedEmail, setRememberedEmail } from '@/features/auth/rememberedEmail';

jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('@/features/auth/rememberedEmail', () => ({
  getRememberedEmail: jest.fn(),
  setRememberedEmail: jest.fn(),
}));

const signIn = jest.fn<Promise<AuthResult>, [string, string]>();

beforeEach(() => {
  signIn.mockResolvedValue({ ok: true });
  jest.mocked(getRememberedEmail).mockReturnValue(null);
  jest.mocked(useAuth).mockReturnValue({
    session: null,
    profile: null,
    isLoading: false,
    isProfileLoading: false,
    signIn,
    signOut: jest.fn(),
    sendPasswordReset: jest.fn(),
    updatePassword: jest.fn(),
  });
});

const emailInput = () => screen.getByPlaceholderText('snowflow@example.com');
const passwordInput = () => screen.getByPlaceholderText('Enter your password');

test('starts empty with remember me unchecked when no email is remembered', async () => {
  await render(<SignInScreen />);

  expect(emailInput()).toHaveDisplayValue('');
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).not.toBeChecked();
});

test('prefills the remembered email and keeps remember me checked', async () => {
  jest.mocked(getRememberedEmail).mockReturnValue('saved@example.com');

  await render(<SignInScreen />);

  expect(emailInput()).toHaveDisplayValue('saved@example.com');
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).toBeChecked();
});

test('validates the email and password before calling signIn', async () => {
  const user = userEvent.setup();
  await render(<SignInScreen />);
  expect(screen.queryByText('Enter a valid email address.')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();

  await user.type(emailInput(), 'not-an-email');
  await user.press(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();

  await user.clear(emailInput());
  await user.type(emailInput(), 'ada@example.com');
  await user.press(screen.getByRole('button', { name: 'Sign In' }));
  expect(screen.getByText('Enter your password.')).toBeOnTheScreen();
  expect(screen.queryByText('Enter a valid email address.')).not.toBeOnTheScreen();

  expect(signIn).not.toHaveBeenCalled();
});

test('signs in, shows a busy button while pending, and remembers the normalized email', async () => {
  let resolveSignIn!: (result: AuthResult) => void;
  signIn.mockReturnValue(new Promise((resolve) => (resolveSignIn = resolve)));
  const user = userEvent.setup();
  await render(<SignInScreen />);

  await user.type(emailInput(), ' Ada@Example.com ');
  await user.type(passwordInput(), 'secret-pass');
  await user.press(screen.getByRole('checkbox', { name: 'Remember me' }));
  await user.press(screen.getByRole('button', { name: 'Sign In' }));

  expect(signIn).toHaveBeenCalledTimes(1);
  expect(signIn).toHaveBeenCalledWith(' Ada@Example.com ', 'secret-pass');
  expect(screen.getByRole('button', { busy: true })).toBeDisabled();
  expect(emailInput()).toBeDisabled();
  expect(passwordInput()).toBeDisabled();
  expect(setRememberedEmail).not.toHaveBeenCalled();

  resolveSignIn({ ok: true });

  await waitFor(() => expect(setRememberedEmail).toHaveBeenCalledWith('ada@example.com'));
});

test('clears the remembered email when remember me is unchecked', async () => {
  jest.mocked(getRememberedEmail).mockReturnValue('saved@example.com');
  const user = userEvent.setup();
  await render(<SignInScreen />);

  await user.press(screen.getByRole('checkbox', { name: 'Remember me' }));
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).not.toBeChecked();
  await user.type(passwordInput(), 'secret-pass');
  await user.press(screen.getByRole('button', { name: 'Sign In' }));

  expect(signIn).toHaveBeenCalledWith('saved@example.com', 'secret-pass');
  expect(setRememberedEmail).toHaveBeenCalledWith(null);
});

test('submits from the password keyboard action', async () => {
  const user = userEvent.setup();
  await render(<SignInScreen />);

  await user.type(emailInput(), 'ada@example.com');
  await user.type(passwordInput(), 'secret-pass');
  await fireEvent(passwordInput(), 'submitEditing');

  expect(signIn).toHaveBeenCalledWith('ada@example.com', 'secret-pass');
});

test('shows the AuthResult error and lets the user retry', async () => {
  signIn.mockResolvedValueOnce({ ok: false, message: 'Incorrect email or password.' });
  const user = userEvent.setup();
  await render(<SignInScreen />);

  await user.type(emailInput(), 'ada@example.com');
  await user.type(passwordInput(), 'wrong-pass');
  await user.press(screen.getByRole('button', { name: 'Sign In' }));

  expect(await screen.findByText('Incorrect email or password.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sign In' })).toBeEnabled();
  expect(passwordInput()).toBeEnabled();
  expect(setRememberedEmail).not.toHaveBeenCalled();

  await user.press(screen.getByRole('button', { name: 'Sign In' }));

  expect(signIn).toHaveBeenCalledTimes(2);
  expect(screen.queryByText('Incorrect email or password.')).not.toBeOnTheScreen();
});

test('links to the forgot password screen', async () => {
  const user = userEvent.setup();
  await renderRouter(
    { 'sign-in': SignInScreen, 'forgot-password': () => <Text>Forgot password screen</Text> },
    { initialUrl: '/sign-in' }
  );

  await user.press(routerScreen.getByRole('link', { name: 'Forgot password?' }));

  expect(await routerScreen.findByText('Forgot password screen')).toBeOnTheScreen();
  expect(routerScreen).toHavePathname('/forgot-password');
});
