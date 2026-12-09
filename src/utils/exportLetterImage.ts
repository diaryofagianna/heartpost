import { ART_ASSETS, SCENE_IMAGES } from '../data/christmasContent';
import type { ArtKey, Lang, LetterData } from '../types/christmas';
import {
  computeSafeExportCanvasSize,
  getExportTypography,
  parseLetterBody,
  wrapTextLines,
} from './letterLogic';

const CANVAS_WIDTH = 1160;
const OUTER_MARGIN = 28;
const LACE_PADDING = 44;
const DASH_INSET = 18;
const TEXT_PADDING_X = 86;

const PAPER_BG = '#fff8e8';
const TABLE_BG = '#FAF0DC';
const LACE_BG = '#fbf0d9';
const INK_COLOR = '#2a2321';
const BROWN_DASH_COLOR = '#8a5a3c';
const TITLE_COLOR = '#d8473d';
const FROM_COLOR = '#c5392f';

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function loadImageAsset(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // Already loaded via onload
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function ensureExportFontsReady(
  fonts: { titleFont: string; toFont: string; bodyFont: string; fromFont: string },
  letter: LetterData
) {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await document.fonts.ready;
    const uniqueSample = Array.from(
      new Set(
        `${letter.title || 'Merry Christmas'}${letter.to}${letter.body}${letter.from || '♡'}`
      )
    ).join('');
    await Promise.allSettled([
      document.fonts.load(fonts.titleFont, uniqueSample),
      document.fonts.load(fonts.toFont, uniqueSample),
      document.fonts.load(fonts.bodyFont, uniqueSample),
      document.fonts.load(fonts.fromFont, uniqueSample),
    ]);
  } catch {
    // Continue with available fonts if font loading is restricted
  }
}

