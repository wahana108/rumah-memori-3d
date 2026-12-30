/**
 * Mesin Scene 3D Prosedural untuk 5 Dimensi Elemen Pulau Maluku (Fase v2.3).
 *
 * Fitur utama:
 * - 100% geometri Three.js & CanvasTexture prosedural (0 file 3D/audio eksternal, 0 Read DB baru).
 * - Berbagi 1 `WebGLRenderer`, memiliki `THREE.Scene` & `THREE.PerspectiveCamera` terisolasi penuh
 *   (tidak pernah tertimpa siklus waktu Siang/Sore/Malam) serta patuh penuh *Smart Eco Mode*.
 * - 5 Suasana Langit Murni 360° (Sky-Sphere tanpa horizon biasa) + 1 draw call `THREE.Points`
 *   partikel elemen ringan per dimensi:
 *   1. `maluku-tanah` — Langit kubah ngarai batu & akar kristal, debu mineral, Monolit Prasasti.
 *   2. `maluku-air`   — Langit biru-toska menyeluruh di dalam air + berkas cahaya, gelembung naik, Pilar Tirta Kaca.
 *   3. `maluku-api`   — Langit gradasi merah-jingga-obsidian jantung bintang, percikan bara naik, Piramida Obor Abadi.
 *   4. `maluku-angin` — Langit pusaran awan putih-perak & arus udara 360°, hembusan angin, Gerbang Kincir Cahaya.
 *   5. `maluku-eter`  — Langit kosmos gelap + Galaksi Spiral Andromeda besar prosedural, nebula berkedip, Cincin Kosmos.
 * - 5 Dataran Terbang Terpisah Total per dimensi (TANPA jembatan & TANPA garis penghubung):
 *   - 1 Dataran Tengah (mendarat + Monumen Simbol Elemen 3 tab + CRUD Admin `public_boards`)
 *   - 4 Dataran Satelit: 📌 Pin Pribadi, 👣 Jejak Publik, 🚪 Gerbang Kembali, & 🔭 Panggung Observasi / Harta Karun
 *   - Perpindahan antar-dataran secara instan memakai **lambang mistis/astral** (*yantra*, bintang, sigil)
 *     yang otomatis memperbarui `walkBounds` aktif agar aman berjalan di atas dataran tanpa jatuh ke ruang hampa.
 * - "Portal di dalam Portal": 5 portal langit **identik** di dalam 1 `THREE.Group` berotasi perlahan
 *   dengan urutan tujuan diacak tiap kali masuk dimensi (4 ke elemen lain + 1 ke Dunia Acak).
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';
import { createTreasurePropManager } from './treasure-props.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import { createIslandNavPortals } from './island-portals.js';
import { createDimensionWorldFill } from './ambient/scene-fill.js';

export const DIMENSION_IDS = Object.freeze([
  'maluku-tanah',
  'maluku-air',
  'maluku-api',
  'maluku-angin',
  'maluku-eter',
]);

// Kandidat titik tersembunyi & palet kamuflase Benda Mikro Tersamar per Dimensi Maluku (Fase v2.9.4 — 0 DB)
// Seluruh koordinat jauh dari pandangan langsung titik spawn (0, 1.7, 4.6 menghadap -Z) namun tetap dapat dijangkau & diketuk.
export const HIDDEN_REST_SHARD_SPECS = Object.freeze({
  'maluku-tanah': Object.freeze({
    camouflageLabel: 'Cokelat-Batu Samar',
    colorHex: 0x6b4528,
    emissiveHex: 0x78350f,
    emissiveIntensity: 0.16,
    opacity: 0.66,
    roughness: 0.78,
    radius: 0.14,
    spots: Object.freeze([
      Object.freeze({ id: 'tanah-rear-west', plateauId: 'center', plateauLabel: 'Dataran Tengah (Tepi Barat Laut)', position: [-5.5, 0.24, -4.6] }),
      Object.freeze({ id: 'tanah-pin-edge', plateauId: 'north-pin', plateauLabel: 'Dataran Pin (Tepi Timur Laut)', position: [3.35, 0.22, -26.8] }),
      Object.freeze({ id: 'tanah-obs-south', plateauId: 'west-observe', plateauLabel: 'Dataran Observasi (Tepi Selatan)', position: [-26.6, 0.22, 3.15] }),
      Object.freeze({ id: 'tanah-foot-north', plateauId: 'east-footprints', plateauLabel: 'Dataran Jejak (Tepi Utara)', position: [26.8, 0.24, -3.1] }),
    ]),
  }),
  'maluku-air': Object.freeze({
    camouflageLabel: 'Biru-Jernih Samar',
    colorHex: 0x38bdf8,
    emissiveHex: 0x0e7490,
    emissiveIntensity: 0.18,
    opacity: 0.52,
    roughness: 0.22,
    radius: 0.13,
    spots: Object.freeze([
      Object.freeze({ id: 'air-rear-east', plateauId: 'center', plateauLabel: 'Dataran Tengah (Tepi Tenggara)', position: [5.4, 0.22, 4.7] }),
      Object.freeze({ id: 'air-foot-south', plateauId: 'east-footprints', plateauLabel: 'Dataran Jejak (Tepi Selatan)', position: [26.7, 0.23, 3.25] }),
      Object.freeze({ id: 'air-obs-north', plateauId: 'west-observe', plateauLabel: 'Dataran Observasi (Tepi Utara)', position: [-26.7, 0.24, -3.2] }),
      Object.freeze({ id: 'air-exit-west', plateauId: 'south-exit', plateauLabel: 'Dataran Gerbang (Tepi Barat)', position: [-3.4, 0.22, 26.8] }),
    ]),
  }),
  'maluku-api': Object.freeze({
    camouflageLabel: 'Bara-Redup Samar',
    colorHex: 0x6e1b14,
    emissiveHex: 0x9a3412,
    emissiveIntensity: 0.22,
    opacity: 0.68,
    roughness: 0.58,
    radius: 0.14,
    spots: Object.freeze([
      Object.freeze({ id: 'api-rear-west', plateauId: 'center', plateauLabel: 'Dataran Tengah (Tepi Barat Daya)', position: [-5.35, 0.23, 4.75] }),
      Object.freeze({ id: 'api-pin-west', plateauId: 'north-pin', plateauLabel: 'Dataran Pin (Tepi Barat Laut)', position: [-3.4, 0.22, -26.7] }),
      Object.freeze({ id: 'api-exit-east', plateauId: 'south-exit', plateauLabel: 'Dataran Gerbang (Tepi Timur)', position: [3.45, 0.23, 26.7] }),
      Object.freeze({ id: 'api-foot-north', plateauId: 'east-footprints', plateauLabel: 'Dataran Jejak (Tepi Utara)', position: [26.6, 0.22, -3.3] }),
    ]),
  }),
  'maluku-angin': Object.freeze({
    camouflageLabel: 'Putih-Awan Samar',
    colorHex: 0xe2e8f0,
    emissiveHex: 0xbae6fd,
    emissiveIntensity: 0.14,
    opacity: 0.5,
    roughness: 0.34,
    radius: 0.13,
    spots: Object.freeze([
      Object.freeze({ id: 'angin-rear-east', plateauId: 'center', plateauLabel: 'Dataran Tengah (Tepi Timur Laut)', position: [5.5, 0.24, -4.55] }),
      Object.freeze({ id: 'angin-obs-south', plateauId: 'west-observe', plateauLabel: 'Dataran Observasi (Tepi Selatan)', position: [-26.5, 0.23, 3.35] }),
      Object.freeze({ id: 'angin-pin-east', plateauId: 'north-pin', plateauLabel: 'Dataran Pin (Tepi Timur)', position: [3.45, 0.24, -26.6] }),
      Object.freeze({ id: 'angin-exit-west', plateauId: 'south-exit', plateauLabel: 'Dataran Gerbang (Tepi Barat)', position: [-3.3, 0.22, 26.9] }),
    ]),
  }),
  'maluku-eter': Object.freeze({
    camouflageLabel: 'Ungu-Gelap Samar',
    colorHex: 0x32175c,
    emissiveHex: 0x581c87,
    emissiveIntensity: 0.22,
    opacity: 0.64,
    roughness: 0.3,
    radius: 0.15,
    spots: Object.freeze([
      Object.freeze({ id: 'eter-rear-west', plateauId: 'center', plateauLabel: 'Dataran Tengah (Tepi Barat Laut)', position: [-5.45, 0.24, -4.65] }),
      Object.freeze({ id: 'eter-foot-south', plateauId: 'east-footprints', plateauLabel: 'Dataran Jejak (Tepi Selatan)', position: [26.8, 0.23, 3.2] }),
      Object.freeze({ id: 'eter-pin-west', plateauId: 'north-pin', plateauLabel: 'Dataran Pin (Tepi Barat)', position: [-3.35, 0.24, -26.8] }),
      Object.freeze({ id: 'eter-obs-north', plateauId: 'west-observe', plateauLabel: 'Dataran Observasi (Tepi Utara)', position: [-26.75, 0.23, -3.1] }),
    ]),
  }),
});

// Definisi 5 dataran terbang terpisah total (jarak pusat 24.5m -> celah ruang hampa ~10.3m, 0 jembatan)
const PLATEAU_LAYOUT = Object.freeze({
  center: Object.freeze({
    id: 'center',
    label: 'Dataran Tengah',
    x: 0,
    z: 0,
    radius: 8.4,
    walkBounds: Object.freeze({ minX: -6.9, maxX: 6.9, minZ: -6.9, maxZ: 6.9 }),
    landingPos: new THREE.Vector3(0, 1.7, 4.6),
    landingYaw: 0,
    colliders: Object.freeze([{ minX: -2.0, maxX: 2.0, minZ: -4.1, maxZ: -0.7 }]),
  }),
  'north-pin': Object.freeze({
    id: 'north-pin',
    label: 'Dataran Pin',
    x: 0,
    z: -24.5,
    radius: 5.8,
    walkBounds: Object.freeze({ minX: -4.5, maxX: 4.5, minZ: -29.0, maxZ: -20.0 }),
    landingPos: new THREE.Vector3(0, 1.7, -21.4),
    landingYaw: 0,
    colliders: Object.freeze([{ minX: -1.45, maxX: 1.45, minZ: -27.2, maxZ: -24.6 }]),
  }),
  'east-footprints': Object.freeze({
    id: 'east-footprints',
    label: 'Dataran Jejak',
    x: 24.5,
    z: 0,
    radius: 5.8,
    walkBounds: Object.freeze({ minX: 20.0, maxX: 29.0, minZ: -4.5, maxZ: 4.5 }),
    landingPos: new THREE.Vector3(21.4, 1.7, 0),
    landingYaw: -Math.PI / 2,
    colliders: Object.freeze([{ minX: 24.6, maxX: 27.2, minZ: -1.45, maxZ: 1.45 }]),
  }),
  'south-exit': Object.freeze({
    id: 'south-exit',
    label: 'Dataran Gerbang',
    x: 0,
    z: 24.5,
    radius: 5.8,
    walkBounds: Object.freeze({ minX: -4.5, maxX: 4.5, minZ: 20.0, maxZ: 29.0 }),
    landingPos: new THREE.Vector3(0, 1.7, 21.4),
    landingYaw: Math.PI,
    colliders: Object.freeze([{ minX: -1.8, maxX: 1.8, minZ: 25.0, maxZ: 27.6 }]),
  }),
  'west-observe': Object.freeze({
    id: 'west-observe',
    label: 'Dataran Observasi',
    x: -24.5,
    z: 0,
    radius: 5.8,
    walkBounds: Object.freeze({ minX: -29.0, maxX: -20.0, minZ: -4.5, maxZ: 4.5 }),
    landingPos: new THREE.Vector3(-21.4, 1.7, 0),
    landingYaw: Math.PI / 2,
    colliders: Object.freeze([{ minX: -26.8, maxX: -24.6, minZ: -1.2, maxZ: 1.2 }]),
  }),
});

const SHARED_DRONE_BOUNDS = Object.freeze({
  minX: -36,
  maxX: 36,
  minZ: -36,
  maxZ: 36,
});

function buildDimensionCameraConfig(dimId) {
  return Object.freeze({
    startPosition: PLATEAU_LAYOUT.center.landingPos.clone(),
    startYaw: PLATEAU_LAYOUT.center.landingYaw,
    startPitch: -0.02,
    eyeHeight: 1.7,
    walkBounds: PLATEAU_LAYOUT.center.walkBounds,
    dronePosition: new THREE.Vector3(0, 36.5, 42.0),
    droneYaw: 0,
    dronePitch: -0.72,
    droneBounds: SHARED_DRONE_BOUNDS,
    colliders: PLATEAU_LAYOUT.center.colliders,
    dimId,
  });
}

function buildDimensionTreasureAnchors(dimId, elementLabel) {
  return Object.freeze([
    {
      id: `${dimId}-obs-utama`,
      position: [-24.5, 0.05, 2.8],
      areaLabel: `Dataran Observasi barat di ${elementLabel}`,
      mountStyle: 'ground',
    },
    {
      id: `${dimId}-obs-utara`,
      position: [-26.4, 0.05, -2.5],
      areaLabel: `tepi utara Dataran Observasi di ${elementLabel}`,
      mountStyle: 'ground',
    },
    {
      id: `${dimId}-utama-timur`,
      position: [4.4, 0.05, -4.1],
      areaLabel: `sudut timur laut Dataran Utama ${elementLabel}`,
      mountStyle: 'ground',
    },
    {
      id: `${dimId}-utama-barat`,
      position: [-4.4, 0.05, 3.6],
      areaLabel: `tepi barat daya Dataran Utama ${elementLabel}`,
      mountStyle: 'ground',
    },
  ]);
}

export const DIMENSION_CONFIGS = Object.freeze({
  'maluku-tanah': Object.freeze({
    id: 'maluku-tanah',
    boardKey: 'maluku-tanah',
    islandId: 'maluku',
    islandShortName: 'Maluku',
    islandName: 'Pulau Maluku',
    landmarkId: 'maluku-tanah',
    name: 'Dimensi Tanah',
    shortName: 'Dimensi Tanah',
    emoji: '🪨',
    elementName: 'Tanah',
    direction: 'Utara',
    monumentTitle: 'Monolit Prasasti Tanah',
    subtitle: 'Pulau Maluku • Kubah Ngarai Batu 360° • 5 Dataran Terbang & Portal Acak',
    accentHex: '#f59e0b',
    accentNum: 0xf59e0b,
    glowNum: 0xd97706,
    slabTopHex: 0x5c3a21,
    slabRimHex: 0xf59e0b,
    slabRockHex: 0x2d1b10,
    particleColorHex: 0xfde68a,
    particleMode: 'earth-dust',
    atmosphere: Object.freeze({
      bgHex: 0x1c1108,
      hemiSky: 0xfde68a,
      hemiGround: 0x2c1608,
      hemiIntensity: 1.0,
      ambientColor: 0xfef3c7,
      ambientIntensity: 0.56,
      sunColor: 0xfbbf24,
      sunIntensity: 1.15,
      sunPos: [14, 26, 12],
    }),
    camera: buildDimensionCameraConfig('maluku-tanah'),
    treasureAnchors: buildDimensionTreasureAnchors('maluku-tanah', 'Dimensi Tanah'),
  }),

  'maluku-air': Object.freeze({
    id: 'maluku-air',
    boardKey: 'maluku-air',
    islandId: 'maluku',
    islandShortName: 'Maluku',
    islandName: 'Pulau Maluku',
    landmarkId: 'maluku-air',
    name: 'Dimensi Air',
    shortName: 'Dimensi Air',
    emoji: '💧',
    elementName: 'Air',
    direction: 'Timur',
    monumentTitle: 'Pilar Tirta Kaca',
    subtitle: 'Pulau Maluku • Langit Bawah Air 360° • 5 Dataran Terbang & Portal Acak',
    accentHex: '#22d3ee',
    accentNum: 0x22d3ee,
    glowNum: 0x06b6d4,
    slabTopHex: 0x0e4f68,
    slabRimHex: 0x38bdf8,
    slabRockHex: 0x082f49,
    particleColorHex: 0xbae6fd,
    particleMode: 'water-bubbles',
    atmosphere: Object.freeze({
      bgHex: 0x04283b,
      hemiSky: 0x67e8f9,
      hemiGround: 0x083344,
      hemiIntensity: 1.08,
      ambientColor: 0xcffafe,
      ambientIntensity: 0.58,
      sunColor: 0x7dd3fc,
      sunIntensity: 1.12,
      sunPos: [6, 32, 10],
    }),
    camera: buildDimensionCameraConfig('maluku-air'),
    treasureAnchors: buildDimensionTreasureAnchors('maluku-air', 'Dimensi Air'),
  }),

  'maluku-api': Object.freeze({
    id: 'maluku-api',
    boardKey: 'maluku-api',
    islandId: 'maluku',
    islandShortName: 'Maluku',
    islandName: 'Pulau Maluku',
    landmarkId: 'maluku-api',
    name: 'Dimensi Api',
    shortName: 'Dimensi Api',
    emoji: '🔥',
    elementName: 'Api',
    direction: 'Selatan',
    monumentTitle: 'Piramida Obor Abadi',
    subtitle: 'Pulau Maluku • Jantung Bintang & Bara 360° • 5 Dataran Terbang & Portal Acak',
    accentHex: '#fb7185',
    accentNum: 0xf97316,
    glowNum: 0xef4444,
    slabTopHex: 0x2c1317,
    slabRimHex: 0xf97316,
    slabRockHex: 0x16090c,
    particleColorHex: 0xfdba74,
    particleMode: 'fire-embers',
    atmosphere: Object.freeze({
      bgHex: 0x1f080a,
      hemiSky: 0xfdba74,
      hemiGround: 0x3b0a0a,
      hemiIntensity: 1.02,
      ambientColor: 0xfed7aa,
      ambientIntensity: 0.52,
      sunColor: 0xfb923c,
      sunIntensity: 1.25,
      sunPos: [12, 28, -14],
    }),
    camera: buildDimensionCameraConfig('maluku-api'),
    treasureAnchors: buildDimensionTreasureAnchors('maluku-api', 'Dimensi Api'),
  }),

  'maluku-angin': Object.freeze({
    id: 'maluku-angin',
    boardKey: 'maluku-angin',
    islandId: 'maluku',
    islandShortName: 'Maluku',
    islandName: 'Pulau Maluku',
    landmarkId: 'maluku-angin',
    name: 'Dimensi Angin',
    shortName: 'Dimensi Angin',
    emoji: '💨',
    elementName: 'Angin',
    direction: 'Barat',
    monumentTitle: 'Gerbang Kincir Cahaya',
    subtitle: 'Pulau Maluku • Pusaran Awan Perak 360° • 5 Dataran Terbang & Portal Acak',
    accentHex: '#7dd3fc',
    accentNum: 0xbae6fd,
    glowNum: 0x38bdf8,
    slabTopHex: 0xdbeafe,
    slabRimHex: 0x7dd3fc,
    slabRockHex: 0x64748b,
    particleColorHex: 0xffffff,
    particleMode: 'wind-streaks',
    atmosphere: Object.freeze({
      bgHex: 0x38618c,
      hemiSky: 0xf8fafc,
      hemiGround: 0x475569,
      hemiIntensity: 1.12,
      ambientColor: 0xf8fafc,
      ambientIntensity: 0.62,
      sunColor: 0xffffff,
      sunIntensity: 1.15,
      sunPos: [-16, 30, 14],
    }),
    camera: buildDimensionCameraConfig('maluku-angin'),
    treasureAnchors: buildDimensionTreasureAnchors('maluku-angin', 'Dimensi Angin'),
  }),

  'maluku-eter': Object.freeze({
    id: 'maluku-eter',
    boardKey: 'maluku-eter',
    islandId: 'maluku',
    islandShortName: 'Maluku',
    islandName: 'Pulau Maluku',
    landmarkId: 'maluku-eter',
    name: 'Dimensi Eter (Andromeda)',
    shortName: 'Dimensi Eter',
    emoji: '🌌',
    elementName: 'Eter',
    direction: 'Pusat / Zenith',
    monumentTitle: 'Cincin Kosmos Andromeda',
    subtitle: 'Pulau Maluku • Galaksi Spiral Andromeda 360° • 5 Dataran Terbang & Portal Acak',
    accentHex: '#c084fc',
    accentNum: 0xc084fc,
    glowNum: 0x9333ea,
    slabTopHex: 0x261547,
    slabRimHex: 0xc084fc,
    slabRockHex: 0x130926,
    particleColorHex: 0xe9d5ff,
    particleMode: 'ether-nebula',
    atmosphere: Object.freeze({
      bgHex: 0x050312,
      hemiSky: 0xd8b4fe,
      hemiGround: 0x1e1b4b,
      hemiIntensity: 0.98,
      ambientColor: 0xe9d5ff,
      ambientIntensity: 0.54,
      sunColor: 0xc4b5fd,
      sunIntensity: 1.12,
      sunPos: [0, 34, 12],
    }),
    camera: buildDimensionCameraConfig('maluku-eter'),
    treasureAnchors: buildDimensionTreasureAnchors('maluku-eter', 'Dimensi Eter'),
  }),
});

export function isValidDimensionId(rawId) {
  const clean = String(rawId || '').trim().toLowerCase();
  return Boolean(clean && Object.prototype.hasOwnProperty.call(DIMENSION_CONFIGS, clean));
}

export function getDimensionConfig(rawId) {
  const clean = String(rawId || '').trim().toLowerCase();
  return DIMENSION_CONFIGS[clean] || null;
}

export function getPlateauLayoutById(plateauId) {
  return PLATEAU_LAYOUT[plateauId] || PLATEAU_LAYOUT.center;
}

function registerDimensionInteractive(group, meta) {
  group.userData = {
    ...group.userData,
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
    }
  });

  return group;
}

function createFloatingPillSprite(text, accentHex = '#38bdf8', scaleX = 5.4, scaleY = 1.2) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 16;
  const y = 16;
  const w = canvas.width - 32;
  const h = canvas.height - 32;
  const r = 46;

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

  ctx.fillStyle = 'rgba(10, 15, 34, 0.86)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 2,
    maxWidth: canvas.width - 78,
    maxHeight: 74,
    baseFontSize: 38,
    minFontSize: 20,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: '#f8fafc',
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

function updateFloatingPillSprite(sprite, text, accentHex) {
  if (!sprite?.material?.map) return;
  const oldTex = sprite.material.map;
  const nextSprite = createFloatingPillSprite(text, accentHex, sprite.scale.x, sprite.scale.y);
  sprite.material.map = nextSprite.material.map;
  sprite.material.needsUpdate = true;
  oldTex.dispose();
  nextSprite.material.dispose();
}

/**
 * Tekstur partikel radial halus bersama (1× CanvasTexture dipakai ulang oleh 5 dimensi).
 */
function createSoftParticleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.42, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur Galaksi Spiral Andromeda prosedural beresolusi tinggi (untuk langit Dimensi Eter).
 */
function createAndromedaGalaxyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;

  // Halo nebula ungu-biru lembut di sekeliling galaksi
  const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
  halo.addColorStop(0.0, 'rgba(254, 249, 231, 0.95)');
  halo.addColorStop(0.14, 'rgba(233, 213, 255, 0.72)');
  halo.addColorStop(0.38, 'rgba(129, 140, 248, 0.34)');
  halo.addColorStop(0.72, 'rgba(88, 28, 135, 0.12)');
  halo.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 512, 512);

  // 4 lengan spiral logaritmik bercahaya dengan titik bintang & awan debu kosmos
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0, 0.58);
  ctx.rotate(-0.32);

  const armCount = 4;
  for (let arm = 0; arm < armCount; arm += 1) {
    const baseAngle = (arm * Math.PI * 2) / armCount;
    for (let step = 0; step < 96; step += 1) {
      const t = step / 95;
      const r = 14 + t * 212;
      const theta = baseAngle + t * 3.85;
      const px = Math.cos(theta) * r;
      const py = Math.sin(theta) * r;
      const puffR = 24 * (1 - t * 0.55) + 5;
      const alpha = (1 - t) * 0.22;

      const puff = ctx.createRadialGradient(px, py, 1, px, py, puffR);
      if (arm % 2 === 0) {
        puff.addColorStop(0, `rgba(196, 181, 253, ${alpha})`);
        puff.addColorStop(0.5, `rgba(96, 165, 250, ${alpha * 0.55})`);
      } else {
        puff.addColorStop(0, `rgba(245, 208, 254, ${alpha * 0.95})`);
        puff.addColorStop(0.5, `rgba(167, 139, 250, ${alpha * 0.5})`);
      }
      puff.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();

      // Simpul bintang kecil sepanjang lengan spiral
      if (step % 2 === 0) {
        const jitterX = Math.sin(step * 17.3 + arm * 5) * (5 + t * 14);
        const jitterY = Math.cos(step * 13.7 + arm * 3) * (5 + t * 14);
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - t * 0.72) * 0.85})`;
        ctx.beginPath();
        ctx.arc(px + jitterX, py + jitterY, 1.1 + (1 - t) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Inti galaksi terang keemasan-putih
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 56);
  core.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.32, 'rgba(254, 243, 199, 0.92)');
  core.addColorStop(0.68, 'rgba(216, 180, 254, 0.48)');
  core.addColorStop(1.0, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur Sky-Sphere murni 360° (tanpa garis horizon biasa) unik per elemen.
 */
function createPureElementSkyTexture(dimId) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (dimId === 'maluku-tanah') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#120905');
    grad.addColorStop(0.24, '#3b1d0c');
    grad.addColorStop(0.5, '#6b3410');
    grad.addColorStop(0.76, '#3f1e0b');
    grad.addColorStop(1.0, '#140904');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Lapisan strata ngarai batu bergelombang 360° & urat kristal amber menyala
    for (let band = 0; band < 12; band += 1) {
      const baseY = 20 + band * 19;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= 512; x += 16) {
        const wave = Math.sin((x / 512) * Math.PI * 4 + band * 0.9) * 7;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.strokeStyle =
        band % 3 === 0 ? 'rgba(251, 191, 36, 0.24)' : 'rgba(24, 12, 6, 0.34)';
      ctx.lineWidth = band % 3 === 0 ? 2.5 : 5;
      ctx.stroke();
    }
    // Urat akar kristal hangat berpendar di puncak kubah
    for (let i = 0; i < 16; i += 1) {
      const rx = (i / 16) * 512;
      const g = ctx.createRadialGradient(rx, 46 + (i % 3) * 18, 2, rx, 46 + (i % 3) * 18, 34);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
      g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - 36, 0, 72, 110);
    }
  } else if (dimId === 'maluku-air') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#67e8f9');
    grad.addColorStop(0.18, '#0891b2');
    grad.addColorStop(0.48, '#0e4f68');
    grad.addColorStop(0.78, '#062c43');
    grad.addColorStop(1.0, '#021726');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Berkas cahaya matahari menembus permukaan air dari puncak langit (caustic god-rays)
    for (let ray = 0; ray < 14; ray += 1) {
      const rx = (ray / 14) * 512 + 12;
      const rayGrad = ctx.createLinearGradient(rx, 0, rx + 26, 178);
      rayGrad.addColorStop(0, 'rgba(224, 242, 254, 0.34)');
      rayGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.14)');
      rayGrad.addColorStop(1, 'rgba(14, 116, 144, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx - 6, 0);
      ctx.lineTo(rx + 12, 0);
      ctx.lineTo(rx + 42, 180);
      ctx.lineTo(rx - 2, 180);
      ctx.closePath();
      ctx.fill();
    }

    // Riak arus air lembut melingkari 360°
    for (let w = 0; w < 9; w += 1) {
      const wy = 40 + w * 22;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = wy + Math.sin((x / 512) * Math.PI * 6 + w) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else if (dimId === 'maluku-api') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#fef08a');
    grad.addColorStop(0.12, '#f97316');
    grad.addColorStop(0.36, '#991b1b');
    grad.addColorStop(0.62, '#450a0a');
    grad.addColorStop(0.84, '#7c2d12');
    grad.addColorStop(1.0, '#1a0507');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Lidah plasma & kawah bara berpendar 360°
    for (let i = 0; i < 12; i += 1) {
      const px = (i / 12) * 512 + 18;
      const py = 128 + Math.sin(i * 1.4) * 38;
      const g = ctx.createRadialGradient(px, py, 4, px, py, 56);
      g.addColorStop(0, 'rgba(253, 186, 116, 0.36)');
      g.addColorStop(0.45, 'rgba(239, 68, 68, 0.18)');
      g.addColorStop(1, 'rgba(69, 10, 10, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - 60, py - 60, 120, 120);
    }
  } else if (dimId === 'maluku-angin') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#1e3a8a');
    grad.addColorStop(0.22, '#38bdf8');
    grad.addColorStop(0.5, '#e0f2fe');
    grad.addColorStop(0.75, '#7dd3fc');
    grad.addColorStop(1.0, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Pita pusaran awan putih-perak & garis arus angin 360°
    for (let i = 0; i < 18; i += 1) {
      const cx = (i * 47) % 512;
      const cy = 44 + ((i * 29) % 168);
      const rx = 56 + (i % 4) * 20;
      const ry = 12 + (i % 3) * 6;
      const cloud = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
      cloud.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      cloud.addColorStop(0.6, 'rgba(224, 242, 254, 0.14)');
      cloud.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cloud;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let s = 0; s < 10; s += 1) {
      const sy = 36 + s * 20;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = sy + Math.sin((x / 512) * Math.PI * 4 + s * 0.7) * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    // maluku-eter: kosmos akasa gelap + taburan bintang halus & kabut nebula ungu-indigo
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#09041f');
    grad.addColorStop(0.32, '#13072e');
    grad.addColorStop(0.54, '#090b24');
    grad.addColorStop(0.82, '#150832');
    grad.addColorStop(1.0, '#03020d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Pita nebula ungu-biru tipis
    for (let i = 0; i < 10; i += 1) {
      const nx = (i / 10) * 512 + 24;
      const ny = 112 + Math.sin(i * 0.9) * 44;
      const nGrad = ctx.createRadialGradient(nx, ny, 4, nx, ny, 68);
      nGrad.addColorStop(0, i % 2 === 0 ? 'rgba(168, 85, 247, 0.22)' : 'rgba(56, 189, 248, 0.16)');
      nGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = nGrad;
      ctx.fillRect(nx - 70, ny - 70, 140, 140);
    }

    // Bintang kecil deterministik
    let seed = 9187;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let s = 0; s < 260; s += 1) {
      const sx = rand() * 512;
      const sy = rand() * 256;
      const sr = 0.6 + rand() * 1.3;
      ctx.fillStyle = `rgba(248, 250, 252, ${0.35 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur lambang mistis / astral prosedural (yantra, bintang oktogram, sigil kosmos)
 * untuk pad perpindahan instan antar-dataran (BUKAN tabung teleportasi).
 */
function createAstralSigilTexture({ variant = 'yantra', accentHex = '#c084fc' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  // Pendar lembut dasar sigil
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
  glow.addColorStop(0, `${accentHex}55`);
  glow.addColorStop(0.55, `${accentHex}22`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = accentHex;
  ctx.fillStyle = '#f8fafc';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Cincin luar ganda astral
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawPolygon = (sides, radius, rotOffset = 0, lw = 3) => {
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let i = 0; i <= sides; i += 1) {
      const a = rotOffset + (i * Math.PI * 2) / sides;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };

  if (variant === 'yantra') {
    // Segitiga atas + segitiga bawah bertumpuk (Sri Yantra sederhana)
    drawPolygon(3, 82, -Math.PI / 2, 3.5);
    drawPolygon(3, 82, Math.PI / 2, 3.5);
    drawPolygon(3, 52, -Math.PI / 2, 2.2);
    drawPolygon(3, 52, Math.PI / 2, 2.2);
  } else if (variant === 'star8') {
    // Bintang oktogram (2 bujur sangkar berputar 45°)
    drawPolygon(4, 82, 0, 3.2);
    drawPolygon(4, 82, Math.PI / 4, 3.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.stroke();
  } else if (variant === 'sigil-return') {
    // Sigil gerbang pulang: belah ketupat + lingkaran dalam + 4 sinar mata angin
    drawPolygon(4, 86, 0, 3.5);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
      ctx.lineTo(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92);
      ctx.stroke();
    }
  } else {
    // Bintang 6 / Hexagram astral
    drawPolygon(6, 84, 0, 2.5);
    drawPolygon(3, 76, -Math.PI / 2, 3.2);
    drawPolygon(3, 76, Math.PI / 2, 3.2);
  }

  // Titik cahaya pusat (bindu)
  const bindu = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
  bindu.addColorStop(0, '#ffffff');
  bindu.addColorStop(0.55, accentHex);
  bindu.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bindu;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur pusaran portal langit identik ("Portal di dalam Portal").
 */
function createIdenticalSkyPortalTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  const bg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 122);
  bg.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  bg.addColorStop(0.25, 'rgba(196, 181, 253, 0.85)');
  bg.addColorStop(0.55, 'rgba(56, 189, 248, 0.45)');
  bg.addColorStop(0.85, 'rgba(99, 102, 241, 0.16)');
  bg.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Spiral astral identik 3 lengan
  for (let arm = 0; arm < 3; arm += 1) {
    const startA = (arm * Math.PI * 2) / 3;
    ctx.beginPath();
    for (let s = 0; s <= 40; s += 1) {
      const t = s / 40;
      const r = 10 + t * 96;
      const a = startA + t * 3.5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Membangun 1 dataran terbang datar terpisah (gaya Avatar / astral) tanpa jembatan.
 */
function buildFloatingPlateauMesh({
  x,
  z,
  radius,
  slabTopHex,
  slabRimHex,
  slabRockHex,
  walkableObjects,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Permukaan atas datar walkable (y = 0)
  const topSlab = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.96, 0.36, 12),
    new THREE.MeshStandardMaterial({ color: slabTopHex, roughness: 0.72 })
  );
  topSlab.position.y = -0.18;
  topSlab.userData.walkable = true;
  group.add(topSlab);
  walkableObjects.push(topSlab);

  // Cincin tepi berpendar tipis mengelilingi tepi dataran terbang
  const rimRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.06, 0.14, 6, 28),
    new THREE.MeshStandardMaterial({
      color: slabRimHex,
      emissive: slabRimHex,
      emissiveIntensity: 0.68,
      roughness: 0.3,
    })
  );
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = -0.04;
  group.add(rimRing);

  // Akar batu kerucut terbalik di bawah dataran terbang (melayang murni di udara)
  const underside = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.92, radius * 0.78, 9),
    new THREE.MeshStandardMaterial({ color: slabRockHex, roughness: 0.9 })
  );
  underside.rotation.x = Math.PI;
  underside.position.y = -0.36 - (radius * 0.78) / 2;
  group.add(underside);

  // 3 bongkahan batu melayang kecil di bawah tepian untuk kesan anti-gravitasi
  for (let i = 0; i < 3; i += 1) {
    const ang = i * ((Math.PI * 2) / 3) + 0.5;
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55 + (i % 2) * 0.25, 0),
      new THREE.MeshStandardMaterial({ color: slabRockHex, roughness: 0.85 })
    );
    chunk.position.set(
      Math.cos(ang) * (radius * 0.85),
      -2.2 - (i % 2) * 1.1,
      Math.sin(ang) * (radius * 0.85)
    );
    group.add(chunk);
  }

  return group;
}

