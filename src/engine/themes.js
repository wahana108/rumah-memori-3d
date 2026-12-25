/**
 * Sistem Tema Lingkungan Modular Ringan untuk Rumah Memori 3D (Fase v1.3).
 *
 * Seluruh 5 tema dibangun murni dari geometri dasar Three.js + tekstur kanvas
 * prosedural (Zero-Upload, tanpa file .glb berat, tanpa shadow map) agar FPS
 * tetap ringan dan stabil di perangkat mobile maupun PC.
 *
 * Daftar tema:
 * 1. `standar`       — Rumah halaman & jalan (default)
 * 2. `balon-angkasa` — Platform melayang 360° dengan balon udara besar & pagar balustrade udara
 * 3. `perahu-laut`   — Rumah kabin di atas dek perahu keliling 360° dengan pagar rel kayu & tali kapal
 * 4. `gua-basement`  — Gua bawah tanah dengan lorong berpintu & jalur lingkar 360° berpagar batu lentera
 * 5. `bawah-air`     — Kubah/tabung kaca bawah air dengan dek observasi 360° berpagar logam & kaca
 * 6. `luar-angkasa`  — Stasiun Orbit / Kubah Bulan dengan langit kosmos berbintang & dek orbit 360°
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';
import { createSecretTunnelDoorProp } from './secret-tunnels.js';

export const DEFAULT_THEME_ID = 'standar';

export const ENVIRONMENT_THEMES = Object.freeze([
  {
    id: 'standar',
    label: 'Rumah Standar (Halaman & Jalan)',
    shortLabel: 'Standar',
    emoji: '🏡',
    description: 'Halaman berumput, jalan depan, langit alami, dan portal horizon aktif.',
    demoName: 'Rumah Demo (Contoh)',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    accentHex: '#10b981',
    useCustomSky: false,
    supportsTimeCycle: true,
    skyHex: '#93c5fd',
    fogHex: '#bfdbfe',
    fogDensity: 0.014,
    forceNight: null,
    hideStandardYard: false,
    treasureAnchors: [
      { id: 'std-taman-kanan', position: [6.8, 0.04, 5.4], areaLabel: 'sisi kanan halaman dekat pepohonan depan', mountStyle: 'ground' },
      { id: 'std-belakang-papan', position: [-7.6, 0.04, 3.2], areaLabel: 'sudut kiri halaman dekat pagar samping', mountStyle: 'ground' },
      { id: 'std-samping-garasi', position: [12.1, 0.04, -3.6], areaLabel: 'jalur samping kanan di luar garasi rumah', mountStyle: 'ground' },
      { id: 'std-halaman-belakang', position: [0.0, 0.04, -12.6], areaLabel: 'halaman belakang dekat bangku taman', mountStyle: 'ground' },
      { id: 'std-sudut-pagar-belakang', position: [-10.8, 0.04, -14.2], areaLabel: 'sudut dalam pagar belakang sisi kiri', mountStyle: 'ground' },
      { id: 'std-luar-pagar-kiri', position: [-16.4, 0.04, -5.2], areaLabel: 'jalur luar pagar sisi kiri (keluar gerbang lalu belok kiri)', mountStyle: 'ground' },
      { id: 'std-luar-pagar-belakang', position: [3.2, 0.04, -19.0], areaLabel: 'jalur lingkar luar di belakang pagar rumah', mountStyle: 'ground' },
      { id: 'std-sudut-ruang-tamu', position: [-4.4, 0.06, -3.2], areaLabel: 'sudut kiri ruang tamu Lantai 1', mountStyle: 'ground' },
      { id: 'std-jendela-belakang', position: [3.6, 0.06, -8.1], areaLabel: 'dekat jendela belakang ruang dalam Lantai 1', mountStyle: 'ground' },
      { id: 'std-loteng-kiri', position: [-3.8, 4.2, -6.4], areaLabel: 'sudut kiri loteng Lantai 2', mountStyle: 'ground' },
      { id: 'std-langit-balon', position: [8.4, 4.9, 6.2], areaLabel: 'melayang di udara kanan halaman digantung balon mini', mountStyle: 'balloon' },
      { id: 'std-perahu-pantai', position: [21.8, 0.02, 3.4], areaLabel: 'mengapung di tepi pantai timur di atas perahu kayu mini', mountStyle: 'boat' },
    ],
  },
  {
    id: 'balon-angkasa',
    label: 'Rumah Balon Angkasa',
    shortLabel: 'Balon Angkasa',
    emoji: '🎈',
    description: 'Platform rumah melayang di langit luas dengan balon udara besar dan hamparan awan.',
    demoName: 'Rumah Demo Balon Angkasa',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    accentHex: '#38bdf8',
    useCustomSky: true,
    supportsTimeCycle: true,
    skyHex: '#60a5fa',
    fogHex: '#dbeafe',
    fogDensity: 0.0085,
    forceNight: false,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0xe0f2fe,
      hemiGround: 0xfef3c7,
      hemiIntensity: 0.95,
      ambientColor: 0xffffff,
      ambientIntensity: 0.5,
      sunColor: 0xfff7ed,
      sunIntensity: 1.2,
    },
    treasureAnchors: [
      { id: 'balon-dek-kiri', position: [-8.6, 0.02, 6.2], areaLabel: 'tepi kiri dek melayang menghadap awan', mountStyle: 'ground' },
      { id: 'balon-dek-kanan', position: [8.6, 0.02, 1.8], areaLabel: 'tepi kanan dek balon dekat pagar balustrade udara', mountStyle: 'ground' },
      { id: 'balon-balkon-belakang', position: [0.0, 0.02, -12.3], areaLabel: 'balkon langit belakang kabin dekat pagar keranjang', mountStyle: 'ground' },
      { id: 'balon-sudut-belakang-kiri', position: [-8.9, 0.02, -11.8], areaLabel: 'sudut kiri belakang dek langit menghadap hamparan awan', mountStyle: 'ground' },
      { id: 'balon-koridor-kanan-belakang', position: [8.9, 0.02, -6.5], areaLabel: 'koridor kanan dek udara di samping dinding kabin', mountStyle: 'ground' },
      { id: 'balon-ruang-dalam', position: [-4.2, 0.06, -3.4], areaLabel: 'sudut kiri dalam ruang kabin balon', mountStyle: 'ground' },
      { id: 'balon-loteng', position: [3.5, 4.2, -6.2], areaLabel: 'sudut kanan loteng Lantai 2', mountStyle: 'ground' },
      { id: 'balon-skywalk-kanan', position: [14.8, 0.04, -5.8], areaLabel: 'jembatan langit (skywalk) luar pagar sisi kanan di atas awan', mountStyle: 'ground' },
      { id: 'balon-skywalk-belakang', position: [-3.8, 0.04, -17.7], areaLabel: 'jembatan langit (skywalk) luar pagar di belakang balon udara', mountStyle: 'ground' },
      { id: 'balon-udara-melayang', position: [-10.4, 4.2, 7.2], areaLabel: 'melayang di luar tepi kiri dek bersama balon mini', mountStyle: 'balloon' },
      { id: 'balon-tebing-awan', position: [12.6, 2.2, 8.8], areaLabel: 'melayang di pinggir horizon kanan dek balon', mountStyle: 'cliff' },
    ],
  },
  {
    id: 'perahu-laut',
    label: 'Rumah Perahu Laut',
    shortLabel: 'Perahu Laut',
    emoji: '⛵',
    description:
      'Kapal berlapis terbuka dengan Dek Utama 360°, Lorong & Ruang Kendali Kapal (Bridge) Lt. 2, serta Upper Deck terbuka 360°.',
    demoName: 'Rumah Demo Perahu Laut',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    accentHex: '#06b6d4',
    useCustomSky: true,
    supportsTimeCycle: true,
    skyHex: '#7dd3fc',
    fogHex: '#bae6fd',
    fogDensity: 0.0095,
    forceNight: false,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0xe0f2fe,
      hemiGround: 0x0e7490,
      hemiIntensity: 0.9,
      ambientColor: 0xf0f9ff,
      ambientIntensity: 0.48,
      sunColor: 0xfffbeb,
      sunIntensity: 1.18,
    },
    treasureAnchors: [
      { id: 'perahu-haluan', position: [0.0, 0.04, 11.4], areaLabel: 'ujung haluan dek perahu menghadap laut', mountStyle: 'ground' },
      { id: 'perahu-sisi-kiri', position: [-8.4, 0.04, 1.2], areaLabel: 'koridor dek kiri dekat pagar tali kapal', mountStyle: 'ground' },
      { id: 'perahu-sisi-kanan', position: [8.6, 0.04, -2.8], areaLabel: 'koridor dek kanan di samping dinding kabin kapal', mountStyle: 'ground' },
      { id: 'perahu-buritan-tengah', position: [0.0, 0.04, -12.1], areaLabel: 'dek buritan belakang kabin dekat kemudi laut', mountStyle: 'ground' },
      { id: 'perahu-buritan-kiri', position: [-8.6, 0.04, -11.5], areaLabel: 'sudut kiri buritan dekat pagar rel kayu', mountStyle: 'ground' },
      { id: 'perahu-dalam-kabin', position: [-4.1, 0.06, -3.5], areaLabel: 'sudut kiri dalam ruang kabin perahu', mountStyle: 'ground' },
      { id: 'perahu-bridge-kemudi', position: [0.0, 4.24, 3.35], areaLabel: 'Ruang Kendali Kapal (Bridge) Lantai 2 di depan roda kemudi', mountStyle: 'ground' },
      { id: 'perahu-upper-deck-haluan', position: [0.0, 8.14, 3.85], areaLabel: 'Upper Deck (Geladak Atas 360°) dekat teropong haluan', mountStyle: 'ground' },
      { id: 'perahu-upper-deck-utara', position: [-2.6, 8.14, -7.2], areaLabel: 'Upper Deck (Geladak Atas 360°) menghadap cakrawala utara', mountStyle: 'ground' },
      { id: 'perahu-pontoon-kiri', position: [-14.6, 0.04, -5.2], areaLabel: 'jalur dermaga apung luar pagar sisi kiri kapal', mountStyle: 'ground' },
      { id: 'perahu-pontoon-buritan', position: [2.8, 0.04, -17.7], areaLabel: 'jalur dermaga apung luar pagar di belakang buritan kapal', mountStyle: 'ground' },
      { id: 'perahu-sampan-kanan', position: [19.4, -0.44, 4.6], areaLabel: 'mengapung di laut kanan dermaga apung di atas perahu kayu mini', mountStyle: 'boat' },
      { id: 'perahu-balon-haluan', position: [-9.4, 4.4, 8.2], areaLabel: 'melayang di langit kiri haluan digantung balon mini', mountStyle: 'balloon' },
    ],
  },
  {
    id: 'gua-basement',
    label: 'Lorong Gua / Basement',
    shortLabel: 'Lorong Basement',
    emoji: '🪨',
    description: 'Lorong gua bawah tanah berpintu (Publik & Privat) dengan lentera hangat dan 2 akses keluar.',
    demoName: 'Lorong Demo Basement',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    accentHex: '#f59e0b',
    useCustomSky: true,
    supportsTimeCycle: false,
    skyHex: '#1c1917',
    fogHex: '#292524',
    fogDensity: 0.02,
    forceNight: true,
    hideStandardYard: true,
    hideMainHouse: true,
    lighting: {
      hemiSky: 0xb45309,
      hemiGround: 0x1c1917,
      hemiIntensity: 0.62,
      ambientColor: 0xfde68a,
      ambientIntensity: 0.42,
      sunColor: 0xfbbf24,
      sunIntensity: 0.48,
    },
    treasureAnchors: [
      { id: 'gua-dekat-tangga', position: [3.0, 0.02, 9.4], areaLabel: 'sudut kanan depan aula dekat pangkal tangga batu', mountStyle: 'ground' },
      { id: 'gua-tengah-kiri', position: [-3.1, 0.02, 0.9], areaLabel: 'pinggir kiri tengah lorong di bawah lentera', mountStyle: 'ground' },
      { id: 'gua-dalam-kanan', position: [3.0, 0.02, -6.4], areaLabel: 'sisi kanan bagian dalam lorong gua', mountStyle: 'ground' },
      { id: 'gua-lingkar-kiri', position: [-8.5, 0.02, 0.4], areaLabel: 'jalur lingkar gua sisi kiri di balik dinding ruang arsip', mountStyle: 'ground' },
      { id: 'gua-lingkar-kanan', position: [8.5, 0.02, -1.8], areaLabel: 'jalur lingkar gua sisi kanan dekat tiang lentera batu', mountStyle: 'ground' },
      { id: 'gua-sudut-utara-kiri', position: [-8.4, 0.02, -13.1], areaLabel: 'sudut tersembunyi utara kiri gua dekat pembatas batu', mountStyle: 'ground' },
      { id: 'gua-depan-portal', position: [2.6, 0.02, -13.4], areaLabel: 'sudut kanan depan gerbang ujung lorong gua', mountStyle: 'ground' },
      { id: 'gua-langkan-tebing', position: [0.0, 2.25, -14.8], areaLabel: 'di langkan tebing batu atas dekat portal ujung lorong', mountStyle: 'cliff' },
    ],
  },
  {
    id: 'bawah-air',
    label: 'Tabung Kaca Bawah Air',
    shortLabel: 'Bawah Air',
    emoji: '🫧',
    description: 'Kubah kaca transparan di dasar laut biru dengan gelembung naik, rumput laut, dan ikan.',
    demoName: 'Rumah Demo Bawah Air',
    badgeClass: 'border-teal-400/40 bg-teal-500/15 text-teal-200',
    accentHex: '#14b8a6',
    useCustomSky: true,
    supportsTimeCycle: false,
    skyHex: '#0c4a6e',
    fogHex: '#082f49',
    fogDensity: 0.0155,
    forceNight: true,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0x38bdf8,
      hemiGround: 0x0f172a,
      hemiIntensity: 0.78,
      ambientColor: 0xbae6fd,
      ambientIntensity: 0.42,
      sunColor: 0x7dd3fc,
      sunIntensity: 0.72,
    },
    treasureAnchors: [
      { id: 'air-dek-kiri', position: [-8.6, 0.02, 6.2], areaLabel: 'sisi kiri dek observasi dekat panel kaca kubah', mountStyle: 'ground' },
      { id: 'air-dek-kanan', position: [8.6, 0.02, 2.0], areaLabel: 'tepi kanan dek stasiun bawah air', mountStyle: 'ground' },
      { id: 'air-koridor-kiri', position: [-8.8, 0.02, -4.6], areaLabel: 'koridor kaca observasi sisi kiri kapsul bawah air', mountStyle: 'ground' },
      { id: 'air-dek-belakang', position: [0.0, 0.02, -12.3], areaLabel: 'dek observasi belakang menghadap laut dalam & rumput laut', mountStyle: 'ground' },
      { id: 'air-sudut-belakang-kanan', position: [8.8, 0.02, -11.6], areaLabel: 'sudut kanan belakang dek observasi dekat pagar kaca', mountStyle: 'ground' },
      { id: 'air-ruang-dalam', position: [-4.2, 0.06, -3.5], areaLabel: 'sudut kiri dalam ruangan kubah bawah air', mountStyle: 'ground' },
      { id: 'air-loteng', position: [3.4, 4.2, -6.0], areaLabel: 'sudut kanan loteng Lantai 2', mountStyle: 'ground' },
      { id: 'air-cincin-luar-kiri', position: [-14.8, 0.04, -6.4], areaLabel: 'cincin observasi luar pagar sisi kiri di dasar laut', mountStyle: 'ground' },
      { id: 'air-cincin-luar-belakang', position: [-3.4, 0.04, -17.7], areaLabel: 'cincin observasi luar pagar di belakang kapsul bawah air', mountStyle: 'ground' },
      { id: 'air-karang-tebing', position: [0.0, 2.1, 10.6], areaLabel: 'di puncak tonjolan karang dekat kaca depan kubah', mountStyle: 'cliff' },
    ],
  },
  {
    id: 'luar-angkasa',
    label: 'Stasiun Luar Angkasa',
    shortLabel: 'Luar Angkasa',
    emoji: '🚀',
    description:
      'Kubah observatorium & stasiun orbit di permukaan bulan bertabur bintang dengan panel surya dan dek keliling 360°.',
    demoName: 'Stasiun Demo Luar Angkasa',
    badgeClass: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200',
    accentHex: '#818cf8',
    useCustomSky: true,
    supportsTimeCycle: false,
    skyHex: '#020617',
    fogHex: '#060c1f',
    fogDensity: 0.0042,
    forceNight: true,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0x93c5fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.86,
      ambientColor: 0xe2e8f0,
      ambientIntensity: 0.46,
      sunColor: 0xe0f2fe,
      sunIntensity: 1.2,
    },
    treasureAnchors: [
      { id: 'space-dek-belakang', position: [0.0, 0.04, -11.8], areaLabel: 'dek observasi belakang Kubah Bulan dekat Portal Jalur Orbit', mountStyle: 'ground' },
      { id: 'space-dek-kiri', position: [-8.8, 0.04, -3.2], areaLabel: 'jalur dek orbit sisi kiri di bawah sayap panel surya', mountStyle: 'ground' },
      { id: 'space-dek-kanan', position: [8.8, 0.04, 3.6], areaLabel: 'jalur dek orbit sisi kanan dekat pagar pengaman cyan', mountStyle: 'ground' },
      { id: 'space-sudut-depan-kiri', position: [-8.5, 0.04, 10.8], areaLabel: 'sudut kiri depan landasan stasiun dekat pagar orbit', mountStyle: 'ground' },
      { id: 'space-dalam-stasiun', position: [-4.1, 0.06, -3.4], areaLabel: 'sudut kiri dalam ruang kontrol Lantai 1 stasiun', mountStyle: 'ground' },
      { id: 'space-dek-atas', position: [3.5, 4.2, -6.2], areaLabel: 'sudut kanan dek atas Lantai 2 Kubah Observatorium', mountStyle: 'ground' },
      { id: 'space-eva-kiri', position: [-14.8, 0.04, 2.2], areaLabel: 'jalur EVA permukaan bulan di luar pagar sisi kiri dekat rover', mountStyle: 'ground' },
      { id: 'space-eva-belakang', position: [4.2, 0.04, -17.7], areaLabel: 'jalur EVA permukaan bulan di belakang kubah observatorium', mountStyle: 'ground' },
      { id: 'space-kawah-luar', position: [12.4, 1.3, -8.8], areaLabel: 'di tepi bibir kawah bulan luar di sisi kanan stasiun', mountStyle: 'cliff' },
    ],
  },
]);

const THEME_BY_ID = new Map(ENVIRONMENT_THEMES.map((t) => [t.id, t]));

export function isValidThemeId(raw) {
  return THEME_BY_ID.has(String(raw || '').trim().toLowerCase());
}

export function normalizeThemeId(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return THEME_BY_ID.has(clean) ? clean : DEFAULT_THEME_ID;
}

export function getThemeConfig(themeId) {
  return THEME_BY_ID.get(normalizeThemeId(themeId)) || ENVIRONMENT_THEMES[0];
}

export const INLAND_STANDARD_HOUSE_MODELS = Object.freeze([
  'sawah-kebun',
  'kota-teknologi',
  'kabin-pegunungan',
  'oasis-gurun',
]);

const INLAND_STANDARD_MODEL_SET = new Set(INLAND_STANDARD_HOUSE_MODELS);

/**
 * Mengecek apakah sebuah `houseModel` pada tema `standar` adalah model pedalaman
 * non-pesisir (sawah, kota teknologi, pegunungan pinus, gurun).
 */
export function isInlandStandardHouseModel(houseModel = '') {
  return INLAND_STANDARD_MODEL_SET.has(String(houseModel || '').trim().toLowerCase());
}

/**
 * Mengembalikan daftar titik jangkar 3D (`treasureAnchors`) standar untuk tema rumah tertentu.
 * Pada 4 model pedalaman (`sawah-kebun`, `kota-teknologi`, `kabin-pegunungan`, `oasis-gurun`),
 * titik perahu pantai (`mountStyle === 'boat'`) otomatis dikecualikan.
 */
export function getThemeTreasureAnchors(themeId, houseModel = '') {
  const cfg = getThemeConfig(themeId);
  const anchors = Array.isArray(cfg?.treasureAnchors) ? cfg.treasureAnchors : [];
  if (normalizeThemeId(themeId) === DEFAULT_THEME_ID && isInlandStandardHouseModel(houseModel)) {
    return anchors.filter((a) => a.mountStyle !== 'boat');
  }
  return anchors;
}

/**
 * Membuat tekstur pil label melayang untuk pintu kamar & portal tema (Zero-Upload).
 */
