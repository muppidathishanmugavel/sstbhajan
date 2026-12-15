/* eslint-disable no-restricted-globals */

const DEFAULT_TITLE = 'SST BHAJAN – மாலை 7 மணி பஜனை நேரம்';
const DEFAULT_BODY =
  'மாலை வழிபாட்டுப் பக்திப் பாடல்களைப் படிக்க SST BHAJAN டிஜிட்டல் புத்தகத்தைத் திறக்கவும்.';

self.addEventListener('push', (event) => {
  let payload = {
    title: DEFAULT_TITLE,
    body: DEFAULT_BODY,
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = {
          title: parsed.title || DEFAULT_TITLE,
          body: parsed.body || DEFAULT_BODY,
          url: parsed.url || '/',
        };
      }
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'sst-bhajan-daily-7pm',
      renotify: true,
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'sst-bhajan-daily-7pm') return;
  event.waitUntil(
    (async () => {
      // Check IST time (UTC+5:30)
      const now = new Date();
      const istTime = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
      const hour = istTime.getHours();
      if (hour >= 18 && hour <= 21) {
        await self.registration.showNotification(DEFAULT_TITLE, {
          body: DEFAULT_BODY,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'sst-bhajan-daily-7pm',
          data: { url: '/' },
        });
      }
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
