import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  BookmarkItem,
  Category,
  ContributionLog,
  OfflineCategoryDownload,
  OfflineOutboxItem,
  ReadingProgress,
  Song,
  SongSubmission,
  SongSuggestion,
  SubscriberRecord,
} from '../types';
import { DEFAULT_CATEGORIES, STARTER_SONGS } from '../data/defaultData';
import { BHAJAN_SST_2_SONGS } from '../data/bhajanSst2Songs';
import { BHAJAN_1_SONGS } from '../data/bhajan1Songs';
import { BHAJAN_1_AYYAPPAN_SONGS } from '../data/bhajan1AyyappanSongs';
import { BHAJAN_1_EXTRA_SONGS } from '../data/bhajan1ExtraSongs';
import { COMMUNITY_BHAJAN_SONGS } from '../data/communityBhajanSongs';

interface SstBhajanDB extends DBSchema {
  categories: {
    key: string;
    value: Category;
    indexes: { 'by-sort': number };
  };
  songs: {
    key: string;
    value: Song;
    indexes: { 'by-category': string; 'by-order': number };
  };
  favourites: {
    key: string;
    value: { song_id: string; added_at: string };
  };
  bookmarks: {
    key: string;
    value: BookmarkItem;
  };
  readingProgress: {
    key: string;
    value: ReadingProgress;
  };
  recentSearches: {
    key: string;
    value: { query: string; searched_at: string };
  };
  offlineDownloads: {
    key: string;
    value: OfflineCategoryDownload;
  };
  pendingOutbox: {
    key: string;
    value: OfflineOutboxItem;
  };
  localSubmissions: {
    key: string;
    value: SongSubmission;
  };
  localSuggestions: {
    key: string;
    value: SongSuggestion;
  };
  localLogs: {
    key: string;
    value: ContributionLog;
  };
  localSubscribers: {
    key: string;
    value: SubscriberRecord;
  };
  meta: {
    key: string;
    value: { key: string; value: unknown };
  };
}

