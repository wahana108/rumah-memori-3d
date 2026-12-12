/**
 * Mesin Perburuan Harta Karun Deterministik 3 Tahap & Siklus 27 Jam (Fase v1.5b).
 *
 * Prinsip efisiensi & desain:
 * - 0 Cron Job, 0 Write Firestore selama eksplorasi (seluruh penempatan dihitung lokal).
 * - Siklus tetap 27 jam (`CYCLE_DURATION_MS = 97200000` ms) tanpa jam hitung mundur di UI.
 * - Menggunakan Hash Scoring deterministik pada `(cycleId + ':' + locationId + ':' + stage)`
 *   sehingga posisi tidak bergantung pada urutan array (`index`) dan rumah yang baru dibuat
 *   di tengah siklus tidak menggeser posisi benda aktif, melainkan otomatis ikut diundi pada
 *   siklus berikutnya (`cycleId + 1`).
 * - Progres user (`stage`: 0 | 1 | 2 | 3) tersimpan di `localStorage` terikat `cycleId`,
 *   otomatis reset ke 0 saat siklus berganti.
 */

import { SPOT_LIST, getSpotConfig } from '../engine/spots.js';
import { getThemeConfig, normalizeThemeId, getThemeTreasureAnchors } from '../engine/themes.js';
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
 * Memuat progres perburuan lokal (`stage`: 0 | 1 | 2 | 3) terikat `cycleId`.
 * Jika `cycleId` berubah, progres lokal otomatis di-reset ke 0.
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

/**
 * Mengembalikan kunci lokasi aktif saat ini untuk pencocokan target Tahap 1/2/3.
 */
export function getCurrentLocationKey({ activeStage, activeSpotId, currentHouse }) {
  if (activeStage === 'spot' && activeSpotId) {
    return `spot:${String(activeSpotId).trim().toLowerCase()}`;
  }
  if (activeStage === 'building' && currentHouse) {
    const slug = sanitizeSlug(currentHouse.slug || '') || 'demo';
    return `house:${slug}`;
  }
  return '';
}

function getLocationAnchors(location) {
  if (!location) return [];
  if (location.kind === 'spot') {
    const spotCfg = getSpotConfig(location.spotId);
    return Array.isArray(spotCfg?.treasureAnchors) ? spotCfg.treasureAnchors : [];
  }
  return getThemeTreasureAnchors(location.themeId);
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
  if (location.kind === 'spot') {
    return {
      locationKey: location.locationKey,
      kind: 'spot',
      spotId: location.spotId,
      houseSlug: '',
      themeId: '',
      title: location.title,
      emoji: location.emoji,
      routeHint: location.routeHint,
    };
  }
  const themeCfg = getThemeConfig(location.themeId);
  return {
    locationKey: location.locationKey,
    kind: 'house',
    spotId: '',
    houseSlug: location.houseSlug,
    themeId: themeCfg.id,
    title: location.title,
    emoji: location.emoji || themeCfg.emoji,
    routeHint: location.routeHint || `Rumah Publik bertema ${themeCfg.shortLabel}`,
  };
}

/**
 * Membangun rencana perburuan deterministik lengkap untuk siklus 27 jam saat ini:
 * - Tahap 1: 🗺 Peta Misterius di papan/pintu publik Rumah Demo atau salah satu dari 3 Spot.
 * - Tahap 2: 1 dari 6 Benda Anomali Tersamar 3D di lokasi target (berbeda dari Tahap 1 jika tersedia).
 * - Tahap 3: 💎 Harta Karun Siklus di lokasi target (berbeda dari Tahap 2 jika tersedia).
 *
 * @param {object} options
 * @param {object[]} [options.publicHouses] Daftar rumah publik dari cache sesi
 * @param {object | null} [options.featuredConfig] Konfigurasi `system_config/featured`
 * @param {number} [options.nowMs]
 */
