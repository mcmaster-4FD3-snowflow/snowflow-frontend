import { render, screen, userEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ManagerSettingsScreen from '@/app/(app)/(tabs)/settings';
import { useAuth } from '@/features/auth/AuthProvider';
import { SUPPORT_EMAIL, SUPPORT_PHONE } from '@/features/manager/components/SupportModal';

jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: jest.fn() }));

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function Wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

beforeEach(() => {
  jest.mocked(useAuth).mockReturnValue({
    session: null,
    profile: null,
    isLoading: false,
    isProfileLoading: false,
    signIn: jest.fn(),
    signOut: jest.fn(),
    sendPasswordReset: jest.fn(),
    updatePassword: jest.fn(),
  });
});

test('opens the signed-in reset password screen', async () => {
  const user = userEvent.setup();
  await render(<ManagerSettingsScreen />, { wrapper: Wrapper });

  await user.press(screen.getByText('Reset Password'));

  expect(router.push).toHaveBeenCalledWith('/reset-password?from=settings');
});

test('shows support contact details and closes from OK', async () => {
  const user = userEvent.setup();
  await render(<ManagerSettingsScreen />, { wrapper: Wrapper });

  await user.press(screen.getByText('Support'));

  expect(screen.getByText(SUPPORT_EMAIL)).toBeOnTheScreen();
  expect(screen.getByText(SUPPORT_PHONE)).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'OK' }));

  expect(screen.queryByText(SUPPORT_EMAIL)).not.toBeOnTheScreen();
});
