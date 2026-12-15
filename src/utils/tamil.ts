import type { Song } from '../types';

/**
 * Normalize Tamil text for search and duplicate checks.
 */
export function normalizeTamilText(input: string): string {
  return input
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[.,!?;:"'()[\]{}\-–—/\\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Check if a candidate title or lyrics closely duplicates an existing song.
 */
export function findDuplicateSong(
  title: string,
  lyrics: string,
  existingSongs: Song[],
  ignoreSongId?: string
): Song | null {
  const normTitle = normalizeTamilText(title);
  const normLyricsSnippet = normalizeTamilText(lyrics).slice(0, 140);

  for (const song of existingSongs) {
    if (ignoreSongId && song.id === ignoreSongId) continue;
    const existingTitle = normalizeTamilText(song.title);
    if (normTitle && existingTitle === normTitle) {
      return song;
    }
    if (normLyricsSnippet.length >= 40) {
      const existingSnippet = normalizeTamilText(song.lyrics).slice(0, 140);
      if (existingSnippet === normLyricsSnippet) {
        return song;
      }
    }
  }
  return null;
}

/**
 * Split lyrics into balanced book pages respecting verse breaks and font size.
 */
export function paginateSongLyrics(
  lyrics: string,
  fontSize: number,
  isMobile: boolean
): string[] {
  const clean = lyrics.replace(/\r\n/g, '\n').trim();
  if (!clean) return [''];

  // Account for visual line wrapping on mobile & larger font sizes
  const clampedFont = Math.max(14, Math.min(28, fontSize));
  const contentWidthPx = isMobile ? 250 : 340;
  const approxCharWidthPx = clampedFont * 0.62;
  const charsPerVisualLine = Math.max(12, Math.floor(contentWidthPx / approxCharWidthPx));
  const availableHeightPx = isMobile ? 355 : 410;
  const lineHeightPx = clampedFont * 1.8;
  const maxVisualLinesPerPage = Math.max(5, Math.floor(availableHeightPx / lineHeightPx));

  const countVisualLines = (lines: string[]): number =>
    lines.reduce((sum, l) => sum + Math.max(1, Math.ceil(l.trim().length / charsPerVisualLine)), 0);

  const paragraphs = clean.split(/\n\s*\n/);
  const pages: string[] = [];
  let currentChunks: string[] = [];
  let currentVisualLines = 0;

  const flushPage = () => {
    if (currentChunks.length > 0) {
      pages.push(currentChunks.join('\n\n'));
      currentChunks = [];
      currentVisualLines = 0;
    }
  };

  for (const para of paragraphs) {
    const lines = para.split('\n');
    const paraVisualLines = countVisualLines(lines);

    if (paraVisualLines > maxVisualLinesPerPage) {
      flushPage();
      let subLines: string[] = [];
      let subVisualLines = 0;
      for (const line of lines) {
        const lineVisual = Math.max(1, Math.ceil(line.trim().length / charsPerVisualLine));
        if (subLines.length > 0 && subVisualLines + lineVisual > maxVisualLinesPerPage) {
          pages.push(subLines.join('\n'));
          subLines = [];
          subVisualLines = 0;
        }
        subLines.push(line);
        subVisualLines += lineVisual;
      }
      if (subLines.length > 0) {
        pages.push(subLines.join('\n'));
      }
      continue;
    }

    const gapLines = currentChunks.length > 0 ? 1 : 0;
    if (
      currentChunks.length > 0 &&
      currentVisualLines + gapLines + paraVisualLines > maxVisualLinesPerPage
    ) {
      flushPage();
    }

    currentChunks.push(para);
    currentVisualLines += (currentChunks.length > 1 ? 1 : 0) + paraVisualLines;
  }

  flushPage();
  return pages.length > 0 ? pages : [''];
}

export function formatTamilDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('ta-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString.slice(0, 10);
  }
}

export function slugifyCategory(text: string): string {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return ascii || `cat-${Date.now().toString(36)}`;
}
