/**
 * Mesin State Pelarian Tahap 3 & Sistem 3 Nyawa — Void Hunter (Fase v2.6 — Portabel di `src/game/`).
 *
 * Prinsip Desain & Isolasi:
 * - 0 Read/Write Firestore, 0 perubahan `firestore.rules` & `src/config/rumah-store.js`.
 * - Disimpan murni di `sessionStorage` agar ringan, instan, & hilang bersih saat tab ditutup
 *   atau saat pemain Menyerah / Menang / Game Over.
 * - Saat `active === false`, 0% loop, 0% overlay CSS, dan 0% audio chase dijalankan.
 *
 * Keseimbangan Gameplay & Mekanisme 2 Lapisan Waktu:
 * 1. Fase Intimidasi Pembuka (`VOID_INTRO_DURATION_SEC = 3.5d`):
 *    Setiap masuk Benteng Void Hunter (awal maupun ulang nyawa), timer & pengejaran ditahan 3.5d
 *    saat Void Hunter menatap pemain dari balik kabut.
 * 2. Fase Segel Awal (`VOID_SEAL_DURATION_SEC = 14d`):
 *    Selama 14 detik pertama setelah pengejaran dimulai, portal jalan keluar masih tersegel —
 *    klik portal pada jendela ini hanya menggeser lapisan Void atau melempar ke Neraka/Surga.
 * 3. Lapisan 1 — Pad Sigil Lantai: teleport sudut lain + tambahan waktu singkat (`+6d` Benteng, `+4d` Neraka) + cooldown per pad.
 * 4. Lapisan 2 — Portal Dimensi (9 di Benteng, 11 di Neraka, 0 petunjuk):
 *    Setiap geser ruang Void mereset timer dengan batas maksimum menyusut (`40 → 32 → 25 → 19 → 15d`)
 *    dan menaikkan tipis kecepatan Void Hunter.
 * 5. Tanpa Pity Boost: mengulang nyawa memakai probabilitas & kerumitan 100% identik.
 * 6. Dimensi Surga (`heaven`): timer jeda total, 0 Void Hunter, 3 pemandangan putih damai + Pelataran Utama.
 * 7. Popup Panduan Keluar Pertama (`hasSeenEscapeGuide`): jeda timer otomatis 1× saat pertama keluar ke `escape_world`.
 */

import {
  INTERIOR_LOCATION_CATALOG,
  OUTDOOR_LOCATION_CATALOG,
  getHuntLocationById,
  getIslandMetaForHunt,
  pickSafeAnchor,
} from './anomaly-hunt-state.js';

// Katalog Ruang Interior Publik yang memiliki halaman luar (memancarkan pilar sinar tembus atap — v2.6.3)
const YANTRA_INTERIOR_CATALOG = Object.freeze(
  INTERIOR_LOCATION_CATALOG.filter(
    (loc) =>
      loc.kind === 'interior' &&
      loc.parentLocationId &&
      !loc.parentLocationId.startsWith('island:')
  )
);

const ALL_YANTRA_LOCATION_CATALOG = Object.freeze([
  ...OUTDOOR_LOCATION_CATALOG,
  ...YANTRA_INTERIOR_CATALOG,
]);

// Koordinat pangkal pilar sinar atap (`baseY` tepat +4 cm di atas puncak tertinggi masing-masing bangunan/gua — v2.9.1)
// Menembak vertikal ke langit saja (tidak pernah menembus lantai tempat pemain berdiri di Teras Atap Lt. 3, dinding depan, atau pekarangan).
const HOUSE_MODEL_ROOF_BASE_Y = Object.freeze({
  'tropis-modern': 11.96, // +4 cm di atas puncak bingkai pergola/skylight Teras Atap Minimalis (y=11.92; lantai atap y=9.56)
  'pendopo-nusantara': 15.78, // +4 cm di atas puncak Mustaka Joglo (y=15.74; Anjungan belakang y=9.05)
  'studio-bengkel': 13.08, // +4 cm di atas puncak finial panji/lentera Menara Keep (y=13.04; lantai parapet y=11.18)
  'sawah-kebun': 12.40, // +4 cm di atas bubungan atap rumbia (y=12.36; Balkon Bambu belakang y=9.45)
  'kota-teknologi': 16.78, // +4 cm di atas bola suar antena kubah (y=16.74; Sky Ring Deck y=12.65)
  'kabin-pegunungan': 16.12, // +4 cm di atas bubungan puncak A-Frame (y=16.08; Dek Puncak Pinus y=9.25)
  'oasis-gurun': 15.76, // +4 cm di atas sensor cuaca Bio-Dome Mars (y=15.72; Dek Pengamat Bio-Dome y=12.45)
});

function resolveRoofBeaconCoords(parentLocationId, { houseModel = '' } = {}) {
  if (parentLocationId === 'facility:bali-sekolah') {
    return {
      roofPosition: [0, 6.55, -6.5],
      hintText: '🏫 Masuk lewat Koridor Lt. 1 → Ruang Kelas 3D!',
    };
  }
  if (parentLocationId === 'facility:bali-pasar') {
    return {
      roofPosition: [0, 3.55, -5.5],
      hintText: '🏪 Periksa area dalam kios Pasar Ekosistem!',
    };
  }
  if (parentLocationId === 'facility:bali-balai-latihan') {
    return {
      roofPosition: [0, 8.35, -2.2],
      hintText: '🧘 Periksa ruang Pendopo Balai Latihan!',
    };
  }
  if (parentLocationId === 'facility:sulawesi-bengkel') {
    return {
      roofPosition: [0, 5.45, -6.6],
      hintText: '🛠️ Periksa area dalam Bengkel & Garasi!',
    };
  }
  if (parentLocationId === 'theme:gua-basement') {
    return {
      roofPosition: [-4.65, 4.98, 4.2],
      hintText: '🪨 Masuk lewat pintu Arsip Publik 1 (Ruang Batu Gua)!',
    };
  }
  if (parentLocationId === 'theme:perahu-laut') {
    return {
      // Tepat +4 cm di atas puncak tiang radar/bendera Upper Deck (y = 12.62 + 0.04 = 12.66)
      // sehingga tidak pernah menembus lantai geladak Upper Deck (y = 8.10) tempat pemain berdiri
      roofPosition: [4.45, 12.66, -7.85],
      hintText: '⛵ Masuk ke Lantai 2 kapal lalu buka Kabin Kapal Publik untuk klik Suaka Yantra!',
    };
  }
  if (parentLocationId === 'theme:bawah-air') {
    return {
      // Tepat +4 cm di atas puncak menara sonar Kubah Observasi Bawah Laut 360° (y = 15.46 + 0.04 = 15.50)
      // sehingga pilar sinar tidak pernah menembus ke dalam Kubah Observasi Lantai 3 (y = 8.40..13.55)
      roofPosition: [0, 15.5, -4.75],
      hintText: '🫧 Masuk ke Lantai 2 habitat bawah air lalu buka Kamar Publik untuk klik Suaka Yantra!',
    };
  }
  if (parentLocationId === 'theme:luar-angkasa') {
    return {
      // Tepat +4 cm di atas puncak antena suar Kupola Observasi Antariksa 360° (y = 15.92 + 0.04 = 15.96)
      // sehingga pilar sinar tidak pernah menembus ke dalam Kupola Antariksa Lantai 3 (y = 8.40..13.52)
      roofPosition: [0, 15.96, -4.75],
      hintText: '🚀 Masuk ke Lantai 2 stasiun orbital lalu buka Kabin Publik untuk klik Suaka Yantra!',
    };
  }
  if (parentLocationId === 'theme:balon-angkasa') {
    return {
      // Tepat +4 cm di atas puncak mahkota finial Balon Udara Raksasa (y = 31.66 + 0.04 = 31.70)
      // sehingga pilar sinar tidak pernah menembus balon maupun Dek Pembakar Lantai 3 (y = 8.30)
      roofPosition: [0, 31.7, -4.75],
      hintText: '🎈 Masuk ke Lantai 2 Gondola Balon lalu buka Kamar Publik untuk klik Suaka Yantra!',
    };
  }
  if (parentLocationId === 'showcase:sawah-kebun') {
    return {
      roofPosition: [0, HOUSE_MODEL_ROOF_BASE_Y['sawah-kebun'], -4.75],
      hintText: '🚪 Naik ke Lantai 2 lalu masuk Kamar Publik untuk klik Suaka Yantra!',
    };
  }
  if (parentLocationId === 'showcase:kota-teknologi') {
    return {
      roofPosition: [0, HOUSE_MODEL_ROOF_BASE_Y['kota-teknologi'], -4.75],
      hintText: '🚪 Naik ke Lantai 2 lalu masuk Kamar Publik untuk klik Suaka Yantra!',
    };
  }
  const cleanModel = String(houseModel || '').trim().toLowerCase();
  const baseY = HOUSE_MODEL_ROOF_BASE_Y[cleanModel] || HOUSE_MODEL_ROOF_BASE_Y['tropis-modern'];
  return {
    roofPosition: [0, baseY, -4.75],
    hintText: '🚪 Naik ke Lantai 2 lalu masuk Kamar Publik untuk klik Suaka Yantra!',
  };
}

