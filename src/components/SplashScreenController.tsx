import { SplashScreen } from 'expo-router';

import { useAuth } from '@/features/auth/AuthProvider';

void SplashScreen.preventAutoHideAsync();

/** Holds the splash screen until the persisted session is restored, so the
 *  sign-in screen never flashes for an already-signed-in user. */
export function SplashScreenController() {
  const { isLoading } = useAuth();

  if (!isLoading) {
    SplashScreen.hide();
  }

  return null;
}
