/**
 * Mesin Perburuan 3 Benda Harta Karun Deterministik & Siklus 27 Jam (Fase v1.5b → Terpadu v2.9.0).
 *
 * Prinsip efisiensi & desain:
 * - 0 Cron Job, 0 Write Firestore selama eksplorasi (seluruh penempatan dihitung lokal).
 * - Siklus tetap 27 jam (`CYCLE_DURATION_MS = 97200000` ms) tanpa jam hitung mundur di UI.
 * - Terpadu dalam alur eksplorasi game panjang (v2.9.0):
 *   100% TERSEMBUNYI saat Game Mode OFF / Tahap 1 (13 Anomali) / keluar Void Hunter,
 *   dan baru aktif sebagai **Tahap 2 (3 Benda Harta Karun: 0/3 → 3/3)** setelah 13/13 Anomali
 *   terkumpul sebelum otomatis masuk ke **Tahap 3 (Void Hunter & Pelarian)**.
 * - Menggunakan Hash Scoring deterministik pada `(cycleId + ':' + locationKey + ':' + stage)`
 *   dengan variasi titik penempatan lintas dunia lengkap:
 *   Upper Deck & Ruang Kendali `perahu-laut`, Dapur Lt. 1, Ruang Garasi, Kabin Kokpit Roket Apollo,
 *   Koridor 360° Cinema / Hanggar Arcade / Taman Lentera, Lorong Gua/Basement, Tabung Bawah Air,
 *   3 Spot Persinggahan, 4 Fasilitas Publik, 4 Dunia Kosmos NTT, 5 Dimensi Maluku, 4 Showcase Sumatra,
 *   serta Rumah Demo & Rumah Publik cache.
 */

import { SPOT_LIST, getSpotConfig } from '../engine/spots.js';
import { FACILITY_CONFIGS } from '../engine/facility-scenes.js';
import { COSMOS_CONFIGS } from '../engine/cosmos-scenes.js';
import { DIMENSION_CONFIGS } from '../engine/dimension-scenes.js';
import { INTERIOR_TEMPLATES, resolveInteriorTemplateId } from '../engine/interiors.js';
import {
  getThemeConfig,
  normalizeThemeId,
  getThemeTreasureAnchors,
} from '../engine/themes.js';
import { sanitizeSlug } from './rumah-store.js';

export const CYCLE_DURATION_MS = 27 * 60 * 60 * 1000; // 97200000 ms (27 jam)

const PROGRESS_STORAGE_KEY = 'rumah_memori_treasure_progress_v1';

export const ANOMALY_ITEMS = Object.freeze([
  {
    id: 'jangkar-mini',
    name: 'Jangkar Mini',
    emoji: '⚓',
    clue: 'jangkar besi mungil berkilau perak yang terselip tenang',
  },
  {
    id: 'kompas-emas',
    name: 'Kompas Emas',
    emoji: '🧭',
    clue: 'kompas kuningan keemasan dengan jarum yang berputar pelan',
  },
  {
    id: 'bendera-kecil',
    name: 'Bendera Kecil',
    emoji: '🚩',
    clue: 'panji bendera merah-emas kecil yang menancap miring',
  },
  {
    id: 'buku-bercahaya',
    name: 'Buku Bercahaya',
    emoji: '📖',
    clue: 'buku kuno bersampul biru dengan pendar lembut di halamannya',
  },
  {
    id: 'kunci-tua',
    name: 'Kunci Tua',
    emoji: '🗝️',
    clue: 'kunci perunggu antik yang berkilau tipis di permukaan',
  },
  {
    id: 'kristal-biru',
    name: 'Kristal Biru',
    emoji: '💠',
    clue: 'gugusan kristal prisma biru laut yang memantulkan cahaya halus',
  },
]);

