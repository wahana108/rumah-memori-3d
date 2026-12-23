/**
 * Megastruktur Samar Penunjuk Arah Utara — Fase v2.8.0.
 *
 * Prinsip Desain:
 * - 100% prosedural Three.js + CanvasTexture (0 file 3D/gambar/audio eksternal, 0 THREE.Line).
 * - Diposisikan di arah Utara murni (`x = 0, z = -142`) sebagai kompas alam raksasa:
 *     • Lebar total berada dalam koridor Utara ±16° sehingga tidak pernah tumpang tindih
 *       dengan `bulan-portal` (-33.7°) maupun `planet-portal` (+34.0°).
 *     • Jauh di belakang `horizon-maluku-tanah` (`z = -110`, 32m di depan) & `horizon-ring` (`z = -134`),
 *       dengan 0 kolisi & 0 hitbox raycaster sehingga klik/teks portal Utara 100% bebas hambatan.
 * - Menyatu samar atmosferik dengan warna kabut `FogExp2` & Siklus Waktu (Siang / Sore / Malam),
 *   otomatis bersembunyi saat Mode Atas (`isTopView = true`), dan patuh penuh Smart Eco Mode
 *   (seluruh pendaran lembut berhenti bersih saat `isIdle = true`).
 * - 7 Siluet Megastruktur:
 *     1. `himalaya`   — Default Harian: Rangkaian puncak Gunung Himalaya bersalju tipis
 *     2. `natal`      — Hari Raya Natal (20–27 Des): Pohon Natal Raksasa + Bintang Puncak
 *     3. `tahun-baru` — Tahun Baru (28 Des–3 Jan): Monumen Cahaya / Gerbang Tahun Baru
 *     4. `imlek`      — Tahun Baru Imlek (tabel lokal 2026–2030 ±3 hari): Pagoda Bertingkat + Lentera
 *     5. `bali`       — Hari Raya Bali (Nyepi & Galungan–Kuningan 2026–2030): Gapura Candi Bentar Raksasa
 *     6. `waisak`     — Hari Raya Waisak (tabel lokal 2026–2030 ±3 hari): Stupa Agung / Siluet Meditasi
 *     7. `idul-fitri` — Idul Fitri (tabel lokal 2026–2030 ±4 hari): Menara Kubah & Bulan Bintang
 * - 0 operasi Firestore: preferensi uji override disimpan lokal di `localStorage`.
 */

import * as THREE from 'three';

export const NORTH_LANDMARK_STORAGE_KEY = 'rumah_memori_north_landmark_override_v1';
export const DEFAULT_NORTH_LANDMARK_OVERRIDE = 'auto';

export const NORTH_MEGASTRUCTURE_Z = -142;
export const NORTH_MEGASTRUCTURE_BASE_Y = -2.6;

export const NORTH_LANDMARK_IDS = Object.freeze([
  'himalaya',
  'natal',
  'tahun-baru',
  'imlek',
  'bali',
  'waisak',
  'idul-fitri',
]);

export const NORTH_LANDMARK_META = Object.freeze({
  himalaya: Object.freeze({
    id: 'himalaya',
    emoji: '🏔️',
    label: 'Gunung Himalaya',
    shortLabel: 'Himalaya',
    occasion: 'Default Harian',
    description: 'Rangkaian puncak Himalaya menjulang samar bersalju tipis sebagai kompas alam Utara.',
  }),
  natal: Object.freeze({
    id: 'natal',
    emoji: '🎄',
    label: 'Pohon Natal Raksasa',
    shortLabel: 'Natal',
    occasion: 'Hari Raya Natal (20–27 Des)',
    description: 'Siluet Pohon Natal bertingkat dengan bintang puncak & titik cahaya lembut.',
  }),
  'tahun-baru': Object.freeze({
    id: 'tahun-baru',
    emoji: '🎆',
    label: 'Gerbang Tahun Baru',
    shortLabel: 'Tahun Baru',
    occasion: 'Tahun Baru (28 Des–3 Jan)',
    description: 'Monumen Cahaya / Gerbang Tahun Baru menjulang dengan pilar cahaya perayaan samar.',
  }),
  imlek: Object.freeze({
    id: 'imlek',
    emoji: '🏮',
    label: 'Pagoda Imlek',
    shortLabel: 'Imlek',
    occasion: 'Tahun Baru Imlek (±3 hari)',
    description: 'Siluet Pagoda bertingkat megah beraksen lentera merah-emas samar.',
  }),
  bali: Object.freeze({
    id: 'bali',
    emoji: '⛩️',
    label: 'Gapura Bali',
    shortLabel: 'Bali',
    occasion: 'Hari Raya Bali (Nyepi / Galungan–Kuningan)',
    description: 'Siluet Gapura Candi Bentar Bali raksasa yang ikonik dan berwibawa.',
  }),
  waisak: Object.freeze({
    id: 'waisak',
    emoji: '☸️',
    label: 'Stupa Waisak',
    shortLabel: 'Waisak',
    occasion: 'Hari Raya Waisak (±3 hari)',
    description: 'Siluet Stupa Agung & aura meditasi damai berpendar keemasan.',
  }),
  'idul-fitri': Object.freeze({
    id: 'idul-fitri',
    emoji: '🌙',
    label: 'Menara Idul Fitri',
    shortLabel: 'Idul Fitri',
    occasion: 'Idul Fitri (±4 hari)',
    description: 'Siluet Menara Kubah & Bulan Bintang menjulang dengan pendaran emas-zamrud lembut.',
  }),
});

export const NORTH_LANDMARK_ADMIN_OPTIONS = Object.freeze([
  Object.freeze({ value: 'auto', label: '🗓️ Otomatis (Kalender)' }),
  Object.freeze({ value: 'himalaya', label: '🏔️ Gunung Himalaya' }),
  Object.freeze({ value: 'natal', label: '🎄 Natal' }),
  Object.freeze({ value: 'tahun-baru', label: '🎆 Tahun Baru' }),
  Object.freeze({ value: 'imlek', label: '🏮 Pagoda Imlek' }),
  Object.freeze({ value: 'bali', label: '⛩️ Gapura Bali' }),
  Object.freeze({ value: 'waisak', label: '☸️ Stupa Waisak' }),
  Object.freeze({ value: 'idul-fitri', label: '🌙 Menara Idul Fitri' }),
]);

const VALID_OVERRIDE_SET = new Set(['auto', ...NORTH_LANDMARK_IDS]);

