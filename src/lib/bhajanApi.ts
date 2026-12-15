import {
  addLocalLog,
  addOutboxItemLocal,
  deleteCategoryLocal,
  deleteSongLocal,
  ensureInitialLocalSeed,
  getAllCategoriesLocal,
  getAllSongsLocal,
  getLocalLogs,
  getLocalSubmissions,
  getLocalSubscribers,
  getLocalSuggestions,
  getMetaLocal,
  getOutboxItemsLocal,
  markCategoryDownloadedLocal,
  mergeCloudSongsLocal,
  putLocalSubmission,
  putLocalSubscriber,
  putLocalSuggestion,
  removeOutboxItemLocal,
  replaceCategoriesFromCloud,
  saveCategoryLocal,
  setMetaLocal,
  upsertSongsLocal,
} from './indexedDb';
import type {
  Category,
  ContributionLog,
  OfflineOutboxItem,
  Song,
  SongSubmission,
  SongSuggestion,
  SubscriberRecord,
} from '../types';
import { normalizeTamilText, slugifyCategory } from '../utils/tamil';

const ENV_SHEET_URL = (import.meta.env.VITE_GOOGLE_SHEET_API_URL as string | undefined) || '';
const LS_SHEET_URL_KEY = 'sst_bhajan_gsheet_url';
const SS_ADMIN_PASSCODE_KEY = 'sst_bhajan_admin_session_passcode';

export function getGoogleSheetApiUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LS_SHEET_URL_KEY);
    if (saved && saved.trim()) return saved.trim();
  }
  return ENV_SHEET_URL.trim();
}

export function isValidAppsScriptUrl(url: string): boolean {
  const clean = url.trim();
  return (
    clean.startsWith('https://script.google.com/macros/s/') ||
    clean.startsWith('https://script.googleusercontent.com/')
  );
}

export function setGoogleSheetApiUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const clean = url.trim();
  if (!clean) {
    window.localStorage.removeItem(LS_SHEET_URL_KEY);
    return;
  }
  if (!isValidAppsScriptUrl(clean)) {
    throw new Error(
      'தவறான URL! Google Drive / Google Sheet இணைப்பை அல்ல; Apps Script → Deploy → Web app மூலம் கிடைக்கும் "https://script.google.com/macros/s/.../exec" URL-ஐ மட்டும் உள்ளிடவும்.'
    );
  }
  window.localStorage.setItem(LS_SHEET_URL_KEY, clean);
}

export function isGoogleSheetConfigured(): boolean {
  return isValidAppsScriptUrl(getGoogleSheetApiUrl());
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function fileToDataUrl(file: File): Promise<string> {
  if (file.size > 3.5 * 1024 * 1024) {
    throw new Error(`“${file.name}” கோப்பு 3.5 MB-க்கு மேல் உள்ளது. சிறிய படத்தை இணைக்கவும்.`);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('கோப்பைப் படிப்பதில் பிழை.'));
    reader.readAsDataURL(file);
  });
}

async function safeParseJson<T>(res: Response, sourceLabel: string): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(`${sourceLabel}: வெற்றுப் பதில் கிடைத்தது.`);
  }
  if (trimmed.startsWith('<')) {
    throw new Error(
      `${sourceLabel}: JSON-க்குப் பதிலாக HTML பக்கம் கிடைத்தது. Apps Script Deploy-இல் "Who has access: Anyone" என உள்ளதா மற்றும் "/exec" Web App URL சரியாக உள்ளதா எனச் சரிபார்க்கவும்.`
    );
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(`${sourceLabel}: செல்லாத JSON பதில்.`);
  }
}

