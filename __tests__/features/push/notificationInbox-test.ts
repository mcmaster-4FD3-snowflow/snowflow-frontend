import { INBOX_MAX, INBOX_PATH, listNotifications, markNotificationsRead } from '@/features/push/notificationInbox';

const store = new Map<string, string>();

const cache = {
  match: jest.fn(async (url: string) => {
    const body = store.get(url);
    return body === undefined ? undefined : new Response(body, { headers: { 'Content-Type': 'application/json' } });
  }),
  put: jest.fn(async (url: string, response: Response) => {
    store.set(url, await response.text());
  }),
};

function makeItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'n-1',
    title: 'Snow alert',
    body: '2 new jobs',
    receivedAt: '2026-11-22T20:00:00.000Z',
    read: false,
    ...overrides,
  };
}

async function seed(items: unknown[]) {
  await cache.put(INBOX_PATH, new Response(JSON.stringify(items)));
}

beforeEach(() => {
  store.clear();
  Object.defineProperty(globalThis, 'caches', {
    configurable: true,
    value: { open: jest.fn(async () => cache) },
  });
});

test('listNotifications returns an empty list when nothing is stored', async () => {
  await expect(listNotifications()).resolves.toEqual([]);
});

test('listNotifications keeps the five most recent records and skips invalid ones', async () => {
  const items = Array.from({ length: INBOX_MAX + 1 }, (_, i) => makeItem({ id: `n-${i}`, title: `Title ${i}` }));
  await seed([{ title: 'bad' }, ...items]);

  await expect(listNotifications()).resolves.toEqual(items.slice(0, INBOX_MAX));
});

test('markNotificationsRead sets every stored item to read', async () => {
  await seed([makeItem({ id: 'a' }), makeItem({ id: 'b', title: 'Other' })]);

  const items = await markNotificationsRead();

  expect(items.every((item) => item.read)).toBe(true);
  await expect(listNotifications()).resolves.toEqual(items);
});

test('returns an empty list when Cache Storage is unavailable', async () => {
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: undefined });

  await expect(listNotifications()).resolves.toEqual([]);
});
