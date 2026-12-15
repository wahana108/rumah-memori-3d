/**
 * Sistem Tema Lingkungan Modular Ringan untuk Rumah Memori 3D (Fase v1.3).
 *
 * Seluruh 5 tema dibangun murni dari geometri dasar Three.js + tekstur kanvas
 * prosedural (Zero-Upload, tanpa file .glb berat, tanpa shadow map) agar FPS
 * tetap ringan dan stabil di perangkat mobile maupun PC.
 *
 * Daftar tema:
 * 1. `standar`       — Rumah halaman & jalan (default)
 * 2. `balon-angkasa` — Platform melayang dengan balon udara besar & lantai awan
 * 3. `perahu-laut`   — Rumah kabin di atas dek perahu di tengah lautan tenang
 * 4. `gua-basement`  — Ruang batu/gua hangat dengan penerangan lentera redup
 * 5. `bawah-air`     — Kubah/tabung kaca bawah air dengan gelembung, rumput laut & ikan
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';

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
      { id: 'balon-dek-kiri', position: [-7.8, 0.02, 6.2], areaLabel: 'tepi kiri dek melayang menghadap awan', mountStyle: 'ground' },
      { id: 'balon-dek-kanan', position: [8.2, 0.02, 1.8], areaLabel: 'tepi kanan dek balon dekat pagar kayu', mountStyle: 'ground' },
      { id: 'balon-ruang-dalam', position: [-4.2, 0.06, -3.4], areaLabel: 'sudut kiri dalam ruang kabin balon', mountStyle: 'ground' },
      { id: 'balon-loteng', position: [3.5, 4.2, -6.2], areaLabel: 'sudut kanan loteng Lantai 2', mountStyle: 'ground' },
      { id: 'balon-udara-melayang', position: [-10.4, 4.2, 7.2], areaLabel: 'melayang di luar tepi kiri dek bersama balon mini', mountStyle: 'balloon' },
      { id: 'balon-tebing-awan', position: [12.6, 2.2, 8.8], areaLabel: 'melayang di pinggir horizon kanan dek balon', mountStyle: 'cliff' },
    ],
  },
  {
    id: 'perahu-laut',
    label: 'Rumah Perahu Laut',
    shortLabel: 'Perahu Laut',
    emoji: '⛵',
    description: 'Rumah kabin di atas dek perahu kayu dengan hamparan laut tenang dan horison terbuka.',
    demoName: 'Rumah Demo Perahu Laut',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    accentHex: '#06b6d4',
    useCustomSky: true,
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
      { id: 'perahu-haluan', position: [0.0, 0.04, 11.2], areaLabel: 'ujung haluan dek perahu menghadap laut', mountStyle: 'ground' },
      { id: 'perahu-sisi-kiri', position: [-7.4, 0.04, 1.8], areaLabel: 'tepi kiri dek dekat titik selam', mountStyle: 'ground' },
      { id: 'perahu-sisi-tiang', position: [7.6, 0.04, -7.2], areaLabel: 'dekat pangkal tiang layar di sisi kanan belakang', mountStyle: 'ground' },
      { id: 'perahu-dalam-kabin', position: [-4.1, 0.06, -3.5], areaLabel: 'sudut kiri dalam ruang kabin perahu', mountStyle: 'ground' },
      { id: 'perahu-sampan-kanan', position: [14.4, -0.44, 4.6], areaLabel: 'mengapung di laut kanan dek di atas perahu kayu mini', mountStyle: 'boat' },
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
      { id: 'gua-dekat-tangga', position: [2.8, 0.02, 8.6], areaLabel: 'sudut kanan dekat pangkal tangga batu', mountStyle: 'ground' },
      { id: 'gua-tengah-kiri', position: [-3.1, 0.02, 0.9], areaLabel: 'pinggir kiri tengah lorong di bawah lentera', mountStyle: 'ground' },
      { id: 'gua-dalam-kanan', position: [3.0, 0.02, -6.8], areaLabel: 'sisi kanan bagian dalam lorong gua', mountStyle: 'ground' },
      { id: 'gua-depan-portal', position: [-2.4, 0.02, -9.2], areaLabel: 'sudut kiri dekat gerbang ujung lorong', mountStyle: 'ground' },
      { id: 'gua-langkan-tebing', position: [0.0, 2.25, -10.5], areaLabel: 'di langkan tebing batu atas dekat portal ujung lorong', mountStyle: 'cliff' },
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
      { id: 'air-dek-kiri', position: [-7.4, 0.02, 6.2], areaLabel: 'sisi kiri dek observasi dekat dinding kaca kubah', mountStyle: 'ground' },
      { id: 'air-dek-kanan', position: [7.6, 0.02, 2.0], areaLabel: 'tepi kanan dek stasiun bawah air', mountStyle: 'ground' },
      { id: 'air-ruang-dalam', position: [-4.2, 0.06, -3.5], areaLabel: 'sudut kiri dalam ruangan kubah bawah air', mountStyle: 'ground' },
      { id: 'air-loteng', position: [3.4, 4.2, -6.0], areaLabel: 'sudut kanan loteng Lantai 2', mountStyle: 'ground' },
      { id: 'air-karang-tebing', position: [0.0, 2.1, 10.6], areaLabel: 'di puncak tonjolan karang dekat kaca depan kubah', mountStyle: 'cliff' },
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

/**
 * Mengembalikan daftar titik jangkar 3D (`treasureAnchors`) standar untuk tema rumah tertentu.
 */
