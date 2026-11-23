import { AuthError, type Session } from '@supabase/supabase-js';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AuthProvider, useAuth } from '@/features/auth/AuthProvider';
import { unregisterManagerWebPush } from '@/features/push/managerWebPush';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';
import { makeProfile, makeSession } from '@test-utils/factories';
import type { SupabaseMock } from '@test-utils/supabaseMock';

jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));
jest.mock('@/lib/authLinking', () => ({ passwordResetRedirectUrl: jest.fn(() => 'snowflow://reset-password') }));
jest.mock('@/features/push/managerWebPush', () => ({
  unregisterManagerWebPush: jest.fn(),
}));

const mockSupabase = supabase as unknown as SupabaseMock;
const { auth, mock } = mockSupabase;

type ProfileResult = { data: Profile | null; error: { message: string } | null };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

let warnSpy: jest.SpyInstance;

beforeEach(() => {
  warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
  mock.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
  auth.signOut.mockResolvedValue({ error: null });
  jest.mocked(unregisterManagerWebPush).mockResolvedValue(undefined);
  auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  auth.updateUser.mockResolvedValue({ data: {}, error: null });
});

test('useAuth throws outside <AuthProvider>', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(renderHook(() => useAuth())).rejects.toThrow('useAuth must be used inside <AuthProvider>');
});

test('stays loading until the persisted session is restored', async () => {
  const getSession = deferred<{ data: { session: Session | null }; error: null }>();
  auth.getSession.mockReturnValue(getSession.promise);

  const { result } = await renderAuth();

  expect(result.current.isLoading).toBe(true);
  expect(result.current.session).toBeNull();

  await act(async () => {
    getSession.resolve({ data: { session: null }, error: null });
  });

  expect(result.current.isLoading).toBe(false);
  expect(result.current.session).toBeNull();
  expect(result.current.isProfileLoading).toBe(false);
  expect(mockSupabase.from).not.toHaveBeenCalled();
});

test('restores the session and loads the matching profile', async () => {
  const session = makeSession('user-1');
  const profile = makeProfile('manager', { id: 'user-1' });
  mock.signIn(session, profile);

  const { result } = await renderAuth();

  await waitFor(() => expect(result.current.profile).toEqual(profile));
  expect(result.current.session).toEqual(session);
  expect(result.current.isLoading).toBe(false);
  expect(result.current.isProfileLoading).toBe(false);
  expect(mockSupabase.from).toHaveBeenCalledWith('Profile');
  expect(mock.query.select).toHaveBeenCalledWith('*');
  expect(mock.query.eq).toHaveBeenCalledWith('id', 'user-1');
});

test('follows auth state changes', async () => {
  const profile = makeProfile();
  mock.query.maybeSingle.mockResolvedValue({ data: profile, error: null });
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.isLoading).toBe(false));

  const session = makeSession('user-1');
  await act(async () => {
    mock.emitAuthChange(session);
  });

  expect(result.current.session).toEqual(session);
  await waitFor(() => expect(result.current.profile).toEqual(profile));

  await act(async () => {
    mock.emitAuthChange(null, 'SIGNED_OUT');
  });

  expect(result.current.session).toBeNull();
  expect(result.current.profile).toBeNull();
  expect(result.current.isProfileLoading).toBe(false);
});

test('reports isProfileLoading while the profile request is pending', async () => {
  const profileRequest = deferred<ProfileResult>();
  const profile = makeProfile();
  auth.getSession.mockResolvedValue({ data: { session: makeSession('user-1') }, error: null });
  mock.query.maybeSingle.mockReturnValue(profileRequest.promise);

  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.session).not.toBeNull());

  expect(result.current.isProfileLoading).toBe(true);
  expect(result.current.profile).toBeNull();

  await act(async () => {
    profileRequest.resolve({ data: profile, error: null });
  });

  expect(result.current.isProfileLoading).toBe(false);
  expect(result.current.profile).toEqual(profile);
});

test('falls back to a null profile when the profile request fails', async () => {
  mock.signIn(makeSession('user-1'), null);
  mock.query.maybeSingle.mockResolvedValue({ data: null, error: { message: 'permission denied' } });

  const { result } = await renderAuth();

  await waitFor(() => expect(result.current.isProfileLoading).toBe(false));
  expect(result.current.session).not.toBeNull();
  expect(result.current.profile).toBeNull();
  expect(warnSpy).toHaveBeenCalledWith('Could not load profile:', 'permission denied');
});

test('never exposes the previous user profile after switching users', async () => {
  const firstProfile = makeProfile('driver', { id: 'user-1' });
  const secondProfile = makeProfile('manager', { id: 'user-2', email: 'manager@example.com' });
  mock.signIn(makeSession('user-1'), firstProfile);
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.profile).toEqual(firstProfile));

  const secondRequest = deferred<ProfileResult>();
  mock.query.maybeSingle.mockReturnValue(secondRequest.promise);
  await act(async () => {
    mock.emitAuthChange(makeSession('user-2'));
  });

  expect(result.current.session?.user.id).toBe('user-2');
  expect(result.current.profile).toBeNull();
  expect(result.current.isProfileLoading).toBe(true);
  expect(mock.query.eq).toHaveBeenLastCalledWith('id', 'user-2');

  await act(async () => {
    secondRequest.resolve({ data: secondProfile, error: null });
  });

  expect(result.current.profile).toEqual(secondProfile);
  expect(result.current.isProfileLoading).toBe(false);
});

