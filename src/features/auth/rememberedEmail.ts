// Sessions already persist on their own; this only prefills the email field.
import { keyValueStorage } from '@/lib/keyValueStorage';

const KEY = 'snowflow.remembered-email';

export function getRememberedEmail(): string | null {
  if (!keyValueStorage) {
    return null;
  }
  try {
    return keyValueStorage.getItem(KEY);
  } catch {
    // Storage can be unavailable (private browsing, disabled cookies).
    return null;
  }
}

export function setRememberedEmail(email: string | null): void {
  if (!keyValueStorage) {
    return;
  }
  try {
    if (email) {
      keyValueStorage.setItem(KEY, email);
    } else {
      keyValueStorage.removeItem(KEY);
    }
  } catch {
    // Storage can be unavailable; remembering the email is best-effort.
  }
}