async function callGoogleSheetPost<T = Record<string, unknown>>(
  action: string,
  body: Record<string, unknown>
): Promise<T> {
  const url = getGoogleSheetApiUrl();
  if (!url) throw new Error('Google Sheet Web App URL அமைக்கப்படவில்லை.');

  if (url.includes('docs.google.com/spreadsheets')) {
    throw new Error(
      'இது Google Sheet URL ஆகும். Apps Script → Deploy → Web app வழியாகக் கிடைக்கும் "https://script.google.com/macros/s/.../exec" URL-ஐப் பயன்படுத்தவும்.'
    );
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...body }),
  });

  if (!res.ok) {
    throw new Error(`Google Sheet இணைப்புப் பிழை (${res.status})`);
  }

  const data = await safeParseJson<{ ok: boolean; error?: string } & T>(res, 'Google Sheet');
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheet செயல்பாடு தோல்வியடைந்தது.');
  }
  return data;
}

export interface SyncResult {
  categories: Category[];
  songs: Song[];
  fromCloud: boolean;
  error?: string;
}

/**
 * Load categories & songs from IndexedDB first, then sync with Google Sheets if configured & online.
 */
export async function loadBookData(preferCloud = true): Promise<SyncResult> {
  await ensureInitialLocalSeed();
  const localCategories = await getAllCategoriesLocal();
  const localSongs = await getAllSongsLocal();
  const sheetUrl = getGoogleSheetApiUrl();

  if (!preferCloud || !navigator.onLine || !sheetUrl) {
    return {
      categories: localCategories,
      songs: localSongs,
      fromCloud: false,
    };
  }

  try {
    const res = await fetch(`${sheetUrl}?action=getBookData`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await safeParseJson<{
      ok: boolean;
      categories?: Category[];
      songs?: Song[];
      error?: string;
    }>(res, 'Google Sheet');
    if (!payload.ok) throw new Error(payload.error || 'Google Sheet error');

    if (payload.categories && payload.categories.length > 0) {
      await replaceCategoriesFromCloud(payload.categories);
    }
    if (payload.songs && payload.songs.length > 0) {
      await mergeCloudSongsLocal(payload.songs);
    } else {
      await setMetaLocal('last_synced_at', new Date().toISOString());
    }

    return {
      categories: await getAllCategoriesLocal(),
      songs: await getAllSongsLocal(),
      fromCloud: true,
    };
  } catch (err) {
    return {
      categories: localCategories,
      songs: localSongs,
      fromCloud: false,
      error: err instanceof Error ? err.message : 'Google Sheet ஒத்திசைவு தோல்வியடைந்தது',
    };
  }
}

/**
 * Download and cache either all songs or a single category into IndexedDB for offline reading.
 */
export async function downloadSongsForOffline(categoryId?: string): Promise<{
  count: number;
  pdfsCached: number;
}> {
  let songsToCache: Song[] = [];

  if (navigator.onLine && isGoogleSheetConfigured()) {
    const sync = await loadBookData(true);
    songsToCache = categoryId
      ? sync.songs.filter((s) => s.category_id === categoryId)
      : sync.songs;
  } else {
    const allLocal = await getAllSongsLocal();
    songsToCache = categoryId
      ? allLocal.filter((s) => s.category_id === categoryId)
      : allLocal;
  }

  if (categoryId) {
    await markCategoryDownloadedLocal(categoryId, songsToCache.length);
  } else {
    const cats = await getAllCategoriesLocal();
    await markCategoryDownloadedLocal('__ALL__', songsToCache.length);
    for (const cat of cats) {
      const catCount = songsToCache.filter((s) => s.category_id === cat.id).length;
      await markCategoryDownloadedLocal(cat.id, catCount);
    }
  }

  await setMetaLocal('last_offline_download_at', new Date().toISOString());
  return { count: songsToCache.length, pdfsCached: 0 };
}

/**
 * Submit a public song (Method A: typed OR Method B: file upload) into pending approval queue.
 * Always stored locally for Admin review AND synced to Google Sheets when configured & online.
 */
export async function submitPublicSong(params: {
  submission_type: 'typed' | 'upload';
  title: string;
  category_id: string | null;
  category_name_ta: string;
  lyrics: string;
  author?: string;
  notes?: string;
  contact_info?: string;
  file?: File | null;
  extracted_text?: string;
}): Promise<{ queuedOffline: boolean }> {
  const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const fileDataUrl = params.file ? await fileToDataUrl(params.file) : '';

  const localRecord: SongSubmission = {
    id,
    submission_type: params.submission_type,
    title: params.title.trim(),
    category_id: params.category_id,
    category_name_ta: params.category_name_ta,
    lyrics: params.lyrics.trim(),
    author: params.author?.trim() || '',
    notes: params.notes?.trim() || '',
    contact_info: params.contact_info?.trim() || '',
    file_url: fileDataUrl,
    file_name: params.file?.name || '',
    file_type: params.file?.type || '',
    extracted_text: params.extracted_text?.trim() || '',
    status: 'pending',
    created_at: now,
  };

  await putLocalSubmission(localRecord);

  const sheetConfigured = isGoogleSheetConfigured();
  if (!navigator.onLine || !sheetConfigured) {
    if (sheetConfigured) {
      const item: OfflineOutboxItem = {
        id,
        kind: 'submission',
        payload: {
          id,
          submission_type: params.submission_type,
          title: localRecord.title,
          category_id: params.category_id,
          category_name_ta: params.category_name_ta,
          lyrics: localRecord.lyrics,
          author: localRecord.author,
          notes: localRecord.notes,
          contact_info: localRecord.contact_info,
          extracted_text: localRecord.extracted_text,
          created_at: now,
        },
        file_blob: params.file ?? undefined,
        file_name: params.file?.name,
        file_type: params.file?.type,
        created_at: now,
      };
      await addOutboxItemLocal(item);
    }
    return { queuedOffline: !navigator.onLine };
  }

  await callGoogleSheetPost('submitSong', {
    payload: {
      id,
      submission_type: params.submission_type,
      title: localRecord.title,
      category_id: params.category_id || '',
      category_name_ta: params.category_name_ta,
      lyrics: localRecord.lyrics,
      author: localRecord.author,
      notes: localRecord.notes,
      contact_info: localRecord.contact_info,
      file_name: params.file?.name || '',
      file_data_url: fileDataUrl,
      extracted_text: localRecord.extracted_text,
      created_at: now,
    },
  });

  return { queuedOffline: false };
}

/**
 * Submit a public song suggestion or spelling/error correction internal to Admin.
 * Stored locally for offline Admin access AND sent to Google Sheets when configured & online.
 */
export async function submitSongSuggestion(params: {
  report_type: 'new_song' | 'spelling_correction' | 'other';
  related_song_id?: string | null;
  song_name: string;
  deity_name: string;
  details_or_lyrics?: string;
  source_reference?: string;
  sender_name: string;
  sender_area: string;
  sender_mobile: string;
  attachments?: File[];
}): Promise<{ queuedOffline: boolean }> {
  const id = `sug-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const files = params.attachments ?? [];

  const attachmentDataUrls: string[] = [];
  const attachmentNames: string[] = [];
  for (const f of files) {
    attachmentDataUrls.push(await fileToDataUrl(f));
    attachmentNames.push(f.name);
  }

  const localRecord: SongSuggestion = {
    id,
    report_type: params.report_type,
    related_song_id: params.related_song_id ?? null,
    song_name: params.song_name.trim(),
    deity_name: params.deity_name.trim(),
    details_or_lyrics: params.details_or_lyrics?.trim() || '',
    source_reference: params.source_reference?.trim() || '',
    sender_name: params.sender_name.trim(),
    sender_area: params.sender_area.trim(),
    sender_mobile: params.sender_mobile.trim(),
    contact_info: `${params.sender_name.trim()} | ${params.sender_area.trim()} | ${params.sender_mobile.trim()}`,
    attachment_urls: attachmentDataUrls,
    attachment_names: attachmentNames,
    status: 'pending',
    created_at: now,
  };

  await putLocalSuggestion(localRecord);

  const sheetConfigured = isGoogleSheetConfigured();
  if (!navigator.onLine || !sheetConfigured) {
    if (sheetConfigured) {
      const attachmentBlobs = await Promise.all(
        files.map(async (f) => ({
          blob: new Blob([await f.arrayBuffer()], { type: f.type }),
          name: f.name,
          type: f.type,
        }))
      );
      await addOutboxItemLocal({
        id,
        kind: 'suggestion',
        payload: {
          id,
          report_type: params.report_type,
          related_song_id: params.related_song_id ?? '',
          song_name: localRecord.song_name,
          deity_name: localRecord.deity_name,
          details_or_lyrics: localRecord.details_or_lyrics,
          source_reference: localRecord.source_reference,
          sender_name: localRecord.sender_name,
          sender_area: localRecord.sender_area,
          sender_mobile: localRecord.sender_mobile,
          created_at: now,
        },
        attachment_blobs: attachmentBlobs,
        created_at: now,
      });
    }
    return { queuedOffline: !navigator.onLine };
  }

  await callGoogleSheetPost('submitSuggestion', {
    payload: {
      id,
      report_type: params.report_type,
      related_song_id: params.related_song_id || '',
      song_name: localRecord.song_name,
      deity_name: localRecord.deity_name,
      details_or_lyrics: localRecord.details_or_lyrics,
      source_reference: localRecord.source_reference,
      sender_name: localRecord.sender_name,
      sender_area: localRecord.sender_area,
      sender_mobile: localRecord.sender_mobile,
      attachment_names: attachmentNames,
      attachment_data_urls: attachmentDataUrls,
      created_at: now,
    },
  });

  return { queuedOffline: false };
}

/**
 * Flush offline outbox submissions & suggestions when Google Sheets is configured & internet returns.
 */
export async function syncPendingOutbox(): Promise<{ synced: number; failed: number }> {
  if (!navigator.onLine || !isGoogleSheetConfigured()) {
    return { synced: 0, failed: 0 };
  }

  const outbox = await getOutboxItemsLocal();
  let synced = 0;
  let failed = 0;

  for (const item of outbox) {
    try {
      if (item.kind === 'submission') {
        const p = item.payload as Record<string, string | null>;
        let fileDataUrl = '';
        if (item.file_blob && item.file_name) {
          const f = new File([item.file_blob], item.file_name, {
            type: item.file_type || 'application/octet-stream',
          });
          fileDataUrl = await fileToDataUrl(f);
        }
        await callGoogleSheetPost('submitSong', {
          payload: {
            ...p,
            file_name: item.file_name || '',
            file_data_url: fileDataUrl,
          },
        });
      } else if (item.kind === 'subscriber') {
        await callGoogleSheetPost('registerSubscriber', {
          payload: item.payload,
        });
      } else {
        const p = item.payload as Record<string, string | null>;
        const names: string[] = [];
        const dataUrls: string[] = [];
        for (const ab of item.attachment_blobs ?? []) {
          const f = new File([ab.blob], ab.name, { type: ab.type || 'application/octet-stream' });
          names.push(ab.name);
          dataUrls.push(await fileToDataUrl(f));
        }
        await callGoogleSheetPost('submitSuggestion', {
          payload: {
            ...p,
            attachment_names: names,
            attachment_data_urls: dataUrls,
          },
        });
      }
      await removeOutboxItemLocal(item.id);
      synced += 1;
    } catch {
      failed += 1;
    }
  }

  return { synced, failed };
}

// ============================================================================
// Administrator Auth & Operations (Google Sheets / Vercel API / Local Vault)
// ============================================================================

export async function isLocalPasscodeSet(): Promise<boolean> {
  const hash = await getMetaLocal<string>('admin_passcode_hash');
  return Boolean(hash);
}

export async function setupLocalAdminPasscode(passcode: string): Promise<void> {
  if (passcode.trim().length < 4) {
    throw new Error('கடவுச்சொல் குறைந்தது 4 எழுத்துகள் இருக்க வேண்டும்.');
  }
  const hash = await sha256Hex(passcode.trim());
  await setMetaLocal('admin_passcode_hash', hash);
  window.sessionStorage.setItem(SS_ADMIN_PASSCODE_KEY, passcode.trim());
}

export async function signInAdmin(passcode: string): Promise<{ mode: string }> {
  const clean = passcode.trim();
  if (!clean) throw new Error('நிர்வாகி கடவுச்சொல்லை உள்ளிடவும்.');

  // 1. If Google Sheet Web App is configured & online, verify against Google Apps Script
  if (isGoogleSheetConfigured() && navigator.onLine) {
    await callGoogleSheetPost('verifyAdmin', { adminPasscode: clean });
    const hash = await sha256Hex(clean);
    await setMetaLocal('admin_passcode_hash', hash);
    window.sessionStorage.setItem(SS_ADMIN_PASSCODE_KEY, clean);
    return { mode: 'Google Sheets' };
  }

  // 2. If deployed on Vercel with ADMIN_PASSCODE env var, try /api/admin-verify
  if (navigator.onLine) {
    try {
      const apiRes = await fetch('/api/admin-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: clean }),
      });
      if (apiRes.ok) {
        const contentType = apiRes.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await safeParseJson<{ ok: boolean; configured?: boolean }>(
            apiRes,
            'Vercel Admin'
          );
          if (data.configured) {
            if (data.ok) {
              const hash = await sha256Hex(clean);
              await setMetaLocal('admin_passcode_hash', hash);
              window.sessionStorage.setItem(SS_ADMIN_PASSCODE_KEY, clean);
              return { mode: 'Vercel Admin' };
            }
            throw new Error('தவறான நிர்வாகி கடவுச்சொல்.');
          }
        }
      } else if (apiRes.status === 401) {
        throw new Error('தவறான நிர்வாகி கடவுச்சொல்.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('தவறான')) {
        throw err;
      }
      // Static local preview or offline: fall through to local hash check
    }
  }

  // 3. Offline / Local Device Vault verification
  const storedHash = await getMetaLocal<string>('admin_passcode_hash');
  if (!storedHash) {
    throw new Error('முதலில் நிர்வாகி கடவுச்சொல்லை அமைக்கவும்.');
  }
  const enteredHash = await sha256Hex(clean);
  if (enteredHash !== storedHash) {
    throw new Error('தவறான நிர்வாகி கடவுச்சொல்.');
  }
  window.sessionStorage.setItem(SS_ADMIN_PASSCODE_KEY, clean);
  return { mode: 'ஆஃப்லைன் / உள்ளூர் நிர்வாகம்' };
}

export async function signOutAdmin(): Promise<void> {
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(SS_ADMIN_PASSCODE_KEY);
  }
}

export function getActiveAdminPasscode(): string {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem(SS_ADMIN_PASSCODE_KEY) || '';
}

export async function checkCurrentAdmin(): Promise<{ mode: string } | null> {
  const pass = getActiveAdminPasscode();
  if (!pass) return null;
  const storedHash = await getMetaLocal<string>('admin_passcode_hash');
  if (!storedHash) return null;
  const enteredHash = await sha256Hex(pass);
  if (enteredHash !== storedHash) return null;
  return {
    mode: isGoogleSheetConfigured() ? 'Google Sheets + ஆஃப்லைன்' : 'உள்ளூர் / ஆஃப்லைன் நிர்வாகம்',
  };
}

export async function adminLogAction(
  actionType: string,
  targetType: string,
  targetId: string | null,
  summaryTa: string
) {
  const log: ContributionLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action_type: actionType,
    target_type: targetType,
    target_id: targetId,
    summary_ta: summaryTa,
    created_at: new Date().toISOString(),
  };
  await addLocalLog(log);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    try {
      await callGoogleSheetPost('appendLog', {
        adminPasscode: getActiveAdminPasscode(),
        log,
      });
    } catch {
      // Keep local log even if sheet sync fails
    }
  }
}

export async function adminSaveSong(
  songInput: Partial<Song> & { title: string; category_id: string; lyrics: string },
  existingId?: string
): Promise<Song> {
  const now = new Date().toISOString();
  const id = existingId || `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const saved: Song = {
    id,
    title: songInput.title.trim(),
    normalized_title: normalizeTamilText(songInput.title),
    category_id: songInput.category_id,
    lyrics: songInput.lyrics.trim(),
    author: songInput.author?.trim() || '',
    notes: songInput.notes?.trim() || '',
    is_featured: Boolean(songInput.is_featured),
    book_page_order: songInput.book_page_order ?? 1000,
    status: songInput.status || 'published',
    created_at: songInput.created_at || now,
    updated_at: now,
  };

  await upsertSongsLocal([saved]);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('saveSong', {
      adminPasscode: getActiveAdminPasscode(),
      song: saved,
    });
  }

  await adminLogAction(
    existingId ? 'song_updated' : 'song_created',
    'song',
    saved.id,
    existingId ? `பாடல் திருத்தப்பட்டது: ${saved.title}` : `புதிய பாடல் சேர்க்கப்பட்டது: ${saved.title}`
  );

  return saved;
}