export function resolveCycleHuntPlan({
  publicHouses = [],
  featuredConfig = null,
  nowMs = Date.now(),
} = {}) {
  const { cycleId, cycleStartMs, cycleEndMs } = getCurrentCycleInfo(nowMs);
  const demoSlug = sanitizeSlug(featuredConfig?.demoHouseSlug || '') || 'demo';

  // Cari metadata rumah demo jika memakai `demoHouseSlug` dari rumah publik di cache
  const matchedDemoHouse = Array.isArray(publicHouses)
    ? publicHouses.find((h) => sanitizeSlug(h?.slug || '') === demoSlug)
    : null;
  const demoTitle = matchedDemoHouse?.nama || matchedDemoHouse?.name || 'Rumah Demo (Beranda)';
  const demoThemeId = normalizeThemeId(matchedDemoHouse?.themeId);

  // 1. Kandidat Tahap 1 (Gulungan Peta 3D Fisik di Rumah Demo atau salah satu dari 3 Spot Persinggahan)
  const demoThemeCfg = getThemeConfig(demoThemeId);
  const stage1LocationCandidates = [
    {
      locationKey: `house:${demoSlug}`,
      kind: 'house',
      houseSlug: demoSlug,
      spotId: '',
      themeId: demoThemeCfg.id,
      locationTitle: demoTitle,
      title: demoTitle,
      emoji: demoThemeCfg.emoji || '🏡',
      routeHint: `Beranda Rumah Demo (${demoThemeCfg.shortLabel}) — buka beranda utama`,
    },
    ...SPOT_LIST.map((spot) => ({
      locationKey: `spot:${spot.id}`,
      kind: 'spot',
      houseSlug: '',
      spotId: spot.id,
      themeId: '',
      locationTitle: spot.name,
      title: spot.name,
      emoji: spot.emoji,
      routeHint: getSpotRouteHint(spot),
    })),
  ];

  const stage1Location =
    pickHighestHashCandidate(
      stage1LocationCandidates,
      cycleId,
      'stage1-loc',
      (c) => c.locationKey
    ) || stage1LocationCandidates[0];

  const stage1Anchors = getLocationAnchors(stage1Location);
  const stage1Anchor =
    pickHighestHashCandidate(stage1Anchors, cycleId, 'stage1-anchor', (a) => a.id) ||
    stage1Anchors[0] || {
      id: 'fallback-s1',
      position: [4.2, 0.04, 4.2],
      areaLabel: 'area depan lokasi',
      mountStyle: 'ground',
    };

  const stage1Pick = {
    ...stage1Location,
    anchor: stage1Anchor,
  };

  // 2. Bangun kolam kandidat lokasi Tahap 2 & Tahap 3 (3 Spot + Rumah Publik Cache + fallback Demo)
  const locationMap = new Map();

  for (const spot of SPOT_LIST) {
    const key = `spot:${spot.id}`;
    locationMap.set(key, {
      locationKey: key,
      kind: 'spot',
      spotId: spot.id,
      houseSlug: '',
      themeId: '',
      title: spot.name,
      emoji: spot.emoji,
      routeHint: getSpotRouteHint(spot),
    });
  }

  let eligiblePublicHousesCount = 0;
  if (Array.isArray(publicHouses)) {
    for (const h of publicHouses) {
      const slug = sanitizeSlug(h?.slug || '');
      if (!slug || h?.isPublic === false) continue;
      // Rumah yang baru dibuat di tengah siklus aktif tidak menggeser target siklus ini,
      // dan otomatis ikut diundi pada siklus berikutnya (cycleId + 1)
      if (typeof h?.createdAtMs === 'number' && h.createdAtMs >= cycleStartMs) {
        continue;
      }
      const key = `house:${slug}`;
      const themeCfg = getThemeConfig(h.themeId);
      locationMap.set(key, {
        locationKey: key,
        kind: 'house',
        spotId: '',
        houseSlug: slug,
        themeId: themeCfg.id,
        title: h.nama || h.name || `Rumah ${slug}`,
        emoji: h.tema?.emblemEmoji || themeCfg.emoji,
        routeHint: `Rumah Publik bertema ${themeCfg.shortLabel} (buka lewat Jelajah Publik atau Portal Horizon)`,
      });
      eligiblePublicHousesCount += 1;
    }
  }

  // Fallback: sertakan Rumah Demo jika rumah publik di cache masih sedikit (< 2)
  if (eligiblePublicHousesCount < 2) {
    const demoKey = `house:${demoSlug}`;
    if (!locationMap.has(demoKey)) {
      const themeCfg = getThemeConfig(demoThemeId);
      locationMap.set(demoKey, {
        locationKey: demoKey,
        kind: 'house',
        spotId: '',
        houseSlug: demoSlug,
        themeId: themeCfg.id,
        title: demoTitle,
        emoji: themeCfg.emoji,
        routeHint: `Beranda Rumah Demo (${themeCfg.shortLabel})`,
      });
    }
  }

  const allLocations = Array.from(locationMap.values());

  // Pilih lokasi Tahap 2 (berbeda dari Tahap 1 jika tersedia)
  const stage2Pool = allLocations.filter((loc) => loc.locationKey !== stage1Pick?.locationKey);
  const stage2Location =
    pickHighestHashCandidate(
      stage2Pool.length > 0 ? stage2Pool : allLocations,
      cycleId,
      'stage2',
      (loc) => loc.locationKey
    ) || allLocations[0];

  const stage2Item =
    pickHighestHashCandidate(ANOMALY_ITEMS, cycleId, 'stage2-item', (item) => item.id) ||
    ANOMALY_ITEMS[0];
  const stage2Anchors = getLocationAnchors(stage2Location);
  const stage2Anchor =
    pickHighestHashCandidate(stage2Anchors, cycleId, 'stage2-anchor', (a) => a.id) ||
    stage2Anchors[0] || {
      id: 'fallback-s2',
      position: [3.2, 0.4, 3.2],
      areaLabel: 'area dek utama',
    };

  // Pilih lokasi Tahap 3 (berbeda dari Tahap 2 jika tersedia)
  const stage3Pool = allLocations.filter((loc) => loc.locationKey !== stage2Location?.locationKey);
  const stage3Location =
    pickHighestHashCandidate(
      stage3Pool.length > 0 ? stage3Pool : allLocations,
      cycleId,
      'stage3',
      (loc) => loc.locationKey
    ) || allLocations[0];

  const stage3Anchors = getLocationAnchors(stage3Location);
  const stage3Anchor =
    pickHighestHashCandidate(stage3Anchors, cycleId, 'stage3-anchor', (a) => a.id) ||
    stage3Anchors[0] || {
      id: 'fallback-s3',
      position: [-3.2, 0.4, 3.2],
      areaLabel: 'area dek utama',
    };

  return {
    cycleId,
    cycleStartMs,
    cycleEndMs,
    stage1: stage1Pick,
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
