import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  FileUp,
  History,
  Layers,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Category,
  ContributionLog,
  Song,
  SongSubmission,
  SongSuggestion,
  SubscriberRecord,
} from '../types';
import {
  adminApproveSubmission,
  adminDeleteCategory,
  adminDeleteSong,
  adminLoadAllQueues,
  adminPushAllSongsToGoogleSheet,
  adminRejectSubmission,
  adminSaveCategory,
  adminSaveSong,
  adminUpdateSuggestionStatus,
  checkCurrentAdmin,
  getGoogleSheetApiUrl,
  isGoogleSheetConfigured,
  isLocalPasscodeSet,
  setGoogleSheetApiUrl,
  setupLocalAdminPasscode,
  signInAdmin,
  signOutAdmin,
} from '../lib/bhajanApi';
import { extractPdfSongContent } from '../lib/documentProcessor';
import { findDuplicateSong, formatTamilDate } from '../utils/tamil';
import { TempleDivider } from '../components/BrandLogo';

type AdminTab =
  | 'pdf-import'
  | 'songs'
  | 'submissions'
  | 'suggestions'
  | 'categories'
  | 'history';

interface PdfImportDraft {
  localId: string;
  file: File;
  title: string;
  categoryId: string;
  lyrics: string;
  author: string;
  notes: string;
  isFeatured: boolean;
  usedOcr: boolean;
  pageCount: number;
  status: 'extracting' | 'ready' | 'publishing' | 'published' | 'error';
  progressText: string;
  warning?: string;
}