export async function adminDeleteSong(song: Song): Promise<void> {
  await deleteSongLocal(song.id);
  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('deleteSong', {
      adminPasscode: getActiveAdminPasscode(),
      songId: song.id,
    });
  }
  await adminLogAction('song_deleted', 'song', song.id, `பாடல் நீக்கப்பட்டது: ${song.title}`);
}

export async function adminSaveCategory(
  input: { name_ta: string; description_ta: string; sort_order: number; icon_key: string },
  existingId?: string
): Promise<Category> {
  const cat: Category = {
    id: existingId || `cat-${Date.now().toString(36)}`,
    name_ta: input.name_ta.trim(),
    slug: slugifyCategory(input.name_ta),
    description_ta: input.description_ta.trim(),
    sort_order: input.sort_order,
    icon_key: input.icon_key || 'lamp',
  };

  await saveCategoryLocal(cat);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('saveCategory', {
      adminPasscode: getActiveAdminPasscode(),
      category: cat,
    });
  }

  await adminLogAction(
    existingId ? 'category_updated' : 'category_created',
    'category',
    cat.id,
    existingId ? `வகை திருத்தப்பட்டது: ${cat.name_ta}` : `புதிய வகை சேர்க்கப்பட்டது: ${cat.name_ta}`
  );
  return cat;
}

