/**
 * Mesin Scene 3D Prosedural Skala Penuh untuk 4 Dunia Kosmos & Dataran Terbang
 * Pulau ke-5: Kepulauan Nusa Tenggara (Fase v2.1).
 *
 * Prinsip Desain (selaras dengan `src/engine/facility-scenes.js`):
 * - 100% geometri dasar Three.js + CanvasTexture prosedural (0 file audio/3D eksternal, 0 Read DB baru).
 * - Memiliki `THREE.Scene` & `THREE.PerspectiveCamera` terisolasi penuh (langit kosmos/nebula,
 *   bintang statis, pencahayaan, tapMarker, playerPion, & `treasureProps`), tidak pernah tertimpa
 *   siklus waktu Siang/Sore/Malam.
 * - Berbagi 1 `WebGLRenderer` & patuh penuh Smart Eco Mode (0 beban saat tidak aktif, animasi ringan).
 * - Seluruh papan nama & penanda portal memakai `drawFittedSignText` (auto-wrap, auto-shrink, elipsis).
 * - Mendukung Mode Jalan 360° termasuk jalur keliling luar pagar 360°, Mode Atas, Wide FOV 84°,
 *   kolisi aman, `treasureAnchors` modular, 3 tab papan konsisten, & konektivitas portal tersebar lengkap:
 *   1. `ntt-roket`           — Wahana Roket & Pesawat Luar Angkasa
 *   2. `ntt-planet-alien`    — Planet Alien Bioluminesens
 *   3. `ntt-dataran-terbang` — Dataran Terbang Melayang (Avatar / Asgardian)
 *   4. `ntt-pangkalan-orbit` — Pangkalan Orbit Nusantara
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';
import { createTreasurePropManager } from './treasure-props.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import { createStaticStarField } from './time-cycle.js';
import { createElementHorizonPortals } from './element-horizon.js';
import { createIslandNavPortals } from './island-portals.js';
import { createCosmosWorldFill } from './ambient/scene-fill.js';

export const COSMOS_WORLD_IDS = Object.freeze([
  'ntt-roket',
  'ntt-planet-alien',
  'ntt-dataran-terbang',
  'ntt-pangkalan-orbit',
]);

function buildCosmosFenceColliders({ minX, maxX, minZ, maxZ, gateHalfWidth = 2.9 }) {
  const pad = 0.55;
  const gateOpenHalf = Math.max(2.0, gateHalfWidth - 0.35);
  return [
    // Pagar depan kiri & kanan (bukaan gerbang lega menuju jalur luar pagar 360° & portal ujung jalur)
    { minX: minX - pad, maxX: -gateOpenHalf, minZ: maxZ - pad, maxZ: maxZ + pad },
    { minX: gateOpenHalf, maxX: maxX + pad, minZ: maxZ - pad, maxZ: maxZ + pad },
    // Pagar sisi kiri, kanan, & belakang
    { minX: minX - pad, maxX: minX + pad, minZ: minZ - pad, maxZ: maxZ + pad },
    { minX: maxX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad },
    { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: minZ + pad },
  ];
}

const SHARED_FENCE_BOUNDS = Object.freeze({
  minX: -15.6,
  maxX: 15.6,
  minZ: -14.6,
  maxZ: 12.8,
  gateHalfWidth: 2.9,
});

const SHARED_WALK_BOUNDS = Object.freeze({
  minX: -19.8,
  maxX: 19.8,
  minZ: -19.0,
  maxZ: 22.8,
});

const SHARED_DRONE_BOUNDS = Object.freeze({
  minX: -30,
  maxX: 30,
  minZ: -28,
  maxZ: 34,
});

export const COSMOS_CONFIGS = Object.freeze({
  'ntt-roket': Object.freeze({
    id: 'ntt-roket',
    boardKey: 'ntt-roket',
    islandId: 'nusa-tenggara',
    islandShortName: 'Nusa Tenggara',
    islandName: 'Kepulauan Nusa Tenggara',
    landmarkId: 'ntt-roket',
    name: 'Wahana Roket & Antariksa',
    shortName: 'Wahana Roket',
    emoji: '🚀',
    subtitle: 'Kepulauan Nusa Tenggara • Landasan Peluncuran 360° • Papan Misi & Log Astronot',
    accentHex: '#fb923c',
    atmosphere: Object.freeze({
      skyTop: '#030712',
      skyMid: '#0f172a',
      skyHorizon: '#312e81',
      fogHex: '#171c3a',
      fogDensity: 0.0042,
      hemiSky: 0x93c5fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.92,
      ambientColor: 0xe2e8f0,
      ambientIntensity: 0.52,
      sunColor: 0xfed7aa,
      sunIntensity: 1.15,
      sunPos: [18, 24, 16],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: SHARED_WALK_BOUNDS,
      dronePosition: new THREE.Vector3(0, 24.5, 27.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: SHARED_DRONE_BOUNDS,
      colliders: Object.freeze([
        ...buildCosmosFenceColliders(SHARED_FENCE_BOUNDS),
        // Landasan & badan roket utama di tengah utara
        { minX: -3.2, maxX: 3.2, minZ: -9.0, maxZ: -2.8 },
        // Menara rangka baja peluncuran sisi kiri roket
        { minX: -7.6, maxX: -4.4, minZ: -8.2, maxZ: -4.2 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'roket-belakang-pad',
        position: [0, 0.05, -12.0],
        areaLabel: 'jalur belakang landasan peluncuran Wahana Roket',
        mountStyle: 'ground',
      },
      {
        id: 'roket-samping-menara',
        position: [-12.2, 0.05, -6.2],
        areaLabel: 'sisi kiri dek dekat menara rangka baja peluncuran',
        mountStyle: 'ground',
      },
      {
        id: 'roket-sudut-depan-kanan',
        position: [12.0, 0.05, 9.4],
        areaLabel: 'sudut kanan depan dek peluncuran dekat pagar pengaman',
        mountStyle: 'ground',
      },
      {
        id: 'roket-luar-pagar-kiri',
        position: [-18.0, 0.05, 4.2],
        areaLabel: 'jalur inspeksi luar pagar sisi kiri Wahana Roket',
        mountStyle: 'ground',
      },
      {
        id: 'roket-luar-pagar-belakang',
        position: [5.5, 0.05, -17.2],
        areaLabel: 'jalur inspeksi luar pagar belakang landasan Wahana Roket',
        mountStyle: 'ground',
      },
    ]),
  }),

  'ntt-planet-alien': Object.freeze({
    id: 'ntt-planet-alien',
    boardKey: 'ntt-planet-alien',
    islandId: 'nusa-tenggara',
    islandShortName: 'Nusa Tenggara',
    islandName: 'Kepulauan Nusa Tenggara',
    landmarkId: 'ntt-planet-alien',
    name: 'Planet Alien',
    shortName: 'Planet Alien',
    emoji: '👽',
    subtitle: 'Kepulauan Nusa Tenggara • Kawah Bioluminesens 360° • Monolit Riset Alien',
    accentHex: '#2dd4bf',
    atmosphere: Object.freeze({
      skyTop: '#0b0424',
      skyMid: '#2e1065',
      skyHorizon: '#0f766e',
      fogHex: '#1b1644',
      fogDensity: 0.0044,
      hemiSky: 0x5eead4,
      hemiGround: 0x3b0764,
      hemiIntensity: 0.94,
      ambientColor: 0xe9d5ff,
      ambientIntensity: 0.54,
      sunColor: 0xa5f3fc,
      sunIntensity: 1.05,
      sunPos: [-20, 22, 18],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: SHARED_WALK_BOUNDS,
      dronePosition: new THREE.Vector3(0, 24.0, 26.8),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: SHARED_DRONE_BOUNDS,
      colliders: Object.freeze([
        ...buildCosmosFenceColliders(SHARED_FENCE_BOUNDS),
        // Alas Monolit Riset Alien di pusat zona aman
        { minX: -2.4, maxX: 2.4, minZ: -8.0, maxZ: -3.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'alien-belakang-monolit',
        position: [0, 0.05, -11.8],
        areaLabel: 'dekat kawah kristal di belakang Monolit Riset Alien',
        mountStyle: 'ground',
      },
      {
        id: 'alien-hutan-jamur-kiri',
        position: [-12.0, 0.05, -4.8],
        areaLabel: 'di antara jamur bioluminesens sisi kiri Planet Alien',
        mountStyle: 'ground',
      },
      {
        id: 'alien-kristal-kanan',
        position: [12.0, 0.05, -4.8],
        areaLabel: 'dekat gugusan kristal ungu-toska sisi kanan Planet Alien',
        mountStyle: 'ground',
      },
      {
        id: 'alien-luar-pagar-kanan',
        position: [18.0, 0.05, 4.8],
        areaLabel: 'jalur eksplorasi luar pagar sisi kanan Planet Alien',
        mountStyle: 'ground',
      },
      {
        id: 'alien-luar-pagar-belakang',
        position: [-6.0, 0.05, -17.2],
        areaLabel: 'jalur eksplorasi luar pagar belakang Planet Alien',
        mountStyle: 'ground',
      },
    ]),
  }),

  'ntt-dataran-terbang': Object.freeze({
    id: 'ntt-dataran-terbang',
    boardKey: 'ntt-dataran-terbang',
    islandId: 'nusa-tenggara',
    islandShortName: 'Nusa Tenggara',
    islandName: 'Kepulauan Nusa Tenggara',
    landmarkId: 'ntt-dataran-terbang',
    name: 'Dataran Terbang Melayang',
    shortName: 'Dataran Terbang',
    emoji: '🏝️',
    subtitle: 'Kepulauan Nusa Tenggara • Teras Avatar / Asgardian 360° • Jembatan Energi',
    accentHex: '#facc15',
    atmosphere: Object.freeze({
      skyTop: '#0b1026',
      skyMid: '#312e81',
      skyHorizon: '#0284c7',
      fogHex: '#1e3a5f',
      fogDensity: 0.0036,
      hemiSky: 0xfef3c7,
      hemiGround: 0x1e3a8a,
      hemiIntensity: 1.0,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.56,
      sunColor: 0xfde68a,
      sunIntensity: 1.22,
      sunPos: [22, 26, 16],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: SHARED_WALK_BOUNDS,
      dronePosition: new THREE.Vector3(0, 24.5, 27.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: SHARED_DRONE_BOUNDS,
      colliders: Object.freeze([
        ...buildCosmosFenceColliders(SHARED_FENCE_BOUNDS),
        // Altar Puncak Asgardian di tengah utara dataran
        { minX: -2.6, maxX: 2.6, minZ: -7.8, maxZ: -3.2 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'dataran-belakang-altar',
        position: [0, 0.05, -11.8],
        areaLabel: 'teras belakang Altar Puncak Dataran Terbang',
        mountStyle: 'ground',
      },
      {
        id: 'dataran-kolonade-kiri',
        position: [-11.8, 0.05, -5.5],
        areaLabel: 'dekat pilar keemasan sisi kiri Dataran Terbang',
        mountStyle: 'ground',
      },
      {
        id: 'dataran-kolonade-kanan',
        position: [11.8, 0.05, -5.5],
        areaLabel: 'dekat pilar keemasan sisi kanan Dataran Terbang',
        mountStyle: 'ground',
      },
      {
        id: 'dataran-jembatan-energi-kiri',
        position: [-18.0, 0.05, 4.5],
        areaLabel: 'Jembatan Cincin Energi sisi kiri di luar pagar Dataran Terbang',
        mountStyle: 'ground',
      },
      {
        id: 'dataran-jembatan-energi-belakang',
        position: [5.0, 0.05, -17.2],
        areaLabel: 'Jembatan Cincin Energi belakang di luar pagar Dataran Terbang',
        mountStyle: 'ground',
      },
    ]),
  }),

  'ntt-pangkalan-orbit': Object.freeze({
    id: 'ntt-pangkalan-orbit',
    boardKey: 'ntt-pangkalan-orbit',
    islandId: 'nusa-tenggara',
    islandShortName: 'Nusa Tenggara',
    islandName: 'Kepulauan Nusa Tenggara',
    landmarkId: 'ntt-pangkalan-orbit',
    name: 'Pangkalan Orbit Nusantara',
    shortName: 'Pangkalan Orbit',
    emoji: '🛰️',
    subtitle: 'Kepulauan Nusa Tenggara • Stasiun Antariksa & Jalur EVA 360° • Panorama Bumi',
    accentHex: '#38bdf8',
    atmosphere: Object.freeze({
      skyTop: '#020617',
      skyMid: '#071029',
      skyHorizon: '#0f172a',
      fogHex: '#060c1f',
      fogDensity: 0.0034,
      hemiSky: 0xbae6fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.94,
      ambientColor: 0xe0f2fe,
      ambientIntensity: 0.54,
      sunColor: 0xf8fafc,
      sunIntensity: 1.18,
      sunPos: [20, 26, 18],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: SHARED_WALK_BOUNDS,
      dronePosition: new THREE.Vector3(0, 24.5, 27.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: SHARED_DRONE_BOUNDS,
      colliders: Object.freeze([
        ...buildCosmosFenceColliders(SHARED_FENCE_BOUNDS),
        // Kubah Komando utama stasiun di tengah utara
        { minX: -4.2, maxX: 4.2, minZ: -10.0, maxZ: -2.6 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'orbit-belakang-kubah',
        position: [0, 0.05, -12.2],
        areaLabel: 'dek observasi belakang Kubah Komando menghadap Bumi',
        mountStyle: 'ground',
      },
      {
        id: 'orbit-sayap-surya-kiri',
        position: [-12.0, 0.05, -5.0],
        areaLabel: 'dek penghubung sayap panel surya kiri Pangkalan Orbit',
        mountStyle: 'ground',
      },
      {
        id: 'orbit-sayap-surya-kanan',
        position: [12.0, 0.05, -5.0],
        areaLabel: 'dek penghubung sayap panel surya kanan Pangkalan Orbit',
        mountStyle: 'ground',
      },
      {
        id: 'orbit-eva-kiri',
        position: [-18.0, 0.05, 4.5],
        areaLabel: 'Jalur EVA luar pagar sisi kiri Pangkalan Orbit',
        mountStyle: 'ground',
      },
      {
        id: 'orbit-eva-belakang',
        position: [-5.5, 0.05, -17.2],
        areaLabel: 'Jalur EVA luar pagar belakang Pangkalan Orbit',
        mountStyle: 'ground',
      },
    ]),
  }),
});

export const COSMOS_LIST = Object.freeze(Object.values(COSMOS_CONFIGS));

export function isValidCosmosId(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(COSMOS_CONFIGS, clean);
}

export function getCosmosConfig(cosmosId) {
  const clean = String(cosmosId || '').trim().toLowerCase();
  return COSMOS_CONFIGS[clean] || null;
}

/* ============================================================================
 * Utilitas Tekstur, Label, & Properti Prosedural Bersama
 * ============================================================================ */