export const VOID_MAX_LIVES = 3;
export const VOID_TARGET_YANTRA = 3;
export const VOID_INTRO_DURATION_SEC = 3.5;
export const VOID_SEAL_DURATION_SEC = 14;
export const VOID_SHIFT_TIMER_CAPS = Object.freeze([40, 32, 25, 19, 15]);
export const VOID_TIMER_ESCAPE_SEC = 95;
// Kurva waktu terbalik pelarian `escape_world` berbasis sisa nyawa (Fase v2.6.2):
// ❤️3 = 135d (eksplorasi murni, 0 petunjuk langit), ❤️2 = 115d (merah ringan vs normal), ❤️1 = 95d (merah padam vs putih)
export const VOID_ESCAPE_TIMER_BY_LIVES = Object.freeze({
  3: 135,
  2: 115,
  1: 95,
});
export const VOID_SIGIL_BONUS_FORTRESS_SEC = 6;
export const VOID_SIGIL_BONUS_HELL_SEC = 4;
export const VOID_CATCH_DISTANCE_METERS = 1.85;
export const VOID_SHAKE_DISTANCE_METERS = 6.0;

export const VOID_LAYER_LABELS = Object.freeze([
  'Aula Obsidian Hijau',
  'Lorong Bayangan Ungu Pekat',
  'Ruang Pilar Hampa Abu-Abu',
]);

export const HEAVEN_PRIMARY_DIMENSION_IDS = Object.freeze([
  'plaza',
  'heaven-light',
  'heaven-sage',
  'heaven-wind',
]);

export const HEAVEN_VIEW_IDS = Object.freeze([
  'plaza',
  'clouds',
  'mirror',
  'colonnade',
  'heaven-light',
  'heaven-sage',
  'heaven-wind',
]);

// 6 Dimensi Neraka Terpadu (Gelombang 1 v2.9.5 + Gelombang 2 v2.9.6): Neraka Utama + 5 Dimensi Lazy-Load
export const HELL_DIMENSION_IDS = Object.freeze([
  'hell-caldera',
  'hell-tsunami',
  'hell-eye',
  'hell-shrinking',
  'hell-freefall',
  'hell-titan',
]);

export const LAZY_HELL_DIMENSION_IDS = Object.freeze([
  'hell-tsunami',
  'hell-eye',
  'hell-shrinking',
  'hell-freefall',
  'hell-titan',
]);

export const HELL_MAX_TOTAL_PORTALS = 10;

export function isLazyHellDimension(dimId) {
  return LAZY_HELL_DIMENSION_IDS.includes(dimId);
}

/**
 * Hukum Eskalasi Probabilitas Portal Bertingkat Sesuai Kedalaman Neraka (`hellDepth` — v2.9.5):
 * - Tepat 1 Portal Keluar (`'escape'`)
 * - Tepat 1 Portal Surga (`'heaven'`)
 * - `2 + hellDepth` Portal Loop / Neraka Lebih Dalam (`'hell_loop'`), dibatasi maks. 8
 *   sehingga total portal berkisar 5 (Depth 1 → 1/5 = 20%) hingga maks. 10 (Depth 6+ → 1/10 = 10%).
 */
export function getHellPortalComposition(hellDepth = 1) {
  const depth = Math.max(1, Math.floor(Number(hellDepth) || 1));
  const escapeCount = 1;
  const heavenCount = 1;
  const maxLoop = Math.max(1, HELL_MAX_TOTAL_PORTALS - escapeCount - heavenCount);
  const loopCount = Math.min(maxLoop, 2 + depth);
  const total = escapeCount + heavenCount + loopCount;
  const escapeChance = escapeCount / total;
  return {
    depth,
    escapeCount,
    heavenCount,
    loopCount,
    total,
    escapeChance,
    escapeChancePct: Math.round(escapeChance * 1000) / 10,
    escapeFraction: `1/${total}`,
  };
}

export function buildHellPortalRoles(hellDepth = 1) {
  const comp = getHellPortalComposition(hellDepth);
  const roles = ['escape', 'heaven'];
  for (let i = 0; i < comp.loopCount; i += 1) {
    roles.push('hell_loop');
  }
  return shuffleArray(roles);
}

const SESSION_STORAGE_KEY = 'rumah_memori_void_chase_v26';

// 9 Portal di Benteng Void Hunter (5 geser ruang Void, 2 Neraka, 1 Surga langka, 1 Keluar Asli)
const FORTRESS_BASE_ROLES = Object.freeze([
  'shift',
  'shift',
  'shift',
  'shift',
  'shift',
  'hell',
  'hell',
  'heaven',
  'escape',
]);

function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getShrinkingTimerCap(shiftCount = 0) {
  const idx = Math.max(0, Math.min(VOID_SHIFT_TIMER_CAPS.length - 1, Math.floor(Number(shiftCount) || 0)));
  return VOID_SHIFT_TIMER_CAPS[idx];
}