export async function adminDeleteCategory(cat: Category): Promise<void> {
  const allSongs = await getAllSongsLocal();
  if (allSongs.some((s) => s.category_id === cat.id)) {
    throw new Error('இந்தப் பிரிவில் பாடல்கள் உள்ளன; முதலில் பாடல்களை வேறு பிரிவுக்கு மாற்றவும்.');
  }
  await deleteCategoryLocal(cat.id);
  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('deleteCategory', {
      adminPasscode: getActiveAdminPasscode(),
      categoryId: cat.id,
    });
  }
  await adminLogAction('category_deleted', 'category', cat.id, `வகை நீக்கப்பட்டது: ${cat.name_ta}`);
}

export async function registerAppSubscriber(params: {
  email: string;
  name?: string;
  village?: string;
  district?: string;
  installed_pwa: boolean;
  notification_enabled: boolean;
  preferred_time?: string;
  push_subscription_json?: string;
}): Promise<{ queuedOffline: boolean }> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.');
  }
  const now = new Date().toISOString();
  const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const deviceInfo =
    typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web';

  const record: SubscriberRecord = {
    id,
    email: cleanEmail,
    name: params.name?.trim() || '',
    village: params.village?.trim() || '',
    district: params.district?.trim() || '',
    installed_pwa: params.installed_pwa,
    notification_enabled: params.notification_enabled,
    preferred_time: params.preferred_time || '19:00',
    push_subscription_json: params.push_subscription_json || '',
    device_info: deviceInfo,
    created_at: now,
    updated_at: now,
  };

  await putLocalSubscriber(record);
  await setMetaLocal('subscriber_email', cleanEmail);
  await setMetaLocal('subscriber_registered_at', now);

  if (!navigator.onLine || !isGoogleSheetConfigured()) {
    if (isGoogleSheetConfigured()) {
      await addOutboxItemLocal({
        id,
        kind: 'subscriber',
        payload: { ...record },
        created_at: now,
      });
    }
    return { queuedOffline: !navigator.onLine };
  }

  try {
    await callGoogleSheetPost('registerSubscriber', { payload: record });
    return { queuedOffline: false };
  } catch {
    // Queue locally so temporary network/deployment hiccups don't block PWA install & reminder setup
    await addOutboxItemLocal({
      id,
      kind: 'subscriber',
      payload: { ...record },
      created_at: now,
    });
    return { queuedOffline: true };
  }
}