test('ignores a profile response for a user who is no longer signed in', async () => {
  const firstRequest = deferred<ProfileResult>();
  const secondProfile = makeProfile('manager', { id: 'user-2' });
  auth.getSession.mockResolvedValue({ data: { session: makeSession('user-1') }, error: null });
  mock.query.maybeSingle.mockReturnValueOnce(firstRequest.promise).mockResolvedValueOnce({
    data: secondProfile,
    error: null,
  });
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.session?.user.id).toBe('user-1'));

  await act(async () => {
    mock.emitAuthChange(makeSession('user-2'));
  });
  await waitFor(() => expect(result.current.profile).toEqual(secondProfile));

  await act(async () => {
    firstRequest.resolve({ data: makeProfile('driver', { id: 'user-1' }), error: null });
  });

  expect(result.current.profile).toEqual(secondProfile);
});

test('signIn normalizes the email and reports success', async () => {
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.signIn('  Driver@Example.COM ', 'hunter22');
  });

  expect(outcome).toEqual({ ok: true });
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'driver@example.com', password: 'hunter22' });
});

test('signIn maps Supabase auth errors to friendly copy', async () => {
  auth.signInWithPassword.mockResolvedValue({
    data: {},
    error: new AuthError('Invalid login credentials', 400, 'invalid_credentials'),
  });
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.signIn('driver@example.com', 'wrong');
  });

  expect(outcome).toEqual({ ok: false, message: 'Incorrect email or password.' });
});

test('signIn reports a failure when the request throws', async () => {
  auth.signInWithPassword.mockRejectedValue(new TypeError('Network request failed'));
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.signIn('driver@example.com', 'secret');
  });

  expect(outcome).toEqual({ ok: false, message: "Can't reach SnowFlow. Check your connection and try again." });
});

test('signOut unregisters web push before signing out of Supabase', async () => {
  const profile = makeProfile();
  mock.signIn(makeSession('user-1'), profile);
  const order: string[] = [];
  jest.mocked(unregisterManagerWebPush).mockImplementation(async () => {
    order.push('unregister');
  });
  auth.signOut.mockImplementation(async () => {
    order.push('signOut');
    return { error: null };
  });
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.profile).toEqual(profile));

  await act(async () => {
    await result.current.signOut();
  });

  expect(order).toEqual(['unregister', 'signOut']);
  expect(result.current.session).toBeNull();
  expect(result.current.profile).toBeNull();
});

test('signOut still completes when unregister throws', async () => {
  const profile = makeProfile();
  mock.signIn(makeSession('user-1'), profile);
  jest.mocked(unregisterManagerWebPush).mockRejectedValue(new Error('hub down'));
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.profile).toEqual(profile));

  await act(async () => {
    await result.current.signOut();
  });

  expect(auth.signOut).toHaveBeenCalledTimes(1);
  expect(result.current.session).toBeNull();
  expect(result.current.profile).toBeNull();
  expect(warnSpy).toHaveBeenCalledWith('Manager web push unregister failed:', expect.any(Error));
});

test('signOut clears the session and profile even when Supabase rejects', async () => {
  const profile = makeProfile();
  mock.signIn(makeSession('user-1'), profile);
  auth.signOut.mockRejectedValue(new Error('offline'));
  const { result } = await renderAuth();
  await waitFor(() => expect(result.current.profile).toEqual(profile));

  await act(async () => {
    await result.current.signOut();
  });

  expect(unregisterManagerWebPush).toHaveBeenCalled();
  expect(auth.signOut).toHaveBeenCalledTimes(1);
  expect(result.current.session).toBeNull();
  expect(result.current.profile).toBeNull();
  expect(warnSpy).toHaveBeenCalledWith('Sign out failed:', expect.any(Error));
});

test('sendPasswordReset normalizes the email and passes the reset redirect', async () => {
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.sendPasswordReset(' Ada@Example.com ');
  });

  expect(outcome).toEqual({ ok: true });
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('ada@example.com', {
    redirectTo: 'snowflow://reset-password',
  });
});

test('sendPasswordReset reports rate limiting', async () => {
  auth.resetPasswordForEmail.mockResolvedValue({
    data: {},
    error: new AuthError('Too many emails', 429, 'over_email_send_rate_limit'),
  });
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.sendPasswordReset('ada@example.com');
  });

  expect(outcome).toEqual({ ok: false, message: 'Too many requests. Wait a few minutes and try again.' });
});

test('updatePassword sends the new password and reports success', async () => {
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.updatePassword('new-Password1');
  });

  expect(outcome).toEqual({ ok: true });
  expect(auth.updateUser).toHaveBeenCalledWith({ password: 'new-Password1' });
});

test.each([
  [
    'an auth error',
    () => auth.updateUser.mockResolvedValue({ data: {}, error: new AuthError('Weak', 422, 'weak_password') }),
    'Choose a stronger password.',
  ],
  [
    'a thrown error',
    () => auth.updateUser.mockRejectedValue(new Error('boom')),
    'Something went wrong. Please try again.',
  ],
])('updatePassword reports %s', async (_label, arrange, message) => {
  arrange();
  const { result } = await renderAuth();

  let outcome: unknown;
  await act(async () => {
    outcome = await result.current.updatePassword('password');
  });

  expect(outcome).toEqual({ ok: false, message });
});

test('unsubscribes from auth changes on unmount', async () => {
  const { unmount } = await renderAuth();
  expect(auth.onAuthStateChange).toHaveBeenCalledTimes(1);

  await unmount();

  expect(mock.unsubscribe).toHaveBeenCalledTimes(1);
});
