/**
 * Generator Corak Dinding Prosedural (6 Pilihan — 100% CanvasTexture, 0 CORS, 0 Upload).
 *
 * Memadukan `wallColor` pilihan pengguna dengan `wallPattern` menjadi tekstur
 * tileable 256x256 yang ringan di perangkat HP & mudah di-dispose saat berganti rumah.
 */

import * as THREE from 'three';

export const DEFAULT_WALL_PATTERN = 'polos';

export const WALL_PATTERNS = Object.freeze([
  Object.freeze({
    id: 'polos',
    label: 'Plester Halus',
    emoji: '🏠',
    description: 'Tembok plester halus bersih dengan nuansa hangat alami.',
  }),
  Object.freeze({
    id: 'bata',
    label: 'Bata Ekspos',
    emoji: '🧱',
    description: 'Susunan bata ekspos klasik dengan garis nat presisi.',
  }),
  Object.freeze({
    id: 'kayu',
    label: 'Papan Kayu',
    emoji: '🪵',
    description: 'Susunan papan kayu tropis dengan aksen serat lembut.',
  }),
  Object.freeze({
    id: 'beton',
    label: 'Beton Minimalis',
    emoji: '🏗️',
    description: 'Panel beton arsitektural minimalis dengan celah grid rapi.',
  }),
  Object.freeze({
    id: 'batu-alam',
    label: 'Batu Alam',
    emoji: '🪨',
    description: 'Susunan batu alam bertingkat bernuansa vila tropis.',
  }),
  Object.freeze({
    id: 'garis-modern',
    label: 'Garis Arsitektural',
    emoji: '📐',
    description: 'Panel garis vertikal modern yang tegas dan elegan.',
  }),
]);

export const VALID_WALL_PATTERN_IDS = Object.freeze(WALL_PATTERNS.map((p) => p.id));

const WALL_PATTERN_SET = new Set(VALID_WALL_PATTERN_IDS);

export function isValidWallPattern(raw) {
  return WALL_PATTERN_SET.has(String(raw || '').trim().toLowerCase());
}

export function normalizeWallPattern(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return WALL_PATTERN_SET.has(clean) ? clean : DEFAULT_WALL_PATTERN;
}

export function getWallPatternConfig(raw) {
  const id = normalizeWallPattern(raw);
  return WALL_PATTERNS.find((p) => p.id === id) || WALL_PATTERNS[0];
}

function shiftColorHex(hex, deltaLightness) {
  const c = new THREE.Color(hex || '#f1e9da');
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const nextL = THREE.MathUtils.clamp(hsl.l + deltaLightness, 0.06, 0.96);
  c.setHSL(hsl.h, hsl.s, nextL);
  return `#${c.getHexString()}`;
}

/**
 * Menghasilkan `THREE.CanvasTexture` tileable untuk kombinasi `wallPattern` + `wallColor`.
 * Pemanggil bertanggung jawab memanggil `.dispose()` pada tekstur lama saat menggantinya.
 *
 * @param {string} patternId
 * @param {string} baseColorHex
 * @returns {THREE.CanvasTexture}
 */