export const MOUNT_STYLE_LABELS = Object.freeze({
  ground: '📍 Titik Area',
  balloon: '🎈 Digantung Balon Mini',
  boat: '🛶 Di Atas Perahu Kayu Mini',
  cliff: '🪨 Tepi Tebing / Horizon',
});

export function getMountStyleLabel(mountStyle) {
  return MOUNT_STYLE_LABELS[mountStyle] || MOUNT_STYLE_LABELS.ground;
}

/**
 * Menghitung info siklus 27 jam aktif berdasarkan waktu sekarang.
 * Catatan: JANGAN tampilkan countdown waktu tersisa di UI.
 */
export function getCurrentCycleInfo(nowMs = Date.now()) {
  const cycleId = Math.floor(nowMs / CYCLE_DURATION_MS);
  const cycleStartMs = cycleId * CYCLE_DURATION_MS;
  const cycleEndMs = (cycleId + 1) * CYCLE_DURATION_MS;
  return {
    cycleId,
    cycleStartMs,
    cycleEndMs,
  };
}

/**
 * Hash FNV-1a 32-bit deterministik murni (unsigned 32-bit integer) untuk Hash Scoring anti-geser.
 */
export function fnv1aHash32(input) {
  const str = String(input || '');
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Memilih 1 kandidat berdasarkan skor hash tertinggi pada `(cycleId + ':' + id + ':' + stage)`
 * tanpa bergantung pada urutan array (`index`).
 */
function pickHighestHashCandidate(candidates, cycleId, stageKey, getId) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  let best = null;
  let bestScore = -1;
  let bestId = '';

  for (const candidate of candidates) {
    const id = String(getId(candidate));
    const score = fnv1aHash32(`${cycleId}:${id}:${stageKey}`);
    if (score > bestScore || (score === bestScore && id < bestId)) {
      best = candidate;
      bestScore = score;
      bestId = id;
    }
  }
  return best;
}

/**
 * Memuat progres perburuan 3 Benda Harta Karun lokal (`stage`: 0 | 1 | 2 | 3) terikat `cycleId`.
 */
export function loadTreasureProgress(nowMs = Date.now()) {
  const { cycleId } = getCurrentCycleInfo(nowMs);
  const fallback = { cycleId, stage: 0, updatedAt: nowMs };

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || Number(parsed.cycleId) !== cycleId) {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const stage = Math.max(0, Math.min(3, Number.parseInt(parsed.stage, 10) || 0));
    return {
      cycleId,
      stage,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : nowMs,
    };
  } catch {
    return fallback;
  }
}

export function saveTreasureProgress(stage, nowMs = Date.now()) {
  const { cycleId } = getCurrentCycleInfo(nowMs);
  const normalizedStage = Math.max(0, Math.min(3, Number.parseInt(stage, 10) || 0));
  const payload = {
    cycleId,
    stage: normalizedStage,
    updatedAt: nowMs,
  };

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Abaikan bila mode private browser membatasi localStorage
    }
  }
  return payload;
}

export function resetTreasureProgress(nowMs = Date.now()) {
  return saveTreasureProgress(0, nowMs);
}

const SUMATRA_SHOWCASE_TREASURE_SPECS = Object.freeze([
  { model: 'sawah-kebun', title: 'Rumah Sawah & Kebun (Sumatra)', emoji: '🌾' },
  { model: 'kota-teknologi', title: 'Rumah Kota Teknologi (Sumatra)', emoji: '🏙️' },
  { model: 'kabin-pegunungan', title: 'Kabin Pegunungan Pinus (Sumatra)', emoji: '🏔️' },
  { model: 'oasis-gurun', title: 'Rumah Oasis Gurun (Sumatra)', emoji: '🏜️' },
]);

/**
 * Daftar lokasi terkurasi untuk 3 Benda Harta Karun lintas dunia (v2.9.0).
 * Seluruh koordinat diambil langsung dari `treasureAnchors` resmi masing-masing scene/interior
 * sehingga 100% valid, dapat dijangkau jalan kaki, dan tidak pernah terbenam dinding/lantai.
 */