function createCosmosSkyDomeTexture(topHex, midHex, horizonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(0.62, horizonHex);
  grad.addColorStop(1.0, topHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSignBoardTexture({
  title,
  subtitle = '',
  bgHex = '#0f172a',
  borderHex = '#38bdf8',
  titleColor = '#f8fafc',
  subtitleColor = '#cbd5e1',
  width = 768,
  height = 224,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  if (subtitle) {
    drawFittedSignText(ctx, title, {
      x: width / 2,
      y: height * 0.4,
      maxWidth: width * 0.84,
      maxHeight: height * 0.46,
      baseFontSize: Math.round(height * 0.24),
      minFontSize: 22,
      maxLines: 2,
      fontWeight: '800',
      color: titleColor,
    });
    drawFittedSignText(ctx, subtitle, {
      x: width / 2,
      y: height * 0.77,
      maxWidth: width * 0.84,
      maxHeight: height * 0.24,
      baseFontSize: Math.round(height * 0.13),
      minFontSize: 16,
      maxLines: 1,
      fontWeight: '600',
      color: subtitleColor,
    });
  } else {
    drawFittedSignText(ctx, title, {
      x: width / 2,
      y: height * 0.5,
      maxWidth: width * 0.84,
      maxHeight: height * 0.72,
      baseFontSize: Math.round(height * 0.28),
      minFontSize: 22,
      maxLines: 2,
      fontWeight: '800',
      color: titleColor,
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloatingPillTexture(text, accentColor = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const x = 14;
  const y = 16;
  const w = canvas.width - 28;
  const h = canvas.height - 32;
  const r = 32;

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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: w - 48,
    maxHeight: h - 22,
    baseFontSize: 32,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    color: '#f8fafc',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloatingPillSprite(text, accentColor = '#38bdf8', scaleX = 3.5, scaleY = 0.7) {
  const mat = new THREE.SpriteMaterial({
    map: createFloatingPillTexture(text, accentColor),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function registerCosmosInteractive(group, meta) {
  group.userData = {
    interactiveId: meta.id,
    interactiveType: meta.type,
    label: meta.label,
    highlightColor: meta.highlightColor ?? 0x38bdf8,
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
    } else if (child.isSprite) {
      child.userData.interactiveGroup = group;
    }
  });

  return group;
}

/**
 * Membangun pagar keliling tematik kosmos 360° dengan bukaan gerbang di depan (`z = maxZ`).
 */
function buildCosmosPerimeterFence({
  minX = SHARED_FENCE_BOUNDS.minX,
  maxX = SHARED_FENCE_BOUNDS.maxX,
  minZ = SHARED_FENCE_BOUNDS.minZ,
  maxZ = SHARED_FENCE_BOUNDS.maxZ,
  gateHalfWidth = SHARED_FENCE_BOUNDS.gateHalfWidth,
  postHex = 0x475569,
  railHex = 0x38bdf8,
  emissiveHex = 0x0ea5e9,
  baseHex = 0x1e293b,
  height = 1.45,
}) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.72 });
  const postMat = new THREE.MeshStandardMaterial({ color: postHex, roughness: 0.55, metalness: 0.35 });
  const glowRailMat = new THREE.MeshStandardMaterial({
    color: railHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  function addSegment(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const angle = Math.atan2(dx, dz);

    const seg = new THREE.Group();
    seg.position.set(midX, 0, midZ);
    seg.rotation.y = angle;

    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, len), baseMat);
    curb.position.y = 0.18;
    seg.add(curb);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, len), glowRailMat);
    topRail.position.y = height;
    seg.add(topRail);

    const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, len), postMat);
    midRail.position.y = height * 0.58;
    seg.add(midRail);

    const postCount = Math.max(2, Math.round(len / 3.2));
    for (let i = 0; i <= postCount; i += 1) {
      const pz = -len / 2 + (i / postCount) * len;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, height + 0.12, 0.24), postMat);
      post.position.set(0, (height + 0.12) / 2, pz);
      seg.add(post);

      const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowRailMat);
      cap.position.set(0, height + 0.22, pz);
      seg.add(cap);
    }

    group.add(seg);
  }

  addSegment(minX, minZ, maxX, minZ);
  addSegment(minX, minZ, minX, maxZ);
  addSegment(maxX, minZ, maxX, maxZ);
  addSegment(minX, maxZ, -gateHalfWidth, maxZ);
  addSegment(gateHalfWidth, maxZ, maxX, maxZ);

  return group;
}

/**
 * Membangun jalur keliling luar pagar 360° (walkable) + jalan keluar lurus menuju `jalan-portal`.
 */
function buildCosmosOuterRingPath({
  walkableObjects,
  deckHex = 0x1e293b,
  trimHex = 0x38bdf8,
  emissiveHex = 0x0ea5e9,
  opacity = 1.0,
  isRainbowBridge = false,
}) {
  const group = new THREE.Group();
  const isTransparent = opacity < 0.99;
  const deckMat = new THREE.MeshStandardMaterial({
    color: deckHex,
    emissive: isRainbowBridge ? emissiveHex : 0x000000,
    emissiveIntensity: isRainbowBridge ? 0.36 : 0,
    roughness: isRainbowBridge ? 0.25 : 0.72,
    transparent: isTransparent,
    opacity,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });

  // 4 Sisi cincin luar pagar (x = ±18.0, z = -17.2 & z = 15.4) + koridor keluar menuju jalan-portal (z = 12.8..26.0)
  const segments = [
    // Depan luar pagar (z = 15.4)
    { x: 0, z: 15.4, w: 39.2, d: 3.4 },
    // Belakang luar pagar (z = -17.2)
    { x: 0, z: -17.2, w: 39.2, d: 3.4 },
    // Sisi kiri luar pagar (x = -18.0)
    { x: -18.0, z: -0.9, w: 3.4, d: 30.0 },
    // Sisi kanan luar pagar (x = 18.0)
    { x: 18.0, z: -0.9, w: 3.4, d: 30.0 },
    // Jalur penghubung keluar dari gerbang depan lurus ke tengah Portal Ujung Jalur Kosmos
    { x: 0, z: 19.6, w: 5.4, d: 13.4 },
  ];

  segments.forEach((seg) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.16, seg.d), deckMat);
    slab.position.set(seg.x, -0.02, seg.z);
    slab.userData.walkable = true;
    group.add(slab);
    walkableObjects.push(slab);
  });

  // Strip cahaya tepian luar agar batas jalur keliling 360° selalu jelas
  const trims = [
    [0, 17.15, 39.4, 0.14],
    [0, -18.95, 39.4, 0.14],
    [-19.75, -0.9, 0.14, 36.2],
    [19.75, -0.9, 0.14, 36.2],
    [-2.75, 20.8, 0.14, 10.6],
    [2.75, 20.8, 0.14, 10.6],
  ];
  trims.forEach(([tx, tz, tw, td]) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.1, td), trimMat);
    strip.position.set(tx, 0.06, tz);
    group.add(strip);
  });

  if (isRainbowBridge) {
    // Strip pelangi halus ala Bifrost Asgardian pada jalur keliling & jembatan keluar
    const rainbowColors = [0xef4444, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7];
    rainbowColors.forEach((hex, idx) => {
      const offset = (idx - 2) * 0.72;
      const bandMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.78,
        roughness: 0.2,
      });
      const bandOut = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 13.0), bandMat);
      bandOut.position.set(offset, 0.08, 19.6);
      group.add(bandOut);
    });
  }

  return group;
}

/**
 * Gerbang Kembali ke Kepulauan Nusa Tenggara di bukaan pagar depan (`z = 12.8`).
 */
