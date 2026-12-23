/**
 * Mesin Siklus Waktu Ringan untuk Rumah Memori 3D (Fase v1.9d).
 *
 * Prinsip Desain:
 * - 0 beban per-frame: atmosfer dihitung sekali saat masuk scene atau mengganti mode waktu.
 * - 0 operasi Firestore: preferensi mode waktu disimpan lokal di `localStorage`.
 * - Isolasi ketat lintas tema & stage: hanya berlaku pada scene terbuka berlangit alami
 *   (`standar`, `perahu-laut`, `balon-angkasa`, 4 Fasilitas Publik Daratan, `spot-dermaga`, `spot-airship`).
 *   Tema gelap/khusus (`luar-angkasa`, `bawah-air`, `gua-basement`, `spot-kapal-selam`) dan seluruh
 *   ruang interior mempertahankan atmosfer aslinya secara penuh.
 */

import * as THREE from 'three';

export const TIME_MODE_STORAGE_KEY = 'rumah_memori_time_mode_v1';
export const DEFAULT_TIME_MODE = 'auto';

export const TIME_MODES = Object.freeze(['auto', 'siang', 'sore', 'malam']);
export const TIME_PHASES = Object.freeze(['siang', 'sore', 'malam']);

const TIME_MODE_SET = new Set(TIME_MODES);
const TIME_PHASE_SET = new Set(TIME_PHASES);

const TIME_CYCLE_ELIGIBLE_THEMES = new Set(['standar', 'perahu-laut', 'balon-angkasa']);
const TIME_CYCLE_ELIGIBLE_SPOTS = new Set(['spot-dermaga', 'spot-airship']);
const TIME_CYCLE_ELIGIBLE_FACILITIES = new Set([
  'bali-sekolah',
  'bali-pasar',
  'bali-balai-latihan',
  'sulawesi-bengkel',
]);

export const TIME_PHASE_LABELS = Object.freeze({
  siang: 'Siang',
  sore: 'Sore',
  malam: 'Malam',
});

/**
 * Standar Kompas Alam Terpusat (Fase v2.7.0):
 * - Utara (`-Z`), Timur (`+X`), Selatan (`+Z`), Barat (`-X`).
 * - Siang: Matahari tinggi di sisi Timur-Tenggara (`+X`).
 * - Sore : Matahari rendah tenggelam di sisi Barat (`-X`).
 * - Malam: Cahaya bulan dari Barat-Barat Laut selaras `bulan-portal` (`(-48, 43, -72)`).
 */
export const SUN_COMPASS_POSITIONS = Object.freeze({
  siang: Object.freeze([20, 28, 14]),
  sore: Object.freeze([-26, 9.5, -8]),
  malam: Object.freeze([-20, 22, -24]),
});

export const HORIZON_GLOW_POSITIONS = Object.freeze({
  siang: Object.freeze([84, 24, 28]),
  sore: Object.freeze([-98, 14, -22]),
});

/**
 * Preset atmosfer statis untuk fase Sore (Senja) dan Malam Berbintang.
 * Fase 'siang' mempertahankan warna/pencahayaan bawaan masing-masing scene & rumah user.
 */
export const TIME_CYCLE_PRESETS = Object.freeze({
  sore: Object.freeze({
    phase: 'sore',
    skyTop: '#2b3f73',
    skyMid: '#d97757',
    skyHorizon: '#fdba74',
    fogHex: '#f6c294',
    fogDensityScale: 1.08,
    hemiSky: 0xfed7aa,
    hemiGround: 0x4c2d1e,
    hemiIntensity: 0.82,
    ambientColor: 0xffe8cc,
    ambientIntensity: 0.44,
    sunColor: 0xffb067,
    sunIntensity: 0.96,
    sunPos: SUN_COMPASS_POSITIONS.sore,
    outerGroundHex: 0x4b743c,
    seaHex: 0x266c8c,
    cloudFloorHex: 0xfde4cc,
    starsVisible: false,
    horizonGlowVisible: true,
    horizonGlowTint: 0xffb36b,
    nightLightFactor: 0.48,
  }),
  malam: Object.freeze({
    phase: 'malam',
    skyTop: '#060c1f',
    skyMid: '#102042',
    skyHorizon: '#1f345c',
    fogHex: '#152542',
    fogDensityScale: 1.12,
    hemiSky: 0x6b8ec2,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.68,
    ambientColor: 0xcbd5e1,
    ambientIntensity: 0.44,
    sunColor: 0x93c5fd,
    sunIntensity: 0.56,
    sunPos: SUN_COMPASS_POSITIONS.malam,
    outerGroundHex: 0x243b2e,
    seaHex: 0x0c3c5c,
    cloudFloorHex: 0x1e293b,
    starsVisible: true,
    horizonGlowVisible: false,
    horizonGlowTint: 0x93c5fd,
    nightLightFactor: 1.0,
  }),
});

export function normalizeTimeMode(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return TIME_MODE_SET.has(clean) ? clean : DEFAULT_TIME_MODE;
}

export function normalizeTimePhase(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return TIME_PHASE_SET.has(clean) ? clean : 'siang';
}

export function loadSavedTimeMode() {
  try {
    const raw = window.localStorage?.getItem(TIME_MODE_STORAGE_KEY);
    return normalizeTimeMode(raw);
  } catch {
    return DEFAULT_TIME_MODE;
  }
}