/**
 * Membangun Monumen Simbol Elemen utama di Dataran Tengah (membuka papan 3 tab + CRUD Admin).
 */
function buildElementMonument(cfg) {
  const group = new THREE.Group();
  group.position.set(0, 0, -2.4);

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 2.05, 0.38, 10),
    new THREE.MeshStandardMaterial({ color: cfg.slabRockHex, roughness: 0.75 })
  );
  plinth.position.y = 0.19;
  group.add(plinth);

  const animatedParts = [];

  if (cfg.id === 'maluku-tanah') {
    // Monolit Batu / Tugu Prasasti berurat kristal emas
    const monolith = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 3.6, 0.82),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.76 })
    );
    monolith.position.y = 2.15;
    group.add(monolith);

    const crystalCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.92,
        roughness: 0.2,
      })
    );
    crystalCore.position.set(0, 2.65, 0.48);
    group.add(crystalCore);
    animatedParts.push({ obj: crystalCore, mode: 'spin-float', baseY: 2.65 });

    [-1.15, 1.15].forEach((cx, idx) => {
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 1.55, 5),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
        })
      );
      shard.position.set(cx, 1.1, idx === 0 ? 0.4 : -0.35);
      shard.rotation.z = idx === 0 ? 0.22 : -0.22;
      group.add(shard);
    });
  } else if (cfg.id === 'maluku-air') {
    // Cawan / Pilar Tirta Kaca berkilau cyan
    const chalice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.56, 2.65, 12),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.58,
        transparent: true,
        opacity: 0.85,
        roughness: 0.14,
      })
    );
    chalice.position.y = 1.65;
    group.add(chalice);

    const waterRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.11, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0xa5f3fc,
        emissive: 0x22d3ee,
        emissiveIntensity: 0.88,
      })
    );
    waterRing.rotation.x = Math.PI / 2;
    waterRing.position.y = 2.85;
    group.add(waterRing);
    animatedParts.push({ obj: waterRing, mode: 'spin-flat', baseY: 2.85 });

    const waterOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.92,
        roughness: 0.1,
      })
    );
    waterOrb.position.y = 3.55;
    group.add(waterOrb);
    animatedParts.push({ obj: waterOrb, mode: 'spin-float', baseY: 3.55 });
  } else if (cfg.id === 'maluku-api') {
    // Piramida Bara Obsidian & Obor Abadi
    const pyramid = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.85, 1.55, 4),
      new THREE.MeshStandardMaterial({ color: 0x1c1217, roughness: 0.65 })
    );
    pyramid.rotation.y = Math.PI / 4;
    pyramid.position.y = 1.15;
    group.add(pyramid);

    const flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.92, 2.45, 7),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xf97316,
        emissiveIntensity: 0.95,
      })
    );
    flameOuter.position.y = 3.05;
    group.add(flameOuter);
    animatedParts.push({ obj: flameOuter, mode: 'flame-pulse', baseY: 3.05 });

    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.5, 1.6, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.0,
      })
    );
    flameInner.position.y = 2.95;
    group.add(flameInner);
    animatedParts.push({ obj: flameInner, mode: 'spin-float', baseY: 2.95 });
  } else if (cfg.id === 'maluku-angin') {
    // Gerbang Lonceng & Kincir Cahaya
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.32,
      roughness: 0.3,
    });
    [-1.25, 1.25].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 3.1, 8), pillarMat);
      col.position.set(px, 1.9, 0);
      group.add(col);
    });

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.28, 0.14, 8, 26),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.78,
      })
    );
    arch.position.set(0, 2.95, 0);
    group.add(arch);

    const windmill = new THREE.Group();
    windmill.position.set(0, 2.95, 0.08);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.85,
    });
    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.02, 0.08), bladeMat);
      blade.position.set(Math.sin(ang) * 0.52, Math.cos(ang) * 0.52, 0);
      blade.rotation.z = -ang;
      windmill.add(blade);
    });
    group.add(windmill);
    animatedParts.push({ obj: windmill, mode: 'spin-z', baseY: 2.95 });
  } else {
    // maluku-eter: Cincin Kosmos & Bola Cahaya Tengah
    const gyroOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.1, 8, 28),
      new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 0.9,
      })
    );
    gyroOuter.position.y = 2.65;
    gyroOuter.rotation.x = 1.1;
    group.add(gyroOuter);
    animatedParts.push({ obj: gyroOuter, mode: 'gyro-a', baseY: 2.65 });

    const gyroInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.08, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x6366f1,
        emissiveIntensity: 0.85,
      })
    );
    gyroInner.position.y = 2.65;
    gyroInner.rotation.x = -0.85;
    group.add(gyroInner);
    animatedParts.push({ obj: gyroInner, mode: 'gyro-b', baseY: 2.65 });

    const coreOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xf5d0fe,
        emissive: 0xa855f7,
        emissiveIntensity: 1.0,
        roughness: 0.1,
      })
    );
    coreOrb.position.y = 2.65;
    group.add(coreOrb);
    animatedParts.push({ obj: coreOrb, mode: 'spin-float', baseY: 2.65 });
  }

  // Hitbox luas agar mudah diklik/tap di HP
  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.9, 4.4, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.y = 2.2;
  group.add(hitbox);

  const labelSprite = createFloatingPillSprite(
    `${cfg.emoji} ${cfg.monumentTitle}`,
    cfg.accentHex,
    5.6,
    1.18
  );
  labelSprite.position.set(0, 5.25, 0);
  tagClarityLabel(labelSprite, {
    isPortal: false,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 14.0,
    farDist: 18.0,
    nearMinOpacity: 0.16,
    farMinOpacity: 0.18,
  });
  group.add(labelSprite);

  registerDimensionInteractive(group, {
    id: `${cfg.id}-monument`,
    type: 'facility-board',
    boardKey: cfg.boardKey,
    initialTab: 'house',
    label: `${cfg.emoji} ${cfg.monumentTitle} (Tautan • Pin • Jejak)`,
    highlightColor: cfg.accentNum,
  });

  return { group, animatedParts, labelSprite };
}

