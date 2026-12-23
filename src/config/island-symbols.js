/**
 * Kamus Terpusat Identitas Lambang Asosiasi Unik — 8 Pulau & Seluruh Spot Aktif (Fase v2.7.0).
 *
 * Prinsip Desain:
 * - 100% metadata statis sisi klien (0 Read/Write Firestore, 0 perubahan `firestore.rules` & `rumah-store.js`).
 * - Tetap permanen & 100% netral terhadap target game `escape_world` (Suaka Yantra / Anomali).
 * - 0 aset gambar/SVG eksternal: seluruh lencana digambar prosedural via Canvas 2D (untuk 3D)
 *   dan emblem SVG inline ringan (untuk UI 2D Nusantara).
 * - Seluruh 8 pulau memiliki lambang induk kontras per rumpun, dan setiap spot aktif memiliki
 *   lambang konkret (hewan / buah / tanaman / perkakas / benda langit / simbol alam) + warna aksen
 *   + kata kunci 1–2 kata yang unik tanpa duplikasi.
 */

export const ISLAND_SYMBOLS = Object.freeze({
  bali: Object.freeze({
    id: 'bali',
    kind: 'island',
    icon: '🌺',
    motif: 'frangipani',
    keyword: 'Kamboja',
    family: 'Flora & Tradisi Akrab',
    accentHex: '#10b981',
    bgHex: '#064e3b',
  }),
  jawa: Object.freeze({
    id: 'jawa',
    kind: 'island',
    icon: '🐢',
    motif: 'turtle',
    keyword: 'Penyu Laut',
    family: 'Bahari & Kedalaman',
    accentHex: '#06b6d4',
    bgHex: '#164e63',
  }),
  kalimantan: Object.freeze({
    id: 'kalimantan',
    kind: 'island',
    icon: '🦜',
    motif: 'hornbill',
    keyword: 'Enggang',
    family: 'Fauna Rimba & Langit',
    accentHex: '#8b5cf6',
    bgHex: '#2e1065',
  }),
  sulawesi: Object.freeze({
    id: 'sulawesi',
    kind: 'island',
    icon: '⚙️',
    motif: 'gear',
    keyword: 'Roda Gigi',
    family: 'Perkakas, Teknik & Bahari',
    accentHex: '#f59e0b',
    bgHex: '#451a03',
  }),
  'nusa-tenggara': Object.freeze({
    id: 'nusa-tenggara',
    kind: 'island',
    icon: '🪐',
    motif: 'saturn',
    keyword: 'Saturnus',
    family: 'Benda Langit & Antariksa',
    accentHex: '#e879f9',
    bgHex: '#4a044e',
  }),
  maluku: Object.freeze({
    id: 'maluku',
    kind: 'island',
    icon: '💎',
    motif: 'prism',
    keyword: 'Permata',
    family: 'Elemen & Dimensi',
    accentHex: '#818cf8',
    bgHex: '#1e1b4b',
  }),
  sumatra: Object.freeze({
    id: 'sumatra',
    kind: 'island',
    icon: '🐅',
    motif: 'tiger',
    keyword: 'Harimau',
    family: 'Lanskap & Kehidupan',
    accentHex: '#84cc16',
    bgHex: '#1a2e05',
  }),
  papua: Object.freeze({
    id: 'papua',
    kind: 'island',
    icon: '🦚',
    motif: 'paradise-bird',
    keyword: 'Cenderawasih',
    family: 'Puncak, Perisai & Gerbang',
    accentHex: '#fb7185',
    bgHex: '#4c0519',
  }),
});

