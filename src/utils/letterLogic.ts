import type {
  ArtKey,
  CardScaleMetrics,
  Lang,
  LetterBlock,
  LetterData,
} from '../types/christmas';

export const LANG_STORAGE_KEY = 'ce:lang';
export const LETTER_STORAGE_PREFIX = 'christmas-envelope:letter:v4:';

const VALID_ART_KEYS: ReadonlySet<string> = new Set<ArtKey>([
  'wave',
  'kiss',
  'hug',
  'behind',
  'tree',
]);

export function isArtKey(value: string): value is ArtKey {
  return VALID_ART_KEYS.has(value);
}

/**
 * Splits a letter body into ordered paragraph and inline illustration blocks.
 * - Single newlines (`\n`) stay as line breaks within the same paragraph.
 * - Blank lines (`\n\n`) start a new paragraph.
 * - Supported `[img:*]` tags on their own lines become standalone image blocks;
 *   unknown `[img:...]` tags are ignored gracefully.
 */
export function parseLetterBody(body: string): LetterBlock[] {
  const normalized = String(body).replace(/\r\n?/g, '\n');
  const rawParagraphs = normalized.split(/\n[ \t]*\n+/);
  const blocks: LetterBlock[] = [];

  for (const rawParagraph of rawParagraphs) {
    const lines = rawParagraph
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;

    let currentLines: string[] = [];

    const flushParagraph = () => {
      if (currentLines.length > 0) {
        blocks.push({ type: 'paragraph', text: currentLines.join('\n') });
        currentLines = [];
      }
    };

    for (const line of lines) {
      const match = /^\[img:(\w+)\]$/.exec(line);
      if (match) {
        flushParagraph();
        if (isArtKey(match[1])) {
          blocks.push({ type: 'image', key: match[1] });
        }
        continue;
      }
      currentLines.push(line);
    }

    flushParagraph();
  }

  return blocks;
}

/**
 * Extracts the first non-image paragraph for the envelope preview peek.
 */
export function getFirstParagraphPreview(body: string): string {
  const firstParagraph = parseLetterBody(body).find(
    (block): block is Extract<LetterBlock, { type: 'paragraph' }> =>
      block.type === 'paragraph'
  );
  return firstParagraph ? firstParagraph.text.replace(/\n+/g, ' ') : '';
}

/**
 * Detects Russian vs Vietnamese script for proper font shaping and `lang` attribute.
 */
export function detectLetterLang(body: string): Lang {
  return /[\u0400-\u04FF]/.test(body) ? 'ru' : 'vi';
}

export interface SlotMetricsInput {
  slotLeft: number;
  slotTop: number;
  letterOffsetLeft: number;
  letterOffsetTop: number;
  letterWidth: number;
  letterHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  topClearance?: number;
  bottomClearance?: number;
}

/**
 * Computes zoom scale and translation offsets so the opened card centers cleanly
 * inside the viewport between the top header and floating bottom action bar.
 */
export function computeCardScaleMetrics(input: SlotMetricsInput): CardScaleMetrics {
  const {
    slotLeft,
    slotTop,
    letterOffsetLeft,
    letterOffsetTop,
    letterWidth,
    letterHeight,
    viewportWidth,
    viewportHeight,
    topClearance = 64,
    bottomClearance = 72,
  } = input;

  if (letterWidth <= 0 || letterHeight <= 0) {
    return { scale: 1.4, dx: 0, dy: 0 };
  }

  const verticalReserve = Math.min(topClearance + bottomClearance, viewportHeight * 0.45);
  const rawScale = Math.min(
    (viewportWidth * 0.92) / letterWidth,
    (viewportHeight - verticalReserve) / letterHeight,
    2.4
  );
  const scale = Math.max(0.5, rawScale);

  const originX = slotLeft + letterOffsetLeft + letterWidth / 2;
  const originY = slotTop + letterOffsetTop + letterHeight;

  const availableCenterY =
    topClearance + (viewportHeight - topClearance - bottomClearance) / 2;
  const dx = viewportWidth / 2 - originX;
  const dy = availableCenterY + (scale * letterHeight) / 2 - originY;

  return {
    scale: Number(scale.toFixed(3)),
    dx: Number(dx.toFixed(1)),
    dy: Number(dy.toFixed(1)),
  };
}

/**
 * Computes subtle 3D envelope tilt angles from pointer coordinates.
 */
export function computeEnvelopeTilt(
  clientX: number,
  clientY: number,
  viewportWidth: number,
  viewportHeight: number
): { rx: string; ry: string } {
  if (viewportWidth <= 0 || viewportHeight <= 0) {
    return { rx: '0.00deg', ry: '0.00deg' };
  }
  const ry = ((clientX / viewportWidth - 0.5) * 9).toFixed(2);
  const rx = (-(clientY / viewportHeight - 0.5) * 7).toFixed(2);
  return { rx: `${rx}deg`, ry: `${ry}deg` };
}

/**
 * Validates and normalizes a submitted compose form draft.
 * Returns null if required fields (`to`, `body`) are empty after trimming.
 */
export function normalizeLetterDraft(draft: LetterData): LetterData | null {
  const title = draft.title.trim();
  const to = draft.to.trim();
  const body = draft.body.trim();
  const from = draft.from.trim();
  if (!to || !body) {
    return null;
  }
  return { title, to, body, from };
}

