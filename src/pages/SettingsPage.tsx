import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Settings,
  Smartphone,
} from 'lucide-react';
import { TempleDivider } from '../components/BrandLogo';
import { updateSubscriberReminderPrefs } from '../lib/bhajanApi';
import {
  DEFAULT_REMINDER_TIME,
  disableDailyReminder,
  enableDailyReminder,
  formatTamilTime12h,
  getNotificationPermissionState,
  getReminderSettingsLocal,
  isIosDevice,
  isRunningAsInstalledPwa,
  normalizeReminderTime,
  showDevotionalNotification,
} from '../lib/notifications';

interface SettingsPageProps {
  canInstallPwa: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  onOpenInstallRegisterModal: () => void;
}

const PRESET_TIMES = [
  { value: '06:00', label: 'காலை 6:00' },
  { value: '08:00', label: 'காலை 8:00' },
  { value: '18:00', label: 'மாலை 6:00' },
  { value: '19:00', label: 'மாலை 7:00' },
  { value: '20:30', label: 'இரவு 8:30' },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  canInstallPwa,
  onTriggerNativeInstall,
  onOpenInstallRegisterModal,
}) => {
  const [loading, setLoading] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getNotificationPermissionState()
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const prefs = await getReminderSettingsLocal();
        if (mounted) {
          setEnabled(prefs.enabled);
          setReminderTime(prefs.time);
          setPermission(getNotificationPermissionState());
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const alreadyInstalled = isRunningAsInstalledPwa();
  const isIos = isIosDevice();

  const handleSaveReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    setSaving(true);

    const normalizedTime = normalizeReminderTime(reminderTime);
    setReminderTime(normalizedTime);

    try {
      if (!enabled) {
        await disableDailyReminder();
        await updateSubscriberReminderPrefs({
          notification_enabled: false,
          preferred_time: normalizedTime,
        });
        setStatusMsg('தினசரி பஜனை நினைவூட்டல் நிறுத்தப்பட்டது.');
        return;
      }

      const res = await enableDailyReminder(normalizedTime);
      setPermission(res.permission);

      if (res.permission === 'unsupported') {
        setErrorMsg(
          'இந்த உலாவியில் அறிவிப்பு (Notification) வசதி ஆதரிக்கப்படவில்லை. Chrome / Edge / PWA செயலியைப் பயன்படுத்தவும்.'
        );
        return;
      }

      if (res.permission !== 'granted') {
        setErrorMsg(
          'அறிவிப்பு அனுமதி (Notification Permission) வழங்கப்படவில்லை. உங்கள் அலைபேசி / உலாவி அமைப்பில் Sri Bhakti-க்கு Notification அனுமதியை வழங்கவும்.'
        );
        return;
      }

      await updateSubscriberReminderPrefs({
        notification_enabled: true,
        preferred_time: normalizedTime,
        push_subscription_json: res.pushSubscriptionJson,
      });

      setStatusMsg(
        `சேமிக்கப்பட்டது! இனி தினமும் ${formatTamilTime12h(
          normalizedTime
        )} மணிக்கு உங்கள் அலைபேசியில் பஜனை நினைவூட்டல் அறிவிப்பு வரும்.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'நினைவூட்டல் அமைப்புகளைச் சேமிக்க முடியவில்லை.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTestNotification = async () => {
    setStatusMsg('');
    setErrorMsg('');
    const normalizedTime = normalizeReminderTime(reminderTime);
    const res = await enableDailyReminder(normalizedTime);
    setPermission(res.permission);

    if (res.permission === 'granted') {
      const ok = await showDevotionalNotification(true, normalizedTime);
      if (ok) {
        setEnabled(true);
        setStatusMsg('சோதனை அறிவிப்பு உங்கள் திரையில் அனுப்பப்பட்டது!');
      } else {
        setErrorMsg('அறிவிப்பைக் காட்ட முடியவில்லை. உலாவி அனுமதியைச் சரிபார்க்கவும்.');
      }
    } else {
      setErrorMsg(
        'அறிவிப்பு அனுமதி (Notification Permission) தடுக்கப்பட்டுள்ளது. உங்கள் போன் / Chrome Settings-இல் Allow செய்யவும்.'
      );
    }
  };

  const permissionBadge =
    permission === 'granted'
      ? {
          text: 'அனுமதிக்கப்பட்டது',
          cls: 'bg-[#E7F4E8] text-[#1F4A17] border-[#7AA96C]',
        }
      : permission === 'denied'
        ? {
            text: 'தடுக்கப்பட்டுள்ளது (Settings-இல் அனுமதிக்கவும்)',
            cls: 'bg-[#FDECEC] text-[#7A1C1C] border-[#D97A7A]',
          }
        : permission === 'unsupported'
          ? {
              text: 'ஆதரவு இல்லை',
              cls: 'bg-[#F4EAD5] text-[#6E4E3A] border-[#C6922C]/50',
            }
          : {
              text: 'அனுமதி தேவை',
              cls: 'bg-[#FFF6DC] text-[#6B4611] border-[#D9AF5B]',
            };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-8 border border-[#C6922C]/60 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-[#5B1A18] text-[#F8D878] shadow-sm">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold text-[#5B1A18]">
                அமைப்புகள்
              </h1>
              <p className="text-xs sm:text-sm text-[#6E4E3A]">
                தினசரி பஜனை நினைவூட்டல் நேரம் & அலைபேசி செயலி விருப்பங்கள்
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${permissionBadge.cls}`}
          >
            அறிவிப்பு நிலை: {permissionBadge.text}
          </span>
        </div>

        <TempleDivider />

        {statusMsg && (
          <div className="p-4 rounded-2xl bg-[#E7F4E8] border border-[#6D9B60] text-[#1F4A17] text-sm font-medium flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-[#6E4E3A]">
            <Loader2 className="w-7 h-7 animate-spin mx-auto mb-2 text-[#C6922C]" />
            <p className="text-sm">அமைப்புகள் ஏற்றப்படுகின்றன...</p>
          </div>
        ) : (
          <form onSubmit={handleSaveReminder} className="space-y-5">
            <div className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  {enabled ? (
                    <Bell className="w-5 h-5 text-[#5B1A18] mt-0.5 shrink-0" />
                  ) : (
                    <BellOff className="w-5 h-5 text-[#8C4A27] mt-0.5 shrink-0" />
                  )}
                  <div>
                    <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                      தினசரி பஜனை நினைவூட்டல் (Reminder Notification)
                    </h2>
                    <p className="text-xs sm:text-sm text-[#6E4E3A] mt-0.5">
                      உங்களுக்கு வசதியான நேரத்தைத் தேர்வு செய்யுங்கள் — தினமும் அந்த நேரத்தில்
                      உங்கள் போனில் நினைவூட்டல் அறிவிப்பு வரும்.
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="w-5 h-5 accent-[#5B1A18] rounded cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-bold text-[#5B1A18]">
                    {enabled ? 'இயக்கத்தில்' : 'நிறுத்தப்பட்டது'}
                  </span>
                </label>
              </div>

              <div className={`space-y-3 pt-2 ${enabled ? '' : 'opacity-60'}`}>
                <label className="block text-sm font-bold text-[#5B1A18]">
                  நினைவூட்டல் நேரம் (உங்கள் விருப்ப நேரம்):
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative inline-flex items-center">
                    <Clock className="w-4 h-4 text-[#8C4A27] absolute left-3.5 pointer-events-none" />
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="pl-10 pr-4 py-2.5 rounded-xl border-2 border-[#C6922C]/70 bg-white text-[#3A1E14] font-bold text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                    />
                  </div>

                  <span className="px-3.5 py-2 rounded-xl bg-[#F4EAD5] border border-[#C6922C]/50 text-sm font-bold text-[#5B1A18]">
                    தேர்ந்தெடுத்த நேரம்: {formatTamilTime12h(reminderTime)}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {PRESET_TIMES.map((preset) => {
                    const active = reminderTime === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setReminderTime(preset.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                            : 'bg-white text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[#C6922C]/35 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B1A18] hover:bg-[#461311] text-[#F8E7BD] text-sm font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}
                  <span>நேரத்தைச் சேமி & அறிவிப்பை இயக்கு</span>
                </button>

                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C6922C]/70 bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Bell className="w-4 h-4 text-[#C6922C]" />
                  <span>இப்போது சோதனை அறிவிப்பு காண்க</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* PWA App Install Card */}
        <div className="p-5 rounded-2xl bg-[#F4EAD5]/70 border border-[#C6922C]/60 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2 font-tamil-serif font-bold text-[#5B1A18] text-base sm:text-lg">
              <Smartphone className="w-5 h-5 text-[#C6922C]" />
              <span>அலைபேசியில் செயலியாக நிறுவுக (Sri Bhakti App)</span>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              {alreadyInstalled
                ? 'நீங்கள் Sri Bhakti செயலியை உங்கள் சாதனத்தில் வெற்றிகரமாக நிறுவியுள்ளீர்கள்.'
                : isIos
                  ? 'iPhone / iPad Safari-இல் கீழே உள்ள Share (↑) → "Add to Home Screen" தட்டி நிறுவலாம்.'
                  : 'முகப்புத் திரையில் செயலியாக நிறுவினால் இணையம் இல்லாத நேரத்திலும் விரைவாகத் திறந்து படிக்கலாம்.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canInstallPwa && !alreadyInstalled && (
              <button
                type="button"
                onClick={() => void onTriggerNativeInstall()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B1A18] hover:bg-[#461311] text-[#F8E7BD] text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>செயலியை நிறுவுக</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenInstallRegisterModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#C6922C] bg-white hover:bg-[#FDF9F0] text-[#5B1A18] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#8C4A27]" />
              <span>மின்னஞ்சல் & நிறுவல் விவரம் பதிவு</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