export function getExpandedTreasureLocationCatalog() {
  const catalog = [];

  // 1. Area-area unggulan baru v2.7–v2.9:
  // 1a) Upper Deck 360° & Ruang Kendali Kapal (Bridge) pada `perahu-laut`
  catalog.push({
    locationKey: 'theme:perahu-laut',
    kind: 'theme',
    stage: 'building',
    themeId: 'perahu-laut',
    islandId: 'jawa',
    title: 'Kapal Perahu Laut (Upper Deck & Bridge)',
    locationTitle: 'Kapal Perahu Laut (Upper Deck & Bridge)',
    emoji: '⛵',
    routeHint: 'Buka Pulau Jawa → Rumah Perahu Laut (?tema=perahu-laut), naik ke Lantai 2 (Bridge) atau Tangga ke Upper Deck 360°',
    preferredAnchorIds: ['perahu-upper-deck-haluan', 'perahu-upper-deck-utara', 'perahu-bridge-kemudi'],
  });

  // 1b) Ruang Dapur Lantai 1 (interior modular Rumah Standar)
  catalog.push({
    locationKey: 'interior:dapur',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-dapur',
    wingType: 'dapur',
    islandId: 'bali',
    title: 'Ruang Dapur Lantai 1 (Rumah Standar)',
    locationTitle: 'Ruang Dapur Lantai 1',
    emoji: '🍳',
    routeHint: 'Buka Rumah Standar (Beranda) → klik Pintu Dapur Lantai 1 di sisi kiri bangunan',
  });

  // 1c) Ruang Garasi & Bengkel Pribadi (interior modular Rumah Standar)
  catalog.push({
    locationKey: 'interior:garasi',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-garasi',
    wingType: 'garasi',
    islandId: 'bali',
    title: 'Ruang Garasi & Bengkel (Rumah Standar)',
    locationTitle: 'Ruang Garasi & Bengkel',
    emoji: '🚗',
    routeHint: 'Buka Rumah Standar (Beranda) → klik Pintu Garasi Samping di sisi kanan rumah',
  });

  // 1d) Kabin Kokpit Roket Apollo (Kepulauan NTT)
  catalog.push({
    locationKey: 'interior:apollo-cockpit',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-apollo-cockpit',
    cosmosId: 'ntt-roket',
    islandId: 'nusa-tenggara',
    title: 'Kabin Kokpit Roket Apollo (NTT)',
    locationTitle: 'Kabin Kokpit Roket Apollo',
    emoji: '🚀',
    routeHint: 'Buka Kep. Nusa Tenggara → Peluncuran Roket & Galaksi → klik Palka Masuk Kabin Kokpit Apollo',
  });

  // 1e) Koridor 360° Gedung Cinema, Hanggar Arcade, & Taman Lentera
  catalog.push({
    locationKey: 'interior:cinema:cinema',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'cinema',
    landmarkId: 'cinema',
    islandId: 'kalimantan',
    title: 'Koridor 360° Gedung Cinema (Kalimantan)',
    locationTitle: 'Koridor 360° Gedung Cinema',
    emoji: '🎬',
    routeHint: 'Buka Pulau Kalimantan → masuk Gedung Cinema (periksa aula utama atau terowongan melingkar 360°)',
  });
  catalog.push({
    locationKey: 'interior:cinema:arcade',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'arcade',
    landmarkId: 'hanggar-arcade',
    islandId: 'sulawesi',
    title: 'Koridor 360° Hanggar Arcade (Sulawesi)',
    locationTitle: 'Koridor 360° Hanggar Arcade',
    emoji: '🕹️',
    routeHint: 'Buka Pulau Sulawesi → masuk Hanggar Arcade Neon (periksa aula atau koridor 360°)',
  });
  catalog.push({
    locationKey: 'interior:cinema:lentera',
    kind: 'interior',
    stage: 'interior',
    templateId: 'interior-cinema',
    variant: 'lentera',
    landmarkId: 'taman-lentera',
    islandId: 'sulawesi',
    title: 'Koridor 360° Taman Lentera (Sulawesi)',
    locationTitle: 'Koridor 360° Taman Lentera',
    emoji: '🏮',
    routeHint: 'Buka Pulau Sulawesi → masuk Taman Lentera (periksa aula atau terowongan melingkar 360°)',
  });

  // 1f) Lorong Gua / Basement & Tabung Kaca Bawah Air (serta tema khusus lain)
  catalog.push({
    locationKey: 'theme:gua-basement',
    kind: 'theme',
    stage: 'building',
    themeId: 'gua-basement',
    islandId: 'kalimantan',
    title: 'Lorong Gua / Basement (Kalimantan)',
    locationTitle: 'Lorong Gua / Basement',
    emoji: '🪨',
    routeHint: 'Buka Pulau Kalimantan → Lorong Gua / Basement (?tema=gua-basement) atau lewat Pintu Basement Rumah Standar',
  });
  catalog.push({
    locationKey: 'theme:bawah-air',
    kind: 'theme',
    stage: 'building',
    themeId: 'bawah-air',
    islandId: 'jawa',
    title: 'Tabung Kaca Bawah Air (Jawa)',
    locationTitle: 'Tabung Kaca Bawah Air',
    emoji: '🫧',
    routeHint: 'Buka Pulau Jawa → Tabung Bawah Air (?tema=bawah-air) atau menyelam dari Perahu Laut',
  });
  catalog.push({
    locationKey: 'theme:balon-angkasa',
    kind: 'theme',
    stage: 'building',
    themeId: 'balon-angkasa',
    islandId: 'kalimantan',
    title: 'Rumah Balon Angkasa (Kalimantan)',
    locationTitle: 'Rumah Balon Angkasa',
    emoji: '🎈',
    routeHint: 'Buka Pulau Kalimantan → Rumah Balon Angkasa (?tema=balon-angkasa)',
  });
  catalog.push({
    locationKey: 'theme:luar-angkasa',
    kind: 'theme',
    stage: 'building',
    themeId: 'luar-angkasa',
    islandId: 'nusa-tenggara',
    title: 'Stasiun Luar Angkasa (NTT)',
    locationTitle: 'Stasiun Luar Angkasa',
    emoji: '🛸',
    routeHint: 'Buka Kep. Nusa Tenggara → Stasiun Luar Angkasa (?tema=luar-angkasa)',
  });

  // 2. 3 Spot Persinggahan Nusantara
  for (const spot of SPOT_LIST) {
    catalog.push({
      locationKey: `spot:${spot.id}`,
      kind: 'spot',
      stage: 'spot',
      spotId: spot.id,
      islandId: spot.id === 'spot-airship' ? 'kalimantan' : 'jawa',
      title: spot.name,
      locationTitle: spot.name,
      emoji: spot.emoji,
      routeHint: getSpotRouteHint(spot),
    });
  }

  // 3. 4 Fasilitas Publik Nusantara (Bali & Sulawesi)
  for (const fac of Object.values(FACILITY_CONFIGS)) {
    catalog.push({
      locationKey: `facility:${fac.id}`,
      kind: 'facility',
      stage: 'facility',
      facilityId: fac.id,
      islandId: fac.islandId,
      title: fac.name,
      locationTitle: fac.name,
      emoji: fac.emoji,
      routeHint: `Buka Peta Nusantara → ${fac.islandId === 'sulawesi' ? 'Pulau Sulawesi' : 'Pulau Bali'} → ${fac.name}`,
    });
  }

  // 4. 4 Dunia Kosmos NTT
  for (const cos of Object.values(COSMOS_CONFIGS)) {
    catalog.push({
      locationKey: `cosmos:${cos.id}`,
      kind: 'cosmos',
      stage: 'cosmos',
      cosmosId: cos.id,
      islandId: 'nusa-tenggara',
      title: cos.name,
      locationTitle: cos.name,
      emoji: cos.emoji,
      routeHint: `Buka Peta Nusantara → Kep. Nusa Tenggara → ${cos.name}`,
    });
  }

  // 5. 5 Dimensi Elemen Maluku
  for (const dim of Object.values(DIMENSION_CONFIGS)) {
    catalog.push({
      locationKey: `dimension:${dim.id}`,
      kind: 'dimension',
      stage: 'dimension',
      dimensionId: dim.id,
      islandId: 'maluku',
      title: dim.name,
      locationTitle: dim.name,
      emoji: dim.emoji,
      routeHint: `Buka Peta Nusantara → Pulau Maluku (atau Portal Elemen Horizon) → ${dim.name}`,
    });
  }

  // 6. 4 Showcase Rumah Sumatra
  for (const spec of SUMATRA_SHOWCASE_TREASURE_SPECS) {
    catalog.push({
      locationKey: `showcase:${spec.model}`,
      kind: 'showcase',
      stage: 'building',
      themeId: 'standar',
      houseModel: spec.model,
      islandId: 'sumatra',
      title: spec.title,
      locationTitle: spec.title,
      emoji: spec.emoji,
      routeHint: `Buka Peta Nusantara → Pulau Sumatra → ${spec.title}`,
    });
  }

  return catalog;
}

