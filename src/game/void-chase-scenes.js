/**
 * 3 Arena 3D Khusus Game Tahap 3 — 100% Prosedural & Terisolasi (`src/game/` — Fase v2.6).
 *
 * 1. `void-fortress` : 🎭 Benteng Void Hunter — aula & lorong bercabang berkabut jarak dekat,
 *    3 lapisan visual Void (*Obsidian Hijau*, *Ungu Pekat*, *Hampa Abu-Abu*), fase intimidasi 3.5d,
 *    9 portal mistik berwujud beragam (Pintu Obsidian, Cakram Yantra, Sigil Bintang, Cincin Astral,
 *    Monolit Retak — 0 petunjuk), 4 Pad Sigil Lantai (`+6d` + cooldown), & sosok bos Void Hunter.
 * 2. `void-hell`     : 🔥 Dimensi Neraka — Labirin Bara — labirin bercabang lebih luas & berliku
 *    dengan kabut merah pekat, partikel bara `THREE.Points` (1 draw call), 11 portal mistik
 *    menyesatkan (0 petunjuk), 2 Pad Sigil Lantai (`+4d`), & pengejaran aktif Void Hunter.
 * 3. `void-heaven`   : ✨ Dimensi Surga — Suaka Cahaya — Pelataran Utama (Prasasti Petunjuk +
 *    Gerbang Cahaya Keluar) + 3 Pemandangan Putih Damai (*Taman Awan Putih*, *Cermin Langit Sunyi*,
 *    *Serambi Cahaya Abadi*) yang masing-masing punya portal kembali ke Pelataran Utama.
 *    0 Void Hunter, timer berhenti total, & 0 layar merayap.
 *
 * Standar Wajib Anti-Bug:
 * - `camera.rotation.order = 'YXZ'` konsisten.
 * - 0 file 3D eksternal, 0 `THREE.Line` kaku, patuh penuh Smart Eco Mode (`isIdle`).
 * - Pion posisi 3D + Tap-to-Go + jejak panah (*object pool*) + hitbox ramah jari PC & HP.
 * - `hideAll()` membersihkan total `scene.fog`, getaran kamera, & seluruh grup arena agar 0% bocor.
 */

import * as THREE from 'three';
import { createHeavenWorldFill } from '../engine/ambient/scene-fill.js';
import { drawFittedSignText } from '../engine/sign-text.js';
import {
  VOID_CATCH_DISTANCE_METERS,
  VOID_SHAKE_DISTANCE_METERS,
  isLazyHellDimension,
} from './void-chase-state.js';

export { isLazyHellDimension };

const FORTRESS_WALK_BOUNDS = Object.freeze({ minX: -20.5, maxX: 20.5, minZ: -20.5, maxZ: 20.5 });
const FORTRESS_COLLIDERS = Object.freeze([
  // 4 Pilar Obsidian Tengah
  Object.freeze({ minX: -7.1, maxX: -4.5, minZ: -6.3, maxZ: -3.7 }),
  Object.freeze({ minX: 4.5, maxX: 7.1, minZ: -6.3, maxZ: -3.7 }),
  Object.freeze({ minX: -7.1, maxX: -4.5, minZ: 3.7, maxZ: 6.3 }),
  Object.freeze({ minX: 4.5, maxX: 7.1, minZ: 3.7, maxZ: 6.3 }),
  // 4 Sekat Lorong Sayap Bercabang (menyembunyikan portal di balik sudut)
  Object.freeze({ minX: -14.2, maxX: -12.0, minZ: -15.2, maxZ: -8.6 }),
  Object.freeze({ minX: 12.0, maxX: 14.2, minZ: -15.2, maxZ: -8.6 }),
  Object.freeze({ minX: -14.2, maxX: -12.0, minZ: 8.6, maxZ: 15.2 }),
  Object.freeze({ minX: 12.0, maxX: 14.2, minZ: 8.6, maxZ: 15.2 }),
]);

const HELL_WALK_BOUNDS = Object.freeze({ minX: -22.0, maxX: 22.0, minZ: -22.0, maxZ: 22.0 });
const HELL_COLLIDERS = Object.freeze([
  // Monolit Bara Pusat Kawah
  Object.freeze({ minX: -1.45, maxX: 1.45, minZ: -1.45, maxZ: 1.45 }),
  // 4 Jurang Kawah Lava Terbuka (pembatas pagar batu retak agar pemain tidak jatuh ke lava namun jelas melihat jurang!)
  Object.freeze({ minX: -17.5, maxX: -3.5, minZ: -17.5, maxZ: -3.5 }),
  Object.freeze({ minX: 3.5, maxX: 17.5, minZ: -17.5, maxZ: -3.5 }),
  Object.freeze({ minX: -17.5, maxX: -3.5, minZ: 3.5, maxZ: 17.5 }),
  Object.freeze({ minX: 3.5, maxX: 17.5, minZ: 3.5, maxZ: 17.5 }),
]);

const HEAVEN_PLAZA_BOUNDS = Object.freeze({ minX: -15.6, maxX: 15.6, minZ: -14.8, maxZ: 15.6 });
const HEAVEN_PLAZA_COLLIDERS = Object.freeze([
  Object.freeze({ minX: -7.9, maxX: -5.7, minZ: -11.1, maxZ: -8.9 }),
  Object.freeze({ minX: 5.7, maxX: 7.9, minZ: -11.1, maxZ: -8.9 }),
  Object.freeze({ minX: -7.9, maxX: -5.7, minZ: -5.1, maxZ: -2.9 }),
  Object.freeze({ minX: 5.7, maxX: 7.9, minZ: -5.1, maxZ: -2.9 }),
  Object.freeze({ minX: -7.9, maxX: -5.7, minZ: 0.9, maxZ: 3.1 }),
  Object.freeze({ minX: 5.7, maxX: 7.9, minZ: 0.9, maxZ: 3.1 }),
  Object.freeze({ minX: -7.9, maxX: -5.7, minZ: 6.9, maxZ: 9.1 }),
  Object.freeze({ minX: 5.7, maxX: 7.9, minZ: 6.9, maxZ: 9.1 }),
]);

const HEAVEN_VISTA_BOUNDS = Object.freeze({ minX: -15.2, maxX: 15.2, minZ: -15.2, maxZ: 15.2 });
const HEAVEN_COLONNADE_COLLIDERS = Object.freeze([
  Object.freeze({ minX: -6.2, maxX: -4.2, minZ: -12.0, maxZ: -10.0 }),
  Object.freeze({ minX: 4.2, maxX: 6.2, minZ: -12.0, maxZ: -10.0 }),
  Object.freeze({ minX: -6.2, maxX: -4.2, minZ: -6.5, maxZ: -4.5 }),
  Object.freeze({ minX: 4.2, maxX: 6.2, minZ: -6.5, maxZ: -4.5 }),
  Object.freeze({ minX: -6.2, maxX: -4.2, minZ: -1.0, maxZ: 1.0 }),
  Object.freeze({ minX: 4.2, maxX: 6.2, minZ: -1.0, maxZ: 1.0 }),
  Object.freeze({ minX: -6.2, maxX: -4.2, minZ: 4.5, maxZ: 6.5 }),
  Object.freeze({ minX: 4.2, maxX: 6.2, minZ: 4.5, maxZ: 6.5 }),
]);

const HEAVEN_SAGE_COLLIDERS = Object.freeze([
  Object.freeze({ minX: -13.5, maxX: -10.1, minZ: -8.5, maxZ: -5.1 }),
  Object.freeze({ minX: 10.1, maxX: 13.5, minZ: -8.5, maxZ: -5.1 }),
  Object.freeze({ minX: -13.5, maxX: -10.1, minZ: 4.1, maxZ: 7.5 }),
  Object.freeze({ minX: 10.1, maxX: 13.5, minZ: 4.1, maxZ: 7.5 }),
]);

export const LAZY_HEAVEN_DIMENSION_IDS = Object.freeze([
  'heaven-light',
  'heaven-sage',
  'heaven-wind',
]);

export function isLazyHeavenDimension(viewId) {
  return LAZY_HEAVEN_DIMENSION_IDS.includes(viewId);
}

export const HEAVEN_SUBVIEW_META = Object.freeze({
  plaza: Object.freeze({
    id: 'plaza',
    emoji: '🕊️',
    title: 'Dimensi Surga — Surga Utama',
    subtitle: 'Pelataran Suaka Cahaya • Bangau Putih & Teratai • Waktu Jeda',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 13.2),
      startYaw: 0,
      startPitch: -0.01,
      eyeHeight: 1.7,
      walkBounds: HEAVEN_PLAZA_BOUNDS,
      dronePosition: new THREE.Vector3(0, 22.0, 22.0),
      droneYaw: 0,
      dronePitch: -0.66,
      droneBounds: Object.freeze({ minX: -24, maxX: 24, minZ: -24, maxZ: 24 }),
      colliders: HEAVEN_PLAZA_COLLIDERS,
    }),
  }),
  clouds: Object.freeze({
    id: 'clouds',
    emoji: '☁️',
    title: 'Dimensi Surga — Taman Awan Putih',
    subtitle: 'Pemandangan Damai • Waktu Jeda • Void Hunter Tidak Dapat Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.5),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: HEAVEN_VISTA_BOUNDS,
      dronePosition: new THREE.Vector3(0, 21.0, 21.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -24, maxX: 24, minZ: -24, maxZ: 24 }),
      colliders: Object.freeze([]),
    }),
  }),
  mirror: Object.freeze({
    id: 'mirror',
    emoji: '🪞',
    title: 'Dimensi Surga — Cermin Langit Sunyi',
    subtitle: 'Danau Kaca Sunyi • Waktu Jeda • Void Hunter Tidak Dapat Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.8),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: HEAVEN_VISTA_BOUNDS,
      dronePosition: new THREE.Vector3(0, 21.0, 21.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -24, maxX: 24, minZ: -24, maxZ: 24 }),
      colliders: Object.freeze([]),
    }),
  }),
  colonnade: Object.freeze({
    id: 'colonnade',
    emoji: '🏛️',
    title: 'Dimensi Surga — Serambi Cahaya Abadi',
    subtitle: 'Serambi Pilar Putih • Waktu Jeda • Void Hunter Tidak Dapat Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 11.8),
      startYaw: 0,
      startPitch: -0.01,
      eyeHeight: 1.7,
      walkBounds: HEAVEN_VISTA_BOUNDS,
      dronePosition: new THREE.Vector3(0, 22.0, 22.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -24, maxX: 24, minZ: -24, maxZ: 24 }),
      colliders: HEAVEN_COLONNADE_COLLIDERS,
    }),
  }),
  'heaven-light': Object.freeze({
    id: 'heaven-light',
    emoji: '✨',
    title: 'Dimensi Cahaya — Surga Cahaya',
    subtitle: 'Aurora Berlapis & Pilar Cahaya • Waktu Jeda • Void Hunter Tidak Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 13.0),
      startYaw: 0,
      startPitch: 0.04,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -16.4, maxX: 16.4, minZ: -15.0, maxZ: 16.4 }),
      dronePosition: new THREE.Vector3(0, 24.0, 24.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -28, maxZ: 28 }),
      colliders: Object.freeze([]),
    }),
  }),
  'heaven-sage': Object.freeze({
    id: 'heaven-sage',
    emoji: '🪷',
    title: 'Dimensi Pertapa — Surga Pertapa',
    subtitle: 'Monolit Yantra Prisma & Pulau Melayang • Waktu Jeda • Void Hunter Tidak Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 12.6),
      startYaw: 0,
      startPitch: 0.03,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -15.2, maxX: 15.2, minZ: -14.8, maxZ: 15.2 }),
      dronePosition: new THREE.Vector3(0, 24.0, 25.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -28, maxZ: 28 }),
      colliders: HEAVEN_SAGE_COLLIDERS,
    }),
  }),
  'heaven-wind': Object.freeze({
    id: 'heaven-wind',
    emoji: '🌬️',
    title: 'Dimensi Angin Bening — Surga Angin Murni',
    subtitle: 'Langit Awan Luas & Pita Angin Murni • Waktu Jeda • Void Hunter Tidak Masuk',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 13.6),
      startYaw: 0,
      startPitch: 0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -17.6, maxX: 17.6, minZ: -16.0, maxZ: 17.6 }),
      dronePosition: new THREE.Vector3(0, 24.0, 25.0),
      droneYaw: 0,
      dronePitch: -0.62,
      droneBounds: Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 }),
      colliders: Object.freeze([]),
    }),
  }),
});

export const HELL_DIMENSION_META = Object.freeze({
  'hell-caldera': Object.freeze({
    id: 'hell-caldera',
    emoji: '🔥',
    title: 'Dimensi Neraka — Neraka Utama (Jurang Kawah Lava)',
    shortTitle: 'Neraka Utama',
    subtitle: 'Jembatan Obsidian di Atas Kawah Lava • Void Hunter Memburu',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 20.0),
      startYaw: 0,
      startPitch: -0.06,
      eyeHeight: 1.7,
      walkBounds: HELL_WALK_BOUNDS,
      dronePosition: new THREE.Vector3(0, 22.0, 26.0),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -28, maxZ: 28 }),
      colliders: HELL_COLLIDERS,
    }),
  }),
  'hell-tsunami': Object.freeze({
    id: 'hell-tsunami',
    emoji: '🌊',
    title: 'Dimensi Neraka — Lautan Tsunami Merah',
    shortTitle: 'Tsunami Merah',
    subtitle: 'Gelombang Tsunami Bara Merayap Maju • Pilih Portal Sebelum Tergulung',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.5),
      startYaw: 0,
      startPitch: 0.06,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -17.0, maxX: 17.0, minZ: -17.0, maxZ: 17.0 }),
      walkRadius: 16.4,
      dronePosition: new THREE.Vector3(0, 24.0, 26.0),
      droneYaw: 0,
      dronePitch: -0.64,
      droneBounds: Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 }),
      colliders: Object.freeze([]),
    }),
  }),
  'hell-eye': Object.freeze({
    id: 'hell-eye',
    emoji: '👁️',
    title: 'Dimensi Neraka — Langit Bermata Pengintai',
    shortTitle: 'Langit Bermata',
    subtitle: 'Mata Kolosal Membesar & Sorot Cahaya Menyapu • Terus Bergerak Mengelak',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 11.8),
      startYaw: 0,
      startPitch: 0.14,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -19.5, maxX: 19.5, minZ: -19.5, maxZ: 19.5 }),
      walkRadius: 19.2,
      dronePosition: new THREE.Vector3(0, 26.0, 28.0),
      droneYaw: 0,
      dronePitch: -0.62,
      droneBounds: Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 }),
      colliders: Object.freeze([]),
    }),
  }),
  'hell-shrinking': Object.freeze({
    id: 'hell-shrinking',
    emoji: '🌋',
    title: 'Dimensi Neraka — Dataran Menyusut',
    shortTitle: 'Dataran Menyusut',
    subtitle: 'Pulau Obsidian Dimakan Lahar & Bayangan Bara Memburu • Cepat Masuk Portal',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 11.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -19.0, maxX: 19.0, minZ: -19.0, maxZ: 19.0 }),
      walkRadius: 18.3,
      dronePosition: new THREE.Vector3(0, 25.0, 26.0),
      droneYaw: 0,
      dronePitch: -0.66,
      droneBounds: Object.freeze({ minX: -30, maxX: 30, minZ: -30, maxZ: 30 }),
      colliders: Object.freeze([]),
    }),
  }),
  'hell-freefall': Object.freeze({
    id: 'hell-freefall',
    emoji: '🕳️',
    title: 'Dimensi Neraka — Terjun Bebas Lahar & Bayangan Hitam',
    shortTitle: 'Terjun Bebas Lahar',
    subtitle: 'Jatuh di Sumur Jurang • Dasar Lahar Kian Mendekat & 4 Bayangan Hitam Memburu',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 9.2),
      startYaw: 0,
      startPitch: -0.14,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -14.8, maxX: 14.8, minZ: -14.8, maxZ: 14.8 }),
      walkRadius: 14.2,
      dronePosition: new THREE.Vector3(0, 22.0, 22.0),
      droneYaw: 0,
      dronePitch: -0.72,
      droneBounds: Object.freeze({ minX: -24, maxX: 24, minZ: -24, maxZ: 24 }),
      colliders: Object.freeze([]),
    }),
  }),
  'hell-titan': Object.freeze({
    id: 'hell-titan',
    emoji: '👹',
    title: 'Dimensi Neraka — Titan Penjaga Neraka Kolosal',
    shortTitle: 'Titan Penjaga Neraka',
    subtitle: 'Final Boss Kosmis Menjulang di Horizon Utara • Hindari Kawanan Pengejar Titan',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 13.5),
      startYaw: 0,
      startPitch: 0.16,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -19.6, maxX: 19.6, minZ: -19.6, maxZ: 19.6 }),
      walkRadius: 19.2,
      dronePosition: new THREE.Vector3(0, 25.0, 29.0),
      droneYaw: 0,
      dronePitch: -0.56,
      droneBounds: Object.freeze({ minX: -32, maxX: 32, minZ: -32, maxZ: 32 }),
      colliders: Object.freeze([]),
    }),
  }),
});