export const SPOT_SYMBOLS = Object.freeze({
  // --- PULAU BALI (Flora, Fauna & Tradisi Akrab) ---
  'rumah-utama': Object.freeze({
    id: 'rumah-utama',
    islandId: 'bali',
    icon: '🕊️',
    motif: 'dove',
    keyword: 'Merpati',
    accentHex: '#34d399',
    bgHex: '#064e3b',
  }),
  sekolah: Object.freeze({
    id: 'sekolah',
    islandId: 'bali',
    icon: '🦉',
    motif: 'owl',
    keyword: 'Burung Hantu',
    accentHex: '#38bdf8',
    bgHex: '#0c4a6e',
  }),
  'balai-latihan': Object.freeze({
    id: 'balai-latihan',
    islandId: 'bali',
    icon: '🪷',
    motif: 'lotus',
    keyword: 'Teratai',
    accentHex: '#2dd4bf',
    bgHex: '#134e4a',
  }),
  pasar: Object.freeze({
    id: 'pasar',
    islandId: 'bali',
    icon: '🍊',
    motif: 'citrus',
    keyword: 'Jeruk Bali',
    accentHex: '#fb923c',
    bgHex: '#7c2d12',
  }),

  // --- PULAU JAWA & PERAIRAN (Samudra & Bahari) ---
  'perahu-laut': Object.freeze({
    id: 'perahu-laut',
    islandId: 'jawa',
    icon: '🐬',
    motif: 'dolphin',
    keyword: 'Lumba-Lumba',
    accentHex: '#22d3ee',
    bgHex: '#164e63',
  }),
  'bawah-air': Object.freeze({
    id: 'bawah-air',
    islandId: 'jawa',
    icon: '🪼',
    motif: 'jellyfish',
    keyword: 'Ubur-Ubur',
    accentHex: '#2dd4bf',
    bgHex: '#115e59',
  }),
  'spot-dermaga': Object.freeze({
    id: 'spot-dermaga',
    islandId: 'jawa',
    icon: '⚓',
    motif: 'anchor',
    keyword: 'Jangkar',
    accentHex: '#38bdf8',
    bgHex: '#075985',
  }),
  'spot-kapal-selam': Object.freeze({
    id: 'spot-kapal-selam',
    islandId: 'jawa',
    icon: '🐳',
    motif: 'whale',
    keyword: 'Paus Biru',
    accentHex: '#0ea5e9',
    bgHex: '#0c4a6e',
  }),

  // --- PULAU KALIMANTAN (Fauna Rimba & Langit) ---
  'balon-angkasa': Object.freeze({
    id: 'balon-angkasa',
    islandId: 'kalimantan',
    icon: '🦅',
    motif: 'eagle',
    keyword: 'Elang Rimba',
    accentHex: '#38bdf8',
    bgHex: '#0c4a6e',
  }),
  'gua-basement': Object.freeze({
    id: 'gua-basement',
    islandId: 'kalimantan',
    icon: '🦇',
    motif: 'bat',
    keyword: 'Kelelawar',
    accentHex: '#f59e0b',
    bgHex: '#451a03',
  }),
  cinema: Object.freeze({
    id: 'cinema',
    islandId: 'kalimantan',
    icon: '🦋',
    motif: 'butterfly',
    keyword: 'Kupu-Kupu',
    accentHex: '#f43f5e',
    bgHex: '#4c0519',
  }),
  'spot-airship': Object.freeze({
    id: 'spot-airship',
    islandId: 'kalimantan',
    icon: '🪁',
    motif: 'kite',
    keyword: 'Layang-Layang',
    accentHex: '#818cf8',
    bgHex: '#1e1b4b',
  }),

  // --- PULAU SULAWESI (Perkakas, Teknik & Bahari) ---
  'taman-lentera': Object.freeze({
    id: 'taman-lentera',
    islandId: 'sulawesi',
    icon: '🏮',
    motif: 'lantern',
    keyword: 'Lentera',
    accentHex: '#fbbf24',
    bgHex: '#451a03',
  }),
  'hanggar-arcade': Object.freeze({
    id: 'hanggar-arcade',
    islandId: 'sulawesi',
    icon: '🎲',
    motif: 'dice',
    keyword: 'Dadu',
    accentHex: '#c084fc',
    bgHex: '#3b0764',
  }),
  bengkel: Object.freeze({
    id: 'bengkel',
    islandId: 'sulawesi',
    icon: '🔧',
    motif: 'wrench',
    keyword: 'Kunci Pas',
    accentHex: '#fb923c',
    bgHex: '#7c2d12',
  }),
  'pelabuhan-sulawesi': Object.freeze({
    id: 'pelabuhan-sulawesi',
    islandId: 'sulawesi',
    icon: '☸️',
    motif: 'helm',
    keyword: 'Kemudi Kapal',
    accentHex: '#0ea5e9',
    bgHex: '#0c4a6e',
  }),

  // --- KEPULAUAN NUSA TENGGARA (Benda Langit & Antariksa) ---
  'ntt-roket': Object.freeze({
    id: 'ntt-roket',
    islandId: 'nusa-tenggara',
    icon: '☄️',
    motif: 'comet',
    keyword: 'Komet',
    accentHex: '#fb923c',
    bgHex: '#7c2d12',
  }),
  'ntt-planet-alien': Object.freeze({
    id: 'ntt-planet-alien',
    islandId: 'nusa-tenggara',
    icon: '🌙',
    motif: 'crescent',
    keyword: 'Bulan Sabit',
    accentHex: '#2dd4bf',
    bgHex: '#134e4a',
  }),
  'ntt-dataran-terbang': Object.freeze({
    id: 'ntt-dataran-terbang',
    islandId: 'nusa-tenggara',
    icon: '⭐',
    motif: 'star',
    keyword: 'Bintang Emas',
    accentHex: '#facc15',
    bgHex: '#422006',
  }),
  'ntt-pangkalan-orbit': Object.freeze({
    id: 'ntt-pangkalan-orbit',
    islandId: 'nusa-tenggara',
    icon: '🔭',
    motif: 'telescope',
    keyword: 'Teleskop',
    accentHex: '#38bdf8',
    bgHex: '#0c4a6e',
  }),

  // --- PULAU MALUKU (Simbol Elemen & Dimensi) ---
  'maluku-tanah': Object.freeze({
    id: 'maluku-tanah',
    islandId: 'maluku',
    icon: '⛰️',
    motif: 'mountain',
    keyword: 'Batu Akar',
    accentHex: '#f59e0b',
    bgHex: '#451a03',
  }),
  'maluku-air': Object.freeze({
    id: 'maluku-air',
    islandId: 'maluku',
    icon: '💧',
    motif: 'droplet',
    keyword: 'Tetes Tirta',
    accentHex: '#22d3ee',
    bgHex: '#164e63',
  }),
  'maluku-api': Object.freeze({
    id: 'maluku-api',
    islandId: 'maluku',
    icon: '🔥',
    motif: 'flame',
    keyword: 'Obor Bara',
    accentHex: '#fb7185',
    bgHex: '#4c0519',
  }),
  'maluku-angin': Object.freeze({
    id: 'maluku-angin',
    islandId: 'maluku',
    icon: '🪶',
    motif: 'feather',
    keyword: 'Bulu Angin',
    accentHex: '#e2e8f0',
    bgHex: '#1e293b',
  }),
  'maluku-eter': Object.freeze({
    id: 'maluku-eter',
    islandId: 'maluku',
    icon: '🌀',
    motif: 'spiral',
    keyword: 'Spiral Eter',
    accentHex: '#c084fc',
    bgHex: '#2e1065',
  }),

  // --- PULAU SUMATRA (Lanskap & Kehidupan) ---
  'sumatra-sawah-kebun': Object.freeze({
    id: 'sumatra-sawah-kebun',
    islandId: 'sumatra',
    icon: '🌾',
    motif: 'rice',
    keyword: 'Padi Emas',
    accentHex: '#a3e635',
    bgHex: '#1a2e05',
  }),
  'sumatra-kota-teknologi': Object.freeze({
    id: 'sumatra-kota-teknologi',
    islandId: 'sumatra',
    icon: '🔋',
    motif: 'chip',
    keyword: 'Chip Surya',
    accentHex: '#22d3ee',
    bgHex: '#083344',
  }),
  'sumatra-kabin-pegunungan': Object.freeze({
    id: 'sumatra-kabin-pegunungan',
    islandId: 'sumatra',
    icon: '🌲',
    motif: 'pine',
    keyword: 'Pinus',
    accentHex: '#10b981',
    bgHex: '#064e3b',
  }),
  'sumatra-oasis-gurun': Object.freeze({
    id: 'sumatra-oasis-gurun',
    islandId: 'sumatra',
    icon: '🌵',
    motif: 'cactus',
    keyword: 'Kaktus',
    accentHex: '#f59e0b',
    bgHex: '#451a03',
  }),

  // --- PULAU PAPUA (Puncak, Perisai & Gerbang) ---
  'papua-monumen': Object.freeze({
    id: 'papua-monumen',
    islandId: 'papua',
    icon: '🧭',
    motif: 'compass',
    keyword: 'Kompas Relik',
    accentHex: '#2dd4bf',
    bgHex: '#134e4a',
  }),
  'papua-benteng-hunter': Object.freeze({
    id: 'papua-benteng-hunter',
    islandId: 'papua',
    icon: '🛡️',
    motif: 'shield',
    keyword: 'Perisai',
    accentHex: '#10b981',
    bgHex: '#064e3b',
  }),
  'papua-dimensi-neraka': Object.freeze({
    id: 'papua-dimensi-neraka',
    islandId: 'papua',
    icon: '🌋',
    motif: 'volcano',
    keyword: 'Kawah Bara',
    accentHex: '#f43f5e',
    bgHex: '#4c0519',
  }),
  'papua-dimensi-surga': Object.freeze({
    id: 'papua-dimensi-surga',
    islandId: 'papua',
    icon: '👑',
    motif: 'crown',
    keyword: 'Mahkota',
    accentHex: '#fbbf24',
    bgHex: '#451a03',
  }),
});