// Tabel tanggal Hari Raya lokal 2026–2030 (bulan 1-indexed)
const IMLEK_DATES = Object.freeze([
  [2026, 2, 17],
  [2027, 2, 6],
  [2028, 1, 26],
  [2029, 2, 13],
  [2030, 2, 3],
]);

const IDUL_FITRI_DATES = Object.freeze([
  [2026, 3, 20],
  [2027, 3, 10],
  [2028, 2, 27],
  [2029, 2, 15],
  [2030, 2, 5],
]);

const WAISAK_DATES = Object.freeze([
  [2026, 5, 31],
  [2027, 5, 20],
  [2028, 5, 9],
  [2029, 5, 27],
  [2030, 5, 17],
]);

const BALI_NYEPI_DATES = Object.freeze([
  [2026, 3, 19],
  [2027, 3, 8],
  [2028, 3, 26],
  [2029, 3, 15],
  [2030, 3, 5],
]);

// Rentang Galungan -> Kuningan (siklus 210 hari Pawukon Bali) 2026–2030
const BALI_GALUNGAN_KUNINGAN_RANGES = Object.freeze([
  { start: [2026, 6, 17], end: [2026, 6, 27] },
  { start: [2027, 1, 13], end: [2027, 1, 23] },
  { start: [2027, 8, 11], end: [2027, 8, 21] },
  { start: [2028, 3, 8], end: [2028, 3, 18] },
  { start: [2028, 10, 4], end: [2028, 10, 14] },
  { start: [2029, 5, 2], end: [2029, 5, 12] },
  { start: [2029, 11, 28], end: [2029, 12, 8] },
  { start: [2030, 6, 26], end: [2030, 7, 6] },
]);

const MS_PER_DAY = 86400000;

function toLocalDayNumber(year, month1, day) {
  return Math.floor(Date.UTC(year, month1 - 1, day) / MS_PER_DAY);
}

function getDateLocalDayNumber(date) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    dayNum: toLocalDayNumber(d.getFullYear(), d.getMonth() + 1, d.getDate()),
  };
}

export function normalizeNorthLandmarkOverride(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return VALID_OVERRIDE_SET.has(clean) ? clean : DEFAULT_NORTH_LANDMARK_OVERRIDE;
}

export function loadSavedNorthLandmarkOverride() {
  try {
    return normalizeNorthLandmarkOverride(
      window.localStorage?.getItem(NORTH_LANDMARK_STORAGE_KEY)
    );
  } catch {
    return DEFAULT_NORTH_LANDMARK_OVERRIDE;
  }
}

export function saveNorthLandmarkOverride(mode) {
  const clean = normalizeNorthLandmarkOverride(mode);
  try {
    window.localStorage?.setItem(NORTH_LANDMARK_STORAGE_KEY, clean);
  } catch {
    // Abaikan bila localStorage dibatasi browser
  }
  return clean;
}

/**
 * Mendeteksi Hari Raya aktif dari kalender lokal perangkat (100% lokal, tanpa API).
 * Jika dua rentang berdekatan tumpang tindih (mis. Nyepi & Idul Fitri 2026),
 * hari raya yang jarak harinya paling dekat ke tanggal hari ini diprioritaskan.
 */
export function detectCalendarNorthLandmark(date = new Date()) {
  const { year, month, day, dayNum } = getDateLocalDayNumber(date);
  const dateLabel = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;

  const candidates = [];

  // 1. Natal: 20–27 Desember
  if (month === 12 && day >= 20 && day <= 27) {
    candidates.push({
      id: 'natal',
      holidayName: 'Hari Raya Natal',
      distance: Math.abs(day - 25),
      priority: 1,
    });
  }

  // 2. Tahun Baru: 28 Desember – 3 Januari
  if ((month === 12 && day >= 28) || (month === 1 && day <= 3)) {
    const newYearDayNum =
      month === 12 ? toLocalDayNumber(year + 1, 1, 1) : toLocalDayNumber(year, 1, 1);
    candidates.push({
      id: 'tahun-baru',
      holidayName: 'Perayaan Tahun Baru',
      distance: Math.abs(dayNum - newYearDayNum),
      priority: 2,
    });
  }

  // 3. Imlek (±3 hari)
  for (const [y, m, d] of IMLEK_DATES) {
    const dist = Math.abs(dayNum - toLocalDayNumber(y, m, d));
    if (dist <= 3) {
      candidates.push({
        id: 'imlek',
        holidayName: 'Tahun Baru Imlek',
        distance: dist,
        priority: 3,
      });
      break;
    }
  }

  // 4. Idul Fitri (±4 hari)
  for (const [y, m, d] of IDUL_FITRI_DATES) {
    const dist = Math.abs(dayNum - toLocalDayNumber(y, m, d));
    if (dist <= 4) {
      candidates.push({
        id: 'idul-fitri',
        holidayName: 'Hari Raya Idul Fitri',
        distance: dist,
        priority: 4,
      });
      break;
    }
  }

  // 5. Hari Raya Bali: Nyepi (±2 hari) atau Galungan–Kuningan
  for (const [y, m, d] of BALI_NYEPI_DATES) {
    const dist = Math.abs(dayNum - toLocalDayNumber(y, m, d));
    if (dist <= 2) {
      candidates.push({
        id: 'bali',
        holidayName: 'Hari Raya Nyepi (Bali)',
        distance: dist,
        priority: 5,
      });
      break;
    }
  }
  for (const rng of BALI_GALUNGAN_KUNINGAN_RANGES) {
    const startNum = toLocalDayNumber(rng.start[0], rng.start[1], rng.start[2]);
    const endNum = toLocalDayNumber(rng.end[0], rng.end[1], rng.end[2]);
    if (dayNum >= startNum && dayNum <= endNum) {
      const midDist = Math.min(Math.abs(dayNum - startNum), Math.abs(dayNum - endNum));
      candidates.push({
        id: 'bali',
        holidayName: 'Galungan & Kuningan (Bali)',
        distance: midDist,
        priority: 5,
      });
      break;
    }
  }

  // 6. Hari Raya Waisak (±3 hari)
  for (const [y, m, d] of WAISAK_DATES) {
    const dist = Math.abs(dayNum - toLocalDayNumber(y, m, d));
    if (dist <= 3) {
      candidates.push({
        id: 'waisak',
        holidayName: 'Hari Raya Waisak',
        distance: dist,
        priority: 6,
      });
      break;
    }
  }

  if (candidates.length === 0) {
    const meta = NORTH_LANDMARK_META.himalaya;
    return {
      id: 'himalaya',
      meta,
      isHoliday: false,
      holidayName: 'Hari Biasa (Default Himalaya)',
      dateLabel,
    };
  }

  candidates.sort((a, b) => a.distance - b.distance || a.priority - b.priority);
  const best = candidates[0];
  return {
    id: best.id,
    meta: NORTH_LANDMARK_META[best.id] || NORTH_LANDMARK_META.himalaya,
    isHoliday: true,
    holidayName: best.holidayName,
    dateLabel,
  };
}

