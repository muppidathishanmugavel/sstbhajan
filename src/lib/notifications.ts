import { getMetaLocal, setMetaLocal } from './indexedDb';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || '';
export const DEFAULT_REMINDER_TIME = '19:00';
const PREFS_CACHE_NAME = 'sri-bhakti-reminder-prefs';
const PREFS_CACHE_URL = '/reminder-prefs.json';
const REMINDER_UPDATED_EVENT = 'sri-bhakti-reminder-updated';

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

export function normalizeReminderTime(value?: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value ?? '').trim());
  if (!match) return DEFAULT_REMINDER_TIME;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return DEFAULT_REMINDER_TIME;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToHoursMinutes(hhmm: string): { hours: number; minutes: number } {
  const norm = normalizeReminderTime(hhmm);
  const [hStr, mStr] = norm.split(':');
  return { hours: Number(hStr), minutes: Number(mStr) };
}

export function formatTamilTime12h(hhmm: string): string {
  const { hours, minutes } = parseTimeToHoursMinutes(hhmm);
  let period = 'இரவு';
  if (hours >= 4 && hours < 12) period = 'காலை';
  else if (hours >= 12 && hours < 16) period = 'பிற்பகல்';
  else if (hours >= 16 && hours < 20) period = 'மாலை';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${period} ${hour12}:${String(minutes).padStart(2, '0')}`;
}

const DAILY_DEVOTIONAL_TOPICS: Array<{ title: string; body: string }> = [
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

function getTodayDevotionalMessage(
  isTest = false,
  customTime?: string
): { title: string; body: string } {
  const day = new Date().getDay();
  const base = DAILY_DEVOTIONAL_TOPICS[day] ?? DAILY_DEVOTIONAL_TOPICS[0];
  if (!isTest) return base;
  const label = customTime ? ` (${formatTamilTime12h(customTime)})` : '';
  return {
    title: `Sri Bhakti – தினசரி பஜனை நினைவூட்டல்${label}`,
    body: base.body,
  };
}

export async function showDevotionalNotification(
  isTest = false,
  customTime?: string
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const { title, body } = getTodayDevotionalMessage(isTest, customTime);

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

export async function getReminderSettingsLocal(): Promise<{ enabled: boolean; time: string }> {
  const [enabledNew, enabledLegacy, timeSaved] = await Promise.all([
    getMetaLocal<boolean>('daily_reminder_enabled'),
    getMetaLocal<boolean>('daily_7pm_reminder_enabled'),
    getMetaLocal<string>('daily_reminder_time'),
  ]);

  const enabled =
    typeof enabledNew === 'boolean' ? enabledNew : Boolean(enabledLegacy);
  const time = normalizeReminderTime(timeSaved);
  return { enabled, time };
}

async function syncReminderPrefsToCache(enabled: boolean, time: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(PREFS_CACHE_NAME);
    const payload = JSON.stringify({
      enabled,
      time: normalizeReminderTime(time),
      updated_at: new Date().toISOString(),
    });
    await cache.put(
      PREFS_CACHE_URL,
      new Response(payload, {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // Cache Storage unavailable
  }
}

function notifySchedulerPrefsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REMINDER_UPDATED_EVENT));
  }
}

export async function disableDailyReminder(): Promise<void> {
  const current = await getReminderSettingsLocal();
  await setMetaLocal('daily_reminder_enabled', false);
  await setMetaLocal('daily_7pm_reminder_enabled', false);
  await syncReminderPrefsToCache(false, current.time);
  notifySchedulerPrefsChanged();
}

export async function enableDailyReminder(customTime?: string): Promise<{
  permission: NotificationPermission | 'unsupported';
  pushSubscriptionJson: string;
  time: string;
}> {
  const time = normalizeReminderTime(customTime ?? (await getReminderSettingsLocal()).time);

  if (typeof window === 'undefined' || !('Notification' in window)) {
    await setMetaLocal('daily_reminder_time', time);
    return { permission: 'unsupported', pushSubscriptionJson: '', time };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    await setMetaLocal('daily_reminder_time', time);
    return { permission, pushSubscriptionJson: '', time };
  }

  await setMetaLocal('daily_reminder_enabled', true);
  await setMetaLocal('daily_7pm_reminder_enabled', true);
  await setMetaLocal('daily_reminder_time', time);

  // If the selected time for today already passed, don't fire retroactively for past hours
  const now = new Date();
  const { hours, minutes } = parseTimeToHoursMinutes(time);
  const nowTotal = now.getHours() * 60 + now.getMinutes();
  const targetTotal = hours * 60 + minutes;
  if (nowTotal > targetTotal) {
    await setMetaLocal('last_reminder_sent_key', `${getTodayKey()}_${time}`);
  } else {
    // User chose an upcoming time today -> clear today's lock so it fires at the new time
    await setMetaLocal('last_reminder_sent_key', '');
  }

  await syncReminderPrefsToCache(true, time);
  notifySchedulerPrefsChanged();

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
            minInterval: 60 * 60 * 1000,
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

  return { permission, pushSubscriptionJson, time };
}

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

/**
 * While the app/PWA is open or resumed, trigger the devotional reminder once per day
 * at the exact convenient time configured by the user in Settings.
 */
export function startDailyReminderScheduler(): () => void {
  let timerId: number | undefined;

  const checkAndTrigger = async () => {
    const { enabled, time } = await getReminderSettingsLocal();
    await syncReminderPrefsToCache(enabled, time);
    if (!enabled || getNotificationPermissionState() !== 'granted') return;

    const { hours, minutes } = parseTimeToHoursMinutes(time);
    const now = new Date();
    const nowTotal = now.getHours() * 60 + now.getMinutes();
    const targetTotal = hours * 60 + minutes;
    const sentKey = `${getTodayKey()}_${time}`;
    const lastSentKey = await getMetaLocal<string>('last_reminder_sent_key');

    // Trigger within [targetTotal, targetTotal + 180 min] once per day for the configured time
    if (nowTotal >= targetTotal && nowTotal <= Math.min(23 * 60 + 59, targetTotal + 180)) {
      if (lastSentKey !== sentKey) {
        const shown = await showDevotionalNotification(false, time);
        if (shown) {
          await setMetaLocal('last_reminder_sent_key', sentKey);
        }
      }
    }
  };

  const scheduleNext = async () => {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timerId = undefined;
    }

    const { enabled, time } = await getReminderSettingsLocal();
    if (!enabled) return;

    const { hours, minutes } = parseTimeToHoursMinutes(time);
    const now = new Date();
    const nextTrigger = new Date(now);
    nextTrigger.setHours(hours, minutes, 0, 0);
    if (nextTrigger.getTime() <= now.getTime()) {
      nextTrigger.setDate(nextTrigger.getDate() + 1);
    }

    const diff = nextTrigger.getTime() - now.getTime();
    const ms = Math.min(diff, 6 * 60 * 60 * 1000);
    timerId = window.setTimeout(async () => {
      await checkAndTrigger();
      await scheduleNext();
    }, Math.max(1000, ms));
  };

  void (async () => {
    await checkAndTrigger();
    await scheduleNext();
  })();

  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      void checkAndTrigger();
    }
  };

  const onPrefsUpdated = () => {
    void scheduleNext();
  };

  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener(REMINDER_UPDATED_EVENT, onPrefsUpdated);

  return () => {
    if (timerId !== undefined) window.clearTimeout(timerId);
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener(REMINDER_UPDATED_EVENT, onPrefsUpdated);
  };
}
