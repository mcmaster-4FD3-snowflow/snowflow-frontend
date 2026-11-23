import { renderHook } from '@testing-library/react-native';

import { useAuth } from '@/features/auth/AuthProvider';
import { registerManagerWebPush } from '@/features/push/managerWebPush';
import { useManagerWebPush } from '@/features/push/useManagerWebPush';
import type { Profile } from '@/types/database';
import { makeProfile } from '@test-utils/factories';

jest.mock('@/features/auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('@/features/push/managerWebPush', () => ({
  registerManagerWebPush: jest.fn(),
}));

function mockAuth(profile: Profile | null) {
  jest.mocked(useAuth).mockReturnValue({
    session: null,
    profile,
    isLoading: false,
    isProfileLoading: false,
    signIn: jest.fn(),
    signOut: jest.fn(),
    sendPasswordReset: jest.fn(),
    updatePassword: jest.fn(),
  });
}

test('registers web push when a manager profile is loaded', async () => {
  const profile = makeProfile('manager');
  mockAuth(profile);
  jest.mocked(registerManagerWebPush).mockResolvedValue(undefined);

  await renderHook(() => useManagerWebPush());

  expect(registerManagerWebPush).toHaveBeenCalledTimes(1);
  expect(registerManagerWebPush).toHaveBeenCalledWith(profile);
});

test('does not register web push for a driver profile', async () => {
  mockAuth(makeProfile('driver'));

  await renderHook(() => useManagerWebPush());

  expect(registerManagerWebPush).not.toHaveBeenCalled();
});
