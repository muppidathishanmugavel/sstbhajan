import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  Smartphone,
  UploadCloud,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { Category, OfflineCategoryDownload, Song } from '../types';
import { formatTamilDate } from '../utils/tamil';
import { TempleDivider } from '../components/BrandLogo';

interface OfflineBookPageProps {
  isOnline: boolean;
  categories: Category[];
  songs: Song[];
  offlineDownloads: OfflineCategoryDownload[];
  pendingOutboxCount: number;
  lastSyncedAt?: string;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onDownloadAll: () => Promise<{ count: number; pdfsCached: number }>;
  onDownloadCategory: (categoryId: string) => Promise<{ count: number; pdfsCached: number }>;
  onSyncOutbox: () => Promise<{ synced: number; failed: number }>;
}

export const OfflineBookPage: React.FC<OfflineBookPageProps> = ({
  isOnline,
  categories,
  songs,
  offlineDownloads,
  pendingOutboxCount,
  lastSyncedAt,
  canInstallPwa,
  onInstallPwa,
  onDownloadAll,
  onDownloadCategory,
  onSyncOutbox,
}) => {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const allDownloadRecord = offlineDownloads.find((d) => d.category_id === '__ALL__');

  const handleDownloadAll = async () => {
    setBusyKey('all');
    setStatusMessage('');
    setErrorMessage('');
    try {
      const res = await onDownloadAll();
      setStatusMessage(
        `${res.count} பாடல்கள் வெற்றிகரமாக ஆஃப்லைன் புத்தகத்தில் சேமிக்கப்பட்டன. இனி இணையம் இல்லாமலும் படிக்கலாம் மற்றும் தேடலாம்.`
      );
    } catch {
      setErrorMessage('அனைத்து பாடல்களையும் பதிவிறக்குவதில் சிக்கல் ஏற்பட்டது.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDownloadCat = async (catId: string, name: string) => {
    setBusyKey(catId);
    setStatusMessage('');
    setErrorMessage('');
    try {
      const res = await onDownloadCategory(catId);
      setStatusMessage(`“${name}” பிரிவின் ${res.count} பாடல்கள் ஆஃப்லைனில் சேமிக்கப்பட்டன.`);
    } catch {
      setErrorMessage('பிரிவுப் பாடல்களைப் பதிவிறக்குவதில் பிழை ஏற்பட்டது.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSyncOutbox = async () => {
    setBusyKey('outbox');
    setStatusMessage('');
    setErrorMessage('');
    try {
      const res = await onSyncOutbox();
      if (res.synced > 0) {
        setStatusMessage(
          `காத்திருந்த ${res.synced} சமர்ப்பிப்பு/பரிந்துரைகள் இணையத்தில் வெற்றிகரமாக அனுப்பப்பட்டன.`
        );
      } else {
        setStatusMessage('அனுப்பப்பட வேண்டிய புதிய பதிவுகள் இல்லை அல்லது இணைய இணைப்பு இல்லை.');
      }
    } catch {
      setErrorMessage('ஒத்திசைப்பில் பிழை ஏற்பட்டது.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 space-y-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-8 border border-[#C6922C]/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[#5B1A18]">
            <Download className="w-7 h-7 text-[#C6922C]" />
            <div>
              <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">ஆஃப்லைன் புத்தகம்</h1>
              <p className="text-xs sm:text-sm text-[#6E4E3A]">
                இணைய இணைப்பு இல்லாத நேரத்திலும் பக்திப் பாடல்களைத் தடையின்றிப் படிக்கவும் தேடவும்.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border ${
              isOnline
                ? 'bg-[#E7F4E8] text-[#284B1C] border-[#9BB68A]'
                : 'bg-[#5B1A18] text-[#F8E7BD] border-[#D9AF5B]'
            }`}
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            <span>
              {isOnline
                ? 'இணைய இணைப்பு உள்ளது'
                : 'இணைய இணைப்பு இல்லை – ஆஃப்லைன் புத்தகத்தில் படிக்கலாம்.'}
            </span>
          </span>
        </div>

        <TempleDivider />

        {/* Honest First-Time Requirement Notice */}
        <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 text-sm text-[#4A2518] leading-relaxed mb-6">
          <strong>முக்கிய தகவல்:</strong> முதல் முறை இந்தச் செயலியைத் திறந்து பாடல்களைப் பதிவிறக்க இணைய இணைப்பு தேவைப்படும். பாடல்கள் உங்கள் சாதனத்தில் (IndexedDB) பதிவிறக்கம் செய்யப்பட்ட பிறகு, இணைய இணைப்பு இல்லாதபோதும் அனைத்துப் பாடல்களையும் படிக்கலாம், தேடலாம், பிடித்தவையைச் சேமிக்கலாம்.
        </div>

        {statusMessage && (
          <div className="mb-5 p-4 rounded-2xl bg-[#E7F4E8] border border-[#6D9B60] text-[#1F4A17] text-sm font-medium flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-5 p-4 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium">
            {errorMessage}
          </div>
        )}

        {/* Primary Download & PWA Install Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="p-5 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] border border-[#D9AF5B] flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-tamil-serif text-xl font-bold">முழு புத்தகப் பதிவிறக்கம்</h2>
              <p className="text-xs sm:text-sm text-[#E7CFA0] mt-1">
                தற்போது சாதனத்தில் சேமிக்கப்பட்டுள்ள பாடல்கள்: <strong>{songs.length}</strong>
              </p>
              {allDownloadRecord && (
                <p className="text-xs text-[#F8D878] mt-1">
                  கடைசி முழுப் பதிவிறக்கம்: {formatTamilDate(allDownloadRecord.downloaded_at)}
                </p>
              )}
              {lastSyncedAt && (
                <p className="text-xs text-[#E7CFA0] mt-0.5">
                  கடைசி ஒத்திசைவு: {formatTamilDate(lastSyncedAt)}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleDownloadAll}
              disabled={busyKey === 'all'}
              className="w-full py-3 px-4 rounded-xl bg-[#D9AF5B] hover:bg-[#C6922C] text-[#3A0E0D] font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {busyKey === 'all' ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5" />
              )}
              <span>அனைத்து பாடல்களையும் பதிவிறக்கவும்</span>
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-tamil-serif text-xl font-bold text-[#5B1A18]">
                செயலி நிறுவல் & ஒத்திசைவு
              </h2>
              <p className="text-xs sm:text-sm text-[#6E4E3A] mt-1">
                உங்கள் அலைபேசி முகப்புத் திரையில் (Home Screen) புத்தகச் செயலியாக நிறுவிப் பயன்படுத்தலாம்.
              </p>
              <div className="mt-3 text-xs font-semibold text-[#8C4A27]">
                அனுப்பக் காத்திருக்கும் சமர்ப்பிப்புகள் / பரிந்துரைகள்: {pendingOutboxCount}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onInstallPwa}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#5B1A18] text-[#F8E7BD] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {canInstallPwa
                    ? 'செயலியாக நிறுவுக (PWA) & 7 மணி நினைவூட்டல்'
                    : '7 மணி நினைவூட்டல் & மின்னஞ்சல் பதிவு'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSyncOutbox}
                disabled={busyKey === 'outbox' || !isOnline}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#C6922C] bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {busyKey === 'outbox' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <UploadCloud className="w-4 h-4" />
                )}
                <span>காத்திருக்கும் பதிவுகளை அனுப்பு</span>
              </button>
            </div>
          </div>
        </div>

        {/* Per-Category Offline Downloads */}
        <h2 className="font-tamil-serif text-xl font-bold text-[#5B1A18] mb-3">
          கடவுள் வாரியாகப் பதிவிறக்க
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => {
            const dl = offlineDownloads.find((d) => d.category_id === cat.id);
            const countInLocal = songs.filter((s) => s.category_id === cat.id).length;
            return (
              <div
                key={cat.id}
                className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/45 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-tamil-serif font-bold text-sm text-[#5B1A18] truncate">
                    {cat.name_ta}
                  </div>
                  <div className="text-xs text-[#6E4E3A] mt-0.5">
                    {countInLocal} பாடல்கள்
                    {dl ? ` • சேமித்தது (${formatTamilDate(dl.downloaded_at)})` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadCat(cat.id, cat.name_ta)}
                  disabled={busyKey === cat.id}
                  className="px-3 py-2 rounded-xl bg-[#3B5E2B] hover:bg-[#2F4B22] text-white text-xs font-semibold shrink-0 inline-flex items-center gap-1 disabled:opacity-60"
                >
                  {busyKey === cat.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>சேமி</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