const DB_NAME = 'sst-bhajan-digital-book-db';
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<SstBhajanDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<SstBhajanDB>> {
  if (!dbPromise) {
    dbPromise = openDB<SstBhajanDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('categories')) {
          const catStore = db.createObjectStore('categories', { keyPath: 'id' });
          catStore.createIndex('by-sort', 'sort_order');
        }
        if (!db.objectStoreNames.contains('songs')) {
          const songStore = db.createObjectStore('songs', { keyPath: 'id' });
          songStore.createIndex('by-category', 'category_id');
          songStore.createIndex('by-order', 'book_page_order');
        }
        if (!db.objectStoreNames.contains('favourites')) {
          db.createObjectStore('favourites', { keyPath: 'song_id' });
        }
        if (!db.objectStoreNames.contains('bookmarks')) {
          db.createObjectStore('bookmarks', { keyPath: 'song_id' });
        }
        if (!db.objectStoreNames.contains('readingProgress')) {
          db.createObjectStore('readingProgress', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('recentSearches')) {
          db.createObjectStore('recentSearches', { keyPath: 'query' });
        }
        if (!db.objectStoreNames.contains('offlineDownloads')) {
          db.createObjectStore('offlineDownloads', { keyPath: 'category_id' });
        }
        if (!db.objectStoreNames.contains('pendingOutbox')) {
          db.createObjectStore('pendingOutbox', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('localSubmissions')) {
          db.createObjectStore('localSubmissions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('localSuggestions')) {
          db.createObjectStore('localSuggestions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('localLogs')) {
          db.createObjectStore('localLogs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('localSubscribers')) {
          db.createObjectStore('localSubscribers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Seed default categories & starter songs only if the local DB is completely empty.
 * Never overwrites existing songs or user data on app updates.
 */
export async function ensureInitialLocalSeed(): Promise<void> {
  const db = await getDb();
  const catCount = await db.count('categories');
  if (catCount === 0) {
    const tx = db.transaction('categories', 'readwrite');
    for (const cat of DEFAULT_CATEGORIES) {
      await tx.store.put(cat);
    }
    await tx.done;
  }

  const songCount = await db.count('songs');
  const alreadySeeded = await db.get('meta', 'starter_seeded');
  if (songCount === 0 && !alreadySeeded) {
    const tx = db.transaction(['songs', 'meta'], 'readwrite');
    for (const song of STARTER_SONGS) {
      await tx.objectStore('songs').put(song);
    }
    await tx.objectStore('meta').put({ key: 'starter_seeded', value: true });
    await tx.objectStore('meta').put({ key: 'bhajan_sst_2_seeded', value: true });
    await tx.objectStore('meta').put({ key: 'bhajan_1_seeded', value: true });
    await tx.objectStore('meta').put({ key: 'bhajan_1_ayyappan_seeded', value: true });
    await tx.objectStore('meta').put({ key: 'clean_titles_v2', value: true });
    await tx.objectStore('meta').put({ key: 'songs_complete_v24', value: true });
    await tx.done;
  } else {
    const completeV24 = await db.get('meta', 'songs_complete_v24');
    if (!completeV24) {
      const tx = db.transaction(['songs', 'meta'], 'readwrite');
      const songStore = tx.objectStore('songs');
      for (const song of [
        ...BHAJAN_SST_2_SONGS,
        ...BHAJAN_1_SONGS,
        ...BHAJAN_1_AYYAPPAN_SONGS,
        ...BHAJAN_1_EXTRA_SONGS,
        ...COMMUNITY_BHAJAN_SONGS,
      ]) {
        const existing = await songStore.get(song.id);
        if (!existing || song.updated_at >= existing.updated_at) {
          await songStore.put(song);
        }
      }
      await tx.objectStore('meta').put({ key: 'bhajan_sst_2_seeded', value: true });
      await tx.objectStore('meta').put({ key: 'bhajan_1_seeded', value: true });
      await tx.objectStore('meta').put({ key: 'bhajan_1_ayyappan_seeded', value: true });
      await tx.objectStore('meta').put({ key: 'clean_titles_v2', value: true });
      await tx.objectStore('meta').put({ key: 'songs_complete_v24', value: true });
      await tx.done;
    }
  }
}

export async function getAllCategoriesLocal(): Promise<Category[]> {
  const db = await getDb();
  const items = await db.getAll('categories');
  return items.sort((a, b) => a.sort_order - b.sort_order);
}

export async function upsertCategoriesLocal(categories: Category[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('categories', 'readwrite');
  for (const cat of categories) {
    await tx.store.put(cat);
  }
  await tx.done;
}

export async function replaceCategoriesFromCloud(categories: Category[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('categories', 'readwrite');
  await tx.store.clear();
  for (const cat of categories) {
    await tx.store.put(cat);
  }
  await tx.done;
}

export async function getAllSongsLocal(): Promise<Song[]> {
  const db = await getDb();
  const songs = await db.getAll('songs');
  return songs
    .filter((s) => s.status === 'published')
    .sort((a, b) => a.book_page_order - b.book_page_order || b.created_at.localeCompare(a.created_at));
}

export async function upsertSongsLocal(songs: Song[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('songs', 'readwrite');
  for (const song of songs) {
    await tx.store.put(song);
  }
  await tx.done;
}

export async function deleteSongLocal(songId: string): Promise<void> {
  const db = await getDb();
  await db.delete('songs', songId);
}

/**
 * Sync cloud songs into IndexedDB without wiping built-in book songs when cloud has fewer rows.
 * Only replaces an existing local song when the cloud record is newer (or archived/deleted).
 */
export async function mergeCloudSongsLocal(cloudSongs: Song[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['songs', 'meta'], 'readwrite');
  const store = tx.objectStore('songs');

  for (const song of cloudSongs) {
    if (song.status === 'published') {
      const existing = await store.get(song.id);
      if (!existing || !existing.updated_at || song.updated_at >= existing.updated_at) {
        await store.put(song);
      }
    } else {
      await store.delete(song.id);
    }
  }

  await tx.objectStore('meta').put({ key: 'last_synced_at', value: new Date().toISOString() });
  await tx.done;
}

export async function getFavouriteIdsLocal(): Promise<string[]> {
  const db = await getDb();
  const favs = await db.getAll('favourites');
  return favs.sort((a, b) => b.added_at.localeCompare(a.added_at)).map((f) => f.song_id);
}

export async function toggleFavouriteLocal(songId: string): Promise<boolean> {
  const db = await getDb();
  const existing = await db.get('favourites', songId);
  if (existing) {
    await db.delete('favourites', songId);
    return false;
  }
  await db.put('favourites', { song_id: songId, added_at: new Date().toISOString() });
  return true;
}

export async function getBookmarksLocal(): Promise<BookmarkItem[]> {
  const db = await getDb();
  const items = await db.getAll('bookmarks');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function toggleBookmarkLocal(songId: string, pageIndex: number): Promise<boolean> {
  const db = await getDb();
  const existing = await db.get('bookmarks', songId);
  if (existing && existing.page_index === pageIndex) {
    await db.delete('bookmarks', songId);
    return false;
  }
  await db.put('bookmarks', {
    song_id: songId,
    page_index: pageIndex,
    created_at: new Date().toISOString(),
  });
  return true;
}

export async function removeBookmarkLocal(songId: string): Promise<void> {
  const db = await getDb();
  await db.delete('bookmarks', songId);
}

export async function getReadingProgressLocal(): Promise<ReadingProgress | undefined> {
  const db = await getDb();
  return db.get('readingProgress', 'current');
}

export async function saveReadingProgressLocal(progress: Omit<ReadingProgress, 'id'>): Promise<void> {
  const db = await getDb();
  await db.put('readingProgress', { id: 'current', ...progress });
}

export async function getRecentSearchesLocal(): Promise<string[]> {
  const db = await getDb();
  const items = await db.getAll('recentSearches');
  return items
    .sort((a, b) => b.searched_at.localeCompare(a.searched_at))
    .slice(0, 10)
    .map((item) => item.query);
}

export async function addRecentSearchLocal(query: string): Promise<void> {
  const clean = query.trim();
  if (!clean) return;
  const db = await getDb();
  await db.put('recentSearches', { query: clean, searched_at: new Date().toISOString() });
}

export async function clearRecentSearchesLocal(): Promise<void> {
  const db = await getDb();
  await db.clear('recentSearches');
}

export async function getOfflineDownloadsLocal(): Promise<OfflineCategoryDownload[]> {
  const db = await getDb();
  return db.getAll('offlineDownloads');
}

export async function markCategoryDownloadedLocal(
  categoryId: string,
  songCount: number
): Promise<void> {
  const db = await getDb();
  await db.put('offlineDownloads', {
    category_id: categoryId,
    downloaded_at: new Date().toISOString(),
    song_count: songCount,
  });
}

export async function getOutboxItemsLocal(): Promise<OfflineOutboxItem[]> {
  const db = await getDb();
  const items = await db.getAll('pendingOutbox');
  return items.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function addOutboxItemLocal(item: OfflineOutboxItem): Promise<void> {
  const db = await getDb();
  await db.put('pendingOutbox', item);
}

export async function removeOutboxItemLocal(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('pendingOutbox', id);
}

export async function getMetaLocal<T>(key: string): Promise<T | undefined> {
  const db = await getDb();
  const record = await db.get('meta', key);
  return record?.value as T | undefined;
}

export async function setMetaLocal(key: string, value: unknown): Promise<void> {
  const db = await getDb();
  await db.put('meta', { key, value });
}

export async function saveCategoryLocal(cat: Category): Promise<void> {
  const db = await getDb();
  await db.put('categories', cat);
}

export async function deleteCategoryLocal(categoryId: string): Promise<void> {
  const db = await getDb();
  await db.delete('categories', categoryId);
}

export async function getLocalSubmissions(): Promise<SongSubmission[]> {
  const db = await getDb();
  const items = await db.getAll('localSubmissions');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function putLocalSubmission(sub: SongSubmission): Promise<void> {
  const db = await getDb();
  await db.put('localSubmissions', sub);
}

export async function getLocalSuggestions(): Promise<SongSuggestion[]> {
  const db = await getDb();
  const items = await db.getAll('localSuggestions');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function putLocalSuggestion(sug: SongSuggestion): Promise<void> {
  const db = await getDb();
  await db.put('localSuggestions', sug);
}

export async function getLocalLogs(): Promise<ContributionLog[]> {
  const db = await getDb();
  const items = await db.getAll('localLogs');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 150);
}

export async function addLocalLog(log: ContributionLog): Promise<void> {
  const db = await getDb();
  await db.put('localLogs', log);
}

export async function getLocalSubscribers(): Promise<SubscriberRecord[]> {
  const db = await getDb();
  const items = await db.getAll('localSubscribers');
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function putLocalSubscriber(sub: SubscriberRecord): Promise<void> {
  const db = await getDb();
  await db.put('localSubscribers', sub);
}