export function getEscapeTimerForLives(lives = VOID_MAX_LIVES) {
  const clamped = Math.max(1, Math.min(VOID_MAX_LIVES, Math.round(Number(lives) || VOID_MAX_LIVES)));
  return VOID_ESCAPE_TIMER_BY_LIVES[clamped] || VOID_TIMER_ESCAPE_SEC;
}

function pickRandomYantraTarget(excludeLocationId = '', { forceKind = '' } = {}) {
  const sourcePool =
    forceKind === 'interior'
      ? YANTRA_INTERIOR_CATALOG
      : forceKind === 'outdoor'
        ? OUTDOOR_LOCATION_CATALOG
        : ALL_YANTRA_LOCATION_CATALOG;
  const candidates = sourcePool.filter((loc) => loc.locationId !== excludeLocationId);
  const pool = candidates.length > 0 ? candidates : sourcePool;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const anchor = pickSafeAnchor(chosen.getAnchors(), { random: true });
  const islandMeta = getIslandMetaForHunt(chosen.islandId);
  const isInterior = chosen.kind === 'interior';

  return {
    locationId: chosen.locationId,
    kind: isInterior ? 'interior' : 'outdoor',
    isInterior,
    stage: chosen.stage,
    islandId: chosen.islandId,
    islandName: islandMeta.name,
    islandShortName: islandMeta.shortName,
    islandEmoji: islandMeta.emoji,
    name: chosen.name,
    shortName: chosen.shortName,
    emoji: chosen.emoji,
    facilityId: chosen.facilityId || chosen.parentFacilityId || '',
    spotId: chosen.spotId || '',
    cosmosId: chosen.cosmosId || '',
    dimensionId: chosen.dimensionId || '',
    themeId: chosen.themeId || chosen.parentThemeId || 'standar',
    houseModel: chosen.houseModel || chosen.parentHouseModel || '',
    parentLocationId: chosen.parentLocationId || '',
    parentFacilityId: chosen.parentFacilityId || '',
    parentThemeId: chosen.parentThemeId || '',
    parentHouseModel: chosen.parentHouseModel || '',
    templateId: chosen.templateId || '',
    roomId: chosen.roomId || '',
    anchorId: anchor.id,
    anchorAreaLabel: anchor.areaLabel || (isInterior ? 'dalam ruang interior' : 'area terbuka'),
    position: [...anchor.position],
  };
}

function createIdleState() {
  const initialCap = getShrinkingTimerCap(0);
  return {
    active: false,
    phase: 'idle', // 'idle' | 'fortress' | 'hell' | 'heaven' | 'escape_world' | 'victory' | 'gameover'
    lives: VOID_MAX_LIVES,
    maxLives: VOID_MAX_LIVES,
    yantraFound: 0,
    targetYantra: VOID_TARGET_YANTRA,
    timerSec: initialCap,
    maxTimerSec: initialCap,
    timerPaused: true,
    introRemainingSec: 0,
    chaseElapsedSec: 0,
    voidShiftCount: 0,
    voidLayerIndex: 0, // 0 = Hijau Obsidian, 1 = Ungu Pekat, 2 = Hampa Abu-Abu
    heavenView: 'plaza', // 'plaza' | 'clouds' | 'mirror' | 'colonnade' | 'heaven-light' | 'heaven-sage' | 'heaven-wind'
    lastHeavenDimensionId: '',
    hellDepth: 0, // 0 di luar Neraka; mulai 1 saat pertama masuk Neraka, +1 tiap jatuh ke Portal Loop
    hellDimension: 'hell-caldera', // 'hell-caldera' | 'hell-tsunami' | 'hell-eye' | 'hell-shrinking' | 'hell-freefall' | 'hell-titan'
    lastHellDimensionId: '',
    heavenClueUnlocked: false, // Eksklusif 1× per Suaka hanya jika sempat masuk Dimensi Surga (`void-heaven`)
    hasSeenEscapeGuide: false,
    activeYantraTarget: null,
    lastYantraLocationId: '',
    fortressPortals: shuffleArray(FORTRESS_BASE_ROLES),
    hellPortals: buildHellPortalRoles(1),
    portalShuffleCount: 0,
    canClaimSpotlight: false,
    startedAt: 0,
    completedAt: 0,
  };
}

function readStateFromSession() {
  try {
    const raw = window.sessionStorage?.getItem(SESSION_STORAGE_KEY);
    if (!raw) return createIdleState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createIdleState();

    const validPhases = [
      'idle',
      'fortress',
      'hell',
      'heaven',
      'escape_world',
      'victory',
      'gameover',
    ];
    const phase = validPhases.includes(parsed.phase) ? parsed.phase : 'idle';
    const active =
      Boolean(parsed.active) && ['fortress', 'hell', 'heaven', 'escape_world'].includes(phase);
    const lives = Math.max(0, Math.min(VOID_MAX_LIVES, Number(parsed.lives) ?? VOID_MAX_LIVES));
    const shiftCount = Math.max(0, Math.floor(Number(parsed.voidShiftCount) || 0));
    const fallbackCap =
      phase === 'escape_world'
        ? getEscapeTimerForLives(lives || VOID_MAX_LIVES)
        : getShrinkingTimerCap(shiftCount);

    const resolvedHellDepth =
      phase === 'hell' ? Math.max(1, Math.floor(Number(parsed.hellDepth) || 1)) : 0;
    const expectedHellCount = getHellPortalComposition(Math.max(1, resolvedHellDepth || 1)).total;
    const parsedHellPortals = Array.isArray(parsed.hellPortals)
      ? parsed.hellPortals.map((r) => (r === 'decoy' || r === 'fortress' ? 'hell_loop' : r))
      : null;
    const hasValidHellPortals =
      Array.isArray(parsedHellPortals) &&
      parsedHellPortals.length === expectedHellCount &&
      parsedHellPortals.includes('escape') &&
      parsedHellPortals.includes('heaven');

    return {
      active,
      phase: active ? phase : phase === 'victory' ? 'victory' : 'idle',
      lives,
      maxLives: VOID_MAX_LIVES,
      yantraFound: Math.max(0, Math.min(VOID_TARGET_YANTRA, Number(parsed.yantraFound) || 0)),
      targetYantra: VOID_TARGET_YANTRA,
      timerSec: Math.max(0, Number(parsed.timerSec) || fallbackCap),
      maxTimerSec: Math.max(15, Number(parsed.maxTimerSec) || fallbackCap),
      timerPaused: phase === 'heaven' ? true : Boolean(parsed.timerPaused),
      introRemainingSec: Math.max(0, Math.min(VOID_INTRO_DURATION_SEC, Number(parsed.introRemainingSec) || 0)),
      chaseElapsedSec: Math.max(0, Number(parsed.chaseElapsedSec) || 0),
      voidShiftCount: shiftCount,
      voidLayerIndex: ((Number(parsed.voidLayerIndex) || 0) % 3 + 3) % 3,
      heavenView: HEAVEN_VIEW_IDS.includes(parsed.heavenView) ? parsed.heavenView : 'plaza',
      lastHeavenDimensionId: HEAVEN_PRIMARY_DIMENSION_IDS.includes(parsed.lastHeavenDimensionId)
        ? parsed.lastHeavenDimensionId
        : '',
      hellDepth: resolvedHellDepth,
      hellDimension: HELL_DIMENSION_IDS.includes(parsed.hellDimension)
        ? parsed.hellDimension
        : 'hell-caldera',
      lastHellDimensionId: HELL_DIMENSION_IDS.includes(parsed.lastHellDimensionId)
        ? parsed.lastHellDimensionId
        : '',
      heavenClueUnlocked: Boolean(parsed.heavenClueUnlocked),
      hasSeenEscapeGuide: Boolean(parsed.hasSeenEscapeGuide),
      activeYantraTarget: parsed.activeYantraTarget || null,
      lastYantraLocationId: String(parsed.lastYantraLocationId || ''),
      fortressPortals:
        Array.isArray(parsed.fortressPortals) && parsed.fortressPortals.length === FORTRESS_BASE_ROLES.length
          ? parsed.fortressPortals
          : shuffleArray(FORTRESS_BASE_ROLES),
      hellPortals: hasValidHellPortals ? parsedHellPortals : buildHellPortalRoles(resolvedHellDepth || 1),
      portalShuffleCount: Number(parsed.portalShuffleCount) || 0,
      canClaimSpotlight: Boolean(parsed.canClaimSpotlight),
      startedAt: Number(parsed.startedAt) || 0,
      completedAt: Number(parsed.completedAt) || 0,
    };
  } catch {
    return createIdleState();
  }
}

