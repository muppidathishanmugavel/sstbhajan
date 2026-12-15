import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Download,
  Heart,
  Layers,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { BookmarkItem, Category, Song } from '../types';
import { normalizeTamilText } from '../utils/tamil';
import { TempleDivider } from '../components/BrandLogo';

interface SongCardProps {
  song: Song;
  category?: Category;
  isFavourite: boolean;
  isBookmarked: boolean;
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (songId: string) => void;
}

const SongListCard: React.FC<SongCardProps> = ({
  song,
  category,
  isFavourite,
  isBookmarked,
  onOpenSong,
  onToggleFavourite,
}) => (
  <div className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50 hover:border-[#5B1A18] transition-all flex items-start justify-between gap-3 shadow-sm">
    <button
      type="button"
      onClick={() => onOpenSong(song)}
      className="flex-1 min-w-0 text-left"
    >
      <div className="flex flex-wrap items-center gap-2 mb-1">
        <span className="px-2.5 py-0.5 rounded-full bg-[#F4EAD5] text-[#8C4A27] text-xs font-semibold">
          {category?.name_ta ?? 'பக்திப் பாடல்'}
        </span>
        {isBookmarked && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F6E2B3] text-[#5B1A18] text-[11px] font-medium">
            <Bookmark className="w-3 h-3 fill-current" /> புத்தகக்குறி
          </span>
        )}
      </div>
      <h3 className="font-tamil-serif font-bold text-base sm:text-lg text-[#5B1A18]">
        {song.title}
      </h3>
      <p className="text-xs sm:text-sm text-[#6E4E3A] line-clamp-2 mt-1 whitespace-pre-line">
        {song.lyrics}
      </p>
      {song.author && (
        <p className="text-xs text-[#8C4A27] mt-1.5">ஆசிரியர்: {song.author}</p>
      )}
    </button>

    <div className="flex flex-col items-end gap-2 shrink-0">
      <button
        type="button"
        onClick={() => onToggleFavourite(song.id)}
        className={`p-2 rounded-xl border transition-colors ${
          isFavourite
            ? 'bg-[#8B1E24] text-white border-[#6E1419]'
            : 'bg-[#FBF6EC] text-[#6E4E3A] border-[#C6922C]/40 hover:bg-[#F3E6CA]'
        }`}
        aria-label="பிடித்தவை"
        title="பிடித்தவை"
      >
        <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
      </button>
      <button
        type="button"
        onClick={() => onOpenSong(song)}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-semibold hover:bg-[#461311]"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>படி</span>
      </button>
    </div>
  </div>
);

export const CollectionsPage: React.FC<{
  categories: Category[];
  songs: Song[];
  favouriteIds: string[];
  bookmarks: BookmarkItem[];
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (id: string) => void;
  onSelectCategory: (catId: string) => void;
}> = ({
  categories,
  songs,
  favouriteIds,
  bookmarks,
  onOpenSong,
  onToggleFavourite,
  onSelectCategory,
}) => {
  const featured = songs.filter((s) => s.is_featured);
  const recent = [...songs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-8 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-6 border border-[#C6922C]/50">
        <div className="flex items-center gap-2 text-[#5B1A18]">
          <Sparkles className="w-6 h-6 text-[#C6922C]" />
          <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">பாடல் தொகுப்புகள்</h1>
        </div>
        <p className="text-sm text-[#6E4E3A] mt-1">
          சிறப்புத் தொகுப்புகள், புதிய பாடல்கள் மற்றும் தெய்வ வாரியான அத்தியாயங்கள்.
        </p>
        <TempleDivider />

        {featured.length > 0 && (
          <div className="mb-8">
            <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
              சிறப்புத் தொகுப்புப் பாடல்கள்
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {featured.map((song) => (
                <SongListCard
                  key={song.id}
                  song={song}
                  category={categories.find((c) => c.id === song.category_id)}
                  isFavourite={favouriteIds.includes(song.id)}
                  isBookmarked={bookmarks.some((b) => b.song_id === song.id)}
                  onOpenSong={onOpenSong}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
            தெய்வ வாரியான புத்தகப் பகுதிகள்
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
            {categories.map((cat) => {
              const count = songs.filter((s) => s.category_id === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50 hover:border-[#5B1A18] text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-tamil-serif font-bold text-[#5B1A18]">{cat.name_ta}</div>
                    <div className="text-xs text-[#6E4E3A] mt-0.5">{count} பாடல்கள்</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#C6922C]" />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
            அண்மையில் சேர்க்கப்பட்டவை
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recent.map((song) => (
              <SongListCard
                key={song.id}
                song={song}
                category={categories.find((c) => c.id === song.category_id)}
                isFavourite={favouriteIds.includes(song.id)}
                isBookmarked={bookmarks.some((b) => b.song_id === song.id)}
                onOpenSong={onOpenSong}
                onToggleFavourite={onToggleFavourite}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const CategoriesPage: React.FC<{
  categories: Category[];
  songs: Song[];
  selectedCategoryId: string | null;
  favouriteIds: string[];
  bookmarks: BookmarkItem[];
  onSelectCategory: (id: string | null) => void;
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (id: string) => void;
  onDownloadCategory: (categoryId: string) => Promise<void>;
}> = ({
  categories,
  songs,
  selectedCategoryId,
  favouriteIds,
  bookmarks,
  onSelectCategory,
  onOpenSong,
  onToggleFavourite,
  onDownloadCategory,
}) => {
  const [downloadingCat, setDownloadingCat] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const activeCategory = categories.find((c) => c.id === selectedCategoryId) ?? null;
  const filteredSongs = activeCategory
    ? songs.filter((s) => s.category_id === activeCategory.id)
    : [];

  const handleDownload = async (catId: string) => {
    setDownloadingCat(catId);
    setStatusMsg('');
    try {
      await onDownloadCategory(catId);
      setStatusMsg('இந்தப் பிரிவுப் பாடல்கள் ஆஃப்லைன் புத்தகத்தில் சேமிக்கப்பட்டன.');
    } catch {
      setStatusMsg('பதிவிறக்கத்தில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.');
    } finally {
      setDownloadingCat(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#5B1A18]">
            <Layers className="w-6 h-6 text-[#C6922C]" />
            <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">
              {activeCategory ? activeCategory.name_ta : 'கடவுள் வாரியான பாடல்கள்'}
            </h1>
          </div>
          {activeCategory && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownload(activeCategory.id)}
                disabled={downloadingCat === activeCategory.id}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#3B5E2B] text-white text-xs sm:text-sm font-semibold hover:bg-[#2F4B22] disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>
                  {downloadingCat === activeCategory.id
                    ? 'சேமிக்கப்படுகிறது...'
                    : 'ஆஃப்லைனில் சேமி'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStatusMsg('');
                  onSelectCategory(null);
                }}
                className="px-3 py-2 rounded-xl bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] text-xs sm:text-sm font-semibold"
              >
                அனைத்து தெய்வங்கள்
              </button>
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="mt-3 px-4 py-2.5 rounded-xl bg-[#E7F4E8] border border-[#9BB68A] text-[#284B1C] text-sm">
            {statusMsg}
          </div>
        )}

        <TempleDivider />

        {!activeCategory ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat, index) => {
              const count = songs.filter((s) => s.category_id === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="p-5 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/55 hover:border-[#5B1A18] transition-all flex flex-col justify-between gap-4 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="text-left"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-9 h-9 rounded-full bg-[#5B1A18] text-[#F8E7BD] font-bold text-sm flex items-center justify-center">
                        {index + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F4EAD5] text-[#5B1A18] text-xs font-bold">
                        {count} பாடல்கள்
                      </span>
                    </div>
                    <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18]">
                      {cat.name_ta}
                    </h2>
                    {cat.description_ta && (
                      <p className="text-xs text-[#6E4E3A] mt-1 leading-relaxed">
                        {cat.description_ta}
                      </p>
                    )}
                  </button>

                  <div className="flex items-center justify-between pt-2 border-t border-[#C6922C]/30">
                    <button
                      type="button"
                      onClick={() => handleDownload(cat.id)}
                      disabled={downloadingCat === cat.id}
                      className="text-xs font-semibold text-[#3B5E2B] hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>ஆஃப்லைன் சேமி</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectCategory(cat.id)}
                      className="text-xs font-bold text-[#5B1A18] inline-flex items-center gap-1"
                    >
                      <span>பாடல்கள் காண்க</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div>
            {activeCategory.description_ta && (
              <p className="text-sm text-[#6E4E3A] mb-4">{activeCategory.description_ta}</p>
            )}
            {filteredSongs.length === 0 ? (
              <div className="text-center py-12 bg-[#FDF9F0] rounded-2xl border border-dashed border-[#C6922C]">
                <p className="text-[#6E4E3A] font-medium">
                  இந்தப் பிரிவில் இன்னும் பாடல்கள் சேர்க்கப்படவில்லை.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSongs.map((song) => (
                  <SongListCard
                    key={song.id}
                    song={song}
                    category={activeCategory}
                    isFavourite={favouriteIds.includes(song.id)}
                    isBookmarked={bookmarks.some((b) => b.song_id === song.id)}
                    onOpenSong={onOpenSong}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const AllSongsSearchPage: React.FC<{
  categories: Category[];
  songs: Song[];
  favouriteIds: string[];
  bookmarks: BookmarkItem[];
  recentSearches: string[];
  onRecordSearch: (query: string) => void;
  onClearRecentSearches: () => void;
  onOpenSong: (song: Song) => void;
  onToggleFavourite: (id: string) => void;
}> = ({
  categories,
  songs,
  favouriteIds,
  bookmarks,
  recentSearches,
  onRecordSearch,
  onClearRecentSearches,
  onOpenSong,
  onToggleFavourite,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filteredSongs = useMemo(() => {
    const normQuery = normalizeTamilText(query);
    return songs.filter((song) => {
      if (categoryFilter !== 'all' && song.category_id !== categoryFilter) return false;
      if (!normQuery) return true;

      const catName = categories.find((c) => c.id === song.category_id)?.name_ta ?? '';
      const haystack = normalizeTamilText(
        `${song.title} ${song.lyrics} ${catName} ${song.author ?? ''} ${song.notes ?? ''}`
      );
      return haystack.includes(normQuery);
    });
  }, [songs, categories, query, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onRecordSearch(query.trim());
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
        <div className="flex items-center gap-2 text-[#5B1A18] mb-1">
          <Search className="w-6 h-6 text-[#C6922C]" />
          <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">அனைத்து பாடல்கள் & தேடல்</h1>
        </div>
        <p className="text-sm text-[#6E4E3A]">
          பாடல் தலைப்பு, வரிகள், கடவுள் பெயர் அல்லது தமிழ் சொற்களைக் கொண்டு ஆஃப்லைனிலும் தேடலாம்.
        </p>

        <form onSubmit={handleSearchSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#8C4A27] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="தமிழில் தேடுக... (எ.கா. விநாயகர், முருகா, சரணம்)"
              className="w-full pl-11 pr-10 py-3 rounded-2xl border-2 border-[#C6922C]/60 bg-white text-base focus:outline-none focus:border-[#5B1A18]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#F4EAD5] text-[#6E4E3A]"
                aria-label="தேடலை அழி"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-3 rounded-2xl border-2 border-[#C6922C]/60 bg-white text-sm font-medium text-[#3A1E14] focus:outline-none focus:border-[#5B1A18]"
            aria-label="கடவுள் வகை வடிகட்டி"
          >
            <option value="all">அனைத்து தெய்வங்களும் ({songs.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name_ta} ({songs.filter((s) => s.category_id === cat.id).length})
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="px-6 py-3 rounded-2xl bg-[#5B1A18] text-[#F8E7BD] font-bold text-sm hover:bg-[#461311] shrink-0"
          >
            தேடு
          </button>
        </form>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6E4E3A]">
              <Clock className="w-3.5 h-3.5" /> சமீபத்திய தேடல்கள்:
            </span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="px-3 py-1 rounded-full bg-[#F4EAD5] hover:bg-[#EAD8B1] text-xs font-medium text-[#5B1A18]"
              >
                {term}
              </button>
            ))}
            <button
              type="button"
              onClick={onClearRecentSearches}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs text-[#8B1E24] hover:bg-[#F9E3E3]"
            >
              <Trash2 className="w-3 h-3" /> அழி
            </button>
          </div>
        )}

        <TempleDivider />

        <div className="text-xs sm:text-sm font-semibold text-[#6E4E3A] mb-3">
          கண்டறியப்பட்ட பாடல்கள்: {filteredSongs.length}
        </div>

        {filteredSongs.length === 0 ? (
          <div className="text-center py-12 bg-[#FDF9F0] rounded-2xl border border-dashed border-[#C6922C]">
            <p className="text-[#5B1A18] font-medium">
              உங்கள் தேடலுக்குப் பொருந்தும் பாடல்கள் இல்லை.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategoryFilter('all');
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-semibold"
            >
              தேடலை மீட்டமைக்கவும்
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSongs.map((song) => (
              <SongListCard
                key={song.id}
                song={song}
                category={categories.find((c) => c.id === song.category_id)}
                isFavourite={favouriteIds.includes(song.id)}
                isBookmarked={bookmarks.some((b) => b.song_id === song.id)}
                onOpenSong={(s) => {
                  if (query.trim()) onRecordSearch(query.trim());
                  onOpenSong(s);
                }}
                onToggleFavourite={onToggleFavourite}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const FavouritesPage: React.FC<{
  categories: Category[];
  songs: Song[];
  favouriteIds: string[];
  bookmarks: BookmarkItem[];
  onOpenSong: (song: Song, pageIndex?: number) => void;
  onToggleFavourite: (id: string) => void;
  onRemoveBookmark: (songId: string) => void;
}> = ({
  categories,
  songs,
  favouriteIds,
  bookmarks,
  onOpenSong,
  onToggleFavourite,
  onRemoveBookmark,
}) => {
  const favSongs = favouriteIds
    .map((id) => songs.find((s) => s.id === id))
    .filter((s): s is Song => Boolean(s));

  const bookmarkedItems = bookmarks
    .map((bm) => ({ bm, song: songs.find((s) => s.id === bm.song_id) }))
    .filter((entry): entry is { bm: BookmarkItem; song: Song } => Boolean(entry.song));

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-8 pb-24 md:pb-12">
      <div className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
        <div className="flex items-center gap-2 text-[#5B1A18]">
          <Heart className="w-6 h-6 text-[#8B1E24] fill-current" />
          <h1 className="font-tamil-serif text-2xl sm:text-3xl font-bold">
            எனக்குப் பிடித்தவை & புத்தகக்குறிகள்
          </h1>
        </div>
        <p className="text-sm text-[#6E4E3A] mt-1">
          உங்கள் சாதனத்தில் சேமிக்கப்பட்ட பிடித்த பாடல்கள் மற்றும் புத்தகக்குறிகள் (இணையம் இன்றி எப்போதும் கிடைக்கும்).
        </p>

        <TempleDivider />

        <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
          பிடித்த பாடல்கள் ({favSongs.length})
        </h2>
        {favSongs.length === 0 ? (
          <p className="text-sm text-[#6E4E3A] bg-[#FDF9F0] p-5 rounded-2xl border border-dashed border-[#C6922C]/60 mb-8">
            நீங்கள் இன்னும் எந்தப் பாடலையும் பிடித்தவையில் சேர்க்கவில்லை. பாடலைப் படிக்கும்போது இதயக் குறியை அழுத்தவும்.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {favSongs.map((song) => (
              <SongListCard
                key={song.id}
                song={song}
                category={categories.find((c) => c.id === song.category_id)}
                isFavourite
                isBookmarked={bookmarks.some((b) => b.song_id === song.id)}
                onOpenSong={(s) => onOpenSong(s)}
                onToggleFavourite={onToggleFavourite}
              />
            ))}
          </div>
        )}

        <h2 className="font-tamil-serif text-lg font-bold text-[#5B1A18] mb-3">
          புத்தகக்குறிகள் ({bookmarkedItems.length})
        </h2>
        {bookmarkedItems.length === 0 ? (
          <p className="text-sm text-[#6E4E3A] bg-[#FDF9F0] p-5 rounded-2xl border border-dashed border-[#C6922C]/60">
            சேமிக்கப்பட்ட புத்தகக்குறிகள் இல்லை.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bookmarkedItems.map(({ bm, song }) => (
              <div
                key={bm.song_id}
                className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/50 flex items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenSong(song, bm.page_index)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-xs font-semibold text-[#8C4A27]">
                    பக்கம் {bm.page_index + 1}
                  </div>
                  <div className="font-tamil-serif font-bold text-[#5B1A18] truncate">
                    {song.title}
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSong(song, bm.page_index)}
                    className="px-3 py-1.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] text-xs font-semibold"
                  >
                    தொடர்க
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.song_id)}
                    className="p-2 rounded-xl text-[#8B1E24] hover:bg-[#F9E3E3]"
                    aria-label="புத்தகக்குறி நீக்கு"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