/**
 * Mengembalikan seluruh kunci lokasi yang cocok untuk scene aktif saat ini
 * (mendukung building/theme/showcase, spot, facility, cosmos, dimension, & interior).
 */
export function getCurrentLocationKeys({
  activeStage = 'building',
  activeSpotId = '',
  activeFacilityId = '',
  activeCosmosId = '',
  activeDimensionId = '',
  activeThemeId = 'standar',
  activeHouseModel = '',
  activeInteriorContext = null,
  currentHouse = null,
} = {}) {
  const keys = [];

  if (activeStage === 'spot' && activeSpotId) {
    keys.push(`spot:${String(activeSpotId).trim().toLowerCase()}`);
    return keys;
  }
  if (activeStage === 'facility' && activeFacilityId) {
    keys.push(`facility:${String(activeFacilityId).trim().toLowerCase()}`);
    return keys;
  }
  if (activeStage === 'cosmos' && activeCosmosId) {
    keys.push(`cosmos:${String(activeCosmosId).trim().toLowerCase()}`);
    return keys;
  }
  if (activeStage === 'dimension' && activeDimensionId) {
    keys.push(`dimension:${String(activeDimensionId).trim().toLowerCase()}`);
    return keys;
  }
  if (activeStage === 'interior' && activeInteriorContext) {
    const tplId = resolveInteriorTemplateId(activeInteriorContext.templateId);
    if (tplId === 'interior-dapur') {
      keys.push('interior:dapur');
    } else if (tplId === 'interior-garasi') {
      keys.push('interior:garasi');
    } else if (tplId === 'interior-apollo-cockpit') {
      keys.push('interior:apollo-cockpit');
    } else if (tplId === 'interior-cinema') {
      const variant = String(activeInteriorContext.variant || 'cinema').trim().toLowerCase();
      keys.push(`interior:cinema:${variant}`);
    } else if (tplId === 'interior-kelas') {
      keys.push('interior:kelas');
    } else if (tplId === 'interior-gua') {
      keys.push('interior:gua');
    } else if (tplId === 'interior-bawah-air') {
      keys.push('interior:bawah-air');
    }
    return keys;
  }

  if (activeStage === 'building') {
    const normTheme = normalizeThemeId(activeThemeId || currentHouse?.themeId);
    const cleanModel = String(activeHouseModel || currentHouse?.houseModel || '').trim().toLowerCase();
    if (normTheme !== 'standar') {
      keys.push(`theme:${normTheme}`);
    }
    if (normTheme === 'standar' && SUMATRA_SHOWCASE_TREASURE_SPECS.some((s) => s.model === cleanModel)) {
      keys.push(`showcase:${cleanModel}`);
    }
    if (currentHouse) {
      const slug = sanitizeSlug(currentHouse.slug || '') || 'demo';
      keys.push(`house:${slug}`);
    }
  }
  return keys;
}

