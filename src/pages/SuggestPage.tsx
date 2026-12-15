import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquarePlus,
  X,
} from 'lucide-react';
import type { Category, Song, SuggestionReportType } from '../types';
import { submitSongSuggestion } from '../lib/bhajanApi';
import { TempleDivider } from '../components/BrandLogo';

interface SuggestPageProps {
  categories: Category[];
  songs: Song[];
  initialSongForReport?: Song | null;
  isOnline: boolean;
  onClearInitialReportSong: () => void;
  onOutboxUpdated: () => void;
}

export const SuggestPage: React.FC<SuggestPageProps> = ({
  categories,
  songs,
  initialSongForReport,
  isOnline,
  onClearInitialReportSong,
  onOutboxUpdated,
}) => {
  const [reportType, setReportType] = useState<SuggestionReportType>(
    initialSongForReport ? 'spelling_correction' : 'new_song'
  );
  const [relatedSongId, setRelatedSongId] = useState<string>(initialSongForReport?.id ?? '');
  const [songName, setSongName] = useState<string>(initialSongForReport?.title ?? '');
  const [deityName, setDeityName] = useState<string>(() => {
    if (initialSongForReport) {
      return (
        categories.find((c) => c.id === initialSongForReport.category_id)?.name_ta ??
        categories[0]?.name_ta ??
        'முருகன் பாடல்கள்'
      );
    }
    return categories[0]?.name_ta ?? 'விநாயகர் பாடல்கள்';
  });
  const [detailsOrLyrics, setDetailsOrLyrics] = useState('');
  const [sourceReference, setSourceReference] = useState('');

  // Mandatory sender identity details (no OTP / verification required)
  const [senderName, setSenderName] = useState('');
  const [senderArea, setSenderArea] = useState('');
  const [senderMobile, setSenderMobile] = useState('');

  // Reference photos / files
  const [attachments, setAttachments] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (initialSongForReport) {
      setReportType('spelling_correction');
      setRelatedSongId(initialSongForReport.id);
      setSongName(initialSongForReport.title);
      const cat = categories.find((c) => c.id === initialSongForReport.category_id);
      if (cat) setDeityName(cat.name_ta);
    }
  }, [initialSongForReport, categories]);

  const handleSelectExistingSong = (songId: string) => {
    setRelatedSongId(songId);
    const found = songs.find((s) => s.id === songId);
    if (found) {
      setSongName(found.title);
      const cat = categories.find((c) => c.id === found.category_id);
      if (cat) setDeityName(cat.name_ta);
    }
  };

  const handleFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    setAttachments((prev) => [...prev, ...picked].slice(0, 5));
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!songName.trim() || !deityName.trim()) {
      setErrorMsg('பாடல் பெயர் மற்றும் கடவுள் / வகையை உள்ளிடவும்.');
      return;
    }

    if (!senderName.trim() || !senderArea.trim() || !senderMobile.trim()) {
      setErrorMsg('உங்கள் பெயர், ஊர் / பகுதி மற்றும் அலைபேசி எண்ணை அவசியம் உள்ளிடவும்.');
      return;
    }

    const digitsOnly = senderMobile.replace(/\D/g, '');
    if (digitsOnly.length < 8) {
      setErrorMsg('சரியான அலைபேசி எண்ணை உள்ளிடவும் (குறைந்தது 8 இலக்கங்கள்).');
      return;
    }

    if (reportType === 'spelling_correction' && !detailsOrLyrics.trim() && attachments.length === 0) {
      setErrorMsg('திருத்த வேண்டிய வரிகள் அல்லது ஆதாரப் படத்தை உள்ளிடவும்.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitSongSuggestion({
        report_type: reportType,
        related_song_id: relatedSongId || null,
        song_name: songName,
        deity_name: deityName,
        details_or_lyrics: detailsOrLyrics,
        source_reference: sourceReference,
        sender_name: senderName,
        sender_area: senderArea,
        sender_mobile: senderMobile,
        attachments,
      });

      setSuccessMsg(
        res.queuedOffline
          ? 'உங்கள் செய்தி மற்றும் குறிப்புகள் ஆஃப்லைனில் சேமிக்கப்பட்டன. இணையம் கிடைத்தவுடன் நிர்வாகிக்கு மட்டுமே தனிப்பட்ட முறையில் அனுப்பப்படும். நன்றி!'
          : 'உங்கள் பரிந்துரை / திருத்தச் செய்தி நிர்வாகிக்கு மட்டுமே வெற்றிகரமாக அனுப்பப்பட்டது. நிர்வாகத்தின் சரிபார்ப்புக்குப் பிறகு புத்தகத்தில் மேம்படுத்தப்படும். நன்றி!'
      );
      setSongName('');
      setRelatedSongId('');
      setDetailsOrLyrics('');
      setSourceReference('');
      setAttachments([]);
      onClearInitialReportSong();
      onOutboxUpdated();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'செய்தி அனுப்புவதில் பிழை ஏற்பட்டது.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-8 border border-[#C6922C]/60">
        <div className="flex items-center gap-2.5 text-[#5B1A18]">
          <MessageSquarePlus className="w-7 h-7 text-[#C6922C]" />
          <div>
            <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">
              புதிய பாடலைப் பரிந்துரைக்க / பிழைத் திருத்தம்
            </h1>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              புதிய பாடல் பரிந்துரை அல்லது எழுத்துப் பிழைத் திருத்தங்களை ஆதாரப் படங்களுடன் நிர்வாகிக்கு மட்டுமே அனுப்பலாம்.
            </p>
          </div>
        </div>

        <TempleDivider />

        {/* Internal Admin-only & No-verification info banner */}
        <div className="mb-5 p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/70 text-xs sm:text-sm text-[#4A2518] flex items-start gap-2.5">
          <Lock className="w-5 h-5 text-[#5B1A18] shrink-0 mt-0.5" />
          <div>
            <strong>தனிப்பட்ட நிர்வாகச் செய்தி:</strong> இந்தப் படிவம் வழியாக அனுப்பப்படும் செய்திகள், குறிப்புகள் மற்றும் படங்கள்{' '}
            <strong>நிர்வாகிக்கு மட்டுமே</strong> தெரியும். அடையாளச் சரிபார்ப்பு (OTP / Login) எதுவும் தேவையில்லை; தொடர்பு கொள்ள உங்கள் பெயர், ஊர்/பகுதி மற்றும் அலைபேசி எண் மட்டும் குறிப்பிட்டால் போதும்.
          </div>
        </div>

        {/* Report Type Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => {
              setReportType('new_song');
              setRelatedSongId('');
            }}
            className={`p-3.5 rounded-2xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              reportType === 'new_song'
                ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                : 'bg-[#FDF9F0] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>புதிய பாடலைப் பரிந்துரைக்க</span>
          </button>

          <button
            type="button"
            onClick={() => setReportType('spelling_correction')}
            className={`p-3.5 rounded-2xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
              reportType === 'spelling_correction'
                ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                : 'bg-[#FDF9F0] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
            }`}
          >
            <AlertCircle className="w-4 h-4" />
            <span>எழுத்துப் பிழை / வரிகள் திருத்தம்</span>
          </button>
        </div>

        {!isOnline && (
          <div className="mb-5 p-4 rounded-2xl bg-[#F4EAD5] border border-[#C6922C] text-sm text-[#5B1A18]">
            இணைய இணைப்பு இல்லை. உங்கள் செய்தி & படங்கள் இந்தச் சாதனத்தில் சேமிக்கப்பட்டு, இணையம் வந்தவுடன் தானாக நிர்வாகிக்கு அனுப்பப்படும்.
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E7F4E8] border-2 border-[#6D9B60] text-[#1F4A17] flex items-start gap-3 text-sm sm:text-base font-medium">
            <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {reportType === 'spelling_correction' && (
            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                பிழை திருத்த வேண்டிய பாடலைத் தேர்ந்தெடுக்கவும் (விருப்பம்)
              </label>
              <select
                value={relatedSongId}
                onChange={(e) => handleSelectExistingSong(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              >
                <option value="">-- புத்தகத்தில் உள்ள பாடலைத் தேர்ந்தெடுக்கவும் --</option>
                {songs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                பாடலின் பெயர் / முதல் வரி <span className="text-[#8B1E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={songName}
                onChange={(e) => setSongName(e.target.value)}
                placeholder="எ.கா. முருகன் பாடல்கள் – பாட்டு 1"
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                கடவுள் அல்லது அம்மன் <span className="text-[#8B1E24]">*</span>
              </label>
              <select
                value={deityName}
                onChange={(e) => setDeityName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name_ta}>
                    {cat.name_ta}
                  </option>
                ))}
                <option value="மற்ற தெய்வங்கள்">மற்ற தெய்வங்கள்</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
              {reportType === 'spelling_correction'
                ? 'எழுத்துப் பிழை / சரியான வரிகள் & திருத்த விவரம்'
                : 'பாடல் விவரம் அல்லது தெரிந்த வரிகள்'}
            </label>
            <textarea
              rows={5}
              value={detailsOrLyrics}
              onChange={(e) => setDetailsOrLyrics(e.target.value)}
              placeholder={
                reportType === 'spelling_correction'
                  ? 'எந்த வரியில் என்ன பிழை உள்ளது, சரியான எழுத்துக்கூட்டல் என்ன என்பதைக் குறிப்பிடவும்...'
                  : 'பாடலைப் பற்றிய விவரம் அல்லது நினைவிலுள்ள வரிகளைப் பகிரலாம்...'
              }
              className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
              ஆதாரம் / பக்க எண் / குறிப்பு (விருப்பம்)
            </label>
            <input
              type="text"
              value={sourceReference}
              onChange={(e) => setSourceReference(e.target.value)}
              placeholder="எ.கா. கையெழுத்துப் புத்தகம் பக்கம் 24 / பழைய பதிப்பு"
              className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
          </div>

          {/* Reference Photos / Files Upload */}
          <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-dashed border-[#C6922C] space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="text-sm font-bold text-[#5B1A18] flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4 text-[#8C4A27]" />
                  <span>ஆதாரப் படங்கள் / பக்கப் புகைப்படங்கள் (விருப்பம் – அதிகபட்சம் 5)</span>
                </div>
                <p className="text-xs text-[#6E4E3A] mt-0.5">
                  கையெழுத்துப் புத்தகப் பக்கம் அல்லது அச்சிடப்பட்ட பாடலின் புகைப்படத்தை (JPG/PNG/PDF) இணைக்கலாம்.
                </p>
              </div>
              <label className="px-4 py-2 rounded-xl bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs font-bold cursor-pointer">
                படம் / கோப்பு சேர்
                <input
                  type="file"
                  accept="image/*,.pdf"
                  multiple
                  onChange={handleFilesSelect}
                  className="hidden"
                />
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {attachments.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#C6922C]/50 text-xs text-[#5B1A18]"
                  >
                    <span className="truncate max-w-[180px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#8B1E24] hover:bg-[#FDECEC] rounded p-0.5"
                      aria-label="நீக்கு"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mandatory Sender Identity Section (No Verification Required) */}
          <div className="p-4 rounded-2xl bg-[#F4EAD5]/60 border border-[#C6922C]/60 space-y-3">
            <div className="text-sm font-bold text-[#5B1A18]">
              அனுப்புநர் விவரம் (கட்டாயம் — அடையாளச் சரிபார்ப்பு தேவையில்லை)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                  உங்கள் பெயர் <span className="text-[#8B1E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="முழுப் பெயர்"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                  ஊர் / பகுதி <span className="text-[#8B1E24]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={senderArea}
                  onChange={(e) => setSenderArea(e.target.value)}
                  placeholder="எ.கா. சங்கன்திரடு / மதுரை"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                  அலைபேசி எண் <span className="text-[#8B1E24]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={senderMobile}
                  onChange={(e) => setSenderMobile(e.target.value)}
                  placeholder="10 இலக்க எண்"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] font-bold text-base shadow-md disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            <span>நிர்வாகிக்குச் செய்தி அனுப்புக</span>
          </button>
        </form>
      </div>
    </div>
  );
};