/**
 * Menentukan ID Megastruktur Utara aktif (`'himalaya'` atau salah satu dari 6 Hari Raya).
 * Saat `overrideMode === 'auto'`, otomatis mendeteksi kalender lokal; jika manual, langsung
 * mengembalikan ID pilihan tersebut.
 */
export function resolveActiveNorthLandmark(
  overrideMode = DEFAULT_NORTH_LANDMARK_OVERRIDE,
  date = new Date()
) {
  const cleanOverride = normalizeNorthLandmarkOverride(overrideMode);
  if (cleanOverride !== 'auto') {
    return cleanOverride;
  }
  return detectCalendarNorthLandmark(date).id;
}

/* ============================================================================
 * Tekstur Radial Prosedural Ringan untuk Pendaran & Kabut Dasar
 * ============================================================================ */

function createSoftGlowSpriteTexture(innerRgba, midRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 62);
  grad.addColorStop(0.0, innerRgba);
  grad.addColorStop(0.35, midRgba);
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHorizonMistRibbonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.34)');
  grad.addColorStop(0.82, 'rgba(255, 255, 255, 0.56)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Fade sisi kiri & kanan agar pita kabut tidak berbentuk persegi kaku
  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 256, 0);
  hGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  hGrad.addColorStop(0.18, 'rgba(255, 255, 255, 1)');
  hGrad.addColorStop(0.82, 'rgba(255, 255, 255, 1)');
  hGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 256, 128);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Membangun 1 sistem Megastruktur Samar Penunjuk Arah Utara yang dapat dipasang ke
 * `buildingScene`, `facilitiesScene`, dan `spotsScene`.
 *
 * - 0 kolisi, 0 raycaster hitbox, 0 THREE.Line.
 * - Semua 7 siluet dibuat ringan sekali di awal lalu dialihkan via `visible` (0 alokasi saat ganti).
 * - Seluruh geometri, material, dan CanvasTexture dibersihkan penuh pada `dispose()`.
 */
