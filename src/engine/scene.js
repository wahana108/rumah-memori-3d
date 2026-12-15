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
  buildThemeEnvironments,
  createInteractiveRoomDoor,
  getThemeConfig,
  updateRoomDoorVisual,
} from './themes.js';
import { createTreasurePropManager } from './treasure-props.js';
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
    minX: -13.4,
    maxX: 13.4,
    minZ: -16.0,
    maxZ: 13.6,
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
    minX: -20,
    maxX: 20,
    minZ: -18,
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
  { id, type, label, highlightColor = 0x10b981, isInterior = false }
) {
  group.userData = {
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
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x93c5fd });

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

  // Pilar sudut eksterior & lis fasad modern tropis (berdimensi dari segala arah 360°)
  const accentTrimMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  [
    [-6.08, 0.08],
    [6.08, 0.08],
    [-6.08, -9.58],
    [6.08, -9.58],
  ].forEach(([cx, cz]) => {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 7.82, 0.32), accentTrimMat);
    pilaster.position.set(cx, 3.91, cz);
    house.add(pilaster);
  });

  // Lis beton tengah antar-lantai & lis atap keliling: 4 strip EKSTERIOR murni (berongga di tengah)
  // agar tidak pernah menembus / z-fighting dengan pelat lantai atau plafon Lantai 2.
  const addExteriorPerimeterBand = (centerY, bandHeight, protrude) => {
    const outerHalfX = 6.175;
    const outerFrontZ = 0.175;
    const outerBackZ = -9.675;
    const wallSpanX = outerHalfX * 2 + protrude * 2;
    const wallSpanZ = outerFrontZ - outerBackZ;
    const midZ = (outerFrontZ + outerBackZ) / 2;

    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(wallSpanX, bandHeight, protrude),
      accentTrimMat
    );
    frontStrip.position.set(0, centerY, outerFrontZ + protrude / 2);
    house.add(frontStrip);

    const backStrip = new THREE.Mesh(
      new THREE.BoxGeometry(wallSpanX, bandHeight, protrude),
      accentTrimMat
    );
    backStrip.position.set(0, centerY, outerBackZ - protrude / 2);
    house.add(backStrip);

    const leftStrip = new THREE.Mesh(
      new THREE.BoxGeometry(protrude, bandHeight, wallSpanZ),
      accentTrimMat
    );
    leftStrip.position.set(-outerHalfX - protrude / 2, centerY, midZ);
    house.add(leftStrip);

    const rightStrip = new THREE.Mesh(
      new THREE.BoxGeometry(protrude, bandHeight, wallSpanZ),
      accentTrimMat
    );
    rightStrip.position.set(outerHalfX + protrude / 2, centerY, midZ);
    house.add(rightStrip);
  };

  addExteriorPerimeterBand(4.06, 0.24, 0.14);
  addExteriorPerimeterBand(7.88, 0.26, 0.24);

  // Teras depan modern berpilar + kanopi teras + balkon Lantai 2 (khusus Rumah Standar)
  const modernExteriorGroup = new THREE.Group();
  modernExteriorGroup.name = 'house-modern-tropical-exterior';

  const porchFloor = new THREE.Mesh(
    new THREE.BoxGeometry(12.3, 0.14, 1.85),
    new THREE.MeshLambertMaterial({ color: 0xd6cfc2 })
  );
  porchFloor.position.set(0, 0.07, 1.02);
  porchFloor.userData.walkable = true;
  modernExteriorGroup.add(porchFloor);
  walkableObjects.push(porchFloor);

  // 4 Pilar teras ramping (menyisakan bukaan masuk lebar di tengah x: -2.25..2.25)
  const porchPillarMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  [-5.75, -2.35, 2.35, 5.75].forEach((px) => {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.38), accentTrimMat);
    pBase.position.set(px, 0.35, 1.72);
    modernExteriorGroup.add(pBase);

    const pCol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 0.24), porchPillarMat);
    pCol.position.set(px, 2.25, 1.72);
    modernExteriorGroup.add(pCol);
  });

  // Dak teras / lantai balkon atas
  const balconyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(12.55, 0.2, 2.02),
    accentTrimMat
  );
  balconyDeck.position.set(0, 4.06, 0.96);
  modernExteriorGroup.add(balconyDeck);

  // Pagar balkon atas modern (kiri, kanan, & depan)
  const railMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const balconyFrontTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.09, 0.1), railMat);
  balconyFrontTop.position.set(0, 5.02, 1.82);
  modernExteriorGroup.add(balconyFrontTop);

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
  modernExteriorGroup.add(balconyGlass);

  [-5.95, 5.95].forEach((rx) => {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 1.85), railMat);
    sideRail.position.set(rx, 5.02, 0.92);
    modernExteriorGroup.add(sideRail);
  });

  [-5.95, -2.35, 2.35, 5.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), railMat);
    post.position.set(px, 4.58, 1.82);
    modernExteriorGroup.add(post);
  });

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

  modernExteriorGroup.add(muralPanelGroup);
  house.add(modernExteriorGroup);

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

  // Penanda Panah Atas (Lantai 1 -> Lantai 2) di dalam ruangan sisi kiri depan
  const upArrowGroup = new THREE.Group();
  upArrowGroup.position.set(-4.2, 0.05, -2.2);

  const upBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.78, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  upBase.position.y = 0.12;
  upArrowGroup.add(upBase);

  const upRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.07, 8, 20),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  upRing.rotation.x = Math.PI / 2;
  upRing.position.y = 0.26;
  upArrowGroup.add(upRing);

  const upCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.72, 6),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  upCone.position.y = 1.28;
  upArrowGroup.add(upCone);

  const upStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.52, 6),
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })
  );
  upStem.position.y = 0.74;
  upArrowGroup.add(upStem);

  const upLabel = createFloatingLabel('⬆️ Naik ke Lantai 2', '#34d399');
  upLabel.position.set(0, 2.25, 0);
  upLabel.userData.baseY = 2.25;
  upLabel.userData.phase = 0.9;
  upArrowGroup.add(upLabel);
  floatingSprites.push(upLabel);

  const naikLantai2Portal = registerInteractiveGroup(upArrowGroup, {
    id: 'naik-lantai2',
    type: 'vertical',
    label: '⬆️ Naik ke Lantai 2 (Loteng)',
    highlightColor: 0x10b981,
    isInterior: true,
  });
  naikLantai2Portal.userData.arrowHead = upCone;
  naikLantai2Portal.userData.labelSprite = upLabel;
  house.add(naikLantai2Portal);
  interactiveObjects.push(naikLantai2Portal);

  // Penanda Panah Turun (Lantai 2 -> Lantai 1) di ruang loteng depan tengah
  const downArrowGroup = new THREE.Group();
  downArrowGroup.position.set(0, 4.2, -1.4);

  const downBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.74, 0.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  downBase.position.y = 0.1;
  downArrowGroup.add(downBase);

  const downCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 0.68, 6),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  downCone.rotation.x = Math.PI;
  downCone.position.y = 0.82;
  downArrowGroup.add(downCone);

  const downStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.46, 6),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })
  );
  downStem.position.y = 1.32;
  downArrowGroup.add(downStem);

  const downLabel = createFloatingLabel('⬇️ Turun ke Lantai 1', '#38bdf8');
  downLabel.position.set(0, 2.2, 0);
  downLabel.userData.baseY = 2.2;
  downLabel.userData.phase = 2.4;
  downArrowGroup.add(downLabel);
  floatingSprites.push(downLabel);

  const turunLantai1Portal = registerInteractiveGroup(downArrowGroup, {
    id: 'turun-lantai1',
    type: 'vertical',
    label: '⬇️ Turun ke Lantai 1',
    highlightColor: 0x38bdf8,
    isInterior: true,
  });
  turunLantai1Portal.userData.arrowHead = downCone;
  turunLantai1Portal.userData.labelSprite = downLabel;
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

  return {
    house,
    wallMat,
    roofMat,
    emblemSignMat,
    modernExteriorGroup,
    muralPanelGroup,
    muralMat,
    floor2RoomDoors: {
      'lantai2-publik': lantai2PublikDoor,
      'lantai2-privat': lantai2PrivatDoor,
    },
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
 * Membuat 360 bintang ringan (THREE.Points) di belahan atas kubah langit untuk tema malam.
 */
function createStarField(count = 360, radius = 132) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tintPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xe0f2fe),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xc7d2fe),
  ];

  // PRNG deterministik ringan agar rasi bintang stabil & rapi
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2;
    // Sebar merata di atas horizon (elevasi ~7° sampai 90°)
    const u = 0.12 + rand() * 0.88;
    const phi = Math.acos(u);
    const sinPhi = Math.sin(phi);

    positions[i * 3] = radius * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

    const tint = tintPalette[i % tintPalette.length];
    const brightness = 0.65 + rand() * 0.35;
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
  return stars;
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
  sprite.position.set(-34, 15, -108);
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
 * 1. `bulan-portal`  (Bulan bercahaya lembut di sisi kiri atas langit)
 * 2. `planet-portal` (Planet kerdil bercincin di sisi kanan atas langit)
 */