export const VOID_ARENA_CAMERA_CONFIGS = Object.freeze({
  'void-fortress': Object.freeze({
    startPosition: new THREE.Vector3(0, 1.7, 15.6),
    startYaw: 0,
    startPitch: -0.02,
    eyeHeight: 1.7,
    walkBounds: FORTRESS_WALK_BOUNDS,
    dronePosition: new THREE.Vector3(0, 12.0, 14.0),
    droneYaw: 0,
    dronePitch: -0.58,
    droneBounds: FORTRESS_WALK_BOUNDS,
    colliders: FORTRESS_COLLIDERS,
  }),
  'void-hell': HELL_DIMENSION_META['hell-caldera'].camera,
  'void-heaven': HEAVEN_SUBVIEW_META.plaza.camera,
});

// 3 Lapisan Visual Void untuk Benteng Void Hunter (bergeser setiap kali portal jebakan dimasuki)
const VOID_LAYER_PALETTES = Object.freeze([
  Object.freeze({
    bg: 0x050b0e,
    fog: 0x050b0e,
    hemiTop: 0x6ee7b7,
    hemiBottom: 0x090d14,
    dir: 0xa7f3d0,
    wall: 0x111827,
    wallEmissive: 0x051a18,
    floor: 0x0c141c,
    floorEmissive: 0x041d19,
    rune: 0x10b981,
    lightA: 0x10b981,
    lightB: 0xef4444,
    trail: 0x34d399,
  }),
  Object.freeze({
    bg: 0x0f0618,
    fog: 0x0f0618,
    hemiTop: 0xd8b4fe,
    hemiBottom: 0x13061f,
    dir: 0xe9d5ff,
    wall: 0x1b1029,
    wallEmissive: 0x2e1065,
    floor: 0x140b21,
    floorEmissive: 0x1e1b4b,
    rune: 0xa855f7,
    lightA: 0xa855f7,
    lightB: 0xec4899,
    trail: 0xc084fc,
  }),
  Object.freeze({
    bg: 0x10151c,
    fog: 0x10151c,
    hemiTop: 0xcbd5e1,
    hemiBottom: 0x0f172a,
    dir: 0xe2e8f0,
    wall: 0x1e2530,
    wallEmissive: 0x1e293b,
    floor: 0x151b24,
    floorEmissive: 0x0f172a,
    rune: 0x94a3b8,
    lightA: 0x94a3b8,
    lightB: 0x38bdf8,
    trail: 0x94a3b8,
  }),
]);

const FORTRESS_SAFE_SPOTS = Object.freeze([
  Object.freeze({ x: 0, z: 15.6, yaw: 0 }),
  Object.freeze({ x: 0, z: -15.6, yaw: Math.PI }),
  Object.freeze({ x: -16.8, z: 0, yaw: -Math.PI / 2 }),
  Object.freeze({ x: 16.8, z: 0, yaw: Math.PI / 2 }),
  Object.freeze({ x: -9.5, z: 12.2, yaw: -0.4 }),
  Object.freeze({ x: 9.5, z: 12.2, yaw: 0.4 }),
  Object.freeze({ x: -9.5, z: -12.2, yaw: -2.6 }),
  Object.freeze({ x: 9.5, z: -12.2, yaw: 2.6 }),
]);

const HELL_SAFE_SPOTS = Object.freeze([
  Object.freeze({ x: 0, z: 20.0, yaw: 0 }),
  Object.freeze({ x: 0, z: -20.0, yaw: Math.PI }),
  Object.freeze({ x: -20.0, z: 0, yaw: -Math.PI / 2 }),
  Object.freeze({ x: 20.0, z: 0, yaw: Math.PI / 2 }),
  Object.freeze({ x: -19.8, z: 19.4, yaw: -0.65 }),
  Object.freeze({ x: 19.8, z: 19.4, yaw: 0.65 }),
  Object.freeze({ x: -19.8, z: -19.4, yaw: -2.45 }),
  Object.freeze({ x: 19.8, z: -19.4, yaw: 2.45 }),
]);

function registerVoidInteractive(group, meta) {
  group.userData = {
    ...group.userData,
    interactiveId: meta.id,
    interactiveType: meta.type,
    label: meta.label,
    highlightColor: meta.highlightColor ?? 0x10b981,
    isInterior: false,
    highlightMeshes: [],
    ...meta,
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

function createFloatingSignSprite(
  text,
  accentHex = '#10b981',
  bgRgba = 'rgba(8, 15, 22, 0.88)',
  textColor = '#f8fafc',
  scaleX = 4.6,
  scaleY = 1.08
) {
  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 136;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 12;
  const y = 12;
  const w = canvas.width - 24;
  const h = canvas.height - 24;
  const r = 34;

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

  ctx.fillStyle = bgRgba;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 2,
    maxWidth: canvas.width - 64,
    maxHeight: 74,
    baseFontSize: 34,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: textColor,
    lineHeightRatio: 1.12,
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      fog: false,
    })
  );
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function createSoftParticleTexture(innerRgba, outerRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.55, outerRgba);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPortalSwirlTexture(c1, c2, c3) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.45, c2);
  grad.addColorStop(0.85, c3);
  grad.addColorStop(1, 'rgba(0,0,0,0.92)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.arc(0, 0, 32 + i * 14, 0, Math.PI * 1.25);
    ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMysticYantraTexture(primaryHex = '#5eead4', secondaryHex = '#c084fc') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 6, 128, 128, 120);
  grad.addColorStop(0, primaryHex);
  grad.addColorStop(0.5, secondaryHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = primaryHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(128, 128);
  const drawTri = (rad, up, col) => {
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const a = (up ? -Math.PI / 2 : Math.PI / 2) + (i * Math.PI * 2) / 3;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5;
    ctx.stroke();
  };
  drawTri(82, true, primaryHex);
  drawTri(82, false, secondaryHex);
  drawTri(50, true, '#ffffff');
  drawTri(50, false, primaryHex);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeavenSkyTexture(topHex = '#fefce8', midHex = '#dbeafe', lowHex = '#fef9c3') {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.28, midHex);
  grad.addColorStop(0.54, '#f8fcff');
  grad.addColorStop(0.72, '#ffffff');
  grad.addColorStop(0.88, lowHex);
  grad.addColorStop(1.0, '#e0f2fe');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeavenHorizonGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.32, 'rgba(254, 249, 195, 0.36)');
  grad.addColorStop(0.54, 'rgba(255, 255, 255, 0.68)');
  grad.addColorStop(0.76, 'rgba(224, 242, 254, 0.34)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHellCalderaSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#0d0203');
  grad.addColorStop(0.32, '#2a0605');
  grad.addColorStop(0.56, '#6e1108');
  grad.addColorStop(0.76, '#c2340a');
  grad.addColorStop(0.92, '#f97316');
  grad.addColorStop(1.0, '#fde047');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLavaLakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Dasar magma pijar merah-oranye-kuning
  const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 256);
  grad.addColorStop(0.0, '#fef08a');
  grad.addColorStop(0.38, '#fb923c');
  grad.addColorStop(0.72, '#ea580c');
  grad.addColorStop(1.0, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Keping kerak basalt gelap mengambang di atas aliran lava
  for (let i = 0; i < 48; i += 1) {
    const cx = ((i * 97) % 480) + 16;
    const cy = ((i * 151) % 480) + 16;
    const rx = 18 + (i % 5) * 9;
    const ry = 12 + (i % 4) * 7;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * 0.7) % Math.PI);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(28, 7, 5, 0.78)' : 'rgba(54, 14, 8, 0.64)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper Tugu Prasasti Panduan Putih-Emas di 3 Pemandangan Putih Dimensi Surga (v2.6.3).
 */
function createHeavenGuidePillar({ id, guideTopic, titleText, subtitleText, accentHex = '#f59e0b', marbleMat, goldMat }) {
  const group = new THREE.Group();
  const accentNum = new THREE.Color(accentHex).getHex();

  // Alas teratai bertingkat putih-emas
  const baseOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.42, 0.34, 12), marbleMat);
  baseOuter.position.y = 0.17;
  group.add(baseOuter);

  const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.055, 8, 24), goldMat);
  baseTrim.rotation.x = Math.PI / 2;
  baseTrim.position.y = 0.36;
  group.add(baseTrim);

  // Badan tugu prasasti pualam menjulang
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.42), marbleMat);
  shaft.position.y = 1.52;
  group.add(shaft);

  // Bingkai emas kiri-kanan-atas prasasti
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.56), goldMat);
  topCap.position.y = 2.74;
  group.add(topCap);

  // Papan prasasti mini di muka depan tugu
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 384;
  plaqueCanvas.height = 512;
  const pctx = plaqueCanvas.getContext('2d');
  pctx.fillStyle = '#fffbeb';
  pctx.fillRect(0, 0, 384, 512);
  pctx.strokeStyle = accentHex;
  pctx.lineWidth = 14;
  pctx.strokeRect(14, 14, 356, 484);
  drawFittedSignText(pctx, titleText, {
    x: 192,
    y: 180,
    maxWidth: 312,
    maxHeight: 200,
    baseFontSize: 40,
    minFontSize: 22,
    maxLines: 3,
    fontWeight: '800',
    color: '#78350f',
  });
  drawFittedSignText(pctx, subtitleText || 'Klik untuk Membaca Rahasia', {
    x: 192,
    y: 375,
    maxWidth: 300,
    maxHeight: 110,
    baseFontSize: 26,
    minFontSize: 16,
    maxLines: 2,
    fontWeight: '700',
    color: '#0f172a',
  });
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;
  plaqueTex.needsUpdate = true;

  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.88),
    new THREE.MeshBasicMaterial({ map: plaqueTex })
  );
  plaqueFace.position.set(0, 1.56, 0.23);
  group.add(plaqueFace);

  // Kristal cahaya melayang di puncak tugu
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), goldMat);
  crystal.position.set(0, 3.38, 0);
  group.add(crystal);

  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.035, 6, 20),
    new THREE.MeshStandardMaterial({
      color: accentNum,
      emissive: accentNum,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  haloRing.position.set(0, 3.38, 0);
  haloRing.rotation.x = 1.05;
  group.add(haloRing);

  const labelSprite = createFloatingSignSprite(
    titleText,
    accentHex,
    'rgba(255, 251, 235, 0.96)',
    '#78350f',
    5.4,
    1.12
  );
  labelSprite.position.set(0, 4.45, 0);
  group.add(labelSprite);

  // Hitbox luas ramah PC & jari HP
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 4.6, 2.2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.set(0, 2.2, 0);
  group.add(hitbox);

  const interactive = registerVoidInteractive(group, {
    id,
    type: 'void-heaven-guide',
    guideTopic,
    label: `${titleText} — Klik untuk Membaca Panduan`,
    highlightColor: accentNum,
  });

  return { group: interactive, crystal, haloRing, plaqueTex };
}

function createStepTrailPool(scene) {
  const POOL_SIZE = 10;
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.34);
  arrowShape.lineTo(0.22, -0.14);
  arrowShape.lineTo(0.08, -0.14);
  arrowShape.lineTo(0.08, -0.34);
  arrowShape.lineTo(-0.08, -0.34);
  arrowShape.lineTo(-0.08, -0.14);
  arrowShape.lineTo(-0.22, -0.14);
  arrowShape.closePath();

  const sharedGeom = new THREE.ShapeGeometry(arrowShape);
  sharedGeom.rotateX(-Math.PI / 2);

  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedGeom, mat);
    mesh.visible = false;
    scene.add(mesh);
    items.push({ mesh, mat, age: 0, lifetime: 0.65, active: false });
  }

  function setColor(hex) {
    for (const slot of items) {
      slot.mat.color.setHex(hex);
    }
  }

  function spawn(fromPos, toPos) {
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.9) return;

    const count = Math.min(POOL_SIZE, Math.max(2, Math.floor(dist / 2.1)));
    const yaw = Math.atan2(dx, dz);

    for (let i = 0; i < items.length; i += 1) {
      const slot = items[i];
      if (i < count) {
        const t = (i + 1) / (count + 1);
        slot.mesh.position.set(fromPos.x + dx * t, 0.08, fromPos.z + dz * t);
        slot.mesh.rotation.y = yaw;
        slot.mesh.visible = true;
        slot.age = -i * 0.05;
        slot.lifetime = 0.7;
        slot.active = true;
        slot.mat.opacity = 0;
      } else {
        slot.active = false;
        slot.mesh.visible = false;
      }
    }
  }

  function clear() {
    for (const slot of items) {
      slot.active = false;
      slot.mesh.visible = false;
    }
  }

  function update(delta) {
    for (const slot of items) {
      if (!slot.active) continue;
      slot.age += delta;
      if (slot.age < 0) continue;
      const ratio = slot.age / slot.lifetime;
      if (ratio >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
        slot.mat.opacity = 0;
      } else {
        slot.mat.opacity = Math.sin(ratio * Math.PI) * 0.85;
      }
    }
  }

  function dispose() {
    sharedGeom.dispose();
    for (const slot of items) {
      slot.mat.dispose();
    }
  }

  return { setColor, spawn, clear, update, dispose };
}

/**
 * Sosok Bos Void Hunter 100% Prosedural Low-Poly dengan dukungan fase intimidasi 3.5d & kilas mata tajam.
 */