export function saveTimeMode(mode) {
  const clean = normalizeTimeMode(mode);
  try {
    window.localStorage?.setItem(TIME_MODE_STORAGE_KEY, clean);
  } catch {
    // Abaikan diam-diam bila localStorage dibatasi browser
  }
  return clean;
}

/**
 * Menentukan fase waktu aktif ('siang' | 'sore' | 'malam') dari mode & jam lokal perangkat:
 * - Siang:      06:00 – 15:59
 * - Sore/Senja: 16:00 – 18:29
 * - Malam:      18:30 – 05:59
 */
export function resolveTimePhase(mode = DEFAULT_TIME_MODE, now = new Date()) {
  const cleanMode = normalizeTimeMode(mode);
  if (cleanMode !== 'auto') return cleanMode;

  const date = now instanceof Date ? now : new Date();
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  if (totalMinutes >= 6 * 60 && totalMinutes < 16 * 60) {
    return 'siang';
  }
  if (totalMinutes >= 16 * 60 && totalMinutes < 18 * 60 + 30) {
    return 'sore';
  }
  return 'malam';
}

export function getNextTimeMode(currentMode = DEFAULT_TIME_MODE) {
  const clean = normalizeTimeMode(currentMode);
  const idx = TIME_MODES.indexOf(clean);
  return TIME_MODES[(idx + 1) % TIME_MODES.length];
}

export function getTimeModeHudMeta(mode = DEFAULT_TIME_MODE, resolvedPhase = 'siang') {
  const cleanMode = normalizeTimeMode(mode);
  const phase = normalizeTimePhase(resolvedPhase);
  const phaseLabel = TIME_PHASE_LABELS[phase] || 'Siang';

  if (cleanMode === 'auto') {
    return {
      mode: 'auto',
      phase,
      icon: '🕒',
      shortLabel: phaseLabel,
      toastLabel: `🕒 Auto (${phaseLabel})`,
      tooltip: `Siklus Waktu Otomatis • Saat ini ${phaseLabel} (klik untuk ganti ke Siang)`,
      ariaLabel: `Siklus waktu otomatis, saat ini ${phaseLabel}`,
    };
  }
  if (cleanMode === 'siang') {
    return {
      mode: 'siang',
      phase: 'siang',
      icon: '☀️',
      shortLabel: 'Siang',
      toastLabel: '☀️ Siang',
      tooltip: 'Waktu Manual: Siang Cerah (klik untuk ganti ke Sore)',
      ariaLabel: 'Mode waktu siang',
    };
  }
  if (cleanMode === 'sore') {
    return {
      mode: 'sore',
      phase: 'sore',
      icon: '🌇',
      shortLabel: 'Sore',
      toastLabel: '🌇 Sore (Senja)',
      tooltip: 'Waktu Manual: Sore / Senja (klik untuk ganti ke Malam)',
      ariaLabel: 'Mode waktu sore senja',
    };
  }
  return {
    mode: 'malam',
    phase: 'malam',
    icon: '🌙',
    shortLabel: 'Malam',
    toastLabel: '🌙 Malam Berbintang',
    tooltip: 'Waktu Manual: Malam Berbintang (klik untuk kembali ke Auto)',
    ariaLabel: 'Mode waktu malam berbintang',
  };
}

export function isThemeTimeCycleEligible(themeId) {
  return TIME_CYCLE_ELIGIBLE_THEMES.has(String(themeId || '').trim().toLowerCase());
}

export function isSpotTimeCycleEligible(spotId) {
  return TIME_CYCLE_ELIGIBLE_SPOTS.has(String(spotId || '').trim().toLowerCase());
}

export function isFacilityTimeCycleEligible(facilityId) {
  return TIME_CYCLE_ELIGIBLE_FACILITIES.has(String(facilityId || '').trim().toLowerCase());
}

/**
 * Membuat tekstur gradasi 3-stop (zenit -> langit tengah -> garis horizon) untuk Sky Dome
 * pada fase Sore & Malam. Zero-Upload & dibuat hanya sekali saat fase berubah.
 */
export function createTriStopSkyTexture(topHex, midHex, horizonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.36, midHex);
  grad.addColorStop(0.51, horizonHex);
  grad.addColorStop(0.6, horizonHex);
  grad.addColorStop(1.0, horizonHex);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat taburan bintang statis ultra-ringan (`THREE.Points`, 0 animasi per-frame)
 * di belahan atas kubah langit untuk fase Malam Berbintang.
 */
export function createStaticStarField(count = 320, radius = 132, seedStart = 1337) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tintPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xe0f2fe),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xc7d2fe),
  ];

  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2;
    // Sebar merata di atas garis horizon (elevasi ~10° sampai 90°)
    const u = 0.16 + rand() * 0.84;
    const phi = Math.acos(u);
    const sinPhi = Math.sin(phi);

    positions[i * 3] = radius * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

    const tint = tintPalette[i % tintPalette.length];
    const brightness = 0.68 + rand() * 0.32;
    colors[i * 3] = tint.r * brightness;
    colors[i * 3 + 1] = tint.g * brightness;
    colors[i * 3 + 2] = tint.b * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 1.55,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    fog: false,
    depthWrite: false,
  });

  const stars = new THREE.Points(geometry, material);
  stars.visible = false;
  stars.frustumCulled = false;
  return stars;
}