export async function updateSubscriberReminderPrefs(params: {
  notification_enabled: boolean;
  preferred_time: string;
  push_subscription_json?: string;
}): Promise<void> {
  const email = await getMetaLocal<string>('subscriber_email');
  if (!email) return;

  const existingList = await getLocalSubscribers();
  const existing = existingList.find((s) => s.email.toLowerCase() === email.toLowerCase());
  const now = new Date().toISOString();

  const updated: SubscriberRecord = {
    id: existing?.id || `usr-${Date.now()}`,
    email,
    name: existing?.name || '',
    village: existing?.village || '',
    district: existing?.district || '',
    installed_pwa: existing?.installed_pwa ?? false,
    notification_enabled: params.notification_enabled,
    preferred_time: params.preferred_time,
    push_subscription_json:
      params.push_subscription_json || existing?.push_subscription_json || '',
    device_info:
      existing?.device_info ||
      (typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : 'web'),
    created_at: existing?.created_at || now,
    updated_at: now,
  };

  await putLocalSubscriber(updated);

  if (!isGoogleSheetConfigured()) return;
  if (!navigator.onLine) {
    await addOutboxItemLocal({
      id: `${updated.id}-${Date.now()}`,
      kind: 'subscriber',
      payload: { ...updated },
      created_at: now,
    });
    return;
  }

  try {
    await callGoogleSheetPost('registerSubscriber', { payload: updated });
  } catch {
    await addOutboxItemLocal({
      id: `${updated.id}-${Date.now()}`,
      kind: 'subscriber',
      payload: { ...updated },
      created_at: now,
    });
  }
}