/**
 * Kompatibilitas mundur: mengembalikan kunci lokasi utama aktif saat ini.
 */
export function getCurrentLocationKey(ctx = {}) {
  const keys = getCurrentLocationKeys(ctx);
  return keys[0] || '';
}

export function matchesTreasureLocationKey(targetLocationKey, ctx = {}) {
  if (!targetLocationKey) return false;
  const keys = getCurrentLocationKeys(ctx);
  return keys.includes(targetLocationKey);
}

export function getLocationAnchors(location) {
  if (!location) return [];
  if (location.kind === 'spot') {
    const spotCfg = getSpotConfig(location.spotId);
    return Array.isArray(spotCfg?.treasureAnchors) ? spotCfg.treasureAnchors : [];
  }
  if (location.kind === 'facility') {
    const fac = FACILITY_CONFIGS[location.facilityId];
    return Array.isArray(fac?.treasureAnchors) ? fac.treasureAnchors : [];
  }
  if (location.kind === 'cosmos') {
    const cos = COSMOS_CONFIGS[location.cosmosId];
    return Array.isArray(cos?.treasureAnchors) ? cos.treasureAnchors : [];
  }
  if (location.kind === 'dimension') {
    const dim = DIMENSION_CONFIGS[location.dimensionId];
    return Array.isArray(dim?.treasureAnchors) ? dim.treasureAnchors : [];
  }
  if (location.kind === 'interior') {
    const tpl = INTERIOR_TEMPLATES[resolveInteriorTemplateId(location.templateId)];
    return Array.isArray(tpl?.treasureAnchors) ? tpl.treasureAnchors : [];
  }
  const anchors = getThemeTreasureAnchors(location.themeId, location.houseModel || '');
  // Untuk `perahu-laut`, prioritaskan titik Upper Deck 360° & Ruang Kendali Kapal (Bridge) bila tersedia
  if (Array.isArray(location.preferredAnchorIds) && location.preferredAnchorIds.length > 0) {
    const preferred = anchors.filter((a) => location.preferredAnchorIds.includes(a.id));
    if (preferred.length > 0) return preferred;
  }
  return anchors;
}

