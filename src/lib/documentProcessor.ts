import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedDocumentResult {
  suggestedTitle: string;
  lyrics: string;
  pageCount: number;
  usedOcr: boolean;
  warning?: string;
}

function deriveTitleFromText(text: string, fallbackFileName: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length > 0 && lines[0].length <= 90) {
    return lines[0];
  }
  return fallbackFileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

function countTamilCharacters(text: string): number {
  const matches = text.match(/[\u0B80-\u0BFF]/g);
  return matches ? matches.length : 0;
}

/**
 * Run Tesseract.js Tamil OCR on a Canvas or File/Blob.
 */
export async function runTamilOcr(
  source: HTMLCanvasElement | Blob | File,
  onProgress?: (pct: number, statusLabel: string) => void
): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  onProgress?.(5, 'தமிழ் OCR இயந்திரம் தயாராகிறது...');
  const worker = await createWorker('tam+eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.round(15 + m.progress * 85), 'பக்கத்தில் உள்ள தமிழ் எழுத்துக்கள் படிக்கப்படுகின்றன...');
      }
    },
  });

  try {
    const result = await worker.recognize(source);
    return result.data.text.normalize('NFC').trim();
  } finally {
    await worker.terminate();
  }
}

/**
 * Extract Tamil text from a PDF using PDF.js, with automatic or forced Tesseract Tamil OCR fallback for scanned PDFs.
 */
export async function extractPdfSongContent(
  file: File,
  options: { forceOcr?: boolean; onProgress?: (pct: number, statusLabel: string) => void } = {}
): Promise<ExtractedDocumentResult> {
  const { forceOcr = false, onProgress } = options;
  onProgress?.(5, 'PDF கோப்பு திறக்கப்படுகிறது...');
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pageCount = pdf.numPages;

  let extractedPages: string[] = [];

  if (!forceOcr) {
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine && item.str && !currentLine.endsWith(' ') ? ' ' : '') + item.str;
        }
        if (y !== null) lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      extractedPages.push(lines.join('\n'));
      onProgress?.(Math.round((pageNum / pageCount) * 40), `பக்கம் ${pageNum}/${pageCount} உரை எடுக்கப்படுகிறது...`);
    }
  }

  const combinedDirectText = extractedPages.join('\n\n').normalize('NFC').trim();
  const tamilCount = countTamilCharacters(combinedDirectText);
  const needsOcr = forceOcr || combinedDirectText.length < 25 || (tamilCount < 10 && combinedDirectText.length > 0);

  if (needsOcr) {
    const ocrTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        await page.render({ canvasContext: ctx, viewport }).promise;
        const pageText = await runTamilOcr(canvas, (pct, label) => {
          const overall = Math.round(((pageNum - 1 + pct / 100) / pageCount) * 100);
          onProgress?.(overall, `பக்கம் ${pageNum}/${pageCount}: ${label}`);
        });
        if (pageText) ocrTexts.push(pageText);
      }
    }
    const ocrCombined = ocrTexts.join('\n\n').trim();
    const finalText = ocrCombined || combinedDirectText;
    return {
      suggestedTitle: deriveTitleFromText(finalText, file.name),
      lyrics: finalText,
      pageCount,
      usedOcr: true,
      warning:
        !ocrCombined && combinedDirectText
          ? 'PDF எழுத்து குறியீடு பழையதாக இருக்கலாம்; தயவுசெய்து தமிழ் வரிகளைச் சரிபார்த்துத் திருத்தவும்.'
          : 'ஸ்கேன் செய்யப்பட்ட PDF-லிருந்து OCR மூலம் உரை எடுக்கப்பட்டது; வெளியிடும் முன் சரிபார்க்கவும்.',
    };
  }

  return {
    suggestedTitle: deriveTitleFromText(combinedDirectText, file.name),
    lyrics: combinedDirectText,
    pageCount,
    usedOcr: false,
  };
}

/**
 * Extract text from public upload formats: PDF, TXT, DOCX, or Image (JPG/PNG).
 */
export async function extractUploadedSongFile(
  file: File,
  onProgress?: (pct: number, label: string) => void
): Promise<ExtractedDocumentResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    return extractPdfSongContent(file, { onProgress });
  }

  if (lower.endsWith('.txt') || file.type === 'text/plain') {
    const text = (await file.text()).normalize('NFC').trim();
    return {
      suggestedTitle: deriveTitleFromText(text, file.name),
      lyrics: text,
      pageCount: 1,
      usedOcr: false,
    };
  }

  if (
    lower.endsWith('.docx') ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    onProgress?.(20, 'DOCX ஆவணம் படிக்கப்படுகிறது...');
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    const text = res.value.normalize('NFC').trim();
    return {
      suggestedTitle: deriveTitleFromText(text, file.name),
      lyrics: text,
      pageCount: 1,
      usedOcr: false,
    };
  }

  if (file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(lower)) {
    const text = await runTamilOcr(file, onProgress);
    return {
      suggestedTitle: deriveTitleFromText(text, file.name),
      lyrics: text,
      pageCount: 1,
      usedOcr: true,
      warning: 'படத்திலிருந்து OCR மூலம் எடுக்கப்பட்ட வரிகளைத் தேவைப்பட்டால் திருத்தவும்.',
    };
  }

  throw new Error('ஆதரிக்கப்படாத கோப்பு வடிவம். PDF, TXT, DOCX, JPG அல்லது PNG கோப்பைப் பதிவேற்றவும்.');
}
