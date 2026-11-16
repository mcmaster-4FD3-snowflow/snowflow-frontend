import type { Session } from '@supabase/supabase-js';

import type { Profile } from '@/types/database';

type AuthListener = (event: string, session: Session | null) => void;

/**
 * Fake Supabase client covering the surface the app uses.
 * Usage: `jest.mock('@/lib/supabase', () => ({ supabase: require('@test-utils/supabaseMock').createSupabaseMock() }));`
 */
export function createSupabaseMock() {
  const listeners = new Set<AuthListener>();
  const unsubscribe = jest.fn();
  const query = {
    select: jest.fn(),
    eq: jest.fn(),
    maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);

  const auth = {
    getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
    onAuthStateChange: jest.fn((listener: AuthListener) => {
      listeners.add(listener);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              listeners.delete(listener);
              unsubscribe();
            },
          },
        },
      };
    }),
    signInWithPassword: jest.fn().mockResolvedValue({ data: {}, error: null }),
    signOut: jest.fn().mockResolvedValue({ error: null }),
    resetPasswordForEmail: jest.fn().mockResolvedValue({ data: {}, error: null }),
    updateUser: jest.fn().mockResolvedValue({ data: {}, error: null }),
    exchangeCodeForSession: jest.fn().mockResolvedValue({ data: {}, error: null }),
    startAutoRefresh: jest.fn(),
    stopAutoRefresh: jest.fn(),
  };

  return {
    auth,
    from: jest.fn(() => query),
    /** Test controls (not part of the Supabase API). */
    mock: {
      query,
      unsubscribe,
      emitAuthChange(session: Session | null, event = 'SIGNED_IN') {
        listeners.forEach((listener) => listener(event, session));
      },
      signIn(session: Session, profile: Profile | null) {
        auth.getSession.mockResolvedValue({ data: { session }, error: null });
        query.maybeSingle.mockResolvedValue({ data: profile, error: null });
      },
    },
  };
}

export type SupabaseMock = ReturnType<typeof createSupabaseMock>;