function getSpotRouteHint(spot) {
  if (!spot) return 'Spot Persinggahan — dapat diakses lewat Peta Nusantara atau portal 3D';
  if (spot.id === 'spot-dermaga') {
    return 'Spot Persinggahan Laut — dapat diakses lewat Pulau Jawa & Perairan (Peta Nusantara) atau objek perahu di Rumah Standar';
  }
  if (spot.id === 'spot-kapal-selam') {
    return 'Spot Persinggahan Laut Dalam — dapat diakses lewat Pulau Jawa & Perairan (Peta Nusantara) atau titik menyelam Rumah Perahu Laut';
  }
  if (spot.id === 'spot-airship') {
    return 'Spot Persinggahan Jalur Udara — dapat diakses lewat Pulau Kalimantan (Peta Nusantara) atau objek balon di Rumah Standar / Balon Angkasa';
  }
  return `Spot Persinggahan (${spot.kind}) — dapat diakses lewat Peta Nusantara atau portal 3D`;
}

function buildLocationDisplayInfo(location) {
  const themeCfg = location.themeId ? getThemeConfig(location.themeId) : null;
  return {
    locationKey: location.locationKey,
    kind: location.kind,
    stage: location.stage || (location.kind === 'spot' ? 'spot' : 'building'),
    spotId: location.spotId || '',
    facilityId: location.facilityId || '',
    cosmosId: location.cosmosId || '',
    dimensionId: location.dimensionId || '',
    templateId: location.templateId || '',
    variant: location.variant || '',
    landmarkId: location.landmarkId || '',
    wingType: location.wingType || '',
    islandId: location.islandId || '',
    houseSlug: location.houseSlug || '',
    slug: location.houseSlug || '',
    themeId: location.themeId || '',
    houseModel: location.houseModel || '',
    locationTitle: location.locationTitle || location.title,
    title: location.title,
    emoji: location.emoji || themeCfg?.emoji || '📍',
    routeHint: location.routeHint || (themeCfg ? `Rumah Publik bertema ${themeCfg.shortLabel}` : 'Jelajahi lewat Peta Nusantara'),
  };
}