export function createThemeLabelTexture(text, accentColor = '#10b981') {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const r = 32;
  const x = 16;
  const y = 18;
  const w = canvas.width - 32;
  const h = canvas.height - 36;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: Math.floor(canvas.width * 0.8),
    maxHeight: 74,
    baseFontSize: 30,
    minFontSize: 16,
    maxLines: 2,
    fontWeight: '700',
    color: '#f8fafc',
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createThemeLabelSprite(text, accentColor = '#10b981', scaleX = 2.6, scaleY = 0.6, fog = true) {
  const mat = new THREE.SpriteMaterial({
    map: createThemeLabelTexture(text, accentColor),
    transparent: true,
    depthWrite: false,
    fog,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

/**
 * Membangun Pintu Kamar 3D interaktif (Publik terbuka vs Privat tertutup/terkunci)
 * yang dipakai bersama oleh Lantai 2 (Loteng) dan Lorong Basement.
 */
export function createInteractiveRoomDoor({
  roomId,
  baseLabel,
  x = 0,
  y = 0,
  z = 0,
  rotationY = 0,
  frameColor = 0x57534e,
  doorColor = 0x854d0e,
  labelY = 2.92,
  isInterior = false,
  registerInteractive,
}) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;

  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.78 });
  const backdropMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.35,
    roughness: 0.9,
  });

  // Latar ruang dalam di balik kusen (terlihat saat pintu mengayun terbuka)
  const backdrop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.38, 0.14), backdropMat);
  backdrop.position.set(0, 1.2, -0.14);
  group.add(backdrop);

  // Kusen kiri, kanan, atas
  const frameMats = [];
  [-0.84, 0.84].forEach((fx) => {
    const fm = frameMat.clone();
    frameMats.push(fm);
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.52, 0.3), fm);
    jamb.position.set(fx, 1.26, 0);
    group.add(jamb);
  });
  const topFm = frameMat.clone();
  frameMats.push(topFm);
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.34), topFm);
  header.position.set(0, 2.48, 0);
  group.add(header);

  // Indikator lampu status di atas kusen (Hijau = Publik Terbuka, Emas = Privat Pemilik, Merah = Terkunci)
  const statusLightMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const statusLight = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.14), statusLightMat);
  statusLight.position.set(0, 2.66, 0.12);
  group.add(statusLight);

  // Pivot engsel daun pintu di sisi kiri kusen
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.74, 0, 0.04);

  const doorLeafMat = new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.68 });
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.34, 0.1), doorLeafMat);
  doorLeaf.position.set(0.74, 1.18, 0);
  doorPivot.add(doorLeaf);

  // Panel ukiran pintu & gagang kuningan
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.4 })
  );
  handle.position.set(1.28, 1.12, 0.09);
  doorPivot.add(handle);

  // =========================================================================
  // Ornamen Pintu Tematik Ringan (Toggleable per Tema / Sub-Model — v2.2)
  // =========================================================================
  const styleFrameGroups = {};
  const styleLeafGroups = {};

  const brassStyleMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.55 });
  const cyanLedStyleMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const airlockLedStyleMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.88,
    roughness: 0.2,
  });
  const steelStyleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.52 });
  const stoneStyleMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
  const teakCarveStyleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 });
  const goldCarveStyleMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.48,
  });
  const safetyAmberStyleMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    roughness: 0.35,
  });
  const frostedGlassStyleMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x0284c7,
    emissiveIntensity: 0.26,
    roughness: 0.18,
  });

  // 1) `perahu-laut`: Pintu palka kayu kuningan (jendela bundar porthole + sabuk kuningan)
  const shipFrame = new THREE.Group();
  [-0.84, 0.84].forEach((sx) => {
    [0.5, 1.85].forEach((sy) => {
      const rivet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), brassStyleMat);
      rivet.position.set(sx, sy, 0);
      shipFrame.add(rivet);
    });
  });
  shipFrame.visible = false;
  group.add(shipFrame);
  styleFrameGroups['perahu-laut'] = shipFrame;

  const shipLeaf = new THREE.Group();
  const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 16), brassStyleMat);
  portRing.position.set(0.74, 1.66, 0.08);
  shipLeaf.add(portRing);
  const portGlass = new THREE.Mesh(new THREE.CircleGeometry(0.23, 14), frostedGlassStyleMat);
  portGlass.position.set(0.74, 1.66, 0.08);
  shipLeaf.add(portGlass);
  [0.52, 1.12].forEach((sy) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.07, 0.05), brassStyleMat);
    strap.position.set(0.74, sy, 0.07);
    shipLeaf.add(strap);
  });
  shipLeaf.visible = false;
  doorPivot.add(shipLeaf);
  styleLeafGroups['perahu-laut'] = shipLeaf;

  // 2) `bawah-air`: Pintu bulkhead kedap air cyan + roda pengunci
  const aquaFrame = new THREE.Group();
  [-0.84, 0.84].forEach((sx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.32, 0.35), cyanLedStyleMat);
    strip.position.set(sx, 1.24, 0.02);
    aquaFrame.add(strip);
  });
  aquaFrame.visible = false;
  group.add(aquaFrame);
  styleFrameGroups['bawah-air'] = aquaFrame;

  const aquaLeaf = new THREE.Group();
  const bulkWheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), cyanLedStyleMat);
  bulkWheel.position.set(0.74, 1.24, 0.1);
  aquaLeaf.add(bulkWheel);
  const bulkSpokeH = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.045, 0.04), cyanLedStyleMat);
  bulkSpokeH.position.set(0.74, 1.24, 0.1);
  aquaLeaf.add(bulkSpokeH);
  const bulkSpokeV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.04), cyanLedStyleMat);
  bulkSpokeV.position.set(0.74, 1.24, 0.1);
  aquaLeaf.add(bulkSpokeV);
  aquaLeaf.visible = false;
  doorPivot.add(aquaLeaf);
  styleLeafGroups['bawah-air'] = aquaLeaf;

  // 3) `balon-angkasa`: Pintu lengkung kuningan gondola awan
  const balloonFrame = new THREE.Group();
  const brassArch = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 8, 18, Math.PI), brassStyleMat);
  brassArch.position.set(0, 1.88, 0.12);
  balloonFrame.add(brassArch);
  balloonFrame.visible = false;
  group.add(balloonFrame);
  styleFrameGroups['balon-angkasa'] = balloonFrame;

  const balloonLeaf = new THREE.Group();
  const archPane = new THREE.Mesh(new THREE.CircleGeometry(0.46, 14, 0, Math.PI), frostedGlassStyleMat);
  archPane.position.set(0.74, 1.56, 0.07);
  balloonLeaf.add(archPane);
  const archRim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.04, 6, 14, Math.PI), brassStyleMat);
  archRim.position.set(0.74, 1.56, 0.08);
  balloonLeaf.add(archRim);
  const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.62, 0.04), brassStyleMat);
  lowerTrim.position.set(0.74, 0.72, 0.06);
  balloonLeaf.add(lowerTrim);
  balloonLeaf.visible = false;
  doorPivot.add(balloonLeaf);
  styleLeafGroups['balon-angkasa'] = balloonLeaf;

  // 4) `gua-basement`: Pintu lengkung batu + engsel besi kuno
  const caveFrame = new THREE.Group();
  const stoneArch = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.16, 7, 14, Math.PI), stoneStyleMat);
  stoneArch.position.set(0, 1.84, 0.1);
  caveFrame.add(stoneArch);
  caveFrame.visible = false;
  group.add(caveFrame);
  styleFrameGroups['gua-basement'] = caveFrame;

  const caveLeaf = new THREE.Group();
  [0.58, 1.66].forEach((sy) => {
    const ironStrap = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.09, 0.05), steelStyleMat);
    ironStrap.position.set(0.74, sy, 0.07);
    caveLeaf.add(ironStrap);
  });
  caveLeaf.visible = false;
  doorPivot.add(caveLeaf);
  styleLeafGroups['gua-basement'] = caveLeaf;

  // 5) `luar-angkasa`: Pintu airlock stasiun luar angkasa
  const spaceFrame = new THREE.Group();
  [-0.86, 0.86].forEach((sx) => {
    const airLed = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.38, 0.36), airlockLedStyleMat);
    airLed.position.set(sx, 1.24, 0.03);
    spaceFrame.add(airLed);
  });
  const topAirLed = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.36), airlockLedStyleMat);
  topAirLed.position.set(0, 2.48, 0.03);
  spaceFrame.add(topAirLed);
  spaceFrame.visible = false;
  group.add(spaceFrame);
  styleFrameGroups['luar-angkasa'] = spaceFrame;

  const spaceLeaf = new THREE.Group();
  const airRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), airlockLedStyleMat);
  airRing.position.set(0.74, 1.28, 0.08);
  spaceLeaf.add(airRing);
  const airSeam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.26, 0.05), steelStyleMat);
  airSeam.position.set(0.74, 1.18, 0.07);
  spaceLeaf.add(airSeam);
  spaceLeaf.visible = false;
  doorPivot.add(spaceLeaf);
  styleLeafGroups['luar-angkasa'] = spaceLeaf;

  // 6) `pendopo-nusantara`: Pintu kayu ukir Nusantara
  const pendopoFrame = new THREE.Group();
  const topCrest = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.36), teakCarveStyleMat);
  topCrest.position.set(0, 2.52, 0.03);
  pendopoFrame.add(topCrest);
  const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldCarveStyleMat);
  crestGem.position.set(0, 2.82, 0.14);
  pendopoFrame.add(crestGem);
  pendopoFrame.visible = false;
  group.add(pendopoFrame);
  styleFrameGroups['pendopo-nusantara'] = pendopoFrame;

  const pendopoLeaf = new THREE.Group();
  [0.64, 1.66].forEach((py) => {
    const carveBox = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.72, 0.04), goldCarveStyleMat);
    carveBox.position.set(0.74, py, 0.06);
    pendopoLeaf.add(carveBox);
    const carveInner = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.05), teakCarveStyleMat);
    carveInner.position.set(0.74, py, 0.065);
    pendopoLeaf.add(carveInner);
  });
  pendopoLeaf.visible = false;
  doorPivot.add(pendopoLeaf);
  styleLeafGroups['pendopo-nusantara'] = pendopoLeaf;

  // 7) `studio-bengkel`: Pintu bingkai besi kaca industrial
  const studioFrame = new THREE.Group();
  const amberBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.09, 0.36), safetyAmberStyleMat);
  amberBar.position.set(0, 2.48, 0.03);
  studioFrame.add(amberBar);
  studioFrame.visible = false;
  group.add(studioFrame);
  styleFrameGroups['studio-bengkel'] = studioFrame;

  const studioLeaf = new THREE.Group();
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.38, 0.04), frostedGlassStyleMat);
  glassPane.position.set(0.74, 1.48, 0.06);
  studioLeaf.add(glassPane);
  const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), steelStyleMat);
  vMullion.position.set(0.74, 1.48, 0.075);
  studioLeaf.add(vMullion);
  [1.18, 1.78].forEach((hy) => {
    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.06, 0.06), steelStyleMat);
    hMullion.position.set(0.74, hy, 0.075);
    studioLeaf.add(hMullion);
  });
  studioLeaf.visible = false;
  doorPivot.add(studioLeaf);
  styleLeafGroups['studio-bengkel'] = studioLeaf;

  // 8) `sawah-kebun`: Pintu kayu natural agraria + lis anyaman bambu hangat
  const bambooStyleMat = new THREE.MeshStandardMaterial({ color: 0xb7a069, roughness: 0.78 });
  const rusticWoodStyleMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.76 });
  const sawahFrame = new THREE.Group();
  const sawahCanopyBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 0.34), bambooStyleMat);
  sawahCanopyBar.position.set(0, 2.5, 0.03);
  sawahFrame.add(sawahCanopyBar);
  sawahFrame.visible = false;
  group.add(sawahFrame);
  styleFrameGroups['sawah-kebun'] = sawahFrame;

  const sawahLeaf = new THREE.Group();
  [-0.36, 0, 0.36].forEach((px) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.16, 0.04), bambooStyleMat);
    slat.position.set(0.74 + px, 1.18, 0.06);
    sawahLeaf.add(slat);
  });
  [0.62, 1.72].forEach((py) => {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 0.045), rusticWoodStyleMat);
    brace.position.set(0.74, py, 0.065);
    sawahLeaf.add(brace);
  });
  sawahLeaf.visible = false;
  doorPivot.add(sawahLeaf);
  styleLeafGroups['sawah-kebun'] = sawahLeaf;

  // 9) `kota-teknologi`: Pintu kaca geser modern berbingkai metalik-cyan
  const techGlassStyleMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    transparent: true,
    opacity: 0.78,
    roughness: 0.16,
  });
  const techFrame = new THREE.Group();
  [-0.86, 0.86].forEach((sx) => {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.38, 0.36), cyanLedStyleMat);
    led.position.set(sx, 1.24, 0.03);
    techFrame.add(led);
  });
  const techTrack = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.14, 0.38), steelStyleMat);
  techTrack.position.set(0, 2.52, 0.04);
  techFrame.add(techTrack);
  techFrame.visible = false;
  group.add(techFrame);
  styleFrameGroups['kota-teknologi'] = techFrame;

  const techLeaf = new THREE.Group();
  const techPane = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.02, 0.04), techGlassStyleMat);
  techPane.position.set(0.74, 1.18, 0.06);
  techLeaf.add(techPane);
  const techBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.07), cyanLedStyleMat);
  techBar.position.set(1.22, 1.15, 0.08);
  techLeaf.add(techBar);
  techLeaf.visible = false;
  doorPivot.add(techLeaf);
  styleLeafGroups['kota-teknologi'] = techLeaf;

  // 10) `kabin-pegunungan`: Pintu kayu solid gelondongan berengsel besi tempa
  const pineLogStyleMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.82 });
  const cabinFrame = new THREE.Group();
  [-0.86, 0.86].forEach((sx) => {
    const logPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.52, 7), pineLogStyleMat);
    logPost.position.set(sx, 1.26, 0.08);
    cabinFrame.add(logPost);
  });
  const logHeader = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.04, 7), pineLogStyleMat);
  logHeader.rotation.z = Math.PI / 2;
  logHeader.position.set(0, 2.5, 0.08);
  cabinFrame.add(logHeader);
  cabinFrame.visible = false;
  group.add(cabinFrame);
  styleFrameGroups['kabin-pegunungan'] = cabinFrame;

  const cabinLeaf = new THREE.Group();
  [0.52, 1.82].forEach((hy) => {
    const ironHinge = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.05), steelStyleMat);
    ironHinge.position.set(0.68, hy, 0.07);
    cabinLeaf.add(ironHinge);
  });
  const cabinDiag = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.045), pineLogStyleMat);
  cabinDiag.position.set(0.74, 1.18, 0.065);
  cabinDiag.rotation.z = 0.72;
  cabinLeaf.add(cabinDiag);
  cabinLeaf.visible = false;
  doorPivot.add(cabinLeaf);
  styleLeafGroups['kabin-pegunungan'] = cabinLeaf;

  // 11) `oasis-gurun`: Pintu lengkung batu pasir terakota berukir kuningan
  const sandstoneStyleMat = new THREE.MeshStandardMaterial({ color: 0xd6a76c, roughness: 0.84 });
  const terracottaStyleMat = new THREE.MeshStandardMaterial({ color: 0xb45c36, roughness: 0.78 });
  const oasisFrame = new THREE.Group();
  const sandArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.86, 0.14, 7, 16, Math.PI),
    sandstoneStyleMat
  );
  sandArch.position.set(0, 1.86, 0.1);
  oasisFrame.add(sandArch);
  oasisFrame.visible = false;
  group.add(oasisFrame);
  styleFrameGroups['oasis-gurun'] = oasisFrame;

  const oasisLeaf = new THREE.Group();
  const oasisArchTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.04, 6, 14, Math.PI),
    goldCarveStyleMat
  );
  oasisArchTrim.position.set(0.74, 1.54, 0.07);
  oasisLeaf.add(oasisArchTrim);
  const oasisMedallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldCarveStyleMat);
  oasisMedallion.position.set(0.74, 1.05, 0.08);
  oasisLeaf.add(oasisMedallion);
  const oasisBasePanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.04), terracottaStyleMat);
  oasisBasePanel.position.set(0.74, 0.48, 0.06);
  oasisLeaf.add(oasisBasePanel);
  oasisLeaf.visible = false;
  doorPivot.add(oasisLeaf);
  styleLeafGroups['oasis-gurun'] = oasisLeaf;

  // Simbol gembok merah-emas (tampil menonjol saat kamar privat tertutup/terkunci bagi pengunjung)
  const lockBadge = new THREE.Group();
  lockBadge.position.set(0.74, 1.32, 0.12);
  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.3, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    })
  );
  lockBadge.add(lockBody);
  const lockShackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.032, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    })
  );
  lockShackle.position.y = 0.14;
  lockBadge.add(lockShackle);
  lockBadge.visible = false;
  doorPivot.add(lockBadge);

  group.add(doorPivot);

  const labelSprite = createThemeLabelSprite(`🔓 ${baseLabel}`, '#10b981', 2.38, 0.52, true);
  labelSprite.position.set(0, labelY, 0.22);
  group.add(labelSprite);

  const registered = registerInteractive(group, {
    id: roomId,
    type: 'room',
    label: baseLabel,
    highlightColor: 0x10b981,
    isInterior,
  });

  registered.userData.roomId = roomId;
  registered.userData.baseLabel = baseLabel;
  registered.userData.doorPivot = doorPivot;
  registered.userData.lockBadge = lockBadge;
  registered.userData.statusLightMat = statusLightMat;
  registered.userData.labelSprite = labelSprite;
  registered.userData.doorStyleRefs = {
    frameMats,
    doorLeafMat,
    airlockLedStyleMat,
    defaultFrameHex: frameColor,
    defaultDoorHex: doorColor,
    styleFrameGroups,
    styleLeafGroups,
  };
  return registered;
}

/**
 * Menyesuaikan wujud kusen, daun pintu, & ornamen pintu kamar Lantai 2 / Basement
 * agar mencerminkan tema lingkungan & sub-model bangunan aktif (v2.2).
 */
export function applyRoomDoorThemeStyle(doorGroup, themeId = 'standar', houseModel = 'tropis-modern') {
  const refs = doorGroup?.userData?.doorStyleRefs;
  if (!refs) return;

  const cleanTheme = normalizeThemeId(themeId);
  const cleanModel = String(houseModel || 'tropis-modern').trim().toLowerCase();

  const STANDAR_CUSTOM_DOOR_MODELS = new Set([
    'pendopo-nusantara',
    'studio-bengkel',
    'sawah-kebun',
    'kota-teknologi',
    'kabin-pegunungan',
    'oasis-gurun',
  ]);
  let activeStyleKey = 'standar';
  if (cleanTheme === 'standar') {
    if (STANDAR_CUSTOM_DOOR_MODELS.has(cleanModel)) {
      activeStyleKey = cleanModel;
    }
  } else {
    activeStyleKey = cleanTheme;
  }

  for (const [key, grp] of Object.entries(refs.styleFrameGroups)) {
    grp.visible = key === activeStyleKey;
  }
  for (const [key, grp] of Object.entries(refs.styleLeafGroups)) {
    grp.visible = key === activeStyleKey;
  }

  const paletteMap = {
    standar: { frame: refs.defaultFrameHex, leaf: refs.defaultDoorHex },
    'perahu-laut': { frame: 0x5c3416, leaf: 0x7c4a26 },
    'bawah-air': { frame: 0x1e293b, leaf: 0x334155 },
    'balon-angkasa': { frame: 0xb45309, leaf: 0x9a653d },
    'gua-basement': { frame: 0x57534e, leaf: 0x5c3419 },
    'luar-angkasa': { frame: 0x475569, leaf: 0x1e293b },
    'pendopo-nusantara': { frame: 0x5c3419, leaf: 0x78350f },
    'studio-bengkel': { frame: 0x1e293b, leaf: 0x334155 },
    'sawah-kebun': { frame: 0x78532a, leaf: 0xa17242 },
    'kota-teknologi': { frame: 0x1e293b, leaf: 0x0f172a },
    'kabin-pegunungan': { frame: 0x5c3419, leaf: 0x7c4a2d },
    'oasis-gurun': { frame: 0xc28f55, leaf: 0x9c5531 },
  };
  const pal = paletteMap[activeStyleKey] || paletteMap.standar;
  refs.frameMats.forEach((m) => m.color.setHex(pal.frame));
  refs.doorLeafMat.color.setHex(pal.leaf);

  if (activeStyleKey === 'luar-angkasa' && refs.airlockLedStyleMat) {
    const ledHex =
      cleanModel === 'planet-alien'
        ? 0x2dd4bf
        : cleanModel === 'dataran-terbang'
          ? 0xfacc15
          : 0x38bdf8;
    refs.airlockLedStyleMat.color.setHex(ledHex);
    refs.airlockLedStyleMat.emissive.setHex(ledHex);
    refs.airlockLedStyleMat.userData = { ledHex };
    doorGroup.userData.highlightMeshes?.forEach((mesh) => {
      if (mesh.material === refs.airlockLedStyleMat) {
        mesh.userData.baseEmissive = mesh.material.emissive.clone();
      }
    });
  }
}

/**
 * Memperbarui kondisi visual pintu kamar (terbuka vs tertutup/terkunci) secara real-time.
 */
export function updateRoomDoorVisual(doorGroup, { isPrivate = false, canOpen = true, baseLabel = '' } = {}) {
  if (!doorGroup?.userData) return;
  const ud = doorGroup.userData;
  const name = baseLabel || ud.baseLabel || 'Kamar';

  if (canOpen) {
    // Pintu mengayun terbuka ke dalam
    if (ud.doorPivot) ud.doorPivot.rotation.y = -1.18;
    if (ud.lockBadge) ud.lockBadge.visible = false;
    const hex = isPrivate ? 0xf59e0b : 0x10b981;
    const accent = isPrivate ? '#f59e0b' : '#10b981';
    if (ud.statusLightMat) {
      ud.statusLightMat.color.setHex(hex);
      ud.statusLightMat.emissive.setHex(hex);
    }
    ud.highlightColor = hex;
    const text = isPrivate ? `🔑 ${name} (Privat)` : `🔓 ${name}`;
    ud.label = text;
    if (ud.labelSprite?.material) {
      const prev = ud.labelSprite.material.map;
      ud.labelSprite.material.map = createThemeLabelTexture(text, accent);
      ud.labelSprite.material.needsUpdate = true;
      prev?.dispose();
    }
  } else {
    // Pintu tertutup rapat & terkunci (untuk pengunjung non-pemilik)
    if (ud.doorPivot) ud.doorPivot.rotation.y = 0;
    if (ud.lockBadge) ud.lockBadge.visible = true;
    if (ud.statusLightMat) {
      ud.statusLightMat.color.setHex(0xf43f5e);
      ud.statusLightMat.emissive.setHex(0xe11d48);
    }
    ud.highlightColor = 0xf43f5e;
    const text = `🔒 ${name} (Privat)`;
    ud.label = text;
    if (ud.labelSprite?.material) {
      const prev = ud.labelSprite.material.map;
      ud.labelSprite.material.map = createThemeLabelTexture(text, '#f43f5e');
      ud.labelSprite.material.needsUpdate = true;
      prev?.dispose();
    }
  }
}