export async function adminLoadAllQueues(): Promise<{
  submissions: SongSubmission[];
  suggestions: SongSuggestion[];
  logs: ContributionLog[];
  subscribers: SubscriberRecord[];
}> {
  const localSubs = await getLocalSubmissions();
  const localSugs = await getLocalSuggestions();
  const localLogs = await getLocalLogs();
  const localSubrs = await getLocalSubscribers();

  if (navigator.onLine && isGoogleSheetConfigured()) {
    try {
      const data = await callGoogleSheetPost<{
        submissions?: SongSubmission[];
        suggestions?: SongSuggestion[];
        logs?: ContributionLog[];
        subscribers?: SubscriberRecord[];
      }>('getAdminQueues', { adminPasscode: getActiveAdminPasscode() });

      const subMap = new Map<string, SongSubmission>();
      for (const s of localSubs) subMap.set(s.id, s);
      for (const s of data.submissions ?? []) subMap.set(s.id, s);

      const sugMap = new Map<string, SongSuggestion>();
      for (const s of localSugs) sugMap.set(s.id, s);
      for (const s of data.suggestions ?? []) sugMap.set(s.id, s);

      const logMap = new Map<string, ContributionLog>();
      for (const l of localLogs) logMap.set(l.id, l);
      for (const l of data.logs ?? []) logMap.set(l.id, l);

      const subrMap = new Map<string, SubscriberRecord>();
      for (const sr of localSubrs) subrMap.set(sr.email.toLowerCase(), sr);
      for (const sr of data.subscribers ?? []) subrMap.set(sr.email.toLowerCase(), sr);

      return {
        submissions: Array.from(subMap.values()).sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        ),
        suggestions: Array.from(sugMap.values()).sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        ),
        logs: Array.from(logMap.values()).sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        ),
        subscribers: Array.from(subrMap.values()).sort((a, b) =>
          b.created_at.localeCompare(a.created_at)
        ),
      };
    } catch {
      // Fall back to local queues if offline or sheet request failed
    }
  }

  return {
    submissions: localSubs,
    suggestions: localSugs,
    logs: localLogs,
    subscribers: localSubrs,
  };
}

