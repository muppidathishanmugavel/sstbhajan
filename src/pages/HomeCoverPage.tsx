import React from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  Download,
  FilePlus2,
  Heart,
  MessageSquarePlus,
  Search,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import type { AppRoute, Category, ReadingProgress, Song } from '../types';
import { BrandLogo, TempleDivider } from '../components/BrandLogo';

interface HomeCoverPageProps {
  categories: Category[];
  songs: Song[];
  readingProgress?: ReadingProgress;
  favouritesCount: number;
  showInstallButton?: boolean;
  onInstallApp?: () => void;
  onOpenBook: () => void;
  onContinueReading: () => void;
  onOpenSong: (song: Song) => void;
  onSelectCategory: (categoryId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const HomeCoverPage: React.FC<HomeCoverPageProps> = ({
  categories,
  songs,
  readingProgress,
  favouritesCount,
  showInstallButton = false,
  onInstallApp,
  onOpenBook,
  onContinueReading,
  onOpenSong,
  onSelectCategory,
  onNavigate,
}) => {
  const recentSongs = [...songs]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  const featuredSongs = songs.filter((s) => s.is_featured).slice(0, 4);

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-10 pb-24 md:pb-12">
      {/* Traditional Bhajan Book Cover */}
      <section className="book-cover-surface rounded-3xl p-6 sm:p-10 md:p-12 text-center text-[#F8E7BD] relative overflow-hidden">
        <div className="absolute inset-3 rounded-2xl border border-[#D9AF5B]/45 pointer-events-none" />
        <div className="absolute inset-5 rounded-xl border border-dashed border-[#D9AF5B]/25 pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3A0E0D]/80 border border-[#D9AF5B]/60 text-xs sm:text-sm text-[#F5DFAA] mb-6">
            <span>அனைத்து பக்தர்களுக்கான பாரம்பரிய பஜனைத் தொகுப்பு</span>
          </div>

          <BrandLogo size="lg" lightText />

          <h1 className="sr-only">Sri Bhakti – தமிழ் பக்திப் பாடல்கள்</h1>

          <p className="mt-4 text-sm sm:text-base text-[#EEDBB0] max-w-xl leading-relaxed">
            கடவுள் வாரியாகத் தொகுக்கப்பட்ட பாரம்பரிய தமிழ் பஜனைப் பாடல்கள் — கணினி மற்றும்
            அலைபேசியில் உண்மையான புத்தகத்தைப் போலப் புரட்டிப் படிக்கும் டிஜிட்டல் திருமுறைத் தொகுப்பு.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={onOpenBook}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#E6C068] to-[#C6922C] text-[#3A0E0D] font-bold text-base sm:text-lg shadow-lg hover:brightness-105 transition-all cursor-pointer"
            >
              <BookOpen className="w-5 h-5" />
              <span>ஒரு புத்தகத்தைத் திறக்கவும்</span>
            </button>

            {readingProgress && (
              <button
                type="button"
                onClick={onContinueReading}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#3A0E0D]/85 border-2 border-[#D9AF5B]/80 text-[#F8E7BD] hover:bg-[#4A1412] font-semibold text-sm sm:text-base transition-all cursor-pointer"
              >
                <BookMarked className="w-5 h-5 text-[#F8D878]" />
                <span>தொடர்ந்து படிக்க: {readingProgress.song_title}</span>
              </button>
            )}

            {showInstallButton && onInstallApp && (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#3A0E0D]/85 border-2 border-[#D9AF5B]/80 text-[#F8E7BD] hover:bg-[#4A1412] font-semibold text-sm sm:text-base transition-all cursor-pointer"
              >
                <Smartphone className="w-5 h-5 text-[#F8D878]" />
                <span>செயலியை நிறுவு (Install)</span>
              </button>
            )}
          </div>

          {/* Quick Book Stats (without total song count) */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-8 w-full max-w-sm pt-6 border-t border-[#D9AF5B]/30 text-center">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#F8D878]">{categories.length}</div>
              <div className="text-xs text-[#E7CFA0]">தெய்வப் பிரிவுகள்</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#F8D878]">{favouritesCount}</div>
              <div className="text-xs text-[#E7CFA0]">பிடித்த பாடல்கள்</div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('all-songs')}
          className="book-paper-surface rounded-2xl p-4 border border-[#C6922C]/50 text-left hover:border-[#5B1A18] transition-all group"
        >
          <Search className="w-6 h-6 text-[#5B1A18] mb-2 group-hover:scale-105 transition-transform" />
          <div className="font-bold text-sm sm:text-base text-[#5B1A18]">பாடல் தேடல்</div>
          <div className="text-xs text-[#6E4E3A] mt-0.5">தமிழ் சொற்களால் விரைவாகத் தேட</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('favourites')}
          className="book-paper-surface rounded-2xl p-4 border border-[#C6922C]/50 text-left hover:border-[#5B1A18] transition-all group"
        >
          <Heart className="w-6 h-6 text-[#8B1E24] mb-2 group-hover:scale-105 transition-transform" />
          <div className="font-bold text-sm sm:text-base text-[#5B1A18]">எனக்குப் பிடித்தவை</div>
          <div className="text-xs text-[#6E4E3A] mt-0.5">சேமித்த பாடல்கள் & புத்தகக்குறிகள்</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contribute')}
          className="book-paper-surface rounded-2xl p-4 border border-[#C6922C]/50 text-left hover:border-[#5B1A18] transition-all group"
        >
          <FilePlus2 className="w-6 h-6 text-[#8C4A27] mb-2 group-hover:scale-105 transition-transform" />
          <div className="font-bold text-sm sm:text-base text-[#5B1A18]">புதிய பாடல்களைச் சேர்க்க</div>
          <div className="text-xs text-[#6E4E3A] mt-0.5">தட்டச்சு அல்லது கோப்புப் பதிவேற்றம்</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('offline')}
          className="book-paper-surface rounded-2xl p-4 border border-[#C6922C]/50 text-left hover:border-[#5B1A18] transition-all group"
        >
          <Download className="w-6 h-6 text-[#3B5E2B] mb-2 group-hover:scale-105 transition-transform" />
          <div className="font-bold text-sm sm:text-base text-[#5B1A18]">ஆஃப்லைன் புத்தகம்</div>
          <div className="text-xs text-[#6E4E3A] mt-0.5">இணையம் இன்றிப் படிக்கப் பதிவிறக்கவும்</div>
        </button>
      </section>

      {/* Featured Songs */}
      {featuredSongs.length > 0 && (
        <section className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#C6922C]" />
              <h2 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18]">
                சிறப்புப் பாடல்கள்
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="text-xs sm:text-sm font-semibold text-[#8C4A27] hover:text-[#5B1A18] inline-flex items-center gap-1"
            >
              <span>தொகுப்புகள் காண்க</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {featuredSongs.map((song) => {
              const cat = categories.find((c) => c.id === song.category_id);
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => onOpenSong(song)}
                  className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/45 hover:border-[#5B1A18] text-left transition-all flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F4EAD5] text-[#8C4A27] mb-1">
                      {cat?.name_ta ?? 'பக்திப் பாடல்'}
                    </span>
                    <h3 className="font-tamil-serif font-bold text-base text-[#5B1A18] truncate">
                      {song.title}
                    </h3>
                    <p className="text-xs text-[#6E4E3A] truncate mt-0.5">
                      {song.lyrics.split('\n')[0]}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#C6922C] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* God-wise Song Categories Index */}
      <section className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18]">
            கடவுள் வாரியான பாடல் வகைகள்
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="text-xs sm:text-sm font-semibold text-[#8C4A27] hover:text-[#5B1A18] inline-flex items-center gap-1"
          >
            <span>அனைத்து வகைகள்</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <TempleDivider />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="p-4 rounded-2xl bg-[#FDF9F0] border border-[#C6922C]/45 hover:border-[#5B1A18] hover:shadow-md transition-all text-left flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[#5B1A18] text-[#F8E7BD] font-bold text-sm flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-tamil-serif font-bold text-sm sm:text-base text-[#5B1A18] truncate">
                      {cat.name_ta}
                    </h3>
                    <p className="text-xs text-[#6E4E3A]">பாடல்கள் காண்க</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#C6922C] shrink-0" />
              </button>
          ))}
        </div>
      </section>

      {/* Recently Added Songs */}
      <section className="book-paper-surface rounded-3xl p-5 sm:p-7 border border-[#C6922C]/50">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18]">
            சமீபத்தில் சேர்க்கப்பட்ட பாடல்கள்
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('suggest')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#8C4A27] hover:text-[#5B1A18]"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>பாடலைப் பரிந்துரைக்க</span>
          </button>
        </div>

        <div className="divide-y divide-[#C6922C]/30">
          {recentSongs.map((song) => {
            const cat = categories.find((c) => c.id === song.category_id);
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => onOpenSong(song)}
                className="w-full py-3.5 px-2 hover:bg-[#F4EAD5]/60 rounded-xl transition-colors flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <div className="font-tamil-serif font-bold text-base text-[#5B1A18] truncate">
                    {song.title}
                  </div>
                  <div className="text-xs text-[#6E4E3A] mt-0.5">
                    {cat?.name_ta ?? 'பொதுவான பக்திப் பாடல்கள்'}
                    {song.author ? ` • ${song.author}` : ''}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#F4EAD5] text-[#5B1A18] text-xs font-semibold shrink-0">
                  படி
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
