import { getMetaLocal, setMetaLocal } from './indexedDb';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || '';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isRunningAsInstalledPwa(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

const DAILY_DEVOTIONAL_TOPICS: Array<{ title: string; body: string }> = [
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

function getTodayDevotionalMessage(isTest = false): { title: string; body: string } {
  const day = new Date().getDay();
  const base = DAILY_DEVOTIONAL_TOPICS[day] ?? DAILY_DEVOTIONAL_TOPICS[0];
  if (!isTest) return base;
  return {
    title: 'சங்கன்திரடு Sst Bhajan – மாலை 7 மணி நினைவூட்டல்',
    body: base.body,
  };
}

export async function showDevotionalNotification(isTest = false): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const { title, body } = getTodayDevotionalMessage(isTest);

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'sst-bhajan-daily-7pm',
        data: { url: '/' },
      });
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const n = new Notification(title, { body, icon: '/pwa-192x192.png' });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function enableDaily7PmReminder(): Promise<{
  permission: NotificationPermission | 'unsupported';
  pushSubscriptionJson: string;
}> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { permission: 'unsupported', pushSubscriptionJson: '' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return { permission, pushSubscriptionJson: '' };
  }

  await setMetaLocal('daily_7pm_reminder_enabled', true);
  // Avoid firing an immediate unsolicited alert if the user opted in during evening hours
  if (new Date().getHours() >= 19) {
    await setMetaLocal('last_7pm_reminder_date', getTodayKey());
  }

  let pushSubscriptionJson = '';
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;

      // Register Periodic Background Sync (Chromium / Android PWA)
      const periodicSync = (
        reg as ServiceWorkerRegistration & {
          periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
        }
      ).periodicSync;
      if (periodicSync) {
        try {
          await periodicSync.register('sst-bhajan-daily-7pm', {
            minInterval: 12 * 60 * 60 * 1000,
          });
        } catch {
          // Periodic sync permission not granted by browser; continue gracefully
        }
      }

      // Subscribe to Web Push if VAPID public key is configured
      if ('PushManager' in window && VAPID_PUBLIC_KEY.trim()) {
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY.trim()),
          });
        }
        pushSubscriptionJson = JSON.stringify(sub.toJSON());
      }
    } catch {
      // Push subscription unavailable in this browser context
    }
  }

  return { permission, pushSubscriptionJson };
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

/**
 * While the app/PWA is open or resumed in the evening, ensure a 7:00 PM reminder fires once per day.
 */
export function startDaily7PmScheduler(): () => void {
  let timerId: number | undefined;

  const checkAndTrigger = async () => {
    const enabled = await getMetaLocal<boolean>('daily_7pm_reminder_enabled');
    if (!enabled || getNotificationPermissionState() !== 'granted') return;

    const now = new Date();
    const today = getTodayKey();
    const lastSentDate = await getMetaLocal<string>('last_7pm_reminder_date');

    // Trigger at or after 19:00 (up to 21:30) once per day
    if ((now.getHours() > 19 || (now.getHours() === 19 && now.getMinutes() >= 0)) && now.getHours() <= 21) {
      if (lastSentDate !== today) {
        const shown = await showDevotionalNotification(false);
        if (shown) {
          await setMetaLocal('last_7pm_reminder_date', today);
        }
      }
    }
  };

  const scheduleNext = () => {
    const now = new Date();
    const next7Pm = new Date(now);
    next7Pm.setHours(19, 0, 0, 0);
    if (next7Pm.getTime() <= now.getTime()) {
      next7Pm.setDate(next7Pm.getDate() + 1);
    }
    const ms = Math.min(next7Pm.getTime() - now.getTime(), 6 * 60 * 60 * 1000);
    timerId = window.setTimeout(async () => {
      await checkAndTrigger();
      scheduleNext();
    }, Math.max(5000, ms));
  };

  void checkAndTrigger();
  scheduleNext();

  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      void checkAndTrigger();
    }
  };
  document.addEventListener('visibilitychange', onVisible);

  return () => {
    if (timerId !== undefined) window.clearTimeout(timerId);
    document.removeEventListener('visibilitychange', onVisible);
  };
}
