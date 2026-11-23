import { act, renderHook, waitFor } from '@testing-library/react-native';

import { INBOX_MESSAGE_TYPE, listNotifications, markNotificationsRead } from '@/features/push/notificationInbox';
import { useNotificationInbox } from '@/features/push/useNotificationInbox';

jest.mock('expo-router', () => require('@test-utils/expoRouterMock').createExpoRouterMock());
jest.mock('@/features/push/notificationInbox', () => {
  const actual = jest.requireActual('@/features/push/notificationInbox');
  return {
    ...actual,
    listNotifications: jest.fn(),
    markNotificationsRead: jest.fn(),
  };
});

const mockedList = jest.mocked(listNotifications);
const mockedMarkRead = jest.mocked(markNotificationsRead);

const unread = {
  id: 'n-1',
  title: 'Snow alert',
  body: '2 new jobs',
  receivedAt: '2026-11-22T20:00:00.000Z',
  read: false,
};

beforeEach(() => {
  mockedList.mockResolvedValue([]);
  mockedMarkRead.mockResolvedValue([]);
});

test('loads stored notifications and counts unread items', async () => {
  mockedList.mockResolvedValue([unread, { ...unread, id: 'n-2', read: true }]);

  const { result } = await renderHook(() => useNotificationInbox());

  await waitFor(() => expect(result.current.items).toHaveLength(2));
  expect(result.current.unreadCount).toBe(1);
});

test('refreshes when the service worker posts an inbox message', async () => {
  mockedList.mockResolvedValueOnce([]).mockResolvedValueOnce([unread]);
  const listeners = new Map<string, (event: MessageEvent) => void>();
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      addEventListener: jest.fn((type: string, handler: (event: MessageEvent) => void) => {
        listeners.set(type, handler);
      }),
      removeEventListener: jest.fn(),
    },
  });

  const { result } = await renderHook(() => useNotificationInbox());
  await waitFor(() => expect(result.current.items).toEqual([]));

  await act(async () => {
    listeners.get('message')?.({ data: { type: INBOX_MESSAGE_TYPE, notification: unread } } as MessageEvent);
  });

  await waitFor(() => expect(result.current.items).toEqual([unread]));
});

test('markAllRead persists and updates unreadCount', async () => {
  mockedList.mockResolvedValue([unread]);
  mockedMarkRead.mockResolvedValue([{ ...unread, read: true }]);

  const { result } = await renderHook(() => useNotificationInbox());
  await waitFor(() => expect(result.current.unreadCount).toBe(1));

  await act(async () => {
    await result.current.markAllRead();
  });

  expect(mockedMarkRead).toHaveBeenCalled();
  expect(result.current.unreadCount).toBe(0);
});
