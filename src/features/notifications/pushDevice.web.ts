// Web push: managers register the browser's PushSubscription with the backend, which adds it
// to Azure Notification Hubs. public/push-sw.js shows the notifications.
//
// Web Push only works on https (or http://localhost) and needs the service worker file to be
// served from the site root, which Expo does for anything in public/.
import { apiDelete, apiPost } from '@/lib/api';
import type { UserRole } from '@/types/database';

import { getInstallationId } from './installationId';

export type PushPermission = 'granted' | 'prompt' | 'denied' | 'unsupported';

/** The backend only sends web pushes to managers. */
export const pushRole: UserRole = 'manager';

/** Browsers (Safari, Firefox) only allow the permission prompt from a user gesture. */
export const promptOnSignIn = false;

const SERVICE_WORKER_URL = '/push-sw.js';

// The public key of the hub's VAPID credentials (Azure portal > Notification Hub > Browser).
const vapidPublicKey = process.env.EXPO_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;

// Whether this page load registered the browser, so sign-out only calls the backend when needed.
let isRegistered = false;

// False during static rendering (no window), in browsers without Web Push, or when the VAPID key
// isn't configured. Push then reports 'unsupported' and the UI hides the Notifications row.
function isSupported(): boolean {
  return (
    !!vapidPublicKey &&
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function toPermission(permission: NotificationPermission): PushPermission {
  return permission === 'default' ? 'prompt' : permission;
}

export async function getPushPermission(): Promise<PushPermission> {
  return isSupported() ? toPermission(Notification.permission) : 'unsupported';
}

/** Call straight from a click handler, before any other await. */
export async function requestPushPermission(): Promise<PushPermission> {
  return isSupported() ? toPermission(await Notification.requestPermission()) : 'unsupported';
}

// The VAPID key is URL-safe base64; pushManager.subscribe() needs the raw bytes.
function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

/** Registers this browser for the signed-in manager. Returns a cleanup (nothing to clean on web). */
export async function registerPushDevice(): Promise<() => void> {
  if (!isSupported()) {
    return () => {};
  }

  // The service worker receives pushes even when no SnowFlow tab is open.
  await navigator.serviceWorker.register(SERVICE_WORKER_URL, { scope: '/' });
  const registration = await navigator.serviceWorker.ready;
  // Reuse the browser's existing subscription if there is one; otherwise create it.
  // userVisibleOnly: browsers require every push to show a notification.
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapidPublicKey!),
    }));

  const { endpoint, keys } = subscription.toJSON();
  if (!endpoint || !keys?.p256dh || !keys.auth) {
    throw new Error('Browser returned an incomplete push subscription.');
  }

  // endpoint is the browser vendor's push URL; p256dh and auth let Azure encrypt the message.
  await apiPost<void>('/manager/devices', {
    installation_id: getInstallationId(),
    subscription: { endpoint, p256dh: keys.p256dh, auth: keys.auth },
  });
  isRegistered = true;
  return () => {};
}

/** Stops pushes to this browser, e.g. before signing out. Never throws. */
export async function unregisterPushDevice(): Promise<void> {
  if (!isRegistered) {
    return;
  }
  try {
    await apiDelete<void>(`/manager/devices/${encodeURIComponent(getInstallationId())}`);
    isRegistered = false;
  } catch (error) {
    console.warn('Could not unregister push device:', error);
  }
}
