/**
 * Generator Identitas Visual Otomatis & Preset Personalisasi Ringan (Zero-Upload).
 *
 * Menggunakan hash deterministik (FNV-1a 32-bit) berbasis `slug` atau `ownerId`
 * rumah agar setiap rumah langsung memiliki tema unik (warna tembok, nuansa
 * langit, dan Emblem Emoji) tanpa memerlukan upload file gambar eksternal.
 */

export const WALL_PALETTE = Object.freeze([
  { id: 'krem-hangat', label: 'Krem Hangat', hex: '#f1e9da' },
  { id: 'persik-lembut', label: 'Persik Lembut', hex: '#f6d8c3' },
  { id: 'hijau-sage', label: 'Hijau Sage', hex: '#dce7d5' },
  { id: 'biru-kabut', label: 'Biru Kabut', hex: '#dbe8f4' },
  { id: 'lavender-tipis', label: 'Lavender Tipis', hex: '#e6e0f2' },
  { id: 'pasir-emas', label: 'Pasir Emas', hex: '#efe2ba' },
  { id: 'batu-terang', label: 'Batu Terang', hex: '#e5e7eb' },
  { id: 'mawar-lembut', label: 'Mawar Lembut', hex: '#f2dce0' },
]);

export const SKY_PALETTE = Object.freeze([
  { id: 'langit-cerah', label: 'Langit Cerah', hex: '#93c5fd', fogHex: '#bfdbfe' },
  { id: 'pagi-sejuk', label: 'Pagi Sejuk', hex: '#a5f3fc', fogHex: '#cffafe' },
  { id: 'senja-hangat', label: 'Senja Hangat', hex: '#fdba74', fogHex: '#fed7aa' },
  { id: 'lembayung', label: 'Lembayung', hex: '#c4b5fd', fogHex: '#ddd6fe' },
  { id: 'fajar-merona', label: 'Fajar Merona', hex: '#fda4af', fogHex: '#fecdd3' },
  { id: 'malam-tenang', label: 'Malam Tenang', hex: '#1e293b', fogHex: '#334155' },
]);

export const DEFAULT_FENCE_COLOR = '#94a3b8';

export const FENCE_PALETTE = Object.freeze([
  { id: 'batu-slate', label: 'Abu Batu', hex: '#94a3b8' },
  { id: 'putih-bersih', label: 'Putih Minimalis', hex: '#e2e8f0' },
  { id: 'krem-tropis', label: 'Krem Tropis', hex: '#e5d8c3' },
  { id: 'kayu-jati', label: 'Kayu Jati', hex: '#9a6b43' },
  { id: 'terakota', label: 'Bata Terakota', hex: '#b5654d' },
  { id: 'hijau-zaitun', label: 'Hijau Zaitun', hex: '#6b7f6b' },
  { id: 'arang-modern', label: 'Arang Modern', hex: '#475569' },
  { id: 'besi-gelap', label: 'Besi Gelap', hex: '#334155' },
]);

export const EMBLEM_PRESETS = Object.freeze([
  '🏡',
  '🌿',
  '🦉',
  '🧭',
  '🔮',
  '📚',
  '⚓',
  '🏔️',
  '☀️',
  '🌳',
  '🕊️',
  '🎨',
]);

/**
 * Hash FNV-1a 32-bit deterministik untuk mengubah string seed menjadi indeks positif.
 * @param {string} input
 * @returns {number}
 */
function hashString(input) {
  let hash = 0x811c9dc5;
  const str = String(input || 'rumah-memori');
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

/**
 * Menghasilkan identitas tema default deterministik dari `slug` atau `ownerId`.
 * @param {string} seed
 */
export function generateAutoIdentity(seed) {
  const cleanSeed = String(seed || 'rumah-demo').trim().toLowerCase() || 'rumah-demo';

  const wallIdx = hashString(`${cleanSeed}:wall`) % WALL_PALETTE.length;
  const skyIdx = hashString(`${cleanSeed}:sky`) % SKY_PALETTE.length;
  const emblemIdx = hashString(`${cleanSeed}:emblem`) % EMBLEM_PRESETS.length;

  return {
    warnaTembok: WALL_PALETTE[wallIdx].hex,
    warnaLangit: SKY_PALETTE[skyIdx].hex,
    emblemEmoji: EMBLEM_PRESETS[emblemIdx],
  };
}

/**
 * Menentukan warna kabut (fog) yang serasi dengan warna langit terpilih.
 * @param {string} skyHex
 */
export function getMatchingFogHex(skyHex) {
  const normalized = String(skyHex || '').toLowerCase();
  const preset = SKY_PALETTE.find((item) => item.hex.toLowerCase() === normalized);
  return preset ? preset.fogHex : isValidHexColor(skyHex) ? skyHex : SKY_PALETTE[0].fogHex;
}

/**
 * Menggabungkan tema otomatis dengan personalisasi pemilik yang tersimpan di Firestore.
 * @param {object | null} house
 */
export function resolveHouseIdentity(house) {
  const seed = house?.slug || house?.ownerId || 'rumah-demo';
  const auto = generateAutoIdentity(seed);
  const custom = house?.tema || {};

  const warnaTembok = isValidHexColor(custom.warnaTembok)
    ? custom.warnaTembok
    : auto.warnaTembok;
  const warnaLangit = isValidHexColor(custom.warnaLangit)
    ? custom.warnaLangit
    : auto.warnaLangit;
  const emblemEmoji =
    typeof custom.emblemEmoji === 'string' && custom.emblemEmoji.trim()
      ? custom.emblemEmoji.trim()
      : auto.emblemEmoji;

  const isCustomized = Boolean(
    custom.warnaTembok || custom.warnaLangit || custom.emblemEmoji
  );

  return {
    nama: house?.nama || house?.name || 'Rumah Memori 3D',
    warnaTembok,
    warnaLangit,
    fogHex: getMatchingFogHex(warnaLangit),
    emblemEmoji,
    isCustomized,
  };
}
