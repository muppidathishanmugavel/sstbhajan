import React, { useState } from 'react';
import { CheckCircle2, Download, MoreVertical, Settings, Share, Smartphone, X } from 'lucide-react';
import { isIosDevice, isRunningAsInstalledPwa } from '../lib/notifications';
import { BrandLogo, TempleDivider } from './BrandLogo';

interface InstallReminderModalProps {
  isOpen: boolean;
  canInstallPwa: boolean;
  onTriggerNativeInstall: () => Promise<boolean>;
  onOpenSettings?: () => void;
  onClose: () => void;
}

export const InstallReminderModal: React.FC<InstallReminderModalProps> = ({
  isOpen,
  canInstallPwa,
  onTriggerNativeInstall,
  onOpenSettings,
  onClose,
}) => {
  const [installing, setInstalling] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);

  if (!isOpen) return null;

  const alreadyInstalled = installedJustNow || isRunningAsInstalledPwa();
  const isIos = isIosDevice();

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      const accepted = await onTriggerNativeInstall();
      if (accepted) {
        setInstalledJustNow(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Sri Bhakti செயலியை அலைபேசியில் நிறுவுக"
    >
      <div className="bg-[#FDF9F0] border-2 border-[#C6922C] rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl relative">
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
            அலைபேசியில் செயலியாக நிறுவுக
          </h2>
          <p className="text-xs sm:text-sm text-[#6E4E3A] mt-1 leading-relaxed">
            உள்நுழைவு (Login) அல்லது மின்னஞ்சல் எதுவுமின்றி உங்கள் போனின் முகப்புத் திரையில்
            நேரடியாகச் சேர்த்துக்கொள்ளலாம்.
          </p>
        </div>

        <TempleDivider />

        {alreadyInstalled ? (
          <div className="p-4 rounded-2xl bg-[#E7F4E8] border border-[#6D9B60] text-[#1F4A17] text-sm font-medium flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>
              Sri Bhakti செயலி உங்கள் சாதனத்தில் நிறுவப்பட்டுள்ளது! இனி முகப்புத் திரையிலிருந்து
              நேரடியாகத் திறந்து படிக்கலாம்.
            </span>
          </div>
        ) : canInstallPwa ? (
          <div className="space-y-4">
            <ul className="space-y-2 text-xs sm:text-sm text-[#3A1E14] bg-[#F4EAD5]/60 p-3.5 rounded-2xl border border-[#C6922C]/45">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3B5E2B] shrink-0" />
                <span>தனிப்பட்ட விவரங்கள் எதுவும் தேவையில்லை</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3B5E2B] shrink-0" />
                <span>இணையம் இல்லாதபோதும் (Offline) படிக்கலாம்</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#3B5E2B] shrink-0" />
                <span>மிகக் குறைந்த சேமிப்பிடம் மட்டுமே எடுக்கும்</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="w-full py-3.5 px-5 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] font-bold text-sm sm:text-base shadow-md inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <Download className="w-5 h-5" />
              <span>{installing ? 'நிறுவப்படுகிறது...' : 'இப்போதே செயலியை நிறுவு (Install)'}</span>
            </button>
          </div>
        ) : isIos ? (
          <div className="p-4 rounded-2xl bg-[#FFF6DC] border border-[#D9AF5B] text-xs sm:text-sm text-[#5B1A18] space-y-2.5">
            <div className="font-bold flex items-center gap-1.5 text-sm">
              <Smartphone className="w-4 h-4" />
              <span>iPhone / iPad-இல் நிறுவ (2 எளிய படிகள்):</span>
            </div>
            <p className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                Safari கீழே உள்ள <Share className="w-4 h-4 inline text-[#5B1A18]" />{' '}
                <strong>Share</strong> பட்டனைத் தட்டவும்.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                <strong>“Add to Home Screen”</strong> என்பதைத் தேர்ந்தெடுக்கவும்.
              </span>
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#FFF6DC] border border-[#D9AF5B] text-xs sm:text-sm text-[#5B1A18] space-y-2.5">
            <div className="font-bold flex items-center gap-1.5 text-sm">
              <Smartphone className="w-4 h-4" />
              <span>Android Chrome-இல் நிறுவ (2 எளிய படிகள்):</span>
            </div>
            <p className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                மேல் வலது மூலையில் உள்ள <MoreVertical className="w-4 h-4 inline" /> (Menu)
                குறியைத் தட்டவும்.
              </span>
            </p>
            <p className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                <strong>“Add to Home screen”</strong> அல்லது <strong>“Install app”</strong>{' '}
                என்பதைத் தட்டவும்.
              </span>
            </p>
          </div>
        )}

        <div className="mt-5 pt-3 border-t border-[#C6922C]/35 flex flex-wrap items-center justify-between gap-2 text-xs">
          {onOpenSettings ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1.5 text-[#5B1A18] font-bold hover:underline"
            >
              <Settings className="w-3.5 h-3.5 text-[#C6922C]" />
              <span>நினைவூட்டல் நேரம் அமைக்க</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="text-[#6E4E3A] hover:text-[#3A1E14] font-semibold"
          >
            மூடு
          </button>
        </div>
      </div>
    </div>
  );
};