/**
 * Tekstur belang warna-warni prosedural untuk balon udara (Zero-Upload).
 */
function createBalloonStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const stripes = ['#f43f5e', '#fef3c7', '#0ea5e9', '#fbbf24', '#10b981', '#fef3c7', '#8b5cf6', '#f97316'];
  const stripeW = canvas.width / stripes.length;
  stripes.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * stripeW, 0, stripeW + 1, canvas.height);
  });

  // Sabuk dekoratif horizontal di tengah balon
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(0, canvas.height * 0.44, canvas.width, 26);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, canvas.height * 0.47, canvas.width, 10);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat gumpalan awan low-poly ringan (3 bola icosahedron kecil).
 */
function createLowPolyCloud(scale = 1, opacity = 0.94) {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0xf8fafc,
    transparent: opacity < 1,
    opacity,
  });

  const parts = [
    [0, 0, 0, 2.2],
    [-1.9, -0.35, 0.3, 1.65],
    [2.0, -0.3, -0.2, 1.75],
    [0.4, 0.75, -0.3, 1.5],
  ];
  parts.forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(px, py, pz);
    puff.scale.set(1.25, 0.72, 1.0);
    cloud.add(puff);
  });

  cloud.scale.setScalar(scale);
  return cloud;
}

/**
 * Helper modular pembangun pagar pengaman keliling 360° yang sinergis dengan tema lingkungan
 * (`nautical` | `aqua-glass` | `sky-balustrade` | `cave-stone` | `orbit-rail`).
 * Mendukung celah bukaan opsional pada sisi tertentu (mis. titik selam & dermaga di Perahu Laut).
 */
function buildThemePerimeterRailing({
  minX,
  maxX,
  minZ,
  maxZ,
  style = 'nautical',
  leftGaps = [],
  rightGaps = [],
  frontGaps = [],
  backGaps = [],
}) {
  const railGroup = new THREE.Group();
  railGroup.name = `theme-perimeter-railing-${style}`;

  function subtractGaps(start, end, gaps) {
    let intervals = [[start, end]];
    for (const [g0, g1] of gaps) {
      const next = [];
      for (const [a, b] of intervals) {
        if (g1 <= a || g0 >= b) {
          next.push([a, b]);
        } else {
          if (g0 > a + 0.15) next.push([a, g0]);
          if (g1 < b - 0.15) next.push([g1, b]);
        }
      }
      intervals = next;
    }
    return intervals;
  }

  function addSegment(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const angle = Math.atan2(dx, dz);

    const seg = new THREE.Group();
    seg.position.set(midX, 0, midZ);
    seg.rotation.y = angle;

    if (style === 'nautical') {
      // Pagar rel kayu hangat + 2 baris tali kapal krem-emas
      const postMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const topRailMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
      const ropeMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
      const capMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, len), topRailMat);
      topRail.position.y = 1.12;
      seg.add(topRail);

      [0.44, 0.78].forEach((ry) => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, len, 5), ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.y = ry;
        seg.add(rope);
      });

      const postCount = Math.max(2, Math.round(len / 2.6));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.16, 0.14), postMat);
        post.position.set(0, 0.58, pz);
        seg.add(post);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.2), capMat);
        cap.position.set(0, 1.2, pz);
        seg.add(cap);
      }
    } else if (style === 'aqua-glass') {
      // Pagar rel logam + panel kaca observasi transparan laut dalam
      const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.45 });
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 0.24,
        roughness: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, len), metalMat);
      topRail.position.y = 1.14;
      seg.add(topRail);

      const botCurb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, len), metalMat);
      botCurb.position.y = 0.1;
      seg.add(botCurb);

      const glassPanel = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.1, 0.88), glassMat);
      glassPanel.rotation.y = Math.PI / 2;
      glassPanel.position.y = 0.66;
      seg.add(glassPanel);

      const postCount = Math.max(2, Math.round(len / 2.8));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.16, 0.14), metalMat);
        post.position.set(0, 0.58, pz);
        seg.add(post);

        const capLed = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.16), ledMat);
        capLed.position.set(0, 1.2, pz);
        seg.add(capLed);
      }
    } else if (style === 'sky-balustrade') {
      // Pagar keranjang anyaman bawah + balustrade kayu & tali udara
      const basketMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
      const trimMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const balusterMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
      const ropeMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });

      const basketWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, len), basketMat);
      basketWall.position.y = 0.24;
      seg.add(basketWall);

      const midTrim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, len), trimMat);
      midTrim.position.y = 0.5;
      seg.add(midTrim);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, len), trimMat);
      topRail.position.y = 1.14;
      seg.add(topRail);

      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 5), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.y = 0.84;
      seg.add(rope);

      const balusterCount = Math.max(4, Math.round(len / 1.15));
      for (let i = 0; i <= balusterCount; i += 1) {
        const pz = -len / 2 + (i / balusterCount) * len;
        const isMain = i === 0 || i === balusterCount || i % 3 === 0;
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(isMain ? 0.15 : 0.08, isMain ? 1.18 : 0.64, isMain ? 0.15 : 0.08),
          isMain ? trimMat : balusterMat
        );
        post.position.set(0, isMain ? 0.59 : 0.82, pz);
        seg.add(post);
      }
    } else if (style === 'cave-stone') {
      // Pembatas batu gua alami + tiang batu & lentera gua hangat
      const stoneLowMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
      const stonePillarMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
      const railBarMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
      const lanternGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.25,
      });

      const lowStone = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.64, len), stoneLowMat);
      lowStone.position.y = 0.32;
      seg.add(lowStone);

      const ironBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, len), railBarMat);
      ironBar.position.y = 1.06;
      seg.add(ironBar);

      const postCount = Math.max(2, Math.round(len / 4.0));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.38, 0.42), stonePillarMat);
        pillar.position.set(0, 0.69, pz);
        seg.add(pillar);

        if (i % 2 === 0) {
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lanternGlowMat);
          orb.position.set(0, 1.54, pz);
          seg.add(orb);
        }
      }
    } else if (style === 'alien-energy') {
      // Pagar pengaman energi ungu-toska bioluminesens (Sub-Model `planet-alien`)
      const postMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.48, metalness: 0.35 });
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.6 });
      const tealEnergyMat = new THREE.MeshStandardMaterial({
        color: 0x5eead4,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.88,
        roughness: 0.2,
      });
      const magentaCrystalMat = new THREE.MeshStandardMaterial({
        color: 0xf0abfc,
        emissive: 0xd946ef,
        emissiveIntensity: 0.88,
        roughness: 0.2,
      });
      const barrierMat = new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.28,
        transparent: true,
        opacity: 0.22,
        roughness: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, len), baseMat);
      curb.position.y = 0.11;
      seg.add(curb);

      [0.64, 1.16].forEach((ry) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), tealEnergyMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.y = ry;
        seg.add(bar);
      });

      const barrier = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.12, 0.88), barrierMat);
      barrier.rotation.y = Math.PI / 2;
      barrier.position.y = 0.66;
      seg.add(barrier);

      const postCount = Math.max(2, Math.round(len / 3.0));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.2, 6), postMat);
        post.position.set(0, 0.6, pz);
        seg.add(post);

        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          i % 2 === 0 ? tealEnergyMat : magentaCrystalMat
        );
        crystal.position.set(0, 1.32, pz);
        seg.add(crystal);
      }
    } else if (style === 'asgard-gold') {
      // Balustrade emas bercahaya Asgardian (Sub-Model `dataran-terbang`)
      const marbleBaseMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.52 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xd97706,
        emissiveIntensity: 0.34,
        roughness: 0.32,
        metalness: 0.52,
      });
      const goldRailMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.55,
      });
      const skyOrbMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, len), marbleBaseMat);
      curb.position.y = 0.12;
      seg.add(curb);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, len), goldRailMat);
      topRail.position.y = 1.22;
      seg.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, len), goldMat);
      midRail.position.y = 0.66;
      seg.add(midRail);

      const balusterCount = Math.max(3, Math.round(len / 1.55));
      for (let i = 0; i <= balusterCount; i += 1) {
        const pz = -len / 2 + (i / balusterCount) * len;
        const isMain = i === 0 || i === balusterCount || i % 2 === 0;
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(isMain ? 0.09 : 0.055, isMain ? 0.11 : 0.07, 1.12, 7),
          goldMat
        );
        post.position.set(0, 0.68, pz);
        seg.add(post);

        if (isMain) {
          const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), skyOrbMat);
          orb.position.set(0, 1.38, pz);
          seg.add(orb);
        }
      }
    } else {
      // 'orbit-rail': pagar rel pengaman dek orbit (logam perak-slate + panel aksen cyan/indigo)
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.5 });
      const darkBaseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
      const cyanLedMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });
      const shieldMat = new THREE.MeshStandardMaterial({
        color: 0x818cf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.2,
        roughness: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, len), darkBaseMat);
      curb.position.y = 0.1;
      seg.add(curb);

      [0.64, 1.14].forEach((ry) => {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, len, 6), frameMat);
        bar.rotation.x = Math.PI / 2;
        bar.position.y = ry;
        seg.add(bar);
      });

      const shield = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.12, 0.88), shieldMat);
      shield.rotation.y = Math.PI / 2;
      shield.position.y = 0.64;
      seg.add(shield);

      const postCount = Math.max(2, Math.round(len / 3.0));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 0.14), frameMat);
        post.position.set(0, 0.59, pz);
        seg.add(post);

        const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), cyanLedMat);
        beacon.position.set(0, 1.24, pz);
        seg.add(beacon);
      }
    }

    railGroup.add(seg);
  }

  // Sisi kiri (x = minX), kanan (x = maxX), belakang (z = minZ), depan (z = maxZ)
  subtractGaps(minZ, maxZ, leftGaps).forEach(([z0, z1]) => addSegment(minX, z0, minX, z1));
  subtractGaps(minZ, maxZ, rightGaps).forEach(([z0, z1]) => addSegment(maxX, z0, maxX, z1));
  subtractGaps(minX, maxX, backGaps).forEach(([x0, x1]) => addSegment(x0, minZ, x1, minZ));
  subtractGaps(minX, maxX, frontGaps).forEach(([x0, x1]) => addSegment(x0, maxZ, x1, maxZ));

  return railGroup;
}

/**
 * Helper modular pembangun jalur keliling luar pagar 360° + jembatan/gerbang penghubung
 * untuk 4 tema non-daratan (Fase v1.9c):
 * - `'pontoon'`   (`perahu-laut`)   : dermaga apung kayu + pelampung bawah + gangplank gerbang depan
 * - `'aqua-ring'` (`bawah-air`)     : cincin observasi logam/kaca cyan + tiang dasar laut + airlock depan
 * - `'skywalk'`   (`balon-angkasa`) : jembatan langit kayu-kuningan ringan + penopang diagonal + lentera sudut
 * - `'eva-lunar'` (`luar-angkasa`)  : jalur EVA permukaan bulan + pijakan bercahaya tipis + gerbang EVA
 */
function buildThemeOuterLoop({
  style = 'pontoon',
  gateZ = 14.75,
  gateHalfWidth = 2.1,
  sideCenterX = 14.8,
  stripWidth = 3.8,
  frontCenterZ = 18.3,
  backCenterZ = -17.7,
  walkableObjects = [],
}) {
  const loopGroup = new THREE.Group();
  loopGroup.name = `theme-outer-loop-${style}`;

  const outerHalfX = sideCenterX + stripWidth / 2;
  const outerFrontZ = frontCenterZ + stripWidth / 2;
  const outerBackZ = backCenterZ - stripWidth / 2;
  const totalDepth = outerFrontZ - outerBackZ;
  const midZ = (outerFrontZ + outerBackZ) / 2;
  const totalWidth = outerHalfX * 2;
  const bridgeDepth = Math.max(2.4, frontCenterZ - stripWidth / 2 - gateZ + 1.2);
  const bridgeCenterZ = (gateZ + (frontCenterZ - stripWidth / 2)) / 2;

  const addWalkableSlab = (x, y, z, w, h, d, mat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.userData.walkable = true;
    loopGroup.add(mesh);
    walkableObjects.push(mesh);
    return mesh;
  };

  if (style === 'pontoon') {
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x9a6b3f });
    const plankMat = new THREE.MeshLambertMaterial({ color: 0xc99663 });
    const curbMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const floatMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 });
    const floatStripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });

    // 4 sisi cincin dermaga apung (walkable)
    addWalkableSlab(-sideCenterX, -0.19, midZ, stripWidth, 0.34, totalDepth, woodMat);
    addWalkableSlab(sideCenterX, -0.19, midZ, stripWidth, 0.34, totalDepth, woodMat);
    addWalkableSlab(0, -0.19, frontCenterZ, totalWidth, 0.34, stripWidth, woodMat);
    addWalkableSlab(0, -0.19, backCenterZ, totalWidth, 0.34, stripWidth, woodMat);

    // Papan jalur tengah dermaga apung
    [
      [-sideCenterX, midZ, 1.65, totalDepth - 2.2],
      [sideCenterX, midZ, 1.65, totalDepth - 2.2],
      [0, frontCenterZ, totalWidth - 2.2, 1.65],
      [0, backCenterZ, totalWidth - 2.2, 1.65],
    ].forEach(([px, pz, pw, pd]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.03, pd), plankMat);
      strip.position.set(px, 0.0, pz);
      loopGroup.add(strip);
    });

    // Jembatan gangplank penghubung dek kapal <-> dermaga apung depan (walkable)
    addWalkableSlab(0, -0.09, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.22, bridgeDepth, plankMat);
    [-0.55, 0.0, 0.55].forEach((offsetZ) => {
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(gateHalfWidth * 1.85, 0.04, 0.14), curbMat);
      cleat.position.set(0, 0.025, bridgeCenterZ + offsetZ);
      loopGroup.add(cleat);
    });

    // Tiang gerbang akses gangplank + lentera pemandu
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.75, 0.24), curbMat);
      post.position.set(gx, 0.86, gateZ);
      loopGroup.add(post);
      const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternMat);
      lamp.position.set(gx, 1.9, gateZ);
      loopGroup.add(lamp);
    });

    // Tambatan & drum pelampung oranye-putih di bawah sudut & sisi dermaga apung
    [
      [-sideCenterX, backCenterZ],
      [sideCenterX, backCenterZ],
      [-sideCenterX, frontCenterZ],
      [sideCenterX, frontCenterZ],
      [-sideCenterX, 0],
      [sideCenterX, 0],
      [0, backCenterZ],
      [0, frontCenterZ],
    ].forEach(([fx, fz]) => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.72, 8), floatMat);
      drum.position.set(fx, -0.5, fz);
      loopGroup.add(drum);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 8), floatStripeMat);
      ring.position.set(fx, -0.44, fz);
      loopGroup.add(ring);
    });

    // Tonggak tambat kayu + lentera hangat di 4 sudut luar dermaga apung
    [
      [-outerHalfX + 0.35, outerBackZ + 0.35],
      [outerHalfX - 0.35, outerBackZ + 0.35],
      [-outerHalfX + 0.35, outerFrontZ - 0.35],
      [outerHalfX - 0.35, outerFrontZ - 0.35],
    ].forEach(([bx, bz]) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.05, 8), curbMat);
      bollard.position.set(bx, 0.5, bz);
      loopGroup.add(bollard);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternMat);
      orb.position.set(bx, 1.15, bz);
      loopGroup.add(orb);
    });

    // Lis pengaman tepi luar rendah
    [
      [-outerHalfX + 0.08, midZ, 0.16, totalDepth],
      [outerHalfX - 0.08, midZ, 0.16, totalDepth],
      [0, outerFrontZ - 0.08, totalWidth, 0.16],
      [0, outerBackZ + 0.08, totalWidth, 0.16],
    ].forEach(([cx, cz, cw, cd]) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.16, cd), curbMat);
      curb.position.set(cx, 0.04, cz);
      loopGroup.add(curb);
    });
  } else if (style === 'aqua-ring') {
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.48,
    });
    const glassInlayMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
    });
    const cyanTrimMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.82,
      roughness: 0.2,
    });

    // 4 sisi cincin jalur observasi bawah laut (walkable)
    addWalkableSlab(-sideCenterX, -0.19, midZ, stripWidth, 0.34, totalDepth, metalMat);
    addWalkableSlab(sideCenterX, -0.19, midZ, stripWidth, 0.34, totalDepth, metalMat);
    addWalkableSlab(0, -0.19, frontCenterZ, totalWidth, 0.34, stripWidth, metalMat);
    addWalkableSlab(0, -0.19, backCenterZ, totalWidth, 0.34, stripWidth, metalMat);

    // Panel kaca observasi berbingkai cyan lembut di sepanjang cincin
    [
      [-sideCenterX, midZ, 1.8, totalDepth - 2.0],
      [sideCenterX, midZ, 1.8, totalDepth - 2.0],
      [0, frontCenterZ, totalWidth - 2.0, 1.8],
      [0, backCenterZ, totalWidth - 2.0, 1.8],
    ].forEach(([px, pz, pw, pd]) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.04, pd), glassInlayMat);
      panel.position.set(px, 0.0, pz);
      loopGroup.add(panel);
    });

    // Jembatan penghubung dek kapsul <-> cincin observasi depan (walkable)
    addWalkableSlab(0, -0.09, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.22, bridgeDepth, metalMat);
    const bridgeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfWidth * 1.4, 0.04, bridgeDepth - 0.2),
      glassInlayMat
    );
    bridgeGlass.position.set(0, 0.03, bridgeCenterZ);
    loopGroup.add(bridgeGlass);

    // Bingkai gerbang airlock depan beraksen cyan lembut
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.24), metalMat);
      pillar.position.set(gx, 1.18, gateZ);
      loopGroup.add(pillar);
    });
    const archBar = new THREE.Mesh(new THREE.BoxGeometry(gateHalfWidth * 2 + 0.45, 0.16, 0.26), metalMat);
    archBar.position.set(0, 2.38, gateZ);
    loopGroup.add(archBar);
    const archGlow = new THREE.Mesh(new THREE.BoxGeometry(gateHalfWidth * 1.85, 0.08, 0.12), cyanTrimMat);
    archGlow.position.set(0, 2.26, gateZ);
    loopGroup.add(archGlow);

    // Tiang penyangga dasar laut & lampu penanda kedalaman di sudut
    [
      [-sideCenterX, backCenterZ],
      [sideCenterX, backCenterZ],
      [-sideCenterX, frontCenterZ],
      [sideCenterX, frontCenterZ],
      [-sideCenterX, 0],
      [sideCenterX, 0],
    ].forEach(([px, pz]) => {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.9, 8), metalMat);
      pylon.position.set(px, -0.62, pz);
      loopGroup.add(pylon);
    });

    // Lis tepi luar bercahaya cyan lembut
    [
      [-outerHalfX + 0.08, midZ, 0.12, totalDepth],
      [outerHalfX - 0.08, midZ, 0.12, totalDepth],
      [0, outerFrontZ - 0.08, totalWidth, 0.12],
      [0, outerBackZ + 0.08, totalWidth, 0.12],
    ].forEach(([cx, cz, cw, cd]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.14, cd), cyanTrimMat);
      strip.position.set(cx, 0.03, cz);
      loopGroup.add(strip);
    });
  } else if (style === 'skywalk') {
    const woodMat = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
    const trimWoodMat = new THREE.MeshLambertMaterial({ color: 0x7c4a2d });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.55,
    });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.92,
      roughness: 0.2,
    });
    const cloudPodMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    // 4 sisi cincin jembatan langit / skywalk ringan (walkable)
    addWalkableSlab(-sideCenterX, -0.18, midZ, stripWidth, 0.32, totalDepth, woodMat);
    addWalkableSlab(sideCenterX, -0.18, midZ, stripWidth, 0.32, totalDepth, woodMat);
    addWalkableSlab(0, -0.18, frontCenterZ, totalWidth, 0.32, stripWidth, woodMat);
    addWalkableSlab(0, -0.18, backCenterZ, totalWidth, 0.32, stripWidth, woodMat);

    // Lis kayu-kuningan sepanjang tepi luar & dalam skywalk
    [
      [-outerHalfX + 0.08, midZ, 0.14, totalDepth],
      [outerHalfX - 0.08, midZ, 0.14, totalDepth],
      [0, outerFrontZ - 0.08, totalWidth, 0.14],
      [0, outerBackZ + 0.08, totalWidth, 0.14],
    ].forEach(([cx, cz, cw, cd]) => {
      const brassRim = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.16, cd), brassMat);
      brassRim.position.set(cx, 0.03, cz);
      loopGroup.add(brassRim);
    });

    // Jembatan skywalk penghubung gerbang keranjang balon <-> cincin luar (walkable)
    addWalkableSlab(0, -0.09, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.22, bridgeDepth, woodMat);
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.25, 0.22), trimWoodMat);
      post.position.set(gx, 1.12, gateZ);
      loopGroup.add(post);
      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lanternMat);
      cap.position.set(gx, 2.38, gateZ);
      loopGroup.add(cap);
    });
    const brassArch = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfWidth * 2 + 0.4, 0.14, 0.2),
      brassMat
    );
    brassArch.position.set(0, 2.24, gateZ);
    loopGroup.add(brassArch);

    // Gumpalan awan penopang ringan + lentera sudut kuningan di 4 sudut skywalk
    [
      [-outerHalfX + 0.35, outerBackZ + 0.35],
      [outerHalfX - 0.35, outerBackZ + 0.35],
      [-outerHalfX + 0.35, outerFrontZ - 0.35],
      [outerHalfX - 0.35, outerFrontZ - 0.35],
    ].forEach(([cx, cz]) => {
      const pod = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), cloudPodMat);
      pod.scale.set(1.2, 0.55, 1.2);
      pod.position.set(cx * 0.92, -0.78, cz * 0.92);
      loopGroup.add(pod);

      const cornerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 6), brassMat);
      cornerPost.position.set(cx, 0.72, cz);
      loopGroup.add(cornerPost);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternMat);
      orb.position.set(cx, 1.56, cz);
      loopGroup.add(orb);
    });
  } else if (style === 'alien-path') {
    // Jalur keliling luar pagar 360° di permukaan Planet Alien (ungu-indigo + pijakan bioluminesens toska/magenta)
    const alienDeckMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.72 });
    const alienRimMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.5 });
    const tealPadMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.68,
      roughness: 0.25,
    });
    const magentaGemMat = new THREE.MeshStandardMaterial({
      color: 0xf0abfc,
      emissive: 0xd946ef,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    addWalkableSlab(-sideCenterX, -0.24, midZ, stripWidth, 0.44, totalDepth, alienDeckMat);
    addWalkableSlab(sideCenterX, -0.24, midZ, stripWidth, 0.44, totalDepth, alienDeckMat);
    addWalkableSlab(0, -0.24, frontCenterZ, totalWidth, 0.44, stripWidth, alienDeckMat);
    addWalkableSlab(0, -0.24, backCenterZ, totalWidth, 0.44, stripWidth, alienDeckMat);
    addWalkableSlab(0, -0.1, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.24, bridgeDepth, alienRimMat);

    // Gerbang energi alien di bukaan pagar depan
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.55, 6), alienRimMat);
      pillar.position.set(gx, 1.28, gateZ);
      loopGroup.add(pillar);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), magentaGemMat);
      gem.position.set(gx, 2.72, gateZ);
      loopGroup.add(gem);
    });
    const alienArch = new THREE.Mesh(
      new THREE.TorusGeometry(gateHalfWidth, 0.1, 7, 18, Math.PI),
      tealPadMat
    );
    alienArch.position.set(0, 2.45, gateZ);
    loopGroup.add(alienArch);

    // Pijakan bioluminesens sepanjang jalur 360°
    for (let z = backCenterZ; z <= frontCenterZ; z += 3.0) {
      [-sideCenterX, sideCenterX].forEach((sx) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.03, 0.92), tealPadMat);
        pad.position.set(sx, 0.0, z);
        loopGroup.add(pad);
      });
    }
    for (let x = -sideCenterX + 3.0; x <= sideCenterX - 3.0; x += 3.0) {
      [frontCenterZ, backCenterZ].forEach((sz) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.03, 1.72), tealPadMat);
        pad.position.set(x, 0.0, sz);
        loopGroup.add(pad);
      });
    }

    [
      [-outerHalfX + 0.3, outerBackZ + 0.3],
      [outerHalfX - 0.3, outerBackZ + 0.3],
      [-outerHalfX + 0.3, outerFrontZ - 0.3],
      [outerHalfX - 0.3, outerFrontZ - 0.3],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 6), alienRimMat);
      post.position.set(px, 0.52, pz);
      loopGroup.add(post);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), magentaGemMat);
      tip.position.set(px, 1.18, pz);
      loopGroup.add(tip);
    });
  } else if (style === 'rainbow-ring') {
    // Jalur cincin melayang luar pagar 360° bergaya Jembatan Bifrost / Emas Asgardian (`dataran-terbang`)
    const bridgeDeckMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.88,
      roughness: 0.28,
      metalness: 0.35,
    });
    const goldEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.55,
    });
    const skyCrystalMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.88,
      roughness: 0.2,
    });

    addWalkableSlab(-sideCenterX, -0.2, midZ, stripWidth, 0.34, totalDepth, bridgeDeckMat);
    addWalkableSlab(sideCenterX, -0.2, midZ, stripWidth, 0.34, totalDepth, bridgeDeckMat);
    addWalkableSlab(0, -0.2, frontCenterZ, totalWidth, 0.34, stripWidth, bridgeDeckMat);
    addWalkableSlab(0, -0.2, backCenterZ, totalWidth, 0.34, stripWidth, bridgeDeckMat);
    addWalkableSlab(0, -0.09, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.22, bridgeDepth, goldEdgeMat);

    // Lis keemasan sepanjang tepi luar cincin melayang
    [
      [-outerHalfX + 0.08, midZ, 0.16, totalDepth],
      [outerHalfX - 0.08, midZ, 0.16, totalDepth],
      [0, outerFrontZ - 0.08, totalWidth, 0.16],
      [0, outerBackZ + 0.08, totalWidth, 0.16],
    ].forEach(([cx, cz, cw, cd]) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.14, cd), goldEdgeMat);
      trim.position.set(cx, 0.02, cz);
      loopGroup.add(trim);
    });

    // Gerbang lengkung emas Asgardian di bukaan balustrade depan
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.55, 8), goldEdgeMat);
      col.position.set(gx, 1.28, gateZ);
      loopGroup.add(col);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), skyCrystalMat);
      orb.position.set(gx, 2.75, gateZ);
      loopGroup.add(orb);
    });
    const goldGateArch = new THREE.Mesh(
      new THREE.TorusGeometry(gateHalfWidth, 0.12, 8, 20, Math.PI),
      goldEdgeMat
    );
    goldGateArch.position.set(0, 2.45, gateZ);
    loopGroup.add(goldGateArch);

    // Panel pelangi cahaya lembut sepanjang jembatan cincin
    const bifrostColors = [0x38bdf8, 0xfacc15, 0x34d399, 0xe879f9];
    let bIdx = 0;
    for (let z = backCenterZ; z <= frontCenterZ; z += 3.2) {
      const cHex = bifrostColors[bIdx++ % bifrostColors.length];
      const padMat = new THREE.MeshStandardMaterial({
        color: cHex,
        emissive: cHex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      [-sideCenterX, sideCenterX].forEach((sx) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.03, 1.15), padMat);
        pad.position.set(sx, 0.0, z);
        loopGroup.add(pad);
      });
    }
    for (let x = -sideCenterX + 3.2; x <= sideCenterX - 3.2; x += 3.2) {
      const cHex = bifrostColors[bIdx++ % bifrostColors.length];
      const padMat = new THREE.MeshStandardMaterial({
        color: cHex,
        emissive: cHex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      [frontCenterZ, backCenterZ].forEach((sz) => {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 1.85), padMat);
        pad.position.set(x, 0.0, sz);
        loopGroup.add(pad);
      });
    }

    // 4 Obelisk kristal sudut melayang
    [
      [-outerHalfX + 0.35, outerBackZ + 0.35],
      [outerHalfX - 0.35, outerBackZ + 0.35],
      [-outerHalfX + 0.35, outerFrontZ - 0.35],
      [outerHalfX - 0.35, outerFrontZ - 0.35],
    ].forEach(([px, pz]) => {
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.45, 6), goldEdgeMat);
      obelisk.position.set(px, 0.72, pz);
      loopGroup.add(obelisk);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), skyCrystalMat);
      crystal.position.set(px, 1.66, pz);
      loopGroup.add(crystal);
    });
  } else {
    // 'eva-lunar' (`luar-angkasa`): jalur EVA permukaan bulan berpola pijakan bercahaya tipis
    const lunarPathMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.72,
      metalness: 0.25,
    });
    const padBorderMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.45,
      metalness: 0.45,
    });
    const stepGlowMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const indigoBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xc7d2fe,
      emissive: 0x818cf8,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });

    // 4 sisi jalur EVA permukaan bulan (walkable, menapak mantap di permukaan bulan)
    addWalkableSlab(-sideCenterX, -0.24, midZ, stripWidth, 0.44, totalDepth, lunarPathMat);
    addWalkableSlab(sideCenterX, -0.24, midZ, stripWidth, 0.44, totalDepth, lunarPathMat);
    addWalkableSlab(0, -0.24, frontCenterZ, totalWidth, 0.44, stripWidth, lunarPathMat);
    addWalkableSlab(0, -0.24, backCenterZ, totalWidth, 0.44, stripWidth, lunarPathMat);

    // Ramp/jembatan EVA penghubung gerbang dek orbit <-> jalur EVA permukaan bulan (walkable)
    addWalkableSlab(0, -0.1, bridgeCenterZ, gateHalfWidth * 2 + 0.2, 0.24, bridgeDepth, padBorderMat);

    // Gerbang EVA Airlock di bukaan pagar depan
    [-gateHalfWidth, gateHalfWidth].forEach((gx) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.5, 0.26), padBorderMat);
      pillar.position.set(gx, 1.25, gateZ);
      loopGroup.add(pillar);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), indigoBeaconMat);
      beacon.position.set(gx, 2.66, gateZ);
      loopGroup.add(beacon);
    });
    const evaLintel = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfWidth * 2 + 0.52, 0.18, 0.28),
      padBorderMat
    );
    evaLintel.position.set(0, 2.48, gateZ);
    loopGroup.add(evaLintel);
    const evaGlowBar = new THREE.Mesh(
      new THREE.BoxGeometry(gateHalfWidth * 1.8, 0.08, 0.12),
      stepGlowMat
    );
    evaGlowBar.position.set(0, 2.36, gateZ);
    loopGroup.add(evaGlowBar);

    // Pola pijakan EVA bercahaya tipis sepanjang jalur sisi kiri/kanan & depan/belakang
    for (let z = backCenterZ; z <= frontCenterZ; z += 3.0) {
      [-sideCenterX, sideCenterX].forEach((sx) => {
        const stepPad = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.03, 0.95), stepGlowMat);
        stepPad.position.set(sx, 0.0, z);
        loopGroup.add(stepPad);
      });
    }
    for (let x = -sideCenterX + 3.0; x <= sideCenterX - 3.0; x += 3.0) {
      [frontCenterZ, backCenterZ].forEach((sz) => {
        const stepPad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.03, 1.75), stepGlowMat);
        stepPad.position.set(x, 0.0, sz);
        loopGroup.add(stepPad);
      });
    }

    // Tonggak penanda batas jalur EVA di sudut & pertengahan luar
    [
      [-outerHalfX + 0.3, outerBackZ + 0.3],
      [outerHalfX - 0.3, outerBackZ + 0.3],
      [-outerHalfX + 0.3, outerFrontZ - 0.3],
      [outerHalfX - 0.3, outerFrontZ - 0.3],
      [-outerHalfX + 0.3, 0],
      [outerHalfX - 0.3, 0],
    ].forEach(([px, pz]) => {
      const markerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.95, 6), padBorderMat);
      markerPost.position.set(px, 0.45, pz);
      loopGroup.add(markerPost);
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), indigoBeaconMat);
      tip.position.set(px, 1.02, pz);
      loopGroup.add(tip);
    });
  }

  return loopGroup;
}