/**
 * Membangun 1 pad lambang mistis / astral untuk perpindahan instan ke dataran tujuan.
 */
function buildAstralSigilPad({
  id,
  x,
  z,
  targetPlateauId,
  label,
  pillText,
  variant,
  accentHex,
  accentNum,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0.04, z);

  const sigilTex = createAstralSigilTexture({ variant, accentHex });
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 24),
    new THREE.MeshBasicMaterial({
      map: sigilTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  group.add(disc);

  // Hitbox rendah ramah jari di atas lambang astral
  const hitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.48, 1.25, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.y = 0.62;
  group.add(hitbox);

  // Geser label lambang astral menjauhi garis mata langsung (y ≈ 1.65) -> duduk rapi dekat alas sigil
  const pill = createFloatingPillSprite(pillText, accentHex, 3.35, 0.72);
  pill.position.set(0, 0.78, 0);
  tagClarityLabel(pill, {
    isPortal: false,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 13.5,
    farDist: 18.0,
    nearMinOpacity: 0.13,
    farMinOpacity: 0.14,
  });
  group.add(pill);

  registerDimensionInteractive(group, {
    id,
    type: 'dimension-pad',
    targetPlateauId,
    label,
    highlightColor: accentNum,
  });

  return { group, disc, sigilTex, pill };
}

/**
 * Membangun 1 sistem partikel elemen ringan (1 draw call `THREE.Points`).
 */
function buildElementParticles(cfg, sharedParticleTex) {
  const count = 128;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  let seed = cfg.id.length * 1337 + cfg.accentNum % 997;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const radius = 3.5 + rand() * 34;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -4 + rand() * 28;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    speeds[i] = 0.45 + rand() * 1.15;
    phases[i] = rand() * Math.PI * 2;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: cfg.particleColorHex,
    map: sharedParticleTex,
    size: cfg.particleMode === 'water-bubbles' ? 0.65 : cfg.particleMode === 'fire-embers' ? 0.56 : 0.52,
    transparent: true,
    opacity: cfg.particleMode === 'wind-streaks' ? 0.72 : 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  });

  const points = new THREE.Points(geom, mat);
  points.frustumCulled = false;

  function update(elapsedTime, delta) {
    const dt = Math.min(delta, 0.08);
    const posAttr = geom.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < count; i += 1) {
      const ix = i * 3;
      const iy = ix + 1;
      const iz = ix + 2;
      const sp = speeds[i];
      const ph = phases[i];

      if (cfg.particleMode === 'water-bubbles') {
        arr[iy] += dt * (1.25 * sp);
        arr[ix] += Math.sin(elapsedTime * 1.5 + ph) * dt * 0.45;
        if (arr[iy] > 24) arr[iy] = -5;
      } else if (cfg.particleMode === 'fire-embers') {
        arr[iy] += dt * (1.85 * sp);
        arr[ix] += Math.cos(elapsedTime * 2.1 + ph) * dt * 0.65;
        arr[iz] += Math.sin(elapsedTime * 1.9 + ph) * dt * 0.65;
        if (arr[iy] > 24) arr[iy] = -5;
      } else if (cfg.particleMode === 'wind-streaks') {
        arr[ix] += dt * (3.2 * sp);
        arr[iy] += Math.sin(elapsedTime * 1.6 + ph) * dt * 0.5;
        if (arr[ix] > 36) arr[ix] = -36;
      } else if (cfg.particleMode === 'earth-dust') {
        arr[iy] += Math.sin(elapsedTime * 0.8 + ph) * dt * 0.35;
        arr[ix] += Math.cos(elapsedTime * 0.5 + ph) * dt * 0.22;
      } else {
        // ether-nebula
        arr[iy] += Math.sin(elapsedTime * 0.7 + ph) * dt * 0.25;
        arr[iz] += Math.cos(elapsedTime * 0.45 + ph) * dt * 0.22;
      }
    }

    posAttr.needsUpdate = true;
  }

  return { points, update };
}

