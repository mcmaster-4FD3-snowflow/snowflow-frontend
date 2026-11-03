/**
 * Push notifications — start here.
 *
 * Who gets pushes:
 *   - Drivers, on the Android app (Firebase Cloud Messaging). iOS is not set up.
 *   - Managers, on the web dashboard (browser Web Push).
 *
 * How it fits together:
 *   1. This provider (mounted in src/app/(app)/_layout.tsx) waits for a signed-in user with the
 *      right role, asks for permission, then calls registerPushDevice().
 *   2. registerPushDevice() gets this device's push address (an FCM token, or a browser push
 *      subscription) and POSTs it to our backend (/driver/devices or /manager/devices).
 *   3. The backend stores it in Azure Notification Hubs, tagged "driver:<profile id>" or
 *      "manager:<profile id>". The app never talks to Azure directly.
 *   4. To notify someone, the backend sends to that tag; Azure forwards it to FCM / the browser,
 *      and the OS (Android) or the service worker (web, public/push-sw.js) shows it.
 *   5. On sign-out, AuthProvider calls unregisterPushDevice() so the device stops getting pushes.
 *
 * Tapping a notification opens the app (Android does this itself; on web the service worker
 * focuses an open tab or opens the dashboard). There is no routing to a specific screen.
 *
 * Files:
 *   pushDevice.ts / pushDevice.web.ts  — platform entry points (Metro picks .web.ts on web)
 *   nativePush.ts                      — Android implementation (expo-notifications)
 *   installationId.ts                  — random per-device id the backend uses to replace/delete it
 *   NotificationSettings.tsx           — the "Notifications" row on the More / Settings screens
 *
 * Setup needed for pushes to work:
 *   - Android: a development/EAS build (not Expo Go) with google-services.json
 *     (GOOGLE_SERVICES_JSON in .env.local, or an EAS file env var for cloud builds).
 *   - Web: EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY set; otherwise push is reported as 'unsupported'.
 */
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { useAuth } from '@/features/auth/AuthProvider';

import {
  getPushPermission,
  promptOnSignIn,
  pushRole,
  registerPushDevice,
  requestPushPermission,
  type PushPermission,
} from './pushDevice';

type PushNotificationsValue = {
  /**
   * The OS/browser notification permission. 'unsupported' also covers Expo Go, iOS, signed-out
   * users and roles that don't get pushes on this platform (e.g. a manager on the phone app).
   */
  permission: PushPermission;
  /** Whether the backend accepted this device. Only meaningful once permission is 'granted'. */
  registration: 'pending' | 'registered' | 'failed';
  /** Asks for permission; on web, call it directly from a press handler. */
  enable: () => Promise<void>;
};

const PushNotificationsContext = createContext<PushNotificationsValue | null>(null);

/** Read push status in any screen under (app)/, e.g. to show or hide a notifications toggle. */
export function usePushNotifications(): PushNotificationsValue {
  const value = use(PushNotificationsContext);
  if (!value) {
    throw new Error('usePushNotifications must be used inside <PushNotificationsProvider>');
  }
  return value;
}

/** Registers the signed-in user's device with the backend so it receives notifications. */
export function PushNotificationsProvider({ children }: PropsWithChildren) {
  const { profile } = useAuth();
  // Only one role receives pushes per platform: drivers on the phone app, managers on web.
  const userId = profile?.role === pushRole ? profile.id : null;

  const [permission, setPermission] = useState<PushPermission>('unsupported');
  // The last registration result, keyed by user so a previous account's result is never shown.
  const [attempt, setAttempt] = useState<{ userId: string; succeeded: boolean } | null>(null);

  // Step 1: on sign-in, read the permission. The Android app also shows the system prompt here;
  // the web waits for the "Turn on notifications" button (see promptOnSignIn).
  useEffect(() => {
    if (!userId) {
      return;
    }
    let active = true;

    void (async () => {
      let next = await getPushPermission();
      if (next === 'prompt' && promptOnSignIn) {
        next = await requestPushPermission();
      }
      if (active) {
        setPermission(next);
      }
    })().catch((error: unknown) => console.warn('Could not read notification permission:', error));

    return () => {
      active = false;
    };
  }, [userId]);

  const registerUserId = permission === 'granted' ? userId : null;

  // Step 2: once permission is granted, register the device with the backend. Runs again if the
  // user changes. The cleanup stops listening for FCM token refreshes (Android).
  useEffect(() => {
    if (!registerUserId) {
      return;
    }
    let active = true;
    let cleanup: (() => void) | undefined;

    registerPushDevice()
      .then((remove) => {
        if (!active) {
          remove();
          return;
        }
        cleanup = remove;
        setAttempt({ userId: registerUserId, succeeded: true });
      })
      .catch((error: unknown) => {
        console.warn('Could not register for push notifications:', error);
        if (active) {
          setAttempt({ userId: registerUserId, succeeded: false });
        }
      });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [registerUserId]);

  // Used by the "Turn on notifications" button. Granting permission triggers step 2 above.
  const enable = useCallback(async () => {
    try {
      setPermission(await requestPushPermission());
    } catch (error) {
      console.warn('Could not request notification permission:', error);
    }
  }, []);

  const value = useMemo<PushNotificationsValue>(() => {
    const current = attempt?.userId === registerUserId ? attempt : null;
    return {
      permission: userId ? permission : 'unsupported',
      registration: !current ? 'pending' : current.succeeded ? 'registered' : 'failed',
      enable,
    };
  }, [userId, permission, registerUserId, attempt, enable]);

  return <PushNotificationsContext value={value}>{children}</PushNotificationsContext>;
}