export function getThemeTreasureAnchors(themeId) {
  const cfg = getThemeConfig(themeId);
  return Array.isArray(cfg?.treasureAnchors) ? cfg.treasureAnchors : [];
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
  [-0.84, 0.84].forEach((fx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.52, 0.3), frameMat.clone());
    jamb.position.set(fx, 1.26, 0);
    group.add(jamb);
  });
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.34), frameMat.clone());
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

  // Simbol gembok merah-emas (tampil menonjol saat kamar privat tertutup/terkunci bagi pengunjung)
  const lockBadge = new THREE.Group();
  lockBadge.position.set(0.74, 1.32, 0.1);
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
  return registered;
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
 * 1. Lingkungan Tema `balon-angkasa`:
 * Platform melayang, balon udara raksasa di atas atap rumah, tali pengikat, & hamparan awan.
 */
function buildBalonAngkasaEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-balon-angkasa';
  group.visible = false;

  // Platform dek melayang (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xc28e5c });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 25.4), deckMat);
  deck.position.set(0, -0.25, 1.9);
  deck.userData.walkable = true;
  group.add(deck);
  walkableObjects.push(deck);

  // Bingkai & lantai tepian awan di sekeliling platform
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x7c4a2d });
  const underHull = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 7.6, 2.6, 8), rimMat);
  underHull.position.set(0, -1.75, 1.6);
  underHull.rotation.y = Math.PI / 8;
  group.add(underHull);

  // Pagar tali pengaman rendah di tepi platform (kiri, kanan, belakang)
  const postMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const sideRailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 24.4), postMat);
  sideRailLeft.position.set(-11.35, 0.35, 1.9);
  group.add(sideRailLeft);
  const sideRailRight = sideRailLeft.clone();
  sideRailRight.position.x = 11.35;
  group.add(sideRailRight);

  // Jalur dek masuk menuju pintu rumah (walkable)
  const deckPath = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 11.2),
    new THREE.MeshLambertMaterial({ color: 0xe2c799 })
  );
  deckPath.position.set(0, 0.0, 5.5);
  deckPath.userData.walkable = true;
  group.add(deckPath);
  walkableObjects.push(deckPath);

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

  return {
    group,
    update(elapsedTime) {
      balloonPivot.position.y = 18.8 + Math.sin(elapsedTime * 1.1) * 0.35;
      balloonPivot.rotation.z = Math.sin(elapsedTime * 0.7) * 0.025;
      burnerFlame.scale.y = 1.2 + Math.sin(elapsedTime * 8.0) * 0.22;

      airshipVisual.position.y = Math.sin(elapsedTime * 0.95) * 0.55;
      airshipProp.rotation.z = elapsedTime * 8.5;

      for (const c of floatingClouds) {
        c.position.y = c.userData.baseY + Math.sin(elapsedTime * 0.55 + c.userData.phase) * 0.4;
        c.position.x = c.userData.baseX + Math.cos(elapsedTime * 0.25 + c.userData.phase) * 0.8;
      }
    },
    dispose() {
      balloonTex.dispose();
      airshipLabel.material?.map?.dispose();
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

  // Cincin riak air tipis di sekeliling perahu
  const wakeRing = new THREE.Mesh(
    new THREE.RingGeometry(15.2, 16.4, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  wakeRing.rotation.x = -Math.PI / 2;
  wakeRing.position.set(0, -0.46, 2.0);
  wakeRing.scale.set(0.95, 1.28, 1);
  group.add(wakeRing);

  // Dek perahu kayu utama (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xb07d4f });
  const hullMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  const boatDeck = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.52, 25.0), deckMat);
  boatDeck.position.set(0, -0.26, 2.0);
  boatDeck.userData.walkable = true;
  group.add(boatDeck);
  walkableObjects.push(boatDeck);

  // Jalur papan tengah menuju pintu kabin (walkable)
  const centerPlank = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 11.2),
    new THREE.MeshLambertMaterial({ color: 0xd4a373 })
  );
  centerPlank.position.set(0, 0.01, 5.5);
  centerPlank.userData.walkable = true;
  group.add(centerPlank);
  walkableObjects.push(centerPlank);

  // Sisi lambung kiri & kanan + garis putih nautikal
  [-11.45, 11.45].forEach((hx) => {
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 25.4), hullMat);
    gunwale.position.set(hx, 0.12, 2.0);
    group.add(gunwale);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 25.45), trimMat);
    stripe.position.set(hx, 0.45, 2.0);
    group.add(stripe);
  });

  // Haluan runcing di bagian depan (z > 14.5) & buritan di belakang (z < -10.5)
  const bow = new THREE.Mesh(new THREE.ConeGeometry(11.6, 8.5, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.36, 1.0, 0.14);
  bow.position.set(0, -0.1, 18.6);
  group.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.5, 1.8), hullMat);
  stern.position.set(0, 0.15, -11.2);
  group.add(stern);

  // Tiang layar & layar segitiga ringan di sisi kanan belakang kabin
  const mastGroup = new THREE.Group();
  mastGroup.position.set(7.8, 0, -9.8);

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
  tenderBoat.position.set(3.4, -0.35, 0.4);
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

  // Kapal Selam mengapung di sisi kiri perahu -> langsung masuk `spot-kapal-selam`
  const subSideGroup = new THREE.Group();
  subSideGroup.position.set(-14.6, -0.38, -2.2);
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

  return {
    group,
    portals: { 'menyelam-portal': menyelamPortal },
    update(elapsedTime) {
      const wave = Math.sin(elapsedTime * 1.45);
      seaPlane.position.y = -0.52 + wave * 0.06;
      wakeRing.position.y = -0.45 + wave * 0.05;
      const wakeScale = 1 + Math.sin(elapsedTime * 1.6) * 0.03;
      wakeRing.scale.set(0.95 * wakeScale, 1.28 * wakeScale, 1);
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
    },
    dispose() {
      diveLabel.material?.map?.dispose();
      dockAccessLabel.material?.map?.dispose();
      subSideLabel.material?.map?.dispose();
    },
  };
}

