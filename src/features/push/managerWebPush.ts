import { Platform } from 'react-native';

import { ApiError, apiDelete, apiPost } from '@/lib/api';
import { keyValueStorage } from '@/lib/keyValueStorage';
import type { Profile } from '@/types/database';

const INSTALLATION_ID_KEY = 'snowflow.manager-installation-id';

export type ManagerPushSubscription = {
  endpoint: string;
  p256dh: string;
  auth: string;
};

export function vapidKeyToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = base64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function flattenPushSubscription(
  subscription: PushSubscriptionJSON | { toJSON: () => PushSubscriptionJSON }
): ManagerPushSubscription | null {
  const json = 'toJSON' in subscription ? subscription.toJSON() : subscription;
  const endpoint = json.endpoint;
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    return null;
  }
  return { endpoint, p256dh, auth };
}

function readInstallationId(): string | null {
  if (!keyValueStorage) {
    return null;
  }
  try {
    return keyValueStorage.getItem(INSTALLATION_ID_KEY);
  } catch {
    return null;
  }
}

function getOrCreateInstallationId(): string | null {
  const existing = readInstallationId();
  if (existing) {
    return existing;
  }
  if (!keyValueStorage) {
    return null;
  }
  try {
    const installationId = crypto.randomUUID();
    keyValueStorage.setItem(INSTALLATION_ID_KEY, installationId);
    return installationId;
  } catch {
    return null;
  }
}

function canUseWebPush(): boolean {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    window.isSecureContext !== false &&
    typeof navigator !== 'undefined' &&
    !!navigator.serviceWorker &&
    typeof Notification !== 'undefined' &&
    typeof Notification.requestPermission === 'function'
  );
}

export async function registerManagerWebPush(profile: Profile): Promise<void> {
  try {
    if (Platform.OS !== 'web' || profile.role !== 'manager') {
      return;
    }

    const vapidPublicKey = process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      console.warn('Missing EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY; skipping manager web push.');
      return;
    }

    if (!canUseWebPush()) {
      console.warn('Manager web push skipped: this browser cannot subscribe.');
      return;
    }

    const installationId = getOrCreateInstallationId();
    if (!installationId) {
      console.warn('Could not persist manager installation id; skipping web push.');
      return;
    }

    await navigator.serviceWorker.register('/sw.js');
    const registration = await navigator.serviceWorker.ready;

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return;
    }

    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyToBytes(vapidPublicKey),
      }));

    const flattened = flattenPushSubscription(subscription);
    if (!flattened) {
      console.warn('Incomplete push subscription; skipping manager device registration.');
      return;
    }

    await apiPost('/manager/devices', {
      installation_id: installationId,
      subscription: flattened,
    });
  } catch (error) {
    console.warn('Manager web push registration failed:', error);
  }
}

export async function unregisterManagerWebPush(): Promise<void> {
  try {
    if (Platform.OS !== 'web') {
      return;
    }

    const installationId = readInstallationId();
    if (!installationId) {
      return;
    }

    await apiDelete(`/manager/devices/${installationId}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return;
    }
    console.warn('Manager web push unregister failed:', error);
  }
}