/**
 * Membangun 5 Portal Langit Identik di dalam 1 `THREE.Group` berotasi perlahan.
 * Urutan tujuan diacak (`shuffleSkyPortals`) setiap kali user masuk dimensi:
 * 4 menuju 4 dimensi elemen lain + 1 menuju Dunia Acak (`'random-world'`).
 */
function buildRotatingIdenticalSkyPortals(interactiveObjects) {
  const orbitGroup = new THREE.Group();
  orbitGroup.position.set(0, 22.5, 0);

  const portalTex = createIdenticalSkyPortalTexture();
  const portals = [];
  const orbitRadius = 16.5;

  for (let i = 0; i < 5; i += 1) {
    const angle = (i * Math.PI * 2) / 5;
    const portalGroup = new THREE.Group();
    portalGroup.position.set(Math.cos(angle) * orbitRadius, 0, Math.sin(angle) * orbitRadius);
    portalGroup.lookAt(0, 8, 0);

    // Cincin portal astral identik
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.2, 8, 26),
      new THREE.MeshStandardMaterial({
        color: 0xe9d5ff,
        emissive: 0x818cf8,
        emissiveIntensity: 0.92,
        roughness: 0.2,
        fog: false,
      })
    );
    portalGroup.add(ring);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.82, 0.08, 6, 28),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.78,
        fog: false,
      })
    );
    portalGroup.add(haloRing);

    const vortexDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.22, 24),
      new THREE.MeshBasicMaterial({
        map: portalTex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      })
    );
    portalGroup.add(vortexDisc);

    // Hitbox luas agar mudah diklik/tap dari bawah
    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 10, 8),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    portalGroup.add(hitbox);

    // Label IDENTIK untuk kelima portal agar tidak ketahuan mana yang menuju Dunia Acak
    const pill = createFloatingPillSprite('🌀 Portal Dimensi ?', '#a5b4fc', 4.6, 0.98);
    pill.position.set(0, -3.55, 0);
    tagClarityLabel(pill, {
      isPortal: true,
      closeDist: 3.2,
      idealNear: 5.0,
      idealFar: 32.0,
      farDist: 56.0,
      nearMinOpacity: 0.2,
      farMinOpacity: 0.22,
    });
    portalGroup.add(pill);

    registerDimensionInteractive(portalGroup, {
      id: `dimension-sky-portal-${i + 1}`,
      type: 'dimension-sky-portal',
      portalIndex: i,
      targetDestination: 'random-world',
      label: '🌀 Portal Dimensi Misterius (Tujuan Diacak)',
      highlightColor: 0xa5b4fc,
    });

    orbitGroup.add(portalGroup);
    interactiveObjects.push(portalGroup);
    portals.push({ group: portalGroup, vortexDisc, haloRing, pill });
  }

  function shuffleDestinations(activeDimId) {
    const otherDims = DIMENSION_IDS.filter((id) => id !== activeDimId);
    const pool = [...otherDims, 'random-world'];
    // Fisher-Yates shuffle tiap kali masuk dimensi
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    portals.forEach((p, idx) => {
      p.group.userData.targetDestination = pool[idx];
    });
  }

  return {
    orbitGroup,
    portals,
    shuffleDestinations,
    update(elapsedTime, delta) {
      orbitGroup.rotation.y += Math.min(delta, 0.08) * 0.16;
      portals.forEach((p, idx) => {
        p.vortexDisc.rotation.z = elapsedTime * 0.55 + idx;
        p.haloRing.scale.setScalar(1 + Math.sin(elapsedTime * 1.8 + idx) * 0.035);
      });
    },
    dispose() {
      portalTex.dispose();
    },
  };
}

/**
 * Membangun 1 dunia Dimensi Elemen lengkap (Sky-Sphere 360°, Partikel, 5 Dataran Terbang Terpisah,
 * Monumen Elemen, 3 Panggung Satelit, 8 Lambang Astral).
 */
