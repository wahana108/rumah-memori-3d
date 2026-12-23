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

export const WORLD_CONFIG = Object.freeze({
  startPosition: new THREE.Vector3(0, 1.65, 12.6),
  startYaw: 0,
  startPitch: -0.05,
  eyeHeight: 1.65,
  floor2SurfaceY: 4.2,
  floor2EyeHeight: 5.85,
  floor2Position: new THREE.Vector3(0, 5.85, -2.2),
  floor1ReturnPosition: new THREE.Vector3(0, 1.65, -2.2),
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
  return x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && y < b.maxY;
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

  // 5) `pendopo-nusantara`: Bingkai pintu kayu ukir Nusantara
  const pendopoExtDoor = new THREE.Group();
  [-1.9, 1.9].forEach((sx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.16, 0.2), extTeakMat);
    jamb.position.set(sx, 1.58, 0.18);
    pendopoExtDoor.add(jamb);
  });
  const pendopoCrest = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.24, 0.24), extTeakMat);
  pendopoCrest.position.set(0, 3.18, 0.2);
  pendopoExtDoor.add(pendopoCrest);
  const pendopoTrim = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.08, 0.26), extBrassMat);
  pendopoTrim.position.set(0, 3.18, 0.21);
  pendopoExtDoor.add(pendopoTrim);
  pendopoExtDoor.visible = false;
  house.add(pendopoExtDoor);
  frontDoorThemeOverlays['pendopo-nusantara'] = pendopoExtDoor;

  // 6) `studio-bengkel`: Bingkai besi industrial + strip keselamatan amber
  const studioExtDoor = new THREE.Group();
  [-1.9, 1.9].forEach((sx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.18, 0.22), extSteelMat);
    frame.position.set(sx, 1.59, 0.18);
    studioExtDoor.add(frame);
  });
  const studioTop = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.22, 0.24), extSteelMat);
  studioTop.position.set(0, 3.16, 0.2);
  studioExtDoor.add(studioTop);
  const studioStripe = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.07, 0.26), extAmberMat);
  studioStripe.position.set(0, 3.16, 0.21);
  studioExtDoor.add(studioStripe);
  studioExtDoor.visible = false;
  house.add(studioExtDoor);
  frontDoorThemeOverlays['studio-bengkel'] = studioExtDoor;

  // 7) `sawah-kebun`: Bingkai pintu kayu natural + palang bambu agraria (rapi di bawah plang nama y=3.16)
  const extBambooMat = new THREE.MeshStandardMaterial({ color: 0xb7a069, roughness: 0.78 });
  const sawahExtDoor = new THREE.Group();
  [-1.9, 1.9].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 3.1, 7), extBambooMat);
    pole.position.set(sx, 1.55, 0.2);
    sawahExtDoor.add(pole);
  });
  const sawahTopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 4.16, 7), extBambooMat);
  sawahTopPole.rotation.z = Math.PI / 2;
  sawahTopPole.position.set(0, 3.06, 0.21);
  sawahExtDoor.add(sawahTopPole);
  sawahExtDoor.visible = false;
  house.add(sawahExtDoor);
  frontDoorThemeOverlays['sawah-kebun'] = sawahExtDoor;

  // 8) `kota-teknologi`: Bingkai pintu kaca geser metalik gelap + strip LED cyan (bebas dari plang nama)
  const techExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.12, 0.22), extSteelMat);
    col.position.set(sx, 1.56, 0.2);
    techExtDoor.add(col);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.065, 2.98, 0.26), extCyanLedMat);
    led.position.set(sx, 1.56, 0.22);
    techExtDoor.add(led);
  });
  const techSlideRail = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.14, 0.24), extSteelMat);
  techSlideRail.position.set(0, 3.06, 0.21);
  techExtDoor.add(techSlideRail);
  const techTopCyan = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.05, 0.26), extCyanLedMat);
  techTopCyan.position.set(0, 3.02, 0.22);
  techExtDoor.add(techTopCyan);
  techExtDoor.visible = false;
  house.add(techExtDoor);
  frontDoorThemeOverlays['kota-teknologi'] = techExtDoor;

  // 9) `kabin-pegunungan`: Bingkai pintu kayu log solid + lis besi tempa (bebas dari plang nama & bukaan pintu)
  const extPineLogMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.84 });
  const cabinExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const logJamb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 3.1, 7), extPineLogMat);
    logJamb.position.set(sx, 1.55, 0.2);
    cabinExtDoor.add(logJamb);
    const ironBand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.28), extSteelMat);
    ironBand.position.set(sx, 2.48, 0.2);
    cabinExtDoor.add(ironBand);
  });
  const logLintel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 7), extPineLogMat);
  logLintel.rotation.z = Math.PI / 2;
  logLintel.position.set(0, 3.05, 0.21);
  cabinExtDoor.add(logLintel);
  cabinExtDoor.visible = false;
  house.add(cabinExtDoor);
  frontDoorThemeOverlays['kabin-pegunungan'] = cabinExtDoor;

  // 10) `oasis-gurun`: Bingkai pintu lengkung batu pasir berukir (lengkung pas di bawah plang nama)
  const extSandstoneMat = new THREE.MeshStandardMaterial({ color: 0xd4a46a, roughness: 0.85 });
  const oasisExtDoor = new THREE.Group();
  [-1.92, 1.92].forEach((sx) => {
    const sandCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.42, 0.22), extSandstoneMat);
    sandCol.position.set(sx, 1.21, 0.2);
    oasisExtDoor.add(sandCol);
  });
  const oasisArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.12, 8, 20, Math.PI),
    extSandstoneMat
  );
  oasisArch.position.set(0, 2.1, 0.21);
  oasisArch.scale.set(1.0, 0.48, 1.0);
  oasisExtDoor.add(oasisArch);
  const oasisArchGold = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.04, 6, 18, Math.PI),
    extBrassMat
  );
  oasisArchGold.position.set(0, 2.1, 0.24);
  oasisArchGold.scale.set(1.0, 0.48, 1.0);
  oasisExtDoor.add(oasisArchGold);
  oasisExtDoor.visible = false;
  house.add(oasisExtDoor);
  frontDoorThemeOverlays['oasis-gurun'] = oasisExtDoor;

  // Jendela depan kiri & kanan (juga dimasukkan ke obstacle agar klik tidak menembus kaca)
  [-3.9, 3.9].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.42), trimMat);
    frame.position.set(wx, 2.15, 0);
    house.add(frame);
    obstacleObjects.push(frame);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.02, 0.45), glassMat);
    glass.position.set(wx, 2.15, 0);
    house.add(glass);
    obstacleObjects.push(glass);
  });

  // Dinding kiri, kanan, belakang
  addWall(0.35, 4.0, 9.5, -6.0, 2.0, -4.75);
  addWall(0.35, 4.0, 9.5, 6.0, 2.0, -4.75);
  addWall(12.35, 4.0, 0.35, 0, 2.0, -9.5);

  // Jendela belakang agar ruangan terasa terang
  const backWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 0.42), trimMat);
  backWinFrame.position.set(2.4, 2.25, -9.5);
  house.add(backWinFrame);
  obstacleObjects.push(backWinFrame);

  const backWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.1, 0.45), glassMat);
  backWinGlass.position.set(2.4, 2.25, -9.5);
  house.add(backWinGlass);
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
    house.add(f);
    obstacleObjects.push(f);

    const g = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), glassMat);
    g.position.set(wx, wy, wz);
    house.add(g);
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

  // Lokasi 2: Dinding halaman belakang eye-level (terlihat dekat saat eksplorasi 360°)
  const backMuralFrame = new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.02, 0.08), muralFrameMat);
  backMuralFrame.position.set(-2.35, 2.15, -9.71);
  muralPanelGroup.add(backMuralFrame);
  const backMuralFace = new THREE.Mesh(new THREE.PlaneGeometry(3.24, 1.82), muralMat);
  backMuralFace.position.set(-2.35, 2.15, -9.76);
  backMuralFace.rotation.y = Math.PI;
  muralPanelGroup.add(backMuralFace);

  standardHomeSharedGroup.add(muralPanelGroup);
  house.add(standardHomeSharedGroup);

  // =========================================================================
  // SUB-MODEL 1 (Default): `tropis-modern` — Rumah Tropis Modern 2 Lantai
  // =========================================================================
  const accentTrimMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const tropisModernGroup = new THREE.Group();
  tropisModernGroup.name = 'house-model-tropis-modern';

  [
    [-6.08, 0.08],
    [6.08, 0.08],
    [-6.08, -9.58],
    [6.08, -9.58],
  ].forEach(([cx, cz]) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.82, 0.32), accentTrimMat);
    pilaster.position.set(cx, 3.91, cz);
    tropisModernGroup.add(pilaster);
  });

  addExteriorPerimeterBandTo(tropisModernGroup, 4.06, 0.24, 0.14, accentTrimMat);
  addExteriorPerimeterBandTo(tropisModernGroup, 7.88, 0.26, 0.24, accentTrimMat);

  // 4 Pilar teras ramping (menyisakan bukaan masuk lebar di tengah x: -2.25..2.25)
  const porchPillarMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  [-5.75, -2.35, 2.35, 5.75].forEach((px) => {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), accentTrimMat);
    pBase.position.set(px, 0.35, 1.72);
    tropisModernGroup.add(pBase);

    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 0.24), porchPillarMat);
    pCol.position.set(px, 2.25, 1.72);
    tropisModernGroup.add(pCol);
  });

  // Dak teras / lantai balkon atas
  const balconyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(12.55, 0.2, 2.02),
    accentTrimMat
  );
  balconyDeck.position.set(0, 4.06, 0.96);
  tropisModernGroup.add(balconyDeck);

  // Pagar balkon atas modern (kiri, kanan, & depan)
  const railMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const balconyFrontTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.09, 0.1), railMat);
  balconyFrontTop.position.set(0, 5.02, 1.82);
  tropisModernGroup.add(balconyFrontTop);

  const balconyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(11.9, 0.72, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.32,
      roughness: 0.2,
    })
  );
  balconyGlass.position.set(0, 4.56, 1.82);
  tropisModernGroup.add(balconyGlass);

  [-5.95, 5.95].forEach((rx) => {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 1.85), railMat);
    sideRail.position.set(rx, 5.02, 0.92);
    tropisModernGroup.add(sideRail);
  });

  [-5.95, -2.35, 2.35, 5.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), railMat);
    post.position.set(px, 4.58, 1.82);
    tropisModernGroup.add(post);
  });
  house.add(tropisModernGroup);

  // =========================================================================
  // SUB-MODEL 2: `pendopo-nusantara` — Pendopo / Joglo Nusantara Bertingkat
  // =========================================================================
  const pendopoNusantaraGroup = new THREE.Group();
  pendopoNusantaraGroup.name = 'house-model-pendopo-nusantara';
  pendopoNusantaraGroup.visible = false;

  const teakDarkMat = new THREE.MeshLambertMaterial({ color: 0x5c3419 });
  const teakWarmMat = new THREE.MeshLambertMaterial({ color: 0x854d27 });
  const jogloTileMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
  const jogloCrownTileMat = new THREE.MeshLambertMaterial({ color: 0x7c2d12 });
  const umpakStoneMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const mustakaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.28,
    roughness: 0.35,
    metalness: 0.45,
  });

  // Pilar kayu sudut & lis kayu keliling antar-lantai (eksterior murni)
  [
    [-6.1, 0.1],
    [6.1, 0.1],
    [-6.1, -9.6],
    [6.1, -9.6],
  ].forEach(([cx, cz]) => {
    const timberCol = new THREE.Mesh(new THREE.BoxGeometry(0.36, 7.82, 0.36), teakDarkMat);
    timberCol.position.set(cx, 3.91, cz);
    pendopoNusantaraGroup.add(timberCol);
  });
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 4.06, 0.24, 0.16, teakDarkMat);
  addExteriorPerimeterBandTo(pendopoNusantaraGroup, 7.88, 0.28, 0.34, teakDarkMat);

  // Atap Limasan/Joglo Tingkat 1 (lebar menjorok jauh memayungi fasad)
  const jogloSkirtRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 2.3, 4), jogloTileMat);
  jogloSkirtRoof.position.set(0, 9.02, -4.75);
  jogloSkirtRoof.rotation.y = Math.PI / 4;
  jogloSkirtRoof.scale.set(1.16, 1, 0.98);
  pendopoNusantaraGroup.add(jogloSkirtRoof);

  // Balok lis kayu tengah pemisah atap Joglo tingkat 1 & mahkota tajug atas
  const jogloMidCollar = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.28, 6.7), teakDarkMat);
  jogloMidCollar.position.set(0, 10.0, -4.75);
  pendopoNusantaraGroup.add(jogloMidCollar);

  // Atap Mahkota Joglo Tingkat 2 (curam ikonik tinggi menjulang)
  const jogloCrownRoof = new THREE.Mesh(new THREE.ConeGeometry(5.85, 3.7, 4), jogloCrownTileMat);
  jogloCrownRoof.position.set(0, 11.88, -4.75);
  jogloCrownRoof.rotation.y = Math.PI / 4;
  jogloCrownRoof.scale.set(1.06, 1, 0.88);
  pendopoNusantaraGroup.add(jogloCrownRoof);

  // Ornamen Mahkota Atap (Mustaka) keemasan di puncak Joglo
  const mustakaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.28, 8), teakDarkMat);
  mustakaBase.position.set(0, 13.72, -4.75);
  pendopoNusantaraGroup.add(mustakaBase);

  const mustakaOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 1), mustakaGoldMat);
  mustakaOrb.position.set(0, 14.18, -4.75);
  pendopoNusantaraGroup.add(mustakaOrb);

  const mustakaSpire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 6), mustakaGoldMat);
  mustakaSpire.position.set(0, 14.88, -4.75);
  pendopoNusantaraGroup.add(mustakaSpire);

  // 6 Pilar Pendopo Kayu Jati + Umpak Batu Candi + Konsol Ukiran (bukaan tengah lebar x: -2.25..2.25)
  [-5.75, -3.95, -2.35, 2.35, 3.95, 5.75].forEach((px) => {
    const umpak = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.48), umpakStoneMat);
    umpak.position.set(px, 0.32, 1.76);
    pendopoNusantaraGroup.add(umpak);

    const saka = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.15, 0.28), teakWarmMat);
    saka.position.set(px, 2.52, 1.76);
    pendopoNusantaraGroup.add(saka);

    // Konsol penyangga miring kayu di puncak pilar
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.22), teakDarkMat);
    bracket.position.set(px, 4.46, 1.76);
    pendopoNusantaraGroup.add(bracket);
  });

  // Balok blandar depan & atap kanopi serambi Pendopo (di atas papan nama rumah y=4.74)
  const pendopoFrontBeam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 0.3), teakDarkMat);
  pendopoFrontBeam.position.set(0, 4.62, 1.76);
  pendopoNusantaraGroup.add(pendopoFrontBeam);

  const pendopoVerandaRoof = new THREE.Mesh(new THREE.BoxGeometry(13.1, 0.18, 2.45), jogloTileMat);
  pendopoVerandaRoof.position.set(0, 4.86, 1.18);
  pendopoVerandaRoof.rotation.x = 0.2;
  pendopoNusantaraGroup.add(pendopoVerandaRoof);

  // Pagar serambi kayu klasik kiri & kanan (tengah terbuka lega untuk masuk)
  [-4.05, 4.05].forEach((rx) => {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.14), teakDarkMat);
    topRail.position.set(rx, 0.94, 1.76);
    pendopoNusantaraGroup.add(topRail);

    const midPanel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 0.08), teakWarmMat);
    midPanel.position.set(rx, 0.62, 1.76);
    pendopoNusantaraGroup.add(midPanel);
  });

  // Atap Limasan klasik untuk Garasi Samping (posisi lokal relatif rumah = (8.1, 3.36, -4.0))
  const garageJogloTrim = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.2, 6.1), teakDarkMat);
  garageJogloTrim.position.set(8.1, 3.34, -4.0);
  pendopoNusantaraGroup.add(garageJogloTrim);

  const garageJogloRoof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 1.55, 4), jogloTileMat);
  garageJogloRoof.position.set(8.1, 4.18, -4.0);
  garageJogloRoof.rotation.y = Math.PI / 4;
  garageJogloRoof.scale.set(0.92, 1, 1.2);
  pendopoNusantaraGroup.add(garageJogloRoof);

  house.add(pendopoNusantaraGroup);

  // =========================================================================
  // SUB-MODEL 3: `studio-bengkel` — Studio & Bengkel Industrial (Atap Miring Tunggal)
  // =========================================================================
  const studioBengkelGroup = new THREE.Group();
  studioBengkelGroup.name = 'house-model-studio-bengkel';
  studioBengkelGroup.visible = false;

  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.35,
  });
  const steelRoofMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.38,
  });
  const safetyAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const studioGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
    roughness: 0.22,
  });

  // Rangka Kolom Baja I-Beam Eksterior (sudut + bay tengah depan/belakang)
  [
    [-6.16, 0.14, 9.72],
    [6.16, 0.14, 9.72],
    [-2.42, 0.16, 9.72],
    [2.42, 0.16, 9.72],
    [-6.16, -9.64, 7.95],
    [6.16, -9.64, 7.95],
  ].forEach(([cx, cz, ch]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.34, ch, 0.34), steelDarkMat);
    beam.position.set(cx, ch / 2, cz);
    studioBengkelGroup.add(beam);
  });

  // Sabuk baja eksterior tengah + aksen garis kuning industrial (100% eksterior)
  addExteriorPerimeterBandTo(studioBengkelGroup, 4.06, 0.26, 0.16, steelDarkMat);
  addExteriorPerimeterBandTo(studioBengkelGroup, 4.06, 0.08, 0.2, safetyAmberMat);

  // Dinding Clerestory tinggi di sisi depan (y: 7.90..9.72) + jendela pita kaca bengkel
  const clerestoryWall = new THREE.Mesh(new THREE.BoxGeometry(12.5, 1.82, 0.34), steelDarkMat);
  clerestoryWall.position.set(0, 8.81, 0);
  studioBengkelGroup.add(clerestoryWall);

  [-4.1, 0, 4.1].forEach((gx) => {
    const cGlass = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.92, 0.42), studioGlassMat);
    cGlass.position.set(gx, 8.82, 0.02);
    studioBengkelGroup.add(cGlass);
  });

  // Panel segitiga penutup sisi kiri & kanan atap miring (eksterior x = ±6.05, di atas loftCeiling y = 7.92)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(0, 0);
  gableShape.lineTo(9.7, 0);
  gableShape.lineTo(9.7, 1.82);
  gableShape.lineTo(0, 0.14);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.28, bevelEnabled: false });
  [-6.18, 5.9].forEach((gx) => {
    const gableMesh = new THREE.Mesh(gableGeo, steelDarkMat);
    gableMesh.rotation.y = -Math.PI / 2;
    gableMesh.position.set(gx, 7.92, -9.6);
    studioBengkelGroup.add(gableMesh);
  });

  // Atap Miring Tunggal (Shed / Mono-Pitch Roof) + 7 rusuk baja bergelombang (standing seam)
  const shedRoofGroup = new THREE.Group();
  shedRoofGroup.position.set(0, 8.98, -4.75);
  shedRoofGroup.rotation.x = -0.178;

  const shedRoofPlate = new THREE.Mesh(new THREE.BoxGeometry(13.3, 0.22, 11.4), steelRoofMat);
  shedRoofGroup.add(shedRoofPlate);

  for (let i = -3; i <= 3; i += 1) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 11.45), steelDarkMat);
    seam.position.set(i * 1.95, 0.16, 0);
    shedRoofGroup.add(seam);
  }
  const frontRoofFascia = new THREE.Mesh(new THREE.BoxGeometry(13.36, 0.28, 0.14), safetyAmberMat);
  frontRoofFascia.position.set(0, 0.02, 5.72);
  shedRoofGroup.add(frontRoofFascia);
  studioBengkelGroup.add(shedRoofGroup);

  // Kisi jendela industrial tinggi (mullion baja) di fasad depan & silang baja X-bracing di sisi luar
  [-3.9, 3.9].forEach((wx) => {
    const tallMullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.9, 0.08), steelDarkMat);
    tallMullion.position.set(wx, 4.1, 0.22);
    studioBengkelGroup.add(tallMullion);
  });

  [-1, 1].forEach((dir) => {
    const sideBrace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 4.6), steelDarkMat);
    sideBrace.position.set(-6.24, 5.95, -4.75);
    sideBrace.rotation.x = dir * 0.64;
    studioBengkelGroup.add(sideBrace);

    const backBrace = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 0.1), steelDarkMat);
    backBrace.position.set(3.2, 5.95, -9.74);
    backBrace.rotation.z = dir * 0.62;
    studioBengkelGroup.add(backBrace);
  });

  // Kanopi Pintu Masuk Kantilever Baja + Batang Tarik Diagonal (tanpa pilar depan, papan nama tetap bersih)
  const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.16, 2.05), steelDarkMat);
  entryCanopy.position.set(0, 4.74, 1.18);
  studioBengkelGroup.add(entryCanopy);

  const entryStripe = new THREE.Mesh(new THREE.BoxGeometry(5.54, 0.07, 0.08), safetyAmberMat);
  entryStripe.position.set(0, 4.74, 2.22);
  studioBengkelGroup.add(entryStripe);

  [-2.35, 2.35].forEach((tx) => {
    const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.15, 6), steelDarkMat);
    tieRod.position.set(tx, 5.45, 1.05);
    tieRod.rotation.x = 0.78;
    studioBengkelGroup.add(tieRod);
  });

  // Kanopi Kerja Garasi Industrial menonjol + strip keselamatan amber + 2 lampu sorot bengkel
  const garageIndRoof = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.26, 6.2), steelRoofMat);
  garageIndRoof.position.set(8.1, 3.45, -4.0);
  garageIndRoof.rotation.x = -0.07;
  studioBengkelGroup.add(garageIndRoof);

  const garageIndAwning = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 1.55), steelDarkMat);
  garageIndAwning.position.set(8.1, 3.32, -0.45);
  studioBengkelGroup.add(garageIndAwning);

  const garageIndStripe = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.08, 0.08), safetyAmberMat);
  garageIndStripe.position.set(8.1, 3.32, 0.34);
  studioBengkelGroup.add(garageIndStripe);

  const workshopLampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
  });
  [6.95, 9.25].forEach((lx) => {
    const wLamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.24), workshopLampMat);
    wLamp.position.set(lx, 3.18, -0.2);
    studioBengkelGroup.add(wLamp);
  });

  house.add(studioBengkelGroup);

  // =========================================================================
  // SUB-MODEL 4: `sawah-kebun` — Rumah Sawah & Kebun (Agraria Nusantara)
  // =========================================================================
  const sawahKebunGroup = new THREE.Group();
  sawahKebunGroup.name = 'house-model-sawah-kebun';
  sawahKebunGroup.visible = false;

  const sawahWoodMat = new THREE.MeshLambertMaterial({ color: 0x7c4d25 });
  const sawahBambooMat = new THREE.MeshLambertMaterial({ color: 0xbfa56b });
  const thatchRoofMat = new THREE.MeshLambertMaterial({ color: 0xb07c3c });
  const thatchRidgeMat = new THREE.MeshLambertMaterial({ color: 0x78481d });

  // Kolom kayu-bambu sudut & sabuk bambu keliling antar-lantai
  [
    [-6.1, 0.1],
    [6.1, 0.1],
    [-6.1, -9.6],
    [6.1, -9.6],
  ].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 7.86, 7), sawahWoodMat);
    post.position.set(cx, 3.93, cz);
    sawahKebunGroup.add(post);
  });
  addExteriorPerimeterBandTo(sawahKebunGroup, 4.06, 0.22, 0.16, sawahBambooMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(sawahKebunGroup, 7.88, 0.26, 0.3, sawahWoodMat);

  // Atap genteng/jerami Nusantara 2 tingkat hangat & meneduhkan
  const sawahRoofLower = new THREE.Mesh(new THREE.ConeGeometry(10.6, 2.4, 4), thatchRoofMat);
  sawahRoofLower.position.set(0, 9.08, -4.75);
  sawahRoofLower.rotation.y = Math.PI / 4;
  sawahRoofLower.scale.set(1.16, 1, 0.96);
  sawahKebunGroup.add(sawahRoofLower);

  const sawahRoofUpper = new THREE.Mesh(new THREE.ConeGeometry(5.9, 2.35, 4), thatchRidgeMat);
  sawahRoofUpper.position.set(0, 10.92, -4.75);
  sawahRoofUpper.rotation.y = Math.PI / 4;
  sawahRoofUpper.scale.set(1.22, 1, 0.78);
  sawahKebunGroup.add(sawahRoofUpper);

  const sawahRidgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.2, 7), sawahBambooMat);
  sawahRidgeBeam.rotation.z = Math.PI / 2;
  sawahRidgeBeam.position.set(0, 11.92, -4.75);
  sawahKebunGroup.add(sawahRidgeBeam);

  // Serambi teras bambu alami (pilar dibuka lebar ±2.65 & kanopi tinggi y=5.05 agar plang nama 100% bebas penghalang)
  [-5.75, -2.65, 2.65, 5.75].forEach((px) => {
    const bCol = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 4.78, 7), sawahBambooMat);
    bCol.position.set(px, 2.46, 1.74);
    sawahKebunGroup.add(bCol);
  });
  const sawahVerandaRoof = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.18, 2.35), thatchRoofMat);
  sawahVerandaRoof.position.set(0, 5.05, 1.15);
  sawahVerandaRoof.rotation.x = 0.12;
  sawahKebunGroup.add(sawahVerandaRoof);

  // Pagar serambi bambu di sisi kiri & kanan
  [-4.2, 4.2].forEach((rx) => {
    const topBamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.05, 6), sawahBambooMat);
    topBamboo.rotation.z = Math.PI / 2;
    topBamboo.position.set(rx, 0.96, 1.74);
    sawahKebunGroup.add(topBamboo);
    const midBamboo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.05, 6), sawahWoodMat);
    midBamboo.rotation.z = Math.PI / 2;
    midBamboo.position.set(rx, 0.56, 1.74);
    sawahKebunGroup.add(midBamboo);
  });

  // Atap garasi samping beratap jerami hangat
  const garageSawahRoof = new THREE.Mesh(new THREE.ConeGeometry(3.95, 1.45, 4), thatchRoofMat);
  garageSawahRoof.position.set(8.1, 4.1, -4.0);
  garageSawahRoof.rotation.y = Math.PI / 4;
  garageSawahRoof.scale.set(0.92, 1, 1.18);
  sawahKebunGroup.add(garageSawahRoof);
  house.add(sawahKebunGroup);

  // =========================================================================
  // SUB-MODEL 5: `kota-teknologi` — Rumah Pusat Kota Teknologi Futuristik
  // =========================================================================
  const kotaTeknologiGroup = new THREE.Group();
  kotaTeknologiGroup.name = 'house-model-kota-teknologi';
  kotaTeknologiGroup.visible = false;

  const techDarkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.32,
    metalness: 0.65,
  });
  const techSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.36,
    metalness: 0.52,
  });
  const techGlassPanelMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.26,
    transparent: true,
    opacity: 0.55,
    roughness: 0.14,
    metalness: 0.4,
  });
  const techAccentGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.72,
    roughness: 0.18,
  });

  // Kolom kaca-baja sudut + lis aksen cahaya cyan bertingkat
  [
    [-6.14, 0.12],
    [6.14, 0.12],
    [-6.14, -9.62],
    [6.14, -9.62],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 8.6, 0.36), techDarkSteelMat);
    col.position.set(cx, 4.3, cz);
    kotaTeknologiGroup.add(col);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 8.2, 0.4), techAccentGlowMat);
    ledStrip.position.set(cx, 4.3, cz);
    kotaTeknologiGroup.add(ledStrip);
  });
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 4.06, 0.26, 0.18, techDarkSteelMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 4.06, 0.07, 0.22, techAccentGlowMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 7.92, 0.34, 0.28, techDarkSteelMat);
  addExteriorPerimeterBandTo(kotaTeknologiGroup, 7.92, 0.08, 0.32, techAccentGlowMat);

  // Atap modern datar bertingkat + menara skylight kaca-cyan futuristik
  const techRoofDeck = new THREE.Mesh(new THREE.BoxGeometry(12.9, 0.26, 10.3), techSlateMat);
  techRoofDeck.position.set(0, 8.08, -4.75);
  kotaTeknologiGroup.add(techRoofDeck);

  const techPenthouse = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.55, 5.8), techDarkSteelMat);
  techPenthouse.position.set(0, 8.98, -5.2);
  kotaTeknologiGroup.add(techPenthouse);

  const techPenthouseGlass = new THREE.Mesh(new THREE.BoxGeometry(7.92, 0.85, 5.92), techGlassPanelMat);
  techPenthouseGlass.position.set(0, 9.0, -5.2);
  kotaTeknologiGroup.add(techPenthouseGlass);

  const techPenthouseCap = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.2, 6.4), techSlateMat);
  techPenthouseCap.position.set(0, 9.85, -5.2);
  kotaTeknologiGroup.add(techPenthouseCap);

  const techRoofRingLed = new THREE.Mesh(new THREE.BoxGeometry(8.56, 0.08, 6.46), techAccentGlowMat);
  techRoofRingLed.position.set(0, 9.85, -5.2);
  kotaTeknologiGroup.add(techRoofRingLed);

  // Antena sinyal kota teknologi di sudut atas
  const techSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.3, 6), techDarkSteelMat);
  techSpire.position.set(3.2, 11.05, -6.8);
  kotaTeknologiGroup.add(techSpire);
  const techBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), techAccentGlowMat);
  techBeacon.position.set(3.2, 12.28, -6.8);
  kotaTeknologiGroup.add(techBeacon);

  // Balkon kaca-baja futuristik (dinaikkan ke y=4.94 agar plang nama rumah 100% bebas & terbaca utuh)
  const techCanopy = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.18, 2.0), techDarkSteelMat);
  techCanopy.position.set(0, 4.94, 1.0);
  kotaTeknologiGroup.add(techCanopy);
  const techCanopyLed = new THREE.Mesh(new THREE.BoxGeometry(12.66, 0.06, 0.08), techAccentGlowMat);
  techCanopyLed.position.set(0, 4.94, 2.02);
  kotaTeknologiGroup.add(techCanopyLed);

  const techBalconyGlass = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.68, 0.06), techGlassPanelMat);
  techBalconyGlass.position.set(0, 5.38, 1.88);
  kotaTeknologiGroup.add(techBalconyGlass);

  // Atap garasi datar metalik + garis cyan
  const garageTechRoof = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.28, 6.15), techDarkSteelMat);
  garageTechRoof.position.set(8.1, 3.38, -4.0);
  kotaTeknologiGroup.add(garageTechRoof);
  const garageTechLed = new THREE.Mesh(new THREE.BoxGeometry(4.76, 0.07, 6.2), techAccentGlowMat);
  garageTechLed.position.set(8.1, 3.42, -4.0);
  kotaTeknologiGroup.add(garageTechLed);
  house.add(kotaTeknologiGroup);

  // =========================================================================
  // SUB-MODEL 6: `kabin-pegunungan` — Kabin Pegunungan Pinus (Chalet Kayu Log)
  // =========================================================================
  const kabinPegununganGroup = new THREE.Group();
  kabinPegununganGroup.name = 'house-model-kabin-pegunungan';
  kabinPegununganGroup.visible = false;

  const cabinLogMat = new THREE.MeshLambertMaterial({ color: 0x6b3f22 });
  const cabinLogTrimMat = new THREE.MeshLambertMaterial({ color: 0x4a2915 });
  const chaletRoofMat = new THREE.MeshLambertMaterial({ color: 0x2f3e46 });
  const chaletStoneMat = new THREE.MeshLambertMaterial({ color: 0x64748b });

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
    // Ujung sambungan kayu log menonjol khas sudut kabin (tidak pernah memotong pintu/jendela)
    [0.55, 1.45, 2.35, 3.25, 4.55, 5.45, 6.35, 7.25].forEach((ny) => {
      const notchX = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 6), cabinLogTrimMat);
      notchX.rotation.z = Math.PI / 2;
      notchX.position.set(cx + (cx < 0 ? -0.14 : 0.14), ny, cz);
      kabinPegununganGroup.add(notchX);
      const notchZ = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 6), cabinLogTrimMat);
      notchZ.rotation.x = Math.PI / 2;
      notchZ.position.set(cx, ny + 0.18, cz + (cz > -4 ? 0.14 : -0.14));
      kabinPegununganGroup.add(notchZ);
    });
  });

  // Sabuk kayu gelondongan ditempatkan ketat di zona bebas jendela & terpotong rapi di pintu depan & plang nama
  addExteriorPerimeterBandTo(kabinPegununganGroup, 0.42, 0.18, 0.12, cabinLogTrimMat, {
    frontGapHalfX: 2.15,
  });
  addExteriorPerimeterBandTo(kabinPegununganGroup, 1.08, 0.18, 0.12, cabinLogTrimMat, {
    frontGapHalfX: 2.15,
  });
  addExteriorPerimeterBandTo(kabinPegununganGroup, 3.98, 0.22, 0.14, cabinLogTrimMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(kabinPegununganGroup, 4.92, 0.18, 0.12, cabinLogTrimMat);
  addExteriorPerimeterBandTo(kabinPegununganGroup, 7.36, 0.18, 0.12, cabinLogTrimMat);
  addExteriorPerimeterBandTo(kabinPegununganGroup, 7.88, 0.24, 0.22, cabinLogMat);

  // Atap miring curam gaya chalet pegunungan (2 sisi miring + gable kayu + cerobong batu)
  const chaletSlopeL = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.28, 11.9), chaletRoofMat);
  chaletSlopeL.position.set(-3.55, 10.68, -4.75);
  chaletSlopeL.rotation.z = 0.72;
  kabinPegununganGroup.add(chaletSlopeL);

  const chaletSlopeR = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.28, 11.9), chaletRoofMat);
  chaletSlopeR.position.set(3.55, 10.68, -4.75);
  chaletSlopeR.rotation.z = -0.72;
  kabinPegununganGroup.add(chaletSlopeR);

  const chaletRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 12.1, 7), cabinLogTrimMat);
  chaletRidge.rotation.x = Math.PI / 2;
  chaletRidge.position.set(0, 13.55, -4.75);
  kabinPegununganGroup.add(chaletRidge);

  // Dinding segitiga gable depan & belakang atap chalet
  const chaletGableShape = new THREE.Shape();
  chaletGableShape.moveTo(-6.2, 0);
  chaletGableShape.lineTo(6.2, 0);
  chaletGableShape.lineTo(0, 5.55);
  chaletGableShape.closePath();
  const chaletGableGeo = new THREE.ExtrudeGeometry(chaletGableShape, { depth: 0.34, bevelEnabled: false });
  [-0.17, -9.67].forEach((gz) => {
    const gable = new THREE.Mesh(chaletGableGeo, cabinLogMat);
    gable.position.set(0, 7.9, gz);
    kabinPegununganGroup.add(gable);
  });

  // Cerobong asap batu pegunungan di sisi kiri atap
  const chimneyBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.6, 1.15), chaletStoneMat);
  chimneyBase.position.set(-4.35, 11.4, -3.2);
  kabinPegununganGroup.add(chimneyBase);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), cabinLogTrimMat);
  chimneyCap.position.set(-4.35, 13.78, -3.2);
  kabinPegununganGroup.add(chimneyCap);

  // Teras kayu gelondongan & kanopi miring tinggi (pilar ±2.65 & kanopi y=5.10 agar plang nama 100% lega)
  [-5.75, -2.65, 2.65, 5.75].forEach((px) => {
    const pLog = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 4.82, 7), cabinLogMat);
    pLog.position.set(px, 2.48, 1.76);
    kabinPegununganGroup.add(pLog);
  });
  const cabinPorchRoof = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.2, 2.4), chaletRoofMat);
  cabinPorchRoof.position.set(0, 5.1, 1.15);
  cabinPorchRoof.rotation.x = 0.14;
  kabinPegununganGroup.add(cabinPorchRoof);

  [-4.2, 4.2].forEach((rx) => {
    const logRail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.05, 7), cabinLogTrimMat);
    logRail.rotation.z = Math.PI / 2;
    logRail.position.set(rx, 0.94, 1.76);
    kabinPegununganGroup.add(logRail);
  });

  // Atap garasi miring kayu chalet
  const garageCabinRoof = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.24, 6.4), chaletRoofMat);
  garageCabinRoof.position.set(8.2, 3.85, -4.0);
  garageCabinRoof.rotation.z = -0.26;
  kabinPegununganGroup.add(garageCabinRoof);
  house.add(kabinPegununganGroup);

  // =========================================================================
  // SUB-MODEL 7: `oasis-gurun` — Rumah Oasis Gurun (Kubah Batu Pasir / Terakota)
  // =========================================================================
  const oasisGurunGroup = new THREE.Group();
  oasisGurunGroup.name = 'house-model-oasis-gurun';
  oasisGurunGroup.visible = false;

  const oasisSandMat = new THREE.MeshLambertMaterial({ color: 0xdfb479 });
  const oasisTerracottaMat = new THREE.MeshLambertMaterial({ color: 0xb95f36 });
  const oasisDomeGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    roughness: 0.34,
    metalness: 0.5,
  });

  // Pilar sudut batu pasir & sabuk terakota keliling
  [
    [-6.14, 0.14],
    [6.14, 0.14],
    [-6.14, -9.64],
    [6.14, -9.64],
  ].forEach(([cx, cz]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 8.45, 0.42), oasisSandMat);
    pil.position.set(cx, 4.22, cz);
    oasisGurunGroup.add(pil);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), oasisDomeGoldMat);
    finial.position.set(cx, 8.62, cz);
    oasisGurunGroup.add(finial);
  });
  addExteriorPerimeterBandTo(oasisGurunGroup, 4.06, 0.24, 0.16, oasisTerracottaMat, {
    frontGapHalfX: 2.55,
  });
  addExteriorPerimeterBandTo(oasisGurunGroup, 8.05, 0.55, 0.24, oasisSandMat);

  // Merlon / lekukan parapet atas bergaya arsitektur gurun
  for (let mx = -5.2; mx <= 5.2; mx += 1.72) {
    const merlonF = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.24), oasisSandMat);
    merlonF.position.set(mx, 8.54, 0.2);
    oasisGurunGroup.add(merlonF);
    const merlonB = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.24), oasisSandMat);
    merlonB.position.set(mx, 8.54, -9.7);
    oasisGurunGroup.add(merlonB);
  }

  // Kubah utama besar batu pasir-terakota di puncak atap + 2 kubah pendamping
  const mainDomeDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.05, 0.85, 16), oasisSandMat);
  mainDomeDrum.position.set(0, 8.32, -4.75);
  oasisGurunGroup.add(mainDomeDrum);

  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    oasisTerracottaMat
  );
  mainDome.position.set(0, 8.65, -4.75);
  mainDome.scale.set(1, 0.92, 1);
  oasisGurunGroup.add(mainDome);

  const mainFinial = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 8), oasisDomeGoldMat);
  mainFinial.position.set(0, 12.6, -4.75);
  oasisGurunGroup.add(mainFinial);

  [-4.35, 4.35].forEach((dx) => {
    const sideDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      oasisSandMat
    );
    sideDome.position.set(dx, 8.15, -4.75);
    oasisGurunGroup.add(sideDome);
    const sideTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), oasisDomeGoldMat);
    sideTip.position.set(dx, 9.85, -4.75);
    oasisGurunGroup.add(sideTip);
  });

  // Serambi lengkung batu pasir di depan kiri & kanan (pilar ±2.65 & dak y=4.94 agar plang nama 100% lega)
  [-5.75, -2.65, 2.65, 5.75].forEach((px) => {
    const sCol = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.78, 0.32), oasisSandMat);
    sCol.position.set(px, 2.46, 1.76);
    oasisGurunGroup.add(sCol);
  });
  const oasisVerandaSlab = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.24, 2.15), oasisSandMat);
  oasisVerandaSlab.position.set(0, 4.94, 1.05);
  oasisGurunGroup.add(oasisVerandaSlab);
  [-4.2, 4.2].forEach((ax) => {
    const verandaArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.14, 7, 16, Math.PI),
      oasisTerracottaMat
    );
    verandaArch.position.set(ax, 3.36, 1.76);
    oasisGurunGroup.add(verandaArch);
  });

  // Garasi berkubah batu pasir kecil
  const garageOasisTrim = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.34, 6.05), oasisSandMat);
  garageOasisTrim.position.set(8.1, 3.38, -4.0);
  oasisGurunGroup.add(garageOasisTrim);
  const garageOasisDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    oasisTerracottaMat
  );
  garageOasisDome.position.set(8.1, 3.5, -4.0);
  oasisGurunGroup.add(garageOasisDome);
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
  addWall(12.35, 3.82, 0.35, 0, 5.91, 0);
  addWall(0.35, 3.82, 9.15, -6.0, 5.91, -4.75);
  addWall(0.35, 3.82, 9.15, 6.0, 5.91, -4.75);
  addWall(12.35, 3.82, 0.35, 0, 5.91, -9.5);

  // Jendela panorama Lantai 2 (depan & belakang)
  [0, -9.5].forEach((wz) => {
    const loftWinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.25, 0.42), trimMat);
    loftWinFrame.position.set(0, 6.05, wz);
    house.add(loftWinFrame);
    obstacleObjects.push(loftWinFrame);

    const loftWinGlass = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.0, 0.45), glassMat);
    loftWinGlass.position.set(0, 6.05, wz);
    house.add(loftWinGlass);
    obstacleObjects.push(loftWinGlass);
  });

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
    emblemSignMat,
    glassMat,
    studioGlassMat,
    techAccentGlowMat,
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

  // Siluet perbukitan low-poly lembut di horizon utara & barat
  const hillMatA = new THREE.MeshLambertMaterial({ color: 0x3f7d4c });
  const hillMatB = new THREE.MeshLambertMaterial({ color: 0x4b8a57 });
  const hillConfigs = [
    [-46, -54, 17, 11, hillMatA],
    [-16, -62, 22, 13, hillMatB],
    [14, -64, 19, 10.5, hillMatA],
    [-58, -22, 18, 10, hillMatB],
    [-60, 18, 16, 8.5, hillMatA],
    [-44, 52, 20, 9.5, hillMatB],
  ];
  hillConfigs.forEach(([hx, hz, rad, height, mat]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 7), mat);
    hill.position.set(hx, height * 0.45 - 0.1, hz);
    hill.scale.set(1.35, 1, 1.0);
    group.add(hill);
  });

  // 4 awan low-poly ringan di langit atas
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

  return { group, seaMat };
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
    260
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
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(148, 24, 16), skyDomeMat);
  scene.add(skyDome);

  // Bintang malam statis (360 titik THREE.Points, 0 animasi per-frame, tampil otomatis saat fase Malam)
  const starField = createStaticStarField(360, 132, 1337);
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

  // 2. Jalan aspal depan memanjang ke horizon + marka jalan
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 5.2),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, 12.6);
  road.userData.walkable = true;
  standardEnvGroup.add(road);
  walkableObjects.push(road);

  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let sx = -42; sx <= 42; sx += 3.5) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.16), stripeMat);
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

  const addFenceWallSegment = (w, d, x, z) => {
    // Plinth dasar pagar (y: 0..0.28)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), fenceTrimMat);
    plinth.position.set(x, 0.14, z);
    standardEnvGroup.add(plinth);
    obstacleObjects.push(plinth);

    // Panel utama pagar yang dapat dikustom warna/gambar (y: 0.28..1.58)
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, d), fencePanelMat);
    panel.position.set(x, 0.93, z);
    standardEnvGroup.add(panel);
    obstacleObjects.push(panel);

    // Lis topi atas pagar (y: 1.58..1.68)
    const isHorizontal = w >= d;
    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(isHorizontal ? w + 0.06 : w + 0.1, 0.1, isHorizontal ? d + 0.1 : d + 0.06),
      fenceCapMat
    );
    coping.position.set(x, 1.63, z);
    standardEnvGroup.add(coping);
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
  // DEKORASI HALAMAN, PAGAR TEMATIK, & LANSKAP LUAR PAGAR 360° (4 MODEL BARU v2.4)
  // =========================================================================
  const yardTechGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });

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

  // Hamparan petak sawah hijau terasering & parit irigasi 360° di luar jalur pagar
  [
    [-31, -8, 19, 34, 0.05, paddyGreenA],
    [-46, -10, 14, 42, 0.45, paddyGreenB],
    [0, -32, 44, 15, 0.08, paddyGreenB],
    [0, -45, 58, 16, 0.58, paddyGreenA],
    [30, -8, 18, 34, 0.05, paddyGreenB],
    [45, -10, 14, 42, 0.42, paddyGreenA],
    [-18, 25, 24, 13, 0.04, paddyGreenA],
    [18, 25, 24, 13, 0.04, paddyGreenB],
  ].forEach(([px, pz, pw, pd, py, mat]) => {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.16, pd), mat);
    plot.position.set(px, py, pz);
    sawahYardGroup.add(plot);
  });
  // Parit irigasi luar pagar sisi barat & utara
  const outerCanalW = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 38), irrWaterMat);
  outerCanalW.position.set(-20.2, 0.01, -6);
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

  // Pagar bambu alami (palang & tiang bambu tipis di atas/sisi pagar)
  addFencePerimeterOverlay(sawahYardGroup, (grp, seg) => {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, seg.len, 6),
      bambooFenceMat
    );
    if (seg.horiz) {
      rail.rotation.z = Math.PI / 2;
    } else {
      rail.rotation.x = Math.PI / 2;
    }
    rail.position.set(seg.x, 1.78, seg.z);
    grp.add(rail);
  });
  standardEnvGroup.add(sawahYardGroup);

  // --- B) `kota-teknologi`: Paving minimalis, pagar kaca-metalik cyan, & pencakar langit 360° ---
  const techYardGroup = new THREE.Group();
  techYardGroup.name = 'yard-model-kota-teknologi';
  techYardGroup.visible = false;

  const techGlassFenceMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.38,
    roughness: 0.16,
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

  // Pagar kaca-metalik (panel kaca cyan tipis + lis LED atas di sekeliling pagar)
  addFencePerimeterOverlay(techYardGroup, (grp, seg) => {
    const glassTop = new THREE.Mesh(
      new THREE.BoxGeometry(seg.horiz ? seg.len : 0.08, 0.42, seg.horiz ? 0.08 : seg.len),
      techGlassFenceMat
    );
    glassTop.position.set(seg.x, 1.9, seg.z);
    grp.add(glassTop);

    const ledTop = new THREE.Mesh(
      new THREE.BoxGeometry(seg.horiz ? seg.len : 0.1, 0.06, seg.horiz ? 0.1 : seg.len),
      yardTechGlowMat
    );
    ledTop.position.set(seg.x, 2.13, seg.z);
    grp.add(ledTop);
  });

  // Siluet gedung pencakar langit kota teknologi 360° di kejauhan luar pagar (radius 30..64m)
  const techTowerSpecs = [
    [-34, -26, 7.5, 24, 7.5],
    [-22, -38, 6.8, 30, 6.8],
    [-8, -42, 8.2, 26, 7.2],
    [10, -40, 7.0, 34, 7.0],
    [26, -34, 8.0, 25, 7.4],
    [36, -18, 7.2, 29, 7.2],
    [38, 2, 7.6, 22, 7.6],
    [32, 24, 7.4, 27, 7.2],
    [14, 34, 8.0, 23, 7.0],
    [-14, 34, 7.6, 28, 7.4],
    [-34, 24, 7.2, 24, 7.2],
    [-40, 4, 8.0, 32, 7.6],
    [-38, -12, 6.8, 21, 6.8],
    [48, -32, 9.0, 38, 8.5],
    [-48, -34, 8.6, 36, 8.2],
    [0, -56, 10.0, 42, 9.0],
  ];
  techTowerSpecs.forEach(([tx, tz, tw, th, td], idx) => {
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(tw, th, td),
      idx % 2 === 0 ? techSkyscraperMatA : techSkyscraperMatB
    );
    tower.position.set(tx, th / 2 - 0.05, tz);
    techYardGroup.add(tower);

    // Strip aksen cahaya cyan di puncak menara
    const crown = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.2, 0.32, td + 0.2), yardTechGlowMat);
    crown.position.set(tx, th - 0.6, tz);
    techYardGroup.add(crown);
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

  // Puncak bukit pegunungan pinus di kejauhan 360°
  const mtnPeakMat = new THREE.MeshLambertMaterial({ color: 0x3f5e53 });
  [
    [-46, -44, 18, 19],
    [-14, -56, 22, 24],
    [22, -52, 20, 21],
    [48, -26, 18, 18],
    [52, 14, 19, 16],
    [-52, 12, 18, 17],
    [-42, 44, 20, 16],
    [36, 46, 19, 17],
  ].forEach(([mx, mz, mr, mh]) => {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mtnPeakMat);
    peak.position.set(mx, mh * 0.44 - 0.1, mz);
    cabinYardGroup.add(peak);
  });

  // Pagar kayu gelondongan (balok kayu log bulat sepanjang puncak pagar)
  addFencePerimeterOverlay(cabinYardGroup, (grp, seg) => {
    const logTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, seg.len, 7),
      cabinFenceLogMat
    );
    if (seg.horiz) {
      logTop.rotation.z = Math.PI / 2;
    } else {
      logTop.rotation.x = Math.PI / 2;
    }
    logTop.position.set(seg.x, 1.76, seg.z);
    grp.add(logTop);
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

  // Hamparan bukit pasir emas lembut 360° di luar pagar
  [
    [-38, -28, 17, 6.2, desertDuneMatA],
    [-12, -42, 21, 7.5, desertDuneMatB],
    [22, -40, 19, 6.8, desertDuneMatA],
    [42, -14, 18, 5.8, desertDuneMatB],
    [40, 22, 19, 6.0, desertDuneMatA],
    [-40, 22, 18, 6.2, desertDuneMatB],
    [-44, -2, 17, 5.6, desertDuneMatA],
    [0, 38, 22, 6.0, desertDuneMatB],
  ].forEach(([dx, dz, dr, dh, mat]) => {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(dr, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.48), mat);
    dune.position.set(dx, -0.2, dz);
    dune.scale.set(1.25, dh / dr, 0.95);
    oasisYardGroup.add(dune);
  });

  // Pagar batu pasir melengkung (deretan lengkungan merlon batu pasir di puncak pagar keliling)
  addFencePerimeterOverlay(oasisYardGroup, (grp, seg) => {
    const count = Math.max(3, Math.floor(seg.len / 2.2));
    for (let i = 0; i < count; i += 1) {
      const offset = -seg.len / 2 + (i + 0.5) * (seg.len / count);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.1, 6, 12, Math.PI),
        oasisRimSandMat
      );
      if (!seg.horiz) {
        arch.rotation.y = Math.PI / 2;
      }
      arch.position.set(
        seg.horiz ? seg.x + offset : seg.x,
        1.64,
        seg.horiz ? seg.z : seg.z + offset
      );
      arch.scale.set(1, 0.65, 1);
      grp.add(arch);
    }
  });
  standardEnvGroup.add(oasisYardGroup);

  const houseYardModelGroups = {
    'sawah-kebun': sawahYardGroup,
    'kota-teknologi': techYardGroup,
    'kabin-pegunungan': cabinYardGroup,
    'oasis-gurun': oasisYardGroup,
  };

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

  // Lanskap horizon minim-void (teluk laut timur, bukit jauh, & awan) untuk tema standar
  const standardHorizon = buildStandardHorizonScenery();
  standardEnvGroup.add(standardHorizon.group);

  // Lingkungan 4 tema khusus modular (`balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`)
  const themeEnvironments = buildThemeEnvironments(
    scene,
    walkableObjects,
    interactiveObjects,
    registerInteractiveGroup
  );

  // 3. Bangunan Rumah 2 Lantai + 3 Sub-Model Daratan Kontras (`tropis-modern`, `pendopo-nusantara`, `studio-bengkel`)
  const {
    house,
    wallMat,
    roofMat,
    baseRoof,
    emblemSignMat,
    glassMat,
    studioGlassMat,
    techAccentGlowMat,
    porchBulbMat,
    porchLight,
    interiorLight,
    standardHomeSharedGroup,
    houseModelGroups,
    muralPanelGroup,
    muralMat,
    floor2RoomDoors,
    frontDoorThemeOverlays,
    extSpaceLedMat,
    naikLantai2Portal,
    turunLantai1Portal,
  } = buildHouse(walkableObjects, obstacleObjects, interactiveObjects, floatingSprites);
  scene.add(house);

  // 3a. Garasi Samping Interaktif (Khusus Rumah Standar -> pintasan klik ke Peta Pulau / Portal Navigasi)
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

  // Pintu Gulung Garasi Interaktif (Rolling Door) menghadap +Z
  const garageDoorHitGroup = new THREE.Group();
  garageDoorHitGroup.position.set(0, 0, 2.82);

  const garageDoorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.15, 2.48, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  garageDoorFrame.position.set(0, 1.24, 0);
  garageDoorHitGroup.add(garageDoorFrame);

  const garageDoorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(2.86, 2.26, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.25 })
  );
  garageDoorPanel.position.set(0, 1.15, 0.05);
  garageDoorHitGroup.add(garageDoorPanel);

  const garageSlatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55 });
  for (let i = 0; i < 6; i += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 0.14), garageSlatMat);
    slat.position.set(0, 0.36 + i * 0.34, 0.07);
    garageDoorHitGroup.add(slat);
  }

  const garageSignLabel = createFloatingLabel('🚗 Garasi — 🏝️ Peta Pulau', '#38bdf8');
  garageSignLabel.position.set(0, 3.85, 0.35);
  garageSignLabel.scale.set(2.8, 0.62, 1);
  garageSignLabel.userData.baseY = 3.85;
  garageSignLabel.userData.phase = 1.9;
  garageDoorHitGroup.add(garageSignLabel);
  floatingSprites.push(garageSignLabel);

  const garagePortal = registerInteractiveGroup(garageDoorHitGroup, {
    id: 'garasi-pulau',
    type: 'garage',
    label: '🚗 Garasi Samping — Buka 🏝️ Peta Pulau',
    highlightColor: 0x38bdf8,
    isInterior: false,
  });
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

    // Animasi Portal Kembali pada rumah bertema khusus
    if (returnPortal.visible && returnPortal.userData.coreMesh) {
      returnPortal.userData.coreMesh.rotation.y = elapsedTime * 1.8;
      returnPortal.userData.coreMesh.position.y = 1.45 + Math.sin(elapsedTime * 2.5) * 0.09;
    }

    // Animasi lingkungan tema khusus aktif (awan, ombak, lentera gua, gelembung & ikan)
    themeEnvironments.update(elapsedTime, delta);
    elementHorizonPortals.update(elapsedTime);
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
  let muralLoadToken = 0;
  let muralTimeoutId = null;
  let muralLoadStatus = { status: 'none', url: '', message: '' };
  let lastMuralRequestedUrl = '';

  let activeFenceTexture = null;
  let fenceLoadToken = 0;
  let fenceTimeoutId = null;
  let fenceImageStatus = { status: 'none', url: '', message: '' };
  let lastFenceRequestedUrl = '';
  let currentFenceFallbackColor = DEFAULT_FENCE_COLOR;

  // Kontrol visibilitas cincin horizon & bintang siklus waktu (keduanya tersembunyi bersih di Mode Atas)
  let isHorizonAllowedByEnv = true;
  let isStarFieldAllowedByEnv = false;
  let isTopViewActive = false;

  function syncHorizonRingVisibility() {
    horizonRing.mesh.visible = isHorizonAllowedByEnv && !isTopViewActive;
    starField.visible = isStarFieldAllowedByEnv && !isTopViewActive;
    elementHorizonPortals.setTopViewMode(isTopViewActive);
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
      if (techAccentGlowMat) techAccentGlowMat.emissiveIntensity = 0.72;
      yardTechGlowMat.emissiveIntensity = 0.7;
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

    if (techAccentGlowMat) techAccentGlowMat.emissiveIntensity = 0.85 + f * 0.55;
    yardTechGlowMat.emissiveIntensity = 0.82 + f * 0.55;

    porchBulbMat.emissiveIntensity = 0.45 + f * 1.05;
    porchLight.intensity = 0.48 + f * 1.18;

    yardLanternMat.emissiveIntensity = includeYard ? 0.4 + f * 1.05 : 0.18;
    yardNightLight.intensity = includeYard ? 0.45 + f * 1.15 : 0;
    interiorLight.intensity = 1.1 + f * 0.48;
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
    activeFenceTexture = null;
    fencePanelMat.map = null;
    fencePanelMat.color.set(safeColor);
    fencePanelMat.needsUpdate = true;
    prevFenceTex?.dispose();
    fenceImageStatus = statusInfo;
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

          const prevFenceTex = activeFenceTexture;
          activeFenceTexture = tex;
          fencePanelMat.color.setHex(0xffffff);
          fencePanelMat.map = tex;
          fencePanelMat.needsUpdate = true;
          prevFenceTex?.dispose();

          fenceImageStatus = {
            status: 'loaded',
            url: cleanUrl,
            message: 'Gambar panel pagar aktif.',
          };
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
    activeMuralTexture = null;
    muralMat.map = activeWallTexture;
    muralMat.needsUpdate = true;
    muralPanelGroup.visible = false;
    prevMuralTex?.dispose();
    muralLoadStatus = statusInfo;
  }

  function applySafeMuralUrl(rawUrl, { showPanel = false, onReady = null } = {}) {
    const cleanUrl = String(rawUrl || '').trim();
    clearMuralTimeout();

    if (!showPanel || !cleanUrl || !/^https:\/\//i.test(cleanUrl)) {
      muralLoadToken += 1;
      lastMuralRequestedUrl = '';
      resetMuralToProceduralFallback({ status: 'none', url: '', message: '' });
      return;
    }

    // Jika URL sama & sudah berhasil dimuat sebelumnya, langsung tampilkan tanpa muat ulang
    if (cleanUrl === lastMuralRequestedUrl && activeMuralTexture && muralLoadStatus.status === 'loaded') {
      muralMat.map = activeMuralTexture;
      muralMat.needsUpdate = true;
      muralPanelGroup.visible = true;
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

          const prevMural = activeMuralTexture;
          activeMuralTexture = tex;
          muralMat.map = tex;
          muralMat.needsUpdate = true;
          muralPanelGroup.visible = true;
          prevMural?.dispose();

          muralLoadStatus = {
            status: 'loaded',
            url: cleanUrl,
            message: 'Mural eksterior aktif.',
          };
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
    defaultYardDecorGroup.visible = !isSpecialEnv && !hasCustomYardModel;
    standardHorizon.group.visible = !isSpecialEnv && !hasCustomYardModel;

    baseRoof.visible =
      !hideHouse &&
      envTheme.id !== 'luar-angkasa' &&
      (!isStandardHome || resolvedModelId === DEFAULT_STANDARD_HOUSE_MODEL);
    garageRoofTrim.visible = isStandardHome && resolvedModelId === DEFAULT_STANDARD_HOUSE_MODEL;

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

    // Terapkan warna + 6 corak dinding prosedural & panel mural anti-error (khusus Rumah Standar)
    const effectiveWallColor = warnaTembok || '#f1e9da';
    const effectiveWallPattern = isStandardHome
      ? normalizeWallPattern(wallPattern)
      : DEFAULT_WALL_PATTERN;
    applyProceduralWallTexture(effectiveWallPattern, effectiveWallColor);
    applySafeMuralUrl(isStandardHome ? muralUrl : '', {
      showPanel: isStandardHome,
      onReady: onAsyncVisualReady,
    });
    const modelDefaultFenceColors = {
      'sawah-kebun': '#a68b5b',
      'kota-teknologi': '#334155',
      'kabin-pegunungan': '#6b4423',
      'oasis-gurun': '#d4a66a',
    };
    const effectiveFenceColor =
      isStandardHome && !fenceColor && modelDefaultFenceColors[resolvedModelId]
        ? modelDefaultFenceColors[resolvedModelId]
        : isStandardHome
          ? fenceColor
          : '';
    applyFenceStyle(effectiveFenceColor, isStandardHome ? fenceImageUrl : '', {
      allowImage: isStandardHome,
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
      themeEnvironments.applyTimePhase('siang');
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
    elementHorizonPortals.setVisible(false);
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
    defaultYardDecorGroup.visible = true;
    standardHorizon.group.visible = true;
    for (const overlayGrp of Object.values(frontDoorThemeOverlays)) {
      overlayGrp.visible = false;
    }
    baseRoof.visible = true;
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
      skyRadius: 146,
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
    updateVisuals,
    dispose() {
      clearMuralTimeout();
      clearFenceTimeout();
      window.removeEventListener('resize', handleResize);
      activeWallTexture?.dispose();
      activeMuralTexture?.dispose();
      activeFenceTexture?.dispose();
      horizonRing.dispose();
      elementHorizonPortals.dispose();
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
      schoolAreaLabel.material.map?.dispose();
      marketAreaLabel.material.map?.dispose();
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
