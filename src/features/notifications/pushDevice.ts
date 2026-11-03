// Native entry point for push. The web build uses pushDevice.web.ts instead (Metro picks the
// .web.ts file automatically), so both files must export the same names. Import from
// './pushDevice' everywhere; never import nativePush.ts directly.
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

import type { UserRole } from '@/types/database';

import type * as NativePush from './nativePush';

export type PushPermission = NativePush.PushPermission;

/** The backend only sends native pushes to drivers. */
export const pushRole: UserRole = 'driver';

/** Native apps can ask for permission right after sign-in; browsers need a user gesture. */
export const promptOnSignIn = true;

// Only Android (FCM) is supported; iOS has no APNs setup. Expo Go doesn't support remote push
// either (it needs a development build), so expo-notifications isn't loaded in those cases.
// When nativePush is null, every function below is a no-op and permission is 'unsupported',
// which hides the Notifications row in the UI.
const nativePush: typeof NativePush | null =
  Platform.OS !== 'android' || isRunningInExpoGo()
    ? null
    : // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./nativePush') as typeof NativePush);

export async function getPushPermission(): Promise<PushPermission> {
  return nativePush ? nativePush.getPushPermission() : 'unsupported';
}

export async function requestPushPermission(): Promise<PushPermission> {
  return nativePush ? nativePush.requestPushPermission() : 'unsupported';
}

/** Registers this device for the signed-in driver. Returns a cleanup for the token listener. */
export async function registerPushDevice(): Promise<() => void> {
  return nativePush ? nativePush.registerPushDevice() : () => {};
}

/** Stops pushes to this device, e.g. before signing out. Never throws. */
export async function unregisterPushDevice(): Promise<void> {
  await nativePush?.unregisterPushDevice();
}
