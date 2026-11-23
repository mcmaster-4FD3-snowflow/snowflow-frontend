import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  INBOX_MESSAGE_TYPE,
  listNotifications,
  markNotificationsRead,
  type InboxNotification,
} from '@/features/push/notificationInbox';

export function useNotificationInbox(): {
  items: InboxNotification[];
  unreadCount: number;
  markAllRead: () => Promise<void>;
} {
  const [items, setItems] = useState<InboxNotification[]>([]);

  const refresh = useCallback(async () => {
    setItems(await listNotifications());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.serviceWorker) {
      return;
    }

    const onMessage = (event: MessageEvent) => {
      if (!event.data || event.data.type !== INBOX_MESSAGE_TYPE) {
        return;
      }
      void refresh();
    };

    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onMessage);
    };
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    setItems(await markNotificationsRead());
  }, []);

  return { items, unreadCount: items.filter((item) => !item.read).length, markAllRead };
}