function buildNttExitGate({
  accentHex = '#e879f9',
  accentInt = 0xe879f9,
  worldTitle,
  disposables,
  floatingSprites,
}) {
  const group = new THREE.Group();
  group.position.set(0, 0, SHARED_FENCE_BOUNDS.maxZ);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentInt,
    emissive: accentInt,
    emissiveIntensity: 0.78,
    roughness: 0.25,
  });

  [-2.95, 2.95].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.84), pillarMat.clone());
    base.position.set(px, 0.22, 0);
    group.add(base);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.85, 0.56), pillarMat.clone());
    col.position.set(px, 2.12, 0);
    group.add(col);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat.clone());
    beacon.position.set(px, 4.3, 0);
    group.add(beacon);
  });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.42, 0.68), pillarMat.clone());
  beam.position.set(0, 4.18, 0);
  group.add(beam);

  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 0.74), glowMat);
  glowStrip.position.set(0, 4.46, 0);
  group.add(glowStrip);

  const signTex = createSignBoardTexture({
    title: '↩️ KEPULAUAN NUSA TENGGARA',
    subtitle: `${worldTitle} • Klik untuk Kembali ke Peta 4 Pulau`,
    bgHex: '#0f172a',
    borderHex: accentHex,
    width: 768,
    height: 192,
  });
  disposables.push(signTex);

  const signBack = new THREE.Mesh(
    new THREE.BoxGeometry(5.3, 1.38, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  signBack.position.set(0, 5.15, 0);
  group.add(signBack);

  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.38,
    emissive: accentInt,
    emissiveIntensity: 0.14,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 1.2), signMat);
  signFront.position.set(0, 5.15, 0.14);
  group.add(signFront);

  const signRear = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 1.2), signMat.clone());
  signRear.position.set(0, 5.15, -0.14);
  signRear.rotation.y = Math.PI;
  group.add(signRear);

  const pill = createFloatingPillSprite('↩️ Kepulauan Nusa Tenggara', accentHex, 4.5, 0.84);
  pill.position.set(0, 6.45, 0);
  pill.userData = { baseY: 6.45, phase: 0.7 };
  tagClarityLabel(pill, { isPortal: true, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  group.add(pill);
  floatingSprites.push(pill);
  disposables.push(pill.material.map);

  return registerCosmosInteractive(group, {
    id: 'cosmos-exit-ntt',
    type: 'facility-exit',
    targetIslandId: 'nusa-tenggara',
    label: '↩️ Kembali ke Peta 3D Kepulauan Nusa Tenggara',
    highlightColor: accentInt,
  });
}

/**
 * Membangun Portal Lintas Gugusan / Transit Kosmos di sisi samping/belakang luar pagar.
 */
function buildCosmosTransitPortal({
  id,
  x,
  z,
  rotationY = 0,
  title,
  subtitle,
  pillLabel,
  transitTarget,
  accentHex = '#38bdf8',
  accentInt = 0x38bdf8,
  disposables,
  floatingSprites,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.75, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  base.position.y = 0.17;
  group.add(base);

  const archRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.15, 8, 22, Math.PI),
    new THREE.MeshStandardMaterial({
      color: accentInt,
      emissive: accentInt,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  archRing.position.set(0, 1.45, 0);
  group.add(archRing);

  const portalCurtain = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 18),
    new THREE.MeshStandardMaterial({
      color: accentInt,
      emissive: accentInt,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  portalCurtain.position.set(0, 1.65, 0);
  group.add(portalCurtain);

  const signTex = createSignBoardTexture({
    title,
    subtitle,
    bgHex: '#0f172a',
    borderHex: accentHex,
    width: 640,
    height: 176,
  });
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.35,
    emissive: accentInt,
    emissiveIntensity: 0.14,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.88), signMat);
  signFront.position.set(0, 3.55, 0.08);
  group.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.88), signMat.clone());
  signBack.position.set(0, 3.55, -0.08);
  signBack.rotation.y = Math.PI;
  group.add(signBack);

  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: accentInt,
      emissiveIntensity: 0.9,
    })
  );
  beacon.position.set(0, 4.35, 0);
  group.add(beacon);

  const pill = createFloatingPillSprite(pillLabel, accentHex, 3.9, 0.76);
  pill.position.set(0, 5.1, 0);
  pill.userData = { baseY: 5.1, phase: (x + z) * 0.12 };
  tagClarityLabel(pill, { isPortal: true, nearMinOpacity: 0.16, farMinOpacity: 0.2 });
  group.add(pill);
  floatingSprites.push(pill);
  disposables.push(pill.material.map);

  const registered = registerCosmosInteractive(group, {
    id,
    type: 'cosmos-transit',
    transitTarget,
    label: pillLabel,
    highlightColor: accentInt,
  });
  registered.userData.beaconMesh = beacon;
  return registered;
}

/**
 * Membangun stasiun konsol/papan interaktif (Papan Utama 3 Tab / Loker Pin / Papan Jejak).
 */
function buildCosmosBoardStation({
  id,
  type,
  boardKey,
  x,
  z,
  rotationY = 0,
  title,
  subtitle,
  pillLabel,
  accentHex,
  accentInt,
  style = 'console', // 'console' | 'locker' | 'tablet' | 'monolith-desk' | 'pillar'
  disposables,
  floatingSprites,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: style === 'pillar' ? 0xf59e0b : 0x1e293b,
    roughness: 0.45,
    metalness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentInt,
    emissive: accentInt,
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });

  if (style === 'locker') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.35, 0.85), bodyMat);
    base.position.y = 1.18;
    group.add(base);
    [-0.76, 0, 0.76].forEach((lx) => {
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 1.95, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
      );
      door.position.set(lx, 1.2, 0.44);
      group.add(door);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.08), glowMat);
      handle.position.set(lx + 0.2, 1.2, 0.5);
      group.add(handle);
    });
  } else if (style === 'pillar') {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.05, 0.48, 8), bodyMat);
    pedestal.position.y = 0.24;
    group.add(pedestal);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 2.25, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
    );
    col.position.y = 1.56;
    group.add(col);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat);
    orb.position.y = 3.0;
    group.add(orb);
  } else {
    // 'console' | 'tablet' | 'monolith-desk'
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.15, 0.95), bodyMat);
    base.position.y = 0.58;
    group.add(base);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.1, 1.02), glowMat);
    trim.position.y = 1.16;
    group.add(trim);
  }

  const signTex = createSignBoardTexture({
    title,
    subtitle,
    bgHex: '#0f172a',
    borderHex: accentHex,
    width: 768,
    height: 224,
  });
  disposables.push(signTex);
  const screenMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.32,
    emissive: accentInt,
    emissiveIntensity: 0.16,
  });

  const screenY = style === 'locker' ? 2.95 : style === 'pillar' ? 3.55 : 2.25;
  const screenBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.35, 1.05, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
  );
  screenBack.position.set(0, screenY, 0);
  group.add(screenBack);

  const screenFront = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 0.92), screenMat);
  screenFront.position.set(0, screenY, 0.1);
  group.add(screenFront);

  const screenBackFace = new THREE.Mesh(new THREE.PlaneGeometry(3.16, 0.92), screenMat.clone());
  screenBackFace.position.set(0, screenY, -0.1);
  screenBackFace.rotation.y = Math.PI;
  group.add(screenBackFace);

  const pill = createFloatingPillSprite(pillLabel, accentHex, 3.6, 0.72);
  pill.position.set(0, screenY + 1.12, 0);
  pill.userData = { baseY: screenY + 1.12, phase: (x - z) * 0.15 };
  tagClarityLabel(pill, { isPortal: false, nearMinOpacity: 0.14, farMinOpacity: 0.16 });
  group.add(pill);
  floatingSprites.push(pill);
  disposables.push(pill.material.map);

  return registerCosmosInteractive(group, {
    id,
    type,
    boardKey,
    label: pillLabel,
    highlightColor: accentInt,
  });
}

/**
 * 3 Portal Navigasi Kosmos Bersama (Bulan, Planet, & Portal Ujung Jalur Kosmos `jalan-portal` tepat di tengah jalur keluar).
 */
