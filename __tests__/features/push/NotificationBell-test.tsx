import { render, screen, userEvent } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';

import { NotificationBell } from '@/features/push/NotificationBell';
import { useNotificationInbox } from '@/features/push/useNotificationInbox';
import { formatDateTime } from '@/lib/format';

jest.mock('@/features/push/useNotificationInbox', () => ({
  useNotificationInbox: jest.fn(),
}));

const mockedInbox = jest.mocked(useNotificationInbox);

const safeAreaMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function Wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={safeAreaMetrics}>{children}</SafeAreaProvider>;
}

function inboxValue(
  items: { id: string; title: string; body: string; receivedAt: string; read: boolean }[]
) {
  return {
    items,
    unreadCount: items.filter((item) => !item.read).length,
    markAllRead: jest.fn(async () => {}),
  };
}

beforeEach(() => {
  mockedInbox.mockReturnValue(inboxValue([]));
});

test('shows an empty dropdown when the bell is pressed', async () => {
  const user = userEvent.setup();
  await render(<NotificationBell />, { wrapper: Wrapper });

  expect(screen.queryByText('No notifications yet.')).not.toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Notifications' }));

  expect(screen.getByText('No notifications yet.')).toBeOnTheScreen();
});

test('lists the most recent notifications and marks them read when opened', async () => {
  const user = userEvent.setup();
  const markAllRead = jest.fn(async () => {});
  const newer = {
    id: 'n-2',
    title: 'testing2',
    body: 'Manager notification test2',
    receivedAt: '2026-11-22T21:00:00.000Z',
    read: false,
  };
  const older = {
    id: 'n-1',
    title: 'Snow alert',
    body: '2 new jobs',
    receivedAt: '2026-11-22T20:00:00.000Z',
    read: false,
  };
  mockedInbox.mockReturnValue({ items: [newer, older], unreadCount: 2, markAllRead });

  await render(<NotificationBell />, { wrapper: Wrapper });

  expect(screen.getByRole('button', { name: 'Notifications, 2 unread' })).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Notifications, 2 unread' }));

  expect(markAllRead).toHaveBeenCalled();
  expect(screen.getByText('testing2')).toBeOnTheScreen();
  expect(screen.getByText('Manager notification test2')).toBeOnTheScreen();
  expect(screen.getByText(formatDateTime(new Date(newer.receivedAt)))).toBeOnTheScreen();
  const titles = screen.getAllByText(/testing2|Snow alert/);
  expect(titles[0]).toHaveTextContent('testing2');
});
