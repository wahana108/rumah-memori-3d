/**
 * Setup Dunia 3D Dasar untuk Rumah Memori 3D (MVP v1.0 Low-Poly).
 *
 * Komponen spasial:
 * - Jalan depan & Pintu Gerbang ("Gerbang Portal Eksternal")
 * - Halaman depan berumput + jalur setapak + dekorasi low-poly ringan
 * - 1 Bangunan Rumah sederhana dengan bukaan pintu lebar
 * - 3 Objek Penyimpanan Interaktif:
 *     1. rak-utama   (Rak Buku di dalam ruangan)
 *     2. meja-kerja  (Meja Belajar di dalam ruangan)
 *     3. papan-taman (Papan Informasi di halaman depan)
 *
 * Pencahayaan ringan tanpa shadow map berat agar FPS tetap stabil di HP & PC.
 */

import * as THREE from 'three';
import { getTerritoryConfig } from '../config/territories.js';
import { ROOM_DEFINITIONS, normalizeRoomPrivacy } from '../config/rooms.js';
import {
  DEFAULT_THEME_ID,
  applyRoomDoorThemeStyle,
  buildThemeEnvironments,
  createBalloonStripeTexture,
  createInteractiveRoomDoor,
  getThemeConfig,
  isInlandStandardHouseModel,
  updateRoomDoorVisual,
} from './themes.js';
import { createTreasurePropManager } from './treasure-props.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import { drawFittedSignText } from './sign-text.js';
import {
  DEFAULT_WALL_PATTERN,
  createWallPatternTexture,
  normalizeWallPattern,
} from './wall-textures.js';
import {
  DEFAULT_HORIZON_THEME,
  createHorizonRing,
  normalizeHorizonTheme,
} from './horizon-ring.js';
import { createElementHorizonPortals } from './element-horizon.js';
import { createNorthMegastructure } from './north-megastructure.js';
import { createSceneWeatherEffect } from './weather-system.js';
import { isAmbientFlagEnabled } from './ambient/config.js';
import { createWorldAmbient } from './ambient/world-ambient.js';
import { createThemeWorldFill } from './ambient/theme-fill.js';
import { createIslandNavPortals } from './island-portals.js';
import {
  DEFAULT_STANDARD_HOUSE_MODEL,
  getHouseModelConfig,
  resolveHouseModel,
} from '../config/house-models.js';
import { DEFAULT_FENCE_COLOR, isValidHexColor } from './identity.js';
import {
  HORIZON_GLOW_POSITIONS,
  SUN_COMPASS_POSITIONS,
  TIME_CYCLE_PRESETS,
  createStaticStarField,
  createTriStopSkyTexture,
  isThemeTimeCycleEligible,
  normalizeTimePhase,
} from './time-cycle.js';

export const HOUSE_ROOFTOP_PROFILES = Object.freeze({
  'tropis-modern': Object.freeze({
    id: 'tropis-modern',
    title: 'Rooftop Terrace Minimalis',
    emoji: '🏡',
    surfaceY: 9.56,
    eyeHeight: 11.21,
    spawnPosition: new THREE.Vector3(1.8, 11.21, -2.1),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -1.82, maxX: 6.02, minZ: -8.78, maxZ: -0.15 }),
    colliders: Object.freeze([
      Object.freeze({ minX: 4.1, maxX: 5.6, minZ: -1.98, maxZ: -0.52 }),
      Object.freeze({ minX: 4.65, maxX: 6.1, minZ: -6.7, maxZ: -4.1 }),
    ]),
  }),
  'studio-bengkel': Object.freeze({
    id: 'studio-bengkel',
    title: 'Menara & Parapet Kastil',
    emoji: '🏰',
    surfaceY: 11.18,
    eyeHeight: 12.83,
    spawnPosition: new THREE.Vector3(-0.35, 12.83, -3.55),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -2.62, maxX: 2.62, minZ: -6.88, maxZ: -2.62 }),
    colliders: Object.freeze([
      Object.freeze({ minX: 1.25, maxX: 2.65, minZ: -3.65, maxZ: -2.25 }),
    ]),
  }),
  'pendopo-nusantara': Object.freeze({
    id: 'pendopo-nusantara',
    title: 'Anjungan Pandang Keraton',
    emoji: '🏛️',
    surfaceY: 9.05,
    eyeHeight: 10.7,
    spawnPosition: new THREE.Vector3(-0.3, 10.7, -12.15),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -4.05, maxX: 4.05, minZ: -13.68, maxZ: -10.98 }),
    colliders: Object.freeze([
      Object.freeze({ minX: 2.38, maxX: 3.82, minZ: -12.05, maxZ: -10.65 }),
      Object.freeze({ minX: -4.15, maxX: -2.85, minZ: -13.25, maxZ: -11.35 }),
    ]),
  }),
  'sawah-kebun': Object.freeze({
    id: 'sawah-kebun',
    title: 'Balkon / Menara Pandang Bambu',
    emoji: '🌾',
    surfaceY: 9.45,
    eyeHeight: 11.1,
    spawnPosition: new THREE.Vector3(-0.35, 11.1, -12.55),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -3.32, maxX: 3.32, minZ: -13.9, maxZ: -11.48 }),
    colliders: Object.freeze([
      Object.freeze({ minX: 1.75, maxX: 3.15, minZ: -12.45, maxZ: -11.05 }),
    ]),
  }),
  'kabin-pegunungan': Object.freeze({
    id: 'kabin-pegunungan',
    title: 'Dek Pandang Puncak Pinus',
    emoji: '🏔️',
    surfaceY: 9.25,
    eyeHeight: 10.9,
    spawnPosition: new THREE.Vector3(-0.35, 10.9, -12.35),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -3.22, maxX: 3.22, minZ: -13.65, maxZ: -11.2 }),
    colliders: Object.freeze([
      Object.freeze({ minX: 1.65, maxX: 3.05, minZ: -12.25, maxZ: -10.85 }),
    ]),
  }),
  'kota-teknologi': Object.freeze({
    id: 'kota-teknologi',
    title: 'Anjungan Observasi Kubah (Sky Ring Deck)',
    emoji: '🛸',
    surfaceY: 12.65,
    eyeHeight: 14.3,
    spawnPosition: new THREE.Vector3(0, 14.3, -10.85),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -6.78, maxX: 6.78, minZ: -11.53, maxZ: 2.03 }),
    walkCenter: Object.freeze({ x: 0, z: -4.75 }),
    walkRadius: 6.75,
    circleColliders: Object.freeze([Object.freeze({ x: 0, z: -4.75, radius: 5.25 })]),
    colliders: Object.freeze([]),
  }),
  'oasis-gurun': Object.freeze({
    id: 'oasis-gurun',
    title: 'Dek Pengamat Bio-Dome Mars',
    emoji: '🏜️',
    surfaceY: 12.45,
    eyeHeight: 14.1,
    spawnPosition: new THREE.Vector3(0, 14.1, -10.85),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -6.82, maxX: 6.82, minZ: -11.57, maxZ: 2.07 }),
    walkCenter: Object.freeze({ x: 0, z: -4.75 }),
    walkRadius: 6.8,
    circleColliders: Object.freeze([Object.freeze({ x: 0, z: -4.75, radius: 5.32 })]),
    colliders: Object.freeze([]),
  }),
});

export function getHouseRooftopProfile(houseModel = DEFAULT_STANDARD_HOUSE_MODEL) {
  const clean = String(houseModel || DEFAULT_STANDARD_HOUSE_MODEL).trim().toLowerCase();
  return HOUSE_ROOFTOP_PROFILES[clean] || HOUSE_ROOFTOP_PROFILES[DEFAULT_STANDARD_HOUSE_MODEL];
}

// Profil Lantai 3 Bertekanan Khusus Tema Non-Daratan (`bawah-air` & `luar-angkasa` — Fase v2.9.2)
export const THEME_FLOOR3_PROFILES = Object.freeze({
  'bawah-air': Object.freeze({
    id: 'bawah-air',
    title: 'Kubah Observasi Bawah Laut 360°',
    shortTitle: 'Kubah Observasi 360°',
    emoji: '🫧',
    surfaceY: 8.4,
    eyeHeight: 10.05,
    spawnPosition: new THREE.Vector3(-0.35, 10.05, -3.55),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -4.25, maxX: 4.25, minZ: -9.0, maxZ: -0.5 }),
    walkCenter: Object.freeze({ x: 0, z: -4.75 }),
    walkRadius: 4.15,
    circleColliders: Object.freeze([
      Object.freeze({ x: 0, z: -8.35, radius: 1.05 }),
      Object.freeze({ x: 2.45, z: -2.55, radius: 0.95 }),
    ]),
    colliders: Object.freeze([]),
    isPressurizedIndoor: true,
  }),
  'luar-angkasa': Object.freeze({
    id: 'luar-angkasa',
    title: 'Kupola Observasi Antariksa 360°',
    shortTitle: 'Kupola Antariksa 360°',
    emoji: '🚀',
    surfaceY: 8.4,
    eyeHeight: 10.05,
    spawnPosition: new THREE.Vector3(-0.35, 10.05, -3.55),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -4.25, maxX: 4.25, minZ: -9.0, maxZ: -0.5 }),
    walkCenter: Object.freeze({ x: 0, z: -4.75 }),
    walkRadius: 4.15,
    circleColliders: Object.freeze([
      Object.freeze({ x: 0, z: -8.35, radius: 1.05 }),
      Object.freeze({ x: 2.45, z: -2.55, radius: 0.95 }),
    ]),
    colliders: Object.freeze([]),
    isPressurizedIndoor: true,
  }),
  'balon-angkasa': Object.freeze({
    id: 'balon-angkasa',
    title: 'Dek Pembakar & Observasi Balon 360°',
    shortTitle: 'Dek Pembakar 360°',
    emoji: '🎈',
    surfaceY: 8.3,
    eyeHeight: 9.95,
    spawnPosition: new THREE.Vector3(0, 9.95, -1.55),
    spawnYaw: 0,
    walkBounds: Object.freeze({ minX: -5.45, maxX: 5.45, minZ: -8.95, maxZ: -0.55 }),
    circleColliders: Object.freeze([Object.freeze({ x: 0, z: -4.75, radius: 1.95 })]),
    colliders: Object.freeze([
      Object.freeze({ minX: 2.75, maxX: 4.55, minZ: -2.65, maxZ: -0.88 }),
    ]),
    isPressurizedIndoor: false,
  }),
});

export function getThemeFloor3Profile(themeId = '') {
  const clean = String(themeId || '').trim().toLowerCase();
  return THEME_FLOOR3_PROFILES[clean] || null;
}

export const WORLD_CONFIG = Object.freeze({
  startPosition: new THREE.Vector3(0, 1.65, 12.6),
  startYaw: 0,
  startPitch: -0.05,
  eyeHeight: 1.65,
  floor2SurfaceY: 4.2,
  floor2EyeHeight: 5.85,
  floor2Position: new THREE.Vector3(0, 5.85, -2.2),
  floor2RooftopReturnPosition: new THREE.Vector3(2.05, 5.85, -2.15),
  floor1ReturnPosition: new THREE.Vector3(0, 1.65, -2.2),
  upperDeckSurfaceY: 8.1,
  upperDeckEyeHeight: 9.75,
  upperDeckPosition: new THREE.Vector3(1.85, 9.75, -1.75),
  shipFloor2ReturnPosition: new THREE.Vector3(1.65, 5.85, -1.75),
  dronePosition: new THREE.Vector3(0, 15.8, 19.5),
  droneYaw: 0,
  dronePitch: -0.66,
  houseInterior: {
    minX: -6.0,
    maxX: 6.0,
    minZ: -9.5,
    maxZ: 0.0,
    maxY: 8.2,
  },
  bounds: {
    minX: -17.8,
    maxX: 17.8,
    minZ: -20.4,
    maxZ: 14.4,
  },
  floor2Bounds: {
    minX: -5.0,
    maxX: 5.0,
    minZ: -8.6,
    maxZ: -0.9,
  },
  shipFloor2Bounds: {
    minX: -5.0,
    maxX: 5.0,
    minZ: -8.6,
    maxZ: 4.15,
  },
  shipUpperDeckBounds: {
    minX: -5.45,
    maxX: 5.45,
    minZ: -8.9,
    maxZ: 4.95,
  },
  basementBounds: {
    minX: -3.9,
    maxX: 3.9,
    minZ: -9.8,
    maxZ: 13.4,
  },
  droneBounds: {
    minX: -24,
    maxX: 24,
    minZ: -24,
    maxZ: 24,
  },
});

/**
 * Mengecek apakah posisi kamera saat ini berada di dalam ruangan rumah.
 * Digunakan untuk memastikan rak di dalam rumah hanya dapat diakses dari dalam.
 * @param {THREE.Camera} camera
 * @returns {boolean}
 */
export function isCameraInsideHouse(camera) {
  const { x, y, z } = camera.position;
  const b = WORLD_CONFIG.houseInterior;
  if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && y < b.maxY) {
    return true;
  }
  // Lorong & Ruang Kendali Kapal (Ship's Bridge) Lantai 2 pada `perahu-laut` (z: 0..5.6, y: 4.0..8.1)
  if (y >= 4.0 && y < b.maxY && x > -4.6 && x < 4.6 && z >= 0.0 && z <= 5.65) {
    return true;
  }
  return false;
}

/**
 * Membuat sprite label melayang dari Canvas 2D agar objek interaktif
 * mudah dikenali baik di PC maupun perangkat mobile.
 */
function createFloatingLabelTexture(text, accentColor = '#10b981') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Latar belakang pil semi-transparan
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const radius = 32;
  const x = 16;
  const y = 20;
  const w = canvas.width - 32;
  const h = canvas.height - 40;

  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  // Titik penanda interaktif
  ctx.beginPath();
  ctx.arc(62, canvas.height / 2, 11, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  // Teks label (auto-fit aman dengan padding kiri-kanan)
  drawFittedSignText(ctx, text, {
    x: canvas.width / 2 + 24,
    y: canvas.height / 2 + 1,
    maxWidth: canvas.width - 136,
    maxHeight: 72,
    baseFontSize: 32,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    color: '#f8fafc',
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createFloatingLabel(text, accentColor = '#10b981') {
  const texture = createFloatingLabelTexture(text, accentColor);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(2.1, 0.52, 1);
  return sprite;
}

/**
 * Membuat tekstur papan penanda 3D untuk Pintu Gerbang (auto-fit teks aman).
 */
function createSignTexture(title, subtitle, bgColor = '#0f172a', borderColor = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Padding aman minimal 10% di kiri dan kanan papan (80% lebar efektif)
  const safeTextWidth = Math.floor(canvas.width * 0.8);

  drawFittedSignText(ctx, title, {
    x: canvas.width / 2,
    y: subtitle ? 68 : canvas.height / 2,
    maxWidth: safeTextWidth,
    maxHeight: subtitle ? 86 : 136,
    baseFontSize: 44,
    minFontSize: 20,
    maxLines: 2,
    fontWeight: '800',
    color: '#f8fafc',
    lineHeightRatio: 1.12,
  });

  if (subtitle) {
    drawFittedSignText(ctx, subtitle, {
      x: canvas.width / 2,
      y: 142,
      maxWidth: safeTextWidth,
      maxHeight: 42,
      baseFontSize: 26,
      minFontSize: 15,
      maxLines: 1,
      fontWeight: '600',
      color: '#7dd3fc',
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat tekstur CanvasTexture untuk Papan Nama & Emblem Emoji besar di fasad rumah.
 * Sepenuhnya lokal (Zero-Upload, tanpa file gambar eksternal).
 */
function createHouseIdentityTexture(
  nama = 'Rumah Memori 3D',
  emblemEmoji = '🏡',
  caption = 'RUMAH MEMORI 3D'
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Latar belakang papan kayu/slate gelap kontras
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bingkai ganda hangat
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

  // Lingkaran latar Emblem Emoji di kiri
  const badgeX = 165;
  const badgeY = canvas.height / 2;
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 102, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  // Emblem Emoji besar
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '126px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(emblemEmoji || '🏡', badgeX, badgeY + 8);

  // Label kecil di atas judul (auto-fit aman dengan padding kanan >= 10%)
  const textX = 304;
  const maxTextWidth = canvas.width - textX - Math.floor(canvas.width * 0.08);
  drawFittedSignText(ctx, String(caption || 'RUMAH MEMORI 3D').toUpperCase(), {
    x: textX,
    y: 84,
    maxWidth: maxTextWidth,
    maxHeight: 40,
    baseFontSize: 26,
    minFontSize: 16,
    maxLines: 1,
    fontWeight: '700',
    align: 'left',
    color: '#fbbf24',
  });

  // Nama / Topik Rumah (auto-wrap maks. 2 baris & auto-shrink agar tidak pernah keluar kotak)
  const cleanName = String(nama || 'Rumah Memori 3D').trim() || 'Rumah Memori 3D';
  drawFittedSignText(ctx, cleanName, {
    x: textX,
    y: 192,
    maxWidth: maxTextWidth,
    maxHeight: 156,
    baseFontSize: 54,
    minFontSize: 24,
    maxLines: 2,
    fontWeight: '800',
    align: 'left',
    color: '#f8fafc',
    lineHeightRatio: 1.18,
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Mendaftarkan seluruh mesh anak dalam grup sebagai objek yang dapat diklik
 * sekaligus menyimpan data emissive awal untuk efek highlight saat hover.
 */
function registerInteractiveGroup(
  group,
  { id, type, label, highlightColor = 0x10b981, isInterior = false, ...extraMeta }
) {
  group.userData = {
    ...extraMeta,
    interactiveId: id,
    interactiveType: type,
    label,
    highlightColor,
    isInterior,
    highlightMeshes: [],
  };

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.interactiveGroup = group;
      if (child.material && 'emissive' in child.material) {
        child.userData.baseEmissive = child.material.emissive.clone();
        child.userData.baseEmissiveIntensity = child.material.emissiveIntensity ?? 0;
        group.userData.highlightMeshes.push(child);
      }
    } else if (child.isSprite) {
      child.userData.interactiveGroup = group;
    }
  });

  return group;
}

/**
 * Mengatur efek highlight (emissive halus) pada objek interaktif.
 */
export function setInteractiveHighlight(group, active) {
  if (!group?.userData?.highlightMeshes) return;
  const color = group.userData.highlightColor ?? 0x10b981;

  for (const mesh of group.userData.highlightMeshes) {
    if (active) {
      mesh.material.emissive.setHex(color);
      mesh.material.emissiveIntensity = 0.35;
    } else if (mesh.userData.baseEmissive) {
      mesh.material.emissive.copy(mesh.userData.baseEmissive);
      mesh.material.emissiveIntensity = mesh.userData.baseEmissiveIntensity ?? 0;
    }
  }
}

/**
 * Membuat pohon low-poly ringan sebagai dekorasi halaman.
 */
function createLowPolyTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.25 * scale, 1.4 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x7c4a2d })
  );
  trunk.position.y = 0.7 * scale;
  tree.add(trunk);

  const foliage1 = new THREE.Mesh(
    new THREE.ConeGeometry(1.1 * scale, 1.9 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x2f855a })
  );
  foliage1.position.y = 2.0 * scale;
  tree.add(foliage1);

  const foliage2 = new THREE.Mesh(
    new THREE.ConeGeometry(0.82 * scale, 1.5 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x38a169 })
  );
  foliage2.position.y = 2.95 * scale;
  tree.add(foliage2);

  return tree;
}

/**
 * Membuat semak low-poly di sekitar halaman/pagar.
 */
function createBush(x, z, radius = 0.5) {
  const bush = new THREE.Mesh(
    new THREE.IcosahedronGeometry(radius, 0),
    new THREE.MeshLambertMaterial({ color: 0x2f855a })
  );
  bush.position.set(x, radius * 0.65, z);
  bush.scale.set(1.2, 0.85, 1.1);
  return bush;
}

/**
 * Membangun Pintu Gerbang Portal Eksternal di bagian selatan halaman (z = 9.5).
 */
function buildPortalGate(floatingSprites) {
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 9.5);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // Dua pilar gerbang kiri & kanan (bukaan lebar 4.2m agar mudah dilewati)
  [-2.1, 2.1].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.4, 0.75), pillarMat.clone());
    base.position.set(px, 0.2, 0);
    gateGroup.add(base);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.8, 0.55), pillarMat.clone());
    pillar.position.set(px, 1.6, 0);
    gateGroup.add(pillar);

    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat.clone());
    lantern.position.set(px, 3.25, 0);
    gateGroup.add(lantern);
  });

  // Palang atas gerbang
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.35, 0.45), beamMat.clone());
  archBeam.position.set(0, 3.05, 0);
  gateGroup.add(archBeam);

  // Papan penanda jelas di kedua sisi gerbang
  const signTex = createSignTexture(
    'GERBANG PORTAL EKSTERNAL',
    'Klik untuk keluar ke MindMapper / Peta'
  );
  const signMatFront = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.4,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.12,
  });
  const signMatBack = signMatFront.clone();
  const signSideMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.95, 0.16), [
    signSideMat,
    signSideMat,
    signSideMat,
    signSideMat,
    signMatFront,
    signMatBack,
  ]);
  signBoard.position.set(0, 3.68, 0);
  gateGroup.add(signBoard);

  // Label melayang
  const label = createFloatingLabel('Gerbang Portal', '#38bdf8');
  label.position.set(0, 4.55, 0);
  label.userData.baseY = 4.55;
  label.userData.phase = 0;
  gateGroup.add(label);
  floatingSprites.push(label);

  const registered = registerInteractiveGroup(gateGroup, {
    id: 'gerbang-portal',
    type: 'gerbang',
    label: 'Gerbang Portal Eksternal',
    highlightColor: 0x38bdf8,
  });
  registered.userData.signMaterials = [signMatFront, signMatBack];
  return registered;
}

/**
 * Membangun Objek Interaktif #1: rak-utama (Rak Buku di dalam ruangan).
 */
function buildRakUtama(floatingSprites) {
  const group = new THREE.Group();
  group.position.set(-2.5, 0.05, -8.35);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.75 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.8 });

  // Rangka utama rak buku
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 0.12), backMat);
  backPanel.position.set(0, 1.25, -0.26);
  group.add(backPanel);

  [-1.1, 1.1].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.5, 0.64), woodMat.clone());
    side.position.set(sx, 1.25, 0);
    group.add(side);
  });

  // 5 ambalan rak
  const shelfHeights = [0.06, 0.66, 1.26, 1.86, 2.46];
  shelfHeights.forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 0.64), woodMat.clone());
    shelf.position.set(0, sy, 0);
    group.add(shelf);
  });

  // Deretan buku warna-warni sebagai jangkar memori visual
  const bookColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x14b8a6];
  [0.12, 0.72, 1.32, 1.92].forEach((baseY, rowIdx) => {
    for (let i = 0; i < 8; i += 1) {
      const bookHeight = 0.36 + ((i + rowIdx) % 3) * 0.06;
      const bookMat = new THREE.MeshStandardMaterial({
        color: bookColors[(i + rowIdx * 2) % bookColors.length],
        roughness: 0.55,
      });
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.18, bookHeight, 0.42), bookMat);
      book.position.set(-0.84 + i * 0.23, baseY + bookHeight / 2, 0.04);
      group.add(book);
    }
  });

  const label = createFloatingLabel('Rak Buku Utama', '#10b981');
  label.position.set(0, 3.0, 0.1);
  label.userData.baseY = 3.0;
  label.userData.phase = 1.4;
  group.add(label);
  floatingSprites.push(label);

  const registered = registerInteractiveGroup(group, {
    id: 'rak-utama',
    type: 'slot',
    label: 'Rak Buku Utama',
    highlightColor: 0x10b981,
    isInterior: true,
  });
  registered.userData.baseSlotKey = 'rak-utama';
  registered.userData.labelSprite = label;
  registered.userData.labelAccent = '#10b981';
  return registered;
}

/**
 * Membangun Objek Interaktif #2: meja-kerja (Meja Belajar di dalam ruangan).
 */
function buildMejaKerja(floatingSprites) {
  const group = new THREE.Group();
  group.position.set(3.2, 0.05, -5.6);
  group.rotation.y = -Math.PI * 0.38;

  const deskTopMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.65 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

  // Daun meja
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.05), deskTopMat);
  top.position.set(0, 0.85, 0);
  group.add(top);

  // 4 Kaki meja
  [
    [-0.92, -0.42],
    [0.92, -0.42],
    [-0.92, 0.42],
    [0.92, 0.42],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), legMat.clone());
    leg.position.set(lx, 0.41, lz);
    group.add(leg);
  });

  // Laptop / layar belajar
  const laptopBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.04, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
  );
  laptopBase.position.set(-0.2, 0.93, 0.05);
  group.add(laptopBase);

  const laptopScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.36, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  laptopScreen.position.set(-0.2, 1.11, -0.13);
  laptopScreen.rotation.x = -0.18;
  group.add(laptopScreen);

  // Lampu meja hangat
  const lampStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.12, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
  );
  lampStand.position.set(0.68, 1.12, -0.2);
  group.add(lampStand);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.24, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  lampShade.position.set(0.68, 1.38, -0.2);
  group.add(lampShade);

  // Tumpukan catatan/dokumen
  const stack = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.12, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
  );
  stack.position.set(0.35, 0.97, 0.2);
  stack.rotation.y = 0.2;
  group.add(stack);

  // Kursi sederhana di depan meja
  const chairSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.08, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  chairSeat.position.set(-0.1, 0.48, 0.82);
  group.add(chairSeat);

  const chairBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.52, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  chairBack.position.set(-0.1, 0.76, 1.07);
  group.add(chairBack);

  const label = createFloatingLabel('Meja Belajar', '#f59e0b');
  label.position.set(0, 2.05, 0);
  label.userData.baseY = 2.05;
  label.userData.phase = 2.8;
  group.add(label);
  floatingSprites.push(label);

  const registered = registerInteractiveGroup(group, {
    id: 'meja-kerja',
    type: 'slot',
    label: 'Meja Belajar',
    highlightColor: 0xf59e0b,
    isInterior: true,
  });
  registered.userData.baseSlotKey = 'meja-kerja';
  registered.userData.labelSprite = label;
  registered.userData.labelAccent = '#f59e0b';
  return registered;
}

/**
 * Membangun Objek Interaktif #3: papan-taman (Papan Informasi di halaman depan).
 */
function buildPapanTaman(floatingSprites) {
  const group = new THREE.Group();
  group.position.set(-3.3, 0, 5.2);
  group.rotation.y = 0.42;

  const postMat = new THREE.MeshStandardMaterial({ color: 0x784824, roughness: 0.8 });
  const boardMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });

  // Dua tiang penyangga
  [-0.78, 0.78].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.14), postMat.clone());
    post.position.set(px, 1.02, 0);
    group.add(post);
  });

  // Bingkai & papan kayu
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.12), postMat.clone());
  frame.position.set(0, 1.48, 0);
  group.add(frame);

  const cork = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.94, 0.15), boardMat);
  cork.position.set(0, 1.48, 0);
  group.add(cork);

  // Kertas catatan warna-warni di papan
  const notes = [
    { x: -0.42, y: 1.62, c: 0xfef08a },
    { x: 0.08, y: 1.58, c: 0xbae6fd },
    { x: 0.48, y: 1.44, c: 0xbbf7d0 },
    { x: -0.22, y: 1.24, c: 0xfecdd3 },
  ];
  notes.forEach((n) => {
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.04),
      new THREE.MeshStandardMaterial({ color: n.c, roughness: 0.6 })
    );
    paper.position.set(n.x, n.y, 0.085);
    group.add(paper);
  });

  // Atap mini pelindung papan
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 0.62), roofMat);
  roof.position.set(0, 2.14, 0);
  roof.rotation.x = 0.15;
  group.add(roof);

  const label = createFloatingLabel('Papan Taman', '#a855f7');
  label.position.set(0, 2.75, 0);
  label.userData.baseY = 2.75;
  label.userData.phase = 4.1;
  group.add(label);
  floatingSprites.push(label);

  const registered = registerInteractiveGroup(group, {
    id: 'papan-taman',
    type: 'slot',
    label: 'Papan Informasi Taman',
    highlightColor: 0xa855f7,
  });
  registered.userData.baseSlotKey = 'papan-taman';
  registered.userData.labelSprite = label;
  registered.userData.labelAccent = '#a855f7';
  return registered;
}

/**
 * Membangun bangunan rumah 2 lantai sederhana (Lantai 1 + Lantai 2 / Loteng)
 * lengkap dengan Panah Atas/Turun vertikal dan 2 pintu kamar Lantai 2 (Publik vs Privat).
 */
function buildHouse(walkableObjects, obstacleObjects, interactiveObjects, floatingSprites) {
  const house = new THREE.Group();

  // Lantai dalam rumah + teras depan (walkable)
  const floorMat = new THREE.MeshLambertMaterial({ color: 0xd6bfa2 });
  const houseFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.1, 10.2), floorMat);
  houseFloor.position.set(0, 0.0, -4.4);
  houseFloor.userData.walkable = true;
  house.add(houseFloor);
  walkableObjects.push(houseFloor);

  // Karpet ruang tamu (walkable dekoratif)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.02, 3.0),
    new THREE.MeshLambertMaterial({ color: 0x3b82f6 })
  );
  rug.position.set(0, 0.06, -4.6);
  rug.userData.walkable = true;
  house.add(rug);
  walkableObjects.push(rug);

  // Dinding luar/dalam warna krem hangat
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xf1e9da });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0x7c4a2d });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0xfbbf24,
    emissiveIntensity: 0,
    roughness: 0.28,
  });

  const addWall = (w, h, d, x, y, z, mat = wallMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    house.add(mesh);
    obstacleObjects.push(mesh);
    return mesh;
  };

  // Dinding depan (z = 0) dengan bukaan pintu lebar (x: -1.8 sampai +1.8, tinggi 3.1m)
  addWall(4.2, 4.0, 0.35, -3.9, 2.0, 0);
  addWall(4.2, 4.0, 0.35, 3.9, 2.0, 0);
  addWall(3.6, 0.9, 0.35, 0, 3.55, 0);

  // Kusen pintu depan
  addWall(0.18, 3.1, 0.42, -1.8, 1.55, 0, trimMat);
  addWall(0.18, 3.1, 0.42, 1.8, 1.55, 0, trimMat);
  addWall(3.8, 0.18, 0.42, 0, 3.1, 0, trimMat);

  // Lis / Bingkai Pintu Masuk Eksterior Tematik (Toggleable per Tema / Sub-Model — v2.2)
  const frontDoorThemeOverlays = {};
  const extBrassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.55 });
  const extCyanLedMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const extSpaceLedMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.88,
    roughness: 0.2,
  });
  const extSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.52 });
  const extAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const extTeakMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.68 });

  // 1) `perahu-laut`: Bingkai palka kayu kuningan di pintu masuk depan
  const shipExtDoor = new THREE.Group();
  [-1.88, 1.88].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.16, 0.18), extBrassMat);
    col.position.set(sx, 1.58, 0.2);
    shipExtDoor.add(col);
  });
  const shipExtArch = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.16, 0.2), extBrassMat);
  shipExtArch.position.set(0, 3.16, 0.2);
  shipExtDoor.add(shipExtArch);
  shipExtDoor.visible = false;
  house.add(shipExtDoor);
  frontDoorThemeOverlays['perahu-laut'] = shipExtDoor;

  // 2) `bawah-air`: Bingkai bulkhead cyan berpendar
  const aquaExtDoor = new THREE.Group();
  [-1.9, 1.9].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.2), extSteelMat);
    col.position.set(sx, 1.6, 0.2);
    aquaExtDoor.add(col);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.0, 0.24), extCyanLedMat);
    led.position.set(sx, 1.6, 0.22);
    aquaExtDoor.add(led);
  });
  const aquaTop = new THREE.Mesh(new THREE.BoxGeometry(4.04, 0.18, 0.22), extSteelMat);
  aquaTop.position.set(0, 3.18, 0.2);
  aquaExtDoor.add(aquaTop);
  aquaExtDoor.visible = false;
  house.add(aquaExtDoor);
  frontDoorThemeOverlays['bawah-air'] = aquaExtDoor;

  // 3) `balon-angkasa`: Bingkai lengkung kuningan dek udara
  const balloonExtDoor = new THREE.Group();
  const balloonExtArch = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.12, 8, 22, Math.PI), extBrassMat);
  balloonExtArch.position.set(0, 1.48, 0.22);
  balloonExtArch.scale.set(1.0, 0.9, 1.0);
  balloonExtDoor.add(balloonExtArch);
  balloonExtDoor.visible = false;
  house.add(balloonExtDoor);
  frontDoorThemeOverlays['balon-angkasa'] = balloonExtDoor;

  // 4) `luar-angkasa`: Bingkai airlock bercahaya adaptif (cyan / toska-alien / emas-asgardian)
  const spaceExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.24, 0.24), extSteelMat);
    strut.position.set(sx, 1.62, 0.2);
    spaceExtDoor.add(strut);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.04, 0.28), extSpaceLedMat);
    led.position.set(sx, 1.62, 0.22);
    spaceExtDoor.add(led);
  });
  const spaceTopLed = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.1, 0.26), extSpaceLedMat);
  spaceTopLed.position.set(0, 3.2, 0.22);
  spaceExtDoor.add(spaceTopLed);
  spaceExtDoor.visible = false;
  house.add(spaceExtDoor);
  frontDoorThemeOverlays['luar-angkasa'] = spaceExtDoor;

  // 5) `tropis-modern`: Bingkai pintu minimalis modern + daun pintu kayu hangat sedikit terbuka mengundang masuk (v2.7.2)
  const tropisExtDoor = new THREE.Group();
  const tropisDoorFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.35 });
  const tropisDoorWoodMat = new THREE.MeshStandardMaterial({ color: 0xb46936, roughness: 0.56 });
  const tropisDoorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  [-1.88, 1.88].forEach((sx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.16, 0.24), tropisDoorFrameMat);
    jamb.position.set(sx, 1.58, 0.14);
    tropisExtDoor.add(jamb);
  });
  const tropisLintel = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.16, 0.26), tropisDoorFrameMat);
  tropisLintel.position.set(0, 3.12, 0.15);
  tropisExtDoor.add(tropisLintel);
  // Garis cahaya hangat ambang pintu yang mengundang masuk
  const tropisSillGlow = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.04, 0.14), tropisDoorGlowMat);
  tropisSillGlow.position.set(0, 0.08, 0.18);
  tropisExtDoor.add(tropisSillGlow);
  // Dua daun pintu kayu modern terbuka elegan ke dalam sisi kiri & kanan (lorong tengah 100% lapang)
  [
    { x: -1.72, rotY: -1.18, handleX: 0.72 },
    { x: 1.72, rotY: 1.18, handleX: -0.72 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.06);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.94, 0.07), tropisDoorWoodMat);
    leafPanel.position.set(dir * 0.44, 1.47, 0);
    leafPivot.add(leafPanel);
    const leafGlassStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.15, 0.085), tropisDoorGlowMat);
    leafGlassStrip.position.set(dir * 0.62, 1.52, 0);
    leafPivot.add(leafGlassStrip);
    const leafHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.14), extBrassMat);
    leafHandle.position.set(handleX, 1.32, 0);
    leafPivot.add(leafHandle);
    tropisExtDoor.add(leafPivot);
  });
  tropisExtDoor.visible = false;
  house.add(tropisExtDoor);
  frontDoorThemeOverlays['tropis-modern'] = tropisExtDoor;

  // 6) `pendopo-nusantara`: Gerbang pintu gebyok kayu ukir emas Keraton + daun pintu terbuka mengundang (v2.7.2)
  const pendopoExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.16, 0.22), extTeakMat);
    jamb.position.set(sx, 1.58, 0.18);
    pendopoExtDoor.add(jamb);
    const goldInlay = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.86, 0.25), extBrassMat);
    goldInlay.position.set(sx, 1.58, 0.19);
    pendopoExtDoor.add(goldInlay);
  });
  const pendopoCrest = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.26, 0.24), extTeakMat);
  pendopoCrest.position.set(0, 3.16, 0.2);
  pendopoExtDoor.add(pendopoCrest);
  const pendopoTrim = new THREE.Mesh(new THREE.BoxGeometry(3.88, 0.08, 0.27), extBrassMat);
  pendopoTrim.position.set(0, 3.16, 0.21);
  pendopoExtDoor.add(pendopoTrim);
  // Dua daun pintu gebyok ukir emas terbuka elegan ke sisi kiri & kanan (tengah 100% lega)
  [
    { x: -1.72, rotY: -1.14, handleX: 0.7 },
    { x: 1.72, rotY: 1.14, handleX: -0.7 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.08);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.94, 0.08), extTeakMat);
    leafPanel.position.set(dir * 0.43, 1.47, 0);
    leafPivot.add(leafPanel);
    const goldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.24, 0.1), extBrassMat);
    goldFrame.position.set(dir * 0.43, 1.5, 0);
    leafPivot.add(goldFrame);
    const innerCarve = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.08, 0.115), extTeakMat);
    innerCarve.position.set(dir * 0.43, 1.5, 0);
    leafPivot.add(innerCarve);
    const ringKnob = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 12), extBrassMat);
    ringKnob.position.set(handleX, 1.24, 0.05);
    leafPivot.add(ringKnob);
    pendopoExtDoor.add(leafPivot);
  });
  pendopoExtDoor.visible = false;
  house.add(pendopoExtDoor);
  frontDoorThemeOverlays['pendopo-nusantara'] = pendopoExtDoor;

  // 6b) `studio-bengkel`: Gerbang lengkung Kastil Batu + daun pintu kayu-besi terbuka mengundang & sepasang obor dinding hangat (v2.7.3)
  const extCastleStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.78 });
  const extCastleDarkStoneMat = new THREE.MeshStandardMaterial({ color: 0x9c8c78, roughness: 0.82 });
  const extCastleOakMat = new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.68 });
  const extCastleIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
  const castleTorchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.78,
    roughness: 0.18,
  });
  const studioExtDoor = new THREE.Group();
  // Pilar lengkung batu kiri & kanan + lengkung archway (pas di bawah plang nama y=3.16)
  [-1.94, 1.94].forEach((sx) => {
    const stonePier = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.52, 0.3), extCastleStoneMat);
    stonePier.position.set(sx, 1.26, 0.18);
    studioExtDoor.add(stonePier);
    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.36), extCastleDarkStoneMat);
    pierCap.position.set(sx, 2.54, 0.18);
    studioExtDoor.add(pierCap);
  });
  const castleArchRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.94, 0.16, 8, 20, Math.PI),
    extCastleStoneMat
  );
  castleArchRing.position.set(0, 2.18, 0.2);
  castleArchRing.scale.set(1.0, 0.46, 1.0);
  studioExtDoor.add(castleArchRing);
  const castleKeystone = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.32), extCastleDarkStoneMat);
  castleKeystone.position.set(0, 3.04, 0.22);
  studioExtDoor.add(castleKeystone);
  // Dua daun pintu kastil kayu kokoh beraksen besi tempa terbuka elegan ke dalam (tengah 100% lega)
  [
    { x: -1.72, rotY: -1.14, handleX: 0.68 },
    { x: 1.72, rotY: 1.14, handleX: -0.68 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.08);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.9, 0.09), extCastleOakMat);
    leafPanel.position.set(dir * 0.43, 1.45, 0);
    leafPivot.add(leafPanel);
    [0.55, 1.45, 2.35].forEach((sy) => {
      const ironStrap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.11), extCastleIronMat);
      ironStrap.position.set(dir * 0.43, sy, 0);
      leafPivot.add(ironStrap);
    });
    const ringPull = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 6, 12), extBrassMat);
    ringPull.position.set(handleX, 1.24, 0.06);
    leafPivot.add(ringPull);
    studioExtDoor.add(leafPivot);
  });
  // Sepasang obor / lentera dinding kastil hangat mengapit gerbang (menyala terang saat Sore/Malam)
  [-2.38, 2.38].forEach((tx) => {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.24), extCastleIronMat);
    bracket.position.set(tx, 2.08, 0.24);
    studioExtDoor.add(bracket);
    const sconceCup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.24, 6), extCastleIronMat);
    sconceCup.position.set(tx, 2.28, 0.34);
    studioExtDoor.add(sconceCup);
    const flameCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), castleTorchGlowMat);
    flameCore.position.set(tx, 2.52, 0.34);
    flameCore.scale.set(0.85, 1.35, 0.85);
    studioExtDoor.add(flameCore);
  });
  studioExtDoor.visible = false;
  house.add(studioExtDoor);
  frontDoorThemeOverlays['studio-bengkel'] = studioExtDoor;

  // 7) `sawah-kebun`: Bingkai pintu bambu-kayu Gubuk Panggung + daun pintu anyaman kayu terbuka mengundang (v2.7.3)
  const extBambooMat = new THREE.MeshStandardMaterial({ color: 0xb7a069, roughness: 0.78 });
  const extWovenDoorMat = new THREE.MeshStandardMaterial({ color: 0x9c6e3b, roughness: 0.76 });
  const extWovenTrimMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 });
  const sawahExtDoor = new THREE.Group();
  [-1.9, 1.9].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.12, 7), extBambooMat);
    pole.position.set(sx, 1.56, 0.2);
    sawahExtDoor.add(pole);
  });
  const sawahTopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 4.24, 7), extBambooMat);
  sawahTopPole.rotation.z = Math.PI / 2;
  sawahTopPole.position.set(0, 3.06, 0.21);
  sawahExtDoor.add(sawahTopPole);
  // Dua daun pintu anyaman/kayu terbuka mengundang ke sisi kiri & kanan (tengah 100% lega)
  [
    { x: -1.72, rotY: -1.16, handleX: 0.68 },
    { x: 1.72, rotY: 1.16, handleX: -0.68 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.08);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.86, 0.075), extWovenTrimMat);
    leafFrame.position.set(dir * 0.42, 1.43, 0);
    leafPivot.add(leafFrame);
    const leafWeave = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.54, 0.09), extWovenDoorMat);
    leafWeave.position.set(dir * 0.42, 1.43, 0);
    leafPivot.add(leafWeave);
    [-0.18, 0.18].forEach((slatOff) => {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.48, 0.1), extBambooMat);
      slat.position.set(dir * 0.42 + slatOff, 1.43, 0);
      leafPivot.add(slat);
    });
    const bambooPull = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.36, 6), extBambooMat);
    bambooPull.position.set(handleX, 1.24, 0.06);
    leafPivot.add(bambooPull);
    sawahExtDoor.add(leafPivot);
  });
  sawahExtDoor.visible = false;
  house.add(sawahExtDoor);
  frontDoorThemeOverlays['sawah-kebun'] = sawahExtDoor;

  // 8) `kota-teknologi`: Gerbang lengkung Kapsul Kubah Masa Depan + daun pintu geser futuristik terbuka mengundang (v2.7.4)
  const extCapsuleWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xeff4f9,
    roughness: 0.24,
    metalness: 0.28,
  });
  const extCapsuleSilverMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.62,
  });
  const extCapsuleGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.52,
    roughness: 0.14,
    metalness: 0.24,
    transparent: true,
    opacity: 0.86,
  });
  const techExtDoor = new THREE.Group();
  [-1.96, 1.96].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.38, 0.32), extCapsuleWhiteMat);
    col.position.set(sx, 1.19, 0.22);
    techExtDoor.add(col);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.18, 0.36), extCyanLedMat);
    led.position.set(sx, 1.19, 0.24);
    techExtDoor.add(led);
  });
  // Lengkungan gerbang kapsul futuristik pas di bawah plang nama (y <= 3.12)
  const techArchOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.96, 0.16, 10, 24, Math.PI),
    extCapsuleWhiteMat
  );
  techArchOuter.position.set(0, 2.16, 0.24);
  techArchOuter.scale.set(1.0, 0.46, 1.0);
  techExtDoor.add(techArchOuter);
  const techArchNeon = new THREE.Mesh(
    new THREE.TorusGeometry(1.82, 0.045, 8, 24, Math.PI),
    extCyanLedMat
  );
  techArchNeon.position.set(0, 2.16, 0.28);
  techArchNeon.scale.set(1.0, 0.46, 1.0);
  techExtDoor.add(techArchNeon);
  // Ambang cahaya cyan di bawah gerbang masuk
  const techSillLed = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.04, 0.18), extCyanLedMat);
  techSillLed.position.set(0, 0.06, 0.26);
  techExtDoor.add(techSillLed);
  // Dua daun pintu geser futuristik terbuka lebar mengundang masuk (bergeser rapi ke sisi kiri & kanan)
  [-1.48, 1.48].forEach((dx) => {
    const slideLeaf = new THREE.Group();
    slideLeaf.position.set(dx, 1.38, 0.12);
    const leafBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.58, 0.08), extCapsuleSilverMat);
    slideLeaf.add(leafBody);
    const leafPane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.72, 0.095), extCapsuleGlassMat);
    leafPane.position.set(0, 0.14, 0);
    slideLeaf.add(leafPane);
    const leafTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.38, 0.11), extCyanLedMat);
    leafTrim.position.set(dx < 0 ? 0.34 : -0.34, 0, 0);
    slideLeaf.add(leafTrim);
    techExtDoor.add(slideLeaf);
  });
  techExtDoor.visible = false;
  house.add(techExtDoor);
  frontDoorThemeOverlays['kota-teknologi'] = techExtDoor;

  // 9) `kabin-pegunungan`: Bingkai pintu kayu pinus log solid + daun pintu kayu kaca hangat terbuka elegan (v2.7.3)
  const extPineLogMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.84 });
  const extPineLeafMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.66 });
  const extCabinDoorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.58,
    roughness: 0.22,
  });
  const cabinExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const logJamb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 3.1, 7), extPineLogMat);
    logJamb.position.set(sx, 1.55, 0.2);
    cabinExtDoor.add(logJamb);
    const ironBand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.28), extSteelMat);
    ironBand.position.set(sx, 2.48, 0.2);
    cabinExtDoor.add(ironBand);
  });
  const logLintel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.24, 7), extPineLogMat);
  logLintel.rotation.z = Math.PI / 2;
  logLintel.position.set(0, 3.05, 0.21);
  cabinExtDoor.add(logLintel);
  // Dua daun pintu kayu pinus berpanel kaca hangat terbuka elegan ke sisi kiri & kanan
  [
    { x: -1.72, rotY: -1.16, handleX: 0.7 },
    { x: 1.72, rotY: 1.16, handleX: -0.7 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.08);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.9, 0.08), extPineLeafMat);
    leafPanel.position.set(dir * 0.43, 1.45, 0);
    leafPivot.add(leafPanel);
    const leafPane = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.38, 0.095), extCabinDoorGlowMat);
    leafPane.position.set(dir * 0.43, 1.96, 0);
    leafPivot.add(leafPane);
    const leafHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.14), extSteelMat);
    leafHandle.position.set(handleX, 1.26, 0.04);
    leafPivot.add(leafHandle);
    cabinExtDoor.add(leafPivot);
  });
  cabinExtDoor.visible = false;
  house.add(cabinExtDoor);
  frontDoorThemeOverlays['kabin-pegunungan'] = cabinExtDoor;

  // 10) `oasis-gurun`: Pintu Ruang Kedap Udara (Airlock Entrance) Bio-Dome logam pasir + daun pintu terbuka bercahaya hangat (v2.7.4)
  const extAirlockMetalMat = new THREE.MeshStandardMaterial({
    color: 0xc89a68,
    roughness: 0.44,
    metalness: 0.42,
  });
  const extAirlockDarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c28,
    roughness: 0.56,
    metalness: 0.34,
  });
  const oasisAirlockGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.68,
    roughness: 0.2,
  });
  const oasisExtDoor = new THREE.Group();
  // Bingkai airlock oktagonal/lengkung kokoh berbingkai logam pasir (pas di bawah plang nama y <= 3.12)
  [-1.96, 1.96].forEach((sx) => {
    const airCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.38, 0.34), extAirlockMetalMat);
    airCol.position.set(sx, 1.19, 0.24);
    oasisExtDoor.add(airCol);
    const rivetBand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.38), extAirlockDarkMat);
    rivetBand.position.set(sx, 2.32, 0.24);
    oasisExtDoor.add(rivetBand);
    const beaconLed = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.65, 0.38), oasisAirlockGlowMat);
    beaconLed.position.set(sx, 1.24, 0.26);
    oasisExtDoor.add(beaconLed);
  });
  const oasisAirlockArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.96, 0.17, 8, 12, Math.PI),
    extAirlockMetalMat
  );
  oasisAirlockArch.position.set(0, 2.16, 0.26);
  oasisAirlockArch.scale.set(1.0, 0.46, 1.0);
  oasisExtDoor.add(oasisAirlockArch);
  const oasisAirlockInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.055, 6, 12, Math.PI),
    oasisAirlockGlowMat
  );
  oasisAirlockInnerRing.position.set(0, 2.16, 0.3);
  oasisAirlockInnerRing.scale.set(1.0, 0.46, 1.0);
  oasisExtDoor.add(oasisAirlockInnerRing);
  const oasisAirlockSill = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.05, 0.26), extAirlockDarkMat);
  oasisAirlockSill.position.set(0, 0.06, 0.26);
  oasisExtDoor.add(oasisAirlockSill);
  // Dua daun pintu airlock logam pasir terbuka lebar ke dalam dengan jendela intip bercahaya hangat
  [
    { x: -1.72, rotY: -1.16, handleX: 0.68 },
    { x: 1.72, rotY: 1.16, handleX: -0.68 },
  ].forEach(({ x, rotY, handleX }) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(x, 0.08, 0.1);
    leafPivot.rotation.y = rotY;
    const dir = x < 0 ? 1 : -1;
    const leafPanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.74, 0.1), extAirlockMetalMat);
    leafPanel.position.set(dir * 0.43, 1.37, 0);
    leafPivot.add(leafPanel);
    const leafTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.12), extAirlockDarkMat);
    leafTrim.position.set(dir * 0.43, 0.62, 0);
    leafPivot.add(leafTrim);
    const portholeWin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.12, 10),
      oasisAirlockGlowMat
    );
    portholeWin.rotation.x = Math.PI / 2;
    portholeWin.position.set(dir * 0.43, 1.78, 0);
    leafPivot.add(portholeWin);
    const wheelLatch = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 10), extBrassMat);
    wheelLatch.position.set(handleX, 1.18, 0.07);
    leafPivot.add(wheelLatch);
    oasisExtDoor.add(leafPivot);
  });
  oasisExtDoor.visible = false;
  house.add(oasisExtDoor);
  frontDoorThemeOverlays['oasis-gurun'] = oasisExtDoor;

  // Grup jendela rumah darat tradisional (disembunyikan penuh pada `bawah-air` & `luar-angkasa` — v2.9.2)
  const standardHouseWindowsGroup = new THREE.Group();
  standardHouseWindowsGroup.name = 'standard-house-windows';
  house.add(standardHouseWindowsGroup);

  // Jendela depan kiri & kanan (juga dimasukkan ke obstacle agar klik tidak menembus kaca)
  [-3.9, 3.9].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.42), trimMat);
    frame.position.set(wx, 2.15, 0);
    standardHouseWindowsGroup.add(frame);
    obstacleObjects.push(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.02, 0.45), glassMat);
    glass.position.set(wx, 2.15, 0);
    standardHouseWindowsGroup.add(glass);
    obstacleObjects.push(glass);
  });

  // Dinding kiri, kanan, belakang
  addWall(0.35, 4.0, 9.5, -6.0, 2.0, -4.75);
  addWall(0.35, 4.0, 9.5, 6.0, 2.0, -4.75);
  addWall(12.35, 4.0, 0.35, 0, 2.0, -9.5);

  // Jendela belakang agar ruangan terasa terang
  const backWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 0.42), trimMat);
  backWinFrame.position.set(2.4, 2.25, -9.5);
  standardHouseWindowsGroup.add(backWinFrame);
  obstacleObjects.push(backWinFrame);

  const backWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.1, 0.45), glassMat);
  backWinGlass.position.set(2.4, 2.25, -9.5);
  standardHouseWindowsGroup.add(backWinGlass);
  obstacleObjects.push(backWinGlass);

  // Jendela berbingkai sekeliling sisi kiri & kanan atas (ditempatkan bebas di luar posisi pintu Lantai 2 z = -4.8)
  [
    [-6.0, 2.15, -3.2, 0.42, 1.25, 1.7, 0.45, 1.02, 1.48],
    [-6.0, 2.15, -6.6, 0.42, 1.25, 1.7, 0.45, 1.02, 1.48],
    [-6.0, 6.05, -2.1, 0.42, 1.15, 1.5, 0.45, 0.92, 1.28],
    [-6.0, 6.05, -7.4, 0.42, 1.15, 1.5, 0.45, 0.92, 1.28],
    [6.0, 6.05, -2.1, 0.42, 1.15, 1.5, 0.45, 0.92, 1.28],
    [6.0, 6.05, -7.4, 0.42, 1.15, 1.5, 0.45, 0.92, 1.28],
  ].forEach(([wx, wy, wz, fw, fh, fd, gw, gh, gd]) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, fd), trimMat);
    f.position.set(wx, wy, wz);
    standardHouseWindowsGroup.add(f);
    obstacleObjects.push(f);

    const g = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), glassMat);
    g.position.set(wx, wy, wz);
    standardHouseWindowsGroup.add(g);
    obstacleObjects.push(g);
  });

  // Helper membuat lis sabuk keliling EKSTERIOR murni (4 strip berongga di tengah)
  // agar tidak pernah menembus / z-fighting dengan pelat lantai atau plafon Lantai 2.
  // Mendukung `frontGapHalfX` agar bukaan pintu depan & plang nama fasad 100% bebas penghalang.
  const addExteriorPerimeterBandTo = (
    targetGroup,
    centerY,
    bandHeight,
    protrude,
    mat,
    { frontGapHalfX = 0 } = {}
  ) => {
    const outerHalfX = 6.175;
    const outerFrontZ = 0.175;
    const outerBackZ = -9.675;
    const fullHalfX = outerHalfX + protrude;
    const wallSpanX = fullHalfX * 2;
    const wallSpanZ = outerFrontZ - outerBackZ;
    const midZ = (outerFrontZ + outerBackZ) / 2;

    if (frontGapHalfX > 0 && frontGapHalfX < fullHalfX - 0.1) {
      const segW = fullHalfX - frontGapHalfX;
      const segCenterOffset = frontGapHalfX + segW / 2;
      [-segCenterOffset, segCenterOffset].forEach((sx) => {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, bandHeight, protrude), mat);
        seg.position.set(sx, centerY, outerFrontZ + protrude / 2);
        targetGroup.add(seg);
      });
    } else {
      const frontStrip = new THREE.Mesh(
        new THREE.BoxGeometry(wallSpanX, bandHeight, protrude),
        mat
      );
      frontStrip.position.set(0, centerY, outerFrontZ + protrude / 2);
      targetGroup.add(frontStrip);
    }

    const backStrip = new THREE.Mesh(
      new THREE.BoxGeometry(wallSpanX, bandHeight, protrude),
      mat
    );
    backStrip.position.set(0, centerY, outerBackZ - protrude / 2);
    targetGroup.add(backStrip);

    const leftStrip = new THREE.Mesh(
      new THREE.BoxGeometry(protrude, bandHeight, wallSpanZ),
      mat
    );
    leftStrip.position.set(-outerHalfX - protrude / 2, centerY, midZ);
    targetGroup.add(leftStrip);

    const rightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(protrude, bandHeight, wallSpanZ),
      mat
    );
    rightStrip.position.set(outerHalfX + protrude / 2, centerY, midZ);
    targetGroup.add(rightStrip);
  };

  // Elemen teras dasar & mural yang dipakai bersama oleh seluruh 3 sub-model Rumah Standar
  const standardHomeSharedGroup = new THREE.Group();
  standardHomeSharedGroup.name = 'house-standard-shared-exterior';

  const porchFloor = new THREE.Mesh(
    new THREE.BoxGeometry(12.3, 0.14, 1.85),
    new THREE.MeshLambertMaterial({ color: 0xd6cfc2 })
  );
  porchFloor.position.set(0, 0.07, 1.02);
  porchFloor.userData.walkable = true;
  standardHomeSharedGroup.add(porchFloor);
  walkableObjects.push(porchFloor);

  // Panel Mural Aksen Eksterior (Depan Lantai 2 Kiri + Belakang Eye-Level, 1 material berbagi)
  const muralPanelGroup = new THREE.Group();
  muralPanelGroup.name = 'house-mural-panel-group';
  muralPanelGroup.visible = false;

  const muralMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
  });
  const muralFrameMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  // Lokasi 1: Fasad depan Lantai 2 sisi kiri (langsung terlihat dari depan gerbang)
  const frontMuralFrame = new THREE.Mesh(new THREE.BoxGeometry(3.05, 1.82, 0.08), muralFrameMat);
  frontMuralFrame.position.set(-3.95, 6.02, 0.21);
  muralPanelGroup.add(frontMuralFrame);
  const frontMuralFace = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 1.62), muralMat);
  frontMuralFace.position.set(-3.95, 6.02, 0.26);
  muralPanelGroup.add(frontMuralFace);

  // Lokasi 2: Dinding halaman belakang eye-level di atas Pita Dinding Bawah (terlihat dekat saat eksplorasi 360°)
  const backMuralFrame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.02, 0.08), muralFrameMat);
  backMuralFrame.position.set(-2.35, 2.74, -9.71);
  muralPanelGroup.add(backMuralFrame);
  const backMuralFace = new THREE.Mesh(new THREE.PlaneGeometry(3.24, 1.82), muralMat);
  backMuralFace.position.set(-2.35, 2.74, -9.76);
  backMuralFace.rotation.y = Math.PI;
  muralPanelGroup.add(backMuralFace);

  standardHomeSharedGroup.add(muralPanelGroup);
  house.add(standardHomeSharedGroup);

  // Koleksi tekstur prosedural internal `buildHouse` agar ikut dibersihkan rapi di `dispose()`
  const houseDisposables = [];

  // Helper tekstur kayu jati gelap berukir emas prosedural (Pendopo Kerajaan Nusantara — v2.7.2)
  function createCarvedTeakGoldTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#3f2010';
    ctx.fillRect(0, 0, 256, 256);

    // Serat kayu vertikal hangat
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(92, 48, 22, 0.45)' : 'rgba(30, 14, 6, 0.35)';
      ctx.fillRect(x, 0, 3, 256);
    }

    // Sabuk ukiran geometris emas atas & bawah (motif keraton Nusantara)
    const drawGoldBand = (yStart) => {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, yStart, 256, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, yStart + 8, 256, 3);
      for (let bx = 16; bx < 256; bx += 32) {
        ctx.beginPath();
        ctx.moveTo(bx, yStart + 14);
        ctx.lineTo(bx + 12, yStart + 26);
        ctx.lineTo(bx, yStart + 38);
        ctx.lineTo(bx - 12, yStart + 26);
        ctx.closePath();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(bx, yStart + 26, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fde68a';
        ctx.fill();
      }
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, yStart + 42, 256, 5);
    };

    drawGoldBand(12);
    drawGoldBand(196);

    // Medali ukir tengah
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 76, 208, 104);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 88, 184, 80);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    houseDisposables.push(tex);
    return tex;
  }

  // Helper tekstur batu bata Kastil Kreatif terang-hangat prosedural (Zero-Upload — v2.7.3)
  function createCastleStoneBrickTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#c5b49b';
    ctx.fillRect(0, 0, 256, 256);

    const rowH = 32;
    const brickW = 64;
    const shades = ['#ded1bc', '#d3c2a9', '#e5dac7', '#cbb99e', '#d9cab2'];
    for (let row = 0; row < 8; row += 1) {
      const y = row * rowH;
      const offset = (row % 2) * (brickW / 2);
      for (let col = -1; col < 5; col += 1) {
        const x = col * brickW + offset;
        ctx.fillStyle = shades[(row * 3 + col + 8) % shades.length];
        ctx.fillRect(x + 2, y + 2, brickW - 4, rowH - 4);
        // Sorotan tepi atas batu terang hangat
        ctx.fillStyle = 'rgba(255, 251, 235, 0.24)';
        ctx.fillRect(x + 2, y + 2, brickW - 4, 4);
        // Bayangan tipis bawah batu
        ctx.fillStyle = 'rgba(71, 58, 42, 0.18)';
        ctx.fillRect(x + 2, y + rowH - 5, brickW - 4, 3);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.needsUpdate = true;
    houseDisposables.push(tex);
    return tex;
  }

  // Helper tekstur atap rumbia / ijuk prosedural hangat untuk Gubuk Panggung (Zero-Upload — v2.7.3)
  function createThatchRoofTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#8b5e2c';
    ctx.fillRect(0, 0, 256, 256);

    // Lapisan rumbia bertingkat horizontal + serat halus vertikal
    for (let layer = 0; layer < 8; layer += 1) {
      const y = layer * 32;
      ctx.fillStyle = layer % 2 === 0 ? '#9c6b34' : '#7f5324';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(48, 28, 12, 0.42)';
      ctx.fillRect(0, y + 28, 256, 4);
    }
    for (let x = 0; x < 256; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(217, 174, 102, 0.34)' : 'rgba(62, 36, 14, 0.28)';
      ctx.fillRect(x, 0, 2, 256);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.needsUpdate = true;
    houseDisposables.push(tex);
    return tex;
  }

  // Helper tekstur sirap / papan kayu gelap prosedural untuk Kabin A-Frame (Zero-Upload — v2.7.3)
  function createCabinShingleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#243038';
    ctx.fillRect(0, 0, 256, 256);

    const rowH = 32;
    const tileW = 42;
    const tones = ['#2c3a44', '#33424d', '#26323b', '#384650', '#2b363f'];
    for (let row = 0; row < 8; row += 1) {
      const y = row * rowH;
      const offset = (row % 2) * (tileW / 2);
      for (let col = -1; col < 8; col += 1) {
        const x = col * tileW + offset;
        ctx.fillStyle = tones[(row * 2 + col + 8) % tones.length];
        ctx.fillRect(x + 1.5, y + 1.5, tileW - 3, rowH - 3);
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(0, y + rowH - 3, 256, 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 4);
    tex.needsUpdate = true;
    houseDisposables.push(tex);
    return tex;
  }

  // Helper tekstur panel komposit Kubah Habitat Mars / Bio-Dome prosedural (Zero-Upload — v2.7.4)
  function createMarsHabitatPanelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d9a473';
    ctx.fillRect(0, 0, 256, 256);

    // Panel komposit pasir-terakota-krem dengan sambungan rapat bertekanan
    const tones = ['#e1b384', '#d49a68', '#e6be94', '#cc8e5b'];
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const x = col * 64;
        const y = row * 64;
        ctx.fillStyle = tones[(row + col) % tones.length];
        ctx.fillRect(x + 2, y + 2, 60, 60);
        ctx.strokeStyle = 'rgba(120, 58, 28, 0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, 60, 60);
        // Paku rivet kecil di sudut panel
        ctx.fillStyle = 'rgba(92, 46, 24, 0.45)';
        ctx.fillRect(x + 6, y + 6, 3, 3);
        ctx.fillRect(x + 55, y + 6, 3, 3);
        ctx.fillRect(x + 6, y + 55, 3, 3);
        ctx.fillRect(x + 55, y + 55, 3, 3);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.needsUpdate = true;
    houseDisposables.push(tex);
    return tex;
  }

  // Helper membuat pelat penutup overhang elips berlubang persegi panjang di tengah (0% potong interior Lt. 2! — v2.7.4)
  function createHollowEllipseOverhangGeometry(rx, rz, holeHalfX = 6.22, holeHalfZ = 4.98) {
    const outerShape = new THREE.Shape();
    outerShape.absellipse(0, 0, rx, rz, 0, Math.PI * 2, false, 0);
    const innerHole = new THREE.Path();
    innerHole.moveTo(-holeHalfX, -holeHalfZ);
    innerHole.lineTo(-holeHalfX, holeHalfZ);
    innerHole.lineTo(holeHalfX, holeHalfZ);
    innerHole.lineTo(holeHalfX, -holeHalfZ);
    innerHole.closePath();
    outerShape.holes.push(innerHole);
    const geo = new THREE.ShapeGeometry(outerShape, 32);
    geo.rotateX(Math.PI / 2);
    houseDisposables.push(geo);
    return geo;
  }

  // =========================================================================
  // SUB-MODEL 1 (Default): `tropis-modern` — Rumah Minimalis Kaca Modern (v2.7.2)
  // Komposisi arsitektur asimetris: atap datar cantilever 2 tingkat, beton putih-abu,
  // wood louver vertikal hangat, jendela kaca panoramik berpendar, teras rapi, & carport modern.
  // =========================================================================
  const modConcreteWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf4f6f8 });
  const modConcreteGreyMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const accentTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const modWoodLouverMat = new THREE.MeshStandardMaterial({ color: 0xb46936, roughness: 0.64 });
  const modPanGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbfe3ff,
    emissive: 0xfde68a,
    emissiveIntensity: 0.28,
    roughness: 0.16,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88,
  });
  const modCoveGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });
  const tropisModernGroup = new THREE.Group();
  tropisModernGroup.name = 'house-model-tropis-modern';

  // Bingkai beton putih-abu sudut bersih (eksterior murni, 0 z-fighting)
  [
    [-6.12, 0.12],
    [6.12, 0.12],
    [-6.12, -9.62],
    [6.12, -9.62],
  ].forEach(([cx, cz]) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.9, 0.32), modConcreteWhiteMat);
    pilaster.position.set(cx, 3.95, cz);
    tropisModernGroup.add(pilaster);
  });

  // Sabuk beton putih antar lantai & lis dak atap eksterior murni
  addExteriorPerimeterBandTo(tropisModernGroup, 4.08, 0.26, 0.2, modConcreteWhiteMat);
  addExteriorPerimeterBandTo(tropisModernGroup, 7.9, 0.24, 0.24, modConcreteGreyMat);

  // Atap Datar Cantilever Lapis 1 (y: 7.98..8.34 — terpisah 4 cm bersih di atas loftCeiling y=7.94)
  const modLowerRoofSlab = new THREE.Mesh(
    new THREE.BoxGeometry(13.8, 0.36, 11.4),
    modConcreteWhiteMat
  );
  modLowerRoofSlab.position.set(0.25, 8.16, -4.5);
  tropisModernGroup.add(modLowerRoofSlab);
  obstacleObjects.push(modLowerRoofSlab);

  const modLowerRoofFascia = new THREE.Mesh(
    new THREE.BoxGeometry(13.94, 0.08, 11.54),
    accentTrimMat
  );
  modLowerRoofFascia.position.set(0.25, 8.34, -4.5);
  tropisModernGroup.add(modLowerRoofFascia);

  // Soffit kayu hangat di bawah bibir cantilever depan
  const modFrontSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.05, 1.35),
    modWoodLouverMat
  );
  modFrontSoffit.position.set(0.25, 7.96, 0.58);
  tropisModernGroup.add(modFrontSoffit);

  // Komposisi Asimetris Sayap Atas (Clerestory Pavilion kanan-tengah + atap cantilever mengambang)
  // Puncak tertinggi `tropis-modern`: y = 9.52 (sinkron dengan roof-beacon baseY = 9.56)
  const modClerestoryCore = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.78, 8.2),
    modConcreteGreyMat
  );
  modClerestoryCore.position.set(1.9, 8.74, -4.55);
  tropisModernGroup.add(modClerestoryCore);

  // Kaca clerestory berpendar lembut mengelilingi sayap atas
  const modClerestoryGlass = new THREE.Mesh(
    new THREE.BoxGeometry(7.36, 0.44, 8.36),
    modPanGlassMat
  );
  modClerestoryGlass.position.set(1.9, 8.76, -4.55);
  tropisModernGroup.add(modClerestoryGlass);

  // Sayap Atap Cantilever Atas tipis & menjorok elegan (x: -2.5..6.7, z: -9.45..0.55, top y = 9.52)
  const modUpperCantilever = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 0.28, 10.0),
    modConcreteWhiteMat
  );
  modUpperCantilever.position.set(2.1, 9.3, -4.45);
  tropisModernGroup.add(modUpperCantilever);
  obstacleObjects.push(modUpperCantilever);

  const modUpperTrim = new THREE.Mesh(
    new THREE.BoxGeometry(9.32, 0.08, 10.12),
    accentTrimMat
  );
  modUpperTrim.position.set(2.1, 9.48, -4.45);
  tropisModernGroup.add(modUpperTrim);

  // Pergola minimalis putih di teras atap sisi kiri (menyeimbangkan komposisi asimetris)
  [-5.35, -2.95].forEach((px) => {
    const pPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), accentTrimMat);
    pPost.position.set(px, 8.65, -0.6);
    tropisModernGroup.add(pPost);
    const pPostBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), accentTrimMat);
    pPostBack.position.set(px, 8.65, -7.8);
    tropisModernGroup.add(pPostBack);
  });
  for (let i = 0; i < 4; i += 1) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 0.16), modWoodLouverMat);
    beam.position.set(-4.15, 8.98, -1.2 - i * 2.0);
    tropisModernGroup.add(beam);
  }

  // Aksen Kayu Hangat Vertikal (Wood Louver) di fasad kiri double-height & sayap kanan atas
  for (let i = 0; i < 6; i += 1) {
    const lx = -5.82 + i * 0.18;
    const louverLeft = new THREE.Mesh(new THREE.BoxGeometry(0.075, 7.65, 0.14), modWoodLouverMat);
    louverLeft.position.set(lx, 4.02, 0.34);
    tropisModernGroup.add(louverLeft);
  }
  for (let i = 0; i < 6; i += 1) {
    const rx = 4.92 + i * 0.18;
    const louverRightTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 3.65, 0.14), modWoodLouverMat);
    louverRightTop.position.set(rx, 6.02, 0.34);
    tropisModernGroup.add(louverRightTop);
  }
  // Wood louver vertikal dekoratif sisi kiri (antara jendela & sudut belakang, bebas pintu dapur)
  for (let i = 0; i < 4; i += 1) {
    const lz = -8.05 - i * 0.24;
    const sideLouver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.55, 0.075), modWoodLouverMat);
    sideLouver.position.set(-6.3, 4.0, lz);
    tropisModernGroup.add(sideLouver);
  }

  // Jendela Kaca Panoramik Lebar Berpendar Lembut (bebas tumpang tindih mural x=-3.95,y=6.02 & plang nama x=0,y=3.88)
  const addModernPanoramicWindow = (w, h, x, y, z, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), accentTrimMat);
    wg.add(frameOuter);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.15), modPanGlassMat);
    wg.add(pane);
    const mullionCount = w >= 3.2 ? 2 : 1;
    for (let m = 1; m <= mullionCount; m += 1) {
      const mx = -w / 2 + (w / (mullionCount + 1)) * m;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.04, 0.17), accentTrimMat);
      mullion.position.set(mx, 0, 0);
      wg.add(mullion);
    }
    tropisModernGroup.add(wg);
  };
  // Fasad depan Lt. 1 kanan & kiri (mengapit pintu utama)
  addModernPanoramicWindow(2.9, 1.95, 3.95, 2.12, 0.24, 0);
  addModernPanoramicWindow(2.15, 1.95, -3.55, 2.12, 0.24, 0);
  // Fasad depan Lt. 2 kanan melebar panoramik (x: +0.2..+4.4, 100% bebas dari mural kiri x=-3.95)
  addModernPanoramicWindow(4.2, 2.05, 2.35, 6.02, 0.24, 0);
  // Fasad belakang panoramik Lt. 2 & Lt. 1 kanan (bebas dari backMural x=-2.35,y=2.15)
  addModernPanoramicWindow(4.6, 2.05, 2.2, 6.02, -9.74, Math.PI);
  addModernPanoramicWindow(3.2, 1.8, 2.45, 2.2, -9.74, Math.PI);

  // Dak Teras / Balkon Cantilever Asimetris Lt. 2 (menjorok elegan di sisi kanan & tengah)
  const balconyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.22, 2.15),
    modConcreteWhiteMat
  );
  balconyDeck.position.set(1.0, 4.08, 1.05);
  tropisModernGroup.add(balconyDeck);

  // Strip cahaya cove hangat di bawah balkon cantilever
  const balconyCoveStrip = new THREE.Mesh(
    new THREE.BoxGeometry(10.1, 0.05, 0.08),
    modCoveGlowMat
  );
  balconyCoveStrip.position.set(1.0, 3.95, 1.96);
  tropisModernGroup.add(balconyCoveStrip);

  // 3 Kolom beton-baja ramping penyangga teras modern (bukaan tengah sangat lebar x: -2.35..+2.35)
  [-2.42, 2.42, 5.95].forEach((px) => {
    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.85, 0.2), accentTrimMat);
    pCol.position.set(px, 2.08, 1.92);
    tropisModernGroup.add(pCol);
  });

  // Pagar kaca panoramik frameless pada balkon atas
  const railMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const balconyFrontTop = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.07, 0.08), railMat);
  balconyFrontTop.position.set(1.0, 5.04, 2.04);
  tropisModernGroup.add(balconyFrontTop);

  const balconyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.82, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.34,
      roughness: 0.16,
    })
  );
  balconyGlass.position.set(1.0, 4.6, 2.04);
  tropisModernGroup.add(balconyGlass);

  [-4.18, 6.18].forEach((rx) => {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 2.0), railMat);
    sideRail.position.set(rx, 5.04, 1.05);
    tropisModernGroup.add(sideRail);
  });

  // Teras datar rapi berlis abu-abu + 2 bak tanaman minimalis kiri-kanan (bebas jalur pintu)
  const modPorchStep = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.12, 2.35),
    modConcreteGreyMat
  );
  modPorchStep.position.set(0, 0.06, 1.18);
  modPorchStep.userData.walkable = true;
  tropisModernGroup.add(modPorchStep);
  walkableObjects.push(modPorchStep);

  [-5.15, 5.15].forEach((px) => {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.56), modConcreteWhiteMat);
    planter.position.set(px, 0.32, 2.06);
    tropisModernGroup.add(planter);
    const hedge = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.36, 0.38),
      new THREE.MeshLambertMaterial({ color: 0x2f855a })
    );
    hedge.position.set(px, 0.64, 2.06);
    tropisModernGroup.add(hedge);
  });

  // Kanopi Carport Cantilever Modern untuk Garasi Samping (posisi lokal relatif rumah = (8.1, 0, -4.0))
  const modCarportSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.35, 0.28, 7.3),
    modConcreteWhiteMat
  );
  modCarportSlab.position.set(8.2, 3.48, -3.35);
  tropisModernGroup.add(modCarportSlab);
  const modCarportTrim = new THREE.Mesh(
    new THREE.BoxGeometry(5.46, 0.07, 7.42),
    accentTrimMat
  );
  modCarportTrim.position.set(8.2, 3.64, -3.35);
  tropisModernGroup.add(modCarportTrim);
  const modCarportSoffit = new THREE.Mesh(
    new THREE.BoxGeometry(4.85, 0.05, 1.45),
    modWoodLouverMat
  );
  modCarportSoffit.position.set(8.2, 3.32, -0.45);
  tropisModernGroup.add(modCarportSoffit);
  const modCarportLed = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.05, 0.08),
    modCoveGlowMat
  );
  modCarportLed.position.set(8.2, 3.31, 0.22);
  tropisModernGroup.add(modCarportLed);
  // 2 Tiang ramping carport di sudut depan luar driveway (jalur masuk garasi tetap lega)
  [5.95, 10.45].forEach((cx) => {
    const cPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.36, 0.18), accentTrimMat);
    cPost.position.set(cx, 1.68, 0.12);
    tropisModernGroup.add(cPost);
  });
  // Panel kaca frosted modern bagian atas pintu garasi (bebas z-fighting di z = -1.04)
  const modGarageTopLight = new THREE.Mesh(
    new THREE.BoxGeometry(2.74, 0.34, 0.05),
    modPanGlassMat
  );
  modGarageTopLight.position.set(8.1, 2.02, -1.04);
  tropisModernGroup.add(modGarageTopLight);

  house.add(tropisModernGroup);

  // =========================================================================
  // SUB-MODEL 2: `pendopo-nusantara` — Istana / Pendopo Kerajaan Nusantara (v2.7.2)
  // Atap Joglo/Limasan bertingkat 3 lapis bermahkota Mustaka, tiang Soko Guru kayu gelap
  // berukir emas prosedural, teras berundak batu candi, pilar benteng keraton, lentera hangat,
  // serta Jalur Panel Tautan Gambar Keliling Dinding Bawah (Perimeter Base Gallery).
  // =========================================================================
  const pendopoNusantaraGroup = new THREE.Group();
  pendopoNusantaraGroup.name = 'house-model-pendopo-nusantara';
  pendopoNusantaraGroup.visible = false;

  const carvedTeakGoldTex = createCarvedTeakGoldTexture();
  const teakDarkMat = new THREE.MeshLambertMaterial({ color: 0x3e200f });
  const royalTeakCarvedMat = new THREE.MeshStandardMaterial({
    map: carvedTeakGoldTex,
    roughness: 0.58,
    metalness: 0.15,
  });
  const jogloTileMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
  const jogloMidTileMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const jogloCrownTileMat = new THREE.MeshLambertMaterial({ color: 0x6b1f10 });
  const umpakStoneMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
  const candiStoneDarkMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const keratonBrickMat = new THREE.MeshLambertMaterial({ color: 0x9a3d28 });
  const mustakaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.34,
    roughness: 0.28,
    metalness: 0.62,
  });
  const pendopoLanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });

  // Pilar sudut kayu jati gelap berukir emas & lis keliling antar-lantai (eksterior murni)
  [
    [-6.12, 0.12],
    [6.12, 0.12],
    [-6.12, -9.62],
    [6.12, -9.62],
  ].forEach(([cx, cz]) => {
    const timberCol = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.84, 0.4), royalTeakCarvedMat);
    timberCol.position.set(cx, 3.92, cz);
    pendopoNusantaraGroup.add(timberCol);
  });
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 4.08, 0.26, 0.18, teakDarkMat);
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 4.22, 0.08, 0.21, mustakaGoldMat);
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 7.9, 0.3, 0.38, teakDarkMat);
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 8.06, 0.08, 0.41, mustakaGoldMat);

  // Atap Limasan/Joglo Tingkat 1 (lebar menjorok jauh memayungi seluruh istana)
  const jogloSkirtRoof = new THREE.Mesh(new THREE.ConeGeometry(11.35, 2.25, 4), jogloTileMat);
  jogloSkirtRoof.position.set(0, 9.0, -4.75);
  jogloSkirtRoof.rotation.y = Math.PI / 4;
  jogloSkirtRoof.scale.set(1.18, 1, 1.0);
  pendopoNusantaraGroup.add(jogloSkirtRoof);
  obstacleObjects.push(jogloSkirtRoof);

  // 4 Ornamen ujung jurai atap (Makara Emas) di keempat sudut atap tingkat 1
  [
    [-7.9, 8.02, 1.9],
    [7.9, 8.02, 1.9],
    [-7.9, 8.02, -11.4],
    [7.9, 8.02, -11.4],
  ].forEach(([mx, my, mz]) => {
    const makara = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mustakaGoldMat);
    makara.position.set(mx, my, mz);
    makara.scale.set(0.85, 1.5, 0.85);
    pendopoNusantaraGroup.add(makara);
  });

  // Sabuk Tumpang Sari Berukir Emas (pemisah tingkat 1 & 2)
  const jogloMidCollar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.56, 7.1), royalTeakCarvedMat);
  jogloMidCollar.position.set(0, 10.18, -4.75);
  pendopoNusantaraGroup.add(jogloMidCollar);
  const jogloMidGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(8.68, 0.1, 7.28), mustakaGoldMat);
  jogloMidGoldTrim.position.set(0, 10.48, -4.75);
  pendopoNusantaraGroup.add(jogloMidGoldTrim);

  // Atap Limasan Kerajaan Tingkat 2
  const jogloMidRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.2, 4), jogloMidTileMat);
  jogloMidRoof.position.set(0, 11.48, -4.75);
  jogloMidRoof.rotation.y = Math.PI / 4;
  jogloMidRoof.scale.set(1.08, 1, 0.92);
  pendopoNusantaraGroup.add(jogloMidRoof);

  // Sabuk Tajug Atas & Mahkota Joglo Tingkat 3 (curam ikonik tinggi menjulang)
  const jogloTopCollar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 3.9), royalTeakCarvedMat);
  jogloTopCollar.position.set(0, 12.42, -4.75);
  pendopoNusantaraGroup.add(jogloTopCollar);

  const jogloCrownRoof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.45, 4), jogloCrownTileMat);
  jogloCrownRoof.position.set(0, 13.52, -4.75);
  jogloCrownRoof.rotation.y = Math.PI / 4;
  jogloCrownRoof.scale.set(1.02, 1, 0.88);
  pendopoNusantaraGroup.add(jogloCrownRoof);

  // Ornamen Mahkota Atap (Mustaka) keemasan di puncak Istana (ujung y = 15.74, sinkron roof-beacon baseY = 15.78)
  const mustakaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.68, 0.3, 8), candiStoneDarkMat);
  mustakaBase.position.set(0, 14.52, -4.75);
  pendopoNusantaraGroup.add(mustakaBase);

  const mustakaLotus = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.34, 0.24, 8), mustakaGoldMat);
  mustakaLotus.position.set(0, 14.76, -4.75);
  pendopoNusantaraGroup.add(mustakaLotus);

  const mustakaOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), mustakaGoldMat);
  mustakaOrb.position.set(0, 15.05, -4.75);
  pendopoNusantaraGroup.add(mustakaOrb);

  const mustakaSpire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 6), mustakaGoldMat);
  mustakaSpire.position.set(0, 15.38, -4.75);
  pendopoNusantaraGroup.add(mustakaSpire);

  // Lantai Teras Berundak Batu Alam (2 undakan lebar yang nyaman dipijak/walkable)
  const pendopoStepLower = new THREE.Mesh(
    new THREE.BoxGeometry(13.6, 0.14, 2.85),
    candiStoneDarkMat
  );
  pendopoStepLower.position.set(0, 0.05, 1.32);
  pendopoStepLower.userData.walkable = true;
  pendopoNusantaraGroup.add(pendopoStepLower);
  walkableObjects.push(pendopoStepLower);

  const pendopoStepUpper = new THREE.Mesh(
    new THREE.BoxGeometry(12.85, 0.14, 2.2),
    umpakStoneMat
  );
  pendopoStepUpper.position.set(0, 0.12, 1.08);
  pendopoStepUpper.userData.walkable = true;
  pendopoNusantaraGroup.add(pendopoStepUpper);
  walkableObjects.push(pendopoStepUpper);

  // 6 Tiang Soko Guru Kayu Gelap Berukir Emas + Umpak Batu Candi + Konsol Tumpangsari
  [-5.75, -3.95, -2.35, 2.35, 3.95, 5.75].forEach((px) => {
    const umpak = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), candiStoneDarkMat);
    umpak.position.set(px, 0.38, 1.82);
    pendopoNusantaraGroup.add(umpak);

    const umpakGold = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), mustakaGoldMat);
    umpakGold.position.set(px, 0.62, 1.82);
    pendopoNusantaraGroup.add(umpakGold);

    const saka = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.96, 0.3), royalTeakCarvedMat);
    saka.position.set(px, 2.62, 1.82);
    pendopoNusantaraGroup.add(saka);

    const capitalGold = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), mustakaGoldMat);
    capitalGold.position.set(px, 4.44, 1.82);
    pendopoNusantaraGroup.add(capitalGold);

    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.26), teakDarkMat);
    bracket.position.set(px, 4.56, 1.82);
    pendopoNusantaraGroup.add(bracket);
  });

  // Balok Blandar Ukir Emas & Kanopi Serambi Pendopo
  const pendopoFrontBeam = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.24, 0.34), royalTeakCarvedMat);
  pendopoFrontBeam.position.set(0, 4.68, 1.82);
  pendopoNusantaraGroup.add(pendopoFrontBeam);

  const pendopoVerandaRoof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.2, 2.65), jogloTileMat);
  pendopoVerandaRoof.position.set(0, 4.94, 1.2);
  pendopoVerandaRoof.rotation.x = 0.22;
  pendopoNusantaraGroup.add(pendopoVerandaRoof);

  // 4 Lentera Gantung Keraton Hangat di serambi depan
  [-4.85, -3.15, 3.15, 4.85].forEach((lx) => {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), teakDarkMat);
    chain.position.set(lx, 4.24, 1.78);
    pendopoNusantaraGroup.add(chain);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6), mustakaGoldMat);
    lanternCap.position.set(lx, 3.88, 1.78);
    pendopoNusantaraGroup.add(lanternCap);
    const lanternCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.34, 6),
      pendopoLanternGlowMat
    );
    lanternCore.position.set(lx, 3.64, 1.78);
    pendopoNusantaraGroup.add(lanternCore);
    const lanternFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.1, 6), teakDarkMat);
    lanternFoot.position.set(lx, 3.44, 1.78);
    pendopoNusantaraGroup.add(lanternFoot);
  });

  // Sentuhan Gerbang / Pilar Benteng Keraton (Candi Bentar) mengapit gerbang depan (bebas jalur garasi & papan taman)
  [-4.35, 4.35].forEach((bx) => {
    const pillarGrp = new THREE.Group();
    pillarGrp.position.set(bx, 0, 8.25);
    const baseStone = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 1.38), candiStoneDarkMat);
    baseStone.position.y = 0.28;
    pillarGrp.add(baseStone);
    const bodyBrick = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.85, 1.06), keratonBrickMat);
    bodyBrick.position.y = 1.48;
    pillarGrp.add(bodyBrick);
    const goldBelt = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 1.14), mustakaGoldMat);
    goldBelt.position.y = 2.18;
    pillarGrp.add(goldBelt);
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.18), candiStoneDarkMat);
    tier1.position.y = 2.54;
    pillarGrp.add(tier1);
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.84), keratonBrickMat);
    tier2.position.y = 2.88;
    pillarGrp.add(tier2);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), mustakaGoldMat);
    finial.position.y = 3.36;
    finial.rotation.y = Math.PI / 4;
    pillarGrp.add(finial);
    const torchCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), pendopoLanternGlowMat);
    torchCore.position.set(0, 2.72, 0.64);
    pillarGrp.add(torchCore);
    pendopoNusantaraGroup.add(pillarGrp);
  });

  // Paviliun Kendaraan / Garasi Kerajaan Beratap Limasan + Kolom Ukir + Lentera
  const garageJogloTrim = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.24, 6.45), royalTeakCarvedMat);
  garageJogloTrim.position.set(8.1, 3.38, -3.95);
  pendopoNusantaraGroup.add(garageJogloTrim);

  const garageJogloRoof = new THREE.Mesh(new THREE.ConeGeometry(4.25, 1.75, 4), jogloTileMat);
  garageJogloRoof.position.set(8.1, 4.34, -3.95);
  garageJogloRoof.rotation.y = Math.PI / 4;
  garageJogloRoof.scale.set(0.95, 1, 1.24);
  pendopoNusantaraGroup.add(garageJogloRoof);

  const garageMustaka = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mustakaGoldMat);
  garageMustaka.position.set(8.1, 5.26, -3.95);
  pendopoNusantaraGroup.add(garageMustaka);

  [6.15, 10.05].forEach((gx) => {
    const gUmpak = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.42), candiStoneDarkMat);
    gUmpak.position.set(gx, 0.17, -0.78);
    pendopoNusantaraGroup.add(gUmpak);
    const gCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.05, 0.24), royalTeakCarvedMat);
    gCol.position.set(gx, 1.82, -0.78);
    pendopoNusantaraGroup.add(gCol);
  });
  const garagePendopoBeam = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.22, 0.28), teakDarkMat);
  garagePendopoBeam.position.set(8.1, 3.24, -0.78);
  pendopoNusantaraGroup.add(garagePendopoBeam);
  const garageLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    pendopoLanternGlowMat
  );
  garageLantern.position.set(8.1, 2.9, -0.76);
  pendopoNusantaraGroup.add(garageLantern);

  // =========================================================================
  // PITA DINDING BAWAH MENYAMBUNG PENUH (Seamless Lower-Wall Wrap — v2.7.4)
  // Menggantikan 8 bingkai lukisan terpisah menjadi pita dinding bawah kontinu (~1.62m–1.84m)
  // 100% mengikuti konsep tembok pagar personalisasi: UV berkelanjutan (`RepeatWrapping`,
  // rasio 2:1 seragam tanpa gepeng), bebas z-fighting, terpotong bersih hanya di bukaan
  // pintu utama/tangga, pintu dapur Lt. 1, & pintu garasi, dan tetap klik-interaktif!
  // =========================================================================
  const seamlessLowerWallMaterials = [];

  const seamlessWallHitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  houseDisposables.push(seamlessWallHitboxMat);

  /**
   * Membuat `BufferGeometry` pita melengkung/lurus kontinu sepanjang polyline titik 2D `(x, z)`
   * (urutan berlawanan jarum jam dilihat dari atas agar muka +normal menghadap KELUAR & UV kiri->kanan normal).
   */
  function createSeamlessRibbonGeometry(points2D, baseY, height, uStart, tileWorldWidth) {
    const n = points2D.length;
    const positions = [];
    const uvs = [];
    const indices = [];

    let dist = 0;
    for (let i = 0; i < n; i += 1) {
      const [x, z] = points2D[i];
      if (i > 0) {
        const [px, pz] = points2D[i - 1];
        dist += Math.hypot(x - px, z - pz);
      }
      const u = uStart + dist / tileWorldWidth;
      positions.push(x, baseY, z);
      uvs.push(u, 0);
      positions.push(x, baseY + height, z);
      uvs.push(u, 1);

      if (i < n - 1) {
        const b0 = i * 2;
        const t0 = b0 + 1;
        const b1 = b0 + 2;
        const t1 = b0 + 3;
        indices.push(b0, b1, t1, b0, t1, t0);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    houseDisposables.push(geo);
    return { geo, totalLength: dist, uEnd: uStart + dist / tileWorldWidth };
  }

  /**
   * Membuat poligon sudut melingkar halus untuk pita dinding bawah kapsul/kubah (CCW dari atas).
   */
  function sampleCornerArcPoints(cx, cz, radius, startAngle, endAngle, segments = 6) {
    const pts = [];
    for (let i = 0; i <= segments; i += 1) {
      const a = startAngle + (endAngle - startAngle) * (i / segments);
      pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
    }
    return pts;
  }

  /**
   * Menambahkan Pita Dinding Bawah Menyambung Penuh ke model rumah (persegi maupun berkurva kapsul/kubah).
   * - `cornerRadius = 0` -> siku 90° rapat keliling bangunan persegi (`pendopo-nusantara`, `studio-bengkel`, `sawah-kebun`, `kabin-pegunungan`).
   * - `cornerRadius > 0` -> lengkungan sudut silindris/melingkar mulus (`kota-teknologi`, `oasis-gurun`).
   */
  function addSeamlessLowerWallWrapToModel(
    targetModelGroup,
    {
      groupName = 'model-seamless-lower-wall',
      baseY = 0.06,
      bandHeight = 1.62,
      wallOffset = 0.115,
      outerHalfX = 6.175 + 0.115,
      frontZ = 0.175 + 0.115,
      backZ = -9.675 - 0.115,
      garageEastX = 10.2 + 0.115,
      garageFrontZ = -1.18,
      garageBackZ = -6.8 - 0.115,
      frontGapHalfX = 2.1,
      kitchenGapMinZ = -5.88,
      kitchenGapMaxZ = -3.92,
      cornerRadius = 0,
      cornerSegments = 7,
      defaultColorHex = 0xcbd5e1,
      plinthMat = teakDarkMat,
      copingMat = teakDarkMat,
      trimAccentMat = null,
      highlightColor = 0xf59e0b,
      frontLabel = '🖼️ Dinding Bawah Depan (Papan Taman & Gambar Pagar)',
      sideLabel = '🖼️ Pita Dinding Bawah Keliling (Galeri & Gambar Pagar)',
    } = {}
  ) {
    const wrapGroup = new THREE.Group();
    wrapGroup.name = groupName;

    const ox = outerHalfX || 6.175 + wallOffset;
    const fz = frontZ ?? 0.175 + wallOffset;
    const bz = backZ ?? -9.675 - wallOffset;
    const gex = garageEastX || 10.2 + wallOffset;
    const gfz = garageFrontZ;
    const gbz = garageBackZ ?? -6.8 - wallOffset;
    const r = Math.max(0, Number(cornerRadius) || 0);
    const tileWorldWidth = bandHeight * 2.0; // Tepat rasio 512×256 (2:1) agar gambar personalisasi 0% distorsi!

    const wrapMat = new THREE.MeshStandardMaterial({
      color: defaultColorHex,
      roughness: 0.52,
      metalness: 0.06,
      side: THREE.FrontSide,
    });
    houseDisposables.push(wrapMat);
    seamlessLowerWallMaterials.push({ mat: wrapMat, defaultColorHex });

    // Buat daftar jalur kontinu (terpotong bersih HANYA di Pintu Utama, Pintu Garasi, & Pintu Dapur Lt. 1)
    const chains = [];

    // 1) Jalur Depan Kanan → (sudut depan-timur) → Timur Depan (berakhir di tepi Pintu Garasi)
    if (r > 0) {
      const frArc = sampleCornerArcPoints(ox - r, fz - r, r, Math.PI / 2, 0, cornerSegments);
      chains.push({
        slotId: 'papan-taman',
        label: frontLabel,
        points: [[frontGapHalfX, fz], ...frArc, [ox, gfz]],
      });
    } else {
      chains.push({
        slotId: 'papan-taman',
        label: frontLabel,
        points: [
          [frontGapHalfX, fz],
          [ox, fz],
          [ox, gfz],
        ],
      });
    }

    // 2) Jalur Garasi Timur → Garasi Belakang → Timur Belakang → (sudut belakang-timur) → Belakang Penuh → (sudut belakang-barat) → Barat Belakang (berakhir di Pintu Dapur)
    const mainBackChainPts = [];
    mainBackChainPts.push([gex, gfz]);
    if (r > 0) {
      const gBackR = Math.min(r * 0.65, 0.85);
      mainBackChainPts.push(
        ...sampleCornerArcPoints(gex - gBackR, gbz + gBackR, gBackR, 0, -Math.PI / 2, 5)
      );
      mainBackChainPts.push([ox, gbz]);
      mainBackChainPts.push(
        ...sampleCornerArcPoints(ox - r, bz + r, r, 0, -Math.PI / 2, cornerSegments)
      );
      mainBackChainPts.push(
        ...sampleCornerArcPoints(-ox + r, bz + r, r, -Math.PI / 2, -Math.PI, cornerSegments)
      );
      mainBackChainPts.push([-ox, kitchenGapMinZ]);
    } else {
      mainBackChainPts.push([gex, gbz], [ox, gbz], [ox, bz], [-ox, bz], [-ox, kitchenGapMinZ]);
    }
    chains.push({
      slotId: 'galeri-dinding',
      label: sideLabel,
      points: mainBackChainPts,
    });

    // 3) Jalur Barat Depan (mulai dari sisi depan Pintu Dapur) → (sudut depan-barat) → Depan Kiri (berakhir di Pintu Utama)
    if (r > 0) {
      const flArc = sampleCornerArcPoints(-ox + r, fz - r, r, Math.PI, Math.PI / 2, cornerSegments);
      chains.push({
        slotId: 'papan-taman',
        label: frontLabel,
        points: [[-ox, kitchenGapMaxZ], ...flArc, [-frontGapHalfX, fz]],
      });
    } else {
      chains.push({
        slotId: 'papan-taman',
        label: frontLabel,
        points: [
          [-ox, kitchenGapMaxZ],
          [-ox, fz],
          [-frontGapHalfX, fz],
        ],
      });
    }

    // Bangun segmen kontinu + plinth tipis bawah + lis topi atas + hitbox DoubleSide interaktif
    let uCursor = 0;
    const plinthH = 0.08;
    const copingH = 0.075;
    const trimOut = 0.022;

    const offsetPolylineOutward = (pts, delta) => {
      // Geser polyline sedikit keluar sesuai normal tiap segmen agar plinth & coping 0 z-fighting dengan pita
      return pts.map(([x, z], idx) => {
        let nx = 0;
        let nz = 0;
        if (idx > 0) {
          const [px, pz] = pts[idx - 1];
          const dx = x - px;
          const dz = z - pz;
          const l = Math.hypot(dx, dz) || 1;
          nx += -dz / l;
          nz += dx / l;
        }
        if (idx < pts.length - 1) {
          const [qx, qz] = pts[idx + 1];
          const dx = qx - x;
          const dz = qz - z;
          const l = Math.hypot(dx, dz) || 1;
          nx += -dz / l;
          nz += dx / l;
        }
        const nl = Math.hypot(nx, nz) || 1;
        // Clamp miter agar sudut 90° tetap rapi tepat +delta
        const scale = Math.min(1.42, 1 / Math.max(0.7, nl / (idx > 0 && idx < pts.length - 1 ? 2 : 1)));
        return [x + (nx / nl) * delta * scale, z + (nz / nl) * delta * scale];
      });
    };

    chains.forEach((chain) => {
      const chainGroup = new THREE.Group();

      // 1) Muka pita dinding bawah menyambung penuh (UV kontinu 2:1)
      const { geo: ribbonGeo, uEnd } = createSeamlessRibbonGeometry(
        chain.points,
        baseY,
        bandHeight,
        uCursor,
        tileWorldWidth
      );
      uCursor = uEnd;
      const ribbonMesh = new THREE.Mesh(ribbonGeo, wrapMat);
      chainGroup.add(ribbonMesh);

      // 2) Pelat backing tipis di belakang pita (-0.025m) agar tidak pernah terlihat bolong dari sudut miring
      const backPts = offsetPolylineOutward(chain.points, -0.024);
      const { geo: backGeo } = createSeamlessRibbonGeometry(
        [...backPts].reverse(),
        baseY,
        bandHeight,
        0,
        tileWorldWidth
      );
      const backMesh = new THREE.Mesh(backGeo, plinthMat);
      chainGroup.add(backMesh);

      // 3) Plinth dasar & Lis topi atas tipis (seperti tembok pagar personalisasi, 0 bingkai lukisan vertikal!)
      const trimPts = offsetPolylineOutward(chain.points, trimOut);
      const { geo: plinthGeo } = createSeamlessRibbonGeometry(
        trimPts,
        Math.max(0.01, baseY - plinthH + 0.02),
        plinthH,
        0,
        tileWorldWidth
      );
      chainGroup.add(new THREE.Mesh(plinthGeo, plinthMat));

      const { geo: copingGeo } = createSeamlessRibbonGeometry(
        trimPts,
        baseY + bandHeight - 0.015,
        copingH,
        0,
        tileWorldWidth
      );
      chainGroup.add(new THREE.Mesh(copingGeo, copingMat));

      if (trimAccentMat) {
        const accentPts = offsetPolylineOutward(chain.points, trimOut + 0.01);
        const { geo: accentGeo } = createSeamlessRibbonGeometry(
          accentPts,
          baseY + bandHeight + copingH - 0.02,
          0.045,
          0,
          tileWorldWidth
        );
        chainGroup.add(new THREE.Mesh(accentGeo, trimAccentMat));
      }

      // 4) Hitbox DoubleSide mengikuti seluruh bentangan pita agar bisa diklik di titik mana saja (PC & HP)
      const hitPts = offsetPolylineOutward(chain.points, 0.06);
      const { geo: hitGeo } = createSeamlessRibbonGeometry(
        hitPts,
        baseY,
        bandHeight + 0.06,
        0,
        tileWorldWidth
      );
      const hitMesh = new THREE.Mesh(hitGeo, seamlessWallHitboxMat);
      chainGroup.add(hitMesh);

      registerInteractiveGroup(chainGroup, {
        id: chain.slotId,
        type: 'slot',
        label: chain.label,
        highlightColor,
        isInterior: false,
      });
      wrapGroup.add(chainGroup);
      interactiveObjects.push(chainGroup);
    });

    targetModelGroup.add(wrapGroup);
    return wrapGroup;
  }

  // Terapkan Pita Dinding Bawah Menyambung Penuh ke `pendopo-nusantara` (bebas z-fighting, 0 bingkai lukisan)
  addSeamlessLowerWallWrapToModel(pendopoNusantaraGroup, {
    groupName: 'pendopo-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.6,
    wallOffset: 0.11,
    frontGapHalfX: 2.08,
    defaultColorHex: 0x8c5a32,
    plinthMat: umpakStoneMat,
    copingMat: teakDarkMat,
    trimAccentMat: mustakaGoldMat,
    highlightColor: 0xf59e0b,
    frontLabel: '🏛️ Dinding Bawah Pendopo Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🏛️ Dinding Bawah Pendopo Keliling (Galeri & Gambar Pagar)',
  });

  house.add(pendopoNusantaraGroup);

  // Tekstur & material prosedural Gelombang 2 (digunakan bersama di Pintu Dapur Lt. 1 & 3 siluet model)
  const castleStoneBrickTex = createCastleStoneBrickTexture();
  const castleStoneMat = new THREE.MeshStandardMaterial({
    map: castleStoneBrickTex,
    color: 0xf7f1e5,
    roughness: 0.78,
  });
  const castleTrimStoneMat = new THREE.MeshStandardMaterial({ color: 0xb6a38a, roughness: 0.82 });
  const castleRoofDeckMat = new THREE.MeshLambertMaterial({ color: 0xa6957e });
  const castleBannerBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.62,
  });
  const castleBannerGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.22,
    roughness: 0.36,
    metalness: 0.45,
  });

  const thatchRoofTex = createThatchRoofTexture();
  const sawahThatchMat = new THREE.MeshStandardMaterial({
    map: thatchRoofTex,
    color: 0xf5ebd6,
    roughness: 0.88,
  });
  const sawahWoodMat = new THREE.MeshLambertMaterial({ color: 0x7c4d25 });
  const sawahDarkTimberMat = new THREE.MeshLambertMaterial({ color: 0x4b2c14 });
  const sawahBambooMat = new THREE.MeshLambertMaterial({ color: 0xc5ad72 });
  const sawahRidgeMat = new THREE.MeshLambertMaterial({ color: 0x5d3716 });
  const sawahLanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.78,
    roughness: 0.22,
  });

  const cabinShingleTex = createCabinShingleTexture();
  const cabinShingleMat = new THREE.MeshStandardMaterial({
    map: cabinShingleTex,
    color: 0xdbe5ec,
    roughness: 0.72,
  });
  const cabinLogMat = new THREE.MeshLambertMaterial({ color: 0x6b3f22 });
  const cabinLogTrimMat = new THREE.MeshLambertMaterial({ color: 0x472612 });
  const cabinStoneMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const cabinStoneDarkMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const cabinGlassGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.44,
    roughness: 0.18,
    metalness: 0.12,
  });

  // =========================================================================
  // PINTU AKSES DAPUR LANTAI 1 (Sisi Barat Luar x = -6.20 & Dalam x = -5.78, z = -4.90)
  // Dapat diklik langsung di `tropis-modern`, `pendopo-nusantara`, & reusable untuk 5 model lain!
  // =========================================================================
  const kitchenDoorGroup = new THREE.Group();
  kitchenDoorGroup.name = 'house-kitchen-side-door';
  kitchenDoorGroup.position.set(-6.2, 0, -4.9);
  kitchenDoorGroup.rotation.y = -Math.PI / 2;

  const kitchenStep = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.12, 0.95),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  kitchenStep.position.set(0, 0.06, 0.52);
  kitchenStep.userData.walkable = true;
  kitchenDoorGroup.add(kitchenStep);
  walkableObjects.push(kitchenStep);

  const kitchenLeafBaseMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.58 });
  const kitchenRecessMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.42,
    roughness: 0.3,
  });
  const kitchenRecess = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.34, 0.05), kitchenRecessMat);
  kitchenRecess.position.set(0, 1.24, 0.03);
  kitchenDoorGroup.add(kitchenRecess);

  const kitchenLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.3, 0.08), kitchenLeafBaseMat);
  kitchenLeaf.position.set(-0.08, 1.24, 0.11);
  kitchenLeaf.rotation.y = 0.18;
  kitchenDoorGroup.add(kitchenLeaf);

  const kitchenHandle = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), extBrassMat);
  kitchenHandle.position.set(0.36, 1.15, 0.18);
  kitchenDoorGroup.add(kitchenHandle);

  // Gaya 1: Pintu Dapur Minimalis Kaca (`tropis-modern`)
  const kitchenDoorTropis = new THREE.Group();
  const ktFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  [-0.66, 0.66].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.48, 0.2), ktFrameMat);
    col.position.set(sx, 1.24, 0.08);
    kitchenDoorTropis.add(col);
  });
  const ktTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.22), ktFrameMat);
  ktTop.position.set(0, 2.46, 0.08);
  kitchenDoorTropis.add(ktTop);
  const ktCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.12, 0.88), modConcreteWhiteMat);
  ktCanopy.position.set(0, 2.74, 0.38);
  kitchenDoorTropis.add(ktCanopy);
  const ktSconce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.1), modCoveGlowMat);
  ktSconce.position.set(0.84, 2.08, 0.08);
  kitchenDoorTropis.add(ktSconce);
  kitchenDoorGroup.add(kitchenDoorTropis);

  // Gaya 2: Pintu Dapur Pawon Keraton (`pendopo-nusantara`)
  const kitchenDoorPendopo = new THREE.Group();
  [-0.68, 0.68].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.48, 0.22), royalTeakCarvedMat);
    col.position.set(sx, 1.24, 0.09);
    kitchenDoorPendopo.add(col);
  });
  const kpLintel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.2, 0.24), teakDarkMat);
  kpLintel.position.set(0, 2.48, 0.1);
  kitchenDoorPendopo.add(kpLintel);
  const kpGold = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.26), mustakaGoldMat);
  kpGold.position.set(0, 2.48, 0.11);
  kitchenDoorPendopo.add(kpGold);
  const kpEave = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.96), jogloTileMat);
  kpEave.position.set(0, 2.8, 0.36);
  kpEave.rotation.x = 0.24;
  kitchenDoorPendopo.add(kpEave);
  const kpLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), pendopoLanternGlowMat);
  kpLantern.position.set(0.84, 2.18, 0.24);
  kitchenDoorPendopo.add(kpLantern);
  kitchenDoorPendopo.visible = false;
  kitchenDoorGroup.add(kitchenDoorPendopo);

  // Gaya 3: Pintu Dapur Lengkung Kastil Batu (`studio-bengkel` — v2.7.3)
  const kitchenDoorCastle = new THREE.Group();
  [-0.72, 0.72].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.02, 0.24), castleStoneMat);
    col.position.set(sx, 1.01, 0.09);
    kitchenDoorCastle.add(col);
  });
  const kcArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.12, 8, 16, Math.PI),
    castleStoneMat
  );
  kcArch.position.set(0, 1.98, 0.11);
  kcArch.scale.set(1.0, 0.72, 1.0);
  kitchenDoorCastle.add(kcArch);
  const kcKeystone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.26), castleTrimStoneMat);
  kcKeystone.position.set(0, 2.52, 0.12);
  kitchenDoorCastle.add(kcKeystone);
  const kcCorbelHood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.72), castleTrimStoneMat);
  kcCorbelHood.position.set(0, 2.8, 0.26);
  kitchenDoorCastle.add(kcCorbelHood);
  const kcTorchCup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.2, 6), extCastleIronMat);
  kcTorchCup.position.set(0.96, 2.04, 0.2);
  kitchenDoorCastle.add(kcTorchCup);
  const kcTorchFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), castleTorchGlowMat);
  kcTorchFlame.position.set(0.96, 2.24, 0.2);
  kitchenDoorCastle.add(kcTorchFlame);
  kitchenDoorCastle.visible = false;
  kitchenDoorGroup.add(kitchenDoorCastle);

  // Gaya 4: Pintu Dapur Tungku Gubuk Panggung (`sawah-kebun` — v2.7.3)
  const kitchenDoorSawah = new THREE.Group();
  [-0.68, 0.68].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 2.48, 7), sawahBambooMat);
    pole.position.set(sx, 1.24, 0.1);
    kitchenDoorSawah.add(pole);
  });
  const ksTopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.66, 7), sawahBambooMat);
  ksTopPole.rotation.z = Math.PI / 2;
  ksTopPole.position.set(0, 2.46, 0.11);
  kitchenDoorSawah.add(ksTopPole);
  const ksThatchEave = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.05), sawahThatchMat);
  ksThatchEave.position.set(0, 2.82, 0.42);
  ksThatchEave.rotation.x = 0.26;
  kitchenDoorSawah.add(ksThatchEave);
  const ksLanternCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 5), sawahDarkTimberMat);
  ksLanternCord.position.set(0.86, 2.46, 0.48);
  kitchenDoorSawah.add(ksLanternCord);
  const ksLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 6), sawahLanternGlowMat);
  ksLantern.position.set(0.86, 2.16, 0.48);
  kitchenDoorSawah.add(ksLantern);
  kitchenDoorSawah.visible = false;
  kitchenDoorGroup.add(kitchenDoorSawah);

  // Gaya 5: Pintu Dapur Kabin A-Frame (`kabin-pegunungan` — v2.7.3)
  const kitchenDoorCabin = new THREE.Group();
  [-0.7, 0.7].forEach((sx) => {
    const logPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.48, 7), cabinLogMat);
    logPost.position.set(sx, 1.24, 0.1);
    kitchenDoorCabin.add(logPost);
  });
  const kcbLintel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.72, 7), cabinLogTrimMat);
  kcbLintel.rotation.z = Math.PI / 2;
  kcbLintel.position.set(0, 2.48, 0.11);
  kitchenDoorCabin.add(kcbLintel);
  // Mini gable atap sirap di atas pintu dapur kabin
  const kcbGableL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.96), cabinShingleMat);
  kcbGableL.position.set(-0.5, 2.86, 0.36);
  kcbGableL.rotation.z = 0.42;
  kitchenDoorCabin.add(kcbGableL);
  const kcbGableR = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.96), cabinShingleMat);
  kcbGableR.position.set(0.5, 2.86, 0.36);
  kcbGableR.rotation.z = -0.42;
  kitchenDoorCabin.add(kcbGableR);
  const kcbLantern = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), cabinGlassGlowMat);
  kcbLantern.position.set(0.92, 2.08, 0.18);
  kitchenDoorCabin.add(kcbLantern);
  kitchenDoorCabin.visible = false;
  kitchenDoorGroup.add(kitchenDoorCabin);

  // Gaya 6: Pintu Dapur Sintesis Kapsul Futuristik (`kota-teknologi` — v2.7.4)
  const kitchenDoorTech = new THREE.Group();
  [-0.72, 0.72].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.14, 0.26), extCapsuleWhiteMat);
    col.position.set(sx, 1.07, 0.12);
    kitchenDoorTech.add(col);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.96, 0.3), extCyanLedMat);
    led.position.set(sx, 1.07, 0.14);
    kitchenDoorTech.add(led);
  });
  const ktTechArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.11, 8, 18, Math.PI),
    extCapsuleWhiteMat
  );
  ktTechArch.position.set(0, 2.08, 0.14);
  ktTechArch.scale.set(1.0, 0.62, 1.0);
  kitchenDoorTech.add(ktTechArch);
  const ktTechHood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.92), extCapsuleWhiteMat);
  ktTechHood.position.set(0, 2.78, 0.38);
  kitchenDoorTech.add(ktTechHood);
  const ktTechHoodLed = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.045, 0.06), extCyanLedMat);
  ktTechHoodLed.position.set(0, 2.78, 0.84);
  kitchenDoorTech.add(ktTechHoodLed);
  kitchenDoorTech.visible = false;
  kitchenDoorGroup.add(kitchenDoorTech);

  // Gaya 7: Pintu Dapur Habitat Airlock Mars (`oasis-gurun` — v2.7.4)
  const kitchenDoorOasis = new THREE.Group();
  [-0.74, 0.74].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.12, 0.28), extAirlockMetalMat);
    col.position.set(sx, 1.06, 0.12);
    kitchenDoorOasis.add(col);
  });
  const koArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.13, 7, 10, Math.PI),
    extAirlockMetalMat
  );
  koArch.position.set(0, 2.06, 0.14);
  koArch.scale.set(1.0, 0.64, 1.0);
  kitchenDoorOasis.add(koArch);
  const koHood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.05, 0.32, 10),
    extAirlockDarkMat
  );
  koHood.position.set(0, 2.76, 0.34);
  kitchenDoorOasis.add(koHood);
  const koLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), oasisAirlockGlowMat);
  koLamp.position.set(0.94, 2.06, 0.22);
  kitchenDoorOasis.add(koLamp);
  kitchenDoorOasis.visible = false;
  kitchenDoorGroup.add(kitchenDoorOasis);

  // Gaya 8: Pintu Dapur Reusable Default (fallback)
  const kitchenDoorDefault = new THREE.Group();
  [-0.66, 0.66].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.46, 0.2), trimMat);
    col.position.set(sx, 1.23, 0.08);
    kitchenDoorDefault.add(col);
  });
  const kdTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 0.22), trimMat);
  kdTop.position.set(0, 2.46, 0.08);
  kitchenDoorDefault.add(kdTop);
  kitchenDoorDefault.visible = false;
  kitchenDoorGroup.add(kitchenDoorDefault);

  // Hitbox DoubleSide lega menonjol di depan kusen (tidak tertutup dinding/kusen, responsif PC & HP)
  const kitchenHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 2.8, 0.56),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  kitchenHitbox.position.set(0, 1.4, 0.28);
  kitchenDoorGroup.add(kitchenHitbox);

  const kitchenDoorLabel = createFloatingLabel('🍳 Dapur Lantai 1', '#fb923c');
  kitchenDoorLabel.position.set(0, 3.35, 0.35);
  kitchenDoorLabel.scale.set(2.35, 0.56, 1);
  kitchenDoorLabel.userData.baseY = 3.35;
  kitchenDoorLabel.userData.phase = 2.6;
  kitchenDoorGroup.add(kitchenDoorLabel);
  floatingSprites.push(kitchenDoorLabel);

  const kitchenDoorPortal = registerInteractiveGroup(kitchenDoorGroup, {
    id: 'pintu-dapur-lt1',
    type: 'kitchen-door',
    label: '🍳 Masuk Ruang Dapur Lantai 1',
    highlightColor: 0xfb923c,
    isInterior: false,
  });
  kitchenDoorPortal.userData.labelSprite = kitchenDoorLabel;
  standardHomeSharedGroup.add(kitchenDoorPortal);
  interactiveObjects.push(kitchenDoorPortal);

  // Pintu Akses Dapur dari DALAM ruang tamu (dinding barat dalam x = -5.78, z = -4.90)
  const kitchenInnerDoorGroup = new THREE.Group();
  kitchenInnerDoorGroup.name = 'house-kitchen-inner-door';
  kitchenInnerDoorGroup.position.set(-5.78, 0.05, -4.9);
  kitchenInnerDoorGroup.rotation.y = Math.PI / 2;

  const kiFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.46, 0.12), trimMat);
  kiFrame.position.set(0, 1.23, 0);
  kitchenInnerDoorGroup.add(kiFrame);

  const kiLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 2.28, 0.14), kitchenLeafBaseMat);
  kiLeaf.position.set(0, 1.18, 0.04);
  kitchenInnerDoorGroup.add(kiLeaf);

  const kiHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), extBrassMat);
  kiHandle.position.set(0.42, 1.12, 0.14);
  kitchenInnerDoorGroup.add(kiHandle);

  const kiHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 2.65, 0.45),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  kiHitbox.position.set(0, 1.32, 0.22);
  kitchenInnerDoorGroup.add(kiHitbox);

  const kiLabel = createFloatingLabel('🍳 Pintu Dapur Lt. 1', '#fb923c');
  kiLabel.position.set(0, 2.85, 0.25);
  kiLabel.scale.set(2.05, 0.48, 1);
  kiLabel.userData.baseY = 2.85;
  kiLabel.userData.phase = 3.1;
  kitchenInnerDoorGroup.add(kiLabel);
  floatingSprites.push(kiLabel);

  const kitchenInnerDoorPortal = registerInteractiveGroup(kitchenInnerDoorGroup, {
    id: 'pintu-dapur-lt1-dalam',
    type: 'kitchen-door',
    label: '🍳 Masuk Ruang Dapur Lantai 1',
    highlightColor: 0xfb923c,
    isInterior: true,
  });
  kitchenInnerDoorPortal.userData.labelSprite = kiLabel;
  standardHomeSharedGroup.add(kitchenInnerDoorPortal);
  interactiveObjects.push(kitchenInnerDoorPortal);

  // =========================================================================
  // SUB-MODEL 3: `studio-bengkel` — Benteng / Kastil Batu Kreatif (v2.7.3)
  // Nuansa batu pasir terang-hangat berwibawa dengan 4 menara sudut bermahkota bergerigi (merlons),
  // atap datar benteng + menara Keep tengah, panji biru-emas kreatif (kontras dari Benteng Void Hunter),
  // gerbang lengkung + obor hangat, Perimeter Base Gallery, Dapur Kastil Lt. 1, & Gudang Kereta.
  // =========================================================================
  const studioBengkelGroup = new THREE.Group();
  studioBengkelGroup.name = 'house-model-studio-bengkel';
  studioBengkelGroup.visible = false;

  const studioGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.3,
    roughness: 0.24,
  });

  // Sabuk batu keliling eksterior & penopang dinding batu di atas pita dinding bawah (0 z-fighting)
  addExteriorPerimeterBandTo(studioBengkelGroup, 4.08, 0.28, 0.22, castleTrimStoneMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(studioBengkelGroup, 7.9, 0.34, 0.34, castleTrimStoneMat);

  // Penopang batu (stone buttresses) mengapit fasad depan & belakang tepat di atas pita dinding bawah (y = 1.76..7.82)
  [
    [-2.58, 0.24],
    [2.58, 0.24],
    [-0.1, -9.74],
    [-4.35, -9.74],
    [4.35, -9.74],
  ].forEach(([bx, bz]) => {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.06, 0.28), castleStoneMat);
    buttress.position.set(bx, 4.8, bz);
    studioBengkelGroup.add(buttress);
    const buttressCorbel = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.36), castleTrimStoneMat);
    buttressCorbel.position.set(bx, 1.84, bz);
    studioBengkelGroup.add(buttressCorbel);
  });

  // Pelat teras batu alam kastil di depan gerbang lengkung (walkable — v2.9.3: top y = 0.170m,
  // terpisah tegas +30 mm dari porchFloor [yang juga disembunyikan di studio-bengkel], +120 mm dari houseFloor,
  // +140 mm dari pathway -> 0 bidang koplanar & 0 z-fighting di depan pintu kastil!)
  const castlePorchDeck = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 0.17, 2.25),
    castleTrimStoneMat
  );
  castlePorchDeck.position.set(0, 0.085, 1.215);
  castlePorchDeck.userData.walkable = true;
  studioBengkelGroup.add(castlePorchDeck);
  walkableObjects.push(castlePorchDeck);

  // Atap datar benteng utama (y: 7.98..8.34 — terpisah bersih di atas loftCeiling y=7.94)
  const castleMainRoofDeck = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.36, 10.1),
    castleRoofDeckMat
  );
  castleMainRoofDeck.position.set(0, 8.16, -4.75);
  studioBengkelGroup.add(castleMainRoofDeck);
  obstacleObjects.push(castleMainRoofDeck);

  // Dinding parapet keliling atap datar benteng (4 strip berongga) + deretan merlon bergerigi
  addExteriorPerimeterBandTo(studioBengkelGroup, 8.56, 0.48, 0.28, castleStoneMat);
  for (let mx = -4.6; mx <= 4.61; mx += 1.52) {
    const merlonF = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.48, 0.34), castleStoneMat);
    merlonF.position.set(mx, 9.04, 0.3);
    studioBengkelGroup.add(merlonF);
    const merlonFCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.4), castleTrimStoneMat);
    merlonFCap.position.set(mx, 9.3, 0.3);
    studioBengkelGroup.add(merlonFCap);

    const merlonB = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.48, 0.34), castleStoneMat);
    merlonB.position.set(mx, 9.04, -9.8);
    studioBengkelGroup.add(merlonB);
    const merlonBCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.4), castleTrimStoneMat);
    merlonBCap.position.set(mx, 9.3, -9.8);
    studioBengkelGroup.add(merlonBCap);
  }
  for (let mz = -8.2; mz <= -1.2; mz += 1.72) {
    [-6.3, 6.3].forEach((mx) => {
      const merlonS = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.82), castleStoneMat);
      merlonS.position.set(mx, 9.04, mz);
      studioBengkelGroup.add(merlonS);
      const merlonSCap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.9), castleTrimStoneMat);
      merlonSCap.position.set(mx, 9.3, mz);
      studioBengkelGroup.add(merlonSCap);
    });
  }

  // 4 Menara Sudut (Corner Turrets) dengan korbel & mahkota bergerigi (merlons puncak y = 11.76)
  [
    { cx: -6.28, cz: 0.22, isFront: true },
    { cx: 6.28, cz: 0.22, isFront: true },
    { cx: -6.28, cz: -9.72, isFront: false },
    { cx: 6.28, cz: -9.72, isFront: false },
  ].forEach(({ cx, cz, isFront }) => {
    const turret = new THREE.Group();
    turret.position.set(cx, 0, cz);

    const basePlinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.38, 1.05, 10),
      castleTrimStoneMat
    );
    basePlinth.position.y = 0.525;
    turret.add(basePlinth);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.12, 1.22, 9.2, 10),
      castleStoneMat
    );
    shaft.position.y = 5.62;
    turret.add(shaft);

    const midBand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.24, 0.24, 10),
      castleTrimStoneMat
    );
    midBand.position.y = 4.1;
    turret.add(midBand);

    // Jendela celah menara bercahaya hangat
    [3.1, 6.8].forEach((wy) => {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 0.16), studioGlassMat);
      slit.position.set(0, wy, isFront ? 1.14 : -1.14);
      turret.add(slit);
    });

    // Korbel puncak & drum parapet menara
    const corbel = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.16, 0.42, 10),
      castleTrimStoneMat
    );
    corbel.position.y = 10.42;
    turret.add(corbel);

    const parapetDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.36, 0.56, 10),
      castleStoneMat
    );
    parapetDrum.position.y = 10.91;
    turret.add(parapetDrum);

    const turretCapDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.14, 10),
      castleRoofDeckMat
    );
    turretCapDeck.position.y = 11.02;
    turret.add(turretCapDeck);

    // 8 Merlon mahkota bergerigi mengelilingi puncak menara (top = 11.76)
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.34), castleStoneMat);
      merlon.position.set(Math.cos(angle) * 1.22, 11.47, Math.sin(angle) * 1.22);
      merlon.rotation.y = -angle;
      turret.add(merlon);
    }

    // Panji kreatif biru-emas di kedua menara depan (kontras cerah dari Void Hunter)
    if (isFront) {
      const bannerRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.18, 6),
        castleBannerGoldMat
      );
      bannerRod.rotation.z = Math.PI / 2;
      bannerRod.position.set(0, 9.55, 1.32);
      turret.add(bannerRod);

      const bannerCloth = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 2.35, 0.05),
        castleBannerBlueMat
      );
      bannerCloth.position.set(0, 8.34, 1.32);
      turret.add(bannerCloth);

      const bannerGoldStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 2.15, 0.07),
        castleBannerGoldMat
      );
      bannerGoldStripe.position.set(0, 8.36, 1.33);
      turret.add(bannerGoldStripe);

      const bannerTail = new THREE.Mesh(
        new THREE.ConeGeometry(0.46, 0.52, 4),
        castleBannerBlueMat
      );
      bannerTail.rotation.x = Math.PI;
      bannerTail.rotation.y = Math.PI / 4;
      bannerTail.scale.set(1.0, 1.0, 0.14);
      bannerTail.position.set(0, 6.96, 1.32);
      turret.add(bannerTail);
    }

    studioBengkelGroup.add(turret);
  });

  // Menara Keep / Donjon Tengah (pusat (0, y, -4.75), merlon puncak tepat y = 11.80 -> roof-beacon baseY = 11.84)
  const keepCore = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.4, 5.4), castleStoneMat);
  keepCore.position.set(0, 9.54, -4.75);
  studioBengkelGroup.add(keepCore);

  const keepCornice = new THREE.Mesh(new THREE.BoxGeometry(6.74, 0.26, 5.74), castleTrimStoneMat);
  keepCornice.position.set(0, 10.87, -4.75);
  studioBengkelGroup.add(keepCornice);

  const keepDeck = new THREE.Mesh(new THREE.BoxGeometry(6.32, 0.14, 5.32), castleRoofDeckMat);
  keepDeck.position.set(0, 11.07, -4.75);
  studioBengkelGroup.add(keepDeck);

  // Jendela lengkung hangat pada fasad depan & belakang Menara Keep
  [-1.7, 0, 1.7].forEach((kx) => {
    [ -2.01, -7.49 ].forEach((kz) => {
      const kWin = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.12, 0.12), studioGlassMat);
      kWin.position.set(kx, 9.64, kz);
      studioBengkelGroup.add(kWin);
    });
  });

  // Parapet & Merlon puncak Menara Keep (top tepat y = 11.80)
  [-2.04, -7.46].forEach((kz) => {
    const kParapet = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.36, 0.28), castleStoneMat);
    kParapet.position.set(0, 11.18, kz);
    studioBengkelGroup.add(kParapet);
    for (let mx = -2.6; mx <= 2.61; mx += 1.3) {
      const km = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.32), castleStoneMat);
      km.position.set(mx, 11.58, kz);
      studioBengkelGroup.add(km);
    }
  });
  [-3.2, 3.2].forEach((kx) => {
    const kSideParapet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 5.42), castleStoneMat);
    kSideParapet.position.set(kx, 11.18, -4.75);
    studioBengkelGroup.add(kSideParapet);
    for (let mz = -6.7; mz <= -2.8; mz += 1.3) {
      const km = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.72), castleStoneMat);
      km.position.set(kx, 11.58, mz);
      studioBengkelGroup.add(km);
    }
  });

  // Gudang Kereta / Garasi Kastil Samping (posisi lokal relatif rumah = (8.1, 0, -4.0))
  const castleGarageCornice = new THREE.Mesh(
    new THREE.BoxGeometry(4.78, 0.28, 6.24),
    castleTrimStoneMat
  );
  castleGarageCornice.position.set(8.1, 3.4, -4.0);
  studioBengkelGroup.add(castleGarageCornice);
  const castleGarageParapet = new THREE.Mesh(
    new THREE.BoxGeometry(4.66, 0.3, 6.12),
    castleStoneMat
  );
  castleGarageParapet.position.set(8.1, 3.68, -4.0);
  studioBengkelGroup.add(castleGarageParapet);
  // Merlon atap Gudang Kereta (depan & belakang)
  [6.35, 7.52, 8.68, 9.85].forEach((gx) => {
    [-1.08, -6.92].forEach((gz) => {
      const gm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.36, 0.28), castleStoneMat);
      gm.position.set(gx, 4.0, gz);
      studioBengkelGroup.add(gm);
    });
  });
  // Pilar batu sudut depan Gudang Kereta + lentera besi hangat di atas gerbang garasi
  [6.12, 10.08].forEach((gx) => {
    const gPier = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.3, 0.36), castleTrimStoneMat);
    gPier.position.set(gx, 1.65, -1.04);
    studioBengkelGroup.add(gPier);
  });
  const castleGarageLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    castleTorchGlowMat
  );
  castleGarageLantern.position.set(8.1, 2.95, -0.96);
  studioBengkelGroup.add(castleGarageLantern);

  // Pita Dinding Bawah Menyambung Penuh Kastil Batu (bebas z-fighting, 0 bingkai lukisan)
  addSeamlessLowerWallWrapToModel(studioBengkelGroup, {
    groupName: 'castle-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.62,
    wallOffset: 0.115,
    frontGapHalfX: 2.22,
    defaultColorHex: 0xb8a995,
    plinthMat: castleTrimStoneMat,
    copingMat: castleTrimStoneMat,
    highlightColor: 0x3b82f6,
    frontLabel: '🏰 Dinding Bawah Kastil Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🏰 Dinding Bawah Kastil Keliling (Galeri & Gambar Pagar)',
  });

  house.add(studioBengkelGroup);

  // =========================================================================
  // SUB-MODEL 4: `sawah-kebun` — Gubuk / Saung Panggung Kayu & Tangga (v2.7.3)
  // Bangunan panggung tradisional di atas tiang kayu/bambu kokoh dengan tangga kayu beranak-tangga jelas,
  // atap miring rumbia/ijuk prosedural bercucuran lebar, lentera bambu gantung, Perimeter Base Gallery,
  // Dapur Tungku Lt. 1, & Lumbung Alat — portal 360° Sumatra tetap 100% lega.
  // =========================================================================
  const sawahKebunGroup = new THREE.Group();
  sawahKebunGroup.name = 'house-model-sawah-kebun';
  sawahKebunGroup.visible = false;

  const sawahUmpakMat = new THREE.MeshLambertMaterial({ color: 0x64748b });

  // Sabuk balok kayu panggung tepat di atas pita dinding bawah (y = 1.74) & sabuk atas (0 z-fighting)
  addExteriorPerimeterBandTo(sawahKebunGroup, 1.74, 0.14, 0.18, sawahWoodMat, {
    frontGapHalfX: 2.15,
  });
  addExteriorPerimeterBandTo(sawahKebunGroup, 4.06, 0.22, 0.18, sawahBambooMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(sawahKebunGroup, 7.88, 0.28, 0.32, sawahWoodMat);

  // Tiang umpak sudut panggung kokoh di keempat sudut luar bangunan (bebas jalur pita dinding bawah)
  [
    [-6.36, 0.32],
    [6.36, 0.32],
    [-6.36, -9.82],
    [6.36, -9.82],
  ].forEach(([px, pz]) => {
    const umpak = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 7), sawahUmpakMat);
    umpak.position.set(px, 0.12, pz);
    sawahKebunGroup.add(umpak);
    const stiltPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.72, 7), sawahDarkTimberMat);
    stiltPost.position.set(px, 0.9, pz);
    sawahKebunGroup.add(stiltPost);
  });

  // Kolom kayu-bambu vertikal sudut tinggi
  [
    [-6.16, 0.16],
    [6.16, 0.16],
    [-6.16, -9.66],
    [6.16, -9.66],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 7.86, 7), sawahWoodMat);
    post.position.set(cx, 3.93, cz);
    sawahKebunGroup.add(post);
  });

  // Beranda Panggung Kayu Depan di atas tiang panggung & silang kayu (z = 0.2..2.45, walkable)
  const sawahVerandaDeck = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 0.16, 2.3),
    sawahWoodMat
  );
  sawahVerandaDeck.position.set(0, 0.34, 1.32);
  sawahVerandaDeck.userData.walkable = true;
  sawahKebunGroup.add(sawahVerandaDeck);
  walkableObjects.push(sawahVerandaDeck);

  // Tiang panggung depan beranda + palang silang bambu di bawah dek kiri & kanan (bebas tangga tengah)
  [-5.95, -4.1, -2.2, 2.2, 4.1, 5.95].forEach((px) => {
    const fUmpak = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.18, 7), sawahUmpakMat);
    fUmpak.position.set(px, 0.09, 2.28);
    sawahKebunGroup.add(fUmpak);
    const fStilt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.44, 7), sawahDarkTimberMat);
    fStilt.position.set(px, 0.22, 2.28);
    sawahKebunGroup.add(fStilt);
  });
  [-4.1, 4.1].forEach((bx) => {
    const underBeam = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.12, 0.14), sawahDarkTimberMat);
    underBeam.position.set(bx, 0.22, 2.26);
    sawahKebunGroup.add(underBeam);
  });

  // Tangga Kayu Beranak-Tangga Jelas di depan (x: -1.95..+1.95, z: 2.45..4.15 — 100% lega dari portal Sumatra & Papan Taman!)
  const sawahStairSpecs = [
    { z: 3.95, y: 0.07, h: 0.1, d: 0.46 },
    { z: 3.48, y: 0.14, h: 0.12, d: 0.48 },
    { z: 3.01, y: 0.21, h: 0.14, d: 0.48 },
    { z: 2.55, y: 0.28, h: 0.14, d: 0.46 },
  ];
  sawahStairSpecs.forEach((st) => {
    const tread = new THREE.Mesh(new THREE.BoxGeometry(3.85, st.h, st.d), sawahWoodMat);
    tread.position.set(0, st.y, st.z);
    tread.userData.walkable = true;
    sawahKebunGroup.add(tread);
    walkableObjects.push(tread);

    const noseBamboo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 3.88, 6),
      sawahBambooMat
    );
    noseBamboo.rotation.z = Math.PI / 2;
    noseBamboo.position.set(0, st.y + st.h / 2, st.z + st.d / 2 - 0.03);
    sawahKebunGroup.add(noseBamboo);
  });
  // Pipi tangga (stringers) & pegangan tangga bambu kiri-kanan
  [-2.02, 2.02].forEach((sx) => {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 2.05), sawahDarkTimberMat);
    stringer.position.set(sx, 0.22, 3.28);
    stringer.rotation.x = 0.16;
    sawahKebunGroup.add(stringer);

    const stairPostFront = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.96, 6), sawahBambooMat);
    stairPostFront.position.set(sx, 0.48, 4.08);
    sawahKebunGroup.add(stairPostFront);

    const stairHandrail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.05, 6), sawahBambooMat);
    stairHandrail.rotation.x = Math.PI / 2 + 0.18;
    stairHandrail.position.set(sx, 1.06, 3.18);
    sawahKebunGroup.add(stairHandrail);
  });

  // Tiang beranda bambu & pagar teras samping (pilar terbuka lebar ±2.25 agar pintu & plang nama 100% lega)
  [-5.85, -4.1, -2.25, 2.25, 4.1, 5.85].forEach((px) => {
    const bCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.66, 7), sawahBambooMat);
    bCol.position.set(px, 2.7, 2.24);
    sawahKebunGroup.add(bCol);
  });
  [-4.05, 4.05].forEach((rx) => {
    [1.22, 0.84].forEach((ry, idx) => {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 3.55, 6),
        idx === 0 ? sawahBambooMat : sawahWoodMat
      );
      rail.rotation.z = Math.PI / 2;
      rail.position.set(rx, ry, 2.24);
      sawahKebunGroup.add(rail);
    });
  });

  // Kanopi serambi beranda atap rumbia lebar & 4 lentera bambu gantung hangat
  const sawahVerandaBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 12.6, 7),
    sawahWoodMat
  );
  sawahVerandaBeam.rotation.z = Math.PI / 2;
  sawahVerandaBeam.position.set(0, 4.92, 2.24);
  sawahKebunGroup.add(sawahVerandaBeam);

  const sawahVerandaRoof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.22, 3.15), sawahThatchMat);
  sawahVerandaRoof.position.set(0, 5.26, 1.48);
  sawahVerandaRoof.rotation.x = 0.22;
  sawahKebunGroup.add(sawahVerandaRoof);

  [-4.95, -2.85, 2.85, 4.95].forEach((lx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 5), sawahDarkTimberMat);
    cord.position.set(lx, 4.5, 2.22);
    sawahKebunGroup.add(cord);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 7), sawahBambooMat);
    lCap.position.set(lx, 4.14, 2.22);
    sawahKebunGroup.add(lCap);
    const lCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.34, 7),
      sawahLanternGlowMat
    );
    lCore.position.set(lx, 3.9, 2.22);
    sawahKebunGroup.add(lCore);
    const lRim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.08, 7), sawahDarkTimberMat);
    lRim.position.set(lx, 3.7, 2.22);
    sawahKebunGroup.add(lRim);
  });

  // Atap Miring Rumbia/Ijuk Prosedural Lebar (sudut 0.56 rad, cucuran lebar ±7.8m, puncak bubungan tepat y = 12.36 -> roof-beacon baseY = 12.40)
  const sawahRoofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.26, 12.5), sawahThatchMat);
  sawahRoofSlopeL.position.set(-3.9, 9.68, -4.65);
  sawahRoofSlopeL.rotation.z = 0.56;
  sawahKebunGroup.add(sawahRoofSlopeL);
  obstacleObjects.push(sawahRoofSlopeL);

  const sawahRoofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.26, 12.5), sawahThatchMat);
  sawahRoofSlopeR.position.set(3.9, 9.68, -4.65);
  sawahRoofSlopeR.rotation.z = -0.56;
  sawahKebunGroup.add(sawahRoofSlopeR);
  obstacleObjects.push(sawahRoofSlopeR);

  // Dinding segitiga sopi-sopi anyaman kayu depan & belakang di bawah atap rumbia
  const sawahGableShape = new THREE.Shape();
  sawahGableShape.moveTo(-6.2, 0);
  sawahGableShape.lineTo(6.2, 0);
  sawahGableShape.lineTo(0, 4.18);
  sawahGableShape.closePath();
  const sawahGableGeo = new THREE.ExtrudeGeometry(sawahGableShape, { depth: 0.3, bevelEnabled: false });
  [-0.15, -9.65].forEach((gz) => {
    const gable = new THREE.Mesh(sawahGableGeo, sawahWoodMat);
    gable.position.set(0, 7.9, gz);
    sawahKebunGroup.add(gable);
  });

  // Bubungan ijuk/bambu puncak atap (y = 12.18, radius = 0.18 -> puncak tertinggi tepat y = 12.36)
  const sawahRidgeBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 12.8, 8),
    sawahRidgeMat
  );
  sawahRidgeBeam.rotation.x = Math.PI / 2;
  sawahRidgeBeam.position.set(0, 12.18, -4.65);
  sawahKebunGroup.add(sawahRidgeBeam);

  // Silang tanduk bambu tradisional di ujung depan & belakang bubungan (puncak <= 12.32)
  [1.55, -10.85].forEach((rz) => {
    [-1, 1].forEach((dir) => {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.35, 6), sawahBambooMat);
      horn.position.set(dir * 0.26, 11.78, rz);
      horn.rotation.z = -dir * 0.56;
      sawahKebunGroup.add(horn);
    });
  });

  // Lumbung Alat & Garasi Sawah (sisi kanan x = 8.1, z = -4.0, bebas pintu rol & hitbox)
  const garageSawahRoofL = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.2, 7.1), sawahThatchMat);
  garageSawahRoofL.position.set(6.82, 4.18, -3.85);
  garageSawahRoofL.rotation.z = 0.48;
  sawahKebunGroup.add(garageSawahRoofL);
  const garageSawahRoofR = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.2, 7.1), sawahThatchMat);
  garageSawahRoofR.position.set(9.38, 4.18, -3.85);
  garageSawahRoofR.rotation.z = -0.48;
  sawahKebunGroup.add(garageSawahRoofR);
  const garageSawahRidge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 7.25, 7),
    sawahRidgeMat
  );
  garageSawahRidge.rotation.x = Math.PI / 2;
  garageSawahRidge.position.set(8.1, 4.92, -3.85);
  sawahKebunGroup.add(garageSawahRidge);
  [6.12, 10.08].forEach((gx) => {
    const gBambooCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.35, 7), sawahBambooMat);
    gBambooCol.position.set(gx, 1.68, -0.78);
    sawahKebunGroup.add(gBambooCol);
  });
  const garageSawahBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 4.35, 7),
    sawahBambooMat
  );
  garageSawahBeam.rotation.z = Math.PI / 2;
  garageSawahBeam.position.set(8.1, 3.24, -0.78);
  sawahKebunGroup.add(garageSawahBeam);
  const garageSawahLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.1, 0.28, 7),
    sawahLanternGlowMat
  );
  garageSawahLantern.position.set(8.1, 2.94, -0.78);
  sawahKebunGroup.add(garageSawahLantern);

  // Pita Dinding Bawah Menyambung Penuh Gubuk Panggung (bebas z-fighting, 0 bingkai lukisan)
  addSeamlessLowerWallWrapToModel(sawahKebunGroup, {
    groupName: 'sawah-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.6,
    wallOffset: 0.11,
    frontGapHalfX: 2.08,
    defaultColorHex: 0xa68b5b,
    plinthMat: sawahDarkTimberMat,
    copingMat: sawahWoodMat,
    trimAccentMat: sawahBambooMat,
    highlightColor: 0x84cc16,
    frontLabel: '🌾 Dinding Bawah Saung Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🌾 Dinding Bawah Saung Keliling (Galeri & Gambar Pagar)',
  });

  house.add(sawahKebunGroup);

  // =========================================================================
  // SUB-MODEL 5: `kota-teknologi` — Kapsul Kubah Masa Depan (Capsule Dome — v2.7.4)
  // Kontras tajam melengkung ala Capsule Corp terhadap skyline gedung kotak di belakangnya:
  // kubah kapsul elipsoid putih-perak mengilap halus, sabuk cyan neon trim (berpendar saat Sore/Malam),
  // 8 jendela porthole bercahaya, dek pijakan melingkar modern, puncak menara antena komunikasi ramping
  // (puncak tertinggi y = 16.74 -> roof-beacon baseY = 16.78), hanggar Garasi Hover, Dapur Sintesis Lt. 1,
  // serta Pita Dinding Bawah Menyambung Melengkung (UV kontinu 2:1, 0 z-fighting, 0 bingkai lukisan).
  // Ruang dalam Lantai 1 & Lantai 2 100% lapang tanpa potongan geometri kubah!
  // =========================================================================
  const kotaTeknologiGroup = new THREE.Group();
  kotaTeknologiGroup.name = 'house-model-kota-teknologi';
  kotaTeknologiGroup.visible = false;

  const techCapsuleShellMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.22,
    metalness: 0.24,
  });
  const techCapsuleRibMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.45,
  });
  const techDarkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.62,
  });
  const techPortholeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.56,
    roughness: 0.14,
    metalness: 0.2,
  });
  const techAccentGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.78,
    roughness: 0.16,
  });

  // 1) Dek Pijakan Melingkar Modern 2 Tingkat di Depan Gerbang Masuk (walkable, bebas papan taman & portal Sumatra)
  const techDeckOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.62, 0.1, 24, 1, false, -Math.PI * 0.5, Math.PI),
    techCapsuleShellMat
  );
  techDeckOuter.position.set(0, 0.05, 0.22);
  techDeckOuter.userData.walkable = true;
  kotaTeknologiGroup.add(techDeckOuter);
  walkableObjects.push(techDeckOuter);

  const techDeckInner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.7, 0.14, 22, 1, false, -Math.PI * 0.5, Math.PI),
    techCapsuleRibMat
  );
  techDeckInner.position.set(0, 0.08, 0.22);
  techDeckInner.userData.walkable = true;
  kotaTeknologiGroup.add(techDeckInner);
  walkableObjects.push(techDeckInner);

  const techDeckNeonArc = new THREE.Mesh(
    new THREE.TorusGeometry(3.52, 0.045, 8, 28, Math.PI),
    techAccentGlowMat
  );
  techDeckNeonArc.rotation.x = Math.PI / 2;
  techDeckNeonArc.position.set(0, 0.11, 0.22);
  kotaTeknologiGroup.add(techDeckNeonArc);

  // 2) Kulit Kapsul Bawah Putih-Perak (y = 1.92..4.76) dengan sudut membulat lembut + sabuk cyan (0 z-fighting, bebas pintu/plang/dapur/garasi)
  // Sabuk atas dinding bawah (y = 1.94..4.76) dibalut selubung putih-perak bersih di luar dinding kotak
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 3.36, 2.82, 0.16, techCapsuleShellMat, {
    frontGapHalfX: 2.38,
  });
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 4.7, 0.12, 0.22, techCapsuleRibMat, {
    frontGapHalfX: 2.48,
  });
  // Pilar kapsul melengkung di keempat sudut luar (digeser ke luar sudut dinding agar 0% masuk ruang dalam Lt. 1 & Lt. 2 — v2.7.5)
  [
    [-6.48, 0.48],
    [6.48, 0.48],
    [-6.48, -9.98],
    [6.48, -9.98],
  ].forEach(([cx, cz]) => {
    const cornerPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 2.86, 14),
      techCapsuleShellMat
    );
    cornerPod.position.set(cx, 3.34, cz);
    kotaTeknologiGroup.add(cornerPod);
    const cornerCyanRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.035, 6, 16),
      techAccentGlowMat
    );
    cornerCyanRing.rotation.x = Math.PI / 2;
    cornerCyanRing.position.set(cx, 3.45, cz);
    kotaTeknologiGroup.add(cornerCyanRing);
  });

  // Sepasang jendela bundar porthole bawah di dinding depan (mengapit gerbang masuk di atas pita dinding bawah)
  [-3.9, 3.9].forEach((px) => {
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 10, 20), techCapsuleRibMat);
    pRing.position.set(px, 2.66, 0.37);
    kotaTeknologiGroup.add(pRing);
    const pNeon = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.032, 6, 20), techAccentGlowMat);
    pNeon.position.set(px, 2.66, 0.41);
    kotaTeknologiGroup.add(pNeon);
    const pGlass = new THREE.Mesh(new THREE.CircleGeometry(0.56, 18), techPortholeGlowMat);
    pGlass.position.set(px, 2.66, 0.4);
    kotaTeknologiGroup.add(pGlass);
  });

  // 3) KUBAH KAPSUL ELIPSOID UTAMA PUTIH-PERAK (y = 4.78 → 13.93, rx = 9.45, ry = 9.15, rz = 7.65)
  // Membungkus 100% seluruh Lantai 2 (sudut terjauh margin aman > 3.7%, 0% geometri memotong ruang dalam Lt. 2!)
  const capsuleMainDome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.505),
    techCapsuleShellMat
  );
  capsuleMainDome.position.set(0, 4.78, -4.75);
  capsuleMainDome.scale.set(9.45, 9.15, 7.65);
  kotaTeknologiGroup.add(capsuleMainDome);
  obstacleObjects.push(capsuleMainDome);

  // Penutup overhang bawah kubah BERLUBANG persegi panjang di tengah (0% masuk ke Lantai 2!)
  const capsuleOverhangSoffit = new THREE.Mesh(
    createHollowEllipseOverhangGeometry(9.45, 7.65, 6.22, 4.98),
    techCapsuleRibMat
  );
  capsuleOverhangSoffit.position.set(0, 4.77, -4.75);
  kotaTeknologiGroup.add(capsuleOverhangSoffit);

  // Sabuk / Cincin Kapsul Bawah & Tengah + Cyan Neon Trim yang berpendar elegan saat Sore/Malam
  const capsuleBaseBand = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.024, 10, 44),
    techCapsuleRibMat
  );
  capsuleBaseBand.rotation.x = Math.PI / 2;
  capsuleBaseBand.position.set(0, 4.86, -4.75);
  capsuleBaseBand.scale.set(9.5, 7.7, 10.5);
  kotaTeknologiGroup.add(capsuleBaseBand);

  const capsuleBaseCyanRing = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.011, 8, 48),
    techAccentGlowMat
  );
  capsuleBaseCyanRing.rotation.x = Math.PI / 2;
  capsuleBaseCyanRing.position.set(0, 5.04, -4.75);
  capsuleBaseCyanRing.scale.set(9.55, 7.74, 8.0);
  kotaTeknologiGroup.add(capsuleBaseCyanRing);

  const capsuleMidCyanRing = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.01, 8, 44),
    techAccentGlowMat
  );
  capsuleMidCyanRing.rotation.x = Math.PI / 2;
  capsuleMidCyanRing.position.set(0, 8.85, -4.75);
  capsuleMidCyanRing.scale.set(8.56, 6.94, 7.2);
  kotaTeknologiGroup.add(capsuleMidCyanRing);

  // 4 Rusuk lengkung meridian kapsul (depan-belakang & kiri-kanan) untuk siluet futuristik tajam
  [0, Math.PI / 2].forEach((rotY) => {
    const merArch = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.014, 8, 32, Math.PI),
      techCapsuleRibMat
    );
    merArch.position.set(0, 4.78, -4.75);
    merArch.rotation.y = rotY;
    merArch.scale.set(rotY === 0 ? 9.52 : 7.72, 9.22, 9.2);
    kotaTeknologiGroup.add(merArch);
  });

  // 6 Jendela Bundar Porthole Futuristik melingkar di permukaan badan kubah (y = 7.05, menghadap keluar radial!)
  const portholeElevPhi = Math.acos((7.05 - 4.78) / 9.15);
  const pRingR = Math.sin(portholeElevPhi);
  [0.52, -0.52, Math.PI / 2, -Math.PI / 2, Math.PI - 0.52, -Math.PI + 0.52].forEach((theta) => {
    const px = Math.sin(theta) * 9.48 * pRingR;
    const pz = -4.75 + Math.cos(theta) * 7.68 * pRingR;
    const portGroup = new THREE.Group();
    portGroup.position.set(px, 7.05, pz);
    portGroup.lookAt(px * 2.1, 7.9, -4.75 + (pz + 4.75) * 2.1);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 22), techDarkSteelMat);
    portGroup.add(frame);
    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.045, 8, 22), techAccentGlowMat);
    neonRim.position.z = 0.06;
    portGroup.add(neonRim);
    const glassDisc = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), techPortholeGlowMat);
    glassDisc.position.z = 0.05;
    portGroup.add(glassDisc);
    kotaTeknologiGroup.add(portGroup);
  });

  // 4) Puncak Hub Kubah & Menara Antena Komunikasi Ramping (puncak tertinggi bola suar tepat y = 16.74 -> roof-beacon baseY = 16.78)
  const capsuleApexHub = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 2.25, 0.44, 22),
    techCapsuleRibMat
  );
  capsuleApexHub.position.set(0, 13.86, -4.75);
  kotaTeknologiGroup.add(capsuleApexHub);

  const capsuleApexRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.075, 8, 24),
    techAccentGlowMat
  );
  capsuleApexRing.rotation.x = Math.PI / 2;
  capsuleApexRing.position.set(0, 14.08, -4.75);
  kotaTeknologiGroup.add(capsuleApexRing);

  const capsuleAntennaMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.16, 2.34, 10),
    techDarkSteelMat
  );
  capsuleAntennaMast.position.set(0, 15.24, -4.75);
  kotaTeknologiGroup.add(capsuleAntennaMast);

  [
    { y: 14.88, r: 0.62 },
    { y: 15.56, r: 0.4 },
  ].forEach(({ y, r }) => {
    const disc = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 18), techCapsuleShellMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, y, -4.75);
    kotaTeknologiGroup.add(disc);
  });

  const capsuleApexBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    techAccentGlowMat
  );
  capsuleApexBeacon.position.set(0, 16.52, -4.75);
  kotaTeknologiGroup.add(capsuleApexBeacon);

  // 5) Hanggar Garasi Hover / Kapsul di Sisi Timur (x = 8.26, z = -4.0 — melengkung sepanjang sumbu Z, 100% di luar dinding timur x=6.175 agar 0% bocor ke Lt. 1/Lt. 2 — v2.7.5)
  const garageHoverVault = new THREE.Mesh(
    new THREE.CylinderGeometry(1.98, 1.98, 5.88, 20, 1, false, Math.PI / 2, Math.PI),
    techCapsuleShellMat
  );
  garageHoverVault.rotation.x = Math.PI / 2;
  garageHoverVault.position.set(8.26, 3.28, -4.0);
  garageHoverVault.scale.set(1.0, 1.0, 0.72);
  kotaTeknologiGroup.add(garageHoverVault);

  const garageHoverFrontArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.98, 0.09, 8, 22, Math.PI),
    techAccentGlowMat
  );
  garageHoverFrontArch.position.set(8.26, 3.28, -1.06);
  garageHoverFrontArch.scale.set(1.0, 0.72, 1.0);
  kotaTeknologiGroup.add(garageHoverFrontArch);

  const garageHoverBaseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.14, 0.2, 6.12),
    techCapsuleRibMat
  );
  garageHoverBaseTrim.position.set(8.26, 3.3, -4.0);
  kotaTeknologiGroup.add(garageHoverBaseTrim);

  // 6) Pita Dinding Bawah Menyambung Melengkung (silindris/melingkar halus di sudut kapsul, tinggi 1.78m, 0 z-fighting)
  addSeamlessLowerWallWrapToModel(kotaTeknologiGroup, {
    groupName: 'tech-capsule-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.78,
    wallOffset: 0.34,
    outerHalfX: 6.52,
    frontZ: 0.52,
    backZ: -10.02,
    garageEastX: 10.34,
    garageFrontZ: -1.16,
    garageBackZ: -6.94,
    frontGapHalfX: 2.26,
    kitchenGapMinZ: -5.92,
    kitchenGapMaxZ: -3.88,
    cornerRadius: 1.18,
    cornerSegments: 8,
    defaultColorHex: 0x334155,
    plinthMat: techDarkSteelMat,
    copingMat: techCapsuleRibMat,
    trimAccentMat: techAccentGlowMat,
    highlightColor: 0x06b6d4,
    frontLabel: '🛸 Dinding Bawah Kapsul Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🛸 Pita Dinding Bawah Kapsul Keliling (Galeri & Gambar Pagar)',
  });

  houseDisposables.push(
    techCapsuleShellMat,
    techCapsuleRibMat,
    techDarkSteelMat,
    techPortholeGlowMat,
    techAccentGlowMat
  );
  house.add(kotaTeknologiGroup);

  // =========================================================================
  // SUB-MODEL 6: `kabin-pegunungan` — Kabin Kayu Segitiga Lancip (A-Frame — v2.7.3)
  // Bidang atap segitiga sangat curam (50°) bertekstur sirap gelap hampir menyentuh pondasi batu,
  // fasad kayu gelondongan & dinding kaca segitiga besar berpendar hangat keemasan (Sore/Malam),
  // cerobong batu menjulang, teras dek pinus berpintu terbuka, Perimeter Base Gallery,
  // Dapur Kabin Lt. 1, & Gudang Kayu/Garasi menyatu di bawah lereng A-Frame.
  // =========================================================================
  const kabinPegununganGroup = new THREE.Group();
  kabinPegununganGroup.name = 'house-model-kabin-pegunungan';
  kabinPegununganGroup.visible = false;

  // Sabuk log timber tepat di atas pita dinding bawah (y = 1.74) & lantai atas (ketat di zona bebas pintu, jendela, & plang nama)
  addExteriorPerimeterBandTo(kabinPegununganGroup, 1.74, 0.14, 0.16, cabinLogTrimMat, {
    frontGapHalfX: 2.15,
  });
  addExteriorPerimeterBandTo(kabinPegununganGroup, 3.98, 0.22, 0.14, cabinLogTrimMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(kabinPegununganGroup, 4.92, 0.18, 0.12, cabinLogTrimMat);
  addExteriorPerimeterBandTo(kabinPegununganGroup, 7.36, 0.18, 0.12, cabinLogTrimMat);
  addExteriorPerimeterBandTo(kabinPegununganGroup, 7.88, 0.24, 0.22, cabinLogMat);

  // Kolom gelondongan sudut + tonjolan ujung kayu log (notch ends) khas kabin pegunungan
  [
    [-6.14, 0.14],
    [6.14, 0.14],
    [-6.14, -9.64],
    [6.14, -9.64],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 7.9, 8), cabinLogMat);
    col.position.set(cx, 3.95, cz);
    kabinPegununganGroup.add(col);
    [0.9, 1.75, 2.6, 3.45, 4.55, 5.45, 6.35, 7.25].forEach((ny) => {
      const notchX = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.68, 6), cabinLogTrimMat);
      notchX.rotation.z = Math.PI / 2;
      notchX.position.set(cx + (cx < 0 ? -0.14 : 0.14), ny, cz);
      kabinPegununganGroup.add(notchX);
      const notchZ = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.68, 6), cabinLogTrimMat);
      notchZ.rotation.x = Math.PI / 2;
      notchZ.position.set(cx, ny + 0.16, cz + (cz > -4 ? 0.14 : -0.14));
      kabinPegununganGroup.add(notchZ);
    });
  });

  // BIDANG ATAP SEGITIGA CURAM A-FRAME (sudut 0.87 rad ≈ 50°, puncak centerline y = 15.72, 0 potong interior & garasi!)
  // Sisi kiri menukik tajam hampir menyentuh pondasi batu di x = -12.35, y = 1.08 (ruang jalan x = -8.8 lega 5.07m!)
  const aFrameSlopeL = new THREE.Mesh(new THREE.BoxGeometry(19.15, 0.28, 11.8), cabinShingleMat);
  aFrameSlopeL.position.set(-6.175, 8.4, -4.65);
  aFrameSlopeL.rotation.z = 0.87;
  kabinPegununganGroup.add(aFrameSlopeL);
  obstacleObjects.push(aFrameSlopeL);

  // Sisi kanan menyapu curam menutupi Gudang Kayu/Garasi (x = 6.0..10.2) sampai x = +10.75, y = 2.98 (koridor timur lega!)
  const aFrameSlopeR = new THREE.Mesh(new THREE.BoxGeometry(16.67, 0.28, 11.8), cabinShingleMat);
  aFrameSlopeR.position.set(5.375, 9.35, -4.65);
  aFrameSlopeR.rotation.z = -0.87;
  kabinPegununganGroup.add(aFrameSlopeR);
  obstacleObjects.push(aFrameSlopeR);

  // Sepasang kaki sayap segitiga depan & belakang sisi kanan (z = +0.65 & z = -9.95) agar siluet A-Frame simetris tajam hingga dekat pondasi batu
  [0.65, -9.95].forEach((fz) => {
    const rightWingLeg = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 1.2), cabinShingleMat);
    rightWingLeg.position.set(11.3, 2.32, fz);
    rightWingLeg.rotation.z = -0.87;
    kabinPegununganGroup.add(rightWingLeg);

    // Pondasi batu gunung penyangga kaki A-Frame kiri & kanan
    const leftStonePier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 1.35), cabinStoneMat);
    leftStonePier.position.set(-12.15, 0.62, fz);
    kabinPegununganGroup.add(leftStonePier);

    const rightStonePier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.65, 1.25), cabinStoneMat);
    rightStonePier.position.set(11.45, 0.82, fz);
    kabinPegununganGroup.add(rightStonePier);
  });
  // Pondasi batu penopang ujung bawah kiri di tengah sisi barat (tetap bebas jalan x = -8.8)
  const leftMidPier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 2.2), cabinStoneMat);
  leftMidPier.position.set(-12.15, 0.62, -4.65);
  kabinPegununganGroup.add(leftMidPier);

  // Balok kayu besar A-Frame (bargeboard fascia) di tepi depan & belakang mempertegas garis segitiga lancip
  [1.26, -10.56].forEach((bz) => {
    const fasciaL = new THREE.Mesh(new THREE.BoxGeometry(19.25, 0.34, 0.22), cabinLogTrimMat);
    fasciaL.position.set(-6.175, 8.4, bz);
    fasciaL.rotation.z = 0.87;
    kabinPegununganGroup.add(fasciaL);

    const fasciaR = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.34, 0.22), cabinLogTrimMat);
    fasciaR.position.set(5.96, 8.66, bz);
    fasciaR.rotation.z = -0.87;
    kabinPegununganGroup.add(fasciaR);
  });

  // Balok bubungan puncak lancip A-Frame (y = 15.86, radius = 0.22 -> puncak tertinggi tepat y = 16.08 -> roof-beacon baseY = 16.12)
  const chaletRidge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 12.2, 8),
    cabinLogTrimMat
  );
  chaletRidge.rotation.x = Math.PI / 2;
  chaletRidge.position.set(0, 15.86, -4.65);
  kabinPegununganGroup.add(chaletRidge);

  // DINDING KACA SEGITIGA BESAR BERPENDAR HANGAT KEEMASAN (Depan & Belakang — hidup di Sore/Malam!)
  const aFrameGlassShape = new THREE.Shape();
  aFrameGlassShape.moveTo(-6.15, 0);
  aFrameGlassShape.lineTo(6.15, 0);
  aFrameGlassShape.lineTo(0, 7.28);
  aFrameGlassShape.closePath();
  const aFrameGlassGeo = new THREE.ExtrudeGeometry(aFrameGlassShape, {
    depth: 0.22,
    bevelEnabled: false,
  });
  [0.02, -9.62].forEach((gz) => {
    const triGlass = new THREE.Mesh(aFrameGlassGeo, cabinGlassGlowMat);
    triGlass.position.set(0, 7.92, gz);
    kabinPegununganGroup.add(triGlass);

    // Kusen kayu pinus gelap pembagi dinding kaca segitiga (mullion vertikal & balok horizontal)
    const faceZ = gz > -2 ? 0.26 : -9.66;
    const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.2, 7.32, 0.14), cabinLogTrimMat);
    centerMullion.position.set(0, 11.58, faceZ);
    kabinPegununganGroup.add(centerMullion);

    [-2.4, 2.4].forEach((mx) => {
      const sideMullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.44, 0.14), cabinLogTrimMat);
      sideMullion.position.set(mx, 10.14, faceZ);
      kabinPegununganGroup.add(sideMullion);
    });

    const collarBeamLower = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.22, 0.18), cabinLogTrimMat);
    collarBeamLower.position.set(0, 10.35, faceZ);
    kabinPegununganGroup.add(collarBeamLower);

    const collarBeamUpper = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 0.18), cabinLogTrimMat);
    collarBeamUpper.position.set(0, 12.82, faceZ);
    kabinPegununganGroup.add(collarBeamUpper);
  });

  // Cerobong asap batu pegunungan menjulang di sisi kiri atap (puncak y = 15.35, di bawah apex 16.08)
  const chimneyBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 6.2, 1.22), cabinStoneMat);
  chimneyBase.position.set(-3.8, 12.12, -3.6);
  kabinPegununganGroup.add(chimneyBase);
  const chimneyMidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 1.36), cabinStoneDarkMat);
  chimneyMidTrim.position.set(-3.8, 13.65, -3.6);
  kabinPegununganGroup.add(chimneyMidTrim);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 1.48), cabinStoneDarkMat);
  chimneyCap.position.set(-3.8, 15.22, -3.6);
  kabinPegununganGroup.add(chimneyCap);

  // Teras dek kayu pinus depan (walkable) + pagar log pinus + lentera hangat kabin
  const cabinPineDeck = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.16, 2.25), cabinLogMat);
  cabinPineDeck.position.set(0, 0.08, 1.15);
  cabinPineDeck.userData.walkable = true;
  kabinPegununganGroup.add(cabinPineDeck);
  walkableObjects.push(cabinPineDeck);

  [-5.75, -2.55, 2.55, 5.75].forEach((px) => {
    const deckPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.15, 7), cabinLogTrimMat);
    deckPost.position.set(px, 0.64, 2.12);
    kabinPegununganGroup.add(deckPost);
  });
  [-4.15, 4.15].forEach((rx) => {
    [1.06, 0.62].forEach((ry) => {
      const logRail = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 3.25, 7), cabinLogMat);
      logRail.rotation.z = Math.PI / 2;
      logRail.position.set(rx, ry, 2.12);
      kabinPegununganGroup.add(logRail);
    });
  });
  [-2.55, 2.55].forEach((lx) => {
    const postLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), cabinGlassGlowMat);
    postLamp.position.set(lx, 1.36, 2.12);
    kabinPegununganGroup.add(postLamp);
  });

  // Gudang Kayu & Garasi Kabin (menyatu rapi di bawah lereng kanan A-Frame, bebas pintu rol & hitbox)
  [6.12, 10.08].forEach((gx) => {
    const gLogCol = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 3.28, 7), cabinLogMat);
    gLogCol.position.set(gx, 1.64, -1.04);
    kabinPegununganGroup.add(gLogCol);
  });
  const garageCabinHeader = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 4.25, 7),
    cabinLogTrimMat
  );
  garageCabinHeader.rotation.z = Math.PI / 2;
  garageCabinHeader.position.set(8.1, 3.24, -1.04);
  kabinPegununganGroup.add(garageCabinHeader);
  const garageCabinLantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.3, 0.2),
    cabinGlassGlowMat
  );
  garageCabinLantern.position.set(8.1, 2.94, -0.96);
  kabinPegununganGroup.add(garageCabinLantern);

  // Tumpukan kayu bakar dekoratif di sisi belakang luar garasi (100% bebas jalan & hitbox garasi)
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3 - row; col += 1) {
      const fLog = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 6), cabinLogMat);
      fLog.rotation.z = Math.PI / 2;
      fLog.position.set(8.1, 0.16 + row * 0.22, -7.12 - col * 0.25 - row * 0.12);
      kabinPegununganGroup.add(fLog);
    }
  }

  // Pita Dinding Bawah Menyambung Penuh Kabin A-Frame (bebas z-fighting, 0 bingkai lukisan)
  addSeamlessLowerWallWrapToModel(kabinPegununganGroup, {
    groupName: 'cabin-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.6,
    wallOffset: 0.115,
    frontGapHalfX: 2.1,
    defaultColorHex: 0x6b4423,
    plinthMat: cabinStoneDarkMat,
    copingMat: cabinLogTrimMat,
    highlightColor: 0x10b981,
    frontLabel: '🏔️ Dinding Bawah Kabin Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🏔️ Dinding Bawah Kabin Keliling (Galeri & Gambar Pagar)',
  });

  house.add(kabinPegununganGroup);

  // =========================================================================
  // SUB-MODEL 7: `oasis-gurun` — Kubah Habitat Mars / Bio-Dome Gurun (v2.7.4)
  // Kompleks Kubah Habitat Mars / Bio-Dome pasir-terakota-krem berrusuk geodesik lengkung,
  // menara sensor cuaca puncak (y = 15.72 -> roof-beacon baseY = 15.76), 2 kubah satelit &
  // koridor pipa penghubung bertekanan (pressurized tubes), panel sirip surya miring,
  // pintu ruang kedap udara (airlock) terbuka hangat, Pita Dinding Bawah Menyambung (0 z-fighting),
  // Dapur Habitat Lt. 1, & Garasi Rover Gurun — serasi dengan kolam oasis & portal 360° Sumatra!
  // =========================================================================
  const oasisGurunGroup = new THREE.Group();
  oasisGurunGroup.name = 'house-model-oasis-gurun';
  oasisGurunGroup.visible = false;

  const marsHabitatPanelTex = createMarsHabitatPanelTexture();
  const oasisSandMat = new THREE.MeshStandardMaterial({
    map: marsHabitatPanelTex,
    color: 0xf4dec0,
    roughness: 0.72,
    metalness: 0.08,
  });
  const oasisTerracottaMat = new THREE.MeshStandardMaterial({
    color: 0xc26137,
    roughness: 0.62,
    metalness: 0.18,
  });
  const oasisRibMetalMat = new THREE.MeshStandardMaterial({
    color: 0x7c4e32,
    roughness: 0.48,
    metalness: 0.42,
  });
  const oasisSolarPanelMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.22,
    roughness: 0.24,
    metalness: 0.68,
  });
  const oasisDomeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.52,
    roughness: 0.2,
  });

  // 1) Selubung Dinding Modul Habitat Atas (y = 1.92..4.76) + dek landasan airlock depan (walkable)
  addExteriorPerimeterBandTo(oasisGurunGroup, 3.36, 2.82, 0.16, oasisSandMat, {
    frontGapHalfX: 2.38,
  });
  addExteriorPerimeterBandTo(oasisGurunGroup, 4.7, 0.16, 0.24, oasisRibMetalMat, {
    frontGapHalfX: 2.48,
  });

  // Dek pijakan logam pasir oktagonal depan pintu airlock (walkable, bebas portal & papan taman)
  const oasisAirlockDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.15, 3.4, 0.12, 8, 1, false, -Math.PI * 0.5, Math.PI),
    oasisTerracottaMat
  );
  oasisAirlockDeck.position.set(0, 0.06, 0.22);
  oasisAirlockDeck.userData.walkable = true;
  oasisGurunGroup.add(oasisAirlockDeck);
  walkableObjects.push(oasisAirlockDeck);

  // Pilar penopang komposit sudut luar habitat (digeser ke luar dinding agar 0% masuk ruang dalam Lt. 1 & Lt. 2 — v2.7.5)
  [
    [-6.48, 0.48],
    [6.48, 0.48],
    [-6.48, -9.98],
    [6.48, -9.98],
  ].forEach(([cx, cz]) => {
    const habPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 2.86, 8), oasisTerracottaMat);
    habPillar.position.set(cx, 3.34, cz);
    oasisGurunGroup.add(habPillar);
  });

  // Sepasang jendela pandang habitat miring di depan kiri & kanan (di atas pita dinding bawah)
  [-3.9, 3.9].forEach((wx) => {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.05, 0.18), oasisRibMetalMat);
    winFrame.position.set(wx, 2.66, 0.36);
    oasisGurunGroup.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.8, 0.2), oasisDomeGlowMat);
    winGlass.position.set(wx, 2.66, 0.38);
    oasisGurunGroup.add(winGlass);
  });

  // 2) KUBAH HABITAT UTAMA GEODESIK / BERRUSUK LENGKUNG (y = 4.78 → 13.78, rx = 9.5, ry = 9.0, rz = 7.7)
  // Faset geodesik 14 sisi + 0% geometri memotong ruang interior Lantai 2!
  const marsMainDome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.505),
    oasisSandMat
  );
  marsMainDome.position.set(0, 4.78, -4.75);
  marsMainDome.scale.set(9.5, 9.0, 7.7);
  oasisGurunGroup.add(marsMainDome);
  obstacleObjects.push(marsMainDome);

  // Penutup overhang bawah kubah BERLUBANG persegi panjang di tengah (0% masuk ruang Lantai 2!)
  const marsOverhangSoffit = new THREE.Mesh(
    createHollowEllipseOverhangGeometry(9.5, 7.7, 6.22, 4.98),
    oasisTerracottaMat
  );
  marsOverhangSoffit.position.set(0, 4.77, -4.75);
  oasisGurunGroup.add(marsOverhangSoffit);

  // 8 Rusuk Struktural Lengkung (Geodesic Ribs) & 3 Cincin Lintang Pembentuk Kubah Habitat Mars
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 4;
    const ribRadiusXZ = 1 / Math.hypot(Math.cos(angle) / 9.58, Math.sin(angle) / 7.78);
    const archRib = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.017, 7, 22, Math.PI),
      oasisRibMetalMat
    );
    archRib.position.set(0, 4.78, -4.75);
    archRib.rotation.y = angle;
    archRib.scale.set(ribRadiusXZ, 9.08, 9.0);
    oasisGurunGroup.add(archRib);
  }
  [
    { y: 4.86, sx: 9.56, sz: 7.76, tube: 0.024, mat: oasisTerracottaMat },
    { y: 7.95, sx: 8.95, sz: 7.26, tube: 0.015, mat: oasisRibMetalMat },
    { y: 11.15, sx: 6.72, sz: 5.45, tube: 0.014, mat: oasisRibMetalMat },
  ].forEach(({ y, sx, sz, tube, mat }) => {
    const latRing = new THREE.Mesh(new THREE.TorusGeometry(1, tube, 7, 28), mat);
    latRing.rotation.x = Math.PI / 2;
    latRing.position.set(0, y, -4.75);
    latRing.scale.set(sx, sz, 8.5);
    oasisGurunGroup.add(latRing);
  });

  // Panel kaca bio-dome bercahaya hangat mengelilingi sabuk bawah kubah (y = 6.55)
  const bioPhi = Math.acos((6.55 - 4.78) / 9.0);
  const bioR = Math.sin(bioPhi);
  [0.42, -0.42, Math.PI - 0.42, -Math.PI + 0.42, Math.PI / 2, -Math.PI / 2].forEach((theta) => {
    const bx = Math.sin(theta) * 9.54 * bioR;
    const bz = -4.75 + Math.cos(theta) * 7.74 * bioR;
    const panel = new THREE.Group();
    panel.position.set(bx, 6.55, bz);
    panel.lookAt(bx * 2.1, 7.2, -4.75 + (bz + 4.75) * 2.1);

    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.24, 0.14), oasisRibMetalMat);
    panel.add(pFrame);
    const pGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.96), oasisDomeGlowMat);
    pGlass.position.z = 0.09;
    panel.add(pGlass);
    oasisGurunGroup.add(panel);
  });

  // 3) Kubah Ventilator Puncak & Menara Sensor Cuaca Mars (puncak tertinggi ujung sensor tepat y = 15.72 -> roof-beacon baseY = 15.76)
  const marsApexCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 2.2, 0.42, 12),
    oasisTerracottaMat
  );
  marsApexCollar.position.set(0, 13.76, -4.75);
  oasisGurunGroup.add(marsApexCollar);

  const marsApexCap = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    oasisDomeGlowMat
  );
  marsApexCap.position.set(0, 13.94, -4.75);
  marsApexCap.scale.set(1, 0.42, 1);
  oasisGurunGroup.add(marsApexCap);

  const marsSensorMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.13, 1.24, 8),
    oasisRibMetalMat
  );
  marsSensorMast.position.set(0, 14.94, -4.75);
  oasisGurunGroup.add(marsSensorMast);

  const marsSensorDish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.16, 0.24, 10),
    oasisSandMat
  );
  marsSensorDish.position.set(0.32, 15.12, -4.75);
  marsSensorDish.rotation.z = -0.55;
  oasisGurunGroup.add(marsSensorDish);

  const marsSensorOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    oasisDomeGlowMat
  );
  marsSensorOrb.position.set(0, 15.56, -4.75);
  oasisGurunGroup.add(marsSensorOrb);

  // 4) Kubah Satelit Bio-Pod Barat + Koridor Pipa Penghubung Bertekanan (melintasi tinggi y = 3.95 di atas jalan barat, 100% bebas jalan!)
  const satWestPod = new THREE.Group();
  satWestPod.position.set(-11.4, 0, 0.6);
  const satWestBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 2.1, 1.68, 12),
    oasisTerracottaMat
  );
  satWestBase.position.y = 0.84;
  satWestPod.add(satWestBase);
  const satWestDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    oasisSandMat
  );
  satWestDome.position.y = 1.66;
  satWestPod.add(satWestDome);
  const satWestRibRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.96, 0.08, 6, 16),
    oasisRibMetalMat
  );
  satWestRibRing.rotation.x = Math.PI / 2;
  satWestRibRing.position.y = 1.68;
  satWestPod.add(satWestRibRing);
  const satWestWindow = new THREE.Mesh(new THREE.CircleGeometry(0.54, 12), oasisDomeGlowMat);
  satWestWindow.position.set(0, 1.15, 2.02);
  satWestPod.add(satWestWindow);
  oasisGurunGroup.add(satWestPod);

  // Koridor pipa bertekanan bercincin menghubungkan Kubah Utama (-6.2, 4.2, -1.6) ke Bio-Pod Barat (-11.4, 3.2, 0.6)
  const buildPressurizedTube = (startVec, endVec, radius = 0.56) => {
    const tubeGroup = new THREE.Group();
    const dir = new THREE.Vector3().subVectors(endVec, startVec);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);
    tubeGroup.position.copy(mid);
    tubeGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, len, 12),
      oasisTerracottaMat
    );
    tubeGroup.add(pipe);
    const ringCount = Math.max(3, Math.floor(len / 1.15));
    for (let i = 0; i < ringCount; i += 1) {
      const yOff = -len / 2 + ((i + 0.5) / ringCount) * len;
      const flange = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.05, 0.065, 6, 14),
        oasisRibMetalMat
      );
      flange.rotation.x = Math.PI / 2;
      flange.position.y = yOff;
      tubeGroup.add(flange);
    }
    return tubeGroup;
  };

  // Koridor pipa bertekanan barat tinggi (dimulai bersih di luar dinding barat x=-6.34, aman di atas jalur jalan x=-8.8! — v2.7.5)
  oasisGurunGroup.add(
    buildPressurizedTube(
      new THREE.Vector3(-6.34, 4.18, -1.6),
      new THREE.Vector3(-11.1, 3.65, 0.5),
      0.5
    )
  );
  // Pipa penyangga vertikal turun ke Bio-Pod Barat
  oasisGurunGroup.add(
    buildPressurizedTube(
      new THREE.Vector3(-11.1, 3.65, 0.5),
      new THREE.Vector3(-11.4, 2.35, 0.6),
      0.5
    )
  );

  // 5) Kubah Satelit Garasi Rover Gurun di Timur (x = 8.28, z = -4.0 — 100% di luar dinding timur x=6.175 agar 0% bocor ke Lt. 1/Lt. 2 — v2.7.5)
  const garageOasisBaseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.14, 0.28, 6.12),
    oasisRibMetalMat
  );
  garageOasisBaseTrim.position.set(8.26, 3.34, -4.0);
  oasisGurunGroup.add(garageOasisBaseTrim);

  const garageRoverDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.06, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.52),
    oasisSandMat
  );
  garageRoverDome.position.set(8.28, 3.45, -4.0);
  garageRoverDome.scale.set(0.96, 0.94, 1.24);
  oasisGurunGroup.add(garageRoverDome);

  [0, Math.PI / 2].forEach((ry) => {
    const gRib = new THREE.Mesh(
      new THREE.TorusGeometry(2.08, 0.068, 6, 16, Math.PI),
      oasisRibMetalMat
    );
    gRib.position.set(8.28, 3.45, -4.0);
    gRib.rotation.y = ry;
    gRib.scale.set(ry === 0 ? 0.97 : 1.25, 0.95, 1.0);
    oasisGurunGroup.add(gRib);
  });

  // Pipa bertekanan penghubung Kubah Utama -> Kubah Satelit Garasi Rover (dimulai bersih di luar dinding timur x=6.28, 0% masuk ruang Lt. 2!)
  oasisGurunGroup.add(
    buildPressurizedTube(
      new THREE.Vector3(6.28, 4.35, -4.0),
      new THREE.Vector3(7.68, 4.22, -4.0),
      0.46
    )
  );

  // 6) Panel Sirip Surya Miring (Solar Wing Arrays) di bahu belakang kubah & belakang garasi rover
  const buildSolarWing = (x, y, z, rotY = 0, tiltX = 0.44, w = 3.2, h = 1.65) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y, z);
    sGroup.rotation.y = rotY;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.25, 6), oasisRibMetalMat);
    strut.position.y = -0.45;
    sGroup.add(strut);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.08, h + 0.16), oasisRibMetalMat);
    frame.rotation.x = tiltX;
    sGroup.add(frame);
    const cells = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, h), oasisSolarPanelMat);
    cells.rotation.x = tiltX;
    sGroup.add(cells);
    return sGroup;
  };
  oasisGurunGroup.add(buildSolarWing(-5.8, 10.1, -9.2, -0.35, 0.46, 3.4, 1.75));
  oasisGurunGroup.add(buildSolarWing(5.8, 10.1, -9.2, 0.35, 0.46, 3.4, 1.75));
  oasisGurunGroup.add(buildSolarWing(8.1, 4.15, -6.55, 0, -0.48, 3.3, 1.45));

  // 7) Pita Dinding Bawah Menyambung Penuh Habitat Mars (mengelilingi dinding dasar kubah, tinggi 1.78m, 0 z-fighting)
  addSeamlessLowerWallWrapToModel(oasisGurunGroup, {
    groupName: 'oasis-biodome-seamless-lower-wall',
    baseY: 0.06,
    bandHeight: 1.78,
    wallOffset: 0.34,
    outerHalfX: 6.52,
    frontZ: 0.52,
    backZ: -10.02,
    garageEastX: 10.34,
    garageFrontZ: -1.16,
    garageBackZ: -6.94,
    frontGapHalfX: 2.26,
    kitchenGapMinZ: -5.92,
    kitchenGapMaxZ: -3.88,
    cornerRadius: 1.14,
    cornerSegments: 6,
    defaultColorHex: 0xc98a5b,
    plinthMat: oasisRibMetalMat,
    copingMat: oasisTerracottaMat,
    highlightColor: 0xf59e0b,
    frontLabel: '🏜️ Dinding Bawah Bio-Dome Depan (Papan Taman & Gambar Pagar)',
    sideLabel: '🏜️ Pita Dinding Bawah Bio-Dome Keliling (Galeri & Gambar Pagar)',
  });

  houseDisposables.push(
    oasisSandMat,
    oasisTerracottaMat,
    oasisRibMetalMat,
    oasisSolarPanelMat,
    oasisDomeGlowMat
  );
  house.add(oasisGurunGroup);

  // Plafon Lantai 1 (y: 3.94..4.08) terpisah bersih 2 cm di bawah pelat lantai Lantai 2 (anti z-fighting)
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.14, 9.7),
    new THREE.MeshLambertMaterial({ color: 0xe7dcc8 })
  );
  ceiling.position.set(0, 4.01, -4.75);
  house.add(ceiling);
  obstacleObjects.push(ceiling);

  // Pelat lantai kayu solid Lantai 2 / Loteng (y: 4.10..4.20, pas di dalam dinding interior ±5.825 / -9.325..-0.175)
  const floor2Deck = new THREE.Mesh(
    new THREE.BoxGeometry(11.64, 0.1, 9.14),
    new THREE.MeshLambertMaterial({ color: 0xc9a982 })
  );
  floor2Deck.position.set(0, 4.15, -4.75);
  floor2Deck.userData.walkable = true;
  house.add(floor2Deck);
  walkableObjects.push(floor2Deck);

  // Karpet hangat Lantai 2 (y: 4.21..4.23, 1 cm di atas permukaan lantai kayu Lantai 2)
  const floor2Rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.02, 3.6),
    new THREE.MeshLambertMaterial({ color: 0x0f766e })
  );
  floor2Rug.position.set(0, 4.22, -4.8);
  floor2Rug.userData.walkable = true;
  house.add(floor2Rug);
  walkableObjects.push(floor2Rug);

  // Dinding Lantai 2 / Loteng (menyambung rapat dari y=4.00..7.82 tanpa celah vertikal maupun tumpang tindih sudut)
  const floor2FrontSolidWall = new THREE.Mesh(new THREE.BoxGeometry(12.35, 3.82, 0.35), wallMat);
  floor2FrontSolidWall.position.set(0, 5.91, 0);
  house.add(floor2FrontSolidWall);
  obstacleObjects.push(floor2FrontSolidWall);

  addWall(0.35, 3.82, 9.15, -6.0, 5.91, -4.75);
  addWall(0.35, 3.82, 9.15, 6.0, 5.91, -4.75);
  addWall(12.35, 3.82, 0.35, 0, 5.91, -9.5);

  // Jendela panorama Lantai 2 (depan & belakang; jendela depan disembunyikan di `perahu-laut` karena menjadi gerbang Lorong Bridge)
  const floor2FrontWindowGroup = new THREE.Group();
  const loftFrontWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 0.42), trimMat);
  loftFrontWinFrame.position.set(0, 6.05, 0);
  floor2FrontWindowGroup.add(loftFrontWinFrame);
  obstacleObjects.push(loftFrontWinFrame);

  const loftFrontWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.0, 0.45), glassMat);
  loftFrontWinGlass.position.set(0, 6.05, 0);
  floor2FrontWindowGroup.add(loftFrontWinGlass);
  obstacleObjects.push(loftFrontWinGlass);
  house.add(floor2FrontWindowGroup);

  const loftBackWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 0.42), trimMat);
  loftBackWinFrame.position.set(0, 6.05, -9.5);
  standardHouseWindowsGroup.add(loftBackWinFrame);
  obstacleObjects.push(loftBackWinFrame);

  const loftBackWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.0, 0.45), glassMat);
  loftBackWinGlass.position.set(0, 6.05, -9.5);
  standardHouseWindowsGroup.add(loftBackWinGlass);
  obstacleObjects.push(loftBackWinGlass);

  // =========================================================================
  // EKSPANSI LANTAI 2 ANTI-TERKUNGKUNG & 7 TERAS ATAP 360° (Fase v2.9.1):
  // - Lorong/galeri panoramik lega di Lantai 2 (`y = 4.20`) pada 7 rumah standar
  //   menyambungkan 4 arah interaksi tanpa tabrakan: 2 Pintu Kamar Lt. 2,
  //   Tangga/Palka Rahasia Atap (`naik-atap-rumah`), & Portal Jelajah Lt. 2 (`portal-lt2-jelajah`).
  // - 7 Teras / Anjungan Atap Terbuka 360° (Lantai 3) selaras dengan siluet tiap model
  //   tanpa merusak estetika v2.7.2–v2.7.4, berpagar aman, 0 kebocoran geometri, 0 THREE.Line.
  // =========================================================================
  const trackRooftopDisp = (item) => {
    if (item && typeof item.dispose === 'function') houseDisposables.push(item);
    return item;
  };

  const standardFloor2GalleryGroup = new THREE.Group();
  standardFloor2GalleryGroup.name = 'standard-floor2-gallery-expansion';

  const lt2GalleryTrimMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.25 })
  );
  const lt2GalleryWoodMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.62 })
  );
  const lt2GalleryRunnerMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0x155e75, roughness: 0.86 })
  );
  const lt2GalleryBorderMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })
  );
  const lt2SkyWindowMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.12,
    })
  );
  const lt2CoveLightMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    })
  );
  const lt2PortalCyanMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.22,
    })
  );
  const lt2PortalGoldMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.45,
    })
  );
  const lt2PortalDiscMat = trackRooftopDisp(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const lt2HatchBeamMat = trackRooftopDisp(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const invisibleDoubleHitboxMat = trackRooftopDisp(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  // 1) Karpet Lorong Silang 4 Arah Lantai 2 (walkable, 5 mm di atas floor2Rug — bebas z-fighting)
  const lt2RunnerNS = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(1.72, 0.014, 6.7)),
    lt2GalleryRunnerMat
  );
  lt2RunnerNS.position.set(0, 4.234, -5.0);
  lt2RunnerNS.userData.walkable = true;
  standardFloor2GalleryGroup.add(lt2RunnerNS);
  walkableObjects.push(lt2RunnerNS);

  const lt2RunnerEW = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(10.1, 0.014, 1.56)),
    lt2GalleryRunnerMat
  );
  lt2RunnerEW.position.set(0, 4.234, -4.8);
  lt2RunnerEW.userData.walkable = true;
  standardFloor2GalleryGroup.add(lt2RunnerEW);
  walkableObjects.push(lt2RunnerEW);

  const lt2RunnerToRoof = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(3.4, 0.012, 0.92)),
    lt2GalleryBorderMat
  );
  lt2RunnerToRoof.position.set(1.75, 4.228, -1.85);
  lt2RunnerToRoof.userData.walkable = true;
  standardFloor2GalleryGroup.add(lt2RunnerToRoof);
  walkableObjects.push(lt2RunnerToRoof);

  // Strip cahaya cove plafon galeri Lantai 2 (menerangi seluruh lorong agar terasa lega & modern)
  [-3.85, 3.85].forEach((cx) => {
    const coveBar = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.14, 0.06, 7.6)),
      lt2CoveLightMat
    );
    coveBar.position.set(cx, 7.73, -4.75);
    standardFloor2GalleryGroup.add(coveBar);
  });

  // 2) Jendela Pandang Panoramik Cahaya Alami Interior-Flush (ketat di dalam dinding ±5.79 / -9.28 -> 0 kebocoran eksterior pada 7 model!)
  const addInteriorGalleryWindow = (w, h, x, y, z, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    const frame = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.06)),
      lt2GalleryTrimMat
    );
    wg.add(frame);
    const pane = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(w, h, 0.08)),
      lt2SkyWindowMat
    );
    wg.add(pane);
    const mullion = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.06, h + 0.02, 0.095)),
      lt2GalleryTrimMat
    );
    wg.add(mullion);
    const sill = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(w + 0.24, 0.08, 0.14)),
      lt2GalleryWoodMat
    );
    sill.position.set(0, -h / 2 - 0.06, 0.04);
    wg.add(sill);
    standardFloor2GalleryGroup.add(wg);
  };
  // 2 Jendela panoramik belakang mengapit Portal Jelajah Lantai 2 (z = -9.28)
  addInteriorGalleryWindow(2.55, 1.95, -3.65, 6.08, -9.28, 0);
  addInteriorGalleryWindow(2.55, 1.95, 3.65, 6.08, -9.28, 0);
  // 2 Jendela samping galeri belakang (bebas pintu kamar z = -4.8)
  addInteriorGalleryWindow(2.15, 1.65, -5.79, 6.18, -7.65, Math.PI / 2);
  addInteriorGalleryWindow(2.15, 1.65, 5.79, 6.18, -7.65, -Math.PI / 2);
  // 2 Jendela clerestory atas samping depan (memberi cahaya melimpah di zona tangga & tabung)
  addInteriorGalleryWindow(2.05, 0.96, -5.79, 6.68, -2.05, Math.PI / 2);
  addInteriorGalleryWindow(2.05, 0.96, 5.79, 6.68, -2.05, -Math.PI / 2);

  // 3) Tangga / Palka Rahasia Atap (`naik-atap-rumah`) di sudut depan-kanan Lt. 2 (x = 3.65, z = -1.75)
  const naikAtapGroup = new THREE.Group();
  naikAtapGroup.position.set(3.65, 4.2, -1.75);

  const stairBasePad = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(1.48, 0.1, 1.56)),
    lt2GalleryTrimMat
  );
  stairBasePad.position.set(0, 0.05, 0);
  naikAtapGroup.add(stairBasePad);

  // 6 Anak tangga kompak menuju palka langit-langit (y = 0.28..2.68 relatif Lt. 2)
  const roofStepGeo = trackRooftopDisp(new THREE.BoxGeometry(1.16, 0.09, 0.3));
  for (let s = 0; s < 6; s += 1) {
    const step = new THREE.Mesh(roofStepGeo, lt2GalleryWoodMat);
    step.position.set(0, 0.32 + s * 0.44, -0.58 + s * 0.22);
    naikAtapGroup.add(step);
  }
  // 2 Tiang pegangan tangga miring
  [-0.6, 0.6].forEach((rx) => {
    const stringer = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.08, 0.14, 3.05)),
      lt2GalleryTrimMat
    );
    stringer.position.set(rx, 1.48, 0.0);
    stringer.rotation.x = -1.04;
    naikAtapGroup.add(stringer);
  });

  // Bingkai Palka Langit-Langit bercahaya hangat (y = 3.53 relatif 4.20 -> 7.73, tepat di bawah plafon 7.78!)
  const ceilingHatchFrame = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(1.52, 0.09, 1.52)),
    lt2GalleryTrimMat
  );
  ceilingHatchFrame.position.set(0, 3.53, 0.18);
  naikAtapGroup.add(ceilingHatchFrame);

  const ceilingHatchGlow = new THREE.Mesh(
    trackRooftopDisp(new THREE.PlaneGeometry(1.26, 1.26)),
    lt2CoveLightMat
  );
  ceilingHatchGlow.rotation.x = Math.PI / 2;
  ceilingHatchGlow.position.set(0, 3.48, 0.18);
  naikAtapGroup.add(ceilingHatchGlow);

  // Berkas cahaya langit lembut turun dari palka atap (DoubleSide, non-blocking)
  const hatchLightBeam = new THREE.Mesh(
    trackRooftopDisp(new THREE.CylinderGeometry(0.56, 0.86, 3.32, 14, 1, true)),
    lt2HatchBeamMat
  );
  hatchLightBeam.position.set(0, 1.82, 0.1);
  naikAtapGroup.add(hatchLightBeam);

  // Hitbox sentuh DoubleSide lega ramah layar sentuh HP & PC
  const naikAtapHitbox = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(2.05, 3.35, 1.95)),
    invisibleDoubleHitboxMat
  );
  naikAtapHitbox.position.set(0, 1.72, 0.05);
  naikAtapGroup.add(naikAtapHitbox);

  const naikAtapLabel = createFloatingLabel('🪜 Palka Rahasia ke Teras Atap 360°', '#fbbf24');
  naikAtapLabel.position.set(0, 2.92, -0.45);
  naikAtapLabel.scale.set(3.2, 0.66, 1);
  naikAtapLabel.userData.baseY = 2.92;
  naikAtapLabel.userData.phase = 1.4;
  naikAtapGroup.add(naikAtapLabel);
  floatingSprites.push(naikAtapLabel);

  const naikAtapPortal = registerInteractiveGroup(naikAtapGroup, {
    id: 'naik-atap-rumah',
    type: 'vertical',
    label: '🪜 Naik Tangga Rahasia ke Teras Atap Terbuka 360° (Lantai 3)',
    highlightColor: 0xfbbf24,
    isInterior: true,
  });
  naikAtapPortal.userData.labelSprite = naikAtapLabel;
  standardFloor2GalleryGroup.add(naikAtapPortal);
  interactiveObjects.push(naikAtapPortal);

  // 4) Portal Jelajah Lantai 2 (`portal-lt2-jelajah` — 0 Read Firestore baru) di pusat utara Lt. 2 (x = 0, z = -8.58)
  const lt2ExploreGroup = new THREE.Group();
  lt2ExploreGroup.position.set(0, 4.2, -8.58);

  const lt2PortalPedestal = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(2.38, 0.14, 0.88)),
    lt2GalleryTrimMat
  );
  lt2PortalPedestal.position.y = 0.07;
  lt2ExploreGroup.add(lt2PortalPedestal);

  const lt2PortalPedestalGlow = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(2.1, 0.04, 0.68)),
    lt2PortalCyanMat
  );
  lt2PortalPedestalGlow.position.y = 0.15;
  lt2ExploreGroup.add(lt2PortalPedestalGlow);

  // Pilar bingkai portal kiri & kanan
  [-1.08, 1.08].forEach((px) => {
    const pCol = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(0.085, 0.1, 2.38, 8)),
      lt2GalleryTrimMat
    );
    pCol.position.set(px, 1.28, 0);
    lt2ExploreGroup.add(pCol);
  });

  // Cincin portal luar berpendar + cincin orbital berputar + cakram energi semi-transparan
  const lt2PortalOuterRing = new THREE.Mesh(
    trackRooftopDisp(new THREE.TorusGeometry(1.06, 0.075, 10, 28)),
    lt2PortalCyanMat
  );
  lt2PortalOuterRing.position.y = 1.46;
  lt2ExploreGroup.add(lt2PortalOuterRing);

  const lt2PortalInnerRing = new THREE.Mesh(
    trackRooftopDisp(new THREE.TorusGeometry(0.8, 0.04, 8, 24)),
    lt2PortalGoldMat
  );
  lt2PortalInnerRing.position.y = 1.46;
  lt2ExploreGroup.add(lt2PortalInnerRing);

  const lt2PortalDisc = new THREE.Mesh(
    trackRooftopDisp(new THREE.CircleGeometry(0.95, 24)),
    lt2PortalDiscMat
  );
  lt2PortalDisc.position.y = 1.46;
  lt2ExploreGroup.add(lt2PortalDisc);

  const lt2PortalCore = new THREE.Mesh(
    trackRooftopDisp(new THREE.OctahedronGeometry(0.24, 0)),
    lt2PortalGoldMat
  );
  lt2PortalCore.position.y = 1.46;
  lt2ExploreGroup.add(lt2PortalCore);

  // Hitbox sentuh DoubleSide lega
  const lt2PortalHitbox = new THREE.Mesh(
    trackRooftopDisp(new THREE.BoxGeometry(2.55, 2.85, 0.98)),
    invisibleDoubleHitboxMat
  );
  lt2PortalHitbox.position.set(0, 1.44, 0.08);
  lt2ExploreGroup.add(lt2PortalHitbox);

  const lt2ExploreLabel = createFloatingLabel('🌀 Portal Jelajah Acak / Publik', '#38bdf8');
  lt2ExploreLabel.position.set(0, 3.02, 0.14);
  lt2ExploreLabel.scale.set(3.25, 0.66, 1);
  lt2ExploreLabel.userData.baseY = 3.02;
  lt2ExploreLabel.userData.phase = 2.8;
  lt2ExploreGroup.add(lt2ExploreLabel);
  floatingSprites.push(lt2ExploreLabel);

  const lt2ExplorePortal = registerInteractiveGroup(lt2ExploreGroup, {
    id: 'portal-lt2-jelajah',
    type: 'lt2-explore-portal',
    label: '🌀 Portal Jelajah Lantai 2 — Lompat Acak / Rumah Publik (0 Biaya DB)',
    highlightColor: 0x38bdf8,
    isInterior: true,
  });
  lt2ExplorePortal.userData.labelSprite = lt2ExploreLabel;
  lt2ExplorePortal.userData.innerRing = lt2PortalInnerRing;
  lt2ExplorePortal.userData.coreMesh = lt2PortalCore;
  standardFloor2GalleryGroup.add(lt2ExplorePortal);
  interactiveObjects.push(lt2ExplorePortal);

  house.add(standardFloor2GalleryGroup);

  // =========================================================================
  // 7 TERAS / ANJUNGAN ATAP TERBUKA 360° (LANTAI 3) SELARAS 7 SILUET MODEL:
  // Semua masuk grup masing-masing model (`tropisModernGroup`, `studioBengkelGroup`, dst.)
  // sehingga 0 kebocoran lintas-model, 100% DoubleSide hitbox, & `dispose()` bersih.
  // =========================================================================
  const rooftopDownPortals = [];
  const rooftopGlassMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.34,
      roughness: 0.12,
      metalness: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const rooftopCyanGlassMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.34,
      transparent: true,
      opacity: 0.32,
      roughness: 0.12,
      metalness: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const rooftopAmberGlassMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.3,
      roughness: 0.18,
      metalness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const rooftopWarmStripMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    })
  );
  const rooftopDeckWoodMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0xb07c4f, roughness: 0.7 })
  );
  const rooftopIronMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 })
  );
  const rooftopSlateTileMat = trackRooftopDisp(
    new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.82 })
  );

  function addRooftopHatchDownTo(
    parentGroup,
    {
      position,
      frameMat = lt2GalleryTrimMat,
      glowMat = rooftopWarmStripMat,
      accentHex = 0xfbbf24,
      labelAccent = '#fbbf24',
      labelText = '⬇️ Turun ke Lt. 2',
      interactiveLabel = '⬇️ Turun Palka ke Lantai 2',
      flush = false,
    }
  ) {
    const hatchGroup = new THREE.Group();
    hatchGroup.position.copy(position);

    const frameH = flush ? 0.08 : 0.24;
    const frame = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(1.36, frameH, 1.36)),
      frameMat
    );
    frame.position.y = frameH / 2;
    hatchGroup.add(frame);

    const innerGlow = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(1.06, frameH + 0.04, 1.06)),
      glowMat
    );
    innerGlow.position.y = frameH / 2 + 0.01;
    hatchGroup.add(innerGlow);

    const arrowCone = new THREE.Mesh(
      trackRooftopDisp(new THREE.ConeGeometry(0.24, 0.42, 6)),
      glowMat
    );
    arrowCone.rotation.x = Math.PI;
    arrowCone.position.y = frameH + 0.55;
    hatchGroup.add(arrowCone);

    const hitbox = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(1.75, 1.9, 1.75)),
      invisibleDoubleHitboxMat
    );
    hitbox.position.y = 0.95;
    hatchGroup.add(hitbox);

    const label = createFloatingLabel(labelText, labelAccent);
    label.position.set(0, 1.65, 0);
    label.scale.set(2.55, 0.54, 1);
    label.userData.baseY = 1.65;
    label.userData.phase = 1.9 + rooftopDownPortals.length * 0.37;
    hatchGroup.add(label);
    floatingSprites.push(label);

    const portal = registerInteractiveGroup(hatchGroup, {
      id: 'turun-atap-rumah',
      type: 'vertical',
      label: interactiveLabel,
      highlightColor: accentHex,
      isInterior: false,
    });
    portal.userData.labelSprite = label;
    parentGroup.add(portal);
    interactiveObjects.push(portal);
    rooftopDownPortals.push(portal);
    return portal;
  }

  // Helper pagar persegi keliling aman anti-jatuh (solid posts + glass/bars)
  function addRectangularRooftopRailing(
    parentGroup,
    { minX, maxX, minZ, maxZ, baseY, height = 1.02, postMat, railMat, glassMat = null, stripMat = null }
  ) {
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;

    // Rel atas & rel tengah 4 sisi
    [minZ, maxZ].forEach((rz) => {
      const topRail = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(spanX + 0.08, 0.07, 0.08)),
        railMat
      );
      topRail.position.set(cx, baseY + height, rz);
      parentGroup.add(topRail);

      if (glassMat) {
        const glassPane = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(spanX - 0.12, height - 0.12, 0.04)),
          glassMat
        );
        glassPane.position.set(cx, baseY + height / 2, rz);
        parentGroup.add(glassPane);
      } else {
        const midRail = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(spanX, 0.055, 0.06)),
          railMat
        );
        midRail.position.set(cx, baseY + height * 0.54, rz);
        parentGroup.add(midRail);
      }
      if (stripMat) {
        const strip = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(spanX - 0.2, 0.045, 0.06)),
          stripMat
        );
        strip.position.set(cx, baseY + 0.05, rz);
        parentGroup.add(strip);
      }
    });

    [minX, maxX].forEach((rx) => {
      const topRail = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.08, 0.07, spanZ + 0.08)),
        railMat
      );
      topRail.position.set(rx, baseY + height, cz);
      parentGroup.add(topRail);

      if (glassMat) {
        const glassPane = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(0.04, height - 0.12, spanZ - 0.12)),
          glassMat
        );
        glassPane.position.set(rx, baseY + height / 2, cz);
        parentGroup.add(glassPane);
      } else {
        const midRail = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(0.06, 0.055, spanZ)),
          railMat
        );
        midRail.position.set(rx, baseY + height * 0.54, cz);
        parentGroup.add(midRail);
      }
      if (stripMat) {
        const strip = new THREE.Mesh(
          trackRooftopDisp(new THREE.BoxGeometry(0.06, 0.045, spanZ - 0.2)),
          stripMat
        );
        strip.position.set(rx, baseY + 0.05, cz);
        parentGroup.add(strip);
      }
    });

    // Tiang sudut & tiang tengah
    const postGeo = trackRooftopDisp(new THREE.BoxGeometry(0.11, height + 0.06, 0.11));
    [
      [minX, minZ],
      [maxX, minZ],
      [minX, maxZ],
      [maxX, maxZ],
      [cx, minZ],
      [cx, maxZ],
      [minX, cz],
      [maxX, cz],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, baseY + height / 2, pz);
      parentGroup.add(post);
    });
  }

  // --- TERAS ATAP 1: `tropis-modern` — Rooftop Terrace Minimalis (y = 9.56, di atas cantilever atas) ---
  {
    const deck = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(8.96, 0.08, 9.76)),
      rooftopDeckWoodMat
    );
    deck.position.set(2.1, 9.52, -4.45);
    deck.userData.walkable = true;
    tropisModernGroup.add(deck);
    walkableObjects.push(deck);

    addRectangularRooftopRailing(tropisModernGroup, {
      minX: -2.36,
      maxX: 6.56,
      minZ: -9.32,
      maxZ: 0.42,
      baseY: 9.56,
      height: 1.05,
      postMat: accentTrimMat,
      railMat: accentTrimMat,
      glassMat: rooftopGlassMat,
      stripMat: rooftopWarmStripMat,
    });

    // Bangku santai minimalis + meja kopi rendah di sisi timur (menjaga pandangan Utara -Z 100% lega)
    const loungeBase = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.95, 0.42, 2.35)),
      modConcreteWhiteMat
    );
    loungeBase.position.set(5.42, 9.77, -5.4);
    tropisModernGroup.add(loungeBase);
    const loungeCushion = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.86, 0.12, 2.24)),
      modConcreteGreyMat
    );
    loungeCushion.position.set(5.4, 10.04, -5.4);
    tropisModernGroup.add(loungeCushion);
    const loungeBack = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.14, 0.56, 2.28)),
      modWoodLouverMat
    );
    loungeBack.position.set(5.86, 10.22, -5.4);
    tropisModernGroup.add(loungeBack);
    const lowTable = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.68, 0.34, 1.1)),
      accentTrimMat
    );
    lowTable.position.set(4.18, 9.73, -5.4);
    tropisModernGroup.add(lowTable);

    // Kanopi bingkai pergola tipis di sudut selatan-timur di atas palka turun (puncak tepat y = 11.92 -> sinkron roof-beacon baseY = 11.96)
    [
      [3.95, -0.32],
      [6.15, -0.32],
      [3.95, -2.25],
      [6.15, -2.25],
    ].forEach(([px, pz]) => {
      const pCol = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.12, 2.28, 0.12)),
        accentTrimMat
      );
      pCol.position.set(px, 10.7, pz);
      tropisModernGroup.add(pCol);
    });
    const pergolaTopFrame = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(2.42, 0.1, 2.16)),
      modConcreteWhiteMat
    );
    pergolaTopFrame.position.set(5.05, 11.87, -1.28);
    tropisModernGroup.add(pergolaTopFrame);

    addRooftopHatchDownTo(tropisModernGroup, {
      position: new THREE.Vector3(4.85, 9.56, -1.25),
      frameMat: accentTrimMat,
      glowMat: rooftopWarmStripMat,
      accentHex: 0xfbbf24,
      labelAccent: '#fbbf24',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun dari Rooftop Minimalis ke Lantai 2',
    });
  }

  // --- TERAS ATAP 2: `studio-bengkel` — Menara & Parapet Kastil (y = 11.18, di puncak Menara Keep) ---
  {
    const keepWalkDeck = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(6.16, 0.08, 5.16)),
      rooftopSlateTileMat
    );
    keepWalkDeck.position.set(0, 11.14, -4.75);
    keepWalkDeck.userData.walkable = true;
    studioBengkelGroup.add(keepWalkDeck);
    walkableObjects.push(keepWalkDeck);

    // Rel pengaman besi tempa penghubung antar merlon parapet (tinggi aman 12.14m tanpa menutup pemandangan 360°)
    addRectangularRooftopRailing(studioBengkelGroup, {
      minX: -3.05,
      maxX: 3.05,
      minZ: -7.32,
      maxZ: -2.18,
      baseY: 11.18,
      height: 0.96,
      postMat: rooftopIronMat,
      railMat: rooftopIronMat,
    });

    // 4 Lentera Sudut Kastil berpendar hangat di keempat sudut Keep
    [
      [-2.82, -2.38],
      [2.82, -2.38],
      [-2.82, -7.12],
      [2.82, -7.12],
    ].forEach(([lx, lz]) => {
      const stand = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.08, 0.14, 1.05, 6)),
        rooftopIronMat
      );
      stand.position.set(lx, 11.7, lz);
      studioBengkelGroup.add(stand);
      const flame = new THREE.Mesh(
        trackRooftopDisp(new THREE.OctahedronGeometry(0.18, 0)),
        castleTorchGlowMat
      );
      flame.position.set(lx, 12.34, lz);
      studioBengkelGroup.add(flame);
    });

    // Tiang finial panji kerajaan di sudut belakang kiri Keep (puncak tepat y = 13.04 -> sinkron roof-beacon baseY = 13.08)
    const keepMast = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(0.045, 0.065, 1.72, 6)),
      rooftopIronMat
    );
    keepMast.position.set(-2.82, 12.04, -7.12);
    studioBengkelGroup.add(keepMast);
    const keepMastFinial = new THREE.Mesh(
      trackRooftopDisp(new THREE.OctahedronGeometry(0.14, 0)),
      castleBannerGoldMat
    );
    keepMastFinial.position.set(-2.82, 12.9, -7.12);
    studioBengkelGroup.add(keepMastFinial);

    addRooftopHatchDownTo(studioBengkelGroup, {
      position: new THREE.Vector3(1.95, 11.18, -2.95),
      frameMat: castleTrimStoneMat,
      glowMat: castleTorchGlowMat,
      accentHex: 0x60a5fa,
      labelAccent: '#60a5fa',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun dari Parapet Kastil ke Lantai 2',
    });
  }

  // --- TERAS ATAP 3: `pendopo-nusantara` — Anjungan Pandang Keraton (y = 9.05, belakang z = -10.45..-14.25, 0 potong Joglo & Mustaka!) ---
  {
    const anjunganDeck = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(9.2, 0.18, 3.82)),
      royalTeakCarvedMat
    );
    anjunganDeck.position.set(0, 8.96, -12.35);
    anjunganDeck.userData.walkable = true;
    pendopoNusantaraGroup.add(anjunganDeck);
    walkableObjects.push(anjunganDeck);

    const anjunganGoldTrim = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(9.34, 0.08, 3.94)),
      mustakaGoldMat
    );
    anjunganGoldTrim.position.set(0, 8.88, -12.35);
    pendopoNusantaraGroup.add(anjunganGoldTrim);

    // 4 Tiang Soko Ukir Emas penyangga Anjungan ke halaman belakang (bebas pagar z = -16.25!)
    [
      [-4.18, -10.82],
      [4.18, -10.82],
      [-4.18, -13.88],
      [4.18, -13.88],
    ].forEach(([px, pz]) => {
      const umpak = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.54, 0.44, 0.54)),
        candiStoneDarkMat
      );
      umpak.position.set(px, 0.22, pz);
      pendopoNusantaraGroup.add(umpak);
      const col = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.32, 8.5, 0.32)),
        royalTeakCarvedMat
      );
      col.position.set(px, 4.65, pz);
      pendopoNusantaraGroup.add(col);
    });

    addRectangularRooftopRailing(pendopoNusantaraGroup, {
      minX: -4.52,
      maxX: 4.52,
      minZ: -14.2,
      maxZ: -10.5,
      baseY: 9.05,
      height: 1.04,
      postMat: royalTeakCarvedMat,
      railMat: teakDarkMat,
      stripMat: mustakaGoldMat,
    });

    // 4 Lentera Keraton sudut + bangku kayu ukir barat
    [
      [-4.52, -14.2],
      [4.52, -14.2],
      [-4.52, -10.5],
      [4.52, -10.5],
    ].forEach(([lx, lz]) => {
      const bulb = new THREE.Mesh(
        trackRooftopDisp(new THREE.OctahedronGeometry(0.17, 0)),
        pendopoLanternGlowMat
      );
      bulb.position.set(lx, 10.34, lz);
      pendopoNusantaraGroup.add(bulb);
    });
    const royalBench = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(0.76, 0.44, 1.8)),
      royalTeakCarvedMat
    );
    royalBench.position.set(-3.55, 9.27, -12.3);
    pendopoNusantaraGroup.add(royalBench);

    addRooftopHatchDownTo(pendopoNusantaraGroup, {
      position: new THREE.Vector3(3.1, 9.05, -11.35),
      frameMat: royalTeakCarvedMat,
      glowMat: pendopoLanternGlowMat,
      accentHex: 0xf59e0b,
      labelAccent: '#f59e0b',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun dari Anjungan Keraton ke Lantai 2',
    });
  }

  // --- TERAS ATAP 4: `sawah-kebun` — Balkon / Menara Pandang Bambu (y = 9.45, belakang z = -10.95..-14.45) ---
  {
    const bambooDeck = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(7.72, 0.16, 3.5)),
      sawahWoodMat
    );
    bambooDeck.position.set(0, 9.37, -12.7);
    bambooDeck.userData.walkable = true;
    sawahKebunGroup.add(bambooDeck);
    walkableObjects.push(bambooDeck);

    // 4 Tiang menara pandang bambu ke halaman belakang (bebas pagar belakang z = -16.25!)
    [
      [-3.52, -11.25],
      [3.52, -11.25],
      [-3.52, -14.15],
      [3.52, -14.15],
    ].forEach(([px, pz]) => {
      const umpak = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 7)),
        sawahUmpakMat
      );
      umpak.position.set(px, 0.16, pz);
      sawahKebunGroup.add(umpak);
      const stilt = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.16, 0.19, 9.15, 7)),
        sawahDarkTimberMat
      );
      stilt.position.set(px, 4.82, pz);
      sawahKebunGroup.add(stilt);
    });
    // Balok silang penopang bambu di pertengahan tiang
    [-11.25, -14.15].forEach((bz) => {
      const brace = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.08, 0.08, 7.2, 6)),
        sawahBambooMat
      );
      brace.rotation.z = Math.PI / 2;
      brace.position.set(0, 5.2, bz);
      sawahKebunGroup.add(brace);
    });

    addRectangularRooftopRailing(sawahKebunGroup, {
      minX: -3.78,
      maxX: 3.78,
      minZ: -14.38,
      maxZ: -11.02,
      baseY: 9.45,
      height: 1.05,
      postMat: sawahDarkTimberMat,
      railMat: sawahBambooMat,
    });

    [
      [-3.78, -14.38],
      [3.78, -14.38],
      [-3.78, -11.02],
      [3.78, -11.02],
    ].forEach(([lx, lz]) => {
      const lan = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.11, 0.1, 0.28, 7)),
        sawahLanternGlowMat
      );
      lan.position.set(lx, 10.68, lz);
      sawahKebunGroup.add(lan);
    });

    addRooftopHatchDownTo(sawahKebunGroup, {
      position: new THREE.Vector3(2.45, 9.45, -11.75),
      frameMat: sawahWoodMat,
      glowMat: sawahLanternGlowMat,
      accentHex: 0x84cc16,
      labelAccent: '#a3e635',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun dari Menara Pandang Bambu ke Lantai 2',
    });
  }

  // --- TERAS ATAP 5: `kabin-pegunungan` — Dek Pandang Puncak Pinus (y = 9.25, belakang z = -10.68..-14.18, 0 potong A-Frame!) ---
  {
    const pineDeck = new THREE.Mesh(
      trackRooftopDisp(new THREE.BoxGeometry(7.52, 0.18, 3.5)),
      cabinLogMat
    );
    pineDeck.position.set(0, 9.16, -12.43);
    pineDeck.userData.walkable = true;
    kabinPegununganGroup.add(pineDeck);
    walkableObjects.push(pineDeck);

    // 4 Tiang log pinus kokoh di atas pondasi batu gunung
    [
      [-3.45, -10.95],
      [3.45, -10.95],
      [-3.45, -13.88],
      [3.45, -13.88],
    ].forEach(([px, pz]) => {
      const pier = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.6, 0.56, 0.6)),
        cabinStoneMat
      );
      pier.position.set(px, 0.28, pz);
      kabinPegununganGroup.add(pier);
      const post = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.18, 0.22, 8.85, 7)),
        cabinLogTrimMat
      );
      post.position.set(px, 4.78, pz);
      kabinPegununganGroup.add(post);
    });

    addRectangularRooftopRailing(kabinPegununganGroup, {
      minX: -3.68,
      maxX: 3.68,
      minZ: -14.12,
      maxZ: -10.74,
      baseY: 9.25,
      height: 1.05,
      postMat: cabinLogTrimMat,
      railMat: cabinLogMat,
    });

    // 4 Lampu tiang kabin keemasan (berpendar hangat saat salju / malam)
    [
      [-3.68, -14.12],
      [3.68, -14.12],
      [-3.68, -10.74],
      [3.68, -10.74],
    ].forEach(([lx, lz]) => {
      const lamp = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.22, 0.28, 0.22)),
        cabinGlassGlowMat
      );
      lamp.position.set(lx, 10.48, lz);
      kabinPegununganGroup.add(lamp);
    });

    // Teropong pandang puncak pinus menghadap Utara (-Z)
    const pineScopeStand = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(0.06, 0.12, 1.12, 8)),
      cabinLogTrimMat
    );
    pineScopeStand.position.set(0, 9.81, -13.78);
    kabinPegununganGroup.add(pineScopeStand);
    const pineScopeTube = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(0.08, 0.055, 0.66, 8)),
      rooftopIronMat
    );
    pineScopeTube.rotation.x = Math.PI / 2 + 0.08;
    pineScopeTube.position.set(0, 10.42, -13.86);
    kabinPegununganGroup.add(pineScopeTube);

    addRooftopHatchDownTo(kabinPegununganGroup, {
      position: new THREE.Vector3(2.35, 9.25, -11.55),
      frameMat: cabinLogTrimMat,
      glowMat: cabinGlassGlowMat,
      accentHex: 0x34d399,
      labelAccent: '#34d399',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun dari Dek Puncak Pinus ke Lantai 2',
    });
  }

  // --- TERAS ATAP 6: `kota-teknologi` — Anjungan Observasi Kubah (Sky Ring Deck 360°, y = 12.65) ---
  {
    const skyRingCenter = new THREE.Vector3(0, 12.65, -4.75);

    const skyRingWalkSurface = new THREE.Mesh(
      trackRooftopDisp(new THREE.RingGeometry(4.65, 7.36, 36)),
      techCapsuleRibMat
    );
    skyRingWalkSurface.rotation.x = -Math.PI / 2;
    skyRingWalkSurface.position.set(skyRingCenter.x, skyRingCenter.y, skyRingCenter.z);
    skyRingWalkSurface.userData.walkable = true;
    kotaTeknologiGroup.add(skyRingWalkSurface);
    walkableObjects.push(skyRingWalkSurface);

    // Tebal struktur cincin luar + sabuk neon sian di tepi luar Sky Ring Deck
    const skyRingOuterWall = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(7.38, 7.12, 0.3, 36, 1, true)),
      techCapsuleShellMat
    );
    skyRingOuterWall.position.set(skyRingCenter.x, skyRingCenter.y - 0.15, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingOuterWall);

    const skyRingBottomCap = new THREE.Mesh(
      trackRooftopDisp(new THREE.RingGeometry(4.55, 7.14, 36)),
      techDarkSteelMat
    );
    skyRingBottomCap.rotation.x = Math.PI / 2;
    skyRingBottomCap.position.set(skyRingCenter.x, skyRingCenter.y - 0.3, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingBottomCap);

    // 6 Lengan konsol titanium penopang Sky Ring ke bahu kubah kapsul
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const strut = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.28, 0.22, 2.55)),
        techDarkSteelMat
      );
      strut.position.set(
        skyRingCenter.x + Math.sin(a) * 5.75,
        skyRingCenter.y - 0.38,
        skyRingCenter.z + Math.cos(a) * 5.75
      );
      strut.rotation.y = a;
      kotaTeknologiGroup.add(strut);
    }

    // Pagar kaca/energi sian tipis keliling 360° (DoubleSide, transparan futuristik)
    const skyRingGlassWall = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(7.32, 7.32, 1.02, 36, 1, true)),
      rooftopCyanGlassMat
    );
    skyRingGlassWall.position.set(skyRingCenter.x, skyRingCenter.y + 0.54, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingGlassWall);

    const skyRingTopNeon = new THREE.Mesh(
      trackRooftopDisp(new THREE.TorusGeometry(7.32, 0.055, 8, 42)),
      techAccentGlowMat
    );
    skyRingTopNeon.rotation.x = Math.PI / 2;
    skyRingTopNeon.position.set(skyRingCenter.x, skyRingCenter.y + 1.05, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingTopNeon);

    const skyRingBaseNeon = new THREE.Mesh(
      trackRooftopDisp(new THREE.TorusGeometry(7.35, 0.045, 8, 42)),
      techAccentGlowMat
    );
    skyRingBaseNeon.rotation.x = Math.PI / 2;
    skyRingBaseNeon.position.set(skyRingCenter.x, skyRingCenter.y + 0.04, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingBaseNeon);

    // Cincin pengaman rendah di sisi dalam dekat bahu kubah (r = 4.92)
    const skyRingInnerNeon = new THREE.Mesh(
      trackRooftopDisp(new THREE.TorusGeometry(4.92, 0.045, 8, 36)),
      techAccentGlowMat
    );
    skyRingInnerNeon.rotation.x = Math.PI / 2;
    skyRingInnerNeon.position.set(skyRingCenter.x, skyRingCenter.y + 0.32, skyRingCenter.z);
    kotaTeknologiGroup.add(skyRingInnerNeon);

    addRooftopHatchDownTo(kotaTeknologiGroup, {
      position: new THREE.Vector3(6.05, 12.65, -4.75),
      frameMat: techDarkSteelMat,
      glowMat: techAccentGlowMat,
      accentHex: 0x22d3ee,
      labelAccent: '#22d3ee',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun Palka Sky Ring Deck ke Lantai 2',
      flush: true,
    });
  }

  // --- TERAS ATAP 7: `oasis-gurun` — Dek Pengamat Bio-Dome Mars (360°, y = 12.45) ---
  {
    const marsDeckCenter = new THREE.Vector3(0, 12.45, -4.75);

    const marsRingWalkSurface = new THREE.Mesh(
      trackRooftopDisp(new THREE.RingGeometry(4.74, 7.45, 28)),
      oasisSandMat
    );
    marsRingWalkSurface.rotation.x = -Math.PI / 2;
    marsRingWalkSurface.position.set(marsDeckCenter.x, marsDeckCenter.y, marsDeckCenter.z);
    marsRingWalkSurface.userData.walkable = true;
    oasisGurunGroup.add(marsRingWalkSurface);
    walkableObjects.push(marsRingWalkSurface);

    const marsRingOuterRim = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(7.48, 7.22, 0.32, 28, 1, true)),
      oasisTerracottaMat
    );
    marsRingOuterRim.position.set(marsDeckCenter.x, marsDeckCenter.y - 0.16, marsDeckCenter.z);
    oasisGurunGroup.add(marsRingOuterRim);

    const marsRingBottomCap = new THREE.Mesh(
      trackRooftopDisp(new THREE.RingGeometry(4.65, 7.24, 28)),
      oasisRibMetalMat
    );
    marsRingBottomCap.rotation.x = Math.PI / 2;
    marsRingBottomCap.position.set(marsDeckCenter.x, marsDeckCenter.y - 0.32, marsDeckCenter.z);
    oasisGurunGroup.add(marsRingBottomCap);

    // 8 Lengan penopang logam pasir ke rusuk geodesik Bio-Dome
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const truss = new THREE.Mesh(
        trackRooftopDisp(new THREE.BoxGeometry(0.28, 0.24, 2.55)),
        oasisRibMetalMat
      );
      truss.position.set(
        marsDeckCenter.x + Math.sin(a) * 5.85,
        marsDeckCenter.y - 0.4,
        marsDeckCenter.z + Math.cos(a) * 5.85
      );
      truss.rotation.y = a;
      oasisGurunGroup.add(truss);

      // Tiang pagar logam pasir di keliling luar
      const post = new THREE.Mesh(
        trackRooftopDisp(new THREE.CylinderGeometry(0.06, 0.075, 1.08, 6)),
        oasisRibMetalMat
      );
      post.position.set(
        marsDeckCenter.x + Math.sin(a) * 7.4,
        marsDeckCenter.y + 0.54,
        marsDeckCenter.z + Math.cos(a) * 7.4
      );
      oasisGurunGroup.add(post);

      if (i % 2 === 0) {
        const beacon = new THREE.Mesh(
          trackRooftopDisp(new THREE.OctahedronGeometry(0.14, 0)),
          oasisDomeGlowMat
        );
        beacon.position.set(
          marsDeckCenter.x + Math.sin(a) * 7.4,
          marsDeckCenter.y + 1.16,
          marsDeckCenter.z + Math.cos(a) * 7.4
        );
        oasisGurunGroup.add(beacon);
      }
    }

    // Pagar logam pasir & kaca pelindung debu Mars (DoubleSide)
    const marsGlassShield = new THREE.Mesh(
      trackRooftopDisp(new THREE.CylinderGeometry(7.38, 7.38, 0.98, 28, 1, true)),
      rooftopAmberGlassMat
    );
    marsGlassShield.position.set(marsDeckCenter.x, marsDeckCenter.y + 0.52, marsDeckCenter.z);
    oasisGurunGroup.add(marsGlassShield);

    const marsTopRail = new THREE.Mesh(
      trackRooftopDisp(new THREE.TorusGeometry(7.4, 0.06, 8, 28)),
      oasisRibMetalMat
    );
    marsTopRail.rotation.x = Math.PI / 2;
    marsTopRail.position.set(marsDeckCenter.x, marsDeckCenter.y + 1.04, marsDeckCenter.z);
    oasisGurunGroup.add(marsTopRail);

    const marsInnerRail = new THREE.Mesh(
      trackRooftopDisp(new THREE.TorusGeometry(5.04, 0.055, 8, 28)),
      oasisTerracottaMat
    );
    marsInnerRail.rotation.x = Math.PI / 2;
    marsInnerRail.position.set(marsDeckCenter.x, marsDeckCenter.y + 0.34, marsDeckCenter.z);
    oasisGurunGroup.add(marsInnerRail);

    addRooftopHatchDownTo(oasisGurunGroup, {
      position: new THREE.Vector3(6.1, 12.45, -4.75),
      frameMat: oasisTerracottaMat,
      glowMat: oasisDomeGlowMat,
      accentHex: 0xf59e0b,
      labelAccent: '#fbbf24',
      labelText: '⬇️ Turun ke Lt. 2',
      interactiveLabel: '⬇️ Turun Palka Bio-Dome Mars ke Lantai 2',
      flush: true,
    });
  }

  // =========================================================================
  // SUPERSTRUKTUR KAPAL BERLAPIS TERBUKA (`perahu-laut` — Fase v2.9.0):
  // - Melepas atap tertutup → diganti Upper Deck 360° berlantai papan kayu jati laut
  // - Lorong Lantai 2 → Ruang Kendali Kapal (Ship's Bridge) berjendela kaca panoramik
  // - Roda kemudi kayu, konsol kompas & peta laut bercahaya, & tuas telegraf mesin
  // - Tangga kapal (companionway stairs) dua arah Lantai 2 ↔ Upper Deck
  // - Pagar bahari keliling 360°, tiang radar/bendera (puncak y=12.62), teropong dek,
  //   kursi santai/bangku geladak, & lentera navigasi port/starboard (merah-hijau)
  // =========================================================================
  const shipSuperstructureGroup = new THREE.Group();
  shipSuperstructureGroup.name = 'perahu-laut-superstructure';
  shipSuperstructureGroup.visible = false;

  const trackShipDisp = (item) => {
    if (item && typeof item.dispose === 'function') houseDisposables.push(item);
    return item;
  };

  // Tekstur papan kayu jati laut prosedural (Zero-Upload) untuk Upper Deck & Bridge
  const shipTeakCanvas = document.createElement('canvas');
  shipTeakCanvas.width = 256;
  shipTeakCanvas.height = 256;
  const teakCtx = shipTeakCanvas.getContext('2d');
  teakCtx.fillStyle = '#b47b47';
  teakCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 10; i += 1) {
    const px = i * 25.6;
    teakCtx.fillStyle = i % 2 === 0 ? 'rgba(255,244,224,0.08)' : 'rgba(69,26,3,0.08)';
    teakCtx.fillRect(px, 0, 25.6, 256);
    teakCtx.fillStyle = '#4a2c14';
    teakCtx.fillRect(px, 0, 2, 256);
    // Sambungan papan melintang tipis bergantian
    const buttY = ((i * 73) % 210) + 22;
    teakCtx.fillRect(px, buttY, 25.6, 2);
  }
  const shipTeakTex = trackShipDisp(new THREE.CanvasTexture(shipTeakCanvas));
  shipTeakTex.colorSpace = THREE.SRGBColorSpace;
  shipTeakTex.wrapS = THREE.RepeatWrapping;
  shipTeakTex.wrapT = THREE.RepeatWrapping;
  shipTeakTex.repeat.set(4, 3);

  const shipTeakDeckMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ map: shipTeakTex, roughness: 0.72, metalness: 0.04 })
  );
  const shipMahoganyMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0x6b3818, roughness: 0.65 })
  );
  const shipWhiteBulkheadMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 })
  );
  const shipNavalTrimMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.55 })
  );
  const shipBrassMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.62 })
  );
  const shipRailMetalMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.34, metalness: 0.48 })
  );
  const shipCanvasSeatMat = trackShipDisp(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 })
  );
  const shipPanoramicGlassMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.36,
      roughness: 0.12,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const shipPortRedLanternMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  const shipStarboardGreenLanternMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    })
  );
  const shipMastBeaconMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.82,
      roughness: 0.2,
    })
  );
  const shipConsoleGlowMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.65,
      roughness: 0.22,
    })
  );

  // 1) Dinding depan Lantai 2 terbelah dengan bukaan gerbang lega (x: -2.1..+2.1) menuju Lorong Bridge
  const splitWallLeft = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(4.08, 3.82, 0.35)),
    wallMat
  );
  splitWallLeft.position.set(-4.14, 5.91, 0);
  shipSuperstructureGroup.add(splitWallLeft);
  obstacleObjects.push(splitWallLeft);

  const splitWallRight = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(4.08, 3.82, 0.35)),
    wallMat
  );
  splitWallRight.position.set(4.14, 5.91, 0);
  shipSuperstructureGroup.add(splitWallRight);
  obstacleObjects.push(splitWallRight);

  const splitWallLintel = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(4.2, 0.62, 0.35)),
    wallMat
  );
  splitWallLintel.position.set(0, 7.51, 0);
  shipSuperstructureGroup.add(splitWallLintel);
  obstacleObjects.push(splitWallLintel);

  // Bingkai kayu & kuningan gerbang Lorong Bridge
  [-2.08, 2.08].forEach((ax) => {
    const archPost = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.16, 3.06, 0.42)),
      shipMahoganyMat
    );
    archPost.position.set(ax, 5.73, 0);
    shipSuperstructureGroup.add(archPost);
  });
  const archBeam = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(4.36, 0.18, 0.44)),
    shipMahoganyMat
  );
  archBeam.position.set(0, 7.22, 0);
  shipSuperstructureGroup.add(archBeam);

  const bridgeArchSign = createFloatingLabel('🧭 Lorong ke Ruang Kendali Kapal', '#38bdf8');
  bridgeArchSign.position.set(0, 7.02, 0.28);
  bridgeArchSign.scale.set(2.8, 0.56, 1);
  shipSuperstructureGroup.add(bridgeArchSign);

  // 2) Lorong Lantai 2 (z: 0..2.4, x: ±2.3) & Ruang Kendali Kapal / Ship's Bridge (z: 2.4..5.6, x: ±4.4)
  const bridgeCorridorFloor = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(4.6, 0.12, 2.5)),
    shipTeakDeckMat
  );
  bridgeCorridorFloor.position.set(0, 4.14, 1.2);
  bridgeCorridorFloor.userData.walkable = true;
  shipSuperstructureGroup.add(bridgeCorridorFloor);
  walkableObjects.push(bridgeCorridorFloor);

  const bridgeMainFloor = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(8.8, 0.12, 3.35)),
    shipTeakDeckMat
  );
  bridgeMainFloor.position.set(0, 4.14, 4.02);
  bridgeMainFloor.userData.walkable = true;
  shipSuperstructureGroup.add(bridgeMainFloor);
  walkableObjects.push(bridgeMainFloor);

  // Pelat soffit bawah dek Bridge + 2 konsol penyangga miring bersih di atas teras Dek 1 (bebas papanTaman/returnPortal)
  const bridgeUnderDeck = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(9.05, 0.18, 5.75)),
    shipWhiteBulkheadMat
  );
  bridgeUnderDeck.position.set(0, 3.98, 2.86);
  shipSuperstructureGroup.add(bridgeUnderDeck);

  const bridgeOuterBand = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(9.2, 0.18, 5.88)),
    shipNavalTrimMat
  );
  bridgeOuterBand.position.set(0, 4.04, 2.86);
  shipSuperstructureGroup.add(bridgeOuterBand);

  [-3.85, 3.85].forEach((bx) => {
    const brace = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.28, 0.24, 2.65)),
      shipMahoganyMat
    );
    brace.position.set(bx, 3.45, 1.2);
    brace.rotation.x = -0.44;
    shipSuperstructureGroup.add(brace);
  });

  // Dinding bawah mahogany & jendela kaca panoramik di Lorong & Ruang Kendali Kapal
  const addBridgeWallPanel = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(trackShipDisp(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    shipSuperstructureGroup.add(m);
    obstacleObjects.push(m);
    return m;
  };

  // Dinding samping koridor (x = ±2.26, z: 0..2.35)
  [-2.26, 2.26].forEach((cx) => {
    addBridgeWallPanel(0.18, 1.08, 2.35, cx, 4.74, 1.18, shipWhiteBulkheadMat);
    addBridgeWallPanel(0.08, 2.02, 2.15, cx, 6.26, 1.18, shipPanoramicGlassMat);
    addBridgeWallPanel(0.2, 0.56, 2.35, cx, 7.52, 1.18, shipWhiteBulkheadMat);
  });
  // Dinding transisi bahu Bridge (z = 2.38, x: -4.4..-2.2 & +2.2..+4.4)
  [-3.32, 3.32].forEach((sx) => {
    addBridgeWallPanel(2.16, 1.08, 0.18, sx, 4.74, 2.38, shipWhiteBulkheadMat);
    addBridgeWallPanel(2.0, 2.02, 0.08, sx, 6.26, 2.38, shipPanoramicGlassMat);
    addBridgeWallPanel(2.16, 0.56, 0.2, sx, 7.52, 2.38, shipWhiteBulkheadMat);
  });
  // Dinding samping sayap Bridge (x = ±4.38, z: 2.38..5.62)
  [-4.38, 4.38].forEach((wx) => {
    addBridgeWallPanel(0.2, 1.08, 3.28, wx, 4.74, 4.0, shipWhiteBulkheadMat);
    addBridgeWallPanel(0.08, 2.02, 3.04, wx, 6.26, 4.0, shipPanoramicGlassMat);
    addBridgeWallPanel(0.22, 0.56, 3.28, wx, 7.52, 4.0, shipWhiteBulkheadMat);
  });
  // Dinding depan panoramik haluan Bridge (z = 5.62, x: -4.45..+4.45) menghadap cakrawala laut
  addBridgeWallPanel(8.92, 1.08, 0.22, 0, 4.74, 5.62, shipWhiteBulkheadMat);
  addBridgeWallPanel(8.56, 2.04, 0.08, 0, 6.26, 5.62, shipPanoramicGlassMat);
  addBridgeWallPanel(8.92, 0.56, 0.24, 0, 7.52, 5.62, shipWhiteBulkheadMat);

  // Tiang bingkai kaca vertikal (mullions) di jendela panoramik haluan & sudut Bridge
  [-4.36, -2.18, 0, 2.18, 4.36].forEach((mx) => {
    const mullion = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.14, 2.16, 0.18)),
      shipNavalTrimMat
    );
    mullion.position.set(mx, 6.26, 5.62);
    shipSuperstructureGroup.add(mullion);
  });
  [-4.36, 4.36].forEach((mx) => {
    const sideMullion = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.18, 2.16, 0.14)),
      shipNavalTrimMat
    );
    sideMullion.position.set(mx, 6.26, 3.95);
    shipSuperstructureGroup.add(sideMullion);
  });

  // Plafon Ruang Kendali Kapal (menyambung rata dengan loftCeiling di y = 7.86)
  const bridgeCeiling = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(9.0, 0.16, 5.75)),
    shipWhiteBulkheadMat
  );
  bridgeCeiling.position.set(0, 7.86, 2.86);
  shipSuperstructureGroup.add(bridgeCeiling);
  obstacleObjects.push(bridgeCeiling);

  // Lampu plafon Ruang Kendali Kapal
  const bridgeLamp = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.32, 0.36, 0.12, 12)),
    shipMastBeaconMat
  );
  bridgeLamp.position.set(0, 7.72, 3.65);
  shipSuperstructureGroup.add(bridgeLamp);

  // 2a) Roda Kemudi Kayu Kapal (Ship Wheel) di pusat Ruang Kendali (z = 4.82)
  const wheelStandGroup = new THREE.Group();
  wheelStandGroup.position.set(0, 4.2, 4.82);

  const helmColumn = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(0.56, 1.08, 0.42)),
    shipMahoganyMat
  );
  helmColumn.position.y = 0.54;
  wheelStandGroup.add(helmColumn);

  const helmCap = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(0.66, 0.1, 0.5)),
    shipBrassMat
  );
  helmCap.position.y = 1.1;
  wheelStandGroup.add(helmCap);

  const shipWheelPivot = new THREE.Group();
  shipWheelPivot.position.set(0, 1.12, -0.26);
  shipWheelPivot.rotation.x = 0.18;

  const wheelOuterRim = new THREE.Mesh(
    trackShipDisp(new THREE.TorusGeometry(0.46, 0.055, 8, 20)),
    shipMahoganyMat
  );
  shipWheelPivot.add(wheelOuterRim);

  const wheelInnerRim = new THREE.Mesh(
    trackShipDisp(new THREE.TorusGeometry(0.28, 0.03, 6, 16)),
    shipBrassMat
  );
  shipWheelPivot.add(wheelInnerRim);

  const wheelHub = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 12)),
    shipBrassMat
  );
  wheelHub.rotation.x = Math.PI / 2;
  shipWheelPivot.add(wheelHub);

  const spokeGeo = trackShipDisp(new THREE.CylinderGeometry(0.025, 0.028, 1.18, 6));
  for (let s = 0; s < 4; s += 1) {
    const spoke = new THREE.Mesh(spokeGeo, shipMahoganyMat);
    spoke.rotation.z = (s * Math.PI) / 4;
    shipWheelPivot.add(spoke);
  }
  wheelStandGroup.add(shipWheelPivot);
  shipSuperstructureGroup.add(wheelStandGroup);

  // 2b) Konsol Kompas & Peta Laut Bercahaya Lembut (kiri kemudi, x = -2.35, z = 4.72)
  const chartConsoleGroup = new THREE.Group();
  chartConsoleGroup.position.set(-2.35, 4.2, 4.72);

  const chartCabinet = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(2.15, 0.96, 0.96)),
    shipMahoganyMat
  );
  chartCabinet.position.y = 0.48;
  chartConsoleGroup.add(chartCabinet);

  // Tekstur Peta Laut Nusantara & Kompas prosedural bercahaya lembut
  const chartCanvas = document.createElement('canvas');
  chartCanvas.width = 256;
  chartCanvas.height = 160;
  const cCtx = chartCanvas.getContext('2d');
  cCtx.fillStyle = '#0c2740';
  cCtx.fillRect(0, 0, 256, 160);
  cCtx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
  cCtx.lineWidth = 1.5;
  for (let gx = 32; gx < 256; gx += 32) {
    cCtx.beginPath();
    cCtx.moveTo(gx, 0);
    cCtx.lineTo(gx, 160);
    cCtx.stroke();
  }
  for (let gy = 32; gy < 160; gy += 32) {
    cCtx.beginPath();
    cCtx.moveTo(0, gy);
    cCtx.lineTo(256, gy);
    cCtx.stroke();
  }
  // Gugusan pulau Nusantara halus & garis rute layar
  cCtx.fillStyle = 'rgba(52, 211, 153, 0.48)';
  [
    [42, 74, 24, 12],
    [82, 92, 30, 10],
    [118, 62, 24, 18],
    [152, 78, 16, 16],
    [196, 86, 32, 14],
  ].forEach(([ix, iy, iw, ih]) => {
    cCtx.beginPath();
    cCtx.ellipse(ix, iy, iw * 0.5, ih * 0.5, 0.15, 0, Math.PI * 2);
    cCtx.fill();
  });
  cCtx.strokeStyle = '#fbbf24';
  cCtx.lineWidth = 2;
  cCtx.setLineDash([5, 4]);
  cCtx.beginPath();
  cCtx.moveTo(42, 74);
  cCtx.quadraticCurveTo(118, 118, 196, 86);
  cCtx.stroke();
  cCtx.setLineDash([]);
  // Mawar kompas kanan atas peta
  cCtx.strokeStyle = '#67e8f9';
  cCtx.beginPath();
  cCtx.arc(216, 36, 18, 0, Math.PI * 2);
  cCtx.stroke();
  cCtx.fillStyle = '#fde047';
  cCtx.font = 'bold 12px sans-serif';
  cCtx.textAlign = 'center';
  cCtx.fillText('U', 216, 16);
  const seaChartTex = trackShipDisp(new THREE.CanvasTexture(chartCanvas));
  seaChartTex.colorSpace = THREE.SRGBColorSpace;
  const seaChartMat = trackShipDisp(
    new THREE.MeshStandardMaterial({
      map: seaChartTex,
      emissive: 0x0e7490,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );

  const chartScreen = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.72, 0.05, 0.78)),
    seaChartMat
  );
  chartScreen.position.set(-0.1, 0.99, -0.02);
  chartScreen.rotation.x = 0.14;
  chartConsoleGroup.add(chartScreen);

  // Binnacle kompas kuningan bercahaya lembut di sudut kanan meja peta
  const binnacleBase = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 12)),
    shipBrassMat
  );
  binnacleBase.position.set(0.84, 1.08, 0.08);
  chartConsoleGroup.add(binnacleBase);

  const compassGlowGlobe = new THREE.Mesh(
    trackShipDisp(new THREE.SphereGeometry(0.13, 10, 8)),
    shipConsoleGlowMat
  );
  compassGlowGlobe.position.set(0.84, 1.24, 0.08);
  chartConsoleGroup.add(compassGlowGlobe);
  shipSuperstructureGroup.add(chartConsoleGroup);

  // 2c) Tuas Telegraf Mesin Kapal (kanan kemudi, x = 1.75, z = 4.78)
  const telegraphGroup = new THREE.Group();
  telegraphGroup.position.set(1.75, 4.2, 4.78);

  const teleBase = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 12)),
    shipBrassMat
  );
  teleBase.position.y = 0.07;
  telegraphGroup.add(teleBase);

  const teleColumn = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.08, 0.11, 0.88, 10)),
    shipBrassMat
  );
  teleColumn.position.y = 0.56;
  telegraphGroup.add(teleColumn);

  const teleDial = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16)),
    shipBrassMat
  );
  teleDial.rotation.z = Math.PI / 2;
  teleDial.position.y = 1.08;
  telegraphGroup.add(teleDial);

  const teleFace = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.19, 0.19, 0.155, 16)),
    shipConsoleGlowMat
  );
  teleFace.rotation.z = Math.PI / 2;
  teleFace.position.y = 1.08;
  telegraphGroup.add(teleFace);

  [-0.14, 0.14].forEach((lx, idx) => {
    const leverArm = new THREE.Mesh(
      trackShipDisp(new THREE.CylinderGeometry(0.022, 0.022, 0.42, 6)),
      shipRailMetalMat
    );
    leverArm.position.set(lx, 1.24, idx === 0 ? -0.08 : 0.06);
    leverArm.rotation.x = idx === 0 ? -0.35 : 0.22;
    telegraphGroup.add(leverArm);

    const leverKnob = new THREE.Mesh(
      trackShipDisp(new THREE.SphereGeometry(0.055, 8, 8)),
      shipMahoganyMat
    );
    leverKnob.position.set(lx, 1.42, idx === 0 ? -0.15 : 0.1);
    telegraphGroup.add(leverKnob);
  });
  shipSuperstructureGroup.add(telegraphGroup);

  // 3) Tangga Kapal (Companionway Stairs) Lantai 2 -> Upper Deck di sisi kanan depan Lt. 2 (x = 3.65, z = -1.75)
  const stairUpGroup = new THREE.Group();
  stairUpGroup.position.set(3.65, 4.2, -1.75);

  // 9 anak tangga kayu landai & jelas menuju palka geladak atas
  const stairStepGeo = trackShipDisp(new THREE.BoxGeometry(1.38, 0.12, 0.34));
  const stairGlowStripGeo = trackShipDisp(new THREE.BoxGeometry(1.24, 0.03, 0.05));
  for (let step = 0; step < 9; step += 1) {
    const sy = 0.2 + step * 0.38;
    const sz = 0.72 - step * 0.18;
    const tread = new THREE.Mesh(stairStepGeo, shipTeakDeckMat);
    tread.position.set(0, sy, sz);
    stairUpGroup.add(tread);

    const glowEdge = new THREE.Mesh(stairGlowStripGeo, shipMastBeaconMat);
    glowEdge.position.set(0, sy + 0.065, sz + 0.14);
    stairUpGroup.add(glowEdge);
  }
  // 2 balok stringer & pegangan tangga kuningan landai
  [-0.74, 0.74].forEach((sx) => {
    const stringer = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.1, 0.22, 3.6)),
      shipMahoganyMat
    );
    stringer.position.set(sx, 1.85, 0.0);
    stringer.rotation.x = 1.08;
    stairUpGroup.add(stringer);

    const handrail = new THREE.Mesh(
      trackShipDisp(new THREE.CylinderGeometry(0.035, 0.035, 3.55, 8)),
      shipBrassMat
    );
    handrail.position.set(sx, 2.65, 0.16);
    handrail.rotation.x = 1.08;
    stairUpGroup.add(handrail);
  });

  // Hitbox luas DoubleSide ramah klik PC & Tap-to-Go HP
  const stairUpHitbox = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.75, 3.5, 2.0)),
    trackShipDisp(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  stairUpHitbox.position.set(0, 1.75, 0.05);
  stairUpGroup.add(stairUpHitbox);

  const stairUpLabel = createFloatingLabel('⬆️ Tangga ke Upper Deck (360°)', '#fbbf24');
  stairUpLabel.position.set(0, 3.12, 0.55);
  stairUpLabel.userData.baseY = 3.12;
  stairUpLabel.userData.phase = 1.6;
  stairUpGroup.add(stairUpLabel);
  floatingSprites.push(stairUpLabel);

  const naikUpperDeckPortal = registerInteractiveGroup(stairUpGroup, {
    id: 'naik-upper-deck',
    type: 'vertical',
    label: '⬆️ Tangga Kapal ke Upper Deck (Geladak Atas 360°)',
    highlightColor: 0xf59e0b,
    isInterior: true,
  });
  shipSuperstructureGroup.add(naikUpperDeckPortal);
  interactiveObjects.push(naikUpperDeckPortal);

  // 4) UPPER DECK (Geladak Paling Atas Terbuka 360°, y permukaan = 8.10)
  const upperDeckMainFloor = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(12.5, 0.14, 9.9)),
    shipTeakDeckMat
  );
  upperDeckMainFloor.position.set(0, 8.03, -4.7);
  upperDeckMainFloor.userData.walkable = true;
  shipSuperstructureGroup.add(upperDeckMainFloor);
  walkableObjects.push(upperDeckMainFloor);

  const upperDeckBowFloor = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(9.2, 0.14, 5.5)),
    shipTeakDeckMat
  );
  upperDeckBowFloor.position.set(0, 8.03, 3.0);
  upperDeckBowFloor.userData.walkable = true;
  shipSuperstructureGroup.add(upperDeckBowFloor);
  walkableObjects.push(upperDeckBowFloor);

  // Lis pinggiran geladak atas putih-biru laut agar tampak berlapis rapi dari bawah & Mode Atas
  const upperDeckTrimMain = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(12.68, 0.22, 10.08)),
    shipWhiteBulkheadMat
  );
  upperDeckTrimMain.position.set(0, 7.98, -4.7);
  shipSuperstructureGroup.add(upperDeckTrimMain);

  const upperDeckTrimBow = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(9.38, 0.22, 5.66)),
    shipWhiteBulkheadMat
  );
  upperDeckTrimBow.position.set(0, 7.98, 3.0);
  shipSuperstructureGroup.add(upperDeckTrimBow);

  // Pagar Pembatas Dek (Maritime Railing) mengelilingi seluruh tepi Upper Deck (bentuk T tanpa celah jatuh!)
  const addDeckRailSegment = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const angle = Math.atan2(dx, dz);

    const seg = new THREE.Group();
    seg.position.set(midX, 8.1, midZ);
    seg.rotation.y = angle;

    // Pegangan atas kayu jati + 2 rel pengaman horizontal stainless
    const topRail = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.11, 0.09, len + 0.08)),
      shipMahoganyMat
    );
    topRail.position.y = 1.08;
    seg.add(topRail);

    [0.42, 0.74].forEach((ry) => {
      const midRail = new THREE.Mesh(
        trackShipDisp(new THREE.CylinderGeometry(0.025, 0.025, len, 6)),
        shipRailMetalMat
      );
      midRail.rotation.x = Math.PI / 2;
      midRail.position.y = ry;
      seg.add(midRail);
    });

    // Tiang stanchion putih tiap ~1.6m
    const posts = Math.max(2, Math.round(len / 1.65) + 1);
    const postGeo = trackShipDisp(new THREE.CylinderGeometry(0.038, 0.044, 1.08, 6));
    for (let p = 0; p < posts; p += 1) {
      const t = posts === 1 ? 0.5 : p / (posts - 1);
      const post = new THREE.Mesh(postGeo, shipWhiteBulkheadMat);
      post.position.set(0, 0.54, -len / 2 + t * len);
      seg.add(post);
    }
    shipSuperstructureGroup.add(seg);
  };

  // Keliling penuh Upper Deck: Buritan Utara (-Z) -> Sisi Barat -> Bahu Depan -> Haluan (+Z) -> Sisi Timur -> kembali
  const deckPerimeter = [
    [-6.12, -9.52],
    [6.12, -9.52],
    [6.12, 0.18],
    [4.48, 0.18],
    [4.48, 5.62],
    [-4.48, 5.62],
    [-4.48, 0.18],
    [-6.12, 0.18],
  ];
  for (let i = 0; i < deckPerimeter.length; i += 1) {
    const [x1, z1] = deckPerimeter[i];
    const [x2, z2] = deckPerimeter[(i + 1) % deckPerimeter.length];
    addDeckRailSegment(x1, z1, x2, z2);
  }

  // 4a) Palka & Tangga Turun dari Upper Deck -> Lantai 2 & Bridge (`turun-lantai2`, x = 3.65, z = -1.75)
  const stairDownGroup = new THREE.Group();
  stairDownGroup.position.set(3.65, 8.1, -1.75);

  // Bingkai palka kayu + anak tangga turun yang terlihat jelas dari atas
  const hatchRim = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.66, 0.24, 1.72)),
    shipMahoganyMat
  );
  hatchRim.position.y = 0.12;
  stairDownGroup.add(hatchRim);

  const hatchWell = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.38, 0.26, 1.42)),
    trackShipDisp(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }))
  );
  hatchWell.position.y = 0.12;
  stairDownGroup.add(hatchWell);

  for (let d = 0; d < 3; d += 1) {
    const downStep = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(1.24, 0.06, 0.26)),
      shipTeakDeckMat
    );
    downStep.position.set(0, 0.18 - d * 0.05, 0.42 - d * 0.34);
    stairDownGroup.add(downStep);
  }

  // Pagar pengaman kuningan mengelilingi 3 sisi palka (sisi depan terbuka sebagai akses masuk turun)
  [
    [-0.82, 0, 0.06, 1.66],
    [0.82, 0, 0.06, 1.66],
    [0, -0.82, 1.66, 0.06],
  ].forEach(([rx, rz, rw, rd]) => {
    const railBar = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(rw, 0.08, rd)),
      shipBrassMat
    );
    railBar.position.set(rx, 0.96, rz);
    stairDownGroup.add(railBar);
  });
  [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      trackShipDisp(new THREE.CylinderGeometry(0.04, 0.04, 0.96, 6)),
      shipBrassMat
    );
    post.position.set(px, 0.48, pz);
    stairDownGroup.add(post);
  });

  const stairDownHitbox = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.9, 1.6, 1.95)),
    trackShipDisp(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  stairDownHitbox.position.y = 0.78;
  stairDownGroup.add(stairDownHitbox);

  const stairDownLabel = createFloatingLabel('⬇️ Turun ke Lt. 2 & Bridge', '#38bdf8');
  stairDownLabel.position.set(0, 1.72, 0);
  stairDownLabel.userData.baseY = 1.72;
  stairDownLabel.userData.phase = 3.1;
  stairDownGroup.add(stairDownLabel);
  floatingSprites.push(stairDownLabel);

  const turunLantai2Portal = registerInteractiveGroup(stairDownGroup, {
    id: 'turun-lantai2',
    type: 'vertical',
    label: '⬇️ Tangga Turun ke Lantai 2 & Ruang Kendali Kapal',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  shipSuperstructureGroup.add(turunLantai2Portal);
  interactiveObjects.push(turunLantai2Portal);

  // 4b) Tiang Bendera & Radar Kapal di sudut belakang kanan Upper Deck (x = 4.45, z = -7.85)
  // Koridor tengah Utara (-Z) tetap 100% terbuka lega menghadap Megastruktur Utara!
  // Tinggi puncak finial = 8.10 + 4.52 = 12.62 (roof-beacon baseY = 12.66 tepat +4 cm di atasnya)
  const upperMastGroup = new THREE.Group();
  upperMastGroup.position.set(4.45, 8.1, -7.85);

  const upperMastBase = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 10)),
    shipWhiteBulkheadMat
  );
  upperMastBase.position.y = 0.14;
  upperMastGroup.add(upperMastBase);

  const upperMastPole = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.08, 0.14, 4.12, 10)),
    shipWhiteBulkheadMat
  );
  upperMastPole.position.y = 2.32;
  upperMastGroup.add(upperMastPole);

  const upperMastCross = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 6)),
    shipRailMetalMat
  );
  upperMastCross.rotation.z = Math.PI / 2;
  upperMastCross.position.y = 2.92;
  upperMastGroup.add(upperMastCross);

  // Scanner radar berputar pelan (patuh Smart Eco Mode)
  const shipRadarSpinner = new THREE.Group();
  shipRadarSpinner.position.y = 3.36;
  const radarBar = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.36, 0.12, 0.18)),
    shipNavalTrimMat
  );
  shipRadarSpinner.add(radarBar);
  const radarTip = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.42, 0.05, 0.08)),
    shipBrassMat
  );
  shipRadarSpinner.add(radarTip);
  upperMastGroup.add(shipRadarSpinner);

  // Bendera bahari berkibar lembut di puncak tiang
  const shipUpperFlag = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(1.25, 0.42, 0.05)),
    trackShipDisp(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.55 }))
  );
  shipUpperFlag.position.set(-0.66, 3.92, 0);
  upperMastGroup.add(shipUpperFlag);

  // Lentera puncak tiang (finial top = 8.10 + 4.44 + 0.08 = 12.62)
  const mastTopFinial = new THREE.Mesh(
    trackShipDisp(new THREE.SphereGeometry(0.11, 10, 8)),
    shipMastBeaconMat
  );
  mastTopFinial.position.y = 4.41;
  upperMastGroup.add(mastTopFinial);
  shipSuperstructureGroup.add(upperMastGroup);

  // 4c) Teropong Dek Kuningan di haluan Upper Deck (0, 8.10, 4.92) menghadap laut lepas (+Z)
  const telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(0, 8.1, 4.92);

  const scopeStand = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.06, 0.14, 1.18, 8)),
    shipBrassMat
  );
  scopeStand.position.y = 0.59;
  telescopeGroup.add(scopeStand);

  const scopeTube = new THREE.Mesh(
    trackShipDisp(new THREE.CylinderGeometry(0.085, 0.055, 0.72, 10)),
    shipBrassMat
  );
  scopeTube.rotation.x = Math.PI / 2 - 0.12;
  scopeTube.position.set(0, 1.24, 0.1);
  telescopeGroup.add(scopeTube);

  const scopeLens = new THREE.Mesh(
    trackShipDisp(new THREE.CircleGeometry(0.078, 10)),
    shipConsoleGlowMat
  );
  scopeLens.position.set(0, 1.28, 0.46);
  telescopeGroup.add(scopeLens);
  shipSuperstructureGroup.add(telescopeGroup);

  // 4d) 2 Kursi Santai Geladak (port side) & 1 Bangku Rendah Utara (tidak menghalangi Megastruktur Utara)
  [-3.2, -5.8].forEach((lz) => {
    const lounger = new THREE.Group();
    lounger.position.set(-4.45, 8.1, lz);
    lounger.rotation.y = Math.PI / 2;

    const frame = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.76, 0.14, 1.65)),
      shipMahoganyMat
    );
    frame.position.y = 0.34;
    lounger.add(frame);

    const cushion = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.68, 0.08, 1.15)),
      shipCanvasSeatMat
    );
    cushion.position.set(0, 0.44, 0.2);
    lounger.add(cushion);

    const backrest = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.68, 0.09, 0.68)),
      shipCanvasSeatMat
    );
    backrest.position.set(0, 0.66, -0.56);
    backrest.rotation.x = 0.62;
    lounger.add(backrest);

    [-0.32, 0.32].forEach((lx) => {
      [-0.65, 0.65].forEach((lzz) => {
        const leg = new THREE.Mesh(
          trackShipDisp(new THREE.BoxGeometry(0.07, 0.32, 0.07)),
          shipMahoganyMat
        );
        leg.position.set(lx, 0.16, lzz);
        lounger.add(leg);
      });
    });
    shipSuperstructureGroup.add(lounger);
  });

  // Bangku dek rendah di sisi belakang tengah (y = 8.10..8.82, profil sangat rendah menjaga vista Utara -Z!)
  const northBench = new THREE.Group();
  northBench.position.set(0, 8.1, -8.35);
  const benchSeat = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(2.5, 0.1, 0.56)),
    shipTeakDeckMat
  );
  benchSeat.position.y = 0.46;
  northBench.add(benchSeat);
  const benchBack = new THREE.Mesh(
    trackShipDisp(new THREE.BoxGeometry(2.5, 0.3, 0.08)),
    shipMahoganyMat
  );
  benchBack.position.set(0, 0.68, 0.24);
  northBench.add(benchBack);
  [-1.0, 1.0].forEach((bx) => {
    const leg = new THREE.Mesh(
      trackShipDisp(new THREE.BoxGeometry(0.12, 0.46, 0.48)),
      shipMahoganyMat
    );
    leg.position.set(bx, 0.23, 0);
    northBench.add(leg);
  });
  shipSuperstructureGroup.add(northBench);

  // 4e) Lentera Navigasi Port (Merah Kiri) & Starboard (Hijau Kanan) — berpendar indah saat Sore & Malam
  const addNavLantern = (x, z, bulbMat) => {
    const lan = new THREE.Group();
    lan.position.set(x, 8.1, z);
    const housing = new THREE.Mesh(
      trackShipDisp(new THREE.CylinderGeometry(0.13, 0.16, 0.24, 8)),
      shipBrassMat
    );
    housing.position.y = 1.18;
    lan.add(housing);
    const bulb = new THREE.Mesh(
      trackShipDisp(new THREE.OctahedronGeometry(0.15, 0)),
      bulbMat
    );
    bulb.position.y = 1.38;
    lan.add(bulb);
    const cap = new THREE.Mesh(
      trackShipDisp(new THREE.ConeGeometry(0.16, 0.14, 8)),
      shipBrassMat
    );
    cap.position.y = 1.56;
    lan.add(cap);
    shipSuperstructureGroup.add(lan);
  };
  // Port (Merah - Kiri kapal)
  addNavLantern(-4.48, 5.62, shipPortRedLanternMat);
  addNavLantern(-6.12, 0.18, shipPortRedLanternMat);
  // Starboard (Hijau - Kanan kapal)
  addNavLantern(4.48, 5.62, shipStarboardGreenLanternMat);
  addNavLantern(6.12, 0.18, shipStarboardGreenLanternMat);

  house.add(shipSuperstructureGroup);

  // =========================================================================
  // PEROMBAKAN TOTAL TEMA `bawah-air` (Fase v2.9.2):
  // Kompleks Habitat Tabung & Kubah Bertekanan Bawah Laut Tanpa Atap Darat:
  // - Lambung silindris baja-titanium + cincin penguat struktural (pressure ribs)
  // - Tekstur pelat & paku keling prosedural (CanvasTexture, 0 file eksternal)
  // - Jendela porthole tebal melingkar berpendar cyan-aqua
  // - Koridor tabung penghubung kedap air melayang di atas dek tanpa menghalangi
  //   4 palka kedap air (`airlock-hatch`) maupun seluruh papan tautan
  // - Sabuk pelat bawah tabung untuk personalisasi warna/gambar dinding/pagar (0 z-fighting)
  // - Ekspansi Lantai 2 bertekanan modern (`portal-lt2-jelajah` + palka naik Lt. 3)
  // - Lantai 3: Kubah Observasi Kaca Akrilik Bertekanan 360° (`y = 8.40`, walkRadius = 4.15m)
  //   + Panel Sonar/Kedalaman prosedural + Palka Turun Lt. 2 + Menara Sonar (puncak y = 15.46)
  // =========================================================================
  const underwaterHabitatGroup = new THREE.Group();
  underwaterHabitatGroup.name = 'bawah-air-pressurized-habitat';
  underwaterHabitatGroup.visible = false;

  const trackAquaDisp = (item) => {
    if (item && typeof item.dispose === 'function') houseDisposables.push(item);
    return item;
  };

  // Tekstur pelat baja-titanium bertekanan dengan sambungan las & paku keling prosedural
  const aquaHullCanvas = document.createElement('canvas');
  aquaHullCanvas.width = 256;
  aquaHullCanvas.height = 256;
  const ahCtx = aquaHullCanvas.getContext('2d');
  ahCtx.fillStyle = '#1e324a';
  ahCtx.fillRect(0, 0, 256, 256);
  // Panel pelat bertingkat
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 2; col += 1) {
      const rx = col * 128 + (row % 2 === 1 ? 64 : 0);
      const ry = row * 64;
      ahCtx.fillStyle = (row + col) % 2 === 0 ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.14)';
      ahCtx.fillRect(rx % 256, ry, 126, 62);
      ahCtx.strokeStyle = 'rgba(10,18,32,0.68)';
      ahCtx.lineWidth = 2;
      ahCtx.strokeRect((rx % 256) + 1, ry + 1, 124, 60);
      // Paku keling di tepi sambungan pelat
      ahCtx.fillStyle = 'rgba(186,230,253,0.34)';
      for (let rv = 12; rv < 120; rv += 24) {
        ahCtx.beginPath();
        ahCtx.arc((rx + rv) % 256, ry + 7, 2.1, 0, Math.PI * 2);
        ahCtx.arc((rx + rv) % 256, ry + 55, 2.1, 0, Math.PI * 2);
        ahCtx.fill();
      }
    }
  }
  const aquaHullTex = trackAquaDisp(new THREE.CanvasTexture(aquaHullCanvas));
  aquaHullTex.colorSpace = THREE.SRGBColorSpace;
  aquaHullTex.wrapS = THREE.RepeatWrapping;
  aquaHullTex.wrapT = THREE.RepeatWrapping;
  aquaHullTex.repeat.set(3, 2);

  // Tekstur Panel Sonar & Kedalaman Prosedural untuk Kubah Observasi Lantai 3
  const aquaSonarCanvas = document.createElement('canvas');
  aquaSonarCanvas.width = 512;
  aquaSonarCanvas.height = 256;
  const asCtx = aquaSonarCanvas.getContext('2d');
  asCtx.fillStyle = '#071929';
  asCtx.fillRect(0, 0, 512, 256);
  asCtx.strokeStyle = '#22d3ee';
  asCtx.lineWidth = 4;
  asCtx.strokeRect(8, 8, 496, 240);
  // Layar Radar Sonar melingkar di kiri
  const sonarCx = 132;
  const sonarCy = 128;
  asCtx.fillStyle = 'rgba(6, 78, 99, 0.45)';
  asCtx.beginPath();
  asCtx.arc(sonarCx, sonarCy, 92, 0, Math.PI * 2);
  asCtx.fill();
  [30, 60, 90].forEach((rr) => {
    asCtx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
    asCtx.lineWidth = 2;
    asCtx.beginPath();
    asCtx.arc(sonarCx, sonarCy, rr, 0, Math.PI * 2);
    asCtx.stroke();
  });
  // Sapuan sektor sonar & 3 titik stasiun kubah tetangga
  asCtx.fillStyle = 'rgba(45, 212, 191, 0.28)';
  asCtx.beginPath();
  asCtx.moveTo(sonarCx, sonarCy);
  asCtx.arc(sonarCx, sonarCy, 90, -0.95, -0.25);
  asCtx.closePath();
  asCtx.fill();
  [
    [sonarCx - 48, sonarCy - 34],
    [sonarCx + 52, sonarCy - 28],
    [sonarCx + 42, sonarCy + 46],
  ].forEach(([bx, by]) => {
    asCtx.fillStyle = '#67e8f9';
    asCtx.beginPath();
    asCtx.arc(bx, by, 5.5, 0, Math.PI * 2);
    asCtx.fill();
  });
  // Telemetri kedalaman & tekanan di sisi kanan
  asCtx.fillStyle = '#67e8f9';
  asCtx.font = '800 22px system-ui, sans-serif';
  asCtx.textAlign = 'left';
  asCtx.fillText('SONAR KUBAH 360°', 252, 46);
  asCtx.fillStyle = '#e0f2fe';
  asCtx.font = '700 20px monospace';
  asCtx.fillText('DEPTH   : 420.0 M', 252, 88);
  asCtx.fillText('PRESS   : 43.2 ATM', 252, 122);
  asCtx.fillStyle = '#34d399';
  asCtx.fillText('HULL    : 100% SEALED', 252, 156);
  asCtx.fillText('O2 / AIR: NOMINAL 99%', 252, 190);
  asCtx.fillStyle = '#38bdf8';
  asCtx.font = '600 17px system-ui, sans-serif';
  asCtx.fillText('3 STASIUN TETANGGA TERDETEKSI', 252, 224);

  const aquaSonarTex = trackAquaDisp(new THREE.CanvasTexture(aquaSonarCanvas));
  aquaSonarTex.colorSpace = THREE.SRGBColorSpace;

  const aquaHullMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      map: aquaHullTex,
      color: 0xdbeafe,
      roughness: 0.36,
      metalness: 0.56,
    })
  );
  const aquaRibMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.66 })
  );
  const aquaDarkSteelMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({ color: 0x0f2238, roughness: 0.44, metalness: 0.52 })
  );
  const aquaDeckFloorMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({ color: 0x1b2e46, roughness: 0.55, metalness: 0.35 })
  );
  const aquaCyanGlowMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.88,
      roughness: 0.18,
    })
  );
  const aquaPortholeGlassMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x0891b2,
      emissiveIntensity: 0.62,
      roughness: 0.12,
      metalness: 0.18,
    })
  );
  const aquaAcrylicDomeMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0369a1,
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.24,
      roughness: 0.1,
      metalness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const aquaSonarBeaconMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.96,
      roughness: 0.18,
    })
  );
  const aquaSonarScreenMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      map: aquaSonarTex,
      emissive: 0x0e7490,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );

  // =========================================================================
  // BENTUK LUAR SILINDER KAPAL SELAM BERTEKANAN (`bawah-air` — Penyempurnaan v2.9.2):
  // - Lambung utama silinder horizontal bertekanan dengan 2 tutup ujung setengah bola
  //   (hemispherical pressure end-caps) di Barat & Timur + sirip selam (dive planes)
  // - Rusuk cincin penguat struktural melingkar (circumferential pressure ribs)
  // - Leher menara koning melengkung organik menyatu ke Kubah Observasi Lantai 3
  // - Tabung Airlock Transparan menonjol di depan pintu masuk utama (z: 0.25..3.55)
  //   dengan palka luar terbuka, sekat cincin tengah, indikator tekanan, & mikro-gelembung
  // - 2 Pintu Akses Modular Lantai 1: Ruang Makan/Galley (Barat) & Dock Kapsul Pelontar Darurat (Timur)
  // =========================================================================
  // Selubung melengkung depan-belakang & atas-bawah menyamarkan penuh kotak inti menjadi tabung silinder bertekanan
  [-6.22, 6.22].forEach((sx) => {
    const sideHull = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.08, 8.04, 9.94)),
      aquaHullMat
    );
    sideHull.position.set(sx, 4.02, -4.75);
    underwaterHabitatGroup.add(sideHull);
  });
  const aquaBackHull = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(12.52, 8.04, 0.08)),
    aquaHullMat
  );
  aquaBackHull.position.set(0, 4.02, -9.72);
  underwaterHabitatGroup.add(aquaBackHull);
  [-4.11, 4.11].forEach((fx) => {
    const frontSide = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(4.3, 8.04, 0.08)),
      aquaHullMat
    );
    frontSide.position.set(fx, 4.02, 0.22);
    underwaterHabitatGroup.add(frontSide);
  });
  const aquaFrontUpper = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(3.92, 4.86, 0.08)),
    aquaHullMat
  );
  aquaFrontUpper.position.set(0, 5.62, 0.22);
  underwaterHabitatGroup.add(aquaFrontUpper);

  // Bahu tabung silinder horizontal atas & samping di sepanjang sumbu X (depan z=0.22 & belakang z=-9.72)
  [-9.72, 0.22].forEach((bz) => {
    const dir = bz > -4 ? 1 : -1;
    // Lengkung bahu atas silinder kapal selam (y = 7.45..8.36)
    const topShoulderCyl = new THREE.Mesh(
      trackAquaDisp(new THREE.CylinderGeometry(0.58, 0.58, 12.6, 14, 1, false, 0, Math.PI)),
      aquaHullMat
    );
    topShoulderCyl.rotation.z = Math.PI / 2;
    topShoulderCyl.rotation.x = dir > 0 ? 0 : Math.PI;
    topShoulderCyl.position.set(0, 7.82, bz + dir * 0.04);
    underwaterHabitatGroup.add(topShoulderCyl);

    // Lengkung sabuk tengah silindris di depan & belakang (y = 4.08)
    const midRollCyl = new THREE.Mesh(
      trackAquaDisp(new THREE.CylinderGeometry(0.32, 0.32, 12.64, 12)),
      aquaRibMat
    );
    midRollCyl.rotation.z = Math.PI / 2;
    midRollCyl.position.set(0, 4.08, bz + dir * 0.14);
    underwaterHabitatGroup.add(midRollCyl);
  });

  // Dua Tutup Ujung Setengah Bola Bertekanan (Hemispherical Pressure End-Caps) di Barat & Timur
  // Dipasang di zona atas lambung (y = 4.65, skala halus 0.28 di sumbu X -> menjorok hingga x = ±7.45 di atas kepala,
  // 100% bebas jalur pejalan kaki x = ±8.6 dan 100% bebas 4 palka terowongan rahasia!)
  [-1, 1].forEach((dir) => {
    const endCap = new THREE.Mesh(
      trackAquaDisp(new THREE.SphereGeometry(4.65, 22, 14, 0, Math.PI, 0, Math.PI)),
      aquaHullMat
    );
    endCap.rotation.y = dir > 0 ? 0 : Math.PI;
    endCap.scale.set(0.28, 0.78, 1.02);
    endCap.position.set(dir * 6.22, 4.55, -4.75);
    underwaterHabitatGroup.add(endCap);

    // Cincin flensa baut khatulistiwa pengikat end-cap bertekanan
    const flange = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(4.48, 0.16, 8, 28)),
      aquaRibMat
    );
    flange.rotation.y = Math.PI / 2;
    flange.scale.set(1.02, 0.78, 1);
    flange.position.set(dir * 6.26, 4.55, -4.75);
    underwaterHabitatGroup.add(flange);

    // Sirip selam hidrostatis (dive planes) ikonik kapal selam di sisi atas (y = 5.45 -> jauh di atas jalur jalan!)
    const diveFin = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(1.45, 0.16, 2.35)),
      aquaRibMat
    );
    diveFin.position.set(dir * 7.25, 5.45, -4.75);
    diveFin.rotation.z = dir * -0.14;
    underwaterHabitatGroup.add(diveFin);
    const diveFinTip = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.14, 0.18, 2.38)),
      aquaCyanGlowMat
    );
    diveFinTip.position.set(dir * 7.96, 5.36, -4.75);
    underwaterHabitatGroup.add(diveFinTip);
  });

  // Pelat Dek Atap Bertekanan + Leher Menara Koning Melengkung Organik ke Kubah Lantai 3 (y = 7.96..8.42)
  const aquaUpperHullSlab = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(12.76, 0.36, 10.24)),
    aquaDarkSteelMat
  );
  aquaUpperHullSlab.position.set(0, 8.14, -4.75);
  underwaterHabitatGroup.add(aquaUpperHullSlab);
  obstacleObjects.push(aquaUpperHullSlab);

  // Leher menara kapal selam (conning-tower pressure neck) menyatu organik ke pangkal Kubah Lantai 3
  const aquaConningNeck = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(5.42, 5.88, 0.78, 28, 1, true)),
    aquaHullMat
  );
  aquaConningNeck.position.set(0, 8.32, -4.75);
  underwaterHabitatGroup.add(aquaConningNeck);

  // Cincin Penguat Struktural Melingkar (Circumferential Pressure Ribs — bebas tumpang tindih!)
  addExteriorPerimeterBandTo(underwaterHabitatGroup, 1.88, 0.16, 0.15, aquaRibMat, {
    frontGapHalfX: 2.1,
  });
  addExteriorPerimeterBandTo(underwaterHabitatGroup, 8.06, 0.24, 0.2, aquaRibMat);
  addExteriorPerimeterBandTo(underwaterHabitatGroup, 8.26, 0.08, 0.23, aquaCyanGlowMat);

  [-5.5, -2.75, 0, 2.75, 5.5].forEach((rx) => {
    const backRib = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.24, 8.22, 0.18)),
      aquaRibMat
    );
    backRib.position.set(rx, 4.11, -9.82);
    underwaterHabitatGroup.add(backRib);

    // Lengkungan rusuk bahu atas menyambung dari depan ke belakang di luar diameter Kubah Lt. 3
    if (Math.abs(rx) > 5.0) {
      const topRib = new THREE.Mesh(
        trackAquaDisp(new THREE.BoxGeometry(0.24, 0.22, 10.12)),
        aquaRibMat
      );
      topRib.position.set(rx, 8.38, -4.75);
      underwaterHabitatGroup.add(topRib);
    }

    if (rx === 0) {
      const topFrontRib = new THREE.Mesh(
        trackAquaDisp(new THREE.BoxGeometry(0.24, 4.42, 0.18)),
        aquaRibMat
      );
      topFrontRib.position.set(0, 6.02, 0.3);
      underwaterHabitatGroup.add(topFrontRib);
    } else {
      const frontRib = new THREE.Mesh(
        trackAquaDisp(new THREE.BoxGeometry(0.24, 8.22, 0.18)),
        aquaRibMat
      );
      frontRib.position.set(rx, 4.11, 0.3);
      underwaterHabitatGroup.add(frontRib);
    }
  });
  [-7.2, -4.75, -2.3].forEach((rz) => {
    [-6.3, 6.3].forEach((sx) => {
      const sideRib = new THREE.Mesh(
        trackAquaDisp(new THREE.BoxGeometry(0.16, 8.2, 0.22)),
        aquaRibMat
      );
      sideRib.position.set(sx, 4.1, rz);
      underwaterHabitatGroup.add(sideRib);
    });
  });

  // Sabuk Pelat Bawah Tabung untuk Personalisasi Warna / Gambar Dinding / Pagar (0 z-fighting!)
  {
    const aquaBeltMat = trackAquaDisp(
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        roughness: 0.44,
        metalness: 0.28,
        side: THREE.FrontSide,
      })
    );
    seamlessLowerWallMaterials.push({ mat: aquaBeltMat, defaultColorHex: 0x1e3a5f });

    const ox = 6.36;
    const fz = 0.34;
    const bz = -9.84;
    const cr = 0.36;
    const beltBaseY = 0.16;
    const beltH = 1.56;
    const tileW = beltH * 2.0;

    const beltPoints = [
      [2.18, fz],
      ...sampleCornerArcPoints(ox - cr, fz - cr, cr, Math.PI / 2, 0, 5),
      ...sampleCornerArcPoints(ox - cr, bz + cr, cr, 0, -Math.PI / 2, 5),
      ...sampleCornerArcPoints(-ox + cr, bz + cr, cr, -Math.PI / 2, -Math.PI, 5),
      ...sampleCornerArcPoints(-ox + cr, fz - cr, cr, Math.PI, Math.PI / 2, 5),
      [-2.18, fz],
    ];
    const { geo: beltGeo } = createSeamlessRibbonGeometry(beltPoints, beltBaseY, beltH, 0, tileW);
    const beltMesh = new THREE.Mesh(beltGeo, aquaBeltMat);
    underwaterHabitatGroup.add(beltMesh);
  }

  // Jendela Porthole Tebal Melingkar Berpendar Cyan-Aqua (eksterior murni, 0 kebocoran interior)
  const aquaPortholeOuterGeo = trackAquaDisp(new THREE.CylinderGeometry(0.74, 0.78, 0.14, 16));
  const aquaPortholeRingGeo = trackAquaDisp(new THREE.TorusGeometry(0.68, 0.08, 8, 20));
  const aquaPortholeGlassGeo = trackAquaDisp(new THREE.CircleGeometry(0.6, 16));
  const addExteriorPorthole = (x, y, z, rotY = 0) => {
    const pg = new THREE.Group();
    pg.position.set(x, y, z);
    pg.rotation.y = rotY;
    const casing = new THREE.Mesh(aquaPortholeOuterGeo, aquaRibMat);
    casing.rotation.x = Math.PI / 2;
    pg.add(casing);
    const bezel = new THREE.Mesh(aquaPortholeRingGeo, aquaDarkSteelMat);
    bezel.position.z = 0.07;
    pg.add(bezel);
    const lens = new THREE.Mesh(aquaPortholeGlassGeo, aquaPortholeGlassMat);
    lens.position.z = 0.08;
    pg.add(lens);
    const glowRim = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(0.56, 0.025, 6, 18)),
      aquaCyanGlowMat
    );
    glowRim.position.z = 0.09;
    pg.add(glowRim);
    underwaterHabitatGroup.add(pg);
  };
  // Depan Lt. 1 & Lt. 2
  addExteriorPorthole(-4.05, 2.55, 0.3, 0);
  addExteriorPorthole(4.05, 2.55, 0.3, 0);
  addExteriorPorthole(-3.9, 6.05, 0.3, 0);
  addExteriorPorthole(0, 6.05, 0.3, 0);
  addExteriorPorthole(3.9, 6.05, 0.3, 0);
  // Belakang Lt. 1 & Lt. 2
  addExteriorPorthole(-3.9, 2.55, -9.8, Math.PI);
  addExteriorPorthole(0, 2.55, -9.8, Math.PI);
  addExteriorPorthole(3.9, 2.55, -9.8, Math.PI);
  addExteriorPorthole(-3.9, 6.05, -9.8, Math.PI);
  addExteriorPorthole(0, 6.05, -9.8, Math.PI);
  addExteriorPorthole(3.9, 6.05, -9.8, Math.PI);
  // Samping Barat & Timur Lt. 1 & Lt. 2
  [-6.95, -2.55].forEach((pz) => {
    addExteriorPorthole(-6.3, 2.55, pz, -Math.PI / 2);
    addExteriorPorthole(6.3, 2.55, pz, Math.PI / 2);
    addExteriorPorthole(-6.55, 5.95, pz, -Math.PI / 2);
    addExteriorPorthole(6.55, 5.95, pz, Math.PI / 2);
  });

  // TABUNG AIRLOCK TRANSPARAN MENONJOL DI PINTU MASUK UTAMA `bawah-air` (z: 0.28..3.52 — bebas papan-taman & 4 palka!)
  // Ruang transisi airlock penyelam: kaca akrilik silindris transparan, cincin palka luar terbuka,
  // sekat cincin tengah, lampu indikator tekanan sian-hijau, & mikro-gelembung halus patuh Smart Eco Mode.
  const aquaAirlockTunnel = new THREE.Group();
  aquaAirlockTunnel.name = 'bawah-air-transparent-airlock-tunnel';

  const aquaAirlockGlassMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0891b2,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      metalness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const aquaStatusGreenMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // Lantai grated jalan lorong airlock (walkable, bebas z-fighting di atas dek stasiun y = 0.01)
  const aquaAirlockFloor = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(2.76, 0.07, 3.36)),
    aquaDeckFloorMat
  );
  aquaAirlockFloor.position.set(0, 0.045, 1.9);
  aquaAirlockFloor.userData.walkable = true;
  aquaAirlockTunnel.add(aquaAirlockFloor);
  walkableObjects.push(aquaAirlockFloor);

  // Strip pemandu cahaya hijau-sian di tepi lantai lorong airlock (terpisah tegas +0.026m di atas lantai)
  [-1.12, 1.12].forEach((sx) => {
    const guideRail = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.09, 0.028, 3.18)),
      aquaStatusGreenMat
    );
    guideRail.position.set(sx, 0.094, 1.9);
    aquaAirlockTunnel.add(guideRail);
  });

  // Tabung kaca akrilik transparan melengkung penuh di atas jalan (radius 1.72m -> lorong lebar 3.4m super lega!)
  const aquaTunnelTube = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(1.72, 1.72, 3.22, 24, 1, true, -Math.PI * 0.72, Math.PI * 1.44)),
    aquaAirlockGlassMat
  );
  aquaTunnelTube.rotation.z = Math.PI / 2;
  aquaTunnelTube.rotation.y = Math.PI / 2;
  aquaTunnelTube.position.set(0, 1.62, 1.9);
  aquaAirlockTunnel.add(aquaTunnelTube);

  // 3 Cincin sekat kedap air (kerah pangkal z=0.32, cincin tengah z=1.90, & cincin palka luar z=3.48)
  [
    { z: 0.32, tubeR: 0.16, ringMat: aquaRibMat, glowMat: aquaCyanGlowMat },
    { z: 1.9, tubeR: 0.11, ringMat: aquaDarkSteelMat, glowMat: aquaStatusGreenMat },
    { z: 3.48, tubeR: 0.17, ringMat: aquaRibMat, glowMat: aquaStatusGreenMat },
  ].forEach(({ z, tubeR, ringMat, glowMat }) => {
    const ring = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(1.75, tubeR, 8, 24, Math.PI * 1.24)),
      ringMat
    );
    ring.position.set(0, 1.62, z);
    ring.rotation.z = -Math.PI * 0.12;
    aquaAirlockTunnel.add(ring);

    const innerGlow = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(1.62, 0.036, 6, 22, Math.PI * 1.2)),
      glowMat
    );
    innerGlow.position.set(0, 1.62, z + 0.05);
    innerGlow.rotation.z = -Math.PI * 0.1;
    aquaAirlockTunnel.add(innerGlow);
  });

  // Tiang bingkai kaca bawah kiri & kanan + panel indikator status pengurasan/tekanan air (sian-hijau)
  [-1.66, 1.66].forEach((sx) => {
    const sill = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.22, 0.62, 3.24)),
      aquaDarkSteelMat
    );
    sill.position.set(sx, 0.34, 1.9);
    aquaAirlockTunnel.add(sill);

    const statusPanel = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.16, 0.52, 0.14)),
      aquaRibMat
    );
    statusPanel.position.set(sx * 1.04, 1.52, 3.55);
    aquaAirlockTunnel.add(statusPanel);
    const statusLed = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.08, 0.34, 0.05)),
      aquaStatusGreenMat
    );
    statusLed.position.set(sx * 1.04, 1.54, 3.63);
    aquaAirlockTunnel.add(statusLed);
  });

  // Daun palka bundar luar yang terayun terbuka lebar di kanan luar cincin (tidak menghalangi lorong!)
  const openOuterHatchPivot = new THREE.Group();
  openOuterHatchPivot.position.set(1.88, 1.62, 3.55);
  openOuterHatchPivot.rotation.y = 1.28;
  const openHatchDisc = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(1.22, 1.26, 0.14, 18)),
    aquaDarkSteelMat
  );
  openHatchDisc.rotation.x = Math.PI / 2;
  openHatchDisc.position.set(0.85, 0, 0);
  openOuterHatchPivot.add(openHatchDisc);
  const openHatchWheel = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(0.36, 0.045, 6, 12)),
    aquaCyanGlowMat
  );
  openHatchWheel.position.set(0.85, 0, 0.1);
  openOuterHatchPivot.add(openHatchWheel);
  aquaAirlockTunnel.add(openOuterHatchPivot);

  // Mikro-gelembung halus di sekeliling luar tabung kaca airlock (40 titik ringan, patuh Smart Eco Mode)
  const airlockBubbleCount = 40;
  const airlockBubbleArr = new Float32Array(airlockBubbleCount * 3);
  const airlockBubbleSpeeds = new Float32Array(airlockBubbleCount);
  for (let b = 0; b < airlockBubbleCount; b += 1) {
    const ang = ((b * 137.5) % 360) * (Math.PI / 180);
    const rad = 1.88 + (b % 4) * 0.11;
    airlockBubbleArr[b * 3] = Math.cos(ang) * rad;
    airlockBubbleArr[b * 3 + 1] = 0.25 + (b % 10) * 0.34;
    airlockBubbleArr[b * 3 + 2] = 0.45 + ((b * 0.41) % 3.0);
    airlockBubbleSpeeds[b] = 0.45 + (b % 5) * 0.14;
  }
  const aquaAirlockBubbleGeo = trackAquaDisp(new THREE.BufferGeometry());
  aquaAirlockBubbleGeo.setAttribute('position', new THREE.BufferAttribute(airlockBubbleArr, 3));
  const aquaAirlockBubbleMat = trackAquaDisp(
    new THREE.PointsMaterial({
      color: 0xa5f3fc,
      size: 0.16,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const aquaAirlockBubbles = new THREE.Points(aquaAirlockBubbleGeo, aquaAirlockBubbleMat);
  aquaAirlockTunnel.add(aquaAirlockBubbles);

  underwaterHabitatGroup.add(aquaAirlockTunnel);

  // 2 PINTU AKSES MODULAR LANTAI 1 KHUSUS `bawah-air` (100% bebas 4 palka terowongan rahasia & jalur 360°):
  // A) Pintu Ruang Makan / Galley Kapal Selam (`type: 'kitchen-door'`) — Sisi Barat Eksterior (-6.34, 0, -4.90) & Interior (-5.78, 0.05, -4.90)
  const buildAquaModularHatchDoor = ({
    id,
    type,
    x,
    y,
    z,
    rotY,
    isInterior,
    labelText,
    interactiveLabel,
    accentHex = 0x22d3ee,
    labelAccent = '#22d3ee',
    phase = 2.1,
  }) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;
    const frame = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(1.52, 2.52, 0.16)),
      aquaRibMat
    );
    frame.position.y = 1.26;
    dg.add(frame);
    const leaf = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(1.24, 2.24, 0.18)),
      aquaDarkSteelMat
    );
    leaf.position.set(0, 1.22, 0.03);
    dg.add(leaf);
    const portRing = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(0.32, 0.045, 6, 14)),
      aquaCyanGlowMat
    );
    portRing.position.set(0, 1.54, 0.13);
    dg.add(portRing);
    const wheel = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(0.14, 0.028, 6, 10)),
      aquaStatusGreenMat
    );
    wheel.position.set(0.36, 1.08, 0.14);
    dg.add(wheel);
    const hit = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(1.9, 2.75, 0.65)),
      invisibleDoubleHitboxMat
    );
    hit.position.set(0, 1.38, 0.25);
    dg.add(hit);
    const lbl = createFloatingLabel(labelText, labelAccent);
    lbl.position.set(0, 2.95, 0.28);
    lbl.scale.set(2.65, 0.54, 1);
    lbl.userData.baseY = 2.95;
    lbl.userData.phase = phase;
    dg.add(lbl);
    floatingSprites.push(lbl);
    const reg = registerInteractiveGroup(dg, {
      id,
      type,
      label: interactiveLabel,
      highlightColor: accentHex,
      isInterior,
    });
    reg.userData.labelSprite = lbl;
    underwaterHabitatGroup.add(reg);
    interactiveObjects.push(reg);
    return reg;
  };

  const aquaGalleyExtPortal = buildAquaModularHatchDoor({
    id: 'bawah-air-galley-ext',
    type: 'kitchen-door',
    x: -6.34,
    y: 0,
    z: -4.9,
    rotY: -Math.PI / 2,
    isInterior: false,
    labelText: '🫧 Ruang Makan / Galley',
    interactiveLabel: '🫧 Masuk Ruang Makan & Galley Kapal Selam',
    accentHex: 0x22d3ee,
    labelAccent: '#22d3ee',
    phase: 2.2,
  });
  const aquaGalleyIntPortal = buildAquaModularHatchDoor({
    id: 'bawah-air-galley-int',
    type: 'kitchen-door',
    x: -5.78,
    y: 0.05,
    z: -4.9,
    rotY: Math.PI / 2,
    isInterior: true,
    labelText: '🫧 Ruang Makan / Galley',
    interactiveLabel: '🫧 Masuk Ruang Makan & Galley Kapal Selam',
    accentHex: 0x22d3ee,
    labelAccent: '#22d3ee',
    phase: 2.5,
  });

  // B) Dock Kapsul Pelontar Kapal Selam Darurat (`type: 'garage'`) — Sisi Timur Depan (7.02, 0, -1.95) & Akses Dalam (5.78, 0.05, -2.1)
  // Posisi z = -1.95 menjaga jarak > 5.3m dari palka rahasia Timur (11.08, -4.5) & menyisakan koridor jalan 3.15m!
  const aquaEscapePodGroup = new THREE.Group();
  aquaEscapePodGroup.position.set(7.02, 0, -1.95);
  const rescueYellowMat = trackAquaDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.34,
      metalness: 0.28,
    })
  );
  const podCradle = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.82, 0.92, 0.34, 16)),
    aquaDarkSteelMat
  );
  podCradle.position.y = 0.17;
  aquaEscapePodGroup.add(podCradle);
  const podCylinder = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.68, 0.72, 2.75, 16)),
    rescueYellowMat
  );
  podCylinder.position.y = 1.65;
  aquaEscapePodGroup.add(podCylinder);
  const podNoseDome = new THREE.Mesh(
    trackAquaDisp(new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    rescueYellowMat
  );
  podNoseDome.position.y = 3.02;
  aquaEscapePodGroup.add(podNoseDome);
  [0.65, 2.55].forEach((cy) => {
    const clampRing = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(0.74, 0.075, 8, 18)),
      aquaRibMat
    );
    clampRing.rotation.x = Math.PI / 2;
    clampRing.position.y = cy;
    aquaEscapePodGroup.add(clampRing);
  });
  // Porthole depan kapsul pelontar menghadap Timur (+X) + lampu suar puncak darurat
  const podPorthole = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 14)),
    aquaPortholeGlassMat
  );
  podPorthole.rotation.z = Math.PI / 2;
  podPorthole.position.set(0.66, 2.05, 0);
  aquaEscapePodGroup.add(podPorthole);
  const podTopBeacon = new THREE.Mesh(
    trackAquaDisp(new THREE.SphereGeometry(0.13, 10, 8)),
    aquaSonarBeaconMat
  );
  podTopBeacon.position.y = 3.78;
  aquaEscapePodGroup.add(podTopBeacon);
  // Pipa penyambung kapsul ke lambung utama
  const podBridge = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.48, 0.52, 0.76, 12)),
    aquaRibMat
  );
  podBridge.rotation.z = Math.PI / 2;
  podBridge.position.set(-0.56, 1.5, 0);
  aquaEscapePodGroup.add(podBridge);
  const podHitbox = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(2.05, 3.85, 2.05)),
    invisibleDoubleHitboxMat
  );
  podHitbox.position.set(0.15, 1.9, 0);
  aquaEscapePodGroup.add(podHitbox);
  const podLabel = createFloatingLabel('🫧 Dock Kapsul Pelontar Darurat', '#facc15');
  podLabel.position.set(0.35, 4.35, 0);
  podLabel.scale.set(2.95, 0.58, 1);
  podLabel.userData.baseY = 4.35;
  podLabel.userData.phase = 3.2;
  aquaEscapePodGroup.add(podLabel);
  floatingSprites.push(podLabel);

  const aquaEscapePodExtPortal = registerInteractiveGroup(aquaEscapePodGroup, {
    id: 'bawah-air-escape-pod-ext',
    type: 'garage',
    label: '🫧 Masuk Dock Kapsul Pelontar Kapal Selam Darurat',
    highlightColor: 0xfacc15,
    isInterior: false,
  });
  aquaEscapePodExtPortal.userData.labelSprite = podLabel;
  underwaterHabitatGroup.add(aquaEscapePodExtPortal);
  interactiveObjects.push(aquaEscapePodExtPortal);

  const aquaEscapePodIntPortal = buildAquaModularHatchDoor({
    id: 'bawah-air-escape-pod-int',
    type: 'garage',
    x: 5.78,
    y: 0.05,
    z: -2.1,
    rotY: -Math.PI / 2,
    isInterior: true,
    labelText: '🫧 Dock Kapsul Pelontar',
    interactiveLabel: '🫧 Masuk Dock Kapsul Pelontar Kapal Selam Darurat',
    accentHex: 0xfacc15,
    labelAccent: '#facc15',
    phase: 3.5,
  });

  // Koridor Tabung Kedap Air Penghubung Melayang di Atas Jalur Dek (y = 3.92m -> 0 halangan terhadap 4 palka kedap air & jalur jalan!)
  const addElevatedWatertightTube = (x1, z1, x2, z2, tubeY = 3.92) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const tubeGrp = new THREE.Group();
    tubeGrp.position.set((x1 + x2) / 2, tubeY, (z1 + z2) / 2);
    tubeGrp.rotation.y = Math.atan2(dx, dz);

    const pipe = new THREE.Mesh(
      trackAquaDisp(new THREE.CylinderGeometry(0.36, 0.36, len, 12)),
      aquaRibMat
    );
    pipe.rotation.x = Math.PI / 2;
    tubeGrp.add(pipe);

    const glowLine = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.1, 0.1, len * 0.94)),
      aquaCyanGlowMat
    );
    glowLine.position.y = -0.35;
    tubeGrp.add(glowLine);

    [-len * 0.32, len * 0.32].forEach((oz) => {
      const collar = new THREE.Mesh(
        trackAquaDisp(new THREE.TorusGeometry(0.42, 0.06, 6, 14)),
        aquaDarkSteelMat
      );
      collar.position.z = oz;
      tubeGrp.add(collar);
    });
    underwaterHabitatGroup.add(tubeGrp);
  };
  addElevatedWatertightTube(-6.35, -4.5, -10.85, -4.5, 3.92);
  addElevatedWatertightTube(6.35, -4.5, 10.85, -4.5, 3.92);
  addElevatedWatertightTube(-4.6, -9.8, -4.6, -13.75, 3.92);
  addElevatedWatertightTube(4.6, -9.8, 4.6, -13.75, 3.92);

  // 2) Lantai 1 & Lantai 2 Dek Bertekanan Modern (0 z-fighting: houseFloor & floor2Deck disembunyikan,
  //    jalur aksen EW dipisah 2 sayap non-tumpang-tindih dengan jarak vertikal tegas +0.028m!)
  const aquaLt1Floor = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(12.2, 0.1, 10.2)),
    aquaDeckFloorMat
  );
  aquaLt1Floor.position.set(0, 0.0, -4.4);
  aquaLt1Floor.userData.walkable = true;
  underwaterHabitatGroup.add(aquaLt1Floor);
  walkableObjects.push(aquaLt1Floor);

  const aquaLt1Strip = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(1.48, 0.028, 7.2)),
    aquaCyanGlowMat
  );
  aquaLt1Strip.position.set(0, 0.064, -4.6);
  aquaLt1Strip.userData.walkable = true;
  underwaterHabitatGroup.add(aquaLt1Strip);
  walkableObjects.push(aquaLt1Strip);

  const aquaLt2Floor = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(11.64, 0.1, 9.14)),
    aquaDeckFloorMat
  );
  aquaLt2Floor.position.set(0, 4.15, -4.75);
  aquaLt2Floor.userData.walkable = true;
  underwaterHabitatGroup.add(aquaLt2Floor);
  walkableObjects.push(aquaLt2Floor);

  const aquaLt2StripNS = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(1.48, 0.028, 6.45)),
    aquaCyanGlowMat
  );
  aquaLt2StripNS.position.set(0, 4.214, -4.875);
  aquaLt2StripNS.userData.walkable = true;
  underwaterHabitatGroup.add(aquaLt2StripNS);
  walkableObjects.push(aquaLt2StripNS);

  // Sayap strip Timur-Barat dipisah kiri & kanan (x: -5.15..-0.82 & +0.82..+5.15) -> 0 bidang koplanar bersilangan!
  [-2.985, 2.985].forEach((wx) => {
    const ewWing = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(4.33, 0.028, 1.3)),
      aquaCyanGlowMat
    );
    ewWing.position.set(wx, 4.214, -4.8);
    ewWing.userData.walkable = true;
    underwaterHabitatGroup.add(ewWing);
    walkableObjects.push(ewWing);
  });

  // Strip cahaya plafon & porthole interior-flush Lantai 2 (ketat di dalam dinding ±5.78 / -9.28 / -0.22 -> 0 kebocoran!)
  [-3.85, 3.85].forEach((cx) => {
    const cove = new THREE.Mesh(
      trackAquaDisp(new THREE.BoxGeometry(0.14, 0.06, 7.6)),
      aquaCyanGlowMat
    );
    cove.position.set(cx, 7.72, -4.75);
    underwaterHabitatGroup.add(cove);
  });
  const addAquaInteriorPorthole = (x, y, z, rotY = 0) => {
    const ip = new THREE.Group();
    ip.position.set(x, y, z);
    ip.rotation.y = rotY;
    const rim = new THREE.Mesh(
      trackAquaDisp(new THREE.TorusGeometry(0.68, 0.06, 6, 18)),
      aquaRibMat
    );
    ip.add(rim);
    const pane = new THREE.Mesh(
      trackAquaDisp(new THREE.CircleGeometry(0.64, 16)),
      aquaPortholeGlassMat
    );
    ip.add(pane);
    underwaterHabitatGroup.add(ip);
  };
  addAquaInteriorPorthole(-3.65, 6.08, -9.28, 0);
  addAquaInteriorPorthole(3.65, 6.08, -9.28, 0);
  addAquaInteriorPorthole(-3.65, 6.08, -0.22, Math.PI);
  addAquaInteriorPorthole(3.65, 6.08, -0.22, Math.PI);
  addAquaInteriorPorthole(-5.78, 6.12, -7.65, Math.PI / 2);
  addAquaInteriorPorthole(5.78, 6.12, -7.65, -Math.PI / 2);

  // Tangga / Palka Naik ke Kubah Observasi Bawah Laut 360° (Lantai 3) di (3.65, 4.20, -1.75)
  const aquaNaikDomeGroup = new THREE.Group();
  aquaNaikDomeGroup.position.set(3.65, 4.2, -1.75);

  const aquaLadderBase = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.78, 0.86, 0.12, 16)),
    aquaRibMat
  );
  aquaLadderBase.position.y = 0.06;
  aquaNaikDomeGroup.add(aquaLadderBase);

  const aquaRungGeo = trackAquaDisp(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 8));
  for (let r = 0; r < 7; r += 1) {
    const rung = new THREE.Mesh(aquaRungGeo, aquaCyanGlowMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.42 + r * 0.42, -0.35 + r * 0.09);
    aquaNaikDomeGroup.add(rung);
  }
  [-0.5, 0.5].forEach((rx) => {
    const rail = new THREE.Mesh(
      trackAquaDisp(new THREE.CylinderGeometry(0.045, 0.045, 3.25, 8)),
      aquaRibMat
    );
    rail.position.set(rx, 1.66, -0.08);
    rail.rotation.x = 0.2;
    aquaNaikDomeGroup.add(rail);
  });
  const aquaTopHatchRing = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(0.76, 0.09, 8, 20)),
    aquaRibMat
  );
  aquaTopHatchRing.rotation.x = Math.PI / 2;
  aquaTopHatchRing.position.set(0, 3.52, 0.12);
  aquaNaikDomeGroup.add(aquaTopHatchRing);
  const aquaTopHatchGlow = new THREE.Mesh(
    trackAquaDisp(new THREE.CircleGeometry(0.68, 18)),
    aquaCyanGlowMat
  );
  aquaTopHatchGlow.rotation.x = Math.PI / 2;
  aquaTopHatchGlow.position.set(0, 3.48, 0.12);
  aquaNaikDomeGroup.add(aquaTopHatchGlow);
  const aquaHatchBeam = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.54, 0.82, 3.3, 14, 1, true)),
    trackAquaDisp(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  aquaHatchBeam.position.set(0, 1.82, 0.08);
  aquaNaikDomeGroup.add(aquaHatchBeam);
  const aquaNaikHitbox = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(2.05, 3.35, 1.95)),
    invisibleDoubleHitboxMat
  );
  aquaNaikHitbox.position.set(0, 1.72, 0.05);
  aquaNaikDomeGroup.add(aquaNaikHitbox);

  const aquaNaikLabel = createFloatingLabel('🫧 Palka ke Kubah Observasi 360°', '#22d3ee');
  aquaNaikLabel.position.set(0, 2.92, -0.45);
  aquaNaikLabel.scale.set(3.2, 0.66, 1);
  aquaNaikLabel.userData.baseY = 2.92;
  aquaNaikLabel.userData.phase = 1.6;
  aquaNaikDomeGroup.add(aquaNaikLabel);
  floatingSprites.push(aquaNaikLabel);

  const aquaNaikDomePortal = registerInteractiveGroup(aquaNaikDomeGroup, {
    id: 'naik-atap-rumah',
    type: 'vertical',
    label: '🫧 Naik ke Kubah Observasi Bawah Laut 360° (Lantai 3)',
    highlightColor: 0x22d3ee,
    isInterior: true,
  });
  aquaNaikDomePortal.userData.labelSprite = aquaNaikLabel;
  underwaterHabitatGroup.add(aquaNaikDomePortal);
  interactiveObjects.push(aquaNaikDomePortal);

  // Portal Jelajah Lantai 2 (`portal-lt2-jelajah`) khusus `bawah-air` di (0, 4.20, -8.58)
  const aquaExploreGroup = new THREE.Group();
  aquaExploreGroup.position.set(0, 4.2, -8.58);
  const aquaExplorePedestal = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(1.22, 1.36, 0.16, 16)),
    aquaRibMat
  );
  aquaExplorePedestal.position.y = 0.08;
  aquaExploreGroup.add(aquaExplorePedestal);
  const aquaExploreOuterRing = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(1.06, 0.085, 10, 28)),
    aquaCyanGlowMat
  );
  aquaExploreOuterRing.position.y = 1.46;
  aquaExploreGroup.add(aquaExploreOuterRing);
  const aquaExploreInnerRing = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(0.78, 0.045, 8, 24)),
    aquaSonarBeaconMat
  );
  aquaExploreInnerRing.position.y = 1.46;
  aquaExploreGroup.add(aquaExploreInnerRing);
  const aquaExploreDisc = new THREE.Mesh(
    trackAquaDisp(new THREE.CircleGeometry(0.95, 24)),
    lt2PortalDiscMat
  );
  aquaExploreDisc.position.y = 1.46;
  aquaExploreGroup.add(aquaExploreDisc);
  const aquaExploreCore = new THREE.Mesh(
    trackAquaDisp(new THREE.OctahedronGeometry(0.24, 0)),
    aquaSonarBeaconMat
  );
  aquaExploreCore.position.y = 1.46;
  aquaExploreGroup.add(aquaExploreCore);
  const aquaExploreHitbox = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(2.55, 2.85, 0.98)),
    invisibleDoubleHitboxMat
  );
  aquaExploreHitbox.position.set(0, 1.44, 0.08);
  aquaExploreGroup.add(aquaExploreHitbox);
  const aquaExploreLabel = createFloatingLabel('🌀 Portal Jelajah Acak / Publik', '#22d3ee');
  aquaExploreLabel.position.set(0, 3.02, 0.14);
  aquaExploreLabel.scale.set(3.25, 0.66, 1);
  aquaExploreLabel.userData.baseY = 3.02;
  aquaExploreLabel.userData.phase = 2.6;
  aquaExploreGroup.add(aquaExploreLabel);
  floatingSprites.push(aquaExploreLabel);

  const aquaExplorePortal = registerInteractiveGroup(aquaExploreGroup, {
    id: 'portal-lt2-jelajah',
    type: 'lt2-explore-portal',
    label: '🌀 Portal Jelajah Lantai 2 — Lompat Acak / Rumah Publik (0 Biaya DB)',
    highlightColor: 0x22d3ee,
    isInterior: true,
  });
  aquaExplorePortal.userData.labelSprite = aquaExploreLabel;
  aquaExplorePortal.userData.innerRing = aquaExploreInnerRing;
  aquaExplorePortal.userData.coreMesh = aquaExploreCore;
  underwaterHabitatGroup.add(aquaExplorePortal);
  interactiveObjects.push(aquaExplorePortal);

  // 3) Lantai 3: KUBAH OBSERVASI KACA BERTEKANAN 360° (y = 8.40, pusat (0, 8.40, -4.75), walkRadius = 4.15m)
  const aquaDomeCenter = new THREE.Vector3(0, 8.4, -4.75);

  const aquaDomeDeck = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(4.95, 5.18, 0.16, 28)),
    aquaDeckFloorMat
  );
  aquaDomeDeck.position.set(aquaDomeCenter.x, aquaDomeCenter.y - 0.08, aquaDomeCenter.z);
  aquaDomeDeck.userData.walkable = true;
  underwaterHabitatGroup.add(aquaDomeDeck);
  walkableObjects.push(aquaDomeDeck);

  // Cincin lantai bercahaya cyan + kerah titanium berongga di tepi kubah (y = 8.43 -> +3 cm bersih di atas dek 8.40!)
  const aquaDomeFloorRing = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(4.35, 0.03, 6, 36)),
    aquaCyanGlowMat
  );
  aquaDomeFloorRing.rotation.x = Math.PI / 2;
  aquaDomeFloorRing.position.set(aquaDomeCenter.x, aquaDomeCenter.y + 0.03, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaDomeFloorRing);

  const aquaDomeCollarRing = new THREE.Mesh(
    trackAquaDisp(new THREE.TorusGeometry(5.16, 0.28, 8, 32)),
    aquaRibMat
  );
  aquaDomeCollarRing.rotation.x = Math.PI / 2;
  aquaDomeCollarRing.position.set(aquaDomeCenter.x, aquaDomeCenter.y + 0.24, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaDomeCollarRing);

  const aquaDomeCollarSkirt = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(5.32, 5.48, 0.72, 28, 1, true)),
    aquaDarkSteelMat
  );
  aquaDomeCollarSkirt.position.set(aquaDomeCenter.x, aquaDomeCenter.y + 0.36, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaDomeCollarSkirt);

  // Kubah Kaca Akrilik Transparan Bertekanan Penuh (r = 5.15m -> puncak kubah y = 13.55m, lega 360°!)
  const aquaAcrylicDome = new THREE.Mesh(
    trackAquaDisp(new THREE.SphereGeometry(5.15, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    aquaAcrylicDomeMat
  );
  aquaAcrylicDome.position.copy(aquaDomeCenter);
  underwaterHabitatGroup.add(aquaAcrylicDome);

  // 6 Rusuk Kubah Struktural Titanium (strictly r = 5.18m di luar ruang jalan)
  [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, (Math.PI * 2) / 3, (Math.PI * 5) / 6].forEach(
    (rotY) => {
      const domeRib = new THREE.Mesh(
        trackAquaDisp(new THREE.TorusGeometry(5.18, 0.075, 6, 32, Math.PI)),
        aquaRibMat
      );
      domeRib.position.copy(aquaDomeCenter);
      domeRib.rotation.y = rotY;
      underwaterHabitatGroup.add(domeRib);
    }
  );

  // Cincin puncak kubah + Menara Sonar Eksternal di atas puncak (y = 13.55..15.46 -> roof-beacon baseY = 15.50)
  const aquaApexCap = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.84, 1.06, 0.18, 16)),
    aquaRibMat
  );
  aquaApexCap.position.set(aquaDomeCenter.x, 13.54, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaApexCap);

  const aquaSonarMast = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.08, 0.14, 1.64, 10)),
    aquaRibMat
  );
  aquaSonarMast.position.set(aquaDomeCenter.x, 14.42, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaSonarMast);

  const aquaSonarCrossbar = new THREE.Mesh(
    trackAquaDisp(new THREE.CylinderGeometry(0.04, 0.04, 1.45, 6)),
    aquaCyanGlowMat
  );
  aquaSonarCrossbar.rotation.z = Math.PI / 2;
  aquaSonarCrossbar.position.set(aquaDomeCenter.x, 14.68, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaSonarCrossbar);

  // Finial suar sonar atas (pusat y = 15.32, r = 0.14 -> puncak fisik tepat y = 15.46!)
  const aquaSonarApexOrb = new THREE.Mesh(
    trackAquaDisp(new THREE.SphereGeometry(0.14, 10, 8)),
    aquaSonarBeaconMat
  );
  aquaSonarApexOrb.position.set(aquaDomeCenter.x, 15.32, aquaDomeCenter.z);
  underwaterHabitatGroup.add(aquaSonarApexOrb);

  // Panel Konsol Sonar & Kedalaman Prosedural di dalam Kubah Observasi (0, 8.40, -8.35)
  const aquaSonarConsole = new THREE.Group();
  aquaSonarConsole.position.set(0, aquaDomeCenter.y, -8.35);
  const sonarBase = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(1.55, 0.92, 0.56)),
    aquaDarkSteelMat
  );
  sonarBase.position.y = 0.46;
  aquaSonarConsole.add(sonarBase);
  const sonarHood = new THREE.Mesh(
    trackAquaDisp(new THREE.BoxGeometry(1.66, 0.88, 0.16)),
    aquaRibMat
  );
  sonarHood.position.set(0, 1.18, -0.06);
  sonarHood.rotation.x = -0.32;
  aquaSonarConsole.add(sonarHood);
  const sonarDisplay = new THREE.Mesh(
    trackAquaDisp(new THREE.PlaneGeometry(1.52, 0.76)),
    aquaSonarScreenMat
  );
  sonarDisplay.position.set(0, 1.2, 0.04);
  sonarDisplay.rotation.x = -0.32;
  aquaSonarConsole.add(sonarDisplay);
  underwaterHabitatGroup.add(aquaSonarConsole);

  // Palka Turun Lt. 2 di dalam Kubah Observasi (`turun-atap-rumah`, isInterior: false)
  addRooftopHatchDownTo(underwaterHabitatGroup, {
    position: new THREE.Vector3(2.45, aquaDomeCenter.y, -2.55),
    frameMat: aquaRibMat,
    glowMat: aquaCyanGlowMat,
    accentHex: 0x22d3ee,
    labelAccent: '#22d3ee',
    labelText: '⬇️ Turun ke Lt. 2',
    interactiveLabel: '⬇️ Turun Palka Kubah Observasi ke Lantai 2',
    flush: true,
  });

  house.add(underwaterHabitatGroup);

  // =========================================================================
  // PEROMBAKAN TOTAL TEMA `luar-angkasa` (Fase v2.9.2):
  // Stasiun / Modul Habitat Orbital Futuristik dengan Kupola Observasi Antariksa 360°:
  // - Lambung habitat bertekanan silindris/oktagonal panel termal putih-perak-grafit
  // - Cincin docking aksen emas-cyan berpendar + port docking samping
  // - Sepasang sayap panel surya bentang lebar (solar array wings, wingspan 36.4m)
  //   bertekstur sel surya biru-gelap prosedural (CanvasTexture, 0 file eksternal)
  // - Piringan antena parabola komunikasi & suar navigasi orbital berkedip lambat (Smart Eco)
  // - Gerbang masuk pintu airlock stasiun antariksa terbuka lebar mengundang masuk
  // - Ekspansi Lantai 2 kabin orbital lega (`portal-lt2-jelajah` + palka naik Lt. 3)
  // - Lantai 3: Kupola Observasi Antariksa 360° (ala ISS Cupola, y = 8.40, walkRadius = 4.15m)
  //   + Konsol Telemetri Orbit prosedural + Palka Turun Lt. 2 + Antena Puncak (puncak y = 15.92)
  // =========================================================================
  const spaceStationGroup = new THREE.Group();
  spaceStationGroup.name = 'luar-angkasa-orbital-station';
  spaceStationGroup.visible = false;

  const spaceOrbitalExteriorGroup = new THREE.Group();
  spaceOrbitalExteriorGroup.name = 'luar-angkasa-orbital-exterior';
  spaceStationGroup.add(spaceOrbitalExteriorGroup);

  const trackSpaceDisp = (item) => {
    if (item && typeof item.dispose === 'function') houseDisposables.push(item);
    return item;
  };

  // Tekstur Panel Termal Putih-Perak-Grafit Prosedural
  const spaceHullCanvas = document.createElement('canvas');
  spaceHullCanvas.width = 256;
  spaceHullCanvas.height = 256;
  const shCtx = spaceHullCanvas.getContext('2d');
  shCtx.fillStyle = '#e2e8f0';
  shCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      shCtx.fillStyle = (row + col) % 2 === 0 ? '#f1f5f9' : '#cbd5e1';
      shCtx.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
      shCtx.strokeStyle = '#64748b';
      shCtx.lineWidth = 2;
      shCtx.strokeRect(col * 64 + 1, row * 64 + 1, 62, 62);
    }
  }
  // Sabuk grafit & aksen foil emas halus di tengah pelat
  shCtx.fillStyle = '#334155';
  shCtx.fillRect(0, 120, 256, 16);
  shCtx.fillStyle = '#f59e0b';
  shCtx.fillRect(0, 118, 256, 3);
  shCtx.fillRect(0, 136, 256, 3);
  const spaceHullTex = trackSpaceDisp(new THREE.CanvasTexture(spaceHullCanvas));
  spaceHullTex.colorSpace = THREE.SRGBColorSpace;
  spaceHullTex.wrapS = THREE.RepeatWrapping;
  spaceHullTex.wrapT = THREE.RepeatWrapping;
  spaceHullTex.repeat.set(3, 2);

  // Tekstur Sel Surya Biru-Gelap Prosedural untuk Sayap Panel Surya Bentang Lebar
  const solarCellCanvas = document.createElement('canvas');
  solarCellCanvas.width = 256;
  solarCellCanvas.height = 256;
  const scCtx = solarCellCanvas.getContext('2d');
  const scGrad = scCtx.createLinearGradient(0, 0, 256, 256);
  scGrad.addColorStop(0, '#0c1f5c');
  scGrad.addColorStop(0.5, '#17388a');
  scGrad.addColorStop(1, '#0f2768');
  scCtx.fillStyle = scGrad;
  scCtx.fillRect(0, 0, 256, 256);
  scCtx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
  scCtx.lineWidth = 2;
  for (let i = 0; i <= 8; i += 1) {
    scCtx.beginPath();
    scCtx.moveTo(i * 32, 0);
    scCtx.lineTo(i * 32, 256);
    scCtx.stroke();
    scCtx.beginPath();
    scCtx.moveTo(0, i * 32);
    scCtx.lineTo(256, i * 32);
    scCtx.stroke();
  }
  scCtx.fillStyle = 'rgba(251, 191, 36, 0.72)';
  scCtx.fillRect(126, 0, 4, 256);
  scCtx.fillRect(0, 126, 256, 4);
  const spaceSolarTex = trackSpaceDisp(new THREE.CanvasTexture(solarCellCanvas));
  spaceSolarTex.colorSpace = THREE.SRGBColorSpace;
  spaceSolarTex.wrapS = THREE.RepeatWrapping;
  spaceSolarTex.wrapT = THREE.RepeatWrapping;
  spaceSolarTex.repeat.set(2, 2);

  // Tekstur Konsol Telemetri Orbit Prosedural untuk Kupola Antariksa Lantai 3
  const orbitTelCanvas = document.createElement('canvas');
  orbitTelCanvas.width = 512;
  orbitTelCanvas.height = 256;
  const otCtx = orbitTelCanvas.getContext('2d');
  otCtx.fillStyle = '#060c1f';
  otCtx.fillRect(0, 0, 512, 256);
  otCtx.strokeStyle = '#38bdf8';
  otCtx.lineWidth = 4;
  otCtx.strokeRect(8, 8, 496, 240);
  // Grafik kurva lintasan orbit di sisi kiri
  otCtx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
  otCtx.lineWidth = 1.5;
  for (let gx = 28; gx <= 232; gx += 34) {
    otCtx.beginPath();
    otCtx.moveTo(gx, 32);
    otCtx.lineTo(gx, 224);
    otCtx.stroke();
  }
  for (let gy = 32; gy <= 224; gy += 32) {
    otCtx.beginPath();
    otCtx.moveTo(28, gy);
    otCtx.lineTo(232, gy);
    otCtx.stroke();
  }
  otCtx.strokeStyle = '#fbbf24';
  otCtx.lineWidth = 4;
  otCtx.beginPath();
  for (let x = 28; x <= 232; x += 6) {
    const t = (x - 28) / 204;
    const y = 128 - Math.sin(t * Math.PI * 2) * 62;
    if (x === 28) otCtx.moveTo(x, y);
    else otCtx.lineTo(x, y);
  }
  otCtx.stroke();
  otCtx.fillStyle = '#38bdf8';
  otCtx.beginPath();
  otCtx.arc(132, 128, 7, 0, Math.PI * 2);
  otCtx.fill();
  // Data telemetri orbital di sisi kanan
  otCtx.fillStyle = '#fbbf24';
  otCtx.font = '800 21px system-ui, sans-serif';
  otCtx.textAlign = 'left';
  otCtx.fillText('KUPOLA ORBITAL 360°', 252, 46);
  otCtx.fillStyle = '#e0f2fe';
  otCtx.font = '700 20px monospace';
  otCtx.fillText('ALT  : 408.4 KM', 252, 88);
  otCtx.fillText('VEL  : 7.66 KM/S', 252, 122);
  otCtx.fillStyle = '#34d399';
  otCtx.fillText('CABIN: 101.3 kPa', 252, 156);
  otCtx.fillText('SOLAR: 100% NOMINAL', 252, 190);
  otCtx.fillStyle = '#7dd3fc';
  otCtx.font = '600 17px system-ui, sans-serif';
  otCtx.fillText('4 SATELIT TETANGGA ONLINE', 252, 224);
  const spaceTelemetryTex = trackSpaceDisp(new THREE.CanvasTexture(orbitTelCanvas));
  spaceTelemetryTex.colorSpace = THREE.SRGBColorSpace;

  const spaceHullWhiteMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      map: spaceHullTex,
      color: 0xf8fafc,
      roughness: 0.34,
      metalness: 0.38,
    })
  );
  const spaceGraphiteMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 })
  );
  const spaceSilverTrussMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.65 })
  );
  const spaceGoldMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.72,
    })
  );
  const spaceCyanGlowMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    })
  );
  const spaceDeckFloorMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({ color: 0x263245, roughness: 0.46, metalness: 0.38 })
  );
  const spaceSolarPanelMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      map: spaceSolarTex,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.52,
    })
  );
  const spaceCupolaGlassMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0.2,
      roughness: 0.08,
      metalness: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const spaceNavRedMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const spaceNavGreenMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const spaceNavAmberMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const spaceTelemetryScreenMat = trackSpaceDisp(
    new THREE.MeshStandardMaterial({
      map: spaceTelemetryTex,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.22,
    })
  );

  // 1) EKSTERIOR MODUL SILINDER ORBITAL ALA APOLLO / ISS (khusus `kubah-bulan` default; 0 tembus interior)
  [-6.22, 6.22].forEach((sx) => {
    const sideShell = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.08, 8.04, 9.94)),
      spaceHullWhiteMat
    );
    sideShell.position.set(sx, 4.02, -4.75);
    spaceOrbitalExteriorGroup.add(sideShell);
  });
  const spaceBackShell = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(12.52, 8.04, 0.08)),
    spaceHullWhiteMat
  );
  spaceBackShell.position.set(0, 4.02, -9.72);
  spaceOrbitalExteriorGroup.add(spaceBackShell);

  [-4.11, 4.11].forEach((fx) => {
    const frontSide = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(4.3, 8.04, 0.08)),
      spaceHullWhiteMat
    );
    frontSide.position.set(fx, 4.02, 0.22);
    spaceOrbitalExteriorGroup.add(frontSide);
  });
  const spaceFrontUpper = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(3.92, 4.86, 0.08)),
    spaceHullWhiteMat
  );
  spaceFrontUpper.position.set(0, 5.62, 0.22);
  spaceOrbitalExteriorGroup.add(spaceFrontUpper);

  // Bahu silinder orbital horizontal memanjang (depan z=0.22 & belakang z=-9.72) + cincin sambungan modul ala ISS
  [-9.72, 0.22].forEach((bz) => {
    const dir = bz > -4 ? 1 : -1;
    const orbitalShoulder = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(0.56, 0.56, 12.6, 12, 1, false, 0, Math.PI)),
      spaceHullWhiteMat
    );
    orbitalShoulder.rotation.z = Math.PI / 2;
    orbitalShoulder.rotation.x = dir > 0 ? 0 : Math.PI;
    orbitalShoulder.position.set(0, 7.82, bz + dir * 0.04);
    spaceOrbitalExteriorGroup.add(orbitalShoulder);

    const midJoinTube = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(0.28, 0.28, 12.66, 10)),
      spaceGraphiteMat
    );
    midJoinTube.rotation.z = Math.PI / 2;
    midJoinTube.position.set(0, 4.08, bz + dir * 0.14);
    spaceOrbitalExteriorGroup.add(midJoinTube);
  });

  // Kerucut & Silinder Ujung Modul Apollo/ISS di sisi Barat & Timur (y = 4.65 -> di atas jalur jalan 360°!)
  [-1, 1].forEach((dir) => {
    const moduleCone = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(2.25, 4.25, 1.15, 16)),
      spaceHullWhiteMat
    );
    moduleCone.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    moduleCone.scale.set(0.84, 1, 1.06);
    moduleCone.position.set(dir * 6.78, 4.75, -4.75);
    spaceOrbitalExteriorGroup.add(moduleCone);

    const goldModuleBand = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(4.18, 0.14, 8, 20)),
      spaceGoldMat
    );
    goldModuleBand.rotation.y = Math.PI / 2;
    goldModuleBand.scale.set(1.06, 0.84, 1);
    goldModuleBand.position.set(dir * 6.26, 4.75, -4.75);
    spaceOrbitalExteriorGroup.add(goldModuleBand);

    // Port Docking Silindris Apollo/ISS di ujung kerucut (x = ±7.38, y = 4.75)
    const dockCollar = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(1.36, 1.54, 0.34, 14)),
      spaceSilverTrussMat
    );
    dockCollar.rotation.z = Math.PI / 2;
    dockCollar.position.set(dir * 7.38, 4.75, -4.75);
    spaceOrbitalExteriorGroup.add(dockCollar);

    const dockGoldRing = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(1.28, 0.085, 8, 20)),
      spaceGoldMat
    );
    dockGoldRing.rotation.y = Math.PI / 2;
    dockGoldRing.position.set(dir * 7.56, 4.75, -4.75);
    spaceOrbitalExteriorGroup.add(dockGoldRing);

    const dockCyanRing = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(0.95, 0.05, 6, 18)),
      spaceCyanGlowMat
    );
    dockCyanRing.rotation.y = Math.PI / 2;
    dockCyanRing.position.set(dir * 7.58, 4.75, -4.75);
    spaceOrbitalExteriorGroup.add(dockCyanRing);
  });

  // 5 Cincin Sekat Penguat Modul Orbital melingkari lambung + foil emas-grafit
  [-5.5, -2.75, 0, 2.75, 5.5].forEach((rx) => {
    const backRing = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.24, 8.2, 0.18)),
      spaceGraphiteMat
    );
    backRing.position.set(rx, 4.1, -9.82);
    spaceOrbitalExteriorGroup.add(backRing);
    const backGold = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.08, 7.8, 0.22)),
      spaceGoldMat
    );
    backGold.position.set(rx, 4.1, -9.83);
    spaceOrbitalExteriorGroup.add(backGold);

    if (rx !== 0) {
      const frontRing = new THREE.Mesh(
        trackSpaceDisp(new THREE.BoxGeometry(0.24, 8.2, 0.18)),
        spaceGraphiteMat
      );
      frontRing.position.set(rx, 4.1, 0.3);
      spaceOrbitalExteriorGroup.add(frontRing);
      const frontGold = new THREE.Mesh(
        trackSpaceDisp(new THREE.BoxGeometry(0.08, 7.8, 0.22)),
        spaceGoldMat
      );
      frontGold.position.set(rx, 4.1, 0.31);
      spaceOrbitalExteriorGroup.add(frontGold);
    }
  });

  addExteriorPerimeterBandTo(spaceOrbitalExteriorGroup, 4.24, 0.08, 0.22, spaceGoldMat);
  addExteriorPerimeterBandTo(spaceOrbitalExteriorGroup, 8.08, 0.24, 0.2, spaceGraphiteMat);
  addExteriorPerimeterBandTo(spaceOrbitalExteriorGroup, 8.26, 0.08, 0.24, spaceCyanGlowMat);

  // Pelat dek atap modul orbital + Leher Menara Konis ke Kupola Observasi Antariksa Lantai 3
  const spaceUpperDeckSlab = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(12.78, 0.36, 10.26)),
    spaceGraphiteMat
  );
  spaceUpperDeckSlab.position.set(0, 8.14, -4.75);
  spaceOrbitalExteriorGroup.add(spaceUpperDeckSlab);
  obstacleObjects.push(spaceUpperDeckSlab);

  const spaceCupolaNeck = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(5.42, 5.92, 0.78, 16, 1, true)),
    spaceHullWhiteMat
  );
  spaceCupolaNeck.position.set(0, 8.32, -4.75);
  spaceOrbitalExteriorGroup.add(spaceCupolaNeck);

  // VESTIBUL AIRLOCK SILINDRIS MENONJOL DI PINTU MASUK UTAMA `luar-angkasa` (z: 0.28..3.48)
  // Ruang airlock bertekanan ala Apollo/ISS dengan cincin segel docking emas-cyan, palka bundar/oktagonal terbuka,
  // & panel indikator tekanan kabin (100% aman dilalui lurus di PC & HP).
  const spaceAirlockVestibule = new THREE.Group();
  spaceAirlockVestibule.name = 'luar-angkasa-airlock-vestibule';

  const spaceAirlockFloor = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(2.76, 0.07, 3.3)),
    spaceDeckFloorMat
  );
  spaceAirlockFloor.position.set(0, 0.045, 1.88);
  spaceAirlockFloor.userData.walkable = true;
  spaceAirlockVestibule.add(spaceAirlockFloor);
  walkableObjects.push(spaceAirlockFloor);

  [-1.12, 1.12].forEach((sx) => {
    const strip = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.09, 0.028, 3.12)),
      spaceCyanGlowMat
    );
    strip.position.set(sx, 0.094, 1.88);
    spaceAirlockVestibule.add(strip);
  });

  // Selubung tabung silinder-oktagonal bertekanan (terbuka bawah untuk lantai jalan, dengan celah kaca atas terang)
  const spaceAirlockShell = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(1.76, 1.76, 3.16, 12, 1, true, -Math.PI * 0.68, Math.PI * 1.36)),
    spaceHullWhiteMat
  );
  spaceAirlockShell.rotation.z = Math.PI / 2;
  spaceAirlockShell.rotation.y = Math.PI / 2;
  spaceAirlockShell.position.set(0, 1.62, 1.88);
  spaceAirlockVestibule.add(spaceAirlockShell);

  const spaceAirlockGlassSlit = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(1.71, 1.71, 2.75, 12, 1, true, -Math.PI * 0.18, Math.PI * 0.36)),
    spaceCupolaGlassMat
  );
  spaceAirlockGlassSlit.rotation.z = Math.PI / 2;
  spaceAirlockGlassSlit.rotation.y = Math.PI / 2;
  spaceAirlockGlassSlit.position.set(0, 1.62, 1.88);
  spaceAirlockVestibule.add(spaceAirlockGlassSlit);

  // 3 Cincin docking collar (pangkal z=0.32, tengah z=1.88, & bingkai palka luar z=3.44)
  [
    { z: 0.32, r: 0.16, mat: spaceGraphiteMat, glow: spaceGoldMat },
    { z: 1.88, r: 0.12, mat: spaceSilverTrussMat, glow: spaceCyanGlowMat },
    { z: 3.44, r: 0.18, mat: spaceSilverTrussMat, glow: spaceGoldMat },
  ].forEach(({ z, r, mat, glow }) => {
    const collar = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(1.78, r, 6, 12, Math.PI * 1.24)),
      mat
    );
    collar.position.set(0, 1.62, z);
    collar.rotation.z = -Math.PI * 0.12;
    spaceAirlockVestibule.add(collar);

    const glowRing = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(1.64, 0.04, 6, 12, Math.PI * 1.2)),
      glow
    );
    glowRing.position.set(0, 1.62, z + 0.05);
    glowRing.rotation.z = -Math.PI * 0.1;
    spaceAirlockVestibule.add(glowRing);
  });

  // Dinding bawah & panel indikator tekanan kabin berpendar lembut + daun pintu airlock bergeser terbuka
  [-1.66, 1.66].forEach((sx) => {
    const baseWall = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.24, 0.68, 3.18)),
      spaceGraphiteMat
    );
    baseWall.position.set(sx, 0.36, 1.88);
    spaceAirlockVestibule.add(baseWall);

    const openLeaf = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.42, 2.45, 0.14)),
      spaceGraphiteMat
    );
    openLeaf.position.set(sx * 1.06, 1.38, 3.48);
    spaceAirlockVestibule.add(openLeaf);

    const pressureBar = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.08, 0.42, 0.06)),
      spaceCyanGlowMat
    );
    pressureBar.position.set(sx * 1.06, 1.56, 3.57);
    spaceAirlockVestibule.add(pressureBar);
  });
  spaceStationGroup.add(spaceAirlockVestibule);

  // Sepasang Sayap Panel Surya Bentang Lebar (Solar Array Wings, bentang ±7.45..±19.1m!)
  const spaceSolarWingPivots = [];
  [-1, 1].forEach((dir) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(dir * 7.45, 6.35, -4.75);

    const gimbal = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(0.38, 0.44, 0.62, 10)),
      spaceGoldMat
    );
    gimbal.rotation.z = Math.PI / 2;
    gimbal.position.x = dir * 0.32;
    wingPivot.add(gimbal);

    [-0.22, 0.22].forEach((tz) => {
      const boom = new THREE.Mesh(
        trackSpaceDisp(new THREE.CylinderGeometry(0.075, 0.075, 11.45, 8)),
        spaceSilverTrussMat
      );
      boom.rotation.z = Math.PI / 2;
      boom.position.set(dir * 5.8, 0, tz);
      wingPivot.add(boom);
    });

    [2.5, 5.9, 9.3].forEach((offX) => {
      [-2.35, 2.35].forEach((offZ) => {
        const frame = new THREE.Mesh(
          trackSpaceDisp(new THREE.BoxGeometry(2.96, 0.08, 4.12)),
          spaceSilverTrussMat
        );
        frame.position.set(dir * offX, 0, offZ);
        wingPivot.add(frame);

        const solarSheet = new THREE.Mesh(
          trackSpaceDisp(new THREE.BoxGeometry(2.8, 0.1, 3.92)),
          spaceSolarPanelMat
        );
        solarSheet.position.set(dir * offX, 0.005, offZ);
        wingPivot.add(solarSheet);
      });
    });

    const tipBeacon = new THREE.Mesh(
      trackSpaceDisp(new THREE.SphereGeometry(0.18, 10, 8)),
      dir < 0 ? spaceNavRedMat : spaceNavGreenMat
    );
    tipBeacon.position.set(dir * 11.55, 0.14, 0);
    wingPivot.add(tipBeacon);

    wingPivot.rotation.x = 0.22;
    spaceOrbitalExteriorGroup.add(wingPivot);
    spaceSolarWingPivots.push(wingPivot);
  });

  // Piringan Antena Komunikasi Parabola di sudut atap belakang kanan (x = 5.05, y = 8.32, z = -8.45)
  const spaceDishGroup = new THREE.Group();
  spaceDishGroup.position.set(5.05, 8.32, -8.45);
  const dishPedestal = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.24, 0.34, 1.35, 10)),
    spaceSilverTrussMat
  );
  dishPedestal.position.y = 0.68;
  spaceDishGroup.add(dishPedestal);

  const spaceDishPivot = new THREE.Group();
  spaceDishPivot.position.y = 1.55;
  const dishReflector = new THREE.Mesh(
    trackSpaceDisp(new THREE.ConeGeometry(1.42, 0.6, 16, 1, true)),
    trackSpaceDisp(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.3,
        metalness: 0.42,
        side: THREE.DoubleSide,
      })
    )
  );
  dishReflector.rotation.x = Math.PI * 0.66;
  spaceDishPivot.add(dishReflector);
  const dishFeedHorn = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.05, 0.1, 0.72, 8)),
    spaceGoldMat
  );
  dishFeedHorn.position.set(0, 0.22, -0.36);
  dishFeedHorn.rotation.x = Math.PI * 0.34;
  spaceDishPivot.add(dishFeedHorn);
  spaceDishGroup.add(spaceDishPivot);
  spaceOrbitalExteriorGroup.add(spaceDishGroup);

  // 4 Suar Navigasi Orbital sudut dek atap
  [
    [-6.1, 0.12, spaceNavRedMat],
    [6.1, 0.12, spaceNavGreenMat],
    [-6.1, -9.62, spaceNavAmberMat],
    [6.1, -9.62, spaceNavAmberMat],
  ].forEach(([bx, bz, bMat]) => {
    const bPole = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(0.04, 0.06, 0.5, 6)),
      spaceSilverTrussMat
    );
    bPole.position.set(bx, 8.58, bz);
    spaceOrbitalExteriorGroup.add(bPole);
    const bBulb = new THREE.Mesh(trackSpaceDisp(new THREE.SphereGeometry(0.11, 8, 6)), bMat);
    bBulb.position.set(bx, 8.88, bz);
    spaceOrbitalExteriorGroup.add(bBulb);
  });

  // 2 PINTU AKSES MODULAR LANTAI 1 KHUSUS `luar-angkasa`:
  // A) Pintu Ruang Makan / Galley Orbital (`type: 'kitchen-door'`) — Sisi Barat Eksterior (-6.34, 0, -4.9) & Interior (-5.78, 0.05, -4.9)
  const buildSpaceModularHatchDoor = ({
    id,
    type,
    x,
    y,
    z,
    rotY,
    isInterior,
    labelText,
    interactiveLabel,
    accentHex = 0x38bdf8,
    labelAccent = '#38bdf8',
    phase = 2.4,
  }) => {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;
    const frame = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(1.52, 2.52, 0.16)),
      spaceSilverTrussMat
    );
    frame.position.y = 1.26;
    dg.add(frame);
    const leaf = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(1.24, 2.24, 0.18)),
      spaceGraphiteMat
    );
    leaf.position.set(0, 1.22, 0.03);
    dg.add(leaf);
    const goldBorder = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(0.32, 0.04, 6, 8)),
      spaceGoldMat
    );
    goldBorder.position.set(0, 1.54, 0.13);
    dg.add(goldBorder);
    const ledHandle = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.08, 0.42, 0.08)),
      spaceCyanGlowMat
    );
    ledHandle.position.set(0.4, 1.08, 0.14);
    dg.add(ledHandle);
    const hit = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(1.9, 2.75, 0.65)),
      invisibleDoubleHitboxMat
    );
    hit.position.set(0, 1.38, 0.25);
    dg.add(hit);
    const lbl = createFloatingLabel(labelText, labelAccent);
    lbl.position.set(0, 2.95, 0.28);
    lbl.scale.set(2.65, 0.54, 1);
    lbl.userData.baseY = 2.95;
    lbl.userData.phase = phase;
    dg.add(lbl);
    floatingSprites.push(lbl);
    const reg = registerInteractiveGroup(dg, {
      id,
      type,
      label: interactiveLabel,
      highlightColor: accentHex,
      isInterior,
    });
    reg.userData.labelSprite = lbl;
    spaceStationGroup.add(reg);
    interactiveObjects.push(reg);
    return reg;
  };

  const spaceGalleyExtPortal = buildSpaceModularHatchDoor({
    id: 'luar-angkasa-galley-ext',
    type: 'kitchen-door',
    x: -6.34,
    y: 0,
    z: -4.9,
    rotY: -Math.PI / 2,
    isInterior: false,
    labelText: '🚀 Ruang Makan / Galley',
    interactiveLabel: '🚀 Masuk Ruang Makan & Galley Orbital',
    accentHex: 0x38bdf8,
    labelAccent: '#38bdf8',
    phase: 2.3,
  });
  const spaceGalleyIntPortal = buildSpaceModularHatchDoor({
    id: 'luar-angkasa-galley-int',
    type: 'kitchen-door',
    x: -5.78,
    y: 0.05,
    z: -4.9,
    rotY: Math.PI / 2,
    isInterior: true,
    labelText: '🚀 Ruang Makan / Galley',
    interactiveLabel: '🚀 Masuk Ruang Makan & Galley Orbital',
    accentHex: 0x38bdf8,
    labelAccent: '#38bdf8',
    phase: 2.7,
  });

  // B) Pintu Hanggar Kapsul Pelontar / Pesawat Mini Orbital (`type: 'garage'`) — Sisi Timur Depan (7.02, 0, -1.95) & Dalam (5.78, 0.05, -2.1)
  // Bebas jarak > 3.6m dari `orbit-transit-nusantara` (8.8, -4.6) & menyisakan koridor jalan 3.15m!
  const spaceShuttleDockGroup = new THREE.Group();
  spaceShuttleDockGroup.position.set(7.02, 0, -1.95);
  const dockPad = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.86, 0.96, 0.28, 8)),
    spaceGraphiteMat
  );
  dockPad.position.y = 0.14;
  spaceShuttleDockGroup.add(dockPad);
  // Pesawat ulang-alik mini / kapsul pelontar orbital terparkir vertikal-miring siap lepas landas (senada satelit pengiring!)
  const miniCraftBody = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.56, 0.68, 2.35, 10)),
    spaceHullWhiteMat
  );
  miniCraftBody.position.y = 1.48;
  spaceShuttleDockGroup.add(miniCraftBody);
  const miniCraftNose = new THREE.Mesh(
    trackSpaceDisp(new THREE.ConeGeometry(0.56, 0.92, 10)),
    spaceGoldMat
  );
  miniCraftNose.position.y = 3.1;
  spaceShuttleDockGroup.add(miniCraftNose);
  // Sayap delta kompak terlipat rapi (di atas y=1.35 & lebar sempit agar tidak mengganggu jalur jalan)
  [-0.58, 0.58].forEach((wz) => {
    const deltaFin = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.52, 1.15, 0.09)),
      spaceGraphiteMat
    );
    deltaFin.position.set(0.18, 1.35, wz);
    deltaFin.rotation.x = wz > 0 ? 0.22 : -0.22;
    spaceShuttleDockGroup.add(deltaFin);
  });
  const miniCraftCanopy = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(0.28, 0.56, 0.46)),
    spaceCyanGlowMat
  );
  miniCraftCanopy.position.set(0.52, 2.15, 0);
  spaceShuttleDockGroup.add(miniCraftCanopy);
  const miniDockCollar = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(0.7, 0.075, 6, 12)),
    spaceGoldMat
  );
  miniDockCollar.rotation.x = Math.PI / 2;
  miniDockCollar.position.y = 0.52;
  spaceShuttleDockGroup.add(miniDockCollar);
  const miniBridgeTube = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.46, 0.52, 0.78, 8)),
    spaceSilverTrussMat
  );
  miniBridgeTube.rotation.z = Math.PI / 2;
  miniBridgeTube.position.set(-0.56, 1.48, 0);
  spaceShuttleDockGroup.add(miniBridgeTube);
  const shuttleHitbox = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(2.05, 3.75, 2.05)),
    invisibleDoubleHitboxMat
  );
  shuttleHitbox.position.set(0.15, 1.85, 0);
  spaceShuttleDockGroup.add(shuttleHitbox);
  const shuttleLabel = createFloatingLabel('🚀 Hanggar Kapsul & Pesawat Mini', '#fbbf24');
  shuttleLabel.position.set(0.35, 4.25, 0);
  shuttleLabel.scale.set(3.05, 0.58, 1);
  shuttleLabel.userData.baseY = 4.25;
  shuttleLabel.userData.phase = 3.6;
  spaceShuttleDockGroup.add(shuttleLabel);
  floatingSprites.push(shuttleLabel);

  const spaceShuttleExtPortal = registerInteractiveGroup(spaceShuttleDockGroup, {
    id: 'luar-angkasa-shuttle-dock-ext',
    type: 'garage',
    label: '🚀 Masuk Hanggar Kapsul Pelontar & Pesawat Mini Orbital',
    highlightColor: 0xfbbf24,
    isInterior: false,
  });
  spaceShuttleExtPortal.userData.labelSprite = shuttleLabel;
  spaceStationGroup.add(spaceShuttleExtPortal);
  interactiveObjects.push(spaceShuttleExtPortal);

  const spaceShuttleIntPortal = buildSpaceModularHatchDoor({
    id: 'luar-angkasa-shuttle-dock-int',
    type: 'garage',
    x: 5.78,
    y: 0.05,
    z: -2.1,
    rotY: -Math.PI / 2,
    isInterior: true,
    labelText: '🚀 Hanggar Pesawat Mini',
    interactiveLabel: '🚀 Masuk Hanggar Kapsul Pelontar & Pesawat Mini Orbital',
    accentHex: 0xfbbf24,
    labelAccent: '#fbbf24',
    phase: 3.9,
  });

  // 2) KABIN LANTAI 1, EKSPANSI LANTAI 2 & KUPOLA OBSERVASI ANTARIKSA 360°
  // (0 z-fighting: houseFloor & floor2Deck disembunyikan penuh, jalur aksen EW dipisah 2 sayap
  //  non-tumpang-tindih dengan jarak vertikal tegas +0.028m di atas dek!)
  const spaceLt1Floor = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(12.2, 0.1, 10.2)),
    spaceDeckFloorMat
  );
  spaceLt1Floor.position.set(0, 0.0, -4.4);
  spaceLt1Floor.userData.walkable = true;
  spaceStationGroup.add(spaceLt1Floor);
  walkableObjects.push(spaceLt1Floor);

  const spaceLt1Strip = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(1.48, 0.028, 7.2)),
    spaceCyanGlowMat
  );
  spaceLt1Strip.position.set(0, 0.064, -4.6);
  spaceLt1Strip.userData.walkable = true;
  spaceStationGroup.add(spaceLt1Strip);
  walkableObjects.push(spaceLt1Strip);

  const spaceLt2Floor = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(11.64, 0.1, 9.14)),
    spaceDeckFloorMat
  );
  spaceLt2Floor.position.set(0, 4.15, -4.75);
  spaceLt2Floor.userData.walkable = true;
  spaceStationGroup.add(spaceLt2Floor);
  walkableObjects.push(spaceLt2Floor);

  const spaceLt2StripNS = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(1.48, 0.028, 6.45)),
    spaceCyanGlowMat
  );
  spaceLt2StripNS.position.set(0, 4.214, -4.875);
  spaceLt2StripNS.userData.walkable = true;
  spaceStationGroup.add(spaceLt2StripNS);
  walkableObjects.push(spaceLt2StripNS);

  // Sayap strip emas Timur-Barat dipisah kiri & kanan (x: -5.15..-0.82 & +0.82..+5.15) -> 0 bidang koplanar bersilangan dengan strip cyan NS!
  [-2.985, 2.985].forEach((wx) => {
    const goldWing = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(4.33, 0.028, 1.3)),
      spaceGoldMat
    );
    goldWing.position.set(wx, 4.214, -4.8);
    goldWing.userData.walkable = true;
    spaceStationGroup.add(goldWing);
    walkableObjects.push(goldWing);
  });

  // Pencahayaan cove plafon & jendela panoramik interior-flush Lantai 2 (0 kebocoran eksterior!)
  [-3.85, 3.85].forEach((cx) => {
    const cove = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(0.14, 0.06, 7.6)),
      spaceCyanGlowMat
    );
    cove.position.set(cx, 7.72, -4.75);
    spaceStationGroup.add(cove);
  });
  const addSpaceInteriorViewport = (w, h, x, y, z, rotY = 0) => {
    const vp = new THREE.Group();
    vp.position.set(x, y, z);
    vp.rotation.y = rotY;
    const frame = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.06)),
      spaceGraphiteMat
    );
    vp.add(frame);
    const pane = new THREE.Mesh(
      trackSpaceDisp(new THREE.BoxGeometry(w, h, 0.08)),
      spaceCyanGlowMat
    );
    vp.add(pane);
    spaceStationGroup.add(vp);
  };
  addSpaceInteriorViewport(2.45, 1.45, -3.65, 6.08, -9.28, 0);
  addSpaceInteriorViewport(2.45, 1.45, 3.65, 6.08, -9.28, 0);
  addSpaceInteriorViewport(2.45, 1.45, -3.65, 6.08, -0.22, Math.PI);
  addSpaceInteriorViewport(2.45, 1.45, 3.65, 6.08, -0.22, Math.PI);
  addSpaceInteriorViewport(2.05, 1.35, -5.78, 6.12, -7.65, Math.PI / 2);
  addSpaceInteriorViewport(2.05, 1.35, 5.78, 6.12, -7.65, -Math.PI / 2);

  // Palka Naik ke Kupola Observasi Antariksa 360° (Lantai 3) di (3.65, 4.20, -1.75)
  const spaceNaikCupolaGroup = new THREE.Group();
  spaceNaikCupolaGroup.position.set(3.65, 4.2, -1.75);

  const spaceLadderBase = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.8, 0.9, 0.12, 8)),
    spaceGraphiteMat
  );
  spaceLadderBase.position.y = 0.06;
  spaceNaikCupolaGroup.add(spaceLadderBase);

  const spaceRungGeo = trackSpaceDisp(new THREE.BoxGeometry(0.96, 0.07, 0.14));
  for (let r = 0; r < 7; r += 1) {
    const rung = new THREE.Mesh(spaceRungGeo, spaceGoldMat);
    rung.position.set(0, 0.42 + r * 0.42, -0.35 + r * 0.09);
    spaceNaikCupolaGroup.add(rung);
  }
  [-0.5, 0.5].forEach((rx) => {
    const rail = new THREE.Mesh(
      trackSpaceDisp(new THREE.CylinderGeometry(0.045, 0.045, 3.25, 8)),
      spaceSilverTrussMat
    );
    rail.position.set(rx, 1.66, -0.08);
    rail.rotation.x = 0.2;
    spaceNaikCupolaGroup.add(rail);
  });
  const spaceTopHatchRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(0.76, 0.09, 6, 8)),
    spaceGoldMat
  );
  spaceTopHatchRing.rotation.x = Math.PI / 2;
  spaceTopHatchRing.position.set(0, 3.52, 0.12);
  spaceNaikCupolaGroup.add(spaceTopHatchRing);
  const spaceTopHatchGlow = new THREE.Mesh(
    trackSpaceDisp(new THREE.CircleGeometry(0.68, 8)),
    spaceCyanGlowMat
  );
  spaceTopHatchGlow.rotation.x = Math.PI / 2;
  spaceTopHatchGlow.position.set(0, 3.48, 0.12);
  spaceNaikCupolaGroup.add(spaceTopHatchGlow);
  const spaceHatchBeam = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.54, 0.82, 3.3, 8, 1, true)),
    trackSpaceDisp(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  spaceHatchBeam.position.set(0, 1.82, 0.08);
  spaceNaikCupolaGroup.add(spaceHatchBeam);
  const spaceNaikHitbox = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(2.05, 3.35, 1.95)),
    invisibleDoubleHitboxMat
  );
  spaceNaikHitbox.position.set(0, 1.72, 0.05);
  spaceNaikCupolaGroup.add(spaceNaikHitbox);

  const spaceNaikLabel = createFloatingLabel('🚀 Palka ke Kupola Antariksa 360°', '#fbbf24');
  spaceNaikLabel.position.set(0, 2.92, -0.45);
  spaceNaikLabel.scale.set(3.25, 0.66, 1);
  spaceNaikLabel.userData.baseY = 2.92;
  spaceNaikLabel.userData.phase = 1.9;
  spaceNaikCupolaGroup.add(spaceNaikLabel);
  floatingSprites.push(spaceNaikLabel);

  const spaceNaikCupolaPortal = registerInteractiveGroup(spaceNaikCupolaGroup, {
    id: 'naik-atap-rumah',
    type: 'vertical',
    label: '🚀 Naik ke Kupola Observasi Antariksa 360° (Lantai 3)',
    highlightColor: 0xfbbf24,
    isInterior: true,
  });
  spaceNaikCupolaPortal.userData.labelSprite = spaceNaikLabel;
  spaceStationGroup.add(spaceNaikCupolaPortal);
  interactiveObjects.push(spaceNaikCupolaPortal);

  // Portal Jelajah Lantai 2 (`portal-lt2-jelajah`) khusus `luar-angkasa` di (0, 4.20, -8.58)
  const spaceExploreGroup = new THREE.Group();
  spaceExploreGroup.position.set(0, 4.2, -8.58);
  const spaceExplorePedestal = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(1.22, 1.38, 0.16, 8)),
    spaceGraphiteMat
  );
  spaceExplorePedestal.position.y = 0.08;
  spaceExploreGroup.add(spaceExplorePedestal);
  const spaceExploreOuterRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(1.06, 0.085, 8, 24)),
    spaceGoldMat
  );
  spaceExploreOuterRing.position.y = 1.46;
  spaceExploreGroup.add(spaceExploreOuterRing);
  const spaceExploreInnerRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(0.78, 0.045, 8, 24)),
    spaceCyanGlowMat
  );
  spaceExploreInnerRing.position.y = 1.46;
  spaceExploreGroup.add(spaceExploreInnerRing);
  const spaceExploreDisc = new THREE.Mesh(
    trackSpaceDisp(new THREE.CircleGeometry(0.95, 24)),
    lt2PortalDiscMat
  );
  spaceExploreDisc.position.y = 1.46;
  spaceExploreGroup.add(spaceExploreDisc);
  const spaceExploreCore = new THREE.Mesh(
    trackSpaceDisp(new THREE.OctahedronGeometry(0.24, 0)),
    spaceGoldMat
  );
  spaceExploreCore.position.y = 1.46;
  spaceExploreGroup.add(spaceExploreCore);
  const spaceExploreHitbox = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(2.55, 2.85, 0.98)),
    invisibleDoubleHitboxMat
  );
  spaceExploreHitbox.position.set(0, 1.44, 0.08);
  spaceExploreGroup.add(spaceExploreHitbox);
  const spaceExploreLabel = createFloatingLabel('🌀 Portal Jelajah Acak / Publik', '#38bdf8');
  spaceExploreLabel.position.set(0, 3.02, 0.14);
  spaceExploreLabel.scale.set(3.25, 0.66, 1);
  spaceExploreLabel.userData.baseY = 3.02;
  spaceExploreLabel.userData.phase = 3.0;
  spaceExploreGroup.add(spaceExploreLabel);
  floatingSprites.push(spaceExploreLabel);

  const spaceExplorePortal = registerInteractiveGroup(spaceExploreGroup, {
    id: 'portal-lt2-jelajah',
    type: 'lt2-explore-portal',
    label: '🌀 Portal Jelajah Lantai 2 — Lompat Acak / Rumah Publik (0 Biaya DB)',
    highlightColor: 0x38bdf8,
    isInterior: true,
  });
  spaceExplorePortal.userData.labelSprite = spaceExploreLabel;
  spaceExplorePortal.userData.innerRing = spaceExploreInnerRing;
  spaceExplorePortal.userData.coreMesh = spaceExploreCore;
  spaceStationGroup.add(spaceExplorePortal);
  interactiveObjects.push(spaceExplorePortal);

  // 3) Lantai 3: KUPOLA OBSERVASI ANTARIKSA 360° (ala ISS Cupola, y = 8.40, pusat (0, 8.40, -4.75), walkRadius = 4.15m)
  const spaceCupolaCenter = new THREE.Vector3(0, 8.4, -4.75);

  const spaceCupolaDeck = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(4.95, 5.18, 0.16, 8)),
    spaceDeckFloorMat
  );
  spaceCupolaDeck.position.set(spaceCupolaCenter.x, spaceCupolaCenter.y - 0.08, spaceCupolaCenter.z);
  spaceCupolaDeck.userData.walkable = true;
  spaceStationGroup.add(spaceCupolaDeck);
  walkableObjects.push(spaceCupolaDeck);

  // Cincin lantai orbital emas-cyan (y = 8.43 -> +3 cm bersih di atas dek 8.40!)
  const spaceCupolaFloorRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(4.32, 0.03, 6, 8)),
    spaceGoldMat
  );
  spaceCupolaFloorRing.rotation.x = Math.PI / 2;
  spaceCupolaFloorRing.position.set(spaceCupolaCenter.x, spaceCupolaCenter.y + 0.03, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceCupolaFloorRing);

  const spaceCupolaCollarRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(5.14, 0.26, 6, 8)),
    spaceSilverTrussMat
  );
  spaceCupolaCollarRing.rotation.x = Math.PI / 2;
  spaceCupolaCollarRing.position.set(spaceCupolaCenter.x, spaceCupolaCenter.y + 0.24, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceCupolaCollarRing);

  const spaceCupolaCollarSkirt = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(5.34, 5.52, 0.72, 8, 1, true)),
    spaceGraphiteMat
  );
  spaceCupolaCollarSkirt.position.set(spaceCupolaCenter.x, spaceCupolaCenter.y + 0.36, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceCupolaCollarSkirt);

  // Kubah Kaca Kupola Segi-Delapan Kedap Udara (r = 5.12m -> puncak kupola y = 13.52m)
  const spaceCupolaGlass = new THREE.Mesh(
    trackSpaceDisp(new THREE.SphereGeometry(5.12, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    spaceCupolaGlassMat
  );
  spaceCupolaGlass.position.copy(spaceCupolaCenter);
  spaceStationGroup.add(spaceCupolaGlass);

  // Rangka Logam Orbital Kupola (8 rusuk vertikal + cincin jendela tengah + cincin skylight puncak ala ISS)
  [0, Math.PI / 4, Math.PI / 2, (Math.PI * 3) / 4].forEach((rotY) => {
    const mullionArch = new THREE.Mesh(
      trackSpaceDisp(new THREE.TorusGeometry(5.15, 0.085, 6, 16, Math.PI)),
      spaceSilverTrussMat
    );
    mullionArch.position.copy(spaceCupolaCenter);
    mullionArch.rotation.y = rotY;
    spaceStationGroup.add(mullionArch);
  });
  const cupolaMidRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(4.42, 0.075, 6, 8)),
    spaceGraphiteMat
  );
  cupolaMidRing.rotation.x = Math.PI / 2;
  cupolaMidRing.position.set(spaceCupolaCenter.x, 11.02, spaceCupolaCenter.z);
  spaceStationGroup.add(cupolaMidRing);

  const cupolaTopSkylightRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(2.15, 0.09, 6, 8)),
    spaceGoldMat
  );
  cupolaTopSkylightRing.rotation.x = Math.PI / 2;
  cupolaTopSkylightRing.position.set(spaceCupolaCenter.x, 13.06, spaceCupolaCenter.z);
  spaceStationGroup.add(cupolaTopSkylightRing);

  // Antena & Suar Navigasi Orbital Puncak Kupola (strictly di atas y = 13.52 -> puncak fisik y = 15.92 -> roof-beacon baseY = 15.96)
  const spaceApexHub = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.68, 0.92, 0.16, 8)),
    spaceGraphiteMat
  );
  spaceApexHub.position.set(spaceCupolaCenter.x, 13.54, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceApexHub);

  const spaceApexMast = new THREE.Mesh(
    trackSpaceDisp(new THREE.CylinderGeometry(0.06, 0.12, 2.08, 8)),
    spaceSilverTrussMat
  );
  spaceApexMast.position.set(spaceCupolaCenter.x, 14.62, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceApexMast);

  const spaceApexGoldRing = new THREE.Mesh(
    trackSpaceDisp(new THREE.TorusGeometry(0.46, 0.045, 6, 16)),
    spaceGoldMat
  );
  spaceApexGoldRing.rotation.x = Math.PI / 2;
  spaceApexGoldRing.position.set(spaceCupolaCenter.x, 14.88, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceApexGoldRing);

  // Finial suar orbital tertinggi (pusat y = 15.76, r = 0.16 -> puncak fisik tepat y = 15.92!)
  const spaceApexBeaconOrb = new THREE.Mesh(
    trackSpaceDisp(new THREE.SphereGeometry(0.16, 10, 8)),
    spaceNavAmberMat
  );
  spaceApexBeaconOrb.position.set(spaceCupolaCenter.x, 15.76, spaceCupolaCenter.z);
  spaceStationGroup.add(spaceApexBeaconOrb);

  // Konsol Telemetri Orbit Berpendar Halus di dalam Kupola Antariksa (0, 8.40, -8.35)
  const spaceTelemetryConsole = new THREE.Group();
  spaceTelemetryConsole.position.set(0, spaceCupolaCenter.y, -8.35);
  const telBase = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(1.58, 0.92, 0.56)),
    spaceGraphiteMat
  );
  telBase.position.y = 0.46;
  spaceTelemetryConsole.add(telBase);
  const telHood = new THREE.Mesh(
    trackSpaceDisp(new THREE.BoxGeometry(1.68, 0.88, 0.16)),
    spaceSilverTrussMat
  );
  telHood.position.set(0, 1.18, -0.06);
  telHood.rotation.x = -0.32;
  spaceTelemetryConsole.add(telHood);
  const telScreen = new THREE.Mesh(
    trackSpaceDisp(new THREE.PlaneGeometry(1.54, 0.76)),
    spaceTelemetryScreenMat
  );
  telScreen.position.set(0, 1.2, 0.04);
  telScreen.rotation.x = -0.32;
  spaceTelemetryConsole.add(telScreen);
  spaceStationGroup.add(spaceTelemetryConsole);

  // Palka Turun Lt. 2 di dalam Kupola Antariksa (`turun-atap-rumah`, isInterior: false)
  addRooftopHatchDownTo(spaceStationGroup, {
    position: new THREE.Vector3(2.45, spaceCupolaCenter.y, -2.55),
    frameMat: spaceGraphiteMat,
    glowMat: spaceGoldMat,
    accentHex: 0xfbbf24,
    labelAccent: '#fbbf24',
    labelText: '⬇️ Turun ke Lt. 2',
    interactiveLabel: '⬇️ Turun Palka Kupola Antariksa ke Lantai 2',
    flush: true,
  });

  house.add(spaceStationGroup);

  // =========================================================================
  // ARSITEKTUR TERPADU 3 LANTAI `balon-angkasa` — RUMAH BALON UDARA MODERN (Fase v2.9.7)
  // - Lantai 1: Gondola Utama Modern (panel kayu ringan, rangka kuningan hangat, sabuk
  //   aerodinamis putih-krem, kaca melengkung panoramik, kantong ballast, sirip penyeimbang,
  //   lampu navigasi langit, & 8 kabel suspensi silinder 0 THREE.Line hingga cincin mulut balon)
  // - Lantai 2: Galeri Anti-Terkungkung (2 Pintu Kamar + Portal Jelajah Lt. 2 + Tabung Turun +
  //   Tangga Naik Dek Atas) + Ruang & Konsol Kendali Balon berjendela panoramik (Roda Kemudi,
  //   Panel Instrumen Altimeter/Kompas/Suhu CanvasTexture, Tabung Bahan Bakar + Pipa Vertikal,
  //   & Tuas Katup Pembakar Interaktif `balloon-burner-lever`)
  // - Lantai 3: Dek Atas Terbuka 360° Berpagar (`y = 8.30`, `isCameraIndoors() === false`)
  //   + Menara Tungku Pembakar Api Tengah berkerangkeng pelindung + Nyala Api Berlapis & Bara
  //   + Tuas Katup Pembakar Lt. 3 + Balon Udara Raksasa bermulut terbuka (puncak y = 31.66 ->
  //   sinkron presisi `roof-beacon` `baseY = 31.70`) + Palka Turun Lt. 2
  // =========================================================================
  const balloonAirshipGroup = new THREE.Group();
  balloonAirshipGroup.name = 'balon-angkasa-modern-airship';
  balloonAirshipGroup.visible = false;

  const trackBalloonDisp = (item) => {
    if (item && typeof item.dispose === 'function') houseDisposables.push(item);
    return item;
  };

  // Tekstur panel kayu ringan modern + sabuk krem-putih aerodinamis + paku keling kuningan
  const balloonHullCanvas = document.createElement('canvas');
  balloonHullCanvas.width = 256;
  balloonHullCanvas.height = 256;
  const bhCtx = balloonHullCanvas.getContext('2d');
  bhCtx.fillStyle = '#f6efe2';
  bhCtx.fillRect(0, 0, 256, 256);
  // Panel kayu birch hangat pada paruh bawah & pelat aerodinamis putih-krem pada paruh atas
  bhCtx.fillStyle = '#c89b6d';
  bhCtx.fillRect(0, 136, 256, 120);
  for (let px = 0; px < 256; px += 32) {
    bhCtx.fillStyle = px % 64 === 0 ? 'rgba(120, 74, 40, 0.16)' : 'rgba(255, 248, 232, 0.12)';
    bhCtx.fillRect(px, 136, 30, 120);
    bhCtx.fillStyle = 'rgba(92, 56, 28, 0.35)';
    bhCtx.fillRect(px, 136, 2, 120);
  }
  // Sabuk kuningan-emas & garis sambungan pelat aerodinamis
  bhCtx.fillStyle = '#d97706';
  bhCtx.fillRect(0, 124, 256, 14);
  bhCtx.fillStyle = '#fde68a';
  bhCtx.fillRect(0, 128, 256, 4);
  bhCtx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  bhCtx.lineWidth = 2;
  for (let col = 0; col < 4; col += 1) {
    bhCtx.strokeRect(col * 64 + 1, 4, 62, 116);
  }
  bhCtx.fillStyle = '#b45309';
  for (let rv = 16; rv < 256; rv += 32) {
    bhCtx.beginPath();
    bhCtx.arc(rv, 131, 2.4, 0, Math.PI * 2);
    bhCtx.fill();
  }
  const balloonHullTex = trackBalloonDisp(new THREE.CanvasTexture(balloonHullCanvas));
  balloonHullTex.colorSpace = THREE.SRGBColorSpace;
  balloonHullTex.wrapS = THREE.RepeatWrapping;
  balloonHullTex.wrapT = THREE.RepeatWrapping;
  balloonHullTex.repeat.set(3, 2);

  // Tekstur dek papan kayu ringan modern (Lantai 1, 2, & Dek Atas Lantai 3)
  const balloonDeckCanvas = document.createElement('canvas');
  balloonDeckCanvas.width = 256;
  balloonDeckCanvas.height = 256;
  const bdCtx = balloonDeckCanvas.getContext('2d');
  bdCtx.fillStyle = '#d9b88c';
  bdCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 10; i += 1) {
    const px = i * 25.6;
    bdCtx.fillStyle = i % 2 === 0 ? 'rgba(139, 90, 43, 0.14)' : 'rgba(255, 250, 235, 0.12)';
    bdCtx.fillRect(px, 0, 24, 256);
    bdCtx.fillStyle = 'rgba(92, 58, 30, 0.34)';
    bdCtx.fillRect(px, 0, 2, 256);
    const seamY = ((i * 67) % 210) + 20;
    bdCtx.fillRect(px, seamY, 25.6, 2);
  }
  const balloonDeckTex = trackBalloonDisp(new THREE.CanvasTexture(balloonDeckCanvas));
  balloonDeckTex.colorSpace = THREE.SRGBColorSpace;
  balloonDeckTex.wrapS = THREE.RepeatWrapping;
  balloonDeckTex.wrapT = THREE.RepeatWrapping;
  balloonDeckTex.repeat.set(4, 3);

  // Tekstur Panel Instrumen Kendali Balon (Altimeter, Kompas Angin, & Pengukur Suhu Pembakar Dinamis)
  const balloonConsoleCanvas = document.createElement('canvas');
  balloonConsoleCanvas.width = 512;
  balloonConsoleCanvas.height = 192;
  const bcCtx = balloonConsoleCanvas.getContext('2d');
  const balloonConsoleTex = trackBalloonDisp(new THREE.CanvasTexture(balloonConsoleCanvas));
  balloonConsoleTex.colorSpace = THREE.SRGBColorSpace;

  function drawBalloonInstrumentPanel(isFullBoost = false) {
    bcCtx.fillStyle = '#0f172a';
    bcCtx.fillRect(0, 0, 512, 192);
    bcCtx.strokeStyle = isFullBoost ? '#f97316' : '#f59e0b';
    bcCtx.lineWidth = 4;
    bcCtx.strokeRect(6, 6, 500, 180);

    // 1) Altimeter Kiri
    const altX = 88;
    const dialY = 96;
    bcCtx.fillStyle = '#1e293b';
    bcCtx.beginPath();
    bcCtx.arc(altX, dialY, 56, 0, Math.PI * 2);
    bcCtx.fill();
    bcCtx.strokeStyle = '#38bdf8';
    bcCtx.lineWidth = 3;
    bcCtx.stroke();
    bcCtx.strokeStyle = '#fde047';
    bcCtx.lineWidth = 3;
    bcCtx.beginPath();
    bcCtx.moveTo(altX, dialY);
    const altAng = isFullBoost ? -0.42 : -1.25;
    bcCtx.lineTo(altX + Math.cos(altAng) * 40, dialY + Math.sin(altAng) * 40);
    bcCtx.stroke();
    bcCtx.fillStyle = '#e0f2fe';
    bcCtx.font = '700 13px monospace';
    bcCtx.textAlign = 'center';
    bcCtx.fillText('ALTIMETER', altX, 30);
    bcCtx.fillStyle = '#7dd3fc';
    bcCtx.fillText(isFullBoost ? '1,420 M ▲' : '1,280 M', altX, 174);

    // 2) Kompas Angin Tengah
    const cmpX = 248;
    bcCtx.fillStyle = '#1e293b';
    bcCtx.beginPath();
    bcCtx.arc(cmpX, dialY, 56, 0, Math.PI * 2);
    bcCtx.fill();
    bcCtx.strokeStyle = '#fbbf24';
    bcCtx.lineWidth = 3;
    bcCtx.stroke();
    bcCtx.fillStyle = '#f8fafc';
    bcCtx.font = '800 13px sans-serif';
    bcCtx.fillText('U', cmpX, dialY - 38);
    bcCtx.fillText('S', cmpX, dialY + 48);
    bcCtx.fillText('B', cmpX - 42, dialY + 5);
    bcCtx.fillText('T', cmpX + 42, dialY + 5);
    // Jarum kompas merah-emas
    bcCtx.fillStyle = '#ef4444';
    bcCtx.beginPath();
    bcCtx.moveTo(cmpX, dialY - 28);
    bcCtx.lineTo(cmpX - 8, dialY);
    bcCtx.lineTo(cmpX + 8, dialY);
    bcCtx.closePath();
    bcCtx.fill();
    bcCtx.fillStyle = '#94a3b8';
    bcCtx.beginPath();
    bcCtx.moveTo(cmpX, dialY + 28);
    bcCtx.lineTo(cmpX - 7, dialY);
    bcCtx.lineTo(cmpX + 7, dialY);
    bcCtx.closePath();
    bcCtx.fill();
    bcCtx.fillStyle = '#fde68a';
    bcCtx.font = '700 13px monospace';
    bcCtx.fillText('KOMPAS ANGIN', cmpX, 30);
    bcCtx.fillStyle = '#34d399';
    bcCtx.fillText('ANGIN 12 KT', cmpX, 174);

    // 3) Pengukur Suhu Balon & Daya Pembakar Kanan
    bcCtx.fillStyle = isFullBoost ? '#fb923c' : '#fde047';
    bcCtx.font = '800 15px system-ui, sans-serif';
    bcCtx.textAlign = 'left';
    bcCtx.fillText('SUHU BALON', 332, 36);
    bcCtx.fillStyle = '#1e293b';
    bcCtx.fillRect(332, 50, 156, 28);
    const barGrad = bcCtx.createLinearGradient(332, 50, 488, 50);
    barGrad.addColorStop(0, '#f59e0b');
    barGrad.addColorStop(1, isFullBoost ? '#ef4444' : '#fb923c');
    bcCtx.fillStyle = barGrad;
    bcCtx.fillRect(336, 54, isFullBoost ? 146 : 88, 20);
    bcCtx.strokeStyle = '#94a3b8';
    bcCtx.lineWidth = 2;
    bcCtx.strokeRect(332, 50, 156, 28);

    bcCtx.fillStyle = '#f8fafc';
    bcCtx.font = '800 22px monospace';
    bcCtx.fillText(isFullBoost ? '195°C 🔥' : '115°C', 332, 112);

    bcCtx.fillStyle = isFullBoost ? '#f97316' : '#38bdf8';
    bcCtx.font = '700 14px system-ui, sans-serif';
    bcCtx.fillText(isFullBoost ? '🚀 DORONG PENUH' : '🔥 API STABIL', 332, 142);
    bcCtx.fillStyle = '#cbd5e1';
    bcCtx.font = '600 13px system-ui, sans-serif';
    bcCtx.fillText(isFullBoost ? 'MODE: NAIK CEPAT' : 'MODE: MELAYANG', 332, 168);

    balloonConsoleTex.needsUpdate = true;
  }
  drawBalloonInstrumentPanel(false);

  // Material terpadu Gondola Balon Modern
  const balloonHullMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      map: balloonHullTex,
      roughness: 0.52,
      metalness: 0.14,
    })
  );
  const balloonDeckMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      map: balloonDeckTex,
      roughness: 0.68,
      metalness: 0.05,
    })
  );
  const balloonCreamMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0xf8f3e7, roughness: 0.44, metalness: 0.12 })
  );
  const balloonWoodMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0x9c6639, roughness: 0.62 })
  );
  const balloonDarkWoodMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.68 })
  );
  const balloonBrassMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.66 })
  );
  const balloonCopperPipeMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0xc26a3d, roughness: 0.3, metalness: 0.64 })
  );
  const balloonSteelMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.58 })
  );
  const balloonFinRedMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.46, metalness: 0.12 })
  );
  const balloonRunnerMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58, metalness: 0.16 })
  );
  const balloonGlassGlowMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xbfe3ff,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.18,
    })
  );
  const balloonPanoramicGlassMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.1,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const balloonConsoleScreenMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      map: balloonConsoleTex,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.34,
      roughness: 0.22,
    })
  );
  const balloonNavRedMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const balloonNavGreenMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const balloonNavAmberMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.92,
      roughness: 0.2,
    })
  );
  const balloonLeverStatusMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // Helper silinder antar 2 titik (untuk kabel suspensi / rigging struts & penyangga, 0 THREE.Line!)
  const addBalloonStrutBetween = (parent, p1, p2, rTop, rBot, mat, radialSegs = 6) => {
    const len = p1.distanceTo(p2);
    if (len < 0.01) return null;
    const mesh = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(rTop, rBot, len, radialSegs)),
      mat
    );
    mesh.position.copy(p1).lerp(p2, 0.5);
    mesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      p2.clone().sub(p1).normalize()
    );
    parent.add(mesh);
    return mesh;
  };

  // -------------------------------------------------------------------------
  // 1) LANTAI 1 — LAMBUNG GONDOLA MODERN & EKSTERIOR AERODINAMIS (`y = 0..8.1`)
  // -------------------------------------------------------------------------
  // Pelat lantai Gondola Lt. 1 (`houseFloor` & `rug` disembunyikan -> 0 z-fighting!)
  const balloonLt1Floor = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(12.2, 0.1, 10.2)),
    balloonDeckMat
  );
  balloonLt1Floor.position.set(0, 0.0, -4.4);
  balloonLt1Floor.userData.walkable = true;
  balloonAirshipGroup.add(balloonLt1Floor);
  walkableObjects.push(balloonLt1Floor);

  // Strip jalur karpet kuningan-kayu Lt. 1 (top y = 0.080 -> +30 mm bersih di atas 0.050!)
  const balloonLt1Strip = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(1.56, 0.036, 7.2)),
    balloonRunnerMat
  );
  balloonLt1Strip.position.set(0, 0.062, -4.6);
  balloonLt1Strip.userData.walkable = true;
  balloonAirshipGroup.add(balloonLt1Strip);
  walkableObjects.push(balloonLt1Strip);

  // Selubung luar gondola modern (terpisah +25 mm dari dinding standar `±6.175` / `-9.675` / `+0.175` -> 0 z-fighting!)
  [-6.24, 6.24].forEach((sx) => {
    const sideShell = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.08, 8.08, 9.96)),
      balloonHullMat
    );
    sideShell.position.set(sx, 4.04, -4.75);
    balloonAirshipGroup.add(sideShell);
  });
  const balloonBackShell = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(12.56, 8.08, 0.08)),
    balloonHullMat
  );
  balloonBackShell.position.set(0, 4.04, -9.74);
  balloonAirshipGroup.add(balloonBackShell);

  // Fasad depan gondola: kiri/kanan pintu Lt. 1 + spandrel tengah + pilar tepi Lt. 2 + transom atas
  // (bukaan pintu Lt. 1 `x:-1.95..1.95, y:0..3.12` & jendela panoramik Lt. 2 `x:-4.13..4.13, y:5.16..7.20` 100% terbuka!)
  [-4.12, 4.12].forEach((fx) => {
    const lowerFront = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(4.32, 4.16, 0.08)),
      balloonHullMat
    );
    lowerFront.position.set(fx, 2.08, 0.24);
    balloonAirshipGroup.add(lowerFront);
  });
  const frontMidSpandrel = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(12.56, 1.06, 0.08)),
    balloonCreamMat
  );
  frontMidSpandrel.position.set(0, 4.65, 0.24);
  balloonAirshipGroup.add(frontMidSpandrel);
  const frontDoorHeaderClad = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(3.98, 1.02, 0.08)),
    balloonCreamMat
  );
  frontDoorHeaderClad.position.set(0, 3.63, 0.24);
  balloonAirshipGroup.add(frontDoorHeaderClad);
  [-5.21, 5.21].forEach((fx) => {
    const upperPier = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(2.14, 2.1, 0.08)),
      balloonCreamMat
    );
    upperPier.position.set(fx, 6.2, 0.24);
    balloonAirshipGroup.add(upperPier);
  });
  const frontUpperTransom = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(12.56, 0.88, 0.08)),
    balloonCreamMat
  );
  frontUpperTransom.position.set(0, 7.64, 0.24);
  balloonAirshipGroup.add(frontUpperTransom);

  // Sabuk pelat aerodinamis putih-krem & rangka kuningan keliling gondola (berongga, 0 tembus interior)
  addExteriorPerimeterBandTo(balloonAirshipGroup, 0.24, 0.34, 0.16, balloonDarkWoodMat, {
    frontGapHalfX: 2.02,
  });
  addExteriorPerimeterBandTo(balloonAirshipGroup, 4.14, 0.28, 0.2, balloonCreamMat);
  addExteriorPerimeterBandTo(balloonAirshipGroup, 4.32, 0.09, 0.24, balloonBrassMat);
  addExteriorPerimeterBandTo(balloonAirshipGroup, 8.08, 0.28, 0.22, balloonCreamMat);
  addExteriorPerimeterBandTo(balloonAirshipGroup, 8.24, 0.1, 0.26, balloonBrassMat);

  // 4 Pilar sudut kuningan-kayu melengkung membulatkan siluet kotak gondola
  [
    [-6.26, 0.24],
    [6.26, 0.24],
    [-6.26, -9.74],
    [6.26, -9.74],
  ].forEach(([cx, cz]) => {
    const cornerPost = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.28, 0.34, 8.16, 10)),
      balloonWoodMat
    );
    cornerPost.position.set(cx, 4.08, cz);
    balloonAirshipGroup.add(cornerPost);

    [0.6, 4.18, 7.92].forEach((ry) => {
      const collar = new THREE.Mesh(
        trackBalloonDisp(new THREE.TorusGeometry(0.32, 0.055, 6, 12)),
        balloonBrassMat
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(cx, ry, cz);
      balloonAirshipGroup.add(collar);
    });
  });

  // Sabuk sponson aerodinamis melengkung di sisi Barat & Timur (menggantung di y = 3.2..5.0 -> jalan keliling Lt. 1 100% lega!)
  [-1, 1].forEach((dir) => {
    const sponson = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.42, 0.42, 8.8, 12)),
      balloonCreamMat
    );
    sponson.rotation.x = Math.PI / 2;
    sponson.scale.set(0.65, 1.0, 1.35);
    sponson.position.set(dir * 6.46, 4.18, -4.75);
    balloonAirshipGroup.add(sponson);

    // Ujung kerucut depan-belakang sponson aerodinamis
    [-9.15, -0.35].forEach((ez) => {
      const cap = new THREE.Mesh(
        trackBalloonDisp(new THREE.ConeGeometry(0.42, 0.92, 10)),
        balloonBrassMat
      );
      cap.rotation.x = ez < -4 ? -Math.PI / 2 : Math.PI / 2;
      cap.scale.set(0.65, 1, 1.35);
      cap.position.set(dir * 6.46, 4.18, ez + (ez < -4 ? -0.46 : 0.46));
      balloonAirshipGroup.add(cap);
    });
  });

  // Jendela Kaca Melengkung Panoramik Gondola (Lt. 1 depan/samping/belakang & Lt. 2 samping/belakang)
  const addGondolaArchedWindow = (x, y, z, rotY = 0, w = 1.65, h = 1.18) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const frameRect = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(w + 0.2, h + 0.16, 0.1)),
      balloonBrassMat
    );
    wg.add(frameRect);
    const glassRect = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(w, h, 0.13)),
      balloonGlassGlowMat
    );
    wg.add(glassRect);
    const topArch = new THREE.Mesh(
      trackBalloonDisp(new THREE.TorusGeometry(w * 0.5, 0.075, 6, 14, Math.PI)),
      balloonBrassMat
    );
    topArch.position.set(0, h * 0.48, 0.02);
    topArch.scale.set(1, 0.42, 1);
    wg.add(topArch);
    const archGlass = new THREE.Mesh(
      trackBalloonDisp(new THREE.CircleGeometry(w * 0.47, 14, 0, Math.PI)),
      balloonGlassGlowMat
    );
    archGlass.position.set(0, h * 0.48, 0.07);
    archGlass.scale.set(1, 0.4, 1);
    wg.add(archGlass);
    balloonAirshipGroup.add(wg);
  };
  // Jendela Lt. 1 (depan kiri/kanan, samping kiri/kanan, & belakang)
  addGondolaArchedWindow(-3.95, 2.1, 0.28, 0, 1.72, 1.16);
  addGondolaArchedWindow(3.95, 2.1, 0.28, 0, 1.72, 1.16);
  addGondolaArchedWindow(-6.3, 2.12, -2.8, -Math.PI / 2, 1.75, 1.18);
  addGondolaArchedWindow(-6.3, 2.12, -6.7, -Math.PI / 2, 1.75, 1.18);
  addGondolaArchedWindow(6.3, 2.12, -2.8, Math.PI / 2, 1.75, 1.18);
  addGondolaArchedWindow(6.3, 2.12, -6.7, Math.PI / 2, 1.75, 1.18);
  addGondolaArchedWindow(-2.6, 2.15, -9.8, Math.PI, 1.95, 1.2);
  addGondolaArchedWindow(2.6, 2.15, -9.8, Math.PI, 1.95, 1.2);
  // Jendela Lt. 2 (samping di luar posisi pintu kamar z=-4.8 & belakang di luar portal jelajah x=0)
  addGondolaArchedWindow(-6.3, 6.08, -2.05, -Math.PI / 2, 1.65, 1.12);
  addGondolaArchedWindow(-6.3, 6.08, -7.45, -Math.PI / 2, 1.65, 1.12);
  addGondolaArchedWindow(6.3, 6.08, -2.05, Math.PI / 2, 1.65, 1.12);
  addGondolaArchedWindow(6.3, 6.08, -7.45, Math.PI / 2, 1.65, 1.12);
  addGondolaArchedWindow(-3.45, 6.08, -9.8, Math.PI, 1.85, 1.14);
  addGondolaArchedWindow(3.45, 6.08, -9.8, Math.PI, 1.85, 1.14);

  // 6 Kantong Pemberat (Ballast Pods) rapi di sepanjang sisi bawah lambung gondola (x = ±6.52 -> bebas jalur jalan x = ±8.6!)
  [-6.52, 6.52].forEach((bx) => {
    [-1.65, -4.75, -7.85].forEach((bz) => {
      const podGroup = new THREE.Group();
      podGroup.position.set(bx, 1.05, bz);
      const podBag = new THREE.Mesh(
        trackBalloonDisp(new THREE.CylinderGeometry(0.22, 0.28, 0.72, 10)),
        balloonCreamMat
      );
      podGroup.add(podBag);
      const podBand = new THREE.Mesh(
        trackBalloonDisp(new THREE.TorusGeometry(0.25, 0.035, 6, 12)),
        balloonBrassMat
      );
      podBand.rotation.x = Math.PI / 2;
      podBand.position.y = 0.14;
      podGroup.add(podBand);
      const podCap = new THREE.Mesh(
        trackBalloonDisp(new THREE.SphereGeometry(0.22, 8, 6)),
        balloonDarkWoodMat
      );
      podCap.position.y = 0.36;
      podGroup.add(podCap);
      const podMount = new THREE.Mesh(
        trackBalloonDisp(new THREE.BoxGeometry(0.32, 0.09, 0.12)),
        balloonBrassMat
      );
      podMount.position.set(bx < 0 ? 0.16 : -0.16, 0.42, 0);
      podGroup.add(podMount);
      balloonAirshipGroup.add(podGroup);
    });
  });

  // Sirip Penyeimbang Udara (Aerodynamic Stabilizer Fins) di sisi belakang atas gondola (y = 6.1 -> jauh di atas kepala Lt. 1!)
  [-1, 1].forEach((dir) => {
    const finGroup = new THREE.Group();
    finGroup.position.set(dir * 5.25, 6.1, -9.82);
    finGroup.rotation.y = dir * 0.22;
    const finBlade = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.14, 1.95, 1.85)),
      balloonCreamMat
    );
    finBlade.position.set(0, 0, -0.92);
    finGroup.add(finBlade);
    const finStripe = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.17, 0.42, 1.72)),
      balloonFinRedMat
    );
    finStripe.position.set(0, 0.45, -0.92);
    finGroup.add(finStripe);
    const finEdge = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.18, 2.02, 0.14)),
      balloonBrassMat
    );
    finEdge.position.set(0, 0, -1.84);
    finGroup.add(finEdge);
    balloonAirshipGroup.add(finGroup);
  });

  // Lampu Navigasi Langit (Port Merah -X, Starboard Hijau +X, & Suar Kuning Depan/Belakang — patuh Smart Eco Mode)
  const navLightSpecs = [
    { x: -6.68, y: 4.18, z: -0.65, mat: balloonNavRedMat },
    { x: 6.68, y: 4.18, z: -0.65, mat: balloonNavGreenMat },
    { x: -6.58, y: 8.26, z: -0.05, mat: balloonNavRedMat },
    { x: 6.58, y: 8.26, z: -0.05, mat: balloonNavGreenMat },
    { x: -6.58, y: 8.26, z: -9.45, mat: balloonNavAmberMat },
    { x: 6.58, y: 8.26, z: -9.45, mat: balloonNavAmberMat },
  ];
  navLightSpecs.forEach(({ x, y, z, mat }) => {
    const arm = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.36, 0.08, 0.08)),
      balloonBrassMat
    );
    arm.position.set(x > 0 ? x - 0.18 : x + 0.18, y, z);
    balloonAirshipGroup.add(arm);
    const lamp = new THREE.Mesh(trackBalloonDisp(new THREE.OctahedronGeometry(0.16, 0)), mat);
    lamp.position.set(x, y + 0.14, z);
    balloonAirshipGroup.add(lamp);
  });

  // -------------------------------------------------------------------------
  // 2) LANTAI 2 — GALERI ANTI-TERKUNGKUNG & KONSOL KENDALI KEMUDI / NYALA API (`y = 4.20`)
  // -------------------------------------------------------------------------
  // Dinding depan Lantai 2 khusus gondola berjendela kaca panoramik lebar menghadap cakrawala awan
  const addBalloonLt2FrontWall = (w, h, d, x, y, z, mat) => {
    const mesh = new THREE.Mesh(trackBalloonDisp(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    balloonAirshipGroup.add(mesh);
    obstacleObjects.push(mesh);
    return mesh;
  };
  addBalloonLt2FrontWall(12.35, 0.96, 0.35, 0, 4.68, 0, wallMat);
  addBalloonLt2FrontWall(12.35, 0.66, 0.35, 0, 7.53, 0, wallMat);
  addBalloonLt2FrontWall(2.05, 2.04, 0.35, -5.15, 6.18, 0, wallMat);
  addBalloonLt2FrontWall(2.05, 2.04, 0.35, 5.15, 6.18, 0, wallMat);
  // Kaca panoramik transparan lebar (x: -4.12..+4.12, y: 5.16..7.20) + mullion kuningan melengkung
  const lt2PanoramicGlass = addBalloonLt2FrontWall(
    8.24,
    2.02,
    0.06,
    0,
    6.18,
    0.04,
    balloonPanoramicGlassMat
  );
  void lt2PanoramicGlass;
  [-4.12, -2.06, 0, 2.06, 4.12].forEach((mx) => {
    const mullion = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.1, 2.06, 0.18)),
      balloonBrassMat
    );
    mullion.position.set(mx, 6.18, 0.04);
    balloonAirshipGroup.add(mullion);
  });
  const lt2WindowSill = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(8.56, 0.12, 0.44)),
    balloonDarkWoodMat
  );
  lt2WindowSill.position.set(0, 5.16, 0.04);
  balloonAirshipGroup.add(lt2WindowSill);

  // Lantai Galeri Lantai 2 (`floor2Deck` & `floor2Rug` disembunyikan -> 0 z-fighting!)
  const balloonLt2Floor = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(11.64, 0.1, 9.14)),
    balloonDeckMat
  );
  balloonLt2Floor.position.set(0, 4.15, -4.75);
  balloonLt2Floor.userData.walkable = true;
  balloonAirshipGroup.add(balloonLt2Floor);
  walkableObjects.push(balloonLt2Floor);

  // Jalur aksen lantai Lt. 2 dipisah non-tumpang-tindih (top y = 4.230 -> +30 mm bersih di atas 4.200!)
  const balloonLt2StripNS = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(1.52, 0.036, 6.2)),
    balloonRunnerMat
  );
  balloonLt2StripNS.position.set(0, 4.212, -4.85);
  balloonLt2StripNS.userData.walkable = true;
  balloonAirshipGroup.add(balloonLt2StripNS);
  walkableObjects.push(balloonLt2StripNS);

  [-2.98, 2.98].forEach((wx) => {
    const stripEW = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(4.24, 0.036, 1.32)),
      balloonRunnerMat
    );
    stripEW.position.set(wx, 4.212, -4.8);
    stripEW.userData.walkable = true;
    balloonAirshipGroup.add(stripEW);
    walkableObjects.push(stripEW);
  });

  // Lampu cove kuningan hangat di plafon Lt. 2
  [-3.85, 3.85].forEach((cx) => {
    const cove = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.14, 0.06, 7.6)),
      balloonNavAmberMat
    );
    cove.position.set(cx, 7.72, -4.75);
    balloonAirshipGroup.add(cove);
  });

  // KONSOL KENDALI BALON & PENGATUR NYALA API di jendela panoramik depan Lt. 2 (x = 0, y = 4.20, z = -0.82)
  const airshipConsoleGroup = new THREE.Group();
  airshipConsoleGroup.position.set(0, 4.2, -0.82);

  const consoleDesk = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(3.48, 0.96, 0.78)),
    balloonDarkWoodMat
  );
  consoleDesk.position.set(0, 0.48, 0);
  airshipConsoleGroup.add(consoleDesk);

  const consoleTopRim = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(3.58, 0.08, 0.86)),
    balloonBrassMat
  );
  consoleTopRim.position.set(0, 0.98, 0);
  airshipConsoleGroup.add(consoleTopRim);

  // Panel instrumen miring menghadap pemain (-Z) berisi Altimeter, Kompas Angin, & Pengukur Suhu Balon
  const panelHood = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(1.96, 0.68, 0.14)),
    balloonSteelMat
  );
  panelHood.position.set(-0.56, 1.24, 0.16);
  panelHood.rotation.x = 0.42;
  airshipConsoleGroup.add(panelHood);

  const panelFace = new THREE.Mesh(
    trackBalloonDisp(new THREE.PlaneGeometry(1.86, 0.62)),
    balloonConsoleScreenMat
  );
  panelFace.position.set(-0.56, 1.27, 0.08);
  panelFace.rotation.y = Math.PI;
  panelFace.rotation.x = -0.42;
  airshipConsoleGroup.add(panelFace);

  // Roda Kemudi Sirip Udara (Sky Rudder Wheel) di tengah konsol menghadap pemain (-Z)
  const rudderPedestal = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.14, 0.22, 0.44, 10)),
    balloonBrassMat
  );
  rudderPedestal.position.set(0.42, 1.18, -0.18);
  airshipConsoleGroup.add(rudderPedestal);

  const balloonRudderWheelPivot = new THREE.Group();
  balloonRudderWheelPivot.position.set(0.42, 1.38, -0.34);
  balloonRudderWheelPivot.rotation.x = -0.24;

  const rudderOuterRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(0.38, 0.044, 8, 20)),
    balloonWoodMat
  );
  balloonRudderWheelPivot.add(rudderOuterRing);
  const rudderInnerRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(0.22, 0.025, 6, 16)),
    balloonBrassMat
  );
  balloonRudderWheelPivot.add(rudderInnerRing);
  const rudderHub = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 10)),
    balloonBrassMat
  );
  rudderHub.rotation.x = Math.PI / 2;
  balloonRudderWheelPivot.add(rudderHub);
  const rudderSpokeGeo = trackBalloonDisp(new THREE.CylinderGeometry(0.02, 0.022, 0.92, 6));
  for (let rs = 0; rs < 4; rs += 1) {
    const sp = new THREE.Mesh(rudderSpokeGeo, balloonBrassMat);
    sp.rotation.z = (rs * Math.PI) / 4;
    balloonRudderWheelPivot.add(sp);
  }
  airshipConsoleGroup.add(balloonRudderWheelPivot);

  // Sepasang Tabung Bahan Bakar Bertekanan di kiri & kanan konsol + pipa vertikal & saluran atas menuju tungku Lt. 3!
  [-1.56, 1.56].forEach((tx) => {
    const tankBody = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.22, 0.22, 1.24, 12)),
      balloonCopperPipeMat
    );
    tankBody.position.set(tx, 0.66, 0.12);
    airshipConsoleGroup.add(tankBody);
    const tankDome = new THREE.Mesh(
      trackBalloonDisp(new THREE.SphereGeometry(0.22, 10, 8)),
      balloonBrassMat
    );
    tankDome.position.set(tx, 1.28, 0.12);
    airshipConsoleGroup.add(tankDome);
    // Pipa tekanan vertikal naik menembus plafon menuju saluran tungku tengah Lt. 3
    const vertPipe = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.052, 0.052, 2.38, 8)),
      balloonCopperPipeMat
    );
    vertPipe.position.set(tx, 2.48, 0.12);
    airshipConsoleGroup.add(vertPipe);
  });
  // Pipa manifold atas di bawah plafon Lt. 2 (y = 7.62) menyalurkan bahan bakar dari konsol depan ke pusat tungku tengah (0, 7.86, -4.75)
  const ceilingHeaderPipe = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.055, 0.055, 3.22, 8)),
    balloonCopperPipeMat
  );
  ceilingHeaderPipe.rotation.z = Math.PI / 2;
  ceilingHeaderPipe.position.set(0, 7.62, -0.7);
  balloonAirshipGroup.add(ceilingHeaderPipe);

  const ceilingFeedPipe = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.068, 0.068, 4.12, 8)),
    balloonCopperPipeMat
  );
  ceilingFeedPipe.rotation.x = Math.PI / 2;
  ceilingFeedPipe.position.set(0, 7.62, -2.72);
  balloonAirshipGroup.add(ceilingFeedPipe);

  const ceilingRiseStub = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 8)),
    balloonBrassMat
  );
  ceilingRiseStub.position.set(0, 7.84, -4.75);
  balloonAirshipGroup.add(ceilingRiseStub);

  balloonAirshipGroup.add(airshipConsoleGroup);

  // Helper pembangun Tuas Katup Pembakar Interaktif (`balloon-burner-lever`, dipakai di Lt. 2 & Lt. 3)
  const balloonLeverHandlePivots = [];
  const balloonLeverLabelSprites = [];
  const buildBurnerValveLever = ({
    id,
    position,
    rotationY = 0,
    isInterior = true,
    phase = 1.3,
  }) => {
    const leverGroup = new THREE.Group();
    leverGroup.position.copy(position);
    leverGroup.rotation.y = rotationY;

    const quadrantBase = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(0.32, 0.28, 0.36)),
      balloonSteelMat
    );
    quadrantBase.position.y = 0.14;
    leverGroup.add(quadrantBase);

    const statusGem = new THREE.Mesh(
      trackBalloonDisp(new THREE.OctahedronGeometry(0.09, 0)),
      balloonLeverStatusMat
    );
    statusGem.position.set(0, 0.32, -0.14);
    leverGroup.add(statusGem);

    const handlePivot = new THREE.Group();
    handlePivot.position.set(0, 0.24, 0);
    handlePivot.rotation.x = 0.28; // Posisi awal: Api Stabil

    const handleShaft = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.028, 0.032, 0.54, 8)),
      balloonBrassMat
    );
    handleShaft.position.y = 0.27;
    handlePivot.add(handleShaft);

    const handleGrip = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8)),
      balloonFinRedMat
    );
    handleGrip.rotation.z = Math.PI / 2;
    handleGrip.position.y = 0.54;
    handlePivot.add(handleGrip);

    leverGroup.add(handlePivot);
    balloonLeverHandlePivots.push(handlePivot);

    // Hitbox luas DoubleSide ramah layar sentuh HP & klik PC
    const leverHitbox = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(1.18, 1.35, 1.18)),
      invisibleDoubleHitboxMat
    );
    leverHitbox.position.y = 0.62;
    leverGroup.add(leverHitbox);

    const leverLabel = createFloatingLabel('🔥 Tuas Api: Stabil (Klik)', '#fbbf24');
    leverLabel.position.set(0, 1.24, 0);
    leverLabel.scale.set(2.75, 0.56, 1);
    leverLabel.userData.baseY = 1.24;
    leverLabel.userData.phase = phase;
    leverGroup.add(leverLabel);
    floatingSprites.push(leverLabel);
    balloonLeverLabelSprites.push(leverLabel);

    const registered = registerInteractiveGroup(leverGroup, {
      id,
      type: 'balloon-burner-lever',
      label: '🔥 Tuas Katup Pembakar Balon (Klik: Stabil ↔ Dorong Penuh)',
      highlightColor: 0xf97316,
      isInterior,
    });
    registered.userData.labelSprite = leverLabel;
    balloonAirshipGroup.add(registered);
    interactiveObjects.push(registered);
    return registered;
  };

  // Tuas Katup Pembakar #1 di Konsol Kendali Lantai 2 (kanan roda kemudi)
  const balloonBurnerLeverLt2 = buildBurnerValveLever({
    id: 'balloon-burner-lever-lt2',
    position: new THREE.Vector3(1.06, 5.18, -0.94),
    rotationY: 0,
    isInterior: true,
    phase: 1.3,
  });

  // Tangga Naik ke Dek Atas Pembakar 360° (`naik-atap-rumah`) di sudut depan-kanan Lt. 2 (3.65, 4.20, -1.75)
  const balloonNaikDeckGroup = new THREE.Group();
  balloonNaikDeckGroup.position.set(3.65, 4.2, -1.75);

  const bLadderBase = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.82, 0.92, 0.12, 10)),
    balloonDarkWoodMat
  );
  bLadderBase.position.y = 0.06;
  balloonNaikDeckGroup.add(bLadderBase);

  const bRungGeo = trackBalloonDisp(new THREE.BoxGeometry(0.98, 0.08, 0.18));
  for (let r = 0; r < 7; r += 1) {
    const rung = new THREE.Mesh(bRungGeo, balloonWoodMat);
    rung.position.set(0, 0.42 + r * 0.42, -0.35 + r * 0.09);
    balloonNaikDeckGroup.add(rung);
  }
  [-0.52, 0.52].forEach((rx) => {
    const rail = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.045, 0.045, 3.28, 8)),
      balloonBrassMat
    );
    rail.position.set(rx, 1.66, -0.08);
    rail.rotation.x = 0.2;
    balloonNaikDeckGroup.add(rail);
  });
  const bTopHatchRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(0.76, 0.09, 6, 12)),
    balloonBrassMat
  );
  bTopHatchRing.rotation.x = Math.PI / 2;
  bTopHatchRing.position.set(0, 3.52, 0.12);
  balloonNaikDeckGroup.add(bTopHatchRing);

  const bHatchBeam = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.52, 0.82, 3.3, 10, 1, true)),
    trackBalloonDisp(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.11,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  bHatchBeam.position.set(0, 1.82, 0.08);
  balloonNaikDeckGroup.add(bHatchBeam);

  const bNaikHitbox = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(2.05, 3.35, 1.95)),
    invisibleDoubleHitboxMat
  );
  bNaikHitbox.position.set(0, 1.72, 0.05);
  balloonNaikDeckGroup.add(bNaikHitbox);

  const bNaikLabel = createFloatingLabel('🔥 Naik ke Dek Atas 360° (Lt. 3)', '#fbbf24');
  bNaikLabel.position.set(0, 2.94, -0.45);
  bNaikLabel.scale.set(3.25, 0.66, 1);
  bNaikLabel.userData.baseY = 2.94;
  bNaikLabel.userData.phase = 2.1;
  balloonNaikDeckGroup.add(bNaikLabel);
  floatingSprites.push(bNaikLabel);

  const balloonNaikDeckPortal = registerInteractiveGroup(balloonNaikDeckGroup, {
    id: 'naik-atap-rumah',
    type: 'vertical',
    label: '🎈 Naik ke Dek Pembakar & Observasi Balon 360° (Lantai 3)',
    highlightColor: 0xfbbf24,
    isInterior: true,
  });
  balloonNaikDeckPortal.userData.labelSprite = bNaikLabel;
  balloonAirshipGroup.add(balloonNaikDeckPortal);
  interactiveObjects.push(balloonNaikDeckPortal);

  // Portal Jelajah Lantai 2 (`portal-lt2-jelajah` — 0 Read Firestore baru) di pusat utara Lt. 2 (0, 4.20, -8.58)
  const balloonExploreGroup = new THREE.Group();
  balloonExploreGroup.position.set(0, 4.2, -8.58);
  const bExplorePedestal = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(1.22, 1.38, 0.16, 10)),
    balloonDarkWoodMat
  );
  bExplorePedestal.position.y = 0.08;
  balloonExploreGroup.add(bExplorePedestal);
  const bExploreOuterRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(1.06, 0.085, 8, 24)),
    balloonBrassMat
  );
  bExploreOuterRing.position.y = 1.46;
  balloonExploreGroup.add(bExploreOuterRing);
  const bExploreInnerRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(0.78, 0.045, 8, 24)),
    lt2PortalCyanMat
  );
  bExploreInnerRing.position.y = 1.46;
  balloonExploreGroup.add(bExploreInnerRing);
  const bExploreDisc = new THREE.Mesh(
    trackBalloonDisp(new THREE.CircleGeometry(0.95, 24)),
    lt2PortalDiscMat
  );
  bExploreDisc.position.y = 1.46;
  balloonExploreGroup.add(bExploreDisc);
  const bExploreCore = new THREE.Mesh(
    trackBalloonDisp(new THREE.OctahedronGeometry(0.24, 0)),
    balloonBrassMat
  );
  bExploreCore.position.y = 1.46;
  balloonExploreGroup.add(bExploreCore);
  const bExploreHitbox = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(2.55, 2.85, 0.98)),
    invisibleDoubleHitboxMat
  );
  bExploreHitbox.position.set(0, 1.44, 0.08);
  balloonExploreGroup.add(bExploreHitbox);
  const bExploreLabel = createFloatingLabel('🌀 Portal Jelajah Acak / Publik', '#38bdf8');
  bExploreLabel.position.set(0, 3.02, 0.14);
  bExploreLabel.scale.set(3.25, 0.66, 1);
  bExploreLabel.userData.baseY = 3.02;
  bExploreLabel.userData.phase = 3.2;
  balloonExploreGroup.add(bExploreLabel);
  floatingSprites.push(bExploreLabel);

  const balloonExplorePortal = registerInteractiveGroup(balloonExploreGroup, {
    id: 'portal-lt2-jelajah',
    type: 'lt2-explore-portal',
    label: '🌀 Portal Jelajah Lantai 2 — Lompat Acak / Rumah Publik (0 Biaya DB)',
    highlightColor: 0x38bdf8,
    isInterior: true,
  });
  balloonExplorePortal.userData.labelSprite = bExploreLabel;
  balloonExplorePortal.userData.innerRing = bExploreInnerRing;
  balloonExplorePortal.userData.coreMesh = bExploreCore;
  balloonAirshipGroup.add(balloonExplorePortal);
  interactiveObjects.push(balloonExplorePortal);

  // -------------------------------------------------------------------------
  // 3) LANTAI 3 — DEK ATAS TERBUKA 360° BERPAGAR & TUNGKU PEMBAKAR API TENGAH (`y = 8.30`)
  // -------------------------------------------------------------------------
  const balloonLt3Y = 8.3;
  const balloonLt3Deck = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(12.6, 0.16, 10.1)),
    balloonDeckMat
  );
  balloonLt3Deck.position.set(0, balloonLt3Y - 0.08, -4.75);
  balloonLt3Deck.userData.walkable = true;
  balloonAirshipGroup.add(balloonLt3Deck);
  walkableObjects.push(balloonLt3Deck);
  obstacleObjects.push(balloonLt3Deck);

  // 4 Strip bingkai kayu-kuningan tepi Dek Atas non-tumpang-tindih (top y = 8.330 -> +30 mm bersih di atas 8.300!)
  [
    { x: 0, z: -9.45, w: 12.0, d: 0.24 },
    { x: 0, z: -0.05, w: 12.0, d: 0.24 },
    { x: -5.88, z: -4.75, w: 0.24, d: 9.12 },
    { x: 5.88, z: -4.75, w: 0.24, d: 9.12 },
  ].forEach(({ x, z, w, d }) => {
    const border = new THREE.Mesh(
      trackBalloonDisp(new THREE.BoxGeometry(w, 0.036, d)),
      balloonRunnerMat
    );
    border.position.set(x, balloonLt3Y + 0.012, z);
    border.userData.walkable = true;
    balloonAirshipGroup.add(border);
    walkableObjects.push(border);
  });

  // Pagar Pengaman Keliling Tinggi 360° (height = 1.12m) di seluruh tepi Dek Atas Lantai 3
  addRectangularRooftopRailing(balloonAirshipGroup, {
    minX: -6.16,
    maxX: 6.16,
    minZ: -9.66,
    maxZ: 0.16,
    baseY: balloonLt3Y,
    height: 1.12,
    postMat: balloonDarkWoodMat,
    railMat: balloonBrassMat,
    glassMat: balloonPanoramicGlassMat,
  });

  // 4 Tiang Lentera Sudut Dek Atas 360°
  [
    [-6.16, 0.16],
    [6.16, 0.16],
    [-6.16, -9.66],
    [6.16, -9.66],
  ].forEach(([lx, lz]) => {
    const lPost = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.06, 0.08, 1.56, 8)),
      balloonBrassMat
    );
    lPost.position.set(lx, balloonLt3Y + 0.78, lz);
    balloonAirshipGroup.add(lPost);
    const lOrb = new THREE.Mesh(
      trackBalloonDisp(new THREE.OctahedronGeometry(0.18, 0)),
      balloonNavAmberMat
    );
    lOrb.position.set(lx, balloonLt3Y + 1.66, lz);
    balloonAirshipGroup.add(lOrb);
  });

  // MENARA TUNGKU PEMBAKAR API GANDA DI PUSAT DEK ATAS (0, 8.30, -4.75)
  const centralBurnerGroup = new THREE.Group();
  centralBurnerGroup.position.set(0, balloonLt3Y, -4.75);

  // Alas tahan api oktagonal (top +0.18 m di atas dek)
  const burnerHearth = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(1.56, 1.68, 0.18, 12)),
    balloonSteelMat
  );
  burnerHearth.position.y = 0.09;
  centralBurnerGroup.add(burnerHearth);

  const burnerHearthRim = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(1.58, 0.065, 8, 24)),
    balloonBrassMat
  );
  burnerHearthRim.rotation.x = Math.PI / 2;
  burnerHearthRim.position.y = 0.19;
  centralBurnerGroup.add(burnerHearthRim);

  // Kerangkeng / Pagar Pelindung Melingkar (radius 1.62m, selaras circle collider radius 1.95m!)
  [0.56, 1.08].forEach((ry) => {
    const cageRing = new THREE.Mesh(
      trackBalloonDisp(new THREE.TorusGeometry(1.62, 0.042, 6, 24)),
      balloonBrassMat
    );
    cageRing.rotation.x = Math.PI / 2;
    cageRing.position.y = ry;
    centralBurnerGroup.add(cageRing);
  });
  for (let cp = 0; cp < 8; cp += 1) {
    const ang = (cp / 8) * Math.PI * 2;
    const post = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.036, 0.042, 1.08, 6)),
      balloonSteelMat
    );
    post.position.set(Math.cos(ang) * 1.62, 0.54, Math.sin(ang) * 1.62);
    centralBurnerGroup.add(post);
  }

  // Pipa bahan bakar pusat & 4 kaki menara rangka pembakar ganda
  const mainFuelColumn = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.14, 0.18, 2.25, 10)),
    balloonCopperPipeMat
  );
  mainFuelColumn.position.y = 1.24;
  centralBurnerGroup.add(mainFuelColumn);

  const burnerPlatform = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(0.88, 0.96, 0.16, 12)),
    balloonSteelMat
  );
  burnerPlatform.position.y = 2.28;
  centralBurnerGroup.add(burnerPlatform);

  for (let leg = 0; leg < 4; leg += 1) {
    const a = (leg / 4) * Math.PI * 2 + Math.PI / 4;
    addBalloonStrutBetween(
      centralBurnerGroup,
      new THREE.Vector3(Math.cos(a) * 1.15, 0.16, Math.sin(a) * 1.15),
      new THREE.Vector3(Math.cos(a) * 0.72, 2.28, Math.sin(a) * 0.72),
      0.055,
      0.072,
      balloonSteelMat
    );
  }

  // Rakitan Pembakar Ganda (Double Burner Assembly): 2 koil pelindung panas + 2 nosel kuningan mengarah lurus ke atas!
  [-0.34, 0.34].forEach((nx) => {
    const coilOuter = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.28, 0.24, 0.44, 12, 1, true)),
      balloonSteelMat
    );
    coilOuter.position.set(nx, 2.52, 0);
    centralBurnerGroup.add(coilOuter);

    const coilRim = new THREE.Mesh(
      trackBalloonDisp(new THREE.TorusGeometry(0.28, 0.036, 6, 14)),
      balloonBrassMat
    );
    coilRim.rotation.x = Math.PI / 2;
    coilRim.position.set(nx, 2.74, 0);
    centralBurnerGroup.add(coilRim);

    const nozzle = new THREE.Mesh(
      trackBalloonDisp(new THREE.CylinderGeometry(0.12, 0.18, 0.22, 10)),
      balloonBrassMat
    );
    nozzle.position.set(nx, 2.46, 0);
    centralBurnerGroup.add(nozzle);
  });

  // Nyala Api Prosedural Berlapis (inti biru-putih + lidah api kuning-oranye + selubung pijar)
  const burnerFlameRoot = new THREE.Group();
  burnerFlameRoot.position.set(0, 2.66, 0);

  const flameCoreMat = trackBalloonDisp(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.94,
    })
  );
  const flameMidMat = trackBalloonDisp(
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.86,
    })
  );
  const flameOuterMat = trackBalloonDisp(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const flameCores = [];
  const flameTongues = [];
  [-0.34, 0.34].forEach((nx) => {
    const coreCone = new THREE.Mesh(trackBalloonDisp(new THREE.ConeGeometry(0.14, 0.95, 8)), flameCoreMat);
    coreCone.position.set(nx, 0.48, 0);
    burnerFlameRoot.add(coreCone);
    flameCores.push(coreCone);

    const midCone = new THREE.Mesh(trackBalloonDisp(new THREE.ConeGeometry(0.27, 1.85, 10)), flameMidMat);
    midCone.position.set(nx, 0.92, 0);
    burnerFlameRoot.add(midCone);
    flameTongues.push(midCone);
  });

  const mergedOuterPlume = new THREE.Mesh(
    trackBalloonDisp(new THREE.ConeGeometry(0.66, 3.05, 12, 1, true)),
    flameOuterMat
  );
  mergedOuterPlume.position.set(0, 1.52, 0);
  burnerFlameRoot.add(mergedOuterPlume);
  centralBurnerGroup.add(burnerFlameRoot);

  // Partikel Bara Hangat Naik ke Mulut Balon (THREE.Points pooled, 0 alokasi GC di loop update, patuh Smart Eco)
  const EMBER_COUNT = 28;
  const emberPositions = new Float32Array(EMBER_COUNT * 3);
  const emberSpeeds = new Float32Array(EMBER_COUNT);
  const emberPhases = new Float32Array(EMBER_COUNT);
  for (let ei = 0; ei < EMBER_COUNT; ei += 1) {
    const a = (ei / EMBER_COUNT) * Math.PI * 2;
    const rad = 0.14 + (ei % 5) * 0.11;
    emberPositions[ei * 3] = Math.cos(a) * rad;
    emberPositions[ei * 3 + 1] = 2.75 + (ei / EMBER_COUNT) * 5.2;
    emberPositions[ei * 3 + 2] = Math.sin(a) * rad;
    emberSpeeds[ei] = 1.65 + (ei % 4) * 0.45;
    emberPhases[ei] = ei * 0.95;
  }
  const balloonEmberGeo = trackBalloonDisp(new THREE.BufferGeometry());
  balloonEmberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const balloonEmberMat = trackBalloonDisp(
    new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  const balloonEmbers = new THREE.Points(balloonEmberGeo, balloonEmberMat);
  centralBurnerGroup.add(balloonEmbers);

  // Lampu pijar hangat dari tungku api menerangi Dek Atas & memantul ke mulut bawah balon
  const balloonBurnerLight = new THREE.PointLight(0xff9426, 2.2, 24);
  balloonBurnerLight.position.set(0, 4.3, 0);
  centralBurnerGroup.add(balloonBurnerLight);

  balloonAirshipGroup.add(centralBurnerGroup);

  // Pedestal Katup Pembakar #2 di sisi Selatan Tungku Tengah Lt. 3 (x = 0, y = 8.30, z = -3.02 -> tepat di depan pemain!)
  const lt3ValvePedestal = new THREE.Mesh(
    trackBalloonDisp(new THREE.BoxGeometry(0.46, 0.96, 0.42)),
    balloonSteelMat
  );
  lt3ValvePedestal.position.set(0, balloonLt3Y + 0.48, -3.02);
  balloonAirshipGroup.add(lt3ValvePedestal);

  const balloonBurnerLeverLt3 = buildBurnerValveLever({
    id: 'balloon-burner-lever-lt3',
    position: new THREE.Vector3(0, balloonLt3Y + 0.96, -3.02),
    rotationY: Math.PI,
    isInterior: false,
    phase: 2.7,
  });

  // Palka Turun Lt. 2 di Dek Atas 360° (`turun-atap-rumah` di x = 3.65, y = 8.30, z = -1.75)
  addRooftopHatchDownTo(balloonAirshipGroup, {
    position: new THREE.Vector3(3.65, balloonLt3Y, -1.75),
    frameMat: balloonDarkWoodMat,
    glowMat: balloonNavAmberMat,
    accentHex: 0xfbbf24,
    labelAccent: '#fbbf24',
    labelText: '⬇️ Turun ke Lt. 2',
    interactiveLabel: '⬇️ Turun ke Galeri & Ruang Kendali Balon (Lantai 2)',
    flush: true,
  });

  // -------------------------------------------------------------------------
  // 4) BALON UDARA RAKSASA BERMULUT TERBUKA & 8 KABEL SUSPENSI SILINDER (0 THREE.Line)
  // Pusat bola (0, 22.80, -4.75), skala Y = 1.15 -> puncak bola 31.08, ujung finial tepat y = 31.66!
  // Sinkron presisi dengan `roof-beacon` `baseY = 31.70` (+4 cm di atas puncak balon).
  // -------------------------------------------------------------------------
  const balloonAxisZ = -4.75;
  const balloonThroatY = 14.2;
  const balloonThroatRadius = 2.68;

  // Cincin pangkal beban mulut balon (y = 14.20 -> +4.25m lega di atas mata pemain Lt. 3!)
  const throatLoadRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(balloonThroatRadius, 0.16, 8, 24)),
    balloonBrassMat
  );
  throatLoadRing.rotation.x = Math.PI / 2;
  throatLoadRing.position.set(0, balloonThroatY, balloonAxisZ);
  balloonAirshipGroup.add(throatLoadRing);

  const throatInnerFrameRing = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(balloonThroatRadius - 0.22, 0.06, 6, 20)),
    balloonSteelMat
  );
  throatInnerFrameRing.rotation.x = Math.PI / 2;
  throatInnerFrameRing.position.set(0, balloonThroatY + 0.08, balloonAxisZ);
  balloonAirshipGroup.add(throatInnerFrameRing);

  // 8 Kabel Suspensi / Tiang Penyangga Beban Silinder (rigging struts, 0 THREE.Line!)
  // Mengikat kokoh dari sudut lambung gondola Lt. 1/2 (y = 4.22) -> naik melewati tepi pagar Dek Atas (y = 9.42) -> Cincin Pangkal Balon (y = 14.20)
  const riggingAnchors = [
    [-6.16, -0.05],
    [6.16, -0.05],
    [-6.16, -9.45],
    [6.16, -9.45],
    [-6.26, -4.75],
    [6.26, -4.75],
    [-2.45, -9.66],
    [2.45, -9.66],
  ];
  riggingAnchors.forEach(([ax, az]) => {
    const dx = ax;
    const dz = az - balloonAxisZ;
    const ang = Math.atan2(dz, dx);
    const pHull = new THREE.Vector3(ax, 4.22, az);
    const pDeckPost = new THREE.Vector3(ax, 9.42, az);
    const pThroat = new THREE.Vector3(
      Math.cos(ang) * balloonThroatRadius,
      balloonThroatY,
      balloonAxisZ + Math.sin(ang) * balloonThroatRadius
    );
    // Bagian bawah (gondola -> pagar dek atas)
    addBalloonStrutBetween(balloonAirshipGroup, pHull, pDeckPost, 0.068, 0.078, balloonBrassMat);
    // Bagian atas diagonal (tepi luar dek atas -> cincin pangkal mulut balon, 0 memotong area jalan Lt. 3!)
    addBalloonStrutBetween(balloonAirshipGroup, pDeckPost, pThroat, 0.056, 0.068, balloonBrassMat);
  });

  // Grup Kubah Balon Raksasa (bermulut terbuka sehingga cahaya api dari Lt. 3 tampak memanaskan rongga dalam balon!)
  const balloonEnvelopePivot = new THREE.Group();
  balloonEnvelopePivot.position.set(0, 22.8, balloonAxisZ);

  const giantBalloonTex = trackBalloonDisp(createBalloonStripeTexture());
  const giantEnvelopeMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      map: giantBalloonTex,
      roughness: 0.54,
      metalness: 0.06,
      side: THREE.FrontSide,
    })
  );
  // Lapisan dalam balon berpendar hangat oranye-emas (memantulkan panas api pembakar tengah!)
  const balloonInnerGlowMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xff7b1a,
      emissiveIntensity: 0.72,
      roughness: 0.65,
      side: THREE.BackSide,
    })
  );
  const balloonThroatSkirtMat = trackBalloonDisp(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf97316,
      emissiveIntensity: 0.42,
      roughness: 0.6,
      side: THREE.DoubleSide,
    })
  );

  // Kubah balon utama terbuka di bagian bawah (thetaLength = 0.76 * PI -> bibir bawah tepat di local y = -6.036, r = 4.928)
  const giantEnvelopeOuter = new THREE.Mesh(
    trackBalloonDisp(new THREE.SphereGeometry(7.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.76)),
    giantEnvelopeMat
  );
  giantEnvelopeOuter.scale.set(1.0, 1.15, 1.0);
  balloonEnvelopePivot.add(giantEnvelopeOuter);

  const giantEnvelopeInner = new THREE.Mesh(
    trackBalloonDisp(new THREE.SphereGeometry(7.04, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.76)),
    balloonInnerGlowMat
  );
  giantEnvelopeInner.scale.set(1.0, 1.15, 1.0);
  balloonEnvelopePivot.add(giantEnvelopeInner);

  // Sabuk cincin kuningan pemanis di ekuator balon
  const balloonEquatorBelt = new THREE.Mesh(
    trackBalloonDisp(new THREE.TorusGeometry(7.26, 0.14, 8, 28)),
    balloonBrassMat
  );
  balloonEquatorBelt.rotation.x = Math.PI / 2;
  balloonEnvelopePivot.add(balloonEquatorBelt);

  // Rok mulut bawah balon terbuka (throat skirt) menyambung mulus dari cincin beban (local y = -8.60) ke bibir kubah (local y = -6.02)
  const giantThroatSkirt = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(4.94, balloonThroatRadius, 2.58, 24, 1, true)),
    balloonThroatSkirtMat
  );
  giantThroatSkirt.position.y = -7.31;
  balloonEnvelopePivot.add(giantThroatSkirt);

  // Mahkota puncak & finial kuningan balon (top bola = 22.80 + 8.28 = 31.08; ujung finial tepat di world y = 31.66!)
  const balloonCrownCap = new THREE.Mesh(
    trackBalloonDisp(new THREE.CylinderGeometry(1.15, 1.52, 0.16, 16)),
    balloonBrassMat
  );
  balloonCrownCap.position.y = 8.32;
  balloonEnvelopePivot.add(balloonCrownCap);

  const balloonCrownFinial = new THREE.Mesh(
    trackBalloonDisp(new THREE.ConeGeometry(0.24, 0.46, 8)),
    balloonBrassMat
  );
  balloonCrownFinial.position.y = 8.63; // 22.80 + 8.63 + 0.23 = 31.66 tepat!
  balloonEnvelopePivot.add(balloonCrownFinial);

  balloonAirshipGroup.add(balloonEnvelopePivot);

  // State & kontrol sistem nyala api pembakar balon (`stabil` <-> `dorong`, 0 DB, 100% prosedural)
  let balloonBurnerFullBoost = false;

  function applyBalloonBurnerVisuals(isFullBoost) {
    balloonBurnerFullBoost = Boolean(isFullBoost);
    drawBalloonInstrumentPanel(balloonBurnerFullBoost);

    // Putar kedua tuas katup (Lt. 2 & Lt. 3) serempak
    const leverTilt = balloonBurnerFullBoost ? -0.46 : 0.28;
    for (const pivot of balloonLeverHandlePivots) {
      pivot.rotation.x = leverTilt;
    }

    // Perbarui warna indikator status tuas & bahan api
    balloonLeverStatusMat.color.setHex(balloonBurnerFullBoost ? 0xfca5a5 : 0xfef08a);
    balloonLeverStatusMat.emissive.setHex(balloonBurnerFullBoost ? 0xef4444 : 0xf59e0b);
    balloonLeverStatusMat.emissiveIntensity = balloonBurnerFullBoost ? 1.45 : 0.95;

    balloonConsoleScreenMat.emissive.setHex(balloonBurnerFullBoost ? 0xf97316 : 0xf59e0b);
    balloonConsoleScreenMat.emissiveIntensity = balloonBurnerFullBoost ? 0.56 : 0.34;

    balloonInnerGlowMat.emissiveIntensity = balloonBurnerFullBoost ? 1.35 : 0.72;
    balloonThroatSkirtMat.emissiveIntensity = balloonBurnerFullBoost ? 0.88 : 0.42;
    balloonBurnerLight.intensity = balloonBurnerFullBoost ? 4.0 : 2.2;
    balloonEmberMat.size = balloonBurnerFullBoost ? 0.29 : 0.21;

    // Skala dasar nyala api langsung berubah seketika (terlihat bahkan saat Smart Eco idle!)
    const flameYScale = balloonBurnerFullBoost ? 1.52 : 0.92;
    const flameXZScale = balloonBurnerFullBoost ? 1.28 : 0.94;
    burnerFlameRoot.scale.set(flameXZScale, flameYScale, flameXZScale);

    // Perbarui teks label kedua tuas (dispose tekstur lama agar 0 memory leak)
    const labelText = balloonBurnerFullBoost
      ? '🚀 Tuas Api: Dorong Penuh'
      : '🔥 Tuas Api: Stabil (Melayang)';
    const labelAccent = balloonBurnerFullBoost ? '#fb923c' : '#fbbf24';
    for (const sp of balloonLeverLabelSprites) {
      if (sp?.material) {
        const prevMap = sp.material.map;
        sp.material.map = createFloatingLabelTexture(labelText, labelAccent);
        sp.material.needsUpdate = true;
        prevMap?.dispose();
      }
    }
  }

  function getBalloonBurnerState() {
    return {
      mode: balloonBurnerFullBoost ? 'dorong' : 'stabil',
      isFullBoost: balloonBurnerFullBoost,
      tempC: balloonBurnerFullBoost ? 195 : 115,
      label: balloonBurnerFullBoost ? '🚀 Api Dorong Penuh (Naik)' : '🔥 Api Stabil (Melayang)',
    };
  }

  function toggleBalloonBurnerMode() {
    applyBalloonBurnerVisuals(!balloonBurnerFullBoost);
    return getBalloonBurnerState();
  }

  house.add(balloonAirshipGroup);

  // Plafon Lantai 2 & Atap solid utuh di atas Lantai 2 (y: 7.78..7.94, bebas tumpang tindih dengan lis eksterior)
  const loftCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.16, 9.7),
    new THREE.MeshLambertMaterial({ color: 0xdfd3be })
  );
  loftCeiling.position.set(0, 7.86, -4.75);
  house.add(loftCeiling);
  obstacleObjects.push(loftCeiling);

  const roofMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const roof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 3.2, 4), roofMat);
  roof.position.set(0, 9.44, -4.75);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.06, 1, 0.88);
  house.add(roof);
  obstacleObjects.push(roof);

  // Lampu gantung Lantai 2 / Loteng
  const loftLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.9,
    })
  );
  loftLamp.position.set(0, 7.46, -4.8);
  house.add(loftLamp);

  const loftLight = new THREE.PointLight(0xfff1d6, 1.05, 15);
  loftLight.position.set(0, 7.1, -4.8);
  house.add(loftLight);

  // 2 Pintu Kamar Lantai 2 (Kiri = Publik, Kanan = Privat; labelY = 2.92 agar utuh di bawah plafon)
  const lantai2PublikDoor = createInteractiveRoomDoor({
    roomId: 'lantai2-publik',
    baseLabel: ROOM_DEFINITIONS['lantai2-publik'].shortLabel,
    x: -5.68,
    y: 4.2,
    z: -4.8,
    rotationY: Math.PI / 2,
    frameColor: 0x7c4a2d,
    doorColor: 0x0f766e,
    labelY: 2.92,
    isInterior: true,
    registerInteractive: registerInteractiveGroup,
  });
  house.add(lantai2PublikDoor);
  interactiveObjects.push(lantai2PublikDoor);

  const lantai2PrivatDoor = createInteractiveRoomDoor({
    roomId: 'lantai2-privat',
    baseLabel: ROOM_DEFINITIONS['lantai2-privat'].shortLabel,
    x: 5.68,
    y: 4.2,
    z: -4.8,
    rotationY: -Math.PI / 2,
    frameColor: 0x7c4a2d,
    doorColor: 0x7c2d12,
    labelY: 2.92,
    isInterior: true,
    registerInteractive: registerInteractiveGroup,
  });
  house.add(lantai2PrivatDoor);
  interactiveObjects.push(lantai2PrivatDoor);

  // Helper pembangun Tabung Teleportasi Vertikal low-poly ringan (Fase v1.9b):
  // cincin alas berpendar, silinder cahaya vertikal semi-transparan, cincin pulsa bergerak,
  // simbol panah naik (⬆) / turun (⬇) familiar di pusat, & label `drawFittedSignText`.
  function buildVerticalTeleportTube({
    direction = 'up',
    position,
    id,
    labelText,
    interactiveLabel,
    primaryHex = 0x34d399,
    ringHex = 0xfbbf24,
    labelAccent = '#34d399',
    phase = 0.9,
  }) {
    const isUp = direction === 'up';
    const tubeGroup = new THREE.Group();
    tubeGroup.position.copy(position);

    // 1. Pedestal alas ramping & cincin alas berpendar
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.52,
      metalness: 0.42,
    });
    const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.86, 0.16, 16), baseMat);
    basePad.position.y = 0.08;
    tubeGroup.add(basePad);

    const ringMat = new THREE.MeshStandardMaterial({
      color: ringHex,
      emissive: ringHex,
      emissiveIntensity: 0.88,
      roughness: 0.2,
    });
    const bottomRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.06, 8, 24), ringMat);
    bottomRing.rotation.x = Math.PI / 2;
    bottomRing.position.y = 0.18;
    tubeGroup.add(bottomRing);

    const topRingMat = ringMat.clone();
    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.05, 8, 24), topRingMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = 2.54;
    tubeGroup.add(topRing);

    // 3 Tiang tipis penyangga visual tabung (tetap sangat terbuka dan lega dilihat)
    const strutMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.45,
      metalness: 0.45,
    });
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 2.36, 6), strutMat);
      strut.position.set(Math.cos(a) * 0.68, 1.36, Math.sin(a) * 0.68);
      tubeGroup.add(strut);
    }

    // 2. Silinder cahaya vertikal semi-transparan (hitbox sentuh nyaman HP/desktop, tidak menghalangi ruangan)
    const shellMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.17,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.15,
    });
    const outerTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 2.36, 16, 1, true),
      shellMat
    );
    outerTube.position.y = 1.36;
    tubeGroup.add(outerTube);

    const coreBeamMat = new THREE.MeshStandardMaterial({
      color: ringHex,
      emissive: primaryHex,
      emissiveIntensity: 0.62,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.15,
    });
    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 2.28, 12, 1, true),
      coreBeamMat
    );
    coreBeam.position.y = 1.36;
    tubeGroup.add(coreBeam);

    // Cincin pulsa energi tipis yang bergerak vertikal di dalam tabung
    const pulseRingMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 0.92,
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
    });
    const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.028, 6, 20), pulseRingMat);
    pulseRing.rotation.x = Math.PI / 2;
    pulseRing.position.y = 1.35;
    tubeGroup.add(pulseRing);

    // 3. Simbol Panah Naik (⬆) / Turun (⬇) familiar di pusat tabung
    const arrowPivot = new THREE.Group();
    arrowPivot.position.y = 1.34;

    const arrowMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      emissive: primaryHex,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 6), arrowMat);
    const arrowStemMat = new THREE.MeshStandardMaterial({
      color: ringHex,
      emissive: primaryHex,
      emissiveIntensity: 0.78,
      roughness: 0.22,
    });
    const arrowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.44, 6), arrowStemMat);

    if (isUp) {
      arrowCone.position.y = 0.24;
      arrowStem.position.y = -0.22;
    } else {
      arrowCone.rotation.x = Math.PI;
      arrowCone.position.y = -0.24;
      arrowStem.position.y = 0.22;
    }
    arrowPivot.add(arrowCone);
    arrowPivot.add(arrowStem);
    tubeGroup.add(arrowPivot);

    // 4. Label melayang `drawFittedSignText`
    const labelSprite = createFloatingLabel(labelText, labelAccent);
    labelSprite.position.set(0, 2.94, 0);
    labelSprite.userData.baseY = 2.94;
    labelSprite.userData.phase = phase;
    tubeGroup.add(labelSprite);
    floatingSprites.push(labelSprite);

    const portal = registerInteractiveGroup(tubeGroup, {
      id,
      type: 'vertical',
      label: interactiveLabel,
      highlightColor: primaryHex,
      isInterior: true,
    });
    portal.userData.direction = direction;
    portal.userData.arrowPivot = arrowPivot;
    portal.userData.pulseRing = pulseRing;
    portal.userData.labelSprite = labelSprite;
    portal.userData.tubeMaterials = {
      ringMats: [ringMat, topRingMat, arrowStemMat],
      primaryMats: [shellMat, coreBeamMat, pulseRingMat, arrowMat],
    };
    return portal;
  }

  // Tabung Teleportasi Vertikal Naik (Lantai 1 -> Lantai 2) di sisi kiri depan ruang utama
  const naikLantai2Portal = buildVerticalTeleportTube({
    direction: 'up',
    position: new THREE.Vector3(-4.2, 0.05, -2.2),
    id: 'naik-lantai2',
    labelText: '⬆️ Teleport Lantai 2',
    interactiveLabel: '⬆️ Tabung Teleportasi ke Lantai 2 (Loteng)',
    primaryHex: 0x34d399,
    ringHex: 0xfbbf24,
    labelAccent: '#34d399',
    phase: 0.9,
  });
  house.add(naikLantai2Portal);
  interactiveObjects.push(naikLantai2Portal);

  // Tabung Teleportasi Vertikal Turun (Lantai 2 -> Lantai 1) di ruang loteng depan tengah
  const turunLantai1Portal = buildVerticalTeleportTube({
    direction: 'down',
    position: new THREE.Vector3(0, 4.2, -1.4),
    id: 'turun-lantai1',
    labelText: '⬇️ Teleport Lantai 1',
    interactiveLabel: '⬇️ Tabung Teleportasi ke Lantai 1',
    primaryHex: 0x34d399,
    ringHex: 0xfbbf24,
    labelAccent: '#34d399',
    phase: 2.4,
  });
  house.add(turunLantai1Portal);
  interactiveObjects.push(turunLantai1Portal);

  // Papan Identitas Rumah (Emblem Emoji besar + Nama/Topik Rumah) di atas pintu depan
  const initialIdentityTex = createHouseIdentityTexture('Rumah Memori 3D', '🏡');
  const emblemSignMat = new THREE.MeshStandardMaterial({
    map: initialIdentityTex,
    roughness: 0.38,
    emissive: 0x1e293b,
    emissiveIntensity: 0.25,
  });
  const signEdgeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const houseSignBoard = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.44, 0.14), [
    signEdgeMat,
    signEdgeMat,
    signEdgeMat,
    signEdgeMat,
    emblemSignMat,
    signEdgeMat,
  ]);
  houseSignBoard.position.set(0, 3.88, 0.26);
  house.add(houseSignBoard);
  obstacleObjects.push(houseSignBoard);

  // Lampu gantung ruang tamu (tanpa shadow map agar tetap super ringan)
  const ceilingLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.9,
    })
  );
  ceilingLamp.position.set(0, 3.65, -4.6);
  house.add(ceilingLamp);

  const interiorLight = new THREE.PointLight(0xfff1d6, 1.1, 16);
  interiorLight.position.set(0, 3.3, -4.6);
  house.add(interiorLight);

  // Sepasang lampu teras hangat (kiri & kanan pintu depan) yang menyala otomatis saat Sore/Malam
  const porchFixtureMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const porchBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  [-2.18, 2.18].forEach((lx) => {
    const sconceMount = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.14), porchFixtureMat);
    sconceMount.position.set(lx, 2.66, 0.22);
    house.add(sconceMount);

    const sconceBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), porchBulbMat);
    sconceBulb.position.set(lx, 2.62, 0.34);
    house.add(sconceBulb);
  });

  const porchLight = new THREE.PointLight(0xffd28a, 0, 15);
  porchLight.position.set(0, 2.95, 1.45);
  house.add(porchLight);

  return {
    house,
    wallMat,
    roofMat,
    baseRoof: roof,
    houseFloor,
    porchFloor,
    floor2Deck,
    rug,
    floor2Rug,
    standardHouseWindowsGroup,
    houseSignBoard,
    floor2FrontSolidWall,
    floor2FrontWindowGroup,
    standardFloor2GalleryGroup,
    naikAtapPortal,
    lt2ExplorePortal,
    rooftopDownPortals,
    rooftopWarmStripMat,
    lt2CoveLightMat,
    lt2PortalCyanMat,
    shipSuperstructureGroup,
    shipRadarSpinner,
    shipUpperFlag,
    shipPortRedLanternMat,
    shipStarboardGreenLanternMat,
    shipMastBeaconMat,
    shipConsoleGlowMat,
    underwaterHabitatGroup,
    aquaNaikDomePortal,
    aquaExplorePortal,
    aquaSonarBeaconMat,
    aquaAirlockBubbleGeo,
    airlockBubbleSpeeds,
    aquaStatusGreenMat,
    aquaGalleyExtPortal,
    aquaGalleyIntPortal,
    aquaEscapePodExtPortal,
    aquaEscapePodIntPortal,
    spaceStationGroup,
    spaceOrbitalExteriorGroup,
    spaceNaikCupolaPortal,
    spaceExplorePortal,
    spaceSolarWingPivots,
    spaceDishPivot,
    spaceNavRedMat,
    spaceNavGreenMat,
    spaceNavAmberMat,
    spaceGalleyExtPortal,
    spaceGalleyIntPortal,
    spaceShuttleExtPortal,
    spaceShuttleIntPortal,
    balloonAirshipGroup,
    balloonNaikDeckPortal,
    balloonExplorePortal,
    balloonBurnerLeverLt2,
    balloonBurnerLeverLt3,
    balloonRudderWheelPivot,
    burnerFlameRoot,
    flameCores,
    flameTongues,
    mergedOuterPlume,
    balloonEmberGeo,
    emberSpeeds,
    emberPhases,
    balloonBurnerLight,
    balloonInnerGlowMat,
    balloonThroatSkirtMat,
    balloonEnvelopePivot,
    balloonGlassGlowMat,
    balloonNavRedMat,
    balloonNavGreenMat,
    balloonNavAmberMat,
    getBalloonBurnerState,
    toggleBalloonBurnerMode,
    emblemSignMat,
    glassMat,
    studioGlassMat,
    modPanGlassMat,
    pendopoLanternGlowMat,
    castleTorchGlowMat,
    sawahLanternGlowMat,
    cabinGlassGlowMat,
    techAccentGlowMat,
    techPortholeGlowMat,
    oasisDomeGlowMat,
    oasisAirlockGlowMat,
    porchBulbMat,
    porchLight,
    interiorLight,
    standardHomeSharedGroup,
    houseModelGroups: {
      'tropis-modern': tropisModernGroup,
      'pendopo-nusantara': pendopoNusantaraGroup,
      'studio-bengkel': studioBengkelGroup,
      'sawah-kebun': sawahKebunGroup,
      'kota-teknologi': kotaTeknologiGroup,
      'kabin-pegunungan': kabinPegununganGroup,
      'oasis-gurun': oasisGurunGroup,
    },
    muralPanelGroup,
    muralMat,
    seamlessLowerWallMaterials,
    kitchenDoorStyles: {
      'tropis-modern': kitchenDoorTropis,
      'pendopo-nusantara': kitchenDoorPendopo,
      'studio-bengkel': kitchenDoorCastle,
      'sawah-kebun': kitchenDoorSawah,
      'kota-teknologi': kitchenDoorTech,
      'kabin-pegunungan': kitchenDoorCabin,
      'oasis-gurun': kitchenDoorOasis,
      default: kitchenDoorDefault,
    },
    kitchenDoorPortal,
    kitchenInnerDoorPortal,
    houseDisposables,
    floor2RoomDoors: {
      'lantai2-publik': lantai2PublikDoor,
      'lantai2-privat': lantai2PrivatDoor,
    },
    frontDoorThemeOverlays,
    extSpaceLedMat,
    naikLantai2Portal,
    turunLantai1Portal,
  };
}

/**
 * Mengecek apakah warna langit bernuansa gelap/malam berdasarkan luminansi linear.
 */
function isNightSkyColor(hex) {
  const c = new THREE.Color(hex || '#93c5fd');
  const luminance = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return luminance < 0.18;
}

/**
 * Membuat tekstur gradasi prosedural untuk Sky Dome (Zero-Upload).
 * Bagian atas kanvas (y=0) adalah zenit, tengah (y=50%) adalah garis horizon.
 */
function createSkyDomeTexture(skyHex = '#93c5fd', fogHex = '#bfdbfe', isNight = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const skyColor = new THREE.Color(skyHex);
  const horizonColor = new THREE.Color(fogHex || skyHex);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);

  if (isNight) {
    const zenith = skyColor.clone().multiplyScalar(0.32);
    const midSky = skyColor.clone().multiplyScalar(0.75);
    const mistHorizon = horizonColor.clone().lerp(new THREE.Color('#334155'), 0.25);

    grad.addColorStop(0.0, `#${zenith.getHexString()}`);
    grad.addColorStop(0.32, `#${midSky.getHexString()}`);
    grad.addColorStop(0.49, `#${mistHorizon.getHexString()}`);
    grad.addColorStop(0.56, `#${horizonColor.getHexString()}`);
    grad.addColorStop(1.0, `#${horizonColor.getHexString()}`);
  } else {
    const zenith = skyColor.clone().lerp(new THREE.Color('#1d4ed8'), 0.18);
    const warmHorizon = horizonColor.clone().lerp(new THREE.Color('#fef3c7'), 0.38);

    grad.addColorStop(0.0, `#${zenith.getHexString()}`);
    grad.addColorStop(0.34, `#${skyColor.getHexString()}`);
    grad.addColorStop(0.485, `#${warmHorizon.getHexString()}`);
    grad.addColorStop(0.54, `#${horizonColor.getHexString()}`);
    grad.addColorStop(1.0, `#${horizonColor.getHexString()}`);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat pendaran cahaya hangat lembut di garis horizon untuk tema siang / senja.
 */
function createHorizonGlowSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 251, 235, 0.92)');
  grad.addColorStop(0.32, 'rgba(253, 230, 138, 0.45)');
  grad.addColorStop(0.68, 'rgba(253, 186, 116, 0.14)');
  grad.addColorStop(1.0, 'rgba(253, 186, 116, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });

  const sprite = new THREE.Sprite(material);
  sprite.position.set(...HORIZON_GLOW_POSITIONS.siang);
  sprite.scale.set(58, 30, 1);
  return sprite;
}

/**
 * Object pool jejak langkah / panah arah bercahaya memudar (Tap-to-Go)
 * agar tidak membuat geometri baru tiap klik dan tetap hemat memori HP.
 */
function createStepTrailPool(scene, poolSize = 12) {
  // Bentuk panah chevron ramping mengarah ke +Z lokal
  const chevron = new THREE.Shape();
  chevron.moveTo(0, 0.22);
  chevron.lineTo(0.2, -0.1);
  chevron.lineTo(0.11, -0.16);
  chevron.lineTo(0, 0.04);
  chevron.lineTo(-0.11, -0.16);
  chevron.lineTo(-0.2, -0.1);
  chevron.closePath();

  const sharedGeometry = new THREE.ShapeGeometry(chevron);
  sharedGeometry.rotateX(Math.PI / 2); // Letakkan datar di permukaan lantai (ujung ke +Z)

  const items = [];
  for (let i = 0; i < poolSize; i += 1) {
    const material = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedGeometry, material);
    mesh.visible = false;
    mesh.position.y = 0.085;
    scene.add(mesh);
    items.push({
      mesh,
      material,
      active: false,
      delay: 0,
      age: 0,
      duration: 1.25,
    });
  }

  function clear() {
    for (const item of items) {
      item.active = false;
      item.mesh.visible = false;
      item.material.opacity = 0;
    }
  }

  function spawn(fromPos, toPos, floorY = 0) {
    clear();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.9) return;

    const startOffset = Math.min(0.85, dist * 0.25);
    const endOffset = Math.min(0.65, dist * 0.2);
    const usableDist = Math.max(0.4, dist - startOffset - endOffset);
    const count = Math.min(poolSize, Math.max(2, Math.floor(usableDist / 1.05) + 1));
    const headingYaw = Math.atan2(dx, dz);

    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const stepDist = startOffset + t * usableDist;
      const px = fromPos.x + (dx / dist) * stepDist;
      const pz = fromPos.z + (dz / dist) * stepDist;

      const item = items[i];
      item.mesh.position.set(px, floorY + 0.085, pz);
      item.mesh.rotation.y = headingYaw;
      item.mesh.scale.setScalar(0.95);
      item.mesh.visible = false;
      item.material.opacity = 0;
      item.active = true;
      item.delay = i * 0.065;
      item.age = 0;
      item.duration = 3.8;
    }
  }

  function update(delta) {
    const dt = Math.min(delta, 0.1);
    for (const item of items) {
      if (!item.active) continue;

      if (item.delay > 0) {
        item.delay -= dt;
        continue;
      }

      item.age += dt;
      if (item.age >= item.duration) {
        item.active = false;
        item.mesh.visible = false;
        item.material.opacity = 0;
        continue;
      }

      item.mesh.visible = true;
      const progress = item.age / item.duration;
      // Muncul halus (0..8%), bertahan terang (8..32%), lalu memudar perlahan hingga 3.8 detik
      let opacity;
      if (progress < 0.08) {
        opacity = (progress / 0.08) * 0.88;
      } else if (progress < 0.32) {
        opacity = 0.88;
      } else {
        opacity = (1 - (progress - 0.32) / 0.68) * 0.88;
      }
      item.material.opacity = Math.max(0, opacity);
      const scale = 0.9 + progress * 0.2;
      item.mesh.scale.set(scale, 1, scale);
    }
  }

  function dispose() {
    sharedGeometry.dispose();
    for (const item of items) {
      item.material.dispose();
    }
  }

  return { spawn, update, clear, dispose };
}

/**
 * Membuat Pion 3D low-poly semi-transparan yang selalu menandai titik berdiri
 * pengguna (sangat jelas saat Zoom Out maupun di Mode Atas / Bird's-Eye View).
 */
function createPlayerPion() {
  const group = new THREE.Group();

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.4, 24), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.09;
  group.add(baseRing);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
    roughness: 0.25,
    depthWrite: false,
  });
  const pedestal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 6), bodyMat);
  pedestal.position.y = 0.44;
  group.add(pedestal);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.68,
    roughness: 0.2,
    depthWrite: false,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
  crystal.position.y = 0.98;
  group.add(crystal);

  group.position.set(WORLD_CONFIG.startPosition.x, 0, WORLD_CONFIG.startPosition.z);
  group.userData = {
    baseRing,
    pedestal,
    crystal,
    ringMat,
    bodyMat,
    crystalMat,
    isDroneHighlight: false,
  };

  return group;
}

/**
 * Membuat label tipis khusus benda langit (CanvasTexture, fog: false).
 */
function createSkyLabelTexture(text, accentColor = '#fde68a') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const x = 16;
  const y = 16;
  const w = canvas.width - 32;
  const h = canvas.height - 32;
  const r = 30;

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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: Math.floor(canvas.width * 0.8),
    maxHeight: 68,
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

function createSkyLabelSprite(text, accentColor) {
  const mat = new THREE.SpriteMaterial({
    map: createSkyLabelTexture(text, accentColor),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(10.5, 2.3, 1);
  return sprite;
}

/**
 * Membangun 2 Portal Benda Langit "Next House":
 * 1. `bulan-portal`  (Bulan bercahaya lembut di sisi kiri atas langit, di belakang lingkar skyline gedung)
 * 2. `planet-portal` (Planet kerdil bercincin di sisi kanan atas langit, sejajar kedalaman langit jauh)
 */
function buildCelestialPortals() {
  // 1. Bulan Portal (Kiri Atas — didorong jauh ke radius ~86.5m di belakang skyline gedung kota-teknologi,
  //    lalu diskalakan proporsional 1.75x + hitbox nyaman agar ukuran visual & klik tetap ideal)
  const bulanGroup = new THREE.Group();
  bulanGroup.position.set(-48, 43, -72);
  bulanGroup.scale.setScalar(1.75);

  const moonSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.1, 2),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde68a,
      emissiveIntensity: 0.65,
      roughness: 0.5,
      fog: false,
    })
  );
  bulanGroup.add(moonSphere);

  // Kawah halus dekoratif pada bulan
  const craterMat = new THREE.MeshStandardMaterial({
    color: 0xe2d8a8,
    emissive: 0xd97706,
    emissiveIntensity: 0.15,
    roughness: 0.8,
    fog: false,
  });
  [
    [1.1, 0.9, 2.55, 0.65],
    [-1.2, -0.6, 2.5, 0.5],
    [0.2, -1.5, 2.45, 0.42],
  ].forEach(([cx, cy, cz, cr]) => {
    const crater = new THREE.Mesh(new THREE.SphereGeometry(cr, 8, 6), craterMat.clone());
    crater.position.set(cx, cy, cz);
    crater.scale.set(1, 1, 0.35);
    moonSphere.add(crater);
  });

  // Hitbox sentuh tak terlihat sedikit lebih lega agar mudah diklik/tap dari jauh
  const bulanHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  bulanGroup.add(bulanHitbox);

  const bulanLabel = createSkyLabelSprite('🌙 Portal Bulan', '#fde68a');
  bulanLabel.position.set(0, -4.9, 0);
  bulanGroup.add(bulanLabel);

  const bulanPortal = registerInteractiveGroup(bulanGroup, {
    id: 'bulan-portal',
    type: 'langit',
    label: '🌙 Portal Bulan',
    highlightColor: 0xfbbf24,
    isInterior: false,
  });
  bulanPortal.userData.spinTarget = moonSphere;
  bulanPortal.userData.labelSprite = bulanLabel;
  bulanPortal.userData.labelAccent = '#fde68a';
  bulanPortal.userData.defaultLabel = '🌙 Portal Bulan';

  // 2. Planet Kerdil Bercincin (Kanan Atas — kedalaman langit serasi di radius ~89m di belakang skyline)
  const planetGroup = new THREE.Group();
  planetGroup.position.set(50, 44, -74);
  planetGroup.scale.setScalar(1.75);

  const planetPivot = new THREE.Group();
  const planetBody = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.45, 2),
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.5,
      roughness: 0.4,
      fog: false,
    })
  );
  planetPivot.add(planetBody);

  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 5.05, 30),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
      roughness: 0.35,
      fog: false,
    })
  );
  planetRing.rotation.x = 1.24;
  planetRing.rotation.y = -0.25;
  planetPivot.add(planetRing);
  planetGroup.add(planetPivot);

  const planetHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  planetGroup.add(planetHitbox);

  const planetLabel = createSkyLabelSprite('🪐 Portal Planet', '#c4b5fd');
  planetLabel.position.set(0, -4.9, 0);
  planetGroup.add(planetLabel);

  const planetPortal = registerInteractiveGroup(planetGroup, {
    id: 'planet-portal',
    type: 'langit',
    label: '🪐 Portal Planet',
    highlightColor: 0xa855f7,
    isInterior: false,
  });
  planetPortal.userData.spinTarget = planetPivot;
  planetPortal.userData.labelSprite = planetLabel;
  planetPortal.userData.labelAccent = '#c4b5fd';
  planetPortal.userData.defaultLabel = '🪐 Portal Planet';

  return { bulanPortal, planetPortal };
}

/**
 * Dekorasi horizon ringan untuk tema `standar` agar tepi dunia tidak terlihat kosong/void:
 * - Teluk laut tenang & garis pantai pasir di sisi timur (tempat Perahu Laut berlabuh)
 * - Gugusan bukit low-poly lembut di kejauhan utara & barat
 * - Beberapa gumpalan awan tinggi di langit
 */
function buildStandardHorizonScenery() {
  const group = new THREE.Group();

  // Garis pantai pasir tipis di sisi timur (x = 18.2..24.2, rapi di luar jalur lingkar pagar timur)
  const shore = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 185),
    new THREE.MeshLambertMaterial({ color: 0xe6d29c })
  );
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(21.2, -0.028, -4);
  group.add(shore);

  // Perairan laut tenang di sisi timur (x > 21.5)
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.35,
    metalness: 0.08,
  });
  const eastSea = new THREE.Mesh(new THREE.PlaneGeometry(130, 210), seaMat);
  eastSea.rotation.x = -Math.PI / 2;
  eastSea.position.set(86.5, -0.024, -4);
  group.add(eastSea);

  // Siluet perbukitan low-poly lembut di horizon utara-barat & barat (v2.8.1: bebas koridor jalan z=12.6 & bebas koridor Utara -Z ±22°)
  const hillMatA = new THREE.MeshLambertMaterial({ color: 0x3f7d4c });
  const hillMatB = new THREE.MeshLambertMaterial({ color: 0x4b8a57 });
  const hillConfigs = [
    [-48, -52, 17, 11, hillMatA],
    [-28, -60, 19, 12, hillMatB],
    [26, -62, 18, 10.5, hillMatA],
    [-58, -22, 18, 10, hillMatB],
    [-60, 36, 16, 8.5, hillMatA],
    [-44, 52, 20, 9.5, hillMatB],
  ];
  hillConfigs.forEach(([hx, hz, rad, height, mat]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 7), mat);
    hill.position.set(hx, height * 0.45 - 0.1, hz);
    hill.scale.set(1.35, 1, 1.0);
    group.add(hill);
  });

  // 4 awan low-poly lama hanya dipakai jika awan lembut ambient dimatikan.
  if (!isAmbientFlagEnabled('clouds')) {
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.88,
    });
    [
      [-34, 24, -22, 1.9],
      [16, 26, -42, 2.2],
      [38, 22, -8, 1.7],
      [-28, 23, 28, 1.8],
    ].forEach(([cx, cy, cz, sc]) => {
      const cloud = new THREE.Group();
      cloud.position.set(cx, cy, cz);
      [
        [0, 0, 0, 2.1],
        [-1.7, -0.3, 0.2, 1.5],
        [1.8, -0.25, -0.2, 1.6],
      ].forEach(([px, py, pz, r]) => {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(1.25, 0.65, 1.0);
        cloud.add(puff);
      });
      cloud.scale.setScalar(sc);
      group.add(cloud);
    });
  }

  return { group, seaMat, eastSea };
}

/**
 * Membangun 3 Objek Horizon Interaktif pada tema `standar` (Fase v1.3):
 * 1. `balon-portal`       — Balon Udara di langit kejauhan (portal terikat tema `balon-angkasa`)
 * 2. `perahu-portal`      — Perahu Layar di sisi lautan (portal terikat tema `perahu-laut`)
 * 3. `ujung-jalan-portal` — Penanda di ujung jalan (portal fleksibel rumah publik / acak)
 */
function buildHorizonPortals() {
  const container = new THREE.Group();

  // 1. Balon Udara di Langit Kejauhan (Kiri atas, di bawah bulan agar jelas terpisah)
  const balonGroup = new THREE.Group();
  balonGroup.position.set(-22, 11.4, -10);

  const balonVisual = new THREE.Group();
  const balonBody = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.22,
      roughness: 0.45,
      fog: false,
    })
  );
  balonBody.scale.set(1, 1.18, 1);
  balonVisual.add(balonBody);

  const balonBand = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.26, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      fog: false,
    })
  );
  balonBand.rotation.x = Math.PI / 2;
  balonVisual.add(balonBand);

  const balonNeck = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, 1.8, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6, fog: false })
  );
  balonNeck.rotation.x = Math.PI;
  balonNeck.position.y = -2.45;
  balonVisual.add(balonNeck);

  const balonBasket = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.85, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8, fog: false })
  );
  balonBasket.position.y = -4.25;
  balonVisual.add(balonBasket);

  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false });
  [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ].forEach(([rx, rz]) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 4), ropeMat);
    rope.position.set(rx, -3.35, rz);
    balonVisual.add(rope);
  });
  balonGroup.add(balonVisual);

  const balonLabel = createSkyLabelSprite('🎈 Balon Angkasa', '#38bdf8');
  balonLabel.position.set(0, 4.35, 0);
  balonLabel.scale.set(8.4, 1.85, 1);
  balonGroup.add(balonLabel);

  const balonPortal = registerInteractiveGroup(balonGroup, {
    id: 'balon-portal',
    type: 'horizon',
    label: '🎈 Balon Angkasa',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  balonPortal.userData.animTarget = balonVisual;
  balonPortal.userData.labelSprite = balonLabel;
  balonPortal.userData.labelAccent = '#38bdf8';
  balonPortal.userData.defaultLabel = '🎈 Balon Angkasa';
  balonPortal.userData.labelPrefix = '🎈 ';
  container.add(balonPortal);

  // 2. Perahu Layar di Sisi Lautan Timur
  const perahuGroup = new THREE.Group();
  perahuGroup.position.set(27.5, 0.05, 3.2);
  perahuGroup.rotation.y = -0.35;

  const perahuVisual = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.9, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72, fog: false })
  );
  hull.position.y = 0.42;
  perahuVisual.add(hull);

  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(1.5, 2.2, 4),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75, fog: false })
  );
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.22, 1, 0.42);
  bow.position.set(0, 0.42, 4.1);
  perahuVisual.add(bow);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.35, 2.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6, fog: false })
  );
  cabin.position.set(0, 1.45, -0.7);
  perahuVisual.add(cabin);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 6.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8, fog: false })
  );
  mast.position.set(0, 3.55, 1.35);
  perahuVisual.add(mast);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 4.6);
  sailShape.lineTo(3.2, 0.25);
  sailShape.closePath();
  const sail = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      side: THREE.DoubleSide,
      roughness: 0.45,
      fog: false,
    })
  );
  sail.position.set(0, 1.75, 1.4);
  sail.rotation.y = Math.PI / 2;
  perahuVisual.add(sail);

  const boatLantern = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.3, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      fog: false,
    })
  );
  boatLantern.position.set(0, 2.45, -0.7);
  perahuVisual.add(boatLantern);
  perahuGroup.add(perahuVisual);

  const perahuLabel = createSkyLabelSprite('⛵ Perahu Laut', '#06b6d4');
  perahuLabel.position.set(0, 7.6, 0.4);
  perahuLabel.scale.set(8.2, 1.8, 1);
  perahuGroup.add(perahuLabel);

  const perahuPortal = registerInteractiveGroup(perahuGroup, {
    id: 'perahu-portal',
    type: 'horizon',
    label: '⛵ Perahu Laut',
    highlightColor: 0x06b6d4,
    isInterior: false,
  });
  perahuPortal.userData.animTarget = perahuVisual;
  perahuPortal.userData.labelSprite = perahuLabel;
  perahuPortal.userData.labelAccent = '#06b6d4';
  perahuPortal.userData.defaultLabel = '⛵ Perahu Laut';
  perahuPortal.userData.labelPrefix = '⛵ ';
  container.add(perahuPortal);

  // 3. Penanda / Portal di Ujung Jalan (Sisi kiri jalan depan x = -18.5, z = 12.6)
  const jalanGroup = new THREE.Group();
  jalanGroup.position.set(-18.5, 0, 12.6);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const portalGlowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });

  [-1.95, 1.95].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.1, 0.45), postMat.clone());
    pillar.position.set(0, 1.55, pz);
    jalanGroup.add(pillar);
  });

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 4.4), postMat.clone());
  topBeam.position.set(0, 3.2, 0);
  jalanGroup.add(topBeam);

  const portalBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), portalGlowMat);
  portalBeacon.position.set(0, 3.85, 0);
  jalanGroup.add(portalBeacon);

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.85, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x10b981,
      emissiveIntensity: 0.28,
      roughness: 0.4,
    })
  );
  signBoard.position.set(0, 2.45, 0);
  jalanGroup.add(signBoard);

  const jalanLabel = createSkyLabelSprite('🛣️ Ujung Jalan', '#34d399');
  jalanLabel.position.set(0, 4.95, 0);
  jalanLabel.scale.set(7.4, 1.65, 1);
  jalanGroup.add(jalanLabel);

  const ujungJalanPortal = registerInteractiveGroup(jalanGroup, {
    id: 'ujung-jalan-portal',
    type: 'horizon',
    label: '🛣️ Ujung Jalan',
    highlightColor: 0x34d399,
    isInterior: false,
  });
  ujungJalanPortal.userData.animTarget = portalBeacon;
  ujungJalanPortal.userData.labelSprite = jalanLabel;
  ujungJalanPortal.userData.labelAccent = '#34d399';
  ujungJalanPortal.userData.defaultLabel = '🛣️ Ujung Jalan';
  ujungJalanPortal.userData.labelPrefix = '🛣️ ';
  container.add(ujungJalanPortal);

  // 4. Panah Bawah: Palka / Akses Turun ke Basement (`basement-portal`, terikat tema `gua-basement`)
  const basementHatchGroup = new THREE.Group();
  basementHatchGroup.position.set(4.5, 0.02, 2.8);
  basementHatchGroup.rotation.y = -0.35;

  const hatchStoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.8 });
  const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.26, 2.05), hatchStoneMat);
  hatchFrame.position.y = 0.13;
  basementHatchGroup.add(hatchFrame);

  const hatchOpening = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.28, 1.5),
    new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.9,
    })
  );
  hatchOpening.position.y = 0.14;
  basementHatchGroup.add(hatchOpening);

  // Daun pintu palka miring terbuka
  const hatchLid = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.1, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
  );
  hatchLid.position.set(0, 0.78, -0.92);
  hatchLid.rotation.x = 1.15;
  basementHatchGroup.add(hatchLid);

  // Panah ke bawah bercahaya amber di atas palka
  const downBeaconGroup = new THREE.Group();
  downBeaconGroup.position.set(0, 1.28, 0);
  const bCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.62, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  bCone.rotation.x = Math.PI;
  bCone.position.y = -0.15;
  downBeaconGroup.add(bCone);
  const bStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.44, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })
  );
  bStem.position.y = 0.34;
  downBeaconGroup.add(bStem);
  basementHatchGroup.add(downBeaconGroup);

  const basementLabel = createSkyLabelSprite('⬇️ Turun ke Basement', '#fbbf24');
  basementLabel.position.set(0, 2.55, 0);
  basementLabel.scale.set(3.2, 0.7, 1);
  basementHatchGroup.add(basementLabel);

  const basementPortal = registerInteractiveGroup(basementHatchGroup, {
    id: 'basement-portal',
    type: 'horizon',
    label: '⬇️ Turun ke Basement',
    highlightColor: 0xf59e0b,
    isInterior: false,
  });
  basementPortal.userData.animTarget = downBeaconGroup;
  basementPortal.userData.labelSprite = basementLabel;
  basementPortal.userData.labelAccent = '#fbbf24';
  basementPortal.userData.defaultLabel = '⬇️ Turun ke Basement';
  basementPortal.userData.labelPrefix = '⬇️ ';
  container.add(basementPortal);

  // 5. Dermaga Kayu & Mercusuar di Sisi Pantai/Laut Timur -> Langsung masuk Spot Dermaga (v1.4.7 Gel. 2)
  const dermagaGroup = new THREE.Group();
  dermagaGroup.position.set(22.4, 0, -9.2);

  const pierWoodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.78, fog: false });
  const pierPostMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82, fog: false });

  // Dermaga kayu menjorok dari pantai ke laut timur
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 2.5), pierWoodMat);
  pierDeck.position.set(1.6, 0.34, 0);
  dermagaGroup.add(pierDeck);

  [-1.0, 2.0, 4.6].forEach((px) => {
    [-1.05, 1.05].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.15, 6), pierPostMat.clone());
      piling.position.set(px, 0.12, pz);
      dermagaGroup.add(piling);
    });
  });

  // Mercusuar merah-putih di tepi dermaga (penanda visual ikonik dari halaman rumah)
  const lhBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.85, 0.85, 8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8, fog: false })
  );
  lhBase.position.set(0.2, 0.42, -2.5);
  dermagaGroup.add(lhBase);

  [0xf8fafc, 0xef4444, 0xf8fafc, 0xef4444].forEach((col, i) => {
    const rBot = 1.18 - i * 0.14;
    const rTop = 1.18 - (i + 1) * 0.14;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 1.45, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, fog: false })
    );
    band.position.set(0.2, 1.5 + i * 1.45, -2.5);
    dermagaGroup.add(band);
  });

  const lhBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.95, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.15,
      roughness: 0.15,
      fog: false,
    })
  );
  lhBeacon.position.set(0.2, 7.15, -2.5);
  dermagaGroup.add(lhBeacon);

  const lhRoof = new THREE.Mesh(
    new THREE.ConeGeometry(0.88, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55, fog: false })
  );
  lhRoof.position.set(0.2, 8.05, -2.5);
  dermagaGroup.add(lhRoof);

  const lhBeamPivot = new THREE.Group();
  lhBeamPivot.position.set(0.2, 7.15, -2.5);
  const lhBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.8, 9.5, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  lhBeam.rotation.z = Math.PI / 2;
  lhBeam.position.x = 5.0;
  lhBeamPivot.add(lhBeam);
  dermagaGroup.add(lhBeamPivot);

  const dermagaLabel = createSkyLabelSprite('⚓ Spot Dermaga & Mercusuar', '#22d3ee');
  dermagaLabel.position.set(1.2, 9.8, -1.2);
  dermagaLabel.scale.set(9.4, 2.0, 1);
  dermagaGroup.add(dermagaLabel);

  const dermagaSpotPortal = registerInteractiveGroup(dermagaGroup, {
    id: 'spot-dermaga',
    type: 'spot',
    label: '⚓ Spot Dermaga & Mercusuar (Selat Bali)',
    highlightColor: 0x06b6d4,
    isInterior: false,
  });
  dermagaSpotPortal.userData.targetSpotId = 'spot-dermaga';
  dermagaSpotPortal.userData.animTarget = lhBeamPivot;
  dermagaSpotPortal.userData.labelSprite = dermagaLabel;
  container.add(dermagaSpotPortal);

  return {
    container,
    balonPortal,
    perahuPortal,
    ujungJalanPortal,
    basementPortal,
    dermagaSpotPortal,
  };
}

/**
 * Portal 3D "Kembali" yang tampil di dalam rumah bertema khusus
 * (`balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`) agar pengunjung
 * selalu mudah pulang selain lewat tombol HUD "Kembali".
 */
function buildReturnPortal(floatingSprites) {
  const group = new THREE.Group();
  group.position.set(4.1, 0, 5.6);
  group.rotation.y = -0.42;
  group.visible = false;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.35, 8), baseMat);
  pedestal.position.y = 0.18;
  group.add(pedestal);

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.11, 8, 20), ringMat);
  archRing.position.y = 1.45;
  group.add(archRing);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  core.position.y = 1.45;
  group.add(core);

  const label = createFloatingLabel('↩️ Kembali', '#38bdf8');
  label.position.set(0, 2.75, 0);
  label.userData.baseY = 2.75;
  label.userData.phase = 2.1;
  group.add(label);
  floatingSprites.push(label);

  const registered = registerInteractiveGroup(group, {
    id: 'kembali-portal',
    type: 'return',
    label: '↩️ Kembali ke Rumah Sebelumnya',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  registered.userData.coreMesh = core;
  registered.userData.labelSprite = label;
  return registered;
}

/**
 * Membuat indikator cincin di tanah saat user menggunakan Tap-to-Go.
 */
function createTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.36, 24),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.1, 16),
    new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  dot.rotation.x = -Math.PI / 2;
  group.add(dot);

  group.position.y = 0.08;
  group.visible = false;
  return group;
}

function getOptimalPixelRatio() {
  const isMobile =
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    window.innerWidth <= 900 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
}

/**
 * Membuat dan menginisialisasi seluruh scene Rumah Memori 3D.
 * @param {HTMLElement} container
 */
export function createHouseScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfdbfe);
  scene.fog = new THREE.FogExp2(0xbfdbfe, 0.015);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.15,
    360
  );
  camera.rotation.order = 'YXZ';
  camera.position.copy(WORLD_CONFIG.startPosition);
  camera.rotation.y = WORLD_CONFIG.startYaw;
  camera.rotation.x = WORLD_CONFIG.startPitch;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  renderer.setPixelRatio(getOptimalPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  // Sky Dome prosedural (sisi dalam sphere + gradasi halus CanvasTexture)
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: createSkyDomeTexture('#93c5fd', '#bfdbfe', false),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), skyDomeMat);
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  // Bintang malam statis (360 titik THREE.Points, 0 animasi per-frame, tampil otomatis saat fase Malam)
  const starField = createStaticStarField(360, 165, 1337);
  starField.renderOrder = -6;
  scene.add(starField);

  // Pendaran cahaya hangat lembut di horizon (tampil saat tema siang / senja)
  const horizonGlow = createHorizonGlowSprite();
  scene.add(horizonGlow);

  // Pencahayaan ringan & nyaman (tanpa shadow map berat untuk FPS stabil di HP)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.85);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(...SUN_COMPASS_POSITIONS.siang);
  scene.add(sunLight);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];
  const floatingSprites = [];

  // Grup Lingkungan Tema `standar` (disembunyikan otomatis saat tema khusus aktif)
  const standardEnvGroup = new THREE.Group();
  standardEnvGroup.name = 'theme-env-standar';
  scene.add(standardEnvGroup);

  // 0. Hamparan luas di luar pagar halaman yang melebur halus dengan kabut horizon (FogExp2)
  const outerGroundMat = new THREE.MeshLambertMaterial({ color: 0x528f48 });
  const outerGround = new THREE.Mesh(new THREE.CircleGeometry(155, 32), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.05;
  standardEnvGroup.add(outerGround);

  // 1. Tanah halaman berumput luas 360° (mencakup dalam & jalur luar pagar hingga tepi pantai timur x = 18.8)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 56),
    new THREE.MeshLambertMaterial({ color: 0x5ea352 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(-7.2, -0.02, -4.5);
  grass.userData.walkable = true;
  standardEnvGroup.add(grass);
  walkableObjects.push(grass);

  // 2. Jalan aspal depan memanjang jauh hingga memudar alami ditelan kabut FogExp2 (v2.8.1: 300m, x = -150..+150) + bahu jalan & marka kontinu
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 5.4),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, 12.6);
  road.userData.walkable = true;
  standardEnvGroup.add(road);
  walkableObjects.push(road);

  const roadShoulderMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  [9.72, 15.48].forEach((sz) => {
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(300, 0.42), roadShoulderMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(0, -0.006, sz);
    standardEnvGroup.add(shoulder);
  });

  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let sx = -133; sx <= 133; sx += 3.8) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.16), stripeMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, 0.015, 12.6);
    standardEnvGroup.add(stripe);
  }

  // Jalur setapak dari gerbang ke pintu rumah + jalan setapak keliling dalam & luar pagar (semua walkable)
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const pathway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 10.6), pathMat);
  pathway.position.set(0, 0.01, 5.2);
  pathway.userData.walkable = true;
  standardEnvGroup.add(pathway);
  walkableObjects.push(pathway);

  // Jalan setapak keliling DALAM pagar
  [
    [1.6, 17.8, 12.0, -3.8],   // sisi kanan luar garasi
    [22.2, 1.6, 1.7, -12.6],   // halaman belakang
    [1.6, 17.8, -8.8, -3.8],   // sisi kiri samping rumah
    [12.0, 1.4, 6.0, 4.9],     // penghubung depan kanan menuju garasi
    [8.8, 1.4, -4.4, 4.9],     // penghubung depan kiri
  ].forEach(([pw, pd, px, pz]) => {
    const loopPath = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.035, pd), pathMat);
    loopPath.position.set(px, 0.008, pz);
    loopPath.userData.walkable = true;
    standardEnvGroup.add(loopPath);
    walkableObjects.push(loopPath);
  });

  // Jalan lingkar LUAR pagar 360° (terhubung mulus dari jalan aspal depan mengelilingi sisi kiri, belakang, & kanan luar pagar)
  const outerPathMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  [
    [2.4, 31.2, -16.6, -4.8], // jalur luar sisi barat (kiri)
    [2.4, 31.2, 16.6, -4.8],  // jalur luar sisi timur (kanan)
    [35.6, 2.4, 0, -19.2],    // jalur luar sisi utara (belakang)
  ].forEach(([pw, pd, px, pz]) => {
    const outerPath = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.03, pd), outerPathMat);
    outerPath.position.set(px, 0.006, pz);
    outerPath.userData.walkable = true;
    standardEnvGroup.add(outerPath);
    walkableObjects.push(outerPath);
  });

  // Pagar keliling tinggi & elegan (~1.65m) 4 sisi dengan panel personalisasi warna/gambar anti-CORS + lis & pilar rapi
  const fencePanelMat = new THREE.MeshLambertMaterial({ color: DEFAULT_FENCE_COLOR });
  const fenceTrimMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const fenceCapMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const solidFenceUpperGroup = new THREE.Group();
  solidFenceUpperGroup.name = 'standard-fence-solid-upper';
  standardEnvGroup.add(solidFenceUpperGroup);

  const addFenceWallSegment = (w, d, x, z) => {
    // Plinth dasar pagar (y: 0..0.28)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), fenceTrimMat);
    plinth.position.set(x, 0.14, z);
    standardEnvGroup.add(plinth);
    obstacleObjects.push(plinth);

    // Panel utama pagar yang dapat dikustom warna/gambar (y: 0.28..1.58)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), fencePanelMat);
    panel.position.set(x, 0.93, z);
    solidFenceUpperGroup.add(panel);
    obstacleObjects.push(panel);

    // Lis topi atas pagar (y: 1.58..1.68)
    const isHorizontal = w >= d;
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? w + 0.06 : w + 0.1, 0.1, isHorizontal ? d + 0.1 : d + 0.06),
      fenceCapMat
    );
    coping.position.set(x, 1.63, z);
    solidFenceUpperGroup.add(coping);
  };

  // Depan kiri & kanan (bukaan gerbang lega di tengah x: -2.0..+2.0)
  addFenceWallSegment(12.2, 0.24, -8.1, 9.5);
  addFenceWallSegment(12.2, 0.24, 8.1, 9.5);
  // Samping kiri & kanan
  addFenceWallSegment(0.24, 26.3, -14.2, -3.65);
  addFenceWallSegment(0.24, 26.3, 14.2, -3.65);
  // Pagar belakang
  addFenceWallSegment(28.6, 0.24, 0, -16.8);

  // Tiang sudut & pilar penyangga ritmis pagar keliling (tinggi ~1.88m)
  [
    [-14.2, 9.5],
    [-8.1, 9.5],
    [8.1, 9.5],
    [14.2, 9.5],
    [-14.2, 1.0],
    [-14.2, -8.0],
    [14.2, 1.0],
    [14.2, -8.0],
    [-14.2, -16.8],
    [-7.1, -16.8],
    [0, -16.8],
    [7.1, -16.8],
    [14.2, -16.8],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.84, 0.46), fenceTrimMat);
    post.position.set(px, 0.92, pz);
    standardEnvGroup.add(post);

    const postCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.56), fenceCapMat);
    postCap.position.set(px, 1.88, pz);
    standardEnvGroup.add(postCap);
  });

  // Bangku taman halaman belakang ringan (x: 0, z: -14.8)
  const backBenchGroup = new THREE.Group();
  backBenchGroup.position.set(0, 0, -14.8);
  const benchWoodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const benchIronMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const bSeat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.62), benchWoodMat);
  bSeat.position.set(0, 0.52, 0);
  backBenchGroup.add(bSeat);
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 0.08), benchWoodMat);
  bBack.position.set(0, 0.82, -0.28);
  backBenchGroup.add(bBack);
  [-0.95, 0.95].forEach((lx) => {
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.56), benchIronMat);
    bLeg.position.set(lx, 0.25, 0);
    backBenchGroup.add(bLeg);
  });
  standardEnvGroup.add(backBenchGroup);

  // Dekorasi pohon & semak low-poly standar (disembunyikan saat sub-model bertema khusus aktif)
  const defaultYardDecorGroup = new THREE.Group();
  defaultYardDecorGroup.name = 'yard-decor-default';
  defaultYardDecorGroup.add(createLowPolyTree(-11.8, 6.8, 1.15));
  defaultYardDecorGroup.add(createLowPolyTree(12.2, 6.9, 1.05));
  defaultYardDecorGroup.add(createLowPolyTree(-11.8, -3.5, 1.2));
  defaultYardDecorGroup.add(createLowPolyTree(-11.6, -14.2, 1.25));
  defaultYardDecorGroup.add(createLowPolyTree(11.6, -14.2, 1.18));
  defaultYardDecorGroup.add(createLowPolyTree(-20.4, 5.2, 1.25));
  defaultYardDecorGroup.add(createLowPolyTree(-20.6, -11.8, 1.3));
  defaultYardDecorGroup.add(createLowPolyTree(-18.8, -22.8, 1.2));
  defaultYardDecorGroup.add(createLowPolyTree(0, -23.2, 1.15));
  defaultYardDecorGroup.add(createLowPolyTree(16.2, -22.8, 1.2));
  defaultYardDecorGroup.add(createBush(-5.8, 8.3, 0.55));
  defaultYardDecorGroup.add(createBush(5.8, 8.2, 0.52));
  defaultYardDecorGroup.add(createBush(-6.2, -14.8, 0.56));
  defaultYardDecorGroup.add(createBush(6.2, -14.8, 0.54));
  standardEnvGroup.add(defaultYardDecorGroup);

  // =========================================================================
  // DEKORASI HALAMAN, PAGAR TEMATIK, & LINGKUNGAN TETANGGA SENADA 360° (v2.4 & v2.7.5)
  // Seluruh siluet tetangga bersifat murni latar low-poly (tanpa interior, kolisi, & hitbox),
  // menyatu kabut FogExp2, menjaga koridor Utara (-Z ±22°) terbuka untuk v2.8.0,
  // serta dibersihkan tuntas melalui `neighborhoodDisposables` di `dispose()`.
  // =========================================================================
  const neighborhoodDisposables = [];
  const trackNeighborhood = (...items) => {
    items.forEach((item) => {
      if (item && typeof item.dispose === 'function') neighborhoodDisposables.push(item);
    });
    return items[0];
  };

  const yardTechGlowMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    })
  );
  // Material pendaran jendela/lentera tetangga lintas model (otomatis hidup saat Sore & Malam)
  const neighborWarmGlowMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.14,
      roughness: 0.28,
    })
  );
  const neighborCyanGlowMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.42,
      roughness: 0.2,
    })
  );
  const neighborMarsGlowMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf97316,
      emissiveIntensity: 0.2,
      roughness: 0.24,
    })
  );

  // Helper membuat pohon pinus bertingkat 3 lapis untuk Kabin Pegunungan
  const createTieredPineTree = (x, z, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 1.45 * scale, 6),
      new THREE.MeshLambertMaterial({ color: 0x5c3419 })
    );
    trunk.position.y = 0.72 * scale;
    g.add(trunk);
    const pineColors = [0x14532d, 0x166534, 0x15803d];
    [
      [1.35, 1.8, 1.95],
      [1.05, 1.65, 3.05],
      [0.72, 1.45, 4.05],
    ].forEach(([rad, h, y], idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(rad * scale, h * scale, 7),
        new THREE.MeshLambertMaterial({ color: pineColors[idx] })
      );
      cone.position.y = y * scale;
      g.add(cone);
    });
    return g;
  };

  // Helper membuat pohon palem gurun melengkung untuk Rumah Oasis Gurun
  const createDesertPalmTree = (x, z, scale = 1, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x8d5b34 });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3f8f3d });
    for (let s = 0; s < 4; s += 1) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry((0.18 - s * 0.025) * scale, (0.22 - s * 0.025) * scale, 0.95 * scale, 6),
        trunkMat
      );
      seg.position.set(s * 0.14 * scale, (0.45 + s * 0.86) * scale, 0);
      seg.rotation.z = -0.14 - s * 0.04;
      g.add(seg);
    }
    const crownX = 0.52 * scale;
    const crownY = 3.72 * scale;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(
        new THREE.BoxGeometry(1.65 * scale, 0.08 * scale, 0.42 * scale),
        leafMat
      );
      frond.position.set(crownX + Math.cos(a) * 0.72 * scale, crownY, Math.sin(a) * 0.72 * scale);
      frond.rotation.y = -a;
      frond.rotation.z = -0.35;
      g.add(frond);
    }
    return g;
  };

  // Helper aksen overlay pagar 4 sisi (terbuka bersih di gerbang x: -2.0..2.0, z=9.5)
  const addFencePerimeterOverlay = (targetGroup, builderFn) => {
    const segments = [
      { x: -8.1, z: 9.5, len: 12.0, horiz: true },
      { x: 8.1, z: 9.5, len: 12.0, horiz: true },
      { x: -14.2, z: -3.65, len: 26.0, horiz: false },
      { x: 14.2, z: -3.65, len: 26.0, horiz: false },
      { x: 0, z: -16.8, len: 28.2, horiz: true },
    ];
    segments.forEach((seg) => builderFn(targetGroup, seg));
  };

  // --- A) `sawah-kebun`: Lumbung kayu, petak sawah terasering, bedengan sayur, parit irigasi, & pagar bambu ---
  const sawahYardGroup = new THREE.Group();
  sawahYardGroup.name = 'yard-model-sawah-kebun';
  sawahYardGroup.visible = false;

  const bambooFenceMat = new THREE.MeshLambertMaterial({ color: 0xb99d62 });
  const paddyGreenA = new THREE.MeshLambertMaterial({ color: 0x65a30d });
  const paddyGreenB = new THREE.MeshLambertMaterial({ color: 0x84cc16 });
  const soilBedMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
  const irrWaterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.14,
    roughness: 0.2,
  });

  // Lumbung kayu kecil Nusantara di halaman kiri (x=-11.7, z=-6.8 — aman dari jalur & anchor)
  const lumbungGroup = new THREE.Group();
  lumbungGroup.position.set(-11.7, 0, -6.8);
  const lWoodMat = new THREE.MeshLambertMaterial({ color: 0x7c4a24 });
  const lThatchMat = new THREE.MeshLambertMaterial({ color: 0xa67438 });
  [
    [-0.95, -1.15],
    [0.95, -1.15],
    [-0.95, 1.15],
    [0.95, 1.15],
  ].forEach(([lx, lz]) => {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.1, 6), lWoodMat);
    stilt.position.set(lx, 0.55, lz);
    lumbungGroup.add(stilt);
  });
  const lDeck = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.14, 2.95), bambooFenceMat);
  lDeck.position.set(0, 1.12, 0);
  lumbungGroup.add(lDeck);
  const lBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.55, 2.45), lWoodMat);
  lBody.position.set(0, 1.95, 0);
  lumbungGroup.add(lBody);
  const lRoof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.95, 4), lThatchMat);
  lRoof.position.set(0, 3.65, 0);
  lRoof.rotation.y = Math.PI / 4;
  lRoof.scale.set(0.95, 1.0, 1.18);
  lumbungGroup.add(lRoof);
  sawahYardGroup.add(lumbungGroup);

  // Bedengan kebun sayur di halaman depan kiri & belakang kanan (rendah, rapi di dalam pagar)
  [
    [-9.4, 7.2, 4.4, 1.3],
    [-9.4, 8.6, 4.4, 0.9],
    [7.6, -14.8, 5.2, 1.4],
  ].forEach(([bx, bz, bw, bd]) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.14, bd), soilBedMat);
    bed.position.set(bx, 0.05, bz);
    sawahYardGroup.add(bed);
    for (let cx = -bw / 2 + 0.55; cx <= bw / 2 - 0.55; cx += 0.95) {
      const veg = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), paddyGreenB);
      veg.position.set(bx + cx, 0.24, bz);
      veg.scale.set(1.1, 0.72, 1.1);
      sawahYardGroup.add(veg);
    }
  });

  // Parit irigasi tipis di tepi dalam halaman kiri & belakang
  const innerCanalLeft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 16.2), irrWaterMat);
  innerCanalLeft.position.set(-13.3, 0.006, -3.5);
  sawahYardGroup.add(innerCanalLeft);
  const innerCanalBack = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.04, 0.62), irrWaterMat);
  innerCanalBack.position.set(0, 0.006, -15.95);
  sawahYardGroup.add(innerCanalBack);

  // Hamparan petak sawah hijau terasering & parit irigasi 360° di luar jalur pagar (v2.8.1: 100% bebas koridor jalan z = 9.5..15.7)
  [
    [-31, -8, 19, 34, 0.05, paddyGreenA],
    [-46, -13, 14, 36, 0.45, paddyGreenB],
    [0, -32, 44, 15, 0.08, paddyGreenB],
    [0, -45, 58, 16, 0.58, paddyGreenA],
    [30, -8, 18, 34, 0.05, paddyGreenB],
    [45, -13, 14, 36, 0.42, paddyGreenA],
    [-24, 26, 30, 13, 0.04, paddyGreenA],
    [24, 26, 30, 13, 0.04, paddyGreenB],
  ].forEach(([px, pz, pw, pd, py, mat]) => {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.16, pd), mat);
    plot.position.set(px, py, pz);
    sawahYardGroup.add(plot);
  });
  // Parit irigasi luar pagar sisi barat & utara (berhenti rapi di utara bahu jalan z <= 8.5)
  const outerCanalW = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 33), irrWaterMat);
  outerCanalW.position.set(-20.2, 0.01, -8);
  sawahYardGroup.add(outerCanalW);
  const outerCanalN = new THREE.Mesh(new THREE.BoxGeometry(44, 0.04, 0.95), irrWaterMat);
  outerCanalN.position.set(0, 0.01, -22.6);
  sawahYardGroup.add(outerCanalN);
  // Rumpun pohon desa di kejauhan sawah
  [
    [-25, 7, 1.15],
    [-28, -26, 1.25],
    [24, -26, 1.2],
    [26, 6, 1.1],
  ].forEach(([tx, tz, sc]) => sawahYardGroup.add(createLowPolyTree(tx, tz, sc)));

  // 6 Siluet Gubuk/Saung Panggung Kayu Tetangga mengapit kiri & kanan koridor jalan (v2.8.1 — 0% memotong jalan z=12.6 & koridor Utara -Z ±22° terbuka)
  const nbSaungStiltGeo = trackNeighborhood(new THREE.CylinderGeometry(0.14, 0.16, 1.6, 5));
  const nbSaungDeckGeo = trackNeighborhood(new THREE.BoxGeometry(4.2, 0.2, 3.6));
  const nbSaungBodyGeo = trackNeighborhood(new THREE.BoxGeometry(3.4, 2.0, 2.8));
  const nbSaungRoofGeo = trackNeighborhood(new THREE.ConeGeometry(3.55, 2.5, 4));
  const nbSaungLanternGeo = trackNeighborhood(new THREE.OctahedronGeometry(0.28, 0));
  const nbSaungWinGeo = trackNeighborhood(new THREE.BoxGeometry(1.1, 0.72, 2.9));
  [
    [-34, -22, 0.52, 0.96],
    [34, -24, -0.58, 0.94],
    [-46, 0, 0.36, 0.9],
    [48, 0, -0.38, 0.9],
    [40, 26, -2.35, 0.92],
    [-38, 30, 2.45, 0.88],
  ].forEach(([sx, sz, rotY, sc]) => {
    const saung = new THREE.Group();
    saung.position.set(sx, 0, sz);
    saung.rotation.y = rotY;
    saung.scale.setScalar(sc);
    [
      [-1.55, -1.25],
      [1.55, -1.25],
      [-1.55, 1.25],
      [1.55, 1.25],
    ].forEach(([lx, lz]) => {
      const stilt = new THREE.Mesh(nbSaungStiltGeo, lWoodMat);
      stilt.position.set(lx, 0.8, lz);
      saung.add(stilt);
    });
    const deck = new THREE.Mesh(nbSaungDeckGeo, bambooFenceMat);
    deck.position.y = 1.65;
    saung.add(deck);
    const body = new THREE.Mesh(nbSaungBodyGeo, lWoodMat);
    body.position.y = 2.75;
    saung.add(body);
    const win = new THREE.Mesh(nbSaungWinGeo, neighborWarmGlowMat);
    win.position.set(0, 2.82, 0);
    saung.add(win);
    const roof = new THREE.Mesh(nbSaungRoofGeo, lThatchMat);
    roof.position.y = 4.88;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1.0, 0.98);
    saung.add(roof);
    const lantern = new THREE.Mesh(nbSaungLanternGeo, neighborWarmGlowMat);
    lantern.position.set(0, 3.15, 1.72);
    saung.add(lantern);
    sawahYardGroup.add(saung);
  });

  // Pagar kayu/bambu terbuka alami untuk `sawah-kebun` (palang bambu horizontal + tiang bambu vertikal, bebas z-fighting — v2.7.3)
  addFencePerimeterOverlay(sawahYardGroup, (grp, seg) => {
    [0.72, 1.48].forEach((ry) => {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, seg.len, 6),
        bambooFenceMat
      );
      if (seg.horiz) {
        rail.rotation.z = Math.PI / 2;
      } else {
        rail.rotation.x = Math.PI / 2;
      }
      rail.position.set(seg.x, ry, seg.z);
      grp.add(rail);
    });
    const picketCount = Math.max(6, Math.floor(seg.len / 1.15));
    for (let i = 0; i < picketCount; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / picketCount);
      const picket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.052, 1.38, 6),
        i % 2 === 0 ? bambooFenceMat : lWoodMat
      );
      picket.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        0.96,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(picket);
    }
  });
  standardEnvGroup.add(sawahYardGroup);

  // --- B) `kota-teknologi`: Paving minimalis, pagar pipa futuristik terbuka, & pencakar langit kotak 360° ---
  const techYardGroup = new THREE.Group();
  techYardGroup.name = 'yard-model-kota-teknologi';
  techYardGroup.visible = false;

  const techPipeMetalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.65,
  });
  const techSkyscraperMatA = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.5 });
  const techSkyscraperMatB = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.36, metalness: 0.58 });

  // Strip cahaya paving minimalis mengapit jalur depan
  [-1.45, 1.45].forEach((sx) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 10.2), yardTechGlowMat);
    strip.position.set(sx, 0.025, 5.2);
    techYardGroup.add(strip);
  });

  // Planter modern minimalis dengan lis LED cyan di sudut halaman
  [
    [-11.6, -6.2],
    [-11.4, 7.0],
    [11.4, -14.8],
  ].forEach(([px, pz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 2.4), techSkyscraperMatA);
    base.position.set(px, 0.22, pz);
    techYardGroup.add(base);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.07, 2.46), yardTechGlowMat);
    rim.position.set(px, 0.44, pz);
    techYardGroup.add(rim);
    const treeBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.75, 1),
      new THREE.MeshLambertMaterial({ color: 0x0f766e })
    );
    treeBall.position.set(px, 1.15, pz);
    techYardGroup.add(treeBall);
  });

  // Pagar luar tiang/pipa futuristik terbuka (bebas z-fighting, personalisasi gambar ditampilkan di Pita Dinding Bawah Kapsul — v2.7.4)
  addFencePerimeterOverlay(techYardGroup, (grp, seg) => {
    [0.72, 1.44].forEach((ry) => {
      const pipeRail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, seg.len, 8),
        techPipeMetalMat
      );
      if (seg.horiz) {
        pipeRail.rotation.z = Math.PI / 2;
      } else {
        pipeRail.rotation.x = Math.PI / 2;
      }
      pipeRail.position.set(seg.x, ry, seg.z);
      grp.add(pipeRail);
    });
    const ledTop = new THREE.Mesh(
      new THREE.BoxGeometry(seg.horiz ? seg.len : 0.08, 0.055, seg.horiz ? 0.08 : seg.len),
      yardTechGlowMat
    );
    ledTop.position.set(seg.x, 1.56, seg.z);
    grp.add(ledTop);

    const postCount = Math.max(4, Math.floor(seg.len / 2.6));
    for (let i = 0; i < postCount; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / postCount);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.09, 1.54, 8),
        techSkyscraperMatA
      );
      post.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        1.0,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(post);
    }
  });

  // Distrik Kota Kapsul Futuristik (v2.7.5):
  // 1) 6 Rumah Kapsul Kubah Tetangga (mini capsule domes putih-perak + sabuk & porthole sian) di radius ~37–45m
  // 2) 12 Menara Skyline Futuristik Melengkung (silinder kaca berkubah & menara kapsul bertingkat + antena) di radius ~60–65m
  //    — seluruhnya strictly di depan `bulan-portal` (~86.5m) & `planet-portal` (~89.3m) dan menyisakan koridor Utara `-Z` ±27° 100% lapang!
  const nbTechWhiteMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.24 })
  );
  const nbTechSilverMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.34, metalness: 0.5 })
  );
  const nbTechGlassCylMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.24, metalness: 0.56 })
  );

  // Geometri berbagi untuk 8 Rumah Kapsul Kubah Tetangga mengapit kiri & kanan jalan (v2.8.1 — 100% bebas koridor jalan z=12.6 & Utara -Z ±27°)
  const nbCapBaseGeo = trackNeighborhood(new THREE.CylinderGeometry(3.6, 3.9, 2.4, 14));
  const nbCapDomeGeo = trackNeighborhood(
    new THREE.SphereGeometry(3.65, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const nbCapBeltGeo = trackNeighborhood(new THREE.TorusGeometry(3.72, 0.12, 6, 22));
  const nbCapPortGeo = trackNeighborhood(new THREE.CylinderGeometry(0.62, 0.62, 7.45, 8));
  const nbCapAntGeo = trackNeighborhood(new THREE.CylinderGeometry(0.08, 0.16, 2.2, 6));
  const nbCapOrbGeo = trackNeighborhood(new THREE.SphereGeometry(0.26, 8, 6));
  [
    [-32, -24, 1.05],
    [34, -22, 1.0],
    [-42, -1, 0.94],
    [44, -1, 0.94],
    [-38, 25, 0.96],
    [38, 25, 0.96],
    [-22, 34, 0.92],
    [24, 36, 0.98],
  ].forEach(([cx, cz, sc]) => {
    const cap = new THREE.Group();
    cap.position.set(cx, 0, cz);
    cap.scale.setScalar(sc);

    const base = new THREE.Mesh(nbCapBaseGeo, nbTechSilverMat);
    base.position.y = 1.2;
    cap.add(base);

    const dome = new THREE.Mesh(nbCapDomeGeo, nbTechWhiteMat);
    dome.position.y = 2.35;
    dome.scale.set(1.0, 1.08, 1.0);
    cap.add(dome);

    const belt = new THREE.Mesh(nbCapBeltGeo, neighborCyanGlowMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 2.45;
    cap.add(belt);

    // 4 porthole berpendar sian silang di badan kubah
    [0, Math.PI / 2].forEach((rotY) => {
      const port = new THREE.Mesh(nbCapPortGeo, neighborCyanGlowMat);
      port.rotation.z = Math.PI / 2;
      port.rotation.y = rotY;
      port.position.y = 3.65;
      cap.add(port);
    });

    const mast = new THREE.Mesh(nbCapAntGeo, techSkyscraperMatA);
    mast.position.y = 7.25;
    cap.add(mast);

    const orb = new THREE.Mesh(nbCapOrbGeo, neighborCyanGlowMat);
    orb.position.y = 8.45;
    cap.add(orb);

    techYardGroup.add(cap);
  });

  // Geometri berbagi untuk 12 Menara Skyline Futuristik Melengkung (radius 60–65m, tinggi 24–31m, bebas koridor Utara -Z ±27°)
  const nbSpireCylGeo = trackNeighborhood(new THREE.CylinderGeometry(0.84, 1.0, 1.0, 12));
  const nbSpireCapGeo = trackNeighborhood(
    new THREE.SphereGeometry(0.86, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const nbSpireRingGeo = trackNeighborhood(new THREE.TorusGeometry(0.95, 0.055, 6, 18));
  const nbSpireTipGeo = trackNeighborhood(new THREE.CylinderGeometry(0.08, 0.22, 4.6, 6));
  const nbSpireBeaconGeo = trackNeighborhood(new THREE.SphereGeometry(0.32, 8, 6));
  const futuristicSkylineSpecs = [
    [-28, -54, 4.4, 22, 0],
    [-44, -46, 4.8, 24, 1],
    [-58, -28, 5.0, 28, 0],
    [-62, -4, 4.6, 25, 1],
    [28, -54, 4.4, 22, 1],
    [46, -44, 4.8, 25, 0],
    [60, -24, 5.2, 29, 1],
    [64, -2, 4.6, 24, 0],
    [54, 34, 4.8, 23, 1],
    [24, 58, 4.5, 22, 0],
    [-26, 56, 4.6, 23, 1],
    [-54, 32, 4.9, 26, 0],
  ];
  futuristicSkylineSpecs.forEach(([tx, tz, rad, th, variant]) => {
    const spire = new THREE.Group();
    spire.position.set(tx, -0.05, tz);

    const shaft = new THREE.Mesh(
      nbSpireCylGeo,
      variant === 0 ? nbTechGlassCylMat : nbTechWhiteMat
    );
    shaft.scale.set(rad, th, rad);
    shaft.position.y = th / 2;
    spire.add(shaft);

    const domeCrown = new THREE.Mesh(
      nbSpireCapGeo,
      variant === 0 ? nbTechWhiteMat : nbTechSilverMat
    );
    domeCrown.scale.set(rad, rad * 0.85, rad);
    domeCrown.position.y = th;
    spire.add(domeCrown);

    // 2 Cincin neon sian melingkar di bagian tengah & puncak menara
    [0.52, 0.94].forEach((frac) => {
      const ring = new THREE.Mesh(nbSpireRingGeo, neighborCyanGlowMat);
      ring.rotation.x = Math.PI / 2;
      const ringScale = rad * (1.02 - frac * 0.12);
      ring.scale.set(ringScale, ringScale, 1.3);
      ring.position.y = th * frac;
      spire.add(ring);
    });

    const ant = new THREE.Mesh(nbSpireTipGeo, techSkyscraperMatB);
    ant.position.y = th + rad * 0.82 + 2.1;
    spire.add(ant);

    const tipOrb = new THREE.Mesh(nbSpireBeaconGeo, neighborCyanGlowMat);
    tipOrb.position.y = th + rad * 0.82 + 4.45;
    spire.add(tipOrb);

    techYardGroup.add(spire);
  });
  standardEnvGroup.add(techYardGroup);

  // --- C) `kabin-pegunungan`: Pohon pinus bertingkat, batu pegunungan, & pagar kayu gelondongan ---
  const cabinYardGroup = new THREE.Group();
  cabinYardGroup.name = 'yard-model-kabin-pegunungan';
  cabinYardGroup.visible = false;

  const mountainRockMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const cabinFenceLogMat = new THREE.MeshLambertMaterial({ color: 0x6b3f22 });

  // Deretan pohon pinus bertingkat di dalam sudut halaman & mengelilingi jalur luar pagar 360°
  [
    [-11.8, 6.8, 1.05],
    [12.0, 6.8, 1.0],
    [-11.8, -14.2, 1.15],
    [11.6, -14.2, 1.12],
    // Lingkar luar 360° bebas jalur luar pagar
    [-21.2, 6.4, 1.35],
    [-22.0, -3.5, 1.5],
    [-21.6, -14.0, 1.45],
    [-19.5, -24.2, 1.4],
    [-9.2, -25.4, 1.55],
    [2.4, -24.8, 1.45],
    [13.8, -24.6, 1.5],
    [22.0, -17.5, 1.4],
    [22.4, -6.5, 1.5],
    [21.8, 5.2, 1.35],
    [-16.5, 20.5, 1.4],
    [16.5, 20.5, 1.35],
    [-28.5, -20.0, 1.7],
    [28.5, -22.0, 1.65],
  ].forEach(([px, pz, sc]) => cabinYardGroup.add(createTieredPineTree(px, pz, sc)));

  // Gugusan batu pegunungan di halaman kiri & sekeliling luar pagar 360°
  [
    [-11.6, -6.5, 1.25],
    [-21.4, -8.8, 1.75],
    [-14.5, -23.6, 1.9],
    [7.8, -23.8, 1.8],
    [21.4, -12.0, 1.7],
    [21.2, 1.4, 1.45],
    [-25.5, 2.2, 2.1],
  ].forEach(([rx, rz, rr]) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rr, 0), mountainRockMat);
    rock.position.set(rx, rr * 0.45, rz);
    rock.scale.set(1.25, 0.78, 1.1);
    cabinYardGroup.add(rock);
  });

  // Puncak bukit pegunungan pinus di kejauhan 360° (v2.8.1: membentuk celah lembah bebas koridor jalan z=12.6 & koridor Utara -Z ±22° terbuka)
  const mtnPeakMat = new THREE.MeshLambertMaterial({ color: 0x3f5e53 });
  [
    [-48, -44, 18, 19],
    [-30, -56, 20, 22],
    [30, -52, 19, 20],
    [48, -26, 18, 18],
    [56, 39, 18, 16],
    [-56, -15, 18, 17],
    [-42, 44, 20, 16],
    [36, 46, 19, 17],
  ].forEach(([mx, mz, mr, mh]) => {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mtnPeakMat);
    peak.position.set(mx, mh * 0.44 - 0.1, mz);
    cabinYardGroup.add(peak);
  });

  // 4 Siluet Kabin A-Frame Segitiga Tetangga di lereng pinus kejauhan (v2.8.1 — bebas koridor jalan z=12.6 & berpendar keemasan saat Sore/Malam)
  const nbAframeRoofMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x2f3b40 }));
  const nbAframePrismGeo = trackNeighborhood(new THREE.CylinderGeometry(3.2, 3.2, 5.2, 3));
  const nbAframeWinGeo = trackNeighborhood(new THREE.ConeGeometry(1.15, 2.05, 3));
  const nbAframeChimneyGeo = trackNeighborhood(new THREE.BoxGeometry(0.45, 1.5, 0.45));
  [
    [-36, -24, 0.56, 1.0],
    [38, -26, -0.62, 0.96],
    [42, 27, -2.35, 0.92],
    [-40, 32, 2.48, 0.9],
  ].forEach(([cx, cz, rotY, sc]) => {
    const aframe = new THREE.Group();
    aframe.position.set(cx, 0, cz);
    aframe.rotation.y = rotY;
    aframe.scale.setScalar(sc);

    // Prisma segitiga atap A-Frame menghadap +Z (alas datar tepat di tanah y=0, ujung puncak lurus ke atas y=6.0)
    const prism = new THREE.Mesh(nbAframePrismGeo, nbAframeRoofMat);
    prism.rotation.x = -Math.PI / 2;
    prism.scale.set(1.05, 1.0, 1.25);
    prism.position.y = 2.0;
    aframe.add(prism);

    // Jendela segitiga keemasan di muka & belakang gable
    [2.64, -2.64].forEach((wz) => {
      const gWin = new THREE.Mesh(nbAframeWinGeo, neighborWarmGlowMat);
      gWin.scale.set(1.0, 1.0, 0.08);
      gWin.position.set(0, 2.15, wz);
      aframe.add(gWin);
    });

    const chimney = new THREE.Mesh(nbAframeChimneyGeo, mountainRockMat);
    chimney.position.set(1.1, 4.35, -0.8);
    aframe.add(chimney);

    cabinYardGroup.add(aframe);
  });

  // Pagar kayu pinus gelondongan terbuka untuk `kabin-pegunungan` (2 palang log + tiang log kokoh, bebas z-fighting — v2.7.3)
  addFencePerimeterOverlay(cabinYardGroup, (grp, seg) => {
    [0.74, 1.46].forEach((ry) => {
      const logRail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, seg.len, 7),
        cabinFenceLogMat
      );
      if (seg.horiz) {
        logRail.rotation.z = Math.PI / 2;
      } else {
        logRail.rotation.x = Math.PI / 2;
      }
      logRail.position.set(seg.x, ry, seg.z);
      grp.add(logRail);
    });
    const postCount = Math.max(4, Math.floor(seg.len / 2.25));
    for (let i = 0; i < postCount; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / postCount);
      const logPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.125, 1.54, 7),
        cabinFenceLogMat
      );
      logPost.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        1.0,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(logPost);
    }
  });
  standardEnvGroup.add(cabinYardGroup);

  // --- D) `oasis-gurun`: Kolam oasis biru jernih, pohon palem, bukit pasir emas 360°, & pagar batu pasir ---
  const oasisYardGroup = new THREE.Group();
  oasisYardGroup.name = 'yard-model-oasis-gurun';
  oasisYardGroup.visible = false;

  const oasisWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.12,
  });
  const oasisRimSandMat = new THREE.MeshLambertMaterial({ color: 0xd9ae73 });
  const desertDuneMatA = new THREE.MeshLambertMaterial({ color: 0xe3b973 });
  const desertDuneMatB = new THREE.MeshLambertMaterial({ color: 0xd19f55 });

  // Kolam oasis kecil biru jernih di sudut kiri halaman (x=-11.5, z=-6.4 — aman dari jalur & anchor)
  const oasisPoolRim = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.35, 0.24, 14), oasisRimSandMat);
  oasisPoolRim.position.set(-11.5, 0.08, -6.4);
  oasisPoolRim.scale.set(0.95, 1, 1.38);
  oasisYardGroup.add(oasisPoolRim);
  const oasisPoolWater = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.26, 14), oasisWaterMat);
  oasisPoolWater.position.set(-11.5, 0.1, -6.4);
  oasisPoolWater.scale.set(0.95, 1, 1.38);
  oasisYardGroup.add(oasisPoolWater);

  // Pohon palem di sudut halaman dekat kolam oasis & sudut kanan depan + luar pagar
  [
    [-12.2, -3.2, 0.98, 0.6],
    [-11.8, -9.8, 1.05, 2.2],
    [11.4, 7.2, 1.02, -1.1],
    [11.4, -14.4, 1.08, 2.8],
    [-22.5, -5.0, 1.25, 0.4],
    [22.5, -12.0, 1.2, -0.8],
    [-14.0, -25.2, 1.2, 1.4],
    [15.0, -25.0, 1.15, -1.5],
  ].forEach(([px, pz, sc, rot]) => oasisYardGroup.add(createDesertPalmTree(px, pz, sc, rot)));

  // Hamparan bukit pasir emas lembut 360° di luar pagar (v2.8.1: mengapit celah koridor jalan z=12.6 & koridor Utara -Z ±22° terbuka)
  [
    [-38, -28, 17, 6.2, desertDuneMatA],
    [-22, -42, 19, 7.0, desertDuneMatB],
    [24, -40, 19, 6.8, desertDuneMatA],
    [42, -14, 18, 5.8, desertDuneMatB],
    [46, 38, 18, 6.0, desertDuneMatA],
    [-46, 38, 18, 6.2, desertDuneMatB],
    [-48, -14, 17, 5.6, desertDuneMatA],
    [0, 38, 22, 6.0, desertDuneMatB],
  ].forEach(([dx, dz, dr, dh, mat]) => {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), mat);
    dune.position.set(dx, -0.2, dz);
    dune.scale.set(1.25, dh / dr, 0.95);
    oasisYardGroup.add(dune);
  });

  // 4 Pos Kubah Habitat Mars / Bio-Dome Tetangga di balik bukit pasir kejauhan (v2.8.1 — bebas koridor jalan z=12.6 & panel surya + cahaya hangat Sore/Malam)
  const nbMarsDomeMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0xe6c8a0 }));
  const nbMarsTerracottaMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0xb45c36 }));
  const nbMarsSolarMat = trackNeighborhood(
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.3, metalness: 0.6 })
  );
  const nbMarsBaseGeo = trackNeighborhood(new THREE.CylinderGeometry(3.5, 3.85, 1.5, 10));
  const nbMarsDomeGeo = trackNeighborhood(
    new THREE.SphereGeometry(3.55, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const nbMarsRingGeo = trackNeighborhood(new THREE.TorusGeometry(3.62, 0.12, 6, 16));
  const nbMarsWinGeo = trackNeighborhood(new THREE.CylinderGeometry(0.55, 0.55, 7.25, 6));
  const nbMarsSolarGeo = trackNeighborhood(new THREE.BoxGeometry(2.6, 0.08, 1.35));
  const nbMarsOrbGeo = trackNeighborhood(new THREE.OctahedronGeometry(0.32, 0));
  [
    [-36, -24, 0.52, 0.98],
    [38, -28, -0.64, 0.94],
    [44, 28, -2.35, 0.88],
    [-42, 34, 2.35, 0.86],
  ].forEach(([ox, oz, rotY, sc]) => {
    const pod = new THREE.Group();
    pod.position.set(ox, 0, oz);
    pod.rotation.y = rotY;
    pod.scale.setScalar(sc);

    const base = new THREE.Mesh(nbMarsBaseGeo, nbMarsTerracottaMat);
    base.position.y = 0.75;
    pod.add(base);

    const dome = new THREE.Mesh(nbMarsDomeGeo, nbMarsDomeMat);
    dome.position.y = 1.48;
    pod.add(dome);

    const eqRing = new THREE.Mesh(nbMarsRingGeo, nbMarsTerracottaMat);
    eqRing.rotation.x = Math.PI / 2;
    eqRing.position.y = 1.54;
    pod.add(eqRing);

    const glowBand = new THREE.Mesh(nbMarsWinGeo, neighborMarsGlowMat);
    glowBand.rotation.z = Math.PI / 2;
    glowBand.position.y = 2.45;
    pod.add(glowBand);

    const solar = new THREE.Mesh(nbMarsSolarGeo, nbMarsSolarMat);
    solar.position.set(4.5, 1.4, -0.8);
    solar.rotation.x = 0.45;
    pod.add(solar);

    const beacon = new THREE.Mesh(nbMarsOrbGeo, neighborMarsGlowMat);
    beacon.position.y = 5.38;
    pod.add(beacon);

    oasisYardGroup.add(pod);
  });

  // Pagar luar pipa/tiang pos riset gurun terbuka untuk `oasis-gurun` (bebas z-fighting, personalisasi gambar ditampilkan di Pita Dinding Bawah Bio-Dome — v2.7.4)
  const oasisFencePipeMat = new THREE.MeshStandardMaterial({
    color: 0xa66b43,
    roughness: 0.52,
    metalness: 0.38,
  });
  addFencePerimeterOverlay(oasisYardGroup, (grp, seg) => {
    [0.7, 1.4].forEach((ry) => {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, seg.len, 7),
        oasisFencePipeMat
      );
      if (seg.horiz) {
        pipe.rotation.z = Math.PI / 2;
      } else {
        pipe.rotation.x = Math.PI / 2;
      }
      pipe.position.set(seg.x, ry, seg.z);
      grp.add(pipe);
    });
    const count = Math.max(4, Math.floor(seg.len / 2.5));
    for (let i = 0; i < count; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / count);
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 1.54, 7),
        oasisRimSandMat
      );
      strut.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        1.0,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(strut);
    }
  });
  standardEnvGroup.add(oasisYardGroup);

  const houseYardModelGroups = {
    'sawah-kebun': sawahYardGroup,
    'kota-teknologi': techYardGroup,
    'kabin-pegunungan': cabinYardGroup,
    'oasis-gurun': oasisYardGroup,
  };

  // Kohesi Ringan Lingkungan Tetangga untuk 3 Model Daratan Pesisir (v2.7.5 — sisi darat Barat/BL/BD, bebas pantai Timur & koridor Utara -Z ±22°)
  const tropisNeighborhoodGroup = new THREE.Group();
  tropisNeighborhoodGroup.name = 'neighborhood-tropis-modern';
  tropisNeighborhoodGroup.visible = false;
  const nbModWhiteMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  const nbModDarkMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x334155 }));
  const nbModLowerGeo = trackNeighborhood(new THREE.BoxGeometry(6.2, 3.0, 4.8));
  const nbModUpperGeo = trackNeighborhood(new THREE.BoxGeometry(5.2, 2.6, 4.4));
  const nbModSlabGeo = trackNeighborhood(new THREE.BoxGeometry(6.8, 0.28, 5.4));
  const nbModWinGeo = trackNeighborhood(new THREE.BoxGeometry(5.4, 1.05, 4.56));
  [
    [-36, -30, 0.55, 0.96],
    [-44, 2, 0.18, 0.94],
    [-46, 25, 3.0, 0.92],
    [-28, 42, 2.52, 0.9],
  ].forEach(([mx, mz, rotY, sc]) => {
    const mh = new THREE.Group();
    mh.position.set(mx, 0, mz);
    mh.rotation.y = rotY;
    mh.scale.setScalar(sc);
    const low = new THREE.Mesh(nbModLowerGeo, nbModWhiteMat);
    low.position.y = 1.5;
    mh.add(low);
    const midSlab = new THREE.Mesh(nbModSlabGeo, nbModDarkMat);
    midSlab.position.set(0.3, 3.12, 0.15);
    mh.add(midSlab);
    const up = new THREE.Mesh(nbModUpperGeo, nbModWhiteMat);
    up.position.set(0.4, 4.5, 0);
    mh.add(up);
    const win = new THREE.Mesh(nbModWinGeo, neighborWarmGlowMat);
    win.position.set(0.4, 4.5, 0);
    mh.add(win);
    const topSlab = new THREE.Mesh(nbModSlabGeo, nbModDarkMat);
    topSlab.position.set(0.4, 5.9, 0);
    mh.add(topSlab);
    tropisNeighborhoodGroup.add(mh);
  });
  standardEnvGroup.add(tropisNeighborhoodGroup);

  const pendopoNeighborhoodGroup = new THREE.Group();
  pendopoNeighborhoodGroup.name = 'neighborhood-pendopo-nusantara';
  pendopoNeighborhoodGroup.visible = false;
  const nbJogloTileMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x9a3412 }));
  const nbJogloWoodMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x5c3419 }));
  const nbJogloBaseGeo = trackNeighborhood(new THREE.BoxGeometry(6.6, 0.7, 6.2));
  const nbJogloBodyGeo = trackNeighborhood(new THREE.BoxGeometry(5.0, 2.5, 4.6));
  const nbJogloRoofLowGeo = trackNeighborhood(new THREE.ConeGeometry(5.2, 2.0, 4));
  const nbJogloRoofTopGeo = trackNeighborhood(new THREE.ConeGeometry(2.8, 2.3, 4));
  const nbJogloGlowGeo = trackNeighborhood(new THREE.BoxGeometry(5.12, 0.9, 4.72));
  [
    [-38, -28, 0.52, 0.96],
    [-45, 1.5, 0.12, 0.92],
    [-48, 26, 3.02, 0.9],
    [-26, 44, 2.48, 0.9],
  ].forEach(([px, pz, rotY, sc]) => {
    const jg = new THREE.Group();
    jg.position.set(px, 0, pz);
    jg.rotation.y = rotY;
    jg.scale.setScalar(sc);
    const base = new THREE.Mesh(nbJogloBaseGeo, nbJogloWoodMat);
    base.position.y = 0.35;
    jg.add(base);
    const body = new THREE.Mesh(nbJogloBodyGeo, nbJogloWoodMat);
    body.position.y = 1.95;
    jg.add(body);
    const glow = new THREE.Mesh(nbJogloGlowGeo, neighborWarmGlowMat);
    glow.position.y = 2.05;
    jg.add(glow);
    const roofLow = new THREE.Mesh(nbJogloRoofLowGeo, nbJogloTileMat);
    roofLow.position.y = 4.15;
    roofLow.rotation.y = Math.PI / 4;
    jg.add(roofLow);
    const roofTop = new THREE.Mesh(nbJogloRoofTopGeo, nbJogloTileMat);
    roofTop.position.y = 6.05;
    roofTop.rotation.y = Math.PI / 4;
    jg.add(roofTop);
    pendopoNeighborhoodGroup.add(jg);
  });
  standardEnvGroup.add(pendopoNeighborhoodGroup);

  const studioNeighborhoodGroup = new THREE.Group();
  studioNeighborhoodGroup.name = 'neighborhood-studio-bengkel';
  studioNeighborhoodGroup.visible = false;
  const nbCastleStoneMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0xb8a894 }));
  const nbCastleTrimMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x8d7d6a }));
  const nbCastleBannerMat = trackNeighborhood(new THREE.MeshLambertMaterial({ color: 0x2563eb }));
  const nbTowerShaftGeo = trackNeighborhood(new THREE.CylinderGeometry(2.3, 2.65, 8.2, 8));
  const nbTowerCrownGeo = trackNeighborhood(new THREE.CylinderGeometry(2.8, 2.45, 1.3, 8));
  const nbTowerWinGeo = trackNeighborhood(new THREE.BoxGeometry(0.55, 1.5, 4.9));
  const nbTowerFlagGeo = trackNeighborhood(new THREE.BoxGeometry(1.1, 2.2, 0.12));
  [
    [-38, -32, 0.55, 0.98],
    [-46, 2.5, 0.25, 0.92],
    [-48, 25, 2.95, 0.9],
    [-30, 44, 2.45, 0.9],
  ].forEach(([cx, cz, rotY, sc]) => {
    const wt = new THREE.Group();
    wt.position.set(cx, 0, cz);
    wt.rotation.y = rotY;
    wt.scale.setScalar(sc);
    const shaft = new THREE.Mesh(nbTowerShaftGeo, nbCastleStoneMat);
    shaft.position.y = 4.1;
    wt.add(shaft);
    const crown = new THREE.Mesh(nbTowerCrownGeo, nbCastleTrimMat);
    crown.position.y = 8.75;
    wt.add(crown);
    const slit = new THREE.Mesh(nbTowerWinGeo, neighborWarmGlowMat);
    slit.position.y = 5.6;
    wt.add(slit);
    const banner = new THREE.Mesh(nbTowerFlagGeo, nbCastleBannerMat);
    banner.position.set(0, 6.2, 2.55);
    wt.add(banner);
    studioNeighborhoodGroup.add(wt);
  });
  standardEnvGroup.add(studioNeighborhoodGroup);

  const modelNeighborhoodGroups = {
    'tropis-modern': tropisNeighborhoodGroup,
    'pendopo-nusantara': pendopoNeighborhoodGroup,
    'studio-bengkel': studioNeighborhoodGroup,
  };

  // Pagar Kayu Tradisional Terbuka Keraton khusus `pendopo-nusantara` (tetap menjaga pepohonan & horizon standar)
  const pendopoOpenWoodFenceGroup = new THREE.Group();
  pendopoOpenWoodFenceGroup.name = 'yard-fence-pendopo-open-wood';
  pendopoOpenWoodFenceGroup.visible = false;
  const pendopoFenceWoodMat = new THREE.MeshLambertMaterial({ color: 0x5c3419 });
  const pendopoFenceGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.35,
    metalness: 0.5,
  });
  addFencePerimeterOverlay(pendopoOpenWoodFenceGroup, (grp, seg) => {
    [0.72, 1.46].forEach((ry) => {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(seg.horiz ? seg.len : 0.14, 0.12, seg.horiz ? 0.14 : seg.len),
        pendopoFenceWoodMat
      );
      rail.position.set(seg.x, ry, seg.z);
      grp.add(rail);
    });
    const balusterCount = Math.max(5, Math.floor(seg.len / 1.35));
    for (let i = 0; i < balusterCount; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / balusterCount);
      const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.24, 0.1), pendopoFenceWoodMat);
      baluster.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        0.92,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(baluster);
    }
  });
  [
    [-14.2, 9.5],
    [14.2, 9.5],
    [-14.2, -16.8],
    [14.2, -16.8],
  ].forEach(([px, pz]) => {
    const capFinial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), pendopoFenceGoldMat);
    capFinial.position.set(px, 2.12, pz);
    capFinial.rotation.y = Math.PI / 4;
    pendopoOpenWoodFenceGroup.add(capFinial);
  });
  standardEnvGroup.add(pendopoOpenWoodFenceGroup);

  // Mahkota merlon batu hangat di atas pagar keliling khusus `studio-bengkel` (Kastil Batu Kreatif — v2.7.3)
  const castleFenceMerlonsGroup = new THREE.Group();
  castleFenceMerlonsGroup.name = 'yard-fence-castle-merlons';
  castleFenceMerlonsGroup.visible = false;
  const castleFenceStoneMat = new THREE.MeshLambertMaterial({ color: 0xcbb99e });
  addFencePerimeterOverlay(castleFenceMerlonsGroup, (grp, seg) => {
    const count = Math.max(4, Math.floor(seg.len / 2.2));
    for (let i = 0; i < count; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / count);
      const merlon = new THREE.Mesh(
        new THREE.BoxGeometry(seg.horiz ? 0.72 : 0.3, 0.34, seg.horiz ? 0.3 : 0.72),
        castleFenceStoneMat
      );
      merlon.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        1.85,
        seg.horiz ? seg.z : seg.z + offset
      );
      grp.add(merlon);
    }
  });
  standardEnvGroup.add(castleFenceMerlonsGroup);

  // 4 Tiang Lentera Halaman Hangat (depan dekat papan taman & halaman belakang, menyala saat Sore/Malam)
  const yardLanternPostMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const yardLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.18,
    roughness: 0.25,
  });
  [
    [-2.05, 5.4],
    [2.05, 5.4],
    [-4.8, -13.6],
    [4.8, -13.6],
  ].forEach(([lx, lz]) => {
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.85, 6), yardLanternPostMat);
    lPost.position.set(lx, 0.92, lz);
    standardEnvGroup.add(lPost);

    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), yardLanternPostMat);
    lCap.position.set(lx, 2.08, lz);
    standardEnvGroup.add(lCap);

    const lOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), yardLanternMat);
    lOrb.position.set(lx, 1.88, lz);
    standardEnvGroup.add(lOrb);
  });

  const yardNightLight = new THREE.PointLight(0xffd494, 0, 18);
  yardNightLight.position.set(-1.4, 2.65, 5.4);
  standardEnvGroup.add(yardNightLight);

  // Cincin Panorama Horizon 360° Prosedural (pantai / sawah / kota — 1 mesh ringan, 0 beban per-frame)
  const horizonRing = createHorizonRing();
  standardEnvGroup.add(horizonRing.mesh);

  // 5 Lambang Portal Elemen Pulau Maluku di ujung horizon 4 arah mata angin + Andromeda di zenith (v2.3)
  const elementHorizonPortals = createElementHorizonPortals(interactiveObjects);
  scene.add(elementHorizonPortals.container);

  // Megastruktur Samar Penunjuk Arah Utara (`z = -142`, bebas kolisi & raycaster, tampil di tema beratmosfer Bumi — v2.8.0)
  const northMegastructure = createNorthMegastructure();
  scene.add(northMegastructure.container);

  // Sistem Musim & Cuaca Prosedural Ringan (1 draw call THREE.Points, patuh Smart Eco Mode & isolasi game — v2.8.0)
  const weatherEffect = createSceneWeatherEffect(scene);

  // Lanskap horizon minim-void (teluk laut timur, bukit jauh, & awan) untuk tema standar
  const standardHorizon = buildStandardHorizonScenery();
  standardEnvGroup.add(standardHorizon.group);

  // Dekorasi visual modular (rumput, satwa, awan, air, bayangan blob) — 0 dampak ke klik/data
  const worldAmbient = createWorldAmbient({
    sceneParent: standardEnvGroup,
    grassMesh: grass,
    outerGroundMesh: outerGround,
    eastSeaMesh: standardHorizon.eastSea,
  });
  const themeWorldFill = createThemeWorldFill(scene);

  // Lingkungan 4 tema khusus modular (`balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`)
  const themeEnvironments = buildThemeEnvironments(
    scene,
    walkableObjects,
    interactiveObjects,
    registerInteractiveGroup
  );

  // 3. Bangunan Rumah 2 Lantai + Sub-Model Daratan Kontras (`tropis-modern`, `pendopo-nusantara`, `studio-bengkel`, dst.)
  const {
    house,
    wallMat,
    roofMat,
    baseRoof,
    houseFloor,
    porchFloor,
    floor2Deck,
    rug,
    floor2Rug,
    standardHouseWindowsGroup,
    houseSignBoard,
    floor2FrontSolidWall,
    floor2FrontWindowGroup,
    standardFloor2GalleryGroup,
    naikAtapPortal,
    lt2ExplorePortal,
    rooftopDownPortals,
    rooftopWarmStripMat,
    lt2CoveLightMat,
    lt2PortalCyanMat,
    shipSuperstructureGroup,
    shipRadarSpinner,
    shipUpperFlag,
    shipPortRedLanternMat,
    shipStarboardGreenLanternMat,
    shipMastBeaconMat,
    shipConsoleGlowMat,
    underwaterHabitatGroup,
    aquaNaikDomePortal,
    aquaExplorePortal,
    aquaSonarBeaconMat,
    aquaAirlockBubbleGeo,
    airlockBubbleSpeeds,
    aquaStatusGreenMat,
    aquaGalleyExtPortal,
    aquaGalleyIntPortal,
    aquaEscapePodExtPortal,
    aquaEscapePodIntPortal,
    spaceStationGroup,
    spaceOrbitalExteriorGroup,
    spaceNaikCupolaPortal,
    spaceExplorePortal,
    spaceSolarWingPivots,
    spaceDishPivot,
    spaceNavRedMat,
    spaceNavGreenMat,
    spaceNavAmberMat,
    spaceGalleyExtPortal,
    spaceGalleyIntPortal,
    spaceShuttleExtPortal,
    spaceShuttleIntPortal,
    balloonAirshipGroup,
    balloonNaikDeckPortal,
    balloonExplorePortal,
    balloonBurnerLeverLt2,
    balloonBurnerLeverLt3,
    balloonRudderWheelPivot,
    burnerFlameRoot,
    flameCores,
    flameTongues,
    mergedOuterPlume,
    balloonEmberGeo,
    emberSpeeds,
    emberPhases,
    balloonBurnerLight,
    balloonInnerGlowMat,
    balloonThroatSkirtMat,
    balloonEnvelopePivot,
    balloonGlassGlowMat,
    balloonNavRedMat,
    balloonNavGreenMat,
    balloonNavAmberMat,
    getBalloonBurnerState,
    toggleBalloonBurnerMode,
    emblemSignMat,
    glassMat,
    studioGlassMat,
    modPanGlassMat,
    pendopoLanternGlowMat,
    castleTorchGlowMat,
    sawahLanternGlowMat,
    cabinGlassGlowMat,
    techAccentGlowMat,
    techPortholeGlowMat,
    oasisDomeGlowMat,
    oasisAirlockGlowMat,
    porchBulbMat,
    porchLight,
    interiorLight,
    standardHomeSharedGroup,
    houseModelGroups,
    muralPanelGroup,
    muralMat,
    seamlessLowerWallMaterials,
    kitchenDoorStyles,
    kitchenDoorPortal,
    kitchenInnerDoorPortal,
    houseDisposables,
    floor2RoomDoors,
    frontDoorThemeOverlays,
    extSpaceLedMat,
    naikLantai2Portal,
    turunLantai1Portal,
  } = buildHouse(walkableObjects, obstacleObjects, interactiveObjects, floatingSprites);
  scene.add(house);

  // 3a. Garasi Samping Interaktif (Khusus Rumah Standar -> masuk ke Interior Ruang Garasi & Bengkel Pribadi — v2.7.2)
  const garageGroup = new THREE.Group();
  garageGroup.name = 'house-side-garage';
  garageGroup.position.set(8.1, 0, -4.0);

  const garageWall = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.25, 5.6), wallMat);
  garageWall.position.set(0, 1.625, 0);
  garageGroup.add(garageWall);
  obstacleObjects.push(garageWall);

  const garageRoofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(4.55, 0.28, 6.0),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  garageRoofTrim.position.set(0.08, 3.36, 0.08);
  garageGroup.add(garageRoofTrim);

  // Pelataran driveway kecil di depan garasi (walkable)
  const garageApron = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 5.2),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  garageApron.position.set(0, 0.015, 5.4);
  garageApron.userData.walkable = true;
  garageGroup.add(garageApron);
  walkableObjects.push(garageApron);

  // Pintu Gulung Garasi Interaktif (Rolling Door) menghadap +Z dengan pemisahan kedalaman anti z-fighting
  const garageDoorHitGroup = new THREE.Group();
  garageDoorHitGroup.position.set(0, 0, 2.82);

  const garageDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.18, 2.52, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 })
  );
  garageDoorFrame.position.set(0, 1.26, 0);
  garageDoorHitGroup.add(garageDoorFrame);

  const garageDoorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 2.26, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.25 })
  );
  garageDoorPanel.position.set(0, 1.15, 0.09);
  garageDoorHitGroup.add(garageDoorPanel);

  const garageSlatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55 });
  for (let i = 0; i < 6; i += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.045, 0.03), garageSlatMat);
    slat.position.set(0, 0.36 + i * 0.34, 0.135);
    garageDoorHitGroup.add(slat);
  }

  // Hitbox DoubleSide lega menonjol di depan pintu garasi agar klik jarak dekat/jauh di PC & HP selalu responsif
  const garageHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 2.75, 0.52),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  garageHitbox.position.set(0, 1.38, 0.28);
  garageDoorHitGroup.add(garageHitbox);

  const garageSignLabel = createFloatingLabel('🚗 Garasi & Bengkel Pribadi', '#38bdf8');
  garageSignLabel.position.set(0, 3.85, 0.45);
  garageSignLabel.scale.set(2.8, 0.62, 1);
  garageSignLabel.userData.baseY = 3.85;
  garageSignLabel.userData.phase = 1.9;
  garageDoorHitGroup.add(garageSignLabel);
  floatingSprites.push(garageSignLabel);

  const garagePortal = registerInteractiveGroup(garageDoorHitGroup, {
    id: 'garasi-pribadi',
    type: 'garage',
    label: '🚗 Masuk Ruang Garasi & Bengkel Pribadi',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
  garagePortal.userData.labelSprite = garageSignLabel;
  garageGroup.add(garagePortal);
  interactiveObjects.push(garagePortal);
  scene.add(garageGroup);

  // 4. Pintu Gerbang, 3 Objek Penyimpanan, 2 Portal Benda Langit, 4 Portal Horizon/Basement, & Portal Kembali
  const gerbang = buildPortalGate(floatingSprites);
  const rakUtama = buildRakUtama(floatingSprites);
  const mejaKerja = buildMejaKerja(floatingSprites);
  const papanTaman = buildPapanTaman(floatingSprites);
  const { bulanPortal, planetPortal } = buildCelestialPortals();
  const horizonPortals = buildHorizonPortals();
  const returnPortal = buildReturnPortal(floatingSprites);

  scene.add(horizonPortals.container);

  [
    gerbang,
    rakUtama,
    mejaKerja,
    papanTaman,
    bulanPortal,
    planetPortal,
    returnPortal,
  ].forEach((obj) => {
    scene.add(obj);
    interactiveObjects.push(obj);
  });

  [
    horizonPortals.balonPortal,
    horizonPortals.perahuPortal,
    horizonPortals.ujungJalanPortal,
    horizonPortals.basementPortal,
    horizonPortals.dermagaSpotPortal,
  ].forEach((obj) => {
    interactiveObjects.push(obj);
  });

  // 5. Penanda titik tujuan Tap-to-Go, Pion 3D posisi berdiri, & Object Pool jejak panah
  const tapMarker = createTapMarker();
  scene.add(tapMarker);
  const playerPion = createPlayerPion();
  scene.add(playerPion);
  const stepTrail = createStepTrailPool(scene, 12);

  // Properti 3D Perburuan Harta Karun (Tahap 2 Benda Anomali & Tahap 3 Peti Harta Karun) khusus Scene Rumah
  const treasureProps = createTreasurePropManager(scene, interactiveObjects, registerInteractiveGroup);

  // Properti 3D Portabel Perburuan 13 Benda Anomali (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(scene, interactiveObjects, registerInteractiveGroup);

  // Properti 3D Portabel Suaka Yantra Tahap 3 (v2.6 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(scene, interactiveObjects, registerInteractiveGroup);

  // 3 Gerbang Navigasi Pulau: ↩ Peta 3D Pulau & ◀ / ▶ Pindah Spot Melingkar 360° (v2.6.3)
  const islandNavPortals = createIslandNavPortals(
    scene,
    interactiveObjects,
    registerInteractiveGroup,
    { prefix: 'building' }
  );

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    playerPion.position.set(x, floorY, z);
    const ud = playerPion.userData;
    ud.isDroneHighlight = Boolean(isDroneView);
    if (isDroneView) {
      // Lebih menonjol saat dilihat dari Mode Atas (Bird's-Eye View)
      ud.ringMat.opacity = 0.92;
      ud.bodyMat.opacity = 0.78;
      ud.crystalMat.opacity = 0.92;
      playerPion.scale.setScalar(1.22);
    } else {
      // Halus semi-transparan di Mode Jalan agar tidak mengganggu sudut pandang
      ud.ringMat.opacity = 0.65;
      ud.bodyMat.opacity = 0.4;
      ud.crystalMat.opacity = 0.52;
      playerPion.scale.setScalar(0.92);
    }
  }

  // Animasi halus untuk label melayang, penanda Tap-to-Go, Pion 3D, jejak langkah & benda langit
  function updateVisuals(elapsedTime, delta = 0.016, { isIdle = false } = {}) {
    for (const sprite of floatingSprites) {
      sprite.position.y =
        sprite.userData.baseY + Math.sin(elapsedTime * 2.2 + sprite.userData.phase) * 0.08;
    }
    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }

    // Rotasi lambat 2 portal benda langit
    bulanPortal.userData.spinTarget.rotation.y = elapsedTime * 0.14;
    planetPortal.userData.spinTarget.rotation.y = elapsedTime * 0.22;

    // Animasi ringan 3 objek horizon interaktif pada tema standar
    if (horizonPortals.container.visible) {
      horizonPortals.balonPortal.userData.animTarget.position.y =
        Math.sin(elapsedTime * 1.15) * 0.55;
      horizonPortals.balonPortal.userData.animTarget.rotation.y = elapsedTime * 0.18;

      if (horizonPortals.perahuPortal.visible) {
        horizonPortals.perahuPortal.userData.animTarget.position.y =
          Math.sin(elapsedTime * 1.55) * 0.12;
        horizonPortals.perahuPortal.userData.animTarget.rotation.z =
          Math.sin(elapsedTime * 1.25) * 0.045;
      }

      horizonPortals.ujungJalanPortal.userData.animTarget.rotation.y = elapsedTime * 1.6;
      horizonPortals.ujungJalanPortal.userData.animTarget.position.y =
        3.85 + Math.sin(elapsedTime * 2.6) * 0.12;

      horizonPortals.basementPortal.userData.animTarget.position.y =
        1.28 + Math.sin(elapsedTime * 2.8) * 0.1;
      horizonPortals.basementPortal.userData.animTarget.rotation.y = elapsedTime * 1.4;

      if (
        horizonPortals.dermagaSpotPortal.visible &&
        horizonPortals.dermagaSpotPortal?.userData?.animTarget
      ) {
        horizonPortals.dermagaSpotPortal.userData.animTarget.rotation.y = elapsedTime * 0.72;
      }
    }

    // Animasi Tabung Teleportasi Vertikal Lantai 1 <-> Lantai 2 (patuh Smart Eco Mode)
    if (house.visible) {
      const upPhase = (elapsedTime * 0.55) % 1;
      if (naikLantai2Portal.userData.arrowPivot) {
        naikLantai2Portal.userData.arrowPivot.position.y = 1.34 + Math.sin(elapsedTime * 2.8) * 0.1;
        naikLantai2Portal.userData.arrowPivot.rotation.y = elapsedTime * 1.2;
      }
      if (naikLantai2Portal.userData.pulseRing) {
        naikLantai2Portal.userData.pulseRing.position.y = 0.34 + upPhase * 2.08;
        naikLantai2Portal.userData.pulseRing.material.opacity = Math.sin(upPhase * Math.PI) * 0.78;
      }
      if (turunLantai1Portal.userData.arrowPivot) {
        turunLantai1Portal.userData.arrowPivot.position.y = 1.34 - Math.sin(elapsedTime * 2.8) * 0.1;
        turunLantai1Portal.userData.arrowPivot.rotation.y = -elapsedTime * 1.2;
      }
      if (turunLantai1Portal.userData.pulseRing) {
        const downPhase = (elapsedTime * 0.55 + 0.5) % 1;
        turunLantai1Portal.userData.pulseRing.position.y = 2.42 - downPhase * 2.08;
        turunLantai1Portal.userData.pulseRing.material.opacity = Math.sin(downPhase * Math.PI) * 0.78;
      }
    }

    // Animasi Radar & Bendera Upper Deck pada `perahu-laut` (patuh Smart Eco Mode: berhenti saat idle)
    if (shipSuperstructureGroup.visible && !isIdle) {
      shipRadarSpinner.rotation.y = elapsedTime * 1.35;
      shipUpperFlag.rotation.y = Math.sin(elapsedTime * 3.1) * 0.24;
    }

    // Animasi Portal Jelajah Lantai 2 pada 7 Rumah Standar (patuh Smart Eco Mode)
    if (standardFloor2GalleryGroup.visible && !isIdle) {
      if (lt2ExplorePortal.userData.innerRing) {
        lt2ExplorePortal.userData.innerRing.rotation.z = -elapsedTime * 0.95;
        lt2ExplorePortal.userData.innerRing.rotation.y = Math.sin(elapsedTime * 1.2) * 0.28;
      }
      if (lt2ExplorePortal.userData.coreMesh) {
        lt2ExplorePortal.userData.coreMesh.rotation.y = elapsedTime * 1.5;
        lt2ExplorePortal.userData.coreMesh.position.y = 1.46 + Math.sin(elapsedTime * 2.4) * 0.08;
      }
    }

    // Animasi Kompleks Habitat Bawah Air (Portal Lt. 2, denyut suar sonar, indikator airlock, & mikro-gelembung — patuh Smart Eco Mode)
    if (underwaterHabitatGroup.visible && !isIdle) {
      if (aquaExplorePortal.userData.innerRing) {
        aquaExplorePortal.userData.innerRing.rotation.z = -elapsedTime * 0.92;
        aquaExplorePortal.userData.innerRing.rotation.y = Math.sin(elapsedTime * 1.1) * 0.25;
      }
      if (aquaExplorePortal.userData.coreMesh) {
        aquaExplorePortal.userData.coreMesh.rotation.y = elapsedTime * 1.45;
        aquaExplorePortal.userData.coreMesh.position.y = 1.46 + Math.sin(elapsedTime * 2.2) * 0.08;
      }
      aquaSonarBeaconMat.emissiveIntensity = 0.78 + Math.sin(elapsedTime * 1.8) * 0.28;
      aquaStatusGreenMat.emissiveIntensity = 0.72 + Math.sin(elapsedTime * 2.4) * 0.26;
      const bAttr = aquaAirlockBubbleGeo?.getAttribute?.('position');
      if (bAttr && airlockBubbleSpeeds) {
        const dtB = Math.min(delta, 0.1);
        for (let bi = 0; bi < airlockBubbleSpeeds.length; bi += 1) {
          let by = bAttr.getY(bi) + airlockBubbleSpeeds[bi] * dtB;
          if (by > 3.55) by = 0.2;
          bAttr.setY(bi, by);
        }
        bAttr.needsUpdate = true;
      }
    }

    // Animasi Stasiun Orbital Luar Angkasa (sayap panel surya, antena parabola, suar navigasi berkedip lambat, & Portal Lt. 2 — patuh Smart Eco Mode)
    if (spaceStationGroup.visible && !isIdle) {
      if (spaceExplorePortal.userData.innerRing) {
        spaceExplorePortal.userData.innerRing.rotation.z = elapsedTime * 0.92;
        spaceExplorePortal.userData.innerRing.rotation.y = Math.sin(elapsedTime * 1.15) * 0.26;
      }
      if (spaceExplorePortal.userData.coreMesh) {
        spaceExplorePortal.userData.coreMesh.rotation.y = -elapsedTime * 1.5;
        spaceExplorePortal.userData.coreMesh.position.y = 1.46 + Math.sin(elapsedTime * 2.3) * 0.08;
      }
      if (spaceOrbitalExteriorGroup.visible) {
        for (const wing of spaceSolarWingPivots) {
          wing.rotation.x = 0.22 + Math.sin(elapsedTime * 0.28) * 0.055;
        }
        spaceDishPivot.rotation.y = Math.sin(elapsedTime * 0.42) * 0.52;
      }
      const blinkWave = 0.5 + 0.5 * Math.sin(elapsedTime * 1.65);
      spaceNavRedMat.emissiveIntensity = 0.35 + blinkWave * 1.05;
      spaceNavGreenMat.emissiveIntensity = 0.35 + (1 - blinkWave) * 1.05;
      spaceNavAmberMat.emissiveIntensity = 0.45 + Math.pow(blinkWave, 2) * 1.15;
    }

    // Animasi Rumah Balon Udara Modern 3 Lantai (Portal Lt. 2, nyala api berlapis, bara hangat,
    // pantulan cahaya mulut balon, roda kemudi, & lampu navigasi langit — patuh penuh Smart Eco Mode)
    if (balloonAirshipGroup.visible && !isIdle) {
      if (balloonExplorePortal.userData.innerRing) {
        balloonExplorePortal.userData.innerRing.rotation.z = -elapsedTime * 0.9;
        balloonExplorePortal.userData.innerRing.rotation.y = Math.sin(elapsedTime * 1.15) * 0.26;
      }
      if (balloonExplorePortal.userData.coreMesh) {
        balloonExplorePortal.userData.coreMesh.rotation.y = elapsedTime * 1.45;
        balloonExplorePortal.userData.coreMesh.position.y = 1.46 + Math.sin(elapsedTime * 2.3) * 0.08;
      }

      const bState = getBalloonBurnerState();
      const boost = bState.isFullBoost;
      const flickerFreq = boost ? 16.0 : 9.2;
      const flickerAmp = boost ? 0.22 : 0.12;
      const baseYScale = boost ? 1.52 : 0.92;
      const baseXZScale = boost ? 1.28 : 0.94;
      const fWave = Math.sin(elapsedTime * flickerFreq) * 0.65 + Math.sin(elapsedTime * (flickerFreq * 1.73)) * 0.35;

      burnerFlameRoot.scale.set(
        baseXZScale * (1 + fWave * 0.08),
        baseYScale * (1 + fWave * flickerAmp),
        baseXZScale * (1 - fWave * 0.06)
      );
      for (let fi = 0; fi < flameCores.length; fi += 1) {
        const phaseF = fi * 1.7;
        flameCores[fi].scale.y = 1 + Math.sin(elapsedTime * (flickerFreq * 1.2) + phaseF) * 0.16;
        flameTongues[fi].scale.y = 1 + Math.cos(elapsedTime * flickerFreq + phaseF) * 0.18;
      }
      mergedOuterPlume.rotation.y = elapsedTime * (boost ? 3.2 : 1.5);

      // Pantulan cahaya hangat ke mulut bawah & rongga dalam balon
      const glowPulse = Math.sin(elapsedTime * (boost ? 7.5 : 3.8)) * (boost ? 0.2 : 0.1);
      balloonInnerGlowMat.emissiveIntensity = (boost ? 1.35 : 0.72) + glowPulse;
      balloonThroatSkirtMat.emissiveIntensity = (boost ? 0.88 : 0.42) + glowPulse * 0.65;
      balloonBurnerLight.intensity = (boost ? 4.0 : 2.2) + glowPulse * 1.6;

      // Napas elastis tipis kubah balon (hanya skala X/Z <= 0.6%, puncak Y tetap terkunci di 31.66m!)
      const breathe = 1 + Math.sin(elapsedTime * (boost ? 2.4 : 1.2)) * (boost ? 0.006 : 0.003);
      balloonEnvelopePivot.scale.set(breathe, 1, breathe);

      // Partikel bara hangat naik vertikal dari nosel ke mulut balon (0 alokasi objek baru)
      const eAttr = balloonEmberGeo.getAttribute('position');
      if (eAttr && emberSpeeds && emberPhases) {
        const dtE = Math.min(delta, 0.1);
        const speedMul = boost ? 1.75 : 1.0;
        for (let ei = 0; ei < emberSpeeds.length; ei += 1) {
          let ey = eAttr.getY(ei) + emberSpeeds[ei] * speedMul * dtE;
          if (ey > 7.95) ey = 2.75;
          const progress = (ey - 2.75) / 5.2;
          const spreadR = 0.16 + progress * (boost ? 0.95 : 0.62);
          const swirlA = emberPhases[ei] + elapsedTime * (boost ? 2.1 : 1.1);
          eAttr.setXYZ(ei, Math.cos(swirlA) * spreadR, ey, Math.sin(swirlA) * spreadR);
        }
        eAttr.needsUpdate = true;
      }

      // Gerak halus roda kemudi & kedipan lampu navigasi langit
      balloonRudderWheelPivot.rotation.z = Math.sin(elapsedTime * 0.65) * 0.16;
      const bNavWave = 0.5 + 0.5 * Math.sin(elapsedTime * 1.8);
      balloonNavRedMat.emissiveIntensity = 0.52 + bNavWave * 0.85;
      balloonNavGreenMat.emissiveIntensity = 0.52 + (1 - bNavWave) * 0.85;
    }

    // Animasi Portal Kembali pada rumah bertema khusus
    if (returnPortal.visible && returnPortal.userData.coreMesh) {
      returnPortal.userData.coreMesh.rotation.y = elapsedTime * 1.8;
      returnPortal.userData.coreMesh.position.y = 1.45 + Math.sin(elapsedTime * 2.5) * 0.09;
    }

    // Animasi lingkungan tema khusus aktif (awan, ombak, lentera gua, gelembung & ikan — patuh Smart Eco Mode)
    themeEnvironments.update(elapsedTime, delta, { isIdle });
    elementHorizonPortals.update(elapsedTime);
    northMegastructure.update(elapsedTime, { isIdle });
    weatherEffect.update(delta, elapsedTime, camera, { isIdle });
    worldAmbient.update(elapsedTime, delta, { isIdle });
    themeWorldFill.update(elapsedTime, delta, { isIdle });
    islandNavPortals.update(elapsedTime, { isIdle });
    treasureProps.update(elapsedTime);
    anomalyProp.update(elapsedTime, { isIdle });
    yantraProp.update(elapsedTime, { isIdle });

    // Animasi Pion 3D melayang lembut di titik berdiri pengguna
    const pud = playerPion.userData;
    pud.crystal.position.y = 0.98 + Math.sin(elapsedTime * 2.8) * 0.08;
    pud.crystal.rotation.y = elapsedTime * 1.4;
    const ringScale = 1 + Math.sin(elapsedTime * 3.0) * 0.08;
    pud.baseRing.scale.set(ringScale, ringScale, 1);

    stepTrail.update(delta);
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getOptimalPixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  window.addEventListener('resize', handleResize);

  const slotGroupsByBaseKey = {
    'rak-utama': rakUtama,
    'meja-kerja': mejaKerja,
    'papan-taman': papanTaman,
  };

  const celestialPortalsById = {
    'bulan-portal': bulanPortal,
    'planet-portal': planetPortal,
  };

  const horizonPortalsById = {
    'balon-portal': horizonPortals.balonPortal,
    'perahu-portal': horizonPortals.perahuPortal,
    'ujung-jalan-portal': horizonPortals.ujungJalanPortal,
    'basement-portal': horizonPortals.basementPortal,
    ...(themeEnvironments.themePortals || {}),
  };

  const allRoomDoors = {
    ...floor2RoomDoors,
    ...(themeEnvironments.roomDoors || {}),
  };

  let activeTerritoryIdForDoors = 'rumah';
  let activeIsLoggedInForDoors = false;

  // State corak dinding, panel mural, & personalisasi pagar anti-error (WebGL-safe dengan dispose bersih)
  let lastWallTexKey = '';
  let activeWallTexture = null;
  let activeMuralTexture = null;
  let activeMuralWrapTexture = null;
  let muralLoadToken = 0;
  let muralTimeoutId = null;
  let muralLoadStatus = { status: 'none', url: '', message: '' };
  let lastMuralRequestedUrl = '';

  let activeFenceTexture = null;
  let activeFenceWrapTexture = null;
  let fenceLoadToken = 0;
  let fenceTimeoutId = null;
  let fenceImageStatus = { status: 'none', url: '', message: '' };
  let lastFenceRequestedUrl = '';
  let currentFenceFallbackColor = DEFAULT_FENCE_COLOR;

  // Kontrol visibilitas cincin horizon, megastruktur Utara, & bintang siklus waktu (tersembunyi bersih di Mode Atas)
  let isHorizonAllowedByEnv = true;
  let isNorthLandmarkAllowedByEnv = true;
  let isStarFieldAllowedByEnv = false;
  let isTopViewActive = false;

  function syncHorizonRingVisibility() {
    horizonRing.mesh.visible = isHorizonAllowedByEnv && !isTopViewActive;
    starField.visible = isStarFieldAllowedByEnv && !isTopViewActive;
    elementHorizonPortals.setTopViewMode(isTopViewActive);
    northMegastructure.setVisible(isNorthLandmarkAllowedByEnv);
    northMegastructure.setTopViewMode(isTopViewActive);
  }

  function applyHouseNightLights(factor = 0, { includeYard = false } = {}) {
    const f = THREE.MathUtils.clamp(Number(factor) || 0, 0, 1);
    if (f <= 0.01) {
      glassMat.color.setHex(0x93c5fd);
      glassMat.emissive.setHex(0xfbbf24);
      glassMat.emissiveIntensity = 0;
      studioGlassMat.color.setHex(0x7dd3fc);
      studioGlassMat.emissive.setHex(0x0284c7);
      studioGlassMat.emissiveIntensity = 0.22;
      if (modPanGlassMat) {
        modPanGlassMat.color.setHex(0xbfe3ff);
        modPanGlassMat.emissive.setHex(0xfde68a);
        modPanGlassMat.emissiveIntensity = 0.28;
      }
      if (pendopoLanternGlowMat) pendopoLanternGlowMat.emissiveIntensity = 0.72;
      if (castleTorchGlowMat) castleTorchGlowMat.emissiveIntensity = 0.65;
      if (sawahLanternGlowMat) sawahLanternGlowMat.emissiveIntensity = 0.68;
      if (cabinGlassGlowMat) {
        cabinGlassGlowMat.color.setHex(0xfde68a);
        cabinGlassGlowMat.emissive.setHex(0xf59e0b);
        cabinGlassGlowMat.emissiveIntensity = 0.4;
      }
      if (techAccentGlowMat) techAccentGlowMat.emissiveIntensity = 0.78;
      if (techPortholeGlowMat) {
        techPortholeGlowMat.color.setHex(0xe0f2fe);
        techPortholeGlowMat.emissive.setHex(0x38bdf8);
        techPortholeGlowMat.emissiveIntensity = 0.48;
      }
      if (oasisDomeGlowMat) oasisDomeGlowMat.emissiveIntensity = 0.45;
      if (oasisAirlockGlowMat) oasisAirlockGlowMat.emissiveIntensity = 0.56;
      if (shipPortRedLanternMat) shipPortRedLanternMat.emissiveIntensity = 0.72;
      if (shipStarboardGreenLanternMat) shipStarboardGreenLanternMat.emissiveIntensity = 0.72;
      if (shipMastBeaconMat) shipMastBeaconMat.emissiveIntensity = 0.82;
      if (shipConsoleGlowMat) shipConsoleGlowMat.emissiveIntensity = 0.65;
      if (balloonGlassGlowMat) {
        balloonGlassGlowMat.color.setHex(0xbfe3ff);
        balloonGlassGlowMat.emissive.setHex(0xfbbf24);
        balloonGlassGlowMat.emissiveIntensity = 0.28;
      }
      if (balloonNavAmberMat) balloonNavAmberMat.emissiveIntensity = 0.92;
      if (rooftopWarmStripMat) rooftopWarmStripMat.emissiveIntensity = 0.72;
      if (lt2CoveLightMat) lt2CoveLightMat.emissiveIntensity = 0.78;
      if (lt2PortalCyanMat) lt2PortalCyanMat.emissiveIntensity = 0.9;
      yardTechGlowMat.emissiveIntensity = 0.7;
      neighborWarmGlowMat.emissiveIntensity = 0.14;
      neighborCyanGlowMat.emissiveIntensity = 0.42;
      neighborMarsGlowMat.emissiveIntensity = 0.2;
      porchBulbMat.emissiveIntensity = 0.15;
      porchLight.intensity = 0;
      yardLanternMat.emissiveIntensity = 0.18;
      yardNightLight.intensity = 0;
      interiorLight.intensity = 1.1;
      return;
    }

    glassMat.color.setHex(f > 0.7 ? 0xfef3c7 : 0xfde68a);
    glassMat.emissive.setHex(0xfbbf24);
    glassMat.emissiveIntensity = 0.22 + f * 0.46;

    studioGlassMat.color.setHex(0xfef3c7);
    studioGlassMat.emissive.setHex(0xf59e0b);
    studioGlassMat.emissiveIntensity = 0.24 + f * 0.44;

    if (modPanGlassMat) {
      modPanGlassMat.color.setHex(0xfef3c7);
      modPanGlassMat.emissive.setHex(0xfbbf24);
      modPanGlassMat.emissiveIntensity = 0.36 + f * 0.52;
    }
    if (pendopoLanternGlowMat) {
      pendopoLanternGlowMat.emissiveIntensity = 0.85 + f * 0.75;
    }
    if (castleTorchGlowMat) {
      castleTorchGlowMat.emissiveIntensity = 0.88 + f * 0.82;
    }
    if (sawahLanternGlowMat) {
      sawahLanternGlowMat.emissiveIntensity = 0.86 + f * 0.78;
    }
    if (cabinGlassGlowMat) {
      cabinGlassGlowMat.color.setHex(0xfef3c7);
      cabinGlassGlowMat.emissive.setHex(0xf59e0b);
      cabinGlassGlowMat.emissiveIntensity = 0.58 + f * 0.72;
    }

    if (techAccentGlowMat) techAccentGlowMat.emissiveIntensity = 0.96 + f * 0.68;
    if (techPortholeGlowMat) {
      techPortholeGlowMat.color.setHex(f > 0.5 ? 0xfef3c7 : 0xbae6fd);
      techPortholeGlowMat.emissive.setHex(f > 0.5 ? 0x38bdf8 : 0x0ea5e9);
      techPortholeGlowMat.emissiveIntensity = 0.72 + f * 0.68;
    }
    if (oasisDomeGlowMat) oasisDomeGlowMat.emissiveIntensity = 0.72 + f * 0.76;
    if (oasisAirlockGlowMat) oasisAirlockGlowMat.emissiveIntensity = 0.78 + f * 0.74;
    if (shipPortRedLanternMat) shipPortRedLanternMat.emissiveIntensity = 1.05 + f * 1.15;
    if (shipStarboardGreenLanternMat) shipStarboardGreenLanternMat.emissiveIntensity = 1.05 + f * 1.15;
    if (shipMastBeaconMat) shipMastBeaconMat.emissiveIntensity = 1.0 + f * 0.95;
    if (shipConsoleGlowMat) shipConsoleGlowMat.emissiveIntensity = 0.85 + f * 0.65;
    if (balloonGlassGlowMat) {
      balloonGlassGlowMat.color.setHex(0xfef3c7);
      balloonGlassGlowMat.emissive.setHex(0xf59e0b);
      balloonGlassGlowMat.emissiveIntensity = 0.42 + f * 0.62;
    }
    if (balloonNavAmberMat) balloonNavAmberMat.emissiveIntensity = 1.1 + f * 0.95;
    if (rooftopWarmStripMat) rooftopWarmStripMat.emissiveIntensity = 0.95 + f * 0.85;
    if (lt2CoveLightMat) lt2CoveLightMat.emissiveIntensity = 0.9 + f * 0.55;
    if (lt2PortalCyanMat) lt2PortalCyanMat.emissiveIntensity = 1.05 + f * 0.55;
    yardTechGlowMat.emissiveIntensity = 0.82 + f * 0.55;
    neighborWarmGlowMat.emissiveIntensity = 0.48 + f * 0.92;
    neighborCyanGlowMat.emissiveIntensity = 0.78 + f * 0.72;
    neighborMarsGlowMat.emissiveIntensity = 0.56 + f * 0.88;

    porchBulbMat.emissiveIntensity = 0.45 + f * 1.05;
    porchLight.intensity = 0.48 + f * 1.18;

    yardLanternMat.emissiveIntensity = includeYard ? 0.4 + f * 1.05 : 0.18;
    yardNightLight.intensity = includeYard ? 0.45 + f * 1.15 : 0;
    interiorLight.intensity = 1.1 + f * 0.48;
  }

  function syncSeamlessLowerWallVisuals() {
    if (!Array.isArray(seamlessLowerWallMaterials) || seamlessLowerWallMaterials.length === 0) return;
    // Prioritas 100% mengikuti tembok pagar personalisasi: URL gambar pagar -> fallback URL mural -> warna pagar aktif
    const wrapTex = activeFenceWrapTexture || activeMuralWrapTexture || null;
    for (const item of seamlessLowerWallMaterials) {
      if (wrapTex) {
        item.mat.map = wrapTex;
        item.mat.color.setHex(0xffffff);
      } else {
        item.mat.map = null;
        item.mat.color.set(currentFenceFallbackColor || item.defaultColorHex);
      }
      item.mat.needsUpdate = true;
    }
  }

  function setTopViewMode(isTopView) {
    isTopViewActive = Boolean(isTopView);
    syncHorizonRingVisibility();
  }

  function clearMuralTimeout() {
    if (muralTimeoutId !== null) {
      window.clearTimeout(muralTimeoutId);
      muralTimeoutId = null;
    }
  }

  function clearFenceTimeout() {
    if (fenceTimeoutId !== null) {
      window.clearTimeout(fenceTimeoutId);
      fenceTimeoutId = null;
    }
  }

  function resetFenceToColorFallback(
    colorHex = currentFenceFallbackColor,
    statusInfo = { status: 'none', url: '', message: '' }
  ) {
    const safeColor = isValidHexColor(colorHex) ? colorHex : DEFAULT_FENCE_COLOR;
    currentFenceFallbackColor = safeColor;
    const prevFenceTex = activeFenceTexture;
    const prevFenceWrapTex = activeFenceWrapTexture;
    activeFenceTexture = null;
    activeFenceWrapTexture = null;
    fencePanelMat.map = null;
    fencePanelMat.color.set(safeColor);
    fencePanelMat.needsUpdate = true;
    prevFenceTex?.dispose();
    prevFenceWrapTex?.dispose();
    fenceImageStatus = statusInfo;
    syncSeamlessLowerWallVisuals();
  }

  function applyFenceStyle(rawFenceColor = '', rawFenceImageUrl = '', { allowImage = true, onReady = null } = {}) {
    const safeColor = isValidHexColor(rawFenceColor) ? rawFenceColor : DEFAULT_FENCE_COLOR;
    currentFenceFallbackColor = safeColor;
    const cleanUrl = String(rawFenceImageUrl || '').trim();
    clearFenceTimeout();

    if (!allowImage || !cleanUrl || !/^https:\/\//i.test(cleanUrl)) {
      fenceLoadToken += 1;
      lastFenceRequestedUrl = '';
      resetFenceToColorFallback(safeColor, { status: 'none', url: '', message: '' });
      return;
    }

    // Jika URL gambar pagar sama & sudah berhasil dimuat, langsung pertahankan tanpa muat ulang
    if (cleanUrl === lastFenceRequestedUrl && activeFenceTexture && fenceImageStatus.status === 'loaded') {
      fencePanelMat.color.setHex(0xffffff);
      fencePanelMat.map = activeFenceTexture;
      fencePanelMat.needsUpdate = true;
      syncSeamlessLowerWallVisuals();
      return;
    }

    lastFenceRequestedUrl = cleanUrl;
    const token = ++fenceLoadToken;
    // Pastikan selama proses muat pagar tampil rapi dengan warna fallback (tidak pernah hitam)
    resetFenceToColorFallback(safeColor, {
      status: 'loading',
      url: cleanUrl,
      message: 'Memuat tekstur gambar pagar...',
    });

    const fallbackQuietly = (reason) => {
      clearFenceTimeout();
      if (token !== fenceLoadToken) return;
      resetFenceToColorFallback(currentFenceFallbackColor, {
        status: 'fallback',
        url: cleanUrl,
        message: reason,
      });
      onReady?.();
    };

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';

      fenceTimeoutId = window.setTimeout(() => {
        img.onload = null;
        img.onerror = null;
        fallbackQuietly('Gambar pagar melebihi batas waktu muat (6 detik) — kembali ke warna pagar bawaan.');
      }, 6000);

      img.onload = () => {
        clearFenceTimeout();
        if (token !== fenceLoadToken) return;
        try {
          const nw = img.naturalWidth || 0;
          const nh = img.naturalHeight || 0;
          if (nw <= 0 || nh <= 0) {
            fallbackQuietly('URL pagar bukan gambar valid — kembali ke warna pagar bawaan.');
            return;
          }

          const cw = 512;
          const ch = 256;
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');

          const imgRatio = nw / nh;
          const canvasRatio = cw / ch;
          let sx = 0;
          let sy = 0;
          let sw = nw;
          let sh = nh;
          if (imgRatio > canvasRatio) {
            sw = nh * canvasRatio;
            sx = (nw - sw) / 2;
          } else {
            sh = nw / canvasRatio;
            sy = (nh - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);

          // Verifikasi anti-tainted canvas (CORS check) sebelum diunggah ke WebGL
          ctx.getImageData(0, 0, 1, 1);

          const tex = new THREE.CanvasTexture(canvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(3, 1);
          tex.needsUpdate = true;

          // Tekstur wrap menyambung 1:1 untuk Pita Dinding Bawah (UV sudah berskala dunia rasio 2:1)
          const wrapTex = new THREE.CanvasTexture(canvas);
          wrapTex.colorSpace = THREE.SRGBColorSpace;
          wrapTex.wrapS = THREE.RepeatWrapping;
          wrapTex.wrapT = THREE.ClampToEdgeWrapping;
          wrapTex.repeat.set(1, 1);
          wrapTex.needsUpdate = true;

          const prevFenceTex = activeFenceTexture;
          const prevFenceWrapTex = activeFenceWrapTexture;
          activeFenceTexture = tex;
          activeFenceWrapTexture = wrapTex;
          fencePanelMat.color.setHex(0xffffff);
          fencePanelMat.map = tex;
          fencePanelMat.needsUpdate = true;
          prevFenceTex?.dispose();
          prevFenceWrapTex?.dispose();

          fenceImageStatus = {
            status: 'loaded',
            url: cleanUrl,
            message: 'Gambar panel pagar & pita dinding bawah aktif.',
          };
          syncSeamlessLowerWallVisuals();
          onReady?.();
        } catch {
          fallbackQuietly(
            'Situs gambar pagar memblokir CORS atau format tidak didukung — otomatis kembali ke warna pagar.'
          );
        }
      };

      img.onerror = () => {
        fallbackQuietly(
          'Gambar pagar gagal dimuat (404 / diblokir CORS) — otomatis kembali ke warna pagar.'
        );
      };

      img.src = cleanUrl;
    } catch {
      fallbackQuietly('URL gambar pagar tidak dapat dimuat — otomatis kembali ke warna pagar.');
    }
  }

  function applyProceduralWallTexture(wallPattern = DEFAULT_WALL_PATTERN, wallColor = '#f1e9da') {
    const cleanPattern = normalizeWallPattern(wallPattern);
    const cleanColor = wallColor || '#f1e9da';
    const nextKey = `${cleanPattern}:${cleanColor.toLowerCase()}`;
    if (nextKey === lastWallTexKey && activeWallTexture) {
      return activeWallTexture;
    }
    lastWallTexKey = nextKey;

    const prevWallTex = activeWallTexture;
    activeWallTexture = createWallPatternTexture(cleanPattern, cleanColor);
    wallMat.color.setHex(0xffffff);
    wallMat.map = activeWallTexture;
    wallMat.needsUpdate = true;

    // Jika mural sedang memakai fallback tekstur dinding, ikut perbarui map-nya
    if (!activeMuralTexture) {
      muralMat.map = activeWallTexture;
      muralMat.needsUpdate = true;
    }
    prevWallTex?.dispose();
    return activeWallTexture;
  }

  function resetMuralToProceduralFallback(statusInfo = { status: 'none', url: '', message: '' }) {
    const prevMuralTex = activeMuralTexture;
    const prevMuralWrapTex = activeMuralWrapTexture;
    activeMuralTexture = null;
    activeMuralWrapTexture = null;
    muralMat.map = activeWallTexture;
    muralMat.needsUpdate = true;
    muralPanelGroup.visible = false;
    prevMuralTex?.dispose();
    prevMuralWrapTex?.dispose();
    muralLoadStatus = statusInfo;
    syncSeamlessLowerWallVisuals();
  }

  function applySafeMuralUrl(rawUrl, { showPanel = false, allowWrap = false, onReady = null } = {}) {
    const cleanUrl = String(rawUrl || '').trim();
    clearMuralTimeout();

    if ((!showPanel && !allowWrap) || !cleanUrl || !/^https:\/\//i.test(cleanUrl)) {
      muralLoadToken += 1;
      lastMuralRequestedUrl = '';
      resetMuralToProceduralFallback({ status: 'none', url: '', message: '' });
      return;
    }

    // Jika URL sama & sudah berhasil dimuat sebelumnya, langsung tampilkan tanpa muat ulang
    if (cleanUrl === lastMuralRequestedUrl && activeMuralTexture && muralLoadStatus.status === 'loaded') {
      muralMat.map = activeMuralTexture;
      muralMat.needsUpdate = true;
      muralPanelGroup.visible = Boolean(showPanel);
      syncSeamlessLowerWallVisuals();
      return;
    }

    lastMuralRequestedUrl = cleanUrl;
    const token = ++muralLoadToken;
    // Pastikan selama proses muat tidak pernah tampil kotak hitam/putih kosong
    resetMuralToProceduralFallback({
      status: 'loading',
      url: cleanUrl,
      message: 'Memuat mural eksterior...',
    });

    const fallbackQuietly = (reason) => {
      clearMuralTimeout();
      if (token !== muralLoadToken) return;
      resetMuralToProceduralFallback({
        status: 'fallback',
        url: cleanUrl,
        message: reason,
      });
      onReady?.();
    };

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';

      muralTimeoutId = window.setTimeout(() => {
        img.onload = null;
        img.onerror = null;
        fallbackQuietly('Mural melebihi batas waktu muat (6 detik) — kembali ke corak dinding bawaan.');
      }, 6000);

      img.onload = () => {
        clearMuralTimeout();
        if (token !== muralLoadToken) return;
        try {
          const nw = img.naturalWidth || 0;
          const nh = img.naturalHeight || 0;
          if (nw <= 0 || nh <= 0) {
            fallbackQuietly('URL bukan gambar yang valid — kembali ke corak dinding bawaan.');
            return;
          }

          const cw = 512;
          const ch = 320;
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          const ctx = canvas.getContext('2d');

          // Cover-crop proporsional agar gambar mural pas tanpa distorsi
          const imgRatio = nw / nh;
          const canvasRatio = cw / ch;
          let sx = 0;
          let sy = 0;
          let sw = nw;
          let sh = nh;
          if (imgRatio > canvasRatio) {
            sw = nh * canvasRatio;
            sx = (nw - sw) / 2;
          } else {
            sh = nw / canvasRatio;
            sy = (nh - sh) / 2;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);

          // Verifikasi ketat anti-tainted canvas (CORS check) sebelum dipasang ke WebGL
          ctx.getImageData(0, 0, 1, 1);

          const tex = new THREE.CanvasTexture(canvas);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;

          const wrapTex = new THREE.CanvasTexture(canvas);
          wrapTex.colorSpace = THREE.SRGBColorSpace;
          wrapTex.wrapS = THREE.RepeatWrapping;
          wrapTex.wrapT = THREE.ClampToEdgeWrapping;
          wrapTex.repeat.set(1, 1);
          wrapTex.needsUpdate = true;

          const prevMural = activeMuralTexture;
          const prevMuralWrap = activeMuralWrapTexture;
          activeMuralTexture = tex;
          activeMuralWrapTexture = wrapTex;
          muralMat.map = tex;
          muralMat.needsUpdate = true;
          muralPanelGroup.visible = Boolean(showPanel);
          prevMural?.dispose();
          prevMuralWrap?.dispose();

          muralLoadStatus = {
            status: 'loaded',
            url: cleanUrl,
            message: 'Mural eksterior aktif.',
          };
          syncSeamlessLowerWallVisuals();
          onReady?.();
        } catch {
          fallbackQuietly(
            'Situs gambar memblokir CORS atau format tidak didukung — otomatis kembali ke corak dinding bawaan.'
          );
        }
      };

      img.onerror = () => {
        fallbackQuietly(
          'Gambar mural gagal dimuat (404 / diblokir CORS) — otomatis kembali ke corak dinding bawaan.'
        );
      };

      img.src = cleanUrl;
    } catch {
      fallbackQuietly('URL mural tidak dapat dimuat — otomatis kembali ke corak dinding bawaan.');
    }
  }

  /**
   * Menyinkronkan visual 3D seluruh pintu kamar (Lantai 2 + Lorong Basement):
   * - Kamar Publik -> terbuka untuk semua pengunjung & pemilik
   * - Kamar Privat -> tertutup/terkunci bagi pengunjung, terbuka bagi pemilik login
   * - Pada wilayah Sekolah:
   *     • `lantai2-publik` -> "Ruang Kelas"
   *     • `lantai2-privat` -> "🗄️ Ruang Loker Murid" (terbuka bagi SEMUA user login) atau "🔐 Ruang Loker Murid (Login)" (belum login)
   */
  function updateRoomDoors(
    roomPrivacy = null,
    isOwner = false,
    territoryId = activeTerritoryIdForDoors,
    isLoggedIn = activeIsLoggedInForDoors
  ) {
    activeTerritoryIdForDoors = territoryId || activeTerritoryIdForDoors || 'rumah';
    activeIsLoggedInForDoors = Boolean(isLoggedIn);
    const territoryCfg = getTerritoryConfig(activeTerritoryIdForDoors);
    const customDoorLabels = territoryCfg?.roomDoorLabels || null;
    const normalized = normalizeRoomPrivacy(roomPrivacy);
    const isSchool = activeTerritoryIdForDoors === 'sekolah';

    for (const [roomId, doorGroup] of Object.entries(allRoomDoors)) {
      const def = ROOM_DEFINITIONS[roomId];
      if (isSchool && roomId === 'lantai2-privat') {
        const loggedIn = Boolean(activeIsLoggedInForDoors);
        updateRoomDoorVisual(doorGroup, {
          isPrivate: !loggedIn,
          canOpen: loggedIn,
          baseLabel: loggedIn ? '🗄️ Ruang Loker Murid' : 'Ruang Loker Murid (Login)',
        });
        continue;
      }

      const isPrivate = normalized[roomId] === 'private';
      const canOpen = !isPrivate || Boolean(isOwner);
      const effectiveLabel =
        (customDoorLabels && customDoorLabels[roomId]) ||
        def?.shortLabel ||
        doorGroup.userData.baseLabel;
      updateRoomDoorVisual(doorGroup, {
        isPrivate,
        canOpen,
        baseLabel: effectiveLabel,
      });
    }
  }

  /**
   * Memperbarui label melayang pada 2 portal benda langit sesuai konfigurasi `portalLangit` rumah.
   */
  function updateCelestialLabels(portalLangit = {}) {
    for (const [portalId, group] of Object.entries(celestialPortalsById)) {
      const cfg = portalLangit?.[portalId];
      const prefix = portalId === 'bulan-portal' ? '🌙 ' : '🪐 ';
      const displayLabel = cfg?.label?.trim()
        ? `${prefix}${cfg.label.trim()}`
        : group.userData.defaultLabel;

      group.userData.label = displayLabel;
      const sprite = group.userData.labelSprite;
      if (sprite?.material) {
        const prevMap = sprite.material.map;
        sprite.material.map = createSkyLabelTexture(displayLabel, group.userData.labelAccent);
        sprite.material.needsUpdate = true;
        prevMap?.dispose();
      }
    }
  }

  /**
   * Memperbarui label melayang pada 3 portal horizon (`balon-portal`, `perahu-portal`, `ujung-jalan-portal`).
   */
  function updateHorizonLabels(portalHorizon = {}) {
    for (const [portalId, group] of Object.entries(horizonPortalsById)) {
      const cfg = portalHorizon?.[portalId];
      const customText = cfg?.label?.trim() || (cfg?.slug ? `Rumah ${cfg.slug}` : '');
      const displayLabel = customText
        ? `${group.userData.labelPrefix}${customText}`
        : group.userData.defaultLabel;

      group.userData.label = displayLabel;
      const sprite = group.userData.labelSprite;
      if (sprite?.material) {
        const prevMap = sprite.material.map;
        sprite.material.map = createSkyLabelTexture(displayLabel, group.userData.labelAccent);
        sprite.material.needsUpdate = true;
        prevMap?.dispose();
      }
    }
  }

  /**
   * Menerapkan tema visual, tema lingkungan modular (`themeId`), & identitas teritori aktif
   * secara real-time tanpa reload halaman.
   */
  function applyHouseTheme(
    { nama, warnaTembok, warnaLangit, fogHex, emblemEmoji },
    territoryId = 'rumah',
    portalLangit = null,
    themeId = DEFAULT_THEME_ID,
    portalHorizon = null,
    roomPrivacy = null,
    isOwner = false,
    {
      houseModel = DEFAULT_STANDARD_HOUSE_MODEL,
      wallPattern = DEFAULT_WALL_PATTERN,
      horizonTheme = DEFAULT_HORIZON_THEME,
      muralUrl = '',
      fenceColor = '',
      fenceImageUrl = '',
      isLoggedIn = false,
      timePhase = 'siang',
      onAsyncVisualReady = null,
    } = {}
  ) {
    const territory = getTerritoryConfig(territoryId);
    const envTheme = getThemeConfig(themeId);

    // Aktifkan lingkungan sesuai tema modular (`standar` vs 5 tema khusus)
    const isSpecialEnv = Boolean(envTheme.hideStandardYard);
    const hideHouse = Boolean(envTheme.hideMainHouse);
    const isStandardHome = !isSpecialEnv && !hideHouse && territory.id === 'rumah';
    const resolvedModelId =
      !hideHouse && territory.id === 'rumah'
        ? resolveHouseModel(envTheme.id, houseModel)
        : DEFAULT_STANDARD_HOUSE_MODEL;

    standardEnvGroup.visible = !isSpecialEnv;
    isHorizonAllowedByEnv = !isSpecialEnv;
    isNorthLandmarkAllowedByEnv = isThemeTimeCycleEligible(envTheme.id);
    const isOpenOutdoorTheme = envTheme.id !== 'gua-basement' && envTheme.id !== 'bawah-air';
    elementHorizonPortals.setVisible(isOpenOutdoorTheme);
    syncHorizonRingVisibility();
    horizonPortals.container.visible = !isSpecialEnv;
    // Sembunyikan properti pesisir (Menara Mercusuar/Dermaga & Perahu Laut) pada 4 model pedalaman (v2.4)
    const isInlandStandardModel = isStandardHome && isInlandStandardHouseModel(resolvedModelId);
    const showCoastalHorizonPortals = !isSpecialEnv && !isInlandStandardModel;
    horizonPortals.perahuPortal.visible = showCoastalHorizonPortals;
    horizonPortals.dermagaSpotPortal.visible = showCoastalHorizonPortals;
    house.visible = !hideHouse;
    standardHomeSharedGroup.visible = isStandardHome;
    garageGroup.visible = isStandardHome;

    // Tampilkan tepat 1 sub-model arsitektur untuk Rumah Standar (non-rumah memakai atap dasar teritori)
    for (const [modelId, modelGroup] of Object.entries(houseModelGroups)) {
      modelGroup.visible = isStandardHome && modelId === resolvedModelId;
    }
    const hasCustomYardModel = Boolean(isStandardHome && houseYardModelGroups[resolvedModelId]);
    for (const [modelId, yardGroup] of Object.entries(houseYardModelGroups)) {
      yardGroup.visible = isStandardHome && modelId === resolvedModelId;
    }
    for (const [modelId, nbGroup] of Object.entries(modelNeighborhoodGroups)) {
      nbGroup.visible = isStandardHome && modelId === resolvedModelId;
    }
    defaultYardDecorGroup.visible = !isSpecialEnv && !hasCustomYardModel;
    standardHorizon.group.visible = !isSpecialEnv && !hasCustomYardModel;

    // Pagar luar terbuka bebas z-fighting untuk model berpita dinding bawah menyambung (`pendopo-nusantara`, `sawah-kebun`, `kabin-pegunungan`, `kota-teknologi`, & `oasis-gurun`)
    const isTropisStandard = isStandardHome && resolvedModelId === 'tropis-modern';
    const isPendopoStandard = isStandardHome && resolvedModelId === 'pendopo-nusantara';
    const isCastleStandard = isStandardHome && resolvedModelId === 'studio-bengkel';
    const isSawahStandard = isStandardHome && resolvedModelId === 'sawah-kebun';
    const isCabinStandard = isStandardHome && resolvedModelId === 'kabin-pegunungan';
    const isTechStandard = isStandardHome && resolvedModelId === 'kota-teknologi';
    const isOasisStandard = isStandardHome && resolvedModelId === 'oasis-gurun';
    const usesOpenPerimeterFence =
      isPendopoStandard || isSawahStandard || isCabinStandard || isTechStandard || isOasisStandard;
    solidFenceUpperGroup.visible = !usesOpenPerimeterFence;
    pendopoOpenWoodFenceGroup.visible = isPendopoStandard;
    castleFenceMerlonsGroup.visible = isCastleStandard;

    // Seluruh 7 model Rumah Standar memiliki siluet atap khususnya sendiri; `perahu-laut` melepas atap tertutup menjadi Upper Deck 360° (v2.9.0);
    // `bawah-air` (kompleks tabung & kubah bertekanan), `luar-angkasa` (stasiun habitat orbital + kupola — v2.9.2),
    // dan `balon-angkasa` (Gondola Balon Udara Modern 3 Lantai — v2.9.7) 100% bebas atap, pelat lantai, karpet, & jendela rumah darat standar.
    const isPerahuLaut = !hideHouse && envTheme.id === 'perahu-laut';
    const isUnderwater = !hideHouse && envTheme.id === 'bawah-air';
    const isSpaceStation = !hideHouse && envTheme.id === 'luar-angkasa';
    const isBalonAngkasa = !hideHouse && envTheme.id === 'balon-angkasa';
    baseRoof.visible =
      !hideHouse && !isSpaceStation && !isUnderwater && !isPerahuLaut && !isBalonAngkasa && !isStandardHome;
    standardHouseWindowsGroup.visible = !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    // Sembunyikan pelat lantai & karpet standar rumah saat dek tematik aktif -> 0 bidang koplanar & 0 z-fighting di Lt. 1–2!
    houseFloor.visible = !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    // Sembunyikan porchFloor dasar pada `studio-bengkel` agar 0 bidang koplanar dengan `castlePorchDeck` (v2.9.3)
    porchFloor.visible = !isCastleStandard;
    floor2Deck.visible = !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    rug.visible = !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    floor2Rug.visible = !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    floor2FrontSolidWall.visible = !isPerahuLaut && !isBalonAngkasa;
    floor2FrontWindowGroup.visible = !isPerahuLaut && !isUnderwater && !isSpaceStation && !isBalonAngkasa;
    standardFloor2GalleryGroup.visible = isStandardHome;
    shipSuperstructureGroup.visible = isPerahuLaut;
    underwaterHabitatGroup.visible = isUnderwater;
    spaceStationGroup.visible = isSpaceStation;
    spaceOrbitalExteriorGroup.visible = isSpaceStation && resolvedModelId === 'kubah-bulan';
    balloonAirshipGroup.visible = isBalonAngkasa;
    // v2.9.3: Khusus `tropis-modern`, pasang papan identitas di muka fasad balkon cantilever depan
    // (y=4.42, z=2.24, scale 0.94×0.78 -> Y 3.858..4.982, Z 2.17..2.31, +4.5cm di depan balconyDeck z=2.125)
    // agar 100% utuh, jelas terbaca, & bebas terpotong atap/balkon dari jarak dekat maupun jauh.
    houseSignBoard.position.set(
      0,
      isPerahuLaut
        ? 3.22
        : isUnderwater || isSpaceStation
          ? 4.18
          : isBalonAngkasa
            ? 3.88
            : isTropisStandard
              ? 4.42
              : 3.88,
      isUnderwater || isSpaceStation ? 3.48 : isBalonAngkasa ? 0.38 : isTropisStandard ? 2.24 : 0.26
    );
    houseSignBoard.scale.set(
      isUnderwater || isSpaceStation ? 0.92 : isBalonAngkasa ? 0.94 : isTropisStandard ? 0.94 : 1,
      isPerahuLaut
        ? 0.86
        : isUnderwater || isSpaceStation
          ? 0.8
          : isBalonAngkasa
            ? 0.82
            : isTropisStandard
              ? 0.78
              : 1,
      1
    );
    turunLantai1Portal.position.set(
      isPerahuLaut ? -4.1 : isStandardHome || isUnderwater || isSpaceStation || isBalonAngkasa ? -3.85 : 0,
      4.2,
      isPerahuLaut || isStandardHome || isUnderwater || isSpaceStation || isBalonAngkasa ? -1.65 : -1.4
    );
    if (naikAtapPortal?.userData) {
      const rooftopMeta = getHouseRooftopProfile(resolvedModelId);
      naikAtapPortal.userData.label = `🪜 Naik Tangga Rahasia ke ${rooftopMeta.title} (Lt. 3)`;
    }
    garageRoofTrim.visible = false;

    // Sinkronkan gaya Pintu Dapur Lantai 1 & Label Garasi sesuai model rumah aktif
    if (kitchenDoorStyles) {
      const styledKeys = [
        'tropis-modern',
        'pendopo-nusantara',
        'studio-bengkel',
        'sawah-kebun',
        'kota-teknologi',
        'kabin-pegunungan',
        'oasis-gurun',
      ];
      let matchedStyle = false;
      for (const k of styledKeys) {
        const showStyle = isStandardHome && resolvedModelId === k;
        if (kitchenDoorStyles[k]) {
          kitchenDoorStyles[k].visible = showStyle;
          if (showStyle) matchedStyle = true;
        }
      }
      if (kitchenDoorStyles.default) {
        kitchenDoorStyles.default.visible = isStandardHome && !matchedStyle;
      }
    }
    const kitchenLabelConfigByModel = {
      'pendopo-nusantara': {
        shortText: '🍲 Dapur Pawon Lt. 1',
        hoverLabel: '🍲 Masuk Dapur Pawon Lantai 1',
        accent: '#f59e0b',
      },
      'studio-bengkel': {
        shortText: '🏰 Dapur Kastil Lt. 1',
        hoverLabel: '🏰 Masuk Dapur Kastil Lantai 1',
        accent: '#60a5fa',
      },
      'sawah-kebun': {
        shortText: '🔥 Dapur Tungku Lt. 1',
        hoverLabel: '🔥 Masuk Dapur Tungku Lantai 1',
        accent: '#a3e635',
      },
      'kota-teknologi': {
        shortText: '🛸 Dapur Sintesis Lt. 1',
        hoverLabel: '🛸 Masuk Dapur Sintesis Lantai 1',
        accent: '#22d3ee',
      },
      'kabin-pegunungan': {
        shortText: '🪵 Dapur Kabin Lt. 1',
        hoverLabel: '🪵 Masuk Dapur Kabin Lantai 1',
        accent: '#34d399',
      },
      'oasis-gurun': {
        shortText: '🏜️ Dapur Habitat Lt. 1',
        hoverLabel: '🏜️ Masuk Dapur Habitat Lantai 1',
        accent: '#fbbf24',
      },
    };
    const activeKitchenCfg =
      (isStandardHome && kitchenLabelConfigByModel[resolvedModelId]) || {
        shortText: '🍳 Dapur Lantai 1',
        hoverLabel: '🍳 Masuk Ruang Dapur Lantai 1',
        accent: '#fb923c',
      };
    if (kitchenDoorPortal?.userData?.labelSprite?.material) {
      if (kitchenDoorPortal.userData.lastLabelText !== activeKitchenCfg.shortText) {
        const prevMap = kitchenDoorPortal.userData.labelSprite.material.map;
        kitchenDoorPortal.userData.labelSprite.material.map = createFloatingLabelTexture(
          activeKitchenCfg.shortText,
          activeKitchenCfg.accent
        );
        kitchenDoorPortal.userData.labelSprite.material.needsUpdate = true;
        prevMap?.dispose();
        kitchenDoorPortal.userData.lastLabelText = activeKitchenCfg.shortText;
      }
      kitchenDoorPortal.userData.label = activeKitchenCfg.hoverLabel;
    }

    const garageLabelConfigByModel = {
      'pendopo-nusantara': {
        shortText: '🏛️ Paviliun Garasi & Kendaraan',
        hoverLabel: '🏛️ Masuk Paviliun Garasi & Kendaraan',
        accent: '#f59e0b',
      },
      'studio-bengkel': {
        shortText: '🏰 Gudang Kereta & Garasi',
        hoverLabel: '🏰 Masuk Gudang Kereta & Garasi Kastil',
        accent: '#60a5fa',
      },
      'sawah-kebun': {
        shortText: '🌾 Lumbung Alat & Garasi',
        hoverLabel: '🌾 Masuk Lumbung Alat & Garasi Sawah',
        accent: '#a3e635',
      },
      'kota-teknologi': {
        shortText: '🛸 Garasi Hover & Kapsul',
        hoverLabel: '🛸 Masuk Garasi Hover & Kapsul',
        accent: '#22d3ee',
      },
      'kabin-pegunungan': {
        shortText: '🪵 Gudang Kayu & Garasi',
        hoverLabel: '🪵 Masuk Gudang Kayu & Garasi Kabin',
        accent: '#34d399',
      },
      'oasis-gurun': {
        shortText: '🏜️ Garasi Rover Gurun',
        hoverLabel: '🏜️ Masuk Garasi Rover Gurun',
        accent: '#fbbf24',
      },
    };
    const activeGarageCfg =
      (isStandardHome && garageLabelConfigByModel[resolvedModelId]) || {
        shortText: '🚗 Garasi & Bengkel Pribadi',
        hoverLabel: '🚗 Masuk Ruang Garasi & Bengkel Pribadi',
        accent: '#38bdf8',
      };
    if (garagePortal?.userData?.labelSprite?.material) {
      if (garagePortal.userData.lastLabelText !== activeGarageCfg.shortText) {
        const prevMap = garagePortal.userData.labelSprite.material.map;
        garagePortal.userData.labelSprite.material.map = createFloatingLabelTexture(
          activeGarageCfg.shortText,
          activeGarageCfg.accent
        );
        garagePortal.userData.labelSprite.material.needsUpdate = true;
        prevMap?.dispose();
        garagePortal.userData.lastLabelText = activeGarageCfg.shortText;
      }
      garagePortal.userData.label = activeGarageCfg.hoverLabel;
    }

    gerbang.visible = !hideHouse;
    rakUtama.visible = !hideHouse;
    mejaKerja.visible = !hideHouse;
    papanTaman.visible = !hideHouse;
    returnPortal.visible = isSpecialEnv && !hideHouse;
    // Distribusi portal kembali di `luar-angkasa` agar tidak menumpuk di depan pintu masuk
    if (envTheme.id === 'luar-angkasa') {
      returnPortal.position.set(-8.8, 0, 3.6);
      returnPortal.rotation.y = Math.PI / 2;
    } else {
      returnPortal.position.set(4.1, 0, 5.6);
      returnPortal.rotation.y = -0.42;
    }
    themeEnvironments.setActiveTheme(envTheme.id, resolvedModelId);

    // Sinkronkan identitas pintu Lantai 2 & lis pintu masuk eksterior sesuai tema / sub-model aktif (v2.2 & v2.4)
    Object.values(floor2RoomDoors).forEach((doorGroup) => {
      applyRoomDoorThemeStyle(doorGroup, envTheme.id, resolvedModelId);
    });
    const activeFrontDoorStyle =
      envTheme.id === 'standar'
        ? frontDoorThemeOverlays[resolvedModelId]
          ? resolvedModelId
          : 'standar'
        : envTheme.id;
    for (const [styleKey, overlayGrp] of Object.entries(frontDoorThemeOverlays)) {
      overlayGrp.visible = !hideHouse && territory.id === 'rumah' && styleKey === activeFrontDoorStyle;
    }
    if (envTheme.id === 'luar-angkasa' && extSpaceLedMat) {
      const spaceDoorLedHex =
        resolvedModelId === 'planet-alien'
          ? 0x2dd4bf
          : resolvedModelId === 'dataran-terbang'
            ? 0xfacc15
            : 0x38bdf8;
      extSpaceLedMat.color.setHex(spaceDoorLedHex);
      extSpaceLedMat.emissive.setHex(spaceDoorLedHex);
    }

    // Warna aksen Tabung Teleportasi Vertikal adaptif mengikuti tema & sub-model rumah aktif
    const tubePaletteByTheme = {
      standar:
        resolvedModelId === 'kota-teknologi'
          ? { primaryHex: 0x22d3ee, ringHex: 0x38bdf8, labelHex: '#22d3ee' }
          : resolvedModelId === 'oasis-gurun'
            ? { primaryHex: 0xf59e0b, ringHex: 0xfde68a, labelHex: '#fbbf24' }
            : resolvedModelId === 'kabin-pegunungan'
              ? { primaryHex: 0x10b981, ringHex: 0xf59e0b, labelHex: '#34d399' }
              : { primaryHex: 0x34d399, ringHex: 0xfbbf24, labelHex: '#34d399' },
      'luar-angkasa':
        resolvedModelId === 'planet-alien'
          ? { primaryHex: 0x2dd4bf, ringHex: 0xe879f9, labelHex: '#2dd4bf' }
          : resolvedModelId === 'dataran-terbang'
            ? { primaryHex: 0xfacc15, ringHex: 0x38bdf8, labelHex: '#facc15' }
            : { primaryHex: 0x38bdf8, ringHex: 0x67e8f9, labelHex: '#38bdf8' },
      'bawah-air': { primaryHex: 0x22d3ee, ringHex: 0x67e8f9, labelHex: '#22d3ee' },
      'perahu-laut': { primaryHex: 0xf59e0b, ringHex: 0xfde68a, labelHex: '#fbbf24' },
      'balon-angkasa': { primaryHex: 0xf59e0b, ringHex: 0xfde68a, labelHex: '#fbbf24' },
      'gua-basement': { primaryHex: 0xf59e0b, ringHex: 0xfde68a, labelHex: '#fbbf24' },
    };
    const activeTubePalette =
      tubePaletteByTheme[envTheme.id] || tubePaletteByTheme.standar;

    const applyTubePalette = (tubePortal, labelText, interactiveLabel) => {
      if (!tubePortal?.userData) return;
      tubePortal.userData.highlightColor = activeTubePalette.primaryHex;
      tubePortal.userData.label = interactiveLabel;
      const mats = tubePortal.userData.tubeMaterials;
      if (mats) {
        mats.primaryMats.forEach((m) => {
          m.color.setHex(activeTubePalette.primaryHex);
          m.emissive.setHex(activeTubePalette.primaryHex);
        });
        mats.ringMats.forEach((m) => {
          m.color.setHex(activeTubePalette.ringHex);
          m.emissive.setHex(activeTubePalette.ringHex);
        });
      }
      tubePortal.userData.highlightMeshes?.forEach((mesh) => {
        if (mesh.material?.emissive) {
          mesh.userData.baseEmissive = mesh.material.emissive.clone();
        }
      });
      if (tubePortal.userData.labelSprite?.material) {
        const prevMap = tubePortal.userData.labelSprite.material.map;
        tubePortal.userData.labelSprite.material.map = createFloatingLabelTexture(
          labelText,
          territory.id === 'sekolah' ? '#38bdf8' : activeTubePalette.labelHex
        );
        tubePortal.userData.labelSprite.material.needsUpdate = true;
        prevMap?.dispose();
      }
    };

    applyTubePalette(
      naikLantai2Portal,
      territory.id === 'sekolah' ? '⬆️ Teleport Ruang Kelas (Lt. 2)' : '⬆️ Teleport Lantai 2',
      territory.id === 'sekolah'
        ? '⬆️ Tabung Teleportasi ke Ruang Kelas (Lantai 2)'
        : '⬆️ Tabung Teleportasi ke Lantai 2 (Loteng)'
    );
    applyTubePalette(
      turunLantai1Portal,
      '⬇️ Teleport Lantai 1',
      '⬇️ Tabung Teleportasi ke Lantai 1'
    );

    // Portal benda langit disembunyikan di dalam gua tertutup / tabung bawah air agar atmosfer utuh
    const showCelestials = envTheme.id !== 'gua-basement' && envTheme.id !== 'bawah-air';
    bulanPortal.visible = showCelestials;
    planetPortal.visible = showCelestials;

    // Terapkan warna + 6 corak dinding prosedural & panel mural anti-error (khusus Rumah Standar + sabuk bawah `bawah-air`)
    const effectiveWallColor =
      isUnderwater && (!warnaTembok || warnaTembok.toLowerCase() === '#f1e9da')
        ? '#1e3a5f'
        : isSpaceStation && (!warnaTembok || warnaTembok.toLowerCase() === '#f1e9da')
          ? '#cbd5e1'
          : warnaTembok || '#f1e9da';
    const effectiveWallPattern = isStandardHome
      ? normalizeWallPattern(wallPattern)
      : DEFAULT_WALL_PATTERN;
    applyProceduralWallTexture(effectiveWallPattern, effectiveWallColor);
    const allowPersonalWrap = isStandardHome || isUnderwater;
    applySafeMuralUrl(allowPersonalWrap ? muralUrl : '', {
      showPanel: isStandardHome,
      allowWrap: allowPersonalWrap,
      onReady: onAsyncVisualReady,
    });
    const modelDefaultFenceColors = {
      'tropis-modern': '#cbd5e1',
      'pendopo-nusantara': '#8c5a32',
      'studio-bengkel': '#b8a995',
      'sawah-kebun': '#a68b5b',
      'kota-teknologi': '#334155',
      'kabin-pegunungan': '#6b4423',
      'oasis-gurun': '#c98a5b',
    };
    const effectiveFenceColor =
      isStandardHome && !fenceColor && modelDefaultFenceColors[resolvedModelId]
        ? modelDefaultFenceColors[resolvedModelId]
        : isUnderwater
          ? fenceColor ||
            (warnaTembok && warnaTembok.toLowerCase() !== '#f1e9da' ? warnaTembok : '#1e3a5f')
          : isStandardHome
            ? fenceColor
            : '';
    applyFenceStyle(effectiveFenceColor, allowPersonalWrap ? fenceImageUrl : '', {
      allowImage: allowPersonalWrap,
      onReady: onAsyncVisualReady,
    });

    // Tentukan warna tanah/halaman & panorama horizon visual yang selaras dengan sub-model standar (v2.4)
    const modelGroundPalettes = {
      'sawah-kebun': {
        dayGrass: 0x5aa046,
        dayOuter: 0x4b8a3a,
        duskOuter: 0x4e662b,
        nightOuter: 0x1d3421,
        path: 0xc9be9f,
        outerPath: 0xa09172,
      },
      'kota-teknologi': {
        dayGrass: 0x64748b,
        dayOuter: 0x334155,
        duskOuter: 0x252e42,
        nightOuter: 0x0f172a,
        path: 0xe2e8f0,
        outerPath: 0x475569,
      },
      'kabin-pegunungan': {
        dayGrass: 0x3d7349,
        dayOuter: 0x2e5b3a,
        duskOuter: 0x2a4533,
        nightOuter: 0x13261d,
        path: 0x9ca3af,
        outerPath: 0x78716c,
      },
      'oasis-gurun': {
        dayGrass: 0xdfb974,
        dayOuter: 0xd4a65a,
        duskOuter: 0x9c6632,
        nightOuter: 0x362a1d,
        path: 0xe7d2a8,
        outerPath: 0xc9a76e,
      },
    };
    const modelGroundPal = isStandardHome ? modelGroundPalettes[resolvedModelId] || null : null;
    const normalizedSavedHorizon = normalizeHorizonTheme(horizonTheme);
    const effectiveVisualHorizon =
      isStandardHome && normalizedSavedHorizon === DEFAULT_HORIZON_THEME
        ? resolvedModelId === 'sawah-kebun'
          ? 'sawah'
          : resolvedModelId === 'kota-teknologi'
            ? 'kota-teknologi'
            : resolvedModelId === 'kabin-pegunungan'
              ? 'pegunungan'
              : resolvedModelId === 'oasis-gurun'
                ? 'gurun'
                : normalizedSavedHorizon
        : isStandardHome && resolvedModelId === 'kota-teknologi' && normalizedSavedHorizon === 'kota'
          ? 'kota-teknologi'
          : normalizedSavedHorizon;

    if (roofMat && territory.roofHex) {
      roofMat.color.set(territory.roofHex);
    }

    const activeTimePhase = normalizeTimePhase(timePhase);
    const supportsTimeCycle = isThemeTimeCycleEligible(envTheme.id);
    const useTimeCycleOverride =
      supportsTimeCycle && (activeTimePhase === 'sore' || activeTimePhase === 'malam');

    if (useTimeCycleOverride) {
      const preset = TIME_CYCLE_PRESETS[activeTimePhase];
      const baseFogDensity = envTheme.useCustomSky ? envTheme.fogDensity : 0.014;

      horizonRing.setTheme(effectiveVisualHorizon, activeTimePhase);

      const prevSkyMap = skyDomeMat.map;
      skyDomeMat.map = createTriStopSkyTexture(preset.skyTop, preset.skyMid, preset.skyHorizon);
      skyDomeMat.needsUpdate = true;
      prevSkyMap?.dispose();

      scene.background.set(preset.fogHex);
      scene.fog.color.set(preset.fogHex);
      scene.fog.density = baseFogDensity * preset.fogDensityScale;

      isStarFieldAllowedByEnv = preset.starsVisible && showCelestials;
      syncHorizonRingVisibility();

      horizonGlow.visible = preset.horizonGlowVisible && showCelestials;
      horizonGlow.material.color.setHex(preset.horizonGlowTint);
      if (activeTimePhase === 'sore') {
        horizonGlow.position.set(...HORIZON_GLOW_POSITIONS.sore);
      } else {
        horizonGlow.position.set(...HORIZON_GLOW_POSITIONS.siang);
      }

      hemiLight.color.setHex(preset.hemiSky);
      hemiLight.groundColor.setHex(preset.hemiGround);
      hemiLight.intensity = preset.hemiIntensity;
      ambientLight.color.setHex(preset.ambientColor);
      ambientLight.intensity = preset.ambientIntensity;
      sunLight.color.setHex(preset.sunColor);
      sunLight.intensity = preset.sunIntensity;
      sunLight.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);

      if (modelGroundPal) {
        const outerCol = activeTimePhase === 'malam' ? modelGroundPal.nightOuter : modelGroundPal.duskOuter;
        outerGroundMat.color.setHex(outerCol);
        grass.material.color.setHex(activeTimePhase === 'malam' ? modelGroundPal.nightOuter : modelGroundPal.dayGrass);
        pathMat.color.setHex(modelGroundPal.path);
        outerPathMat.color.setHex(modelGroundPal.outerPath);
      } else {
        outerGroundMat.color.setHex(preset.outerGroundHex);
        grass.material.color.setHex(0x5ea352);
        pathMat.color.setHex(0xcbd5e1);
        outerPathMat.color.setHex(0x94a3b8);
      }
      standardHorizon.seaMat.color.setHex(preset.seaHex);
      themeEnvironments.applyTimePhase(activeTimePhase);
      northMegastructure.applyAtmosphere({
        timePhase: activeTimePhase,
        fogColor: scene.fog.color,
      });
      applyHouseNightLights(preset.nightLightFactor, { includeYard: !isSpecialEnv });
    } else {
      const spaceSubAtmosphere =
        envTheme.id === 'luar-angkasa'
          ? resolvedModelId === 'planet-alien'
            ? {
                skyHex: '#0d0626',
                fogHex: '#180b3b',
                fogDensity: 0.0044,
                lighting: {
                  hemiSky: 0x5eead4,
                  hemiGround: 0x2e1065,
                  hemiIntensity: 0.9,
                  ambientColor: 0xe9d5ff,
                  ambientIntensity: 0.48,
                  sunColor: 0x99f6e4,
                  sunIntensity: 1.15,
                },
              }
            : resolvedModelId === 'dataran-terbang'
              ? {
                  skyHex: '#091636',
                  fogHex: '#132654',
                  fogDensity: 0.0038,
                  lighting: {
                    hemiSky: 0xfef08a,
                    hemiGround: 0x1e3a8a,
                    hemiIntensity: 0.94,
                    ambientColor: 0xfffbeb,
                    ambientIntensity: 0.5,
                    sunColor: 0xfde68a,
                    sunIntensity: 1.24,
                  },
                }
              : null
          : null;

      const effectiveSkyHex =
        spaceSubAtmosphere?.skyHex || (envTheme.useCustomSky ? envTheme.skyHex : warnaLangit || '#93c5fd');
      const effectiveFogHex =
        spaceSubAtmosphere?.fogHex || (envTheme.useCustomSky ? envTheme.fogHex : fogHex || effectiveSkyHex);
      const isNight =
        envTheme.forceNight !== null ? envTheme.forceNight : isNightSkyColor(effectiveSkyHex);

      // Sinkronkan cincin panorama horizon 360° (pantai / sawah / kota / visual model) khusus daratan standar
      horizonRing.setTheme(effectiveVisualHorizon, isNight ? 'malam' : 'siang');

      // Perbarui Sky Dome prosedural, kabut eksponensial, bintang malam & pendaran horizon secara real-time
      const prevSkyMap = skyDomeMat.map;
      skyDomeMat.map = createSkyDomeTexture(effectiveSkyHex, effectiveFogHex, isNight);
      skyDomeMat.needsUpdate = true;
      prevSkyMap?.dispose();

      scene.background.set(effectiveFogHex);
      scene.fog.color.set(effectiveFogHex);
      scene.fog.density = spaceSubAtmosphere
        ? spaceSubAtmosphere.fogDensity
        : envTheme.useCustomSky
          ? envTheme.fogDensity
          : isNight
            ? 0.0165
            : 0.014;

      // Tema non-eligible (`luar-angkasa`, `bawah-air`, `gua-basement`) menjaga atmosfer & bintangnya sendiri
      isStarFieldAllowedByEnv = supportsTimeCycle && isNight && showCelestials;
      syncHorizonRingVisibility();

      horizonGlow.visible = !isNight && showCelestials;
      horizonGlow.material.color.setHex(0xffffff);
      horizonGlow.position.set(...HORIZON_GLOW_POSITIONS.siang);
      const compassSunPos = isNight ? SUN_COMPASS_POSITIONS.malam : SUN_COMPASS_POSITIONS.siang;
      sunLight.position.set(compassSunPos[0], compassSunPos[1], compassSunPos[2]);

      const activeCustomLighting = spaceSubAtmosphere?.lighting || envTheme.lighting;
      if (envTheme.useCustomSky && activeCustomLighting) {
        const l = activeCustomLighting;
        hemiLight.color.setHex(l.hemiSky);
        hemiLight.groundColor.setHex(l.hemiGround);
        hemiLight.intensity = l.hemiIntensity;
        ambientLight.color.setHex(l.ambientColor);
        ambientLight.intensity = l.ambientIntensity;
        sunLight.color.setHex(l.sunColor);
        sunLight.intensity = l.sunIntensity;
        applyHouseNightLights(0, { includeYard: false });
      } else if (isNight) {
        hemiLight.color.set(0x64748b);
        hemiLight.groundColor.set(0x1e293b);
        hemiLight.intensity = 0.65;
        ambientLight.color.set(0xffffff);
        ambientLight.intensity = 0.38;
        sunLight.color.set(0x93c5fd);
        sunLight.intensity = 0.55;
        if (modelGroundPal) {
          outerGroundMat.color.setHex(modelGroundPal.nightOuter);
          grass.material.color.setHex(modelGroundPal.nightOuter);
          pathMat.color.setHex(modelGroundPal.path);
          outerPathMat.color.setHex(modelGroundPal.outerPath);
        } else {
          outerGroundMat.color.set(0x22382c);
          grass.material.color.setHex(0x5ea352);
          pathMat.color.setHex(0xcbd5e1);
          outerPathMat.color.setHex(0x94a3b8);
        }
        standardHorizon.seaMat.color.set(0x0c4a6e);
        applyHouseNightLights(1.0, { includeYard: !isSpecialEnv });
      } else {
        const skyTint = new THREE.Color(effectiveSkyHex).lerp(new THREE.Color(0xffffff), 0.45);
        hemiLight.color.copy(skyTint);
        hemiLight.groundColor.set(0x3f6212);
        hemiLight.intensity = 0.85;
        ambientLight.color.set(0xffffff);
        ambientLight.intensity = 0.45;
        sunLight.color.set(0xfffbeb);
        sunLight.intensity = 1.15;
        if (modelGroundPal) {
          outerGroundMat.color.setHex(modelGroundPal.dayOuter);
          grass.material.color.setHex(modelGroundPal.dayGrass);
          pathMat.color.setHex(modelGroundPal.path);
          outerPathMat.color.setHex(modelGroundPal.outerPath);
        } else {
          outerGroundMat.color.set(0x528f48);
          grass.material.color.setHex(0x5ea352);
          pathMat.color.setHex(0xcbd5e1);
          outerPathMat.color.setHex(0x94a3b8);
        }
        standardHorizon.seaMat.color.set(0x0ea5e9);
        applyHouseNightLights(0, { includeYard: false });
      }
      themeEnvironments.applyTimePhase(isNight ? 'malam' : 'siang');
      northMegastructure.applyAtmosphere({
        timePhase: isNight ? 'malam' : 'siang',
        fogColor: scene.fog.color,
      });
    }

    // Perbarui papan fasad depan sesuai teritori (Rumah memakai emblem+nama pemilik;
    // Sekolah/Taman/Bengkel memakai emoji+nama wilayah + nama pulau sebagai caption)
    if (emblemSignMat) {
      const prevMap = emblemSignMat.map;
      const isHome = territory.id === 'rumah';
      const activeModelMeta = getHouseModelConfig(envTheme.id, resolvedModelId);
      const signTitle = isHome ? nama : territory.name;
      const signEmoji = isHome ? emblemEmoji : territory.emoji;
      const signCaption = isHome
        ? envTheme.id === DEFAULT_THEME_ID
          ? resolvedModelId !== DEFAULT_STANDARD_HOUSE_MODEL && activeModelMeta
            ? `${activeModelMeta.emoji} ${activeModelMeta.shortLabel.toUpperCase()}`
            : 'RUMAH MEMORI 3D'
          : envTheme.id === 'luar-angkasa' && activeModelMeta
            ? `${activeModelMeta.emoji} ${activeModelMeta.shortLabel.toUpperCase()}`
            : `${envTheme.emoji} ${envTheme.shortLabel.toUpperCase()}`
        : `${emblemEmoji || '🏡'} ${nama}`;
      emblemSignMat.map = createHouseIdentityTexture(signTitle, signEmoji, signCaption);
      emblemSignMat.needsUpdate = true;
      prevMap?.dispose();
    }

    // Perbarui papan gerbang sesuai teritori aktif
    if (gerbang.userData.signMaterials) {
      const newGateTex = createSignTexture(
        territory.gateTitle,
        territory.gateSubtitle,
        '#0f172a',
        territory.accentHex
      );
      const oldMaps = new Set();
      for (const mat of gerbang.userData.signMaterials) {
        if (mat.map) oldMaps.add(mat.map);
        mat.map = newGateTex;
        mat.needsUpdate = true;
      }
      oldMaps.forEach((tex) => tex.dispose());
    }

    // Perbarui ID slot & label melayang 3 objek penyimpanan sesuai teritori & tema aktif
    const spaceSlotLabels =
      envTheme.id === 'luar-angkasa' && territory.id === 'rumah'
        ? resolvedModelId === 'planet-alien'
          ? {
              'rak-utama': { label: 'Rak Sampel Planet Alien', shortLabel: 'Rak Sampel Alien', accent: '#2dd4bf' },
              'meja-kerja': { label: 'Meja Riset Eksoplanet', shortLabel: 'Meja Eksoplanet', accent: '#e879f9' },
              'papan-taman': { label: 'Papan Log Planet Alien', shortLabel: 'Log Planet', accent: '#38bdf8' },
            }
          : resolvedModelId === 'dataran-terbang'
            ? {
                'rak-utama': { label: 'Rak Arsip Asgardian', shortLabel: 'Rak Asgardian', accent: '#facc15' },
                'meja-kerja': { label: 'Meja Altar Bintang', shortLabel: 'Altar Bintang', accent: '#38bdf8' },
                'papan-taman': { label: 'Papan Log Dataran Terbang', shortLabel: 'Log Dataran', accent: '#34d399' },
              }
            : {
                'rak-utama': { label: 'Rak Arsip Orbit', shortLabel: 'Rak Utama Orbit', accent: '#38bdf8' },
                'meja-kerja': { label: 'Meja Kontrol Stasiun', shortLabel: 'Meja Kontrol', accent: '#818cf8' },
                'papan-taman': { label: 'Papan Log Stasiun', shortLabel: 'Log Stasiun', accent: '#34d399' },
              }
        : null;

    for (const [baseKey, group] of Object.entries(slotGroupsByBaseKey)) {
      const slotCfg = territory.slots[baseKey];
      if (!slotCfg) continue;

      const customSpace = spaceSlotLabels?.[baseKey] || null;
      group.userData.interactiveId = slotCfg.id;
      group.userData.label = customSpace?.label || slotCfg.label;

      const sprite = group.userData.labelSprite;
      if (sprite?.material) {
        const prevSpriteMap = sprite.material.map;
        sprite.material.map = createFloatingLabelTexture(
          customSpace?.shortLabel || slotCfg.shortLabel || slotCfg.label,
          customSpace?.accent || territory.accentHex || group.userData.labelAccent
        );
        sprite.material.needsUpdate = true;
        prevSpriteMap?.dispose();
      }
    }

    if (portalLangit) {
      updateCelestialLabels(portalLangit);
    }

    if (portalHorizon) {
      updateHorizonLabels(portalHorizon);
    }

    updateRoomDoors(roomPrivacy, isOwner, territory.id, isLoggedIn);

    worldAmbient.setContext({
      outdoor: !isSpecialEnv,
      timePhase: supportsTimeCycle ? activeTimePhase : 'siang',
      houseModel: resolvedModelId,
    });
    themeWorldFill.setContext({
      themeId: envTheme.id,
      timePhase: supportsTimeCycle ? activeTimePhase : envTheme.forceNight ? 'malam' : 'siang',
    });
  }

  /**
   * Menyembunyikan seluruh grup tema khusus & mengembalikan atmosfer dasar scene bangunan
   * saat pengguna berpindah ke mode Peta Pulau agar tidak ada efek tema yang terbawa.
   */
  function resetThemeForIsland() {
    themeEnvironments.hideAll();
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
    islandNavPortals.configure({ visible: false });
    standardEnvGroup.visible = true;
    isHorizonAllowedByEnv = false;
    isNorthLandmarkAllowedByEnv = false;
    elementHorizonPortals.setVisible(false);
    weatherEffect.setWeather({ active: false });
    worldAmbient.setContext({ outdoor: false, paused: true });
    syncHorizonRingVisibility();
    horizonPortals.container.visible = false;
    horizonPortals.perahuPortal.visible = true;
    horizonPortals.dermagaSpotPortal.visible = true;
    garageGroup.visible = false;
    standardHomeSharedGroup.visible = false;
    for (const modelGroup of Object.values(houseModelGroups)) {
      modelGroup.visible = false;
    }
    for (const yardGroup of Object.values(houseYardModelGroups)) {
      yardGroup.visible = false;
    }
    for (const nbGroup of Object.values(modelNeighborhoodGroups)) {
      nbGroup.visible = false;
    }
    solidFenceUpperGroup.visible = true;
    pendopoOpenWoodFenceGroup.visible = false;
    castleFenceMerlonsGroup.visible = false;
    defaultYardDecorGroup.visible = true;
    standardHorizon.group.visible = true;
    for (const overlayGrp of Object.values(frontDoorThemeOverlays)) {
      overlayGrp.visible = false;
    }
    baseRoof.visible = true;
    standardHouseWindowsGroup.visible = true;
    houseFloor.visible = true;
    porchFloor.visible = true;
    floor2Deck.visible = true;
    rug.visible = true;
    floor2Rug.visible = true;
    floor2FrontSolidWall.visible = true;
    floor2FrontWindowGroup.visible = true;
    standardFloor2GalleryGroup.visible = false;
    shipSuperstructureGroup.visible = false;
    underwaterHabitatGroup.visible = false;
    spaceStationGroup.visible = false;
    spaceOrbitalExteriorGroup.visible = false;
    balloonAirshipGroup.visible = false;
    houseSignBoard.position.set(0, 3.88, 0.26);
    houseSignBoard.scale.set(1, 1, 1);
    turunLantai1Portal.position.set(0, 4.2, -1.4);
    muralPanelGroup.visible = false;
    house.visible = true;
    gerbang.visible = true;
    rakUtama.visible = true;
    mejaKerja.visible = true;
    papanTaman.visible = true;
    returnPortal.visible = false;
    isStarFieldAllowedByEnv = false;
    syncHorizonRingVisibility();
    horizonGlow.visible = true;
    horizonGlow.material.color.setHex(0xffffff);
    horizonGlow.position.set(...HORIZON_GLOW_POSITIONS.siang);
    applyHouseNightLights(0, { includeYard: false });
    sunLight.position.set(...SUN_COMPASS_POSITIONS.siang);

    scene.background.setHex(0xbfdbfe);
    scene.fog.color.setHex(0xbfdbfe);
    scene.fog.density = 0.014;

    hemiLight.color.setHex(0xe0f2fe);
    hemiLight.groundColor.setHex(0x3f6212);
    hemiLight.intensity = 0.85;
    ambientLight.color.setHex(0xffffff);
    ambientLight.intensity = 0.45;
    sunLight.color.setHex(0xfffbeb);
    sunLight.intensity = 1.15;
  }

  return {
    scene,
    camera,
    renderer,
    atmosphereHandles: {
      scene,
      hemiLight,
      ambientLight,
      sunLight,
      skyRadius: 180,
      getSkyObjects: () => [skyDome, horizonGlow],
      getStarObjects: () => [starField],
      getTintMaterials: () => [horizonRing.mesh.material],
    },
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    playerPion,
    setPlayerPionPosition,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    updateCelestialLabels,
    updateHorizonLabels,
    updateRoomDoors,
    applyHouseTheme,
    resetThemeForIsland,
    setTopViewMode,
    getMuralStatus: () => ({ ...muralLoadStatus }),
    getFenceImageStatus: () => ({ ...fenceImageStatus }),
    setTreasureDisplay: treasureProps.setDisplay,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    setYantraDisplay: yantraProp.setDisplay,
    getYantraWorldPosition: yantraProp.getWorldPosition,
    setIslandNavPortals: islandNavPortals.configure,
    setNorthLandmark: northMegastructure.setLandmark,
    setWeatherEffect: weatherEffect.setWeather,
    setAmbientPaused: (paused) => worldAmbient.setContext({ paused: Boolean(paused) }),
    getBalloonBurnerState,
    toggleBalloonBurnerMode,
    updateVisuals,
    dispose() {
      clearMuralTimeout();
      clearFenceTimeout();
      window.removeEventListener('resize', handleResize);
      activeWallTexture?.dispose();
      activeMuralTexture?.dispose();
      activeMuralWrapTexture?.dispose();
      activeFenceTexture?.dispose();
      activeFenceWrapTexture?.dispose();
      horizonRing.dispose();
      elementHorizonPortals.dispose();
      northMegastructure.dispose();
      weatherEffect.dispose();
      worldAmbient.dispose();
      themeWorldFill.dispose();
      garageSignLabel.material.map?.dispose();
      emblemSignMat.map?.dispose();
      skyDomeMat.map?.dispose();
      skyDome.geometry.dispose();
      skyDomeMat.dispose();
      starField.geometry.dispose();
      starField.material.dispose();
      horizonGlow.material.map?.dispose();
      horizonGlow.material.dispose();
      bulanPortal.userData.labelSprite?.material?.map?.dispose();
      planetPortal.userData.labelSprite?.material?.map?.dispose();
      horizonPortals.balonPortal.userData.labelSprite?.material?.map?.dispose();
      horizonPortals.perahuPortal.userData.labelSprite?.material?.map?.dispose();
      horizonPortals.ujungJalanPortal.userData.labelSprite?.material?.map?.dispose();
      horizonPortals.basementPortal.userData.labelSprite?.material?.map?.dispose();
      horizonPortals.dermagaSpotPortal?.userData?.labelSprite?.material?.map?.dispose();
      Object.values(floor2RoomDoors).forEach((d) => d.userData.labelSprite?.material?.map?.dispose());
      naikAtapPortal?.userData?.labelSprite?.material?.map?.dispose();
      lt2ExplorePortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaNaikDomePortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaExplorePortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaGalleyExtPortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaGalleyIntPortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaEscapePodExtPortal?.userData?.labelSprite?.material?.map?.dispose();
      aquaEscapePodIntPortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceNaikCupolaPortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceExplorePortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceGalleyExtPortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceGalleyIntPortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceShuttleExtPortal?.userData?.labelSprite?.material?.map?.dispose();
      spaceShuttleIntPortal?.userData?.labelSprite?.material?.map?.dispose();
      balloonNaikDeckPortal?.userData?.labelSprite?.material?.map?.dispose();
      balloonExplorePortal?.userData?.labelSprite?.material?.map?.dispose();
      balloonBurnerLeverLt2?.userData?.labelSprite?.material?.map?.dispose();
      balloonBurnerLeverLt3?.userData?.labelSprite?.material?.map?.dispose();
      rooftopDownPortals.forEach((p) => p?.userData?.labelSprite?.material?.map?.dispose());
      kitchenDoorPortal?.userData?.labelSprite?.material?.map?.dispose();
      kitchenInnerDoorPortal?.userData?.labelSprite?.material?.map?.dispose();
      houseDisposables.forEach((d) => d?.dispose?.());
      neighborhoodDisposables.forEach((d) => d?.dispose?.());
      returnPortal.userData.labelSprite?.material?.map?.dispose();
      treasureProps.dispose();
      anomalyProp.dispose();
      yantraProp.dispose();
      islandNavPortals.dispose();
      themeEnvironments.dispose();
      stepTrail.dispose();
      renderer.dispose();
    },
  };
}