function writeStateToSession(state) {
  try {
    if (!state.active && !state.canClaimSpotlight && state.phase === 'idle') {
      window.sessionStorage?.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    window.sessionStorage?.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan bila sessionStorage dibatasi
  }
}

export function createVoidChaseController({ onChange = () => {} } = {}) {
  let state = readStateFromSession();
  let lastSessionSaveSec = -1;

  function persistAndNotify(reason = 'update', { persist = true } = {}) {
    if (persist) {
      writeStateToSession(state);
    }
    onChange(getSnapshot(), reason);
  }

  function getSnapshot() {
    const isArenaPhase =
      state.phase === 'fortress' || state.phase === 'hell' || state.phase === 'heaven';
    const isHeaven = state.phase === 'heaven';
    const isIntroActive = state.active && state.phase === 'fortress' && state.introRemainingSec > 0;
    const isSealActive =
      state.active &&
      (state.phase === 'fortress' || state.phase === 'hell') &&
      state.chaseElapsedSec < VOID_SEAL_DURATION_SEC;
    const isEffectivelyPaused = !state.active || state.timerPaused || isHeaven || isIntroActive;
    const timerRatio =
      state.maxTimerSec > 0
        ? Math.max(0, Math.min(1, state.timerSec / state.maxTimerSec))
        : 1;

    const activeHellDepth = state.phase === 'hell' ? Math.max(1, state.hellDepth || 1) : 0;
    const hellComposition = getHellPortalComposition(Math.max(1, activeHellDepth || 1));

    return {
      active: state.active,
      phase: state.phase,
      lives: state.lives,
      maxLives: state.maxLives,
      yantraFound: state.yantraFound,
      targetYantra: state.targetYantra,
      timerSec: state.timerSec,
      maxTimerSec: state.maxTimerSec,
      timerRatio,
      timerPaused: isEffectivelyPaused,
      introRemainingSec: state.introRemainingSec,
      isIntroActive,
      chaseElapsedSec: state.chaseElapsedSec,
      sealRemainingSec: Math.max(0, VOID_SEAL_DURATION_SEC - state.chaseElapsedSec),
      isSealActive,
      voidShiftCount: state.voidShiftCount,
      currentTimerCapSec: getShrinkingTimerCap(state.voidShiftCount),
      escapeTimerCapSec: getEscapeTimerForLives(state.lives || VOID_MAX_LIVES),
      voidLayerIndex: state.voidLayerIndex,
      voidLayerName: VOID_LAYER_LABELS[state.voidLayerIndex] || VOID_LAYER_LABELS[0],
      heavenView: state.heavenView,
      lastHeavenDimensionId: state.lastHeavenDimensionId,
      hellDepth: activeHellDepth,
      hellDimension: state.hellDimension,
      lastHellDimensionId: state.lastHellDimensionId,
      hellPortalComposition: hellComposition,
      heavenClueUnlocked: Boolean(state.heavenClueUnlocked),
      hasSeenEscapeGuide: state.hasSeenEscapeGuide,
      isHeaven,
      isArenaPhase,
      isEscapeWorld: state.active && state.phase === 'escape_world',
      activeYantraTarget: state.activeYantraTarget ? { ...state.activeYantraTarget } : null,
      fortressPortals: [...state.fortressPortals],
      hellPortals: [...state.hellPortals],
      portalShuffleCount: state.portalShuffleCount,
      canClaimSpotlight: state.canClaimSpotlight,
    };
  }

  /**
   * Memilih secara acak (tanpa mengulang langsung dimensi sebelumnya) salah satu dari
   * 6 Dimensi Neraka (`hell-caldera`, `hell-tsunami`, `hell-eye`, `hell-shrinking`, `hell-freefall`, `hell-titan`).
   */
  function pickNextHellDimension(excludeId = '') {
    const blocked =
      excludeId || state.lastHellDimensionId || (state.phase === 'hell' ? state.hellDimension : '');
    const candidates = HELL_DIMENSION_IDS.filter((id) => id !== blocked);
    const pool = candidates.length > 0 ? candidates : HELL_DIMENSION_IDS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * Memulai atau mereset sesi Tahap 3 di fase pilihan (default: `'fortress'` dengan 3 nyawa penuh,
   * 3.5d intimidasi pembuka, batas awal 40d, & 0 pergeseran).
   */
  function startChase({
    phase = 'fortress',
    resetLives = true,
    lives = null,
    resetYantra = true,
    heavenView = 'plaza',
    hellDimension = '',
    hellDepth = null,
    skipIntro = false,
    skipSeal = false,
    heavenClueUnlocked = null,
  } = {}) {
    const targetPhase = ['fortress', 'hell', 'heaven', 'escape_world'].includes(phase)
      ? phase
      : 'fortress';
    const isEscape = targetPhase === 'escape_world';
    const isHellTarget = targetPhase === 'hell';
    const resolvedLives =
      lives !== null && lives !== undefined
        ? Math.max(1, Math.min(VOID_MAX_LIVES, Math.round(Number(lives) || VOID_MAX_LIVES)))
        : resetLives
          ? VOID_MAX_LIVES
          : Math.max(1, state.lives || VOID_MAX_LIVES);
    const nextCap = isEscape ? getEscapeTimerForLives(resolvedLives) : getShrinkingTimerCap(0);
    const nextTarget =
      !resetYantra && state.activeYantraTarget
        ? state.activeYantraTarget
        : pickRandomYantraTarget(state.lastYantraLocationId);
    const nextIntro = targetPhase === 'fortress' && !skipIntro ? VOID_INTRO_DURATION_SEC : 0;
    const resolvedHeavenClue =
      heavenClueUnlocked !== null
        ? Boolean(heavenClueUnlocked)
        : targetPhase === 'heaven'
          ? true
          : resetYantra || resetLives
            ? false
            : Boolean(state.heavenClueUnlocked);
    const resolvedHellDepth = isHellTarget
      ? Math.max(1, Math.floor(Number(hellDepth) || 1))
      : 0;
    const resolvedHellDim = isHellTarget
      ? HELL_DIMENSION_IDS.includes(hellDimension)
        ? hellDimension
        : pickNextHellDimension()
      : 'hell-caldera';

    state = {
      ...state,
      active: true,
      phase: targetPhase,
      lives: resolvedLives,
      maxLives: VOID_MAX_LIVES,
      yantraFound: resetYantra ? 0 : state.yantraFound,
      targetYantra: VOID_TARGET_YANTRA,
      timerSec: nextCap,
      maxTimerSec: nextCap,
      timerPaused: targetPhase === 'heaven',
      introRemainingSec: nextIntro,
      chaseElapsedSec: skipSeal ? VOID_SEAL_DURATION_SEC : 0,
      voidShiftCount: 0,
      voidLayerIndex: 0,
      heavenView: HEAVEN_VIEW_IDS.includes(heavenView) ? heavenView : 'plaza',
      hellDepth: resolvedHellDepth,
      hellDimension: resolvedHellDim,
      lastHellDimensionId: isHellTarget ? resolvedHellDim : state.lastHellDimensionId,
      heavenClueUnlocked: resolvedHeavenClue,
      hasSeenEscapeGuide: resetYantra ? false : state.hasSeenEscapeGuide,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
      fortressPortals: shuffleArray(FORTRESS_BASE_ROLES),
      hellPortals: buildHellPortalRoles(Math.max(1, resolvedHellDepth || 1)),
      portalShuffleCount: state.portalShuffleCount + 1,
      canClaimSpotlight: false,
      startedAt: state.startedAt || Date.now(),
      completedAt: 0,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify(`start-${targetPhase}`);
    return getSnapshot();
  }

  /**
   * Berpindah antar 3 arena 3D khusus (`fortress`, `hell`, `heaven`) sambil menjaga nyawa & progres Suaka.
   */
  function enterArena(
    arenaPhase,
    {
      resetTimer = false,
      heavenView = 'plaza',
      hellDimension = '',
      hellDepth = null,
      withIntro = false,
      incrementShift = false,
    } = {}
  ) {
    if (!['fortress', 'hell', 'heaven'].includes(arenaPhase)) return getSnapshot();

    if (!state.active) {
      return startChase({
        phase: arenaPhase,
        resetLives: true,
        resetYantra: true,
        heavenView,
        hellDimension,
        hellDepth,
        skipIntro: !withIntro && arenaPhase !== 'fortress',
      });
    }

    const nextTarget =
      state.activeYantraTarget || pickRandomYantraTarget(state.lastYantraLocationId);
    const nextShiftCount = incrementShift ? state.voidShiftCount + 1 : state.voidShiftCount;
    const capForShift = getShrinkingTimerCap(nextShiftCount);

    let nextTimerSec = state.timerSec;
    let nextMaxTimerSec = state.maxTimerSec;
    if (resetTimer || incrementShift || nextTimerSec <= 0) {
      nextTimerSec = arenaPhase === 'hell' ? Math.max(25, capForShift) : capForShift;
      nextMaxTimerSec = nextTimerSec;
    } else if (arenaPhase === 'hell' && state.phase === 'fortress') {
      nextTimerSec = Math.max(25, capForShift);
      nextMaxTimerSec = nextTimerSec;
    } else if (arenaPhase === 'fortress' && state.phase === 'hell') {
      nextTimerSec = capForShift;
      nextMaxTimerSec = capForShift;
    }

    const resolvedHeavenView = HEAVEN_VIEW_IDS.includes(heavenView) ? heavenView : 'plaza';
    const nextLastHeavenDim = HEAVEN_PRIMARY_DIMENSION_IDS.includes(resolvedHeavenView)
      ? resolvedHeavenView
      : state.lastHeavenDimensionId;

    const isHell = arenaPhase === 'hell';
    const nextHellDepth = isHell
      ? hellDepth !== null && hellDepth !== undefined
        ? Math.max(1, Math.floor(Number(hellDepth) || 1))
        : state.phase === 'hell'
          ? Math.max(1, state.hellDepth || 1)
          : 1
      : 0;
    const nextHellDim = isHell
      ? HELL_DIMENSION_IDS.includes(hellDimension)
        ? hellDimension
        : pickNextHellDimension()
      : 'hell-caldera';

    state = {
      ...state,
      active: true,
      phase: arenaPhase,
      timerSec: nextTimerSec,
      maxTimerSec: nextMaxTimerSec,
      timerPaused: arenaPhase === 'heaven',
      introRemainingSec: arenaPhase === 'fortress' && withIntro ? VOID_INTRO_DURATION_SEC : 0,
      voidShiftCount: nextShiftCount,
      heavenView: arenaPhase === 'heaven' ? resolvedHeavenView : state.heavenView,
      lastHeavenDimensionId: arenaPhase === 'heaven' ? nextLastHeavenDim : state.lastHeavenDimensionId,
      hellDepth: nextHellDepth,
      hellDimension: nextHellDim,
      lastHellDimensionId: isHell ? nextHellDim : state.lastHellDimensionId,
      heavenClueUnlocked: arenaPhase === 'heaven' ? true : Boolean(state.heavenClueUnlocked),
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
      fortressPortals:
        arenaPhase === 'fortress' ? shuffleArray(FORTRESS_BASE_ROLES) : state.fortressPortals,
      hellPortals: isHell ? buildHellPortalRoles(nextHellDepth) : state.hellPortals,
      portalShuffleCount: state.portalShuffleCount + 1,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify(`enter-${arenaPhase}`);
    return getSnapshot();
  }

  /**
   * Terjun ke lapisan Neraka lebih dalam (`hellDepth + 1` — Fase v2.9.5):
   * - Memutar ke dimensi Neraka acak baru (tanpa mengulang langsung dimensi aktif).
   * - Memperluas jumlah portal sesuai hukum eskalasi (`1 Keluar + 1 Surga + min(8, 2 + depth) Loop`).
   * - Menyusutkan batas waktu secara bertahap (min. 22d di dimensi bahaya agar tetap adil).
   */
  function descendHellDepth({ targetDimension = '', skipSeal = false } = {}) {
    const nextDepth = state.phase === 'hell' ? Math.max(1, (state.hellDepth || 1) + 1) : 1;
    const nextShiftCount = state.voidShiftCount + 1;
    const rawCap = getShrinkingTimerCap(nextShiftCount);
    const nextCap = Math.max(22, rawCap);
    const nextDim = HELL_DIMENSION_IDS.includes(targetDimension)
      ? targetDimension
      : pickNextHellDimension(state.hellDimension);
    const nextTarget =
      state.activeYantraTarget || pickRandomYantraTarget(state.lastYantraLocationId);

    state = {
      ...state,
      active: true,
      phase: 'hell',
      lives: Math.max(1, state.lives || VOID_MAX_LIVES),
      hellDepth: nextDepth,
      hellDimension: nextDim,
      lastHellDimensionId: nextDim,
      voidShiftCount: nextShiftCount,
      timerSec: nextCap,
      maxTimerSec: nextCap,
      timerPaused: false,
      introRemainingSec: 0,
      chaseElapsedSec: skipSeal
        ? Math.max(state.chaseElapsedSec, VOID_SEAL_DURATION_SEC)
        : state.chaseElapsedSec,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
      hellPortals: buildHellPortalRoles(nextDepth),
      portalShuffleCount: state.portalShuffleCount + 1,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('hell-descend');
    return getSnapshot();
  }

  /**
   * Lapisan 2: Pergeseran Ruang Void (di Benteng maupun putar balik di Neraka):
   * - Mengacak ulang total seluruh fungsi portal.
   * - Memutar lapisan visual Void (`0 -> 1 -> 2`) saat di Benteng.
   * - Mereset timer dengan batas maksimum yang terus menyusut (`40 -> 32 -> 25 -> 19 -> 15d`).
   */
  function applyVoidShift(arenaPhase = state.phase) {
    const nextShiftCount = state.voidShiftCount + 1;
    const nextCap = getShrinkingTimerCap(nextShiftCount);
    const nextLayer =
      arenaPhase === 'fortress'
        ? (state.voidLayerIndex + 1 + Math.floor(Math.random() * 2)) % 3
        : state.voidLayerIndex;

    state = {
      ...state,
      voidShiftCount: nextShiftCount,
      voidLayerIndex: nextLayer,
      timerSec: nextCap,
      maxTimerSec: nextCap,
      timerPaused: false,
      fortressPortals:
        arenaPhase === 'fortress' ? shuffleArray(FORTRESS_BASE_ROLES) : state.fortressPortals,
      hellPortals:
        arenaPhase === 'hell'
          ? buildHellPortalRoles(Math.max(1, state.hellDepth || 1))
          : state.hellPortals,
      portalShuffleCount: state.portalShuffleCount + 1,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('void-shift');
    return getSnapshot();
  }

  /**
   * Lapisan 1: Bonus waktu singkat dari Pad Sigil Lantai (`+6d` Benteng, `+4d` Neraka).
   */
  function applySigilTimeBonus(arenaPhase = state.phase) {
    if (!state.active || (arenaPhase !== 'fortress' && arenaPhase !== 'hell')) {
      return { addedSec: 0, snapshot: getSnapshot() };
    }
    const bonus = arenaPhase === 'hell' ? VOID_SIGIL_BONUS_HELL_SEC : VOID_SIGIL_BONUS_FORTRESS_SEC;
    const hardCeil = Math.max(state.maxTimerSec + bonus, 45);
    const nextSec = Math.min(hardCeil, state.timerSec + bonus);
    const addedSec = Math.max(0, Math.round(nextSec - state.timerSec));
    state = {
      ...state,
      timerSec: nextSec,
      maxTimerSec: Math.max(state.maxTimerSec, nextSec),
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('sigil-bonus');
    return { addedSec: bonus, snapshot: getSnapshot() };
  }

  /**
   * Memilih secara acak (tanpa mengulang langsung dimensi sebelumnya) salah satu dari
   * 4 Dimensi Surga utama (`plaza`, `heaven-light`, `heaven-sage`, `heaven-wind`) saat
   * pemain memasuki Portal Surga di Void Hunter (Fase v2.9.3).
   */
  function pickNextHeavenDimension() {
    const candidates = HEAVEN_PRIMARY_DIMENSION_IDS.filter(
      (id) => id !== state.lastHeavenDimensionId
    );
    const pool = candidates.length > 0 ? candidates : HEAVEN_PRIMARY_DIMENSION_IDS;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    state = {
      ...state,
      lastHeavenDimensionId: chosen,
    };
    return chosen;
  }

  /**
   * Memperbarui sub-pemandangan aktif di Dimensi Surga (`plaza | clouds | mirror | colonnade | heaven-light | heaven-sage | heaven-wind`).
   */
  function setHeavenView(viewId = 'plaza') {
    const clean = HEAVEN_VIEW_IDS.includes(viewId) ? viewId : 'plaza';
    state = {
      ...state,
      heavenView: clean,
      lastHeavenDimensionId: HEAVEN_PRIMARY_DIMENSION_IDS.includes(clean)
        ? clean
        : state.lastHeavenDimensionId,
      timerPaused: true,
    };
    persistAndNotify('heaven-view');
    return getSnapshot();
  }

  /**
   * Lolos dari Benteng / Neraka / Surga menuju dunia memori normal untuk mencari Suaka Yantra.
   * Batas waktu mengikuti kurva terbalik sisa nyawa (`❤️3 = 135d`, `❤️2 = 115d`, `❤️1 = 95d`).
   * Jika ini pertama kalinya keluar dalam sesi (`!hasSeenEscapeGuide`), otomatis jeda timer
   * untuk menampilkan Popup Panduan Suaka Yantra!
   */
  function escapeToNormalWorld({ resetTimer = true, triggerFirstGuide = true, fromHeaven = false } = {}) {
    const resolvedLives = Math.max(1, Math.min(VOID_MAX_LIVES, state.lives || VOID_MAX_LIVES));
    const escapeCap = getEscapeTimerForLives(resolvedLives);
    const nextTarget =
      state.activeYantraTarget || pickRandomYantraTarget(state.lastYantraLocationId);
    const nextTimer = resetTimer
      ? escapeCap
      : Math.max(30, Math.min(escapeCap, state.timerSec || escapeCap));
    const shouldShowGuide = Boolean(triggerFirstGuide && !state.hasSeenEscapeGuide);
    const nextHeavenClue = Boolean(fromHeaven || state.phase === 'heaven' || state.heavenClueUnlocked);

    state = {
      ...state,
      active: true,
      phase: 'escape_world',
      lives: resolvedLives,
      timerSec: nextTimer,
      maxTimerSec: escapeCap,
      timerPaused: shouldShowGuide,
      introRemainingSec: 0,
      hellDepth: 0,
      heavenClueUnlocked: nextHeavenClue,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('escape-world');
    return {
      shouldShowGuide,
      snapshot: getSnapshot(),
    };
  }

  /**
   * Helper khusus Admin (v2.6.2): langsung menguji pelarian `escape_world` pada level nyawa
   * tertentu (`3` = 135d normal, `2` = 115d merah ringan, `1` = 95d merah padam vs putih).
   */
  function startEscapeWorldForAdmin({
    lives = VOID_MAX_LIVES,
    resetYantra = true,
    triggerFirstGuide = false,
  } = {}) {
    const clampedLives = Math.max(1, Math.min(VOID_MAX_LIVES, Math.round(Number(lives) || VOID_MAX_LIVES)));
    const escapeCap = getEscapeTimerForLives(clampedLives);
    const nextTarget =
      !resetYantra && state.activeYantraTarget
        ? state.activeYantraTarget
        : pickRandomYantraTarget(state.lastYantraLocationId);
    const shouldShowGuide = Boolean(triggerFirstGuide);

    state = {
      ...state,
      active: true,
      phase: 'escape_world',
      lives: clampedLives,
      maxLives: VOID_MAX_LIVES,
      yantraFound: resetYantra ? 0 : state.yantraFound,
      targetYantra: VOID_TARGET_YANTRA,
      timerSec: escapeCap,
      maxTimerSec: escapeCap,
      timerPaused: shouldShowGuide,
      introRemainingSec: 0,
      chaseElapsedSec: 0,
      voidShiftCount: 0,
      voidLayerIndex: 0,
      hellDepth: 0,
      heavenClueUnlocked: false,
      hasSeenEscapeGuide: !shouldShowGuide,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
      canClaimSpotlight: false,
      startedAt: state.startedAt || Date.now(),
      completedAt: 0,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify(`admin-escape-lives-${clampedLives}`);
    return {
      shouldShowGuide,
      snapshot: getSnapshot(),
    };
  }

  /**
   * Helper khusus Admin (v2.6.3): menyetel target Suaka Yantra aktif ke salah satu ruang interior
   * agar Admin dapat menguji pilar sinar tembus atap dari halaman luar lalu masuk kamar untuk mengkliknya.
   */
  function startInteriorYantraTestForAdmin({ lives = 2 } = {}) {
    const clampedLives = Math.max(1, Math.min(VOID_MAX_LIVES, Math.round(Number(lives) || 2)));
    const escapeCap = getEscapeTimerForLives(clampedLives);
    const nextTarget = pickRandomYantraTarget(state.activeYantraTarget?.locationId || '', {
      forceKind: 'interior',
    });

    state = {
      ...state,
      active: true,
      phase: 'escape_world',
      lives: clampedLives,
      maxLives: VOID_MAX_LIVES,
      yantraFound: state.phase === 'escape_world' ? state.yantraFound : 0,
      targetYantra: VOID_TARGET_YANTRA,
      timerSec: escapeCap,
      maxTimerSec: escapeCap,
      timerPaused: false,
      introRemainingSec: 0,
      chaseElapsedSec: 0,
      voidShiftCount: 0,
      voidLayerIndex: 0,
      hellDepth: 0,
      heavenClueUnlocked: false,
      hasSeenEscapeGuide: true,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
      canClaimSpotlight: false,
      startedAt: state.startedAt || Date.now(),
      completedAt: 0,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('admin-yantra-interior-test');
    return getSnapshot();
  }

  /**
   * Dipanggil saat pemain menekan "🏃 Mulai Lari!" pada Popup Panduan Keluar Pertama.
   */
  function confirmEscapeGuideStart() {
    state = {
      ...state,
      hasSeenEscapeGuide: true,
      timerPaused: state.phase === 'heaven',
    };
    persistAndNotify('escape-guide-confirmed');
    return getSnapshot();
  }

  /**
   * Resolusi peran portal di Benteng (`0..8`) atau Neraka (`0..10`).
   * Selama Fase Segel Awal (`chaseElapsedSec < 14d`), portal `'escape'` masih tersegel
   * sehingga otomatis berbelok menjadi geser ruang (`'shift'` di Benteng / `'decoy'` di Neraka)!
   */
  function resolvePortalRole(arenaPhase, doorIndex) {
    const idx = Math.max(0, Number(doorIndex) || 0);
    const isSealed = state.chaseElapsedSec < VOID_SEAL_DURATION_SEC;

    if (arenaPhase === 'hell') {
      const raw = state.hellPortals[idx % state.hellPortals.length] || 'hell_loop';
      if (raw === 'escape' && isSealed) {
        return 'hell_loop';
      }
      return raw === 'decoy' || raw === 'fortress' ? 'hell_loop' : raw;
    }

    const raw = state.fortressPortals[idx % state.fortressPortals.length] || 'shift';
    if (raw === 'escape' && isSealed) {
      return 'shift';
    }
    return raw;
  }

  function setTimerPaused(paused) {
    const next = state.phase === 'heaven' ? true : Boolean(paused);
    if (next === state.timerPaused) return;
    state = {
      ...state,
      timerPaused: next,
    };
    persistAndNotify('pause-change', { persist: false });
  }

  /**
   * Menjalankan detak fase intimidasi 3.5 detik & timer mundur Tahap 3.
   */
  function tickTimer(deltaSec, { externallyPaused = false } = {}) {
    if (!state.active) return { expired: false, introJustEnded: false };
    const dt = Math.max(0, Math.min(0.25, Number(deltaSec) || 0));

    // 1. Fase Intimidasi Pembuka 3.5 detik di Benteng Void Hunter (timer & kejar ditahan)
    if (state.phase === 'fortress' && state.introRemainingSec > 0) {
      if (externallyPaused) return { expired: false, introJustEnded: false };
      const nextIntro = Math.max(0, state.introRemainingSec - dt);
      const introJustEnded = nextIntro <= 0;
      state = {
        ...state,
        introRemainingSec: nextIntro,
      };
      if (introJustEnded) {
        persistAndNotify('intro-ended');
      }
      return { expired: false, introJustEnded, timerSec: state.timerSec };
    }

    if (externallyPaused || state.timerPaused || state.phase === 'heaven') {
      return { expired: false, introJustEnded: false };
    }
    if (
      state.phase !== 'fortress' &&
      state.phase !== 'hell' &&
      state.phase !== 'escape_world'
    ) {
      return { expired: false, introJustEnded: false };
    }

    const nextChaseElapsed =
      state.phase === 'fortress' || state.phase === 'hell'
        ? state.chaseElapsedSec + dt
        : state.chaseElapsedSec;
    const nextSec = Math.max(0, state.timerSec - dt);

    state = {
      ...state,
      chaseElapsedSec: nextChaseElapsed,
      timerSec: nextSec,
    };

    const wholeSec = Math.ceil(nextSec);
    if (wholeSec !== lastSessionSaveSec) {
      lastSessionSaveSec = wholeSec;
      writeStateToSession(state);
    }

    return {
      expired: nextSec <= 0,
      introJustEnded: false,
      timerSec: nextSec,
    };
  }

  /**
   * Penalti tertangkap Void Hunter (< 1.85m) atau timer habis:
   * - Kurangi 1 nyawa.
   * - Sisa > 0: kembali ke Benteng Void Hunter dengan tingkat kesulitan & probabilitas 100% SAMA
   *   (tanpa pity boost!), 3.5d intimidasi baru, segel awal baru, batas 40d segar, & portal diacak ulang.
   * - Sisa === 0: GAME OVER.
   */
  function registerFailure(reason = 'caught') {
    if (!state.active) {
      return { gameOver: false, remainingLives: state.lives, reason };
    }

    const nextLives = Math.max(0, state.lives - 1);

    if (nextLives > 0) {
      const initialCap = getShrinkingTimerCap(0);
      state = {
        ...state,
        active: true,
        phase: 'fortress',
        lives: nextLives,
        timerSec: initialCap,
        maxTimerSec: initialCap,
        timerPaused: false,
        introRemainingSec: VOID_INTRO_DURATION_SEC,
        chaseElapsedSec: 0,
        voidShiftCount: 0,
        voidLayerIndex: 0,
        hellDepth: 0,
        heavenClueUnlocked: false,
        // Probabilitas 100% sama tanpa pity boost
        fortressPortals: shuffleArray(FORTRESS_BASE_ROLES),
        hellPortals: buildHellPortalRoles(1),
        portalShuffleCount: state.portalShuffleCount + 1,
      };
      lastSessionSaveSec = Math.ceil(state.timerSec);
      persistAndNotify('life-lost');
      return {
        gameOver: false,
        remainingLives: nextLives,
        reason,
        snapshot: getSnapshot(),
      };
    }

    state = {
      ...createIdleState(),
      active: false,
      phase: 'gameover',
      lives: 0,
      canClaimSpotlight: false,
    };
    persistAndNotify('gameover');
    return {
      gameOver: true,
      remainingLives: 0,
      reason,
      snapshot: getSnapshot(),
    };
  }

  function collectActiveYantra() {
    if (!state.active || state.phase !== 'escape_world') return null;

    const prevTarget = state.activeYantraTarget;
    const nextCount = Math.min(VOID_TARGET_YANTRA, state.yantraFound + 1);
    const escapeCap = getEscapeTimerForLives(state.lives || VOID_MAX_LIVES);

    if (nextCount >= VOID_TARGET_YANTRA) {
      state = {
        ...state,
        active: false,
        phase: 'victory',
        yantraFound: VOID_TARGET_YANTRA,
        timerSec: escapeCap,
        maxTimerSec: escapeCap,
        timerPaused: true,
        heavenClueUnlocked: false,
        canClaimSpotlight: true,
        completedAt: Date.now(),
      };
      persistAndNotify('victory');
      return {
        victory: true,
        yantraFound: VOID_TARGET_YANTRA,
        collectedLocationName: prevTarget?.shortName || prevTarget?.name || 'Suaka Yantra',
        nextTarget: null,
        snapshot: getSnapshot(),
      };
    }

    const nextTarget = pickRandomYantraTarget(prevTarget?.locationId || state.lastYantraLocationId);
    state = {
      ...state,
      active: true,
      phase: 'escape_world',
      yantraFound: nextCount,
      timerSec: escapeCap,
      maxTimerSec: escapeCap,
      timerPaused: false,
      heavenClueUnlocked: false,
      activeYantraTarget: nextTarget,
      lastYantraLocationId: nextTarget?.locationId || state.lastYantraLocationId,
    };
    lastSessionSaveSec = Math.ceil(state.timerSec);
    persistAndNotify('yantra-collected');
    return {
      victory: false,
      yantraFound: nextCount,
      collectedLocationName: prevTarget?.shortName || prevTarget?.name || 'Suaka Yantra',
      nextTarget,
      snapshot: getSnapshot(),
    };
  }

  function resolveYantraSpawnForScene(playerCtx) {
    if (!state.active || state.phase !== 'escape_world') return null;
    if (!state.activeYantraTarget || !playerCtx?.locationId) return null;
    if (playerCtx.locationId !== state.activeYantraTarget.locationId) return null;

    const loc = getHuntLocationById(state.activeYantraTarget.locationId);
    const anchors = loc ? loc.getAnchors() : playerCtx.anchors || [];
    const anchor = pickSafeAnchor(anchors, {
      preferredAnchorId: state.activeYantraTarget.anchorId,
      random: false,
    });
    const isInterior = Boolean(state.activeYantraTarget.isInterior || playerCtx.kind === 'interior');

    return {
      target: state.activeYantraTarget,
      mode: 'clickable',
      isInterior,
      scale: isInterior ? 0.68 : 1.0,
      position: anchor.position || state.activeYantraTarget.position,
      yantraNum: state.yantraFound + 1,
      label: `🛡️ Suaka Yantra (${state.yantraFound + 1}/${VOID_TARGET_YANTRA}) — Klik untuk Amankan Diri & Reset Waktu!`,
    };
  }

  /**
   * Menyelesaikan sinyal visual pilar sinar vertikal di atas atap saat `activeYantraTarget`
   * berada di ruang interior dan pemain sedang berada di halaman luar bangunan induknya (v2.6.3 / v2.7.0).
   */
  function resolveYantraRoofBeaconForScene(playerCtx) {
    if (!state.active || state.phase !== 'escape_world') return null;
    const target = state.activeYantraTarget;
    if (!target?.isInterior || !target.parentLocationId || !playerCtx?.locationId) return null;
    if (playerCtx.kind !== 'outdoor') return null;
    if (playerCtx.locationId !== target.parentLocationId) return null;

    const coords = resolveRoofBeaconCoords(target.parentLocationId, {
      houseModel: playerCtx.houseModel || target.parentHouseModel || '',
    });
    return {
      target,
      mode: 'roof-beacon',
      position: coords.roofPosition,
      hintText: coords.hintText,
    };
  }

  function surrenderAndStop() {
    state = createIdleState();
    lastSessionSaveSec = -1;
    persistAndNotify('surrender');
    return getSnapshot();
  }

  function simulateVictoryForAdmin() {
    const resolvedLives = Math.max(1, state.lives || VOID_MAX_LIVES);
    const escapeCap = getEscapeTimerForLives(resolvedLives);
    state = {
      ...state,
      active: false,
      phase: 'victory',
      lives: resolvedLives,
      yantraFound: VOID_TARGET_YANTRA,
      timerSec: escapeCap,
      maxTimerSec: escapeCap,
      timerPaused: true,
      hellDepth: 0,
      heavenClueUnlocked: false,
      canClaimSpotlight: true,
      completedAt: Date.now(),
    };
    persistAndNotify('admin-victory');
    return getSnapshot();
  }

  return {
    getSnapshot,
    startChase,
    enterArena,
    descendHellDepth,
    pickNextHellDimension,
    applyVoidShift,
    applySigilTimeBonus,
    pickNextHeavenDimension,
    setHeavenView,
    escapeToNormalWorld,
    startEscapeWorldForAdmin,
    startInteriorYantraTestForAdmin,
    confirmEscapeGuideStart,
    resolvePortalRole,
    setTimerPaused,
    tickTimer,
    registerFailure,
    collectActiveYantra,
    resolveYantraSpawnForScene,
    resolveYantraRoofBeaconForScene,
    surrenderAndStop,
    simulateVictoryForAdmin,
  };
}
