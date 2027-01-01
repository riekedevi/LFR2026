import {
  FAREWELL_LINE,
  SIGNATURE_CLOSING,
  SIGNATURE_NAME,
  SIGNATURE_POSTSCRIPT,
  formatEditorialDate,
} from './constants';
import type { LetterRecord } from '../types';

const ENVELOPE_LOGO_SRC = '/assets/aistudio/image_2fb560be.png';

export type ExportFormat = 'png' | 'jpg';
export type ExportResolution = '2k' | '4k';

export const EXPORT_DIMENSIONS: Record<ExportResolution, { width: number; height: number; label: string }> = {
  '2k': { width: 1440, height: 2560, label: '2K (1440 × 2560)' },
  '4k': { width: 2160, height: 3840, label: '4K (2160 × 3840)' },
};

export type ExportableLetter = Pick<
  LetterRecord,
  | 'recipientName'
  | 'senderName'
  | 'letterTitle'
  | 'greeting'
  | 'letterContent'
  | 'closingMessage'
  | 'publishedAt'
  | 'createdAt'
>;

type TextAlign = 'left' | 'center' | 'right' | 'justify';

interface StyledSpan {
  text: string;
  bold: boolean;
  italic: boolean;
}

interface ParsedParagraph {
  align: TextAlign;
  spans: StyledSpan[];
  isBreakOnly?: boolean;
}

interface WrappedWord {
  text: string;
  bold: boolean;
  italic: boolean;
  width: number;
}

interface WrappedLine {
  words: WrappedWord[];
  align: TextAlign;
  width: number;
  spaceAfter?: number;
}

interface SlidePlan {
  lines: WrappedLine[];
  isFirst: boolean;
  isLast: boolean;
  fontSize: number;
  lineHeight: number;
}

function normalizeAlign(raw?: string | null): TextAlign {
  if (raw === 'center' || raw === 'right' || raw === 'justify') return raw;
  return 'left';
}

function parseHtmlToParagraphs(html: string): ParsedParagraph[] {
  const input = (html || '').trim();
  if (!input) return [];

  if (typeof DOMParser === 'undefined') {
    return input
      .split(/\n{2,}/)
      .map((p) => ({
        align: 'left' as TextAlign,
        spans: [{ text: p.replace(/<[^>]*>/g, ''), bold: false, italic: false }],
      }))
      .filter((p) => p.spans[0].text.trim().length > 0);
  }

  const doc = new DOMParser().parseFromString(input, 'text/html');
  const paragraphs: ParsedParagraph[] = [];

  const collectSpans = (
    node: Node,
    bold: boolean,
    italic: boolean,
    out: StyledSpan[]
  ) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const val = node.textContent || '';
      if (val) out.push({ text: val, bold, italic });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'br') {
      out.push({ text: '\n', bold, italic });
      return;
    }
    const nextBold = bold || tag === 'b' || tag === 'strong';
    const nextItalic = italic || tag === 'i' || tag === 'em';
    Array.from(el.childNodes).forEach((child) => collectSpans(child, nextBold, nextItalic, out));
  };

  const blockTags = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'li']);
  let looseSpans: StyledSpan[] = [];

  const flushLoose = () => {
    const joined = looseSpans.map((s) => s.text).join('').trim();
    if (joined) {
      paragraphs.push({ align: 'left', spans: looseSpans });
    }
    looseSpans = [];
  };

  Array.from(doc.body.childNodes).forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (blockTags.has(tag)) {
        flushLoose();
        const spans: StyledSpan[] = [];
        collectSpans(el, false, false, spans);
        const textOnly = spans.map((s) => s.text).join('');
        if (!textOnly.trim()) {
          paragraphs.push({ align: 'left', spans: [], isBreakOnly: true });
        } else {
          const align = normalizeAlign(el.style?.textAlign);
          const prefix = tag === 'li' ? '• ' : '';
          if (prefix) spans.unshift({ text: prefix, bold: false, italic: false });
          paragraphs.push({ align, spans });
        }
        return;
      }
      if (tag === 'br') {
        flushLoose();
        paragraphs.push({ align: 'left', spans: [], isBreakOnly: true });
        return;
      }
    }
    collectSpans(node, false, false, looseSpans);
  });
  flushLoose();

  // Collapse multiple consecutive empty paragraphs
  const cleaned: ParsedParagraph[] = [];
  paragraphs.forEach((p) => {
    if (p.isBreakOnly) {
      if (cleaned.length > 0 && !cleaned[cleaned.length - 1].isBreakOnly) {
        cleaned.push(p);
      }
    } else {
      cleaned.push(p);
    }
  });
  while (cleaned.length > 0 && cleaned[cleaned.length - 1].isBreakOnly) {
    cleaned.pop();
  }
  return cleaned;
}

