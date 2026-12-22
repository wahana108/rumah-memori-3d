/**
 * Mesin State Ephemeral Alur 3 Tahap Eksplorasi Terpadu (Fase v2.5 — Portabel di `src/game/`).
 *
 * Prinsip Desain & Isolasi:
 * - 0 Read/Write Firestore, 0 perubahan `firestore.rules` & `src/config/rumah-store.js`.
 * - Progres disimpan murni di `sessionStorage` (hilang bersih saat tab ditutup atau
 *   saat tombol Reset / Keluar Permainan ditekan).
 *
 * Alur 3 Tahap Terpadu:
 * 1. Tahap 1 (`stage === 'anomalies'`):
 *    - Sebaran serentak **25 Benda Anomali** sejak awal sesi (~17 titik area luar + ~8 titik
 *      tersembunyi di dalam ruang interior publik yang bisa diakses pengunjung).
 *    - Pemain bebas menjelajah ke mana saja dan cukup mengumpulkan **13 dari 25 benda** (`0/13` → `13/13`).
 *    - Prop 3D hanya dirender di *scene* luar atau ruang interior yang sedang aktif (0 beban di lokasi lain).
 *    - Detektor Sinyal Eksplorasi Lokal 5 tingkat:
 *      `⚡ Sangat Panas` (<10m) | `🔥 Ada Anomali di Area Ini` | `🚪 Sinyal dari Dalam Ruangan!` |
 *      `🌊 Sinyal di Pulau Ini` | `❄️ Area Ini Sudah Bersih`.
 *    - Untuk 3 penemuan awal (`0/13`–`2/13`), tampilkan 1 petunjuk nama lokasi/ruangan singkat
 *      (termasuk contoh ruang interior) agar pemain langsung paham pola permainan.
 * 2. Tahap 2 (`stage === 'treasure_hunt'`):
 *    - Dipicu otomatis saat benda ke-13 diklik → menganugerahkan **"🗺 Peta Petunjuk Harta Karun"**
 *      dan membuka Perburuan Harta Karun langsung aktif tanpa cooldown.
 * 3. Siap Tahap 3 (`stage === 'void_gate_unlocked'`):
 *    - Dipicu saat pemain menemukan & mengklaim **Peti Harta Karun** → membangunkan Void Hunter
 *      dan membuka penuh Gerbang Benteng di Pulau Papua / Monumen Papua (Tahap 3 v2.6).
 *    - Peti Harta Karun TIDAK langsung membuka Klaim Spotlight 27 Jam; hak Klaim Spotlight 27 Jam
 *      hanya terbuka resmi setelah pemain menuntaskan Tahap 3 (3/3 Suaka Yantra).
 */

import { getThemeTreasureAnchors, normalizeThemeId } from '../engine/themes.js';
import { FACILITY_CONFIGS } from '../engine/facility-scenes.js';
import { SPOT_CONFIGS } from '../engine/spots.js';
import { COSMOS_CONFIGS } from '../engine/cosmos-scenes.js';
import { DIMENSION_CONFIGS } from '../engine/dimension-scenes.js';
import { INTERIOR_TEMPLATES, resolveInteriorTemplateId } from '../engine/interiors.js';

export const TOTAL_ANOMALIES = 13; // Target jumlah benda yang perlu dikumpulkan
export const TOTAL_SPAWNED_OUTDOOR = 17; // 17 titik area luar serentak
export const TOTAL_SPAWNED_INTERIOR = 8; // 8 titik ruang interior serentak
export const TOTAL_SPAWNED_ALL = TOTAL_SPAWNED_OUTDOOR + TOTAL_SPAWNED_INTERIOR; // 25 titik serentak
export const STARTER_HINT_LIMIT = 3; // Petunjuk singkat tampil pada 0/13, 1/13, 2/13
export const VERY_HOT_DISTANCE_METERS = 10;

const SESSION_STORAGE_KEY = 'rumah_memori_game_3stage_v25';

export const ANOMALY_RELICS = Object.freeze([
  Object.freeze({ num: 1, name: 'Kristal Zamrud Purba', colorHex: '#2dd4bf', colorNum: 0x2dd4bf, ringHex: 0xfef08a }),
  Object.freeze({ num: 2, name: 'Prisma Langit Biru', colorHex: '#38bdf8', colorNum: 0x38bdf8, ringHex: 0xe0f2fe }),
  Object.freeze({ num: 3, name: 'Inti Ametis Astral', colorHex: '#a78bfa', colorNum: 0xa78bfa, ringHex: 0xf0abfc }),
  Object.freeze({ num: 4, name: 'Bara Rubi Nusantara', colorHex: '#fb7185', colorNum: 0xfb7185, ringHex: 0xfde047 }),
  Object.freeze({ num: 5, name: 'Surya Amber Kuno', colorHex: '#fbbf24', colorNum: 0xfbbf24, ringHex: 0xfef3c7 }),
  Object.freeze({ num: 6, name: 'Serpihan Giok Rimba', colorHex: '#34d399', colorNum: 0x34d399, ringHex: 0xa7f3d0 }),
  Object.freeze({ num: 7, name: 'Opal Fajar Timur', colorHex: '#f472b6', colorNum: 0xf472b6, ringHex: 0xfbcfe8 }),
  Object.freeze({ num: 8, name: 'Safir Samudra Dalam', colorHex: '#60a5fa', colorNum: 0x60a5fa, ringHex: 0x67e8f9 }),
  Object.freeze({ num: 9, name: 'Relik Nebula Ungu', colorHex: '#c084fc', colorNum: 0xc084fc, ringHex: 0x818cf8 }),
  Object.freeze({ num: 10, name: 'Api Kawah Jayawijaya', colorHex: '#fb923c', colorNum: 0xfb923c, ringHex: 0xfef08a }),
  Object.freeze({ num: 11, name: 'Kristal Daun Abadi', colorHex: '#4ade80', colorNum: 0x4ade80, ringHex: 0xd9f99d }),
  Object.freeze({ num: 12, name: 'Cermin Tirta Bintang', colorHex: '#22d3ee', colorNum: 0x22d3ee, ringHex: 0xf8fafc }),
  Object.freeze({ num: 13, name: 'Mahkota Segel Void', colorHex: '#fde047', colorNum: 0xfde047, ringHex: 0x2dd4bf }),
]);

