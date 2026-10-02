import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { supabase } from './supabase';

export const PASSWORD_RESET_PATH = '/reset-password';

/** Native: `snowflow://reset-password`. Web: `<origin>/reset-password`. */
export function passwordResetRedirectUrl(): string {
  return Linking.createURL(PASSWORD_RESET_PATH);
}

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === 'string') {
    return value;
  }
  return Array.isArray(value) ? (value[0] ?? null) : null;
}

/**
 * Completes the PKCE exchange for password-recovery links on native; the web
 * build does this itself through `detectSessionInUrl`.
 *
 * PKCE keeps the code verifier on the device that requested the reset, so the
 * link has to be opened on that same device.
 */
export function useAuthDeepLinks(): void {
  const url = Linking.useURL();

  useEffect(() => {
    if (Platform.OS === 'web' || !url) {
      return;
    }

    const { queryParams } = Linking.parse(url);
    const code = firstParam(queryParams?.code);
    const errorCode = firstParam(queryParams?.error_code);

    if (errorCode) {
      // Expired or already-used link; the screen explains how to get a new one.
      router.replace(PASSWORD_RESET_PATH);
      return;
    }

    if (!code) {
      return;
    }

    let active = true;

    void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (!active) {
        return;
      }
      if (error) {
        console.warn('Could not complete the auth link:', error.message);
      }
      router.replace(PASSWORD_RESET_PATH);
    });

    return () => {
      active = false;
    };
  }, [url]);
}