function makeFont(size: number, family: 'sans' | 'serif' | 'hand', bold = false, italic = false): string {
  const style = italic ? 'italic ' : '';
  const weight =
    family === 'hand'
      ? bold
        ? '600 '
        : '500 '
      : family === 'serif'
      ? bold
        ? '600 '
        : '400 '
      : bold
      ? '600 '
      : '400 ';
  const stack =
    family === 'serif'
      ? '"Cormorant Garamond", Georgia, serif'
      : family === 'hand'
      ? '"Caveat", cursive'
      : '"Plus Jakarta Sans", -apple-system, sans-serif';
  return `${style}${weight}${size}px ${stack}`;
}

let cachedEnvelopeImg: HTMLImageElement | null = null;
let envelopeLoadPromise: Promise<HTMLImageElement | null> | null = null;

function loadEnvelopeLogoImage(): Promise<HTMLImageElement | null> {
  if (typeof Image === 'undefined') return Promise.resolve(null);
  if (cachedEnvelopeImg) return Promise.resolve(cachedEnvelopeImg);
  if (envelopeLoadPromise) return envelopeLoadPromise;

  envelopeLoadPromise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      cachedEnvelopeImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = ENVELOPE_LOGO_SRC;
  });
  return envelopeLoadPromise;
}

export async function ensureExportFontsLoaded(): Promise<void> {
  const jobs: Promise<unknown>[] = [loadEnvelopeLogoImage()];
  if (typeof document !== 'undefined' && 'fonts' in document) {
    jobs.push(
      (async () => {
        try {
          await Promise.all([
            document.fonts.load('400 32px "Plus Jakarta Sans"'),
            document.fonts.load('600 32px "Plus Jakarta Sans"'),
            document.fonts.load('italic 400 32px "Plus Jakarta Sans"'),
            document.fonts.load('500 56px "Cormorant Garamond"'),
            document.fonts.load('italic 500 44px "Cormorant Garamond"'),
            document.fonts.load('500 54px "Caveat"'),
            document.fonts.load('600 78px "Caveat"'),
          ]);
          await document.fonts.ready;
        } catch {
          // Proceed with best available fallback font
        }
      })()
    );
  }
  await Promise.all(jobs);
}