export function getIslandSymbol(islandId) {
  const clean = String(islandId || '').trim().toLowerCase();
  return ISLAND_SYMBOLS[clean] || ISLAND_SYMBOLS.bali;
}

export function getSpotSymbol(landmarkId) {
  const clean = String(landmarkId || '').trim().toLowerCase();
  return SPOT_SYMBOLS[clean] || null;
}

function traceShieldPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.92, cy - r * 0.88, cx + r * 0.92, cy - r * 0.14);
  ctx.quadraticCurveTo(cx + r * 0.88, cy + r * 0.64, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.88, cy + r * 0.64, cx - r * 0.92, cy - r * 0.14);
  ctx.quadraticCurveTo(cx - r * 0.92, cy - r * 0.88, cx, cy - r);
  ctx.closePath();
}

/**
 * Helper prosedural Canvas 2D untuk menggambar lencana / medalion lambang asosiasi
 * yang tajam dan terbaca jelas di PC maupun layar HP (lingkaran untuk spot, perisai untuk pulau).
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} options
 * @param {number} options.cx - Pusat X
 * @param {number} options.cy - Pusat Y
 * @param {number} options.radius - Jari-jari medalion
 * @param {object|null} options.symbol - Entri dari `ISLAND_SYMBOLS` atau `SPOT_SYMBOLS`
 * @param {string} [options.fallbackIcon] - Ikon cadangan bila `symbol` null
 * @param {string} [options.accentHex] - Override warna aksen bingkai
 * @param {'circle'|'shield'} [options.shape] - Bentuk bingkai (`'shield'` default untuk pulau, `'circle'` untuk spot)
 */
