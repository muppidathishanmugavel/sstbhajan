/* eslint-disable no-restricted-globals */

const DEFAULT_TITLE = 'Sri Bhakti – தினசரி பஜனை நினைவூட்டல்';
const DEFAULT_BODY =
  'த்வமேவ மாதா ச பிதா த்வமேவ | த்வமேவ ஸர்வம் மம தேவ தேவ — சுவாமியே சரணம் ஐயப்பா.';
const PREFS_CACHE_NAME = 'sri-bhakti-reminder-prefs';
const PREFS_CACHE_URL = '/reminder-prefs.json';
const LAST_SENT_CACHE_URL = '/reminder-last-sent.json';

const WEEKDAY_MANTRAS = [
  {
    title: 'ஞாயிறு பக்தி மந்திரம் – ஸ்ரீ விநாயகர்',
    body: 'சுக்லாம்பரதரம் விஷ்ணும் சசிவர்ணம் சதுர்புஜம் | ப்ரஸன்னவதனம் த்யாயேத் ஸர்வவிக்னோபசாந்தயே — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'திங்கள் பக்தி மந்திரம் – ஸ்ரீ சிவன்',
    body: 'ஓம் த்ர்யம்பகம் யஜாமஹே சுகந்திம் புஷ்டிவர்த்தனம் | உர்வாருகமிவ பந்தநாத் ம்ருத்யோர் முக்ஷீய மாம்ருதாத் — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'செவ்வாய் பக்தி மந்திரம் – சரஸ்வதி & விநாயகர்',
    body: 'ஸரஸ்வதி நமஸ்துப்யம் வரதே காமரூபிணி | வித்யாரம்பம் கரிஷ்யாமி ஸித்திர் பவது மே ஸதா — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'புதன் பக்தி மந்திரம் – ஸ்ரீ மஹாவிஷ்ணு',
    body: 'சாந்தாகாரம் புஜகசயனம் பத்மநாபம் சுரேசம்... வந்தே விஷ்ணும் பவபயஹரம் ஸர்வலோகைக நாதம் — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'வியாழன் பக்தி மந்திரம் – ஸ்ரீ குரு வணக்கம்',
    body: 'குருர் பிரம்மா குருர் விஷ்ணு: குருர் தேவோ மஹேஸ்வர: | தஸ்மை ஸ்ரீ குரவே நமஹ — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'வெள்ளி பக்தி மந்திரம் – பார்வதி தேவி',
    body: 'ஓம் ஸர்வ மங்கள மாங்கல்யே சிவே ஸர்வார்த்த ஸாதிகே | சரண்யே த்ர்யம்பகே கௌரி நாராயணி நமோஸ்துதே — சுவாமியே சரணம் ஐயப்பா.',
  },
  {
    title: 'சனி பக்தி மந்திரம் – ஸ்ரீ ஆஞ்சநேயர்',
    body: 'புத்திர் பலம் யசோ தைர்யம் நிர்பயத்வம் அரோகதா | அஜாட்யம் வாக்படுத்வம் ச ஹனூமத் ஸ்மரணாத் பவேத் — சுவாமியே சரணம் ஐயப்பா.',
  },
];

async function readReminderPrefs() {
  try {
    const cache = await caches.open(PREFS_CACHE_NAME);
    const res = await cache.match(PREFS_CACHE_URL);
    if (res) {
      const data = await res.json();
      return {
        enabled: data.enabled !== false,
        time: typeof data.time === 'string' && /^\d{2}:\d{2}$/.test(data.time) ? data.time : '19:00',
      };
    }
  } catch {
    // Ignore cache read error
  }
  return { enabled: true, time: '19:00' };
}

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
      const prefs = await readReminderPrefs();
      if (!prefs.enabled) return;

      const parts = prefs.time.split(':');
      const targetMinutes = Number(parts[0]) * 60 + Number(parts[1]);

      // Use local device time (fallback IST offset calculation aligns nicely in India)
      const now = new Date();
      const istTime = new Date(now.getTime() + (330 + now.getTimezoneOffset()) * 60000);
      const nowMinutes = istTime.getHours() * 60 + istTime.getMinutes();

      if (nowMinutes >= targetMinutes && nowMinutes <= Math.min(23 * 60 + 59, targetMinutes + 180)) {
        const dayKey = `${istTime.getFullYear()}-${istTime.getMonth() + 1}-${istTime.getDate()}_${prefs.time}`;
        try {
          const cache = await caches.open(PREFS_CACHE_NAME);
          const lastRes = await cache.match(LAST_SENT_CACHE_URL);
          if (lastRes) {
            const last = await lastRes.json();
            if (last && last.key === dayKey) return;
          }
          await cache.put(
            LAST_SENT_CACHE_URL,
            new Response(JSON.stringify({ key: dayKey }), {
              headers: { 'Content-Type': 'application/json' },
            })
          );
        } catch {
          // Ignore cache write error
        }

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