function wrapPlainText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function wrapStyledParagraphs(
  ctx: CanvasRenderingContext2D,
  paragraphs: ParsedParagraph[],
  fontSize: number,
  maxWidth: number,
  paragraphGap: number
): WrappedLine[] {
  const lines: WrappedLine[] = [];

  paragraphs.forEach((para, pIdx) => {
    if (para.isBreakOnly) {
      if (lines.length > 0) {
        lines[lines.length - 1].spaceAfter = (lines[lines.length - 1].spaceAfter || 0) + paragraphGap * 0.7;
      }
      return;
    }

    // Split spans on explicit newline characters
    const segments: StyledSpan[][] = [[]];
    para.spans.forEach((span) => {
      const parts = span.text.split('\n');
      parts.forEach((part, idx) => {
        if (idx > 0) segments.push([]);
        if (part.length > 0) {
          segments[segments.length - 1].push({
            text: part,
            bold: span.bold,
            italic: span.italic,
          });
        }
      });
    });

    segments.forEach((seg, segIdx) => {
      // Tokenize into words preserving inline styles
      const tokens: WrappedWord[] = [];
      seg.forEach((span) => {
        const rawWords = span.text.split(/(\s+)/);
        ctx.font = makeFont(fontSize, 'sans', span.bold, span.italic);
        rawWords.forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) {
            if (tokens.length > 0 && tokens[tokens.length - 1].text !== ' ') {
              tokens.push({
                text: ' ',
                bold: false,
                italic: false,
                width: ctx.measureText(' ').width,
              });
            }
          } else {
            tokens.push({
              text: tok,
              bold: span.bold,
              italic: span.italic,
              width: ctx.measureText(tok).width,
            });
          }
        });
      });

      // Trim leading/trailing spaces
      while (tokens.length > 0 && tokens[0].text === ' ') tokens.shift();
      while (tokens.length > 0 && tokens[tokens.length - 1].text === ' ') tokens.pop();

      if (tokens.length === 0) return;

      let lineWords: WrappedWord[] = [];
      let lineWidth = 0;

      const pushLine = (isLastInSeg: boolean) => {
        while (lineWords.length > 0 && lineWords[lineWords.length - 1].text === ' ') {
          const removed = lineWords.pop();
          if (removed) lineWidth -= removed.width;
        }
        if (lineWords.length > 0) {
          lines.push({
            words: lineWords,
            align: para.align === 'justify' && isLastInSeg ? 'left' : para.align,
            width: lineWidth,
          });
        }
        lineWords = [];
        lineWidth = 0;
      };

      for (const tok of tokens) {
        if (tok.text === ' ') {
          if (lineWords.length > 0) {
            lineWords.push(tok);
            lineWidth += tok.width;
          }
          continue;
        }
        if (lineWords.length > 0 && lineWidth + tok.width > maxWidth) {
          pushLine(false);
        }
        lineWords.push(tok);
        lineWidth += tok.width;
      }
      pushLine(true);

      if (segIdx < segments.length - 1 && lines.length > 0) {
        lines[lines.length - 1].spaceAfter = (lines[lines.length - 1].spaceAfter || 0) + paragraphGap * 0.35;
      }
    });

    if (pIdx < paragraphs.length - 1 && lines.length > 0) {
      lines[lines.length - 1].spaceAfter = (lines[lines.length - 1].spaceAfter || 0) + paragraphGap;
    }
  });

  return lines;
}

