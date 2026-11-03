/* global clients */
// Web push service worker for the manager dashboard. Azure Notification Hubs delivers the
// backend's webpush payload: { title, body, data } (see snowflow app/services/push.py).
//
// Registered by src/features/notifications/pushDevice.web.ts. It runs in the browser's
// background, separate from the app: no React, no app imports. Browsers cache service workers,
// so after editing this file, hard-refresh or unregister it in DevTools > Application.

// Fires for every push, even with no SnowFlow tab open. Browsers require showing a notification.
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || 'SnowFlow', {
      body: payload.body || '',
      icon: '/favicon.ico',
      // A newer push of the same type replaces the older one instead of stacking.
      tag: payload.data && payload.data.type,
    })
  );
});

// Clicking brings SnowFlow to the front: focuses an open tab, or opens the dashboard if none is
// open. It doesn't navigate to a specific page but you can add that by including a URL in the push payload and using it here.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (open) {
        await open.focus();
      } else {
        await clients.openWindow('/');
      }
    })()
  );
});
