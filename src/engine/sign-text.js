/**
 * Utilitas Auto-Fit Teks untuk CanvasTexture Papan Nama & Label 3D (Fase v1.7a).
 *
 * Menjamin teks panjang (judul rumah, papan gerbang, papan landmark pulau,
 * maupun papan pintu interior) selalu pas di dalam kotak papan dengan:
 * - Word-wrap rapi hingga `maxLines` (default 2 baris)
 * - Pemotongan aman untuk kata tunggal yang sangat panjang tanpa spasi
 * - Penyusutan ukuran huruf bertahap dari `baseFontSize` hingga `minFontSize`
 * - Elipsis (`…`) otomatis bila teks masih melebihi batas minimum
 * - Padding kiri-kanan aman minimal 10% dari lebar papan
 */

const DEFAULT_FONT_FAMILY =
  '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", system-ui, -apple-system, sans-serif';

function buildFontString(weight, size, family) {
  return `${weight} ${size}px ${family}`;
}

function truncateLineWithEllipsis(ctx, line, maxWidth) {
  const clean = String(line || '').trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;

  const chars = Array.from(clean);
  while (chars.length > 1) {
    chars.pop();
    const candidate = `${chars.join('').trimEnd()}…`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      return candidate;
    }
  }
  return '…';
}

function wrapTextToLines(ctx, text, maxWidth) {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [];

  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = '';
    }

    // Jika satu kata tunggal lebih lebar dari maxWidth, pecah per karakter
    if (ctx.measureText(word).width > maxWidth) {
      let chunk = '';
      for (const ch of Array.from(word)) {
        const nextChunk = chunk + ch;
        if (ctx.measureText(nextChunk).width <= maxWidth || !chunk) {
          chunk = nextChunk;
        } else {
          lines.push(chunk);
          chunk = ch;
        }
      }
      current = chunk;
    } else {
      current = word;
    }
  }

  if (current) {
    lines.push(current);
  }
  return lines;
}

/**
 * Menggambar teks yang otomatis pas ke dalam area `(maxWidth, maxHeight)` pada Canvas 2D.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {object} options
 * @param {number} [options.x]               Koordinat X jangkar teks (default: tengah kanvas)
 * @param {number} [options.y]               Koordinat Y pusat vertikal blok teks
 * @param {number} [options.maxWidth]        Lebar maksimum teks (default: 80% lebar kanvas / padding 10% kiri-kanan)
 * @param {number} [options.maxHeight]       Tinggi maksimum blok teks
 * @param {number} [options.baseFontSize=40] Ukuran huruf awal (px)
 * @param {number} [options.minFontSize=18]  Ukuran huruf minimum sebelum elipsis (px)
 * @param {number} [options.maxLines=2]      Jumlah baris maksimal
 * @param {string} [options.fontWeight='700']
 * @param {string} [options.fontFamily]
 * @param {CanvasTextAlign} [options.align='center']
 * @param {string} [options.color]
 * @param {number} [options.lineHeightRatio=1.2]
 * @returns {{ fontSize: number, lines: string[] }}
 */
export function drawFittedSignText(
  ctx,
  text,
  {
    x,
    y,
    maxWidth,
    maxHeight = 120,
    baseFontSize = 40,
    minFontSize = 18,
    maxLines = 2,
    fontWeight = '700',
    fontFamily = DEFAULT_FONT_FAMILY,
    align = 'center',
    color,
    lineHeightRatio = 1.2,
  } = {}
) {
  const cleanText = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleanText) return { fontSize: baseFontSize, lines: [] };

  const canvasW = ctx.canvas?.width || 512;
  const safeMaxWidth = Math.max(40, Math.floor(maxWidth ?? canvasW * 0.8));
  const safeMaxLines = Math.max(1, Math.floor(maxLines));
  const safeMinFont = Math.max(10, Math.floor(minFontSize));
  const safeBaseFont = Math.max(safeMinFont, Math.floor(baseFontSize));
  const drawX = x ?? canvasW / 2;
  const drawY = y ?? (ctx.canvas?.height || 128) / 2;

  let chosenFontSize = safeMinFont;
  let chosenLines = [];

  for (let size = safeBaseFont; size >= safeMinFont; size -= 2) {
    ctx.font = buildFontString(fontWeight, size, fontFamily);
    const wrapped = wrapTextToLines(ctx, cleanText, safeMaxWidth);
    const totalHeight = wrapped.length * size * lineHeightRatio;
    const allLinesFit =
      wrapped.length <= safeMaxLines &&
      totalHeight <= maxHeight &&
      wrapped.every((line) => ctx.measureText(line).width <= safeMaxWidth);

    if (allLinesFit) {
      chosenFontSize = size;
      chosenLines = wrapped;
      break;
    }

    if (size <= safeMinFont + 1) {
      chosenFontSize = safeMinFont;
      ctx.font = buildFontString(fontWeight, chosenFontSize, fontFamily);
      const minWrapped = wrapTextToLines(ctx, cleanText, safeMaxWidth);

      if (minWrapped.length <= safeMaxLines) {
        chosenLines = minWrapped.map((line) =>
          truncateLineWithEllipsis(ctx, line, safeMaxWidth)
        );
      } else {
        const kept = minWrapped.slice(0, safeMaxLines);
        const overflowTail = minWrapped.slice(safeMaxLines - 1).join(' ');
        kept[safeMaxLines - 1] = truncateLineWithEllipsis(
          ctx,
          `${overflowTail}…`,
          safeMaxWidth
        );
        chosenLines = kept;
      }
      break;
    }
  }

  ctx.save();
  if (color) ctx.fillStyle = color;
  ctx.font = buildFontString(fontWeight, chosenFontSize, fontFamily);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  const lineStep = chosenFontSize * lineHeightRatio;
  const startY = drawY - ((chosenLines.length - 1) * lineStep) / 2;
  for (let i = 0; i < chosenLines.length; i += 1) {
    ctx.fillText(chosenLines[i], drawX, startY + i * lineStep, safeMaxWidth);
  }
  ctx.restore();

  return { fontSize: chosenFontSize, lines: chosenLines };
}