export function createWallPatternTexture(patternId = DEFAULT_WALL_PATTERN, baseColorHex = '#f1e9da') {
  const pattern = normalizeWallPattern(patternId);
  const baseHex = baseColorHex || '#f1e9da';
  const lighter = shiftColorHex(baseHex, 0.065);
  const darker = shiftColorHex(baseHex, -0.085);
  const deep = shiftColorHex(baseHex, -0.17);
  const mortar = shiftColorHex(baseHex, -0.22);

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Latar dasar sesuai warna tembok pilihan user
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'polos') {
    // Tekstur plester mikro halus (deterministik, tanpa noise acak kasar)
    ctx.fillStyle = lighter;
    ctx.globalAlpha = 0.16;
    for (let y = 0; y < size; y += 16) {
      for (let x = 0; x < size; x += 16) {
        if ((x + y) % 32 === 0) {
          ctx.fillRect(x, y, 8, 8);
        }
      }
    }
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = darker;
    for (let y = 8; y < size; y += 24) {
      ctx.fillRect(0, y, size, 2);
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'bata') {
    // Susunan bata ekspos (running bond)
    const rows = 8;
    const cols = 4;
    const rowH = size / rows;
    const colW = size / cols;
    const gap = 3;

    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);

    for (let r = 0; r < rows; r += 1) {
      const offset = r % 2 === 1 ? colW / 2 : 0;
      for (let c = -1; c <= cols; c += 1) {
        const bx = c * colW + offset;
        const by = r * rowH;
        const shadeMod = (r * 7 + c * 13) % 3;
        ctx.fillStyle = shadeMod === 0 ? baseHex : shadeMod === 1 ? lighter : darker;
        ctx.fillRect(bx + gap / 2, by + gap / 2, colW - gap, rowH - gap);

        // Sorotan tipis tepi atas bata
        ctx.fillStyle = lighter;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(bx + gap / 2, by + gap / 2, colW - gap, 3);
        ctx.globalAlpha = 1;
      }
    }
  } else if (pattern === 'kayu') {
    // Panel papan kayu vertikal hangat dengan garis sambungan & serat halus
    const planks = 6;
    const plankW = size / planks;
    for (let i = 0; i < planks; i += 1) {
      const px = i * plankW;
      ctx.fillStyle = i % 3 === 0 ? baseHex : i % 3 === 1 ? lighter : darker;
      ctx.fillRect(px, 0, plankW, size);

      // Garis serat kayu vertikal tipis
      ctx.strokeStyle = deep;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1.5;
      for (let g = 1; g <= 3; g += 1) {
        const gx = px + (plankW / 4) * g;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.bezierCurveTo(gx + 3, size * 0.33, gx - 3, size * 0.66, gx, size);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Celah antar papan
      ctx.fillStyle = mortar;
      ctx.fillRect(px, 0, 2.5, size);
    }
  } else if (pattern === 'beton') {
    // Beton ekspos minimalis: panel cetak kotak besar + titik tie-hole arsitektural
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Variasi panel beton halus
    ctx.fillStyle = darker;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(0, 0, size / 2, size / 2);
    ctx.fillRect(size / 2, size / 2, size / 2, size / 2);
    ctx.globalAlpha = 1;

    // Garis sambungan bekisting beton
    ctx.strokeStyle = deep;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.stroke();

    // Titik lubang tie-rod beton khas minimalis
    ctx.fillStyle = mortar;
    [
      [22, 22],
      [size / 2 - 22, 22],
      [size / 2 + 22, 22],
      [size - 22, 22],
      [22, size / 2 + 22],
      [size / 2 - 22, size / 2 + 22],
      [size / 2 + 22, size / 2 + 22],
      [size - 22, size / 2 + 22],
    ].forEach(([tx, ty]) => {
      ctx.beginPath();
      ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (pattern === 'batu-alam') {
    // Susunan batu alam tropis (stacked stone strips bervariasi lebar)
    ctx.fillStyle = mortar;
    ctx.fillRect(0, 0, size, size);

    const rowHeights = [32, 24, 36, 28, 32, 24, 36, 44];
    let curY = 0;
    rowHeights.forEach((rh, rIdx) => {
      let curX = 0;
      let stoneIdx = 0;
      const widths = rIdx % 2 === 0 ? [72, 54, 68, 62] : [52, 82, 58, 64];
      while (curX < size) {
        const sw = widths[stoneIdx % widths.length];
        const shade = (rIdx * 5 + stoneIdx * 3) % 4;
        ctx.fillStyle =
          shade === 0 ? baseHex : shade === 1 ? lighter : shade === 2 ? darker : deep;
        ctx.fillRect(curX + 1.5, curY + 1.5, Math.min(sw, size - curX) - 3, rh - 3);
        ctx.fillStyle = lighter;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(curX + 2, curY + 2, Math.min(sw, size - curX) - 4, 3);
        ctx.globalAlpha = 1;
        curX += sw;
        stoneIdx += 1;
      }
      curY += rh;
    });
  } else if (pattern === 'garis-modern') {
    // Panel garis arsitektural vertikal & aksen lis horizontal modern
    const ribs = 16;
    const ribW = size / ribs;
    for (let i = 0; i < ribs; i += 1) {
      const rx = i * ribW;
      ctx.fillStyle = i % 2 === 0 ? baseHex : lighter;
      ctx.fillRect(rx, 0, ribW, size);
      ctx.fillStyle = deep;
      ctx.fillRect(rx, 0, 2.5, size);
    }
    // Garis pemisah horizontal tipis tengah
    ctx.fillStyle = mortar;
    ctx.fillRect(0, size / 2 - 2, size, 4);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.needsUpdate = true;
  return texture;
}