function drawRoundedRect(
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

function drawEnvelopeLogoImage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 1,
  withShadow = true,
  rotateDeg = 0
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);
  if (rotateDeg !== 0) {
    ctx.rotate((rotateDeg * Math.PI) / 180);
  }
  const rx = -w / 2;
  const ry = -h / 2;

  if (withShadow) {
    ctx.save();
    ctx.shadowColor = 'rgba(177, 10, 75, 0.36)';
    ctx.shadowBlur = Math.max(14, h * 0.28);
    ctx.shadowOffsetY = Math.max(6, h * 0.11);
    ctx.fillStyle = '#FF4D94';
    drawRoundedRect(ctx, rx, ry, w, h, 8);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  drawRoundedRect(ctx, rx, ry, w, h, 8);
  ctx.clip();
  if (cachedEnvelopeImg && cachedEnvelopeImg.complete && cachedEnvelopeImg.naturalWidth > 0) {
    ctx.drawImage(cachedEnvelopeImg, rx, ry, w, h);
  } else {
    drawMiniEnvelopeIcon(ctx, rx, ry, w, h);
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = Math.max(2.5, h * 0.032);
  drawRoundedRect(ctx, rx, ry, w, h, 8);
  ctx.stroke();

  ctx.restore();
}

function drawMiniEnvelopeIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.fillStyle = '#D81661';
  drawRoundedRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.clip();

  // Left flap
  ctx.fillStyle = '#FF4D94';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w / 2, y + h * 0.58);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Right flap
  ctx.fillStyle = '#FF3888';
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w / 2, y + h * 0.58);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Bottom flap
  ctx.fillStyle = '#FF619F';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + w / 2, y + h * 0.5);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Top flap
  ctx.fillStyle = '#FF75AC';
  ctx.strokeStyle = '#D91662';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w / 2, y + h * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center tiny seal dot
  const sealR = h * 0.19;
  ctx.fillStyle = '#F51B6E';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.54, sealR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function computeSlidePlans(
  ctx: CanvasRenderingContext2D,
  letter: ExportableLetter,
  brandName: string
): SlidePlan[] {
  // All measurements computed in virtual 2K coordinates (1440 × 2560), then scaled uniformly for 4K!
  const cardX = 88;
  const cardW = 1440 - cardX * 2; // 1264
  const padX = 112;
  const textW = cardW - padX * 2; // 1040

  const topHeaderHeightFirst = (() => {
    ctx.font = makeFont(68, 'serif', true, false);
    const titleText = (letter.letterTitle || 'Starting 2027 with a few honest words.').trim();
    const titleLines = wrapPlainText(ctx, titleText, textW);
    return 212 + 88 + titleLines.length * 80 + 52 + 86 + 34;
  })();

  const topHeaderHeightContinuation = 180;

  const closingLinesCount = letter.closingMessage?.trim()
    ? (() => {
        ctx.font = makeFont(31, 'sans', false, false);
        return wrapPlainText(ctx, letter.closingMessage.trim(), textW).length;
      })()
    : 0;

  const closingBlockHeight =
    (closingLinesCount > 0 ? 48 + closingLinesCount * 48 + 44 : 0) +
    36 + // divider space
    340; // signature + See you in 2027!

  const footerHeight = 146;
  const cardTop = 128;
  const cardBottom = 2560 - 128;
  const cardH = cardBottom - cardTop; // 2304

  const availSingle = cardH - topHeaderHeightFirst - closingBlockHeight - footerHeight;
  const paragraphs = parseHtmlToParagraphs(letter.letterContent || '');

  // Try fitting on ONE gorgeous single slide first (font size 38 -> 26)
  for (const candidateSize of [38, 36, 34, 32, 30, 28, 26]) {
    const lineHeight = Math.round(candidateSize * 1.68);
    const paraGap = Math.round(candidateSize * 0.72);
    const wrapped = wrapStyledParagraphs(ctx, paragraphs, candidateSize, textW, paraGap);
    const totalH = wrapped.reduce((acc, l) => acc + lineHeight + (l.spaceAfter || 0), 0);
    if (totalH <= availSingle) {
      return [
        {
          lines: wrapped,
          isFirst: true,
          isLast: true,
          fontSize: candidateSize,
          lineHeight,
        },
      ];
    }
  }

  // Otherwise auto-paginate into comfortable multi-slide carousel (34px body)
  const bodySize = 34;
  const lineHeight = Math.round(bodySize * 1.68);
  const paraGap = Math.round(bodySize * 0.72);
  const allLines = wrapStyledParagraphs(ctx, paragraphs, bodySize, textW, paraGap);

  const slides: SlidePlan[] = [];
  let cursor = 0;

  while (cursor < allLines.length) {
    const isFirst = slides.length === 0;
    const headerH = isFirst ? topHeaderHeightFirst : topHeaderHeightContinuation;
    const availNoSig = cardH - headerH - footerHeight - 40;
    const availWithSig = cardH - headerH - closingBlockHeight - footerHeight;

    // Check if ALL remaining lines fit with the closing signature on this slide
    let remH = 0;
    for (let i = cursor; i < allLines.length; i++) {
      remH += lineHeight + (allLines[i].spaceAfter || 0);
    }
    if (remH <= availWithSig) {
      slides.push({
        lines: allLines.slice(cursor),
        isFirst,
        isLast: true,
        fontSize: bodySize,
        lineHeight,
      });
      cursor = allLines.length;
      break;
    }

    // Otherwise pack lines up to availNoSig
    let h = 0;
    let end = cursor;
    while (end < allLines.length) {
      const nextH = lineHeight + (allLines[end].spaceAfter || 0);
      if (end > cursor && h + nextH > availNoSig) break;
      h += nextH;
      end++;
    }
    const slice = allLines.slice(cursor, end);
    if (slice.length > 0) {
      slice[slice.length - 1] = { ...slice[slice.length - 1], spaceAfter: 0 };
    }
    slides.push({
      lines: slice,
      isFirst,
      isLast: false,
      fontSize: bodySize,
      lineHeight,
    });
    cursor = end;
  }

  // If the last slide wasn't marked isLast, add a dedicated closing signature slide
  if (slides.length === 0) {
    slides.push({ lines: [], isFirst: true, isLast: true, fontSize: 34, lineHeight: 56 });
  } else if (!slides[slides.length - 1].isLast) {
    slides.push({
      lines: [],
      isFirst: false,
      isLast: true,
      fontSize: bodySize,
      lineHeight,
    });
  }

  void brandName;
  return slides;
}