export function getLetterStorageKey(lang: Lang): string {
  return `${LETTER_STORAGE_PREFIX}${lang}`;
}

export function parseStoredLetter(
  rawJson: string | null,
  fallback: LetterData
): LetterData {
  if (!rawJson || rawJson.length > 30_000) return fallback;
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      'to' in parsed &&
      'body' in parsed &&
      typeof (parsed as { to: unknown }).to === 'string' &&
      typeof (parsed as { body: unknown }).body === 'string'
    ) {
      const record = parsed as {
        title?: unknown;
        to: string;
        body: string;
        from?: unknown;
      };
      if (
        !record.to.trim() ||
        !record.body.trim() ||
        record.to.length > 200 ||
        record.body.length > 20_000
      ) {
        return fallback;
      }
      const title =
        typeof record.title === 'string' && record.title.length <= 200
          ? record.title
          : '';
      const from =
        typeof record.from === 'string' && record.from.length <= 300
          ? record.from
          : '';
      return {
        title,
        to: record.to,
        body: record.body,
        from,
      };
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function parseStoredLang(raw: string | null): Lang {
  return raw === 'vi' ? 'vi' : 'ru';
}

export function tryPersistLetter(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  lang: Lang,
  letter: LetterData
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(getLetterStorageKey(lang), JSON.stringify(letter));
    return true;
  } catch {
    return false;
  }
}

export function tryPersistLang(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  lang: Lang
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(LANG_STORAGE_KEY, lang);
    return true;
  } catch {
    return false;
  }
}

export interface ScrollEdgeState {
  hasOverflow: boolean;
  canScrollUp: boolean;
  canScrollDown: boolean;
}

/**
 * Computes whether a scrollable letter container overflows and which scroll
 * edge fades should be active based on current scroll position.
 */
export function getScrollEdgeState(
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number
): ScrollEdgeState {
  const hasOverflow = scrollHeight > clientHeight + 1;
  if (!hasOverflow) {
    return {
      hasOverflow: false,
      canScrollUp: false,
      canScrollDown: false,
    };
  }
  return {
    hasOverflow: true,
    canScrollUp: scrollTop > 8,
    canScrollDown: scrollTop + clientHeight < scrollHeight - 6,
  };
}

/**
 * Splits text across explicit newlines and wraps each paragraph cleanly to fit
 * within `maxWidth` using the provided text-width measurement callback.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (text: string) => number
): string[] {
  const normalized = String(text ?? '').trim();
  if (!normalized || maxWidth <= 0) return [];

  const result: string[] = [];
  const rawParagraphs = normalized.split(/\n/);

  for (const rawParagraph of rawParagraphs) {
    const trimmed = rawParagraph.trim();
    if (!trimmed) continue;

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureWidth(candidate) <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        result.push(currentLine);
        currentLine = '';
      }

      if (measureWidth(word) > maxWidth) {
        let chunk = '';
        for (const char of Array.from(word)) {
          const nextChunk = chunk + char;
          if (chunk && measureWidth(nextChunk) > maxWidth) {
            result.push(chunk);
            chunk = char;
          } else {
            chunk = nextChunk;
          }
        }
        currentLine = chunk;
      } else {
        currentLine = word;
      }
    }

    if (currentLine) {
      result.push(currentLine);
    }
  }

  return result;
}

export interface ExportTypography {
  effectiveLang: Lang;
  titleFont: string;
  toFont: string;
  bodyFont: string;
  fromFont: string;
}

export interface ExportImageLayoutMetrics {
  width: number;
  height: number;
  scale: number;
}

export function computeSafeExportCanvasSize(
  targetWidth: number,
  targetHeight: number,
  maxPixels = 15_500_000
): ExportImageLayoutMetrics {
  const area = targetWidth * targetHeight;
  if (area <= maxPixels) {
    return { width: targetWidth, height: targetHeight, scale: 1 };
  }
  const scale = Math.sqrt(maxPixels / area);
  return {
    width: Math.max(1, Math.floor(targetWidth * scale)),
    height: Math.max(1, Math.floor(targetHeight * scale)),
    scale,
  };
}

export function getExportTypography(
  lang: Lang,
  letterBody: string
): ExportTypography {
  const effectiveLang = detectLetterLang(letterBody) || lang;
  if (effectiveLang === 'vi') {
    return {
      effectiveLang,
      titleFont: 'italic 600 48px "Cormorant Garamond", Georgia, serif',
      toFont: '600 28px "Cormorant Garamond", Georgia, serif',
      bodyFont: '500 26px "Cormorant Garamond", Georgia, serif',
      fromFont: 'italic 600 32px "Cormorant Garamond", Georgia, serif',
    };
  }
  return {
    effectiveLang,
    titleFont: '400 50px "Marck Script", "Dancing Script", Georgia, serif',
    toFont: '400 30px "Patrick Hand", "Caveat", "Segoe UI", sans-serif',
    bodyFont: '400 27px "Patrick Hand", "Caveat", "Segoe UI", sans-serif',
    fromFont: '400 34px "Marck Script", "Dancing Script", Georgia, serif',
  };
}