export function createNorthMegastructure({
  z = NORTH_MEGASTRUCTURE_Z,
  baseY = NORTH_MEGASTRUCTURE_BASE_Y,
  scale = 1.0,
} = {}) {
  const container = new THREE.Group();
  container.name = 'north-megastructure-compass';
  container.position.set(0, baseY, z);
  container.scale.setScalar(scale);

  const disposables = [];
  const track = (obj) => {
    if (obj && typeof obj.dispose === 'function') {
      disposables.push(obj);
    }
    return obj;
  };

  // Koleksi material atmosferik yang warnanya ikut menyatu lembut dengan kabut & Siklus Waktu
  const bodyMaterials = []; // { mat, dayHex, duskHex, nightHex, fogMixDay, fogMixDusk, fogMixNight, baseOpacity }
  const glowMaterials = []; // { mat, dayOpacity, duskOpacity, nightOpacity, phase, pulseAmp }
  const glowSprites = []; // { sprite, baseScale, dayOpacity, duskOpacity, nightOpacity, phase, pulseAmp }

  const makeSilhouetteMat = ({
    dayHex,
    duskHex = dayHex,
    nightHex = dayHex,
    fogMixDay = 0.44,
    fogMixDusk = 0.42,
    fogMixNight = 0.36,
    opacity = 0.62,
    depthWrite = true,
  }) => {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color: dayHex,
        transparent: true,
        opacity,
        depthWrite,
        fog: false,
      })
    );
    bodyMaterials.push({
      mat,
      dayColor: new THREE.Color(dayHex),
      duskColor: new THREE.Color(duskHex),
      nightColor: new THREE.Color(nightHex),
      fogMixDay,
      fogMixDusk,
      fogMixNight,
      baseOpacity: opacity,
    });
    return mat;
  };

  const makeGlowMat = ({
    color,
    dayOpacity = 0.36,
    duskOpacity = 0.68,
    nightOpacity = 0.88,
    phase = 0,
    pulseAmp = 0.14,
    additive = true,
  }) => {
    const mat = track(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: dayOpacity,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        fog: false,
      })
    );
    glowMaterials.push({
      mat,
      dayOpacity,
      duskOpacity,
      nightOpacity,
      phase,
      pulseAmp,
    });
    return mat;
  };

  // Shared glow textures (dibuang di dispose)
  const warmGlowTex = track(
    createSoftGlowSpriteTexture('rgba(255, 251, 235, 0.95)', 'rgba(251, 191, 36, 0.46)')
  );
  const crimsonGlowTex = track(
    createSoftGlowSpriteTexture('rgba(255, 241, 242, 0.92)', 'rgba(244, 63, 94, 0.5)')
  );
  const cyanGlowTex = track(
    createSoftGlowSpriteTexture('rgba(236, 254, 255, 0.94)', 'rgba(56, 189, 248, 0.46)')
  );
  const emeraldGlowTex = track(
    createSoftGlowSpriteTexture('rgba(236, 253, 245, 0.92)', 'rgba(52, 211, 153, 0.48)')
  );
  const mistRibbonTex = track(createHorizonMistRibbonTexture());

  const addGlowSprite = (
    parent,
    tex,
    [sx, sy, sz],
    baseScale,
    {
      dayOpacity = 0.24,
      duskOpacity = 0.55,
      nightOpacity = 0.78,
      phase = 0,
      pulseAmp = 0.12,
    } = {}
  ) => {
    const mat = track(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: dayOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      })
    );
    const sp = new THREE.Sprite(mat);
    sp.position.set(sx, sy, sz);
    sp.scale.set(baseScale, baseScale, 1);
    sp.renderOrder = -3;
    parent.add(sp);
    glowSprites.push({
      sprite: sp,
      baseScale,
      dayOpacity,
      duskOpacity,
      nightOpacity,
      phase,
      pulseAmp,
    });
    return sp;
  };

  const addMesh = (parent, geo, mat, [px, py, pz] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    mesh.renderOrder = -4;
    parent.add(mesh);
    return mesh;
  };

  // Pita kabut dasar lembut agar kaki seluruh megastruktur menyatu halus dengan cakrawala
  const mistRibbonMat = track(
    new THREE.MeshBasicMaterial({
      map: mistRibbonTex,
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      fog: false,
    })
  );
  const mistRibbonGeo = track(new THREE.PlaneGeometry(92, 22));
  const mistRibbon = new THREE.Mesh(mistRibbonGeo, mistRibbonMat);
  mistRibbon.position.set(0, 9.5, 9.5);
  mistRibbon.renderOrder = -3;
  container.add(mistRibbon);

  // ==========================================================================
  // 1. HIMALAYA (Default Harian) — Rangkaian Puncak Himalaya Bersalju Tipis
  // ==========================================================================
  const himalayaGroup = new THREE.Group();
  himalayaGroup.name = 'north-landmark-himalaya';

  const himaFarRockMat = makeSilhouetteMat({
    dayHex: 0x647d9b,
    duskHex: 0x7b5e74,
    nightHex: 0x1e3050,
    fogMixDay: 0.5,
    fogMixDusk: 0.44,
    fogMixNight: 0.34,
    opacity: 0.58,
  });
  const himaMainRockMat = makeSilhouetteMat({
    dayHex: 0x526b88,
    duskHex: 0x6b5267,
    nightHex: 0x172742,
    fogMixDay: 0.44,
    fogMixDusk: 0.4,
    fogMixNight: 0.3,
    opacity: 0.64,
  });
  const himaSnowMat = makeSilhouetteMat({
    dayHex: 0xf1f5f9,
    duskHex: 0xfed7aa,
    nightHex: 0x94b8e8,
    fogMixDay: 0.28,
    fogMixDusk: 0.24,
    fogMixNight: 0.22,
    opacity: 0.68,
  });

  // Geometri puncak low-poly (5–7 sisi agar siluet tebing pegunungan tajam alami)
  const peakSpecs = [
    // Puncak utama Everest di pusat Utara (x = 0)
    { x: 0, z: -2, r: 21, h: 55, seg: 6, rot: 0.35, snowRatio: 0.36, mat: himaMainRockMat },
    // Puncak bahu kiri & kanan (Lhotse / Nuptse)
    { x: -16.5, z: -4, r: 17.5, h: 43, seg: 5, rot: 0.9, snowRatio: 0.34, mat: himaFarRockMat },
    { x: 17.5, z: -3, r: 18, h: 45, seg: 6, rot: 0.2, snowRatio: 0.35, mat: himaFarRockMat },
    // Puncak sayap luar (masih ketat dalam ±38m -> ±15° koridor Utara)
    { x: -29.5, z: 0, r: 14, h: 31, seg: 5, rot: 1.2, snowRatio: 0.3, mat: himaFarRockMat },
    { x: 30.0, z: 1, r: 13.5, h: 30, seg: 5, rot: 0.6, snowRatio: 0.3, mat: himaFarRockMat },
    // Punggung bukit depan lebih rendah memberi kedalaman bertingkat
    { x: -9.0, z: 5.5, r: 14.5, h: 27, seg: 5, rot: 0.5, snowRatio: 0.24, mat: himaMainRockMat },
    { x: 10.5, z: 5.0, r: 15.0, h: 29, seg: 6, rot: 1.1, snowRatio: 0.26, mat: himaMainRockMat },
  ];

  peakSpecs.forEach((p) => {
    const bodyGeo = track(new THREE.ConeGeometry(p.r, p.h, p.seg));
    addMesh(himalayaGroup, bodyGeo, p.mat, [p.x, p.h * 0.5, p.z], [0, p.rot, 0], [1.12, 1, 0.72]);

    const capH = p.h * p.snowRatio;
    const capR = p.r * p.snowRatio * 1.03;
    const capGeo = track(new THREE.ConeGeometry(capR, capH, p.seg));
    addMesh(
      himalayaGroup,
      capGeo,
      himaSnowMat,
      [p.x, p.h - capH * 0.5 + 0.12, p.z + 0.14],
      [0, p.rot, 0],
      [1.12, 1, 0.72]
    );
  });

  // Kilau lembut puncak Himalaya saat Sore/Malam
  addGlowSprite(himalayaGroup, warmGlowTex, [0, 54.5, 0], 14, {
    dayOpacity: 0.1,
    duskOpacity: 0.38,
    nightOpacity: 0.32,
    phase: 0.4,
    pulseAmp: 0.08,
  });

  // ==========================================================================
  // 2. NATAL (20–27 Des) — Pohon Natal Raksasa Bertingkat + Bintang Puncak
  // ==========================================================================
  const natalGroup = new THREE.Group();
  natalGroup.name = 'north-landmark-natal';

  const pineTrunkMat = makeSilhouetteMat({
    dayHex: 0x5c3d2e,
    duskHex: 0x4b2e26,
    nightHex: 0x261a18,
    opacity: 0.62,
  });
  const pineLeafMat = makeSilhouetteMat({
    dayHex: 0x2d6a4f,
    duskHex: 0x294b45,
    nightHex: 0x13352f,
    fogMixDay: 0.44,
    fogMixDusk: 0.38,
    fogMixNight: 0.28,
    opacity: 0.65,
  });
  const pineSnowRimMat = makeSilhouetteMat({
    dayHex: 0xe2e8f0,
    duskHex: 0xfde68a,
    nightHex: 0xbae6fd,
    fogMixDay: 0.3,
    opacity: 0.56,
  });
  const starGoldMat = makeGlowMat({
    color: 0xfef08a,
    dayOpacity: 0.65,
    duskOpacity: 0.9,
    nightOpacity: 1.0,
    phase: 0.2,
    pulseAmp: 0.16,
  });

  addMesh(natalGroup, track(new THREE.CylinderGeometry(3.2, 4.4, 9.5, 8)), pineTrunkMat, [0, 4.75, 0]);

  const treeTiers = [
    { y: 15.5, r: 17.5, h: 16.5 },
    { y: 24.8, r: 14.2, h: 15.0 },
    { y: 33.4, r: 11.0, h: 13.5 },
    { y: 41.2, r: 7.8, h: 11.8 },
    { y: 48.0, r: 4.9, h: 9.8 },
  ];
  treeTiers.forEach((t, idx) => {
    addMesh(
      natalGroup,
      track(new THREE.ConeGeometry(t.r, t.h, 8)),
      pineLeafMat,
      [0, t.y, 0],
      [0, idx * 0.35, 0]
    );
    // Salju tipis pada tepi cabang
    addMesh(
      natalGroup,
      track(new THREE.TorusGeometry(t.r * 0.78, 0.38, 6, 16)),
      pineSnowRimMat,
      [0, t.y - t.h * 0.34, 0],
      [Math.PI / 2, 0, 0]
    );
  });

  // Bintang Puncak Natal (2 octahedron silang agar seperti bintang 8 sudut)
  const starGeo = track(new THREE.OctahedronGeometry(2.6, 0));
  addMesh(natalGroup, starGeo, starGoldMat, [0, 54.6, 0], [0, 0, 0], [1, 1.45, 0.45]);
  addMesh(natalGroup, starGeo, starGoldMat, [0, 54.6, 0], [0, 0, Math.PI / 4], [1.25, 1.25, 0.45]);
  addGlowSprite(natalGroup, warmGlowTex, [0, 54.6, 0.5], 17, {
    dayOpacity: 0.32,
    duskOpacity: 0.68,
    nightOpacity: 0.92,
    phase: 0.0,
    pulseAmp: 0.16,
  });

  // Titik-titik cahaya hiasan spiral lembut di sisi menghadap Selatan (+Z)
  const bulbTextures = [warmGlowTex, crimsonGlowTex, cyanGlowTex];
  for (let i = 0; i < 16; i += 1) {
    const frac = i / 15;
    const by = 12 + frac * 37;
    const radiusAtY = 14.5 * (1 - frac * 0.78);
    const angle = (i * 0.78 - 1.1) % Math.PI;
    const bx = Math.cos(angle) * radiusAtY * 0.86;
    const bz = Math.abs(Math.sin(angle)) * radiusAtY * 0.68 + 1.4;
    addGlowSprite(natalGroup, bulbTextures[i % bulbTextures.length], [bx, by, bz], 4.2, {
      dayOpacity: 0.22,
      duskOpacity: 0.56,
      nightOpacity: 0.82,
      phase: i * 0.65,
      pulseAmp: 0.22,
    });
  }

  // ==========================================================================
  // 3. TAHUN BARU (28 Des–3 Jan) — Monumen Cahaya / Gerbang Tahun Baru
  // ==========================================================================
  const tahunBaruGroup = new THREE.Group();
  tahunBaruGroup.name = 'north-landmark-tahun-baru';

  const nyStoneMat = makeSilhouetteMat({
    dayHex: 0x5c6f8c,
    duskHex: 0x67577a,
    nightHex: 0x1e2c4a,
    opacity: 0.63,
  });
  const nyTrimMat = makeSilhouetteMat({
    dayHex: 0xcbd5e1,
    duskHex: 0xfde68a,
    nightHex: 0x93c5fd,
    fogMixDay: 0.3,
    opacity: 0.66,
  });
  const nyBeamGoldMat = makeGlowMat({
    color: 0xfef08a,
    dayOpacity: 0.16,
    duskOpacity: 0.36,
    nightOpacity: 0.52,
    phase: 0.5,
    pulseAmp: 0.16,
  });
  const nyBeamCyanMat = makeGlowMat({
    color: 0x7dd3fc,
    dayOpacity: 0.14,
    duskOpacity: 0.34,
    nightOpacity: 0.48,
    phase: 1.7,
    pulseAmp: 0.16,
  });

  // Teras dasar monumen
  addMesh(tahunBaruGroup, track(new THREE.BoxGeometry(44, 5.5, 10)), nyStoneMat, [0, 2.75, 0]);
  addMesh(tahunBaruGroup, track(new THREE.BoxGeometry(34, 3.6, 8)), nyTrimMat, [0, 7.2, 0]);

  // Dua menara gerbang kembar menjulang
  [-12.5, 12.5].forEach((px) => {
    addMesh(tahunBaruGroup, track(new THREE.BoxGeometry(5.6, 36, 5.6)), nyStoneMat, [px, 26.5, 0]);
    addMesh(tahunBaruGroup, track(new THREE.ConeGeometry(4.2, 8.5, 4)), nyTrimMat, [px, 48.5, 0], [0, Math.PI / 4, 0]);
  });

  // Lengkung gerbang & cincin cahaya pusat
  addMesh(
    tahunBaruGroup,
    track(new THREE.TorusGeometry(12.5, 1.55, 8, 24, Math.PI)),
    nyTrimMat,
    [0, 35.5, 0]
  );
  addMesh(
    tahunBaruGroup,
    track(new THREE.TorusGeometry(6.8, 0.55, 8, 24)),
    nyBeamGoldMat,
    [0, 35.5, 0.4]
  );

  // 3 Pilar cahaya perayaan samar menjulang ke langit
  addMesh(tahunBaruGroup, track(new THREE.CylinderGeometry(1.1, 3.6, 54, 10, 1, true)), nyBeamGoldMat, [0, 34, 0]);
  addMesh(tahunBaruGroup, track(new THREE.CylinderGeometry(0.8, 2.4, 46, 10, 1, true)), nyBeamCyanMat, [-12.5, 36, 0], [0, 0, 0.1]);
  addMesh(tahunBaruGroup, track(new THREE.CylinderGeometry(0.8, 2.4, 46, 10, 1, true)), nyBeamCyanMat, [12.5, 36, 0], [0, 0, -0.1]);

  // Percikan bintang perayaan samar di puncak
  [
    [0, 55.5, warmGlowTex, 16, 0.0],
    [-14.5, 51.5, cyanGlowTex, 11.5, 1.2],
    [14.5, 51.5, cyanGlowTex, 11.5, 2.4],
    [-22, 42, warmGlowTex, 8.5, 0.9],
    [22, 42, crimsonGlowTex, 8.5, 1.9],
  ].forEach(([fx, fy, tex, sc, ph]) => {
    addGlowSprite(tahunBaruGroup, tex, [fx, fy, 1.2], sc, {
      dayOpacity: 0.24,
      duskOpacity: 0.58,
      nightOpacity: 0.85,
      phase: ph,
      pulseAmp: 0.2,
    });
  });

  // ==========================================================================
  // 4. IMLEK — Siluet Pagoda Bertingkat Megah Beraksen Lentera Merah-Emas
  // ==========================================================================
  const imlekGroup = new THREE.Group();
  imlekGroup.name = 'north-landmark-imlek';

  const pagodaBodyMat = makeSilhouetteMat({
    dayHex: 0x7a4248,
    duskHex: 0x6e353d,
    nightHex: 0x381922,
    fogMixDay: 0.44,
    opacity: 0.64,
  });
  const pagodaRoofMat = makeSilhouetteMat({
    dayHex: 0x475569,
    duskHex: 0x4b3847,
    nightHex: 0x1e2538,
    fogMixDay: 0.42,
    opacity: 0.66,
  });
  const pagodaGoldMat = makeSilhouetteMat({
    dayHex: 0xeab308,
    duskHex: 0xf59e0b,
    nightHex: 0xfbbf24,
    fogMixDay: 0.34,
    opacity: 0.68,
  });

  // Alas batu pagoda
  addMesh(imlekGroup, track(new THREE.CylinderGeometry(16, 19, 6.2, 8)), pagodaRoofMat, [0, 3.1, 0]);

  const pagodaTiers = [
    { y: 6.2, coreR: 11.5, coreH: 7.4, eaveR: 16.5, eaveH: 3.4 },
    { y: 15.2, coreR: 9.6, coreH: 6.8, eaveR: 14.2, eaveH: 3.1 },
    { y: 23.6, coreR: 7.8, coreH: 6.2, eaveR: 12.0, eaveH: 2.9 },
    { y: 31.4, coreR: 6.1, coreH: 5.6, eaveR: 9.8, eaveH: 2.7 },
    { y: 38.6, coreR: 4.5, coreH: 5.0, eaveR: 7.8, eaveH: 2.6 },
  ];
  pagodaTiers.forEach((tier, idx) => {
    addMesh(
      imlekGroup,
      track(new THREE.CylinderGeometry(tier.coreR * 0.94, tier.coreR, tier.coreH, 8)),
      pagodaBodyMat,
      [0, tier.y + tier.coreH * 0.5, 0]
    );
    const roofY = tier.y + tier.coreH + tier.eaveH * 0.35;
    addMesh(
      imlekGroup,
      track(new THREE.ConeGeometry(tier.eaveR, tier.eaveH, 8)),
      pagodaRoofMat,
      [0, roofY, 0]
    );
    // Lentera merah-emas samar di kiri & kanan cucuran atap tiap tingkat
    const lx = tier.eaveR * 0.86;
    const ly = roofY - tier.eaveH * 0.55;
    addGlowSprite(imlekGroup, idx % 2 === 0 ? crimsonGlowTex : warmGlowTex, [-lx, ly, 2.2], 5.0, {
      dayOpacity: 0.25,
      duskOpacity: 0.62,
      nightOpacity: 0.88,
      phase: idx * 0.9,
      pulseAmp: 0.16,
    });
    addGlowSprite(imlekGroup, idx % 2 === 0 ? crimsonGlowTex : warmGlowTex, [lx, ly, 2.2], 5.0, {
      dayOpacity: 0.25,
      duskOpacity: 0.62,
      nightOpacity: 0.88,
      phase: idx * 0.9 + 0.5,
      pulseAmp: 0.16,
    });
  });

  // Puncak finial emas Pagoda
  addMesh(imlekGroup, track(new THREE.CylinderGeometry(0.45, 1.25, 10.5, 8)), pagodaGoldMat, [0, 49.5, 0]);
  addGlowSprite(imlekGroup, warmGlowTex, [0, 55.2, 0.5], 12.5, {
    dayOpacity: 0.22,
    duskOpacity: 0.55,
    nightOpacity: 0.82,
    phase: 0.3,
    pulseAmp: 0.14,
  });

  // ==========================================================================
  // 5. BALI (Nyepi / Galungan–Kuningan) — Gapura Candi Bentar Bali Raksasa
  // ==========================================================================
  const baliGroup = new THREE.Group();
  baliGroup.name = 'north-landmark-bali';

  const baliStoneMat = makeSilhouetteMat({
    dayHex: 0x6b635b,
    duskHex: 0x6d524c,
    nightHex: 0x2a2938,
    fogMixDay: 0.44,
    opacity: 0.66,
  });
  const baliCarveMat = makeSilhouetteMat({
    dayHex: 0x85786c,
    duskHex: 0x8c685a,
    nightHex: 0x3b384d,
    fogMixDay: 0.4,
    opacity: 0.68,
  });

  // Tangga teras bawah
  addMesh(baliGroup, track(new THREE.BoxGeometry(44, 4.2, 10)), baliStoneMat, [0, 2.1, 0]);

  // Dua belahan simetris Candi Bentar dengan celah langit suci di tengah (`gap = 8.4m`)
  const halfGap = 4.2;
  const bentarLevels = [
    { y: 4.2, h: 6.5, w: 14.5, d: 8.6 },
    { y: 10.7, h: 6.2, w: 12.4, d: 7.6 },
    { y: 16.9, h: 5.8, w: 10.6, d: 6.8 },
    { y: 22.7, h: 5.4, w: 9.0, d: 6.0 },
    { y: 28.1, h: 5.0, w: 7.4, d: 5.2 },
    { y: 33.1, h: 4.6, w: 6.0, d: 4.5 },
    { y: 37.7, h: 4.2, w: 4.7, d: 3.8 },
    { y: 41.9, h: 3.8, w: 3.5, d: 3.1 },
    { y: 45.7, h: 3.4, w: 2.4, d: 2.4 },
  ];

  [-1, 1].forEach((side) => {
    bentarLevels.forEach((lvl, idx) => {
      // Sisi dalam tegak lurus sejajar celah tengah; sisi luar mengecil bertingkat
      const cx = side * (halfGap + lvl.w * 0.5);
      addMesh(
        baliGroup,
        track(new THREE.BoxGeometry(lvl.w, lvl.h, lvl.d)),
        idx % 2 === 0 ? baliStoneMat : baliCarveMat,
        [cx, lvl.y + lvl.h * 0.5, 0]
      );
      // Pelipit / lis ukiran menonjol lembut di bagian atas tiap tingkat
      addMesh(
        baliGroup,
        track(new THREE.BoxGeometry(lvl.w + 1.1, 0.85, lvl.d + 0.8)),
        baliCarveMat,
        [cx + side * 0.35, lvl.y + lvl.h - 0.35, 0]
      );
    });
    // Mahkota Ratna di puncak kedua belahan
    const peakX = side * (halfGap + 1.25);
    addMesh(baliGroup, track(new THREE.ConeGeometry(1.45, 4.4, 4)), baliCarveMat, [peakX, 51.3, 0], [0, Math.PI / 4, 0]);
  });

  // Pendaran hangat suci lembut di celah tengah Candi Bentar
  addGlowSprite(baliGroup, warmGlowTex, [0, 26, 1.5], 18, {
    dayOpacity: 0.16,
    duskOpacity: 0.48,
    nightOpacity: 0.66,
    phase: 0.7,
    pulseAmp: 0.12,
  });

  // ==========================================================================
  // 6. WAISAK — Stupa Agung & Aura Meditasi Damai Keemasan
  // ==========================================================================
  const waisakGroup = new THREE.Group();
  waisakGroup.name = 'north-landmark-waisak';

  const stupaStoneMat = makeSilhouetteMat({
    dayHex: 0x70757e,
    duskHex: 0x7a655e,
    nightHex: 0x2a3146,
    fogMixDay: 0.44,
    opacity: 0.65,
  });
  const stupaGoldMat = makeSilhouetteMat({
    dayHex: 0xd9a74a,
    duskHex: 0xf59e0b,
    nightHex: 0xfde68a,
    fogMixDay: 0.34,
    opacity: 0.68,
  });

  // 3 Teras mandala persegi bertingkat bergaya Borobudur
  addMesh(waisakGroup, track(new THREE.BoxGeometry(44, 5.2, 22)), stupaStoneMat, [0, 2.6, 0]);
  addMesh(waisakGroup, track(new THREE.BoxGeometry(34, 4.6, 18)), stupaStoneMat, [0, 7.5, 0]);
  addMesh(waisakGroup, track(new THREE.BoxGeometry(25, 4.2, 15)), stupaStoneMat, [0, 11.9, 0]);

  // 2 Teras bundar & stupa-stupa kecil pendamping di kiri-kanan
  addMesh(waisakGroup, track(new THREE.CylinderGeometry(11.5, 13.5, 3.6, 14)), stupaStoneMat, [0, 15.8, 0]);
  [-14.5, 14.5].forEach((sx) => {
    addMesh(waisakGroup, track(new THREE.CylinderGeometry(2.4, 3.4, 6.2, 10)), stupaStoneMat, [sx, 12.8, 2.2]);
    addMesh(waisakGroup, track(new THREE.ConeGeometry(1.1, 3.8, 8)), stupaGoldMat, [sx, 17.8, 2.2]);
  });

  // Kubah Lonceng Utama (Anda) + Harmika + Chattra menjulang
  addMesh(waisakGroup, track(new THREE.SphereGeometry(10.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), stupaStoneMat, [0, 17.2, 0], [0, 0, 0], [1, 1.38, 1]);
  addMesh(waisakGroup, track(new THREE.BoxGeometry(5.8, 3.6, 5.8)), stupaGoldMat, [0, 33.4, 0]);
  addMesh(waisakGroup, track(new THREE.ConeGeometry(3.2, 15.5, 10)), stupaGoldMat, [0, 42.8, 0]);

  // Halo Meditasi / Cahaya Waisak keemasan di belakang puncak Stupa
  const waisakHaloMat = makeGlowMat({
    color: 0xfde68a,
    dayOpacity: 0.22,
    duskOpacity: 0.48,
    nightOpacity: 0.72,
    phase: 1.1,
    pulseAmp: 0.14,
  });
  addMesh(waisakGroup, track(new THREE.TorusGeometry(13.5, 0.55, 8, 28)), waisakHaloMat, [0, 32, -2.5]);
  addGlowSprite(waisakGroup, warmGlowTex, [0, 36, -1.5], 30, {
    dayOpacity: 0.24,
    duskOpacity: 0.56,
    nightOpacity: 0.82,
    phase: 0.5,
    pulseAmp: 0.12,
  });

  // ==========================================================================
  // 7. IDUL FITRI — Menara Kubah Agung & Bulan Bintang Emas-Zamrud
  // ==========================================================================
  const idulFitriGroup = new THREE.Group();
  idulFitriGroup.name = 'north-landmark-idul-fitri';

  const domeWallMat = makeSilhouetteMat({
    dayHex: 0x627c7a,
    duskHex: 0x5c5b69,
    nightHex: 0x1a333c,
    fogMixDay: 0.42,
    opacity: 0.65,
  });
  const domeEmeraldMat = makeSilhouetteMat({
    dayHex: 0x2b7a6b,
    duskHex: 0x2d685e,
    nightHex: 0x114942,
    fogMixDay: 0.36,
    opacity: 0.67,
  });
  const crescentGoldMat = makeGlowMat({
    color: 0xfef08a,
    dayOpacity: 0.58,
    duskOpacity: 0.86,
    nightOpacity: 0.96,
    phase: 0.6,
    pulseAmp: 0.14,
  });

  // Bangunan dasar & drum kubah oktagonal
  addMesh(idulFitriGroup, track(new THREE.BoxGeometry(36, 12.5, 14)), domeWallMat, [0, 6.25, 0]);
  addMesh(idulFitriGroup, track(new THREE.CylinderGeometry(11.4, 12.4, 7.5, 12)), domeWallMat, [0, 16.2, 0]);

  // Kubah Utama Agung (bulbous dome + puncak runcing)
  addMesh(idulFitriGroup, track(new THREE.SphereGeometry(12.2, 16, 12)), domeEmeraldMat, [0, 26.8, 0], [0, 0, 0], [1, 1.15, 1]);
  addMesh(idulFitriGroup, track(new THREE.ConeGeometry(4.4, 7.5, 12)), domeEmeraldMat, [0, 41.2, 0]);

  // 2 Menara Kembar di kiri & kanan kubah
  [-19.5, 19.5].forEach((mx) => {
    addMesh(idulFitriGroup, track(new THREE.CylinderGeometry(2.1, 2.9, 35, 10)), domeWallMat, [mx, 17.5, 0]);
    addMesh(idulFitriGroup, track(new THREE.CylinderGeometry(3.2, 2.8, 1.6, 10)), domeEmeraldMat, [mx, 31.5, 0]);
    addMesh(idulFitriGroup, track(new THREE.CylinderGeometry(1.5, 1.9, 8.5, 10)), domeWallMat, [mx, 36.6, 0]);
    addMesh(idulFitriGroup, track(new THREE.ConeGeometry(1.75, 6.8, 10)), domeEmeraldMat, [mx, 44.2, 0]);
    addGlowSprite(idulFitriGroup, emeraldGlowTex, [mx, 32.5, 1.8], 8.5, {
      dayOpacity: 0.2,
      duskOpacity: 0.52,
      nightOpacity: 0.78,
      phase: mx > 0 ? 1.2 : 0.3,
      pulseAmp: 0.14,
    });
  });

  // Mahkota Bulan Sabit & Bintang di atas Kubah Utama
  const crescentArc = track(new THREE.TorusGeometry(3.2, 0.65, 8, 20, Math.PI * 1.42));
  addMesh(idulFitriGroup, crescentArc, crescentGoldMat, [0, 48.2, 0.5], [0, 0, 0.55]);
  addMesh(idulFitriGroup, track(new THREE.OctahedronGeometry(1.35, 0)), crescentGoldMat, [2.1, 49.0, 0.6]);

  addGlowSprite(idulFitriGroup, warmGlowTex, [0.4, 48.5, 0.8], 16, {
    dayOpacity: 0.26,
    duskOpacity: 0.62,
    nightOpacity: 0.9,
    phase: 0.0,
    pulseAmp: 0.15,
  });
  addGlowSprite(idulFitriGroup, emeraldGlowTex, [0, 28, 2.5], 24, {
    dayOpacity: 0.14,
    duskOpacity: 0.36,
    nightOpacity: 0.56,
    phase: 1.8,
    pulseAmp: 0.1,
  });

  const landmarkGroups = {
    himalaya: himalayaGroup,
    natal: natalGroup,
    'tahun-baru': tahunBaruGroup,
    imlek: imlekGroup,
    bali: baliGroup,
    waisak: waisakGroup,
    'idul-fitri': idulFitriGroup,
  };

  Object.values(landmarkGroups).forEach((grp) => {
    grp.visible = false;
    container.add(grp);
  });

  let activeLandmarkId = 'himalaya';
  let activeTimePhase = 'siang';
  let isAllowedVisible = true;
  let isTopView = false;

  const scratchFog = new THREE.Color(0xbfdbfe);
  const scratchTarget = new THREE.Color();

  function syncVisibility() {
    container.visible = isAllowedVisible && !isTopView;
    for (const [id, grp] of Object.entries(landmarkGroups)) {
      grp.visible = container.visible && id === activeLandmarkId;
    }
  }

  function setLandmark(landmarkId) {
    const clean = NORTH_LANDMARK_IDS.includes(landmarkId) ? landmarkId : 'himalaya';
    activeLandmarkId = clean;
    syncVisibility();
  }

  function setVisible(visible) {
    isAllowedVisible = Boolean(visible);
    syncVisibility();
  }

  function setTopViewMode(topView) {
    isTopView = Boolean(topView);
    syncVisibility();
  }

  /**
   * Menyelaraskan warna & pendaran samar Megastruktur Utara terhadap Siklus Waktu & warna kabut scene.
   */
  function applyAtmosphere({ timePhase = 'siang', fogColor = null } = {}) {
    const phase =
      timePhase === 'malam' || timePhase === 'sore' ? timePhase : 'siang';
    activeTimePhase = phase;

    if (fogColor instanceof THREE.Color) {
      scratchFog.copy(fogColor);
    } else if (fogColor !== null && fogColor !== undefined) {
      scratchFog.set(fogColor);
    } else if (phase === 'malam') {
      scratchFog.setHex(0x152542);
    } else if (phase === 'sore') {
      scratchFog.setHex(0xf6c294);
    } else {
      scratchFog.setHex(0xbfdbfe);
    }

    mistRibbonMat.color.copy(scratchFog);
    mistRibbonMat.opacity = phase === 'malam' ? 0.32 : phase === 'sore' ? 0.4 : 0.46;

    for (const entry of bodyMaterials) {
      const baseCol =
        phase === 'malam'
          ? entry.nightColor
          : phase === 'sore'
            ? entry.duskColor
            : entry.dayColor;
      const fogMix =
        phase === 'malam'
          ? entry.fogMixNight
          : phase === 'sore'
            ? entry.fogMixDusk
            : entry.fogMixDay;
      scratchTarget.copy(baseCol).lerp(scratchFog, fogMix);
      entry.mat.color.copy(scratchTarget);
      entry.mat.opacity =
        phase === 'malam'
          ? Math.min(0.76, entry.baseOpacity + 0.08)
          : entry.baseOpacity;
    }

    for (const gm of glowMaterials) {
      gm.mat.opacity =
        phase === 'malam'
          ? gm.nightOpacity
          : phase === 'sore'
            ? gm.duskOpacity
            : gm.dayOpacity;
    }

    for (const gs of glowSprites) {
      gs.sprite.material.opacity =
        phase === 'malam'
          ? gs.nightOpacity
          : phase === 'sore'
            ? gs.duskOpacity
            : gs.dayOpacity;
      gs.sprite.scale.set(gs.baseScale, gs.baseScale, 1);
    }
  }

  /**
   * Animasi pendaran super ringan yang patuh penuh Smart Eco Mode (0 pekerjaan saat idle > 6 detik).
   */
  function update(elapsedTime, { isIdle = false } = {}) {
    if (!container.visible || isIdle) return;

    const phaseKey =
      activeTimePhase === 'malam'
        ? 'nightOpacity'
        : activeTimePhase === 'sore'
          ? 'duskOpacity'
          : 'dayOpacity';

    for (const gm of glowMaterials) {
      const baseOp = gm[phaseKey];
      gm.mat.opacity = Math.max(
        0.05,
        Math.min(1, baseOp * (1 + Math.sin(elapsedTime * 1.45 + gm.phase) * gm.pulseAmp))
      );
    }

    for (const gs of glowSprites) {
      const baseOp = gs[phaseKey];
      const wave = Math.sin(elapsedTime * 1.65 + gs.phase);
      gs.sprite.material.opacity = Math.max(
        0.04,
        Math.min(1, baseOp * (1 + wave * gs.pulseAmp))
      );
      const sc = gs.baseScale * (1 + wave * 0.045);
      gs.sprite.scale.set(sc, sc, 1);
    }
  }

  function dispose() {
    for (const item of disposables) {
      item.dispose?.();
    }
    disposables.length = 0;
  }

  setLandmark(activeLandmarkId);
  applyAtmosphere({ timePhase: 'siang' });

  return {
    container,
    setLandmark,
    getActiveLandmark: () => activeLandmarkId,
    setVisible,
    setTopViewMode,
    applyAtmosphere,
    update,
    dispose,
  };
}
