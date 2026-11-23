const INBOX_CACHE = 'snowflow-notification-inbox';
const INBOX_PATH = '/snowflow-notification-inbox.json';
const INBOX_MAX = 5;
const INBOX_MESSAGE_TYPE = 'snowflow-notification-inbox';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function notificationFromPush(event) {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = {};
    }
  }
  if (typeof payload === 'string') {
    payload = { body: payload };
  }

  return {
    title: payload.title || payload.notification?.title || 'SnowFlow',
    body:
      payload.body || (typeof payload.message === 'string' ? payload.message : '') || payload.notification?.body || '',
    data: payload.data || {},
  };
}

function inboxItem(parsed) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : 'n-' + Date.now(),
    title: parsed.title,
    body: parsed.body,
    receivedAt: new Date().toISOString(),
    read: false,
  };
}

function saveInbox(item) {
  return caches.open(INBOX_CACHE).then((cache) =>
    cache.match(INBOX_PATH).then((response) => {
      const read = response ? response.json() : Promise.resolve([]);
      return read
        .catch(() => [])
        .then((items) => {
          const list = Array.isArray(items) ? items : [];
          const next = [item].concat(list.filter((entry) => entry && entry.id !== item.id)).slice(0, INBOX_MAX);
          return cache.put(
            INBOX_PATH,
            new Response(JSON.stringify(next), { headers: { 'Content-Type': 'application/json' } })
          );
        });
    })
  );
}

function broadcastInbox() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
    clientList.forEach((client) => {
      client.postMessage({ type: INBOX_MESSAGE_TYPE });
    });
  });
}

self.addEventListener('push', (event) => {
  const parsed = notificationFromPush(event);
  const item = inboxItem(parsed);
  event.waitUntil(
    saveInbox(item)
      .catch(() => undefined)
      .then(() =>
        Promise.all([
          self.registration.showNotification(parsed.title, { body: parsed.body, data: parsed.data }),
          broadcastInbox(),
        ])
      )
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});