function drawSlideOnCanvas(
  ctx: CanvasRenderingContext2D,
  letter: ExportableLetter,
  brandName: string,
  plan: SlidePlan,
  slideIndex: number,
  totalSlides: number,
  scale: number
) {
  const W = 1440;
  const H = 2560;

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Lush Pink Fanta outer background gradient
  const bg = ctx.createLinearGradient(0, 0, W * 0.65, H);
  bg.addColorStop(0, '#FF7EB6');
  bg.addColorStop(0.45, '#F51B6E');
  bg.addColorStop(1, '#B80E52');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft warm ambient glow behind the stationery card
  const glow = ctx.createRadialGradient(W / 2, H * 0.22, 80, W / 2, H * 0.28, 920);
  glow.addColorStop(0, 'rgba(255, 224, 238, 0.42)');
  glow.addColorStop(1, 'rgba(245, 27, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative outer hairline frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 14);
  ctx.stroke();

  // 2. Inner Crisp Paper Card
  const cardX = 88;
  const cardY = 128;
  const cardW = W - cardX * 2; // 1264
  const cardH = H - cardY * 2; // 2304
  const padX = 112;
  const textX = cardX + padX;
  const textW = cardW - padX * 2; // 1040

  ctx.save();
  ctx.shadowColor = 'rgba(92, 6, 39, 0.32)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 24;
  const paperGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paperGrad.addColorStop(0, '#FFF7FA');
  paperGrad.addColorStop(0.32, '#FFFFFF');
  paperGrad.addColorStop(1, '#FFF5F9');
  ctx.fillStyle = paperGrad;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 10);
  ctx.fill();
  ctx.restore();

  // Delicate pink inner hairline border
  ctx.strokeStyle = '#FFADC9';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX + 20, cardY + 20, cardW - 40, cardH - 40, 6);
  ctx.stroke();

  // Single larger slightly tilted Pink Fanta Envelope Logo straddling the top edge of the card
  const topLogoW = 248;
  const topLogoH = 155;
  drawEnvelopeLogoImage(
    ctx,
    W / 2 - topLogoW / 2,
    cardY + 12 - topLogoH / 2,
    topLogoW,
    topLogoH,
    1,
    true,
    -6.5
  );

  const dateLabel = formatEditorialDate(letter.publishedAt ?? letter.createdAt ?? new Date());
  const sender = (letter.senderName || 'Rieke Devi').trim();
  const recipient = (letter.recipientName || 'Friend').trim();
  const titleText = (letter.letterTitle || 'Starting 2027 with a few honest words.').trim();
  const greetingText = (letter.greeting?.trim() || `Dear ${recipient},`);

  let y = cardY + 186;

  // 3. Header
  if (plan.isFirst) {
    // Centered eyebrow brand mark
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = makeFont(22, 'sans', true, false);
    ctx.fillStyle = '#F51B6E';
    ctx.fillText(brandName.toUpperCase(), W / 2, y);

    // Meta row (FROM / TO / DATE)
    y += 58;
    ctx.strokeStyle = '#FFD4E5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(textX, y);
    ctx.lineTo(textX + textW, y);
    ctx.stroke();

    y += 42;
    ctx.textAlign = 'left';
    ctx.font = makeFont(22, 'sans', false, false);
    ctx.fillStyle = '#AD3865';
    ctx.fillText(`From ${sender}  ·  To ${recipient}`, textX, y);

    ctx.textAlign = 'right';
    ctx.fillText(dateLabel, textX + textW, y);

    // Letter Title
    y += 96;
    ctx.textAlign = 'left';
    ctx.font = makeFont(68, 'serif', true, false);
    ctx.fillStyle = '#4A0D25';
    const titleLines = wrapPlainText(ctx, titleText, textW);
    titleLines.forEach((line) => {
      ctx.fillText(line, textX, y);
      y += 80;
    });

    // Divider below title
    y += 4;
    ctx.strokeStyle = '#FFADC9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(textX, y);
    ctx.lineTo(textX + textW, y);
    ctx.stroke();

    // Greeting
    y += 74;
    ctx.font = makeFont(46, 'serif', false, true);
    ctx.fillStyle = '#4A0D25';
    ctx.fillText(greetingText, textX, y);
    y += 66;
  } else {
    ctx.textAlign = 'left';
    ctx.font = makeFont(22, 'sans', true, false);
    ctx.fillStyle = '#F51B6E';
    ctx.fillText(brandName.toUpperCase(), textX, y);

    ctx.textAlign = 'right';
    ctx.font = makeFont(22, 'sans', false, false);
    ctx.fillStyle = '#AD3865';
    ctx.fillText(`To ${recipient}  ·  Continued`, textX + textW, y);

    y += 32;
    ctx.strokeStyle = '#FFADC9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(textX, y);
    ctx.lineTo(textX + textW, y);
    ctx.stroke();
    y += 68;
  }

  // 4. Letter Body Lines
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#520F2A';
  ctx.textAlign = 'left';

  plan.lines.forEach((line) => {
    const isJustify = line.align === 'justify' && line.words.length > 2;
    const spaceTokens = line.words.filter((w) => w.text === ' ').length;
    const extraSpace =
      isJustify && spaceTokens > 0 ? Math.max(0, (textW - line.width) / spaceTokens) : 0;

    let drawX = textX;
    if (line.align === 'center') {
      drawX = textX + (textW - line.width) / 2;
    } else if (line.align === 'right') {
      drawX = textX + (textW - line.width);
    }

    line.words.forEach((word) => {
      if (word.text === ' ') {
        drawX += word.width + extraSpace;
        return;
      }
      ctx.font = makeFont(plan.fontSize, 'sans', word.bold, word.italic);
      ctx.fillStyle = word.bold ? '#4A0D25' : '#520F2A';
      ctx.fillText(word.text, drawX, y);
      drawX += word.width;
    });

    y += plan.lineHeight + (line.spaceAfter || 0);
  });

  // 5. Optional Closing Message + Exact Immutable Handwritten Signature on Final Slide
  if (plan.isLast) {
    const footerTop = cardY + cardH - 134;
    const minSigTop = footerTop - 360;
    const sigStart = Math.max(y + 18, Math.min(minSigTop, y + 60));

    let cy = y + 18;
    if (letter.closingMessage?.trim()) {
      ctx.strokeStyle = '#FFD4E5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(textX, cy);
      ctx.lineTo(textX + textW, cy);
      ctx.stroke();
      cy += 48;

      ctx.font = makeFont(31, 'sans', false, true);
      ctx.fillStyle = '#751A3E';
      ctx.textAlign = 'left';
      const closeLines = wrapPlainText(ctx, letter.closingMessage.trim(), textW);
      closeLines.forEach((line) => {
        ctx.fillText(line, textX, cy);
        cy += 48;
      });
    }

    const finalY = Math.max(cy + 26, sigStart);
    ctx.strokeStyle = '#FFADC9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(textX, finalY);
    ctx.lineTo(textX + textW, finalY);
    ctx.stroke();

    let sy = finalY + 72;
    ctx.textAlign = 'left';

    ctx.font = makeFont(50, 'hand', false, false);
    ctx.fillStyle = '#751A3E';
    ctx.fillText(SIGNATURE_CLOSING, textX, sy);

    sy += 82;
    ctx.font = makeFont(86, 'hand', true, false);
    ctx.fillStyle = '#4A0D25';
    ctx.fillText(SIGNATURE_NAME, textX, sy);

    sy += 56;
    ctx.font = makeFont(46, 'hand', false, false);
    ctx.fillStyle = '#F51B6E';
    ctx.fillText(SIGNATURE_POSTSCRIPT, textX, sy);

    sy += 76;
    ctx.font = makeFont(36, 'serif', false, true);
    ctx.fillStyle = '#872249';
    ctx.fillText(FAREWELL_LINE, textX, sy);
  }

  // 6. Quiet Editorial Card Footer
  const footY = cardY + cardH - 64;
  ctx.strokeStyle = '#FFD4E5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(textX, footY - 46);
  ctx.lineTo(textX + textW, footY - 46);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = makeFont(21, 'sans', false, false);
  ctx.fillStyle = '#AD3865';
  ctx.fillText(brandName, textX, footY);

  ctx.textAlign = 'right';
  const slideLabel = `${String(slideIndex + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`;
  ctx.fillText(slideLabel, textX + textW, footY);

  ctx.restore();
}

