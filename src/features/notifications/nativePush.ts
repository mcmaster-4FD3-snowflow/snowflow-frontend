// Native push: drivers register their FCM token with the backend, which adds it to Azure
// Notification Hubs. Loaded through pushDevice.ts on Android only, never in Expo Go.
//
// Android shows notifications itself when the app is in the background or closed; the handler
// below covers the app being open. Needs google-services.json in the build, or
// getDevicePushTokenAsync() fails with "Default FirebaseApp is not initialized".
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { apiDelete, apiPost } from '@/lib/api';

import { getInstallationId } from './installationId';

export type PushPermission = 'granted' | 'prompt' | 'denied' | 'unsupported';

// Show pushes as banners while the app is open, too.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Whether this app session registered the device, so sign-out only calls the backend when needed.
let isRegistered = false;

// 'prompt' means we may still show the system dialog; 'denied' means the user must change it
// in Android Settings (NotificationSettings shows an "Open Settings" button for that).
function toPermission(status: Notifications.NotificationPermissionsStatus): PushPermission {
  if (status.granted) {
    return 'granted';
  }
  return status.canAskAgain ? 'prompt' : 'denied';
}

// Android 8+ needs a notification channel; users can mute it under the app's notification
// settings. The backend sends no channel id, so 'default' is also set as FCM's default channel
// by the expo-notifications plugin in app.config.ts.
async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Route updates',
      // eslint-disable-next-line import/namespace -- exported through a re-export the rule can't follow.
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

export async function getPushPermission(): Promise<PushPermission> {
  return toPermission(await Notifications.getPermissionsAsync());
}

export async function requestPushPermission(): Promise<PushPermission> {
  // Android 13+ only shows the permission prompt once a channel exists.
  await ensureAndroidChannel();
  return toPermission(await Notifications.requestPermissionsAsync());
}

// The backend adds the driver's profile id (from the auth token), so the body only identifies
// the device. Sending the same installation_id again replaces the old registration.
async function sendToken(token: Notifications.DevicePushToken): Promise<void> {
  await apiPost<void>('/driver/devices', {
    installation_id: getInstallationId(),
    push_token: token.data,
  });
  isRegistered = true;
}

/** Registers this device for the signed-in driver. Returns a cleanup for the token listener. */
export async function registerPushDevice(): Promise<() => void> {
  await ensureAndroidChannel();
  // Native FCM token, not an Expo push token: the hub talks to FCM directly.
  await sendToken(await Notifications.getDevicePushTokenAsync());

  // FCM can rotate the token at any time; re-register so pushes keep reaching this device.
  const subscription = Notifications.addPushTokenListener((token) => {
    sendToken(token).catch((error: unknown) => console.warn('Could not update push token:', error));
  });
  return () => subscription.remove();
}

/** Stops pushes to this device, e.g. before signing out. Never throws. */
export async function unregisterPushDevice(): Promise<void> {
  if (!isRegistered) {
    return;
  }
  try {
    await apiDelete<void>(`/driver/devices/${encodeURIComponent(getInstallationId())}`);
    isRegistered = false;
  } catch (error) {
    console.warn('Could not unregister push device:', error);
  }
}
