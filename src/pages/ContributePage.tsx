import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  FileText,
  Loader2,
  Upload,
} from 'lucide-react';
import type { Category, Song } from '../types';
import { submitPublicSong } from '../lib/bhajanApi';
import { extractUploadedSongFile } from '../lib/documentProcessor';
import { findDuplicateSong } from '../utils/tamil';
import { TempleDivider } from '../components/BrandLogo';

interface ContributePageProps {
  categories: Category[];
  existingSongs: Song[];
  isOnline: boolean;
  onOutboxUpdated: () => void;
}

export const ContributePage: React.FC<ContributePageProps> = ({
  categories,
  existingSongs,
  isOnline,
  onOutboxUpdated,
}) => {
  const [method, setMethod] = useState<'typed' | 'upload'>('typed');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [lyrics, setLyrics] = useState('');
  const [author, setAuthor] = useState('');
  const [notes, setNotes] = useState('');
  const [contactInfo, setContactInfo] = useState('');

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [queuedOfflineNotice, setQueuedOfflineNotice] = useState(false);

  const duplicateMatch =
    title.trim().length >= 3
      ? findDuplicateSong(title, lyrics || extractedText, existingSongs)
      : null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setErrorMsg('');
    setSuccessMsg('');
    setExtracting(true);
    setExtractProgress('கோப்பு படிக்கப்படுகிறது...');

    try {
      const result = await extractUploadedSongFile(file, (pct, label) => {
        setExtractProgress(`${label} (${pct}%)`);
      });
      if (!title.trim() && result.suggestedTitle) {
        setTitle(result.suggestedTitle);
      }
      setExtractedText(result.lyrics);
      if (!lyrics.trim() && result.lyrics) {
        setLyrics(result.lyrics);
      }
      setExtractProgress(result.warning || 'கோப்பிலிருந்து உரை வெற்றிகரமாகப் படிக்கப்பட்டது.');
    } catch (err) {
      setExtractProgress('');
      setErrorMsg(
        err instanceof Error ? err.message : 'கோப்பைப் படிப்பதில் சிக்கல் ஏற்பட்டது.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setQueuedOfflineNotice(false);

    if (!title.trim()) {
      setErrorMsg('தயவுசெய்து பாடல் தலைப்பை உள்ளிடவும்.');
      return;
    }

    if (method === 'typed' && !lyrics.trim()) {
      setErrorMsg('தயவுசெய்து பாடல் வரிகளை உள்ளிடவும்.');
      return;
    }

    if (method === 'upload' && !selectedFile) {
      setErrorMsg('தயவுசெய்து PDF, TXT, DOCX அல்லது படக் கோப்பைத் தேர்ந்தெடுக்கவும்.');
      return;
    }

    const cat = categories.find((c) => c.id === categoryId);

    setSubmitting(true);
    try {
      const res = await submitPublicSong({
        submission_type: method,
        title,
        category_id: categoryId || null,
        category_name_ta: cat?.name_ta ?? 'பொதுவான பக்திப் பாடல்கள்',
        lyrics: lyrics.trim() || extractedText.trim(),
        author,
        notes,
        contact_info: contactInfo,
        file: method === 'upload' ? selectedFile : null,
        extracted_text: extractedText,
      });

      setSuccessMsg(
        'தங்களின் பாடல் வெற்றிகரமாகச் சமர்ப்பிக்கப்பட்டது. நிர்வாகத்தின் சரிபார்ப்புக்குப் பிறகு வெளியிடப்படும். நன்றி!'
      );
      setQueuedOfflineNotice(res.queuedOffline);
      setTitle('');
      setLyrics('');
      setAuthor('');
      setNotes('');
      setContactInfo('');
      setSelectedFile(null);
      setExtractedText('');
      setExtractProgress('');
      onOutboxUpdated();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'சமர்ப்பிப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-8 border border-[#C6922C]/60">
        <div className="flex items-center gap-2.5 text-[#5B1A18]">
          <FilePlus2 className="w-7 h-7 text-[#C6922C]" />
          <div>
            <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">
              புதிய பாடல்களைச் சேர்க்க
            </h1>
            <p className="text-xs sm:text-sm text-[#6E4E3A]">
              உள்நுழைவு (Login) தேவையில்லை — நிர்வாகத்தின் சரிபார்ப்புக்குப் பிறகே புத்தகத்தில் வெளியிடப்படும்.
            </p>
          </div>
        </div>

        <TempleDivider />

        {/* Method Tabs */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setMethod('typed')}
            className={`p-3.5 rounded-2xl border-2 text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-all ${
              method === 'typed'
                ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18] shadow-sm'
                : 'bg-[#FDF9F0] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>முறை அ: பாடலைத் தட்டச்சு செய்ய</span>
          </button>
          <button
            type="button"
            onClick={() => setMethod('upload')}
            className={`p-3.5 rounded-2xl border-2 text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-all ${
              method === 'upload'
                ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18] shadow-sm'
                : 'bg-[#FDF9F0] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>முறை ஆ: கோப்பாகப் பதிவேற்ற</span>
          </button>
        </div>

        {!isOnline && (
          <div className="mb-5 p-4 rounded-2xl bg-[#F4EAD5] border border-[#C6922C] text-sm text-[#5B1A18]">
            தற்போது இணைய இணைப்பு இல்லை. உங்கள் சமர்ப்பிப்பு இந்தச் சாதனத்தில் பாதுகாப்பாகச் சேமிக்கப்பட்டு, இணையம் கிடைத்தவுடன் தானாக அனுப்பப்படும்.
          </div>
        )}

        {successMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E7F4E8] border-2 border-[#6D9B60] text-[#1F4A17] flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm sm:text-base font-medium">
              <p>{successMsg}</p>
              {queuedOfflineNotice && (
                <p className="text-xs text-[#2E5D24]">
                  (ஆஃப்லைன் வரிசையில் சேமிக்கப்பட்டுள்ளது — இணையம் வந்தவுடன் தானாக ஒத்திசைக்கப்படும்.)
                </p>
              )}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {duplicateMatch && (
          <div className="mb-5 p-4 rounded-2xl bg-[#FFF6DC] border border-[#D9AF5B] text-[#6B4611] flex items-start gap-2.5 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#C6922C]" />
            <div>
              <strong>கவனத்திற்கு:</strong> இதே போன்ற பாடல் ஏற்கனவே புத்தகத்தில் உள்ளது: “
              {duplicateMatch.title}”. திருத்தப்பட்ட புதிய பதிப்பு என்றால் மட்டும் தொடரவும்.
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {method === 'upload' && (
            <div className="p-5 rounded-2xl bg-[#FDF9F0] border-2 border-dashed border-[#C6922C] text-center space-y-3">
              <Upload className="w-8 h-8 mx-auto text-[#8C4A27]" />
              <div>
                <label className="block font-bold text-[#5B1A18] text-sm sm:text-base">
                  PDF, TXT, DOCX அல்லது படம் (JPG/PNG) பதிவேற்றவும்
                </label>
                <p className="text-xs text-[#6E4E3A] mt-0.5">
                  படங்கள் மற்றும் PDF-களில் உள்ள தமிழ் வரிகளைப் படிக்க முயற்சிக்கும்.
                </p>
              </div>
              <input
                type="file"
                accept=".pdf,.txt,.docx,image/png,image/jpeg,image/jpg,image/webp"
                onChange={handleFileChange}
                className="block mx-auto text-sm text-[#5B1A18] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-[#5B1A18] file:text-[#F8E7BD] hover:file:bg-[#461311] cursor-pointer"
              />
              {extracting && (
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8C4A27]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{extractProgress}</span>
                </div>
              )}
              {!extracting && extractProgress && (
                <div className="text-xs font-medium text-[#3B5E2B]">{extractProgress}</div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                பாடல் தலைப்பு <span className="text-[#8B1E24]">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="எ.கா. விநாயகனே வினை தீர்ப்பவனே"
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                கடவுள் / வகை <span className="text-[#8B1E24]">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name_ta}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
              பாடல் வரிகள் {method === 'typed' && <span className="text-[#8B1E24]">*</span>}
            </label>
            <textarea
              rows={9}
              required={method === 'typed'}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              placeholder="பாடலின் பல்லவி, சரணம் வரிகளை இங்கே தட்டச்சு செய்யவும்..."
              className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm sm:text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                பாடலின் ஆசிரியர் (விருப்பம்)
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="தெரிந்தால் மட்டும் குறிப்பிடவும்"
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
                தொடர்பு விவரம் (விருப்பம் – கட்டாயமல்ல)
              </label>
              <input
                type="text"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="பெயர் / அலைபேசி (விருப்பமிருந்தால்)"
                className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#5B1A18] mb-1.5">
              கூடுதல் தகவல் (விருப்பம்)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ராகம், தாளம் அல்லது பாடல் குறிப்பு"
              className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || extracting}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] font-bold text-base shadow-md disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
              <span>பாடலைச் சமர்ப்பிக்க</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