/**
 * Membangun rencana perburuan 3 Benda Harta Karun (Tahap 2 Game Panjang: 0/3 → 3/3)
 * deterministik untuk siklus 27 jam saat ini:
 * - Benda 1/3 (`stage1`): 🗺️ Gulungan Peta Misterius
 * - Benda 2/3 (`stage2`): ✨ 1 dari 6 Relik Harta Tersamar (Jangkar, Kompas, Bendera, Buku, Kunci, Kristal)
 * - Benda 3/3 (`stage3`): 💎 Peti Harta Karun Siklus → langsung membuka & memasuki Babak 3 Void Hunter!
 *
 * Seluruh 3 lokasi dijamin berbeda satu sama lain dan tersebar lintas dunia Nusantara + interior terbaru.
 */
export function resolveCycleHuntPlan({
  publicHouses = [],
  featuredConfig = null,
  nowMs = Date.now(),
} = {}) {
  const { cycleId, cycleStartMs, cycleEndMs } = getCurrentCycleInfo(nowMs);
  const demoSlug = sanitizeSlug(featuredConfig?.demoHouseSlug || '') || 'demo';

  const matchedDemoHouse = Array.isArray(publicHouses)
    ? publicHouses.find((h) => sanitizeSlug(h?.slug || '') === demoSlug)
    : null;
  const demoTitle = matchedDemoHouse?.nama || matchedDemoHouse?.name || 'Rumah Demo (Beranda)';
  const demoThemeId = normalizeThemeId(matchedDemoHouse?.themeId);
  const demoThemeCfg = getThemeConfig(demoThemeId);

  // Bangun kolam kandidat lengkap lintas dunia Nusantara + area terbaru + Rumah Publik cache
  const locationMap = new Map();

  for (const loc of getExpandedTreasureLocationCatalog()) {
    locationMap.set(loc.locationKey, loc);
  }

  // Sertakan Rumah Demo & Rumah Publik yang sudah ada sebelum siklus dimulai
  locationMap.set(`house:${demoSlug}`, {
    locationKey: `house:${demoSlug}`,
    kind: 'house',
    stage: 'building',
    houseSlug: demoSlug,
    themeId: demoThemeCfg.id,
    islandId: 'bali',
    locationTitle: demoTitle,
    title: demoTitle,
    emoji: demoThemeCfg.emoji || '🏡',
    routeHint: `Beranda Rumah Demo (${demoThemeCfg.shortLabel}) — buka beranda utama`,
  });

  if (Array.isArray(publicHouses)) {
    for (const h of publicHouses) {
      const slug = sanitizeSlug(h?.slug || '');
      if (!slug || h?.isPublic === false) continue;
      if (typeof h?.createdAtMs === 'number' && h.createdAtMs >= cycleStartMs) {
        continue;
      }
      const key = `house:${slug}`;
      const themeCfg = getThemeConfig(h.themeId);
      locationMap.set(key, {
        locationKey: key,
        kind: 'house',
        stage: 'building',
        houseSlug: slug,
        themeId: themeCfg.id,
        houseModel: h.houseModel || '',
        islandId: 'bali',
        locationTitle: h.nama || h.name || `Rumah ${slug}`,
        title: h.nama || h.name || `Rumah ${slug}`,
        emoji: h.tema?.emblemEmoji || themeCfg.emoji,
        routeHint: `Rumah Publik bertema ${themeCfg.shortLabel} (buka lewat Jelajah Publik atau Portal Horizon)`,
      });
    }
  }

  const allLocations = Array.from(locationMap.values());

  // Pilih Benda 1/3 (`stage1`: 🗺️ Gulungan Peta Misterius) dari seluruh lokasi lintas dunia
  const stage1Location =
    pickHighestHashCandidate(allLocations, cycleId, 'v29-stage1-loc', (c) => c.locationKey) ||
    allLocations[0];
  const stage1Anchors = getLocationAnchors(stage1Location);
  const stage1Anchor =
    pickHighestHashCandidate(stage1Anchors, cycleId, 'v29-stage1-anchor', (a) => a.id) ||
    stage1Anchors[0] || {
      id: 'fallback-s1',
      position: [4.2, 0.04, 4.2],
      areaLabel: 'area depan lokasi',
      mountStyle: 'ground',
    };

  // Pilih Benda 2/3 (`stage2`: ✨ Relik Harta Tersamar) — berbeda dari lokasi Benda 1/3
  const stage2Pool = allLocations.filter((loc) => loc.locationKey !== stage1Location?.locationKey);
  const stage2Location =
    pickHighestHashCandidate(
      stage2Pool.length > 0 ? stage2Pool : allLocations,
      cycleId,
      'v29-stage2-loc',
      (loc) => loc.locationKey
    ) || allLocations[0];
  const stage2Item =
    pickHighestHashCandidate(ANOMALY_ITEMS, cycleId, 'v29-stage2-item', (item) => item.id) ||
    ANOMALY_ITEMS[0];
  const stage2Anchors = getLocationAnchors(stage2Location);
  const stage2Anchor =
    pickHighestHashCandidate(stage2Anchors, cycleId, 'v29-stage2-anchor', (a) => a.id) ||
    stage2Anchors[0] || {
      id: 'fallback-s2',
      position: [3.2, 0.04, 3.2],
      areaLabel: 'area dek utama',
      mountStyle: 'ground',
    };

  // Pilih Benda 3/3 (`stage3`: 💎 Peti Harta Karun Siklus) — berbeda dari lokasi Benda 1/3 & 2/3
  const stage3Pool = allLocations.filter(
    (loc) =>
      loc.locationKey !== stage1Location?.locationKey &&
      loc.locationKey !== stage2Location?.locationKey
  );
  const stage3Location =
    pickHighestHashCandidate(
      stage3Pool.length > 0 ? stage3Pool : allLocations,
      cycleId,
      'v29-stage3-loc',
      (loc) => loc.locationKey
    ) || allLocations[0];
  const stage3Anchors = getLocationAnchors(stage3Location);
  const stage3Anchor =
    pickHighestHashCandidate(stage3Anchors, cycleId, 'v29-stage3-anchor', (a) => a.id) ||
    stage3Anchors[0] || {
      id: 'fallback-s3',
      position: [-3.2, 0.04, 3.2],
      areaLabel: 'area dek utama',
      mountStyle: 'ground',
    };

  return {
    cycleId,
    cycleStartMs,
    cycleEndMs,
    stage1: {
      ...buildLocationDisplayInfo(stage1Location),
      anchor: stage1Anchor,
    },
    stage2: {
      ...buildLocationDisplayInfo(stage2Location),
      item: stage2Item,
      anchor: stage2Anchor,
    },
    stage3: {
      ...buildLocationDisplayInfo(stage3Location),
      anchor: stage3Anchor,
    },
  };
}