export const PAPUA_MONUMENT_ANCHORS = Object.freeze([
  Object.freeze({ id: 'papua-plaza-timur', position: [8.4, 0.08, 3.2], areaLabel: 'pelataran timur Monumen Papua' }),
  Object.freeze({ id: 'papua-plaza-barat', position: [-8.4, 0.08, 3.2], areaLabel: 'pelataran barat Monumen Papua' }),
  Object.freeze({ id: 'papua-plaza-utara-kiri', position: [-6.8, 0.08, -7.2], areaLabel: 'dekat pilar utara kiri Monumen Papua' }),
  Object.freeze({ id: 'papua-plaza-utara-kanan', position: [6.8, 0.08, -7.2], areaLabel: 'dekat pilar utara kanan Monumen Papua' }),
]);

/**
 * 5 Tingkat Detektor Sinyal Eksplorasi Lokal (Fase v2.5)
 */
export const LOCAL_SIGNAL_META = Object.freeze({
  'very-hot': Object.freeze({
    id: 'very-hot',
    emoji: '⚡',
    label: 'Sangat Panas',
    shortHint: 'Jarak < 10m dari anomali!',
    badgeClass: 'border-amber-300 bg-rose-950/90 text-amber-100',
    dotClass: 'bg-amber-300',
    pulseClass: 'anomaly-pulse-very-hot',
  }),
  hot: Object.freeze({
    id: 'hot',
    emoji: '🔥',
    label: 'Ada Anomali di Area Ini',
    shortHint: 'Cari kristal berpendar di sekitar sini!',
    badgeClass: 'border-orange-400/75 bg-orange-950/85 text-orange-100',
    dotClass: 'bg-orange-400',
    pulseClass: 'anomaly-pulse-hot',
  }),
  'indoor-signal': Object.freeze({
    id: 'indoor-signal',
    emoji: '🚪',
    label: 'Sinyal dari Dalam Ruangan!',
    shortHint: 'Masuk lewat pintu kamar / ruang interior!',
    badgeClass: 'border-fuchsia-300/80 bg-purple-950/85 text-amber-200',
    dotClass: 'bg-fuchsia-300',
    pulseClass: 'anomaly-pulse-hot',
  }),
  warm: Object.freeze({
    id: 'warm',
    emoji: '🌊',
    label: 'Sinyal di Pulau Ini',
    shortHint: 'Masih ada anomali di lokasi lain pulau ini',
    badgeClass: 'border-cyan-300/60 bg-teal-950/80 text-amber-200',
    dotClass: 'bg-cyan-300',
    pulseClass: 'anomaly-pulse-warm',
  }),
  cold: Object.freeze({
    id: 'cold',
    emoji: '❄️',
    label: 'Area Ini Sudah Bersih',
    shortHint: 'Jelajahi pulau lain di Nusantara',
    badgeClass: 'border-sky-400/45 bg-sky-950/75 text-sky-200',
    dotClass: 'bg-sky-400',
    pulseClass: 'anomaly-pulse-cold',
  }),
});

// Alias kompatibilitas
export const RADAR_LEVEL_META = LOCAL_SIGNAL_META;

const ISLAND_LABELS = Object.freeze({
  bali: { name: 'Pulau Bali', shortName: 'Bali', emoji: '🏝️' },
  jawa: { name: 'Pulau Jawa', shortName: 'Jawa', emoji: '🌊' },
  kalimantan: { name: 'Pulau Kalimantan', shortName: 'Kalimantan', emoji: '🏔️' },
  sulawesi: { name: 'Pulau Sulawesi', shortName: 'Sulawesi', emoji: '🎡' },
  'nusa-tenggara': { name: 'Kep. Nusa Tenggara', shortName: 'Kep. NTT', emoji: '🌌' },
  maluku: { name: 'Pulau Maluku', shortName: 'Maluku', emoji: '✨' },
  sumatra: { name: 'Pulau Sumatra', shortName: 'Sumatra', emoji: '🌿' },
  papua: { name: 'Pulau Papua', shortName: 'Papua', emoji: '🗻' },
});

const SUMATRA_SHOWCASE_SPECS = Object.freeze([
  { model: 'sawah-kebun', name: 'Rumah Sawah & Kebun', shortName: 'Sawah & Kebun', emoji: '🌾' },
  { model: 'kota-teknologi', name: 'Rumah Pusat Kota Teknologi', shortName: 'Kota Teknologi', emoji: '🏙️' },
  { model: 'kabin-pegunungan', name: 'Kabin Pegunungan Pinus', shortName: 'Kabin Pegunungan', emoji: '🏔️' },
  { model: 'oasis-gurun', name: 'Rumah Oasis Gurun', shortName: 'Oasis Gurun', emoji: '🏜️' },
]);

/**
 * Katalog Lokasi Area Luar (21 lokasi di 7 pulau — 17 dipilih acak serentak tiap sesi).
 */
export const OUTDOOR_LOCATION_CATALOG = Object.freeze([
  Object.freeze({
    locationId: 'house:standar',
    kind: 'outdoor',
    stage: 'building',
    themeId: 'standar',
    houseModel: 'tropis-modern',
    islandId: 'bali',
    name: 'Rumah Utama (Standar)',
    shortName: 'Rumah Standar',
    emoji: '🏡',
    getAnchors: () => getThemeTreasureAnchors('standar'),
  }),
  // 4 Fasilitas Publik Bali & Sulawesi
  ...Object.values(FACILITY_CONFIGS).map((fac) =>
    Object.freeze({
      locationId: `facility:${fac.id}`,
      kind: 'outdoor',
      stage: 'facility',
      facilityId: fac.id,
      islandId: fac.islandId,
      name: fac.name,
      shortName: fac.shortName,
      emoji: fac.emoji,
      getAnchors: () => fac.treasureAnchors || [],
    })
  ),
  // 3 Spot Persinggahan
  ...Object.values(SPOT_CONFIGS).map((spot) =>
    Object.freeze({
      locationId: `spot:${spot.id}`,
      kind: 'outdoor',
      stage: 'spot',
      spotId: spot.id,
      islandId: spot.id === 'spot-airship' ? 'kalimantan' : 'jawa',
      name: spot.name,
      shortName: spot.shortName,
      emoji: spot.emoji,
      getAnchors: () => spot.treasureAnchors || [],
    })
  ),
  // 4 Dunia Kosmos NTT
  ...Object.values(COSMOS_CONFIGS).map((cos) =>
    Object.freeze({
      locationId: `cosmos:${cos.id}`,
      kind: 'outdoor',
      stage: 'cosmos',
      cosmosId: cos.id,
      islandId: 'nusa-tenggara',
      name: cos.name,
      shortName: cos.shortName,
      emoji: cos.emoji,
      getAnchors: () => cos.treasureAnchors || [],
    })
  ),
  // 5 Dimensi Maluku
  ...Object.values(DIMENSION_CONFIGS).map((dim) =>
    Object.freeze({
      locationId: `dimension:${dim.id}`,
      kind: 'outdoor',
      stage: 'dimension',
      dimensionId: dim.id,
      islandId: 'maluku',
      name: dim.name,
      shortName: dim.shortName,
      emoji: dim.emoji,
      getAnchors: () => dim.treasureAnchors || [],
    })
  ),
  // 4 Showcase Sumatra
  ...SUMATRA_SHOWCASE_SPECS.map((spec) =>
    Object.freeze({
      locationId: `showcase:${spec.model}`,
      kind: 'outdoor',
      stage: 'building',
      themeId: 'standar',
      houseModel: spec.model,
      islandId: 'sumatra',
      name: spec.name,
      shortName: spec.shortName,
      emoji: spec.emoji,
      getAnchors: () => getThemeTreasureAnchors('standar'),
    })
  ),
]);

