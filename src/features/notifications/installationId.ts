import { randomUUID } from 'expo-crypto';

import { keyValueStorage } from '@/lib/keyValueStorage';

const STORAGE_KEY = 'snowflow.push.installationId';

/**
 * A stable id for this device/browser, generated once. The backend prefixes it with the
 * user's role and id, so the same value is safe to reuse across accounts.
 *
 * It's a random UUID, not a hardware id. It's kept in localStorage (SQLite-backed on Android,
 * the browser's own on web), so reinstalling the app or clearing site data creates a new one.
 */
export function getInstallationId(): string {
  const stored = keyValueStorage?.getItem(STORAGE_KEY);
  if (stored) {
    return stored;
  }
  const id = randomUUID();
  keyValueStorage?.setItem(STORAGE_KEY, id);
  return id;
}