export async function adminApproveSubmission(
  submission: SongSubmission,
  edited: {
    title: string;
    category_id: string;
    lyrics: string;
    author: string;
    notes: string;
    admin_note: string;
  }
): Promise<Song> {
  const song = await adminSaveSong({
    title: edited.title,
    category_id: edited.category_id,
    lyrics: edited.lyrics,
    author: edited.author,
    notes: edited.notes,
    is_featured: false,
    book_page_order: 1000,
    status: 'published',
  });

  const updatedSub: SongSubmission = {
    ...submission,
    title: edited.title,
    category_id: edited.category_id,
    lyrics: edited.lyrics,
    author: edited.author,
    notes: edited.notes,
    status: 'approved',
    published_song_id: song.id,
    admin_note: edited.admin_note,
    reviewed_at: new Date().toISOString(),
  };

  await putLocalSubmission(updatedSub);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('updateSubmission', {
      adminPasscode: getActiveAdminPasscode(),
      submission: updatedSub,
    });
  }

  await adminLogAction(
    'submission_approved',
    'song_submission',
    submission.id,
    `சமர்ப்பிப்பு ஏற்கப்பட்டு வெளியிடப்பட்டது: ${song.title}`
  );
  return song;
}

export async function adminRejectSubmission(
  submission: SongSubmission,
  adminNote: string
): Promise<void> {
  const updatedSub: SongSubmission = {
    ...submission,
    status: 'rejected',
    admin_note: adminNote,
    reviewed_at: new Date().toISOString(),
  };
  await putLocalSubmission(updatedSub);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('updateSubmission', {
      adminPasscode: getActiveAdminPasscode(),
      submission: updatedSub,
    });
  }

  await adminLogAction(
    'submission_rejected',
    'song_submission',
    submission.id,
    `சமர்ப்பிப்பு நிராகரிக்கப்பட்டது: ${submission.title}`
  );
}