function getSafeInteriorAnchors(templateId) {
  const tpl = INTERIOR_TEMPLATES[resolveInteriorTemplateId(templateId)];
  if (!tpl?.treasureAnchors?.length) {
    return [{ id: `${templateId}-fallback`, position: [2.0, 0.05, 1.8], areaLabel: 'sudut ruangan interior' }];
  }
  return tpl.treasureAnchors;
}

/**
 * Katalog Ruang Interior Publik yang Dapat Diakses Pengunjung (12 ruangan — 8 dipilih acak serentak tiap sesi).
 * Setiap entri memetakan `parentLocationId` & `islandId` agar Detektor `🚪 Sinyal dari Dalam Ruangan!` akurat.
 */
export const INTERIOR_LOCATION_CATALOG = Object.freeze([
  Object.freeze({
    locationId: 'interior:standar:lantai2-publik',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-kamar',
    roomId: 'lantai2-publik',
    parentThemeId: 'standar',
    parentHouseModel: 'tropis-modern',
    parentLocationId: 'house:standar',
    islandId: 'bali',
    name: 'Kamar Publik Lt. 2 (Rumah Standar)',
    shortName: 'Kamar Lt. 2 Standar',
    emoji: '🛏️',
    getAnchors: () => getSafeInteriorAnchors('interior-kamar'),
  }),
  Object.freeze({
    locationId: 'interior:facility:bali-sekolah:kelas',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-kelas',
    roomId: 'lantai2-publik',
    parentFacilityId: 'bali-sekolah',
    parentLocationId: 'facility:bali-sekolah',
    islandId: 'bali',
    name: 'Ruang Kelas 3D (Gedung Sekolah)',
    shortName: 'Ruang Kelas 3D',
    emoji: '🏫',
    getAnchors: () => getSafeInteriorAnchors('interior-kelas'),
  }),
  Object.freeze({
    locationId: 'interior:perahu-laut:lantai2-publik',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-kapal',
    roomId: 'lantai2-publik',
    parentThemeId: 'perahu-laut',
    parentLocationId: 'theme:perahu-laut',
    islandId: 'jawa',
    name: 'Kabin Kapal Lt. 2 (Perahu Laut)',
    shortName: 'Kabin Kapal Lt. 2',
    emoji: '⛵',
    getAnchors: () => getSafeInteriorAnchors('interior-kapal'),
  }),
  Object.freeze({
    locationId: 'interior:bawah-air:lantai2-publik',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-bawah-air',
    roomId: 'lantai2-publik',
    parentThemeId: 'bawah-air',
    parentLocationId: 'theme:bawah-air',
    islandId: 'jawa',
    name: 'Kapsul Laut Lt. 2 (Bawah Air)',
    shortName: 'Kapsul Laut Lt. 2',
    emoji: '🫧',
    getAnchors: () => getSafeInteriorAnchors('interior-bawah-air'),
  }),
  Object.freeze({
    locationId: 'interior:balon-angkasa:lantai2-publik',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-balon',
    roomId: 'lantai2-publik',
    parentThemeId: 'balon-angkasa',
    parentLocationId: 'theme:balon-angkasa',
    islandId: 'kalimantan',
    name: 'Kabin Gondola Lt. 2 (Balon Angkasa)',
    shortName: 'Kabin Gondola Lt. 2',
    emoji: '🎈',
    getAnchors: () => getSafeInteriorAnchors('interior-balon'),
  }),
  Object.freeze({
    locationId: 'interior:gua-basement:basement-1',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-gua',
    roomId: 'basement-kiri-1',
    parentThemeId: 'gua-basement',
    parentLocationId: 'theme:gua-basement',
    islandId: 'kalimantan',
    name: 'Ruang Batu Gua (Lorong Basement)',
    shortName: 'Ruang Batu Gua',
    emoji: '🪨',
    getAnchors: () => getSafeInteriorAnchors('interior-gua'),
  }),
  Object.freeze({
    locationId: 'interior:luar-angkasa:lantai2-publik',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-orbit',
    roomId: 'lantai2-publik',
    parentThemeId: 'luar-angkasa',
    parentLocationId: 'theme:luar-angkasa',
    islandId: 'nusa-tenggara',
    name: 'Kabin Orbit Lt. 2 (Luar Angkasa)',
    shortName: 'Kabin Orbit Lt. 2',
    emoji: '🚀',
    getAnchors: () => getSafeInteriorAnchors('interior-orbit'),
  }),
  Object.freeze({
    locationId: 'interior:landmark:kalimantan-cinema',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'cinema',
    landmarkId: 'cinema',
    parentLocationId: 'island:kalimantan',
    islandId: 'kalimantan',
    name: 'Ruang Gedung Cinema (Kalimantan)',
    shortName: 'Interior Cinema',
    emoji: '🎬',
    getAnchors: () => getSafeInteriorAnchors('interior-cinema'),
  }),
  Object.freeze({
    locationId: 'interior:landmark:sulawesi-taman-lentera',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'lentera',
    landmarkId: 'taman-lentera',
    parentLocationId: 'island:sulawesi',
    islandId: 'sulawesi',
    name: 'Ruang Taman Lentera (Sulawesi)',
    shortName: 'Interior Lentera',
    emoji: '🏮',
    getAnchors: () => getSafeInteriorAnchors('interior-cinema'),
  }),
  Object.freeze({
    locationId: 'interior:landmark:sulawesi-hanggar-arcade',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'arcade',
    landmarkId: 'hanggar-arcade',
    parentLocationId: 'island:sulawesi',
    islandId: 'sulawesi',
    name: 'Ruang Hanggar Arcade (Sulawesi)',
    shortName: 'Interior Arcade',
    emoji: '🕹️',
    getAnchors: () => getSafeInteriorAnchors('interior-cinema'),
  }),
  Object.freeze({
    locationId: 'interior:sumatra:sawah-kebun',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-kamar',
    roomId: 'lantai2-publik',
    parentThemeId: 'standar',
    parentHouseModel: 'sawah-kebun',
    parentLocationId: 'showcase:sawah-kebun',
    islandId: 'sumatra',
    name: 'Kamar Lt. 2 (Rumah Sawah & Kebun)',
    shortName: 'Kamar Sawah & Kebun',
    emoji: '🌾',
    getAnchors: () => getSafeInteriorAnchors('interior-kamar'),
  }),
  Object.freeze({
    locationId: 'interior:sumatra:kota-teknologi',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-kamar',
    roomId: 'lantai2-publik',
    parentThemeId: 'standar',
    parentHouseModel: 'kota-teknologi',
    parentLocationId: 'showcase:kota-teknologi',
    islandId: 'sumatra',
    name: 'Kamar Lt. 2 (Kota Teknologi)',
    shortName: 'Kamar Kota Teknologi',
    emoji: '🏙️',
    getAnchors: () => getSafeInteriorAnchors('interior-kamar'),
  }),
]);