export async function renderLetterSlidesToCanvases(
  letter: ExportableLetter,
  brandName: string,
  resolution: ExportResolution
): Promise<HTMLCanvasElement[]> {
  await ensureExportFontsLoaded();

  const { width, height } = EXPORT_DIMENSIONS[resolution];
  const scale = width / 1440;

  // Measure layout using a lightweight scratch canvas
  const scratch = document.createElement('canvas');
  scratch.width = 1440;
  scratch.height = 2560;
  const scratchCtx = scratch.getContext('2d');
  if (!scratchCtx) {
    throw new Error('Canvas 2D is not supported in this browser.');
  }

  const plans = computeSlidePlans(scratchCtx, letter, brandName);

  return plans.map((plan, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawSlideOnCanvas(ctx, letter, brandName, plan, idx, plans.length, scale);
    }
    return canvas;
  });
}

export async function countLetterSlides(
  letter: ExportableLetter,
  brandName: string
): Promise<number> {
  await ensureExportFontsLoaded();
  const scratch = document.createElement('canvas');
  scratch.width = 1440;
  scratch.height = 2560;
  const ctx = scratch.getContext('2d');
  if (!ctx) return 1;
  return computeSlidePlans(ctx, letter, brandName).length;
}

export function renderLetterSlideToCanvas(
  canvas: HTMLCanvasElement,
  letter: ExportableLetter,
  brandName: string,
  slideIndex: number,
  resolution: ExportResolution
): { totalSlides: number } {
  const { width, height } = EXPORT_DIMENSIONS[resolution];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { totalSlides: 1 };

  const plans = computeSlidePlans(ctx, letter, brandName);
  const safeIdx = Math.min(Math.max(slideIndex, 0), plans.length - 1);
  drawSlideOnCanvas(ctx, letter, brandName, plans[safeIdx], safeIdx, plans.length, width / 1440);
  return { totalSlides: plans.length };
}

function sanitizeDownloadSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'letter';
}

export function downloadCanvasAsImage(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  resolution: ExportResolution,
  recipientName: string,
  slideIndex: number,
  totalSlides: number
): Promise<void> {
  return new Promise((resolve, reject) => {
    const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
    const quality = format === 'jpg' ? 0.95 : undefined;
    const slug = sanitizeDownloadSlug(recipientName);
    const slidePart = totalSlides > 1 ? `-slide-${slideIndex + 1}` : '';
    const fileName = `hello-2027-from-rieke-${slug}${slidePart}-${resolution}.${format}`;

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not generate image file.'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        resolve();
      },
      mime,
      quality
    );
  });
}
