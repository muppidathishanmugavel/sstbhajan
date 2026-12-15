import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type {
  AppRoute,
  BookmarkItem,
  Category,
  OfflineCategoryDownload,
  ReadingProgress,
  Song,
} from './types';
import {
  addRecentSearchLocal,
  clearRecentSearchesLocal,
  getBookmarksLocal,
  getFavouriteIdsLocal,
  getMetaLocal,
  getOfflineDownloadsLocal,
  getOutboxItemsLocal,
  getReadingProgressLocal,
  getRecentSearchesLocal,
  removeBookmarkLocal,
  saveReadingProgressLocal,
  toggleBookmarkLocal,
  toggleFavouriteLocal,
} from './lib/indexedDb';
import {
  downloadSongsForOffline,
  loadBookData,
  syncPendingOutbox,
} from './lib/bhajanApi';
import { BookNavigation } from './components/BookNavigation';
import { BookReader } from './components/BookReader';
import { InstallReminderModal } from './components/InstallReminderModal';
import { startDailyReminderScheduler } from './lib/notifications';
import { HomeCoverPage } from './pages/HomeCoverPage';
import {
  AllSongsSearchPage,
  CategoriesPage,
  CollectionsPage,
  FavouritesPage,
} from './pages/SongsLibraryPages';
import { ContributePage } from './pages/ContributePage';
import { SuggestPage } from './pages/SuggestPage';
import { OfflineBookPage } from './pages/OfflineBookPage';
import { SettingsPage } from './pages/SettingsPage';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [previousRoute, setPreviousRoute] = useState<AppRoute>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [categories, setCategories] = useState<Category[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [readingProgress, setReadingProgress] = useState<ReadingProgress | undefined>(undefined);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [offlineDownloads, setOfflineDownloads] = useState<OfflineCategoryDownload[]>([]);
  const [pendingOutboxCount, setPendingOutboxCount] = useState<number>(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | undefined>(undefined);

  const [activeSong, setActiveSong] = useState<Song | null>(null);
  const [activePageIndex, setActivePageIndex] = useState<number>(0);
  const [reportSong, setReportSong] = useState<Song | null>(null);

  const deferredInstallPromptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [savedSubscriberEmail, setSavedSubscriberEmail] = useState('');

  const refreshLocalMeta = useCallback(async () => {
    const [favs, bms, prog, searches, dls, outbox, synced] = await Promise.all([
      getFavouriteIdsLocal(),
      getBookmarksLocal(),
      getReadingProgressLocal(),
      getRecentSearchesLocal(),
      getOfflineDownloadsLocal(),
      getOutboxItemsLocal(),
      getMetaLocal<string>('last_synced_at'),
    ]);
    setFavouriteIds(favs);
    setBookmarks(bms);
    setReadingProgress(prog);
    setRecentSearches(searches);
    setOfflineDownloads(dls);
    setPendingOutboxCount(outbox.length);
    setLastSyncedAt(synced);
  }, []);

  const refreshBookData = useCallback(async () => {
    const res = await loadBookData(true);
    setCategories(res.categories);
    setSongs(res.songs);
    await refreshLocalMeta();
  }, [refreshLocalMeta]);

  useEffect(() => {
    let mounted = true;
    let promptTimer: number | undefined;
    const stopScheduler = startDailyReminderScheduler();

    (async () => {
      try {
        await refreshBookData();
        const existingEmail = await getMetaLocal<string>('subscriber_email');
        if (mounted && existingEmail) {
          setSavedSubscriberEmail(existingEmail);
        } else if (
          mounted &&
          typeof window !== 'undefined' &&
          !window.sessionStorage.getItem('sst_bhajan_install_prompt_dismissed')
        ) {
          promptTimer = window.setTimeout(() => {
            if (mounted) setShowInstallModal(true);
          }, 1200);
        }
        if (navigator.onLine) {
          await syncPendingOutbox();
          await refreshLocalMeta();
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const handleOnline = async () => {
      setIsOnline(true);
      await syncPendingOutbox();
      await refreshBookData();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredInstallPromptRef.current = e as BeforeInstallPromptEvent;
      setCanInstallPwa(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);

    return () => {
      mounted = false;
      stopScheduler();
      if (promptTimer !== undefined) window.clearTimeout(promptTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, [refreshBookData, refreshLocalMeta]);

  const openSongInReader = useCallback(
    (song: Song, pageIdx = 0) => {
      setPreviousRoute(route === 'reader' ? previousRoute : route);
      setActiveSong(song);
      setActivePageIndex(pageIdx);
      setRoute('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route, previousRoute]
  );

  const handleContinueReading = useCallback(() => {
    if (readingProgress) {
      const target = songs.find((s) => s.id === readingProgress.song_id);
      if (target) {
        openSongInReader(target, readingProgress.page_index);
        return;
      }
    }
    if (songs.length > 0) {
      openSongInReader(songs[0], 0);
    } else {
      setRoute('categories');
    }
  }, [readingProgress, songs, openSongInReader]);

  const handleNavigate = (nextRoute: AppRoute) => {
    if (nextRoute === 'continue') {
      handleContinueReading();
      return;
    }
    if (nextRoute !== 'categories') {
      setSelectedCategoryId(null);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavourite = async (songId: string) => {
    await toggleFavouriteLocal(songId);
    setFavouriteIds(await getFavouriteIdsLocal());
  };

  const handleToggleBookmark = async (songId: string, pageIndex: number) => {
    await toggleBookmarkLocal(songId, pageIndex);
    setBookmarks(await getBookmarksLocal());
  };

  const handleRemoveBookmark = async (songId: string) => {
    await removeBookmarkLocal(songId);
    setBookmarks(await getBookmarksLocal());
  };

  const handleProgressChange = useCallback(
    async (song: Song, pageIndex: number, fontSize: number) => {
      const progressPayload = {
        song_id: song.id,
        song_title: song.title,
        category_id: song.category_id,
        page_index: pageIndex,
        font_size: fontSize,
        updated_at: new Date().toISOString(),
      };
      await saveReadingProgressLocal(progressPayload);
      setReadingProgress({ id: 'current', ...progressPayload });
    },
    []
  );

  const handleRecordSearch = async (query: string) => {
    await addRecentSearchLocal(query);
    setRecentSearches(await getRecentSearchesLocal());
  };

  const handleClearRecentSearches = async () => {
    await clearRecentSearchesLocal();
    setRecentSearches([]);
  };

  const handleDownloadAll = async () => {
    const res = await downloadSongsForOffline();
    await refreshBookData();
    return res;
  };

  const handleDownloadCategory = async (categoryId: string) => {
    const res = await downloadSongsForOffline(categoryId);
    await refreshBookData();
    return res;
  };

  const handleSyncOutbox = async () => {
    const res = await syncPendingOutbox();
    await refreshLocalMeta();
    return res;
  };

  const handleTriggerNativeInstall = async (): Promise<boolean> => {
    const promptEvent = deferredInstallPromptRef.current;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    deferredInstallPromptRef.current = null;
    setCanInstallPwa(false);
    return choice.outcome === 'accepted';
  };

  const handleInstallPwa = async () => {
    setShowInstallModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FBF6EC] text-[#5B1A18] p-6 text-center">
        <Loader2 className="w-10 h-10 animate-spin text-[#C6922C] mb-4" />
        <div className="font-tamil-serif text-xl font-bold">Sri Bhakti</div>
        <p className="text-sm text-[#6E4E3A] mt-1">தமிழ் பக்திப் புத்தகம் திறக்கப்படுகிறது...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <BookNavigation
        currentRoute={route}
        onNavigate={handleNavigate}
        isOnline={isOnline}
        hasContinueReading={Boolean(readingProgress)}
        pendingOutboxCount={pendingOutboxCount}
        favouritesCount={favouriteIds.length}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomeCoverPage
            categories={categories}
            songs={songs}
            readingProgress={readingProgress}
            favouritesCount={favouriteIds.length}
            onOpenBook={() => {
              if (songs.length > 0) {
                openSongInReader(songs[0], 0);
              } else {
                handleNavigate('categories');
              }
            }}
            onContinueReading={handleContinueReading}
            onOpenSong={(s) => openSongInReader(s, 0)}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              setRoute('categories');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onNavigate={handleNavigate}
          />
        )}

        {route === 'collections' && (
          <CollectionsPage
            categories={categories}
            songs={songs}
            favouriteIds={favouriteIds}
            bookmarks={bookmarks}
            onOpenSong={(s) => openSongInReader(s, 0)}
            onToggleFavourite={handleToggleFavourite}
            onSelectCategory={(catId) => {
              setSelectedCategoryId(catId);
              setRoute('categories');
            }}
          />
        )}

        {route === 'categories' && (
          <CategoriesPage
            categories={categories}
            songs={songs}
            selectedCategoryId={selectedCategoryId}
            favouriteIds={favouriteIds}
            bookmarks={bookmarks}
            onSelectCategory={setSelectedCategoryId}
            onOpenSong={(s) => openSongInReader(s, 0)}
            onToggleFavourite={handleToggleFavourite}
            onDownloadCategory={async (catId) => {
              await handleDownloadCategory(catId);
            }}
          />
        )}

        {route === 'all-songs' && (
          <AllSongsSearchPage
            categories={categories}
            songs={songs}
            favouriteIds={favouriteIds}
            bookmarks={bookmarks}
            recentSearches={recentSearches}
            onRecordSearch={handleRecordSearch}
            onClearRecentSearches={handleClearRecentSearches}
            onOpenSong={(s) => openSongInReader(s, 0)}
            onToggleFavourite={handleToggleFavourite}
          />
        )}

        {route === 'favourites' && (
          <FavouritesPage
            categories={categories}
            songs={songs}
            favouriteIds={favouriteIds}
            bookmarks={bookmarks}
            onOpenSong={openSongInReader}
            onToggleFavourite={handleToggleFavourite}
            onRemoveBookmark={handleRemoveBookmark}
          />
        )}

        {route === 'contribute' && (
          <ContributePage
            categories={categories}
            existingSongs={songs}
            isOnline={isOnline}
            onOutboxUpdated={refreshLocalMeta}
          />
        )}

        {route === 'suggest' && (
          <SuggestPage
            categories={categories}
            songs={songs}
            initialSongForReport={reportSong}
            isOnline={isOnline}
            onClearInitialReportSong={() => setReportSong(null)}
            onOutboxUpdated={refreshLocalMeta}
          />
        )}

        {route === 'offline' && (
          <OfflineBookPage
            isOnline={isOnline}
            categories={categories}
            songs={songs}
            offlineDownloads={offlineDownloads}
            pendingOutboxCount={pendingOutboxCount}
            lastSyncedAt={lastSyncedAt}
            canInstallPwa={canInstallPwa}
            onInstallPwa={handleInstallPwa}
            onDownloadAll={handleDownloadAll}
            onDownloadCategory={handleDownloadCategory}
            onSyncOutbox={handleSyncOutbox}
          />
        )}

        {route === 'settings' && (
          <SettingsPage
            canInstallPwa={canInstallPwa}
            onTriggerNativeInstall={handleTriggerNativeInstall}
            onOpenInstallRegisterModal={() => setShowInstallModal(true)}
          />
        )}

        {route === 'about' && <AboutPage onNavigate={handleNavigate} />}

        {route === 'admin' && (
          <AdminPage
            categories={categories}
            songs={songs}
            isOnline={isOnline}
            onRefreshData={refreshBookData}
          />
        )}

        {route === 'reader' && activeSong && (
          <BookReader
            song={activeSong}
            category={categories.find((c) => c.id === activeSong.category_id)}
            allSongsInContext={
              selectedCategoryId
                ? songs.filter((s) => s.category_id === selectedCategoryId)
                : songs
            }
            initialPageIndex={activePageIndex}
            initialFontSize={readingProgress?.font_size ?? 18}
            isFavourite={favouriteIds.includes(activeSong.id)}
            bookmark={bookmarks.find((b) => b.song_id === activeSong.id)}
            onToggleFavourite={handleToggleFavourite}
            onToggleBookmark={handleToggleBookmark}
            onProgressChange={handleProgressChange}
            onSelectSong={(s) => openSongInReader(s, 0)}
            onReportError={(s) => {
              setReportSong(s);
              setRoute('suggest');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBack={() => setRoute(previousRoute === 'reader' ? 'home' : previousRoute)}
          />
        )}
      </main>

      <footer className="no-print hidden md:block border-t border-[#C6922C]/40 bg-[#F4EAD5]/70 py-4 px-6 text-center text-xs text-[#6E4E3A]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            Sri Bhakti – தமிழ் பக்திப் பாடல்கள் • Digital Partner:{' '}
            <a
              href="https://haptech-black.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#5B1A18] font-semibold hover:underline"
            >
              Hap Tech
            </a>
          </span>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className="text-[#5B1A18] hover:underline font-semibold"
          >
            அமைப்புகள் (நினைவூட்டல்)
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('admin')}
            className="text-[#5B1A18] hover:underline font-semibold"
          >
            நிர்வாகி பகுதி
          </button>
        </div>
      </footer>

      <InstallReminderModal
        isOpen={showInstallModal}
        canInstallPwa={canInstallPwa}
        savedEmail={savedSubscriberEmail}
        onTriggerNativeInstall={handleTriggerNativeInstall}
        onClose={() => {
          setShowInstallModal(false);
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('sst_bhajan_install_prompt_dismissed', '1');
          }
        }}
        onRegistered={(email) => {
          setSavedSubscriberEmail(email);
          void refreshLocalMeta();
        }}
      />
    </div>
  );
}

export default App;