/**
 * 1. Lingkungan Tema `balon-angkasa`:
 * Platform melayang, balon udara raksasa di atas atap rumah, tali pengikat, & hamparan awan.
 */
function buildBalonAngkasaEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-balon-angkasa';
  group.visible = false;

  // Platform dek/balkon langit melayang 360° (walkable, lega mengelilingi kabin)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xc28e5c });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.45, 29.6), deckMat);
  deck.position.set(0, -0.25, 0.2);
  deck.userData.walkable = true;
  group.add(deck);
  walkableObjects.push(deck);

  // Lambung keranjang kayu kokoh di bawah platform
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x7c4a2d });
  const underHull = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 8.6, 2.8, 8), rimMat);
  underHull.position.set(0, -1.85, 0.2);
  underHull.rotation.y = Math.PI / 8;
  group.add(underHull);

  // Pagar keranjang & balustrade udara keliling 360° dengan bukaan gerbang depan menuju skywalk luar
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  group.add(
    buildThemePerimeterRailing({
      minX: -11.55,
      maxX: 11.55,
      minZ: -14.35,
      maxZ: 14.75,
      style: 'sky-balustrade',
      frontGaps: [[-2.1, 2.1]],
    })
  );

  // Cincin jembatan langit / skywalk ringan kayu-kuningan di luar pagar (keliling 360° di atas awan)
  group.add(
    buildThemeOuterLoop({
      style: 'skywalk',
      gateZ: 14.75,
      gateHalfWidth: 2.1,
      sideCenterX: 14.8,
      stripWidth: 3.8,
      frontCenterZ: 18.3,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // 4 Lentera udara hangat di keempat sudut balkon langit
  const cornerLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  [
    [-11.55, -14.35],
    [11.55, -14.35],
    [-11.55, 14.75],
    [11.55, 14.75],
  ].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), rimMat);
    post.position.set(lx, 0.95, lz);
    group.add(post);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cornerLanternMat);
    lantern.position.set(lx, 2.02, lz);
    group.add(lantern);
  });

  // Jalur papan dek masuk & keliling 360° mengelilingi kabin (walkable)
  const deckPathMat = new THREE.MeshLambertMaterial({ color: 0xe2c799 });
  [
    [0, 6.2, 2.8, 12.6],
    [0, -12.1, 19.6, 2.4],
    [-8.6, -4.6, 2.4, 17.2],
    [8.6, -4.6, 2.4, 17.2],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), deckPathMat);
    p.position.set(px, 0.0, pz);
    p.userData.walkable = true;
    group.add(p);
    walkableObjects.push(p);
  });

  // Balon Udara Raksasa di atas atap Lantai 2 rumah (mengayun halus di animasi)
  const balloonPivot = new THREE.Group();
  balloonPivot.position.set(0, 18.8, -4.6);

  const balloonTex = createBalloonStripeTexture();
  const envelopeMat = new THREE.MeshStandardMaterial({
    map: balloonTex,
    roughness: 0.55,
  });
  const envelope = new THREE.Mesh(new THREE.SphereGeometry(6.8, 20, 14), envelopeMat);
  envelope.scale.set(1.0, 1.18, 1.0);
  balloonPivot.add(envelope);

  const skirt = new THREE.Mesh(
    new THREE.ConeGeometry(4.1, 4.4, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65, side: THREE.DoubleSide })
  );
  skirt.rotation.x = Math.PI;
  skirt.position.y = -6.2;
  balloonPivot.add(skirt);

  // Burner bercahaya hangat di mulut balon
  const burnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.14, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
  );
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.y = -8.1;
  balloonPivot.add(burnerRing);

  const burnerFlame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    })
  );
  burnerFlame.position.y = -7.6;
  burnerFlame.scale.set(0.85, 1.35, 0.85);
  balloonPivot.add(burnerFlame);

  // 4 Tali penarik dari mulut balon ke sudut atap rumah
  const cableTargets = [
    [-5.2, -10.8, 4.2],
    [5.2, -10.8, 4.2],
    [-5.2, -10.8, -4.2],
    [5.2, -10.8, -4.2],
  ];
  cableTargets.forEach(([tx, ty, tz]) => {
    const start = new THREE.Vector3(tx * 0.25, -8.1, tz * 0.25);
    const end = new THREE.Vector3(tx, ty, tz);
    const len = start.distanceTo(end);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 5), ropeMat);
    cable.position.copy(start).lerp(end, 0.5);
    cable.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    balloonPivot.add(cable);
  });

  group.add(balloonPivot);

  // Lantai awan luas di bawah platform
  const cloudFloor = new THREE.Mesh(
    new THREE.CircleGeometry(150, 28),
    new THREE.MeshLambertMaterial({ color: 0xeff6ff })
  );
  cloudFloor.rotation.x = -Math.PI / 2;
  cloudFloor.position.y = -11.5;
  group.add(cloudFloor);

  // Gumpalan awan mengapung di sekitar & bawah platform
  const floatingClouds = [];
  const cloudConfigs = [
    [-22, -4.2, -18, 2.3],
    [24, -3.5, -14, 2.1],
    [-26, -2.0, 10, 2.5],
    [27, -3.0, 12, 2.2],
    [0, -6.2, -32, 3.0],
    [-16, 4.5, -36, 2.0],
    [20, 6.2, -34, 2.1],
    [-34, 1.8, -4, 2.6],
    [35, 2.5, -2, 2.4],
    [0, -5.5, 30, 2.8],
    [-14, -5.8, 24, 2.1],
    [15, -5.4, 25, 2.2],
  ];
  cloudConfigs.forEach(([cx, cy, cz, sc], idx) => {
    const c = createLowPolyCloud(sc, 0.92);
    c.position.set(cx, cy, cz);
    c.userData = { baseX: cx, baseY: cy, phase: idx * 0.7 };
    group.add(c);
    floatingClouds.push(c);
  });

  // Siluet 3D Airship di langit kejauhan -> langsung masuk `spot-airship` (Perspektif Pegunungan)
  const airshipGroup = new THREE.Group();
  airshipGroup.position.set(24.5, 12.6, -22.5);
  airshipGroup.rotation.y = -0.68;

  const airshipVisual = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xd97706,
    emissiveIntensity: 0.18,
    roughness: 0.45,
    fog: false,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.2,
    roughness: 0.45,
    fog: false,
  });
  const gondolaMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.65,
    fog: false,
  });

  const airshipEnvelope = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 12), hullMat);
  airshipEnvelope.scale.set(1.0, 0.88, 2.35);
  airshipVisual.add(airshipEnvelope);

  const airshipBand = new THREE.Mesh(
    new THREE.TorusGeometry(2.26, 0.22, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      fog: false,
    })
  );
  airshipBand.position.z = 0.2;
  airshipVisual.add(airshipBand);

  const tailTopFin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 2.3), finMat);
  tailTopFin.position.set(0, 1.55, 3.8);
  airshipVisual.add(tailTopFin);

  [-1.7, 1.7].forEach((fx) => {
    const sideFin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 2.1), finMat.clone());
    sideFin.position.set(fx, 0, 3.8);
    airshipVisual.add(sideFin);
  });

  const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 3.2), gondolaMat);
  gondola.position.set(0, -2.75, 0.2);
  airshipVisual.add(gondola);

  const cabinGlow = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.32, 2.2),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      fog: false,
    })
  );
  cabinGlow.position.set(0, -2.68, 0.2);
  airshipVisual.add(cabinGlow);

  const airshipProp = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.2, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, fog: false })
  );
  airshipProp.position.set(0, -2.75, 1.95);
  airshipVisual.add(airshipProp);

  airshipGroup.add(airshipVisual);

  const airshipLabel = createThemeLabelSprite('🛩️ Spot Airship (Pegunungan)', '#38bdf8', 9.2, 2.0, false);
  airshipLabel.position.set(0, 3.6, 0);
  airshipGroup.add(airshipLabel);

  const airshipSpotPortal = registerInteractive(airshipGroup, {
    id: 'spot-airship',
    type: 'spot',
    label: '🛩️ Spot Airship — Perspektif Pegunungan',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  airshipSpotPortal.userData.targetSpotId = 'spot-airship';
  group.add(airshipSpotPortal);
  interactiveObjects.push(airshipSpotPortal);

  // Komunitas Kota Balon Langit (v2.7.5): 6 rumah balon angkasa tetangga warna-warni di berbagai jarak & ketinggian
  // Murni siluet latar low-poly (tanpa interior/kolisi/hitbox), menyatu kabut, bebas spot-airship & koridor Utara -Z ±22°
  const balonNeighborDisposables = [];
  const trackBalonNb = (item) => {
    if (item && typeof item.dispose === 'function') balonNeighborDisposables.push(item);
    return item;
  };
  const nbBalonCabinGlowMat = trackBalonNb(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.22,
      roughness: 0.25,
    })
  );
  const nbBalonWoodMat = trackBalonNb(new THREE.MeshLambertMaterial({ color: 0x7c4a2d }));
  const nbBalonRoofMat = trackBalonNb(new THREE.MeshLambertMaterial({ color: 0x9a3412 }));
  const nbBalonRopeMat = trackBalonNb(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  const nbBalonEnvGeo = trackBalonNb(new THREE.SphereGeometry(3.4, 12, 8));
  const nbBalonBandGeo = trackBalonNb(new THREE.TorusGeometry(3.32, 0.26, 6, 18));
  const nbBalonSkirtGeo = trackBalonNb(new THREE.ConeGeometry(2.0, 2.2, 10, 1, true));
  const nbBalonRopeGeo = trackBalonNb(new THREE.CylinderGeometry(0.055, 0.055, 2.8, 5));
  const nbBalonCabinGeo = trackBalonNb(new THREE.BoxGeometry(2.6, 1.8, 2.4));
  const nbBalonWinGeo = trackBalonNb(new THREE.BoxGeometry(2.72, 0.65, 1.45));
  const nbBalonRoofGeo = trackBalonNb(new THREE.ConeGeometry(2.35, 1.35, 4));

  const neighborBalloons = [];
  const neighborBalloonSpecs = [
    { x: -34, y: 7.5, z: -24, sc: 1.02, envHex: 0xf43f5e, bandHex: 0xfbbf24, phase: 0.4 },
    { x: -46, y: -2.2, z: 8, sc: 0.94, envHex: 0x0ea5e9, bandHex: 0xfef3c7, phase: 1.7 },
    { x: 42, y: 4.2, z: 6, sc: 0.96, envHex: 0x6366f1, bandHex: 0xf59e0b, phase: 2.9 },
    { x: 48, y: 13.8, z: -36, sc: 1.08, envHex: 0x10b981, bandHex: 0xfde047, phase: 4.1 },
    { x: -28, y: -3.8, z: 34, sc: 0.9, envHex: 0xa855f7, bandHex: 0xfda4af, phase: 5.2 },
    { x: 32, y: 10.6, z: 42, sc: 1.0, envHex: 0xf97316, bandHex: 0x38bdf8, phase: 3.5 },
  ];
  neighborBalloonSpecs.forEach((spec) => {
    const nb = new THREE.Group();
    nb.position.set(spec.x, spec.y, spec.z);
    nb.scale.setScalar(spec.sc);

    const envMat = trackBalonNb(new THREE.MeshStandardMaterial({ color: spec.envHex, roughness: 0.58 }));
    const bandMat = trackBalonNb(new THREE.MeshStandardMaterial({ color: spec.bandHex, roughness: 0.48 }));

    const envMesh = new THREE.Mesh(nbBalonEnvGeo, envMat);
    envMesh.scale.set(1.0, 1.15, 1.0);
    envMesh.position.y = 4.6;
    nb.add(envMesh);

    const bandMesh = new THREE.Mesh(nbBalonBandGeo, bandMat);
    bandMesh.rotation.x = Math.PI / 2;
    bandMesh.position.y = 4.6;
    nb.add(bandMesh);

    const skirtMesh = new THREE.Mesh(nbBalonSkirtGeo, bandMat);
    skirtMesh.rotation.x = Math.PI;
    skirtMesh.position.y = 1.65;
    nb.add(skirtMesh);

    // 2 Tali/tiang penggantung kabin rumah (0 THREE.Line!)
    [-0.95, 0.95].forEach((rx) => {
      const rope = new THREE.Mesh(nbBalonRopeGeo, nbBalonRopeMat);
      rope.position.set(rx, 0.25, 0);
      nb.add(rope);
    });

    // Kabin rumah gantung kecil dengan atap & jendela berpendar hangat saat Sore/Malam
    const cabin = new THREE.Mesh(nbBalonCabinGeo, nbBalonWoodMat);
    cabin.position.y = -1.65;
    nb.add(cabin);

    const winBand = new THREE.Mesh(nbBalonWinGeo, nbBalonCabinGlowMat);
    winBand.position.y = -1.55;
    nb.add(winBand);

    const roof = new THREE.Mesh(nbBalonRoofGeo, nbBalonRoofMat);
    roof.position.y = -0.18;
    roof.rotation.y = Math.PI / 4;
    nb.add(roof);

    nb.userData = { baseY: spec.y, phase: spec.phase };
    group.add(nb);
    neighborBalloons.push(nb);
  });

  return {
    group,
    update(elapsedTime, _delta, { isIdle = false } = {}) {
      balloonPivot.position.y = 18.8 + Math.sin(elapsedTime * 1.1) * 0.35;
      balloonPivot.rotation.z = Math.sin(elapsedTime * 0.7) * 0.025;
      burnerFlame.scale.y = 1.2 + Math.sin(elapsedTime * 8.0) * 0.22;

      airshipVisual.position.y = Math.sin(elapsedTime * 0.95) * 0.55;
      airshipProp.rotation.z = elapsedTime * 8.5;

      for (const c of floatingClouds) {
        c.position.y = c.userData.baseY + Math.sin(elapsedTime * 0.55 + c.userData.phase) * 0.4;
        c.position.x = c.userData.baseX + Math.cos(elapsedTime * 0.25 + c.userData.phase) * 0.8;
      }

      // Animasi mengapung super lambat & tenang untuk rumah balon tetangga (patuh Smart Eco Mode: berhenti saat idle)
      if (!isIdle) {
        for (const nb of neighborBalloons) {
          nb.position.y = nb.userData.baseY + Math.sin(elapsedTime * 0.42 + nb.userData.phase) * 0.65;
          nb.rotation.z = Math.sin(elapsedTime * 0.28 + nb.userData.phase) * 0.024;
        }
      }
    },
    applyTimePhase(phase = 'siang') {
      if (phase === 'malam') {
        cloudFloor.material.color.setHex(0x1e293b);
        cornerLanternMat.emissiveIntensity = 1.45;
        nbBalonCabinGlowMat.emissiveIntensity = 1.48;
      } else if (phase === 'sore') {
        cloudFloor.material.color.setHex(0xfde4cc);
        cornerLanternMat.emissiveIntensity = 1.15;
        nbBalonCabinGlowMat.emissiveIntensity = 0.88;
      } else {
        cloudFloor.material.color.setHex(0xeff6ff);
        cornerLanternMat.emissiveIntensity = 0.85;
        nbBalonCabinGlowMat.emissiveIntensity = 0.22;
      }
    },
    dispose() {
      balloonTex.dispose();
      airshipLabel.material?.map?.dispose();
      balonNeighborDisposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * 2. Lingkungan Tema `perahu-laut`:
 * Dek & lambung perahu kayu, tiang layar, pelampung, hamparan laut tenang, & pulau horison jauh.
 */
function buildPerahuLautEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-perahu-laut';
  group.visible = false;

  // Hamparan air laut tenang meluas hingga horizon
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.08,
  });
  const seaPlane = new THREE.Mesh(new THREE.CircleGeometry(155, 32), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -0.52;
  group.add(seaPlane);

  // Cincin riak air tipis di sekeliling perahu & dermaga apung luar
  const wakeRing = new THREE.Mesh(
    new THREE.RingGeometry(21.4, 22.8, 36),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  wakeRing.rotation.x = -Math.PI / 2;
  wakeRing.position.set(0, -0.46, 0.2);
  wakeRing.scale.set(0.95, 1.15, 1);
  group.add(wakeRing);

  // Dek perahu kayu utama 360° (walkable, menyambung rapi haluan -> kiri/kanan -> buritan)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xb07d4f });
  const hullMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  const boatDeck = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.52, 29.2), deckMat);
  boatDeck.position.set(0, -0.26, 0.2);
  boatDeck.userData.walkable = true;
  group.add(boatDeck);
  walkableObjects.push(boatDeck);

  // Jalur papan tengah + jalur keliling 360° mengelilingi kabin (walkable)
  const plankMat = new THREE.MeshLambertMaterial({ color: 0xd4a373 });
  [
    [0, 6.2, 2.8, 12.6],
    [0, -12.0, 19.0, 2.4],
    [-8.4, -4.6, 2.3, 17.0],
    [8.4, -4.6, 2.3, 17.0],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), plankMat);
    p.position.set(px, 0.01, pz);
    p.userData.walkable = true;
    group.add(p);
    walkableObjects.push(p);
  });

  // Sisi lambung kiri & kanan + garis putih nautikal
  [-11.45, 11.45].forEach((hx) => {
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.12, 29.6), hullMat);
    gunwale.position.set(hx, -0.02, 0.2);
    group.add(gunwale);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 29.65), trimMat);
    stripe.position.set(hx, 0.26, 0.2);
    group.add(stripe);
  });

  // Pagar rel kayu & tali kapal sinergis keliling 360° (dengan bukaan gerbang gangplank depan + titik selam/dermaga)
  group.add(
    buildThemePerimeterRailing({
      minX: -11.15,
      maxX: 11.15,
      minZ: -14.15,
      maxZ: 14.55,
      style: 'nautical',
      frontGaps: [[-2.1, 2.1]],
      leftGaps: [[4.3, 6.5]],
      rightGaps: [[4.3, 6.5]],
    })
  );

  // Jalur dermaga apung (floating pontoon ring) keliling luar pagar 360° + gangplank depan
  group.add(
    buildThemeOuterLoop({
      style: 'pontoon',
      gateZ: 14.55,
      gateHalfWidth: 2.1,
      sideCenterX: 14.6,
      stripWidth: 3.8,
      frontCenterZ: 18.1,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // Haluan rendah di bagian depan bawah gangplank & papan buritan kokoh di belakang (z < -14.4)
  const bow = new THREE.Mesh(new THREE.ConeGeometry(11.4, 3.6, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.36, 1.0, 0.09);
  bow.position.set(0, -0.34, 15.6);
  group.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.25, 1.4), hullMat);
  stern.position.set(0, -0.05, -14.95);
  group.add(stern);

  // Roda kemudi kapal dekoratif di tepi buritan menghadap laut
  const helmPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.26), hullMat);
  helmPost.position.set(0, 0.52, -13.75);
  group.add(helmPost);
  const helmWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.055, 6, 12),
    new THREE.MeshLambertMaterial({ color: 0xb45309 })
  );
  helmWheel.position.set(0, 1.02, -13.56);
  group.add(helmWheel);

  // Tiang layar & layar segitiga ringan di sudut buritan kanan (bebas dari jalur jalan 360°)
  const mastGroup = new THREE.Group();
  mastGroup.position.set(8.6, 0, -12.4);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 14.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  mast.position.y = 7.25;
  mastGroup.add(mast);

  const boom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 7.6, 6),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-3.6, 4.8, 0);
  mastGroup.add(boom);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(-7.2, 0.2);
  sailShape.lineTo(0, 8.8);
  sailShape.closePath();
  const sailMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    new THREE.MeshLambertMaterial({
      color: 0xfefce8,
      side: THREE.DoubleSide,
    })
  );
  sailMesh.position.set(-0.2, 4.9, 0.05);
  mastGroup.add(sailMesh);

  // Bendera merah kecil di puncak tiang
  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.45, 0.08),
    new THREE.MeshLambertMaterial({ color: 0xf43f5e })
  );
  pennant.position.set(-0.85, 14.1, 0);
  mastGroup.add(pennant);
  group.add(mastGroup);

  // 2 Pelampung merah-putih di pagar dek
  const buoyMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  [-11.1, 11.1].forEach((bx) => {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 16), buoyMat);
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(bx, 0.55, 6.2);
    group.add(buoy);
  });

  // Siluet 3 pulau kecil jauh di cakrawala laut (minim void)
  const distantIsleMat = new THREE.MeshLambertMaterial({ color: 0x2f855a });
  const distantSandMat = new THREE.MeshLambertMaterial({ color: 0xe6d29c });
  [
    [-46, -54, 1.3],
    [54, -46, 1.1],
    [52, 34, 0.95],
  ].forEach(([ix, iz, sc]) => {
    const isle = new THREE.Group();
    isle.position.set(ix, -0.5, iz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5 * sc, 7.2 * sc, 0.9, 8), distantSandMat);
    base.position.y = 0.4;
    isle.add(base);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(4.8 * sc, 3.8 * sc, 7), distantIsleMat);
    hill.position.y = 2.4 * sc;
    isle.add(hill);
    group.add(isle);
  });

  // Titik Menyelam interaktif menuju tema `bawah-air` (akses keluar #2 di Perahu Laut)
  const diveGroup = new THREE.Group();
  diveGroup.position.set(-8.2, 0.05, 5.4);

  const divePlatform = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.16, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
  );
  divePlatform.position.set(-0.6, 0.1, 0);
  diveGroup.add(divePlatform);

  // Tangga selam turun ke permukaan air
  const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  [-0.45, 0.45].forEach((lz) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), ladderMat);
    rail.position.set(-1.9, -0.3, lz);
    diveGroup.add(rail);
  });
  for (let r = 0; r < 4; r += 1) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), ladderMat);
    rung.rotation.x = Math.PI / 2;
    rung.position.set(-1.9, 0.25 - r * 0.36, 0);
    diveGroup.add(rung);
  }

  // Cincin permukaan air bercahaya cyan + pelampung penanda selam
  const diveRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.12, 8, 22),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  diveRing.rotation.x = Math.PI / 2;
  diveRing.position.set(-2.3, -0.35, 0);
  diveGroup.add(diveRing);

  const diveBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  diveBeacon.position.set(-1.2, 1.15, 0);
  diveGroup.add(diveBeacon);

  const diveLabel = createThemeLabelSprite('🤿 Menyelam ke Bawah Air', '#2dd4bf', 3.4, 0.72, false);
  diveLabel.position.set(-1.3, 2.25, 0);
  diveGroup.add(diveLabel);

  const menyelamPortal = registerInteractive(diveGroup, {
    id: 'menyelam-portal',
    type: 'horizon',
    label: '🤿 Menyelam ke Bawah Air',
    highlightColor: 0x14b8a6,
    isInterior: false,
  });
  menyelamPortal.userData.labelSprite = diveLabel;
  menyelamPortal.userData.labelAccent = '#2dd4bf';
  menyelamPortal.userData.defaultLabel = '🤿 Menyelam ke Bawah Air';
  menyelamPortal.userData.labelPrefix = '🤿 ';
  group.add(menyelamPortal);
  interactiveObjects.push(menyelamPortal);

  // Akses 3D ke Spot Dermaga di sisi kanan dek perahu -> langsung masuk `spot-dermaga`
  const dockAccessGroup = new THREE.Group();
  dockAccessGroup.position.set(8.4, 0.05, 5.4);

  const gangway = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.16, 1.5),
    new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.75 })
  );
  gangway.position.set(0.8, 0.1, 0);
  dockAccessGroup.add(gangway);

  const bollard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
  );
  bollard.position.set(0.2, 0.55, -0.55);
  dockAccessGroup.add(bollard);

  const dockBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  dockBeacon.position.set(1.2, 1.28, 0);
  dockAccessGroup.add(dockBeacon);

  const tenderBoat = new THREE.Group();
  tenderBoat.position.set(9.6, -0.35, 0.4);
  tenderBoat.rotation.y = 0.25;
  const tenderHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.42, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })
  );
  tenderBoat.add(tenderHull);
  dockAccessGroup.add(tenderBoat);

  const dockAccessLabel = createThemeLabelSprite('⚓ Akses Spot Dermaga', '#22d3ee', 3.5, 0.72, false);
  dockAccessLabel.position.set(1.3, 2.35, 0);
  dockAccessGroup.add(dockAccessLabel);

  const dockAccessPortal = registerInteractive(dockAccessGroup, {
    id: 'spot-dermaga',
    type: 'spot',
    label: '⚓ Akses Dermaga (Spot Dermaga — Selat Bali)',
    highlightColor: 0x06b6d4,
    isInterior: false,
  });
  dockAccessPortal.userData.targetSpotId = 'spot-dermaga';
  group.add(dockAccessPortal);
  interactiveObjects.push(dockAccessPortal);

  // Kapal Selam mengapung di sisi luar kiri dermaga apung -> langsung masuk `spot-kapal-selam`
  const subSideGroup = new THREE.Group();
  subSideGroup.position.set(-19.8, -0.38, -2.2);
  subSideGroup.rotation.y = 0.32;

  const subVisual = new THREE.Group();
  const subHullMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.2,
    roughness: 0.4,
    fog: false,
  });
  const subCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 4.8, 12), subHullMat);
  subCyl.rotation.x = Math.PI / 2;
  subCyl.position.y = 0.45;
  subVisual.add(subCyl);

  const subNose = new THREE.Mesh(new THREE.SphereGeometry(1.05, 12, 8), subHullMat.clone());
  subNose.position.set(0, 0.45, -2.4);
  subVisual.add(subNose);

  const subTower = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 1.45, 10), subHullMat.clone());
  subTower.position.set(0, 1.6, -0.35);
  subVisual.add(subTower);

  const subPeriscope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.95, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, fog: false })
  );
  subPeriscope.position.set(0, 2.65, -0.35);
  subVisual.add(subPeriscope);
  subSideGroup.add(subVisual);

  const subSideLabel = createThemeLabelSprite('🤿 Spot Kapal Selam', '#2dd4bf', 4.2, 0.86, false);
  subSideLabel.position.set(0, 3.85, 0);
  subSideGroup.add(subSideLabel);

  const subSidePortal = registerInteractive(subSideGroup, {
    id: 'spot-kapal-selam',
    type: 'spot',
    label: '🤿 Kapal Selam (Masuk Spot Kapal Selam)',
    highlightColor: 0x14b8a6,
    isInterior: false,
  });
  subSidePortal.userData.targetSpotId = 'spot-kapal-selam';
  group.add(subSidePortal);
  interactiveObjects.push(subSidePortal);

  // 3 Siluet Perahu Rumah Tetangga Jauh di cakrawala laut (v2.7.5 — bebas pulau, kapal selam, & koridor Utara -Z ±22°)
  const boatNeighborDisposables = [];
  const trackBoatNb = (item) => {
    if (item && typeof item.dispose === 'function') boatNeighborDisposables.push(item);
    return item;
  };
  const nbBoatHullMat = trackBoatNb(new THREE.MeshLambertMaterial({ color: 0x6b3e1e }));
  const nbBoatCabinMat = trackBoatNb(new THREE.MeshLambertMaterial({ color: 0xe7dcc8 }));
  const nbBoatSailMat = trackBoatNb(
    new THREE.MeshLambertMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
  );
  const nbBoatLanternMat = trackBoatNb(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.2,
      roughness: 0.25,
    })
  );
  const nbBoatHullGeo = trackBoatNb(new THREE.BoxGeometry(2.8, 1.05, 7.2));
  const nbBoatBowGeo = trackBoatNb(new THREE.ConeGeometry(1.65, 2.6, 4));
  const nbBoatCabinGeo = trackBoatNb(new THREE.BoxGeometry(2.15, 1.55, 3.0));
  const nbBoatWinGeo = trackBoatNb(new THREE.BoxGeometry(2.26, 0.55, 1.8));
  const nbBoatMastGeo = trackBoatNb(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 6));
  const nbBoatSailGeo = trackBoatNb(new THREE.ConeGeometry(1.9, 4.4, 3));
  const nbBoatLanternGeo = trackBoatNb(new THREE.OctahedronGeometry(0.28, 0));

  const neighborBoats = [];
  [
    { x: -44, z: -24, rotY: 0.58, sc: 1.0, phase: 0.5 },
    { x: 46, z: -18, rotY: -0.72, sc: 0.95, phase: 2.2 },
    { x: -36, z: 34, rotY: 2.35, sc: 0.92, phase: 4.1 },
  ].forEach((spec) => {
    const nb = new THREE.Group();
    nb.position.set(spec.x, -0.45, spec.z);
    nb.rotation.y = spec.rotY;
    nb.scale.setScalar(spec.sc);

    const hull = new THREE.Mesh(nbBoatHullGeo, nbBoatHullMat);
    hull.position.y = 0.48;
    nb.add(hull);

    const bowTip = new THREE.Mesh(nbBoatBowGeo, nbBoatHullMat);
    bowTip.rotation.x = Math.PI / 2;
    bowTip.rotation.y = Math.PI / 4;
    bowTip.scale.set(1.2, 1.0, 0.45);
    bowTip.position.set(0, 0.48, 4.6);
    nb.add(bowTip);

    const cabin = new THREE.Mesh(nbBoatCabinGeo, nbBoatCabinMat);
    cabin.position.set(0, 1.65, -0.8);
    nb.add(cabin);

    const win = new THREE.Mesh(nbBoatWinGeo, nbBoatLanternMat);
    win.position.set(0, 1.72, -0.8);
    nb.add(win);

    const mastPole = new THREE.Mesh(nbBoatMastGeo, nbBoatHullMat);
    mastPole.position.set(0, 3.65, 1.4);
    nb.add(mastPole);

    const sailTri = new THREE.Mesh(nbBoatSailGeo, nbBoatSailMat);
    sailTri.scale.set(0.14, 1.0, 1.0);
    sailTri.position.set(0, 4.1, 1.9);
    nb.add(sailTri);

    const sternLantern = new THREE.Mesh(nbBoatLanternGeo, nbBoatLanternMat);
    sternLantern.position.set(0, 2.05, -3.45);
    nb.add(sternLantern);

    nb.userData = { baseY: -0.45, phase: spec.phase };
    group.add(nb);
    neighborBoats.push(nb);
  });

  return {
    group,
    portals: { 'menyelam-portal': menyelamPortal },
    update(elapsedTime, _delta, { isIdle = false } = {}) {
      const wave = Math.sin(elapsedTime * 1.45);
      seaPlane.position.y = -0.52 + wave * 0.06;
      wakeRing.position.y = -0.45 + wave * 0.05;
      const wakeScale = 1 + Math.sin(elapsedTime * 1.6) * 0.025;
      wakeRing.scale.set(0.95 * wakeScale, 1.15 * wakeScale, 1);
      pennant.rotation.y = Math.sin(elapsedTime * 3.4) * 0.22;
      sailMesh.rotation.y = Math.sin(elapsedTime * 1.2) * 0.06;

      diveBeacon.position.y = 1.15 + Math.sin(elapsedTime * 2.4) * 0.12;
      diveBeacon.rotation.y = elapsedTime * 1.5;
      const dScale = 1 + Math.sin(elapsedTime * 2.6) * 0.08;
      diveRing.scale.set(dScale, dScale, 1);

      dockBeacon.position.y = 1.28 + Math.sin(elapsedTime * 2.2) * 0.1;
      dockBeacon.rotation.y = -elapsedTime * 1.4;
      tenderBoat.position.y = -0.35 + Math.sin(elapsedTime * 1.7) * 0.07;
      subVisual.position.y = Math.sin(elapsedTime * 1.5 + 1.0) * 0.08;

      // Goyangan ombak sangat lambat pada perahu tetangga jauh (patuh Smart Eco Mode: berhenti saat idle)
      if (!isIdle) {
        for (const nb of neighborBoats) {
          nb.position.y = nb.userData.baseY + Math.sin(elapsedTime * 0.65 + nb.userData.phase) * 0.08;
          nb.rotation.z = Math.sin(elapsedTime * 0.52 + nb.userData.phase) * 0.032;
        }
      }
    },
    applyTimePhase(phase = 'siang') {
      if (phase === 'malam') {
        seaMat.color.setHex(0x0c3c5c);
        nbBoatLanternMat.emissiveIntensity = 1.5;
      } else if (phase === 'sore') {
        seaMat.color.setHex(0x266c8c);
        nbBoatLanternMat.emissiveIntensity = 0.9;
      } else {
        seaMat.color.setHex(0x0284c7);
        nbBoatLanternMat.emissiveIntensity = 0.2;
      }
    },
    dispose() {
      diveLabel.material?.map?.dispose();
      dockAccessLabel.material?.map?.dispose();
      subSideLabel.material?.map?.dispose();
      boatNeighborDisposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * 3. Lingkungan Tema `gua-basement` (Revisi v1.9a — Aula Lorong Berpintu + Jalur Lingkar Gua 360°):
 * Mempertahankan 4 pintu kamar (kiri/kanan, Publik vs Privat), tangga naik keluar ke atas,
 * serta portal ujung lorong — kini diperluas dengan jalur lingkar gua 360° di sekeliling blok
 * dinding arsip, pagar pembatas batu & tiang lentera gua, serta kolam kristal bawah tanah.
 */
function buildGuaBasementEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-gua-basement';
  group.visible = false;

  // Lantai batu gua luas mencakup lorong tengah + jalur lingkar gua 360° (walkable)
  const stoneFloorMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const corridorFloor = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.4, 32.0), stoneFloorMat);
  corridorFloor.position.set(0, -0.22, -0.8);
  corridorFloor.userData.walkable = true;
  group.add(corridorFloor);
  walkableObjects.push(corridorFloor);

  // Karpet / jalur batu rata di lorong utama + jalur lingkar samping & belakang (walkable)
  const runnerMat = new THREE.MeshLambertMaterial({ color: 0x6b4f3a });
  const ringPathMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
  [
    [0, -0.6, 3.2, 28.6, runnerMat],
    [-8.6, 0.0, 2.4, 24.4, ringPathMat],
    [8.6, 0.0, 2.4, 24.4, ringPathMat],
    [0, -12.2, 19.6, 2.6, ringPathMat],
    [0, 10.2, 19.6, 2.6, ringPathMat],
  ].forEach(([px, pz, pw, pd, mat]) => {
    const path = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.04, pd), mat);
    path.position.set(px, 0.01, pz);
    path.userData.walkable = true;
    group.add(path);
    walkableObjects.push(path);
  });

  // Dasar gelap di sekitar gua & kolam kristal bawah tanah di luar pagar pembatas
  const outerCaveFloor = new THREE.Mesh(
    new THREE.CircleGeometry(62, 22),
    new THREE.MeshLambertMaterial({ color: 0x1c1917 })
  );
  outerCaveFloor.rotation.x = -Math.PI / 2;
  outerCaveFloor.position.set(0, -0.58, -0.8);
  group.add(outerCaveFloor);

  const subPoolMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    emissive: 0x115e59,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  [
    [-16.2, -2.5, 6.2, 18.0],
    [16.2, -2.5, 6.2, 18.0],
    [0, -20.5, 22.0, 5.5],
  ].forEach(([wx, wz, ww, wd]) => {
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(ww, wd), subPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(wx, -0.45, wz);
    group.add(pool);
  });

  // Pagar pengaman / pembatas batu & tiang lentera gua keliling 360° di tepi lantai gua
  group.add(
    buildThemePerimeterRailing({
      minX: -11.2,
      maxX: 11.2,
      minZ: -16.4,
      maxZ: 14.8,
      style: 'cave-stone',
      backGaps: [[-2.3, 2.3]], // Bukaan untuk gerbang portal ujung lorong di sisi utara
    })
  );

  // Kubah gua luar besar (aman untuk Mode Atas tanpa clipping)
  const cavernDome = new THREE.Mesh(
    new THREE.SphereGeometry(54, 16, 12),
    new THREE.MeshLambertMaterial({ color: 0x292524, side: THREE.BackSide })
  );
  cavernDome.position.set(0, -2, 0);
  cavernDome.scale.set(1.06, 0.68, 1.06);
  group.add(cavernDome);

  // Dua blok dinding batu ruang arsip (kiri & kanan lorong tengah) — menyisakan koridor lingkar 360° di luar
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x35312e });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });

  [-5.5, 5.5].forEach((wx) => {
    const chamberWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.9, 15.4), wallMat);
    chamberWall.position.set(wx, 2.45, -0.1);
    group.add(chamberWall);

    // Batu aksen di sisi luar dinding kamar (terlihat saat menelusuri jalur lingkar gua)
    [-5.0, 0.2, 5.2].forEach((rz) => {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.85), darkRockMat);
      buttress.position.set(wx > 0 ? wx + 0.92 : wx - 0.92, 2.2, rz);
      group.add(buttress);
    });
  });

  // Busur rusuk terowongan batu sepanjang lorong tengah — ditata rapi MENGAPIT di antara kusen 4 pintu
  // (pintu berada di z = -3.4 & z = +4.2; tiang penyangga diposisikan di z = -7.2, -5.3, -1.3, 2.1, 6.4
  // dan mundur rapat ke dinding x = ±4.84 agar bukaan pintu 100% bebas secara visual maupun klik)
  const archMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
  [-7.2, -5.3, -1.3, 2.1, 6.4].forEach((az) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(4.98, 0.34, 6, 14, Math.PI), archMat);
    arch.position.set(0, 2.42, az);
    arch.scale.set(1.0, 0.66, 1.0);
    group.add(arch);

    [-4.84, 4.84].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 4.65, 0.46), archMat);
      col.position.set(px, 2.32, az);
      group.add(col);
    });
  });

  // Bongkahan batu, kristal gua & stalaktit ringan di luar pagar pembatas (kedalaman 360°)
  [
    [-14.5, 18.5, -8, 1.3, 5.2],
    [14.8, 18.0, -6, 1.4, 5.4],
    [-13.8, 19.0, 7, 1.2, 4.6],
    [14.2, 18.6, 8, 1.3, 4.8],
  ].forEach(([sx, sy, sz, sr, sh]) => {
    const stal = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), darkRockMat);
    stal.rotation.x = Math.PI;
    stal.position.set(sx, sy, sz);
    group.add(stal);
  });

  [
    [-14.2, -11.5, 1.4],
    [14.2, -11.5, 1.5],
    [-14.5, 3.5, 1.2],
    [14.5, 3.5, 1.3],
    [-13.8, 12.2, 1.1],
    [13.8, 12.2, 1.2],
  ].forEach(([rx, rz, sc]) => {
    const rock = new THREE.Mesh(new THREE.ConeGeometry(1.4 * sc, 2.8 * sc, 6), darkRockMat);
    rock.position.set(rx, 1.1 * sc - 0.3, rz);
    group.add(rock);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 * sc, 0), crystalMat);
    crystal.position.set(rx + (rx > 0 ? -0.9 : 0.9), 0.55 * sc, rz);
    group.add(crystal);
  });

  // Lentera dinding hangat di lorong tengah & jalur lingkar luar + 3 PointLight hangat
  const lanternOrbs = [];
  const sconceMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
  const lanternCoords = [
    [-4.55, 7.05],
    [4.55, 7.05],
    [-4.55, 0.4],
    [4.55, 0.4],
    [-4.55, -6.25],
    [4.55, -6.25],
    [-6.45, 2.4],
    [6.45, 2.4],
    [-6.45, -4.4],
    [6.45, -4.4],
  ];
  lanternCoords.forEach(([lx, lz], idx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.16), sconceMat);
    bracket.position.set(lx, 2.45, lz);
    group.add(bracket);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.05,
        roughness: 0.25,
      })
    );
    const offset = Math.abs(lx) > 5.5 ? (lx > 0 ? 0.18 : -0.18) : lx > 0 ? -0.16 : 0.16;
    orb.position.set(lx + offset, 2.68, lz);
    orb.userData.phase = idx * 0.9;
    group.add(orb);
    lanternOrbs.push(orb);
  });

  const lightFront = new THREE.PointLight(0xfbbf24, 1.55, 28);
  lightFront.position.set(0, 4.2, 9.5);
  group.add(lightFront);

  const lightMid = new THREE.PointLight(0xfb923c, 1.6, 28);
  lightMid.position.set(0, 4.2, 0.2);
  group.add(lightMid);

  const lightBack = new THREE.PointLight(0xfbbf24, 1.55, 28);
  lightBack.position.set(0, 4.2, -10.8);
  group.add(lightBack);

  // 4 Pintu Kamar Interaktif di sisi kiri & kanan lorong tengah (Publik vs Privat)
  const roomDoors = {};
  const doorSpecs = [
    {
      roomId: 'basement-kiri-1',
      baseLabel: 'Arsip Publik 1',
      x: -4.65,
      z: 4.2,
      rotationY: Math.PI / 2,
      doorColor: 0x0f766e,
    },
    {
      roomId: 'basement-kanan-1',
      baseLabel: 'Brankas Privat 1',
      x: 4.65,
      z: 4.2,
      rotationY: -Math.PI / 2,
      doorColor: 0x7c2d12,
    },
    {
      roomId: 'basement-kiri-2',
      baseLabel: 'Catatan Publik 2',
      x: -4.65,
      z: -3.4,
      rotationY: Math.PI / 2,
      doorColor: 0x1d4ed8,
    },
    {
      roomId: 'basement-kanan-2',
      baseLabel: 'Brankas Privat 2',
      x: 4.65,
      z: -3.4,
      rotationY: -Math.PI / 2,
      doorColor: 0x7c2d12,
    },
  ];
  doorSpecs.forEach((spec) => {
    const door = createInteractiveRoomDoor({
      ...spec,
      y: 0,
      frameColor: 0x78716c,
      isInterior: false,
      registerInteractive,
    });
    applyRoomDoorThemeStyle(door, 'gua-basement');
    group.add(door);
    interactiveObjects.push(door);
    roomDoors[spec.roomId] = door;
  });

  // PORTAL KELUAR #1: Tangga Batu Naik ke Atas / Rumah Asal (bebas dari jalur lingkar 360°)
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(-3.15, 0, 12.2);

  const stepMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.8 });
  for (let s = 0; s < 6; s += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.52), stepMat.clone());
    step.position.set(0, 0.16 + s * 0.34, s * 0.42 - 1.0);
    stairsGroup.add(step);
  }

  // Bukaan cahaya permukaan di puncak tangga
  const skyShaft = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.14, 1.3),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  skyShaft.position.set(0, 3.05, 1.15);
  stairsGroup.add(skyShaft);

  const upArrowBeacon = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.64, 6),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  upArrowBeacon.position.set(0, 2.35, -0.35);
  stairsGroup.add(upArrowBeacon);

  const stairsLabel = createThemeLabelSprite('🪜 Naik ke Atas (Kembali)', '#38bdf8', 3.2, 0.68, false);
  stairsLabel.position.set(0, 3.7, -0.2);
  stairsGroup.add(stairsLabel);

  const basementExitUp = registerInteractive(stairsGroup, {
    id: 'basement-exit-up',
    type: 'return',
    label: '🪜 Naik ke Atas (Rumah Asal)',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  group.add(basementExitUp);
  interactiveObjects.push(basementExitUp);

  // PORTAL KELUAR #2: Gerbang Ujung Lorong di sisi utara gua (menuju Basement Lain / Acak)
  const nextTunnelGroup = new THREE.Group();
  nextTunnelGroup.position.set(0, 0, -15.95);

  const portalArchMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.72 });
  [-1.65, 1.65].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.6), portalArchMat.clone());
    pillar.position.set(px, 1.6, 0);
    nextTunnelGroup.add(pillar);
  });
  const portalLintel = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.5, 0.65), portalArchMat.clone());
  portalLintel.position.set(0, 3.3, 0);
  nextTunnelGroup.add(portalLintel);

  const portalCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(2.75, 2.95),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      roughness: 0.2,
    })
  );
  portalCurtain.position.set(0, 1.55, 0.05);
  nextTunnelGroup.add(portalCurtain);

  const nextTunnelLabel = createThemeLabelSprite('🕳️ Lorong Basement Lain', '#fbbf24', 3.4, 0.72, false);
  nextTunnelLabel.position.set(0, 4.15, 0.2);
  nextTunnelGroup.add(nextTunnelLabel);

  const basementNextPortal = registerInteractive(nextTunnelGroup, {
    id: 'basement-next-portal',
    type: 'horizon',
    label: '🕳️ Lorong Basement Lain',
    highlightColor: 0xf59e0b,
    isInterior: false,
  });
  basementNextPortal.userData.labelSprite = nextTunnelLabel;
  basementNextPortal.userData.labelAccent = '#fbbf24';
  basementNextPortal.userData.defaultLabel = '🕳️ Lorong Basement Lain';
  basementNextPortal.userData.labelPrefix = '🕳️ ';
  group.add(basementNextPortal);
  interactiveObjects.push(basementNextPortal);

  // JARINGAN PINTU RAHASIA BAWAH TANAH / AIR (Fase v2.7.1 — 5 Simpul Penuh):
  // 4 gerbang terowongan cabang di dinding luar jalur lingkar gua (100% bebas dari 4 pintu kamar & tangga!)
  const basementSecretDoors = [];
  [
    {
      id: 'gua-secret-cinema',
      targetId: 'cinema',
      x: -10.88,
      z: 3.2,
      rotationY: Math.PI / 2,
    },
    {
      id: 'gua-secret-lentera',
      targetId: 'taman-lentera',
      x: -10.88,
      z: -6.8,
      rotationY: Math.PI / 2,
    },
    {
      id: 'gua-secret-arcade',
      targetId: 'hanggar-arcade',
      x: 10.88,
      z: -3.2,
      rotationY: -Math.PI / 2,
    },
    {
      id: 'gua-secret-bawah-air',
      targetId: 'bawah-air',
      x: 5.8,
      z: 14.32,
      rotationY: Math.PI,
    },
  ].forEach((spec) => {
    const doorProp = createSecretTunnelDoorProp({
      id: spec.id,
      targetId: spec.targetId,
      style: 'cave-branch',
      registerInteractive,
    });
    doorProp.group.position.set(spec.x, 0, spec.z);
    doorProp.group.rotation.y = spec.rotationY;
    group.add(doorProp.group);
    interactiveObjects.push(doorProp.group);
    basementSecretDoors.push(doorProp);
  });

  return {
    group,
    roomDoors,
    portals: { 'basement-next-portal': basementNextPortal },
    update(elapsedTime) {
      for (const orb of lanternOrbs) {
        const flicker = 0.9 + Math.sin(elapsedTime * 4.2 + orb.userData.phase) * 0.18;
        orb.material.emissiveIntensity = flicker;
        orb.rotation.y = elapsedTime * 0.6;
      }
      lightFront.intensity = 1.4 + Math.sin(elapsedTime * 2.9) * 0.12;
      lightMid.intensity = 1.45 + Math.cos(elapsedTime * 3.1) * 0.12;
      lightBack.intensity = 1.4 + Math.sin(elapsedTime * 2.5 + 1.0) * 0.12;

      upArrowBeacon.position.y = 2.35 + Math.sin(elapsedTime * 2.6) * 0.14;
      upArrowBeacon.rotation.y = elapsedTime * 1.4;
      portalCurtain.material.emissiveIntensity = 0.58 + Math.sin(elapsedTime * 2.2) * 0.16;

      basementSecretDoors.forEach((d, idx) => d.update(elapsedTime, idx * 1.2));
    },
    dispose() {
      stairsLabel.material?.map?.dispose();
      nextTunnelLabel.material?.map?.dispose();
      basementSecretDoors.forEach((d) => d.dispose());
      Object.values(roomDoors).forEach((d) => d.userData.labelSprite?.material?.map?.dispose());
    },
  };
}