function buildCosmosNavigationPortals(interactiveObjects) {
  const container = new THREE.Group();
  container.name = 'cosmos-navigation-portals';
  const disposables = [];

  // 1. Portal Bulan (`bulan-portal`) di langit kiri atas (kedalaman seragam r ~86.5m bebas tumpang tindih)
  const bulanGroup = new THREE.Group();
  bulanGroup.position.set(-48, 43, -72);
  bulanGroup.scale.setScalar(1.75);

  const moonSphere = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.2, 2),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde68a,
      emissiveIntensity: 0.72,
      roughness: 0.45,
      fog: false,
    })
  );
  bulanGroup.add(moonSphere);

  const bulanHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  bulanGroup.add(bulanHitbox);

  const bulanLabel = createFloatingPillSprite('🌙 Portal Bulan', '#fde68a', 9.4, 1.95);
  bulanLabel.position.set(0, -4.8, 0);
  bulanGroup.add(bulanLabel);
  disposables.push(bulanLabel.material.map);

  const bulanPortal = registerCosmosInteractive(bulanGroup, {
    id: 'bulan-portal',
    type: 'langit',
    label: '🌙 Portal Bulan (Jelajah & Juara Siklus)',
    highlightColor: 0xfbbf24,
  });
  container.add(bulanPortal);
  interactiveObjects.push(bulanPortal);

  // 2. Portal Planet Bercincin (`planet-portal`) di langit kanan atas (kedalaman seragam r ~89m)
  const planetGroup = new THREE.Group();
  planetGroup.position.set(50, 44, -74);
  planetGroup.scale.setScalar(1.75);

  const planetHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  planetGroup.add(planetHitbox);

  const planetPivot = new THREE.Group();
  const planetBody = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.5, 2),
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.58,
      roughness: 0.38,
      fog: false,
    })
  );
  planetPivot.add(planetBody);

  const planetRing = new THREE.Mesh(
    new THREE.RingGeometry(3.4, 5.15, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.48,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      fog: false,
    })
  );
  planetRing.rotation.x = 1.22;
  planetRing.rotation.y = -0.22;
  planetPivot.add(planetRing);
  planetGroup.add(planetPivot);

  const planetLabel = createFloatingPillSprite('🪐 Portal Planet', '#c4b5fd', 9.4, 1.95);
  planetLabel.position.set(0, -4.8, 0);
  planetGroup.add(planetLabel);
  disposables.push(planetLabel.material.map);

  const planetPortal = registerCosmosInteractive(planetGroup, {
    id: 'planet-portal',
    type: 'langit',
    label: '🪐 Portal Planet (Jelajah & Rumah Acak)',
    highlightColor: 0xa855f7,
  });
  container.add(planetPortal);
  interactiveObjects.push(planetPortal);

  // 3. Portal Ujung Jalur Kosmos (`jalan-portal`) tepat berada di tengah jalur keluar depan (`x = 0, z = 25.5`)
  const jalanGroup = new THREE.Group();
  jalanGroup.position.set(0, 0, 25.5);
  jalanGroup.rotation.y = Math.PI;

  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, fog: false });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.82,
    roughness: 0.2,
    fog: false,
  });

  [-2.85, 2.85].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.15, 0.55), postMat.clone());
    pillar.position.set(px, 2.08, 0);
    jalanGroup.add(pillar);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat.clone());
    orb.position.set(px, 4.48, 0);
    jalanGroup.add(orb);
  });

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 0.65), postMat.clone());
  topBeam.position.set(0, 4.2, 0);
  jalanGroup.add(topBeam);

  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.14, 0.72), glowMat);
  glowStrip.position.set(0, 4.48, 0);
  jalanGroup.add(glowStrip);

  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.9), curtainMat);
  curtain.position.set(0, 2.0, 0);
  jalanGroup.add(curtain);

  const jalanSignTex = createSignBoardTexture({
    title: '🌌 PORTAL UJUNG JALUR KOSMOS',
    subtitle: 'Jelajah Publik • Juara Siklus • Peta Nusantara',
    bgHex: '#064e3b',
    borderHex: '#34d399',
    width: 768,
    height: 192,
  });
  disposables.push(jalanSignTex);
  const jalanSignMat = new THREE.MeshStandardMaterial({
    map: jalanSignTex,
    roughness: 0.35,
    emissive: 0x10b981,
    emissiveIntensity: 0.18,
    fog: false,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.2), jalanSignMat);
  signFront.position.set(0, 5.2, 0.14);
  jalanGroup.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.2), jalanSignMat.clone());
  signBack.position.set(0, 5.2, -0.14);
  signBack.rotation.y = Math.PI;
  jalanGroup.add(signBack);

  const jalanBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glowMat.clone());
  jalanBeacon.position.set(0, 6.35, 0);
  jalanGroup.add(jalanBeacon);

  const jalanLabel = createFloatingPillSprite('🌌 Portal Ujung Jalur Kosmos', '#34d399', 7.4, 1.5);
  jalanLabel.position.set(0, 7.5, 0);
  jalanGroup.add(jalanLabel);
  disposables.push(jalanLabel.material.map);

  const jalanPortal = registerCosmosInteractive(jalanGroup, {
    id: 'jalan-portal',
    type: 'horizon',
    label: '🌌 Portal Ujung Jalur Kosmos (Jelajah & Peta)',
    highlightColor: 0x34d399,
  });
  container.add(jalanPortal);
  interactiveObjects.push(jalanPortal);

  return {
    container,
    update(elapsedTime) {
      moonSphere.rotation.y = elapsedTime * 0.14;
      planetPivot.rotation.y = elapsedTime * 0.22;
      jalanBeacon.rotation.y = elapsedTime * 1.5;
      jalanBeacon.position.y = 6.35 + Math.sin(elapsedTime * 2.2) * 0.12;
      curtainMat.opacity = 0.2 + Math.sin(elapsedTime * 2.0) * 0.05;
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 1. WAHANA ROKET & PESAWAT LUAR ANGKASA (`ntt-roket`)
 * ============================================================================ */

function buildRocketCosmosWorld(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'cosmos-world-ntt-roket';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Hamparan landasan kosmos luas di bawah (walkable)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(130, 32),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.14;
  group.add(outerGround);

  // Dek peluncuran utama di dalam pagar (walkable)
  const innerDeck = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.12, 27.6),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
  );
  innerDeck.position.set(0, -0.06, -0.9);
  innerDeck.userData.walkable = true;
  group.add(innerDeck);
  walkableObjects.push(innerDeck);

  // Jalur inspeksi keliling luar pagar 360° + koridor keluar menuju jalan-portal
  group.add(
    buildCosmosOuterRingPath({
      walkableObjects,
      deckHex: 0x1e293b,
      trimHex: 0xfb923c,
      emissiveHex: 0xea580c,
    })
  );

  // Pagar pengaman dek peluncuran 360° dengan bukaan gerbang depan
  group.add(
    buildCosmosPerimeterFence({
      postHex: 0x64748b,
      railHex: 0xfb923c,
      emissiveHex: 0xea580c,
      baseHex: 0x1e293b,
    })
  );

  // Lingkaran blast-pad beraksen oranye-kuning di sekitar landasan roket
  const padBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 5.2, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  padBase.position.set(0, 0.17, -5.8);
  group.add(padBase);

  const hazardRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.75, 0.14, 6, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 0.7,
    })
  );
  hazardRing.rotation.x = Math.PI / 2;
  hazardRing.position.set(0, 0.36, -5.8);
  group.add(hazardRing);

  // WAHANA ROKET / PESAWAT ANTARIKSA LOW-POLY SKALA BESAR (~18m tinggi)
  const rocketGroup = new THREE.Group();
  rocketGroup.position.set(0, 0.34, -5.8);

  const coreWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.4,
  });

  // Bagian pendorong utama
  const mainStage = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 10.5, 14), coreWhiteMat);
  mainStage.position.y = 6.2;
  rocketGroup.add(mainStage);

  const upperRing = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 1.4, 14), orangeMat);
  upperRing.position.y = 9.4;
  rocketGroup.add(upperRing);

  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.46, 4.4, 14), orangeMat);
  noseCone.position.y = 13.65;
  rocketGroup.add(noseCone);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.9, 6), coreWhiteMat);
  spire.position.y = 16.5;
  rocketGroup.add(spire);

  // Jendela kokpit wahana antariksa
  const cockpitGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    })
  );
  cockpitGlass.position.set(0, 10.7, 1.25);
  cockpitGlass.scale.set(1.15, 0.85, 0.45);
  rocketGroup.add(cockpitGlass);

  // 2 Solid Rocket Booster samping + sirip penstabil
  [-2.35, 2.35].forEach((bx) => {
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 7.6, 10), coreWhiteMat);
    booster.position.set(bx, 4.5, 0);
    rocketGroup.add(booster);

    const bCone = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.65, 10), orangeMat);
    bCone.position.set(bx, 9.1, 0);
    rocketGroup.add(bCone);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 0.45), darkMetalMat);
    strut.position.set(bx * 0.65, 6.2, 0);
    rocketGroup.add(strut);
  });

  // 4 Sirip bawah
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 1.7), orangeMat);
    fin.position.set(Math.sin(ang) * 1.95, 2.1, Math.cos(ang) * 1.95);
    fin.rotation.y = ang;
    rocketGroup.add(fin);
  });

  // Cahaya pemanas mesin (pre-launch ignition glow)
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 2.2, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.88,
    })
  );
  flameMesh.rotation.x = Math.PI;
  flameMesh.position.y = 0.85;
  rocketGroup.add(flameMesh);
  group.add(rocketGroup);

  // PINTU PALKA MASUK (*BOARDING HATCH*) & TANGGA PENDEK BERPENDAR HALUS -> KABIN KOKPIT APOLLO (Fase v2.7.1)
  // Dipasang pada sisi kanan-depan badan roket (45°, bebas dari ke-4 sirip & menara rangka baja)
  const boardingGroup = new THREE.Group();
  boardingGroup.position.set(1.24, 0, -4.56);
  boardingGroup.rotation.y = Math.PI / 4;

  const hatchSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.48,
  });
  const hatchGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });
  const stepGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfb923c,
    emissiveIntensity: 0.82,
    roughness: 0.25,
  });

  // Lorong palka masuk menempel pada badan wahana roket
  const vestibule = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.25, 0.92), hatchSteelMat);
  vestibule.position.set(0, 2.38, 0.28);
  boardingGroup.add(vestibule);

  // Bingkai palka oval/bulat berpendar halus
  const hatchRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 8, 22), hatchGlowMat);
  hatchRing.position.set(0, 2.32, 0.78);
  boardingGroup.add(hatchRing);

  const hatchLeaf = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.46, metalness: 0.4 })
  );
  hatchLeaf.rotation.x = Math.PI / 2;
  hatchLeaf.position.set(0, 2.32, 0.74);
  boardingGroup.add(hatchLeaf);

  // Jendela bulat kecil & roda pengunci palka Apollo
  const hatchGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 16),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.92,
      roughness: 0.15,
    })
  );
  hatchGlass.position.set(0, 2.48, 0.82);
  boardingGroup.add(hatchGlass);

  const hatchHandle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.08), stepGlowMat);
  hatchHandle.position.set(0, 2.02, 0.84);
  boardingGroup.add(hatchHandle);

  // Balkon pijakan atas palka + tangga pendek 4 anak tangga berpendar turun ke dek landasan
  const upperLanding = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 0.92), hatchSteelMat);
  upperLanding.position.set(0, 1.32, 1.08);
  boardingGroup.add(upperLanding);

  for (let s = 0; s < 4; s += 1) {
    const stepY = 1.06 - s * 0.28;
    const stepZ = 1.56 + s * 0.44;
    const tread = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.42), hatchSteelMat);
    tread.position.set(0, stepY, stepZ);
    boardingGroup.add(tread);

    // Strip cahaya halus di tepi tiap anak tangga
    const treadGlow = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.055), stepGlowMat);
    treadGlow.position.set(0, stepY + 0.06, stepZ + 0.19);
    boardingGroup.add(treadGlow);
  }

  // Pegangan tangga kiri & kanan berpendar halus
  [-0.82, 0.82].forEach((hx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.25), hatchGlowMat);
    rail.position.set(hx, 1.32, 2.05);
    rail.rotation.x = 0.56;
    boardingGroup.add(rail);

    const postBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.92, 6), hatchSteelMat);
    postBottom.position.set(hx, 0.46, 3.05);
    boardingGroup.add(postBottom);
  });

  // Papan kecil di atas palka masuk
  const boardingSignTex = createSignBoardTexture({
    title: '🚀 PALKA KOKPIT APOLLO',
    subtitle: 'Klik untuk Masuk ke Dalam Kabin',
    bgHex: '#0f172a',
    borderHex: '#38bdf8',
    width: 640,
    height: 176,
  });
  disposables.push(boardingSignTex);
  const boardingSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 0.66),
    new THREE.MeshStandardMaterial({
      map: boardingSignTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.32,
    })
  );
  boardingSign.position.set(0, 3.76, 0.82);
  boardingGroup.add(boardingSign);

  const boardingPill = createFloatingPillSprite('🚀 Masuk Kabin Kokpit Apollo', '#38bdf8', 4.3, 0.84);
  boardingPill.position.set(0, 4.65, 1.2);
  boardingPill.userData = { baseY: 4.65, phase: 1.1 };
  tagClarityLabel(boardingPill, { isPortal: true, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  boardingGroup.add(boardingPill);
  floatingSprites.push(boardingPill);
  disposables.push(boardingPill.material.map);

  // Hitbox luas ramah sentuh HP menutupi tangga & pintu palka
  const boardingHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 3.85, 3.35),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  boardingHit.position.set(0, 1.95, 1.75);
  boardingGroup.add(boardingHit);

  const boardingInteractive = registerCosmosInteractive(boardingGroup, {
    id: 'cosmos-ntt-roket-boarding',
    type: 'cosmos-rocket-boarding',
    cosmosId: 'ntt-roket',
    label: '🚀 Masuk Kabin Kokpit Wahana Apollo',
    highlightColor: 0x38bdf8,
  });
  group.add(boardingInteractive);
  interactiveObjects.push(boardingInteractive);

  // MENARA RANGKA BAJA PELUNCURAN di sisi kiri roket
  const gantry = new THREE.Group();
  gantry.position.set(-6.0, 0, -6.2);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.45 });
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });

  [
    [-1.1, -1.1],
    [1.1, -1.1],
    [-1.1, 1.1],
    [1.1, 1.1],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 15.5, 0.32), steelMat);
    col.position.set(cx, 7.75, cz);
    gantry.add(col);
  });

  for (let level = 2.5; level <= 14.5; level += 3.0) {
    const deckLevel = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.24, 2.55), redSteelMat);
    deckLevel.position.y = level;
    gantry.add(deckLevel);
  }

  // Lengan akses awak menuju badan roket
  const accessArm = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 0.88), steelMat);
  accessArm.position.set(2.9, 10.6, 0.3);
  gantry.add(accessArm);

  const gantryBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 0.95,
    })
  );
  gantryBeacon.position.set(0, 16.0, 0);
  gantry.add(gantryBeacon);
  group.add(gantry);

  // Lampu sorot landasan sudut halaman
  [
    [-12.2, 9.8],
    [12.2, 9.8],
    [-12.2, -11.4],
    [12.2, -11.4],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5.2, 6), steelMat);
    pole.position.set(lx, 2.6, lz);
    group.add(pole);
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.36, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfb923c,
        emissiveIntensity: 0.85,
      })
    );
    lamp.position.set(lx, 5.3, lz);
    group.add(lamp);
  });

  // 3 OBJEK INTERAKTIF KONSISTEN (Papan Misi 3 Tab, Loker Log Astronot, Papan Jejak Kru)
  const missionBoard = buildCosmosBoardStation({
    id: 'cosmos-board-ntt-roket',
    type: 'facility-board',
    boardKey: 'ntt-roket',
    x: 0,
    z: 1.6,
    title: '🚀 PAPAN MISI & KOKPIT WAHANA',
    subtitle: 'Tautan Antariksa • Pin Saya • Jejak Kru',
    pillLabel: '🚀 Papan Misi Wahana (3 Tab)',
    accentHex: '#fb923c',
    accentInt: 0xf97316,
    style: 'console',
    disposables,
    floatingSprites,
  });
  group.add(missionBoard);
  interactiveObjects.push(missionBoard);

  const pinLocker = buildCosmosBoardStation({
    id: 'cosmos-pin-ntt-roket',
    type: 'facility-pin',
    boardKey: 'ntt-roket',
    x: -9.6,
    z: 4.8,
    rotationY: 0.42,
    title: '📌 LOKER LOG ASTRONOT',
    subtitle: 'Simpan Pin Memori Pribadi Anda',
    pillLabel: '📌 Loker Log Astronot (Pin Saya)',
    accentHex: '#38bdf8',
    accentInt: 0x0ea5e9,
    style: 'locker',
    disposables,
    floatingSprites,
  });
  group.add(pinLocker);
  interactiveObjects.push(pinLocker);

  const crewFootprints = buildCosmosBoardStation({
    id: 'cosmos-fp-ntt-roket',
    type: 'facility-footprints',
    boardKey: 'ntt-roket',
    x: 9.6,
    z: 4.8,
    rotationY: -0.42,
    title: '👣 PAPAN JEJAK KRU',
    subtitle: 'Tinggalkan Catatan Kunjungan Publik',
    pillLabel: '👣 Papan Jejak Kru',
    accentHex: '#34d399',
    accentInt: 0x10b981,
    style: 'tablet',
    disposables,
    floatingSprites,
  });
  group.add(crewFootprints);
  interactiveObjects.push(crewFootprints);

  // GERBANG KEMBALI KE KEPULAUAN NUSA TENGGARA
  const exitGate = buildNttExitGate({
    accentHex: '#fb923c',
    accentInt: 0xf97316,
    worldTitle: 'Wahana Roket & Antariksa',
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // PORTAL LINTAS GUGUSAN / TRANSIT KOSMOS TERSEBAR DI LUAR PAGAR (Samping & Belakang)
  const transitOrbit = buildCosmosTransitPortal({
    id: 'cosmos-transit-roket-orbit',
    x: 18.0,
    z: -3.5,
    rotationY: -Math.PI / 2,
    title: '🛰️ TRANSIT PANGKALAN ORBIT',
    subtitle: 'Menuju Stasiun Antariksa Kepulauan NTT',
    pillLabel: '🛰️ Ke Pangkalan Orbit',
    transitTarget: 'ntt-pangkalan-orbit',
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    disposables,
    floatingSprites,
  });
  const transitAlien = buildCosmosTransitPortal({
    id: 'cosmos-transit-roket-alien',
    x: -18.0,
    z: -3.5,
    rotationY: Math.PI / 2,
    title: '👽 TRANSIT PLANET ALIEN',
    subtitle: 'Menuju Permukaan Planet Asing NTT',
    pillLabel: '👽 Ke Planet Alien',
    transitTarget: 'ntt-planet-alien',
    accentHex: '#2dd4bf',
    accentInt: 0x2dd4bf,
    disposables,
    floatingSprites,
  });
  const transitAirship = buildCosmosTransitPortal({
    id: 'cosmos-transit-roket-airship',
    x: 0,
    z: -17.4,
    rotationY: 0,
    title: '🛩️ TRANSIT SPOT AIRSHIP',
    subtitle: 'Terhubung ke Jalur Udara Nusantara',
    pillLabel: '🛩️ Ke Spot Airship',
    transitTarget: 'spot-airship',
    accentHex: '#818cf8',
    accentInt: 0x818cf8,
    disposables,
    floatingSprites,
  });
  [transitOrbit, transitAlien, transitAirship].forEach((p) => {
    group.add(p);
    interactiveObjects.push(p);
  });

  return {
    group,
    floatingSprites,
    update(elapsedTime) {
      flameMesh.scale.y = 0.88 + Math.sin(elapsedTime * 7.5) * 0.14;
      hatchGlowMat.emissiveIntensity = 0.72 + Math.sin(elapsedTime * 2.4) * 0.22;
      stepGlowMat.emissiveIntensity = 0.68 + Math.cos(elapsedTime * 2.4) * 0.2;
      [transitOrbit, transitAlien, transitAirship].forEach((p) => {
        if (p.userData.beaconMesh) p.userData.beaconMesh.rotation.y = elapsedTime * 1.4;
      });
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.08;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 2. PLANET ALIEN (MAKHLUK ASING) (`ntt-planet-alien`)
 * ============================================================================ */

function buildAlienPlanetWorld(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'cosmos-world-ntt-planet-alien';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Permukaan planet asing berkawah ungu-kebiruan hingga horizon
  const alienSurface = new THREE.Mesh(
    new THREE.CircleGeometry(132, 32),
    new THREE.MeshLambertMaterial({ color: 0x2e1065 })
  );
  alienSurface.rotation.x = -Math.PI / 2;
  alienSurface.position.y = -0.14;
  group.add(alienSurface);

  // Zona riset permukaan planet di dalam pagar (walkable)
  const innerGround = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.12, 27.6),
    new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.85 })
  );
  innerGround.position.set(0, -0.06, -0.9);
  innerGround.userData.walkable = true;
  group.add(innerGround);
  walkableObjects.push(innerGround);

  // Jalur eksplorasi permukaan alien 360° di luar pagar
  group.add(
    buildCosmosOuterRingPath({
      walkableObjects,
      deckHex: 0x1e1b4b,
      trimHex: 0x2dd4bf,
      emissiveHex: 0x14b8a6,
    })
  );

  // Pagar pembatas zona aman alien 360°
  group.add(
    buildCosmosPerimeterFence({
      postHex: 0x6b21a8,
      railHex: 0x2dd4bf,
      emissiveHex: 0x14b8a6,
      baseHex: 0x1e1b4b,
    })
  );

  // Planet cincin raksasa di cakrawala utara-tengah (bebas tumpang tindih dengan `bulan-portal` & `planet-portal`)
  const giantPlanetGroup = new THREE.Group();
  giantPlanetGroup.position.set(-10, 36, -88);
  const giantBody = new THREE.Mesh(
    new THREE.IcosahedronGeometry(14, 2),
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x0f766e,
      emissiveIntensity: 0.45,
      roughness: 0.55,
      fog: false,
    })
  );
  giantPlanetGroup.add(giantBody);
  const giantRing = new THREE.Mesh(
    new THREE.RingGeometry(18.5, 28, 36),
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xa21caf,
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      fog: false,
    })
  );
  giantRing.rotation.x = 1.24;
  giantRing.rotation.y = 0.32;
  giantPlanetGroup.add(giantRing);
  group.add(giantPlanetGroup);

  // 2 Bulan eksotis di langit Timur-Timur Laut (bebas tumpang tindih dengan `planet-portal`)
  [
    [74, 30, -34, 4.2, 0xf472b6, 0xdb2777],
    [78, 22, -14, 2.3, 0x67e8f9, 0x06b6d4],
  ].forEach(([mx, my, mz, mr, col, em]) => {
    const moon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(mr, 1),
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: em,
        emissiveIntensity: 0.52,
        fog: false,
      })
    );
    moon.position.set(mx, my, mz);
    group.add(moon);
  });

  // Bukit kawah & tebing alien di midground 360°
  const craterRimMat = new THREE.MeshLambertMaterial({ color: 0x4c1d95 });
  const craterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.72,
  });
  [
    [-34, -26, 6.5],
    [32, -28, 7.2],
    [-36, 12, 5.8],
    [36, 14, 6.2],
    [0, -34, 8.2],
  ].forEach(([cx, cz, cr]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(cr, cr * 0.22, 6, 14), craterRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(cx, 0.65, cz);
    group.add(rim);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(cr * 0.76, 12), craterGlowMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cx, 0.12, cz);
    group.add(pool);
  });

  // Flora / Jamur & Kristal Bioluminesens bercahaya tersebar di dalam & luar pagar
  const stemMat = new THREE.MeshStandardMaterial({ color: 0xddd6fe, roughness: 0.5 });
  function addBioMushroom(x, z, scale = 1, capHex = 0x2dd4bf) {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.2 * scale, 7),
      stemMat
    );
    stem.position.y = 1.1 * scale;
    m.add(stem);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(1.35 * scale, 0.85 * scale, 9),
      new THREE.MeshStandardMaterial({
        color: capHex,
        emissive: capHex,
        emissiveIntensity: 0.68,
        roughness: 0.3,
      })
    );
    cap.position.y = 2.35 * scale;
    m.add(cap);
    group.add(m);
  }

  function addBioCrystalCluster(x, z, scale = 1, hex = 0xe879f9) {
    const cGroup = new THREE.Group();
    cGroup.position.set(x, 0, z);
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    [
      [0, 1.5, 0, 0.45, 3.0, 0],
      [-0.55, 1.0, 0.25, 0.32, 2.1, 0.25],
      [0.52, 0.95, -0.22, 0.3, 1.9, -0.22],
    ].forEach(([ox, oy, oz, r, h, tilt]) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r * scale, h * scale, 5), mat);
      shard.position.set(ox * scale, oy * scale, oz * scale);
      shard.rotation.z = tilt;
      cGroup.add(shard);
    });
    group.add(cGroup);
  }

  [
    [-12.2, -10.8, 1.35, 0x2dd4bf],
    [12.2, -10.6, 1.25, 0xe879f9],
    [-12.8, 8.8, 1.15, 0x38bdf8],
    [12.8, 8.6, 1.2, 0x2dd4bf],
    [-24.5, -14.0, 1.8, 0xe879f9],
    [24.5, -13.0, 1.75, 0x2dd4bf],
    [-25.0, 9.0, 1.6, 0x38bdf8],
    [25.0, 10.0, 1.65, 0xe879f9],
  ].forEach(([mx, mz, sc, hex]) => addBioMushroom(mx, mz, sc, hex));

  [
    [-9.5, -8.5, 1.25, 0xe879f9],
    [9.5, -8.5, 1.25, 0x2dd4bf],
    [-23.2, -1.5, 1.55, 0x2dd4bf],
    [23.2, -1.5, 1.55, 0xe879f9],
    [0, -24.5, 1.9, 0x38bdf8],
  ].forEach(([cx, cz, sc, hex]) => addBioCrystalCluster(cx, cz, sc, hex));

  // POS RISET / MONOLIT ALIEN RAKSASA DI TENGAH (`x = 0, z = -5.8`)
  const monolithRig = new THREE.Group();
  monolithRig.position.set(0, 0, -5.8);

  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.1, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65 })
  );
  dais.position.y = 0.28;
  monolithRig.add(dais);

  const monolithCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.15, 0),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.52,
      roughness: 0.25,
      metalness: 0.45,
    })
  );
  monolithCore.scale.set(0.65, 2.35, 0.45);
  monolithCore.position.y = 5.2;
  monolithRig.add(monolithCore);

  const alienRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.14, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
    })
  );
  alienRing1.position.y = 5.2;
  monolithRig.add(alienRing1);

  const alienRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.55, 0.11, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xc026d3,
      emissiveIntensity: 0.82,
    })
  );
  alienRing2.position.y = 5.2;
  alienRing2.rotation.x = Math.PI / 3;
  monolithRig.add(alienRing2);
  group.add(monolithRig);

  // 3 OBJEK INTERAKTIF KONSISTEN (Monolit Riset Alien, Kapsul Pin Ekspedisi, Papan Jejak Penjelajah)
  const monolithBoard = buildCosmosBoardStation({
    id: 'cosmos-board-ntt-planet-alien',
    type: 'facility-board',
    boardKey: 'ntt-planet-alien',
    x: 0,
    z: -1.6,
    title: '👽 MONOLIT RISET PLANET ALIEN',
    subtitle: 'Tautan Eksoplanet • Pin Saya • Jejak Penjelajah',
    pillLabel: '👽 Monolit Riset Alien (3 Tab)',
    accentHex: '#2dd4bf',
    accentInt: 0x14b8a6,
    style: 'monolith-desk',
    disposables,
    floatingSprites,
  });
  group.add(monolithBoard);
  interactiveObjects.push(monolithBoard);

  const pinCapsule = buildCosmosBoardStation({
    id: 'cosmos-pin-ntt-planet-alien',
    type: 'facility-pin',
    boardKey: 'ntt-planet-alien',
    x: -9.6,
    z: 4.8,
    rotationY: 0.42,
    title: '📌 KAPSUL PIN EKSPEDISI',
    subtitle: 'Simpan Pin Memori Pribadi Anda',
    pillLabel: '📌 Kapsul Pin Ekspedisi (Pin Saya)',
    accentHex: '#e879f9',
    accentInt: 0xc026d3,
    style: 'locker',
    disposables,
    floatingSprites,
  });
  group.add(pinCapsule);
  interactiveObjects.push(pinCapsule);

  const explorerBoard = buildCosmosBoardStation({
    id: 'cosmos-fp-ntt-planet-alien',
    type: 'facility-footprints',
    boardKey: 'ntt-planet-alien',
    x: 9.6,
    z: 4.8,
    rotationY: -0.42,
    title: '👣 PAPAN JEJAK PENJELAJAH',
    subtitle: 'Tinggalkan Catatan Kunjungan Publik',
    pillLabel: '👣 Papan Jejak Penjelajah',
    accentHex: '#38bdf8',
    accentInt: 0x0ea5e9,
    style: 'tablet',
    disposables,
    floatingSprites,
  });
  group.add(explorerBoard);
  interactiveObjects.push(explorerBoard);

  // GERBANG KEMBALI KE KEPULAUAN NUSA TENGGARA
  const exitGate = buildNttExitGate({
    accentHex: '#2dd4bf',
    accentInt: 0x14b8a6,
    worldTitle: 'Planet Alien Bioluminesens',
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // PORTAL TRANSIT KOSMOS TERSEBAR DI LUAR PAGAR
  const transitRocket = buildCosmosTransitPortal({
    id: 'cosmos-transit-alien-roket',
    x: -18.0,
    z: -3.5,
    rotationY: Math.PI / 2,
    title: '🚀 TRANSIT WAHANA ROKET',
    subtitle: 'Menuju Landasan Peluncuran NTT',
    pillLabel: '🚀 Ke Wahana Roket',
    transitTarget: 'ntt-roket',
    accentHex: '#fb923c',
    accentInt: 0xf97316,
    disposables,
    floatingSprites,
  });
  const transitPlateau = buildCosmosTransitPortal({
    id: 'cosmos-transit-alien-dataran',
    x: 18.0,
    z: -3.5,
    rotationY: -Math.PI / 2,
    title: '🏝️ TRANSIT DATARAN TERBANG',
    subtitle: 'Menuju Teras Langit Avatar / Asgardian',
    pillLabel: '🏝️ Ke Dataran Terbang',
    transitTarget: 'ntt-dataran-terbang',
    accentHex: '#facc15',
    accentInt: 0xeab308,
    disposables,
    floatingSprites,
  });
  const transitNusantara = buildCosmosTransitPortal({
    id: 'cosmos-transit-alien-nusantara',
    x: 0,
    z: -17.4,
    rotationY: 0,
    title: '🗺️ GERBANG PETA NUSANTARA',
    subtitle: 'Pilih Pulau & Dunia Lain di Nusantara',
    pillLabel: '🗺️ Peta Nusantara',
    transitTarget: 'nusantara',
    accentHex: '#e879f9',
    accentInt: 0xd946ef,
    disposables,
    floatingSprites,
  });
  [transitRocket, transitPlateau, transitNusantara].forEach((p) => {
    group.add(p);
    interactiveObjects.push(p);
  });

  return {
    group,
    floatingSprites,
    update(elapsedTime) {
      monolithCore.position.y = 5.2 + Math.sin(elapsedTime * 1.6) * 0.22;
      monolithCore.rotation.y = elapsedTime * 0.45;
      alienRing1.rotation.y = elapsedTime * 0.8;
      alienRing1.rotation.x = Math.PI / 4 + Math.sin(elapsedTime * 0.6) * 0.2;
      alienRing2.rotation.z = -elapsedTime * 0.65;
      [transitRocket, transitPlateau, transitNusantara].forEach((p) => {
        if (p.userData.beaconMesh) p.userData.beaconMesh.rotation.y = elapsedTime * 1.4;
      });
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.08;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 3. DATARAN TERBANG MELAYANG (AVATAR / ASGARDIAN) (`ntt-dataran-terbang`)
 * ============================================================================ */

function buildFloatingPlateauWorld(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'cosmos-world-ntt-dataran-terbang';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Lautan awan kosmos jauh di bawah dataran terbang (memberi sensasi melayang tinggi di ruang angkasa)
  const cloudSea = new THREE.Mesh(
    new THREE.CircleGeometry(145, 32),
    new THREE.MeshLambertMaterial({ color: 0x0f2744 })
  );
  cloudSea.rotation.x = -Math.PI / 2;
  cloudSea.position.y = -24.0;
  group.add(cloudSea);

  // Lempeng dataran datar megah yang melayang di ruang angkasa (Avatar + Asgardian)
  const mainPlateau = new THREE.Mesh(
    new THREE.BoxGeometry(31.4, 0.72, 27.8),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.78 })
  );
  mainPlateau.position.set(0, -0.36, -0.9);
  mainPlateau.userData.walkable = true;
  group.add(mainPlateau);
  walkableObjects.push(mainPlateau);

  // Teras marmer-emas Asgardian luas di tengah dataran (walkable)
  const marbleTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(22.0, 0.14, 21.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.52 })
  );
  marbleTerrace.position.set(0, 0.01, -0.5);
  marbleTerrace.userData.walkable = true;
  group.add(marbleTerrace);
  walkableObjects.push(marbleTerrace);

  // Garis emas jalan prosesi menuju altar puncak
  const goldRunner = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.06, 22.0),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  goldRunner.position.set(0, 0.08, 1.5);
  goldRunner.userData.walkable = true;
  group.add(goldRunner);
  walkableObjects.push(goldRunner);

  // Akar batuan kerucut melayang raksasa di bawah lempeng dataran
  const undersideSpire = new THREE.Mesh(
    new THREE.ConeGeometry(18.5, 16.5, 9),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  undersideSpire.rotation.x = Math.PI;
  undersideSpire.position.set(0, -8.9, -0.9);
  group.add(undersideSpire);

  // JEMBATAN CINCIN ENERGI / PELANGI KELILING 360° DI LUAR PAGAR
  group.add(
    buildCosmosOuterRingPath({
      walkableObjects,
      deckHex: 0x1e3a8a,
      trimHex: 0xfacc15,
      emissiveHex: 0x38bdf8,
      opacity: 0.84,
      isRainbowBridge: true,
    })
  );

  // Balustrade keemasan bercahaya 360° dengan bukaan gerbang depan
  group.add(
    buildCosmosPerimeterFence({
      postHex: 0xfde68a,
      railHex: 0xfacc15,
      emissiveHex: 0xd97706,
      baseHex: 0x92400e,
      height: 1.4,
    })
  );

  // Pilar-pilar keemasan Asgardian mengapit teras kiri & kanan
  const goldColMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xb45309,
    emissiveIntensity: 0.24,
    roughness: 0.32,
    metalness: 0.42,
  });
  const crystalGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
  });
  [
    [-11.8, -10.5],
    [11.8, -10.5],
    [-11.8, -3.5],
    [11.8, -3.5],
    [-11.8, 3.5],
    [11.8, 3.5],
  ].forEach(([px, pz]) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), goldColMat);
    plinth.position.set(px, 0.28, pz);
    group.add(plinth);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 5.2, 8), goldColMat);
    shaft.position.set(px, 3.15, pz);
    group.add(shaft);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), crystalGlowMat);
    orb.position.set(px, 6.2, pz);
    group.add(orb);
  });

  // Gerbang lengkung kosmos emas di belakang Altar Puncak
  const altarArch = new THREE.Mesh(
    new THREE.TorusGeometry(4.8, 0.36, 8, 24, Math.PI),
    goldColMat
  );
  altarArch.position.set(0, 1.8, -8.8);
  group.add(altarArch);

  const apexCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), crystalGlowMat);
  apexCrystal.position.set(0, 5.2, -8.8);
  group.add(apexCrystal);

  // Pulau-pulau & batuan melayang Avatar + air terjun cahaya di kejauhan 360°
  const floatingIsles = [];
  const isleSpecs = [
    [-32, 6, -26, 4.8, true],
    [34, 8, -24, 5.4, true],
    [-34, 4, 10, 4.0, false],
    [34, 5, 12, 4.2, true],
    [0, 11, -38, 6.2, true],
  ];
  isleSpecs.forEach(([ix, iy, iz, ir, hasWaterfall], idx) => {
    const fIsle = new THREE.Group();
    fIsle.position.set(ix, iy, iz);
    fIsle.userData = { baseY: iy, phase: idx * 1.3 };

    const topSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(ir, ir * 0.9, 1.1, 8),
      new THREE.MeshLambertMaterial({ color: 0x22c55e })
    );
    fIsle.add(topSlab);

    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(ir * 0.88, ir * 1.9, 7),
      new THREE.MeshLambertMaterial({ color: 0x64748b })
    );
    spire.rotation.x = Math.PI;
    spire.position.y = -ir * 0.95 - 0.5;
    fIsle.add(spire);

    if (hasWaterfall) {
      const stream = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 20, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.72,
          transparent: true,
          opacity: 0.76,
        })
      );
      stream.position.set(0, -10.2, ir * 0.88);
      fIsle.add(stream);
    }

    group.add(fIsle);
    floatingIsles.push(fIsle);
  });

  // 3 OBJEK INTERAKTIF KONSISTEN (Altar Puncak Dataran Terbang, Pilar Pin Pribadi, Papan Jejak Langit)
  const altarBoard = buildCosmosBoardStation({
    id: 'cosmos-board-ntt-dataran-terbang',
    type: 'facility-board',
    boardKey: 'ntt-dataran-terbang',
    x: 0,
    z: -4.8,
    title: '🏝️ ALTAR PUNCAK DATARAN TERBANG',
    subtitle: 'Tautan Inspirasi & Fokus • Pin Saya • Jejak Langit',
    pillLabel: '🏝️ Altar Puncak Dataran (3 Tab)',
    accentHex: '#facc15',
    accentInt: 0xeab308,
    style: 'console',
    disposables,
    floatingSprites,
  });
  group.add(altarBoard);
  interactiveObjects.push(altarBoard);

  const pinPillar = buildCosmosBoardStation({
    id: 'cosmos-pin-ntt-dataran-terbang',
    type: 'facility-pin',
    boardKey: 'ntt-dataran-terbang',
    x: -9.2,
    z: 5.2,
    rotationY: 0.42,
    title: '📌 PILAR PIN PRIBADI',
    subtitle: 'Simpan Jangkar Memori Langit Anda',
    pillLabel: '📌 Pilar Pin Pribadi (Pin Saya)',
    accentHex: '#38bdf8',
    accentInt: 0x0ea5e9,
    style: 'pillar',
    disposables,
    floatingSprites,
  });
  group.add(pinPillar);
  interactiveObjects.push(pinPillar);

  const skyFootprints = buildCosmosBoardStation({
    id: 'cosmos-fp-ntt-dataran-terbang',
    type: 'facility-footprints',
    boardKey: 'ntt-dataran-terbang',
    x: 9.2,
    z: 5.2,
    rotationY: -0.42,
    title: '👣 PAPAN JEJAK LANGIT',
    subtitle: 'Tinggalkan Pesan di Teras Awan',
    pillLabel: '👣 Papan Jejak Langit',
    accentHex: '#34d399',
    accentInt: 0x10b981,
    style: 'tablet',
    disposables,
    floatingSprites,
  });
  group.add(skyFootprints);
  interactiveObjects.push(skyFootprints);

  // GERBANG KEMBALI KE KEPULAUAN NUSA TENGGARA
  const exitGate = buildNttExitGate({
    accentHex: '#facc15',
    accentInt: 0xeab308,
    worldTitle: 'Dataran Terbang Melayang',
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // PORTAL TRANSIT KOSMOS TERSEBAR DI JEMBATAN CINCIN ENERGI LUAR PAGAR
  const transitOrbit = buildCosmosTransitPortal({
    id: 'cosmos-transit-dataran-orbit',
    x: 18.0,
    z: -3.5,
    rotationY: -Math.PI / 2,
    title: '🛰️ TRANSIT PANGKALAN ORBIT',
    subtitle: 'Menuju Stasiun Antariksa Kepulauan NTT',
    pillLabel: '🛰️ Ke Pangkalan Orbit',
    transitTarget: 'ntt-pangkalan-orbit',
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    disposables,
    floatingSprites,
  });
  const transitRocket = buildCosmosTransitPortal({
    id: 'cosmos-transit-dataran-roket',
    x: -18.0,
    z: -3.5,
    rotationY: Math.PI / 2,
    title: '🚀 TRANSIT WAHANA ROKET',
    subtitle: 'Menuju Landasan Peluncuran NTT',
    pillLabel: '🚀 Ke Wahana Roket',
    transitTarget: 'ntt-roket',
    accentHex: '#fb923c',
    accentInt: 0xf97316,
    disposables,
    floatingSprites,
  });
  const transitAirship = buildCosmosTransitPortal({
    id: 'cosmos-transit-dataran-airship',
    x: 0,
    z: -17.4,
    rotationY: 0,
    title: '🛩️ TRANSIT SPOT AIRSHIP',
    subtitle: 'Menuju Dek Udara & Lautan Awan',
    pillLabel: '🛩️ Ke Spot Airship',
    transitTarget: 'spot-airship',
    accentHex: '#818cf8',
    accentInt: 0x818cf8,
    disposables,
    floatingSprites,
  });
  [transitOrbit, transitRocket, transitAirship].forEach((p) => {
    group.add(p);
    interactiveObjects.push(p);
  });

  return {
    group,
    floatingSprites,
    update(elapsedTime) {
      apexCrystal.rotation.y = elapsedTime * 0.9;
      apexCrystal.position.y = 5.2 + Math.sin(elapsedTime * 1.8) * 0.18;
      for (const fIsle of floatingIsles) {
        fIsle.position.y =
          fIsle.userData.baseY + Math.sin(elapsedTime * 0.85 + fIsle.userData.phase) * 0.45;
      }
      [transitOrbit, transitRocket, transitAirship].forEach((p) => {
        if (p.userData.beaconMesh) p.userData.beaconMesh.rotation.y = elapsedTime * 1.4;
      });
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.08;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 4. PANGKALAN ORBIT NUSANTARA (`ntt-pangkalan-orbit`)
 * ============================================================================ */

function buildOrbitStationWorld(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'cosmos-world-ntt-pangkalan-orbit';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Dek utama stasiun antariksa di ruang hampa (walkable)
  const stationDeck = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.36, 27.6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58, metalness: 0.35 })
  );
  stationDeck.position.set(0, -0.18, -0.9);
  stationDeck.userData.walkable = true;
  group.add(stationDeck);
  walkableObjects.push(stationDeck);

  // Pola garis dek komando cyan tipis
  const deckLineMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
  });
  [-6.5, 6.5].forEach((lx) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 24.5), deckLineMat);
    line.position.set(lx, 0.02, -0.9);
    group.add(line);
  });

  // JALUR EVA KELILING 360° DI LUAR PAGAR
  group.add(
    buildCosmosOuterRingPath({
      walkableObjects,
      deckHex: 0x0f172a,
      trimHex: 0x38bdf8,
      emissiveHex: 0x0284c7,
    })
  );

  // Pagar dek stasiun 360° dengan bukaan gerbang airlock depan
  group.add(
    buildCosmosPerimeterFence({
      postHex: 0x94a3b8,
      railHex: 0x38bdf8,
      emissiveHex: 0x0ea5e9,
      baseHex: 0x1e293b,
    })
  );

  // SILUET BUMI RAKSASA DI BAWAH HORIZON UTARA (lengkung atmosfer megah tanpa menutup `horizon-maluku-tanah`)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(0, -13, -80);
  const earthOcean = new THREE.Mesh(
    new THREE.IcosahedronGeometry(26, 3),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.42,
      roughness: 0.48,
      fog: false,
    })
  );
  earthGroup.add(earthOcean);

  const earthAtmo = new THREE.Mesh(
    new THREE.SphereGeometry(27.2, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      fog: false,
    })
  );
  earthGroup.add(earthAtmo);

  // Lapisan benua/awan low-poly di permukaan Bumi
  const landMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x15803d,
    emissiveIntensity: 0.25,
    fog: false,
  });
  [
    [-8, 6, 23.5, 6.2],
    [10, 2, 23.2, 7.0],
    [-2, -9, 23.8, 5.2],
  ].forEach(([cx, cy, cz, cr]) => {
    const patch = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), landMat);
    patch.position.set(cx, cy, cz);
    patch.scale.set(1.25, 0.75, 0.35);
    earthGroup.add(patch);
  });
  group.add(earthGroup);

  // KUBAH KOMANDO UTAMA STASIUN ORBIT (`x = 0, z = -6.2`)
  const domeHub = new THREE.Group();
  domeHub.position.set(0, 0, -6.2);

  const hullBase = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.9, 2.2, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.3 })
  );
  hullBase.position.y = 1.1;
  domeHub.add(hullBase);

  const commandDome = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.48,
      roughness: 0.18,
      transparent: true,
      opacity: 0.85,
    })
  );
  commandDome.position.y = 2.2;
  domeHub.add(commandDome);

  const domeRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.55, 0.22, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
    })
  );
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.y = 2.2;
  domeHub.add(domeRing);

  const commSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.22, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  commSpire.position.y = 8.0;
  domeHub.add(commSpire);

  const commBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.95,
    })
  );
  commBeacon.position.y = 9.95;
  domeHub.add(commBeacon);
  group.add(domeHub);

  // SAYAP PANEL SURYA BESAR KIRI & KANAN STASIUN
  const trussMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.42, metalness: 0.4 });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.55,
  });

  [-1, 1].forEach((dir) => {
    const mainBoom = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.52, 0.65), trussMat);
    mainBoom.position.set(dir * 16.0, 4.6, -6.2);
    group.add(mainBoom);

    [11.5, 20.5].forEach((dist) => {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 5.2), solarMat);
      wing.position.set(dir * dist, 4.6, -6.2);
      wing.rotation.x = 0.28;
      group.add(wing);
    });
  });

  // 3 OBJEK INTERAKTIF KONSISTEN (Konsol Komando, Loker Data Orbit, Papan Jejak Orbit)
  const commandConsole = buildCosmosBoardStation({
    id: 'cosmos-board-ntt-pangkalan-orbit',
    type: 'facility-board',
    boardKey: 'ntt-pangkalan-orbit',
    x: 0,
    z: 0.4,
    title: '🛰️ KONSOL KOMANDO PANGKALAN ORBIT',
    subtitle: 'Tautan Stasiun Orbit • Pin Saya • Jejak Orbit',
    pillLabel: '🛰️ Konsol Komando Orbit (3 Tab)',
    accentHex: '#38bdf8',
    accentInt: 0x0284c7,
    style: 'console',
    disposables,
    floatingSprites,
  });
  group.add(commandConsole);
  interactiveObjects.push(commandConsole);

  const dataLocker = buildCosmosBoardStation({
    id: 'cosmos-pin-ntt-pangkalan-orbit',
    type: 'facility-pin',
    boardKey: 'ntt-pangkalan-orbit',
    x: -9.6,
    z: 4.8,
    rotationY: 0.42,
    title: '📌 LOKER DATA ORBIT',
    subtitle: 'Simpan Pin Memori Pribadi Anda',
    pillLabel: '📌 Loker Data Orbit (Pin Saya)',
    accentHex: '#facc15',
    accentInt: 0xeab308,
    style: 'locker',
    disposables,
    floatingSprites,
  });
  group.add(dataLocker);
  interactiveObjects.push(dataLocker);

  const orbitFootprints = buildCosmosBoardStation({
    id: 'cosmos-fp-ntt-pangkalan-orbit',
    type: 'facility-footprints',
    boardKey: 'ntt-pangkalan-orbit',
    x: 9.6,
    z: 4.8,
    rotationY: -0.42,
    title: '👣 PAPAN JEJAK ORBIT',
    subtitle: 'Tinggalkan Log Kunjungan Publik',
    pillLabel: '👣 Papan Jejak Orbit',
    accentHex: '#34d399',
    accentInt: 0x10b981,
    style: 'tablet',
    disposables,
    floatingSprites,
  });
  group.add(orbitFootprints);
  interactiveObjects.push(orbitFootprints);

  // GERBANG KEMBALI KE KEPULAUAN NUSA TENGGARA
  const exitGate = buildNttExitGate({
    accentHex: '#38bdf8',
    accentInt: 0x0ea5e9,
    worldTitle: 'Pangkalan Orbit Nusantara',
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // PORTAL TRANSIT KOSMOS TERSEBAR DI JALUR EVA LUAR PAGAR
  const transitPlateau = buildCosmosTransitPortal({
    id: 'cosmos-transit-orbit-dataran',
    x: -18.0,
    z: -3.5,
    rotationY: Math.PI / 2,
    title: '🏝️ TRANSIT DATARAN TERBANG',
    subtitle: 'Menuju Teras Langit Avatar / Asgardian',
    pillLabel: '🏝️ Ke Dataran Terbang',
    transitTarget: 'ntt-dataran-terbang',
    accentHex: '#facc15',
    accentInt: 0xeab308,
    disposables,
    floatingSprites,
  });
  const transitAlien = buildCosmosTransitPortal({
    id: 'cosmos-transit-orbit-alien',
    x: 18.0,
    z: -3.5,
    rotationY: -Math.PI / 2,
    title: '👽 TRANSIT PLANET ALIEN',
    subtitle: 'Menuju Permukaan Planet Asing NTT',
    pillLabel: '👽 Ke Planet Alien',
    transitTarget: 'ntt-planet-alien',
    accentHex: '#2dd4bf',
    accentInt: 0x2dd4bf,
    disposables,
    floatingSprites,
  });
  const transitDermaga = buildCosmosTransitPortal({
    id: 'cosmos-transit-orbit-dermaga',
    x: 0,
    z: -17.4,
    rotationY: 0,
    title: '⚓ TRANSIT SPOT DERMAGA',
    subtitle: 'Kembali ke Jalur Laut Nusantara',
    pillLabel: '⚓ Ke Spot Dermaga',
    transitTarget: 'spot-dermaga',
    accentHex: '#22d3ee',
    accentInt: 0x06b6d4,
    disposables,
    floatingSprites,
  });
  [transitPlateau, transitAlien, transitDermaga].forEach((p) => {
    group.add(p);
    interactiveObjects.push(p);
  });

  return {
    group,
    floatingSprites,
    update(elapsedTime) {
      earthGroup.rotation.y = elapsedTime * 0.04;
      [transitPlateau, transitAlien, transitDermaga].forEach((p) => {
        if (p.userData.beaconMesh) p.userData.beaconMesh.rotation.y = elapsedTime * 1.4;
      });
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.08;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * Tap Marker & Player Pion khusus Dunia Kosmos
 * ============================================================================ */

function createCosmosTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.44, 20),
    new THREE.MeshBasicMaterial({ color: 0xe879f9, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 14),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.y = 0.01;
  group.add(dot);

  group.visible = false;
  return group;
}

function createCosmosPlayerPion() {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe879f9,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 22), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.06;
  group.add(baseRing);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xf0abfc,
    emissive: 0xd946ef,
    emissiveIntensity: 0.78,
    transparent: true,
    opacity: 0.65,
    roughness: 0.22,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
  crystal.position.y = 0.96;
  group.add(crystal);

  group.userData = { baseRing, ringMat, crystal, crystalMat };
  return group;
}

/* ============================================================================
 * Factory Utama: Scene Terisolasi untuk 4 Dunia Kosmos & Dataran Terbang NTT
 * ============================================================================ */

export function createCosmosScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060c1f);
  scene.fog = new THREE.FogExp2(0x060c1f, 0.004);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    400
  );
  camera.rotation.order = 'YXZ';

  // Sky Dome Kosmos terisolasi (TIDAK pernah ditimpa siklus waktu Siang/Sore/Malam)
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: createCosmosSkyDomeTexture('#030712', '#0f172a', '#312e81'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(195, 24, 16), skyDomeMat);
  scene.add(skyDome);

  // Taburan bintang kosmos statis (0 animasi per-frame, selalu menyala di keempat dunia kosmos)
  const starField = createStaticStarField(380, 175, 9021);
  starField.visible = false;
  scene.add(starField);

  // Pencahayaan terisolasi
  const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.92);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xe2e8f0, 0.52);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfed7aa, 1.15);
  sunLight.position.set(18, 24, 16);
  scene.add(sunLight);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];

  const builders = {
    'ntt-roket': buildRocketCosmosWorld(walkableObjects, interactiveObjects),
    'ntt-planet-alien': buildAlienPlanetWorld(walkableObjects, interactiveObjects),
    'ntt-dataran-terbang': buildFloatingPlateauWorld(walkableObjects, interactiveObjects),
    'ntt-pangkalan-orbit': buildOrbitStationWorld(walkableObjects, interactiveObjects),
  };

  const cosmosFills = {};
  Object.entries(builders).forEach(([cosmosId, entry]) => {
    const fill = createCosmosWorldFill(cosmosId);
    entry.group.add(fill.group);
    cosmosFills[cosmosId] = fill;
    scene.add(entry.group);
  });

  const tapMarker = createCosmosTapMarker();
  scene.add(tapMarker);

  const playerPion = createCosmosPlayerPion();
  scene.add(playerPion);

  // Portal navigasi bersama (Bulan, Planet, & Portal Ujung Jalur Kosmos `jalan-portal`)
  const navPortals = buildCosmosNavigationPortals(interactiveObjects);
  navPortals.container.visible = false;
  scene.add(navPortals.container);

  // 5 Lambang Portal Elemen Pulau Maluku di ujung horizon 4 arah mata angin + Andromeda di zenith (v2.3)
  const elementHorizonPortals = createElementHorizonPortals(interactiveObjects);
  elementHorizonPortals.setVisible(false);
  scene.add(elementHorizonPortals.container);

  // Properti 3D Perburuan Harta Karun modular
  const treasureProps = createTreasurePropManager(
    scene,
    interactiveObjects,
    registerCosmosInteractive
  );

  // Properti 3D Portabel Perburuan 13 Benda Anomali (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(
    scene,
    interactiveObjects,
    registerCosmosInteractive
  );

  // Properti 3D Portabel Suaka Yantra Tahap 3 (v2.6 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(
    scene,
    interactiveObjects,
    registerCosmosInteractive
  );

  // 3 Gerbang Navigasi Pulau: ↩ Peta 3D Pulau & ◀ / ▶ Pindah Spot Melingkar 360° (v2.6.3)
  const islandNavPortals = createIslandNavPortals(
    scene,
    interactiveObjects,
    registerCosmosInteractive,
    { prefix: 'cosmos' }
  );

  let activeCosmosId = 'ntt-roket';
  let isTopView = false;
  let isCosmosVisible = false;

  function setTopViewMode(nextTopView) {
    isTopView = Boolean(nextTopView);
    elementHorizonPortals.setTopViewMode(isTopView);
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isTopView = Boolean(isDroneView);
    elementHorizonPortals.setTopViewMode(isTopView);
    playerPion.position.set(x, floorY, z);
    const ud = playerPion.userData;
    if (isDroneView) {
      ud.ringMat.opacity = 0.94;
      ud.crystalMat.opacity = 0.94;
      playerPion.scale.setScalar(1.25);
    } else {
      ud.ringMat.opacity = 0.55;
      ud.crystalMat.opacity = 0.48;
      playerPion.scale.setScalar(0.9);
    }
  }

  /**
   * Mengaktifkan tepat 1 Dunia Kosmos NTT dengan isolasi atmosfer 100% bersih (tidak tertimpa siklus waktu).
   */
  function setActiveCosmos(cosmosId) {
    const cfg = getCosmosConfig(cosmosId) || COSMOS_CONFIGS['ntt-roket'];
    activeCosmosId = cfg.id;
    isCosmosVisible = true;

    for (const [id, entry] of Object.entries(builders)) {
      entry.group.visible = id === activeCosmosId;
    }

    const atm = cfg.atmosphere;
    const prevSkyMap = skyDomeMat.map;
    skyDomeMat.map = createCosmosSkyDomeTexture(atm.skyTop, atm.skyMid, atm.skyHorizon);
    skyDomeMat.needsUpdate = true;
    prevSkyMap?.dispose();

    scene.background.set(atm.fogHex);
    scene.fog.color.set(atm.fogHex);
    scene.fog.density = atm.fogDensity;

    hemiLight.color.setHex(atm.hemiSky);
    hemiLight.groundColor.setHex(atm.hemiGround);
    hemiLight.intensity = atm.hemiIntensity;

    ambientLight.color.setHex(atm.ambientColor);
    ambientLight.intensity = atm.ambientIntensity;

    sunLight.color.setHex(atm.sunColor);
    sunLight.intensity = atm.sunIntensity;
    if (Array.isArray(atm.sunPos)) {
      sunLight.position.set(atm.sunPos[0], atm.sunPos[1], atm.sunPos[2]);
    }

    starField.visible = true;
    navPortals.container.visible = true;
    elementHorizonPortals.setVisible(true);
    elementHorizonPortals.setTopViewMode(isTopView);
    tapMarker.visible = false;
    return cfg;
  }

  function hideAll() {
    isCosmosVisible = false;
    for (const entry of Object.values(builders)) {
      entry.group.visible = false;
    }
    starField.visible = false;
    navPortals.container.visible = false;
    elementHorizonPortals.setVisible(false);
    tapMarker.visible = false;
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
    islandNavPortals.configure({ visible: false });
  }

  function update(elapsedTime, delta = 0.016, { isIdle = false, isWalking = false } = {}) {
    if (!isCosmosVisible) return;
    const active = builders[activeCosmosId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta);
      cosmosFills[activeCosmosId]?.update(elapsedTime, delta, { isIdle });
      updateLabelClarity(active.floatingSprites, camera, delta, {
        isWalking,
        isIdle,
        isTopView,
      });
    }

    if (navPortals.container.visible) {
      navPortals.update(elapsedTime);
    }

    elementHorizonPortals.update(elapsedTime);
    islandNavPortals.update(elapsedTime, { isIdle });
    treasureProps.update(elapsedTime);
    anomalyProp.update(elapsedTime, { isIdle });
    yantraProp.update(elapsedTime, { isIdle });

    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }

    const pud = playerPion.userData;
    pud.crystal.position.y = 0.96 + Math.sin(elapsedTime * 2.8) * 0.08;
    pud.crystal.rotation.y = elapsedTime * 1.4;
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', handleResize);

  function dispose() {
    window.removeEventListener('resize', handleResize);
    skyDomeMat.map?.dispose();
    skyDome.geometry.dispose();
    skyDomeMat.dispose();
    starField.geometry.dispose();
    starField.material.dispose();
    navPortals.dispose();
    elementHorizonPortals.dispose();
    treasureProps.dispose();
    anomalyProp.dispose();
    yantraProp.dispose();
    islandNavPortals.dispose();
    Object.values(cosmosFills).forEach((fill) => fill.dispose());
    Object.values(builders).forEach((entry) => entry.dispose?.());
  }

  return {
    scene,
    camera,
    atmosphereHandles: {
      scene,
      hemiLight,
      ambientLight,
      sunLight,
      skyRadius: 192,
      getSkyObjects: () => [skyDome],
      getStarObjects: () => [starField],
    },
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setPlayerPionPosition,
    setTopViewMode,
    setActiveCosmos,
    setTreasureDisplay: treasureProps.setDisplay,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    setYantraDisplay: yantraProp.setDisplay,
    getYantraWorldPosition: yantraProp.getWorldPosition,
    setIslandNavPortals: islandNavPortals.configure,
    hideAll,
    update,
    dispose,
  };
}