function createVoidHunterBoss() {
  const root = new THREE.Group();
  root.name = 'void-hunter-boss';
  root.visible = false;

  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x090d14,
    emissive: 0x052e16,
    emissiveIntensity: 0.42,
    roughness: 0.55,
    metalness: 0.35,
  });

  const lowerCloak = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.35, 8, 1, true), cloakMat);
  lowerCloak.position.y = 1.45;
  root.add(lowerCloak);

  const upperMantle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.84, 1.15, 7), cloakMat);
  upperMantle.position.y = 2.05;
  root.add(upperMantle);

  const capePanels = [];
  const panelGeom = new THREE.BoxGeometry(0.32, 1.45, 0.08);
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const panel = new THREE.Mesh(panelGeom, cloakMat);
    panel.position.set(Math.cos(angle) * 0.68, 1.05, Math.sin(angle) * 0.68);
    panel.rotation.y = -angle;
    root.add(panel);
    capePanels.push({ mesh: panel, angle, phase: i * 1.05 });
  }

  const maskGroup = new THREE.Group();
  maskGroup.position.set(0, 2.86, 0.14);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x0f172a,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.78,
  });

  const maskCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), ironMat);
  maskCore.scale.set(0.88, 1.18, 0.76);
  maskGroup.add(maskCore);

  const jawPlate = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.56, 4), ironMat);
  jawPlate.rotation.x = Math.PI;
  jawPlate.rotation.y = Math.PI / 4;
  jawPlate.position.set(0, -0.34, 0.08);
  maskGroup.add(jawPlate);

  [-0.26, 0.26].forEach((hx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 4), ironMat);
    horn.position.set(hx, 0.44, -0.02);
    horn.rotation.z = hx < 0 ? 0.36 : -0.36;
    horn.rotation.x = -0.18;
    maskGroup.add(horn);
  });

  const eyeOuterMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 2.0,
    roughness: 0.1,
  });
  const eyeInnerMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  [-0.16, 0.16].forEach((ex) => {
    const eyeOuter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.08), eyeOuterMat);
    eyeOuter.position.set(ex, 0.05, 0.31);
    eyeOuter.rotation.z = ex < 0 ? -0.22 : 0.22;
    maskGroup.add(eyeOuter);

    const eyeInner = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.09), eyeInnerMat);
    eyeInner.position.set(ex, 0.05, 0.33);
    maskGroup.add(eyeInner);
  });

  root.add(maskGroup);

  const runeRingMat1 = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  const runeRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 6, 26), runeRingMat1);
  runeRing1.position.y = 2.05;
  runeRing1.rotation.x = 1.12;
  root.add(runeRing1);

  const runeRingMat2 = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const runeRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.036, 6, 28), runeRingMat2);
  runeRing2.position.y = 1.85;
  runeRing2.rotation.x = 0.55;
  runeRing2.rotation.y = 0.9;
  root.add(runeRing2);

  const floorAuraMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorAura = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.38, 24), floorAuraMat);
  floorAura.rotation.x = -Math.PI / 2;
  floorAura.position.y = 0.06;
  root.add(floorAura);

  const bossLight = new THREE.PointLight(0xef4444, 2.4, 14, 1.5);
  bossLight.position.set(0, 2.6, 0.45);
  root.add(bossLight);

  let eyeFlareBoost = 0;

  function setArenaTint(arenaId, layerIndex = 0) {
    const isHell = arenaId === 'void-hell';
    if (isHell) {
      cloakMat.emissive.setHex(0x450a0a);
      runeRingMat1.color.setHex(0xf97316);
      runeRingMat1.emissive.setHex(0xea580c);
      bossLight.color.setHex(0xf97316);
    } else if (layerIndex === 1) {
      cloakMat.emissive.setHex(0x2e1065);
      runeRingMat1.color.setHex(0xc084fc);
      runeRingMat1.emissive.setHex(0xa855f7);
      bossLight.color.setHex(0xec4899);
    } else if (layerIndex === 2) {
      cloakMat.emissive.setHex(0x1e293b);
      runeRingMat1.color.setHex(0x94a3b8);
      runeRingMat1.emissive.setHex(0x38bdf8);
      bossLight.color.setHex(0xef4444);
    } else {
      cloakMat.emissive.setHex(0x052e16);
      runeRingMat1.color.setHex(0x10b981);
      runeRingMat1.emissive.setHex(0x10b981);
      bossLight.color.setHex(0xef4444);
    }
  }

  function triggerEyeFlare() {
    eyeFlareBoost = 2.6;
  }

  function updateVisual(elapsed, delta, isIdle, { isIntroStare = false } = {}) {
    if (!root.visible || isIdle) return;
    if (eyeFlareBoost > 0) {
      eyeFlareBoost = Math.max(0, eyeFlareBoost - delta * 2.4);
    }

    const hover = Math.sin(elapsed * (isIntroStare ? 1.5 : 2.7)) * 0.16;
    maskGroup.position.y = 2.86 + hover;
    upperMantle.position.y = 2.05 + hover * 0.7;
    lowerCloak.position.y = 1.45 + hover * 0.5;
    runeRing1.rotation.z = elapsed * (isIntroStare ? 0.55 : 1.45);
    runeRing1.rotation.y = elapsed * (isIntroStare ? 0.35 : 0.8);
    runeRing2.rotation.z = -elapsed * (isIntroStare ? 0.45 : 1.15);
    runeRing2.rotation.x = 0.55 + Math.sin(elapsed * 1.4) * 0.25;

    // Saat intimidasi 3.5 detik, mata menyala redup berdenyut lalu menyala tajam saat kejar dimulai!
    const baseEye = isIntroStare ? 1.05 + Math.sin(elapsed * 4.5) * 0.35 : 2.15;
    eyeOuterMat.emissiveIntensity = baseEye + eyeFlareBoost;
    eyeInnerMat.emissiveIntensity = baseEye + 0.3 + eyeFlareBoost * 1.15;
    bossLight.intensity = (isIntroStare ? 1.45 : 2.55) + eyeFlareBoost * 1.2;

    for (const p of capePanels) {
      const wave = Math.sin(elapsed * 3.1 + p.phase) * 0.14;
      p.mesh.rotation.x = wave;
      p.mesh.position.y = 1.05 + hover * 0.5 + wave * 0.2;
    }

    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.12;
    floorAura.scale.set(pulse, pulse, 1);
  }

  return {
    root,
    setArenaTint,
    triggerEyeFlare,
    updateVisual,
  };
}

/**
 * Membangun 5 wujud visual portal mistik yang bervariasi tanpa membocorkan fungsi (100% tebak-tebakan):
 * - `'obsidian-door'`    : Pintu Batu Obsidian
 * - `'yantra-disc'`      : Cakram Yantra Bercahaya
 * - `'star-sigil'`       : Sigil Bintang
 * - `'astral-ring'`      : Cincin Portal Astral
 * - `'cracked-monolith'` : Monolit Retak
 */
function createMysticPortal({
  id,
  doorIndex,
  arenaPhase,
  formKind,
  romanLabel,
  frameColor,
  frameEmissive,
  portalTex,
  yantraTex,
  accentHex,
  labelPrefix,
}) {
  const group = new THREE.Group();
  const accentNum = new THREE.Color(accentHex).getHex();
  const animParts = { spinObj: null, bobObj: null, bobBaseY: 0, bobPhase: doorIndex * 0.7, floorSigil: null };

  const stoneMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    emissive: frameEmissive,
    emissiveIntensity: 0.38,
    roughness: 0.45,
    metalness: 0.45,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentNum,
    emissive: accentNum,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });

  if (formKind === 'yantra-disc') {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.18, 0.42, 8), stoneMat);
    pedestal.position.y = 0.21;
    group.add(pedestal);

    const discPivot = new THREE.Group();
    discPivot.position.y = 2.05;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 28),
      new THREE.MeshBasicMaterial({
        map: yantraTex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    discPivot.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.065, 8, 28), glowMat);
    discPivot.add(rim);
    group.add(discPivot);
    animParts.spinObj = discPivot;
    animParts.bobObj = discPivot;
    animParts.bobBaseY = 2.05;
  } else if (formKind === 'star-sigil') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.05, 0.5, 6), stoneMat);
    base.position.y = 0.25;
    group.add(base);

    const starPivot = new THREE.Group();
    starPivot.position.y = 2.15;
    const octA = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), glowMat);
    starPivot.add(octA);
    const octB = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), stoneMat);
    octB.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    starPivot.add(octB);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 6, 24), glowMat);
    ring.rotation.x = 1.05;
    starPivot.add(ring);
    group.add(starPivot);
    animParts.spinObj = starPivot;
    animParts.bobObj = starPivot;
    animParts.bobBaseY = 2.15;
  } else if (formKind === 'astral-ring') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.9), stoneMat);
    base.position.y = 0.18;
    group.add(base);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.16, 8, 28), stoneMat);
    outerRing.position.y = 2.05;
    group.add(outerRing);

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.06, 6, 28), glowMat);
    innerRing.position.y = 2.05;
    group.add(innerRing);

    const vortex = new THREE.Mesh(
      new THREE.CircleGeometry(1.32, 24),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
      })
    );
    vortex.position.set(0, 2.05, 0.04);
    group.add(vortex);
    animParts.spinObj = vortex;
  } else if (formKind === 'cracked-monolith') {
    // Dua belahan monolit obsidian miring dengan celah retak energi menyala di tengah
    const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.1, 0.88), stoneMat);
    leftHalf.position.set(-0.68, 2.05, 0);
    leftHalf.rotation.z = 0.09;
    group.add(leftHalf);

    const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.1, 0.88), stoneMat);
    rightHalf.position.set(0.68, 2.05, 0);
    rightHalf.rotation.z = -0.09;
    group.add(rightHalf);

    const rift = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 3.65), new THREE.MeshBasicMaterial({
      map: portalTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    }));
    rift.position.set(0, 2.0, 0.05);
    group.add(rift);

    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), glowMat);
    shard.position.set(0, 4.45, 0);
    group.add(shard);
    animParts.bobObj = shard;
    animParts.bobBaseY = 4.45;
  } else {
    // Default: `'obsidian-door'` — Pintu Batu Obsidian
    [-1.38, 1.38].forEach((px) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.58, 3.95, 0.72), stoneMat);
      col.position.set(px, 1.98, 0);
      group.add(col);
    });
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.62, 0.78), stoneMat);
    topArch.position.set(0, 4.12, 0);
    group.add(topArch);

    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.6),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
    curtain.position.set(0, 1.86, 0.05);
    group.add(curtain);
  }

  const floorSigil = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.24, 20),
    new THREE.MeshBasicMaterial({
      color: accentNum,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  floorSigil.rotation.x = -Math.PI / 2;
  floorSigil.position.set(0, 0.05, 0.65);
  group.add(floorSigil);
  animParts.floorSigil = floorSigil;

  const labelSprite = createFloatingSignSprite(
    `${labelPrefix} ${romanLabel}`,
    accentHex,
    'rgba(9, 13, 20, 0.86)',
    '#f8fafc',
    3.8,
    0.92
  );
  labelSprite.position.set(0, 4.95, 0.15);
  group.add(labelSprite);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 4.5, 2.2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  hitbox.position.set(0, 2.2, 0.35);
  group.add(hitbox);

  const interactive = registerVoidInteractive(group, {
    id,
    type: 'void-portal',
    doorIndex,
    arenaPhase,
    formKind,
    label: `${labelPrefix} ${romanLabel} — Klik untuk Masuk Portal`,
    highlightColor: accentNum,
  });

  return { group: interactive, animParts };
}

/**
 * Lapisan 1 — Pad Yantra / Sigil Lantai: teleport cepat ke sudut aman + tambahan waktu singkat + cooldown!
 */
function createFloorSigilPad({ id, padIndex, arenaPhase, bonusSec, sigilTex, accentHex }) {
  const group = new THREE.Group();
  const accentNum = new THREE.Color(accentHex).getHex();

  const discMat = new THREE.MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(1.22, 24), discMat);
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = 0.06;
  group.add(floorDisc);

  const ringMat = new THREE.MeshStandardMaterial({
    color: accentNum,
    emissive: accentNum,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 6, 22), ringMat);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.y = 0.42;
  group.add(hoverRing);

  const labelSprite = createFloatingSignSprite(
    `⚡ Sigil Lantai (+${bonusSec}d • Geser Posisi)`,
    accentHex,
    'rgba(10, 24, 30, 0.88)',
    '#fef08a',
    4.2,
    0.94
  );
  labelSprite.position.set(0, 1.95, 0);
  group.add(labelSprite);

  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.45, 2.2, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.y = 1.1;
  group.add(hitbox);

  const interactive = registerVoidInteractive(group, {
    id,
    type: 'void-sigil-pad',
    padIndex,
    arenaPhase,
    bonusSec,
    label: `⚡ Sigil Lantai (+${bonusSec}d & Geser Posisi Instan)`,
    highlightColor: accentNum,
  });

  return {
    group: interactive,
    arenaPhase,
    padIndex,
    discMat,
    ringMat,
    hoverRing,
    labelSprite,
    cooldownRemaining: 0,
    accentNum,
  };
}

/**
 * Helper Portal Pemandangan Putih Damai di dalam Dimensi Surga.
 */
function createHeavenVistaPortal({ id, targetView, titleText, accentHex = '#f59e0b', portalTex }) {
  const group = new THREE.Group();
  const accentNum = new THREE.Color(accentHex).getHex();

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.2,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: accentNum,
    emissive: accentNum,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.45,
  });

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 10, 28), marbleMat);
  archRing.position.y = 2.15;
  group.add(archRing);

  const innerGold = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.05, 8, 28), goldMat);
  innerGold.position.y = 2.15;
  group.add(innerGold);

  const curtain = new THREE.Mesh(
    new THREE.CircleGeometry(1.48, 24),
    new THREE.MeshBasicMaterial({
      map: portalTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  curtain.position.set(0, 2.15, 0.03);
  group.add(curtain);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.34, 18), marbleMat);
  plinth.position.y = 0.17;
  group.add(plinth);

  const labelSprite = createFloatingSignSprite(
    titleText,
    accentHex,
    'rgba(255, 251, 235, 0.94)',
    '#78350f',
    4.9,
    1.08
  );
  labelSprite.position.set(0, 4.65, 0.1);
  group.add(labelSprite);

  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 4.6, 2.2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  hitbox.position.set(0, 2.3, 0.2);
  group.add(hitbox);

  const interactive = registerVoidInteractive(group, {
    id,
    type: 'void-heaven-view',
    targetView,
    label: `${titleText} — Klik untuk Jelajahi Suasana Damai`,
    highlightColor: accentNum,
  });

  return { group: interactive, curtain };
}