/**
 * 4. Lingkungan Tema `bawah-air`:
 * Kubah kaca transparan, rangka cincin logam, dasar laut, rumput laut berayun,
 * kawanan ikan low-poly berenang melingkar, partikel gelembung ringan,
 * serta siluet bagian bawah / lunas kapal di permukaan atas yang bisa diklik menuju `perahu-laut`.
 */
function buildBawahAirEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-bawah-air';
  group.visible = false;

  // Platform dek observasi bawah air 360° (walkable, luas di sekeliling kapsul utama)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const stationFloor = new THREE.Mesh(new THREE.BoxGeometry(23.4, 0.42, 29.6), deckMat);
  stationFloor.position.set(0, -0.23, 0.2);
  stationFloor.userData.walkable = true;
  group.add(stationFloor);
  walkableObjects.push(stationFloor);

  // Jalur kaca/baja bercahaya cyan masuk + koridor keliling 360° (walkable)
  const aquaPathMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.4,
  });
  [
    [0, 6.0, 2.7, 12.2],
    [0, -12.1, 19.4, 2.3],
    [-8.6, -4.6, 2.3, 17.2],
    [8.6, -4.6, 2.3, 17.2],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), aquaPathMat);
    p.position.set(px, 0.01, pz);
    p.userData.walkable = true;
    group.add(p);
    walkableObjects.push(p);
  });

  // Pagar rel logam & panel kaca observasi keliling 360° dengan bukaan gerbang akses ke cincin luar
  group.add(
    buildThemePerimeterRailing({
      minX: -11.45,
      maxX: 11.45,
      minZ: -14.35,
      maxZ: 14.75,
      style: 'aqua-glass',
      frontGaps: [[-2.1, 2.1]],
    })
  );

  // Cincin jalur observasi luar (logam/kaca berbingkai cyan lembut) mengelilingi luar pagar kapsul
  group.add(
    buildThemeOuterLoop({
      style: 'aqua-ring',
      gateZ: 14.75,
      gateHalfWidth: 2.1,
      sideCenterX: 14.8,
      stripWidth: 3.8,
      frontCenterZ: 18.3,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // Lampu sorot observasi laut dalam di sudut belakang dek (menghadap terumbu & rumput laut)
  const spotLampMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  [-6.2, 6.2].forEach((sx) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.45), deckMat);
    housing.position.set(sx, 1.25, -14.35);
    group.add(housing);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), spotLampMat);
    lens.position.set(sx, 1.25, -14.6);
    group.add(lens);
  });

  // Dasar laut biru gelap di luar kubah kaca
  const seabed = new THREE.Mesh(
    new THREE.CircleGeometry(145, 28),
    new THREE.MeshLambertMaterial({ color: 0x0c4a6e })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -0.85;
  group.add(seabed);

  // Kubah kaca transparan besar (radius 36m agar Mode Atas tetap nyaman di dalam kubah)
  const domeCenterZ = 2.5;
  const domeRadius = 35.5;
  const glassDomeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.14,
    roughness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    glassDomeMat
  );
  glassDome.position.set(0, -0.5, domeCenterZ);
  group.add(glassDome);

  // Rangka struktur logam kubah (ring dasar + 3 busur silang)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(domeRadius - 0.15, 0.32, 8, 40), frameMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, -0.1, domeCenterZ);
  group.add(baseRing);

  [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((rotY) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius - 0.15, 0.22, 6, 36, Math.PI),
      frameMat
    );
    arch.position.set(0, -0.5, domeCenterZ);
    arch.rotation.y = rotY;
    group.add(arch);
  });

  // Siluet rumput laut sederhana di luar kaca
  const seaweeds = [];
  const kelpMat = new THREE.MeshLambertMaterial({ color: 0x0f766e });
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2 + 0.15;
    const dist = 39 + (i % 3) * 6.5;
    const height = 5.5 + (i % 4) * 2.2;
    const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.65, height, 5), kelpMat);
    stalk.position.set(
      Math.cos(angle) * dist,
      height * 0.5 - 0.85,
      domeCenterZ + Math.sin(angle) * dist
    );
    stalk.userData = { phase: i * 0.65 };
    group.add(stalk);
    seaweeds.push(stalk);
  }

  // Kawanan ikan low-poly berenang melingkar di luar kubah kaca
  const fishes = [];
  const fishColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0x2dd4bf, 0xa5f3fc];
  for (let i = 0; i < 12; i += 1) {
    const fish = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({
      color: fishColors[i % fishColors.length],
      emissive: fishColors[i % fishColors.length],
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 5), fMat);
    body.rotation.x = Math.PI / 2;
    fish.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), fMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.92;
    fish.add(tail);

    const orbitRadius = 39.5 + (i % 4) * 3.8;
    const height = 4.5 + (i % 5) * 3.0;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 3) * 0.045);
    const scale = 0.85 + (i % 3) * 0.3;
    fish.scale.setScalar(scale);
    fish.userData = {
      orbitRadius,
      baseY: height,
      speed,
      offset: (i / 12) * Math.PI * 2,
    };
    group.add(fish);
    fishes.push(fish);
  }

  // Partikel gelembung ringan (160 titik THREE.Points melayang naik pelan)
  const bubbleCount = 160;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < bubbleCount; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 14 + rand() * 38;
    bubblePos[i * 3] = Math.cos(angle) * r;
    bubblePos[i * 3 + 1] = rand() * 28;
    bubblePos[i * 3 + 2] = domeCenterZ + Math.sin(angle) * r;
    bubbleSpeeds[i] = 0.7 + rand() * 1.4;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.45,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  group.add(bubbles);

  // Siluet Bagian Bawah / Lunas Kapal di permukaan air atas (akses keluar #2 menuju `perahu-laut`)
  const shipHullGroup = new THREE.Group();
  shipHullGroup.position.set(-5.0, 26.2, -10.5);
  shipHullGroup.rotation.y = 0.32;

  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0369a1,
    emissiveIntensity: 0.35,
    roughness: 0.5,
    fog: false,
  });
  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 11.5), hullDarkMat);
  shipHullGroup.add(hullBody);

  // Lunas kapal berbentuk V di bagian bawah
  const keel = new THREE.Mesh(new THREE.ConeGeometry(2.6, 11.5, 3), hullDarkMat.clone());
  keel.rotation.x = Math.PI / 2;
  keel.rotation.z = Math.PI;
  keel.position.y = -1.0;
  keel.scale.set(0.85, 1.0, 0.52);
  shipHullGroup.add(keel);

  // Haluan runcing siluet kapal
  const hullBow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.2, 4), hullDarkMat.clone());
  hullBow.rotation.x = Math.PI / 2;
  hullBow.rotation.y = Math.PI / 4;
  hullBow.position.z = 7.6;
  hullBow.scale.set(1.25, 1.0, 0.45);
  shipHullGroup.add(hullBow);

  // Baling-baling kecil berkilau di buritan
  const propeller = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.24, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
      fog: false,
    })
  );
  propeller.position.set(0, -1.1, -6.1);
  shipHullGroup.add(propeller);

  // Pendaran cahaya permukaan laut di sekeliling lunas kapal
  const surfaceRing = new THREE.Mesh(
    new THREE.RingGeometry(5.2, 7.6, 28),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  surfaceRing.rotation.x = Math.PI / 2;
  surfaceRing.position.y = 0.85;
  shipHullGroup.add(surfaceRing);

  const shipLabel = createThemeLabelSprite('⛵ Naik ke Perahu Laut', '#7dd3fc', 9.2, 2.0, false);
  shipLabel.position.set(0, -3.5, 0);
  shipHullGroup.add(shipLabel);

  const lunasKapalPortal = registerInteractive(shipHullGroup, {
    id: 'lunas-kapal-portal',
    type: 'horizon',
    label: '⛵ Naik ke Perahu Laut',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  lunasKapalPortal.userData.labelSprite = shipLabel;
  lunasKapalPortal.userData.labelAccent = '#7dd3fc';
  lunasKapalPortal.userData.defaultLabel = '⛵ Naik ke Perahu Laut';
  lunasKapalPortal.userData.labelPrefix = '⛵ ';
  group.add(lunasKapalPortal);
  interactiveObjects.push(lunasKapalPortal);

  // JARINGAN PALKA KEDAP AIR (AIRLOCK HATCH) TEROWONGAN RAHASIA (Fase v2.7.1 — 5 Simpul Penuh):
  // 4 palka kedap air di sekeliling dek observasi dalam (Barat, Utara-Barat, Utara-Timur, & Timur — 0 halangan kabin/gerbang)
  const aquaSecretDoors = [];
  [
    {
      id: 'bawah-air-secret-gua',
      targetId: 'gua-basement',
      x: -11.08,
      z: -4.5,
      rotationY: Math.PI / 2,
    },
    {
      id: 'bawah-air-secret-cinema',
      targetId: 'cinema',
      x: -4.6,
      z: -13.98,
      rotationY: 0,
    },
    {
      id: 'bawah-air-secret-lentera',
      targetId: 'taman-lentera',
      x: 4.6,
      z: -13.98,
      rotationY: 0,
    },
    {
      id: 'bawah-air-secret-arcade',
      targetId: 'hanggar-arcade',
      x: 11.08,
      z: -4.5,
      rotationY: -Math.PI / 2,
    },
  ].forEach((spec) => {
    const hatchProp = createSecretTunnelDoorProp({
      id: spec.id,
      targetId: spec.targetId,
      style: 'airlock-hatch',
      registerInteractive,
    });
    hatchProp.group.position.set(spec.x, 0, spec.z);
    hatchProp.group.rotation.y = spec.rotationY;
    group.add(hatchProp.group);
    interactiveObjects.push(hatchProp.group);
    aquaSecretDoors.push(hatchProp);
  });

  // 3 Kubah/Kapsul Observasi Bawah Laut Jauh di dasar laut luar kubah utama (v2.7.5 — berpendar samar, bebas koridor Utara -Z ±22°)
  const aquaNeighborDisposables = [];
  const trackAquaNb = (item) => {
    if (item && typeof item.dispose === 'function') aquaNeighborDisposables.push(item);
    return item;
  };
  const nbAquaMetalMat = trackAquaNb(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.48 })
  );
  const nbAquaGlassMat = trackAquaNb(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.26,
      transparent: true,
      opacity: 0.48,
      roughness: 0.2,
    })
  );
  const nbAquaGlowMat = trackAquaNb(
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    })
  );
  const nbAquaBaseGeo = trackAquaNb(new THREE.CylinderGeometry(4.4, 5.1, 1.8, 12));
  const nbAquaDomeGeo = trackAquaNb(
    new THREE.SphereGeometry(4.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const nbAquaRingGeo = trackAquaNb(new THREE.TorusGeometry(4.45, 0.16, 6, 18));
  const nbAquaSpireGeo = trackAquaNb(new THREE.CylinderGeometry(0.12, 0.22, 2.6, 6));
  const nbAquaOrbGeo = trackAquaNb(new THREE.SphereGeometry(0.38, 8, 6));
  [
    { x: -48, z: -30, sc: 1.05 },
    { x: 52, z: -26, sc: 0.98 },
    { x: 44, z: 42, sc: 0.94 },
  ].forEach((spec) => {
    const pod = new THREE.Group();
    pod.position.set(spec.x, -0.85, spec.z);
    pod.scale.setScalar(spec.sc);

    const base = new THREE.Mesh(nbAquaBaseGeo, nbAquaMetalMat);
    base.position.y = 0.9;
    pod.add(base);

    const dome = new THREE.Mesh(nbAquaDomeGeo, nbAquaGlassMat);
    dome.position.y = 1.78;
    pod.add(dome);

    const ring = new THREE.Mesh(nbAquaRingGeo, nbAquaGlowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.92;
    pod.add(ring);

    const spire = new THREE.Mesh(nbAquaSpireGeo, nbAquaMetalMat);
    spire.position.y = 7.2;
    pod.add(spire);

    const orb = new THREE.Mesh(nbAquaOrbGeo, nbAquaGlowMat);
    orb.position.y = 8.65;
    pod.add(orb);

    group.add(pod);
  });

  return {
    group,
    portals: { 'lunas-kapal-portal': lunasKapalPortal },
    update(elapsedTime, delta, { isIdle = false } = {}) {
      const dt = Math.min(delta, 0.1);
      // Rumput laut melambai pelan
      for (const s of seaweeds) {
        s.rotation.z = Math.sin(elapsedTime * 1.15 + s.userData.phase) * 0.11;
      }
      // Ikan berenang melingkar di luar kubah
      for (const f of fishes) {
        const ud = f.userData;
        const a = ud.offset + elapsedTime * ud.speed;
        const nx = Math.cos(a) * ud.orbitRadius;
        const nz = domeCenterZ + Math.sin(a) * ud.orbitRadius;
        f.position.set(nx, ud.baseY + Math.sin(elapsedTime * 1.8 + ud.offset) * 0.45, nz);
        // Arahkan hidung ikan searah tangen orbit
        const tangentAngle = a + (ud.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
        f.rotation.y = Math.atan2(Math.cos(tangentAngle), Math.sin(tangentAngle));
      }
      // Gelembung naik perlahan & loop
      const attr = bubbleGeo.getAttribute('position');
      for (let i = 0; i < bubbleCount; i += 1) {
        let by = attr.getY(i) + bubbleSpeeds[i] * dt;
        if (by > 28) by = 0.4;
        attr.setY(i, by);
      }
      attr.needsUpdate = true;

      // Siluet lunas kapal mengayun lembut & baling-baling berputar pelan
      shipHullGroup.position.y = 26.2 + Math.sin(elapsedTime * 1.1) * 0.35;
      shipHullGroup.rotation.z = Math.sin(elapsedTime * 0.9) * 0.04;
      propeller.rotation.z = elapsedTime * 2.2;

      // Denyut suar stasiun observasi jauh sangat tenang (berhenti saat idle)
      if (!isIdle) {
        nbAquaGlowMat.emissiveIntensity = 0.65 + Math.sin(elapsedTime * 0.85) * 0.18;
      }

      aquaSecretDoors.forEach((d, idx) => d.update(elapsedTime, idx * 1.25));
    },
    dispose() {
      bubbleGeo.dispose();
      bubbleMat.dispose();
      shipLabel.material?.map?.dispose();
      aquaSecretDoors.forEach((d) => d.dispose());
      aquaNeighborDisposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * 5. Lingkungan Tema `luar-angkasa` (Fase v1.9a & Ekspansi 3 Sub-Model v2.2):
 * - `kubah-bulan`     : Permukaan bulan berkawah, Kubah Observatorium & panel surya, pagar orbit & jalur EVA 360°
 * - `planet-alien`    : Tanah planet asing ungu-toska berkawah, jamur & kristal bioluminesens, planet cincin raksasa,
 *                       kubah kristal-organik alien, pagar energi ungu-toska & jalur luar pagar 360°
 * - `dataran-terbang` : Pulau terbang Avatar / Asgardian di atas awan bintang, paviliun pilar keemasan bercahaya,
 *                       balustrade emas & jalur cincin melayang luar pagar 360°
 */
function buildLuarAngkasaEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-luar-angkasa';
  group.visible = false;

  // Grup sub-model terpisah (lazy visibility switch, 0 alokasi ulang)
  const lunarGroup = new THREE.Group();
  lunarGroup.name = 'space-model-kubah-bulan';
  lunarGroup.visible = true;
  group.add(lunarGroup);

  const alienGroup = new THREE.Group();
  alienGroup.name = 'space-model-planet-alien';
  alienGroup.visible = false;
  group.add(alienGroup);

  const floatingGroup = new THREE.Group();
  floatingGroup.name = 'space-model-dataran-terbang';
  floatingGroup.visible = false;
  group.add(floatingGroup);

  // 1. Landasan permukaan bulan luas berkawah lembut (`kubah-bulan`)
  const lunarSoilMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const craterRimMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const craterFloorMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const moonRockMat = new THREE.MeshLambertMaterial({ color: 0x526075 });

  const lunarSurface = new THREE.Mesh(new THREE.CircleGeometry(155, 32), lunarSoilMat);
  lunarSurface.rotation.x = -Math.PI / 2;
  lunarSurface.position.y = -0.52;
  lunarGroup.add(lunarSurface);

  // 12 Kawah bulan low-poly melingkar di sekeliling landasan stasiun
  const craters = [
    [-26, -24, 5.8],
    [28, -22, 6.4],
    [-34, 4, 4.9],
    [35, 8, 5.4],
    [-22, 26, 6.0],
    [24, 28, 5.2],
    [0, -34, 7.2],
    [-46, -14, 8.2],
    [48, -16, 7.5],
    [-10, 38, 6.6],
    [16, -42, 6.2],
    [-42, 28, 7.0],
  ];
  craters.forEach(([cx, cz, cr]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, cr * 0.14, 6, 16), craterRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, -0.42, cz);
    rim.scale.set(1, 1, 0.35);
    lunarGroup.add(rim);

    const pit = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.88, 14), craterFloorMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.set(cx, -0.5, cz);
    lunarGroup.add(pit);
  });

  // Bongkahan batuan meteorit bulan low-poly di kejauhan (bebas dari jalur EVA luar pagar)
  [
    [-20.5, -15, 1.3],
    [21.2, -14, 1.5],
    [-22, 13, 1.2],
    [21, 15, 1.4],
    [20.6, -9.2, 1.6],
    [-20.8, -21.5, 1.7],
  ].forEach(([rx, rz, sc]) => {
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * sc, 0), moonRockMat);
    boulder.position.set(rx, 0.32 * sc - 0.5, rz);
    boulder.scale.set(1.25, 0.72, 1.1);
    lunarGroup.add(boulder);
  });

  // 2. Langit kosmos gelap bertabur bintang (`THREE.Points` statis/ringan, dipakai bersama 3 sub-model)
  const starCount = 380;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  let seed = 918273;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xe0e7ff),
    new THREE.Color(0xfef3c7),
  ];
  for (let i = 0; i < starCount; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.06 + rand() * 0.92); // Di atas horizon
    const radius = 98 + rand() * 38;
    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi);
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const col = palette[i % palette.length];
    starColors[i * 3] = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.45,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
  });
  const cosmosStars = new THREE.Points(starGeo, starMat);
  group.add(cosmosStars);

  // 3. Siluet Bola Bumi biru-hijau dengan halo atmosfer di kejauhan (kiri belakang atas — `kubah-bulan`)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(-40, 26, -72);

  const earthSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(9.6, 2),
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.45,
      roughness: 0.5,
      fog: false,
    })
  );
  earthGroup.add(earthSphere);

  // Bercak benua hijau-zamrud & selubung awan tipis
  const continentMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    roughness: 0.65,
    fog: false,
  });
  [
    [3.8, 3.2, 7.6, 3.4, 2.2],
    [-4.2, -1.8, 7.2, 3.8, 2.6],
    [1.6, -4.6, 6.8, 2.8, 2.0],
  ].forEach(([cx, cy, cz, sx, sy]) => {
    const patch = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), continentMat);
    patch.position.set(cx, cy, cz);
    patch.scale.set(sx, sy, 0.85);
    earthSphere.add(patch);
  });

  const earthHalo = new THREE.Mesh(
    new THREE.SphereGeometry(10.5, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  earthGroup.add(earthHalo);
  lunarGroup.add(earthGroup);

  // Siluet Planet Gas hangat jauh di kanan cakrawala (`kubah-bulan`)
  const farPlanetGroup = new THREE.Group();
  farPlanetGroup.position.set(54, 21, -60);
  const farPlanet = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.4, 2),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.5,
      fog: false,
    })
  );
  farPlanetGroup.add(farPlanet);
  const farRing = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 8.2, 26),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  farRing.rotation.x = 1.25;
  farRing.rotation.y = 0.25;
  farPlanetGroup.add(farRing);
  lunarGroup.add(farPlanetGroup);

  // 4. Landasan Dek Stasiun Orbit 360° (walkable) + jalur panduan cyan (`kubah-bulan`)
  const deckMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.35,
  });
  const orbitDeck = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.44, 29.6), deckMetalMat);
  orbitDeck.position.set(0, -0.24, 0.2);
  orbitDeck.userData.walkable = true;
  lunarGroup.add(orbitDeck);
  walkableObjects.push(orbitDeck);

  // Pondasi penyangga landasan bulan
  const padSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(24.4, 0.52, 30.4),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  padSkirt.position.set(0, -0.42, 0.2);
  lunarGroup.add(padSkirt);

  // Jalur pemandu dek orbit 360° bercahaya cyan (walkable)
  const guideMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.22,
    roughness: 0.42,
  });
  [
    [0, 6.2, 2.8, 12.6],
    [0, -12.0, 19.6, 2.4],
    [-8.6, -4.5, 2.4, 17.4],
    [8.6, -4.5, 2.4, 17.4],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), guideMat);
    p.position.set(px, 0.01, pz);
    p.userData.walkable = true;
    lunarGroup.add(p);
    walkableObjects.push(p);
  });

  // Pagar rel pengaman dek orbit keliling 360° (bukaan depan untuk jalur EVA & bukaan utara untuk Portal Orbit)
  lunarGroup.add(
    buildThemePerimeterRailing({
      minX: -11.55,
      maxX: 11.55,
      minZ: -14.35,
      maxZ: 14.75,
      style: 'orbit-rail',
      frontGaps: [[-2.1, 2.1]],
      backGaps: [[-2.5, 2.5]],
    })
  );

  // Jalur penjelajahan permukaan bulan (EVA Lunar Path) berpola pijakan bercahaya tipis mengelilingi luar pagar
  lunarGroup.add(
    buildThemeOuterLoop({
      style: 'eva-lunar',
      gateZ: 14.75,
      gateHalfWidth: 2.1,
      sideCenterX: 14.8,
      stripWidth: 3.8,
      frontCenterZ: 18.3,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // 5. Bangunan Utama: Kubah Observatorium & Modul Stasiun Orbit di atas struktur bangunan (`kubah-bulan`)
  const hullSilverMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.36,
    metalness: 0.48,
  });
  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.45,
  });
  const cyanAccentMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.88,
    roughness: 0.2,
  });

  // Pelat atap datar stasiun menggantikan atap genteng standar (bebas z-fighting di y = 8.15)
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.34, 10.3), hullDarkMat);
  roofDeck.position.set(0, 8.18, -4.75);
  lunarGroup.add(roofDeck);

  const roofRimLed = new THREE.Mesh(new THREE.BoxGeometry(13.06, 0.1, 10.46), cyanAccentMat);
  roofRimLed.position.set(0, 8.38, -4.75);
  lunarGroup.add(roofRimLed);

  // Kubah Observatorium Bulan (setengah bola transparan-perak + rusuk rangka + teleskop)
  const obsDomeGroup = new THREE.Group();
  obsDomeGroup.position.set(0, 8.35, -4.75);

  const domeCollar = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 4.85, 0.55, 20), hullSilverMat);
  domeCollar.position.y = 0.28;
  obsDomeGroup.add(domeCollar);

  const domeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.26,
      transparent: true,
      opacity: 0.52,
      roughness: 0.15,
      metalness: 0.3,
    })
  );
  domeGlass.position.y = 0.45;
  obsDomeGroup.add(domeGlass);

  [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((rotY) => {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(4.45, 0.12, 6, 24, Math.PI),
      hullSilverMat
    );
    rib.position.y = 0.45;
    rib.rotation.y = rotY;
    obsDomeGroup.add(rib);
  });

  // Teleskop observatorium di puncak kubah
  const telescopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.2, 10), hullSilverMat);
  telescopeTube.position.set(0.6, 3.4, -0.5);
  telescopeTube.rotation.z = -0.55;
  telescopeTube.rotation.x = -0.35;
  obsDomeGroup.add(telescopeTube);

  const domeBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), cyanAccentMat);
  domeBeacon.position.set(0, 5.25, 0);
  obsDomeGroup.add(domeBeacon);

  lunarGroup.add(obsDomeGroup);

  // Pilar sudut aksen perak-cyan di keempat sudut luar bangunan (y = 0..8.1, tanpa z-fighting)
  [
    [-6.26, 0.22],
    [6.26, 0.22],
    [-6.26, -9.72],
    [6.26, -9.72],
  ].forEach(([cx, cz]) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 8.15, 0.36), hullSilverMat);
    fin.position.set(cx, 4.08, cz);
    lunarGroup.add(fin);

    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 7.6, 0.1), cyanAccentMat);
    ledBar.position.set(cx + (cx > 0 ? 0.17 : -0.17), 4.1, cz + (cz > -4 ? 0.17 : -0.17));
    lunarGroup.add(ledBar);
  });

  // 2 Sayap Panel Surya Besar menjulur di kiri & kanan atas modul (y = 6.35m, bebas di atas jalur jalan 360°)
  const solarCellMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.55,
  });
  const solarArrayPivots = [];
  [-1, 1].forEach((dir) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(dir * 6.25, 6.35, -4.75);

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.6, 8), hullSilverMat);
    strut.rotation.z = Math.PI / 2;
    strut.position.x = dir * 2.8;
    wingPivot.add(strut);

    [1.65, 3.95].forEach((offsetX) => {
      const panelFrame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.1, 3.85), hullSilverMat);
      panelFrame.position.set(dir * offsetX, 0, 0);
      wingPivot.add(panelFrame);

      const cellTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 3.65), solarCellMat);
      cellTop.position.set(dir * offsetX, 0.01, 0);
      wingPivot.add(cellTop);
    });

    wingPivot.rotation.x = 0.22;
    lunarGroup.add(wingPivot);
    solarArrayPivots.push(wingPivot);
  });

  // Antena parabola komunikasi di sudut atap kanan belakang
  const dishGroup = new THREE.Group();
  dishGroup.position.set(4.8, 8.4, -8.5);
  const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.5, 8), hullSilverMat);
  dishMast.position.y = 0.75;
  dishGroup.add(dishMast);
  const dishPivot = new THREE.Group();
  dishPivot.position.y = 1.65;
  const dishBowl = new THREE.Mesh(
    new THREE.ConeGeometry(1.25, 0.55, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, side: THREE.DoubleSide })
  );
  dishBowl.rotation.x = Math.PI * 0.68;
  dishPivot.add(dishBowl);
  dishGroup.add(dishPivot);
  lunarGroup.add(dishGroup);

  // Siluet Rover Bulan mini terparkir di luar jalur EVA sisi kiri (dekorasi stasiun)
  const rover = new THREE.Group();
  rover.position.set(-19.2, -0.35, 3.2);
  rover.rotation.y = 0.45;
  const roverBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 2.2), hullSilverMat);
  roverBody.position.y = 0.65;
  rover.add(roverBody);
  const roverPanel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 1.4), solarCellMat);
  roverPanel.position.set(0, 1.04, -0.1);
  rover.add(roverPanel);
  [
    [-0.82, -0.75],
    [0.82, -0.75],
    [-0.82, 0.75],
    [0.82, 0.75],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10), hullDarkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.32, wz);
    rover.add(wheel);
  });
  lunarGroup.add(rover);

  // =========================================================================
  // SUB-MODEL 2: `planet-alien` — 👽 Pos Riset Planet Alien (Fase v2.2)
  // =========================================================================
  const alienGround = new THREE.Mesh(
    new THREE.CircleGeometry(155, 32),
    new THREE.MeshLambertMaterial({ color: 0x2e1065 })
  );
  alienGround.rotation.x = -Math.PI / 2;
  alienGround.position.y = -0.52;
  alienGroup.add(alienGround);

  // Kawah planet asing ungu-toska bercahaya bioluminesens
  const alienCraterRimMat = new THREE.MeshLambertMaterial({ color: 0x4c1d95 });
  const alienPoolMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });
  [
    [-28, -24, 6.2],
    [30, -22, 6.8],
    [-35, 8, 5.4],
    [35, 10, 5.8],
    [-22, 29, 6.0],
    [24, 30, 5.6],
    [0, -34, 7.6],
  ].forEach(([cx, cz, cr]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, cr * 0.16, 6, 16), alienCraterRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, -0.35, cz);
    rim.scale.set(1, 1, 0.42);
    alienGroup.add(rim);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.82, 14), alienPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cx, -0.46, cz);
    alienGroup.add(pool);
  });

  // Dek riset Planet Alien dalam pagar (walkable, footprint identik 23.6 × 29.6)
  const alienDeck = new THREE.Mesh(
    new THREE.BoxGeometry(23.6, 0.44, 29.6),
    new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.72 })
  );
  alienDeck.position.set(0, -0.24, 0.2);
  alienDeck.userData.walkable = true;
  alienGroup.add(alienDeck);
  walkableObjects.push(alienDeck);

  const alienPathMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.26,
    roughness: 0.45,
  });
  [
    [0, 6.2, 2.8, 12.6],
    [0, -12.0, 19.6, 2.4],
    [-8.6, -4.5, 2.4, 17.4],
    [8.6, -4.5, 2.4, 17.4],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), alienPathMat);
    p.position.set(px, 0.01, pz);
    p.userData.walkable = true;
    alienGroup.add(p);
    walkableObjects.push(p);
  });

  // Pagar pengaman energi ungu-toska & jalur keliling luar pagar 360°
  alienGroup.add(
    buildThemePerimeterRailing({
      minX: -11.55,
      maxX: 11.55,
      minZ: -14.35,
      maxZ: 14.75,
      style: 'alien-energy',
      frontGaps: [[-2.1, 2.1]],
      backGaps: [[-2.5, 2.5]],
    })
  );
  alienGroup.add(
    buildThemeOuterLoop({
      style: 'alien-path',
      gateZ: 14.75,
      gateHalfWidth: 2.1,
      sideCenterX: 14.8,
      stripWidth: 3.8,
      frontCenterZ: 18.3,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // Langit Planet Alien: Planet cincin raksasa + 2 bulan eksotis bercahaya
  const alienGiantPlanet = new THREE.Group();
  alienGiantPlanet.position.set(-44, 34, -76);
  const alienGiantBody = new THREE.Mesh(
    new THREE.IcosahedronGeometry(12.8, 2),
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0f766e,
      emissiveIntensity: 0.46,
      roughness: 0.5,
      fog: false,
    })
  );
  alienGiantPlanet.add(alienGiantBody);
  const alienGiantRing = new THREE.Mesh(
    new THREE.RingGeometry(16.5, 24.5, 32),
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa21caf,
      emissiveIntensity: 0.44,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      fog: false,
    })
  );
  alienGiantRing.rotation.x = 1.22;
  alienGiantRing.rotation.y = 0.3;
  alienGiantPlanet.add(alienGiantRing);
  alienGroup.add(alienGiantPlanet);

  [
    [44, 30, -66, 3.8, 0xf472b6, 0xdb2777],
    [54, 20, -52, 2.1, 0x67e8f9, 0x06b6d4],
  ].forEach(([mx, my, mz, mr, col, em]) => {
    const moon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(mr, 1),
      new THREE.MeshStandardMaterial({ color: col, emissive: em, emissiveIntensity: 0.55, fog: false })
    );
    moon.position.set(mx, my, mz);
    alienGroup.add(moon);
  });

  // Flora jamur & kristal bioluminesens bercahaya di sekitar halaman & luar jalur (bebas koridor jalan)
  const bioStemMat = new THREE.MeshStandardMaterial({ color: 0xddd6fe, roughness: 0.5 });
  const addAlienMushroom = (x, z, scale, capHex) => {
    const m = new THREE.Group();
    m.position.set(x, -0.02, z);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 1.85 * scale, 7),
      bioStemMat
    );
    stem.position.y = 0.92 * scale;
    m.add(stem);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(1.05 * scale, 0.68 * scale, 9),
      new THREE.MeshStandardMaterial({
        color: capHex,
        emissive: capHex,
        emissiveIntensity: 0.72,
        roughness: 0.28,
      })
    );
    cap.position.y = 1.98 * scale;
    m.add(cap);
    alienGroup.add(m);
  };
  const addAlienCrystal = (x, z, scale, hex) => {
    const c = new THREE.Group();
    c.position.set(x, -0.02, z);
    const cMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    });
    [
      [0, 1.25, 0, 0.34, 2.5, 0],
      [-0.4, 0.82, 0.18, 0.24, 1.65, 0.25],
      [0.38, 0.78, -0.16, 0.22, 1.55, -0.22],
    ].forEach(([ox, oy, oz, r, h, tilt]) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r * scale, h * scale, 5), cMat);
      shard.position.set(ox * scale, oy * scale, oz * scale);
      shard.rotation.z = tilt;
      c.add(shard);
    });
    alienGroup.add(c);
  };

  // Di sudut dalam halaman (aman dari koridor jalan) + di luar cincin luar pagar
  [
    [-9.8, 11.4, 1.05, 0x2dd4bf],
    [9.8, 11.2, 1.0, 0xe879f9],
    [-21.5, -13.5, 1.6, 0x2dd4bf],
    [21.8, -12.5, 1.55, 0xe879f9],
    [-22.2, 11.5, 1.45, 0x38bdf8],
    [22.0, 12.2, 1.5, 0x2dd4bf],
  ].forEach(([mx, mz, sc, hex]) => addAlienMushroom(mx, mz, sc, hex));

  [
    [-10.1, -12.6, 0.9, 0xe879f9],
    [10.1, -12.6, 0.9, 0x2dd4bf],
    [-20.8, -1.2, 1.4, 0xe879f9],
    [20.8, -1.2, 1.4, 0x2dd4bf],
    [0, -23.5, 1.65, 0x38bdf8],
  ].forEach(([cx, cz, sc, hex]) => addAlienCrystal(cx, cz, sc, hex));

  // Eksterior rumah bergaya Kubah Kristal-Organik Alien di atas struktur 2 lantai
  const alienShellDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2e1065,
    roughness: 0.42,
    metalness: 0.35,
  });
  const alienTealGlowMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const alienMagentaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xc026d3,
    emissiveIntensity: 0.82,
    roughness: 0.2,
  });

  const alienRoofPad = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.36, 10.4), alienShellDarkMat);
  alienRoofPad.position.set(0, 8.18, -4.75);
  alienGroup.add(alienRoofPad);

  const alienRoofRim = new THREE.Mesh(new THREE.BoxGeometry(13.18, 0.12, 10.58), alienTealGlowMat);
  alienRoofRim.position.set(0, 8.4, -4.75);
  alienGroup.add(alienRoofRim);

  // Kubah kristal-organik berfaset + rusuk lengkung bioluminesens + menara kristal mengapung
  const alienDomeGroup = new THREE.Group();
  alienDomeGroup.position.set(0, 8.38, -4.75);

  const alienDomeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.65, 5.1, 0.62, 8),
    alienShellDarkMat
  );
  alienDomeBase.position.y = 0.31;
  alienDomeGroup.add(alienDomeBase);

  const alienCrystalDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.55, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0f766e,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.62,
      roughness: 0.18,
      metalness: 0.25,
    })
  );
  alienCrystalDome.position.y = 0.48;
  alienDomeGroup.add(alienCrystalDome);

  [0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].forEach((rotY) => {
    const organicRib = new THREE.Mesh(
      new THREE.TorusGeometry(4.62, 0.14, 6, 16, Math.PI),
      alienMagentaGlowMat
    );
    organicRib.position.y = 0.46;
    organicRib.rotation.y = rotY;
    alienDomeGroup.add(organicRib);
  });

  const alienSpire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), alienTealGlowMat);
  alienSpire.scale.set(0.62, 1.9, 0.62);
  alienSpire.position.set(0, 5.75, 0);
  alienDomeGroup.add(alienSpire);

  const alienHaloRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.08, 7, 20), alienMagentaGlowMat);
  alienHaloRing.position.set(0, 5.55, 0);
  alienHaloRing.rotation.x = Math.PI / 2.4;
  alienDomeGroup.add(alienHaloRing);
  alienGroup.add(alienDomeGroup);

  // 4 Pilar organik kristal alien di sudut luar rumah
  [
    [-6.26, 0.22],
    [6.26, 0.22],
    [-6.26, -9.72],
    [6.26, -9.72],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 8.2, 6), alienShellDarkMat);
    col.position.set(cx, 4.1, cz);
    alienGroup.add(col);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.12, 7.6, 0.12), alienTealGlowMat);
    vein.position.set(cx + (cx > 0 ? 0.18 : -0.18), 4.1, cz + (cz > -4 ? 0.18 : -0.18));
    alienGroup.add(vein);
    const crownShard = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.3, 5), alienMagentaGlowMat);
    crownShard.position.set(cx, 8.95, cz);
    alienGroup.add(crownShard);
  });

  // =========================================================================
  // SUB-MODEL 3: `dataran-terbang` — 🏝️ Dataran Terbang Asgardian (Fase v2.2)
  // =========================================================================
  // Lautan awan bintang jauh di bawah dataran terbang
  const cloudStarSea = new THREE.Mesh(
    new THREE.CircleGeometry(155, 32),
    new THREE.MeshLambertMaterial({ color: 0x0f2744 })
  );
  cloudStarSea.rotation.x = -Math.PI / 2;
  cloudStarSea.position.y = -21.5;
  floatingGroup.add(cloudStarSea);

  // Akar batuan kerucut melayang raksasa di bawah dataran
  const plateauSpire = new THREE.Mesh(
    new THREE.ConeGeometry(16.8, 14.5, 9),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  plateauSpire.rotation.x = Math.PI;
  plateauSpire.position.set(0, -7.8, 0.2);
  floatingGroup.add(plateauSpire);

  // Lempeng rumput zamrud Avatar + teras marmer-emas Asgardian (walkable, footprint identik 23.6 × 29.6)
  const grassRimSlab = new THREE.Mesh(
    new THREE.BoxGeometry(25.2, 0.52, 31.0),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 })
  );
  grassRimSlab.position.set(0, -0.34, 0.2);
  floatingGroup.add(grassRimSlab);

  const asgardMarbleDeck = new THREE.Mesh(
    new THREE.BoxGeometry(23.6, 0.44, 29.6),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.52 })
  );
  asgardMarbleDeck.position.set(0, -0.24, 0.2);
  asgardMarbleDeck.userData.walkable = true;
  floatingGroup.add(asgardMarbleDeck);
  walkableObjects.push(asgardMarbleDeck);

  const asgardGoldPathMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.42,
  });
  [
    [0, 6.2, 2.8, 12.6],
    [0, -12.0, 19.6, 2.4],
    [-8.6, -4.5, 2.4, 17.4],
    [8.6, -4.5, 2.4, 17.4],
  ].forEach(([px, pz, pw, pd]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), asgardGoldPathMat);
    p.position.set(px, 0.01, pz);
    p.userData.walkable = true;
    floatingGroup.add(p);
    walkableObjects.push(p);
  });

  // Balustrade emas Asgardian & jalur cincin melayang luar pagar 360°
  floatingGroup.add(
    buildThemePerimeterRailing({
      minX: -11.55,
      maxX: 11.55,
      minZ: -14.35,
      maxZ: 14.75,
      style: 'asgard-gold',
      frontGaps: [[-2.1, 2.1]],
      backGaps: [[-2.5, 2.5]],
    })
  );
  floatingGroup.add(
    buildThemeOuterLoop({
      style: 'rainbow-ring',
      gateZ: 14.75,
      gateHalfWidth: 2.1,
      sideCenterX: 14.8,
      stripWidth: 3.8,
      frontCenterZ: 18.3,
      backCenterZ: -17.7,
      walkableObjects,
    })
  );

  // Kilau aliran cahaya / air terjun langit di tepian dataran terbang
  const lightStreamMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.74,
    roughness: 0.2,
  });
  [
    [-12.6, -9.0, -5.5],
    [12.6, -9.0, -5.5],
    [-12.6, -9.0, 7.5],
    [12.6, -9.0, 7.5],
  ].forEach(([wx, wy, wz]) => {
    const stream = new THREE.Mesh(new THREE.BoxGeometry(0.45, 17.5, 1.35), lightStreamMat);
    stream.position.set(wx, wy, wz);
    floatingGroup.add(stream);
  });

  // Bongkahan batu & pulau mini melayang Avatar di sekeliling luar cincin 360°
  const floatingBoulders = [];
  [
    [-28, 3.8, -22, 4.2, true],
    [30, 5.2, -20, 4.8, true],
    [-30, 2.2, 12, 3.6, false],
    [30, 3.4, 14, 3.9, true],
    [0, 7.5, -34, 5.4, true],
    [-24, -4.5, 26, 3.2, false],
  ].forEach(([ix, iy, iz, ir, hasFall], idx) => {
    const isle = new THREE.Group();
    isle.position.set(ix, iy, iz);
    isle.userData = { baseY: iy, phase: idx * 1.25 };

    const topGrass = new THREE.Mesh(
      new THREE.CylinderGeometry(ir, ir * 0.9, 0.95, 8),
      new THREE.MeshLambertMaterial({ color: 0x22c55e })
    );
    isle.add(topGrass);
    const underCone = new THREE.Mesh(
      new THREE.ConeGeometry(ir * 0.88, ir * 1.75, 7),
      new THREE.MeshLambertMaterial({ color: 0x64748b })
    );
    underCone.rotation.x = Math.PI;
    underCone.position.y = -ir * 0.88 - 0.45;
    isle.add(underCone);

    if (hasFall) {
      const fall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 15.0, 0.22), lightStreamMat);
      fall.position.set(0, -7.8, ir * 0.86);
      isle.add(fall);
    }
    floatingGroup.add(isle);
    floatingBoulders.push(isle);
  });

  // Eksterior rumah bergaya Paviliun Pilar Keemasan Bercahaya (Asgardian)
  const asgardGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.56,
  });
  const asgardMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    roughness: 0.42,
  });
  const asgardCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.92,
    roughness: 0.18,
  });

  const asgardRoofDeck = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.38, 10.6), asgardMarbleMat);
  asgardRoofDeck.position.set(0, 8.18, -4.75);
  floatingGroup.add(asgardRoofDeck);

  const asgardRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(13.45, 0.16, 10.85), asgardGoldMat);
  asgardRoofTrim.position.set(0, 8.42, -4.75);
  floatingGroup.add(asgardRoofTrim);

  // Paviliun kubah pilar keemasan Asgardian di atap
  const pavilionGroup = new THREE.Group();
  pavilionGroup.position.set(0, 8.45, -4.75);

  const pavBase = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.9, 0.48, 12), asgardGoldMat);
  pavBase.position.y = 0.24;
  pavilionGroup.add(pavBase);

  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.75, 8), asgardGoldMat);
    pillar.position.set(Math.cos(a) * 3.85, 1.85, Math.sin(a) * 3.85);
    pavilionGroup.add(pillar);
  }

  const pavRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.22, 8, 24), asgardGoldMat);
  pavRing.rotation.x = Math.PI / 2;
  pavRing.position.y = 3.25;
  pavilionGroup.add(pavRing);

  const pavDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.9, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    asgardGoldMat
  );
  pavDome.position.y = 3.25;
  pavilionGroup.add(pavDome);

  const asgardApexCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), asgardCrystalMat);
  asgardApexCrystal.position.set(0, 7.85, 0);
  pavilionGroup.add(asgardApexCrystal);
  floatingGroup.add(pavilionGroup);

  // 4 Pilar keemasan tinggi di sudut luar rumah + mahkota kristal biru langit
  [
    [-6.28, 0.24],
    [6.28, 0.24],
    [-6.28, -9.74],
    [6.28, -9.74],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 8.2, 8), asgardGoldMat);
    col.position.set(cx, 4.1, cz);
    floatingGroup.add(col);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), asgardCrystalMat);
    orb.position.set(cx, 8.85, cz);
    floatingGroup.add(orb);
  });

  // 6. Portal Ujung Jalur Orbit (`ujung-jalan-portal`) di tepi belakang dek observasi (dipakai bersama 3 sub-model)
  const orbitGateGroup = new THREE.Group();
  orbitGateGroup.position.set(0, 0, -14.25);

  const gateFrameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.5,
    fog: false,
  });
  const gateGlowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.82,
    roughness: 0.2,
    fog: false,
  });

  [-2.3, 2.3].forEach((gx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.6, 0.46), gateFrameMat.clone());
    pillar.position.set(gx, 1.8, 0);
    orbitGateGroup.add(pillar);
  });
  const gateTop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.4, 0.54), gateFrameMat.clone());
  gateTop.position.set(0, 3.65, 0);
  orbitGateGroup.add(gateTop);

  const gateCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(4.1, 3.25),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x10b981,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  gateCurtain.position.set(0, 1.72, 0);
  orbitGateGroup.add(gateCurtain);

  const orbitBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), gateGlowMat);
  orbitBeacon.position.set(0, 4.32, 0);
  orbitGateGroup.add(orbitBeacon);

  const orbitGateLabel = createThemeLabelSprite('🛸 Portal Ujung Jalur Orbit', '#34d399', 4.6, 0.92, false);
  orbitGateLabel.position.set(0, 5.35, 0.1);
  orbitGateGroup.add(orbitGateLabel);

  const orbitGatePortal = registerInteractive(orbitGateGroup, {
    id: 'ujung-jalan-portal',
    type: 'horizon',
    label: '🛸 Portal Ujung Jalur Orbit (Jelajah & Rumah Acak)',
    highlightColor: 0x34d399,
    isInterior: false,
  });
  orbitGatePortal.userData.labelSprite = orbitGateLabel;
  orbitGatePortal.userData.labelAccent = '#34d399';
  orbitGatePortal.userData.defaultLabel = '🛸 Portal Ujung Jalur Orbit';
  orbitGatePortal.userData.labelPrefix = '🛸 ';
  group.add(orbitGatePortal);
  interactiveObjects.push(orbitGatePortal);

  // 7. Pad Transit Orbit di sisi kanan dek 360° (distribusi portal samping agar tidak menumpuk di depan)
  const transitPadGroup = new THREE.Group();
  transitPadGroup.position.set(8.8, 0, -4.6);
  transitPadGroup.rotation.y = -Math.PI / 2;

  const transitBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.38, 1.56, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })
  );
  transitBase.position.y = 0.1;
  transitPadGroup.add(transitBase);

  const transitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.16, 0.075, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x6366f1,
      emissiveIntensity: 0.88,
      roughness: 0.2,
      fog: false,
    })
  );
  transitRing.rotation.x = Math.PI / 2;
  transitRing.position.y = 0.22;
  transitPadGroup.add(transitRing);

  const transitTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 2.25, 14, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  transitTube.position.y = 1.32;
  transitPadGroup.add(transitTube);

  const transitCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: 0xc7d2fe,
      emissive: 0x818cf8,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      fog: false,
    })
  );
  transitCore.position.y = 1.55;
  transitPadGroup.add(transitCore);

  const transitLabel = createThemeLabelSprite('🧭 Pad Transit Orbit (Peta Nusantara)', '#818cf8', 4.4, 0.88, false);
  transitLabel.position.set(0, 3.1, 0);
  transitPadGroup.add(transitLabel);

  const transitPadPortal = registerInteractive(transitPadGroup, {
    id: 'orbit-transit-nusantara',
    type: 'facility-transit',
    label: '🧭 Pad Transit Orbit (Buka Peta Nusantara)',
    highlightColor: 0x818cf8,
    isInterior: false,
  });
  transitPadPortal.userData.transitTarget = 'nusantara';
  group.add(transitPadPortal);
  interactiveObjects.push(transitPadPortal);

  let activeSpaceModel = 'kubah-bulan';

  function setHouseModel(rawModel = 'kubah-bulan') {
    const clean = String(rawModel || 'kubah-bulan').trim().toLowerCase();
    activeSpaceModel =
      clean === 'planet-alien' || clean === 'dataran-terbang' ? clean : 'kubah-bulan';
    lunarGroup.visible = activeSpaceModel === 'kubah-bulan';
    alienGroup.visible = activeSpaceModel === 'planet-alien';
    floatingGroup.visible = activeSpaceModel === 'dataran-terbang';
  }

  return {
    group,
    portals: {},
    setHouseModel,
    update(elapsedTime) {
      if (lunarGroup.visible) {
        earthSphere.rotation.y = elapsedTime * 0.04;
        farPlanet.rotation.y = elapsedTime * 0.06;
        dishPivot.rotation.y = Math.sin(elapsedTime * 0.45) * 0.5;
        domeBeacon.rotation.y = elapsedTime * 1.3;
        for (const wing of solarArrayPivots) {
          wing.rotation.x = 0.22 + Math.sin(elapsedTime * 0.35) * 0.06;
        }
      } else if (alienGroup.visible) {
        alienGiantBody.rotation.y = elapsedTime * 0.04;
        alienSpire.rotation.y = elapsedTime * 0.85;
        alienSpire.position.y = 5.75 + Math.sin(elapsedTime * 1.7) * 0.16;
        alienHaloRing.rotation.z = -elapsedTime * 0.7;
      } else if (floatingGroup.visible) {
        asgardApexCrystal.rotation.y = elapsedTime * 0.95;
        asgardApexCrystal.position.y = 7.85 + Math.sin(elapsedTime * 1.8) * 0.16;
        for (const fb of floatingBoulders) {
          fb.position.y =
            fb.userData.baseY + Math.sin(elapsedTime * 0.82 + fb.userData.phase) * 0.42;
        }
      }
      orbitBeacon.rotation.y = elapsedTime * 1.6;
      orbitBeacon.position.y = 4.32 + Math.sin(elapsedTime * 2.2) * 0.1;
      transitCore.rotation.y = -elapsedTime * 1.5;
      transitCore.position.y = 1.55 + Math.sin(elapsedTime * 2.3) * 0.1;
    },
    dispose() {
      starGeo.dispose();
      starMat.dispose();
      orbitGateLabel.material?.map?.dispose();
      transitLabel.material?.map?.dispose();
    },
  };
}

