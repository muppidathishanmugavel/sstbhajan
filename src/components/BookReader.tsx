import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  Maximize2,
  Minimize2,
  Printer,
  Search,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BookmarkItem, Category, Song } from '../types';
import { normalizeTamilText, paginateSongLyrics } from '../utils/tamil';
import { TempleDivider } from './BrandLogo';

interface BookReaderProps {
  song: Song;
  category?: Category;
  allSongsInContext: Song[];
  initialPageIndex?: number;
  initialFontSize?: number;
  isFavourite: boolean;
  bookmark?: BookmarkItem;
  onToggleFavourite: (songId: string) => void;
  onToggleBookmark: (songId: string, pageIndex: number) => void;
  onProgressChange: (song: Song, pageIndex: number, fontSize: number) => void;
  onSelectSong: (song: Song) => void;
  onReportError?: (song: Song) => void;
  onBack: () => void;
}

function highlightMatches(text: string, query: string): React.ReactNode {
  const clean = query.trim();
  if (!clean) return text;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === clean.toLowerCase() ? (
      <mark key={i} className="bg-[#F6D775] text-[#3A1E14] px-0.5 rounded">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export const BookReader: React.FC<BookReaderProps> = ({
  song,
  category,
  allSongsInContext,
  initialPageIndex = 0,
  initialFontSize = 18,
  isFavourite,
  bookmark,
  onToggleFavourite,
  onToggleBookmark,
  onProgressChange,
  onSelectSong,
  onReportError,
  onBack,
}) => {
  const [fontSize, setFontSize] = useState<number>(initialFontSize);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );
  const [currentPage, setCurrentPage] = useState<number>(initialPageIndex);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showInSongSearch, setShowInSongSearch] = useState<boolean>(false);
  const [inSongQuery, setInSongQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const readerRootRef = useRef<HTMLDivElement>(null);
  const pagesSourceRef = useRef<HTMLDivElement>(null);
  const flipHostRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const currentPageRef = useRef<number>(initialPageIndex);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setCurrentPage(initialPageIndex);
    currentPageRef.current = initialPageIndex;
    setInSongQuery('');
  }, [song.id, initialPageIndex]);

  // Paginate lyrics dynamically when fontSize or screen size changes
  const lyricPages = useMemo(
    () => paginateSongLyrics(song.lyrics, fontSize, isMobile),
    [song.lyrics, fontSize, isMobile]
  );

  // Build book pages: Title Page + Lyric Pages (+ closing page if desktop spread is odd)
  const bookPages = useMemo(() => {
    const pages: Array<
      | { kind: 'title' }
      | { kind: 'lyrics'; text: string; lyricIndex: number }
      | { kind: 'closing' }
    > = [{ kind: 'title' }];

    lyricPages.forEach((text, idx) => {
      pages.push({ kind: 'lyrics', text, lyricIndex: idx });
    });

    if (!isMobile && pages.length % 2 !== 0) {
      pages.push({ kind: 'closing' });
    }
    return pages;
  }, [lyricPages, isMobile]);

  const totalPages = bookPages.length;

  // Mount PageFlip into an isolated DOM host cloned from React's hidden template container.
  // This guarantees PageFlip's DOM reparenting never collides with React's reconciliation.
  useEffect(() => {
    const sourceEl = pagesSourceRef.current;
    const hostEl = flipHostRef.current;
    if (!sourceEl || !hostEl) return;

    if (pageFlipRef.current) {
      try {
        pageFlipRef.current.destroy();
      } catch {
        // Ignore cleanup errors
      }
      pageFlipRef.current = null;
    }
    hostEl.innerHTML = '';

    const templateNodes = sourceEl.querySelectorAll<HTMLElement>('.bhajan-flip-page');
    if (templateNodes.length === 0) return;

    const stageEl = document.createElement('div');
    stageEl.className = 'mx-auto';
    templateNodes.forEach((node) => {
      stageEl.appendChild(node.cloneNode(true));
    });
    hostEl.appendChild(stageEl);

    const targetPage = Math.max(0, Math.min(currentPageRef.current, templateNodes.length - 1));
    const singleWidth = isMobile ? Math.min(420, Math.max(290, window.innerWidth - 36)) : 460;
    const singleHeight = isMobile ? 520 : 580;

    let flipInstance: PageFlip | null = null;
    const timer = window.setTimeout(() => {
      if (!hostEl.contains(stageEl)) return;
      try {
        flipInstance = new PageFlip(stageEl, {
          width: singleWidth,
          height: singleHeight,
          size: 'stretch',
          minWidth: 280,
          maxWidth: 540,
          minHeight: 440,
          maxHeight: 680,
          maxShadowOpacity: 0.35,
          showCover: false,
          usePortrait: isMobile,
          mobileScrollSupport: true,
          drawShadow: true,
          flippingTime: 600,
          startPage: targetPage,
        });

        flipInstance.loadFromHTML(stageEl.querySelectorAll<HTMLElement>('.bhajan-flip-page'));

        flipInstance.on('flip', (evt: { data: number }) => {
          const nextIdx = typeof evt.data === 'number' ? evt.data : 0;
          setCurrentPage(nextIdx);
          onProgressChange(song, nextIdx, fontSize);
        });

        pageFlipRef.current = flipInstance;
      } catch {
        // Ignore if unmounted
      }
    }, 25);

    return () => {
      window.clearTimeout(timer);
      if (flipInstance) {
        try {
          flipInstance.destroy();
        } catch {
          // Ignore
        }
      }
      if (pageFlipRef.current === flipInstance) {
        pageFlipRef.current = null;
      }
      hostEl.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id, lyricPages.length, isMobile, fontSize, inSongQuery]);

  // Persist progress when opening a song or changing font size
  useEffect(() => {
    onProgressChange(song, currentPageRef.current, fontSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id, fontSize]);

  const isAtStart = currentPage <= 0;
  const isAtEnd = isMobile
    ? currentPage >= totalPages - 1
    : currentPage >= Math.max(0, totalPages - 2);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && !isAtEnd) {
        handleNextPage();
      } else if (e.key === 'ArrowLeft' && !isAtStart) {
        handlePrevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handlePrevPage = () => {
    if (isAtStart) return;
    if (pageFlipRef.current) {
      pageFlipRef.current.flipPrev();
    } else {
      setCurrentPage((p) => Math.max(0, p - 1));
    }
  };

  const handleNextPage = () => {
    if (isAtEnd) return;
    if (pageFlipRef.current) {
      pageFlipRef.current.flipNext();
    } else {
      setCurrentPage((p) => Math.min(totalPages - 1, p + 1));
    }
  };

  const jumpToPage = (pageIndex: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, pageIndex));
    setCurrentPage(clamped);
    if (pageFlipRef.current) {
      try {
        pageFlipRef.current.turnToPage(clamped);
      } catch {
        // Ignore
      }
    }
  };

  const handleToggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await readerRootRef.current?.requestFullscreen();
      } catch {
        // Fallback to CSS overlay fullscreen
      }
      setIsFullscreen(true);
    } else {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleCopyLyrics = async () => {
    const fullText = `${song.title}\n(${category?.name_ta ?? 'Sri Bhakti'})\n\n${song.lyrics}\n\n— Sri Bhakti – தமிழ் பக்திப் பாடல்கள்`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const handleWhatsAppShare = () => {
    const shareText = `*${song.title}*\n_${category?.name_ta ?? 'தமிழ் பக்திப் பாடல்'}_\n\n${song.lyrics}\n\n📖 Sri Bhakti – தமிழ் பக்திப் பாடல்கள்`;
    const url = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePrint = () => {
    window.print();
  };

  // Search within song matching pages
  const matchingPageIndices = useMemo(() => {
    const norm = normalizeTamilText(inSongQuery);
    if (!norm) return [];
    const matches: number[] = [];
    bookPages.forEach((p, idx) => {
      if (p.kind === 'lyrics' && normalizeTamilText(p.text).includes(norm)) {
        matches.push(idx);
      } else if (p.kind === 'title' && normalizeTamilText(song.title).includes(norm)) {
        matches.push(idx);
      }
    });
    return matches;
  }, [inSongQuery, bookPages, song.title]);

  const currentIndexInBook = allSongsInContext.findIndex((s) => s.id === song.id);
  const prevSong = currentIndexInBook > 0 ? allSongsInContext[currentIndexInBook - 1] : null;
  const nextSong =
    currentIndexInBook >= 0 && currentIndexInBook < allSongsInContext.length - 1
      ? allSongsInContext[currentIndexInBook + 1]
      : null;

  const isBookmarkedHere = bookmark?.song_id === song.id;

  const pageLabel = isMobile
    ? `பக்கம் ${currentPage + 1} / ${totalPages}`
    : totalPages > 1
    ? `பக்கங்கள் ${currentPage + 1}–${Math.min(totalPages, currentPage + 2)} / ${totalPages}`
    : `பக்கம் 1 / 1`;

  return (
    <div
      ref={readerRootRef}
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F4EAD5] overflow-y-auto p-3 sm:p-6'
          : 'max-w-6xl mx-auto px-2 sm:px-6 py-4'
      }`}
    >
      {/* Top Reader Action Toolbar */}
      <div className="no-print bg-[#FDF9F0] border-2 border-[#C6922C]/60 rounded-2xl p-3 sm:p-4 mb-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (isFullscreen) handleToggleFullscreen();
                onBack();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4EAD5] hover:bg-[#EAD8B1] text-[#5B1A18] font-medium text-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>பின்செல்க</span>
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#8C4A27] truncate">
                {category?.name_ta ?? 'தமிழ் பக்திப் பாடல்'}
              </div>
              <h1 className="font-tamil-serif text-base sm:text-lg font-bold text-[#5B1A18] truncate">
                {song.title}
              </h1>
            </div>
          </div>

          {/* Reading & Sharing Controls */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Font size - / + */}
            <div className="inline-flex items-center rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] p-0.5">
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(14, f - 2))}
                className="p-2 rounded-lg hover:bg-[#EFE2C6] text-[#5B1A18]"
                title="எழுத்து அளவைக் குறைக்க"
                aria-label="எழுத்து அளவைக் குறைக்க"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold text-[#5B1A18]">அ {fontSize}</span>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                className="p-2 rounded-lg hover:bg-[#EFE2C6] text-[#5B1A18]"
                title="எழுத்து அளவை அதிகரிக்க"
                aria-label="எழுத்து அளவை அதிகரிக்க"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowInSongSearch((v) => !v)}
              className={`p-2 rounded-xl border text-sm inline-flex items-center gap-1.5 ${
                showInSongSearch
                  ? 'bg-[#5B1A18] text-[#F8E7BD] border-[#5B1A18]'
                  : 'bg-[#FBF6EC] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#EFE2C6]'
              }`}
              title="பாடலுக்குள் தேடு"
            >
              <Search className="w-4 h-4" />
              <span className="hidden md:inline text-xs font-medium">உள்ளே தேடு</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(song.id, currentPage)}
              className={`p-2 rounded-xl border inline-flex items-center gap-1.5 ${
                isBookmarkedHere
                  ? 'bg-[#C6922C] text-white border-[#A6781E]'
                  : 'bg-[#FBF6EC] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#EFE2C6]'
              }`}
              title="புத்தகக்குறி சேர்க்க / நீக்க"
            >
              <Bookmark className={`w-4 h-4 ${isBookmarkedHere ? 'fill-current' : ''}`} />
              <span className="hidden md:inline text-xs font-medium">புத்தகக்குறி</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavourite(song.id)}
              className={`p-2 rounded-xl border inline-flex items-center gap-1.5 ${
                isFavourite
                  ? 'bg-[#8B1E24] text-white border-[#6E1419]'
                  : 'bg-[#FBF6EC] text-[#5B1A18] border-[#C6922C]/50 hover:bg-[#EFE2C6]'
              }`}
              title="பிடித்தவை"
            >
              <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
              <span className="hidden md:inline text-xs font-medium">பிடித்தவை</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLyrics}
              className="p-2 rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] hover:bg-[#EFE2C6] text-[#5B1A18] inline-flex items-center gap-1.5"
              title="வரிகளை நகலெடுக்க"
            >
              {copied ? <Check className="w-4 h-4 text-green-700" /> : <Copy className="w-4 h-4" />}
              <span className="hidden lg:inline text-xs font-medium">
                {copied ? 'நகலெடுக்கப்பட்டது' : 'நகலெடு'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="p-2 rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] hover:bg-[#E7F4E8] text-[#1E6B38] inline-flex items-center gap-1.5"
              title="வாட்ஸ்அப்பில் பகிர"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden lg:inline text-xs font-medium">வாட்ஸ்அப்</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="p-2 rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] hover:bg-[#EFE2C6] text-[#5B1A18]"
              title="அச்சிட"
              aria-label="பாடலை அச்சிட"
            >
              <Printer className="w-4 h-4" />
            </button>

            {onReportError && (
              <button
                type="button"
                onClick={() => {
                  if (isFullscreen) handleToggleFullscreen();
                  onReportError(song);
                }}
                className="p-2 rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] hover:bg-[#FFF6DC] text-[#8C4A27] inline-flex items-center gap-1.5"
                title="எழுத்துப் பிழை / திருத்தம் தெரிவிக்க"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="hidden lg:inline text-xs font-medium">பிழை திருத்த</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="p-2 rounded-xl border border-[#C6922C]/50 bg-[#FBF6EC] hover:bg-[#EFE2C6] text-[#5B1A18]"
              title={isFullscreen ? 'முழுத்திரை வெளியேறு' : 'முழுத்திரையில் படி'}
              aria-label="முழுத்திரை"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Search Within Song Bar */}
        {showInSongSearch && (
          <div className="mt-3 pt-3 border-t border-[#C6922C]/35 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={inSongQuery}
              onChange={(e) => setInSongQuery(e.target.value)}
              placeholder="இந்தப் பாடலில் தமிழ் சொல்லைத் தேடுங்கள்..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#C6922C]/60 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C6922C]"
            />
            {inSongQuery.trim() && (
              <span className="text-xs font-medium text-[#5B1A18]">
                {matchingPageIndices.length > 0
                  ? `${matchingPageIndices.length} பக்கத்தில் கண்டறியப்பட்டது`
                  : 'பொருத்தம் இல்லை'}
              </span>
            )}
            {matchingPageIndices.map((idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => jumpToPage(idx)}
                className="px-2.5 py-1 rounded-lg bg-[#C6922C] text-white text-xs font-semibold hover:bg-[#A6781E]"
              >
                பக்கம் {idx + 1}
              </button>
            ))}
            {inSongQuery && (
              <button
                type="button"
                onClick={() => setInSongQuery('')}
                className="p-1.5 rounded-lg text-[#6E4E3A] hover:bg-[#EFE2C6]"
                aria-label="தேடலை அழி"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Hidden React-owned page templates (cloned cleanly for PageFlip) */}
      <div ref={pagesSourceRef} className="hidden" aria-hidden="true">
        {bookPages.map((page, index) => {
          if (page.kind === 'title') {
            return (
              <div
                key={`title-${index}`}
                className="bhajan-flip-page book-page-sheet h-full w-full overflow-hidden"
              >
                <div className="h-full w-full p-5 sm:p-8 flex flex-col justify-between text-center overflow-hidden">
                  <div className="text-xs tracking-widest uppercase text-[#8C4A27] font-semibold shrink-0">
                    Sri Bhakti • தமிழ் பக்திப் பாடல்கள்
                  </div>

                  <div className="my-auto py-4 px-3 book-gold-frame rounded-xl bg-[#FDF9F0]/90 overflow-y-auto min-h-0">
                    <div className="inline-block px-3 py-1 rounded-full bg-[#5B1A18] text-[#F8E7BD] text-xs font-semibold mb-3">
                      {category?.name_ta ?? 'பக்திப் பாடல்'}
                    </div>
                    <h2 className="font-tamil-serif text-xl sm:text-2xl font-bold text-[#5B1A18] leading-snug mb-3">
                      {highlightMatches(song.title, inSongQuery)}
                    </h2>
                    <TempleDivider />
                    {song.author && (
                      <p className="text-sm font-medium text-[#6E4E3A] mb-2">
                        ஆசிரியர்: <span className="text-[#3A1E14]">{song.author}</span>
                      </p>
                    )}
                    {song.notes && (
                      <p className="text-xs sm:text-sm text-[#7A4B2A] leading-relaxed mt-2">
                        {song.notes}
                      </p>
                    )}
                    <p className="text-xs text-[#8C4A27] mt-5">
                      பக்கத்தைப் புரட்ட வலது புறம் தட்டவும் அல்லது இழுக்கவும் →
                    </p>
                  </div>

                  <div className="text-xs font-semibold text-[#8C4A27] shrink-0 pt-2">
                    பக்கம் {index + 1} / {totalPages}
                  </div>
                </div>
              </div>
            );
          }

          if (page.kind === 'closing') {
            return (
              <div
                key={`closing-${index}`}
                className="bhajan-flip-page book-page-sheet h-full w-full overflow-hidden"
              >
                <div className="h-full w-full p-8 flex flex-col justify-between text-center overflow-hidden">
                  <div className="text-xs text-[#8C4A27] font-semibold shrink-0">Sri Bhakti</div>
                  <div className="my-auto space-y-4">
                    <TempleDivider />
                    <p className="font-tamil-serif text-xl font-bold text-[#5B1A18]">
                      சுபம் – திருச்சிற்றம்பலம்
                    </p>
                    <p className="text-sm text-[#6E4E3A]">
                      Sri Bhakti – தமிழ் பக்திப் பாடல்கள்
                    </p>
                    <TempleDivider />
                  </div>
                  <div className="text-xs font-semibold text-[#8C4A27] shrink-0">
                    பக்கம் {index + 1} / {totalPages}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div
              key={`lyric-${index}`}
              className="bhajan-flip-page book-page-sheet h-full w-full overflow-hidden"
            >
              <div className="h-full w-full p-4 sm:p-7 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between text-[11px] sm:text-xs text-[#8C4A27] border-b border-[#C6922C]/35 pb-2 mb-2 shrink-0">
                  <span className="font-semibold truncate max-w-[62%]">{song.title}</span>
                  <span className="truncate max-w-[35%]">{category?.name_ta}</span>
                </div>

                <div
                  className="flex-1 min-h-0 overflow-y-auto pr-1 font-tamil-serif text-[#2E160E] whitespace-pre-line leading-[1.8]"
                  style={{ fontSize: `${fontSize}px` }}
                >
                  {highlightMatches(page.text, inSongQuery)}
                </div>

                <div className="pt-2 mt-2 border-t border-[#C6922C]/35 flex items-center justify-between text-xs font-semibold text-[#8C4A27] shrink-0">
                  <span>Sri Bhakti</span>
                  <span>
                    பக்கம் {index + 1} / {totalPages}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Realistic Book Stage (Isolated PageFlip Host) */}
      <div className="no-print relative flex flex-col items-center justify-center">
        <div className="w-full max-w-[980px] overflow-hidden rounded-2xl p-2 sm:p-5 bg-gradient-to-b from-[#6B3B25] via-[#512817] to-[#3B1A0E] shadow-[0_18px_40px_rgba(45,20,10,0.35)] border-2 border-[#C6922C]/70">
          <div ref={flipHostRef} className="mx-auto w-full" />
        </div>

        {/* Page Turn Controls + Song-to-Song Navigation */}
        <div className="mt-4 w-full max-w-[980px] flex flex-wrap items-center justify-between gap-3 bg-[#FDF9F0] border border-[#C6922C]/60 rounded-2xl px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrevPage}
              disabled={isAtStart}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] disabled:opacity-40 hover:bg-[#461311] text-sm font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>முந்தைய பக்கம்</span>
            </button>
            <span className="px-3 py-1.5 rounded-lg bg-[#F4EAD5] text-[#5B1A18] text-xs sm:text-sm font-bold">
              {pageLabel}
            </span>
            <button
              type="button"
              onClick={handleNextPage}
              disabled={isAtEnd}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#5B1A18] text-[#F8E7BD] disabled:opacity-40 hover:bg-[#461311] text-sm font-semibold"
            >
              <span>அடுத்த பக்கம்</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {prevSong && (
              <button
                type="button"
                onClick={() => onSelectSong(prevSong)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#C6922C]/60 bg-[#FBF6EC] hover:bg-[#EFE2C6] text-[#5B1A18] text-xs sm:text-sm font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>முந்தைய பாடல்</span>
              </button>
            )}
            {nextSong && (
              <button
                type="button"
                onClick={() => onSelectSong(nextSong)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#C6922C]/60 bg-[#FBF6EC] hover:bg-[#EFE2C6] text-[#5B1A18] text-xs sm:text-sm font-medium"
              >
                <span>அடுத்த பாடல்</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Print-only formatted full song */}
      <div className="hidden print-only-song font-tamil-serif">
        <div className="text-center mb-6">
          <div className="text-sm font-bold tracking-wider">Sri Bhakti – தமிழ் பக்திப் பாடல்கள்</div>
          <div className="text-xs mt-1">{category?.name_ta}</div>
          <h1 className="text-2xl font-bold mt-3">{song.title}</h1>
          {song.author && <div className="text-sm mt-1">ஆசிரியர்: {song.author}</div>}
        </div>
        <div className="whitespace-pre-line text-lg leading-[2]">{song.lyrics}</div>
        <div className="mt-8 pt-4 border-t text-center text-xs">
          Sri Bhakti • தமிழ் பக்திப் பாடல்கள் டிஜிட்டல் புத்தகம்
        </div>
      </div>
    </div>
  );
};
