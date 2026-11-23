export const INBOX_CACHE = 'snowflow-notification-inbox';
export const INBOX_PATH = '/snowflow-notification-inbox.json';
export const INBOX_MAX = 5;
export const INBOX_MESSAGE_TYPE = 'snowflow-notification-inbox';

export type InboxNotification = {
  id: string;
  title: string;
  body: string;
  receivedAt: string;
  read: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeInboxNotification(value: unknown): InboxNotification | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    return null;
  }
  if (typeof value.title !== 'string' || typeof value.body !== 'string') {
    return null;
  }
  if (typeof value.receivedAt !== 'string' || value.receivedAt.length === 0) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    body: value.body,
    receivedAt: value.receivedAt,
    read: value.read === true,
  };
}

async function readInbox(): Promise<InboxNotification[]> {
  try {
    if (typeof caches === 'undefined') {
      return [];
    }
    const cache = await caches.open(INBOX_CACHE);
    const response = await cache.match(INBOX_PATH);
    if (!response) {
      return [];
    }
    const parsed: unknown = await response.json();
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map(normalizeInboxNotification)
      .filter((item): item is InboxNotification => item !== null)
      .slice(0, INBOX_MAX);
  } catch {
    return [];
  }
}

async function writeInbox(items: InboxNotification[]): Promise<void> {
  try {
    if (typeof caches === 'undefined') {
      return;
    }
    const cache = await caches.open(INBOX_CACHE);
    await cache.put(
      INBOX_PATH,
      new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } })
    );
  } catch {
    // When cache storage is unavailable, just ignore the error.
  }
}

export async function listNotifications(): Promise<InboxNotification[]> {
  return readInbox();
}

export async function markNotificationsRead(): Promise<InboxNotification[]> {
  const next = (await readInbox()).map((item) => (item.read ? item : { ...item, read: true }));
  await writeInbox(next);
  return next;
}
