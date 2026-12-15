/* eslint-disable no-restricted-globals */

const DEFAULT_TITLE = 'Sri Bhakti – மாலை 7 மணி பஜனை மந்திரம்';
const DEFAULT_BODY =
  'த்வமேவ மாதா ச பிதா த்வமேவ | த்வமேவ ஸர்வம் மம தேவ தேவ — சுவாமியே சரணம் ஐயப்பா.';

const WEEKDAY_MANTRAS = [
  {
    title: 'ஞாயிறு மாலை மந்திரம் – ஸ்ரீ விநாயகர்',
    body: 'சுக்லாம்பரதரம் விஷ்ணும் சசிவர்ணம் சதுர்புஜம் | ப்ரஸன்னவதனம் த்யாயேத் ஸர்வவிக்னோபசாந்தயே — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'திங்கள் மாலை மந்திரம் – ஸ்ரீ சிவன்',
    body: 'ஓம் த்ர்யம்பகம் யஜாமஹே சுகந்திம் புஷ்டிவர்த்தனம் | உர்வாருகமிவ பந்தநாத் ம்ருத்யோர் முக்ஷீய மாம்ருதாத் — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'செவ்வாய் மாலை மந்திரம் – சரஸ்வதி & விநாயகர்',
    body: 'ஸரஸ்வதி நமஸ்துப்யம் வரதே காமரூபிணி | வித்யாரம்பம் கரிஷ்யாமி ஸித்திர் பவது மே ஸதா — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'புதன் மாலை மந்திரம் – ஸ்ரீ மஹாவிஷ்ணு',
    body: 'சாந்தாகாரம் புஜகசயனம் பத்மநாபம் சுரேசம்... வந்தே விஷ்ணும் பவபயஹரம் ஸர்வலோகைக நாதம் — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'வியாழன் மாலை மந்திரம் – ஸ்ரீ குரு வணக்கம்',
    body: 'குருர் பிரம்மா குருர் விஷ்ணு: குருர் தேவோ மஹேஸ்வர: | தஸ்மை ஸ்ரீ குரவே நமஹ — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'வெள்ளி மாலை மந்திரம் – பார்வதி தேவி',
    body: 'ஓம் ஸர்வ மங்கள மாங்கல்யே சிவே ஸர்வார்த்த ஸாதிகே | சரண்யே த்ர்யம்பகே கௌரி நாராயணி நமோஸ்துதே — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'சனி மாலை மந்திரம் – ஸ்ரீ ஆஞ்சநேயர்',
    body: 'புத்திர் பலம் யசோ தைர்யம் நிர்பயத்வம் அரோகதா | அஜாட்யம் வாக்படுத்வம் ச ஹனூமத் ஸ்மரணாத் பவேத் — சுவாமியே சரணம் ஐயப்பா.',
  },
];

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
        const msg = WEEKDAY_MANTRAS[istTime.getDay()] || { title: DEFAULT_TITLE, body: DEFAULT_BODY };
        await self.registration.showNotification(msg.title, {
          body: msg.body,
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
