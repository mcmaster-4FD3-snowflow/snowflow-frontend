import { act, renderHook } from '@testing-library/react-native';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { passwordResetRedirectUrl, useAuthDeepLinks } from '@/lib/authLinking';
import { supabase } from '@/lib/supabase';
import type { SupabaseMock } from '@test-utils/supabaseMock';

// The real `parse` needs an Expo manifest host, so a plain URL parser stands in for it.
jest.mock('expo-linking', () => ({
  useURL: jest.fn(() => null),
  createURL: jest.fn(),
  parse: (url: string) => {
    const parsed = new URL(url);
    return {
      scheme: parsed.protocol.replace(/:$/, ''),
      hostname: parsed.hostname,
      path: parsed.pathname,
      queryParams: Object.fromEntries(parsed.searchParams),
    };
  },
}));
jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));

const { auth } = supabase as unknown as SupabaseMock;
const mockedUseURL = jest.mocked(Linking.useURL);

type ExchangeResult = { data: object; error: { message: string } | null };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  mockedUseURL.mockReturnValue(null);
  auth.exchangeCodeForSession.mockResolvedValue({ data: {}, error: null });
});

test('passwordResetRedirectUrl builds a deep link to the reset screen', () => {
  jest.mocked(Linking.createURL).mockReturnValue('snowflow://reset-password');

  expect(passwordResetRedirectUrl()).toBe('snowflow://reset-password');
  expect(Linking.createURL).toHaveBeenCalledWith('/reset-password');
});

test('does nothing without an incoming URL', async () => {
  await renderHook(() => useAuthDeepLinks());

  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});

test('leaves the web build to Supabase URL detection', async () => {
  jest.replaceProperty(Platform, 'OS', 'web');
  mockedUseURL.mockReturnValue('snowflow://reset-password?code=abc123');

  await renderHook(() => useAuthDeepLinks());

  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});

test('sends expired or invalid links straight to the reset screen', async () => {
  mockedUseURL.mockReturnValue('snowflow://reset-password?error=access_denied&error_code=otp_expired&code=abc123');

  await renderHook(() => useAuthDeepLinks());

  expect(router.replace).toHaveBeenCalledWith('/reset-password');
  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
});

test('exchanges the recovery code before opening the reset screen', async () => {
  const exchange = deferred<ExchangeResult>();
  auth.exchangeCodeForSession.mockReturnValue(exchange.promise);
  mockedUseURL.mockReturnValue('snowflow://reset-password?code=abc123');

  await renderHook(() => useAuthDeepLinks());

  expect(auth.exchangeCodeForSession).toHaveBeenCalledWith('abc123');
  expect(router.replace).not.toHaveBeenCalled();

  await act(async () => {
    exchange.resolve({ data: {}, error: null });
  });

  expect(router.replace).toHaveBeenCalledWith('/reset-password');
});

test('still opens the reset screen when the exchange fails', async () => {
  const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  auth.exchangeCodeForSession.mockResolvedValue({ data: {}, error: { message: 'invalid flow state' } });
  mockedUseURL.mockReturnValue('snowflow://reset-password?code=abc123');

  await renderHook(() => useAuthDeepLinks());

  expect(router.replace).toHaveBeenCalledWith('/reset-password');
  expect(warnSpy).toHaveBeenCalledWith('Could not complete the auth link:', 'invalid flow state');
});

test('does not navigate if unmounted before the exchange finishes', async () => {
  const exchange = deferred<ExchangeResult>();
  auth.exchangeCodeForSession.mockReturnValue(exchange.promise);
  mockedUseURL.mockReturnValue('snowflow://reset-password?code=abc123');
  const { unmount } = await renderHook(() => useAuthDeepLinks());

  await unmount();
  await act(async () => {
    exchange.resolve({ data: {}, error: null });
  });

  expect(router.replace).not.toHaveBeenCalled();
});

test('ignores links without a code or error', async () => {
  mockedUseURL.mockReturnValue('snowflow://routes?tab=today');

  await renderHook(() => useAuthDeepLinks());

  expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});