export function drawAssociationBadge(
  ctx,
  {
    cx = 64,
    cy = 64,
    radius = 44,
    symbol = null,
    fallbackIcon = '🏝️',
    accentHex = '',
    shape = '',
  } = {}
) {
  const resolvedAccent = accentHex || symbol?.accentHex || '#38bdf8';
  const resolvedBg = symbol?.bgHex || '#0f172a';
  const resolvedIcon = symbol?.icon || fallbackIcon || '🏝️';
  const resolvedShape = shape || (symbol?.kind === 'island' ? 'shield' : 'circle');

  ctx.save();

  // 1. Latar medalion bergradasi lembut agar ikon sangat kontras
  const grad = ctx.createRadialGradient(cx, cy - radius * 0.25, radius * 0.1, cx, cy, radius * 1.05);
  grad.addColorStop(0, resolvedBg);
  grad.addColorStop(1, '#0b1120');

  if (resolvedShape === 'shield') {
    traceShieldPath(ctx, cx, cy, radius);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // 2. Bingkai luar aksen tegas
  ctx.lineWidth = Math.max(3, Math.round(radius * 0.1));
  ctx.strokeStyle = resolvedAccent;
  ctx.stroke();

  // 3. Cincin dalam tipis bercahaya
  if (resolvedShape === 'shield') {
    traceShieldPath(ctx, cx, cy, radius * 0.84);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.84, 0, Math.PI * 2);
  }
  ctx.lineWidth = Math.max(1.5, radius * 0.04);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
  ctx.stroke();

  // 4. Ikon objek konkret di pusat medalion
  const fontSize = Math.round(radius * 1.14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${fontSize}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
  ctx.fillText(resolvedIcon, cx, cy + Math.round(radius * 0.05));

  ctx.restore();
}

function escapeSvgText(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Helper emblem SVG inline ultra-ringan untuk UI 2D (`modal-nusantara.js`), 0 gambar eksternal.
 */
export function renderAssociationBadgeSvg(
  symbol,
  { size = 34, shape = '', fallbackIcon = '🏝️', title = '' } = {}
) {
  const accent = escapeSvgText(symbol?.accentHex || '#38bdf8');
  const bg = escapeSvgText(symbol?.bgHex || '#0f172a');
  const icon = escapeSvgText(symbol?.icon || fallbackIcon);
  const resolvedShape = shape || (symbol?.kind === 'island' ? 'shield' : 'circle');
  const ariaTitle = escapeSvgText(title || symbol?.keyword || '');

  const frameMarkup =
    resolvedShape === 'shield'
      ? `<path d="M 24 3 Q 43 6 43 21 Q 42 38 24 45 Q 6 38 5 21 Q 5 6 24 3 Z" fill="${bg}" stroke="${accent}" stroke-width="3" />
         <path d="M 24 7 Q 39 9.5 39 21 Q 38 34.5 24 40.5 Q 10 34.5 9 21 Q 9 9.5 24 7 Z" fill="none" stroke="rgba(248,250,252,0.28)" stroke-width="1.2" />`
      : `<circle cx="24" cy="24" r="21" fill="${bg}" stroke="${accent}" stroke-width="3" />
         <circle cx="24" cy="24" r="17.5" fill="none" stroke="rgba(248,250,252,0.28)" stroke-width="1.2" />`;

  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" class="shrink-0" role="img" aria-label="${ariaTitle}">
    ${frameMarkup}
    <text x="24" y="25.5" text-anchor="middle" dominant-baseline="central" font-size="22">${icon}</text>
  </svg>`;
}
