import React, { useState } from 'react';
import { Bell, CheckCircle2, Clock, Download, Loader2, Mail, Share, Smartphone, X } from 'lucide-react';
import { registerAppSubscriber } from '../lib/bhajanApi';
import {
  DEFAULT_REMINDER_TIME,
  enableDailyReminder,
  formatTamilTime12h,
  isIosDevice,
  isRunningAsInstalledPwa,
  normalizeReminderTime,
  showDevotionalNotification,
} from '../lib/notifications';
import { BrandLogo, TempleDivider } from './BrandLogo';

interface InstallReminderModalProps {
  isOpen: boolean;
  canInstallPwa: boolean;
  savedEmail?: string;
  onTriggerNativeInstall: () => Promise<boolean>;
  onClose: () => void;
  onRegistered: (email: string) => void;
}

export const InstallReminderModal: React.FC<InstallReminderModalProps> = ({
  isOpen,
  canInstallPwa,
  savedEmail = '',
  onTriggerNativeInstall,
  onClose,
  onRegistered,
}) => {
  const [email, setEmail] = useState(savedEmail);
  const [name, setName] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [enableReminder, setEnableReminder] = useState(true);
  const [reminderTime, setReminderTime] = useState(DEFAULT_REMINDER_TIME);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (!isOpen) return null;

  const alreadyInstalled = isRunningAsInstalledPwa();
  const isIos = isIosDevice();

  const handleInstallAndSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('சரியான மின்னஞ்சல் முகவரியை (Email ID) உள்ளிடவும்.');
      return;
    }

    if (!name.trim() || !village.trim() || !district.trim()) {
      setErrorMsg('உங்கள் பெயர், ஊர் / கிராமம் மற்றும் மாவட்டத்தை உள்ளிடவும்.');
      return;
    }

    const chosenTime = normalizeReminderTime(reminderTime);
    setBusy(true);
    try {
      let pushSubJson = '';
      let notifGranted = false;

      if (enableReminder) {
        const notifRes = await enableDailyReminder(chosenTime);
        notifGranted = notifRes.permission === 'granted';
        pushSubJson = notifRes.pushSubscriptionJson;
      }

      let installedNow = alreadyInstalled;
      if (!alreadyInstalled && canInstallPwa) {
        installedNow = await onTriggerNativeInstall();
      } else if (!alreadyInstalled && isIos) {
        setShowIosGuide(true);
      }

      await registerAppSubscriber({
        email: cleanEmail,
        name,
        village,
        district,
        installed_pwa: installedNow,
        notification_enabled: notifGranted,
        preferred_time: chosenTime,
        push_subscription_json: pushSubJson,
      });

      onRegistered(cleanEmail);

      setStatusMsg(
        notifGranted
          ? `நன்றி! உங்கள் மின்னஞ்சல் பதிவு செய்யப்பட்டது மற்றும் தினமும் ${formatTamilTime12h(
              chosenTime
            )} மணிக்கு பஜனை நினைவூட்டல் இயக்கப்பட்டது.`
          : 'நன்றி! உங்கள் மின்னஞ்சல் முகவரி பதிவு செய்யப்பட்டது. உங்கள் உலாவி அமைப்பில் அறிவிப்பை (Notifications) அனுமதித்தால் நீங்கள் தேர்ந்தெடுத்த நேரத்தில் நினைவூட்டல் திரையில் தோன்றும்.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'பதிவு செய்வதில் சிக்கல் ஏற்பட்டது.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Sri Bhakti செயலி நிறுவல் மற்றும் தினசரி நினைவூட்டல்"
    >
      <div className="bg-[#FDF9F0] border-2 border-[#C6922C] rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-2 rounded-xl hover:bg-[#F4EAD5] text-[#5B1A18]"
          aria-label="மூடு"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <BrandLogo size="sm" />
          <h2 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18] mt-3">
            செயலியை நிறுவுக & தினசரி நினைவூட்டல்
          </h2>
          <p className="text-xs sm:text-sm text-[#6E4E3A] mt-1 leading-relaxed">
            Sri Bhakti டிஜிட்டல் புத்தகத்தை உங்கள் அலைபேசியில் நிறுவி, உங்களுக்கு வசதியான
            நேரத்தில் தினமும் பக்திப் பாடல்கள் படிக்க நினைவூட்டல் பெறுங்கள்.
          </p>
        </div>

        <TempleDivider />

        {statusMsg && (
          <div className="mb-4 p-4 rounded-2xl bg-[#E7F4E8] border border-[#6D9B60] text-[#1F4A17] text-sm font-medium flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {showIosGuide && !alreadyInstalled && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FFF6DC] border border-[#D9AF5B] text-xs sm:text-sm text-[#5B1A18] space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Share className="w-4 h-4" />
              <span>iPhone / iPad-இல் நிறுவ:</span>
            </div>
            <p>
              Safari கீழே உள்ள <strong>Share (↑)</strong> ஐகானைத் தட்டி{' '}
              <strong>“Add to Home Screen”</strong> என்பதைத் தேர்ந்தெடுக்கவும்.
            </p>
          </div>
        )}

        <form onSubmit={handleInstallAndSubscribe} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1">
              மின்னஞ்சல் முகவரி (Email ID) <span className="text-[#8B1E24]">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8C4A27] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1">
                உங்கள் பெயர் <span className="text-[#8B1E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="முழுப் பெயர்"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1">
                ஊர் / கிராமம் <span className="text-[#8B1E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="எ.கா. மதுரை"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1">
              மாவட்டம் <span className="text-[#8B1E24]">*</span>
            </label>
            <input
              type="text"
              required
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="எ.கா. திருநெல்வேலி"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F4EAD5]/70 border border-[#C6922C]/50 space-y-2.5">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-sm text-[#3A1E14]">
              <input
                type="checkbox"
                checked={enableReminder}
                onChange={(e) => setEnableReminder(e.target.checked)}
                className="mt-1"
              />
              <span>
                <strong>தினசரி பஜனை நினைவூட்டல்</strong> அறிவிப்பை (Notification) என்
                அலைபேசியில் இயக்க அனுமதிக்கிறேன் (அமைப்புகள் பக்கத்தில் எப்போது வேண்டுமானாலும்
                நேரத்தை மாற்றலாம்).
              </span>
            </label>

            {enableReminder && (
              <div className="flex flex-wrap items-center gap-2 pl-6">
                <label className="text-xs font-bold text-[#5B1A18] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#8C4A27]" />
                  <span>நேரம்:</span>
                </label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#C6922C]/70 bg-white text-xs font-bold text-[#3A1E14]"
                />
                <span className="text-xs font-semibold text-[#7A4B2A]">
                  ({formatTamilTime12h(reminderTime)})
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] font-bold text-sm sm:text-base shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : canInstallPwa && !alreadyInstalled ? (
              <Download className="w-5 h-5" />
            ) : (
              <Smartphone className="w-5 h-5" />
            )}
            <span>
              {canInstallPwa && !alreadyInstalled
                ? 'செயலியை நிறுவு & நினைவூட்டலை இயக்கு'
                : 'மின்னஞ்சலைப் பதிவு செய்து நினைவூட்டலை இயக்கு'}
            </span>
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-[#C6922C]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={async () => {
              const res = await enableDailyReminder(reminderTime);
              if (res.permission === 'granted') {
                await showDevotionalNotification(true, reminderTime);
                setStatusMsg('சோதனை அறிவிப்பு உங்கள் திரையில் அனுப்பப்பட்டது!');
              } else {
                setErrorMsg('உலாவி அறிவிப்பு அனுமதி (Notification Permission) வழங்கப்படவில்லை.');
              }
            }}
            className="inline-flex items-center gap-1.5 text-[#5B1A18] font-bold hover:underline"
          >
            <Bell className="w-3.5 h-3.5 text-[#C6922C]" />
            <span>சோதனை அறிவிப்பு காண்க</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="text-[#6E4E3A] hover:text-[#3A1E14] font-medium"
          >
            பின்னர் பார்க்கலாம்
          </button>
        </div>
      </div>
    </div>
  );
};
