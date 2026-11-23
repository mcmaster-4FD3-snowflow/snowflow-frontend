import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { unregisterManagerWebPush } from '@/features/push/managerWebPush';
import { passwordResetRedirectUrl } from '@/lib/authLinking';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

import { describeAuthError } from './errors';

export type AuthResult = { ok: true } | { ok: false; message: string };

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  /** True until the persisted session has been restored. */
  isLoading: boolean;
  isProfileLoading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = use(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Keyed by user so a stale profile is never shown after the session changes.
  const [loadedProfile, setLoadedProfile] = useState<{
    userId: string;
    profile: Profile | null;
  } | null>(null);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) {
        return;
      }
      setSession(data.session);
      setIsLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;
  const profile = loadedProfile?.userId === userId ? loadedProfile.profile : null;
  const isProfileLoading = userId !== null && loadedProfile?.userId !== userId;

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;

    void supabase
      .from('Profile')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) {
          return;
        }
        if (error) {
          console.warn('Could not load profile:', error.message);
        }
        setLoadedProfile({ userId, profile: data ?? null });
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      return error ? { ok: false, message: describeAuthError(error) } : { ok: true };
    } catch (error) {
      return { ok: false, message: describeAuthError(error) };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await unregisterManagerWebPush();
    } catch (error) {
      console.warn('Manager web push unregister failed:', error);
    }
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.warn('Sign out failed:', error);
    }
    setSession(null);
    setLoadedProfile(null);
  }, []);

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: passwordResetRedirectUrl(),
      });
      return error ? { ok: false, message: describeAuthError(error) } : { ok: true };
    } catch (error) {
      return { ok: false, message: describeAuthError(error) };
    }
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    try {
      const { error } = await supabase.auth.updateUser({ password });
      return error ? { ok: false, message: describeAuthError(error) } : { ok: true };
    } catch (error) {
      return { ok: false, message: describeAuthError(error) };
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      isLoading,
      isProfileLoading,
      signIn,
      signOut,
      sendPasswordReset,
      updatePassword,
    }),
    [session, profile, isLoading, isProfileLoading, signIn, signOut, sendPasswordReset, updatePassword]
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