export async function adminUpdateSuggestionStatus(
  suggestion: SongSuggestion,
  status: SongSuggestion['status'],
  adminNote: string
): Promise<void> {
  const updated: SongSuggestion = {
    ...suggestion,
    status,
    admin_note: adminNote,
    reviewed_at: new Date().toISOString(),
  };
  await putLocalSuggestion(updated);

  if (navigator.onLine && isGoogleSheetConfigured()) {
    await callGoogleSheetPost('updateSuggestion', {
      adminPasscode: getActiveAdminPasscode(),
      suggestion: {
        ...updated,
        attachment_data_urls: updated.attachment_urls ?? [],
        attachment_names: updated.attachment_names ?? [],
      },
    });
  }

  await adminLogAction(
    'suggestion_updated',
    'song_suggestion',
    suggestion.id,
    `பரிந்துரை / திருத்தம் நிலை மாற்றப்பட்டது (${status}): ${suggestion.song_name}`
  );
}

export async function adminPushAllSongsToGoogleSheet(songs: Song[]): Promise<number> {
  if (!navigator.onLine || !isGoogleSheetConfigured()) {
    throw new Error('Google Sheet இணைப்பு மற்றும் இணைய இணைப்பு தேவை.');
  }
  const res = await callGoogleSheetPost<{ count?: number }>('pushAllSongs', {
    adminPasscode: getActiveAdminPasscode(),
    songs,
  });
  await adminLogAction(
    'sheet_sync',
    'songs',
    null,
    `Google Sheet-க்கு ${res.count ?? songs.length} பாடல்கள் அனுப்பப்பட்டன`
  );
  return res.count ?? songs.length;
}