export const HUNT_LOCATION_CATALOG = Object.freeze([
  ...OUTDOOR_LOCATION_CATALOG,
  ...INTERIOR_LOCATION_CATALOG,
]);

const CATALOG_BY_ID = new Map(HUNT_LOCATION_CATALOG.map((loc) => [loc.locationId, loc]));

export function getHuntLocationById(locationId) {
  return CATALOG_BY_ID.get(String(locationId || '')) || null;
}

export function getIslandMetaForHunt(islandId) {
  return ISLAND_LABELS[islandId] || { name: 'Nusantara', shortName: 'Nusantara', emoji: '🏝️' };
}

export function getAnomalyRelicMeta(num) {
  const idx = ((Math.max(1, Number(num) || 1) - 1) % ANOMALY_RELICS.length + ANOMALY_RELICS.length) % ANOMALY_RELICS.length;
  return ANOMALY_RELICS[idx];
}

function shuffleCopy(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function distSq3(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length < 3 || b.length < 3) return Infinity;
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return dx * dx + dy * dy + dz * dz;
}

export function pickSafeAnchor(anchors, { preferredAnchorId = '', avoidPosition = null, random = true } = {}) {
  const list = Array.isArray(anchors) ? anchors.filter((a) => Array.isArray(a?.position) && a.position.length === 3) : [];
  if (list.length === 0) {
    return { id: 'fallback-anomaly', position: [2.4, 0.08, 2.2], areaLabel: 'area terbuka' };
  }

  const MIN_SEP_SQ = 2.6 * 2.6;
  const safeList = avoidPosition
    ? list.filter((a) => distSq3(a.position, avoidPosition) >= MIN_SEP_SQ)
    : list;
  const pool = safeList.length > 0 ? safeList : list;

  if (preferredAnchorId) {
    const exact = pool.find((a) => a.id === preferredAnchorId);
    if (exact) return exact;
  }

  if (random) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return pool[0];
}

/**
 * Mengacak & menempatkan 25 Benda Anomali secara serentak sejak awal sesi:
 * - 17 titik di area luar (termasuk peluang tinggi di Rumah Standar awal agar langsung terasa)
 * - 8 titik di dalam ruang interior publik (termasuk Kamar Lt. 2 Standar atau Ruang Kelas 3D)
 */
function generateSimultaneousSpawns() {
  // Pastikan Rumah Standar (outdoor) dan minimal 1 interior Bali (Kamar Standar atau Kelas 3D) ikut diacak dalam paket 25 titik
  const mustOutdoor = OUTDOOR_LOCATION_CATALOG.filter((l) => l.locationId === 'house:standar');
  const otherOutdoor = shuffleCopy(
    OUTDOOR_LOCATION_CATALOG.filter((l) => l.locationId !== 'house:standar')
  );
  const pickedOutdoor = [...mustOutdoor, ...otherOutdoor].slice(0, TOTAL_SPAWNED_OUTDOOR);

  const baliInteriors = shuffleCopy(
    INTERIOR_LOCATION_CATALOG.filter(
      (l) =>
        l.locationId === 'interior:standar:lantai2-publik' ||
        l.locationId === 'interior:facility:bali-sekolah:kelas'
    )
  );
  // Jaminan v2.6.3: Gua / Basement SELALU mendapat minimal 1 titik dari 25 Benda Anomali di setiap sesi baru!
  const guaInterior = INTERIOR_LOCATION_CATALOG.filter(
    (l) => l.locationId === 'interior:gua-basement:basement-1'
  );
  const mustInterior = [...guaInterior, ...baliInteriors.slice(0, 1)];
  const mustInteriorIds = new Set(mustInterior.map((l) => l.locationId));
  const otherInterior = shuffleCopy(
    INTERIOR_LOCATION_CATALOG.filter((l) => !mustInteriorIds.has(l.locationId))
  );
  const pickedInterior = [...mustInterior, ...otherInterior].slice(0, TOTAL_SPAWNED_INTERIOR);

  const combined = shuffleCopy([...pickedOutdoor, ...pickedInterior]);
  return combined.map((loc, idx) => {
    const anchor = pickSafeAnchor(loc.getAnchors(), { random: true });
    return {
      spawnId: `anom-${idx + 1}-${loc.locationId}`,
      relicNum: (idx % TOTAL_ANOMALIES) + 1,
      kind: loc.kind, // 'outdoor' | 'interior'
      locationId: loc.locationId,
      parentLocationId: loc.parentLocationId || '',
      islandId: loc.islandId,
      anchorId: anchor.id,
      anchorAreaLabel: anchor.areaLabel || '',
      collected: false,
    };
  });
}

function createInitialState({ dismissed = false } = {}) {
  return {
    stage: 'anomalies', // 'anomalies' | 'treasure_hunt' | 'void_gate_unlocked'
    dismissed: Boolean(dismissed),
    foundCount: 0,
    spawns: generateSimultaneousSpawns(),
    discovered: [], // Array of { num, relicName, colorHex, kind, locationName, islandName, foundAt }
    stage2StartedAt: 0,
    voidGateUnlockedAt: 0,
  };
}