function buildSingleDimensionWorld(cfg, sharedParticleTex, walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = `dimension-world-${cfg.id}`;
  group.visible = false;

  const disposables = [];
  const animatedParts = [];
  const sigilDiscs = [];
  const clarityLabels = [];

  // 1. Sky-Sphere Murni 360° (tanpa horizon daratan biasa)
  const skyTex = createPureElementSkyTexture(cfg.id);
  disposables.push(skyTex);
  const skySphere = new THREE.Mesh(
    new THREE.SphereGeometry(142, 28, 20),
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  group.add(skySphere);

  // Khusus Dimensi Eter: Galaksi Spiral Andromeda besar di puncak langit
  let andromedaMesh = null;
  if (cfg.id === 'maluku-eter') {
    const andromedaTex = createAndromedaGalaxyTexture();
    disposables.push(andromedaTex);
    andromedaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(118, 118),
      new THREE.MeshBasicMaterial({
        map: andromedaTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      })
    );
    andromedaMesh.position.set(0, 72, -10);
    andromedaMesh.rotation.x = Math.PI / 2 - 0.14;
    group.add(andromedaMesh);
  }

  // 2. Sistem Partikel Elemen Ringan (1 draw call THREE.Points)
  const particles = buildElementParticles(cfg, sharedParticleTex);
  group.add(particles.points);

  // 3. Bangun 5 Dataran Terbang Terpisah Total (0 jembatan, 0 garis penghubung)
  Object.values(PLATEAU_LAYOUT).forEach((plat) => {
    const platMesh = buildFloatingPlateauMesh({
      x: plat.x,
      z: plat.z,
      radius: plat.radius,
      slabTopHex: cfg.slabTopHex,
      slabRimHex: cfg.slabRimHex,
      slabRockHex: cfg.slabRockHex,
      walkableObjects,
    });
    group.add(platMesh);
  });

  // 4. Dataran Tengah: Monumen Simbol Elemen (Papan 3 Tab + CRUD Admin)
  const monument = buildElementMonument(cfg);
  group.add(monument.group);
  interactiveObjects.push(monument.group);
  animatedParts.push(...monument.animatedParts);
  clarityLabels.push(monument.labelSprite);

  // 4 Lambang Astral di tepi Dataran Tengah -> lompat instan ke 4 Dataran Satelit
  const centerPads = [
    {
      id: `${cfg.id}-pad-to-pin`,
      x: 0,
      z: -6.1,
      targetPlateauId: 'north-pin',
      label: '✨ Lambang Astral → Dataran Pin Pribadi',
      pillText: '📌 Ke Dataran Pin',
      variant: 'yantra',
    },
    {
      id: `${cfg.id}-pad-to-footprints`,
      x: 6.1,
      z: 0,
      targetPlateauId: 'east-footprints',
      label: '✨ Lambang Astral → Dataran Jejak Publik',
      pillText: '👣 Ke Dataran Jejak',
      variant: 'star8',
    },
    {
      id: `${cfg.id}-pad-to-exit`,
      x: 0,
      z: 6.1,
      targetPlateauId: 'south-exit',
      label: '✨ Lambang Astral → Dataran Gerbang Kembali',
      pillText: '🚪 Ke Gerbang Kembali',
      variant: 'sigil-return',
    },
    {
      id: `${cfg.id}-pad-to-observe`,
      x: -6.1,
      z: 0,
      targetPlateauId: 'west-observe',
      label: '✨ Lambang Astral → Dataran Observasi & Harta',
      pillText: '🔭 Ke Dataran Observasi',
      variant: 'hexagram',
    },
  ];
  centerPads.forEach((spec) => {
    const pad = buildAstralSigilPad({
      ...spec,
      accentHex: cfg.accentHex,
      accentNum: cfg.accentNum,
    });
    group.add(pad.group);
    interactiveObjects.push(pad.group);
    disposables.push(pad.sigilTex);
    sigilDiscs.push(pad.disc);
    clarityLabels.push(pad.pill);
  });

  // 5. Dataran Satelit Utara: Panggung 📌 Pin Pribadi + Sigil Kembali ke Tengah
  const pinGroup = new THREE.Group();
  pinGroup.position.set(0, 0, -25.8);
  const pinStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: cfg.slabRockHex, roughness: 0.72 })
  );
  pinStand.position.y = 0.62;
  pinGroup.add(pinStand);
  const pinCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.88,
    })
  );
  pinCrystal.position.y = 2.05;
  pinGroup.add(pinCrystal);
  animatedParts.push({ obj: pinCrystal, mode: 'spin-float', baseY: 2.05 });
  const pinHit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 3.2, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  pinHit.position.y = 1.6;
  pinGroup.add(pinHit);
  const pinLabel = createFloatingPillSprite('📌 Panggung Pin Pribadi', '#fbbf24', 4.5, 0.96);
  pinLabel.position.set(0, 3.55, 0);
  tagClarityLabel(pinLabel, {
    isPortal: false,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 14.0,
    farDist: 18.0,
    nearMinOpacity: 0.15,
    farMinOpacity: 0.16,
  });
  pinGroup.add(pinLabel);
  clarityLabels.push(pinLabel);
  registerDimensionInteractive(pinGroup, {
    id: `${cfg.id}-pin-podium`,
    type: 'facility-pin',
    boardKey: cfg.boardKey,
    initialTab: 'pins',
    label: `📌 Pin Pribadi di ${cfg.name}`,
    highlightColor: 0xfbbf24,
  });
  group.add(pinGroup);
  interactiveObjects.push(pinGroup);

  const pinReturnPad = buildAstralSigilPad({
    id: `${cfg.id}-pad-pin-back`,
    x: 0,
    z: -20.9,
    targetPlateauId: 'center',
    label: '✨ Lambang Astral → Kembali ke Dataran Utama',
    pillText: '✨ Ke Dataran Utama',
    variant: 'yantra',
    accentHex: cfg.accentHex,
    accentNum: cfg.accentNum,
  });
  group.add(pinReturnPad.group);
  interactiveObjects.push(pinReturnPad.group);
  disposables.push(pinReturnPad.sigilTex);
  sigilDiscs.push(pinReturnPad.disc);
  clarityLabels.push(pinReturnPad.pill);

  // 6. Dataran Satelit Timur: Panggung 👣 Jejak Publik + Sigil Kembali ke Tengah
  const footGroup = new THREE.Group();
  footGroup.position.set(25.8, 0, 0);
  const footStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 1.25, 8),
    new THREE.MeshStandardMaterial({ color: cfg.slabRockHex, roughness: 0.72 })
  );
  footStand.position.y = 0.62;
  footGroup.add(footStand);
  const footTablet = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.65, 1.35),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.48,
      roughness: 0.35,
    })
  );
  footTablet.position.y = 2.05;
  footGroup.add(footTablet);
  const footHit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 3.2, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  footHit.position.y = 1.6;
  footGroup.add(footHit);
  const footLabel = createFloatingPillSprite('👣 Panggung Jejak Publik', '#38bdf8', 4.5, 0.96);
  footLabel.position.set(0, 3.65, 0);
  tagClarityLabel(footLabel, {
    isPortal: false,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 14.0,
    farDist: 18.0,
    nearMinOpacity: 0.15,
    farMinOpacity: 0.16,
  });
  footGroup.add(footLabel);
  clarityLabels.push(footLabel);
  registerDimensionInteractive(footGroup, {
    id: `${cfg.id}-footprints-podium`,
    type: 'facility-footprints',
    boardKey: cfg.boardKey,
    initialTab: 'footprints',
    label: `👣 Jejak Publik di ${cfg.name}`,
    highlightColor: 0x38bdf8,
  });
  group.add(footGroup);
  interactiveObjects.push(footGroup);

  const footReturnPad = buildAstralSigilPad({
    id: `${cfg.id}-pad-foot-back`,
    x: 20.9,
    z: 0,
    targetPlateauId: 'center',
    label: '✨ Lambang Astral → Kembali ke Dataran Utama',
    pillText: '✨ Ke Dataran Utama',
    variant: 'star8',
    accentHex: cfg.accentHex,
    accentNum: cfg.accentNum,
  });
  group.add(footReturnPad.group);
  interactiveObjects.push(footReturnPad.group);
  disposables.push(footReturnPad.sigilTex);
  sigilDiscs.push(footReturnPad.disc);
  clarityLabels.push(footReturnPad.pill);

  // 7. Dataran Satelit Selatan: 🚪 Gerbang Kembali + Sigil Kembali ke Tengah
  const exitGroup = new THREE.Group();
  exitGroup.position.set(0, 0, 26.2);
  const gatePillarMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: cfg.glowNum,
    emissiveIntensity: 0.28,
    roughness: 0.45,
  });
  [-1.35, 1.35].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.4, 0.38), gatePillarMat);
    col.position.set(px, 1.7, 0);
    exitGroup.add(col);
  });
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.36, 0.46), gatePillarMat);
  gateBeam.position.set(0, 3.45, 0);
  exitGroup.add(gateBeam);

  const gateCurtain = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 3.05),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  gateCurtain.position.set(0, 1.65, 0);
  exitGroup.add(gateCurtain);

  const exitHit = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 3.8, 1.6),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  exitHit.position.set(0, 1.9, 0);
  exitGroup.add(exitHit);

  const exitLabelSprite = createFloatingPillSprite('↩ Gerbang Kembali (Pulau Maluku)', '#34d399', 5.2, 1.06);
  exitLabelSprite.position.set(0, 4.55, 0);
  tagClarityLabel(exitLabelSprite, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 14.0,
    farDist: 18.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.2,
  });
  exitGroup.add(exitLabelSprite);
  clarityLabels.push(exitLabelSprite);

  registerDimensionInteractive(exitGroup, {
    id: `${cfg.id}-exit-gate`,
    type: 'dimension-exit',
    targetIslandId: 'maluku',
    label: '↩ Gerbang Kembali ke Pulau Maluku / Lokasi Asal',
    highlightColor: 0x34d399,
  });
  group.add(exitGroup);
  interactiveObjects.push(exitGroup);

  const exitReturnPad = buildAstralSigilPad({
    id: `${cfg.id}-pad-exit-back`,
    x: 0,
    z: 20.9,
    targetPlateauId: 'center',
    label: '✨ Lambang Astral → Kembali ke Dataran Utama',
    pillText: '✨ Ke Dataran Utama',
    variant: 'sigil-return',
    accentHex: cfg.accentHex,
    accentNum: cfg.accentNum,
  });
  group.add(exitReturnPad.group);
  interactiveObjects.push(exitReturnPad.group);
  disposables.push(exitReturnPad.sigilTex);
  sigilDiscs.push(exitReturnPad.disc);
  clarityLabels.push(exitReturnPad.pill);

  // 8. Dataran Satelit Barat: 🔭 Panggung Observasi & Titik Harta Karun + Sigil Kembali ke Tengah
  const obsGroup = new THREE.Group();
  obsGroup.position.set(-25.8, 0, 0);
  const obsBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.25, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: cfg.slabRockHex, roughness: 0.72 })
  );
  obsBase.position.y = 0.36;
  obsGroup.add(obsBase);

  const obsRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.08, 6, 20),
    new THREE.MeshStandardMaterial({
      color: cfg.accentNum,
      emissive: cfg.glowNum,
      emissiveIntensity: 0.85,
    })
  );
  obsRing.position.y = 1.65;
  obsRing.rotation.x = 0.65;
  obsGroup.add(obsRing);
  animatedParts.push({ obj: obsRing, mode: 'gyro-a', baseY: 1.65 });

  const obsLabel = createFloatingPillSprite('🔭 Panggung Observasi 360°', cfg.accentHex, 4.5, 0.94);
  obsLabel.position.set(0, 3.35, 0);
  tagClarityLabel(obsLabel, {
    isPortal: false,
    closeDist: 3.2,
    idealNear: 4.0,
    idealFar: 14.0,
    farDist: 18.0,
    nearMinOpacity: 0.15,
    farMinOpacity: 0.16,
  });
  obsGroup.add(obsLabel);
  clarityLabels.push(obsLabel);
  group.add(obsGroup);

  const obsReturnPad = buildAstralSigilPad({
    id: `${cfg.id}-pad-obs-back`,
    x: -20.9,
    z: 0,
    targetPlateauId: 'center',
    label: '✨ Lambang Astral → Kembali ke Dataran Utama',
    pillText: '✨ Ke Dataran Utama',
    variant: 'hexagram',
    accentHex: cfg.accentHex,
    accentNum: cfg.accentNum,
  });
  group.add(obsReturnPad.group);
  interactiveObjects.push(obsReturnPad.group);
  disposables.push(obsReturnPad.sigilTex);
  sigilDiscs.push(obsReturnPad.disc);
  clarityLabels.push(obsReturnPad.pill);

  return {
    group,
    skySphere,
    exitLabelSprite,
    clarityLabels,
    setReturnLabel(text) {
      updateFloatingPillSprite(exitLabelSprite, text || '↩ Gerbang Kembali (Pulau Maluku)', '#34d399');
    },
    update(elapsedTime, delta) {
      particles.update(elapsedTime, delta);
      if (andromedaMesh) {
        andromedaMesh.rotation.z = elapsedTime * 0.025;
      }
      for (const part of animatedParts) {
        if (part.mode === 'spin-float') {
          part.obj.rotation.y = elapsedTime * 0.9;
          part.obj.position.y = part.baseY + Math.sin(elapsedTime * 2.1) * 0.14;
        } else if (part.mode === 'spin-flat') {
          part.obj.rotation.z = elapsedTime * 0.65;
        } else if (part.mode === 'spin-z') {
          part.obj.rotation.z = -elapsedTime * 1.15;
        } else if (part.mode === 'flame-pulse') {
          const s = 1 + Math.sin(elapsedTime * 4.2) * 0.06;
          part.obj.scale.set(s, 1 + Math.cos(elapsedTime * 3.8) * 0.09, s);
        } else if (part.mode === 'gyro-a') {
          part.obj.rotation.y = elapsedTime * 0.55;
          part.obj.rotation.z = elapsedTime * 0.35;
        } else if (part.mode === 'gyro-b') {
          part.obj.rotation.y = -elapsedTime * 0.72;
          part.obj.rotation.x = -0.85 + Math.sin(elapsedTime * 0.6) * 0.18;
        }
      }
      for (let i = 0; i < sigilDiscs.length; i += 1) {
        sigilDiscs[i].rotation.z = elapsedTime * 0.32 * (i % 2 === 0 ? 1 : -1);
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

function createDimensionStepTrailPool(scene, poolSize = 12) {
  const chevron = new THREE.Shape();
  chevron.moveTo(0, 0.22);
  chevron.lineTo(0.2, -0.1);
  chevron.lineTo(0.11, -0.16);
  chevron.lineTo(0, 0.04);
  chevron.lineTo(-0.11, -0.16);
  chevron.lineTo(-0.2, -0.1);
  chevron.closePath();

  const sharedGeometry = new THREE.ShapeGeometry(chevron);
  sharedGeometry.rotateX(Math.PI / 2);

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
      duration: 3.2,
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
    if (dist < 0.8) return;

    const startOffset = Math.min(0.75, dist * 0.22);
    const endOffset = Math.min(0.55, dist * 0.18);
    const usableDist = Math.max(0.35, dist - startOffset - endOffset);
    const count = Math.min(poolSize, Math.max(2, Math.floor(usableDist / 1.0) + 1));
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
      item.delay = i * 0.055;
      item.age = 0;
      item.duration = 3.2;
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
      let opacity;
      if (progress < 0.08) {
        opacity = (progress / 0.08) * 0.88;
      } else if (progress < 0.34) {
        opacity = 0.88;
      } else {
        opacity = (1 - (progress - 0.34) / 0.66) * 0.88;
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

function createDimensionTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.4, 24),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.13, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.y = 0.01;
  group.add(dot);

  group.position.y = 0.08;
  group.visible = false;
  return group;
}

function createDimensionPlayerPion() {
  const group = new THREE.Group();

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.48, 24), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.08;
  group.add(baseRing);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.52,
    roughness: 0.24,
    depthWrite: false,
  });
  const pedestal = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 6), bodyMat);
  pedestal.position.y = 0.48;
  group.add(pedestal);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.72,
    roughness: 0.18,
    depthWrite: false,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
  crystal.position.y = 1.08;
  group.add(crystal);

  // Halo luar tipis khusus agar pion 3D langsung terbaca dari kamera Mode Atas yang tinggi
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const beaconRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.92, 24), beaconMat);
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.075;
  group.add(beaconRing);

  group.position.set(0, 0, 4.6);
  group.visible = false;
  group.userData = {
    baseRing,
    pedestal,
    crystal,
    beaconRing,
    ringMat,
    bodyMat,
    crystalMat,
    beaconMat,
  };
  return group;
}