export function createVoidChaseScenes() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050b0e);
  scene.fog = null;

  const camera = new THREE.PerspectiveCamera(
    62,
    window.innerWidth / window.innerHeight,
    0.1,
    190
  );
  camera.rotation.order = 'YXZ';

  const hemiLight = new THREE.HemisphereLight(0x6ee7b7, 0x090d14, 0.72);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0x94a3b8, 0.35);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xd1fae5, 0.65);
  dirLight.position.set(10, 22, 12);
  scene.add(dirLight);

  const pulseLightA = new THREE.PointLight(0x10b981, 2.1, 28, 1.5);
  pulseLightA.position.set(-8, 4.8, 0);
  scene.add(pulseLightA);

  const pulseLightB = new THREE.PointLight(0xef4444, 1.6, 28, 1.5);
  pulseLightB.position.set(8, 4.8, -6);
  scene.add(pulseLightB);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];
  const animatedMysticPortals = [];
  const floorSigilPads = [];

  /* =========================================================================
   * 1. BENTENG VOID HUNTER (`void-fortress`) — 9 Portal Mistik + 4 Sigil Lantai + 3 Lapisan Void
   * ========================================================================= */
  const fortressGroup = new THREE.Group();
  fortressGroup.name = 'arena-void-fortress';
  fortressGroup.visible = false;
  scene.add(fortressGroup);

  const fortressFloorMat = new THREE.MeshStandardMaterial({
    color: 0x0c141c,
    emissive: 0x041d19,
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.38,
  });
  const fortressFloor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), fortressFloorMat);
  fortressFloor.rotation.x = -Math.PI / 2;
  fortressFloor.userData.walkable = true;
  fortressGroup.add(fortressFloor);
  walkableObjects.push(fortressFloor);

  const fortressRuneTileMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const fAisleN = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 40), fortressRuneTileMat);
  fAisleN.rotation.x = -Math.PI / 2;
  fAisleN.position.y = 0.02;
  fortressGroup.add(fAisleN);

  const fAisleEW = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.1), fortressRuneTileMat);
  fAisleEW.rotation.x = -Math.PI / 2;
  fAisleEW.position.set(0, 0.02, 0);
  fortressGroup.add(fAisleEW);

  const fortressWallMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    emissive: 0x051a18,
    emissiveIntensity: 0.24,
    roughness: 0.64,
    metalness: 0.32,
  });
  const fortressPillarRingMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.85,
  });

  [
    // Dinding luar 44x44
    { pos: [0, 3.8, -21.8], size: [44.6, 7.6, 1.0] },
    { pos: [0, 3.8, 21.8], size: [44.6, 7.6, 1.0] },
    { pos: [-21.8, 3.8, 0], size: [1.0, 7.6, 44.6] },
    { pos: [21.8, 3.8, 0], size: [1.0, 7.6, 44.6] },
    // 4 Sekat Sayap Bercabang (menyembunyikan portal di balik tikungan)
    { pos: [-13.1, 3.8, -11.9], size: [2.0, 7.6, 6.4] },
    { pos: [13.1, 3.8, -11.9], size: [2.0, 7.6, 6.4] },
    { pos: [-13.1, 3.8, 11.9], size: [2.0, 7.6, 6.4] },
    { pos: [13.1, 3.8, 11.9], size: [2.0, 7.6, 6.4] },
  ].forEach(({ pos, size }) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(...size), fortressWallMat);
    w.position.set(...pos);
    fortressGroup.add(w);
    obstacleObjects.push(w);
  });

  const fortressCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(44.2, 44.2),
    new THREE.MeshStandardMaterial({ color: 0x060a10, roughness: 0.9, side: THREE.DoubleSide })
  );
  fortressCeiling.rotation.x = Math.PI / 2;
  fortressCeiling.position.y = 7.6;
  fortressGroup.add(fortressCeiling);

  [
    [-5.8, -5.0],
    [5.8, -5.0],
    [-5.8, 5.0],
    [5.8, 5.0],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 2.2), fortressWallMat);
    col.position.set(px, 3.8, pz);
    fortressGroup.add(col);
    obstacleObjects.push(col);

    const band = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.24, 2.36), fortressPillarRingMat);
    band.position.set(px, 2.75, pz);
    fortressGroup.add(band);
  });

  const fortressPortalTex = createPortalSwirlTexture('#6ee7b7', '#0d9488', '#4c1d95');
  const fortressYantraTex = createMysticYantraTexture('#5eead4', '#c084fc');

  // 9 Portal Mistik berwujud beragam tersebar di ujung lorong bercabang & balik pilar/sekat (0 petunjuk!)
  const fortressPortalSpecs = [
    { pos: [0, 0, -20.8], rotY: 0, form: 'obsidian-door', roman: 'I', accent: '#10b981' },
    { pos: [-17.8, 0, -18.5], rotY: 0.55, form: 'yantra-disc', roman: 'II', accent: '#5eead4' },
    { pos: [17.8, 0, -18.5], rotY: -0.55, form: 'star-sigil', roman: 'III', accent: '#a78bfa' },
    { pos: [-20.6, 0, -3.5], rotY: Math.PI / 2, form: 'astral-ring', roman: 'IV', accent: '#38bdf8' },
    { pos: [20.6, 0, -3.5], rotY: -Math.PI / 2, form: 'cracked-monolith', roman: 'V', accent: '#34d399' },
    { pos: [-17.8, 0, 18.2], rotY: 2.55, form: 'astral-ring', roman: 'VI', accent: '#c084fc' },
    { pos: [17.8, 0, 18.2], rotY: -2.55, form: 'yantra-disc', roman: 'VII', accent: '#2dd4bf' },
    { pos: [-8.6, 0, -19.8], rotY: 0, form: 'cracked-monolith', roman: 'VIII', accent: '#60a5fa' },
    { pos: [8.6, 0, -19.8], rotY: 0, form: 'star-sigil', roman: 'IX', accent: '#10b981' },
  ];
  fortressPortalSpecs.forEach((spec, idx) => {
    const p = createMysticPortal({
      id: `fortress-portal-${idx}`,
      doorIndex: idx,
      arenaPhase: 'fortress',
      formKind: spec.form,
      romanLabel: spec.roman,
      frameColor: 0x1e293b,
      frameEmissive: 0x064e3b,
      portalTex: fortressPortalTex,
      yantraTex: fortressYantraTex,
      accentHex: spec.accent,
      labelPrefix: '🌀 Portal Dimensi',
    });
    p.group.position.set(...spec.pos);
    p.group.rotation.y = spec.rotY;
    fortressGroup.add(p.group);
    interactiveObjects.push(p.group);
    animatedMysticPortals.push(p);
  });

  // Lapisan 1: 4 Pad Sigil Lantai di Benteng (+6 detik & teleport sudut aman, cooldown 12d)
  const sigilPadTexFortress = createMysticYantraTexture('#fde047', '#2dd4bf');
  [
    [-9.5, 0, 0],
    [9.5, 0, 0],
    [0, 0, -10.8],
    [0, 0, 8.8],
  ].forEach(([px, py, pz], idx) => {
    const pad = createFloorSigilPad({
      id: `fortress-pad-${idx}`,
      padIndex: idx,
      arenaPhase: 'fortress',
      bonusSec: 6,
      sigilTex: sigilPadTexFortress,
      accentHex: '#2dd4bf',
    });
    pad.group.position.set(px, py, pz);
    fortressGroup.add(pad.group);
    interactiveObjects.push(pad.group);
    floorSigilPads.push(pad);
  });

  /* =========================================================================
   * 2. DIMENSI NERAKA — JURANG KAWAH LAVA (`void-hell` — Perombakan v2.6.3)
   *    Jaringan jembatan batu obsidian retak di atas danau kawah lava membara (`y = -8.8`),
   *    tebing kawah karang/basalt keliling, 11 portal mistik acak, & 2 Pad Sigil Lantai (+4d).
   * ========================================================================= */
  const hellGroup = new THREE.Group();
  hellGroup.name = 'arena-void-hell';
  hellGroup.visible = false;
  scene.add(hellGroup);

  // Kubah langit kawah berapi-api gelap-merah-oranye (terbuka di atas — kontras total dari atap tertutup Benteng!)
  const hellSkyTex = createHellCalderaSkyTexture();
  const hellSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(124, 20, 14),
    new THREE.MeshBasicMaterial({
      map: hellSkyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  hellGroup.add(hellSkyDome);

  // Danau lava membara di dasar jurang kawah (y = -8.8) dengan tekstur retakan magma
  const lavaLakeTex = createLavaLakeTexture();
  const lavaLakeMat = new THREE.MeshStandardMaterial({
    map: lavaLakeTex,
    color: 0xff6b2b,
    emissive: 0xea580c,
    emissiveMap: lavaLakeTex,
    emissiveIntensity: 1.55,
    roughness: 0.35,
  });
  const lavaLake = new THREE.Mesh(new THREE.CircleGeometry(78, 36), lavaLakeMat);
  lavaLake.rotation.x = -Math.PI / 2;
  lavaLake.position.y = -8.8;
  hellGroup.add(lavaLake);

  // Cahaya pendaran lava naik dari dasar jurang
  const underLavaLight = new THREE.PointLight(0xff4d1a, 3.6, 58, 1.15);
  underLavaLight.position.set(0, -4.6, 0);
  hellGroup.add(underLavaLight);

  const underLavaGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const underLavaHaze = new THREE.Mesh(new THREE.CircleGeometry(34, 28), underLavaGlowMat);
  underLavaHaze.rotation.x = -Math.PI / 2;
  underLavaHaze.position.y = -5.6;
  hellGroup.add(underLavaHaze);

  const obsidianBridgeMat = new THREE.MeshStandardMaterial({
    color: 0x1a1214,
    emissive: 0x3b0d08,
    emissiveIntensity: 0.3,
    roughness: 0.68,
    metalness: 0.28,
  });
  const basaltCliffMat = new THREE.MeshStandardMaterial({
    color: 0x1e1110,
    emissive: 0x450a0a,
    emissiveIntensity: 0.24,
    roughness: 0.85,
  });
  const hellAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 1.2,
    roughness: 0.22,
  });

  // Helper membangun bentang jembatan batu obsidian yang bisa dipijak (top di y = 0)
  function addObsidianBridge(x, z, w, d) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.72, d), obsidianBridgeMat);
    deck.position.set(x, -0.36, z);
    deck.userData.walkable = true;
    hellGroup.add(deck);
    walkableObjects.push(deck);

    // Tebing sisi bawah tipis bergerigi
    const underLip = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(1.2, w - 0.8), 1.05, Math.max(1.2, d - 0.8)),
      basaltCliffMat
    );
    underLip.position.set(x, -1.2, z);
    hellGroup.add(underLip);
  }

  // Jaringan jembatan obsidian melayang di atas 4 jurang kawah lava (Salib Tengah + Cincin Luar)
  addObsidianBridge(0, 0, 7.0, 46.2); // Jembatan Utara-Selatan
  addObsidianBridge(0, 0, 46.2, 7.0); // Jembatan Barat-Timur
  addObsidianBridge(0, -20.4, 46.2, 5.8); // Jembatan Tepi Utara
  addObsidianBridge(0, 20.4, 46.2, 5.8); // Jembatan Tepi Selatan
  addObsidianBridge(-20.4, 0, 5.8, 46.2); // Jembatan Tepi Barat
  addObsidianBridge(20.4, 0, 5.8, 46.2); // Jembatan Tepi Timur

  // Pilar batu karang masif menopang persimpangan jembatan hingga masuk ke danau lava (y = -9.2)
  [
    [0, 0, 3.1],
    [0, -20.4, 2.4],
    [0, 20.4, 2.4],
    [-20.4, 0, 2.4],
    [20.4, 0, 2.4],
    [-20.4, -20.4, 2.8],
    [20.4, -20.4, 2.8],
    [-20.4, 20.4, 2.8],
    [20.4, 20.4, 2.8],
  ].forEach(([px, pz, rad]) => {
    const pier = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.78, rad * 1.25, 9.2, 7),
      basaltCliffMat
    );
    pier.position.set(px, -5.0, pz);
    hellGroup.add(pier);
  });

  // Retakan bara lava tipis di sepanjang punggung jembatan (PlaneGeometry — 0 THREE.Line!)
  const magmaGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  [
    { pos: [0, 0.025, 0], size: [0.55, 43.0] },
    { pos: [0, 0.025, 0], size: [43.0, 0.55] },
    { pos: [0, 0.025, -20.4], size: [42.0, 0.48] },
    { pos: [0, 0.025, 20.4], size: [42.0, 0.48] },
    { pos: [-20.4, 0.025, 0], size: [0.48, 42.0] },
    { pos: [20.4, 0.025, 0], size: [0.48, 42.0] },
  ].forEach(({ pos, size }) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(...size), magmaGlowMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(...pos);
    hellGroup.add(strip);
  });

  // Pagar batu obsidian retak rendah mengelilingi 4 jurang lava (aman dari jatuh tapi pemandangan jurang 100% terbuka!)
  function addChasmParapetEdge(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const seg = new THREE.Group();
    seg.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    seg.rotation.y = angle;

    // Lis pinggir batu rendah setinggi 0.42m
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, len), basaltCliffMat);
    curb.position.y = 0.22;
    seg.add(curb);

    // Tiang-tiang batu retak berjarak agar pemain jelas melihat lava menyala di celahnya
    const postCount = Math.max(2, Math.round(len / 3.4));
    for (let i = 0; i <= postCount; i += 1) {
      const pz = -len / 2 + (i / postCount) * len;
      const postH = 0.78 + ((i * 7) % 3) * 0.14;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, postH, 0.42), obsidianBridgeMat);
      post.position.set(0, postH / 2, pz);
      seg.add(post);
      if (i % 2 === 0) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.48), hellAccentMat);
        cap.position.set(0, postH + 0.03, pz);
        seg.add(cap);
      }
    }
    hellGroup.add(seg);
  }

  // Bingkai 4 jurang lava kuadran (±3.5 s.d. ±17.5)
  [
    [-17.5, -3.5, -17.5, -3.5],
    [3.5, 17.5, -17.5, -3.5],
    [-17.5, -3.5, 3.5, 17.5],
    [3.5, 17.5, 3.5, 17.5],
  ].forEach(([minX, maxX, minZ, maxZ]) => {
    addChasmParapetEdge(minX, minZ, maxX, minZ);
    addChasmParapetEdge(minX, maxZ, maxX, maxZ);
    addChasmParapetEdge(minX, minZ, minX, maxZ);
    addChasmParapetEdge(maxX, minZ, maxX, maxZ);
  });

  // Pagar tepi luar kawah (±23.1) agar batas jembatan luar jelas & dramatis
  addChasmParapetEdge(-23.1, -23.1, 23.1, -23.1);
  addChasmParapetEdge(-23.1, 23.1, 23.1, 23.1);
  addChasmParapetEdge(-23.1, -23.1, -23.1, 23.1);
  addChasmParapetEdge(23.1, -23.1, 23.1, 23.1);

  // Menara Obelisk Bara Pusat di tengah persimpangan jembatan
  const centerSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.25, 4.4, 6), obsidianBridgeMat);
  centerSpire.position.set(0, 2.2, 0);
  hellGroup.add(centerSpire);
  obstacleObjects.push(centerSpire);

  const centerLavaRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.14, 8, 20), hellAccentMat);
  centerLavaRing.rotation.x = Math.PI / 2;
  centerLavaRing.position.set(0, 2.55, 0);
  hellGroup.add(centerLavaRing);

  const centerFlameCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), hellAccentMat);
  centerFlameCrystal.position.set(0, 5.2, 0);
  hellGroup.add(centerFlameCrystal);

  // Tebing Kawah Karang / Basalt Gelap mengelilingi batas jauh arena (radius 30..44m)
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const rad = 32.5 + (i % 3) * 4.5;
    const peakH = 18 + (i % 5) * 4.6;
    const peakW = 7.5 + (i % 4) * 2.2;
    const cliff = new THREE.Mesh(
      new THREE.ConeGeometry(peakW, peakH, 6),
      basaltCliffMat
    );
    cliff.position.set(Math.cos(a) * rad, peakH * 0.5 - 10.5, Math.sin(a) * rad);
    cliff.rotation.y = a;
    hellGroup.add(cliff);

    // Urat lava menyala di kaki tebing kawah
    if (i % 2 === 0) {
      const vent = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 5.2, 1.1),
        hellAccentMat
      );
      vent.position.set(Math.cos(a) * (rad - peakW * 0.45), -6.5, Math.sin(a) * (rad - peakW * 0.45));
      hellGroup.add(vent);
    }
  }

  // Partikel Bara Api Menanjak dari dasar jurang lava (-8.5 → +13.0, 1 draw call THREE.Points!)
  const EMBER_COUNT = 220;
  const emberPositions = new Float32Array(EMBER_COUNT * 3);
  const emberSpeeds = new Float32Array(EMBER_COUNT);
  for (let i = 0; i < EMBER_COUNT; i += 1) {
    emberPositions[i * 3] = (Math.random() - 0.5) * 56;
    emberPositions[i * 3 + 1] = -8.4 + Math.random() * 21.0;
    emberPositions[i * 3 + 2] = (Math.random() - 0.5) * 56;
    emberSpeeds[i] = 1.1 + Math.random() * 2.1;
  }
  const emberGeom = new THREE.BufferGeometry();
  emberGeom.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  const emberTex = createSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(249, 115, 22, 0.78)');
  const emberMat = new THREE.PointsMaterial({
    map: emberTex,
    size: 0.52,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const hellEmbers = new THREE.Points(emberGeom, emberMat);
  hellGroup.add(hellEmbers);

  const hellPortalTex = createPortalSwirlTexture('#fef08a', '#f97316', '#991b1b');
  const hellYantraTex = createMysticYantraTexture('#fb923c', '#ef4444');

  // 10 Slot Portal Mistik Neraka Utama di tepi & sudut jaringan jembatan kawah lava (v2.9.5: aktif dinamis 5..10 sesuai `hellDepth`!)
  const hellPortalSpecs = [
    { pos: [0, 0, -22.1], rotY: 0, form: 'obsidian-door', roman: 'I' },
    { pos: [-20.5, 0, -20.5], rotY: 0.78, form: 'cracked-monolith', roman: 'II' },
    { pos: [20.5, 0, -20.5], rotY: -0.78, form: 'yantra-disc', roman: 'III' },
    { pos: [-22.1, 0, -9.8], rotY: Math.PI / 2, form: 'astral-ring', roman: 'IV' },
    { pos: [22.1, 0, -9.8], rotY: -Math.PI / 2, form: 'star-sigil', roman: 'V' },
    { pos: [-22.1, 0, 9.8], rotY: Math.PI / 2, form: 'cracked-monolith', roman: 'VI' },
    { pos: [22.1, 0, 9.8], rotY: -Math.PI / 2, form: 'obsidian-door', roman: 'VII' },
    { pos: [-20.5, 0, 20.5], rotY: 2.36, form: 'star-sigil', roman: 'VIII' },
    { pos: [20.5, 0, 20.5], rotY: -2.36, form: 'astral-ring', roman: 'IX' },
    { pos: [-11.2, 0, -22.1], rotY: 0, form: 'yantra-disc', roman: 'X' },
  ];
  const hellCalderaPortals = [];
  hellPortalSpecs.forEach((spec, idx) => {
    const p = createMysticPortal({
      id: `hell-portal-${idx}`,
      doorIndex: idx,
      arenaPhase: 'hell',
      formKind: spec.form,
      romanLabel: spec.roman,
      frameColor: 0x3b0f0a,
      frameEmissive: 0x9a3412,
      portalTex: hellPortalTex,
      yantraTex: hellYantraTex,
      accentHex: '#fb923c',
      labelPrefix: '🔥 Portal Bara',
    });
    p.group.position.set(...spec.pos);
    p.group.rotation.y = spec.rotY;
    hellGroup.add(p.group);
    interactiveObjects.push(p.group);
    animatedMysticPortals.push(p);
    hellCalderaPortals.push(p);
  });

  function syncHellCalderaPortals(portalCount = 5) {
    const clamped = Math.max(5, Math.min(hellCalderaPortals.length, Math.floor(Number(portalCount) || 5)));
    // Acak urutan slot jembatan yang ditampilkan agar posisi portal tidak bisa dihafal (0 kebocoran jawaban!)
    const indices = hellCalderaPortals.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const activeSet = new Set(indices.slice(0, clamped));
    let nextDoorIdx = 0;
    for (let i = 0; i < hellCalderaPortals.length; i += 1) {
      const node = hellCalderaPortals[i];
      const isVisible = activeSet.has(i);
      node.group.visible = isVisible;
      if (isVisible) {
        node.group.userData.doorIndex = nextDoorIdx;
        nextDoorIdx += 1;
      }
    }
  }

  // --- 2B. Host Lazy-Load untuk 5 Dimensi Neraka (Gelombang 1 v2.9.5 + Gelombang 2 v2.9.6: `src/engine/hell-dimensions.js`) ---
  // `lazyHellRaycastRoot` didaftarkan pada `walkableObjects` sejak awal agar `voidChaseRaycaster`
  // langsung menangkap lantai & portal dimensi lazy tanpa rebuild raycaster.
  const lazyHellDecorRoot = new THREE.Group();
  lazyHellDecorRoot.name = 'hell-lazy-dimensions-decor-root';
  lazyHellDecorRoot.visible = false;
  scene.add(lazyHellDecorRoot);

  const lazyHellRaycastRoot = new THREE.Group();
  lazyHellRaycastRoot.name = 'hell-lazy-dimensions-raycast-root';
  lazyHellRaycastRoot.visible = false;
  scene.add(lazyHellRaycastRoot);
  walkableObjects.push(lazyHellRaycastRoot);

  let lazyHellModule = null;
  let lazyHellModulePromise = null;
  let activeLazyHellInstance = null;
  let activeLazyHellId = '';

  function disposeActiveLazyHell() {
    if (activeLazyHellInstance) {
      activeLazyHellInstance.dispose();
      activeLazyHellInstance = null;
      activeLazyHellId = '';
    }
  }

  async function ensureHellDimensionReady(dimId = 'hell-caldera') {
    if (!isLazyHellDimension(dimId)) return true;
    if (lazyHellModule) return true;
    if (!lazyHellModulePromise) {
      lazyHellModulePromise = import('../engine/hell-dimensions.js')
        .then((mod) => {
          lazyHellModule = mod;
          return mod;
        })
        .catch((err) => {
          lazyHellModulePromise = null;
          throw err;
        });
    }
    await lazyHellModulePromise;
    return true;
  }

  function mountSingleLazyHellDimension(dimId, { portalCount = 5, hellDepth = 1 } = {}) {
    if (!lazyHellModule || !isLazyHellDimension(dimId)) return;
    // Selalu bersihkan dimensi Neraka sebelumnya via dispose() penuh sebelum membangun dimensi/lapisan baru!
    disposeActiveLazyHell();
    activeLazyHellInstance = lazyHellModule.createSingleHellDimension(dimId, {
      decorRoot: lazyHellDecorRoot,
      raycastRoot: lazyHellRaycastRoot,
      portalCount,
      hellDepth,
      registerInteractive: registerVoidInteractive,
      createFloatingSignSprite,
      createPortalSwirlTexture,
      createSoftParticleTexture,
    });
    activeLazyHellId = dimId;
  }

  // 2 Pad Sigil Lantai di jembatan Barat & Timur (+4 detik, cooldown 14d)
  [
    [-11.2, 0, 0],
    [11.2, 0, 0],
  ].forEach(([px, py, pz], idx) => {
    const pad = createFloorSigilPad({
      id: `hell-pad-${idx}`,
      padIndex: idx,
      arenaPhase: 'hell',
      bonusSec: 4,
      sigilTex: hellYantraTex,
      accentHex: '#fb923c',
    });
    pad.group.position.set(px, py, pz);
    hellGroup.add(pad.group);
    interactiveObjects.push(pad.group);
    floorSigilPads.push(pad);
  });

  /* =========================================================================
   * 3. DIMENSI SURGA — SUAKA CAHAYA (`void-heaven`) + 3 PEMANDANGAN PUTIH DAMAI
   * ========================================================================= */
  const heavenRootGroup = new THREE.Group();
  heavenRootGroup.name = 'arena-void-heaven-root';
  heavenRootGroup.visible = false;
  scene.add(heavenRootGroup);

  const heavenSkyTex = createHeavenSkyTexture();
  const heavenSkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(125, 20, 14),
    new THREE.MeshBasicMaterial({
      map: heavenSkyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  heavenRootGroup.add(heavenSkyDome);

  // Partikel cahaya emas tipis bersama untuk seluruh sudut Surga (1 draw call)
  const MOTE_COUNT = 120;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i += 1) {
    motePositions[i * 3] = (Math.random() - 0.5) * 34;
    motePositions[i * 3 + 1] = Math.random() * 11.5;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    moteSpeeds[i] = 0.22 + Math.random() * 0.48;
  }
  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteTex = createSoftParticleTexture('rgba(255, 255, 255, 1)', 'rgba(253, 224, 71, 0.7)');
  const moteMat = new THREE.PointsMaterial({
    map: moteTex,
    size: 0.44,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const heavenMotes = new THREE.Points(moteGeom, moteMat);
  heavenRootGroup.add(heavenMotes);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.52,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.18,
    roughness: 0.3,
  });
  const heavenPortalTex = createPortalSwirlTexture('#ffffff', '#fef08a', '#38bdf8');
  const whitePortalTex = createPortalSwirlTexture('#ffffff', '#e0f2fe', '#fef3c7');

  // --- Pembaruan Panorama Dimensi Surga Utama (v2.9.3): Lapisan Awan Cahaya Bertingkat,
  // Pendar Horizon Lembut, Kawanan Burung Bangau Putih, & Hamparan Bunga Teratai ---
  const heavenClassicDisposables = [];
  const trackHeavenClassic = (res) => {
    if (res && typeof res.dispose === 'function') heavenClassicDisposables.push(res);
    return res;
  };

  const heavenClassicHorizonGroup = new THREE.Group();
  heavenClassicHorizonGroup.name = 'heaven-classic-horizon-polished';
  heavenRootGroup.add(heavenClassicHorizonGroup);

  // Pendar horizon lembut 360° yang menyatu mulus dengan kabut langit
  const heavenHorizonGlowTex = trackHeavenClassic(createHeavenHorizonGlowTexture());
  const heavenHorizonGlowRing = new THREE.Mesh(
    trackHeavenClassic(new THREE.CylinderGeometry(102, 108, 30, 40, 1, true)),
    trackHeavenClassic(
      new THREE.MeshBasicMaterial({
        map: heavenHorizonGlowTex,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      })
    )
  );
  heavenHorizonGlowRing.position.y = 8.5;
  heavenClassicHorizonGroup.add(heavenHorizonGlowRing);

  // Lapisan awan cahaya bertingkat di kejauhan (3 tingkat elevasi 360° -> kesan tanpa batas)
  const distantCloudGeo = trackHeavenClassic(new THREE.SphereGeometry(5.2, 10, 8));
  const distantCloudWhiteMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfefce8,
      emissiveIntensity: 0.42,
      roughness: 0.85,
      transparent: true,
      opacity: 0.9,
    })
  );
  const distantCloudGoldMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfde68a,
      emissiveIntensity: 0.36,
      roughness: 0.88,
      transparent: true,
      opacity: 0.84,
    })
  );
  const classicHorizonClouds = [];
  for (let i = 0; i < 27; i += 1) {
    const tier = i % 3;
    const angle = (i / 27) * Math.PI * 2 + tier * 0.22;
    const rad = 52 + tier * 15 + (i % 2) * 5;
    const baseY = tier === 0 ? 1.5 : tier === 1 ? 10.5 : 20.5;
    const bank = new THREE.Group();
    const mat = i % 3 === 1 ? distantCloudGoldMat : distantCloudWhiteMat;
    const mainPuff = new THREE.Mesh(distantCloudGeo, mat);
    mainPuff.scale.set(2.3 + tier * 0.55, 0.52 + tier * 0.08, 1.4 + tier * 0.35);
    bank.add(mainPuff);
    const sidePuff = new THREE.Mesh(distantCloudGeo, mat);
    sidePuff.position.set(5.4, 0.9, 1.2);
    sidePuff.scale.set(1.5, 0.42, 1.05);
    bank.add(sidePuff);
    bank.position.set(Math.cos(angle) * rad, baseY, Math.sin(angle) * rad);
    bank.rotation.y = -angle;
    heavenClassicHorizonGroup.add(bank);
    classicHorizonClouds.push({
      group: bank,
      angle,
      rad,
      baseY,
      speed: 0.0055 + tier * 0.0022,
    });
  }

  // Kawanan Burung Bangau Putih (*low-poly* bersayap lembut yang meluncur tenang di langit/atas air)
  const craneBodyGeo = trackHeavenClassic(new THREE.ConeGeometry(0.18, 1.05, 6));
  const craneNeckGeo = trackHeavenClassic(new THREE.CylinderGeometry(0.055, 0.085, 0.62, 6));
  const craneHeadGeo = trackHeavenClassic(new THREE.SphereGeometry(0.1, 7, 6));
  const craneBeakGeo = trackHeavenClassic(new THREE.ConeGeometry(0.038, 0.28, 5));
  const craneWingGeo = trackHeavenClassic(new THREE.BoxGeometry(1.18, 0.04, 0.42));
  const craneLegGeo = trackHeavenClassic(new THREE.CylinderGeometry(0.022, 0.018, 0.68, 5));
  const craneWhiteMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf8fafc,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  const craneBeakMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    })
  );

  function createLowPolyWhiteCrane(scale = 1) {
    const bird = new THREE.Group();
    const body = new THREE.Mesh(craneBodyGeo, craneWhiteMat);
    body.rotation.x = Math.PI / 2;
    bird.add(body);

    const neck = new THREE.Mesh(craneNeckGeo, craneWhiteMat);
    neck.rotation.x = Math.PI / 2 - 0.18;
    neck.position.set(0, 0.1, 0.68);
    bird.add(neck);

    const head = new THREE.Mesh(craneHeadGeo, craneWhiteMat);
    head.position.set(0, 0.16, 0.98);
    bird.add(head);

    const beak = new THREE.Mesh(craneBeakGeo, craneBeakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.15, 1.18);
    bird.add(beak);

    [-0.06, 0.06].forEach((lx) => {
      const leg = new THREE.Mesh(craneLegGeo, craneBeakMat);
      leg.rotation.x = Math.PI / 2 + 0.08;
      leg.position.set(lx, -0.05, -0.78);
      bird.add(leg);
    });

    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-0.14, 0.04, 0.05);
    const leftWing = new THREE.Mesh(craneWingGeo, craneWhiteMat);
    leftWing.position.set(-0.58, 0, -0.04);
    leftWingPivot.add(leftWing);
    bird.add(leftWingPivot);

    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(0.14, 0.04, 0.05);
    const rightWing = new THREE.Mesh(craneWingGeo, craneWhiteMat);
    rightWing.position.set(0.58, 0, -0.04);
    rightWingPivot.add(rightWing);
    bird.add(rightWingPivot);

    bird.scale.setScalar(scale);
    return { group: bird, leftWingPivot, rightWingPivot };
  }

  const heavenCranes = [];
  for (let i = 0; i < 10; i += 1) {
    const isLowWaterSkim = i >= 6;
    const radius = isLowWaterSkim ? 22 + (i - 6) * 3.8 : 23 + i * 4.4;
    const baseY = isLowWaterSkim ? 2.4 + (i % 2) * 1.4 : 7.8 + (i % 3) * 3.2;
    const scale = isLowWaterSkim ? 0.92 : 1.05 + (i % 2) * 0.2;
    const crane = createLowPolyWhiteCrane(scale);
    const startAngle = (i / 10) * Math.PI * 2;
    crane.group.position.set(Math.cos(startAngle) * radius, baseY, Math.sin(startAngle) * radius);
    heavenClassicHorizonGroup.add(crane.group);
    heavenCranes.push({
      ...crane,
      radius,
      baseY,
      startAngle,
      dir: i % 2 === 0 ? 1 : -1,
      angularSpeed: (isLowWaterSkim ? 0.14 : 0.095) + (i % 3) * 0.018,
      flapSpeed: 2.35 + (i % 4) * 0.28,
      phase: i * 0.92,
      isLowWaterSkim,
    });
  }

  // Helper Bunga Teratai Putih Bercahaya Lembut mengapung di permukaan air
  const lotusPadGeo = trackHeavenClassic(new THREE.CircleGeometry(0.95, 14));
  const lotusOuterPetalGeo = trackHeavenClassic(new THREE.ConeGeometry(0.24, 0.62, 5));
  const lotusInnerPetalGeo = trackHeavenClassic(new THREE.ConeGeometry(0.17, 0.48, 5));
  const lotusHeartGeo = trackHeavenClassic(new THREE.SphereGeometry(0.16, 8, 6));
  const lotusPadMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x34d399,
      emissiveIntensity: 0.22,
      roughness: 0.68,
    })
  );
  const lotusPetalMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.42,
      roughness: 0.24,
    })
  );
  const lotusHeartMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  function createFloatingWhiteLotus(scale = 1) {
    const lotus = new THREE.Group();
    const pad = new THREE.Mesh(lotusPadGeo, lotusPadMat);
    pad.rotation.x = -Math.PI / 2;
    lotus.add(pad);

    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const pet = new THREE.Mesh(lotusOuterPetalGeo, lotusPetalMat);
      pet.position.set(Math.cos(a) * 0.36, 0.16, Math.sin(a) * 0.36);
      pet.rotation.y = -a + Math.PI / 2;
      pet.rotation.x = 0.95;
      lotus.add(pet);
    }
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + 0.32;
      const pet = new THREE.Mesh(lotusInnerPetalGeo, lotusPetalMat);
      pet.position.set(Math.cos(a) * 0.2, 0.22, Math.sin(a) * 0.2);
      pet.rotation.y = -a + Math.PI / 2;
      pet.rotation.x = 0.52;
      lotus.add(pet);
    }
    const heart = new THREE.Mesh(lotusHeartGeo, lotusHeartMat);
    heart.position.y = 0.22;
    lotus.add(heart);

    lotus.scale.setScalar(scale);
    return lotus;
  }

  const floatingHeavenLotuses = [];

  // --- 3A. Pelataran Utama Surga (`plaza`) ---
  const heavenPlazaGroup = new THREE.Group();
  heavenPlazaGroup.name = 'heaven-subview-plaza';
  heavenRootGroup.add(heavenPlazaGroup);

  // Permukaan air tenang yang lapang mengelilingi Pelataran Utama (y = -0.34)
  const plazaWaterMat = trackHeavenClassic(
    new THREE.MeshStandardMaterial({
      color: 0xeaf6ff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.28,
      roughness: 0.08,
      metalness: 0.42,
      transparent: true,
      opacity: 0.92,
    })
  );
  const plazaWaterPlane = new THREE.Mesh(
    trackHeavenClassic(new THREE.CircleGeometry(118, 40)),
    plazaWaterMat
  );
  plazaWaterPlane.rotation.x = -Math.PI / 2;
  plazaWaterPlane.position.y = -0.34;
  heavenPlazaGroup.add(plazaWaterPlane);

  [19.8, 26.5, 35.5].forEach((rr) => {
    const ripple = new THREE.Mesh(
      trackHeavenClassic(new THREE.RingGeometry(rr, rr + 0.24, 48)),
      trackHeavenClassic(
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = -0.315;
    heavenPlazaGroup.add(ripple);
  });

  // 22 bunga teratai putih bercahaya lembut mengapung di sekitar air tenang Pelataran Utama
  for (let i = 0; i < 22; i += 1) {
    const angle = (i / 22) * Math.PI * 2 + (i % 2) * 0.14;
    const rad = 20.6 + (i % 4) * 5.8 + (i % 3) * 1.4;
    const lotus = createFloatingWhiteLotus(0.9 + (i % 3) * 0.28);
    lotus.position.set(Math.cos(angle) * rad, -0.31, Math.sin(angle) * rad);
    lotus.rotation.y = angle * 1.3;
    heavenPlazaGroup.add(lotus);
    floatingHeavenLotuses.push({
      view: 'plaza',
      group: lotus,
      baseY: -0.31,
      baseRotY: lotus.rotation.y,
      phase: i * 0.73,
    });
  }

  const heavenFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(18.5, 19.8, 0.45, 36),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.12,
    })
  );
  heavenFloor.position.y = -0.22;
  heavenFloor.userData.walkable = true;
  heavenPlazaGroup.add(heavenFloor);
  walkableObjects.push(heavenFloor);
  const heavenPlazaFill = createHeavenWorldFill('plaza');
  heavenPlazaGroup.add(heavenPlazaFill.group);

  const heavenGuideStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 26.5),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  heavenGuideStrip.rotation.x = -Math.PI / 2;
  heavenGuideStrip.position.set(0, 0.03, -1.0);
  heavenPlazaGroup.add(heavenGuideStrip);

  const guideBeacons = [];
  [-10, -4, 2, 8].forEach((pz, idx) => {
    [-6.8, 6.8].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 6.4, 12), marbleMat);
      col.position.set(px, 3.2, pz);
      heavenPlazaGroup.add(col);
      obstacleObjects.push(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.65, 0.45, 12), goldMat);
      cap.position.set(px, 6.55, pz);
      heavenPlazaGroup.add(cap);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.98, 0.42, 12), goldMat);
      base.position.set(px, 0.21, pz);
      heavenPlazaGroup.add(base);
    });

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.55, 8.5, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.set(0, 4.25, pz - 1.8);
    heavenPlazaGroup.add(beam);
    guideBeacons.push({ mesh: beam, phase: idx * 0.8 });
  });

  // Prasasti Petunjuk Suaka (eksklusif di Pelataran Utama Surga)
  const steleGroup = new THREE.Group();
  steleGroup.position.set(3.8, 0, 5.2);
  const stelePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.3, 8), marbleMat);
  stelePedestal.position.y = 0.65;
  steleGroup.add(stelePedestal);
  const steleCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
  steleCrystal.position.y = 1.9;
  steleGroup.add(steleCrystal);
  const steleLabel = createFloatingSignSprite(
    '📜 Petunjuk Suaka Berikutnya',
    '#f59e0b',
    'rgba(255, 251, 235, 0.94)',
    '#78350f',
    4.3,
    1.0
  );
  steleLabel.position.set(0, 3.05, 0);
  steleGroup.add(steleLabel);
  const steleInteractive = registerVoidInteractive(steleGroup, {
    id: 'heaven-guide-stele',
    type: 'void-heaven-guide',
    label: '📜 Prasasti Petunjuk Suaka (Satu-satunya Petunjuk Terang)',
    highlightColor: 0xf59e0b,
  });
  heavenPlazaGroup.add(steleInteractive);
  interactiveObjects.push(steleInteractive);

  // 3 Portal Pemandangan Putih Damai di Pelataran Utama Surga
  const heavenVistaPortals = [
    {
      id: 'heaven-to-clouds',
      targetView: 'clouds',
      title: '☁️ Taman Awan Putih',
      pos: [-11.4, 0, 0.5],
      rotY: Math.PI / 2,
      accent: '#38bdf8',
    },
    {
      id: 'heaven-to-mirror',
      targetView: 'mirror',
      title: '🪞 Cermin Langit Sunyi',
      pos: [11.4, 0, 0.5],
      rotY: -Math.PI / 2,
      accent: '#60a5fa',
    },
    {
      id: 'heaven-to-colonnade',
      targetView: 'colonnade',
      title: '🏛️ Serambi Cahaya Abadi',
      pos: [-10.2, 0, 9.5],
      rotY: Math.PI / 3,
      accent: '#f59e0b',
    },
  ];
  heavenVistaPortals.forEach((vp) => {
    const portal = createHeavenVistaPortal({
      id: vp.id,
      targetView: vp.targetView,
      titleText: vp.title,
      accentHex: vp.accent,
      portalTex: whitePortalTex,
    });
    portal.group.position.set(...vp.pos);
    portal.group.rotation.y = vp.rotY;
    heavenPlazaGroup.add(portal.group);
    interactiveObjects.push(portal.group);
  });

  // 3 Portal Antar-Surga di Pelataran Surga Utama menuju 3 Dimensi Surga lainnya (v2.9.3)
  const plazaInterHeavenPortals = [
    {
      id: 'plaza-to-heaven-light',
      targetView: 'heaven-light',
      title: '✨ Surga Cahaya',
      pos: [-11.8, 0, -7.8],
      rotY: Math.PI * 0.34,
      accent: '#38bdf8',
    },
    {
      id: 'plaza-to-heaven-sage',
      targetView: 'heaven-sage',
      title: '🪷 Surga Pertapa',
      pos: [11.8, 0, -7.8],
      rotY: -Math.PI * 0.34,
      accent: '#d97706',
    },
    {
      id: 'plaza-to-heaven-wind',
      targetView: 'heaven-wind',
      title: '🌬 Surga Angin Bening',
      pos: [10.2, 0, 9.5],
      rotY: -Math.PI / 3,
      accent: '#0284c7',
    },
  ];
  plazaInterHeavenPortals.forEach((ip) => {
    const portal = createHeavenVistaPortal({
      id: ip.id,
      targetView: ip.targetView,
      titleText: ip.title,
      accentHex: ip.accent,
      portalTex: heavenPortalTex,
    });
    portal.group.position.set(...ip.pos);
    portal.group.rotation.y = ip.rotY;
    heavenPlazaGroup.add(portal.group);
    interactiveObjects.push(portal.group);
  });

  // Gerbang Cahaya Keluar (Utara Pelataran Utama)
  const heavenExitGroup = new THREE.Group();
  heavenExitGroup.position.set(0, 0, -14.2);
  [-2.6, 2.6].forEach((gx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 6.2, 12), marbleMat);
    col.position.set(gx, 3.1, 0);
    heavenExitGroup.add(col);
    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), goldMat);
    finial.position.set(gx, 6.75, 0);
    heavenExitGroup.add(finial);
  });
  const heavenArch = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.78, 1.05), goldMat);
  heavenArch.position.set(0, 6.2, 0);
  heavenExitGroup.add(heavenArch);

  const heavenPortalCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 5.4),
    new THREE.MeshBasicMaterial({
      map: heavenPortalTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  heavenPortalCurtain.position.set(0, 2.85, 0);
  heavenExitGroup.add(heavenPortalCurtain);

  const heavenGrandBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.6, 22, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  heavenGrandBeam.position.set(0, 11, 0);
  heavenExitGroup.add(heavenGrandBeam);

  const heavenExitLabel = createFloatingSignSprite(
    '✨ Gerbang Cahaya Keluar → Dunia Memori',
    '#f59e0b',
    'rgba(255, 251, 235, 0.95)',
    '#78350f',
    6.0,
    1.25
  );
  heavenExitLabel.position.set(0, 7.85, 0.2);
  heavenExitGroup.add(heavenExitLabel);

  const heavenExitHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 6.4, 2.6),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  heavenExitHitbox.position.set(0, 3.2, 0.4);
  heavenExitGroup.add(heavenExitHitbox);

  const heavenExitInteractive = registerVoidInteractive(heavenExitGroup, {
    id: 'heaven-exit-gate',
    type: 'void-heaven-exit',
    label: '✨ Gerbang Cahaya Keluar — Lanjutkan Pelarian ke Pulau Suaka Yantra',
    highlightColor: 0xf59e0b,
  });
  heavenPlazaGroup.add(heavenExitInteractive);
  interactiveObjects.push(heavenExitInteractive);

  // --- 3B. Pemandangan Putih #1: ☁️ Taman Awan Putih (`clouds`) ---
  const heavenCloudsGroup = new THREE.Group();
  heavenCloudsGroup.name = 'heaven-subview-clouds';
  heavenCloudsGroup.visible = false;
  heavenRootGroup.add(heavenCloudsGroup);

  const cloudsTerrace = new THREE.Mesh(
    new THREE.CylinderGeometry(16.2, 17.5, 0.5, 32),
    marbleMat
  );
  cloudsTerrace.position.y = -0.25;
  cloudsTerrace.userData.walkable = true;
  heavenCloudsGroup.add(cloudsTerrace);
  walkableObjects.push(cloudsTerrace);

  // Lengkung pualam lembut mengelilingi taman awan
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.26, 8, 22, Math.PI), marbleMat);
    arch.position.set(Math.cos(a) * 13.6, 0.1, Math.sin(a) * 13.6);
    arch.rotation.y = -a + Math.PI / 2;
    heavenCloudsGroup.add(arch);
  }

  // Lautan awan putih-perak bergerak sangat pelan di bawah & sekeliling pelataran
  const cloudPuffs = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.28,
    roughness: 0.85,
  });
  for (let i = 0; i < 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    const dist = 19 + (i % 4) * 9.5;
    const puff = new THREE.Group();
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(3.4 + (i % 3) * 0.9, 10, 8), cloudMat);
    s1.scale.set(1.5, 0.55, 1.1);
    puff.add(s1);
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 8), cloudMat);
    s2.position.set(2.4, 0.35, 0.6);
    s2.scale.set(1.3, 0.5, 1.0);
    puff.add(s2);
    const baseY = -2.2 + (i % 5) * 1.45;
    puff.position.set(Math.cos(angle) * dist, baseY, Math.sin(angle) * dist);
    heavenCloudsGroup.add(puff);
    cloudPuffs.push({ group: puff, angle, dist, baseY, speed: 0.018 + (i % 3) * 0.008 });
  }

  const cloudsReturnPortal = createHeavenVistaPortal({
    id: 'heaven-clouds-return',
    targetView: 'plaza',
    titleText: '↩ Kembali ke Pelataran Utama Surga',
    accentHex: '#f59e0b',
    portalTex: heavenPortalTex,
  });
  cloudsReturnPortal.group.position.set(0, 0, -12.6);
  heavenCloudsGroup.add(cloudsReturnPortal.group);
  interactiveObjects.push(cloudsReturnPortal.group);

  // Tugu 1 (Taman Awan Putih): Rahasia 3 Tahap & Eksplorasi (v2.6.3)
  const heavenGuidePillar1 = createHeavenGuidePillar({
    id: 'heaven-tugu-1-stage-flow',
    guideTopic: 'stage-flow',
    titleText: '📜 Tugu 1: Rahasia 3 Tahap & Eksplorasi',
    subtitleText: '13/25 Anomali → Harta Karun → Spotlight 27 Jam',
    accentHex: '#38bdf8',
    marbleMat,
    goldMat,
  });
  heavenGuidePillar1.group.position.set(0, 0, 1.8);
  heavenCloudsGroup.add(heavenGuidePillar1.group);
  interactiveObjects.push(heavenGuidePillar1.group);

  // --- 3C. Pemandangan Putih #2: 🪞 Cermin Langit Sunyi (`mirror`) ---
  const heavenMirrorGroup = new THREE.Group();
  heavenMirrorGroup.name = 'heaven-subview-mirror';
  heavenMirrorGroup.visible = false;
  heavenRootGroup.add(heavenMirrorGroup);

  const mirrorLakeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.32,
    roughness: 0.08,
    metalness: 0.52,
    transparent: true,
    opacity: 0.9,
  });
  const mirrorLake = new THREE.Mesh(new THREE.CircleGeometry(42, 36), mirrorLakeMat);
  mirrorLake.rotation.x = -Math.PI / 2;
  mirrorLake.userData.walkable = true;
  heavenMirrorGroup.add(mirrorLake);
  walkableObjects.push(mirrorLake);

  // Cincin riak halus & pilar kristal bercahaya (dengan bayangan pantulan cermin di bawah permukaan!)
  const crystalMirrorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.62,
    roughness: 0.12,
    metalness: 0.3,
  });
  const crystalGhostMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const mirrorCrystals = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const rad = 11.2 + (i % 2) * 3.8;
    const h = 4.2 + (i % 3) * 1.4;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;

    const obelisk = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalMirrorMat);
    obelisk.scale.set(0.65, h * 0.45, 0.65);
    obelisk.position.set(x, h * 0.48, z);
    heavenMirrorGroup.add(obelisk);
    mirrorCrystals.push({ mesh: obelisk, baseY: h * 0.48, phase: i * 0.7 });

    // Pantulan lembut di bawah danau kaca
    const reflect = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalGhostMat);
    reflect.scale.set(0.65, h * 0.45, 0.65);
    reflect.position.set(x, -h * 0.48, z);
    heavenMirrorGroup.add(reflect);
  }

  // Tambahan 10 bunga teratai putih bercahaya lembut di tepi luar Danau Cermin Langit Sunyi (v2.9.3)
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2 + 0.25;
    const rad = 17.5 + (i % 3) * 5.2;
    const lotus = createFloatingWhiteLotus(0.95 + (i % 2) * 0.24);
    lotus.position.set(Math.cos(angle) * rad, 0.028, Math.sin(angle) * rad);
    lotus.rotation.y = angle;
    heavenMirrorGroup.add(lotus);
    floatingHeavenLotuses.push({
      view: 'mirror',
      group: lotus,
      baseY: 0.028,
      baseRotY: lotus.rotation.y,
      phase: i * 0.88 + 1.2,
    });
  }

  const mirrorReturnPortal = createHeavenVistaPortal({
    id: 'heaven-mirror-return',
    targetView: 'plaza',
    titleText: '↩ Kembali ke Pelataran Utama Surga',
    accentHex: '#38bdf8',
    portalTex: heavenPortalTex,
  });
  mirrorReturnPortal.group.position.set(0, 0, -12.6);
  heavenMirrorGroup.add(mirrorReturnPortal.group);
  interactiveObjects.push(mirrorReturnPortal.group);

  // Tugu 2 (Cermin Langit Sunyi): Trik Bertahan di Void & Neraka (v2.6.3)
  const heavenGuidePillar2 = createHeavenGuidePillar({
    id: 'heaven-tugu-2-void-hell-tricks',
    guideTopic: 'void-hell-tricks',
    titleText: '📜 Tugu 2: Trik Bertahan di Void & Neraka',
    subtitleText: 'Intimidasi 3,5d • Segel Awal • Sigil Lantai',
    accentHex: '#60a5fa',
    marbleMat,
    goldMat,
  });
  heavenGuidePillar2.group.position.set(0, 0, 1.8);
  heavenMirrorGroup.add(heavenGuidePillar2.group);
  interactiveObjects.push(heavenGuidePillar2.group);

  // --- 3D. Pemandangan Putih #3: 🏛️ Serambi Cahaya Abadi (`colonnade`) ---
  const heavenColonnadeGroup = new THREE.Group();
  heavenColonnadeGroup.name = 'heaven-subview-colonnade';
  heavenColonnadeGroup.visible = false;
  heavenRootGroup.add(heavenColonnadeGroup);

  const colonnadeFloor = new THREE.Mesh(
    new THREE.BoxGeometry(32, 0.45, 32),
    marbleMat
  );
  colonnadeFloor.position.y = -0.22;
  colonnadeFloor.userData.walkable = true;
  heavenColonnadeGroup.add(colonnadeFloor);
  walkableObjects.push(colonnadeFloor);

  const sunShafts = [];
  [-11.0, -5.5, 0.0, 5.5].forEach((pz, idx) => {
    [-5.2, 5.2].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 9.2, 12), marbleMat);
      col.position.set(px, 4.6, pz);
      heavenColonnadeGroup.add(col);
      obstacleObjects.push(col);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 1.9), goldMat);
      cap.position.set(px, 9.35, pz);
      heavenColonnadeGroup.add(cap);
    });

    // Berkas cahaya matahari lembut menembus miring dari langit cerah
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.65, 16, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    shaft.position.set(1.2, 7.2, pz);
    shaft.rotation.z = 0.28;
    heavenColonnadeGroup.add(shaft);
    sunShafts.push({ mesh: shaft, phase: idx * 0.9 });
  });

  // Balok serambi atas menghubungkan pilar kiri & kanan
  [-5.2, 5.2].forEach((px) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 22), marbleMat);
    beam.position.set(px, 9.9, -2.8);
    heavenColonnadeGroup.add(beam);
  });

  const colonnadeReturnPortal = createHeavenVistaPortal({
    id: 'heaven-colonnade-return',
    targetView: 'plaza',
    titleText: '↩ Kembali ke Pelataran Utama Surga',
    accentHex: '#f59e0b',
    portalTex: heavenPortalTex,
  });
  colonnadeReturnPortal.group.position.set(0, 0, -13.2);
  heavenColonnadeGroup.add(colonnadeReturnPortal.group);
  interactiveObjects.push(colonnadeReturnPortal.group);

  // Tugu 3 (Serambi Cahaya Abadi): Rahasia 3 Nyawa & Tanda Alam Pelarian (v2.6.3)
  const heavenGuidePillar3 = createHeavenGuidePillar({
    id: 'heaven-tugu-3-lives-atmosphere',
    guideTopic: 'lives-atmosphere',
    titleText: '📜 Tugu 3: Rahasia 3 Nyawa & Tanda Alam',
    subtitleText: 'Kurva 135→115→95d • Portal 360° • Sinar Atap',
    accentHex: '#f59e0b',
    marbleMat,
    goldMat,
  });
  heavenGuidePillar3.group.position.set(0, 0, 1.8);
  heavenColonnadeGroup.add(heavenGuidePillar3.group);
  interactiveObjects.push(heavenGuidePillar3.group);

  const heavenVistaGuidePillars = [
    { view: 'clouds', pillar: heavenGuidePillar1 },
    { view: 'mirror', pillar: heavenGuidePillar2 },
    { view: 'colonnade', pillar: heavenGuidePillar3 },
  ];

  const heavenSubViewGroups = {
    plaza: heavenPlazaGroup,
    clouds: heavenCloudsGroup,
    mirror: heavenMirrorGroup,
    colonnade: heavenColonnadeGroup,
  };

  // --- 3E. Host Lazy-Load untuk 3 Dimensi Surga Baru (`src/engine/heaven-dimensions.js` — v2.9.3) ---
  // `lazyHeavenRaycastRoot` didaftarkan pada `walkableObjects` sejak inisialisasi agar `voidChaseRaycaster`
  // langsung menangkap lantai & portal/prasasti dimensi lazy tanpa perlu rebuild raycaster!
  const lazyHeavenDecorRoot = new THREE.Group();
  lazyHeavenDecorRoot.name = 'heaven-lazy-dimensions-decor-root';
  lazyHeavenDecorRoot.visible = false;
  heavenRootGroup.add(lazyHeavenDecorRoot);

  const lazyHeavenRaycastRoot = new THREE.Group();
  lazyHeavenRaycastRoot.name = 'heaven-lazy-dimensions-raycast-root';
  lazyHeavenRaycastRoot.visible = false;
  heavenRootGroup.add(lazyHeavenRaycastRoot);
  walkableObjects.push(lazyHeavenRaycastRoot);

  let lazyHeavenModule = null;
  let lazyHeavenModulePromise = null;
  let activeLazyHeavenInstance = null;
  let activeLazyHeavenId = '';

  function disposeActiveLazyHeaven() {
    if (activeLazyHeavenInstance) {
      activeLazyHeavenInstance.dispose();
      activeLazyHeavenInstance = null;
      activeLazyHeavenId = '';
    }
  }

  async function ensureHeavenViewReady(viewId = 'plaza') {
    if (!isLazyHeavenDimension(viewId)) return true;
    if (lazyHeavenModule) return true;
    if (!lazyHeavenModulePromise) {
      lazyHeavenModulePromise = import('../engine/heaven-dimensions.js')
        .then((mod) => {
          lazyHeavenModule = mod;
          return mod;
        })
        .catch((err) => {
          lazyHeavenModulePromise = null;
          throw err;
        });
    }
    await lazyHeavenModulePromise;
    return true;
  }

  function mountSingleLazyHeavenDimension(viewId) {
    if (!lazyHeavenModule || !isLazyHeavenDimension(viewId)) return;
    if (activeLazyHeavenId === viewId && activeLazyHeavenInstance) return;
    // Bersihkan tuntas dimensi Surga sebelumnya via dispose() sebelum membangun dimensi tujuan (0 memory leak!)
    disposeActiveLazyHeaven();
    activeLazyHeavenInstance = lazyHeavenModule.createSingleHeavenDimension(viewId, {
      decorRoot: lazyHeavenDecorRoot,
      raycastRoot: lazyHeavenRaycastRoot,
      registerInteractive: registerVoidInteractive,
      createFloatingSignSprite,
      createPortalSwirlTexture,
      createSoftParticleTexture,
    });
    activeLazyHeavenId = viewId;
  }

  /* =========================================================================
   * 4. SOSOK VOID HUNTER + PION 3D + TAP-TO-GO + JEJAK PANAH
   * ========================================================================= */
  const voidHunter = createVoidHunterBoss();
  scene.add(voidHunter.root);

  const tapMarkerMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tapMarker = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.56, 24), tapMarkerMat);
  tapMarker.rotation.x = -Math.PI / 2;
  tapMarker.position.y = 0.06;
  tapMarker.visible = false;
  scene.add(tapMarker);

  const playerPion = new THREE.Group();
  const pionRingMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pionBase = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.58, 22), pionRingMat);
  pionBase.rotation.x = -Math.PI / 2;
  pionBase.position.y = 0.05;
  playerPion.add(pionBase);

  const pionCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x10b981,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  pionCrystal.position.y = 1.05;
  playerPion.add(pionCrystal);
  scene.add(playerPion);

  const stepTrail = createStepTrailPool(scene);

  let activeArena = '';
  let activeHeavenView = 'plaza';
  let activeHellDimension = 'hell-caldera';
  let activeLayerIndex = 0;
  let hunterSpeed = 3.25;
  let spawnGraceTimer = 0;
  let lastHunterDistance = Infinity;
  let isShakeActive = false;

  const bossMoveVec = new THREE.Vector3();

  function applyFortressLayerPalette(layerIdx = 0) {
    activeLayerIndex = ((Number(layerIdx) || 0) % 3 + 3) % 3;
    const pal = VOID_LAYER_PALETTES[activeLayerIndex];
    scene.background = new THREE.Color(pal.bg);
    scene.fog = new THREE.FogExp2(pal.fog, 0.068);
    hemiLight.color.setHex(pal.hemiTop);
    hemiLight.groundColor.setHex(pal.hemiBottom);
    dirLight.color.setHex(pal.dir);
    fortressWallMat.color.setHex(pal.wall);
    fortressWallMat.emissive.setHex(pal.wallEmissive);
    fortressFloorMat.color.setHex(pal.floor);
    fortressFloorMat.emissive.setHex(pal.floorEmissive);
    fortressRuneTileMat.color.setHex(pal.rune);
    fortressPillarRingMat.color.setHex(pal.rune);
    fortressPillarRingMat.emissive.setHex(pal.rune);
    pulseLightA.color.setHex(pal.lightA);
    pulseLightB.color.setHex(pal.lightB);
    tapMarkerMat.color.setHex(pal.trail);
    pionRingMat.color.setHex(pal.trail);
    stepTrail.setColor(pal.trail);
    voidHunter.setArenaTint('void-fortress', activeLayerIndex);
  }

  function resetCameraShake() {
    if (isShakeActive) {
      camera.rotation.z = 0;
      isShakeActive = false;
    }
  }

  function resetAllPadCooldowns() {
    for (const pad of floorSigilPads) {
      pad.cooldownRemaining = 0;
      pad.discMat.opacity = 0.92;
      pad.ringMat.emissiveIntensity = 1.05;
      pad.hoverRing.visible = true;
      pad.labelSprite.visible = true;
    }
  }

  function hideAll() {
    activeArena = '';
    fortressGroup.visible = false;
    hellGroup.visible = false;
    lazyHellDecorRoot.visible = false;
    lazyHellRaycastRoot.visible = false;
    disposeActiveLazyHell();
    heavenRootGroup.visible = false;
    heavenClassicHorizonGroup.visible = false;
    lazyHeavenDecorRoot.visible = false;
    lazyHeavenRaycastRoot.visible = false;
    disposeActiveLazyHeaven();
    Object.values(heavenSubViewGroups).forEach((g) => {
      g.visible = false;
    });
    voidHunter.root.visible = false;
    tapMarker.visible = false;
    stepTrail.clear();
    scene.fog = null;
    lastHunterDistance = Infinity;
    spawnGraceTimer = 0;
    resetCameraShake();
  }

  function setHeavenSubView(viewId = 'plaza') {
    const clean = HEAVEN_SUBVIEW_META[viewId] ? viewId : 'plaza';
    const isLazy = isLazyHeavenDimension(clean);
    activeHeavenView = clean;

    heavenSkyDome.visible = !isLazy;
    heavenMotes.visible = !isLazy;
    heavenClassicHorizonGroup.visible = !isLazy;
    Object.entries(heavenSubViewGroups).forEach(([id, grp]) => {
      grp.visible = !isLazy && id === clean;
    });
    // Tampilkan burung bangau skimming rendah hanya saat permukaan air tenang tampak (plaza / mirror)
    if (!isLazy) {
      for (const crane of heavenCranes) {
        crane.group.visible = !crane.isLowWaterSkim || clean === 'plaza' || clean === 'mirror';
      }
    }

    lazyHeavenDecorRoot.visible = isLazy;
    lazyHeavenRaycastRoot.visible = isLazy;
    if (isLazy) {
      if (lazyHeavenModule) {
        mountSingleLazyHeavenDimension(clean);
      } else {
        // Fallback aman: bersihkan dimensi sebelumnya lalu muat modul dinamis
        disposeActiveLazyHeaven();
        ensureHeavenViewReady(clean)
          .then(() => {
            if (activeArena === 'void-heaven' && activeHeavenView === clean) {
              mountSingleLazyHeavenDimension(clean);
            }
          })
          .catch(() => {});
      }
    } else {
      // Kembali ke Surga Utama / sub-vista klasik: dispose tuntas dimensi lazy sebelumnya!
      disposeActiveLazyHeaven();
    }

    if (clean === 'heaven-light') {
      scene.background = new THREE.Color(0xf8fcff);
      scene.fog = new THREE.FogExp2(0xf5faff, 0.0085);
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xfef9c3);
      hemiLight.intensity = 1.3;
      dirLight.color.setHex(0xfef08a);
      dirLight.intensity = 1.05;
      tapMarkerMat.color.setHex(0x38bdf8);
      pionRingMat.color.setHex(0x38bdf8);
      stepTrail.setColor(0x38bdf8);
    } else if (clean === 'heaven-sage') {
      scene.background = new THREE.Color(0xfafaf9);
      scene.fog = new THREE.FogExp2(0xf8fafc, 0.0082);
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xf1f5f9);
      hemiLight.intensity = 1.28;
      dirLight.color.setHex(0xfffbeb);
      dirLight.intensity = 0.98;
      tapMarkerMat.color.setHex(0xd97706);
      pionRingMat.color.setHex(0xd97706);
      stepTrail.setColor(0xd97706);
    } else if (clean === 'heaven-wind') {
      scene.background = new THREE.Color(0xeaf6ff);
      scene.fog = new THREE.FogExp2(0xeef8ff, 0.0068);
      hemiLight.color.setHex(0xf0f9ff);
      hemiLight.groundColor.setHex(0xffffff);
      hemiLight.intensity = 1.32;
      dirLight.color.setHex(0xffffff);
      dirLight.intensity = 1.02;
      tapMarkerMat.color.setHex(0x0284c7);
      pionRingMat.color.setHex(0x0284c7);
      stepTrail.setColor(0x0284c7);
    } else if (clean === 'clouds') {
      scene.background = new THREE.Color(0xf0f9ff);
      scene.fog = new THREE.FogExp2(0xf0f9ff, 0.011);
      tapMarkerMat.color.setHex(0xf59e0b);
      pionRingMat.color.setHex(0xf59e0b);
      stepTrail.setColor(0xf59e0b);
    } else if (clean === 'mirror') {
      scene.background = new THREE.Color(0xf8fafc);
      scene.fog = new THREE.FogExp2(0xe0f2fe, 0.0095);
      tapMarkerMat.color.setHex(0xf59e0b);
      pionRingMat.color.setHex(0xf59e0b);
      stepTrail.setColor(0xf59e0b);
    } else if (clean === 'colonnade') {
      scene.background = new THREE.Color(0xfffbeb);
      scene.fog = new THREE.FogExp2(0xfef9c3, 0.01);
      tapMarkerMat.color.setHex(0xf59e0b);
      pionRingMat.color.setHex(0xf59e0b);
      stepTrail.setColor(0xf59e0b);
    } else {
      scene.background = new THREE.Color(0xf4f9ff);
      scene.fog = new THREE.FogExp2(0xf4f9ff, 0.0088);
      tapMarkerMat.color.setHex(0xf59e0b);
      pionRingMat.color.setHex(0xf59e0b);
      stepTrail.setColor(0xf59e0b);
    }

    return HEAVEN_SUBVIEW_META[clean];
  }

  function setActiveArena(
    arenaId,
    {
      layerIndex = 0,
      shiftCount = 0,
      heavenView = 'plaza',
      hellDimension = 'hell-caldera',
      hellDepth = 1,
      hellPortalCount = 5,
      isIntroStare = false,
    } = {}
  ) {
    hideAll();
    if (!VOID_ARENA_CAMERA_CONFIGS[arenaId]) return null;
    activeArena = arenaId;
    resetAllPadCooldowns();

    if (arenaId === 'void-fortress') {
      fortressGroup.visible = true;
      hemiLight.intensity = 0.74;
      ambientLight.intensity = 0.34;
      dirLight.intensity = 0.58;
      pulseLightA.visible = true;
      pulseLightB.visible = true;
      applyFortressLayerPalette(layerIndex);

      voidHunter.root.visible = true;
      // Saat fase intimidasi 3.5 detik, Void Hunter melayang menatap tepat dari depan balik kabut (~14.5m)
      voidHunter.root.position.set(0, 0, isIntroStare ? 1.2 : -11.5);
      voidHunter.root.rotation.y = 0;
      hunterSpeed = Math.min(4.35, 3.25 + shiftCount * 0.12);
      spawnGraceTimer = isIntroStare ? 0.5 : 1.8;
      lastHunterDistance = isIntroStare ? 14.4 : 26;
      return VOID_ARENA_CAMERA_CONFIGS['void-fortress'];
    }

    if (arenaId === 'void-hell') {
      const cleanHellDim = HELL_DIMENSION_META[hellDimension] ? hellDimension : 'hell-caldera';
      const isLazyHell = isLazyHellDimension(cleanHellDim);
      activeHellDimension = cleanHellDim;

      scene.background = new THREE.Color(
        cleanHellDim === 'hell-titan'
          ? 0x12030d
          : cleanHellDim === 'hell-freefall'
            ? 0x100205
            : cleanHellDim === 'hell-eye'
              ? 0x160307
              : cleanHellDim === 'hell-tsunami'
                ? 0x1d0405
                : 0x220604
      );
      scene.fog = new THREE.FogExp2(
        cleanHellDim === 'hell-titan'
          ? 0x220512
          : cleanHellDim === 'hell-freefall'
            ? 0x1f0407
            : cleanHellDim === 'hell-eye'
              ? 0x24050a
              : cleanHellDim === 'hell-tsunami'
                ? 0x2b0708
                : 0x280805,
        cleanHellDim === 'hell-titan'
          ? 0.0085
          : cleanHellDim === 'hell-freefall'
            ? 0.0125
            : cleanHellDim === 'hell-tsunami'
              ? 0.014
              : cleanHellDim === 'hell-eye'
                ? 0.015
                : cleanHellDim === 'hell-shrinking'
                  ? 0.016
                  : 0.024
      );
      hemiLight.color.setHex(
        cleanHellDim === 'hell-tsunami'
          ? 0xfca5a5
          : cleanHellDim === 'hell-titan'
            ? 0xfda4af
            : 0xfb923c
      );
      hemiLight.groundColor.setHex(0x9a3412);
      hemiLight.intensity = isLazyHell ? 1.02 : 0.92;
      ambientLight.intensity = 0.4;
      dirLight.color.setHex(0xfdba74);
      dirLight.intensity = isLazyHell ? 0.78 : 0.65;
      pulseLightA.visible = true;
      pulseLightA.color.setHex(0xf97316);
      pulseLightB.visible = true;
      pulseLightB.color.setHex(0xef4444);
      tapMarkerMat.color.setHex(0xfb923c);
      pionRingMat.color.setHex(0xfb923c);
      stepTrail.setColor(0xfb923c);

      if (isLazyHell) {
        hellGroup.visible = false;
        lazyHellDecorRoot.visible = true;
        lazyHellRaycastRoot.visible = true;
        voidHunter.root.visible = false;
        spawnGraceTimer = 0;
        lastHunterDistance = Infinity;
        if (lazyHellModule) {
          mountSingleLazyHellDimension(cleanHellDim, {
            portalCount: hellPortalCount,
            hellDepth,
          });
        } else {
          disposeActiveLazyHell();
          ensureHellDimensionReady(cleanHellDim)
            .then(() => {
              if (activeArena === 'void-hell' && activeHellDimension === cleanHellDim) {
                mountSingleLazyHellDimension(cleanHellDim, {
                  portalCount: hellPortalCount,
                  hellDepth,
                });
              }
            })
            .catch(() => {});
        }
        return HELL_DIMENSION_META[cleanHellDim].camera;
      }

      // Neraka Utama (Jurang Kawah Lava klasik) dengan jumlah portal bertingkat sesuai `hellDepth`
      hellGroup.visible = true;
      lazyHellDecorRoot.visible = false;
      lazyHellRaycastRoot.visible = false;
      disposeActiveLazyHell();
      syncHellCalderaPortals(hellPortalCount);

      voidHunter.root.visible = true;
      voidHunter.setArenaTint('void-hell');
      voidHunter.root.position.set(0, 0, -18.5);
      hunterSpeed = Math.min(4.45, 3.65 + shiftCount * 0.12);
      spawnGraceTimer = 1.9;
      lastHunterDistance = 36;
      return HELL_DIMENSION_META['hell-caldera'].camera;
    }

    if (arenaId === 'void-heaven') {
      heavenRootGroup.visible = true;
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0xfef3c7);
      hemiLight.intensity = 1.25;
      ambientLight.intensity = 0.65;
      dirLight.color.setHex(0xfef08a);
      dirLight.intensity = 1.05;
      pulseLightA.visible = false;
      pulseLightB.visible = false;
      tapMarkerMat.color.setHex(0xf59e0b);
      pionRingMat.color.setHex(0xf59e0b);
      stepTrail.setColor(0xf59e0b);

      voidHunter.root.visible = false;
      spawnGraceTimer = 0;
      lastHunterDistance = Infinity;
      const meta = setHeavenSubView(heavenView);
      return meta.camera;
    }

    return null;
  }

  /**
   * Lapisan 2 — Pergeseran Ruang Void (di Benteng maupun putar balik di Neraka):
   * Mengubah lapisan visual (di Benteng), memutar arah kamera untuk disorientasi,
   * memunculkan Void Hunter dari arah baru, & menaikkan tipis kecepatan Void Hunter.
   */
  function applyShiftDisorientation(arenaId, { layerIndex = 0, shiftCount = 1 } = {}) {
    const isHell = arenaId === 'void-hell';
    const spots = isHell ? HELL_SAFE_SPOTS : FORTRESS_SAFE_SPOTS;

    if (!isHell) {
      applyFortressLayerPalette(layerIndex);
      hunterSpeed = Math.min(4.35, 3.25 + shiftCount * 0.12);
    } else {
      hunterSpeed = Math.min(4.45, 3.65 + shiftCount * 0.12);
    }

    const playerSpot = spots[Math.floor(Math.random() * spots.length)];
    // Pilih titik kemunculan Void Hunter dari arah baru (minimal 13m dari pemain)
    const bossCandidates = spots.filter(
      (s) => Math.hypot(s.x - playerSpot.x, s.z - playerSpot.z) >= 13.5
    );
    const bossSpot =
      bossCandidates.length > 0
        ? bossCandidates[Math.floor(Math.random() * bossCandidates.length)]
        : spots[0];

    voidHunter.root.position.set(bossSpot.x, 0, bossSpot.z);
    spawnGraceTimer = 1.25;

    // Putar arah hadap kamera untuk efek disorientasi halus (+90°/+180°/+270°)
    const rotOffset = [Math.PI * 0.5, Math.PI, -Math.PI * 0.5][Math.floor(Math.random() * 3)];
    return {
      position: new THREE.Vector3(playerSpot.x, 1.7, playerSpot.z),
      yaw: playerSpot.yaw + rotOffset,
      pitch: -0.02,
    };
  }

  /**
   * Lapisan 1 — Aktivasi Pad Sigil Lantai (`+6d` Benteng, `+4d` Neraka):
   * Memindahkan pemain ke sudut aman jauh dari Void Hunter & memberi cooldown pad agar tidak bisa di-spam.
   */
  function activateFloorSigilPad(arenaPhase, padIndex) {
    const pad = floorSigilPads.find(
      (p) => p.arenaPhase === arenaPhase && p.padIndex === padIndex
    );
    if (!pad) return { ok: false, cooldown: 0, pose: null };
    if (pad.cooldownRemaining > 0) {
      return { ok: false, cooldown: Math.ceil(pad.cooldownRemaining), pose: null };
    }

    pad.cooldownRemaining = arenaPhase === 'hell' ? 14 : 12;
    pad.discMat.opacity = 0.18;
    pad.ringMat.emissiveIntensity = 0.08;
    pad.hoverRing.visible = false;
    pad.labelSprite.visible = false;

    const spots = arenaPhase === 'hell' ? HELL_SAFE_SPOTS : FORTRESS_SAFE_SPOTS;
    const bx = voidHunter.root.position.x;
    const bz = voidHunter.root.position.z;
    const farSpots = spots.filter((s) => Math.hypot(s.x - bx, s.z - bz) >= 11.5);
    const pool = farSpots.length > 0 ? farSpots : spots;
    const chosen = pool[Math.floor(Math.random() * pool.length)];

    spawnGraceTimer = Math.max(spawnGraceTimer, 0.9);
    return {
      ok: true,
      cooldown: pad.cooldownRemaining,
      pose: {
        position: new THREE.Vector3(chosen.x, 1.7, chosen.z),
        yaw: chosen.yaw,
        pitch: -0.02,
      },
    };
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    playerPion.position.set(x, floorY, z);
    pionCrystal.scale.setScalar(isDroneView ? 1.45 : 1.0);
  }

  function update(
    elapsed,
    delta = 0.016,
    {
      isIdle = false,
      chasePaused = false,
      introActive = false,
      timerRatio = 1,
      maxTimerSec = 40,
      hellDepth = 1,
    } = {}
  ) {
    stepTrail.update(delta);
    if (activeArena === 'void-heaven') {
      heavenPlazaFill.update(elapsed, delta, { isIdle });
    }

    if (!activeArena) {
      resetCameraShake();
      return {
        caught: false,
        hunterDistance: Infinity,
        hazardTriggered: false,
        hazardReason: '',
        hazardIntensity: 0,
        hazardWarningText: '',
        dynamicWalkRadius: 0,
      };
    }

    const dt = Math.min(delta, 0.12);
    let lazyHellResult = null;

    // Update cooldown Pad Sigil Lantai
    if (!chasePaused && !introActive) {
      for (const pad of floorSigilPads) {
        if (pad.cooldownRemaining > 0) {
          pad.cooldownRemaining = Math.max(0, pad.cooldownRemaining - dt);
          if (pad.cooldownRemaining <= 0) {
            pad.discMat.opacity = 0.92;
            pad.ringMat.emissiveIntensity = 1.05;
            pad.hoverRing.visible = true;
            pad.labelSprite.visible = true;
          }
        } else if (!isIdle && pad.group.parent?.visible) {
          pad.hoverRing.position.y = 0.42 + Math.sin(elapsed * 3.2 + pad.padIndex) * 0.09;
          pad.hoverRing.rotation.z = elapsed * 1.4;
        }
      }
    }

    // 1. Update Void Hunter (Benteng & Neraka; TIDAK PERNAH di Dimensi Surga)
    let caught = false;
    if ((activeArena === 'void-fortress' || activeArena === 'void-hell') && voidHunter.root.visible) {
      const dx = camera.position.x - voidHunter.root.position.x;
      const dz = camera.position.z - voidHunter.root.position.z;
      const dist = Math.hypot(dx, dz);
      lastHunterDistance = dist;

      // Selalu hadapkan topeng ke pemain (termasuk saat intimidasi 3.5 detik!)
      voidHunter.root.rotation.y = Math.atan2(dx, dz);

      if (!chasePaused && !introActive) {
        if (spawnGraceTimer > 0) {
          spawnGraceTimer = Math.max(0, spawnGraceTimer - dt);
        }
        if (dist > 0.25) {
          const moveDist = Math.min(dist, hunterSpeed * dt);
          bossMoveVec.set(dx / dist, 0, dz / dist);
          voidHunter.root.position.x += bossMoveVec.x * moveDist;
          voidHunter.root.position.z += bossMoveVec.z * moveDist;

          const bounds =
            activeArena === 'void-hell' ? HELL_WALK_BOUNDS : FORTRESS_WALK_BOUNDS;
          voidHunter.root.position.x = Math.max(
            bounds.minX,
            Math.min(bounds.maxX, voidHunter.root.position.x)
          );
          voidHunter.root.position.z = Math.max(
            bounds.minZ,
            Math.min(bounds.maxZ, voidHunter.root.position.z)
          );
        }

        if (dist < VOID_SHAKE_DISTANCE_METERS) {
          const intensity = Math.max(0, 1 - dist / VOID_SHAKE_DISTANCE_METERS);
          camera.rotation.z = Math.sin(elapsed * 42) * 0.016 * intensity;
          isShakeActive = true;
        } else {
          resetCameraShake();
        }

        if (spawnGraceTimer <= 0 && dist < VOID_CATCH_DISTANCE_METERS) {
          caught = true;
        }
      } else {
        resetCameraShake();
      }

      voidHunter.updateVisual(elapsed, dt, isIdle, { isIntroStare: introActive });
    } else if (
      activeArena === 'void-hell' &&
      isLazyHellDimension(activeHellDimension) &&
      activeLazyHellInstance
    ) {
      lazyHellResult = activeLazyHellInstance.update(elapsed, dt, {
        isIdle,
        chasePaused,
        cameraPosition: camera.position,
        timerRatio,
        maxTimerSec,
        hellDepth,
      });
      if (lazyHellResult) {
        if (Number.isFinite(lazyHellResult.stalkerDistance)) {
          lastHunterDistance = lazyHellResult.stalkerDistance;
        }
        if (
          !chasePaused &&
          (lazyHellResult.hazardIntensity > 0.52 ||
            lazyHellResult.stalkerDistance < VOID_SHAKE_DISTANCE_METERS)
        ) {
          const shakeFactor = Math.max(
            Math.max(0, (lazyHellResult.hazardIntensity - 0.45) * 1.4),
            lazyHellResult.stalkerDistance < VOID_SHAKE_DISTANCE_METERS
              ? 1 - lazyHellResult.stalkerDistance / VOID_SHAKE_DISTANCE_METERS
              : 0
          );
          camera.rotation.z = Math.sin(elapsed * 42) * 0.014 * Math.min(1, shakeFactor);
          isShakeActive = true;
        } else {
          resetCameraShake();
        }
      }
    } else {
      lastHunterDistance = Infinity;
      resetCameraShake();
    }

    // 2. Animasi dekorasi (patuh Smart Eco Mode saat idle)
    if (!isIdle) {
      if (activeArena === 'void-fortress' || activeArena === 'void-hell') {
        const flickerMul = introActive ? 0.65 : 1.0;
        pulseLightA.intensity =
          (1.85 + Math.sin(elapsed * 7.5) * 0.35 + Math.sin(elapsed * 19.3) * 0.14) * flickerMul;
        pulseLightB.intensity = (1.45 + Math.cos(elapsed * 6.2) * 0.32) * flickerMul;
      }

      if (activeArena === 'void-hell' && !isLazyHellDimension(activeHellDimension)) {
        const posAttr = emberGeom.getAttribute('position');
        for (let i = 0; i < EMBER_COUNT; i += 1) {
          let y = posAttr.getY(i) + emberSpeeds[i] * dt;
          if (y > 13.0) y = -8.4;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
        lavaLakeMat.emissiveIntensity = 1.38 + Math.sin(elapsed * 2.4) * 0.24;
        underLavaLight.intensity = 3.2 + Math.sin(elapsed * 4.2) * 0.65;
        underLavaGlowMat.opacity = 0.19 + Math.sin(elapsed * 2.8) * 0.05;
        centerFlameCrystal.rotation.y = elapsed * 1.45;
        centerFlameCrystal.position.y = 5.2 + Math.sin(elapsed * 2.6) * 0.18;
      }

      if (activeArena === 'void-heaven') {
        if (isLazyHeavenDimension(activeHeavenView)) {
          activeLazyHeavenInstance?.update(elapsed, dt, { isIdle });
        } else {
          const posAttr = moteGeom.getAttribute('position');
          for (let i = 0; i < MOTE_COUNT; i += 1) {
            let y = posAttr.getY(i) + moteSpeeds[i] * dt;
            if (y > 11.6) y = 0.2;
            posAttr.setY(i, y);
          }
          posAttr.needsUpdate = true;

          // Lapisan awan horizon bertingkat bergerak super halus
          for (const hc of classicHorizonClouds) {
            const a = hc.angle + elapsed * hc.speed;
            hc.group.position.x = Math.cos(a) * hc.rad;
            hc.group.position.z = Math.sin(a) * hc.rad;
            hc.group.rotation.y = -a;
          }

          // Kawanan burung bangau putih meluncur tenang & kepakan sayap lembut
          for (const crane of heavenCranes) {
            if (!crane.group.visible) continue;
            const a = crane.startAngle + elapsed * crane.angularSpeed * crane.dir;
            const x = Math.cos(a) * crane.radius;
            const z = Math.sin(a) * crane.radius;
            const y = crane.baseY + Math.sin(elapsed * 0.7 + crane.phase) * 0.55;
            crane.group.position.set(x, y, z);
            const tx = -Math.sin(a) * crane.dir;
            const tz = Math.cos(a) * crane.dir;
            crane.group.rotation.y = Math.atan2(tx, tz);
            crane.group.rotation.z = crane.dir * 0.12;
            const flap = Math.sin(elapsed * crane.flapSpeed + crane.phase) * 0.34;
            crane.leftWingPivot.rotation.z = flap;
            crane.rightWingPivot.rotation.z = -flap;
          }

          // Bunga teratai putih mengayun sangat lembut di permukaan air tenang
          for (const fl of floatingHeavenLotuses) {
            if (fl.view !== activeHeavenView) continue;
            fl.group.position.y = fl.baseY + Math.sin(elapsed * 0.85 + fl.phase) * 0.032;
            fl.group.rotation.y = fl.baseRotY + Math.sin(elapsed * 0.35 + fl.phase) * 0.08;
          }

          if (activeHeavenView === 'plaza') {
            steleCrystal.rotation.y = elapsed * 1.1;
            steleCrystal.position.y = 1.9 + Math.sin(elapsed * 2.1) * 0.1;
            for (const b of guideBeacons) {
              b.mesh.material.opacity = 0.12 + Math.sin(elapsed * 2.2 + b.phase) * 0.07;
            }
          } else if (activeHeavenView === 'clouds') {
            for (const c of cloudPuffs) {
              const a = c.angle + elapsed * c.speed;
              c.group.position.x = Math.cos(a) * c.dist;
              c.group.position.z = Math.sin(a) * c.dist;
              c.group.position.y = c.baseY + Math.sin(elapsed * 0.55 + c.angle) * 0.35;
            }
          } else if (activeHeavenView === 'mirror') {
            for (const mc of mirrorCrystals) {
              mc.mesh.rotation.y = elapsed * 0.45 + mc.phase;
              mc.mesh.position.y = mc.baseY + Math.sin(elapsed * 1.1 + mc.phase) * 0.15;
            }
          } else if (activeHeavenView === 'colonnade') {
            for (const sh of sunShafts) {
              sh.mesh.material.opacity = 0.12 + Math.sin(elapsed * 1.2 + sh.phase) * 0.05;
            }
          }

          for (const item of heavenVistaGuidePillars) {
            if (item.view !== activeHeavenView) continue;
            item.pillar.crystal.rotation.y = elapsed * 1.2;
            item.pillar.crystal.position.y = 3.38 + Math.sin(elapsed * 2.2) * 0.1;
            item.pillar.haloRing.rotation.z = elapsed * 1.1;
          }
        }
      }

      for (const p of animatedMysticPortals) {
        if (!p.group.parent?.visible) continue;
        if (p.animParts.floorSigil) {
          p.animParts.floorSigil.rotation.z = elapsed * 0.9;
        }
        if (p.animParts.spinObj) {
          p.animParts.spinObj.rotation.z = elapsed * 0.85;
        }
        if (p.animParts.bobObj) {
          p.animParts.bobObj.position.y =
            p.animParts.bobBaseY + Math.sin(elapsed * 2.2 + p.animParts.bobPhase) * 0.11;
        }
      }

      if (tapMarker.visible) {
        const pulse = 1 + Math.sin(elapsed * 6) * 0.14;
        tapMarker.scale.set(pulse, 1, pulse);
      }

      pionCrystal.position.y = 1.05 + Math.sin(elapsed * 2.8) * 0.08;
      pionCrystal.rotation.y = elapsed * 1.4;
    }

    return {
      caught,
      hunterDistance: lastHunterDistance,
      hazardTriggered: Boolean(lazyHellResult?.hazardTriggered),
      hazardReason: lazyHellResult?.hazardReason || '',
      hazardIntensity: lazyHellResult?.hazardIntensity || 0,
      hazardWarningText: lazyHellResult?.hazardWarningText || '',
      dynamicWalkRadius: lazyHellResult?.dynamicWalkRadius || 0,
    };
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize);

  function dispose() {
    heavenPlazaFill.dispose();
    window.removeEventListener('resize', handleResize);
    hideAll();
    disposeActiveLazyHell();
    lazyHellModule = null;
    lazyHellModulePromise = null;
    disposeActiveLazyHeaven();
    lazyHeavenModule = null;
    lazyHeavenModulePromise = null;
    for (const res of heavenClassicDisposables) {
      try {
        res.dispose();
      } catch {
        // Abaikan
      }
    }
    heavenClassicDisposables.length = 0;
    stepTrail.dispose();
    fortressPortalTex.dispose();
    fortressYantraTex.dispose();
    sigilPadTexFortress.dispose();
    hellPortalTex.dispose();
    hellYantraTex.dispose();
    hellSkyTex.dispose();
    lavaLakeTex.dispose();
    heavenPortalTex.dispose();
    whitePortalTex.dispose();
    heavenSkyTex.dispose();
    heavenVistaGuidePillars.forEach((item) => item.pillar.plaqueTex?.dispose());
    emberTex.dispose();
    moteTex.dispose();
    emberGeom.dispose();
    moteGeom.dispose();
  }

  return {
    scene,
    camera,
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setActiveArena,
    setHeavenSubView,
    ensureHeavenViewReady,
    ensureHellDimensionReady,
    applyShiftDisorientation,
    activateFloorSigilPad,
    triggerEyeFlare: voidHunter.triggerEyeFlare,
    hideAll,
    resetCameraShake,
    getActiveArena: () => activeArena,
    getActiveHeavenView: () => activeHeavenView,
    getActiveHellDimension: () => activeHellDimension,
    getHunterDistance: () => lastHunterDistance,
    setPlayerPionPosition,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    update,
    dispose,
  };
}