function readStateFromSession() {
  try {
    const raw = window.sessionStorage?.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      writeStateToSession(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.spawns) || parsed.spawns.length < TOTAL_ANOMALIES) {
      const fresh = createInitialState();
      writeStateToSession(fresh);
      return fresh;
    }
    const validStage = ['anomalies', 'treasure_hunt', 'void_gate_unlocked'].includes(parsed.stage)
      ? parsed.stage
      : 'anomalies';
    const foundCount = Math.max(0, Math.min(TOTAL_ANOMALIES, Number(parsed.foundCount) || 0));
    return {
      stage: validStage,
      dismissed: Boolean(parsed.dismissed),
      foundCount,
      spawns: parsed.spawns,
      discovered: Array.isArray(parsed.discovered) ? parsed.discovered : [],
      stage2StartedAt: Number(parsed.stage2StartedAt) || 0,
      voidGateUnlockedAt: Number(parsed.voidGateUnlockedAt) || 0,
    };
  } catch {
    return createInitialState();
  }
}

function writeStateToSession(state) {
  try {
    window.sessionStorage?.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
}

/**
 * Menyelesaikan konteks lokasi pemain saat ini — mencakup SEMUA scene luar & ruang interior!
 */
export function resolvePlayerLocationContext({
  activeStage = 'building',
  activeIslandId = 'bali',
  activeSpotId = '',
  activeFacilityId = '',
  activeCosmosId = '',
  activeDimensionId = '',
  activeThemeId = 'standar',
  activeHouseModel = '',
  activeTerritoryId = 'rumah',
  activeInteriorContext = null,
  isDemoHouse = true,
} = {}) {
  if (activeStage === 'island') {
    return {
      stage: 'island',
      kind: 'island',
      islandId: String(activeIslandId || 'bali'),
      locationId: `island:${String(activeIslandId || 'bali')}`,
      displayName: getIslandMetaForHunt(activeIslandId).name,
      isValidSpawnScene: false,
      anchors: [],
    };
  }

  if (activeStage === 'interior' && activeInteriorContext) {
    const tplId = resolveInteriorTemplateId(activeInteriorContext.templateId);
    const cleanModel = String(activeHouseModel || '').trim().toLowerCase();

    let interiorLocId = '';
    let islandId = String(activeIslandId || 'bali');

    if (tplId === 'interior-cinema') {
      const variant = String(activeInteriorContext.variant || 'cinema').toLowerCase();
      if (variant === 'lentera') {
        interiorLocId = 'interior:landmark:sulawesi-taman-lentera';
        islandId = 'sulawesi';
      } else if (variant === 'arcade') {
        interiorLocId = 'interior:landmark:sulawesi-hanggar-arcade';
        islandId = 'sulawesi';
      } else {
        interiorLocId = 'interior:landmark:kalimantan-cinema';
        islandId = 'kalimantan';
      }
    } else if (tplId === 'interior-kelas') {
      interiorLocId = 'interior:facility:bali-sekolah:kelas';
      islandId = 'bali';
    } else if (tplId === 'interior-gua') {
      interiorLocId = 'interior:gua-basement:basement-1';
      islandId = 'kalimantan';
    } else if (tplId === 'interior-kapal') {
      interiorLocId = 'interior:perahu-laut:lantai2-publik';
      islandId = 'jawa';
    } else if (tplId === 'interior-bawah-air') {
      interiorLocId = 'interior:bawah-air:lantai2-publik';
      islandId = 'jawa';
    } else if (tplId === 'interior-balon') {
      interiorLocId = 'interior:balon-angkasa:lantai2-publik';
      islandId = 'kalimantan';
    } else if (tplId === 'interior-orbit') {
      interiorLocId = 'interior:luar-angkasa:lantai2-publik';
      islandId = 'nusa-tenggara';
    } else if (tplId === 'interior-kamar') {
      if (cleanModel === 'sawah-kebun') {
        interiorLocId = 'interior:sumatra:sawah-kebun';
        islandId = 'sumatra';
      } else if (cleanModel === 'kota-teknologi') {
        interiorLocId = 'interior:sumatra:kota-teknologi';
        islandId = 'sumatra';
      } else {
        interiorLocId = 'interior:standar:lantai2-publik';
        islandId = 'bali';
      }
    }

    const catalogEntry = getHuntLocationById(interiorLocId);
    return {
      stage: 'interior',
      kind: 'interior',
      templateId: tplId,
      islandId,
      locationId: interiorLocId,
      displayName: catalogEntry?.name || 'Ruang Interior 3D',
      isValidSpawnScene: Boolean(interiorLocId),
      anchors: getSafeInteriorAnchors(tplId),
    };
  }

  if (activeStage === 'papua-monument') {
    return {
      stage: 'papua-monument',
      kind: 'outdoor',
      islandId: 'papua',
      locationId: 'game:papua-monumen',
      displayName: 'Monumen Perburuan Papua',
      isValidSpawnScene: true,
      anchors: PAPUA_MONUMENT_ANCHORS,
    };
  }

  if (activeStage === 'facility' && activeFacilityId && FACILITY_CONFIGS[activeFacilityId]) {
    const fac = FACILITY_CONFIGS[activeFacilityId];
    return {
      stage: 'facility',
      kind: 'outdoor',
      islandId: fac.islandId,
      locationId: `facility:${fac.id}`,
      displayName: fac.name,
      isValidSpawnScene: true,
      anchors: fac.treasureAnchors || [],
    };
  }

  if (activeStage === 'spot' && activeSpotId && SPOT_CONFIGS[activeSpotId]) {
    const spot = SPOT_CONFIGS[activeSpotId];
    return {
      stage: 'spot',
      kind: 'outdoor',
      islandId: spot.id === 'spot-airship' ? 'kalimantan' : 'jawa',
      locationId: `spot:${spot.id}`,
      displayName: spot.name,
      isValidSpawnScene: true,
      anchors: spot.treasureAnchors || [],
    };
  }

  if (activeStage === 'cosmos' && activeCosmosId && COSMOS_CONFIGS[activeCosmosId]) {
    const cos = COSMOS_CONFIGS[activeCosmosId];
    return {
      stage: 'cosmos',
      kind: 'outdoor',
      islandId: 'nusa-tenggara',
      locationId: `cosmos:${cos.id}`,
      displayName: cos.name,
      isValidSpawnScene: true,
      anchors: cos.treasureAnchors || [],
    };
  }

  if (activeStage === 'dimension' && activeDimensionId && DIMENSION_CONFIGS[activeDimensionId]) {
    const dim = DIMENSION_CONFIGS[activeDimensionId];
    return {
      stage: 'dimension',
      kind: 'outdoor',
      islandId: 'maluku',
      locationId: `dimension:${dim.id}`,
      displayName: dim.name,
      isValidSpawnScene: true,
      anchors: dim.treasureAnchors || [],
    };
  }

  // Stage 'building'
  const normTheme = normalizeThemeId(activeThemeId);
  const cleanModel = String(activeHouseModel || '').trim().toLowerCase();
  const isSumatraModel = SUMATRA_SHOWCASE_SPECS.some((s) => s.model === cleanModel);

  if (normTheme === 'standar') {
    if (isSumatraModel && isDemoHouse) {
      const spec = SUMATRA_SHOWCASE_SPECS.find((s) => s.model === cleanModel);
      return {
        stage: 'building',
        kind: 'outdoor',
        islandId: 'sumatra',
        locationId: `showcase:${cleanModel}`,
        displayName: spec?.name || 'Rumah Sumatra',
        isValidSpawnScene: activeTerritoryId === 'rumah',
        anchors: getThemeTreasureAnchors('standar'),
      };
    }
    return {
      stage: 'building',
      kind: 'outdoor',
      islandId: isSumatraModel ? 'sumatra' : 'bali',
      locationId: 'house:standar',
      displayName: 'Rumah Standar',
      isValidSpawnScene: activeTerritoryId === 'rumah',
      anchors: getThemeTreasureAnchors('standar'),
    };
  }

  const themeIsland =
    normTheme === 'perahu-laut' || normTheme === 'bawah-air'
      ? 'jawa'
      : normTheme === 'balon-angkasa' || normTheme === 'gua-basement'
        ? 'kalimantan'
        : normTheme === 'luar-angkasa'
          ? 'nusa-tenggara'
          : 'bali';

  return {
    stage: 'building',
    kind: 'outdoor',
    islandId: themeIsland,
    locationId: `theme:${normTheme}`,
    displayName: `Rumah ${normTheme}`,
    isValidSpawnScene: activeTerritoryId === 'rumah',
    anchors: getThemeTreasureAnchors(normTheme),
  };
}

/**
 * Factory pengelola state 3 Tahap Eksplorasi Terpadu (portabel & terisolasi di `src/game/`).
 */
export function createAnomalyHuntController({ onChange = () => {} } = {}) {
  let state = readStateFromSession();

  function persistAndNotify(reason = 'update') {
    writeStateToSession(state);
    onChange(getSnapshot(), reason);
  }

  function enrichSpawn(rawSpawn) {
    if (!rawSpawn) return null;
    const location = getHuntLocationById(rawSpawn.locationId);
    if (!location) return null;
    const islandMeta = getIslandMetaForHunt(location.islandId);
    const relic = getAnomalyRelicMeta(rawSpawn.relicNum);
    return {
      ...rawSpawn,
      location,
      islandMeta,
      relic,
    };
  }

  function getRemainingSpawns() {
    return state.spawns
      .filter((s) => !s.collected)
      .map(enrichSpawn)
      .filter(Boolean);
  }

  /**
   * Memilih 1 petunjuk lokasi/ruangan singkat untuk 3 penemuan awal (0/13, 1/13, 2/13).
   * Pada 1/13, memprioritaskan lokasi `[Interior]` agar pemain baru sadar benda juga tersembunyi di dalam ruangan!
   */
  function getStarterHint(remainingSpawns) {
    if (state.stage !== 'anomalies' || state.dismissed || state.foundCount >= STARTER_HINT_LIMIT) {
      return null;
    }
    if (!remainingSpawns.length) return null;

    if (state.foundCount === 1) {
      const indoorPick = remainingSpawns.find((s) => s.kind === 'interior');
      if (indoorPick) return indoorPick;
    }
    if (state.foundCount === 0) {
      const stdPick = remainingSpawns.find((s) => s.locationId === 'house:standar');
      if (stdPick) return stdPick;
    }
    return remainingSpawns[0];
  }

  function getSnapshot() {
    const remaining = getRemainingSpawns();
    const remainingOutdoor = remaining.filter((s) => s.kind === 'outdoor');
    const remainingInterior = remaining.filter((s) => s.kind === 'interior');
    const starterHint = getStarterHint(remaining);

    return {
      stage: state.stage, // 'anomalies' | 'treasure_hunt' | 'void_gate_unlocked'
      dismissed: state.dismissed,
      foundCount: state.foundCount,
      total: TOTAL_ANOMALIES,
      totalSpawned: state.spawns.length,
      remainingCount: remaining.length,
      remainingOutdoorCount: remainingOutdoor.length,
      remainingInteriorCount: remainingInterior.length,
      remainingSpawns: remaining,
      starterHint,
      discovered: [...state.discovered],
      isStage1Anomalies: state.stage === 'anomalies' && !state.dismissed,
      isStage2Treasure: state.stage === 'treasure_hunt' && !state.dismissed,
      isVoidGateUnlocked: state.stage === 'void_gate_unlocked' && !state.dismissed,
      isCompleted: state.stage === 'void_gate_unlocked',
      stage2StartedAt: state.stage2StartedAt,
      voidGateUnlockedAt: state.voidGateUnlockedAt,
    };
  }

  /**
   * Mencari benda anomali belum terkumpul yang berada di scene/ruangan aktif saat ini.
   * Hanya merender prop 3D bila scene aktif cocok — 0 beban di semua lokasi lain!
   */
  function resolveSpawnForScene(playerCtx, { avoidTreasurePosition = null } = {}) {
    if (state.dismissed || state.stage !== 'anomalies') return null;
    if (!playerCtx?.isValidSpawnScene || !playerCtx.locationId) return null;

    const match = state.spawns.find(
      (s) => !s.collected && s.locationId === playerCtx.locationId
    );
    if (!match) return null;

    const loc = getHuntLocationById(match.locationId);
    const anchors = loc ? loc.getAnchors() : playerCtx.anchors || [];
    const anchor = pickSafeAnchor(anchors, {
      preferredAnchorId: match.anchorId,
      avoidPosition: avoidTreasurePosition,
      random: false,
    });
    const relic = getAnomalyRelicMeta(state.foundCount + 1);

    return {
      spawnId: match.spawnId,
      kind: match.kind,
      anomalyNum: state.foundCount + 1,
      relic,
      anchor,
      position: anchor.position,
      scale: match.kind === 'interior' ? 0.72 : 1.0,
      label: `🔮 Benda Anomali (${relic.name}) — Klik untuk kumpulkan (${state.foundCount + 1}/${TOTAL_ANOMALIES})`,
    };
  }

  /**
   * Detektor Sinyal Eksplorasi Lokal 5 Tingkat:
   * 1. `⚡ Sangat Panas` (< 10m di scene/ruangan saat ini)
   * 2. `🔥 Ada Anomali di Area Ini` (di scene/ruangan saat ini)
   * 3. `🚪 Sinyal dari Dalam Ruangan!` (bangunan/fasilitas luar ini menyimpan anomali di ruang interiornya)
   * 4. `🌊 Sinyal di Pulau Ini` (masih ada lokasi/ruangan lain di pulau yang sama)
   * 5. `❄️ Area Ini Sudah Bersih` (tidak ada anomali tersisa di pulau ini)
   */
  function computeLocalSignal(playerCtx, cameraDistanceMeters = Infinity) {
    if (state.dismissed || state.stage !== 'anomalies') return null;
    const uncollected = state.spawns.filter((s) => !s.collected);

    // 1 & 2: Cek apakah scene / ruang interior yang sedang ditempati punya benda anomali
    const inCurrentScene = Boolean(
      playerCtx?.locationId && uncollected.some((s) => s.locationId === playerCtx.locationId)
    );
    if (inCurrentScene) {
      if (Number.isFinite(cameraDistanceMeters) && cameraDistanceMeters < VERY_HOT_DISTANCE_METERS) {
        return { ...LOCAL_SIGNAL_META['very-hot'], distance: cameraDistanceMeters };
      }
      return { ...LOCAL_SIGNAL_META.hot, distance: cameraDistanceMeters };
    }

    // 3: Cek apakah sedang berada di luar bangunan/fasilitas yang ruang interiornya menyimpan benda anomali!
    const hasIndoorInThisBuilding = Boolean(
      playerCtx?.kind === 'outdoor' &&
        playerCtx?.locationId &&
        uncollected.some(
          (s) => s.kind === 'interior' && s.parentLocationId === playerCtx.locationId
        )
    );
    if (hasIndoorInThisBuilding) {
      return { ...LOCAL_SIGNAL_META['indoor-signal'], distance: Infinity };
    }

    // 4: Cek apakah pulau yang sama masih menyimpan benda anomali (luar maupun interior)
    const hasOnSameIsland = Boolean(
      playerCtx?.islandId && uncollected.some((s) => s.islandId === playerCtx.islandId)
    );
    if (hasOnSameIsland) {
      return { ...LOCAL_SIGNAL_META.warm, distance: Infinity };
    }

    // 5: Pulau ini sudah bersih
    return { ...LOCAL_SIGNAL_META.cold, distance: Infinity };
  }

  /**
   * Dipanggil saat pengguna mengklik Benda Anomali 3D di luar atau di dalam ruang interior.
   */
  function collectCurrentAnomaly(playerCtx) {
    if (state.dismissed || state.stage !== 'anomalies') return null;
    if (!playerCtx?.locationId) return null;

    const idx = state.spawns.findIndex(
      (s) => !s.collected && s.locationId === playerCtx.locationId
    );
    if (idx < 0) return null;

    const targetSpawn = state.spawns[idx];
    const locMeta = getHuntLocationById(targetSpawn.locationId);
    const islandMeta = getIslandMetaForHunt(targetSpawn.islandId);
    const nextNum = Math.min(TOTAL_ANOMALIES, state.foundCount + 1);
    const relic = getAnomalyRelicMeta(nextNum);
    const now = Date.now();

    const nextSpawns = state.spawns.map((s, i) =>
      i === idx ? { ...s, collected: true } : s
    );

    const nextDiscovered = [
      ...state.discovered,
      {
        num: nextNum,
        relicName: relic.name,
        colorHex: relic.colorHex,
        kind: targetSpawn.kind,
        locationName: locMeta?.shortName || locMeta?.name || playerCtx.displayName || 'Lokasi',
        islandName: islandMeta.shortName,
        foundAt: now,
      },
    ];

    const justUnlockedStage2 = nextNum >= TOTAL_ANOMALIES;

    state = {
      ...state,
      stage: justUnlockedStage2 ? 'treasure_hunt' : 'anomalies',
      foundCount: nextNum,
      spawns: nextSpawns,
      discovered: nextDiscovered,
      stage2StartedAt: justUnlockedStage2 ? now : state.stage2StartedAt,
    };

    persistAndNotify(justUnlockedStage2 ? 'unlocked-stage2' : 'collected');
    return {
      collectedNum: nextNum,
      kind: targetSpawn.kind,
      relic,
      locationName: locMeta?.shortName || locMeta?.name || '',
      justUnlockedStage2,
      snapshot: getSnapshot(),
    };
  }

  /**
   * Dipanggil saat pemain menemukan & mengklaim Peti Harta Karun di akhir Tahap 2.
   * Membuka penuh Gerbang Benteng Void Hunter di Pulau Papua (Siap Tahap 3 v2.6).
   */
  function completeTreasureHunt() {
    if (state.dismissed) return null;
    const now = Date.now();
    state = {
      ...state,
      stage: 'void_gate_unlocked',
      foundCount: TOTAL_ANOMALIES,
      voidGateUnlockedAt: now,
    };
    persistAndNotify('unlocked-void-gate');
    return {
      justUnlockedVoidGate: true,
      snapshot: getSnapshot(),
    };
  }

  /**
   * Reset penuh seluruh siklus 3 tahap kembali ke awal (0/13, mengacak ulang 25 titik sebaran).
   */
  function resetHunt() {
    state = createInitialState({ dismissed: false });
    persistAndNotify('reset');
    return getSnapshot();
  }

  /**
   * Keluar sementara dari siklus permainan (0 prop anomali & HUD tersembunyi).
   */
  function exitHunt() {
    state = {
      ...state,
      dismissed: true,
    };
    persistAndNotify('exit');
    return getSnapshot();
  }

  /**
   * Memulai / melanjutkan kembali permainan jika sebelumnya dinonaktifkan.
   */
  function startHunt() {
    if (state.dismissed) {
      state = {
        ...state,
        dismissed: false,
      };
      persistAndNotify('resume');
      return getSnapshot();
    }
    return resetHunt();
  }

  /**
   * Mengambil 1 lokasi anomali tersisa berdasarkan jenis (`outdoor` atau `interior`) untuk tombol Lompat Admin.
   */
  function pickRemainingSpawnByKind(kind = 'outdoor') {
    const remaining = getRemainingSpawns().filter((s) => s.kind === kind);
    return remaining[0] || null;
  }

  /**
   * Khusus Admin (v2.6.3): memastikan titik Anomali di Gua / Basement aktif & belum terkumpul
   * untuk uji cepat kemunculan, indikator `🚪 Sinyal dari Dalam Ruangan!`, & klik di dalamnya.
   */
  function ensureGuaBasementSpawnForAdmin() {
    const targetLocId = 'interior:gua-basement:basement-1';
    let nextSpawns = state.spawns.map((s) => ({ ...s }));
    let idx = nextSpawns.findIndex((s) => s.locationId === targetLocId);

    if (idx >= 0) {
      nextSpawns[idx] = { ...nextSpawns[idx], collected: false };
    } else {
      const guaLoc = getHuntLocationById(targetLocId);
      const anchor = pickSafeAnchor(guaLoc?.getAnchors?.() || [], { random: false });
      nextSpawns.push({
        spawnId: `anom-gua-admin-${Date.now()}`,
        relicNum: 1,
        kind: 'interior',
        locationId: targetLocId,
        parentLocationId: 'theme:gua-basement',
        islandId: 'kalimantan',
        anchorId: anchor.id,
        anchorAreaLabel: anchor.areaLabel || 'Ruang Batu Gua',
        collected: false,
      });
      idx = nextSpawns.length - 1;
    }

    const nextFound =
      state.stage === 'anomalies' && state.foundCount < TOTAL_ANOMALIES
        ? state.foundCount
        : Math.min(state.foundCount, TOTAL_ANOMALIES - 1);

    state = {
      ...state,
      stage: 'anomalies',
      dismissed: false,
      foundCount: nextFound,
      spawns: nextSpawns,
    };
    persistAndNotify('admin-ensure-gua');
    return enrichSpawn(state.spawns[idx]);
  }

  /**
   * Helper Mode Uji Game 3 Tahap Khusus Admin:
   * - `'reset'`              → Tahap 1 (0/13, acak ulang 25 titik)
   * - `'almost-stage1'`      → Tahap 1 (12/13, menyisakan titik luar & interior agar bebas uji klik #13)
   * - `'treasure_hunt'`      → Langsung Tahap 2 (13/13, Peta Harta Karun aktif)
   * - `'void_gate_unlocked'` → Langsung Siap Tahap 3 (Gerbang Void Hunter terbuka)
   */
  function setAdminTestPreset(preset) {
    const now = Date.now();
    if (preset === 'reset') {
      state = createInitialState({ dismissed: false });
      persistAndNotify('admin-reset');
      return getSnapshot();
    }

    if (preset === 'first-stage1') {
      const freshSpawns = generateSimultaneousSpawns();
      const firstIdx = Math.max(
        0,
        freshSpawns.findIndex((s) => s.kind === 'outdoor')
      );
      const nextSpawns = freshSpawns.map((s, idx) => ({
        ...s,
        collected: idx === firstIdx,
      }));
      const picked = nextSpawns[firstIdx];
      const loc = picked ? getHuntLocationById(picked.locationId) : null;
      const isl = picked ? getIslandMetaForHunt(picked.islandId) : getIslandMetaForHunt('bali');
      const relic = getAnomalyRelicMeta(1);
      state = {
        stage: 'anomalies',
        dismissed: false,
        foundCount: 1,
        spawns: nextSpawns,
        discovered: [
          {
            num: 1,
            relicName: relic.name,
            colorHex: relic.colorHex,
            kind: picked?.kind || 'outdoor',
            locationName: loc?.shortName || 'Lokasi Uji',
            islandName: isl.shortName,
            foundAt: now,
          },
        ],
        stage2StartedAt: 0,
        voidGateUnlockedAt: 0,
      };
      persistAndNotify('admin-first-stage1');
      return getSnapshot();
    }

    if (preset === 'almost-stage1') {
      const freshSpawns = generateSimultaneousSpawns();
      // Tandai 12 spawn sebagai terkumpul sambil memastikan minimal 4 outdoor + 3 interior (termasuk Gua/Basement) masih tersisa!
      const outdoorIndices = [];
      const interiorIndices = [];
      freshSpawns.forEach((s, idx) => {
        if (s.kind === 'outdoor') outdoorIndices.push(idx);
        else if (s.locationId !== 'interior:gua-basement:basement-1') interiorIndices.push(idx);
      });
      const collectSet = new Set([
        ...outdoorIndices.slice(0, 8),
        ...interiorIndices.slice(0, 4),
      ]);
      const nextSpawns = freshSpawns.map((s, idx) => ({
        ...s,
        collected: collectSet.has(idx),
      }));
      const discovered = [];
      let num = 1;
      for (let i = 0; i < nextSpawns.length && num <= 12; i += 1) {
        if (!nextSpawns[i].collected) continue;
        const loc = getHuntLocationById(nextSpawns[i].locationId);
        const isl = getIslandMetaForHunt(nextSpawns[i].islandId);
        const relic = getAnomalyRelicMeta(num);
        discovered.push({
          num,
          relicName: relic.name,
          colorHex: relic.colorHex,
          kind: nextSpawns[i].kind,
          locationName: loc?.shortName || 'Lokasi Uji',
          islandName: isl.shortName,
          foundAt: now,
        });
        num += 1;
      }
      state = {
        stage: 'anomalies',
        dismissed: false,
        foundCount: 12,
        spawns: nextSpawns,
        discovered,
        stage2StartedAt: 0,
        voidGateUnlockedAt: 0,
      };
      persistAndNotify('admin-almost-stage1');
      return getSnapshot();
    }

    if (preset === 'treasure_hunt' || preset === 'void_gate_unlocked') {
      const freshSpawns = state.spawns.length >= TOTAL_ANOMALIES ? state.spawns : generateSimultaneousSpawns();
      const discovered = ANOMALY_RELICS.map((relic, idx) => {
        const sp = freshSpawns[idx];
        const loc = sp ? getHuntLocationById(sp.locationId) : null;
        const isl = sp ? getIslandMetaForHunt(sp.islandId) : getIslandMetaForHunt('bali');
        return {
          num: relic.num,
          relicName: relic.name,
          colorHex: relic.colorHex,
          kind: sp?.kind || 'outdoor',
          locationName: loc?.shortName || `Relik #${relic.num}`,
          islandName: isl.shortName,
          foundAt: now,
        };
      });
      state = {
        stage: preset,
        dismissed: false,
        foundCount: TOTAL_ANOMALIES,
        spawns: freshSpawns.map((s, idx) => ({ ...s, collected: idx < TOTAL_ANOMALIES ? true : s.collected })),
        discovered,
        stage2StartedAt: now,
        voidGateUnlockedAt: preset === 'void_gate_unlocked' ? now : 0,
      };
      persistAndNotify(`admin-${preset}`);
      return getSnapshot();
    }

    return getSnapshot();
  }

  return {
    getSnapshot,
    resolveSpawnForScene,
    computeLocalSignal,
    collectCurrentAnomaly,
    completeTreasureHunt,
    resetHunt,
    exitHunt,
    startHunt,
    pickRemainingSpawnByKind,
    ensureGuaBasementSpawnForAdmin,
    setAdminTestPreset,
  };
}