interface AdminPageProps {
  categories: Category[];
  songs: Song[];
  isOnline: boolean;
  onRefreshData: () => Promise<void>;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  categories,
  songs,
  isOnline,
  onRefreshData,
}) => {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [adminModeLabel, setAdminModeLabel] = useState<string | null>(null);

  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('songs');
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerErr, setBannerErr] = useState('');

  // Google Sheets Connection Config
  const [sheetUrlInput, setSheetUrlInput] = useState(() => getGoogleSheetApiUrl());
  const [pushingSheet, setPushingSheet] = useState(false);

  // PDF Batch Import State (Extracts Tamil text only; no public PDF download)
  const [pdfDrafts, setPdfDrafts] = useState<PdfImportDraft[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);

  // Manual Song Form State
  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [songTitle, setSongTitle] = useState('');
  const [songCatId, setSongCatId] = useState(categories[0]?.id ?? '');
  const [songLyrics, setSongLyrics] = useState('');
  const [songAuthor, setSongAuthor] = useState('');
  const [songNotes, setSongNotes] = useState('');
  const [songOrder, setSongOrder] = useState(100);
  const [songFeatured, setSongFeatured] = useState(false);
  const [savingSong, setSavingSong] = useState(false);
  const [songFilter, setSongFilter] = useState('');

  // Moderation & Admin Lists
  const [submissions, setSubmissions] = useState<SongSubmission[]>([]);
  const [suggestions, setSuggestions] = useState<SongSuggestion[]>([]);
  const [logs, setLogs] = useState<ContributionLog[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Selected submission editor
  const [reviewSub, setReviewSub] = useState<SongSubmission | null>(null);
  const [subEditTitle, setSubEditTitle] = useState('');
  const [subEditCatId, setSubEditCatId] = useState('');
  const [subEditLyrics, setSubEditLyrics] = useState('');
  const [subEditAuthor, setSubEditAuthor] = useState('');
  const [subEditNotes, setSubEditNotes] = useState('');
  const [subAdminNote, setSubAdminNote] = useState('');

  // Selected suggestion / correction modal
  const [reviewSug, setReviewSug] = useState<SongSuggestion | null>(null);
  const [sugTargetSongId, setSugTargetSongId] = useState<string>('');
  const [sugFixTitle, setSugFixTitle] = useState('');
  const [sugFixLyrics, setSugFixLyrics] = useState('');
  const [sugAdminNote, setSugAdminNote] = useState('');
  const [savingSugFix, setSavingSugFix] = useState(false);

  // Category Form State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(15);

  useEffect(() => {
    if (!songCatId && categories[0]?.id) {
      setSongCatId(categories[0].id);
    }
  }, [categories, songCatId]);

  const loadAdminQueues = async () => {
    setLoadingAdminData(true);
    try {
      const res = await adminLoadAllQueues();
      setSubmissions(res.submissions);
      setSuggestions(res.suggestions);
      setLogs(res.logs);
      setSubscribers(res.subscribers);
    } catch (err) {
      setBannerErr(
        err instanceof Error ? err.message : 'நிர்வாகத் தரவுகளைப் பெறுவதில் சிக்கல்.'
      );
    } finally {
      setLoadingAdminData(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [session, hasLocal] = await Promise.all([
          checkCurrentAdmin(),
          isLocalPasscodeSet(),
        ]);
        if (!mounted) return;
        if (session) {
          setAdminModeLabel(session.mode);
          await loadAdminQueues();
        } else {
          setNeedsSetup(!hasLocal && !isGoogleSheetConfigured());
        }
      } finally {
        if (mounted) setCheckingAuth(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSetupPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcode.trim().length < 4) {
      setAuthError('கடவுச்சொல் குறைந்தது 4 எழுத்துகள் இருக்க வேண்டும்.');
      return;
    }
    if (passcode.trim() !== confirmPasscode.trim()) {
      setAuthError('இரு கடவுச்சொற்களும் பொருந்தவில்லை.');
      return;
    }
    setSigningIn(true);
    try {
      await setupLocalAdminPasscode(passcode);
      setAdminModeLabel('உள்ளூர் / ஆஃப்லைன் நிர்வாகம்');
      setNeedsSetup(false);
      setPasscode('');
      setConfirmPasscode('');
      await loadAdminQueues();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'அமைப்பதில் பிழை.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const res = await signInAdmin(passcode);
      setAdminModeLabel(res.mode);
      setPasscode('');
      await loadAdminQueues();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'உள்நுழைவு தோல்வியடைந்தது.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setAdminModeLabel(null);
  };

  // =========================================================================
  // PDF Batch Upload & Tamil OCR Handlers (Text Extraction Only)
  // =========================================================================
  const processSinglePdfDraft = async (draftId: string, file: File, forceOcr = false) => {
    setPdfDrafts((prev) =>
      prev.map((d) =>
        d.localId === draftId
          ? {
              ...d,
              status: 'extracting',
              progressText: forceOcr ? 'தமிழ் OCR இயக்கப்படுகிறது...' : 'PDF படிக்கப்படுகிறது...',
            }
          : d
      )
    );

    try {
      const extracted = await extractPdfSongContent(file, {
        forceOcr,
        onProgress: (pct, label) => {
          setPdfDrafts((prev) =>
            prev.map((d) =>
              d.localId === draftId ? { ...d, progressText: `${label} (${pct}%)` } : d
            )
          );
        },
      });

      setPdfDrafts((prev) =>
        prev.map((d) =>
          d.localId === draftId
            ? {
                ...d,
                title: extracted.suggestedTitle || d.title,
                lyrics: extracted.lyrics,
                usedOcr: extracted.usedOcr,
                pageCount: extracted.pageCount,
                status: 'ready',
                progressText: extracted.usedOcr ? 'OCR உரை தயார்' : 'PDF உரை தயார்',
                warning: extracted.warning,
              }
            : d
        )
      );
    } catch (err) {
      setPdfDrafts((prev) =>
        prev.map((d) =>
          d.localId === draftId
            ? {
                ...d,
                status: 'error',
                progressText:
                  err instanceof Error ? err.message : 'PDF பிரித்தெடுத்தல் தோல்வி',
              }
            : d
        )
      );
    }
  };

  const handleBatchPdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const defaultCat = categories[0]?.id ?? '';
    const newDrafts: PdfImportDraft[] = files.map((file) => ({
      localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      title: file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '),
      categoryId: defaultCat,
      lyrics: '',
      author: '',
      notes: '',
      isFeatured: false,
      usedOcr: false,
      pageCount: 1,
      status: 'extracting',
      progressText: 'வரிசையில் உள்ளது...',
    }));

    setPdfDrafts((prev) => [...prev, ...newDrafts]);
    if (!selectedDraftId && newDrafts[0]) {
      setSelectedDraftId(newDrafts[0].localId);
    }

    for (const draft of newDrafts) {
      await processSinglePdfDraft(draft.localId, draft.file, false);
    }
    e.target.value = '';
  };

  const publishPdfDraft = async (draft: PdfImportDraft) => {
    if (!draft.title.trim() || !draft.lyrics.trim()) {
      setBannerErr('வெளியிடுவதற்கு முன் பாடல் தலைப்பு மற்றும் வரிகள் இருப்பதை உறுதிசெய்யவும்.');
      return;
    }

    setBannerErr('');
    setPdfDrafts((prev) =>
      prev.map((d) =>
        d.localId === draft.localId
          ? { ...d, status: 'publishing', progressText: 'வெளியிடப்படுகிறது...' }
          : d
      )
    );

    try {
      await adminSaveSong({
        title: draft.title,
        category_id: draft.categoryId,
        lyrics: draft.lyrics,
        author: draft.author,
        notes: draft.notes,
        is_featured: draft.isFeatured,
        status: 'published',
      });

      setPdfDrafts((prev) =>
        prev.map((d) =>
          d.localId === draft.localId
            ? { ...d, status: 'published', progressText: 'வெளியிடப்பட்டது' }
            : d
        )
      );
      setBannerMsg(`“${draft.title}” வெற்றிகரமாகப் புத்தகத்தில் வெளியிடப்பட்டது.`);
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setPdfDrafts((prev) =>
        prev.map((d) =>
          d.localId === draft.localId
            ? {
                ...d,
                status: 'error',
                progressText:
                  err instanceof Error ? err.message : 'வெளியிடுவதில் பிழை',
              }
            : d
        )
      );
    }
  };

  const selectedDraft = pdfDrafts.find((d) => d.localId === selectedDraftId) ?? null;

  // =========================================================================
  // Manual Song CRUD
  // =========================================================================
  const resetSongForm = () => {
    setEditingSongId(null);
    setSongTitle('');
    setSongCatId(categories[0]?.id ?? '');
    setSongLyrics('');
    setSongAuthor('');
    setSongNotes('');
    setSongOrder(100);
    setSongFeatured(false);
  };

  const handleEditSongClick = (s: Song) => {
    setEditingSongId(s.id);
    setSongTitle(s.title);
    setSongCatId(s.category_id);
    setSongLyrics(s.lyrics);
    setSongAuthor(s.author ?? '');
    setSongNotes(s.notes ?? '');
    setSongOrder(s.book_page_order ?? 100);
    setSongFeatured(s.is_featured);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveManualSong = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerErr('');
    setBannerMsg('');
    if (!songTitle.trim() || !songLyrics.trim()) {
      setBannerErr('தலைப்பு மற்றும் பாடல் வரிகள் அவசியம்.');
      return;
    }

    setSavingSong(true);
    try {
      const existing = editingSongId ? songs.find((s) => s.id === editingSongId) : undefined;
      await adminSaveSong(
        {
          title: songTitle,
          category_id: songCatId,
          lyrics: songLyrics,
          author: songAuthor,
          notes: songNotes,
          book_page_order: songOrder,
          is_featured: songFeatured,
          created_at: existing?.created_at,
        },
        editingSongId ?? undefined
      );

      setBannerMsg(
        editingSongId ? 'பாடல் வெற்றிகரமாகத் திருத்தப்பட்டது.' : 'புதிய பாடல் வெளியிடப்பட்டது.'
      );
      resetSongForm();
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'பாடல் சேமிப்பில் பிழை.');
    } finally {
      setSavingSong(false);
    }
  };

  const handleDeleteSong = async (s: Song) => {
    if (!window.confirm(`“${s.title}” பாடலை நிரந்தரமாக நீக்கவா?`)) return;
    try {
      await adminDeleteSong(s);
      setBannerMsg('பாடல் நீக்கப்பட்டது.');
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'நீக்குவதில் பிழை.');
    }
  };

  // =========================================================================
  // Submission Review
  // =========================================================================
  const openReviewSubmission = (sub: SongSubmission) => {
    setReviewSub(sub);
    setSubEditTitle(sub.title);
    setSubEditCatId(sub.category_id ?? categories[0]?.id ?? '');
    setSubEditLyrics(sub.lyrics || sub.extracted_text || '');
    setSubEditAuthor(sub.author ?? '');
    setSubEditNotes(sub.notes ?? '');
    setSubAdminNote(sub.admin_note ?? '');
  };

  const handleApproveSubmission = async () => {
    if (!reviewSub) return;
    setBannerErr('');
    try {
      await adminApproveSubmission(reviewSub, {
        title: subEditTitle,
        category_id: subEditCatId,
        lyrics: subEditLyrics,
        author: subEditAuthor,
        notes: subEditNotes,
        admin_note: subAdminNote,
      });
      setBannerMsg(`“${subEditTitle}” ஏற்றுக்கொள்ளப்பட்டு புத்தகத்தில் வெளியிடப்பட்டது.`);
      setReviewSub(null);
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'ஒப்புதல் வழங்குவதில் பிழை.');
    }
  };

  const handleRejectSubmission = async () => {
    if (!reviewSub) return;
    try {
      await adminRejectSubmission(reviewSub, subAdminNote);
      setBannerMsg('சமர்ப்பிப்பு நிராகரிக்கப்பட்டது.');
      setReviewSub(null);
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'நிராகரிப்பதில் பிழை.');
    }
  };

  // =========================================================================
  // Suggestion / Spelling Correction Inspection & Direct Song Fix
  // =========================================================================
  const openReviewSuggestion = (sug: SongSuggestion) => {
    setReviewSug(sug);
    setSugAdminNote(sug.admin_note ?? '');

    const matchedSong =
      (sug.related_song_id && songs.find((s) => s.id === sug.related_song_id)) ||
      songs.find((s) => s.title.trim() === sug.song_name.trim()) ||
      null;

    setSugTargetSongId(matchedSong?.id ?? '');
    setSugFixTitle(matchedSong?.title ?? sug.song_name);
    setSugFixLyrics(matchedSong?.lyrics ?? sug.details_or_lyrics ?? '');
  };

  const handleApplySuggestionCorrection = async () => {
    if (!reviewSug) return;
    setSavingSugFix(true);
    setBannerErr('');
    try {
      const existing = sugTargetSongId ? songs.find((s) => s.id === sugTargetSongId) : undefined;
      const fallbackCatId =
        existing?.category_id ??
        categories.find((c) => c.name_ta === reviewSug.deity_name)?.id ??
        categories[0]?.id ??
        '';

      await adminSaveSong(
        {
          title: sugFixTitle,
          category_id: fallbackCatId,
          lyrics: sugFixLyrics,
          author: existing?.author ?? '',
          notes: existing?.notes ?? reviewSug.source_reference ?? '',
          is_featured: existing?.is_featured ?? false,
          book_page_order: existing?.book_page_order ?? 1000,
          created_at: existing?.created_at,
          status: 'published',
        },
        existing?.id
      );

      await adminUpdateSuggestionStatus(
        reviewSug,
        'added',
        sugAdminNote || 'பாடல் திருத்தப்பட்டு / சேர்க்கப்பட்டு வெளியிடப்பட்டது'
      );

      setBannerMsg(
        existing
          ? `“${sugFixTitle}” பாடல் பிழை திருத்தப்பட்டுப் புதுப்பிக்கப்பட்டது.`
          : `“${sugFixTitle}” புதிய பாடலாகப் புத்தகத்தில் சேர்க்கப்பட்டது.`
      );
      setReviewSug(null);
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'திருத்தத்தைச் சேமிப்பதில் பிழை.');
    } finally {
      setSavingSugFix(false);
    }
  };

  // =========================================================================
  // Category Management
  // =========================================================================
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await adminSaveCategory(
        {
          name_ta: catName,
          description_ta: catDesc,
          sort_order: catOrder,
          icon_key: 'lamp',
        },
        editingCatId ?? undefined
      );
      setCatName('');
      setCatDesc('');
      setEditingCatId(null);
      setBannerMsg('வகை சேமிக்கப்பட்டது.');
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'வகை சேமிப்பில் பிழை.');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!window.confirm(`“${cat.name_ta}” வகையை நீக்கவா?`)) return;
    try {
      await adminDeleteCategory(cat);
      setBannerMsg('வகை நீக்கப்பட்டது.');
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'வகையை நீக்க முடியவில்லை.');
    }
  };

  // =========================================================================
  // Google Sheets Connection & Data Export
  // =========================================================================
  const handleSaveSheetUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerErr('');
    setBannerMsg('');
    try {
      setGoogleSheetApiUrl(sheetUrlInput);
      setBannerMsg(
        sheetUrlInput.trim()
          ? 'Google Sheet இணைப்பு முகவரி சேமிக்கப்பட்டது.'
          : 'Google Sheet இணைப்பு நீக்கப்பட்டது (உள்ளூர் ஆஃப்லைன் முறையில் இயங்கும்).'
      );
      await onRefreshData();
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'தவறான URL.');
    }
  };

  const handlePushAllToGoogleSheet = async () => {
    setPushingSheet(true);
    setBannerErr('');
    setBannerMsg('');
    try {
      const count = await adminPushAllSongsToGoogleSheet(songs);
      setBannerMsg(`${count} பாடல்கள் Google Sheet-க்கு வெற்றிகரமாக அனுப்பப்பட்டன.`);
      await loadAdminQueues();
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : 'Google Sheet ஒத்திசைவுப் பிழை.');
    } finally {
      setPushingSheet(false);
    }
  };

  const exportJsonBackup = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      organization: 'Sri Bhakti – Sanganthiradu Thevar Samudhaya Arakkattalai',
      categories,
      songs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sri-bhakti-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsvBackup = () => {
    const escapeCsv = (val: string) => `"${(val ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['ID', 'தலைப்பு', 'வகை', 'ஆசிரியர்', 'குறிப்பு', 'சிறப்பு', 'பாடல் வரிகள்'].join(','),
      ...songs.map((s) => {
        const cat = categories.find((c) => c.id === s.category_id)?.name_ta ?? '';
        return [
          escapeCsv(s.id),
          escapeCsv(s.title),
          escapeCsv(cat),
          escapeCsv(s.author ?? ''),
          escapeCsv(s.notes ?? ''),
          s.is_featured ? 'ஆம்' : 'இல்லை',
          escapeCsv(s.lyrics),
        ].join(',');
      }),
    ];
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sri-bhakti-songs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // =========================================================================
  // Auth Screen (First-time Passcode Setup OR Login)
  // =========================================================================
  if (checkingAuth) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-[#5B1A18]">
        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3" />
        <p className="font-medium">நிர்வாகப் பகுதி சரிபார்க்கப்படுகிறது...</p>
      </div>
    );
  }

  if (!adminModeLabel) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10 pb-24">
        <div className="book-paper-surface rounded-3xl p-6 sm:p-8 border-2 border-[#C6922C]/70 shadow-lg">
          <div className="flex items-center gap-3 text-[#5B1A18] mb-2">
            <ShieldCheck className="w-8 h-8 text-[#C6922C]" />
            <div>
              <h1 className="font-tamil-serif text-2xl font-bold">
                {needsSetup ? 'நிர்வாகி கடவுச்சொல் அமைப்பு' : 'நிர்வாகி உள்நுழைவு'}
              </h1>
              <p className="text-xs text-[#6E4E3A]">
                Sri Bhakti – ஆஃப்லைன் & Google Sheets நிர்வாகப் பகுதி
              </p>
            </div>
          </div>
          <TempleDivider />

          <div className="mb-5 p-3.5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 text-xs text-[#4A2518] leading-relaxed">
            {needsSetup
              ? 'முதல் முறை பயன்பாட்டிற்கு உங்கள் சொந்த நிர்வாகி கடவுச்சொல்லை அமைக்கவும் (குறைந்தது 4 எழுத்துகள்). இது உங்கள் சாதனத்தில் பாதுகாப்பாகச் சேமிக்கப்படும் — இணையம் இல்லாமலும் பாடல்களைத் திருத்தலாம்.'
              : isGoogleSheetConfigured()
              ? 'Google Sheets இணைக்கப்பட்டுள்ளது. உங்கள் நிர்வாகி கடவுச்சொல்லை உள்ளிடவும்.'
              : 'உங்கள் நிர்வாகி கடவுச்சொல்லை உள்ளிட்டுப் பாடல்கள், பிழைத் திருத்தங்கள் மற்றும் PDF இறக்குமதியை நிர்வகிக்கவும்.'}
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-[#FDECEC] border border-[#D97A7A] text-sm text-[#7A1C1C]">
              {authError}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetupPasscode} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#5B1A18] mb-1">
                  புதிய நிர்வாகி கடவுச்சொல்
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="குறைந்தது 4 எழுத்துகள்"
                  className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#5B1A18] mb-1">
                  கடவுச்சொல்லை உறுதிப்படுத்தவும்
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
              <button
                type="submit"
                disabled={signingIn}
                className="w-full py-3 rounded-xl bg-[#5B1A18] text-[#F8E7BD] font-bold text-base hover:bg-[#461311] disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>அமைத்து உள்நுழைக</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#5B1A18] mb-1">
                  நிர்வாகி கடவுச்சொல் (Passcode)
                </label>
                <input
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#C6922C]/70 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
                />
              </div>
              <button
                type="submit"
                disabled={signingIn}
                className="w-full py-3 rounded-xl bg-[#5B1A18] text-[#F8E7BD] font-bold text-base hover:bg-[#461311] disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {signingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>உள்நுழைக</span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingSubsCount = submissions.filter((s) => s.status === 'pending').length;
  const pendingSugsCount = suggestions.filter((s) => s.status === 'pending').length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 pb-24 md:pb-12">
      {/* Admin Top Header */}
      <div className="book-paper-surface rounded-3xl p-5 border border-[#C6922C]/60 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-[#5B1A18]" />
          <div>
            <h1 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18]">
              நிர்வாகி கட்டுப்பாட்டுப் பலகை
            </h1>
            <p className="text-xs text-[#6E4E3A]">
              முறை: {adminModeLabel} {isOnline ? '• இணையம் உள்ளது' : '• ஆஃப்லைன் (உள்ளூர் சேமிப்பு)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onRefreshData();
              loadAdminQueues();
            }}
            className="px-3 py-2 rounded-xl bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 ${loadingAdminData ? 'animate-spin' : ''}`} />
            <span>புதுப்பி</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-2 rounded-xl bg-[#8B1E24] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>வெளியேறு</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'songs' as AdminTab, label: `பாடல்கள் திருத்த (${songs.length})`, icon: <FileText className="w-4 h-4" /> },
          {
            id: 'suggestions' as AdminTab,
            label: `பரிந்துரை & பிழைத் திருத்தம் (${pendingSugsCount})`,
            icon: <MessageSquare className="w-4 h-4" />,
          },
          {
            id: 'submissions' as AdminTab,
            label: `சமர்ப்பிப்புகள் (${pendingSubsCount})`,
            icon: <Upload className="w-4 h-4" />,
          },
          { id: 'pdf-import' as AdminTab, label: 'PDF இறக்குமதி (OCR)', icon: <FileUp className="w-4 h-4" /> },
          {
            id: 'categories' as AdminTab,
            label: `வகைகள் (${categories.length})`,
            icon: <Layers className="w-4 h-4" />,
          },
          {
            id: 'history' as AdminTab,
            label: 'Google Sheets & ஏற்றுமதி',
            icon: <FileSpreadsheet className="w-4 h-4" />,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-all ${
              activeTab === t.id
                ? 'bg-[#5B1A18] text-[#F8E7BD] shadow-sm'
                : 'bg-[#FDF9F0] text-[#5B1A18] border border-[#C6922C]/50 hover:bg-[#F4EAD5]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {bannerMsg && (
        <div className="p-4 rounded-2xl bg-[#E7F4E8] border border-[#6D9B60] text-[#1F4A17] text-sm font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
          <button type="button" onClick={() => setBannerMsg('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {bannerErr && (
        <div className="p-4 rounded-2xl bg-[#FDECEC] border border-[#D97A7A] text-[#7A1C1C] text-sm font-medium flex items-center justify-between gap-2">
          <span>{bannerErr}</span>
          <button type="button" onClick={() => setBannerErr('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: PDF IMPORT + TAMIL OCR (Text Extraction Only) */}
      {activeTab === 'pdf-import' && (
        <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/60 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-tamil-serif text-xl font-bold text-[#5B1A18]">
                பன்முக PDF பாடல் இறக்குமதி & தமிழ் OCR
              </h2>
              <p className="text-xs sm:text-sm text-[#6E4E3A] mt-0.5">
                PDF கோப்புகளிலிருந்து தமிழ் வரிகளைப் பிரித்தெடுத்து, பிழைகளைத் திருத்தி டிஜிட்டல் புத்தகப் பாடலாக வெளியிடலாம் (பயனர்களுக்கு PDF பதிவிறக்கம் காட்டப்படாது).
              </p>
            </div>

            <label className="px-5 py-3 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] text-sm font-bold cursor-pointer inline-flex items-center gap-2 shadow-sm">
              <FileUp className="w-4 h-4" />
              <span>பல PDF கோப்புகளைத் தேர்ந்தெடு</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleBatchPdfSelect}
                className="hidden"
              />
            </label>
          </div>

          {pdfDrafts.length === 0 ? (
            <div className="p-10 rounded-2xl border-2 border-dashed border-[#C6922C] bg-[#FDF9F0] text-center text-sm text-[#6E4E3A]">
              மேலே உள்ள பொத்தானை அழுத்தி PDF கோப்புகளைத் தேர்ந்தெடுக்கவும். ஸ்கேன் செய்யப்பட்ட PDF-களுக்குத் தானாகத் தமிழ் OCR இயக்கப்படும்.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 space-y-2 max-h-[600px] overflow-y-auto pr-1">
                <div className="flex items-center justify-between text-xs font-bold text-[#5B1A18] mb-2">
                  <span>PDF வரிசை ({pdfDrafts.length})</span>
                  <button
                    type="button"
                    onClick={async () => {
                      for (const d of pdfDrafts) {
                        if (d.status === 'ready') {
                          await publishPdfDraft(d);
                        }
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#3B5E2B] text-white hover:bg-[#2F4B22]"
                  >
                    தயாரான அனைத்தையும் வெளியிடு
                  </button>
                </div>

                {pdfDrafts.map((d) => {
                  const dup = findDuplicateSong(d.title, d.lyrics, songs);
                  return (
                    <button
                      key={d.localId}
                      type="button"
                      onClick={() => setSelectedDraftId(d.localId)}
                      className={`w-full p-3 rounded-xl border text-left transition-all ${
                        selectedDraftId === d.localId
                          ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                          : 'bg-[#FDF9F0] text-[#3A1E14] border-[#C6922C]/50 hover:bg-[#F4EAD5]'
                      }`}
                    >
                      <div className="font-bold text-sm truncate">{d.title}</div>
                      <div className="text-[11px] opacity-85 mt-0.5 flex items-center justify-between">
                        <span>{d.progressText}</span>
                        {dup && d.status !== 'published' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 font-bold">
                            நகல்!
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-8">
                {selectedDraft ? (
                  <div className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-[#8C4A27]">
                        கோப்பு: {selectedDraft.file.name} ({selectedDraft.pageCount} பக்கங்கள்)
                        {selectedDraft.usedOcr ? ' • OCR பயன்படுத்தப்பட்டது' : ''}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            processSinglePdfDraft(selectedDraft.localId, selectedDraft.file, true)
                          }
                          disabled={selectedDraft.status === 'extracting'}
                          className="px-3 py-1.5 rounded-xl bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs font-bold"
                        >
                          OCR மூலம் மீண்டும் படி
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPdfDrafts((prev) =>
                              prev.filter((x) => x.localId !== selectedDraft.localId)
                            )
                          }
                          className="p-1.5 rounded-lg text-[#8B1E24] hover:bg-[#F9E3E3]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {selectedDraft.warning && (
                      <div className="p-3 rounded-xl bg-[#FFF6DC] border border-[#D9AF5B] text-xs text-[#6B4611]">
                        {selectedDraft.warning}
                      </div>
                    )}

                    {(() => {
                      const dup = findDuplicateSong(selectedDraft.title, selectedDraft.lyrics, songs);
                      return dup ? (
                        <div className="p-3 rounded-xl bg-[#FDECEC] border border-[#D97A7A] text-xs text-[#7A1C1C] flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>
                            எச்சரிக்கை: “{dup.title}” என்ற இதே போன்ற பாடல் ஏற்கனவே உள்ளது!
                          </span>
                        </div>
                      ) : null;
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                          பாடல் தலைப்பு
                        </label>
                        <input
                          type="text"
                          value={selectedDraft.title}
                          onChange={(e) =>
                            setPdfDrafts((prev) =>
                              prev.map((d) =>
                                d.localId === selectedDraft.localId
                                  ? { ...d, title: e.target.value }
                                  : d
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                          கடவுள் / வகை
                        </label>
                        <select
                          value={selectedDraft.categoryId}
                          onChange={(e) =>
                            setPdfDrafts((prev) =>
                              prev.map((d) =>
                                d.localId === selectedDraft.localId
                                  ? { ...d, categoryId: e.target.value }
                                  : d
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name_ta}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#5B1A18] mb-1">
                        பாடல் வரிகள் (தேவைப்பட்டால் கைமுறையாகத் திருத்தவும்)
                      </label>
                      <textarea
                        rows={11}
                        value={selectedDraft.lyrics}
                        onChange={(e) =>
                          setPdfDrafts((prev) =>
                            prev.map((d) =>
                              d.localId === selectedDraft.localId
                                ? { ...d, lyrics: e.target.value }
                                : d
                            )
                          )
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm font-tamil-serif leading-relaxed"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="ஆசிரியர் (விருப்பம்)"
                        value={selectedDraft.author}
                        onChange={(e) =>
                          setPdfDrafts((prev) =>
                            prev.map((d) =>
                              d.localId === selectedDraft.localId
                                ? { ...d, author: e.target.value }
                                : d
                            )
                          )
                        }
                        className="px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                      />
                      <input
                        type="text"
                        placeholder="கூடுதல் குறிப்பு (விருப்பம்)"
                        value={selectedDraft.notes}
                        onChange={(e) =>
                          setPdfDrafts((prev) =>
                            prev.map((d) =>
                              d.localId === selectedDraft.localId
                                ? { ...d, notes: e.target.value }
                                : d
                            )
                          )
                        }
                        className="px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#5B1A18]">
                      <input
                        type="checkbox"
                        checked={selectedDraft.isFeatured}
                        onChange={(e) =>
                          setPdfDrafts((prev) =>
                            prev.map((d) =>
                              d.localId === selectedDraft.localId
                                ? { ...d, isFeatured: e.target.checked }
                                : d
                            )
                          )
                        }
                      />
                      <span>சிறப்புப் பாடலாகக் காட்டு</span>
                    </label>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => publishPdfDraft(selectedDraft)}
                        disabled={
                          selectedDraft.status === 'extracting' ||
                          selectedDraft.status === 'publishing' ||
                          selectedDraft.status === 'published'
                        }
                        className="px-6 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] text-sm font-bold disabled:opacity-50 inline-flex items-center gap-2"
                      >
                        {selectedDraft.status === 'publishing' && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        {selectedDraft.status === 'published' ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>வெளியிடப்பட்டது</span>
                          </>
                        ) : (
                          <span>சரிபார்த்து வெளியிடு</span>
                        )}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANUAL SONG ADD / EDIT / DELETE */}
      {activeTab === 'songs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveManualSong}
            className="lg:col-span-5 book-paper-surface rounded-3xl p-5 border border-[#C6922C]/60 space-y-4 h-fit"
          >
            <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
              {editingSongId ? 'பாடலைத் திருத்துக' : 'புதிய பாடல் சேர்க்க'}
            </h2>
            <input
              type="text"
              required
              placeholder="பாடல் தலைப்பு"
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            />
            <select
              value={songCatId}
              onChange={(e) => setSongCatId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name_ta}
                </option>
              ))}
            </select>
            <textarea
              rows={9}
              required
              placeholder="பாடல் வரிகள்"
              value={songLyrics}
              onChange={(e) => setSongLyrics(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm font-tamil-serif"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="ஆசிரியர்"
                value={songAuthor}
                onChange={(e) => setSongAuthor(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
              />
              <input
                type="number"
                placeholder="பக்க வரிசை எண்"
                value={songOrder}
                onChange={(e) => setSongOrder(Number(e.target.value) || 100)}
                className="px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="குறிப்பு (விருப்பம்)"
              value={songNotes}
              onChange={(e) => setSongNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5B1A18]">
              <input
                type="checkbox"
                checked={songFeatured}
                onChange={(e) => setSongFeatured(e.target.checked)}
              />
              <span>சிறப்புப் பாடல் (Featured)</span>
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingSong}
                className="flex-1 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                {savingSong && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingSongId ? 'மாற்றங்களைச் சேமி' : 'பாடலை வெளியிடு'}</span>
              </button>
              {editingSongId && (
                <button
                  type="button"
                  onClick={resetSongForm}
                  className="px-4 py-2.5 rounded-xl bg-[#F4EAD5] text-[#5B1A18] text-sm font-bold"
                >
                  ரத்து
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 book-paper-surface rounded-3xl p-5 border border-[#C6922C]/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                வெளியிடப்பட்ட பாடல்கள் ({songs.length})
              </h2>
              <input
                type="text"
                placeholder="பாடல் தேடு..."
                value={songFilter}
                onChange={(e) => setSongFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#C6922C]/60 bg-white text-xs"
              />
            </div>
            <div className="divide-y divide-[#C6922C]/30 max-h-[650px] overflow-y-auto">
              {songs
                .filter(
                  (s) =>
                    !songFilter.trim() ||
                    s.title.toLowerCase().includes(songFilter.toLowerCase()) ||
                    s.lyrics.toLowerCase().includes(songFilter.toLowerCase())
                )
                .map((s) => {
                  const cat = categories.find((c) => c.id === s.category_id);
                  return (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#5B1A18] flex items-center gap-1.5">
                          <span className="truncate">{s.title}</span>
                          {s.is_featured && <Sparkles className="w-3.5 h-3.5 text-[#C6922C]" />}
                        </div>
                        <div className="text-xs text-[#6E4E3A]">
                          {cat?.name_ta} • வரிசை {s.book_page_order}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditSongClick(s)}
                          className="p-2 rounded-lg bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18]"
                          title="திருத்து"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSong(s)}
                          className="p-2 rounded-lg bg-[#FDECEC] hover:bg-[#F9D2D2] text-[#8B1E24]"
                          title="நீக்கு"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PUBLIC SUBMISSIONS QUEUE */}
      {activeTab === 'submissions' && (
        <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/60 space-y-5">
          <h2 className="font-tamil-serif text-xl font-bold text-[#5B1A18]">
            பொதுமக்கள் சமர்ப்பித்த பாடல்கள் (சரிபார்ப்பு வரிசை)
          </h2>

          {submissions.length === 0 ? (
            <p className="text-sm text-[#6E4E3A]">தற்போது சமர்ப்பிப்புகள் எதுவும் இல்லை.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        sub.status === 'pending'
                          ? 'bg-amber-100 text-amber-900'
                          : sub.status === 'approved'
                          ? 'bg-green-100 text-green-900'
                          : 'bg-red-100 text-red-900'
                      }`}
                    >
                      {sub.status === 'pending'
                        ? 'நிலுவையில்'
                        : sub.status === 'approved'
                        ? 'ஏற்கப்பட்டது'
                        : 'நிராகரிக்கப்பட்டது'}
                    </span>
                    <span className="text-xs text-[#6E4E3A]">
                      {formatTamilDate(sub.created_at)}
                    </span>
                  </div>
                  <h3 className="font-tamil-serif font-bold text-base text-[#5B1A18]">
                    {sub.title}
                  </h3>
                  <div className="text-xs text-[#8C4A27]">
                    வகை: {sub.category_name_ta} • முறை:{' '}
                    {sub.submission_type === 'upload' ? 'கோப்புப் பதிவேற்றம்' : 'தட்டச்சு'}
                  </div>
                  {sub.contact_info && (
                    <div className="text-xs text-[#6E4E3A]">தொடர்பு: {sub.contact_info}</div>
                  )}
                  <button
                    type="button"
                    onClick={() => openReviewSubmission(sub)}
                    className="mt-2 px-4 py-2 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold"
                  >
                    ஆய்வு செய் / திருத்து
                  </button>
                </div>
              ))}
            </div>
          )}

          {reviewSub && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
              <div className="bg-[#FDF9F0] border-2 border-[#C6922C] rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                    சமர்ப்பிப்பு ஆய்வு
                  </h3>
                  <button type="button" onClick={() => setReviewSub(null)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {reviewSub.file_url && (
                  <a
                    href={reviewSub.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={reviewSub.file_name || 'submission'}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F4EAD5] text-[#5B1A18] text-xs font-bold"
                  >
                    <Download className="w-4 h-4" />
                    <span>பதிவேற்றிய கோப்பைக் காண்க ({reviewSub.file_name})</span>
                  </a>
                )}

                <input
                  type="text"
                  value={subEditTitle}
                  onChange={(e) => setSubEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                />
                <select
                  value={subEditCatId}
                  onChange={(e) => setSubEditCatId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name_ta}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={8}
                  value={subEditLyrics}
                  onChange={(e) => setSubEditLyrics(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm font-tamil-serif"
                />
                <input
                  type="text"
                  placeholder="ஆசிரியர்"
                  value={subEditAuthor}
                  onChange={(e) => setSubEditAuthor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                />
                <input
                  type="text"
                  placeholder="நிர்வாகக் குறிப்பு"
                  value={subAdminNote}
                  onChange={(e) => setSubAdminNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                />
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleApproveSubmission}
                    className="px-5 py-2.5 rounded-xl bg-[#3B5E2B] text-white text-sm font-bold"
                  >
                    ஏற்று வெளியிடு
                  </button>
                  <button
                    type="button"
                    onClick={handleRejectSubmission}
                    className="px-5 py-2.5 rounded-xl bg-[#8B1E24] text-white text-sm font-bold"
                  >
                    நிராகரி
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SONG SUGGESTIONS & SPELLING/ERROR REPORTS */}
      {activeTab === 'suggestions' && (
        <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/60 space-y-4">
          <h2 className="font-tamil-serif text-xl font-bold text-[#5B1A18]">
            பக்தர்களின் பாடல் பரிந்துரைகள் & பிழைத் திருத்தச் செய்திகள் ({suggestions.length})
          </h2>
          {suggestions.length === 0 ? (
            <p className="text-sm text-[#6E4E3A]">செய்திகள் எதுவும் இல்லை.</p>
          ) : (
            <div className="space-y-3">
              {suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1.5 flex-1 min-w-[250px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          sug.report_type === 'spelling_correction'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-[#EFE5CE] text-[#5B1A18]'
                        }`}
                      >
                        {sug.report_type === 'spelling_correction'
                          ? 'எழுத்துப் பிழை / திருத்தம்'
                          : sug.report_type === 'other'
                          ? 'பிற செய்தி'
                          : 'புதிய பாடல் பரிந்துரை'}
                      </span>
                      {(sug.attachment_urls?.length ?? 0) > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#E7F4E8] text-[#284B1C] text-[11px] font-semibold">
                          {sug.attachment_urls?.length} இணைப்புப் படம்/கோப்பு
                        </span>
                      )}
                    </div>

                    <div className="font-tamil-serif font-bold text-base text-[#5B1A18]">
                      {sug.song_name}
                    </div>
                    <div className="text-xs font-semibold text-[#8C4A27]">
                      தெய்வம்: {sug.deity_name} • {formatTamilDate(sug.created_at)}
                    </div>
                    <div className="text-xs text-[#3A1E14] bg-[#F4EAD5]/70 px-3 py-1.5 rounded-xl inline-block">
                      <strong>அனுப்புநர்:</strong> {sug.sender_name || 'குறிப்பிடவில்லை'} •{' '}
                      <strong>ஊர்:</strong> {sug.sender_area || '-'} •{' '}
                      <strong>அலைபேசி:</strong> {sug.sender_mobile || sug.contact_info || '-'}
                    </div>
                    {sug.details_or_lyrics && (
                      <p className="text-xs text-[#3A1E14] whitespace-pre-line mt-1">
                        {sug.details_or_lyrics}
                      </p>
                    )}
                    {sug.source_reference && (
                      <p className="text-xs text-[#6E4E3A]">ஆதாரம்: {sug.source_reference}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <select
                      value={sug.status}
                      onChange={async (e) => {
                        await adminUpdateSuggestionStatus(
                          sug,
                          e.target.value as SongSuggestion['status'],
                          sug.admin_note ?? ''
                        );
                        await loadAdminQueues();
                      }}
                      className="px-3 py-1.5 rounded-xl border border-[#C6922C]/70 bg-white text-xs font-bold"
                    >
                      <option value="pending">நிலுவையில்</option>
                      <option value="reviewed">பரிசீலிக்கப்பட்டது</option>
                      <option value="added">திருத்தப்பட்டது / சேர்க்கப்பட்டது</option>
                      <option value="dismissed">நிராகரிக்கப்பட்டது</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => openReviewSuggestion(sug)}
                      className="px-3.5 py-2 rounded-xl bg-[#5B1A18] text-[#F8E7BD] hover:bg-[#461311] text-xs font-bold"
                    >
                      படங்கள் காண்க / பாடலைத் திருத்து
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {reviewSug && (
            <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
              <div className="bg-[#FDF9F0] border-2 border-[#C6922C] rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                    செய்தி ஆய்வு & நேரடிப் பாடல் திருத்தம்
                  </h3>
                  <button type="button" onClick={() => setReviewSug(null)}>
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F4EAD5]/70 text-xs text-[#3A1E14] space-y-1">
                  <div>
                    <strong>அனுப்புநர்:</strong> {reviewSug.sender_name} | <strong>ஊர்:</strong>{' '}
                    {reviewSug.sender_area} | <strong>அலைபேசி:</strong> {reviewSug.sender_mobile}
                  </div>
                  {reviewSug.source_reference && (
                    <div>
                      <strong>ஆதாரம்:</strong> {reviewSug.source_reference}
                    </div>
                  )}
                  <div className="whitespace-pre-line pt-1">
                    <strong>அனுப்பிய குறிப்பு / திருத்தம்:</strong>
                    {'\n'}
                    {reviewSug.details_or_lyrics || '(விவரம் இல்லை)'}
                  </div>
                </div>

                {(reviewSug.attachment_urls?.length ?? 0) > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-[#5B1A18]">
                      இணைக்கப்பட்ட ஆதாரப் படங்கள் / கோப்புகள்:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {reviewSug.attachment_urls?.map((url, idx) => {
                        const name = reviewSug.attachment_names?.[idx] || `இணைப்பு-${idx + 1}`;
                        const isImage =
                          url.startsWith('data:image/') ||
                          /\.(png|jpe?g|webp|gif)$/i.test(name);
                        return (
                          <div
                            key={idx}
                            className="p-2 rounded-xl border border-[#C6922C]/50 bg-white space-y-2"
                          >
                            {isImage && (
                              <img
                                src={url}
                                alt={name}
                                className="w-full max-h-56 object-contain rounded-lg bg-[#FBF6EC]"
                              />
                            )}
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              download={url.startsWith('data:') ? name : undefined}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B1A18] hover:underline"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{name}</span>
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#C6922C]/40 space-y-3">
                  <label className="block text-xs font-bold text-[#5B1A18]">
                    புத்தகத்தில் திருத்த வேண்டிய பாடலைத் தேர்ந்தெடுக்கவும்
                  </label>
                  <select
                    value={sugTargetSongId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSugTargetSongId(id);
                      const found = songs.find((s) => s.id === id);
                      if (found) {
                        setSugFixTitle(found.title);
                        setSugFixLyrics(found.lyrics);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                  >
                    <option value="">-- புதிய பாடலாகச் சேர்க்க --</option>
                    {songs.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={sugFixTitle}
                    onChange={(e) => setSugFixTitle(e.target.value)}
                    placeholder="பாடல் தலைப்பு"
                    className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                  />

                  <textarea
                    rows={9}
                    value={sugFixLyrics}
                    onChange={(e) => setSugFixLyrics(e.target.value)}
                    placeholder="சரியான பாடல் வரிகள்"
                    className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm font-tamil-serif"
                  />

                  <input
                    type="text"
                    value={sugAdminNote}
                    onChange={(e) => setSugAdminNote(e.target.value)}
                    placeholder="நிர்வாகக் குறிப்பு (விருப்பம்)"
                    className="w-full px-3 py-2 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
                  />

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleApplySuggestionCorrection}
                      disabled={savingSugFix}
                      className="px-5 py-2.5 rounded-xl bg-[#3B5E2B] text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
                    >
                      {savingSugFix && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {sugTargetSongId
                          ? 'பிழை திருத்திப் பாடலைப் புதுப்பி'
                          : 'புதிய பாடலாக வெளியிடு'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateSuggestionStatus(reviewSug, 'dismissed', sugAdminNote);
                        setReviewSug(null);
                        await loadAdminQueues();
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#8B1E24] text-white text-sm font-bold"
                    >
                      நிராகரி
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CATEGORIES CRUD */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 book-paper-surface rounded-3xl p-5 border border-[#C6922C]/60 space-y-4 h-fit"
          >
            <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
              {editingCatId ? 'வகையைத் திருத்து' : 'புதிய கடவுள் வகை சேர்க்க'}
            </h2>
            <input
              type="text"
              required
              placeholder="வகைப் பெயர் (எ.கா. வள்ளலார் பாடல்கள்)"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            />
            <textarea
              rows={3}
              placeholder="விளக்கம் (விருப்பம்)"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            />
            <input
              type="number"
              placeholder="வரிசை எண்"
              value={catOrder}
              onChange={(e) => setCatOrder(Number(e.target.value) || 1)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-sm font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{editingCatId ? 'சேமி' : 'வகை சேர்க்க'}</span>
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatDesc('');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F4EAD5] text-[#5B1A18] text-sm font-bold"
                >
                  ரத்து
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 book-paper-surface rounded-3xl p-5 border border-[#C6922C]/60">
            <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
              தற்போதைய வகைகள் ({categories.length})
            </h2>
            <div className="divide-y divide-[#C6922C]/30">
              {categories.map((c) => (
                <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#5B1A18]">
                      {c.sort_order}. {c.name_ta}
                    </div>
                    <div className="text-xs text-[#6E4E3A]">{c.description_ta}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(c.id);
                        setCatName(c.name_ta);
                        setCatDesc(c.description_ta);
                        setCatOrder(c.sort_order);
                      }}
                      className="p-2 rounded-lg bg-[#F4EAD5] text-[#5B1A18]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c)}
                      className="p-2 rounded-lg bg-[#FDECEC] text-[#8B1E24]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: GOOGLE SHEETS SYNC, EXPORT & LOGS */}
      {activeTab === 'history' && (
        <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/60 space-y-6">
          <div className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/60 space-y-4">
            <div className="flex items-center gap-2 text-[#5B1A18]">
              <FileSpreadsheet className="w-6 h-6 text-[#3B5E2B]" />
              <h2 className="font-tamil-serif text-xl font-bold">
                Google Sheet இணைப்பு (Supabase தேவையில்லை)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#6E4E3A] leading-relaxed">
              உங்கள் Google Sheet-இல் <code>google-apps-script/Code.gs</code> கோப்பை{' '}
              <strong>Extensions → Apps Script</strong> வழியாகச் சேர்த்து Web App-ஆக Deploy செய்த
              பிறகு, அந்த URL-ஐ இங்கே (அல்லது Vercel-இல் <code>VITE_GOOGLE_SHEET_API_URL</code> ஆக)
              சேமித்தால் அனைத்துப் பாடல்களும், பொதுமக்கள் சமர்ப்பிப்புகளும், பிழைத் திருத்தங்களும் உங்கள்
              Google Sheet-இல் நேரடியாகச் சேமிக்கப்படும்.
            </p>

            <form onSubmit={handleSaveSheetUrl} className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={sheetUrlInput}
                onChange={(e) => setSheetUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#C6922C]/70 bg-white text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs sm:text-sm font-bold"
              >
                இணைப்பைச் சேமி
              </button>
            </form>

            {isGoogleSheetConfigured() && (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePushAllToGoogleSheet}
                  disabled={pushingSheet || !isOnline}
                  className="px-4 py-2 rounded-xl bg-[#3B5E2B] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {pushingSheet ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>தற்போதைய {songs.length} பாடல்களையும் Google Sheet-க்கு அனுப்பு</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                காப்புப்பிரதி ஏற்றுமதி & பங்களிப்பு வரலாறு
              </h3>
              <p className="text-xs text-[#6E4E3A]">
                புத்தகத்தில் உள்ள அனைத்து பாடல்களையும் காப்புப்பிரதியாகப் பதிவிறக்கலாம்.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportJsonBackup}
                className="px-4 py-2 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>JSON ஏற்றுமதி</span>
              </button>
              <button
                type="button"
                onClick={exportCsvBackup}
                className="px-4 py-2 rounded-xl bg-[#3B5E2B] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>CSV (Excel) ஏற்றுமதி</span>
              </button>
            </div>
          </div>

          <TempleDivider />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-tamil-serif text-base font-bold text-[#5B1A18]">
              நிறுவியவர்கள் & தினசரி நினைவூட்டல் சந்தாதாரர்கள் ({subscribers.length})
            </h3>
            {subscribers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const safeCsv = (v: string) => {
                    const s = (v ?? '').replace(/"/g, '""');
                    return `"${/^[=+\-@\t\r]/.test(s) ? "'" + s : s}"`;
                  };
                  const csvRows = [
                    [
                      'பெயர்',
                      'மின்னஞ்சல்',
                      'ஊர் / கிராமம்',
                      'மாவட்டம்',
                      'PWA நிறுவல்',
                      'தினசரி அறிவிப்பு',
                      'விருப்ப நேரம்',
                      'பதிவு தேதி',
                    ].join(','),
                    ...subscribers.map((sr) =>
                      [
                        safeCsv(sr.name ?? ''),
                        safeCsv(sr.email),
                        safeCsv(sr.village ?? ''),
                        safeCsv(sr.district ?? ''),
                        sr.installed_pwa ? 'ஆம்' : 'இல்லை',
                        sr.notification_enabled ? 'ஆம்' : 'இல்லை',
                        safeCsv(sr.preferred_time || '19:00'),
                        safeCsv(sr.created_at),
                      ].join(',')
                    ),
                  ];
                  const blob = new Blob(['\uFEFF' + csvRows.join('\n')], {
                    type: 'text/csv;charset=utf-8;',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `sri-bhakti-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel (CSV) பதிவிறக்கு</span>
              </button>
            )}
          </div>
          {subscribers.length === 0 ? (
            <p className="text-sm text-[#6E4E3A]">இன்னும் மின்னஞ்சல் சந்தாதாரர்கள் பதிவு செய்யவில்லை.</p>
          ) : (
            <div className="divide-y divide-[#C6922C]/30 max-h-[300px] overflow-y-auto">
              {subscribers.map((sr) => (
                <div key={sr.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-[#5B1A18]">{sr.email}</span>
                    {sr.name ? <span className="text-[#6E4E3A]"> • {sr.name}</span> : null}
                    {sr.village || sr.district ? (
                      <span className="text-[#8C4A27]">
                        {' '}
                        • {[sr.village, sr.district].filter(Boolean).join(', ')}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    {sr.installed_pwa && (
                      <span className="px-2 py-0.5 rounded-full bg-[#E7F4E8] text-[#284B1C] font-semibold">
                        PWA நிறுவப்பட்டது
                      </span>
                    )}
                    {sr.notification_enabled && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF6DC] text-[#6B4611] font-semibold">
                        அறிவிப்பு ({sr.preferred_time || '19:00'})
                      </span>
                    )}
                    <span className="text-[#8C4A27]">{formatTamilDate(sr.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <TempleDivider />

          <h3 className="font-tamil-serif text-base font-bold text-[#5B1A18] flex items-center gap-2">
            <History className="w-4 h-4 text-[#C6922C]" />
            <span>சமீபத்திய நிர்வாக நடவடிக்கைகள்</span>
          </h3>
          {logs.length === 0 ? (
            <p className="text-sm text-[#6E4E3A]">வரலாற்றுப் பதிவுகள் இன்னும் இல்லை.</p>
          ) : (
            <div className="divide-y divide-[#C6922C]/30 max-h-[420px] overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-[#3A1E14]">{log.summary_ta}</span>
                  <span className="text-[#8C4A27] shrink-0">
                    {formatTamilDate(log.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