/**
 * Membangun seluruh 5 grup lingkungan tema khusus sekali saja (lazy visibility switch),
 * sehingga pergantian tema real-time berjalan instan tanpa alokasi geometri ulang.
 */
export function buildThemeEnvironments(
  scene,
  walkableObjects,
  interactiveObjects,
  registerInteractive
) {
  const envs = {
    'balon-angkasa': buildBalonAngkasaEnvironment(
      walkableObjects,
      interactiveObjects,
      registerInteractive
    ),
    'perahu-laut': buildPerahuLautEnvironment(
      walkableObjects,
      interactiveObjects,
      registerInteractive
    ),
    'gua-basement': buildGuaBasementEnvironment(
      walkableObjects,
      interactiveObjects,
      registerInteractive
    ),
    'bawah-air': buildBawahAirEnvironment(
      walkableObjects,
      interactiveObjects,
      registerInteractive
    ),
    'luar-angkasa': buildLuarAngkasaEnvironment(
      walkableObjects,
      interactiveObjects,
      registerInteractive
    ),
  };

  Object.values(envs).forEach((entry) => {
    scene.add(entry.group);
  });

  const roomDoors = {
    ...(envs['gua-basement'].roomDoors || {}),
  };

  const themePortals = {
    ...(envs['perahu-laut'].portals || {}),
    ...(envs['gua-basement'].portals || {}),
    ...(envs['bawah-air'].portals || {}),
  };

  let activeId = DEFAULT_THEME_ID;

  function setActiveTheme(themeId, houseModel = '') {
    activeId = normalizeThemeId(themeId);
    for (const [id, entry] of Object.entries(envs)) {
      entry.group.visible = id === activeId;
    }
    if (envs[activeId]?.setHouseModel) {
      envs[activeId].setHouseModel(houseModel);
    }
  }

  function hideAll() {
    for (const entry of Object.values(envs)) {
      entry.group.visible = false;
    }
  }

  function applyTimePhase(phase = 'siang') {
    const active = envs[activeId];
    active?.applyTimePhase?.(phase);
  }

  function update(elapsedTime, delta, options = {}) {
    const active = envs[activeId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta, options);
    }
  }

  function dispose() {
    Object.values(envs).forEach((entry) => entry.dispose?.());
  }

  return {
    setActiveTheme,
    applyTimePhase,
    hideAll,
    update,
    dispose,
    roomDoors,
    themePortals,
  };
}