function buildCelestialPortals() {
  // 1. Bulan Portal (Kiri Atas)
  const bulanGroup = new THREE.Group();
  bulanGroup.position.set(-25, 24, -36);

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

  // 2. Planet Kerdil Bercincin (Kanan Atas)
  const planetGroup = new THREE.Group();
  planetGroup.position.set(27, 25, -38);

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

  // Garis pantai pasir tipis di sisi timur (x = 18..23)
  const shore = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 175),
    new THREE.MeshLambertMaterial({ color: 0xe6d29c })
  );
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(20.5, -0.035, -4);
  group.add(shore);

  // Perairan laut tenang di sisi timur (x > 22)
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.35,
    metalness: 0.08,
  });
  const eastSea = new THREE.Mesh(new THREE.PlaneGeometry(130, 210), seaMat);
  eastSea.rotation.x = -Math.PI / 2;
  eastSea.position.set(86, -0.03, -4);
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

  // Bintang malam (360 titik THREE.Points, tampil otomatis saat tema malam)
  const starField = createStarField(360, 132);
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
  sunLight.position.set(10, 18, 12);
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

  // 1. Tanah halaman berumput luas 360° (mencakup halaman depan, samping garasi, & halaman belakang)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 44),
    new THREE.MeshLambertMaterial({ color: 0x5ea352 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.02, -3.5);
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

  // Jalur setapak dari gerbang ke pintu rumah + jalan setapak keliling 360° (semua walkable)
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const pathway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 10.6), pathMat);
  pathway.position.set(0, 0.01, 5.2);
  pathway.userData.walkable = true;
  standardEnvGroup.add(pathway);
  walkableObjects.push(pathway);

  // Jalan setapak keliling (kanan luar garasi, halaman belakang, kiri samping, & penghubung depan)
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

  // Pagar keliling utuh 4 sisi (depan kiri/kanan, samping kiri/kanan, & pagar belakang)
  const fenceMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const fencePostMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  [-8.1, 8.1].forEach((fx) => {
    const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.95, 0.22), fenceMat);
    fenceRail.position.set(fx, 0.48, 9.5);
    standardEnvGroup.add(fenceRail);
    obstacleObjects.push(fenceRail);
  });

  [-14.2, 14.2].forEach((fx) => {
    const sideFence = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 26.3), fenceMat);
    sideFence.position.set(fx, 0.48, -3.65);
    standardEnvGroup.add(sideFence);
    obstacleObjects.push(sideFence);
  });

  const backFence = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.95, 0.22), fenceMat);
  backFence.position.set(0, 0.48, -16.8);
  standardEnvGroup.add(backFence);
  obstacleObjects.push(backFence);

  // Tiang sudut pagar keliling
  [
    [-14.2, 9.5],
    [14.2, 9.5],
    [-14.2, -16.8],
    [14.2, -16.8],
    [0, -16.8],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.45), fencePostMat);
    post.position.set(px, 0.62, pz);
    standardEnvGroup.add(post);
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

  // Dekorasi pohon & semak low-poly ringan di 4 sudut pagar keliling (bebas jalur jalan 360°)
  standardEnvGroup.add(createLowPolyTree(-11.8, 6.8, 1.15));
  standardEnvGroup.add(createLowPolyTree(12.2, 6.9, 1.05));
  standardEnvGroup.add(createLowPolyTree(-11.8, -3.5, 1.2));
  standardEnvGroup.add(createLowPolyTree(-11.6, -14.2, 1.25));
  standardEnvGroup.add(createLowPolyTree(11.6, -14.2, 1.18));
  standardEnvGroup.add(createBush(-5.8, 8.3, 0.55));
  standardEnvGroup.add(createBush(5.8, 8.2, 0.52));
  standardEnvGroup.add(createBush(-6.2, -14.8, 0.56));
  standardEnvGroup.add(createBush(6.2, -14.8, 0.54));

  // Cincin Panorama Horizon 360° Prosedural (pantai / sawah / kota — 1 mesh ringan, 0 beban per-frame)
  const horizonRing = createHorizonRing();
  standardEnvGroup.add(horizonRing.mesh);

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

  // 3. Bangunan Rumah 2 Lantai (Lantai 1 + Lantai 2 / Loteng + 2 Pintu Kamar + Panah Atas/Turun + Modern Exterior)
  const {
    house,
    wallMat,
    roofMat,
    emblemSignMat,
    modernExteriorGroup,
    muralPanelGroup,
    muralMat,
    floor2RoomDoors,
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

  // 3b. Grup Dekorasi Opsional per Wilayah Khusus (Sekolah & Pasar Ekosistem — v1.7c)
  // Tersembunyi 100% bersih saat berada di Rumah Standar / Rumah User biasa
  const schoolDecorGroup = new THREE.Group();
  schoolDecorGroup.name = 'territory-decor-sekolah';
  schoolDecorGroup.visible = false;

  // Tiang Bendera Merah Putih di halaman depan Sekolah (sisi kanan jalur)
  const schoolFlagPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.58, 0.34, 8),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  schoolFlagPlinth.position.set(4.35, 0.17, 5.8);
  schoolDecorGroup.add(schoolFlagPlinth);

  const schoolFlagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 5.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.35 })
  );
  schoolFlagPole.position.set(4.35, 2.95, 5.8);
  schoolDecorGroup.add(schoolFlagPole);

  const schoolFlagFinial = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 })
  );
  schoolFlagFinial.position.set(4.35, 5.75, 5.8);
  schoolDecorGroup.add(schoolFlagFinial);

  const schoolFlagBanner = new THREE.Group();
  schoolFlagBanner.position.set(4.35, 5.08, 5.8);
  const schoolFlagRed = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.42, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  schoolFlagRed.position.set(0.68, 0.21, 0);
  schoolFlagBanner.add(schoolFlagRed);
  const schoolFlagWhite = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.42, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
  );
  schoolFlagWhite.position.set(0.68, -0.21, 0);
  schoolFlagBanner.add(schoolFlagWhite);
  schoolDecorGroup.add(schoolFlagBanner);

  // Penanda area Lantai 1: Ruang Guru & Administrasi
  const schoolAreaLabel = createFloatingLabel('👩‍🏫 Ruang Guru & Administrasi (Lt. 1)', '#38bdf8');
  schoolAreaLabel.position.set(0, 3.15, -2.35);
  schoolAreaLabel.scale.set(3.2, 0.64, 1);
  schoolAreaLabel.userData.baseY = 3.15;
  schoolAreaLabel.userData.phase = 1.6;
  schoolDecorGroup.add(schoolAreaLabel);
  floatingSprites.push(schoolAreaLabel);

  scene.add(schoolDecorGroup);

  const marketDecorGroup = new THREE.Group();
  marketDecorGroup.name = 'territory-decor-pasar';
  marketDecorGroup.visible = false;

  // Kanopi kios tenda bergaris ringan di kiri & kanan halaman depan Pasar (bebas jalur pintu)
  const marketPostMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const marketCounterMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const marketCrateColors = [0x10b981, 0xfbbf24, 0xef4444];

  [-3.85, 3.85].forEach((mx, stallIdx) => {
    const stallGroup = new THREE.Group();
    stallGroup.position.set(mx, 0, 1.55);

    // 2 tiang depan kanopi tenda
    [-1.18, 1.18].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.35, 6), marketPostMat);
      post.position.set(px, 1.175, 0.72);
      stallGroup.add(post);
    });

    // Atap kanopi tenda bergaris oranye & krem (5 jalur)
    const stripes = 5;
    const width = 2.65;
    const sw = width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      const isWarm = (i + stallIdx) % 2 === 0;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(sw - 0.015, 0.1, 1.68),
        new THREE.MeshLambertMaterial({ color: isWarm ? 0xf97316 : 0xfef3c7 })
      );
      stripe.position.set(-width / 2 + sw * (i + 0.5), 2.48, 0.08);
      stripe.rotation.x = 0.24;
      stallGroup.add(stripe);

      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(sw - 0.015, 0.22, 0.06),
        new THREE.MeshLambertMaterial({ color: isWarm ? 0xea580c : 0xfde68a })
      );
      flap.position.set(-width / 2 + sw * (i + 0.5), 2.16, 0.88);
      stallGroup.add(flap);
    }

    // Meja lapak & peti pajangan di bawah kanopi
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.78, 0.8), marketCounterMat);
    counter.position.set(0, 0.39, 0.28);
    stallGroup.add(counter);

    [-0.64, 0, 0.64].forEach((cx, cIdx) => {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.28, 0.48),
        new THREE.MeshLambertMaterial({ color: marketCrateColors[(cIdx + stallIdx) % 3] })
      );
      crate.position.set(cx, 0.92, 0.28);
      stallGroup.add(crate);
    });

    marketDecorGroup.add(stallGroup);
  });

  // Penanda area Lantai 1: Kios & Pasar Ekosistem
  const marketAreaLabel = createFloatingLabel('🏪 Kios & Pasar Ekosistem', '#fb923c');
  marketAreaLabel.position.set(0, 3.15, -2.35);
  marketAreaLabel.scale.set(3.0, 0.62, 1);
  marketAreaLabel.userData.baseY = 3.15;
  marketAreaLabel.userData.phase = 2.1;
  marketDecorGroup.add(marketAreaLabel);
  floatingSprites.push(marketAreaLabel);

  scene.add(marketDecorGroup);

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
  function updateVisuals(elapsedTime, delta = 0.016) {
    for (const sprite of floatingSprites) {
      sprite.position.y =
        sprite.userData.baseY + Math.sin(elapsedTime * 2.2 + sprite.userData.phase) * 0.08;
    }
    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }
    if (starField.visible) {
      starField.rotation.y = elapsedTime * 0.004;
    }

    // Rotasi lambat 2 portal benda langit
    bulanPortal.userData.spinTarget.rotation.y = elapsedTime * 0.14;
    planetPortal.userData.spinTarget.rotation.y = elapsedTime * 0.22;

    // Animasi ringan 3 objek horizon interaktif pada tema standar
    if (horizonPortals.container.visible) {
      horizonPortals.balonPortal.userData.animTarget.position.y =
        Math.sin(elapsedTime * 1.15) * 0.55;
      horizonPortals.balonPortal.userData.animTarget.rotation.y = elapsedTime * 0.18;

      horizonPortals.perahuPortal.userData.animTarget.position.y =
        Math.sin(elapsedTime * 1.55) * 0.12;
      horizonPortals.perahuPortal.userData.animTarget.rotation.z =
        Math.sin(elapsedTime * 1.25) * 0.045;

      horizonPortals.ujungJalanPortal.userData.animTarget.rotation.y = elapsedTime * 1.6;
      horizonPortals.ujungJalanPortal.userData.animTarget.position.y =
        3.85 + Math.sin(elapsedTime * 2.6) * 0.12;

      horizonPortals.basementPortal.userData.animTarget.position.y =
        1.28 + Math.sin(elapsedTime * 2.8) * 0.1;
      horizonPortals.basementPortal.userData.animTarget.rotation.y = elapsedTime * 1.4;

      if (horizonPortals.dermagaSpotPortal?.userData?.animTarget) {
        horizonPortals.dermagaSpotPortal.userData.animTarget.rotation.y = elapsedTime * 0.72;
      }
    }

    // Animasi Panah Vertikal Lantai 1 <-> Lantai 2
    if (house.visible) {
      if (naikLantai2Portal.userData.arrowHead) {
        naikLantai2Portal.userData.arrowHead.position.y = 1.28 + Math.sin(elapsedTime * 3.0) * 0.08;
        naikLantai2Portal.userData.arrowHead.rotation.y = elapsedTime * 1.5;
      }
      if (turunLantai1Portal.userData.arrowHead) {
        turunLantai1Portal.userData.arrowHead.position.y = 0.82 - Math.sin(elapsedTime * 3.0) * 0.08;
        turunLantai1Portal.userData.arrowHead.rotation.y = -elapsedTime * 1.5;
      }
    }

    // Animasi Portal Kembali pada rumah bertema khusus
    if (returnPortal.visible && returnPortal.userData.coreMesh) {
      returnPortal.userData.coreMesh.rotation.y = elapsedTime * 1.8;
      returnPortal.userData.coreMesh.position.y = 1.45 + Math.sin(elapsedTime * 2.5) * 0.09;
    }

    // Animasi ringan bendera Sekolah saat wilayah Sekolah aktif
    if (schoolDecorGroup.visible) {
      schoolFlagBanner.rotation.y = Math.sin(elapsedTime * 2.4) * 0.14;
    }

    // Animasi lingkungan tema khusus aktif (awan, ombak, lentera gua, gelembung & ikan)
    themeEnvironments.update(elapsedTime, delta);
    treasureProps.update(elapsedTime);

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

  // State corak dinding & panel mural anti-error (WebGL-safe dengan dispose bersih)
  let lastWallTexKey = '';
  let activeWallTexture = null;
  let activeMuralTexture = null;
  let muralLoadToken = 0;
  let muralTimeoutId = null;
  let muralLoadStatus = { status: 'none', url: '', message: '' };
  let lastMuralRequestedUrl = '';

  function clearMuralTimeout() {
    if (muralTimeoutId !== null) {
      window.clearTimeout(muralTimeoutId);
      muralTimeoutId = null;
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
      wallPattern = DEFAULT_WALL_PATTERN,
      horizonTheme = DEFAULT_HORIZON_THEME,
      muralUrl = '',
      isLoggedIn = false,
      onAsyncVisualReady = null,
    } = {}
  ) {
    const territory = getTerritoryConfig(territoryId);
    const envTheme = getThemeConfig(themeId);

    // Aktifkan lingkungan sesuai tema modular (`standar` vs 4 tema khusus)
    const isSpecialEnv = Boolean(envTheme.hideStandardYard);
    const hideHouse = Boolean(envTheme.hideMainHouse);
    const isStandardHome = !isSpecialEnv && !hideHouse && territory.id === 'rumah';

    standardEnvGroup.visible = !isSpecialEnv;
    horizonPortals.container.visible = !isSpecialEnv;
    house.visible = !hideHouse;
    modernExteriorGroup.visible = isStandardHome;
    garageGroup.visible = isStandardHome;
    gerbang.visible = !hideHouse;
    rakUtama.visible = !hideHouse;
    mejaKerja.visible = !hideHouse;
    papanTaman.visible = !hideHouse;
    returnPortal.visible = isSpecialEnv && !hideHouse;
    schoolDecorGroup.visible = !isSpecialEnv && !hideHouse && territory.id === 'sekolah';
    marketDecorGroup.visible = !isSpecialEnv && !hideHouse && territory.id === 'pasar';
    themeEnvironments.setActiveTheme(envTheme.id);

    // Perbarui label panah naik ke Lantai 2 sesuai konteks wilayah (Sekolah -> Ruang Kelas)
    if (naikLantai2Portal?.userData?.labelSprite?.material) {
      const upText =
        territory.id === 'sekolah' ? '⬆️ Naik ke Ruang Kelas (Lt. 2)' : '⬆️ Naik ke Lantai 2';
      naikLantai2Portal.userData.label =
        territory.id === 'sekolah'
          ? '⬆️ Naik ke Ruang Kelas (Lantai 2)'
          : '⬆️ Naik ke Lantai 2 (Loteng)';
      const prevUpMap = naikLantai2Portal.userData.labelSprite.material.map;
      naikLantai2Portal.userData.labelSprite.material.map = createFloatingLabelTexture(
        upText,
        territory.id === 'sekolah' ? '#38bdf8' : '#34d399'
      );
      naikLantai2Portal.userData.labelSprite.material.needsUpdate = true;
      prevUpMap?.dispose();
    }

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

    if (roofMat && territory.roofHex) {
      roofMat.color.set(territory.roofHex);
    }

    const effectiveSkyHex = envTheme.useCustomSky ? envTheme.skyHex : warnaLangit || '#93c5fd';
    const effectiveFogHex = envTheme.useCustomSky ? envTheme.fogHex : fogHex || effectiveSkyHex;
    const isNight =
      envTheme.forceNight !== null ? envTheme.forceNight : isNightSkyColor(effectiveSkyHex);

    // Sinkronkan cincin panorama horizon 360° (pantai / sawah / kota) khusus daratan standar
    horizonRing.setTheme(normalizeHorizonTheme(horizonTheme), isNight);

    // Perbarui Sky Dome prosedural, kabut eksponensial, bintang malam & pendaran horizon secara real-time
    const prevSkyMap = skyDomeMat.map;
    skyDomeMat.map = createSkyDomeTexture(effectiveSkyHex, effectiveFogHex, isNight);
    skyDomeMat.needsUpdate = true;
    prevSkyMap?.dispose();

    scene.background.set(effectiveFogHex);
    scene.fog.color.set(effectiveFogHex);
    scene.fog.density = envTheme.useCustomSky
      ? envTheme.fogDensity
      : isNight
        ? 0.0165
        : 0.014;

    starField.visible = isNight && showCelestials;
    horizonGlow.visible = !isNight && showCelestials;

    if (envTheme.useCustomSky && envTheme.lighting) {
      const l = envTheme.lighting;
      hemiLight.color.setHex(l.hemiSky);
      hemiLight.groundColor.setHex(l.hemiGround);
      hemiLight.intensity = l.hemiIntensity;
      ambientLight.color.setHex(l.ambientColor);
      ambientLight.intensity = l.ambientIntensity;
      sunLight.color.setHex(l.sunColor);
      sunLight.intensity = l.sunIntensity;
    } else if (isNight) {
      hemiLight.color.set(0x64748b);
      hemiLight.groundColor.set(0x1e293b);
      hemiLight.intensity = 0.65;
      ambientLight.color.set(0xffffff);
      ambientLight.intensity = 0.38;
      sunLight.color.set(0x93c5fd);
      sunLight.intensity = 0.55;
      outerGroundMat.color.set(0x22382c);
      standardHorizon.seaMat.color.set(0x0c4a6e);
    } else {
      const skyTint = new THREE.Color(effectiveSkyHex).lerp(new THREE.Color(0xffffff), 0.45);
      hemiLight.color.copy(skyTint);
      hemiLight.groundColor.set(0x3f6212);
      hemiLight.intensity = 0.85;
      ambientLight.color.set(0xffffff);
      ambientLight.intensity = 0.45;
      sunLight.color.set(0xfffbeb);
      sunLight.intensity = 1.15;
      outerGroundMat.color.set(0x528f48);
      standardHorizon.seaMat.color.set(0x0ea5e9);
    }

    // Perbarui papan fasad depan sesuai teritori (Rumah memakai emblem+nama pemilik;
    // Sekolah/Taman/Bengkel memakai emoji+nama wilayah + nama pulau sebagai caption)
    if (emblemSignMat) {
      const prevMap = emblemSignMat.map;
      const isHome = territory.id === 'rumah';
      const signTitle = isHome ? nama : territory.name;
      const signEmoji = isHome ? emblemEmoji : territory.emoji;
      const signCaption = isHome
        ? envTheme.id === DEFAULT_THEME_ID
          ? 'RUMAH MEMORI 3D'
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

    // Perbarui ID slot & label melayang 3 objek penyimpanan sesuai teritori aktif
    for (const [baseKey, group] of Object.entries(slotGroupsByBaseKey)) {
      const slotCfg = territory.slots[baseKey];
      if (!slotCfg) continue;

      group.userData.interactiveId = slotCfg.id;
      group.userData.label = slotCfg.label;

      const sprite = group.userData.labelSprite;
      if (sprite?.material) {
        const prevSpriteMap = sprite.material.map;
        sprite.material.map = createFloatingLabelTexture(
          slotCfg.shortLabel || slotCfg.label,
          territory.accentHex || group.userData.labelAccent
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
    standardEnvGroup.visible = true;
    horizonPortals.container.visible = false;
    schoolDecorGroup.visible = false;
    marketDecorGroup.visible = false;
    garageGroup.visible = false;
    muralPanelGroup.visible = false;
    house.visible = true;
    gerbang.visible = true;
    rakUtama.visible = true;
    mejaKerja.visible = true;
    papanTaman.visible = true;
    returnPortal.visible = false;
    starField.visible = false;
    horizonGlow.visible = true;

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
    getMuralStatus: () => ({ ...muralLoadStatus }),
    setTreasureDisplay: treasureProps.setDisplay,
    updateVisuals,
    dispose() {
      clearMuralTimeout();
      window.removeEventListener('resize', handleResize);
      activeWallTexture?.dispose();
      activeMuralTexture?.dispose();
      horizonRing.dispose();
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
      themeEnvironments.dispose();
      stepTrail.dispose();
      renderer.dispose();
    },
  };
}