export function createDimensionScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050312);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    340
  );
  // Wajib YXZ (yaw dulu baru pitch) agar drag atas-bawah 100% identik dengan Rumah Memori standar di semua arah hadap
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.7, 4.6);

  const hemiLight = new THREE.HemisphereLight(0xd8b4fe, 0x1e1b4b, 1.0);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfef3c7, 1.15);
  sunLight.position.set(12, 30, 12);
  scene.add(sunLight);

  // Penanda tujuan Tap-to-Go & jejak panah berjalan (konsisten dengan scene.js & cosmos-scenes.js)
  const tapMarker = createDimensionTapMarker();
  scene.add(tapMarker);

  const stepTrail = createDimensionStepTrailPool(scene, 12);

  // Pion 3D pemain (selalu mengikuti posisi berdiri di Mode Jalan & makin menonjol di Mode Atas)
  const playerPion = createDimensionPlayerPion();
  scene.add(playerPion);

  const walkableObjects = [];
  const interactiveObjects = [];
  const obstacleObjects = [];

  const sharedParticleTex = createSoftParticleTexture();
  const skyPortals = buildRotatingIdenticalSkyPortals(interactiveObjects);
  scene.add(skyPortals.orbitGroup);
  const skyPortalPills = skyPortals.portals.map((p) => p.pill).filter(Boolean);

  const worlds = {};
  DIMENSION_IDS.forEach((dimId) => {
    const cfg = DIMENSION_CONFIGS[dimId];
    const built = buildSingleDimensionWorld(
      cfg,
      sharedParticleTex,
      walkableObjects,
      interactiveObjects
    );
    worlds[dimId] = built;
    const fill = createDimensionWorldFill(dimId);
    built.group.add(fill.group);
    built.ambientFill = fill;
    scene.add(built.group);
  });

  // Properti Perburuan Harta Karun modular di Panca Dimensi
  const treasureProps = createTreasurePropManager(
    scene,
    interactiveObjects,
    registerDimensionInteractive
  );

  // Properti 3D Portabel Perburuan 13 Benda Anomali (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(
    scene,
    interactiveObjects,
    registerDimensionInteractive
  );

  // Properti 3D Portabel Suaka Yantra Tahap 3 (v2.6 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(
    scene,
    interactiveObjects,
    registerDimensionInteractive
  );

  // 3 Gerbang Navigasi Pulau: ↩ Peta 3D Pulau & ◀ / ▶ Pindah Spot Melingkar 360° (v2.6.3)
  const islandNavPortals = createIslandNavPortals(
    scene,
    interactiveObjects,
    registerDimensionInteractive,
    { prefix: 'dimension' }
  );

  // Benda Mikro Tersamar menuju Dimensi Peristirahatan (v2.9.4 — 1 dimensi & 1 titik acak per sesi, 0 DB)
  const restShardGroup = new THREE.Group();
  restShardGroup.name = 'hidden-rest-micro-shard';
  const restShardGeo = new THREE.OctahedronGeometry(0.14, 0);
  const restShardMat = new THREE.MeshStandardMaterial({
    color: 0x6b4528,
    emissive: 0x78350f,
    emissiveIntensity: 0.16,
    transparent: true,
    opacity: 0.64,
    roughness: 0.6,
    metalness: 0.12,
  });
  const restShardMesh = new THREE.Mesh(restShardGeo, restShardMat);
  restShardMesh.scale.set(0.84, 1.32, 0.84);
  restShardGroup.add(restShardMesh);

  // Cincin pendar mikro ultra-samar agar tetap tersamar menyatu palet latar
  const restShardWhisperGeo = new THREE.RingGeometry(0.14, 0.21, 14);
  const restShardWhisperMat = new THREE.MeshBasicMaterial({
    color: 0x6b4528,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const restShardWhisper = new THREE.Mesh(restShardWhisperGeo, restShardWhisperMat);
  restShardWhisper.rotation.x = -Math.PI / 2;
  restShardWhisper.position.y = -0.15;
  restShardGroup.add(restShardWhisper);

  // Hitbox transparan DoubleSide lega (~0.42 m) ramah layar sentuh HP walau visualnya mikro
  const restShardHitboxGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const restShardHitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const restShardHitbox = new THREE.Mesh(restShardHitboxGeo, restShardHitboxMat);
  restShardGroup.add(restShardHitbox);

  registerDimensionInteractive(restShardGroup, {
    id: 'dimension-rest-micro-shard',
    type: 'dimension-rest-shard',
    label: '✧ Serpihan Sunyi Tersamar',
    highlightColor: 0xfef3c7,
  });
  restShardGroup.visible = false;
  scene.add(restShardGroup);
  interactiveObjects.push(restShardGroup);

  let activeDimensionId = '';
  let activePlateauId = 'center';
  let isTopView = false;
  let restShardAllowed = true;
  let restShardPlacement = null;

  function applyRestShardStyleAndVisibility() {
    if (!restShardPlacement) {
      restShardGroup.visible = false;
      return;
    }
    const spec = HIDDEN_REST_SHARD_SPECS[restShardPlacement.dimensionId];
    if (!spec) {
      restShardGroup.visible = false;
      return;
    }

    const scaleRatio = (spec.radius || 0.14) / 0.14;
    restShardMesh.scale.set(0.84 * scaleRatio, 1.32 * scaleRatio, 0.84 * scaleRatio);
    restShardMat.color.setHex(spec.colorHex);
    restShardMat.emissive.setHex(spec.emissiveHex);
    restShardMat.emissiveIntensity = spec.emissiveIntensity;
    restShardMat.opacity = spec.opacity;
    restShardMat.roughness = spec.roughness;
    restShardWhisperMat.color.setHex(spec.colorHex);
    restShardMesh.userData.baseEmissive = new THREE.Color(spec.emissiveHex);
    restShardMesh.userData.baseEmissiveIntensity = spec.emissiveIntensity;

    const [sx, sy, sz] = restShardPlacement.spot.position;
    restShardGroup.position.set(sx, sy, sz);
    restShardGroup.userData.targetDimensionId = restShardPlacement.dimensionId;
    restShardGroup.userData.plateauId = restShardPlacement.spot.plateauId;
    restShardGroup.visible = Boolean(
      restShardAllowed && activeDimensionId && activeDimensionId === restShardPlacement.dimensionId
    );
  }

  function rerollRestShard({ avoidPrevious = true } = {}) {
    const prevKey = restShardPlacement
      ? `${restShardPlacement.dimensionId}:${restShardPlacement.spot.id}`
      : '';
    let chosenDimId = DIMENSION_IDS[Math.floor(Math.random() * DIMENSION_IDS.length)];
    let spec = HIDDEN_REST_SHARD_SPECS[chosenDimId];
    let chosenSpot = spec.spots[Math.floor(Math.random() * spec.spots.length)];

    if (avoidPrevious && prevKey && `${chosenDimId}:${chosenSpot.id}` === prevKey) {
      const altDims = DIMENSION_IDS.filter((id) => id !== restShardPlacement.dimensionId);
      chosenDimId = altDims[Math.floor(Math.random() * altDims.length)] || chosenDimId;
      spec = HIDDEN_REST_SHARD_SPECS[chosenDimId];
      chosenSpot = spec.spots[Math.floor(Math.random() * spec.spots.length)];
    }

    restShardPlacement = {
      dimensionId: chosenDimId,
      spot: chosenSpot,
      camouflageLabel: spec.camouflageLabel,
      radius: spec.radius,
    };
    applyRestShardStyleAndVisibility();
    return getRestShardInfo();
  }

  function setRestShardAllowed(allowed) {
    restShardAllowed = Boolean(allowed);
    applyRestShardStyleAndVisibility();
  }

  function getRestShardInfo() {
    if (!restShardPlacement) return null;
    const cfg = DIMENSION_CONFIGS[restShardPlacement.dimensionId];
    return {
      dimensionId: restShardPlacement.dimensionId,
      dimensionName: cfg?.name || restShardPlacement.dimensionId,
      dimensionEmoji: cfg?.emoji || '✨',
      plateauId: restShardPlacement.spot.plateauId,
      plateauLabel: restShardPlacement.spot.plateauLabel,
      spotId: restShardPlacement.spot.id,
      position: [...restShardPlacement.spot.position],
      camouflageLabel: restShardPlacement.camouflageLabel,
      radius: restShardPlacement.radius,
      allowed: restShardAllowed,
      visible: restShardGroup.visible,
    };
  }

  // Acak 1 dimensi target & 1 titik tersembunyi untuk sesi ini (0 DB)
  rerollRestShard({ avoidPrevious: false });

  function applyPionStyle(droneView) {
    const ud = playerPion.userData;
    if (!ud?.ringMat) return;
    if (droneView) {
      ud.ringMat.opacity = 0.96;
      ud.bodyMat.opacity = 0.92;
      ud.crystalMat.opacity = 0.98;
      ud.beaconMat.opacity = 0.72;
      playerPion.scale.setScalar(1.45);
    } else {
      ud.ringMat.opacity = 0.62;
      ud.bodyMat.opacity = 0.45;
      ud.crystalMat.opacity = 0.55;
      ud.beaconMat.opacity = 0.0;
      playerPion.scale.setScalar(0.92);
    }
  }

  function applyAtmosphere(cfg) {
    const atmo = cfg.atmosphere;
    scene.background.setHex(atmo.bgHex);
    hemiLight.color.setHex(atmo.hemiSky);
    hemiLight.groundColor.setHex(atmo.hemiGround);
    hemiLight.intensity = atmo.hemiIntensity;
    ambientLight.color.setHex(atmo.ambientColor);
    ambientLight.intensity = atmo.ambientIntensity;
    sunLight.color.setHex(atmo.sunColor);
    sunLight.intensity = atmo.sunIntensity;
    sunLight.position.set(atmo.sunPos[0], atmo.sunPos[1], atmo.sunPos[2]);
  }

  function setActiveDimension(dimId, { returnLabel = '' } = {}) {
    const cfg = getDimensionConfig(dimId);
    if (!cfg) return null;

    activeDimensionId = cfg.id;
    activePlateauId = 'center';

    Object.entries(worlds).forEach(([id, world]) => {
      world.group.visible = id === cfg.id;
    });
    skyPortals.orbitGroup.visible = true;
    // Acak urutan tujuan ke-5 portal langit setiap kali masuk dimensi!
    skyPortals.shuffleDestinations(cfg.id);

    if (worlds[cfg.id]) {
      worlds[cfg.id].setReturnLabel(returnLabel || '↩ Gerbang Kembali (Pulau Maluku)');
    }

    const centerPlat = PLATEAU_LAYOUT.center;
    playerPion.position.set(centerPlat.landingPos.x, 0, centerPlat.landingPos.z);
    playerPion.visible = true;
    applyPionStyle(isTopView);
    stepTrail.clear();
    tapMarker.visible = false;

    applyAtmosphere(cfg);
    applyRestShardStyleAndVisibility();
    return cfg;
  }

  function setActivePlateau(plateauId) {
    const plat = getPlateauLayoutById(plateauId);
    activePlateauId = plat.id;
    playerPion.position.set(plat.landingPos.x, 0, plat.landingPos.z);
    if (activeDimensionId) {
      playerPion.visible = true;
    }
    stepTrail.clear();
    return plat;
  }

  function getActivePlateauId() {
    return activePlateauId;
  }

  function getActivePlateauMeta() {
    return getPlateauLayoutById(activePlateauId);
  }

  function setReturnLabel(text) {
    if (activeDimensionId && worlds[activeDimensionId]) {
      worlds[activeDimensionId].setReturnLabel(text);
    }
  }

  function hideAll() {
    activeDimensionId = '';
    Object.values(worlds).forEach((w) => {
      w.group.visible = false;
    });
    skyPortals.orbitGroup.visible = false;
    tapMarker.visible = false;
    stepTrail.clear();
    playerPion.visible = false;
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
    islandNavPortals.configure({ visible: false });
    restShardGroup.visible = false;
  }

  function setTopViewMode(isTop) {
    isTopView = Boolean(isTop);
    if (activeDimensionId) {
      playerPion.visible = true;
      applyPionStyle(isTopView);
    }
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isTopView = Boolean(isDroneView);
    playerPion.position.set(x, floorY, z);
    if (activeDimensionId) {
      playerPion.visible = true;
    }
    applyPionStyle(isTopView);
  }

  function update(elapsedTime, delta, { isIdle = false, isWalking = false } = {}) {
    if (!activeDimensionId) return;
    stepTrail.update(delta);

    // Smart Eco Mode: jeda penuh rotasi 5 portal langit, partikel elemen, & kalkulasi opasitas label saat idle > 6 detik
    if (isIdle) return;

    const activeWorld = worlds[activeDimensionId];
    if (activeWorld) {
      activeWorld.update(elapsedTime, delta);
      activeWorld.ambientFill?.update(elapsedTime, delta, { isIdle });
      updateLabelClarity(activeWorld.clarityLabels, camera, delta, {
        isWalking,
        isIdle,
        isTopView,
      });
    }
    updateLabelClarity(skyPortalPills, camera, delta, {
      isWalking,
      isIdle,
      isTopView,
    });
    skyPortals.update(elapsedTime, delta);
    islandNavPortals.update(elapsedTime, { isIdle });
    treasureProps.update(elapsedTime);
    anomalyProp.update(elapsedTime, { isIdle });
    yantraProp.update(elapsedTime, { isIdle });

    if (restShardGroup.visible) {
      restShardMesh.rotation.y = elapsedTime * 0.45;
      restShardMesh.position.y = Math.sin(elapsedTime * 1.45) * 0.032;
    }

    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }

    if (playerPion.visible && playerPion.userData?.crystal) {
      const pud = playerPion.userData;
      pud.crystal.position.y = 1.08 + Math.sin(elapsedTime * 2.8) * 0.08;
      pud.crystal.rotation.y = elapsedTime * 1.4;
      const ringScale = 1 + Math.sin(elapsedTime * 3.0) * 0.08;
      pud.baseRing.scale.set(ringScale, ringScale, 1);
      if (isTopView && pud.beaconRing) {
        const bScale = 1 + Math.sin(elapsedTime * 2.4) * 0.12;
        pud.beaconRing.scale.set(bScale, bScale, 1);
      }
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize);

  function dispose() {
    window.removeEventListener('resize', handleResize);
    sharedParticleTex.dispose();
    skyPortals.dispose();
    stepTrail.dispose();
    Object.values(worlds).forEach((w) => {
      w.ambientFill?.dispose();
      w.dispose();
    });
    treasureProps.dispose?.();
    anomalyProp.dispose();
    yantraProp.dispose();
    islandNavPortals.dispose();
    restShardGeo.dispose();
    restShardMat.dispose();
    restShardWhisperGeo.dispose();
    restShardWhisperMat.dispose();
    restShardHitboxGeo.dispose();
    restShardHitboxMat.dispose();
  }

  return {
    scene,
    camera,
    atmosphereHandles: {
      scene,
      hemiLight,
      ambientLight,
      sunLight,
      skyRadius: 140,
      getSkyObjects: () => Object.values(worlds).map((w) => w.skySphere).filter(Boolean),
    },
    tapMarker,
    walkableObjects,
    interactiveObjects,
    obstacleObjects,
    setActiveDimension,
    setActivePlateau,
    getActivePlateauId,
    getActivePlateauMeta,
    setReturnLabel,
    setTopViewMode,
    setPlayerPionPosition,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    setTreasureDisplay: treasureProps.setDisplay,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    setYantraDisplay: yantraProp.setDisplay,
    getYantraWorldPosition: yantraProp.getWorldPosition,
    setIslandNavPortals: islandNavPortals.configure,
    setRestShardAllowed,
    rerollRestShard,
    getRestShardInfo,
    hideAll,
    update,
    dispose,
  };
}