/**
 * 3. Lingkungan Tema `gua-basement` (Revisi v1.4 — Lorong Gua Berpintu):
 * Tidak menampilkan rumah utuh di dalam gua, melainkan lorong batu bawah tanah hangat
 * dengan 4 pintu kamar (kiri/kanan, Publik vs Privat), tangga naik keluar ke atas,
 * serta portal ujung lorong menuju basement lain / acak.
 */
function buildGuaBasementEnvironment(walkableObjects, interactiveObjects, registerInteractive) {
  const group = new THREE.Group();
  group.name = 'theme-env-gua-basement';
  group.visible = false;

  // Lantai batu lorong memanjang dari z = +14.5 sampai z = -12.5 (walkable)
  const stoneFloorMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const corridorFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.4, 27.6), stoneFloorMat);
  corridorFloor.position.set(0, -0.22, 1.2);
  corridorFloor.userData.walkable = true;
  group.add(corridorFloor);
  walkableObjects.push(corridorFloor);

  // Karpet / jalur batu rata di tengah lorong (walkable)
  const runnerMat = new THREE.MeshLambertMaterial({ color: 0x6b4f3a });
  const corridorRunner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 24.4), runnerMat);
  corridorRunner.position.set(0, 0.01, 1.4);
  corridorRunner.userData.walkable = true;
  group.add(corridorRunner);
  walkableObjects.push(corridorRunner);

  // Dasar gelap di sekitar lorong
  const outerCaveFloor = new THREE.Mesh(
    new THREE.CircleGeometry(56, 20),
    new THREE.MeshLambertMaterial({ color: 0x1c1917 })
  );
  outerCaveFloor.rotation.x = -Math.PI / 2;
  outerCaveFloor.position.set(0, -0.28, 1.2);
  group.add(outerCaveFloor);

  // Kubah gua luar besar (aman untuk Mode Atas tanpa clipping)
  const cavernDome = new THREE.Mesh(
    new THREE.SphereGeometry(48, 16, 12),
    new THREE.MeshLambertMaterial({ color: 0x292524, side: THREE.BackSide })
  );
  cavernDome.position.set(0, -2, 2);
  cavernDome.scale.set(1.05, 0.68, 1.05);
  group.add(cavernDome);

  // Dinding batu kiri & kanan lorong (x = ±5.05) + dinding belakang & depan
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x35312e });

  [-5.15, 5.15].forEach((wx) => {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 27.4), wallMat);
    sideWall.position.set(wx, 2.55, 1.2);
    group.add(sideWall);
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.4, 0.9), darkRockMat);
  backWall.position.set(0, 2.65, -12.3);
  group.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.2, 0.9), darkRockMat);
  frontWall.position.set(0, 2.55, 14.8);
  group.add(frontWall);

  // Busur rusuk terowongan batu sepanjang lorong (memberi kesan koridor bawah tanah dramatis)
  const archMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
  [-9.5, -5.8, -0.2, 2.0, 7.6, 11.4].forEach((az) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.42, 6, 14, Math.PI), archMat);
    arch.position.set(0, 2.4, az);
    arch.scale.set(1.0, 0.68, 1.0);
    group.add(arch);

    // Pilar penopang rusuk di kiri & kanan
    [-4.65, 4.65].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.8, 0.65), archMat);
      col.position.set(px, 2.4, az);
      group.add(col);
    });
  });

  // Bongkahan batu & stalaktit ringan di atas & sekitar lorong
  [
    [-8.5, 17, -6, 1.2, 4.8],
    [9.2, 16.5, -4, 1.3, 5.0],
    [-7.5, 17.5, 6, 1.1, 4.2],
    [8.0, 17.2, 8, 1.2, 4.4],
  ].forEach(([sx, sy, sz, sr, sh]) => {
    const stal = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), darkRockMat);
    stal.rotation.x = Math.PI;
    stal.position.set(sx, sy, sz);
    group.add(stal);
  });

  // Lentera dinding hangat di sepanjang lorong + 3 PointLight hangat
  const lanternOrbs = [];
  const sconceMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
  const lanternCoords = [
    [-4.5, 8.2],
    [4.5, 8.2],
    [-4.5, 0.8],
    [4.5, 0.8],
    [-4.5, -6.8],
    [4.5, -6.8],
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
    orb.position.set(lx > 0 ? lx - 0.16 : lx + 0.16, 2.68, lz);
    orb.userData.phase = idx * 1.05;
    group.add(orb);
    lanternOrbs.push(orb);
  });

  const lightFront = new THREE.PointLight(0xfbbf24, 1.45, 22);
  lightFront.position.set(0, 3.9, 8.5);
  group.add(lightFront);

  const lightMid = new THREE.PointLight(0xfb923c, 1.5, 22);
  lightMid.position.set(0, 3.9, 0.8);
  group.add(lightMid);

  const lightBack = new THREE.PointLight(0xfbbf24, 1.45, 22);
  lightBack.position.set(0, 3.9, -7.2);
  group.add(lightBack);

  // 4 Pintu Kamar Interaktif di sisi kiri & kanan lorong (Publik vs Privat)
  const roomDoors = {};
  const doorSpecs = [
    {
      roomId: 'basement-kiri-1',
      baseLabel: 'Arsip Publik 1',
      x: -4.62,
      z: 4.6,
      rotationY: Math.PI / 2,
      doorColor: 0x0f766e,
    },
    {
      roomId: 'basement-kanan-1',
      baseLabel: 'Brankas Privat 1',
      x: 4.62,
      z: 4.6,
      rotationY: -Math.PI / 2,
      doorColor: 0x7c2d12,
    },
    {
      roomId: 'basement-kiri-2',
      baseLabel: 'Catatan Publik 2',
      x: -4.62,
      z: -3.0,
      rotationY: Math.PI / 2,
      doorColor: 0x1d4ed8,
    },
    {
      roomId: 'basement-kanan-2',
      baseLabel: 'Brankas Privat 2',
      x: 4.62,
      z: -3.0,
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
    group.add(door);
    interactiveObjects.push(door);
    roomDoors[spec.roomId] = door;
  });

  // PORTAL KELUAR #1: Tangga Batu Naik ke Atas / Rumah Asal (Standar)
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(-2.45, 0, 9.6);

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

  // PORTAL KELUAR #2: Gerbang Ujung Lorong menuju Basement Lain / Acak
  const nextTunnelGroup = new THREE.Group();
  nextTunnelGroup.position.set(0, 0, -11.4);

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
    },
    dispose() {
      stairsLabel.material?.map?.dispose();
      nextTunnelLabel.material?.map?.dispose();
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

  // Platform dek observasi bawah air (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const stationFloor = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.42, 25.0), deckMat);
  stationFloor.position.set(0, -0.23, 2.0);
  stationFloor.userData.walkable = true;
  group.add(stationFloor);
  walkableObjects.push(stationFloor);

  // Jalur kaca/baja bercahaya cyan menuju rumah (walkable)
  const aquaPath = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.05, 10.8),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.28,
      roughness: 0.4,
    })
  );
  aquaPath.position.set(0, 0.01, 5.2);
  aquaPath.userData.walkable = true;
  group.add(aquaPath);
  walkableObjects.push(aquaPath);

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

  return {
    group,
    portals: { 'lunas-kapal-portal': lunasKapalPortal },
    update(elapsedTime, delta) {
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
    },
    dispose() {
      bubbleGeo.dispose();
      bubbleMat.dispose();
      shipLabel.material?.map?.dispose();
    },
  };
}

/**
 * Membangun seluruh 4 grup lingkungan tema khusus sekali saja (lazy visibility switch),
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

  function setActiveTheme(themeId) {
    activeId = normalizeThemeId(themeId);
    for (const [id, entry] of Object.entries(envs)) {
      entry.group.visible = id === activeId;
    }
  }

  function hideAll() {
    for (const entry of Object.values(envs)) {
      entry.group.visible = false;
    }
  }

  function update(elapsedTime, delta) {
    const active = envs[activeId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta);
    }
  }

  function dispose() {
    Object.values(envs).forEach((entry) => entry.dispose?.());
  }

  return {
    setActiveTheme,
    hideAll,
    update,
    dispose,
    roomDoors,
    themePortals,
  };
}