export async function renderLetterPngBlob(
  letter: LetterData,
  lang: Lang
): Promise<Blob> {
  const blocks = parseLetterBody(letter.body);
  const typography = getExportTypography(lang, letter.body);

  await ensureExportFontsReady(typography, letter);

  const neededArtKeys = new Set<ArtKey>();
  for (const block of blocks) {
    if (block.type === 'image') {
      neededArtKeys.add(block.key);
    }
  }

  const [bowImg, ...artEntries] = await Promise.all([
    loadImageAsset(SCENE_IMAGES.bow),
    ...Array.from(neededArtKeys).map(async (key) => {
      const img = await loadImageAsset(ART_ASSETS[key].src);
      return [key, img] as const;
    }),
  ]);
  const artMap = new Map<ArtKey, HTMLImageElement | null>(artEntries);

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Could not initialize canvas 2D context.');
  }

  const cardWidth = CANVAS_WIDTH - OUTER_MARGIN * 2;
  const paperX = OUTER_MARGIN + LACE_PADDING;
  const paperWidth = cardWidth - LACE_PADDING * 2;
  const textX = paperX + TEXT_PADDING_X;
  const contentWidth = paperWidth - TEXT_PADDING_X * 2;

  const isVi = typography.effectiveLang === 'vi';
  const titleLineHeight = isVi ? 58 : 60;
  const toLineHeight = isVi ? 40 : 40;
  const bodyLineHeight = isVi ? 40 : 39;
  const fromLineHeight = isVi ? 44 : 44;

  const displayTitle = letter.title.trim() || 'Merry Christmas';
  measureCtx.font = typography.titleFont;
  const titleLines = wrapTextLines(displayTitle, contentWidth, (s) =>
    measureCtx.measureText(s).width
  );

  measureCtx.font = typography.toFont;
  const toLines = wrapTextLines(letter.to, contentWidth, (s) =>
    measureCtx.measureText(s).width
  );

  measureCtx.font = typography.bodyFont;
  type MeasuredBlock =
    | { type: 'paragraph'; lines: string[] }
    | {
        type: 'image';
        key: ArtKey;
        img: HTMLImageElement | null;
        drawW: number;
        drawH: number;
      };

  const measuredBlocks: MeasuredBlock[] = blocks.map((block) => {
    if (block.type === 'image') {
      const asset = ART_ASSETS[block.key];
      const img = artMap.get(block.key) ?? null;
      const naturalW = img?.naturalWidth || asset.w;
      const naturalH = img?.naturalHeight || asset.h;
      const maxArtW = 340;
      const maxArtH = 330;
      const ratio = Math.min(maxArtW / naturalW, maxArtH / naturalH, 1);
      return {
        type: 'image',
        key: block.key,
        img,
        drawW: Math.round(naturalW * ratio),
        drawH: Math.round(naturalH * ratio),
      };
    }

    return {
      type: 'paragraph',
      lines: wrapTextLines(block.text, contentWidth, (s) =>
        measureCtx.measureText(s).width
      ),
    };
  });

  measureCtx.font = typography.fromFont;
  const fromLines = letter.from.trim()
    ? wrapTextLines(letter.from, contentWidth, (s) =>
        measureCtx.measureText(s).width
      )
    : [];

  const bowTopWidth = 86;
  const bowTopHeight = bowImg
    ? Math.round((bowTopWidth * (bowImg.naturalHeight || 177)) / (bowImg.naturalWidth || 260))
    : 58;

  const paperTop = OUTER_MARGIN + LACE_PADDING;
  let y = paperTop + 68;

  if (bowImg) {
    y += bowTopHeight + 18;
  }

  y += titleLines.length * titleLineHeight + 28;
  y += toLines.length * toLineHeight + 20;

  for (let i = 0; i < measuredBlocks.length; i += 1) {
    const block = measuredBlocks[i];
    if (block.type === 'image') {
      y += 14 + block.drawH + 28;
    } else if (block.lines.length > 0) {
      y += block.lines.length * bodyLineHeight + 22;
    }
  }

  if (fromLines.length > 0) {
    y += 16 + fromLines.length * fromLineHeight;
  }

  const footerTop = y + 36;
  const paperHeight = footerTop + 64 - paperTop;
  const cardHeight = paperHeight + LACE_PADDING * 2;
  const totalHeight = cardHeight + OUTER_MARGIN * 2;

  const safeSize = computeSafeExportCanvasSize(CANVAS_WIDTH, totalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = safeSize.width;
  canvas.height = safeSize.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not create canvas 2D drawing context.');
  }

  if (safeSize.scale !== 1) {
    ctx.scale(safeSize.scale, safeSize.scale);
  }

  // Outer warm cream backdrop
  ctx.fillStyle = TABLE_BG;
  ctx.fillRect(0, 0, CANVAS_WIDTH, totalHeight);

  // Outer lace mat card with shadow & dark ink outline
  ctx.save();
  ctx.shadowColor = 'rgba(120, 70, 40, 0.16)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  traceRoundedRect(ctx, OUTER_MARGIN, OUTER_MARGIN, cardWidth, cardHeight, 24);
  ctx.fillStyle = LACE_BG;
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceRoundedRect(ctx, OUTER_MARGIN, OUTER_MARGIN, cardWidth, cardHeight, 24);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK_COLOR;
  ctx.stroke();
  ctx.restore();

  // Inner cream parchment sheet
  ctx.save();
  traceRoundedRect(ctx, paperX, paperTop, paperWidth, paperHeight, 14);
  ctx.fillStyle = PAPER_BG;
  ctx.fill();
  ctx.restore();

  // Brown dashed inner frame
  ctx.save();
  traceRoundedRect(
    ctx,
    paperX + DASH_INSET,
    paperTop + DASH_INSET,
    paperWidth - DASH_INSET * 2,
    paperHeight - DASH_INSET * 2,
    12
  );
  ctx.lineWidth = 2.2;
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = BROWN_DASH_COLOR;
  ctx.stroke();
  ctx.restore();

  // Four corner bows matching .ce-b1 .. .ce-b4
  if (bowImg) {
    const cornerBowW = 92;
    const cornerBowH = Math.round(
      (cornerBowW * (bowImg.naturalHeight || 177)) / (bowImg.naturalWidth || 260)
    );
    const cornerOffsetX = paperX + 16;
    const cornerOffsetRightX = paperX + paperWidth - 16;
    const cornerTopY = paperTop + 14;
    const cornerBottomY = paperTop + paperHeight - 14;

    const corners = [
      { x: cornerOffsetX, y: cornerTopY, deg: -14 },
      { x: cornerOffsetRightX, y: cornerTopY, deg: 14 },
      { x: cornerOffsetX, y: cornerBottomY, deg: 14 },
      { x: cornerOffsetRightX, y: cornerBottomY, deg: -14 },
    ];
    for (const corner of corners) {
      ctx.save();
      ctx.translate(corner.x, corner.y);
      ctx.rotate((corner.deg * Math.PI) / 180);
      ctx.drawImage(
        bowImg,
        -cornerBowW / 2,
        -cornerBowH / 2,
        cornerBowW,
        cornerBowH
      );
      ctx.restore();
    }
  }

  // Draw letter content
  let cursorY = paperTop + 68;
  ctx.textBaseline = 'top';

  if (bowImg) {
    ctx.drawImage(
      bowImg,
      CANVAS_WIDTH / 2 - bowTopWidth / 2,
      cursorY,
      bowTopWidth,
      bowTopHeight
    );
    cursorY += bowTopHeight + 18;
  }

  // Title
  ctx.save();
  ctx.font = typography.titleFont;
  ctx.fillStyle = TITLE_COLOR;
  ctx.textAlign = 'center';
  for (const line of titleLines) {
    ctx.fillText(line, CANVAS_WIDTH / 2, cursorY);
    cursorY += titleLineHeight;
  }
  ctx.restore();
  cursorY += 28;

  // Salutation ("To")
  ctx.save();
  ctx.font = typography.toFont;
  ctx.fillStyle = INK_COLOR;
  ctx.textAlign = 'left';
  for (const line of toLines) {
    ctx.fillText(line, textX, cursorY);
    cursorY += toLineHeight;
  }
  ctx.restore();
  cursorY += 20;

  // Body paragraphs & illustrations
  for (const block of measuredBlocks) {
    if (block.type === 'image') {
      cursorY += 14;
      if (block.img) {
        const imgX = Math.round(CANVAS_WIDTH / 2 - block.drawW / 2);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(block.img, imgX, cursorY, block.drawW, block.drawH);
        ctx.restore();
      }
      cursorY += block.drawH + 28;
      continue;
    }

    if (block.lines.length === 0) continue;
    ctx.save();
    ctx.font = typography.bodyFont;
    ctx.fillStyle = INK_COLOR;
    ctx.textAlign = 'left';
    for (const line of block.lines) {
      ctx.fillText(line, textX, cursorY);
      cursorY += bodyLineHeight;
    }
    ctx.restore();
    cursorY += 22;
  }

  // Signature ("From")
  if (fromLines.length > 0) {
    cursorY += 16;
    ctx.save();
    ctx.font = typography.fromFont;
    ctx.fillStyle = FROM_COLOR;
    ctx.textAlign = 'right';
    for (const line of fromLines) {
      ctx.fillText(line, textX + contentWidth, cursorY);
      cursorY += fromLineHeight;
    }
    ctx.restore();
  }

  // Heart footer ornament
  ctx.save();
  ctx.font = isVi
    ? '600 32px "Cormorant Garamond", Georgia, serif'
    : '400 34px "Marck Script", Georgia, serif';
  ctx.fillStyle = TITLE_COLOR;
  ctx.textAlign = 'center';
  ctx.fillText('♡', CANVAS_WIDTH / 2, footerTop);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/png');
  });
  if (!blob) {
    throw new Error('Image export returned an empty result.');
  }
  return blob;
}
