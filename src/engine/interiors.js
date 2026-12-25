/**
 * Mesin Interior Modular 3D Ringan — Rumah Memori 3D (Fase v1.6b & v1.7a).
 *
 * Prinsip Desain (setara ringannya dengan `src/engine/spots.js`):
 * - 100% geometri dasar Three.js + CanvasTexture prosedural (tanpa .glb, 0 beban DB).
 * - Memiliki `THREE.Scene` & `THREE.PerspectiveCamera` terisolasi penuh (background,
 *   fog, lighting, dan grup 3D tersendiri) sehingga 0 beban FPS saat berada di luar
 *   ruangan serta bebas kebocoran atmosfer antar Rumah ↔ Interior ↔ Pulau ↔ Spot.
 * - Seluruh papan nama & label menggunakan `drawFittedSignText` (auto-wrap maks. 2 baris,
 *   auto-shrink, padding aman >= 10%, elipsis otomatis).
 * - Menyediakan array `treasureAnchors` modular & plafon cutaway otomatis saat Mode Atas.
 *
 * 7 Template Modular:
 * 1. `interior-kamar`       — Tema `standar`: Kamar Tidur & Meja Belajar
 * 2. `interior-bunker`      — Tema `gua-basement`: Ruang Bunker / Lab Bawah Tanah
 * 3. `interior-kapal`       — Tema `perahu-laut`: Kabin Nakhoda Kayu
 * 4. `interior-kapsul`      — Tema `bawah-air`: Kapsul Riset Laut Dalam
 * 5. `interior-kabin-langit`— Tema `balon-angkasa`: Dek Kontrol / Kabin Langit
 * 6. `interior-orbit`       — Tema `luar-angkasa`: Kabin Stasiun Orbit
 * 7. `interior-cinema`      — Landmark Pulau (varian: `cinema`, `arcade`, `lentera`)
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';
import {
  createSecretTunnelDoorProp,
  getSecretTunnelTargetsFor,
} from './secret-tunnels.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import { createTreasurePropManager } from './treasure-props.js';

export const THEME_TO_INTERIOR_TEMPLATE = Object.freeze({
  standar: 'interior-kamar',
  'gua-basement': 'interior-gua',
  'perahu-laut': 'interior-kapal',
  'bawah-air': 'interior-bawah-air',
  'balon-angkasa': 'interior-balon',
  'luar-angkasa': 'interior-orbit',
});

const INTERIOR_TEMPLATE_ALIASES = Object.freeze({
  'interior-bunker': 'interior-gua',
  'interior-kapsul': 'interior-bawah-air',
  'interior-kabin-langit': 'interior-balon',
});

export const ROOM_INTERIOR_TEMPLATE_IDS = Object.freeze([
  'interior-kamar',
  'interior-kelas',
  'interior-loker',
  'interior-gua',
  'interior-kapal',
  'interior-bawah-air',
  'interior-balon',
  'interior-orbit',
]);

export function resolveInteriorTemplateId(templateId = 'interior-kamar') {
  const clean = String(templateId || 'interior-kamar').trim().toLowerCase();
  return INTERIOR_TEMPLATE_ALIASES[clean] || clean;
}

export function getInteriorTemplateForTheme(themeId = 'standar') {
  const clean = String(themeId || 'standar').trim().toLowerCase();
  return THEME_TO_INTERIOR_TEMPLATE[clean] || 'interior-kamar';
}

export function isRoomInteriorTemplate(templateId) {
  return ROOM_INTERIOR_TEMPLATE_IDS.includes(resolveInteriorTemplateId(templateId));
}

export const INTERIOR_CINEMA_VARIANTS = Object.freeze({
  cinema: Object.freeze({
    id: 'cinema',
    templateId: 'interior-cinema',
    name: 'Gedung Cinema / Teater',
    shortName: 'Gedung Cinema',
    emoji: '🎬',
    screenTitle: 'LAYAR UTAMA CINEMA CCL',
    screenSubtitle: 'Video, Playlist & YouTube • Klik untuk Putar di Sini',
    screenPrompt: '🎬 Layar Utama Cinema (Koleksi CCL)',
    pinPrompt: '📌 Papan Pin Cinema',
    accentHex: '#f43f5e',
    accentInt: 0xf43f5e,
    secondaryHex: '#fbbf24',
    secondaryInt: 0xfbbf24,
    wallColor: 0x1e1624,
    panelColor: 0x3b1224,
    floorColor: 0x26131c,
    carpetColor: 0x7f1d1d,
    trimColor: 0xd97706,
    seatColor: 0x991b1b,
    bgHex: '#0b0914',
    fogHex: '#0b0914',
    fogDensity: 0.022,
    hemiSky: 0xfda4af,
    hemiGround: 0x1f1221,
    hemiIntensity: 0.72,
    ambientColor: 0xfef2f2,
    ambientIntensity: 0.34,
    keyLightColor: 0xfef3c7,
    keyLightIntensity: 0.92,
  }),
  arcade: Object.freeze({
    id: 'arcade',
    templateId: 'interior-cinema',
    name: 'Hanggar Arcade Angkasa',
    shortName: 'Hanggar Arcade',
    emoji: '🕹️',
    screenTitle: 'KONSOL UTAMA ARCADE CCL',
    screenSubtitle: 'Mini-Game Interaktif CCL • Klik untuk Main di Sini',
    screenPrompt: '🕹️ Konsol Utama Arcade (Koleksi CCL)',
    pinPrompt: '📌 Papan Pin Arcade',
    accentHex: '#a855f7',
    accentInt: 0xa855f7,
    secondaryHex: '#22d3ee',
    secondaryInt: 0x22d3ee,
    wallColor: 0x0f172a,
    panelColor: 0x1e1b4b,
    floorColor: 0x0b1120,
    carpetColor: 0x312e81,
    trimColor: 0x22d3ee,
    seatColor: 0x581c87,
    bgHex: '#070b18',
    fogHex: '#070b18',
    fogDensity: 0.02,
    hemiSky: 0xc084fc,
    hemiGround: 0x0f172a,
    hemiIntensity: 0.78,
    ambientColor: 0xe0e7ff,
    ambientIntensity: 0.36,
    keyLightColor: 0x67e8f9,
    keyLightIntensity: 0.95,
  }),
  lentera: Object.freeze({
    id: 'lentera',
    templateId: 'interior-cinema',
    name: 'Taman Lentera / Bermain',
    shortName: 'Taman Lentera',
    emoji: '🏮',
    screenTitle: 'PANGGUNG LENTERA CCL',
    screenSubtitle: 'Refleksi & Permainan Cahaya • Klik untuk Buka di Sini',
    screenPrompt: '🏮 Layar Lentera Utama (Koleksi CCL)',
    pinPrompt: '📌 Papan Pin Lentera',
    accentHex: '#f59e0b',
    accentInt: 0xf59e0b,
    secondaryHex: '#fef08a',
    secondaryInt: 0xfef08a,
    wallColor: 0x1c1917,
    panelColor: 0x292524,
    floorColor: 0x231b15,
    carpetColor: 0x78350f,
    trimColor: 0xfbbf24,
    seatColor: 0x92400e,
    bgHex: '#130f12',
    fogHex: '#130f12',
    fogDensity: 0.019,
    hemiSky: 0xfde68a,
    hemiGround: 0x292524,
    hemiIntensity: 0.84,
    ambientColor: 0xfffbeb,
    ambientIntensity: 0.4,
    keyLightColor: 0xfcd34d,
    keyLightIntensity: 1.0,
  }),
});

export const INTERIOR_TEMPLATES = Object.freeze({
  'interior-kamar': Object.freeze({
    id: 'interior-kamar',
    name: 'Kamar Tidur & Meja Belajar',
    emoji: '🛏️',
    primaryHint: 'Meja Belajar',
    pinHint: 'Lemari Memori',
    exitHint: 'Pintu Keluar',
    atmosphere: Object.freeze({
      bgHex: '#1e1b2e',
      fogHex: '#252136',
      fogDensity: 0.014,
      hemiSky: 0xfff7ed,
      hemiGround: 0x78350f,
      hemiIntensity: 0.92,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.46,
      keyLightColor: 0xfef3c7,
      keyLightIntensity: 1.05,
      keyLightPos: [2.2, 3.3, 1.4],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.75),
      startYaw: 0,
      startPitch: -0.04,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -3.9, maxX: 3.9, minZ: -3.4, maxZ: 3.6 }),
      dronePosition: new THREE.Vector3(0, 8.6, 7.6),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.5, maxX: 5.5, minZ: -4.5, maxZ: 9.5 }),
      colliders: Object.freeze([
        { minX: -4.6, maxX: -1.5, minZ: -3.2, maxZ: 0.55 },
        { minX: -1.45, maxX: 1.45, minZ: -4.5, maxZ: -2.45 },
        { minX: 2.85, maxX: 4.6, minZ: -2.2, maxZ: 1.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'kamar-sudut-jendela', position: [-3.4, 0.05, -3.5], areaLabel: 'sudut kiri dekat jendela kamar', mountStyle: 'ground' },
      { id: 'kamar-samping-meja', position: [2.1, 0.05, -3.1], areaLabel: 'sisi kanan meja belajar', mountStyle: 'ground' },
      { id: 'kamar-dekat-pintu', position: [-2.6, 0.05, 3.1], areaLabel: 'dekat sudut pintu keluar kamar', mountStyle: 'ground' },
    ]),
  }),

  'interior-gua': Object.freeze({
    id: 'interior-gua',
    name: 'Ruang Batu Kristal Bawah Tanah',
    emoji: '🪨',
    primaryHint: 'Meja Batu & Arsip Kuno',
    pinHint: 'Brankas Kristal Memori',
    exitHint: 'Pintu Lengkung Batu Keluar',
    atmosphere: Object.freeze({
      bgHex: '#181311',
      fogHex: '#231b17',
      fogDensity: 0.018,
      hemiSky: 0xfde68a,
      hemiGround: 0x292524,
      hemiIntensity: 0.78,
      ambientColor: 0xfef3c7,
      ambientIntensity: 0.4,
      keyLightColor: 0xfbbf24,
      keyLightIntensity: 0.96,
      keyLightPos: [0, 3.4, -1.2],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.85),
      startYaw: 0,
      startPitch: -0.04,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.0, maxX: 4.0, minZ: -3.3, maxZ: 3.6 }),
      dronePosition: new THREE.Vector3(0, 8.8, 7.8),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.6, maxX: 5.6, minZ: -4.6, maxZ: 9.6 }),
      colliders: Object.freeze([
        { minX: -4.6, maxX: -2.9, minZ: -2.4, maxZ: 1.6 },
        { minX: -1.65, maxX: 1.65, minZ: -4.5, maxZ: -2.45 },
        { minX: 2.8, maxX: 4.6, minZ: -2.1, maxZ: 1.5 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'gua-tengah-kiri', position: [-1.85, 0.05, 0.45], areaLabel: 'area lapang kiri tengah Ruang Batu Gua', mountStyle: 'ground' },
      { id: 'gua-samping-meja', position: [2.05, 0.05, -1.35], areaLabel: 'sisi kanan dekat meja batu kuno bawah tanah', mountStyle: 'ground' },
      { id: 'gua-dekat-pintu', position: [-1.75, 0.05, 2.35], areaLabel: 'dekat sudut kiri pintu lengkung batu gua', mountStyle: 'ground' },
    ]),
  }),

  'interior-kapal': Object.freeze({
    id: 'interior-kapal',
    name: 'Kabin Kayu Kapal',
    emoji: '⛵',
    primaryHint: 'Meja Kapten & Navigasi',
    pinHint: 'Peti Kayu Memori',
    exitHint: 'Pintu Palka Kayu Keluar',
    atmosphere: Object.freeze({
      bgHex: '#172536',
      fogHex: '#1e2f42',
      fogDensity: 0.014,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x78350f,
      hemiIntensity: 0.9,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.45,
      keyLightColor: 0xfef3c7,
      keyLightIntensity: 1.05,
      keyLightPos: [1.8, 3.4, 1.0],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.8),
      startYaw: 0,
      startPitch: -0.04,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.0, maxX: 4.0, minZ: -3.3, maxZ: 3.6 }),
      dronePosition: new THREE.Vector3(0, 8.8, 7.6),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.6, maxX: 5.6, minZ: -4.6, maxZ: 9.6 }),
      colliders: Object.freeze([
        { minX: -4.6, maxX: -3.05, minZ: -2.2, maxZ: 1.5 },
        { minX: -1.65, maxX: 1.65, minZ: -4.4, maxZ: -2.35 },
        { minX: 2.75, maxX: 4.6, minZ: -2.0, maxZ: 1.3 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'kapal-bawah-porthole', position: [-3.3, 0.05, -3.2], areaLabel: 'di bawah jendela bundar kuningan kabin kapal', mountStyle: 'ground' },
      { id: 'kapal-samping-peta', position: [2.3, 0.05, -3.0], areaLabel: 'sisi kanan meja kapten & peta navigasi', mountStyle: 'ground' },
      { id: 'kapal-dekat-palka', position: [-2.6, 0.05, 3.1], areaLabel: 'sudut kiri dekat pintu palka kayu kabin', mountStyle: 'ground' },
    ]),
  }),

  'interior-bawah-air': Object.freeze({
    id: 'interior-bawah-air',
    name: 'Kapsul Observasi Laut Dalam',
    emoji: '🫧',
    primaryHint: 'Meja Riset Oseanografi',
    pinHint: 'Loker Memori Laut Dalam',
    exitHint: 'Pintu Bulkhead Keluar',
    atmosphere: Object.freeze({
      bgHex: '#041b2d',
      fogHex: '#06263d',
      fogDensity: 0.017,
      hemiSky: 0x38bdf8,
      hemiGround: 0x0f172a,
      hemiIntensity: 0.88,
      ambientColor: 0xbae6fd,
      ambientIntensity: 0.44,
      keyLightColor: 0x67e8f9,
      keyLightIntensity: 1.02,
      keyLightPos: [0, 3.5, -1.4],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.85),
      startYaw: 0,
      startPitch: -0.03,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -3.9, maxX: 3.9, minZ: -3.2, maxZ: 3.5 }),
      dronePosition: new THREE.Vector3(0, 8.8, 7.8),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.5, maxX: 5.5, minZ: -4.6, maxZ: 9.6 }),
      colliders: Object.freeze([
        { minX: -1.75, maxX: 1.75, minZ: -4.4, maxZ: -2.45 },
        { minX: 2.75, maxX: 4.5, minZ: -2.0, maxZ: 1.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'kapsul-jendela-sonar', position: [-3.3, 0.05, -2.9], areaLabel: 'dekat panel kaca panorama laut dalam', mountStyle: 'ground' },
      { id: 'kapsul-samping-konsol', position: [2.4, 0.05, -2.9], areaLabel: 'sisi kanan meja riset oseanografi', mountStyle: 'ground' },
      { id: 'kapsul-dekat-airlock', position: [-2.5, 0.05, 3.0], areaLabel: 'sudut kiri dekat pintu kedap air (bulkhead)', mountStyle: 'ground' },
    ]),
  }),

  'interior-balon': Object.freeze({
    id: 'interior-balon',
    name: 'Kabin Gondola Awan',
    emoji: '🎈',
    primaryHint: 'Meja Kompas & Peta Langit',
    pinHint: 'Lemari Kompas Memori',
    exitHint: 'Pintu Lengkung Dek Udara',
    atmosphere: Object.freeze({
      bgHex: '#38bdf8',
      fogHex: '#bae6fd',
      fogDensity: 0.0105,
      hemiSky: 0xf0f9ff,
      hemiGround: 0xfde68a,
      hemiIntensity: 1.0,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.52,
      keyLightColor: 0xfef3c7,
      keyLightIntensity: 1.15,
      keyLightPos: [2.5, 3.8, 1.8],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.85),
      startYaw: 0,
      startPitch: -0.03,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.0, maxX: 4.0, minZ: -3.2, maxZ: 3.6 }),
      dronePosition: new THREE.Vector3(0, 8.8, 7.8),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.6, maxX: 5.6, minZ: -4.6, maxZ: 9.6 }),
      colliders: Object.freeze([
        { minX: -1.65, maxX: 1.65, minZ: -4.4, maxZ: -2.45 },
        { minX: 2.75, maxX: 4.6, minZ: -2.0, maxZ: 1.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'langit-jendela-awan', position: [-3.4, 0.05, -3.1], areaLabel: 'dekat jendela lengkung awan gondola', mountStyle: 'ground' },
      { id: 'langit-samping-kemudi', position: [2.4, 0.05, -3.0], areaLabel: 'sisi kanan meja kompas & peta langit', mountStyle: 'ground' },
      { id: 'langit-dekat-dek', position: [-2.6, 0.05, 3.1], areaLabel: 'sudut kiri dekat pintu lengkung dek udara', mountStyle: 'ground' },
    ]),
  }),

  'interior-orbit': Object.freeze({
    id: 'interior-orbit',
    name: 'Kabin Stasiun Orbit',
    emoji: '🚀',
    primaryHint: 'Konsol Riset Kosmos',
    pinHint: 'Loker Memori Orbit',
    exitHint: 'Pintu Airlock Keluar',
    atmosphere: Object.freeze({
      bgHex: '#04091a',
      fogHex: '#071026',
      fogDensity: 0.015,
      hemiSky: 0x93c5fd,
      hemiGround: 0x0f172a,
      hemiIntensity: 0.9,
      ambientColor: 0xe0f2fe,
      ambientIntensity: 0.44,
      keyLightColor: 0xbae6fd,
      keyLightIntensity: 1.05,
      keyLightPos: [0, 3.6, -1.2],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 2.85),
      startYaw: 0,
      startPitch: -0.03,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.0, maxX: 4.0, minZ: -3.2, maxZ: 3.6 }),
      dronePosition: new THREE.Vector3(0, 8.8, 7.8),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.6, maxX: 5.6, minZ: -4.6, maxZ: 9.6 }),
      colliders: Object.freeze([
        // Konsol Riset Kosmos di dinding depan
        { minX: -1.75, maxX: 1.75, minZ: -4.4, maxZ: -2.4 },
        // Loker Memori Orbit di dinding kanan
        { minX: 2.75, maxX: 4.6, minZ: -2.0, maxZ: 1.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'orbit-jendela-kosmos', position: [-3.3, 0.05, -2.9], areaLabel: 'dekat jendela panorama ruang angkasa & bintang', mountStyle: 'ground' },
      { id: 'orbit-samping-konsol', position: [2.4, 0.05, -2.9], areaLabel: 'sisi kanan Konsol Riset Kosmos', mountStyle: 'ground' },
      { id: 'orbit-dekat-airlock', position: [-2.6, 0.05, 3.0], areaLabel: 'sudut kiri dekat Pintu Airlock Keluar', mountStyle: 'ground' },
    ]),
  }),

  'interior-kelas': Object.freeze({
    id: 'interior-kelas',
    name: 'Ruang Kelas 3D',
    emoji: '🏫',
    primaryHint: 'Papan Tulis / Meja Guru',
    pinHint: 'Lemari Arsip Kelas',
    exitHint: 'Pintu Keluar',
    atmosphere: Object.freeze({
      bgHex: '#dbeafe',
      fogHex: '#e0f2fe',
      fogDensity: 0.011,
      hemiSky: 0xffffff,
      hemiGround: 0xa16207,
      hemiIntensity: 1.0,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.52,
      keyLightColor: 0xfff7ed,
      keyLightIntensity: 1.08,
      keyLightPos: [2.4, 3.8, 1.8],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 3.35),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.4, maxX: 4.4, minZ: -3.7, maxZ: 4.1 }),
      dronePosition: new THREE.Vector3(0, 9.6, 8.4),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -6.2, maxX: 6.2, minZ: -5.2, maxZ: 10.4 }),
      colliders: Object.freeze([
        // Meja guru di depan kiri
        { minX: -2.4, maxX: 0.45, minZ: -3.95, maxZ: -2.65 },
        // 2 baris bangku & meja siswa kiri dan kanan (menyisakan lorong tengah luas)
        { minX: -3.55, maxX: -1.1, minZ: -1.55, maxZ: 2.05 },
        { minX: 1.1, maxX: 3.45, minZ: -1.55, maxZ: 2.05 },
        // Lemari arsip di sisi kanan
        { minX: 3.95, maxX: 5.3, minZ: -2.0, maxZ: 1.45 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'kelas-sudut-papan', position: [-4.0, 0.05, -4.1], areaLabel: 'sudut kiri dekat papan tulis kelas', mountStyle: 'ground' },
      { id: 'kelas-samping-jendela', position: [-4.1, 0.05, 2.8], areaLabel: 'sisi kiri dekat jendela ruang kelas', mountStyle: 'ground' },
      { id: 'kelas-dekat-pintu', position: [3.4, 0.05, 3.6], areaLabel: 'sudut kanan dekat pintu keluar kelas', mountStyle: 'ground' },
    ]),
  }),

  'interior-loker': Object.freeze({
    id: 'interior-loker',
    name: 'Ruang Loker Murid',
    emoji: '🗄️',
    primaryHint: 'Deretan Loker Murid',
    pinHint: 'Meja Baca Pribadi',
    exitHint: 'Pintu Keluar',
    atmosphere: Object.freeze({
      bgHex: '#e0f2fe',
      fogHex: '#e2e8f0',
      fogDensity: 0.011,
      hemiSky: 0xffffff,
      hemiGround: 0x64748b,
      hemiIntensity: 1.0,
      ambientColor: 0xf8fafc,
      ambientIntensity: 0.54,
      keyLightColor: 0xfffbeb,
      keyLightIntensity: 1.05,
      keyLightPos: [2.0, 3.7, 1.5],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 3.05),
      startYaw: 0,
      startPitch: -0.03,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.1, maxX: 4.1, minZ: -3.2, maxZ: 3.7 }),
      dronePosition: new THREE.Vector3(0, 9.2, 8.0),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -5.8, maxX: 5.8, minZ: -4.8, maxZ: 9.8 }),
      colliders: Object.freeze([
        // Deretan loker di dinding depan
        { minX: -3.6, maxX: 3.6, minZ: -4.5, maxZ: -3.25 },
        // Meja baca individu di dinding kanan
        { minX: 2.95, maxX: 4.9, minZ: -2.3, maxZ: 1.9 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'loker-sudut-jendela', position: [-3.6, 0.05, -2.5], areaLabel: 'sudut kiri dekat jendela ruang loker', mountStyle: 'ground' },
      { id: 'loker-dekat-meja-baca', position: [2.2, 0.05, 2.2], areaLabel: 'dekat kursi meja baca individu', mountStyle: 'ground' },
      { id: 'loker-dekat-pintu', position: [-2.8, 0.05, 3.1], areaLabel: 'sudut kiri dekat pintu keluar ruang loker', mountStyle: 'ground' },
    ]),
  }),

  'interior-cinema': Object.freeze({
    id: 'interior-cinema',
    name: 'Ruang Cinema & Arcade (Koridor 360°)',
    emoji: '🎬',
    primaryHint: 'Layar / Konsol Utama',
    pinHint: 'Papan Pin Galeri 360°',
    exitHint: 'Pintu Keluar & Terowongan Rahasia',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 9.6),
      startYaw: 0,
      startPitch: 0.02,
      eyeHeight: 1.7,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -12.6, maxX: 12.6, minZ: -12.6, maxZ: 12.6 }),
      walkRadius: 12.45,
      dronePosition: new THREE.Vector3(0, 21.8, 19.6),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -16.5, maxX: 16.5, minZ: -16.5, maxZ: 24.5 }),
      colliders: Object.freeze([
        // Panggung layar utama / konsol utama di sisi utara aula tengah (lorong belakang z: -7.8..-12.4 bebas!)
        { minX: -3.55, maxX: 3.55, minZ: -5.35, maxZ: -3.75 },
        // Blok kursi penonton kiri & kanan di aula tengah (menyisakan lorong tengah 4.2m & 4 gerbang kardinal lebar)
        { minX: -4.55, maxX: -2.15, minZ: -1.65, maxZ: 2.15 },
        { minX: 2.15, maxX: 4.55, minZ: -1.65, maxZ: 2.15 },
      ]),
      circleColliders: Object.freeze([
        // 8 pilar lengkung cincin aula dalam (r = 7.4m pada ±24°, ±66°, ±114°, ±156°) — kolisi melingkar halus!
        { x: 3.01, z: 6.76, radius: 0.72 },
        { x: -3.01, z: 6.76, radius: 0.72 },
        { x: 6.76, z: 3.01, radius: 0.72 },
        { x: -6.76, z: 3.01, radius: 0.72 },
        { x: 6.76, z: -3.01, radius: 0.72 },
        { x: -6.76, z: -3.01, radius: 0.72 },
        { x: 3.01, z: -6.76, radius: 0.72 },
        { x: -3.01, z: -6.76, radius: 0.72 },
        // 4 jendela balustrade kaca diagonal (±45°, ±135°) — koridor 360° di r = 8.9..12.45m tetap lapang 3.5m+
        { x: 5.23, z: 5.23, radius: 1.38 },
        { x: -5.23, z: 5.23, radius: 1.38 },
        { x: 5.23, z: -5.23, radius: 1.38 },
        { x: -5.23, z: -5.23, radius: 1.38 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'cinema-panggung-kiri', position: [-3.9, 0.05, -2.7], areaLabel: 'sisi kiri depan aula utama dekat layar', mountStyle: 'ground' },
      { id: 'cinema-panggung-kanan', position: [3.9, 0.05, -2.7], areaLabel: 'sisi kanan depan aula utama dekat layar', mountStyle: 'ground' },
      { id: 'cinema-koridor-timur', position: [9.8, 0.05, -2.2], areaLabel: 'terowongan melingkar sisi timur dekat papan pin', mountStyle: 'ground' },
      { id: 'cinema-koridor-barat', position: [-9.8, 0.05, 2.2], areaLabel: 'terowongan melingkar sisi barat', mountStyle: 'ground' },
    ]),
  }),

  'interior-apollo-cockpit': Object.freeze({
    id: 'interior-apollo-cockpit',
    name: 'Kabin Kokpit Wahana Apollo',
    emoji: '🚀',
    primaryHint: 'Konsol Kendali Apollo',
    pinHint: 'Panel Log Astronot',
    exitHint: 'Keluar ke Landasan Roket',
    atmosphere: Object.freeze({
      bgHex: '#040814',
      fogHex: '#070e22',
      fogDensity: 0.012,
      hemiSky: 0x93c5fd,
      hemiGround: 0x1e293b,
      hemiIntensity: 0.92,
      ambientColor: 0xe2e8f0,
      ambientIntensity: 0.5,
      keyLightColor: 0xbae6fd,
      keyLightIntensity: 1.05,
      keyLightPos: [0, 3.8, -1.6],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 3.4),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -5.1, maxX: 5.1, minZ: -5.1, maxZ: 5.1 }),
      walkRadius: 4.95,
      dronePosition: new THREE.Vector3(0, 11.2, 9.4),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -7.2, maxX: 7.2, minZ: -7.2, maxZ: 12.2 }),
      colliders: Object.freeze([
        // Konsol kendali melengkung di bagian depan kokpit (-Z)
        { minX: -3.1, maxX: 3.1, minZ: -5.2, maxZ: -2.45 },
      ]),
      circleColliders: Object.freeze([
        // 2 kursi komandan kapsul Apollo
        { x: -1.45, z: -1.45, radius: 0.72 },
        { x: 1.45, z: -1.45, radius: 0.72 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'apollo-kiri', position: [-3.4, 0.05, 1.2], areaLabel: 'sisi kiri lantai kabin kokpit Apollo', mountStyle: 'ground' },
      { id: 'apollo-kanan', position: [3.4, 0.05, 1.2], areaLabel: 'sisi kanan kabin dekat panel log astronot', mountStyle: 'ground' },
      { id: 'apollo-tengah', position: [0, 0.05, 1.8], areaLabel: 'tengah dek pengamatan kabin kokpit Apollo', mountStyle: 'ground' },
    ]),
  }),

  'interior-dapur': Object.freeze({
    id: 'interior-dapur',
    name: 'Ruang Dapur Lantai 1',
    emoji: '🍳',
    primaryHint: 'Papan Resep & Catatan Dapur',
    pinHint: 'Pin Dapur Pribadi',
    exitHint: 'Keluar ke Halaman Rumah',
    atmosphere: Object.freeze({
      bgHex: '#211915',
      fogHex: '#2b201a',
      fogDensity: 0.012,
      hemiSky: 0xfff7ed,
      hemiGround: 0x7c2d12,
      hemiIntensity: 0.96,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.5,
      keyLightColor: 0xfef3c7,
      keyLightIntensity: 1.08,
      keyLightPos: [-2.2, 3.6, 1.8],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.65, 3.05),
      startYaw: 0,
      startPitch: -0.04,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.55, maxX: 4.55, minZ: -3.55, maxZ: 3.9 }),
      dronePosition: new THREE.Vector3(0, 9.8, 8.6),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -6.4, maxX: 6.4, minZ: -5.4, maxZ: 10.6 }),
      colliders: Object.freeze([
        // Kabinet & kompor belakang (utara)
        { minX: -4.85, maxX: 4.35, minZ: -4.75, maxZ: -3.22 },
        // Kitchen island di tengah ruangan (lorong keliling lega > 2.4m)
        { minX: -1.62, maxX: 1.62, minZ: -1.62, maxZ: -0.08 },
        // Meja makan sederhana di sisi kanan depan
        { minX: 2.1, maxX: 4.85, minZ: 0.52, maxZ: 2.55 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'dapur-dekat-jendela', position: [-3.6, 0.05, -1.2], areaLabel: 'sisi kiri dekat jendela dapur', mountStyle: 'ground' },
      { id: 'dapur-lorong-timur', position: [3.4, 0.05, -1.6], areaLabel: 'lorong kanan dekat rak bumbu dapur', mountStyle: 'ground' },
      { id: 'dapur-dekat-papan', position: [-3.3, 0.05, 2.2], areaLabel: 'dekat Papan Resep & Catatan Dapur', mountStyle: 'ground' },
    ]),
  }),

  'interior-garasi': Object.freeze({
    id: 'interior-garasi',
    name: 'Ruang Garasi & Bengkel Pribadi',
    emoji: '🚗',
    primaryHint: 'Papan Tautan & Koleksi Garasi',
    pinHint: 'Pin Bengkel Pribadi',
    exitHint: 'Keluar ke Halaman Rumah',
    atmosphere: Object.freeze({
      bgHex: '#111827',
      fogHex: '#162033',
      fogDensity: 0.011,
      hemiSky: 0xe2e8f0,
      hemiGround: 0x334155,
      hemiIntensity: 0.94,
      ambientColor: 0xf8fafc,
      ambientIntensity: 0.48,
      keyLightColor: 0xe0f2fe,
      keyLightIntensity: 1.05,
      keyLightPos: [1.6, 3.8, 1.4],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(1.55, 1.65, 3.3),
      startYaw: 0.14,
      startPitch: -0.04,
      eyeHeight: 1.65,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -5.05, maxX: 5.05, minZ: -4.25, maxZ: 4.35 }),
      dronePosition: new THREE.Vector3(0, 11.2, 9.6),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -7.2, maxX: 7.2, minZ: -6.2, maxZ: 11.6 }),
      colliders: Object.freeze([
        // Siluet mobil minimalis di jalur parkir kiri
        { minX: -3.65, maxX: -1.05, minZ: -2.65, maxZ: 1.75 },
        // Meja kerja & rak perkakas belakang (utara) + skuter sudut kanan belakang
        { minX: -0.65, maxX: 5.4, minZ: -5.2, maxZ: -3.35 },
        // Rak penyimpanan dinding barat
        { minX: -5.85, maxX: -4.55, minZ: -3.9, maxZ: -0.45 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'garasi-lorong-tengah', position: [0.6, 0.05, -0.4], areaLabel: 'lorong tengah Ruang Garasi', mountStyle: 'ground' },
      { id: 'garasi-dekat-papan', position: [3.8, 0.05, 0.8], areaLabel: 'dekat Papan Tautan & Koleksi Garasi', mountStyle: 'ground' },
      { id: 'garasi-depan-kiri', position: [-3.9, 0.05, 3.1], areaLabel: 'sudut depan kiri dekat pintu rol garasi', mountStyle: 'ground' },
    ]),
  }),
});

export function getCinemaVariantConfig(variantId = 'cinema') {
  const clean = String(variantId || 'cinema').trim().toLowerCase();
  return INTERIOR_CINEMA_VARIANTS[clean] || INTERIOR_CINEMA_VARIANTS.cinema;
}

/**
 * Tekstur papan kayu lantai prosedural (Zero-Upload).
 */
function createWoodFloorTexture(baseHex = '#8c5a34', lineHex = '#6c4223') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const plankCount = 8;
  const plankH = 256 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, i * plankH, 256, plankH);
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, i * plankH);
    ctx.lineTo(256, i * plankH);
    ctx.stroke();

    const seamX = ((i * 89) % 200) + 28;
    ctx.beginPath();
    ctx.moveTo(seamX, i * plankH);
    ctx.lineTo(seamX, (i + 1) * plankH);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur lantai grid logam / beton prosedural (untuk Bunker & Kapsul Bawah Air).
 */
function createGridFloorTexture(baseHex = '#1e293b', gridHex = '#38bdf8', gridAlpha = 0.25) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = gridHex;
  ctx.globalAlpha = gridAlpha;
  ctx.lineWidth = 3;
  for (let p = 0; p <= 256; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur jendela pemandangan prosedural (mendukung varian `day`, `ocean`, `deepsea`, `clouds`).
 */
function createScenicWindowTexture(style = 'day') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (style === 'ocean') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.5, '#bae6fd');
    grad.addColorStop(0.54, '#0284c7');
    grad.addColorStop(1, '#0369a1');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.beginPath();
    ctx.arc(178, 62, 22, 0, Math.PI * 2);
    ctx.fill();

    // Riak ombak putih halus
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 4;
    [164, 192, 220].forEach((wy, idx) => {
      ctx.beginPath();
      ctx.moveTo(16 + idx * 14, wy);
      ctx.quadraticCurveTo(96, wy - 8, 176, wy);
      ctx.quadraticCurveTo(212, wy + 6, 240, wy - 2);
      ctx.stroke();
    });
  } else if (style === 'deepsea') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.45, '#075985');
    grad.addColorStop(1, '#041d31');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Sinar permukaan air menembus kedalaman
    ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
    ctx.beginPath();
    ctx.moveTo(50, 0);
    ctx.lineTo(120, 0);
    ctx.lineTo(190, 256);
    ctx.lineTo(90, 256);
    ctx.closePath();
    ctx.fill();

    // Gelembung & siluet ikan kecil
    ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
    [
      [48, 86, 5],
      [62, 64, 7],
      [196, 124, 6],
      [212, 92, 4],
      [124, 166, 5],
    ].forEach(([bx, by, br]) => {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });

    // Karang di bawah
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(0, 212);
    ctx.quadraticCurveTo(64, 184, 122, 224);
    ctx.quadraticCurveTo(186, 192, 256, 218);
    ctx.lineTo(256, 256);
    ctx.closePath();
    ctx.fill();
  } else if (style === 'space') {
    // Panorama ruang angkasa gelap bertabur bintang + lengkung planet Bumi & cincin planet
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.55, '#0f172a');
    grad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Nebula lembut ungu-cyan
    const neb = ctx.createRadialGradient(178, 72, 8, 178, 72, 92);
    neb.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    neb.addColorStop(0.5, 'rgba(129, 140, 248, 0.16)');
    neb.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, 256, 256);

    // Bintang-bintang kecil deterministik
    const starCoords = [
      [24, 34, 2.2], [58, 22, 1.5], [96, 48, 2.4], [142, 28, 1.8], [198, 42, 2.5],
      [230, 74, 1.6], [42, 88, 2.0], [84, 112, 1.5], [164, 96, 2.2], [218, 128, 1.8],
      [28, 148, 1.7], [122, 68, 1.4], [186, 144, 2.0], [66, 152, 1.6], [240, 24, 2.0],
    ];
    starCoords.forEach(([sx, sy, sr], idx) => {
      ctx.fillStyle = idx % 3 === 0 ? '#bae6fd' : idx % 3 === 1 ? '#fef08a' : '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });

    // Planet bercincin kecil di kanan atas
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(190, 68, 28, 8, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(190, 68, 13, 0, Math.PI * 2);
    ctx.fill();

    // Lengkung permukaan Bumi biru dengan atmosfer bercahaya di bagian bawah jendela
    const earthGrad = ctx.createRadialGradient(112, 290, 60, 112, 290, 145);
    earthGrad.addColorStop(0, '#1d4ed8');
    earthGrad.addColorStop(0.75, '#0284c7');
    earthGrad.addColorStop(0.92, '#38bdf8');
    earthGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = earthGrad;
    ctx.beginPath();
    ctx.arc(112, 290, 145, Math.PI, Math.PI * 2);
    ctx.fill();

    // Bercak benua hijau tipis
    ctx.fillStyle = 'rgba(16, 185, 129, 0.72)';
    ctx.beginPath();
    ctx.ellipse(92, 224, 34, 14, -0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'clouds') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#2563eb');
    grad.addColorStop(0.55, '#60a5fa');
    grad.addColorStop(0.88, '#dbeafe');
    grad.addColorStop(1, '#fef3c7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Matahari cerah & hamparan awan putih
    ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.beginPath();
    ctx.arc(198, 56, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    [
      [42, 186, 36],
      [88, 174, 42],
      [142, 184, 38],
      [196, 172, 44],
      [234, 188, 34],
      [78, 96, 22],
      [104, 90, 26],
      [128, 98, 20],
    ].forEach(([cx, cy, cr]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.55, '#bae6fd');
    grad.addColorStop(0.82, '#fef3c7');
    grad.addColorStop(1, '#86efac');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
    ctx.beginPath();
    ctx.arc(185, 68, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.beginPath();
    ctx.arc(70, 96, 20, 0, Math.PI * 2);
    ctx.arc(92, 90, 24, 0, Math.PI * 2);
    ctx.arc(116, 98, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    ctx.quadraticCurveTo(64, 175, 132, 204);
    ctx.quadraticCurveTo(195, 178, 256, 198);
    ctx.lineTo(256, 256);
    ctx.lineTo(0, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur dinding anyaman kayu / rotan hangat prosedural (untuk Kabin Gondola Awan `interior-balon`).
 */
function createWovenWoodTexture(baseHex = '#b57c46', darkHex = '#7c4a21', lightHex = '#d9a973') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const parity = ((x / step) + (y / step)) % 2 === 0;
      ctx.fillStyle = parity ? lightHex : darkHex;
      ctx.globalAlpha = parity ? 0.34 : 0.28;
      if (parity) {
        ctx.fillRect(x + 2, y + 4, step - 4, step - 8);
      } else {
        ctx.fillRect(x + 4, y + 2, step - 8, step - 4);
      }
    }
  }
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = '#4a2810';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 256; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur batu pahat gelap hangat prosedural (untuk Ruang Batu Kristal `interior-gua`).
 */
function createChiseledStoneTexture(baseHex = '#362e29', mortarHex = '#1f1a17', accentHex = '#4f453e') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 32;
  for (let row = 0; row < 8; row += 1) {
    const offset = row % 2 === 0 ? 0 : 32;
    for (let col = -1; col < 5; col += 1) {
      const bx = col * 64 + offset;
      const by = row * rowH;
      ctx.fillStyle = (row + col) % 3 === 0 ? accentHex : baseHex;
      ctx.fillRect(bx + 3, by + 3, 58, rowH - 6);
      ctx.fillStyle = 'rgba(254, 243, 199, 0.06)';
      ctx.fillRect(bx + 5, by + 5, 54, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur peta langit & mawar kompas prosedural (untuk Meja Kompas `interior-balon`).
 */
function createSkyChartTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c2340';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
  ctx.lineWidth = 2;
  [44, 82].forEach((r) => {
    ctx.beginPath();
    ctx.arc(256, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(156, 128);
  ctx.lineTo(356, 128);
  ctx.moveTo(256, 36);
  ctx.lineTo(256, 220);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.beginPath();
  ctx.moveTo(56, 82);
  ctx.lineTo(106, 60);
  ctx.lineTo(132, 118);
  ctx.lineTo(84, 178);
  ctx.moveTo(384, 72);
  ctx.lineTo(426, 112);
  ctx.lineTo(460, 88);
  ctx.lineTo(436, 178);
  ctx.stroke();

  [
    [56, 82], [106, 60], [132, 118], [84, 178],
    [384, 72], [426, 112], [460, 88], [436, 178],
    [256, 128],
  ].forEach(([sx, sy]) => {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur peta navigasi laut prosedural untuk Meja Peta di Kabin Nakhoda.
 */
function createSeaMapTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3e5c0';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 236);

  // Garis lintang & bujur tipis
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, 240);
    ctx.stroke();
  }
  for (let y = 64; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(496, y);
    ctx.stroke();
  }

  // Pulau & jalur pelayaran putus-putus
  ctx.fillStyle = '#65a30d';
  [
    [120, 118, 34],
    [296, 156, 42],
    [392, 86, 28],
  ].forEach(([ix, iy, ir]) => {
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(120, 118);
  ctx.quadraticCurveTo(210, 84, 296, 156);
  ctx.quadraticCurveTo(352, 134, 392, 86);
  ctx.stroke();
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur pil label melayang di atas objek 3D interaktif interior (auto-fit teks aman).
 */
function createLabelCanvasTexture(text, accentColor = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const x = 16;
  const y = 18;
  const w = canvas.width - 32;
  const h = canvas.height - 36;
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: Math.floor(canvas.width * 0.8),
    maxHeight: 74,
    baseFontSize: 28,
    minFontSize: 16,
    maxLines: 2,
    fontWeight: '700',
    color: '#f8fafc',
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLabelSprite(text, accentColor = '#38bdf8', scaleX = 2.6, scaleY = 0.52) {
  const mat = new THREE.SpriteMaterial({
    map: createLabelCanvasTexture(text, accentColor),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function updateLabelSprite(sprite, text, accentColor) {
  if (!sprite?.material) return;
  const prev = sprite.material.map;
  sprite.material.map = createLabelCanvasTexture(text, accentColor);
  sprite.material.needsUpdate = true;
  prev?.dispose();
}

/**
 * Tekstur papan dinding / layar utama / papan pin / papan keluar prosedural (auto-fit teks aman).
 */
function createPanelTexture({
  badge = '',
  title = '',
  subtitle = '',
  cta = '',
  bgTop = '#0f172a',
  bgBottom = '#1e293b',
  accentHex = '#38bdf8',
  width = 640,
  height = 360,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Garis bingkai bercahaya
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Pola aksen lembut di latar
  ctx.fillStyle = `${accentHex}22`;
  ctx.beginPath();
  ctx.arc(width * 0.84, height * 0.24, height * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // Padding aman minimal 10% di kiri & kanan papan (80% lebar efektif)
  const safeWidth = Math.floor(width * 0.8);

  if (badge) {
    drawFittedSignText(ctx, badge, {
      x: width / 2,
      y: height * (cta ? 0.19 : 0.23),
      maxWidth: safeWidth,
      maxHeight: height * 0.18,
      baseFontSize: Math.round(height * 0.085),
      minFontSize: 14,
      maxLines: 1,
      fontWeight: '700',
      color: accentHex,
    });
  }

  drawFittedSignText(ctx, title, {
    x: width / 2,
    y: height * (cta ? 0.45 : subtitle ? 0.5 : 0.54),
    maxWidth: safeWidth,
    maxHeight: height * (cta ? 0.28 : 0.34),
    baseFontSize: Math.round(height * 0.125),
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '800',
    color: '#f8fafc',
    lineHeightRatio: 1.12,
  });

  if (subtitle) {
    drawFittedSignText(ctx, subtitle, {
      x: width / 2,
      y: height * (cta ? 0.67 : 0.77),
      maxWidth: safeWidth,
      maxHeight: height * 0.2,
      baseFontSize: Math.round(height * 0.072),
      minFontSize: 13,
      maxLines: 2,
      fontWeight: '600',
      color: '#cbd5e1',
      lineHeightRatio: 1.14,
    });
  }

  if (cta) {
    const pillW = Math.min(Math.floor(width * 0.74), 440);
    const pillH = Math.max(38, Math.round(height * 0.135));
    const px = (width - pillW) / 2;
    const py = height * 0.84 - pillH / 2;
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 14);
    ctx.fill();

    drawFittedSignText(ctx, cta, {
      x: width / 2,
      y: height * 0.84 + 1,
      maxWidth: Math.floor(pillW * 0.86),
      maxHeight: pillH - 8,
      baseFontSize: Math.round(pillH * 0.48),
      minFontSize: 13,
      maxLines: 1,
      fontWeight: '800',
      color: '#0f172a',
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mendaftarkan grup 3D sebagai objek interaktif yang kompatibel penuh dengan `setupRaycaster` & `setInteractiveHighlight`.
 */
function registerInteriorInteractive(group, meta) {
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
 * Membangun objek Pintu Keluar standar/tematik yang dipakai semua template interior.
 */
function createExitDoorGroup({
  zPos,
  accentHex = '#f59e0b',
  doorHex = 0x7c4a2d,
  frameHex = 0x334155,
  signTitle = 'KELUAR RUANGAN',
  signSubtitle = 'Kembali ke Rumah',
  doorStyle = 'standard', // 'standard' | 'steel' | 'porthole' | 'airlock' | 'arched-brass' | 'stone-arch'
}) {
  const group = new THREE.Group();
  group.position.set(0, 0, zPos);
  group.rotation.y = Math.PI; // Menghadap ke dalam ruangan (-Z)

  const frameMat = new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.65 });
  const doorMat = new THREE.MeshStandardMaterial({ color: doorHex, roughness: 0.62 });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.3,
  });

  // Kusen pintu kiri, kanan, atas
  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.24), frameMat);
  leftJamb.position.set(-0.84, 1.225, 0);
  group.add(leftJamb);

  const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.45, 0.24), frameMat);
  rightJamb.position.set(0.84, 1.225, 0);
  group.add(rightJamb);

  const topJamb = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 0.26), frameMat);
  topJamb.position.set(0, 2.45, 0);
  group.add(topJamb);

  // Daun pintu
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.34, 0.14), doorMat);
  leaf.position.set(0, 1.17, 0.02);
  group.add(leaf);

  if (doorStyle === 'airlock' || doorStyle === 'steel') {
    // Roda pengunci kedap air (bulkhead) / pintu baja
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 8, 16), handleMat);
    wheelRing.position.set(0, 1.22, 0.14);
    group.add(wheelRing);

    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.04), handleMat);
    spoke1.position.set(0, 1.22, 0.14);
    group.add(spoke1);

    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.04), handleMat);
    spoke2.position.set(0, 1.22, 0.14);
    group.add(spoke2);
  } else if (doorStyle === 'porthole') {
    // Jendela bundar kuningan & strip kayu khas pintu palka kapal
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.55 });
    const portRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 18), brassMat);
    portRing.position.set(0, 1.66, 0.1);
    group.add(portRing);

    const portGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
      })
    );
    portGlass.position.set(0, 1.66, 0.1);
    group.add(portGlass);

    [0.52, 1.14].forEach((sy) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.05), brassMat);
      strap.position.set(0, sy, 0.09);
      group.add(strap);
    });

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), handleMat);
    handle.position.set(0.54, 1.12, 0.12);
    group.add(handle);
  } else if (doorStyle === 'arched-brass') {
    // Pintu lengkung dek udara berlis kuningan (Kabin Gondola Awan)
    const brassArchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.55 });
    const archTrim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.1, 8, 20, Math.PI), brassArchMat);
    archTrim.position.set(0, 1.85, 0.08);
    group.add(archTrim);

    const archGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 16, 0, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.32,
      })
    );
    archGlass.position.set(0, 1.62, 0.1);
    group.add(archGlass);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), handleMat);
    handle.position.set(0.52, 1.12, 0.12);
    group.add(handle);
  } else if (doorStyle === 'stone-arch') {
    // Pintu kayu kuno berbingkai lengkung batu pahat (Ruang Batu Kristal Gua)
    const stoneArchMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.55, metalness: 0.45 });
    const stoneArch = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.16, 7, 16, Math.PI), stoneArchMat);
    stoneArch.position.set(0, 1.82, 0.06);
    group.add(stoneArch);

    [0.58, 1.62].forEach((sy) => {
      const ironBand = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.09, 0.05), ironMat);
      ironBand.position.set(0, sy, 0.09);
      group.add(ironBand);
    });

    const ringHandle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 6, 12), handleMat);
    ringHandle.position.set(0.48, 1.12, 0.12);
    group.add(ringHandle);
  } else {
    const panelAccent = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.84, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
    );
    panelAccent.position.set(0, 1.56, 0.09);
    group.add(panelAccent);

    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), handleMat);
    handle.position.set(0.54, 1.12, 0.12);
    group.add(handle);
  }

  // Papan penanda EXIT bercahaya di atas pintu
  const signTex = createPanelTexture({
    badge: '↩️ PINTU KELUAR',
    title: signTitle,
    subtitle: signSubtitle,
    bgTop: '#0f172a',
    bgBottom: '#1e293b',
    accentHex,
    width: 512,
    height: 192,
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.22,
    roughness: 0.4,
  });
  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 0.7), signMat);
  signBoard.position.set(0, 2.94, 0.1);
  group.add(signBoard);

  const labelSprite = createLabelSprite(`🚪 ${signTitle} — ${signSubtitle}`, accentHex, 2.75, 0.54);
  labelSprite.position.set(0, 3.48, 0.25);
  labelSprite.userData = { baseY: 3.48, phase: 2.1 };
  group.add(labelSprite);

  return { group, signMat, labelSprite };
}

/**
 * Helper dinding & plafon dasar untuk ruang interior rumah (4 sisi + plafon cutaway).
 */
function buildRoomShell({ group, roomW, roomD, roomH, wallMat, trimMat, ceilingHex = 0xfef9f3 }) {
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.3, roomH, 0.24), wallMat);
  backWall.position.set(0, roomH / 2, -roomD / 2 - 0.12);
  group.add(backWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.3, roomH, 0.24), wallMat);
  frontWall.position.set(0, roomH / 2, roomD / 2 + 0.12);
  group.add(frontWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, roomD + 0.3), wallMat);
  leftWall.position.set(-roomW / 2 - 0.12, roomH / 2, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, roomD + 0.3), wallMat);
  rightWall.position.set(roomW / 2 + 0.12, roomH / 2, 0);
  group.add(rightWall);

  // Lis bawah & bingkai atas dinding
  [
    [roomW, 0.18, 0.08, 0, 0.09, -roomD / 2 + 0.04],
    [roomW, 0.18, 0.08, 0, 0.09, roomD / 2 - 0.04],
    [0.08, 0.18, roomD, -roomW / 2 + 0.04, 0.09, 0],
    [0.08, 0.18, roomD, roomW / 2 - 0.04, 0.09, 0],
    [roomW, 0.14, 0.1, 0, roomH - 0.07, -roomD / 2 + 0.05],
    [roomW, 0.14, 0.1, 0, roomH - 0.07, roomD / 2 - 0.05],
    [0.1, 0.14, roomD, -roomW / 2 + 0.05, roomH - 0.07, 0],
    [0.1, 0.14, roomD, roomW / 2 - 0.05, roomH - 0.07, 0],
  ].forEach(([w, h, d, x, y, z]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    bar.position.set(x, y, z);
    group.add(bar);
  });

  const ceilingGroup = new THREE.Group();
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: ceilingHex, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  ceilingGroup.add(ceiling);
  group.add(ceilingGroup);

  return ceilingGroup;
}

/**
 * ============================================================================
 * TEMPLATE 1: `interior-kamar` — Kamar Tidur & Meja Belajar (Tema Standar)
 * ============================================================================
 */
function buildInteriorKamar(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-kamar';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 9.4;
  const roomD = 8.8;
  const roomH = 3.8;

  // Lantai papan kayu hangat (walkable)
  const woodTex = createWoodFloorTexture('#9a653d', '#714626');
  disposables.push(woodTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.78 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  // Karpet rajut hangat di tengah ruangan (walkable)
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.03, 3.1),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92 })
  );
  rug.position.set(0.2, 0.015, 0.35);
  rug.userData.walkable = true;
  group.add(rug);
  walkableObjects.push(rug);

  const rugInner = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 0.035, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.92 })
  );
  rugInner.position.set(0.2, 0.018, 0.35);
  rugInner.userData.walkable = true;
  group.add(rugInner);
  walkableObjects.push(rugInner);

  // Dinding & Plafon Cutaway
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5ebe0, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0xfef9f3,
  });

  // Lampu gantung kamar tidur hangat
  const lampCord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  lampCord.position.set(0, roomH - 0.28, -0.3);
  ceilingGroup.add(lampCord);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 0.34, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
      roughness: 0.4,
    })
  );
  lampShade.position.set(0, roomH - 0.6, -0.3);
  ceilingGroup.add(lampShade);

  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfde68a,
      emissiveIntensity: 1.2,
    })
  );
  lampBulb.position.set(0, roomH - 0.66, -0.3);
  ceilingGroup.add(lampBulb);

  // Jendela cahaya lembut di dinding kiri-belakang
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-2.95, 2.05, -roomD / 2 + 0.06);
  const windowTex = createScenicWindowTexture('day');
  disposables.push(windowTex);

  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.55),
    new THREE.MeshStandardMaterial({
      map: windowTex,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.32,
      roughness: 0.2,
    })
  );
  windowGroup.add(windowGlass);

  [
    [2.34, 0.12, 0.14, 0, 0.82, 0.04],
    [2.34, 0.12, 0.14, 0, -0.82, 0.04],
    [0.12, 1.76, 0.14, -1.11, 0, 0.04],
    [0.12, 1.76, 0.14, 1.11, 0, 0.04],
    [0.07, 1.58, 0.08, 0, 0, 0.05],
    [2.16, 0.07, 0.08, 0, 0.04, 0.05],
  ].forEach(([w, h, d, x, y, z]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    bar.position.set(x, y, z);
    windowGroup.add(bar);
  });

  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
  [-1.24, 1.24].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.98, 0.16), curtainMat);
    curtain.position.set(cx, -0.05, 0.1);
    windowGroup.add(curtain);
  });

  const sunBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 3.2),
    new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  sunBeam.position.set(0.25, -0.95, 1.2);
  sunBeam.rotation.x = -0.78;
  windowGroup.add(sunBeam);
  group.add(windowGroup);

  // Tempat Tidur low-poly proporsional di sisi kiri ruangan (headboard sejajar kepala kasur di z = -1.56)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-3.1, 0, -1.25);

  const bedWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
  const bedDarkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.7 });

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 3.1), bedWoodMat);
  bedFrame.position.y = 0.25;
  bedGroup.add(bedFrame);

  // Headboard berdiri bersih tepat di belakang bantal (tidak melintang di atas kasur)
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.15, 0.16), bedDarkWoodMat);
  headboard.position.set(0, 0.68, -1.58);
  bedGroup.add(headboard);

  // Footboard rendah di ujung kaki kasur agar ranjang tampak kokoh & bersih
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.5, 0.14), bedDarkWoodMat);
  footboard.position.set(0, 0.34, 1.56);
  bedGroup.add(footboard);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.34, 2.94),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
  );
  mattress.position.y = 0.56;
  bedGroup.add(mattress);

  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.82 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.95), blanketMat);
  blanket.position.set(0, 0.74, 0.46);
  bedGroup.add(blanket);

  [-0.5, 0.5].forEach((px) => {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.18, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    pillow.position.set(px, 0.8, -1.04);
    bedGroup.add(pillow);
  });

  // Meja nakas kecil + lampu tidur di samping kanan kepala kasur
  const nightstand = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.62, 0.58),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 })
  );
  nightstand.position.set(1.48, 0.31, -1.16);
  bedGroup.add(nightstand);

  const bedLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.17, 0.25, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
    })
  );
  bedLamp.position.set(1.48, 0.8, -1.16);
  bedGroup.add(bedLamp);
  group.add(bedGroup);

  // Tanaman pot mungil
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.78 })
  );
  pot.position.set(3.65, 0.19, -3.55);
  group.add(pot);

  const plantLeaves = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 })
  );
  plantLeaves.position.set(3.65, 0.65, -3.55);
  group.add(plantLeaves);

  // --- OBJEK INTERAKTIF 1: MEJA BELAJAR (Tautan Slot Kamar) ---
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0.2, 0, -3.35);

  const deskWoodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.62 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.1, 1.15), deskWoodMat);
  deskTop.position.set(0, 0.82, 0);
  deskGroup.add(deskTop);

  const drawerCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 1.02), deskWoodMat);
  drawerCabinet.position.set(0.84, 0.39, 0);
  deskGroup.add(drawerCabinet);

  [-1.08, -1.08].forEach((lx, idx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), deskWoodMat);
    leg.position.set(lx, 0.39, idx === 0 ? -0.46 : 0.46);
    deskGroup.add(leg);
  });

  const chairMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.58), chairMat);
  chairSeat.position.set(-0.22, 0.48, 0.78);
  deskGroup.add(chairSeat);

  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.08), chairMat);
  chairBack.position.set(-0.22, 0.78, 1.04);
  deskGroup.add(chairBack);

  [
    [-0.48, 0.54],
    [0.04, 0.54],
    [-0.48, 1.02],
    [0.04, 1.02],
  ].forEach(([cx, cz]) => {
    const cLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.06), chairMat);
    cLeg.position.set(cx, 0.23, cz);
    deskGroup.add(cLeg);
  });

  const openBookLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
  );
  openBookLeft.position.set(-0.28, 0.89, 0.05);
  openBookLeft.rotation.z = 0.06;
  deskGroup.add(openBookLeft);

  const openBookRight = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
  );
  openBookRight.position.set(0.03, 0.89, 0.05);
  openBookRight.rotation.z = -0.06;
  deskGroup.add(openBookRight);

  [
    [0x2563eb, 0.91, -0.86, -0.18, 0.1],
    [0x10b981, 0.99, -0.84, -0.2, -0.08],
    [0xf59e0b, 1.07, -0.86, -0.17, 0.04],
  ].forEach(([col, y, x, z, rot]) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.075, 0.3),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
    );
    book.position.set(x, y, z);
    book.rotation.y = rot;
    deskGroup.add(book);
  });

  const deskLampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.15, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  deskLampBase.position.set(0.76, 0.9, -0.22);
  deskGroup.add(deskLampBase);

  const deskLampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 })
  );
  deskLampStem.position.set(0.76, 1.14, -0.22);
  deskGroup.add(deskLampStem);

  const deskLampHead = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.22, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    })
  );
  deskLampHead.position.set(0.68, 1.38, -0.16);
  deskLampHead.rotation.z = 0.42;
  deskGroup.add(deskLampHead);

  const deskBoardTex = createPanelTexture({
    badge: '📚 MEJA BELAJAR',
    title: 'KOLEKSI TAUTAN KAMAR',
    subtitle: 'Klik untuk membuka & mengelola tautan kamar ini',
    cta: 'Buka Daftar Tautan',
    bgTop: '#064e3b',
    bgBottom: '#0f172a',
    accentHex: '#34d399',
    width: 640,
    height: 320,
  });
  disposables.push(deskBoardTex);
  const deskBoardMat = new THREE.MeshStandardMaterial({
    map: deskBoardTex,
    emissive: 0x10b981,
    emissiveIntensity: 0.16,
    roughness: 0.42,
  });
  const deskBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.12), deskBoardMat);
  deskBoard.position.set(0, 2.02, -0.96);
  deskGroup.add(deskBoard);

  const deskLabel = createLabelSprite('📚 Meja Belajar — Tautan Kamar', '#34d399', 2.8, 0.56);
  deskLabel.position.set(0, 2.85, -0.3);
  deskLabel.userData = { baseY: 2.85, phase: 0.4 };
  deskGroup.add(deskLabel);
  floatingSprites.push(deskLabel);

  registerInteriorInteractive(deskGroup, {
    id: 'kamar-meja-belajar',
    type: 'interior-primary',
    label: '📚 Meja Belajar (Tautan Kamar)',
    highlightColor: 0x34d399,
  });
  group.add(deskGroup);
  interactiveObjects.push(deskGroup);

  // --- OBJEK INTERAKTIF 2: LEMARI MEMORI (Langsung Tab 📌 Pin Pribadi Saya) ---
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(3.85, 0, -0.35);
  cabinetGroup.rotation.y = -Math.PI / 2;

  const cabWoodMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.65 });
  const cabTrimMat = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.55 });

  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.25, 0.82), cabWoodMat);
  cabBody.position.set(0, 1.125, 0);
  cabinetGroup.add(cabBody);

  [0.52, 1.12, 1.72].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.86), cabTrimMat);
    shelf.position.set(0, sy, 0.02);
    cabinetGroup.add(shelf);
  });

  [
    [-0.65, 0.78, 0x38bdf8],
    [0.0, 0.78, 0xfbbf24],
    [0.65, 0.78, 0x34d399],
    [-0.55, 1.38, 0xf472b6],
    [0.35, 1.38, 0xa78bfa],
  ].forEach(([bx, by, col]) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.34, 0.52),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    box.position.set(bx, by, 0.2);
    cabinetGroup.add(box);
  });

  const pinPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'LEMARI MEMORI',
    subtitle: 'Simpan catatan & tautan pribadi di kamar ini',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#2e1065',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(pinPanelTex);
  const pinPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 0.96),
    new THREE.MeshStandardMaterial({
      map: pinPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.2,
      roughness: 0.38,
    })
  );
  pinPanel.position.set(0, 2.04, 0.44);
  cabinetGroup.add(pinPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa855f7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.66, 0.1);
  cabinetGroup.add(pinGem);

  const cabLabel = createLabelSprite('📌 Lemari Memori (Pin Pribadi Saya)', '#c084fc', 2.85, 0.56);
  cabLabel.position.set(0, 3.12, 0.15);
  cabLabel.userData = { baseY: 3.12, phase: 1.4 };
  cabinetGroup.add(cabLabel);
  floatingSprites.push(cabLabel);

  registerInteriorInteractive(cabinetGroup, {
    id: 'kamar-lemari-memori',
    type: 'interior-pin',
    label: '📌 Lemari Memori (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(cabinetGroup);
  interactiveObjects.push(cabinetGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KELUAR ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#fbbf24',
    doorHex: 0x7c4a2d,
    signTitle: 'KELUAR KAMAR',
    signSubtitle: 'Kembali ke Rumah',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'kamar-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Keluar — Kembali ke Rumah',
    highlightColor: 0xfbbf24,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const warmPointLight = new THREE.PointLight(0xffedd5, 1.3, 14);
  warmPointLight.position.set(0, 3.05, -0.3);
  group.add(warmPointLight);

  // Sentuhan Kontras Sub-Model Daratan (`standar`):
  // 1) `pendopo-nusantara`: nuansa kayu jati hangat, pilar soko guru sudut, & bingkai ukir Nusantara
  const pendopoAccentGroup = new THREE.Group();
  pendopoAccentGroup.name = 'interior-kamar-accent-pendopo';
  pendopoAccentGroup.visible = false;

  const teakDarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.72 });
  const teakCarveMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 });
  const nusantaraGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.38,
    metalness: 0.45,
  });

  // 4 Pilar kayu jati sudut ruangan + panel wainscoting kayu jati hangat
  [
    [-roomW / 2 + 0.16, -roomD / 2 + 0.16],
    [roomW / 2 - 0.16, -roomD / 2 + 0.16],
    [-roomW / 2 + 0.16, roomD / 2 - 0.16],
    [roomW / 2 - 0.16, roomD / 2 - 0.16],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, roomH - 0.1, 0.28), teakDarkMat);
    col.position.set(px, roomH / 2, pz);
    pendopoAccentGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), nusantaraGoldMat);
    cap.position.set(px, roomH - 0.22, pz);
    pendopoAccentGroup.add(cap);
  });

  // Panel kayu jati bawah dinding & lis ukir emas Nusantara di keliling dinding
  [
    [roomW - 0.3, 1.05, 0.06, 0, 0.56, -roomD / 2 + 0.05],
    [roomW - 0.3, 1.05, 0.06, 0, 0.56, roomD / 2 - 0.05],
    [0.06, 1.05, roomD - 0.3, -roomW / 2 + 0.05, 0.56, 0],
    [0.06, 1.05, roomD - 0.3, roomW / 2 - 0.05, 0.56, 0],
  ].forEach(([w, h, d, x, y, z]) => {
    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), teakCarveMat);
    wainscot.position.set(x, y, z);
    pendopoAccentGroup.add(wainscot);
  });

  // Mahkota bingkai ukir Nusantara di atas Meja Belajar
  const carveCrest = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 0.1), nusantaraGoldMat);
  carveCrest.position.set(0.2, 2.74, -roomD / 2 + 0.09);
  pendopoAccentGroup.add(carveCrest);
  const carveDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), nusantaraGoldMat);
  carveDiamond.position.set(0.2, 2.94, -roomD / 2 + 0.1);
  pendopoAccentGroup.add(carveDiamond);
  group.add(pendopoAccentGroup);

  // Balok tumpang sari kayu jati di plafon (ikut cutaway saat Mode Atas)
  const pendopoCeilingBeams = new THREE.Group();
  pendopoCeilingBeams.visible = false;
  [-2.2, 0, 2.2].forEach((bz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.4, 0.16, 0.22), teakDarkMat);
    beam.position.set(0, roomH - 0.1, bz);
    pendopoCeilingBeams.add(beam);
  });
  ceilingGroup.add(pendopoCeilingBeams);

  // 2) `studio-bengkel`: rangka baja gelap, kolom I-beam sudut, X-bracing industrial, & balok rangka loft
  const industrialAccentGroup = new THREE.Group();
  industrialAccentGroup.name = 'interior-kamar-accent-industrial';
  industrialAccentGroup.visible = false;

  const steelLoftMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.52,
  });
  const safetyAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // 4 Kolom baja I-beam sudut + garis keselamatan amber di bawah
  [
    [-roomW / 2 + 0.15, -roomD / 2 + 0.15],
    [roomW / 2 - 0.15, -roomD / 2 + 0.15],
    [-roomW / 2 + 0.15, roomD / 2 - 0.15],
    [roomW / 2 - 0.15, roomD / 2 - 0.15],
  ].forEach(([px, pz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH - 0.08, 0.24), steelLoftMat);
    beam.position.set(px, roomH / 2, pz);
    industrialAccentGroup.add(beam);
  });

  // Rangka baja silang X-bracing di dinding kiri & kanan
  [-1, 1].forEach((dir) => {
    const leftBrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 3.8), steelLoftMat);
    leftBrace.position.set(-roomW / 2 + 0.08, 2.25, 1.55);
    leftBrace.rotation.x = dir * 0.52;
    industrialAccentGroup.add(leftBrace);
  });

  // Sabuk baja + garis kuning-amber tipis di dinding belakang atas meja
  const steelHeader = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.3, 0.16, 0.1), steelLoftMat);
  steelHeader.position.set(0, 3.02, -roomD / 2 + 0.08);
  industrialAccentGroup.add(steelHeader);
  const amberLine = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.4, 0.06, 0.11), safetyAmberMat);
  amberLine.position.set(0, 2.91, -roomD / 2 + 0.08);
  industrialAccentGroup.add(amberLine);
  group.add(industrialAccentGroup);

  // Rangka baja plafon loft industrial (ikut cutaway saat Mode Atas)
  const industrialCeilingBeams = new THREE.Group();
  industrialCeilingBeams.visible = false;
  [-2.6, 0, 2.6].forEach((bz) => {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.35, 0.18, 0.16), steelLoftMat);
    truss.position.set(0, roomH - 0.12, bz);
    industrialCeilingBeams.add(truss);
  });
  ceilingGroup.add(industrialCeilingBeams);

  // 3) `sawah-kebun`: aksen kayu hangat & anyaman bambu agraria Nusantara
  const sawahAccentGroup = new THREE.Group();
  sawahAccentGroup.name = 'interior-kamar-accent-sawah-kebun';
  sawahAccentGroup.visible = false;

  const bambooWarmMat = new THREE.MeshStandardMaterial({ color: 0xc2a76f, roughness: 0.78 });
  const bambooDarkMat = new THREE.MeshStandardMaterial({ color: 0x8b6b38, roughness: 0.76 });
  const agrariaLeafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.72 });

  // 4 Tiang bambu sudut & panel anyaman bambu bawah dinding
  [
    [-roomW / 2 + 0.16, -roomD / 2 + 0.16],
    [roomW / 2 - 0.16, -roomD / 2 + 0.16],
    [-roomW / 2 + 0.16, roomD / 2 - 0.16],
    [roomW / 2 - 0.16, roomD / 2 - 0.16],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, roomH - 0.1, 7), bambooWarmMat);
    col.position.set(px, roomH / 2, pz);
    sawahAccentGroup.add(col);
  });
  [
    [roomW - 0.3, 1.0, 0.06, 0, 0.54, -roomD / 2 + 0.05],
    [roomW - 0.3, 1.0, 0.06, 0, 0.54, roomD / 2 - 0.05],
    [0.06, 1.0, roomD - 0.3, -roomW / 2 + 0.05, 0.54, 0],
    [0.06, 1.0, roomD - 0.3, roomW / 2 - 0.05, 0.54, 0],
  ].forEach(([w, h, d, x, y, z]) => {
    const weave = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bambooWarmMat);
    weave.position.set(x, y, z);
    sawahAccentGroup.add(weave);
  });
  // Panel kisi bambu hias & hiasan padi di dinding belakang atas meja
  for (let i = -3; i <= 3; i += 1) {
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.1, 6), bambooDarkMat);
    bPole.position.set(i * 0.42, 2.7, -roomD / 2 + 0.08);
    sawahAccentGroup.add(bPole);
  }
  const sawahHeaderBar = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.1), bambooDarkMat);
  sawahHeaderBar.position.set(0, 3.22, -roomD / 2 + 0.09);
  sawahAccentGroup.add(sawahHeaderBar);
  // Pot tanaman hijau agraria di sudut belakang kanan
  const potMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 8), bambooDarkMat);
  potMesh.position.set(3.55, 0.24, -3.55);
  sawahAccentGroup.add(potMesh);
  const plantBush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), agrariaLeafMat);
  plantBush.position.set(3.55, 0.68, -3.55);
  sawahAccentGroup.add(plantBush);
  group.add(sawahAccentGroup);

  const sawahCeilingBeams = new THREE.Group();
  sawahCeilingBeams.visible = false;
  [-2.4, 0, 2.4].forEach((bz) => {
    const rafter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, roomW - 0.4, 7), bambooDarkMat);
    rafter.rotation.z = Math.PI / 2;
    rafter.position.set(0, roomH - 0.1, bz);
    sawahCeilingBeams.add(rafter);
  });
  ceilingGroup.add(sawahCeilingBeams);

  // 4) `kota-teknologi`: aksen smart-loft modern (panel kaca gelap, lis cyan lembut, rak futuristik)
  const techAccentGroup = new THREE.Group();
  techAccentGroup.name = 'interior-kamar-accent-kota-teknologi';
  techAccentGroup.visible = false;

  const techDarkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.18,
    metalness: 0.65,
  });
  const techCyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    roughness: 0.18,
  });

  // Panel kaca gelap & garis LED cyan vertikal di sudut
  [
    [-roomW / 2 + 0.14, -roomD / 2 + 0.14],
    [roomW / 2 - 0.14, -roomD / 2 + 0.14],
    [-roomW / 2 + 0.14, roomD / 2 - 0.14],
    [roomW / 2 - 0.14, roomD / 2 - 0.14],
  ].forEach(([px, pz]) => {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, roomH - 0.08, 0.22), techDarkGlassMat);
    pil.position.set(px, roomH / 2, pz);
    techAccentGroup.add(pil);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, roomH - 0.24, 0.05), techCyanGlowMat);
    led.position.set(px * 0.96, roomH / 2, pz * 0.96);
    techAccentGroup.add(led);
  });
  // Panel dinding kaca gelap & strip cyan horizontal atas meja
  const techWallPanel = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.8, 1.45, 0.06), techDarkGlassMat);
  techWallPanel.position.set(0, 2.38, -roomD / 2 + 0.05);
  techAccentGroup.add(techWallPanel);
  const techTopLed = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.5, 0.05, 0.09), techCyanGlowMat);
  techTopLed.position.set(0, 3.12, -roomD / 2 + 0.07);
  techAccentGroup.add(techTopLed);
  // Rak melayang futuristik di dinding kiri
  [1.75, 2.35].forEach((sy) => {
    const floatShelf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 2.1), techDarkGlassMat);
    floatShelf.position.set(-roomW / 2 + 0.2, sy, 1.75);
    techAccentGroup.add(floatShelf);
    const shelfEdge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.1), techCyanGlowMat);
    shelfEdge.position.set(-roomW / 2 + 0.36, sy, 1.75);
    techAccentGroup.add(shelfEdge);
  });
  group.add(techAccentGroup);

  const techCeilingBeams = new THREE.Group();
  techCeilingBeams.visible = false;
  [-2.2, 2.2].forEach((bz) => {
    const lightBar = new THREE.Mesh(new THREE.BoxGeometry(roomW - 1.4, 0.06, 0.14), techCyanGlowMat);
    lightBar.position.set(0, roomH - 0.08, bz);
    techCeilingBeams.add(lightBar);
  });
  ceilingGroup.add(techCeilingBeams);

  // 5) `kabin-pegunungan`: aksen kabin kayu log hangat & ornamen perapian batu pegunungan
  const cabinAccentGroup = new THREE.Group();
  cabinAccentGroup.name = 'interior-kamar-accent-kabin-pegunungan';
  cabinAccentGroup.visible = false;

  const pineLogMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.84 });
  const pineLogLightMat = new THREE.MeshStandardMaterial({ color: 0x8d5730, roughness: 0.8 });
  const hearthStoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  const emberGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 1.05,
    roughness: 0.25,
  });

  // 4 Kolom gelondongan kayu pinus sudut + balok kayu horizontal dinding
  [
    [-roomW / 2 + 0.18, -roomD / 2 + 0.18],
    [roomW / 2 - 0.18, -roomD / 2 + 0.18],
    [-roomW / 2 + 0.18, roomD / 2 - 0.18],
    [roomW / 2 - 0.18, roomD / 2 - 0.18],
  ].forEach(([px, pz]) => {
    const logCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, roomH - 0.06, 8), pineLogMat);
    logCol.position.set(px, roomH / 2, pz);
    cabinAccentGroup.add(logCol);
  });
  [0.42, 0.92, 2.95].forEach((ly) => {
    const backLog = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, roomW - 0.4, 7), pineLogLightMat);
    backLog.rotation.z = Math.PI / 2;
    backLog.position.set(0, ly, -roomD / 2 + 0.09);
    cabinAccentGroup.add(backLog);
  });
  // Ornamen Perapian Batu Pegunungan di dinding kiri bagian belakang (x = -4.22, z = 2.0, aman dari kasur & walkBounds)
  const fireplaceGroup = new THREE.Group();
  fireplaceGroup.position.set(-roomW / 2 + 0.34, 0, 2.05);
  const hearthBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 1.48), hearthStoneMat);
  hearthBase.position.set(0, 0.68, 0);
  fireplaceGroup.add(hearthBase);
  const chimneyShaft = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.25, 0.92), hearthStoneMat);
  chimneyShaft.position.set(-0.06, 2.42, 0);
  fireplaceGroup.add(chimneyShaft);
  const mantelBeam = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 1.66), pineLogMat);
  mantelBeam.position.set(0.02, 1.38, 0);
  fireplaceGroup.add(mantelBeam);
  const fireBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.68, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95 })
  );
  fireBox.position.set(0.28, 0.44, 0);
  fireplaceGroup.add(fireBox);
  const fireEmber = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), emberGlowMat);
  fireEmber.position.set(0.32, 0.34, 0);
  fireEmber.scale.set(0.7, 0.9, 1.4);
  fireplaceGroup.add(fireEmber);
  cabinAccentGroup.add(fireplaceGroup);
  group.add(cabinAccentGroup);

  const cabinCeilingBeams = new THREE.Group();
  cabinCeilingBeams.visible = false;
  [-2.3, 0, 2.3].forEach((bz) => {
    const logBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, roomW - 0.35, 8), pineLogMat);
    logBeam.rotation.z = Math.PI / 2;
    logBeam.position.set(0, roomH - 0.12, bz);
    cabinCeilingBeams.add(logBeam);
  });
  ceilingGroup.add(cabinCeilingBeams);

  // 6) `oasis-gurun`: aksen dinding terakota/pasir hangat, lengkung gurun, & lentera kuningan
  const oasisAccentGroup = new THREE.Group();
  oasisAccentGroup.name = 'interior-kamar-accent-oasis-gurun';
  oasisAccentGroup.visible = false;

  const terracottaWarmMat = new THREE.MeshStandardMaterial({ color: 0xb85d38, roughness: 0.8 });
  const sandstoneWarmMat = new THREE.MeshStandardMaterial({ color: 0xd9b078, roughness: 0.84 });
  const brassLanternMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.32,
    metalness: 0.52,
  });

  // Lengkung batu pasir hias di atas Meja Belajar & sudut
  const oasisWallArch = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.14, 7, 18, Math.PI),
    sandstoneWarmMat
  );
  oasisWallArch.position.set(0, 1.85, -roomD / 2 + 0.08);
  oasisAccentGroup.add(oasisWallArch);

  [
    [roomW - 0.3, 0.95, 0.06, 0, 0.5, -roomD / 2 + 0.05],
    [roomW - 0.3, 0.95, 0.06, 0, 0.5, roomD / 2 - 0.05],
    [0.06, 0.95, roomD - 0.3, -roomW / 2 + 0.05, 0.5, 0],
    [0.06, 0.95, roomD - 0.3, roomW / 2 - 0.05, 0.5, 0],
  ].forEach(([w, h, d, x, y, z]) => {
    const dado = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), terracottaWarmMat);
    dado.position.set(x, y, z);
    oasisAccentGroup.add(dado);
  });

  // 2 Lentera kuningan gantung / tiang sudut hangat di sisi meja belajar
  [-2.25, 2.35].forEach((lx) => {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6), brassLanternMat);
    chain.position.set(lx, 2.95, -roomD / 2 + 0.42);
    oasisAccentGroup.add(chain);
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), brassLanternMat);
    lantern.position.set(lx, 2.35, -roomD / 2 + 0.42);
    lantern.scale.set(0.85, 1.25, 0.85);
    oasisAccentGroup.add(lantern);
  });
  group.add(oasisAccentGroup);

  const oasisCeilingBeams = new THREE.Group();
  oasisCeilingBeams.visible = false;
  const domeRim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 22), sandstoneWarmMat);
  domeRim.rotation.x = Math.PI / 2;
  domeRim.position.set(0, roomH - 0.08, 0);
  oasisCeilingBeams.add(domeRim);
  ceilingGroup.add(oasisCeilingBeams);

  function configureRoom({
    roomLabel = 'Kamar Tidur',
    privacy = 'public',
    houseName = 'Rumah Asal',
    houseModel = 'tropis-modern',
  } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#34d399';
    const badgeText = isPrivate ? '🔒 MEJA BELAJAR PRIVAT' : '📚 MEJA BELAJAR PUBLIK';

    const cleanModel = String(houseModel || 'tropis-modern').trim().toLowerCase();
    const isPendopo = cleanModel === 'pendopo-nusantara';
    const isIndustrial = cleanModel === 'studio-bengkel';
    const isSawah = cleanModel === 'sawah-kebun';
    const isTech = cleanModel === 'kota-teknologi';
    const isCabin = cleanModel === 'kabin-pegunungan';
    const isOasis = cleanModel === 'oasis-gurun';

    pendopoAccentGroup.visible = isPendopo;
    pendopoCeilingBeams.visible = isPendopo;
    industrialAccentGroup.visible = isIndustrial;
    industrialCeilingBeams.visible = isIndustrial;
    sawahAccentGroup.visible = isSawah;
    sawahCeilingBeams.visible = isSawah;
    techAccentGroup.visible = isTech;
    techCeilingBeams.visible = isTech;
    cabinAccentGroup.visible = isCabin;
    cabinCeilingBeams.visible = isCabin;
    oasisAccentGroup.visible = isOasis;
    oasisCeilingBeams.visible = isOasis;

    if (isPendopo) {
      wallMat.color.setHex(0xe8d5bc);
      trimMat.color.setHex(0x5c3419);
      rug.material.color.setHex(0x7c2d12);
      rugInner.material.color.setHex(0xfde68a);
      warmPointLight.color.setHex(0xfde68a);
    } else if (isIndustrial) {
      wallMat.color.setHex(0xcbd5e1);
      trimMat.color.setHex(0x1e293b);
      rug.material.color.setHex(0x334155);
      rugInner.material.color.setHex(0x94a3b8);
      warmPointLight.color.setHex(0xfffbeb);
    } else if (isSawah) {
      wallMat.color.setHex(0xf1e5c8);
      trimMat.color.setHex(0x7c5329);
      rug.material.color.setHex(0x4d7c0f);
      rugInner.material.color.setHex(0xd9f99d);
      warmPointLight.color.setHex(0xfef3c7);
    } else if (isTech) {
      wallMat.color.setHex(0x1e293b);
      trimMat.color.setHex(0x0f172a);
      rug.material.color.setHex(0x0f172a);
      rugInner.material.color.setHex(0x22d3ee);
      warmPointLight.color.setHex(0xbae6fd);
    } else if (isCabin) {
      wallMat.color.setHex(0xdcb890);
      trimMat.color.setHex(0x5c3419);
      rug.material.color.setHex(0x7f1d1d);
      rugInner.material.color.setHex(0xfed7aa);
      warmPointLight.color.setHex(0xfdba74);
    } else if (isOasis) {
      wallMat.color.setHex(0xeed3ab);
      trimMat.color.setHex(0xa85532);
      rug.material.color.setHex(0xb45309);
      rugInner.material.color.setHex(0xfef08a);
      warmPointLight.color.setHex(0xfde68a);
    } else {
      wallMat.color.setHex(0xf5ebe0);
      trimMat.color.setHex(0x7c4a2d);
      rug.material.color.setHex(0xb45309);
      rugInner.material.color.setHex(0xfef3c7);
      warmPointLight.color.setHex(0xffedd5);
    }

    blanketMat.color.setHex(
      isPrivate
        ? 0xb45309
        : isPendopo
          ? 0x9a3412
          : isIndustrial
            ? 0x334155
            : isSawah
              ? 0x65a30d
              : isTech
                ? 0x0284c7
                : isCabin
                  ? 0x991b1b
                  : isOasis
                    ? 0xc2410c
                    : 0x0d9488
    );

    const prevBoardMap = deskBoardMat.map;
    deskBoardMat.map = createPanelTexture({
      badge: badgeText,
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Brankas privat pemilik • Tersimpan aman'
        : isPendopo
          ? 'Kamar Kayu Jati Nusantara • Klik untuk lihat / edit'
          : isIndustrial
            ? 'Studio Loft Industrial • Klik untuk lihat / edit'
            : isSawah
              ? 'Kamar Anyaman Bambu Agraria • Klik untuk lihat / edit'
              : isTech
                ? 'Smart-Loft Kota Teknologi • Klik untuk lihat / edit'
                : isCabin
                  ? 'Kamar Kabin Kayu & Perapian • Klik untuk lihat / edit'
                  : isOasis
                    ? 'Kamar Terakota Oasis Gurun • Klik untuk lihat / edit'
                    : 'Tautan terbuka kamar • Klik untuk lihat / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate
        ? '#451a03'
        : isPendopo
          ? '#5c2d16'
          : isIndustrial
            ? '#1e293b'
            : isSawah
              ? '#365314'
              : isTech
                ? '#0c4a6e'
                : isCabin
                  ? '#5c2d16'
                  : isOasis
                    ? '#7c2d12'
                    : '#064e3b',
      bgBottom: '#0f172a',
      accentHex: isTech && !isPrivate ? '#22d3ee' : accentHex,
      width: 640,
      height: 320,
    });
    deskBoardMat.emissive.set(accentHex);
    deskBoardMat.needsUpdate = true;
    prevBoardMap?.dispose();

    updateLabelSprite(deskLabel, `${isPrivate ? '🔒' : '📚'} Meja Belajar — ${roomLabel}`, accentHex);
    deskGroup.userData.label = `${isPrivate ? '🔒' : '📚'} Meja Belajar (${roomLabel})`;

    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR KAMAR',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#fbbf24',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExitMap?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Keluar — ${houseName}`, '#fbbf24');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 2.66 + Math.sin(elapsedTime * 2.4) * 0.06;
      deskLampHead.material.emissiveIntensity = 0.92 + Math.sin(elapsedTime * 3.1) * 0.1;
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      deskBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 2: `interior-gua` — Ruang Batu Kristal Bawah Tanah (`gua-basement`)
 * ============================================================================
 */
function buildInteriorGua(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-gua';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];
  const lanternOrbs = [];
  const crystalMats = [];

  const roomW = 9.6;
  const roomD = 8.8;
  const roomH = 3.9;

  const floorTex = createChiseledStoneTexture('#2a231e', '#171210', '#3d342d');
  floorTex.repeat.set(4, 4);
  disposables.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const stoneWallTex = createChiseledStoneTexture('#3b322b', '#1e1916', '#4c4138');
  disposables.push(stoneWallTex);
  const wallMat = new THREE.MeshStandardMaterial({ map: stoneWallTex, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.78 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0x221d1a,
  });

  // Lengkung rusuk batu gua hangat di plafon (cutaway otomatis saat Mode Atas)
  [-2.5, 0, 2.5].forEach((bz) => {
    const stoneArch = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.24, 7, 18, Math.PI), trimMat);
    stoneArch.position.set(0, 1.55, bz);
    stoneArch.scale.set(1.0, 0.52, 1.0);
    ceilingGroup.add(stoneArch);
  });

  // Gugusan kristal mineral berpendar lembut di 4 sudut ruangan gua
  const addCornerCrystalCluster = (cx, cz, baseHex, emissiveHex, phase) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(cx, 0, cz);
    const cMat = new THREE.MeshStandardMaterial({
      color: baseHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.72,
      roughness: 0.2,
    });
    cMat.userData = { phase };
    crystalMats.push(cMat);

    [
      [0, 0.72, 0, 0.24, 1.45, 0.08],
      [0.24, 0.48, 0.16, 0.17, 0.98, -0.24],
      [-0.2, 0.44, -0.18, 0.16, 0.9, 0.28],
    ].forEach(([ox, oy, oz, r, h, tilt]) => {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), cMat);
      shard.position.set(ox, oy, oz);
      shard.rotation.z = tilt;
      cGroup.add(shard);
    });
    group.add(cGroup);
  };

  addCornerCrystalCluster(-4.15, -3.75, 0xfde68a, 0xf59e0b, 0.2);
  addCornerCrystalCluster(4.15, -3.75, 0x99f6e4, 0x14b8a6, 1.4);
  addCornerCrystalCluster(-4.15, 3.55, 0xd8b4fe, 0xa855f7, 2.6);
  addCornerCrystalCluster(4.15, 3.55, 0xfde68a, 0xd97706, 3.8);

  // Obor / lentera dinding gua hangat di sisi kiri & kanan
  [
    [-roomW / 2 + 0.22, -1.8],
    [-roomW / 2 + 0.22, 1.8],
    [roomW / 2 - 0.22, -1.8],
    [roomW / 2 - 0.22, 1.8],
  ].forEach(([lx, lz], idx) => {
    const torchBracket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 0.42, 6),
      new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.65 })
    );
    torchBracket.position.set(lx, 2.28, lz);
    group.add(torchBracket);

    const flameOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.05,
        roughness: 0.2,
      })
    );
    flameOrb.position.set(lx > 0 ? lx - 0.12 : lx + 0.12, 2.58, lz);
    flameOrb.userData.phase = idx * 1.1;
    group.add(flameOrb);
    lanternOrbs.push(flameOrb);
  });

  // Rak arsip kayu kuno di dinding kiri (menggantikan pipa lab baja)
  const archiveShelf = new THREE.Group();
  archiveShelf.position.set(-3.95, 0, -0.35);
  const ancientWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.78 });
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.25, 2.65), ancientWoodMat);
  shelfFrame.position.y = 1.125;
  archiveShelf.add(shelfFrame);

  [
    [0.72, -0.82, 0xb45309],
    [0.72, -0.22, 0x0f766e],
    [0.72, 0.36, 0x7c2d12],
    [0.72, 0.88, 0x1d4ed8],
    [1.46, -0.68, 0xd97706],
    [1.46, 0.0, 0x9333ea],
    [1.46, 0.66, 0x059669],
  ].forEach(([by, bz, col]) => {
    const tome = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.36, 0.36),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.68 })
    );
    tome.position.set(0.24, by, bz);
    archiveShelf.add(tome);
  });
  group.add(archiveShelf);

  // --- OBJEK INTERAKTIF 1: MEJA BATU / KAYU KUNO & ARSIP ---
  const labDeskGroup = new THREE.Group();
  labDeskGroup.position.set(0, 0, -3.35);

  const stoneTableMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.82 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 1.24), ancientWoodMat);
  deskTop.position.set(0, 0.88, 0);
  labDeskGroup.add(deskTop);

  [-1.12, 1.12].forEach((lx) => {
    const stonePedestal = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.8, 0.96), stoneTableMat);
    stonePedestal.position.set(lx, 0.4, 0);
    labDeskGroup.add(stonePedestal);
  });

  // Gulungan arsip kuno, batu kristal meja, & lentera meja hangat
  const monitorMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const scrollSheet = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.04, 0.68),
    new THREE.MeshStandardMaterial({ color: 0xf3e5c0, roughness: 0.75 })
  );
  scrollSheet.position.set(-0.22, 0.98, 0.06);
  labDeskGroup.add(scrollSheet);

  const deskCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), monitorMat);
  deskCrystal.position.set(0.84, 1.18, -0.14);
  labDeskGroup.add(deskCrystal);

  const labBoardMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🪨 MEJA BATU & ARSIP KUNO',
      title: 'RUANG BATU KRISTAL',
      subtitle: 'Klik untuk membuka & mengelola tautan ruang gua ini',
      cta: 'Buka Daftar Tautan',
      bgTop: '#292524',
      bgBottom: '#0f172a',
      accentHex: '#f59e0b',
      width: 640,
      height: 320,
    }),
    emissive: 0xf59e0b,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });
  const labBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.2), labBoardMat);
  labBoard.position.set(0, 2.25, -0.96);
  labDeskGroup.add(labBoard);

  const labLabel = createLabelSprite('🪨 Meja Batu & Arsip Kuno', '#fbbf24', 2.9, 0.56);
  labLabel.position.set(0, 3.05, -0.25);
  labLabel.userData = { baseY: 3.05, phase: 0.4 };
  labDeskGroup.add(labLabel);
  floatingSprites.push(labLabel);

  registerInteriorInteractive(labDeskGroup, {
    id: 'bunker-meja-riset',
    type: 'interior-primary',
    label: '🪨 Meja Batu & Arsip Kuno',
    highlightColor: 0xfbbf24,
  });
  group.add(labDeskGroup);
  interactiveObjects.push(labDeskGroup);

  // --- OBJEK INTERAKTIF 2: BRANKAS KRISTAL MEMORI (Pin Pribadi Saya) ---
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(3.85, 0, -0.35);
  vaultGroup.rotation.y = -Math.PI / 2;

  const vaultBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.15, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.72 })
  );
  vaultBody.position.set(0, 1.075, 0);
  vaultGroup.add(vaultBody);

  const vaultWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.055, 8, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      metalness: 0.55,
      roughness: 0.3,
    })
  );
  vaultWheel.position.set(0, 1.02, 0.5);
  vaultGroup.add(vaultWheel);

  const vaultPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'BRANKAS KRISTAL',
    subtitle: 'Simpan catatan & tautan pribadi di ruang gua ini',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#2e1065',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(vaultPanelTex);
  const vaultPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.94),
    new THREE.MeshStandardMaterial({
      map: vaultPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.2,
      roughness: 0.38,
    })
  );
  vaultPanel.position.set(0, 1.98, 0.5);
  vaultGroup.add(vaultPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa855f7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.68, 0.12);
  vaultGroup.add(pinGem);

  const vaultLabel = createLabelSprite('📌 Brankas Kristal (Pin Pribadi Saya)', '#c084fc', 2.9, 0.56);
  vaultLabel.position.set(0, 3.16, 0.15);
  vaultLabel.userData = { baseY: 3.16, phase: 1.5 };
  vaultGroup.add(vaultLabel);
  floatingSprites.push(vaultLabel);

  registerInteriorInteractive(vaultGroup, {
    id: 'bunker-brankas-memori',
    type: 'interior-pin',
    label: '📌 Brankas Kristal (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(vaultGroup);
  interactiveObjects.push(vaultGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KAYU BERBINGKAI LENGKUNG BATU ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#f59e0b',
    doorHex: 0x6b3e20,
    frameHex: 0x57534e,
    signTitle: 'PINTU LENGKUNG BATU',
    signSubtitle: 'Kembali ke Lorong Gua',
    doorStyle: 'stone-arch',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'bunker-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Lengkung Batu — Lorong Gua',
    highlightColor: 0xf59e0b,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const bunkerLight = new THREE.PointLight(0xfbbf24, 1.45, 15);
  bunkerLight.position.set(0, 3.1, -0.4);
  group.add(bunkerLight);

  function configureRoom({ roomLabel = 'Ruang Batu Kristal', privacy = 'public', houseName = 'Lorong Gua' } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#34d399';
    monitorMat.emissive.set(isPrivate ? '#f59e0b' : '#2dd4bf');

    const prevMap = labBoardMat.map;
    labBoardMat.map = createPanelTexture({
      badge: isPrivate ? '🔒 ARSIP BATU PRIVAT' : '🪨 MEJA BATU & ARSIP KUNO',
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Brankas kristal privat pemilik • Tersimpan aman'
        : 'Arsip ruang batu kristal bawah tanah • Klik untuk buka / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#1c1917',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    labBoardMat.emissive.set(accentHex);
    labBoardMat.needsUpdate = true;
    prevMap?.dispose();

    updateLabelSprite(labLabel, `${isPrivate ? '🔒' : '🪨'} Meja Batu — ${roomLabel}`, accentHex);
    labDeskGroup.userData.label = `${isPrivate ? '🔒' : '🪨'} Meja Batu & Arsip Kuno (${roomLabel})`;

    const prevExit = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU LENGKUNG BATU',
      title: 'KELUAR RUANG GUA',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#f59e0b',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExit?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Lengkung Batu — ${houseName}`, '#f59e0b');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 2.68 + Math.sin(elapsedTime * 2.4) * 0.06;
      deskCrystal.rotation.y = -elapsedTime * 1.2;
      vaultWheel.rotation.z = Math.sin(elapsedTime * 0.7) * 0.14;
      for (const orb of lanternOrbs) {
        orb.material.emissiveIntensity = 0.9 + Math.sin(elapsedTime * 3.8 + orb.userData.phase) * 0.18;
      }
      for (const cm of crystalMats) {
        cm.emissiveIntensity = 0.65 + Math.sin(elapsedTime * 1.9 + (cm.userData?.phase || 0)) * 0.16;
      }
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      labBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 3: `interior-kapal` — Kabin Nakhoda Kayu (`perahu-laut`)
 * ============================================================================
 */
function buildInteriorKapal(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-kapal';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 9.6;
  const roomD = 8.8;
  const roomH = 3.8;

  const deckWoodTex = createWoodFloorTexture('#7c4a26', '#4a2b13');
  disposables.push(deckWoodTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: deckWoodTex, roughness: 0.75 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const seaRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.03, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.88 })
  );
  seaRug.position.set(0, 0.015, 0.45);
  seaRug.userData.walkable = true;
  group.add(seaRug);
  walkableObjects.push(seaRug);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6b3e20, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.36, metalness: 0.45 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat: brassMat,
    ceilingHex: 0x452614,
  });

  // Rusuk kayu melengkung khas lambung kapal & lentera gantung kapal
  const hullRibMat = new THREE.MeshStandardMaterial({ color: 0x4a2b13, roughness: 0.75 });
  [-2.6, 0, 2.6].forEach((bz) => {
    const ribArch = new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.16, 7, 20, Math.PI), hullRibMat);
    ribArch.position.set(0, 1.52, bz);
    ribArch.scale.set(1.0, 0.5, 1.0);
    ceilingGroup.add(ribArch);
  });

  // Rak buku kayu klasik kapten di dinding kiri (di bawah & samping porthole)
  const captainBookshelf = new THREE.Group();
  captainBookshelf.position.set(-4.1, 0, -0.35);
  const shelfBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 1.28, 2.45),
    new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.72 })
  );
  shelfBody.position.y = 0.64;
  captainBookshelf.add(shelfBody);
  [
    [-0.82, 0.88, 0x0284c7],
    [-0.36, 0.88, 0xd97706],
    [0.12, 0.88, 0x059669],
    [0.62, 0.88, 0x991b1b],
    [-0.62, 0.42, 0x7c3aed],
    [0.05, 0.42, 0x0f766e],
    [0.72, 0.42, 0xb45309],
  ].forEach(([bz, by, col]) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.3, 0.34),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
    );
    book.position.set(0.22, by, bz);
    captainBookshelf.add(book);
  });
  group.add(captainBookshelf);

  const shipLanternPivot = new THREE.Group();
  shipLanternPivot.position.set(0, roomH - 0.15, -0.2);
  const lanternChain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), brassMat);
  lanternChain.position.y = -0.28;
  shipLanternPivot.add(lanternChain);
  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.15, 0.32, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );
  lanternGlass.position.y = -0.64;
  shipLanternPivot.add(lanternGlass);
  ceilingGroup.add(shipLanternPivot);

  // 2 Jendela Bundar (Porthole) Kuningan menghadap laut biru
  const oceanTex = createScenicWindowTexture('ocean');
  disposables.push(oceanTex);
  [
    [-3.1, 2.05, -roomD / 2 + 0.08, 0],
    [-roomW / 2 + 0.08, 2.05, -0.4, Math.PI / 2],
  ].forEach(([px, py, pz, ry]) => {
    const port = new THREE.Group();
    port.position.set(px, py, pz);
    port.rotation.y = ry;

    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.74, 20),
      new THREE.MeshStandardMaterial({
        map: oceanTex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.28,
        roughness: 0.15,
      })
    );
    port.add(glass);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.1, 8, 24), brassMat);
    frame.position.z = 0.03;
    port.add(frame);

    group.add(port);
  });

  // Roda kemudi dekoratif di dinding kiri
  const wheelWall = new THREE.Group();
  wheelWall.position.set(-roomW / 2 + 0.14, 1.9, 2.15);
  wheelWall.rotation.y = Math.PI / 2;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), brassMat);
  wheelWall.add(wheelRim);
  for (let a = 0; a < 4; a += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.05), brassMat);
    spoke.rotation.z = (a * Math.PI) / 4;
    wheelWall.add(spoke);
  }
  group.add(wheelWall);

  // --- OBJEK INTERAKTIF 1: MEJA PETA / NAVIGASI ---
  const mapDeskGroup = new THREE.Group();
  mapDeskGroup.position.set(0.1, 0, -3.25);

  const tableMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.65 });
  const mapTop = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, 1.3), tableMat);
  mapTop.position.set(0, 0.88, 0);
  mapDeskGroup.add(mapTop);

  [
    [-1.18, -0.5],
    [1.18, -0.5],
    [-1.18, 0.5],
    [1.18, 0.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.84, 0.14), tableMat);
    leg.position.set(lx, 0.42, lz);
    mapDeskGroup.add(leg);
  });

  const seaMapTex = createSeaMapTexture();
  disposables.push(seaMapTex);
  const seaMapSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 0.96),
    new THREE.MeshStandardMaterial({ map: seaMapTex, roughness: 0.72 })
  );
  seaMapSheet.rotation.x = -Math.PI / 2;
  seaMapSheet.position.set(-0.15, 0.95, 0.02);
  mapDeskGroup.add(seaMapSheet);

  // Kompas kuningan & teleskop kecil di meja peta
  const compassBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 12), brassMat);
  compassBase.position.set(0.96, 0.98, 0.18);
  mapDeskGroup.add(compassBase);

  const spyglass = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.62, 8), brassMat);
  spyglass.rotation.z = Math.PI / 2;
  spyglass.rotation.y = 0.35;
  spyglass.position.set(0.88, 0.99, -0.32);
  mapDeskGroup.add(spyglass);

  const navBoardMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🗺️ MEJA PETA & NAVIGASI',
      title: 'CATATAN KABIN NAKHODA',
      subtitle: 'Klik untuk membuka & mengelola tautan kabin ini',
      cta: 'Buka Daftar Tautan',
      bgTop: '#164e63',
      bgBottom: '#0f172a',
      accentHex: '#22d3ee',
      width: 640,
      height: 320,
    }),
    emissive: 0x06b6d4,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });
  const navBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.18), navBoardMat);
  navBoard.position.set(0, 2.18, -1.04);
  mapDeskGroup.add(navBoard);

  const navLabel = createLabelSprite('🗺️ Meja Peta / Navigasi', '#22d3ee', 2.85, 0.56);
  navLabel.position.set(0, 3.0, -0.25);
  navLabel.userData = { baseY: 3.0, phase: 0.4 };
  mapDeskGroup.add(navLabel);
  floatingSprites.push(navLabel);

  registerInteriorInteractive(mapDeskGroup, {
    id: 'kapal-meja-peta',
    type: 'interior-primary',
    label: '🗺️ Meja Peta / Navigasi',
    highlightColor: 0x22d3ee,
  });
  group.add(mapDeskGroup);
  interactiveObjects.push(mapDeskGroup);

  // --- OBJEK INTERAKTIF 2: PETI KAYU MEMORI (Pin Pribadi Saya) ---
  const chestGroup = new THREE.Group();
  chestGroup.position.set(3.75, 0, -0.35);
  chestGroup.rotation.y = -Math.PI / 2;

  const chestBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 1.05, 0.96),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 })
  );
  chestBody.position.set(0, 0.525, 0);
  chestGroup.add(chestBody);

  const chestLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 2.06, 10, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
  );
  chestLid.rotation.z = Math.PI / 2;
  chestLid.position.set(0, 1.05, 0);
  chestGroup.add(chestLid);

  [-0.78, 0.78].forEach((bx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 1.0), brassMat);
    strap.position.set(bx, 0.55, 0);
    chestGroup.add(strap);
  });

  const chestPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'PETI KAYU MEMORI',
    subtitle: 'Simpan catatan & tautan pribadi di kabin kapal ini',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#2e1065',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(chestPanelTex);
  const chestPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.92),
    new THREE.MeshStandardMaterial({
      map: chestPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.2,
      roughness: 0.38,
    })
  );
  chestPanel.position.set(0, 2.15, -0.32);
  chestGroup.add(chestPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa855f7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 1.82, 0.22);
  chestGroup.add(pinGem);

  const chestLabel = createLabelSprite('📌 Peti Kayu Memori (Pin Pribadi Saya)', '#c084fc', 2.9, 0.56);
  chestLabel.position.set(0, 2.95, 0.15);
  chestLabel.userData = { baseY: 2.95, phase: 1.5 };
  chestGroup.add(chestLabel);
  floatingSprites.push(chestLabel);

  registerInteriorInteractive(chestGroup, {
    id: 'kapal-peti-memori',
    type: 'interior-pin',
    label: '📌 Peti Kayu Memori (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(chestGroup);
  interactiveObjects.push(chestGroup);

  // --- OBJEK INTERAKTIF 3: PINTU PALKA KELUAR ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#22d3ee',
    doorHex: 0x7c4a2d,
    frameHex: 0x452614,
    signTitle: 'PINTU PALKA KELUAR',
    signSubtitle: 'Kembali ke Perahu Laut',
    doorStyle: 'porthole',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'kapal-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Palka Keluar — Perahu Laut',
    highlightColor: 0x22d3ee,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const cabinLight = new THREE.PointLight(0xffedd5, 1.35, 14);
  cabinLight.position.set(0, 3.05, -0.2);
  group.add(cabinLight);

  function configureRoom({ roomLabel = 'Kabin Nakhoda', privacy = 'public', houseName = 'Perahu Laut' } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#22d3ee';
    seaRug.material.color.setHex(isPrivate ? 0x92400e : 0x0e7490);

    const prevMap = navBoardMat.map;
    navBoardMat.map = createPanelTexture({
      badge: isPrivate ? '🔒 MEJA NAVIGASI PRIVAT' : '🗺️ MEJA PETA & NAVIGASI',
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Catatan pelayaran privat pemilik • Tersimpan aman'
        : 'Tautan terbuka kabin nakhoda • Klik untuk buka / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#164e63',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    navBoardMat.emissive.set(accentHex);
    navBoardMat.needsUpdate = true;
    prevMap?.dispose();

    updateLabelSprite(navLabel, `${isPrivate ? '🔒' : '🗺️'} Meja Peta — ${roomLabel}`, accentHex);
    mapDeskGroup.userData.label = `${isPrivate ? '🔒' : '🗺️'} Meja Peta / Navigasi (${roomLabel})`;

    const prevExit = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU PALKA KELUAR',
      title: 'KELUAR KABIN',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#22d3ee',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExit?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Palka Keluar — ${houseName}`, '#22d3ee');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      shipLanternPivot.rotation.z = Math.sin(elapsedTime * 1.35) * 0.08;
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 1.82 + Math.sin(elapsedTime * 2.4) * 0.06;
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      navBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 4: `interior-bawah-air` — Kapsul Observasi Laut Dalam (`bawah-air`)
 * ============================================================================
 */
function buildInteriorBawahAir(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-bawah-air';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];
  const stripMats = [];

  const roomW = 9.4;
  const roomD = 8.6;
  const roomH = 3.9;

  const deckTex = createGridFloorTexture('#0f172a', '#22d3ee', 0.28);
  disposables.push(deckTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.48, metalness: 0.35 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.45 });
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.55 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat: ribMat,
    ceilingHex: 0x0b1524,
  });

  // Rusuk melengkung metalik khas kapsul laut dalam
  [-2.6, 0, 2.6].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.16, 8, 22, Math.PI), ribMat);
    rib.position.set(0, 1.5, rz);
    rib.scale.set(1.0, 0.52, 1.0);
    ceilingGroup.add(rib);

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    stripMats.push(glowMat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(roomW - 1.2, 0.06, 0.08), glowMat);
    strip.position.set(0, roomH - 0.14, rz);
    ceilingGroup.add(strip);
  });

  // Jendela Observasi Laut Dalam biru pekat di dinding kiri & belakang-kiri
  const deepSeaTex = createScenicWindowTexture('deepsea');
  disposables.push(deepSeaTex);
  const leftObsGroup = new THREE.Group();
  leftObsGroup.position.set(-roomW / 2 + 0.08, 1.95, -0.4);
  leftObsGroup.rotation.y = Math.PI / 2;

  const obsGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.75),
    new THREE.MeshStandardMaterial({
      map: deepSeaTex,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.15,
    })
  );
  leftObsGroup.add(obsGlass);

  const obsFrame = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.14, 0.18), ribMat);
  obsFrame.position.set(0, 0.94, 0.04);
  leftObsGroup.add(obsFrame);
  const obsFrameBot = obsFrame.clone();
  obsFrameBot.position.y = -0.94;
  leftObsGroup.add(obsFrameBot);
  group.add(leftObsGroup);

  // Jendela bundar observasi sekunder di belakang kiri
  const roundObs = new THREE.Group();
  roundObs.position.set(-3.05, 2.0, -roomD / 2 + 0.08);
  const roundGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.84, 22),
    new THREE.MeshStandardMaterial({
      map: deepSeaTex,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.36,
      roughness: 0.12,
    })
  );
  roundObs.add(roundGlass);
  const roundRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.11, 8, 24), ribMat);
  roundRing.position.z = 0.04;
  roundObs.add(roundRing);
  group.add(roundObs);

  // --- OBJEK INTERAKTIF 1: KONSOL RISET BAWAH AIR ---
  const sonarGroup = new THREE.Group();
  sonarGroup.position.set(0.15, 0, -3.25);

  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.92, 1.15), ribMat);
  consoleBase.position.set(0, 0.46, 0);
  sonarGroup.add(consoleBase);

  const sonarPanelMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });
  const sonarSlope = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.56), sonarPanelMat);
  sonarSlope.position.set(0, 0.98, 0.18);
  sonarSlope.rotation.x = -0.95;
  sonarGroup.add(sonarSlope);

  const radarRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 16), sonarPanelMat);
  radarRing.position.set(-0.72, 1.06, 0.12);
  radarRing.rotation.x = -0.95;
  sonarGroup.add(radarRing);

  const kapsulBoardMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🫧 MEJA RISET OSEANOGRAFI',
      title: 'KAPSUL OBSERVASI LAUT DALAM',
      subtitle: 'Klik untuk membuka & mengelola tautan kapsul ini',
      cta: 'Buka Daftar Tautan',
      bgTop: '#083344',
      bgBottom: '#0f172a',
      accentHex: '#2dd4bf',
      width: 640,
      height: 320,
    }),
    emissive: 0x14b8a6,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });
  const kapsulBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.24), kapsulBoardMat);
  kapsulBoard.position.set(0, 2.2, -0.92);
  sonarGroup.add(kapsulBoard);

  // Tabung spesimen laut dalam bercahaya cyan-teal di sisi kanan meja oseanografi
  [0.72, 1.06].forEach((sx, idx) => {
    const vial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.38, 8),
      new THREE.MeshStandardMaterial({
        color: idx === 0 ? 0x67e8f9 : 0x5eead4,
        emissive: idx === 0 ? 0x06b6d4 : 0x14b8a6,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      })
    );
    vial.position.set(sx, 1.12, -0.22);
    sonarGroup.add(vial);
  });

  const sonarLabel = createLabelSprite('🫧 Meja Riset Oseanografi', '#2dd4bf', 2.85, 0.56);
  sonarLabel.position.set(0, 3.05, -0.2);
  sonarLabel.userData = { baseY: 3.05, phase: 0.4 };
  sonarGroup.add(sonarLabel);
  floatingSprites.push(sonarLabel);

  registerInteriorInteractive(sonarGroup, {
    id: 'kapsul-konsol-riset',
    type: 'interior-primary',
    label: '🫧 Meja Riset Oseanografi',
    highlightColor: 0x2dd4bf,
  });
  group.add(sonarGroup);
  interactiveObjects.push(sonarGroup);

  // --- OBJEK INTERAKTIF 2: LOKER MEMORI (Pin Pribadi Saya) ---
  const lockerGroup = new THREE.Group();
  lockerGroup.position.set(3.75, 0, -0.3);
  lockerGroup.rotation.y = -Math.PI / 2;

  const lockerBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.25, 0.84),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.5 })
  );
  lockerBody.position.set(0, 1.125, 0);
  lockerGroup.add(lockerBody);

  [-0.52, 0.52].forEach((dx) => {
    const doorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 1.92, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 })
    );
    doorPlate.position.set(dx, 1.1, 0.44);
    lockerGroup.add(doorPlate);
  });

  const lockerPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'LOKER MEMORI',
    subtitle: 'Simpan catatan & tautan pribadi di kapsul laut ini',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#2e1065',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(lockerPanelTex);
  const lockerPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.94),
    new THREE.MeshStandardMaterial({
      map: lockerPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.22,
      roughness: 0.35,
    })
  );
  lockerPanel.position.set(0, 1.88, 0.49);
  lockerGroup.add(lockerPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xc084fc,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.68, 0.12);
  lockerGroup.add(pinGem);

  const lockerLabel = createLabelSprite('📌 Loker Memori (Pin Pribadi Saya)', '#c084fc', 2.85, 0.56);
  lockerLabel.position.set(0, 3.16, 0.15);
  lockerLabel.userData = { baseY: 3.16, phase: 1.5 };
  lockerGroup.add(lockerLabel);
  floatingSprites.push(lockerLabel);

  registerInteriorInteractive(lockerGroup, {
    id: 'kapsul-loker-memori',
    type: 'interior-pin',
    label: '📌 Loker Memori (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(lockerGroup);
  interactiveObjects.push(lockerGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KEDAP AIR KELUAR ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#2dd4bf',
    doorHex: 0x334155,
    frameHex: 0x0f172a,
    signTitle: 'PINTU KEDAP AIR',
    signSubtitle: 'Kembali ke Tabung Bawah Air',
    doorStyle: 'airlock',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'kapsul-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Kedap Air Keluar — Tabung Bawah Air',
    highlightColor: 0x2dd4bf,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const aquaLight = new THREE.PointLight(0x38bdf8, 1.45, 14);
  aquaLight.position.set(0, 3.1, -0.3);
  group.add(aquaLight);

  function configureRoom({ roomLabel = 'Kapsul Observasi', privacy = 'public', houseName = 'Tabung Bawah Air' } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#2dd4bf';
    sonarPanelMat.emissive.set(accentHex);
    aquaLight.color.setHex(isPrivate ? 0xfde68a : 0x38bdf8);
    for (const m of stripMats) {
      m.color.setHex(isPrivate ? 0xfef3c7 : 0xa5f3fc);
      m.emissive.setHex(isPrivate ? 0xf59e0b : 0x14b8a6);
    }

    const prevMap = kapsulBoardMat.map;
    kapsulBoardMat.map = createPanelTexture({
      badge: isPrivate ? '🔒 RISET OSEANOGRAFI PRIVAT' : '🫧 MEJA RISET OSEANOGRAFI',
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Arsip riset privat pemilik • Tersimpan aman'
        : 'Tautan terbuka kapsul observasi laut dalam • Klik untuk buka / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#083344',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    kapsulBoardMat.emissive.set(accentHex);
    kapsulBoardMat.needsUpdate = true;
    prevMap?.dispose();

    updateLabelSprite(sonarLabel, `${isPrivate ? '🔒' : '🫧'} Riset Oseanografi — ${roomLabel}`, accentHex);
    sonarGroup.userData.label = `${isPrivate ? '🔒' : '🫧'} Meja Riset Oseanografi (${roomLabel})`;

    const prevExit = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU BULKHEAD',
      title: 'KELUAR KAPSUL',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#2dd4bf',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExit?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Kedap Air — ${houseName}`, '#2dd4bf');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 2.68 + Math.sin(elapsedTime * 2.4) * 0.06;
      radarRing.rotation.z = elapsedTime * 1.1;
      for (const m of stripMats) {
        m.emissiveIntensity = 0.78 + Math.sin(elapsedTime * 2.0) * 0.14;
      }
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      kapsulBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 5: `interior-balon` — Kabin Gondola Awan (`balon-angkasa`)
 * ============================================================================
 */
function buildInteriorBalon(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-balon';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 9.6;
  const roomD = 8.8;
  const roomH = 3.9;

  const floorTex = createWoodFloorTexture('#c99a6b', '#9a6b3e');
  disposables.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const skyRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.03, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.85 })
  );
  skyRug.position.set(0, 0.015, 0.45);
  skyRug.userData.walkable = true;
  group.add(skyRug);
  walkableObjects.push(skyRug);

  // Dinding anyaman kayu / rotan hangat + lis kuningan gondola balon udara
  const wovenTex = createWovenWoodTexture('#c8935c', '#8c5a2b', '#e6be8a');
  disposables.push(wovenTex);
  const wallMat = new THREE.MeshStandardMaterial({ map: wovenTex, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.52 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat: brassMat,
    ceilingHex: 0xfef3c7,
  });

  // Lengkung rusuk kuningan plafon & lentera kuningan gantung (cutaway saat Mode Atas)
  [-2.5, 0, 2.5].forEach((rz) => {
    const brassArch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.1, 7, 20, Math.PI), brassMat);
    brassArch.position.set(0, 1.56, rz);
    brassArch.scale.set(1.0, 0.5, 1.0);
    ceilingGroup.add(brassArch);
  });

  // Jendela kaca langit-langit (skylight) cerah + lentera kuningan gantung
  const skylight = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.0),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.38,
      roughness: 0.15,
    })
  );
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, roomH - 0.02, -0.2);
  ceilingGroup.add(skylight);

  const brassLantern = new THREE.Group();
  brassLantern.position.set(0, roomH - 0.55, 0.1);
  const lanternBulb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    })
  );
  brassLantern.add(lanternBulb);
  const lanternRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 6, 14), brassMat);
  lanternRing.rotation.x = Math.PI / 2;
  brassLantern.add(lanternRing);
  ceilingGroup.add(brassLantern);

  // Jendela Lengkung Terbuka menghadap gumpalan awan langit di dinding kiri & belakang-kiri
  const cloudsTex = createScenicWindowTexture('clouds');
  disposables.push(cloudsTex);

  const panoLeft = new THREE.Group();
  panoLeft.position.set(-roomW / 2 + 0.08, 1.98, -0.3);
  panoLeft.rotation.y = Math.PI / 2;

  const panoGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 1.9),
    new THREE.MeshStandardMaterial({
      map: cloudsTex,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.28,
      roughness: 0.15,
    })
  );
  panoLeft.add(panoGlass);

  // 2 Bingkai lengkung kuningan jendela gondola menghadap awan
  [-1.2, 1.2].forEach((ax) => {
    const winArch = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.085, 7, 18, Math.PI), brassMat);
    winArch.position.set(ax, 0.12, 0.06);
    panoLeft.add(winArch);
  });

  [
    [5.0, 0.12, 0.14, 0, 1.0, 0.04],
    [5.0, 0.12, 0.14, 0, -1.0, 0.04],
    [0.12, 2.1, 0.14, -2.44, 0, 0.04],
    [0.12, 2.1, 0.14, 2.44, 0, 0.04],
    [0.1, 1.95, 0.12, 0, 0, 0.05],
  ].forEach(([w, h, d, x, y, z]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brassMat);
    bar.position.set(x, y, z);
    panoLeft.add(bar);
  });
  group.add(panoLeft);

  const panoBackGroup = new THREE.Group();
  panoBackGroup.position.set(-3.1, 2.02, -roomD / 2 + 0.08);
  const panoBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.65),
    new THREE.MeshStandardMaterial({
      map: cloudsTex,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.25,
      roughness: 0.15,
    })
  );
  panoBackGroup.add(panoBack);
  const backArch = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.09, 7, 18, Math.PI), brassMat);
  backArch.position.set(0, 0.08, 0.05);
  panoBackGroup.add(backArch);
  group.add(panoBackGroup);

  // Miniatur balon udara melayang lembut di sudut kiri depan
  const miniBalloon = new THREE.Group();
  miniBalloon.position.set(-3.45, 2.25, -3.25);
  const mbSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 })
  );
  mbSphere.scale.set(1, 1.15, 1);
  miniBalloon.add(mbSphere);
  const mbBasket = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.2, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
  );
  mbBasket.position.y = -0.68;
  miniBalloon.add(mbBasket);
  group.add(miniBalloon);

  // --- OBJEK INTERAKTIF 1: MEJA KOMPAS & PETA LANGIT ---
  const helmDeskGroup = new THREE.Group();
  helmDeskGroup.position.set(0.15, 0, -3.25);

  const helmMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.58 });
  const helmBase = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.92, 1.15), helmMat);
  helmBase.position.set(0, 0.46, 0);
  helmDeskGroup.add(helmBase);

  // Peta langit & kompas kuningan terbentang di atas meja
  const skyChartTex = createSkyChartTexture();
  disposables.push(skyChartTex);
  const skyChartSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.88),
    new THREE.MeshStandardMaterial({ map: skyChartTex, roughness: 0.55 })
  );
  skyChartSheet.rotation.x = -Math.PI / 2;
  skyChartSheet.position.set(0.22, 0.94, 0.02);
  helmDeskGroup.add(skyChartSheet);

  // Roda kemudi udara & kompas kuningan
  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), brassMat);
  helmWheel.position.set(-0.88, 1.12, 0.22);
  helmWheel.rotation.x = 0.42;
  helmDeskGroup.add(helmWheel);

  const altMeter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.08, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
    })
  );
  altMeter.position.set(0.95, 0.98, 0.18);
  helmDeskGroup.add(altMeter);

  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), brassMat);
  lever.position.set(-0.98, 1.1, -0.22);
  lever.rotation.x = -0.25;
  helmDeskGroup.add(lever);

  const skyBoardMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🎈 MEJA KOMPAS & PETA LANGIT',
      title: 'KABIN GONDOLA AWAN',
      subtitle: 'Klik untuk membuka & mengelola tautan kabin ini',
      cta: 'Buka Daftar Tautan',
      bgTop: '#0369a1',
      bgBottom: '#0f172a',
      accentHex: '#38bdf8',
      width: 640,
      height: 320,
    }),
    emissive: 0x38bdf8,
    emissiveIntensity: 0.2,
    roughness: 0.35,
  });
  const skyBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.22), skyBoardMat);
  skyBoard.position.set(0, 2.2, -0.96);
  helmDeskGroup.add(skyBoard);

  const helmLabel = createLabelSprite('🎈 Meja Kompas & Peta Langit', '#38bdf8', 3.0, 0.56);
  helmLabel.position.set(0, 3.05, -0.2);
  helmLabel.userData = { baseY: 3.05, phase: 0.4 };
  helmDeskGroup.add(helmLabel);
  floatingSprites.push(helmLabel);

  registerInteriorInteractive(helmDeskGroup, {
    id: 'langit-meja-kemudi',
    type: 'interior-primary',
    label: '🎈 Meja Kompas & Peta Langit',
    highlightColor: 0x38bdf8,
  });
  group.add(helmDeskGroup);
  interactiveObjects.push(helmDeskGroup);

  // --- OBJEK INTERAKTIF 2: LEMARI KOMPAS MEMORI (Pin Pribadi Saya) ---
  const compassCabGroup = new THREE.Group();
  compassCabGroup.position.set(3.8, 0, -0.35);
  compassCabGroup.rotation.y = -Math.PI / 2;

  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.15, 0.84),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.55 })
  );
  cabBody.position.set(0, 1.075, 0);
  compassCabGroup.add(cabBody);

  const compassGlobe = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 1),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  compassGlobe.position.set(0, 2.55, 0.08);
  compassCabGroup.add(compassGlobe);

  const compassPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'LEMARI KOMPAS MEMORI',
    subtitle: 'Simpan catatan & tautan pribadi di gondola awan ini',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#2e1065',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(compassPanelTex);
  const compassPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.92, 0.94),
    new THREE.MeshStandardMaterial({
      map: compassPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.22,
      roughness: 0.35,
    })
  );
  compassPanel.position.set(0, 1.56, 0.46);
  compassCabGroup.add(compassPanel);

  const cabLabel = createLabelSprite('📌 Lemari Kompas Memori (Pin Saya)', '#c084fc', 2.95, 0.56);
  cabLabel.position.set(0, 3.12, 0.15);
  cabLabel.userData = { baseY: 3.12, phase: 1.5 };
  compassCabGroup.add(cabLabel);
  floatingSprites.push(cabLabel);

  registerInteriorInteractive(compassCabGroup, {
    id: 'langit-lemari-kompas',
    type: 'interior-pin',
    label: '📌 Lemari Kompas Memori (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(compassCabGroup);
  interactiveObjects.push(compassCabGroup);

  // --- OBJEK INTERAKTIF 3: PINTU LENGKUNG DEK UDARA KELUAR ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#fbbf24',
    doorHex: 0x8c5a2b,
    frameHex: 0xd97706,
    signTitle: 'PINTU DEK UDARA',
    signSubtitle: 'Kembali ke Balon Angkasa',
    doorStyle: 'arched-brass',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'langit-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Lengkung Dek Udara — Balon Angkasa',
    highlightColor: 0xfbbf24,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const skyCabinLight = new THREE.PointLight(0xfffbeb, 1.4, 15);
  skyCabinLight.position.set(0, 3.2, -0.2);
  group.add(skyCabinLight);

  function configureRoom({ roomLabel = 'Kabin Gondola Awan', privacy = 'public', houseName = 'Balon Angkasa' } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#38bdf8';
    skyRug.material.color.setHex(isPrivate ? 0xb45309 : 0x0284c7);

    const prevMap = skyBoardMat.map;
    skyBoardMat.map = createPanelTexture({
      badge: isPrivate ? '🔒 GONDOLA AWAN PRIVAT' : '🎈 MEJA KOMPAS & PETA LANGIT',
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Log penerbangan privat pemilik • Tersimpan aman'
        : 'Tautan terbuka kabin gondola awan • Klik untuk buka / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#0369a1',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    skyBoardMat.emissive.set(accentHex);
    skyBoardMat.needsUpdate = true;
    prevMap?.dispose();

    updateLabelSprite(helmLabel, `${isPrivate ? '🔒' : '🎈'} Meja Kompas — ${roomLabel}`, accentHex);
    helmDeskGroup.userData.label = `${isPrivate ? '🔒' : '🎈'} Meja Kompas & Peta Langit (${roomLabel})`;

    const prevExit = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU LENGKUNG DEK',
      title: 'KELUAR GONDOLA',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#fbbf24',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExit?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Dek Udara — ${houseName}`, '#fbbf24');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      miniBalloon.position.y = 2.25 + Math.sin(elapsedTime * 1.4) * 0.14;
      miniBalloon.rotation.y = elapsedTime * 0.45;
      brassLantern.rotation.z = Math.sin(elapsedTime * 1.15) * 0.06;
      compassGlobe.rotation.y = elapsedTime * 1.25;
      compassGlobe.position.y = 2.55 + Math.sin(elapsedTime * 2.3) * 0.06;
      helmWheel.rotation.z = Math.sin(elapsedTime * 0.8) * 0.12;
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      skyBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 6: `interior-cinema` — Ruang Cinema & Arcade dengan Terowongan Jalan Melingkar 360°
 * (Fase v2.7.1 — mendobrak rasa kotak tertutup menjadi koridor putar kontinu 360° + 3 Pintu Rahasia)
 * Mendukung varian `cinema`, `arcade`, `lentera`.
 * ============================================================================
 */
function buildInteriorCinema(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-cinema';
  group.visible = false;

  const floatingSprites = [];
  const animatedLanterns = [];
  const stripMats = [];
  const secretDoors = [];

  const R_OUTER = 13.6;
  const R_COLONNADE = 7.4;
  const ROOM_H = 5.6;

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x26131c, roughness: 0.72 });
  const corridorFloorMat = new THREE.MeshStandardMaterial({ color: 0x1a1220, roughness: 0.68 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x1e1624,
    roughness: 0.78,
    side: THREE.BackSide,
  });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x3b1224, roughness: 0.62 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.58,
    roughness: 0.28,
  });
  const glassBalustradeMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.34,
    roughness: 0.14,
    depthWrite: false,
  });

  // 1. Lantai Bundar Luas 360° (walkable penuh mencakup aula tengah + terowongan melingkar 360°)
  const mainFloor = new THREE.Mesh(new THREE.CircleGeometry(R_OUTER + 0.1, 48), corridorFloorMat);
  mainFloor.rotation.x = -Math.PI / 2;
  mainFloor.userData.walkable = true;
  group.add(mainFloor);
  walkableObjects.push(mainFloor);

  // Lantai aula dalam yang sedikit kontras (y = +0.014, bebas z-fighting)
  const innerFloor = new THREE.Mesh(new THREE.CircleGeometry(R_COLONNADE - 0.1, 36), floorMat);
  innerFloor.rotation.x = -Math.PI / 2;
  innerFloor.position.y = 0.014;
  innerFloor.userData.walkable = true;
  group.add(innerFloor);
  walkableObjects.push(innerFloor);

  // Karpet jalan utama Selatan -> Layar Utama (y = +0.028, bebas z-fighting)
  const aisleCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.024, 15.6), carpetMat);
  aisleCarpet.position.set(0, 0.028, 3.4);
  aisleCarpet.userData.walkable = true;
  group.add(aisleCarpet);
  walkableObjects.push(aisleCarpet);

  // Cincin garis cahaya lantai 360° pemandu jalur putar melingkar (0 THREE.Line, bebas z-fighting)
  [R_COLONNADE + 0.35, 10.45, R_OUTER - 0.65].forEach((r, idx) => {
    const sMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf43f5e,
      emissiveIntensity: idx === 1 ? 0.92 : 0.62,
      roughness: 0.25,
    });
    stripMats.push(sMat);
    const ringStrip = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 48), sMat);
    ringStrip.rotation.x = -Math.PI / 2;
    ringStrip.position.y = 0.026;
    group.add(ringStrip);
  });

  // 2. Dinding Luar Silinder Melingkar 360° + 12 Rusuk Lengkung & 2 Strip Lampu Kontinu 360°
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R_OUTER, R_OUTER, ROOM_H, 40, 1, true),
    wallMat
  );
  outerWall.position.y = ROOM_H / 2;
  group.add(outerWall);

  // Lis dasar (skirting) & lis atas melingkar 360°
  [0.14, ROOM_H - 0.18].forEach((ry) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(R_OUTER - 0.12, 0.12, 6, 48), panelMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = ry;
    group.add(band);
  });

  // 2 Strip LED lembut menyapu penuh lengkungan 360° (bawah & atas dinding koridor)
  [0.52, 4.72].forEach((ly) => {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    stripMats.push(ledMat);
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(R_OUTER - 0.18, 0.055, 6, 48), ledMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = ly;
    group.add(ledRing);
  });

  // 6 rusuk struktural dinding luar ditempatkan di celah bersih agar 100% bebas menabrak pintu rahasia, pintu keluar, & papan pin
  [33, 92, 148, -148, -92, -33].forEach((deg) => {
    const angle = (deg * Math.PI) / 180;
    const rx = Math.sin(angle) * (R_OUTER - 0.16);
    const rz = Math.cos(angle) * (R_OUTER - 0.16);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, ROOM_H - 0.35, 0.34), panelMat);
    rib.position.set(rx, ROOM_H / 2, rz);
    rib.rotation.y = Math.atan2(-rx, -rz);
    group.add(rib);

    const accentVertical = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.08), trimMat);
    accentVertical.position.set(
      Math.sin(angle) * (R_OUTER - 0.36),
      2.65,
      Math.cos(angle) * (R_OUTER - 0.36)
    );
    accentVertical.rotation.y = Math.atan2(-rx, -rz);
    group.add(accentVertical);
  });

  // 3. Cincin Kolonade Aula Dalam (r = 7.4m): 8 Pilar Lengkung + 4 Bukaan Kardinal Lebar (N/S/E/W)
  //    + 4 Jendela Pandang Kaca Lengkung Diagonal ke Layar Cinema / Arena Arcade!
  const pillarAnglesDeg = [24, -24, 66, -66, 114, -114, 156, -156];
  pillarAnglesDeg.forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const px = Math.sin(rad) * R_COLONNADE;
    const pz = Math.cos(rad) * R_COLONNADE;

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.34, 10), panelMat);
    plinth.position.set(px, 0.17, pz);
    group.add(plinth);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, ROOM_H - 0.5, 12), panelMat);
    col.position.set(px, ROOM_H / 2, pz);
    group.add(col);

    const colRing = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 6, 16), trimMat);
    colRing.rotation.x = Math.PI / 2;
    colRing.position.set(px, 3.85, pz);
    group.add(colRing);
  });

  // Balok cincin atas kolonade & cincin LED lengkung di atas seluruh bukaan
  const colonnadeHeader = new THREE.Mesh(
    new THREE.TorusGeometry(R_COLONNADE, 0.24, 8, 48),
    panelMat
  );
  colonnadeHeader.rotation.x = Math.PI / 2;
  colonnadeHeader.position.y = ROOM_H - 0.48;
  group.add(colonnadeHeader);

  const colonnadeLed = new THREE.Mesh(
    new THREE.TorusGeometry(R_COLONNADE + 0.08, 0.05, 6, 48),
    trimMat
  );
  colonnadeLed.rotation.x = Math.PI / 2;
  colonnadeLed.position.y = ROOM_H - 0.74;
  group.add(colonnadeLed);

  // 4 Jendela Pandang Lengkung Diagonal (45°, -45°, 135°, -135°) — terbuka pandangan penuh ke tengah aula!
  [45, -45, 135, -135].forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const bx = Math.sin(rad) * R_COLONNADE;
    const bz = Math.cos(rad) * R_COLONNADE;
    const bayGroup = new THREE.Group();
    bayGroup.position.set(bx, 0, bz);
    bayGroup.rotation.y = Math.atan2(-bx, -bz);

    // Dinding pendek elegan (waist-high sill) + kaca jendela pandang bening
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.68, 0.28), panelMat);
    lowWall.position.y = 0.34;
    bayGroup.add(lowWall);

    const railTrim = new THREE.Mesh(new THREE.BoxGeometry(4.58, 0.08, 0.34), trimMat);
    railTrim.position.y = 0.72;
    bayGroup.add(railTrim);

    // Panel kaca pengamatan tembus pandang ke aula cinema / arcade
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(4.35, 1.35, 0.06), glassBalustradeMat);
    glassPane.position.y = 1.44;
    bayGroup.add(glassPane);

    // Busur bingkai jendela lengkung atas
    const windowArch = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.14, 7, 22, Math.PI), panelMat);
    windowArch.position.y = 3.25;
    windowArch.scale.set(1.0, 0.65, 1.0);
    bayGroup.add(windowArch);

    group.add(bayGroup);
  });

  // 4. Plafon Kubah Koridor & Aula (otomatis tersembunyi saat Mode Atas!)
  const ceilingGroup = new THREE.Group();
  const ceilingDisc = new THREE.Mesh(
    new THREE.CircleGeometry(R_OUTER + 0.15, 40),
    new THREE.MeshStandardMaterial({ color: 0x0b0f1a, roughness: 0.92 })
  );
  ceilingDisc.rotation.x = Math.PI / 2;
  ceilingDisc.position.y = ROOM_H;
  ceilingGroup.add(ceilingDisc);

  // Cincin lampu plafon konsentris memberi kesan kubah luas & lapang
  [4.4, 10.45].forEach((cr) => {
    const ceilLed = new THREE.Mesh(
      new THREE.TorusGeometry(cr, 0.09, 6, 44),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfef3c7,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      })
    );
    ceilLed.rotation.x = Math.PI / 2;
    ceilLed.position.y = ROOM_H - 0.12;
    ceilingGroup.add(ceilLed);
  });
  group.add(ceilingGroup);

  // 5. Kursi Penonton Aula Tengah (rapi di sisi kiri/kanan lorong tengah 4.2m)
  const seatingGroup = new THREE.Group();
  const baseSeatFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  [-1.05, 0.25, 1.55].forEach((rowZ, rowIdx) => {
    const rowLift = rowIdx * 0.14;
    [-3.8, -2.75, 2.75, 3.8].forEach((sx) => {
      const seatBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.36 + rowLift, 0.68),
        baseSeatFrameMat
      );
      seatBase.position.set(sx, (0.36 + rowLift) / 2, rowZ);
      seatingGroup.add(seatBase);

      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.64), seatMat);
      cushion.position.set(sx, 0.42 + rowLift, rowZ);
      seatingGroup.add(cushion);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.64, 0.14), seatMat);
      backrest.position.set(sx, 0.74 + rowLift, rowZ + 0.26);
      seatingGroup.add(backrest);
    });
  });
  group.add(seatingGroup);

  // 6. Properti Kabinet Arcade di sekeliling galeri dalam & aula (hanya tampak pada varian `arcade`)
  const arcadePropsGroup = new THREE.Group();
  [
    [-4.1, -2.8, Math.PI / 4],
    [4.1, -2.8, -Math.PI / 4],
    [-4.1, 3.0, (3 * Math.PI) / 4],
    [4.1, 3.0, -(3 * Math.PI) / 4],
  ].forEach(([ax, az, rotY], idx) => {
    const cab = new THREE.Group();
    cab.position.set(ax, 0, az);
    cab.rotation.y = rotY;

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 1.95, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 })
    );
    body.position.y = 0.975;
    cab.add(body);

    const miniScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.48),
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: idx % 2 === 0 ? 0x22d3ee : 0xa855f7,
        emissiveIntensity: 0.95,
      })
    );
    miniScreen.position.set(0, 1.36, 0.38);
    miniScreen.rotation.x = -0.18;
    cab.add(miniScreen);

    const controlDeck = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.12, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45 })
    );
    controlDeck.position.set(0, 0.96, 0.44);
    cab.add(controlDeck);

    arcadePropsGroup.add(cab);
  });
  group.add(arcadePropsGroup);

  // 7. Paviliun Taman & Lentera Melayang 360° (khusus varian `lentera`: nuansa taman bermain hangat & lapang)
  const lenteraPropsGroup = new THREE.Group();

  // Teras paviliun taman bundar hangat di tengah aula (y = +0.02, walkable, bebas z-fighting)
  const pavilionDeck = new THREE.Mesh(
    new THREE.CircleGeometry(5.65, 36),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.78 })
  );
  pavilionDeck.rotation.x = -Math.PI / 2;
  pavilionDeck.position.y = 0.02;
  lenteraPropsGroup.add(pavilionDeck);

  // Bangku taman kayu hangat di sisi kiri & kanan aula (selaras zona kolisi kursi agar mulus tanpa kolisi baru)
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68 });
  const benchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.72,
    roughness: 0.28,
  });
  [-3.3, 3.3].forEach((bx) => {
    const bench = new THREE.Group();
    bench.position.set(bx, 0, 0.25);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 2.8), benchWoodMat);
    seat.position.y = 0.48;
    bench.add(seat);

    [-1.1, 1.1].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.16), panelMat);
      leg.position.set(0, 0.23, lz);
      bench.add(leg);
    });

    // Lampu taman kecil di ujung bangku
    const miniLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 8), benchGlowMat);
    miniLantern.position.set(0, 0.72, -1.22);
    bench.add(miniLantern);

    lenteraPropsGroup.add(bench);
  });

  // 4 Pot Tanaman Bonsai Lentera di dekat 4 jendela diagonal (dalam koridor taman 360°)
  const potMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.75 });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  [45, -45, 135, -135].forEach((deg) => {
    const rad = (deg * Math.PI) / 180;
    const px = Math.sin(rad) * 6.35;
    const pz = Math.cos(rad) * 6.35;
    const planter = new THREE.Group();
    planter.position.set(px, 0, pz);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.56, 8), potMat);
    pot.position.y = 0.28;
    planter.add(pot);

    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), foliageMat);
    bush.position.y = 0.88;
    planter.add(bush);

    lenteraPropsGroup.add(planter);
  });

  // 14 Lentera Gantung & Melayang berpendar hangat mengelilingi paviliun tengah & koridor taman 360°
  const lanternPalette = [0xf59e0b, 0xfbbf24, 0xfb7185, 0xfde68a];
  [
    [-3.6, 3.55, -2.6, 0.2],
    [3.6, 3.65, -2.6, 1.1],
    [-2.4, 3.8, 1.6, 1.8],
    [2.4, 3.8, 1.6, 2.5],
    [0, 4.15, 0.2, 3.1],
    [0, 3.75, 4.6, 3.8],
    // 8 lentera sepanjang koridor jalan melingkar 360° (r = 10.3m)
    [10.3, 3.55, 0, 0.5],
    [-10.3, 3.55, 0, 1.4],
    [0, 3.55, -10.3, 2.3],
    [0, 3.55, 10.3, 3.2],
    [7.28, 3.7, 7.28, 4.1],
    [-7.28, 3.7, 7.28, 4.9],
    [7.28, 3.7, -7.28, 5.6],
    [-7.28, 3.7, -7.28, 6.2],
  ].forEach(([lx, ly, lz, phase], idx) => {
    const lantern = new THREE.Group();
    lantern.position.set(lx, ly, lz);
    lantern.userData = { baseY: ly, phase };

    const glowHex = lanternPalette[idx % lanternPalette.length];
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.5, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: glowHex,
        emissiveIntensity: 0.95,
        roughness: 0.28,
      })
    );
    lantern.add(body);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.27, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    cap.position.y = 0.27;
    lantern.add(cap);

    const baseCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    baseCap.position.y = -0.27;
    lantern.add(baseCap);

    lenteraPropsGroup.add(lantern);
    animatedLanterns.push(lantern);
  });
  group.add(lenteraPropsGroup);

  // --- OBJEK INTERAKTIF 1: LAYAR UTAMA / KONSOL UTAMA BERCAHAYA (bebas pilar & bebas z-fighting) ---
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 0, -4.65);

  const stagePlatform = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.28, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  stagePlatform.position.set(0, 0.14, 0.05);
  screenGroup.add(stagePlatform);

  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(6.35, 3.35, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  screenFrame.position.set(0, 2.28, -0.22);
  screenGroup.add(screenFrame);

  [-3.28, 3.28].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.55, 0.36), panelMat);
    curtain.position.set(cx, 2.28, -0.18);
    screenGroup.add(curtain);
  });

  const screenMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🎬 KOLEKSI CCL INTERAKTIF',
      title: 'LAYAR UTAMA CINEMA',
      subtitle: 'Klik untuk membuka katalog & putar langsung di sini',
      cta: '▶ Buka Koleksi CCL',
      bgTop: '#1e1b4b',
      bgBottom: '#0f172a',
      accentHex: '#f43f5e',
      width: 768,
      height: 384,
    }),
    emissive: 0xf43f5e,
    emissiveIntensity: 0.26,
    roughness: 0.25,
  });
  // Offset +0.16m dari screenFrame (z = -0.22 + 0.13 + 0.03 = -0.06) -> 0 z-fighting!
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.96, 2.94), screenMat);
  screenPlane.position.set(0, 2.28, -0.05);
  screenGroup.add(screenPlane);

  const screenLabel = createLabelSprite('🎬 Layar Utama Cinema (Koleksi CCL)', '#f43f5e', 3.4, 0.66);
  screenLabel.position.set(0, 4.25, 0.15);
  screenLabel.userData = { baseY: 4.25, phase: 0.3 };
  tagClarityLabel(screenLabel, { isPortal: false, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  screenGroup.add(screenLabel);
  floatingSprites.push(screenLabel);

  registerInteriorInteractive(screenGroup, {
    id: 'cinema-layar-utama',
    type: 'interior-primary',
    label: '🎬 Layar Utama (Koleksi CCL)',
    highlightColor: 0xf43f5e,
  });
  group.add(screenGroup);
  interactiveObjects.push(screenGroup);

  // --- OBJEK INTERAKTIF 2: PAPAN PIN GALERI 360° (terbuka di dinding Timur-Utara koridor, bebas pilar) ---
  const pinAngleRad = (118 * Math.PI) / 180;
  const pinX = Math.sin(pinAngleRad) * (R_OUTER - 0.55);
  const pinZ = Math.cos(pinAngleRad) * (R_OUTER - 0.55);
  const sidePinGroup = new THREE.Group();
  sidePinGroup.position.set(pinX, 0, pinZ);
  sidePinGroup.rotation.y = Math.atan2(-pinX, -pinZ);

  const pinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.62, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
  );
  pinFrame.position.set(0, 1.85, 0);
  sidePinGroup.add(pinFrame);

  const sidePinMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '📌 PIN PRIBADI SAYA',
      title: 'PAPAN PIN GALERI',
      subtitle: 'Sematkan catatan & tautan pribadi Anda di landmark ini',
      cta: 'Buka Tab Pin Pribadi',
      bgTop: '#2e1065',
      bgBottom: '#0f172a',
      accentHex: '#c084fc',
      width: 512,
      height: 300,
    }),
    emissive: 0xa855f7,
    emissiveIntensity: 0.24,
    roughness: 0.35,
  });
  // Offset +0.14m di depan pinFrame (0 z-fighting)
  const sidePinFace = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.36), sidePinMat);
  sidePinFace.position.set(0, 1.85, 0.14);
  sidePinGroup.add(sidePinFace);

  const sidePinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xc084fc,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  sidePinGem.position.set(0, 2.92, 0.14);
  sidePinGroup.add(sidePinGem);

  const sidePinLabel = createLabelSprite('📌 Papan Pin Galeri (Pin Saya)', '#c084fc', 2.85, 0.56);
  sidePinLabel.position.set(0, 3.55, 0.18);
  sidePinLabel.userData = { baseY: 3.55, phase: 1.5 };
  tagClarityLabel(sidePinLabel, { isPortal: false, nearMinOpacity: 0.16, farMinOpacity: 0.2 });
  sidePinGroup.add(sidePinLabel);
  floatingSprites.push(sidePinLabel);

  registerInteriorInteractive(sidePinGroup, {
    id: 'cinema-papan-pin',
    type: 'interior-pin',
    label: '📌 Papan Pin Galeri (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(sidePinGroup);
  interactiveObjects.push(sidePinGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KELUAR NORMAL KE PULAU INDUK (Selatan koridor 360°) ---
  const exitDoor = createExitDoorGroup({
    zPos: R_OUTER - 0.32,
    accentHex: '#38bdf8',
    doorHex: 0x1e293b,
    signTitle: 'KELUAR RUANGAN',
    signSubtitle: 'Kembali ke Peta Pulau',
  });
  tagClarityLabel(exitDoor.labelSprite, { isPortal: true, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'cinema-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Keluar — Kembali ke Peta Pulau',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  // --- OBJEK INTERAKTIF 4–7: 4 PINTU TEROWONGAN RAHASIA BAWAH TANAH / AIR (Fase v2.7.1 — 5 Simpul Penuh) ---
  // Dipasang rapi menyatu dengan dinding lengkung luar koridor 360° (Barat-Selatan, Barat-Utara, Utara, & Timur-Selatan)
  const secretDoorSlots = [
    { id: 'cinema-secret-west-south', angleDeg: -66, defaultTarget: 'gua-basement' },
    { id: 'cinema-secret-west-north', angleDeg: -118, defaultTarget: 'bawah-air' },
    { id: 'cinema-secret-north', angleDeg: 180, defaultTarget: 'hanggar-arcade' },
    { id: 'cinema-secret-east-south', angleDeg: 66, defaultTarget: 'taman-lentera' },
  ];
  secretDoorSlots.forEach((slot) => {
    const rad = (slot.angleDeg * Math.PI) / 180;
    const dx = Math.sin(rad) * (R_OUTER - 0.34);
    const dz = Math.cos(rad) * (R_OUTER - 0.34);

    const doorProp = createSecretTunnelDoorProp({
      id: slot.id,
      targetId: slot.defaultTarget,
      style: 'corridor-hatch',
      registerInteractive: registerInteriorInteractive,
    });
    doorProp.group.position.set(dx, 0, dz);
    doorProp.group.rotation.y = Math.atan2(-dx, -dz);

    group.add(doorProp.group);
    interactiveObjects.push(doorProp.group);
    floatingSprites.push(doorProp.labelSprite);
    secretDoors.push(doorProp);
  });

  // Pencahayaan merata & nyaman (aula utama + 2 titik koridor 360°)
  const screenGlowLight = new THREE.PointLight(0xf43f5e, 1.55, 22);
  screenGlowLight.position.set(0, 3.4, -2.5);
  group.add(screenGlowLight);

  const roomFillLight = new THREE.PointLight(0xfef3c7, 0.95, 28);
  roomFillLight.position.set(0, 4.8, 6.2);
  group.add(roomFillLight);

  const backCorridorLight = new THREE.PointLight(0x93c5fd, 0.72, 22);
  backCorridorLight.position.set(0, 4.2, -10.2);
  group.add(backCorridorLight);

  function configureVariant({ variant = 'cinema', landmarkName = '', islandName = 'Pulau Asal' } = {}) {
    const v = getCinemaVariantConfig(variant);

    floorMat.color.setHex(v.floorColor);
    corridorFloorMat.color.setHex(v.wallColor);
    carpetMat.color.setHex(v.carpetColor);
    wallMat.color.setHex(v.wallColor);
    panelMat.color.setHex(v.panelColor);
    seatMat.color.setHex(v.seatColor);
    trimMat.color.setHex(v.trimColor);
    trimMat.emissive.setHex(v.accentInt);
    glassBalustradeMat.emissive.setHex(v.secondaryInt);

    stripMats.forEach((m, idx) => {
      m.emissive.setHex(idx % 2 === 0 ? v.secondaryInt : v.accentInt);
    });

    seatingGroup.visible = v.id !== 'lentera';
    arcadePropsGroup.visible = v.id === 'arcade';
    lenteraPropsGroup.visible = v.id === 'lentera';

    // Konfigurasi 4 Pintu Terowongan Rahasia untuk ketiga ruang koridor 360° (`cinema`, `arcade`, `lentera`)
    const secretOriginId =
      v.id === 'cinema'
        ? 'cinema'
        : v.id === 'arcade'
          ? 'hanggar-arcade'
          : v.id === 'lentera'
            ? 'taman-lentera'
            : '';
    const secretTargets = secretOriginId ? getSecretTunnelTargetsFor(secretOriginId) : [];
    secretDoors.forEach((doorProp, idx) => {
      const targetNode = secretTargets[idx] || null;
      doorProp.group.visible = Boolean(targetNode);
      if (targetNode) {
        doorProp.setTarget(targetNode.id);
      }
    });

    screenGlowLight.color.setHex(v.accentInt);
    roomFillLight.color.setHex(v.keyLightColor);
    backCorridorLight.color.setHex(v.secondaryInt);

    const displayTitle = landmarkName ? landmarkName.toUpperCase() : v.screenTitle;
    const prevScreenMap = screenMat.map;
    screenMat.map = createPanelTexture({
      badge: `${v.emoji} ${v.screenTitle}`,
      title: displayTitle,
      subtitle: v.screenSubtitle,
      cta: '▶ Buka Koleksi CCL & Putar',
      bgTop: v.bgHex,
      bgBottom: '#0f172a',
      accentHex: v.accentHex,
      width: 768,
      height: 384,
    });
    screenMat.emissive.setHex(v.accentInt);
    screenMat.needsUpdate = true;
    prevScreenMap?.dispose();

    updateLabelSprite(screenLabel, v.screenPrompt, v.accentHex);
    screenGroup.userData.label = v.screenPrompt;
    screenGroup.userData.highlightColor = v.accentInt;

    updateLabelSprite(sidePinLabel, `${v.pinPrompt} (Pin Saya)`, '#c084fc');
    sidePinGroup.userData.label = `${v.pinPrompt} (Pin Pribadi Saya)`;

    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR RUANGAN',
      subtitle: `Kembali ke ${islandName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: v.secondaryHex,
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExitMap?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Keluar — ${islandName}`, v.secondaryHex);

    return v;
  }

  return {
    group,
    ceilingGroup,
    floatingSprites,
    configureVariant,
    update(elapsedTime) {
      sidePinGem.rotation.y = elapsedTime * 1.6;
      sidePinGem.position.y = 2.92 + Math.sin(elapsedTime * 2.5) * 0.07;
      screenMat.emissiveIntensity = 0.24 + Math.sin(elapsedTime * 1.8) * 0.05;

      if (lenteraPropsGroup.visible) {
        for (const l of animatedLanterns) {
          l.position.y = l.userData.baseY + Math.sin(elapsedTime * 1.9 + l.userData.phase) * 0.1;
          l.rotation.y = elapsedTime * 0.5 + l.userData.phase;
        }
      }

      secretDoors.forEach((doorProp, idx) => {
        if (doorProp.group.visible) {
          doorProp.update(elapsedTime, idx * 1.15);
        }
      });

      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + (sp.userData.phase || 0)) * 0.05;
        }
      }
    },
    dispose() {
      screenMat.map?.dispose();
      sidePinMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      secretDoors.forEach((d) => d.dispose());
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 7: `interior-kelas` — Ruang Kelas 3D Sekolah (Fase v1.7c)
 * ============================================================================
 */
function buildInteriorKelas(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-kelas';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 10.6;
  const roomD = 9.8;
  const roomH = 3.9;

  // Lantai ubin hangat ruang kelas
  const floorTex = createGridFloorTexture('#e7dcc9', '#b45309', 0.14);
  disposables.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  // Dinding kelas terang hangat + lis kayu bawah (dado)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0xf8fafc,
  });

  // 2 baris lampu kelas rapi di plafon (tersembunyi otomatis saat Mode Atas)
  [-1.6, 1.4].forEach((lz) => {
    [-2.1, 2.1].forEach((lx) => {
      const lampBar = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.07, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xfef3c7,
          emissiveIntensity: 0.9,
          roughness: 0.2,
        })
      );
      lampBar.position.set(lx, roomH - 0.12, lz);
      ceilingGroup.add(lampBar);
    });
  });

  // Jendela terang di dinding kiri & kanan
  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.68 });
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  [
    [-roomW / 2 + 0.08, -1.6, Math.PI / 2],
    [-roomW / 2 + 0.08, 1.8, Math.PI / 2],
    [roomW / 2 - 0.08, -2.5, -Math.PI / 2],
  ].forEach(([wx, wz, rotY]) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(wx, 2.05, wz);
    winGroup.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.45, 0.12), winFrameMat);
    winGroup.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.2), winGlassMat);
    glass.position.z = 0.07;
    winGroup.add(glass);
    const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.14), winFrameMat);
    winGroup.add(mullionV);
    const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.14), winFrameMat);
    winGroup.add(mullionH);
    group.add(winGroup);
  });

  // Poster dinding dekoratif ringan di sisi kiri depan
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
  );
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(3.2, 3.05, -roomD / 2 + 0.09);
  group.add(clockFace);

  const clockRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.29, 0.035, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  clockRim.position.set(3.2, 3.05, -roomD / 2 + 0.12);
  group.add(clockRim);

  // --- OBJEK INTERAKTIF 1: PAPAN TULIS HIJAU BESAR + MEJA GURU (Tautan Slot Kelas) ---
  const teacherPrimaryGroup = new THREE.Group();

  // Bingkai & Papan Tulis hijau gelap di dinding depan
  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.78, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
  );
  boardFrame.position.set(0, 2.02, -roomD / 2 + 0.08);
  teacherPrimaryGroup.add(boardFrame);

  const blackboardTex = createPanelTexture({
    badge: '🏫 RUANG KELAS 3D',
    title: 'PAPAN TULIS & MATERI KELAS',
    subtitle: 'Klik Papan Tulis atau Meja Guru untuk membuka tautan belajar',
    cta: 'Buka Daftar Tautan',
    bgTop: '#14532d',
    bgBottom: '#052e16',
    accentHex: '#34d399',
    width: 768,
    height: 352,
  });
  disposables.push(blackboardTex);
  const blackboardMat = new THREE.MeshStandardMaterial({
    map: blackboardTex,
    emissive: 0x10b981,
    emissiveIntensity: 0.14,
    roughness: 0.48,
  });
  const blackboardFace = new THREE.Mesh(new THREE.PlaneGeometry(3.92, 1.54), blackboardMat);
  blackboardFace.position.set(0, 2.02, -roomD / 2 + 0.15);
  teacherPrimaryGroup.add(blackboardFace);

  // Rak kapur + kapur & penghapus papan tulis
  const chalkTray = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.08, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
  );
  chalkTray.position.set(0, 1.13, -roomD / 2 + 0.18);
  teacherPrimaryGroup.add(chalkTray);

  const eraser = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.08, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
  );
  eraser.position.set(-1.1, 1.2, -roomD / 2 + 0.2);
  teacherPrimaryGroup.add(eraser);

  [-0.55, -0.32, 0.45].forEach((cx, i) => {
    const chalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: i === 2 ? 0xfef08a : 0xf8fafc, roughness: 0.7 })
    );
    chalk.rotation.z = Math.PI / 2;
    chalk.position.set(cx, 1.19, -roomD / 2 + 0.21);
    teacherPrimaryGroup.add(chalk);
  });

  // Meja Guru di depan kelas (kiri-tengah)
  const teacherDeskGroup = new THREE.Group();
  teacherDeskGroup.position.set(-0.95, 0, -3.3);
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x9a5b25, roughness: 0.62 });
  const deskPanelMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.68 });

  const tTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.92), oakMat);
  tTop.position.set(0, 0.82, 0);
  teacherDeskGroup.add(tTop);

  const tModesty = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.66, 0.08), deskPanelMat);
  tModesty.position.set(0, 0.44, 0.38);
  teacherDeskGroup.add(tModesty);

  const tDrawer = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.76, 0.82), deskPanelMat);
  tDrawer.position.set(0.72, 0.39, 0);
  teacherDeskGroup.add(tDrawer);

  [-0.96, -0.96].forEach((lx, idx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), deskPanelMat);
    leg.position.set(lx, 0.39, idx === 0 ? -0.38 : 0.38);
    teacherDeskGroup.add(leg);
  });

  // Tumpukan buku & bola dunia mini di atas meja guru
  [
    [0x2563eb, 0.9, -0.62, 0.05],
    [0xdc2626, 0.98, -0.6, -0.08],
    [0x10b981, 1.06, -0.62, 0.04],
  ].forEach(([col, by, bx, rot]) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.07, 0.28),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
    );
    book.position.set(bx, by, -0.1);
    book.rotation.y = rot;
    teacherDeskGroup.add(book);
  });

  const globeStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  globeStand.position.set(0.68, 0.93, -0.18);
  teacherDeskGroup.add(globeStand);

  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.4,
    })
  );
  globe.position.set(0.68, 1.14, -0.18);
  teacherDeskGroup.add(globe);

  // Kursi guru di belakang meja
  const chairDarkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const tChairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.52), chairDarkMat);
  tChairSeat.position.set(-0.1, 0.46, -0.72);
  teacherDeskGroup.add(tChairSeat);
  const tChairBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.07), chairDarkMat);
  tChairBack.position.set(-0.1, 0.74, -0.96);
  teacherDeskGroup.add(tChairBack);

  teacherPrimaryGroup.add(teacherDeskGroup);

  const boardLabel = createLabelSprite('🏫 Papan Tulis & Meja Guru — Materi Kelas', '#34d399', 3.25, 0.58);
  boardLabel.position.set(0, 3.2, -roomD / 2 + 0.55);
  boardLabel.userData = { baseY: 3.2, phase: 0.35 };
  teacherPrimaryGroup.add(boardLabel);
  floatingSprites.push(boardLabel);

  registerInteriorInteractive(teacherPrimaryGroup, {
    id: 'kelas-papan-tulis',
    type: 'interior-primary',
    label: '🏫 Papan Tulis & Meja Guru (Materi Kelas)',
    highlightColor: 0x34d399,
  });
  group.add(teacherPrimaryGroup);
  interactiveObjects.push(teacherPrimaryGroup);

  // --- DEKORASI 2 BARIS BANGKU + MEJA BELAJAR SISWA (2 kolom × 2 baris, lorong tengah lega) ---
  const studentWoodMat = new THREE.MeshStandardMaterial({ color: 0xc2854c, roughness: 0.68 });
  const studentFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
  const notebookColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0x34d399];

  const deskCoords = [
    [-2.32, -0.75],
    [2.28, -0.75],
    [-2.32, 1.15],
    [2.28, 1.15],
  ];
  deskCoords.forEach(([dx, dz], idx) => {
    const unit = new THREE.Group();
    unit.position.set(dx, 0, dz);

    // Meja belajar 2 siswa
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.68), studentWoodMat);
    top.position.set(0, 0.76, -0.2);
    unit.add(top);

    const modesty = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.32, 0.05), studentWoodMat);
    modesty.position.set(0, 0.56, -0.5);
    unit.add(modesty);

    [
      [-0.86, -0.48],
      [0.86, -0.48],
      [-0.86, 0.08],
      [0.86, 0.08],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), studentFrameMat);
      leg.position.set(lx, 0.37, lz);
      unit.add(leg);
    });

    // Buku catatan kecil di atas meja siswa
    const nb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.03, 0.24),
      new THREE.MeshStandardMaterial({ color: notebookColors[idx % notebookColors.length], roughness: 0.7 })
    );
    nb.position.set(idx % 2 === 0 ? -0.35 : 0.35, 0.82, -0.18);
    nb.rotation.y = idx % 2 === 0 ? 0.12 : -0.14;
    unit.add(nb);

    // Bangku siswa berpasangan di belakang meja
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.07, 0.38), studentWoodMat);
    benchSeat.position.set(0, 0.45, 0.44);
    unit.add(benchSeat);

    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.34, 0.06), studentWoodMat);
    benchBack.position.set(0, 0.68, 0.62);
    unit.add(benchBack);

    [-0.82, 0.82].forEach((bx) => {
      const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.34), studentFrameMat);
      bLeg.position.set(bx, 0.22, 0.44);
      unit.add(bLeg);
    });

    group.add(unit);
  });

  // --- OBJEK INTERAKTIF 2: LEMARI ARSIP / LOKET KELAS (Langsung Tab 📌 Pin Pribadi Saya) ---
  const archiveGroup = new THREE.Group();
  archiveGroup.position.set(roomW / 2 - 0.52, 0, -0.25);
  archiveGroup.rotation.y = -Math.PI / 2;

  const archBodyMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.62 });
  const archTrimMat = new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.55 });

  const archBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.25, 0.82), archBodyMat);
  archBody.position.set(0, 1.125, 0);
  archiveGroup.add(archBody);

  [0.52, 1.12, 1.72].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.08, 0.86), archTrimMat);
    shelf.position.set(0, sy, 0.02);
    archiveGroup.add(shelf);
  });

  // Deretan map/binder arsip warna-warni di rak loket kelas
  [
    [-0.78, 0.8, 0x38bdf8],
    [-0.44, 0.8, 0xfbbf24],
    [-0.1, 0.8, 0x34d399],
    [0.24, 0.8, 0xf472b6],
    [0.58, 0.8, 0xa78bfa],
    [-0.6, 1.4, 0xf97316],
    [-0.18, 1.4, 0x22d3ee],
    [0.26, 1.4, 0xfacc15],
  ].forEach(([bx, by, col]) => {
    const binder = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.42, 0.48),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 })
    );
    binder.position.set(bx, by, 0.18);
    archiveGroup.add(binder);
  });

  const pinPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'LEMARI ARSIP KELAS',
    subtitle: 'Simpan catatan belajar & tautan pribadi Anda',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#1e1b4b',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(pinPanelTex);
  const pinPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 0.96),
    new THREE.MeshStandardMaterial({
      map: pinPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.18,
      roughness: 0.38,
    })
  );
  pinPanel.position.set(0, 2.04, 0.44);
  archiveGroup.add(pinPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa855f7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.66, 0.1);
  archiveGroup.add(pinGem);

  const archLabel = createLabelSprite('📌 Lemari Arsip Kelas (Pin Pribadi Saya)', '#c084fc', 2.95, 0.56);
  archLabel.position.set(0, 3.12, 0.15);
  archLabel.userData = { baseY: 3.12, phase: 1.5 };
  archiveGroup.add(archLabel);
  floatingSprites.push(archLabel);

  registerInteriorInteractive(archiveGroup, {
    id: 'kelas-lemari-arsip',
    type: 'interior-pin',
    label: '📌 Lemari Arsip Kelas (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(archiveGroup);
  interactiveObjects.push(archiveGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KELUAR (Kembali ke Koridor Sekolah) ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#38bdf8',
    doorHex: 0x7c4a2d,
    signTitle: 'KELUAR KELAS',
    signSubtitle: 'Kembali ke Koridor Sekolah',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'kelas-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Keluar — Kembali ke Koridor Sekolah',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const classLight = new THREE.PointLight(0xfffbeb, 1.35, 16);
  classLight.position.set(0, 3.35, -0.4);
  group.add(classLight);

  function configureRoom({
    roomLabel = 'Ruang Kelas',
    privacy = 'public',
    houseName = 'Sekolah / Perpustakaan',
  } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#34d399';
    const badgeText = isPrivate ? '🔒 RUANG KEPALA / ARSIP PRIVAT' : '🏫 PAPAN TULIS RUANG KELAS';

    const prevBoardMap = blackboardMat.map;
    blackboardMat.map = createPanelTexture({
      badge: badgeText,
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Arsip privat pemilik • Tersimpan aman'
        : 'Materi belajar & tautan sekolah • Klik Papan Tulis / Meja Guru',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#14532d',
      bgBottom: isPrivate ? '#1c1917' : '#052e16',
      accentHex,
      width: 768,
      height: 352,
    });
    blackboardMat.emissive.set(accentHex);
    blackboardMat.needsUpdate = true;
    prevBoardMap?.dispose();

    updateLabelSprite(
      boardLabel,
      `${isPrivate ? '🔒' : '🏫'} Papan Tulis & Meja Guru — ${roomLabel}`,
      accentHex
    );
    teacherPrimaryGroup.userData.label = `${isPrivate ? '🔒' : '🏫'} Papan Tulis & Meja Guru (${roomLabel})`;

    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR KELAS',
      subtitle: `Kembali ke Koridor ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#38bdf8',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExitMap?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Keluar — Koridor ${houseName}`, '#38bdf8');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 2.66 + Math.sin(elapsedTime * 2.4) * 0.06;
      globe.rotation.y = elapsedTime * 0.45;
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      blackboardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 8: `interior-loker` — Ruang Belajar Pribadi / Loker Murid (Fase v1.8a)
 * ============================================================================
 */
function buildInteriorLoker(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-loker';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 9.8;
  const roomD = 9.0;
  const roomH = 3.85;

  // Lantai bersih terang ruang loker & belajar
  const floorTex = createGridFloorTexture('#e2e8f0', '#6366f1', 0.12);
  disposables.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.75 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0xf8fafc,
  });

  // Lampu panel terang rapi di plafon (otomatis tersembunyi saat Mode Atas)
  [-1.5, 1.5].forEach((lz) => {
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.07, 0.36),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    panel.position.set(0, roomH - 0.1, lz);
    ceilingGroup.add(panel);
  });

  // Jendela cahaya lembut di dinding kiri
  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
  const winGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  [-1.6, 1.5].forEach((wz) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(-roomW / 2 + 0.08, 2.05, wz);
    wGroup.rotation.y = Math.PI / 2;
    wGroup.add(new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 0.12), winFrameMat));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.18), winGlassMat);
    glass.position.z = 0.07;
    wGroup.add(glass);
    group.add(wGroup);
  });

  // Bangku istirahat panjang di sisi kiri bawah jendela
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
  const benchLegMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.09, 3.2), benchWoodMat);
  benchTop.position.set(-4.1, 0.5, 0);
  group.add(benchTop);
  [-1.3, 0, 1.3].forEach((bz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.46, 0.1), benchLegMat);
    leg.position.set(-4.1, 0.23, bz);
    group.add(leg);
  });

  // --- OBJEK INTERAKTIF 1: DERETAN LOKER MURID (Buka Tab 📌 Pin Saya) ---
  const lockerBankGroup = new THREE.Group();
  lockerBankGroup.position.set(0, 0, -roomD / 2 + 0.58);

  const lockerColors = [0x0ea5e9, 0x10b981, 0x8b5cf6, 0xf59e0b, 0x06b6d4, 0xec4899];
  const lockerFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.55,
    roughness: 0.3,
  });

  // Alas deretan loker
  const lockerPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.14, 0.92), lockerFrameMat);
  lockerPlinth.position.set(0, 0.07, 0);
  lockerBankGroup.add(lockerPlinth);

  const lockerW = 1.02;
  const lockerGap = 0.04;
  const totalSpan = lockerColors.length * lockerW + (lockerColors.length - 1) * lockerGap;
  lockerColors.forEach((col, i) => {
    const lx = -totalSpan / 2 + lockerW / 2 + i * (lockerW + lockerGap);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(lockerW, 2.24, 0.84),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.15 })
    );
    body.position.set(lx, 1.26, 0);
    lockerBankGroup.add(body);

    // Pintu loker menonjol tipis + ventilasi + pegangan
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(lockerW - 0.1, 2.08, 0.05),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.42, metalness: 0.2 })
    );
    door.position.set(lx, 1.26, 0.43);
    lockerBankGroup.add(door);

    // Ventilasi atas
    [2.05, 1.96, 1.87].forEach((vy) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.035, 0.03), lockerFrameMat);
      vent.position.set(lx, vy, 0.465);
      lockerBankGroup.add(vent);
    });

    // Plat nomor loker & gagang kunci
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.025),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    plate.position.set(lx, 1.68, 0.465);
    lockerBankGroup.add(plate);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.07), handleMat);
    handle.position.set(lx + 0.34, 1.24, 0.48);
    lockerBankGroup.add(handle);
  });

  // Papan judul di atas deretan loker
  const lockerHeaderTex = createPanelTexture({
    badge: '🗄️ LOKER PRIBADI MURID',
    title: 'PIN & CATATAN BELAJAR SAYA',
    subtitle: 'Klik loker untuk membuka 📌 Pin Saya khusus akun Anda',
    cta: 'Buka Loker Pribadi',
    bgTop: '#312e81',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 768,
    height: 224,
  });
  disposables.push(lockerHeaderTex);
  const lockerHeaderMat = new THREE.MeshStandardMaterial({
    map: lockerHeaderTex,
    emissive: 0x8b5cf6,
    emissiveIntensity: 0.2,
    roughness: 0.38,
  });
  const lockerHeaderBoard = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.15), lockerHeaderMat);
  lockerHeaderBoard.position.set(0, 3.05, 0.1);
  lockerBankGroup.add(lockerHeaderBoard);

  const lockerLabel = createLabelSprite('🗄️ Deretan Loker Murid — Buka 📌 Pin Saya', '#c084fc', 3.3, 0.58);
  lockerLabel.position.set(0, 3.55, 0.55);
  lockerLabel.userData = { baseY: 3.55, phase: 0.4 };
  lockerBankGroup.add(lockerLabel);
  floatingSprites.push(lockerLabel);

  registerInteriorInteractive(lockerBankGroup, {
    id: 'loker-deretan-murid',
    type: 'interior-primary',
    label: '🗄️ Deretan Loker Murid (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(lockerBankGroup);
  interactiveObjects.push(lockerBankGroup);

  // --- OBJEK INTERAKTIF 2: MEJA BACA INDIVIDU + KURSI + LAMPU BACA + PAPAN CATATAN ---
  const studyCarrelGroup = new THREE.Group();
  studyCarrelGroup.position.set(roomW / 2 - 0.92, 0, -0.2);
  studyCarrelGroup.rotation.y = -Math.PI / 2;

  const studyWoodMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.65 });
  const studyFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58 });

  // Meja baca panjang dengan sekat individu di tengah (2 bilik baca)
  const studyTop = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.09, 1.0), studyWoodMat);
  studyTop.position.set(0, 0.8, 0);
  studyCarrelGroup.add(studyTop);

  // Sekat samping & tengah bergaya bilik baca perpustakaan
  [-1.72, 0, 1.72].forEach((dx) => {
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.96), studyWoodMat);
    divider.position.set(dx, 1.12, 0);
    studyCarrelGroup.add(divider);
  });

  [-1.66, 1.66].forEach((lx) => {
    [-0.42, 0.42].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), studyFrameMat);
      leg.position.set(lx, 0.39, lz);
      studyCarrelGroup.add(leg);
    });
  });

  // 2 Kursi baca, buku catatan & lampu baca hangat
  const readingLampHeads = [];
  [-0.86, 0.86].forEach((sx, idx) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.52), studyFrameMat);
    seat.position.set(sx, 0.47, 0.78);
    studyCarrelGroup.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.07), studyFrameMat);
    back.position.set(sx, 0.74, 1.02);
    studyCarrelGroup.add(back);

    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.3),
      new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xfef9c3 : 0xe0f2fe, roughness: 0.7 })
    );
    notebook.position.set(sx - 0.14, 0.865, 0.08);
    studyCarrelGroup.add(notebook);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 6), studyFrameMat);
    lampStem.position.set(sx + 0.48, 1.05, -0.24);
    studyCarrelGroup.add(lampStem);

    const lampHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.15, 0.18, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.92,
        roughness: 0.25,
      })
    );
    lampHead.position.set(sx + 0.42, 1.28, -0.18);
    lampHead.rotation.z = 0.35;
    studyCarrelGroup.add(lampHead);
    readingLampHeads.push(lampHead);
  });

  // Papan catatan dinding (cork/pin board) di atas meja baca
  const pinBoardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.12, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 })
  );
  pinBoardFrame.position.set(0, 2.08, -0.52);
  studyCarrelGroup.add(pinBoardFrame);

  const noteBoardTex = createPanelTexture({
    badge: '📌 PAPAN CATATAN & MEJA BACA',
    title: 'CATATAN PRIBADI SAYA',
    subtitle: 'Simpan tautan belajar, tugas, & clue memori pribadi',
    cta: 'Buka Tab Pin Saya',
    bgTop: '#1e1b4b',
    bgBottom: '#0f172a',
    accentHex: '#38bdf8',
    width: 640,
    height: 256,
  });
  disposables.push(noteBoardTex);
  const noteBoardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.96, 0.94),
    new THREE.MeshStandardMaterial({
      map: noteBoardTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16,
      roughness: 0.4,
    })
  );
  noteBoardFace.position.set(0, 2.08, -0.47);
  studyCarrelGroup.add(noteBoardFace);

  const studyGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa855f7,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  studyGem.position.set(0, 2.92, -0.35);
  studyCarrelGroup.add(studyGem);

  const studyLabel = createLabelSprite('📖 Meja Baca & Papan Catatan (📌 Pin Saya)', '#38bdf8', 3.1, 0.56);
  studyLabel.position.set(0, 3.32, -0.15);
  studyLabel.userData = { baseY: 3.32, phase: 1.5 };
  studyCarrelGroup.add(studyLabel);
  floatingSprites.push(studyLabel);

  registerInteriorInteractive(studyCarrelGroup, {
    id: 'loker-meja-baca',
    type: 'interior-pin',
    label: '📖 Meja Baca Pribadi (Pin Saya)',
    highlightColor: 0x38bdf8,
  });
  group.add(studyCarrelGroup);
  interactiveObjects.push(studyCarrelGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KELUAR (Kembali ke Koridor Sekolah) ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#38bdf8',
    doorHex: 0x475569,
    signTitle: 'KELUAR RUANG LOKER',
    signSubtitle: 'Kembali ke Koridor Sekolah',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'loker-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Keluar — Kembali ke Koridor Sekolah',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const lockerLight = new THREE.PointLight(0xfef9c3, 1.35, 16);
  lockerLight.position.set(0, 3.3, -0.3);
  group.add(lockerLight);

  function configureRoom({
    roomLabel = 'Ruang Loker Murid',
    houseName = 'Sekolah',
  } = {}) {
    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR RUANG LOKER',
      subtitle: `Kembali ke Koridor ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex: '#38bdf8',
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExitMap?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Keluar — Koridor ${houseName}`, '#38bdf8');
    updateLabelSprite(lockerLabel, `🗄️ ${roomLabel} — Buka 📌 Pin Saya`, '#c084fc');
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      studyGem.rotation.y = elapsedTime * 1.5;
      studyGem.position.y = 2.92 + Math.sin(elapsedTime * 2.4) * 0.06;
      readingLampHeads.forEach((h, i) => {
        h.material.emissiveIntensity = 0.88 + Math.sin(elapsedTime * 3.0 + i) * 0.1;
      });
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      lockerHeaderMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 8: `interior-orbit` — Kabin Stasiun Orbit (`luar-angkasa`)
 * ============================================================================
 */
function buildInteriorOrbit(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-orbit';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];
  const accentLedMats = [];

  const roomW = 9.6;
  const roomD = 8.8;
  const roomH = 4.0;

  // Lantai pelat grid stasiun orbit (walkable)
  const deckTex = createGridFloorTexture('#0f172a', '#38bdf8', 0.26);
  disposables.push(deckTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.44, metalness: 0.42 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.48,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.36,
    metalness: 0.55,
  });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat: ribMat,
    ceilingHex: 0x0b1224,
  });

  // Rusuk kabin stasiun orbit + strip LED aksen (otomatis berubah emas/amber untuk Ruang Privat)
  [-2.7, 0, 2.7].forEach((rz) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.15, 8, 22, Math.PI), ribMat);
    rib.position.set(0, 1.55, rz);
    rib.scale.set(1.0, 0.52, 1.0);
    ceilingGroup.add(rib);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.88,
      roughness: 0.2,
    });
    accentLedMats.push(ledMat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(roomW - 1.4, 0.06, 0.08), ledMat);
    strip.position.set(0, roomH - 0.14, rz);
    ceilingGroup.add(strip);
  });

  // Strip LED dinding samping (indikator suasana Publik cyan vs Privat emas/amber)
  [-roomW / 2 + 0.06, roomW / 2 - 0.06].forEach((wx) => {
    const sideLedMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.78,
      roughness: 0.2,
    });
    accentLedMats.push(sideLedMat);
    const sideStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, roomD - 1.2), sideLedMat);
    sideStrip.position.set(wx, 0.42, 0);
    group.add(sideStrip);
  });

  // Jendela Panorama Ruang Angkasa & Bintang besar di dinding kiri (-X) + jendela bundar di belakang-kiri
  const spaceTex = createScenicWindowTexture('space');
  disposables.push(spaceTex);

  const panoramaGroup = new THREE.Group();
  panoramaGroup.position.set(-roomW / 2 + 0.08, 2.02, -0.35);
  panoramaGroup.rotation.y = Math.PI / 2;

  const panoramaGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 1.95),
    new THREE.MeshStandardMaterial({
      map: spaceTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.26,
      roughness: 0.12,
    })
  );
  panoramaGroup.add(panoramaGlass);

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.14, 0.18), ribMat);
  topFrame.position.set(0, 1.04, 0.04);
  panoramaGroup.add(topFrame);
  const botFrame = topFrame.clone();
  botFrame.position.y = -1.04;
  panoramaGroup.add(botFrame);
  [-2.36, 0, 2.36].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.16), ribMat);
    mullion.position.set(mx, 0, 0.04);
    panoramaGroup.add(mullion);
  });
  group.add(panoramaGroup);

  const roundViewport = new THREE.Group();
  roundViewport.position.set(-3.15, 2.05, -roomD / 2 + 0.08);
  const roundGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 22),
    new THREE.MeshStandardMaterial({
      map: spaceTex,
      emissive: 0x6366f1,
      emissiveIntensity: 0.28,
      roughness: 0.12,
    })
  );
  roundViewport.add(roundGlass);
  const roundRim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.11, 8, 24), ribMat);
  roundRim.position.z = 0.04;
  roundViewport.add(roundRim);
  group.add(roundViewport);

  // --- OBJEK INTERAKTIF 1: KONSOL RISET KOSMOS (membuka modal rak slot kamar asal) ---
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0.15, 0, -3.32);

  const consoleDesk = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.94, 1.18),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 })
  );
  consoleDesk.position.set(0, 0.47, 0);
  consoleGroup.add(consoleDesk);

  const consolePanelMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });
  const consoleSlope = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 0.58), consolePanelMat);
  consoleSlope.position.set(0, 1.0, 0.18);
  consoleSlope.rotation.x = -0.95;
  consoleGroup.add(consoleSlope);

  // Hologram sistem orbit mini berputar di atas meja konsol
  const holoPivot = new THREE.Group();
  holoPivot.position.set(-0.82, 1.38, 0.06);
  const holoCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    })
  );
  holoPivot.add(holoCore);
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 18), consolePanelMat);
  holoRing.rotation.x = 1.15;
  holoPivot.add(holoRing);
  consoleGroup.add(holoPivot);

  const orbitBoardMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '🚀 KONSOL RISET KOSMOS',
      title: 'STASIUN ORBIT',
      subtitle: 'Klik untuk membuka & mengelola tautan ruang orbit ini',
      cta: 'Buka Daftar Tautan',
      bgTop: '#1e1b4b',
      bgBottom: '#0f172a',
      accentHex: '#38bdf8',
      width: 640,
      height: 320,
    }),
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });
  const orbitBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.28), orbitBoardMat);
  orbitBoard.position.set(0, 2.25, -0.92);
  consoleGroup.add(orbitBoard);

  const consoleLabel = createLabelSprite('🚀 Konsol Riset Kosmos', '#38bdf8', 2.95, 0.56);
  consoleLabel.position.set(0, 3.12, -0.18);
  consoleLabel.userData = { baseY: 3.12, phase: 0.4 };
  consoleGroup.add(consoleLabel);
  floatingSprites.push(consoleLabel);

  registerInteriorInteractive(consoleGroup, {
    id: 'orbit-konsol-riset',
    type: 'interior-primary',
    label: '🚀 Konsol Riset Kosmos',
    highlightColor: 0x38bdf8,
  });
  group.add(consoleGroup);
  interactiveObjects.push(consoleGroup);

  // --- OBJEK INTERAKTIF 2: LOKER MEMORI ORBIT (langsung tab 📌 Pin Pribadi Saya) ---
  const lockerGroup = new THREE.Group();
  lockerGroup.position.set(3.85, 0, -0.3);
  lockerGroup.rotation.y = -Math.PI / 2;

  const lockerBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 2.28, 0.84),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.52 })
  );
  lockerBody.position.set(0, 1.14, 0);
  lockerGroup.add(lockerBody);

  [-0.54, 0.54].forEach((dx) => {
    const doorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.94, 1.94, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.55 })
    );
    doorPlate.position.set(dx, 1.12, 0.44);
    lockerGroup.add(doorPlate);
  });

  const lockerPanelTex = createPanelTexture({
    badge: '📌 PIN PRIBADI SAYA',
    title: 'LOKER MEMORI ORBIT',
    subtitle: 'Simpan catatan & tautan pribadi di stasiun luar angkasa',
    cta: 'Buka Tab Pin Pribadi',
    bgTop: '#312e81',
    bgBottom: '#0f172a',
    accentHex: '#c084fc',
    width: 512,
    height: 256,
  });
  disposables.push(lockerPanelTex);
  const lockerPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 0.94),
    new THREE.MeshStandardMaterial({
      map: lockerPanelTex,
      emissive: 0xa855f7,
      emissiveIntensity: 0.24,
      roughness: 0.35,
    })
  );
  lockerPanel.position.set(0, 1.88, 0.49);
  lockerGroup.add(lockerPanel);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xc084fc,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.7, 0.12);
  lockerGroup.add(pinGem);

  const lockerLabel = createLabelSprite('📌 Loker Memori Orbit (Pin Pribadi Saya)', '#c084fc', 3.0, 0.56);
  lockerLabel.position.set(0, 3.18, 0.15);
  lockerLabel.userData = { baseY: 3.18, phase: 1.5 };
  lockerGroup.add(lockerLabel);
  floatingSprites.push(lockerLabel);

  registerInteriorInteractive(lockerGroup, {
    id: 'orbit-loker-memori',
    type: 'interior-pin',
    label: '📌 Loker Memori Orbit (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(lockerGroup);
  interactiveObjects.push(lockerGroup);

  // --- OBJEK INTERAKTIF 3: PINTU AIRLOCK KELUAR (Kembali ke Stasiun Luar Angkasa asal) ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#38bdf8',
    doorHex: 0x334155,
    frameHex: 0x0f172a,
    signTitle: 'PINTU AIRLOCK KELUAR',
    signSubtitle: 'Kembali ke Stasiun Luar Angkasa',
    doorStyle: 'airlock',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'orbit-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Airlock Keluar — Stasiun Luar Angkasa',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  const orbitLight = new THREE.PointLight(0x7dd3fc, 1.5, 16);
  orbitLight.position.set(0, 3.25, -0.3);
  group.add(orbitLight);

  function configureRoom({
    roomLabel = 'Kabin Orbit',
    privacy = 'public',
    houseName = 'Stasiun Luar Angkasa',
  } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#38bdf8';
    const ledColorHex = isPrivate ? 0xfef3c7 : 0xbae6fd;
    const ledEmissiveHex = isPrivate ? 0xf59e0b : 0x38bdf8;

    consolePanelMat.emissive.set(accentHex);
    holoCore.material.emissive.set(accentHex);
    orbitLight.color.setHex(isPrivate ? 0xfde68a : 0x7dd3fc);
    for (const m of accentLedMats) {
      m.color.setHex(ledColorHex);
      m.emissive.setHex(ledEmissiveHex);
    }

    const prevMap = orbitBoardMat.map;
    orbitBoardMat.map = createPanelTexture({
      badge: isPrivate ? '🔒 KONSOL RISET PRIVAT' : '🚀 KONSOL RISET KOSMOS',
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Arsip riset orbit privat pemilik • Tersimpan aman'
        : 'Tautan terbuka kabin stasiun orbit • Klik untuk buka / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#1e1b4b',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    orbitBoardMat.emissive.set(accentHex);
    orbitBoardMat.needsUpdate = true;
    prevMap?.dispose();

    updateLabelSprite(
      consoleLabel,
      `${isPrivate ? '🔒' : '🚀'} Konsol Riset — ${roomLabel}`,
      accentHex
    );
    consoleGroup.userData.label = `${isPrivate ? '🔒' : '🚀'} Konsol Riset Kosmos (${roomLabel})`;

    const prevExit = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU AIRLOCK',
      title: 'KELUAR KABIN ORBIT',
      subtitle: `Kembali ke ${houseName}`,
      bgTop: '#0f172a',
      bgBottom: '#1e293b',
      accentHex,
      width: 512,
      height: 192,
    });
    exitDoor.signMat.needsUpdate = true;
    prevExit?.dispose();
    updateLabelSprite(exitDoor.labelSprite, `🚪 Pintu Airlock — ${houseName}`, accentHex);
  }

  return {
    group,
    ceilingGroup,
    configureRoom,
    update(elapsedTime) {
      pinGem.rotation.y = elapsedTime * 1.5;
      pinGem.position.y = 2.7 + Math.sin(elapsedTime * 2.4) * 0.06;
      holoCore.rotation.y = elapsedTime * 1.4;
      holoRing.rotation.z = elapsedTime * 1.1;
      for (const m of accentLedMats) {
        m.emissiveIntensity = 0.78 + Math.sin(elapsedTime * 2.0) * 0.14;
      }
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      orbitBoardMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 9: `interior-apollo-cockpit` — Kabin Kokpit Wahana Apollo (Fase v2.7.1)
 * Interior kapsul antariksa melengkung prosedural untuk `ntt-roket` (0 aset eksternal, 0 DB baru).
 * ============================================================================
 */
function createApolloPanoramicSpaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Latar ruang angkasa dalam
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0.0, '#020617');
  bg.addColorStop(0.58, '#09112b');
  bg.addColorStop(1.0, '#171238');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Nebula halus ungu-cyan di kejauhan
  const neb1 = ctx.createRadialGradient(180, 96, 10, 180, 96, 175);
  neb1.addColorStop(0, 'rgba(56, 189, 248, 0.26)');
  neb1.addColorStop(0.55, 'rgba(99, 102, 241, 0.14)');
  neb1.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = neb1;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const neb2 = ctx.createRadialGradient(590, 118, 8, 590, 118, 165);
  neb2.addColorStop(0, 'rgba(251, 146, 60, 0.22)');
  neb2.addColorStop(0.5, 'rgba(168, 85, 247, 0.12)');
  neb2.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Bintang deterministik tajam
  let seed = 4729;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 180; i += 1) {
    const sx = rand() * canvas.width;
    const sy = rand() * (canvas.height - 28);
    const sr = 0.7 + rand() * 1.9;
    const pick = i % 5;
    ctx.fillStyle =
      pick === 0 ? '#bae6fd' : pick === 1 ? '#fef08a' : pick === 2 ? '#e9d5ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sabit Bumi biru berpendar di tengah-kiri bawah jendela panoramik
  const earthGrad = ctx.createRadialGradient(340, 395, 110, 340, 395, 230);
  earthGrad.addColorStop(0.0, '#1e3a8a');
  earthGrad.addColorStop(0.72, '#0284c7');
  earthGrad.addColorStop(0.9, '#38bdf8');
  earthGrad.addColorStop(0.96, 'rgba(186, 230, 253, 0.75)');
  earthGrad.addColorStop(1.0, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = earthGrad;
  ctx.beginPath();
  ctx.arc(340, 395, 230, Math.PI, Math.PI * 2);
  ctx.fill();

  // Bercak awan & benua tipis pada lengkung Bumi
  ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.beginPath();
  ctx.ellipse(295, 248, 56, 18, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
  ctx.beginPath();
  ctx.ellipse(412, 238, 68, 12, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Bulan sabit & planet cincin di kanan atas
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(608, 86, 48, 12, -0.26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.arc(608, 86, 20, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createApolloTelemetryTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#071124';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  // Orbit trajectory ring (left panel)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(122, 128, 76, 48, -0.25, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(122, 128, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.arc(188, 108, 8, 0, Math.PI * 2);
  ctx.fill();

  // Telemetry bars & status (right panel)
  ctx.fillStyle = '#fb923c';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('APOLLO COMMAND DECK', 230, 52);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('ORBIT: NOMINAL • O2: 100%', 230, 86);
  ctx.fillText('NAVIGASI: KEPULAUAN NTT', 230, 116);

  const barColors = ['#22d3ee', '#34d399', '#fbbf24', '#fb923c'];
  barColors.forEach((col, i) => {
    const by = 144 + i * 22;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(230, by, 236, 12);
    ctx.fillStyle = col;
    ctx.fillRect(230, by, 140 + ((i * 37) % 88), 12);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildInteriorApolloCockpit(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-apollo-cockpit';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];
  const pulseLeds = [];

  const R_CABIN = 5.8;
  const CABIN_H = 4.35;

  // 1. Lantai Dek Logam Bundar Lapang (walkable)
  const floorTex = createGridFloorTexture('#182235', '#38bdf8', 0.22);
  disposables.push(floorTex);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R_CABIN + 0.08, 36),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.56, metalness: 0.25 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  // Cincin pendar lembut lantai dek kokpit
  const deckRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const deckRing = new THREE.Mesh(new THREE.RingGeometry(4.65, 4.78, 36), deckRingMat);
  deckRing.rotation.x = -Math.PI / 2;
  deckRing.position.y = 0.022;
  group.add(deckRing);

  // 2. Dinding Kapsul Metalik Melengkung (frustum lembut menyempit elegan ke atas khas modul Apollo)
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.44,
    metalness: 0.42,
    side: THREE.BackSide,
  });
  const hullWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R_CABIN - 0.55, R_CABIN, CABIN_H, 28, 1, true),
    hullMat
  );
  hullWall.position.y = CABIN_H / 2;
  group.add(hullWall);

  // 8 Rusuk Struktural Kapsul & Cincin Penguat Metalik
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.38,
    metalness: 0.52,
  });
  for (let i = 0; i < 8; i += 1) {
    const angle = ((i * 45 + 22.5) * Math.PI) / 180;
    const rx = Math.sin(angle) * (R_CABIN - 0.34);
    const rz = Math.cos(angle) * (R_CABIN - 0.34);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, CABIN_H - 0.2, 0.26), ribMat);
    rib.position.set(rx, CABIN_H / 2, rz);
    rib.rotation.y = Math.atan2(-rx, -rz);
    rib.rotation.x = 0.12;
    group.add(rib);
  }

  [0.18, 2.95].forEach((ry, idx) => {
    const r = idx === 0 ? R_CABIN - 0.08 : R_CABIN - 0.42;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11, 8, 36), ribMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = ry;
    group.add(ring);
  });

  // 3. Plafon Kubah Docking Apollo (tersembunyi otomatis saat Mode Atas)
  const ceilingGroup = new THREE.Group();
  const ceilingCap = new THREE.Mesh(
    new THREE.CircleGeometry(R_CABIN - 0.5, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 })
  );
  ceilingCap.rotation.x = Math.PI / 2;
  ceilingCap.position.y = CABIN_H;
  ceilingGroup.add(ceilingCap);

  const dockingRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.14, 8, 24),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.58,
      roughness: 0.25,
    })
  );
  dockingRing.rotation.x = Math.PI / 2;
  dockingRing.position.y = CABIN_H - 0.12;
  ceilingGroup.add(dockingRing);
  group.add(ceilingGroup);

  // 4. Jendela Pengamatan Panoramik Ruang Angkasa Berbintang (3 panel melengkung menghadap Utara -Z)
  const spacePanoramaTex = createApolloPanoramicSpaceTexture();
  disposables.push(spacePanoramaTex);
  const spaceWinMat = new THREE.MeshStandardMaterial({
    map: spacePanoramaTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    roughness: 0.12,
  });
  const winFrameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.45,
    metalness: 0.5,
  });

  [
    { angleDeg: 180, width: 3.1, height: 1.55 },
    { angleDeg: 146, width: 2.35, height: 1.42 },
    { angleDeg: -146, width: 2.35, height: 1.42 },
  ].forEach(({ angleDeg, width, height }) => {
    const rad = (angleDeg * Math.PI) / 180;
    const wx = Math.sin(rad) * (R_CABIN - 0.48);
    const wz = Math.cos(rad) * (R_CABIN - 0.48);

    const winGroup = new THREE.Group();
    winGroup.position.set(wx, 2.25, wz);
    winGroup.rotation.y = Math.atan2(-wx, -wz);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.26, height + 0.24, 0.14),
      winFrameMat
    );
    winGroup.add(frame);

    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), spaceWinMat);
    pane.position.z = 0.09;
    winGroup.add(pane);

    group.add(winGroup);
  });

  // 5. OBJEK INTERAKTIF 1: KONSOL KENDALI MELENGKUNG APOLLO (membuka Papan Misi `ntt-roket` 3 Tab)
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(0, 0, -3.65);

  const consoleBaseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.4,
  });

  // 3 segmen konsol melengkung (tengah + sayap kiri/kanan)
  [
    { x: 0, z: 0, rotY: 0, w: 2.6 },
    { x: -2.05, z: 0.62, rotY: 0.48, w: 1.9 },
    { x: 2.05, z: 0.62, rotY: -0.48, w: 1.9 },
  ].forEach(({ x, z, rotY, w }) => {
    const seg = new THREE.Group();
    seg.position.set(x, 0, z);
    seg.rotation.y = rotY;

    const desk = new THREE.Mesh(new THREE.BoxGeometry(w, 0.96, 0.95), consoleBaseMat);
    desk.position.y = 0.48;
    seg.add(desk);

    const slope = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, 0.14, 0.84), ribMat);
    slope.position.set(0, 1.02, 0.04);
    slope.rotation.x = 0.34;
    seg.add(slope);

    // Deretan indikator LED lembut di atas konsol kendali
    const ledPalette = [0x22d3ee, 0x34d399, 0xfbbf24, 0xfb923c];
    for (let b = 0; b < 4; b += 1) {
      const ledMat = new THREE.MeshStandardMaterial({
        color: ledPalette[b],
        emissive: ledPalette[b],
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), ledMat);
      led.position.set((b - 1.5) * (w * 0.2), 1.1, 0.14);
      led.rotation.x = 0.34;
      led.userData = { phase: b * 0.9 + x };
      seg.add(led);
      pulseLeds.push(led);
    }

    consoleGroup.add(seg);
  });

  // Layar Telemetri Utama di tengah konsol
  const telemetryTex = createApolloTelemetryTexture();
  disposables.push(telemetryTex);
  const telemetryMat = new THREE.MeshStandardMaterial({
    map: telemetryTex,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.3,
    roughness: 0.22,
  });
  const telemetryMonitor = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 0.96), telemetryMat);
  telemetryMonitor.position.set(0, 1.48, -0.18);
  telemetryMonitor.rotation.x = -0.18;
  consoleGroup.add(telemetryMonitor);

  // Hitbox lega konsol
  const consoleHit = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 2.1, 1.9),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  consoleHit.position.set(0, 1.05, 0.2);
  consoleGroup.add(consoleHit);

  const consoleLabel = createLabelSprite(
    '🚀 Konsol Kendali Apollo (Papan Misi & Tautan)',
    '#fb923c',
    3.45,
    0.64
  );
  consoleLabel.position.set(0, 3.35, 0.15);
  consoleLabel.userData = { baseY: 3.35, phase: 0.4 };
  tagClarityLabel(consoleLabel, { isPortal: false, nearMinOpacity: 0.16, farMinOpacity: 0.2 });
  consoleGroup.add(consoleLabel);
  floatingSprites.push(consoleLabel);

  registerInteriorInteractive(consoleGroup, {
    id: 'apollo-konsol-utama',
    type: 'interior-primary',
    label: '🚀 Konsol Kendali Apollo (Papan Misi • Pin • Jejak)',
    highlightColor: 0xfb923c,
  });
  group.add(consoleGroup);
  interactiveObjects.push(consoleGroup);

  // 2 Kursi Komandan Apollo di depan konsol
  const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 });
  const seatTrimMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.45 });
  [-1.45, 1.45].forEach((sx) => {
    const chair = new THREE.Group();
    chair.position.set(sx, 0, -1.45);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.42, 10), ribMat);
    base.position.y = 0.21;
    chair.add(base);

    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.76), seatLeatherMat);
    cushion.position.y = 0.48;
    chair.add(cushion);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.92, 0.16), seatLeatherMat);
    back.position.set(0, 0.96, 0.34);
    back.rotation.x = 0.14;
    chair.add(back);

    const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.14), seatTrimMat);
    headRest.position.set(0, 1.48, 0.42);
    chair.add(headRest);

    group.add(chair);
  });

  // 6. OBJEK INTERAKTIF 2: PANEL LOG ASTRONOT (📌 Pin Pribadi di dinding kanan kapsul)
  const pinGroup = new THREE.Group();
  const pinAngle = (84 * Math.PI) / 180;
  const px = Math.sin(pinAngle) * (R_CABIN - 0.52);
  const pz = Math.cos(pinAngle) * (R_CABIN - 0.52);
  pinGroup.position.set(px, 0, pz);
  pinGroup.rotation.y = Math.atan2(-px, -pz);

  const pinFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.42, 0.18), consoleBaseMat);
  pinFrame.position.y = 1.75;
  pinGroup.add(pinFrame);

  const pinPanelMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '📌 LOG ASTRONOT PRIBADI',
      title: 'PANEL PIN KOKPIT',
      subtitle: 'Catatan & tautan pribadi Anda di Wahana Apollo',
      cta: 'Buka Tab Pin Pribadi',
      bgTop: '#1e1b4b',
      bgBottom: '#0f172a',
      accentHex: '#38bdf8',
      width: 512,
      height: 300,
    }),
    emissive: 0x38bdf8,
    emissiveIntensity: 0.24,
    roughness: 0.32,
  });
  const pinFace = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.22), pinPanelMat);
  pinFace.position.set(0, 1.75, 0.12);
  pinGroup.add(pinFace);

  const pinLabel = createLabelSprite('📌 Panel Log Astronot (Pin Saya)', '#38bdf8', 2.8, 0.54);
  pinLabel.position.set(0, 2.95, 0.16);
  pinLabel.userData = { baseY: 2.95, phase: 1.8 };
  tagClarityLabel(pinLabel, { isPortal: false, nearMinOpacity: 0.16, farMinOpacity: 0.2 });
  pinGroup.add(pinLabel);
  floatingSprites.push(pinLabel);

  registerInteriorInteractive(pinGroup, {
    id: 'apollo-panel-pin',
    type: 'interior-pin',
    label: '📌 Panel Log Astronot (Pin Pribadi Saya)',
    highlightColor: 0x38bdf8,
  });
  group.add(pinGroup);
  interactiveObjects.push(pinGroup);

  // 7. OBJEK INTERAKTIF 3: PINTU PALKA KELUAR (`↩ Keluar ke Landasan Roket`) di Selatan (+Z)
  const exitDoor = createExitDoorGroup({
    zPos: R_CABIN - 0.32,
    accentHex: '#fb923c',
    doorHex: 0x1e293b,
    frameHex: 0x475569,
    signTitle: 'KELUAR KE LANDASAN ROKET',
    signSubtitle: 'Kembali ke Wahana Roket NTT',
    doorStyle: 'airlock',
  });
  updateLabelSprite(exitDoor.labelSprite, '↩ Keluar ke Landasan Roket', '#fb923c');
  tagClarityLabel(exitDoor.labelSprite, { isPortal: true, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  floatingSprites.push(exitDoor.labelSprite);

  // Tambahan hitbox luas pada palka keluar Apollo agar mudah ditap di HP
  const exitHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.4, 1.2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  exitHit.position.set(0, 1.7, 0.25);
  exitDoor.group.add(exitHit);

  registerInteriorInteractive(exitDoor.group, {
    id: 'apollo-pintu-keluar',
    type: 'interior-exit',
    label: '↩ Keluar ke Landasan Roket (ntt-roket)',
    highlightColor: 0xfb923c,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  // Pencahayaan kabin kokpit lembut (biru kosmos depan + aksen hangat kabin)
  const cockpitFrontLight = new THREE.PointLight(0x7dd3fc, 1.35, 14);
  cockpitFrontLight.position.set(0, 2.8, -2.2);
  group.add(cockpitFrontLight);

  const cockpitRearLight = new THREE.PointLight(0xfed7aa, 0.85, 13);
  cockpitRearLight.position.set(0, 3.2, 2.4);
  group.add(cockpitRearLight);

  function configureRoom() {
    // Statis & bersih — tidak menambah kunci public_boards
  }

  return {
    group,
    ceilingGroup,
    floatingSprites,
    configureRoom,
    update(elapsedTime) {
      deckRingMat.emissiveIntensity = 0.65 + Math.sin(elapsedTime * 2.0) * 0.14;
      for (let i = 0; i < pulseLeds.length; i += 1) {
        const led = pulseLeds[i];
        led.material.emissiveIntensity = 0.65 + Math.sin(elapsedTime * 2.6 + led.userData.phase) * 0.32;
      }
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.05;
        }
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      pinPanelMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * Tekstur keramik lantai dapur prosedural (Zero-Upload — v2.7.2).
 */
function createKitchenTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const size = 64;
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      const even = (x + y) % 2 === 0;
      ctx.fillStyle = even ? '#f3eadc' : '#e5d4be';
      ctx.fillRect(x * size, y * size, size, size);
      ctx.strokeStyle = '#c4b199';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * size + 1, y * size + 1, size - 2, size - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur lantai beton garasi bersih bergaris parkir prosedural (Zero-Upload — v2.7.2).
 */
function createGarageFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Beton epoxy abu-abu bersih
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 512, 512);

  // Sambungan expansion joint halus
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 128; i < 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Area parkir kendaraan sisi kiri bergaris kuning rapi
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 84, 182, 316);

  // Garis pemandu jalan tengah sisi kanan (area kerja & papan koleksi)
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.52)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(268, 42);
  ctx.lineTo(268, 470);
  ctx.stroke();
  ctx.setLineDash([]);

  // Strip keselamatan di ambang pintu rol selatan
  for (let sx = 32; sx < 480; sx += 44) {
    ctx.fillStyle = (sx / 44) % 2 === 0 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(sx, 480, 22, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * ============================================================================
 * TEMPLATE 10: `interior-dapur` — Ruang Dapur Lantai 1 (Modular Reusable — v2.7.2)
 * Meja dapur (kitchen island) & kabinet, area kompor/tungku berpendar hangat,
 * rak bumbu/peralatan, meja makan sederhana, jendela cahaya luar, Papan Resep
 * & Catatan Dapur (tautan pribadi/lokal, 0 kunci public_boards baru), serta
 * pintu keluar ber-hitbox DoubleSide.
 * ============================================================================
 */
function buildInteriorDapur(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-dapur';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];
  const emberMeshes = [];

  const roomW = 10.6;
  const roomD = 9.2;
  const roomH = 3.85;

  // Lantai keramik dapur hangat (walkable)
  const tileTex = createKitchenTileTexture();
  disposables.push(tileTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.68 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  // Tikar dapur tenun hangat di depan meja kompor (walkable)
  const runnerRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.025, 1.1),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 })
  );
  runnerRug.position.set(0, 0.013, -2.55);
  runnerRug.userData.walkable = true;
  group.add(runnerRug);
  walkableObjects.push(runnerRug);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7efe4, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0xfffaf3,
  });

  // 2 Lampu gantung dapur hangat di atas kitchen island
  const fixtureDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const bulbGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  [-0.85, 0.85].forEach((lx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6), fixtureDarkMat);
    cord.position.set(lx, roomH - 0.42, -0.85);
    ceilingGroup.add(cord);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.28, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        side: THREE.DoubleSide,
        roughness: 0.45,
      })
    );
    shade.position.set(lx, roomH - 0.88, -0.85);
    ceilingGroup.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), bulbGlowMat);
    bulb.position.set(lx, roomH - 0.94, -0.85);
    ceilingGroup.add(bulb);
  });

  // 1. Jendela Cahaya Luar di dinding barat (-X) lengkap dengan pot herbal
  const winGroup = new THREE.Group();
  winGroup.position.set(-roomW / 2 + 0.08, 2.08, -1.25);
  winGroup.rotation.y = Math.PI / 2;
  const winTex = createScenicWindowTexture('day');
  disposables.push(winTex);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.65, 0.14), trimMat);
  winGroup.add(winFrame);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.26, 1.42),
    new THREE.MeshStandardMaterial({
      map: winTex,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    })
  );
  winGlass.position.z = 0.085;
  winGroup.add(winGlass);
  const winSill = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 0.34), trimMat);
  winSill.position.set(0, -0.84, 0.12);
  winGroup.add(winSill);
  // 2 Pot herbal kecil di ambang jendela
  [-0.65, 0.65].forEach((hx) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.09, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 })
    );
    pot.position.set(hx, -0.7, 0.16);
    winGroup.add(pot);
    const herb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 })
    );
    herb.position.set(hx, -0.54, 0.16);
    winGroup.add(herb);
  });
  group.add(winGroup);

  // 2. Kabinet Belakang, Bak Cuci, Kompor/Tungku Berpendar Hangat, & Rak Bumbu (dinding utara -Z)
  const cabBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.55 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.34, metalness: 0.48 });

  const backCab = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.9, 0.92), cabBodyMat);
  backCab.position.set(-0.2, 0.45, -roomD / 2 + 0.56);
  group.add(backCab);

  const backCounter = new THREE.Mesh(new THREE.BoxGeometry(8.76, 0.08, 1.02), counterTopMat);
  backCounter.position.set(-0.2, 0.94, -roomD / 2 + 0.56);
  group.add(backCounter);

  // Backsplash keramik tipis terangkat 3cm dari dinding utara (0 z-fighting)
  const backsplash = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.88, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  backsplash.position.set(-0.2, 1.42, -roomD / 2 + 0.08);
  group.add(backsplash);

  // Bak cuci piring & keran lengkung di sisi kiri kabinet
  const sinkBasin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.62), steelMat);
  sinkBasin.position.set(-2.7, 0.98, -roomD / 2 + 0.56);
  group.add(sinkBasin);
  const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), steelMat);
  faucetStem.position.set(-2.7, 1.18, -roomD / 2 + 0.24);
  group.add(faucetStem);
  const faucetArc = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 12, Math.PI), steelMat);
  faucetArc.position.set(-2.7, 1.36, -roomD / 2 + 0.36);
  faucetArc.rotation.y = Math.PI / 2;
  group.add(faucetArc);

  // Area Kompor / Tungku Berpendar Hangat di tengah kabinet utara
  const stovePlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.06, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42 })
  );
  stovePlate.position.set(0.0, 0.99, -roomD / 2 + 0.56);
  group.add(stovePlate);

  [
    [-0.4, -0.18],
    [0.4, -0.18],
    [-0.4, 0.18],
    [0.4, 0.18],
  ].forEach(([bx, bz], idx) => {
    const burnerMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 12), burnerMat);
    burner.position.set(bx, 1.03, -roomD / 2 + 0.56 + bz);
    burner.userData.phase = idx * 1.1;
    group.add(burner);
    emberMeshes.push(burner);
  });

  // Panci tembaga hangat di atas kompor
  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.26, 12), copperMat);
  potBody.position.set(-0.4, 1.18, -roomD / 2 + 0.38);
  group.add(potBody);
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 12), steelMat);
  potLid.position.set(-0.4, 1.32, -roomD / 2 + 0.38);
  group.add(potLid);

  // Cerobong penghisap asap (range hood) di atas kompor
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.84), steelMat);
  hoodBase.position.set(0, 2.38, -roomD / 2 + 0.56);
  group.add(hoodBase);
  const hoodFlue = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.32, 0.5), steelMat);
  hoodFlue.position.set(0, 3.15, -roomD / 2 + 0.42);
  group.add(hoodFlue);

  // Rak Bumbu & Peralatan Dinding (kiri & kanan cerobong)
  const shelfWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const jarColors = [0xef4444, 0xf59e0b, 0x10b981, 0x38bdf8, 0xf97316, 0xa855f7];
  [-2.65, 2.45].forEach((sx, sideIdx) => {
    [1.92, 2.46].forEach((sy, rowIdx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.34), shelfWoodMat);
      shelf.position.set(sx, sy, -roomD / 2 + 0.24);
      group.add(shelf);
      for (let j = 0; j < 5; j += 1) {
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.22 + (j % 2) * 0.06, 8),
          new THREE.MeshStandardMaterial({
            color: jarColors[(j + rowIdx * 2 + sideIdx) % jarColors.length],
            roughness: 0.4,
          })
        );
        jar.position.set(sx - 0.8 + j * 0.4, sy + 0.16, -roomD / 2 + 0.26);
        group.add(jar);
      }
    });
  });

  // 3. Kitchen Island di Tengah Ruangan + Peralatan + 2 Kursi Bar
  const islandGroup = new THREE.Group();
  islandGroup.position.set(0, 0, -0.85);
  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.88, 1.04), cabBodyMat);
  islandBase.position.y = 0.44;
  islandGroup.add(islandBase);
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.09, 1.24), counterTopMat);
  islandTop.position.y = 0.925;
  islandGroup.add(islandTop);
  // Talenan kayu, mangkuk buah, & teko keramik
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.42), shelfWoodMat);
  board.position.set(-0.78, 0.99, 0.04);
  islandGroup.add(board);
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.14, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
  );
  bowl.position.set(0.05, 1.04, -0.06);
  islandGroup.add(bowl);
  [
    [-0.06, 1.14, 0xef4444],
    [0.08, 1.15, 0xf97316],
    [0.0, 1.17, 0x22c55e],
  ].forEach(([fx, fy, col]) => {
    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
    );
    fruit.position.set(0.05 + fx, fy, -0.06);
    islandGroup.add(fruit);
  });
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), copperMat);
  teapot.position.set(0.86, 1.09, -0.04);
  islandGroup.add(teapot);
  // 2 Kursi Bar di sisi selatan (+Z) island
  [-0.72, 0.72].forEach((sx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.64, 8), fixtureDarkMat);
    leg.position.set(sx, 0.32, 0.78);
    islandGroup.add(leg);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.08, 10), shelfWoodMat);
    seat.position.set(sx, 0.66, 0.78);
    islandGroup.add(seat);
  });
  group.add(islandGroup);

  // 4. Meja Makan Sederhana & 2 Kursi di sisi Timur-Selatan
  const diningGroup = new THREE.Group();
  diningGroup.position.set(3.45, 0, 1.55);
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 1.28), shelfWoodMat);
  dTop.position.y = 0.78;
  diningGroup.add(dTop);
  [
    [-0.78, -0.52],
    [0.78, -0.52],
    [-0.78, 0.52],
    [0.78, 0.52],
  ].forEach(([lx, lz]) => {
    const dLeg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), trimMat);
    dLeg.position.set(lx, 0.38, lz);
    diningGroup.add(dLeg);
  });
  // Vas bunga sederhana
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.11, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 })
  );
  vase.position.set(0, 0.94, 0);
  diningGroup.add(vase);
  const flower = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 })
  );
  flower.position.set(0, 1.12, 0);
  diningGroup.add(flower);
  // 2 Kursi makan
  [-0.95, 0.95].forEach((cx) => {
    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.46), shelfWoodMat);
    cSeat.position.set(cx, 0.46, 0);
    diningGroup.add(cSeat);
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.46), shelfWoodMat);
    cBack.position.set(cx + (cx < 0 ? -0.2 : 0.2), 0.72, 0);
    diningGroup.add(cBack);
  });
  group.add(diningGroup);

  // 5. OBJEK INTERAKTIF 1: PAPAN RESEP & CATATAN DAPUR (Tautan Lokal/Pribadi — 0 public_boards baru)
  const recipeBoardGroup = new THREE.Group();
  recipeBoardGroup.position.set(-roomW / 2 + 0.16, 0, 1.65);
  recipeBoardGroup.rotation.y = Math.PI / 2;

  const rbFrame = new THREE.Mesh(new THREE.BoxGeometry(2.34, 1.44, 0.12), trimMat);
  rbFrame.position.y = 1.82;
  recipeBoardGroup.add(rbFrame);

  const rbTex = createPanelTexture({
    badge: '🍳 DAPUR LANTAI 1',
    title: 'PAPAN RESEP & CATATAN DAPUR',
    subtitle: 'Simpan resep, tautan belanja, & catatan pribadi rumah Anda',
    cta: 'Klik untuk Buka / Tambah Tautan',
    bgTop: '#431407',
    bgBottom: '#1c1917',
    accentHex: '#fb923c',
    width: 640,
    height: 360,
  });
  disposables.push(rbTex);
  const rbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.14, 1.24),
    new THREE.MeshStandardMaterial({
      map: rbTex,
      emissive: 0xf97316,
      emissiveIntensity: 0.18,
      roughness: 0.42,
    })
  );
  rbFace.position.set(0, 1.82, 0.08);
  recipeBoardGroup.add(rbFace);

  const rbHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.75, 0.45),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  rbHitbox.position.set(0, 1.82, 0.22);
  recipeBoardGroup.add(rbHitbox);

  const rbLabel = createLabelSprite('🍳 Papan Resep & Catatan Dapur', '#fb923c', 3.05, 0.58);
  rbLabel.position.set(0, 2.95, 0.24);
  rbLabel.userData = { baseY: 2.95, phase: 0.7 };
  tagClarityLabel(rbLabel, { isPortal: false, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  recipeBoardGroup.add(rbLabel);
  floatingSprites.push(rbLabel);

  registerInteriorInteractive(recipeBoardGroup, {
    id: 'dapur-papan-resep',
    type: 'interior-primary',
    label: '🍳 Papan Resep & Catatan Dapur (Tautan & Pin)',
    highlightColor: 0xfb923c,
  });
  group.add(recipeBoardGroup);
  interactiveObjects.push(recipeBoardGroup);

  // 6. OBJEK INTERAKTIF 2: PINTU KELUAR (`↩ Keluar ke Halaman Rumah`) + Hitbox DoubleSide lega
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#fb923c',
    doorHex: 0x7c4a2d,
    signTitle: 'KELUAR KE HALAMAN RUMAH',
    signSubtitle: 'Kembali ke Lantai 1',
  });
  updateLabelSprite(exitDoor.labelSprite, '↩ Keluar ke Halaman Rumah', '#fb923c');
  tagClarityLabel(exitDoor.labelSprite, { isPortal: true, nearMinOpacity: 0.2, farMinOpacity: 0.24 });
  floatingSprites.push(exitDoor.labelSprite);

  const dapurExitHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 3.25, 0.85),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  dapurExitHit.position.set(0, 1.62, 0.34);
  exitDoor.group.add(dapurExitHit);

  registerInteriorInteractive(exitDoor.group, {
    id: 'dapur-pintu-keluar',
    type: 'interior-exit',
    label: '↩ Keluar ke Halaman Rumah',
    highlightColor: 0xfb923c,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  // Aksen adaptif per `houseModel`: Pendopo Pawon (balok kayu gelap & lentera kuningan)
  const pendopoKitchenAccent = new THREE.Group();
  pendopoKitchenAccent.visible = false;
  const kpTeakMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
  [-4.95, 4.95].forEach((px) => {
    [-4.25, 4.25].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, roomH, 0.28), kpTeakMat);
      col.position.set(px, roomH / 2, pz);
      pendopoKitchenAccent.add(col);
    });
  });
  const kpBeam = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.2, 0.22, 0.24), kpTeakMat);
  kpBeam.position.set(0, roomH - 0.22, -0.85);
  pendopoKitchenAccent.add(kpBeam);
  group.add(pendopoKitchenAccent);

  const warmKitchenLight = new THREE.PointLight(0xffedd5, 1.35, 16);
  warmKitchenLight.position.set(0, 3.15, -0.6);
  group.add(warmKitchenLight);

  function configureRoom({ houseModel = 'tropis-modern', themeId = 'standar' } = {}) {
    const cleanModel = String(houseModel || 'tropis-modern').trim().toLowerCase();
    const cleanTheme = String(themeId || 'standar').trim().toLowerCase();
    const isAqua = cleanTheme === 'bawah-air';
    const isSpace = cleanTheme === 'luar-angkasa';
    const isPendopo = !isAqua && !isSpace && cleanModel === 'pendopo-nusantara';
    pendopoKitchenAccent.visible = isPendopo;
    wallMat.color.setHex(
      isAqua ? 0xcbd5e1 : isSpace ? 0xe2e8f0 : isPendopo ? 0xf3e5d0 : 0xf7efe4
    );
    cabBodyMat.color.setHex(
      isAqua ? 0x0f2d4a : isSpace ? 0x1e293b : isPendopo ? 0x5c3419 : 0x334155
    );
    updateLabelSprite(
      exitDoor.labelSprite,
      isAqua
        ? '↩ Keluar ke Dek Bawah Air'
        : isSpace
          ? '↩ Keluar ke Dek Stasiun Orbit'
          : '↩ Keluar ke Halaman Rumah',
      isAqua ? '#22d3ee' : isSpace ? '#38bdf8' : '#fb923c'
    );
  }

  return {
    group,
    ceilingGroup,
    floatingSprites,
    configureRoom,
    update(elapsedTime) {
      for (let i = 0; i < emberMeshes.length; i += 1) {
        const m = emberMeshes[i];
        m.material.emissiveIntensity = 0.8 + Math.sin(elapsedTime * 3.1 + (m.userData.phase || 0)) * 0.24;
      }
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + (sp.userData.phase || 0)) * 0.05;
        }
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * ============================================================================
 * TEMPLATE 11: `interior-garasi` — Ruang Garasi & Bengkel Pribadi (Modular Reusable — v2.7.2)
 * Lantai beton bergaris parkir, siluet kendaraan prosedural ringan (mobil & skuter),
 * rak perkakas dinding, pintu rol dalam bebas z-fighting, Papan Tautan & Koleksi Garasi
 * (tautan pribadi/lokal, 0 kunci public_boards baru), serta pintu keluar ber-hitbox DoubleSide.
 * ============================================================================
 */
function buildInteriorGarasi(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-garasi';
  group.visible = false;

  const disposables = [];
  const floatingSprites = [];

  const roomW = 11.6;
  const roomD = 10.2;
  const roomH = 4.1;

  // Lantai beton bersih bergaris parkir (walkable)
  const garageFloorTex = createGarageFloorTexture();
  disposables.push(garageFloorTex);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: garageFloorTex, roughness: 0.72 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const ceilingGroup = buildRoomShell({
    group,
    roomW,
    roomD,
    roomH,
    wallMat,
    trimMat,
    ceilingHex: 0xf1f5f9,
  });

  // 2 Lampu LED bar plafon bengkel terang & bersih
  const ledBarMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xbae6fd,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  [-2.3, 2.3].forEach((lx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 4.6), ledBarMat);
    bar.position.set(lx, roomH - 0.1, -0.3);
    ceilingGroup.add(bar);
  });

  // Grup kendaraan darat standar (mobil & skuter — hanya tampil di 7 rumah darat `standar`)
  const standardVehiclesGroup = new THREE.Group();
  standardVehiclesGroup.name = 'garasi-standard-vehicles';
  group.add(standardVehiclesGroup);

  // 1. Siluet Kendaraan Prosedural Ringan: Mobil Listrik Minimalis di Bay Kiri (x = -2.35, z = -0.45)
  const carGroup = new THREE.Group();
  carGroup.position.set(-2.35, 0, -0.45);
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.28, metalness: 0.45 });
  const carCabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6 });
  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.9,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.85,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 3.85), carBodyMat);
  chassis.position.y = 0.56;
  carGroup.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.54, 1.95), carCabinMat);
  cabin.position.set(0, 1.08, -0.18);
  carGroup.add(cabin);
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.65), carBodyMat);
  roofCap.position.set(0, 1.36, -0.18);
  carGroup.add(roofCap);
  const headBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.06), headLightMat);
  headBar.position.set(0, 0.62, 1.93);
  carGroup.add(headBar);
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.1, 0.06), tailLightMat);
  tailBar.position.set(0, 0.66, -1.93);
  carGroup.add(tailBar);
  [
    [-0.96, 1.18],
    [0.96, 1.18],
    [-0.96, -1.18],
    [0.96, -1.18],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.34, wz);
    carGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.34, wz);
    carGroup.add(rim);
  });
  standardVehiclesGroup.add(carGroup);

  // Siluet Skuter / Motor Minimalis ringan di sudut kanan belakang (x = 4.05, z = -3.95)
  const motoGroup = new THREE.Group();
  motoGroup.position.set(4.05, 0, -3.95);
  motoGroup.rotation.y = -0.35;
  const motoAccentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38, metalness: 0.4 });
  [-0.58, 0.58].forEach((mz) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.28, mz);
    motoGroup.add(w);
  });
  const motoBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.25), motoAccentMat);
  motoBody.position.set(0, 0.62, 0);
  motoGroup.add(motoBody);
  const motoHandle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.08), rimMat);
  motoHandle.position.set(0, 1.02, 0.44);
  motoGroup.add(motoHandle);
  const motoStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.62, 8), trimMat);
  motoStem.position.set(0, 0.74, 0.48);
  motoStem.rotation.x = -0.22;
  motoGroup.add(motoStem);
  standardVehiclesGroup.add(motoGroup);

  // Varian 2 (`bawah-air` — Fase v2.9.2): Kapsul Pelontar Darurat Kapal Selam di Bay Kiri (-2.35, 0, -0.45)
  const trackGarasiDisp = (item) => {
    if (item && typeof item.dispose === 'function') disposables.push(item);
    return item;
  };
  const underwaterPodGroup = new THREE.Group();
  underwaterPodGroup.name = 'garasi-underwater-escape-pod';
  underwaterPodGroup.visible = false;
  {
    const podYellowMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xa16207,
        emissiveIntensity: 0.22,
        roughness: 0.32,
        metalness: 0.32,
      })
    );
    const podSteelMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.4, metalness: 0.58 })
    );
    const podCyanGlowMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.92,
        roughness: 0.18,
      })
    );
    const podBeaconMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      })
    );

    const bay = new THREE.Group();
    bay.position.set(-2.35, 0, -0.45);
    const launchPad = new THREE.Mesh(
      trackGarasiDisp(new THREE.CylinderGeometry(1.32, 1.46, 0.24, 20)),
      podSteelMat
    );
    launchPad.position.y = 0.12;
    bay.add(launchPad);

    const podHull = new THREE.Mesh(
      trackGarasiDisp(new THREE.CylinderGeometry(0.92, 1.0, 2.35, 20)),
      podYellowMat
    );
    podHull.position.y = 1.42;
    bay.add(podHull);

    const podDome = new THREE.Mesh(
      trackGarasiDisp(new THREE.SphereGeometry(0.92, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      podYellowMat
    );
    podDome.position.y = 2.58;
    bay.add(podDome);

    // Porthole bulat kaca tebal berpendar cyan menghadap ke ruang kerja (+X) & pintu (+Z)
    [0, Math.PI / 2].forEach((rot) => {
      const ph = new THREE.Group();
      ph.position.set(Math.sin(rot) * 0.93, 1.85, Math.cos(rot) * 0.93);
      ph.rotation.y = rot;
      const ring = new THREE.Mesh(
        trackGarasiDisp(new THREE.TorusGeometry(0.36, 0.06, 8, 16)),
        podSteelMat
      );
      ph.add(ring);
      const glass = new THREE.Mesh(
        trackGarasiDisp(new THREE.CircleGeometry(0.32, 16)),
        podCyanGlowMat
      );
      glass.position.z = 0.02;
      ph.add(glass);
      bay.add(ph);
    });

    // 2 Cincin penjepit hidrolik & cincin tabung peluncuran atas di plafon
    [0.65, 2.25].forEach((cy) => {
      const clamp = new THREE.Mesh(
        trackGarasiDisp(new THREE.TorusGeometry(1.04, 0.08, 8, 22)),
        podSteelMat
      );
      clamp.rotation.x = Math.PI / 2;
      clamp.position.y = cy;
      bay.add(clamp);
    });
    const upperLaunchTube = new THREE.Mesh(
      trackGarasiDisp(new THREE.TorusGeometry(1.18, 0.14, 8, 24)),
      podSteelMat
    );
    upperLaunchTube.rotation.x = Math.PI / 2;
    upperLaunchTube.position.y = 3.88;
    bay.add(upperLaunchTube);
    const upperLaunchGlow = new THREE.Mesh(
      trackGarasiDisp(new THREE.TorusGeometry(1.08, 0.045, 6, 22)),
      podCyanGlowMat
    );
    upperLaunchGlow.rotation.x = Math.PI / 2;
    upperLaunchGlow.position.y = 3.74;
    bay.add(upperLaunchGlow);

    // 4 Tiang penjepit pelontar dengan lampu suar darurat kuning-cyan
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const arm = new THREE.Mesh(
        trackGarasiDisp(new THREE.CylinderGeometry(0.06, 0.08, 3.65, 8)),
        podSteelMat
      );
      arm.position.set(Math.cos(ang) * 1.18, 1.95, Math.sin(ang) * 1.18);
      bay.add(arm);

      const beacon = new THREE.Mesh(
        trackGarasiDisp(new THREE.SphereGeometry(0.11, 8, 6)),
        i % 2 === 0 ? podBeaconMat : podCyanGlowMat
      );
      beacon.position.set(Math.cos(ang) * 1.18, 3.32, Math.sin(ang) * 1.18);
      bay.add(beacon);
    }
    underwaterPodGroup.add(bay);
  }
  group.add(underwaterPodGroup);

  // Varian 3 (`luar-angkasa` — Fase v2.9.2): Kapsul Pelontar / Pesawat Mini Orbital di Bay Kiri (-2.35, 0, -0.45)
  const spaceShuttleGroup = new THREE.Group();
  spaceShuttleGroup.name = 'garasi-space-mini-shuttle';
  spaceShuttleGroup.visible = false;
  {
    const shWhiteMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.38 })
    );
    const shGraphiteMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.44, metalness: 0.56 })
    );
    const shGoldMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.36,
        roughness: 0.24,
        metalness: 0.72,
      })
    );
    const shThrusterMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.95,
        roughness: 0.16,
      })
    );
    const shVisorMat = trackGarasiDisp(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x0284c7,
        emissiveIntensity: 0.34,
        roughness: 0.12,
        metalness: 0.65,
      })
    );

    const bay = new THREE.Group();
    bay.position.set(-2.35, 0, -0.45);

    const pad = new THREE.Mesh(
      trackGarasiDisp(new THREE.CylinderGeometry(1.36, 1.5, 0.2, 8)),
      shGraphiteMat
    );
    pad.position.y = 0.1;
    bay.add(pad);

    // Pesawat mini orbital bergaya satelit pengiring (hidung emas menghadap ke depan +Z, sayap kompak, pendorong ion di belakang)
    const fuselage = new THREE.Mesh(
      trackGarasiDisp(new THREE.CylinderGeometry(0.66, 0.82, 2.55, 10)),
      shWhiteMat
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.set(0, 1.15, -0.05);
    bay.add(fuselage);

    const noseCone = new THREE.Mesh(
      trackGarasiDisp(new THREE.ConeGeometry(0.66, 1.05, 10)),
      shGoldMat
    );
    noseCone.rotation.x = Math.PI / 2;
    noseCone.position.set(0, 1.15, 1.72);
    bay.add(noseCone);

    const canopy = new THREE.Mesh(
      trackGarasiDisp(new THREE.BoxGeometry(0.84, 0.44, 1.08)),
      shVisorMat
    );
    canopy.position.set(0, 1.66, 0.62);
    bay.add(canopy);

    // Sepasang sayap kompak + sirip ekor vertikal
    const wings = new THREE.Mesh(
      trackGarasiDisp(new THREE.BoxGeometry(2.38, 0.1, 1.42)),
      shGraphiteMat
    );
    wings.position.set(0, 0.96, -0.45);
    bay.add(wings);
    const tailFin = new THREE.Mesh(
      trackGarasiDisp(new THREE.BoxGeometry(0.12, 0.92, 0.95)),
      shGoldMat
    );
    tailFin.position.set(0, 1.88, -0.95);
    bay.add(tailFin);

    // 2 Pendorong thruster ion berpendar cyan di belakang (-Z)
    [-0.34, 0.34].forEach((tx) => {
      const nozzle = new THREE.Mesh(
        trackGarasiDisp(new THREE.CylinderGeometry(0.18, 0.24, 0.38, 10)),
        shGraphiteMat
      );
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(tx, 1.08, -1.42);
      bay.add(nozzle);
      const glow = new THREE.Mesh(
        trackGarasiDisp(new THREE.CircleGeometry(0.18, 10)),
        shThrusterMat
      );
      glow.rotation.y = Math.PI;
      glow.position.set(tx, 1.08, -1.62);
      bay.add(glow);
    });

    // Kaki penyangga pendaratan + cincin docking peluncuran di plafon
    [-0.65, 0.65].forEach((lx) => {
      [-0.75, 0.75].forEach((lz) => {
        const strut = new THREE.Mesh(
          trackGarasiDisp(new THREE.CylinderGeometry(0.05, 0.07, 0.85, 6)),
          shGraphiteMat
        );
        strut.position.set(lx, 0.48, lz);
        bay.add(strut);
      });
    });
    const dockLaunchRing = new THREE.Mesh(
      trackGarasiDisp(new THREE.TorusGeometry(1.26, 0.12, 6, 8)),
      shGoldMat
    );
    dockLaunchRing.rotation.x = Math.PI / 2;
    dockLaunchRing.position.y = 3.84;
    bay.add(dockLaunchRing);
    const dockLaunchGlow = new THREE.Mesh(
      trackGarasiDisp(new THREE.TorusGeometry(1.12, 0.04, 6, 8)),
      shThrusterMat
    );
    dockLaunchGlow.rotation.x = Math.PI / 2;
    dockLaunchGlow.position.y = 3.7;
    bay.add(dockLaunchGlow);

    spaceShuttleGroup.add(bay);
  }
  group.add(spaceShuttleGroup);

  // 2. Meja Kerja Bengkel & Rak Perkakas Dinding di Utara (-Z, offset proud = 0 z-fighting)
  const benchFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68 });
  const redToolMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });

  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 0.82), benchFrameMat);
  benchBase.position.set(1.2, 0.44, -roomD / 2 + 0.55);
  group.add(benchBase);
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.09, 0.94), benchWoodMat);
  benchTop.position.set(1.2, 0.92, -roomD / 2 + 0.55);
  group.add(benchTop);
  const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.42), redToolMat);
  toolbox.position.set(0.2, 1.17, -roomD / 2 + 0.48);
  group.add(toolbox);

  // Pegboard Rak Perkakas Dinding terangkat bersih di z = -roomD/2 + 0.14
  const pegboard = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 1.25, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
  );
  pegboard.position.set(1.2, 2.02, -roomD / 2 + 0.15);
  group.add(pegboard);
  // Siluet perkakas (kunci pas, palu, obeng) di depan pegboard (z = -roomD/2 + 0.21)
  for (let t = 0; t < 6; t += 1) {
    const tool = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.46 + (t % 3) * 0.12, 0.05),
      t % 2 === 0 ? rimMat : redToolMat
    );
    tool.position.set(-0.05 + t * 0.46, 2.02, -roomD / 2 + 0.21);
    group.add(tool);
  }

  // Rak penyimpanan sisi Barat (-X)
  const westRack = new THREE.Group();
  westRack.position.set(-roomW / 2 + 0.46, 0, -2.15);
  [0.2, 0.95, 1.7, 2.45].forEach((sy) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 3.1), benchFrameMat);
    sh.position.y = sy;
    westRack.add(sh);
  });
  [-1.48, 1.48].forEach((sz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.08), benchFrameMat);
    post.position.set(0, 1.3, sz);
    westRack.add(post);
  });
  [
    [0.52, -0.8, 0x2563eb],
    [0.52, 0.4, 0xf59e0b],
    [1.26, -0.3, 0x10b981],
    [2.0, 0.6, 0xef4444],
  ].forEach(([by, bz, col]) => {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.38, 0.64),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 })
    );
    crate.position.set(0.04, by, bz);
    westRack.add(crate);
  });
  group.add(westRack);

  // 3. Pintu Rol Dalam Garasi di Selatan (+Z) — pemisahan kedalaman ketat bebas z-fighting!
  const rollerGroup = new THREE.Group();
  rollerGroup.position.set(-1.65, 0, roomD / 2 - 0.06);
  const rFrame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.86, 0.14), benchFrameMat);
  rFrame.position.set(0, 1.43, 0.0);
  rollerGroup.add(rFrame);
  const rPanel = new THREE.Mesh(
    new THREE.BoxGeometry(4.24, 2.62, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.46, metalness: 0.28 })
  );
  rPanel.position.set(0, 1.34, -0.09);
  rollerGroup.add(rPanel);
  const rSlatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55 });
  for (let s = 0; s < 7; s += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.045, 0.03), rSlatMat);
    slat.position.set(0, 0.34 + s * 0.35, -0.135);
    rollerGroup.add(slat);
  }
  const rDrum = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.36, 0.38), benchFrameMat);
  rDrum.position.set(0, 3.04, -0.18);
  rollerGroup.add(rDrum);
  group.add(rollerGroup);

  // 4. OBJEK INTERAKTIF 1: PAPAN TAUTAN & KOLEKSI GARASI (Dinding Timur +X, 0 z-fighting)
  const garageBoardGroup = new THREE.Group();
  garageBoardGroup.position.set(roomW / 2 - 0.16, 0, 0.35);
  garageBoardGroup.rotation.y = -Math.PI / 2;

  const gbFrame = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.54, 0.12), benchFrameMat);
  gbFrame.position.y = 1.92;
  garageBoardGroup.add(gbFrame);

  const gbTex = createPanelTexture({
    badge: '🚗 GARASI & BENGKEL PRIBADI',
    title: 'PAPAN TAUTAN & KOLEKSI GARASI',
    subtitle: 'Simpan referensi proyek, koleksi hobi, & tautan pribadi Anda',
    cta: 'Klik untuk Buka / Tambah Tautan',
    bgTop: '#0c4a6e',
    bgBottom: '#0f172a',
    accentHex: '#38bdf8',
    width: 640,
    height: 360,
  });
  disposables.push(gbTex);
  const gbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.34, 1.34),
    new THREE.MeshStandardMaterial({
      map: gbTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.2,
      roughness: 0.38,
    })
  );
  gbFace.position.set(0, 1.92, 0.08);
  garageBoardGroup.add(gbFace);

  const gbHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 1.85, 0.45),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  gbHitbox.position.set(0, 1.92, 0.22);
  garageBoardGroup.add(gbHitbox);

  const gbLabel = createLabelSprite('🚗 Papan Tautan & Koleksi Garasi', '#38bdf8', 3.15, 0.58);
  gbLabel.position.set(0, 3.08, 0.24);
  gbLabel.userData = { baseY: 3.08, phase: 1.1 };
  tagClarityLabel(gbLabel, { isPortal: false, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  garageBoardGroup.add(gbLabel);
  floatingSprites.push(gbLabel);

  registerInteriorInteractive(garageBoardGroup, {
    id: 'garasi-papan-tautan',
    type: 'interior-primary',
    label: '🚗 Papan Tautan & Koleksi Garasi (Tautan & Pin)',
    highlightColor: 0x38bdf8,
  });
  group.add(garageBoardGroup);
  interactiveObjects.push(garageBoardGroup);

  // 5. OBJEK INTERAKTIF 2: PINTU KELUAR (`↩ Keluar ke Halaman Rumah`) di sisi kanan Selatan (+Z)
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#38bdf8',
    doorHex: 0x1e293b,
    frameHex: 0x475569,
    signTitle: 'KELUAR KE HALAMAN RUMAH',
    signSubtitle: 'Kembali ke Driveway Garasi',
  });
  exitDoor.group.position.x = 2.65;
  updateLabelSprite(exitDoor.labelSprite, '↩ Keluar ke Halaman Rumah', '#38bdf8');
  tagClarityLabel(exitDoor.labelSprite, { isPortal: true, nearMinOpacity: 0.2, farMinOpacity: 0.24 });
  floatingSprites.push(exitDoor.labelSprite);

  const garasiExitHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 3.3, 0.9),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  garasiExitHit.position.set(0, 1.65, 0.36);
  exitDoor.group.add(garasiExitHit);

  registerInteriorInteractive(exitDoor.group, {
    id: 'garasi-pintu-keluar',
    type: 'interior-exit',
    label: '↩ Keluar ke Halaman Rumah',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  // Aksen adaptif Paviliun Pendopo (kuda-kuda kayu jati gelap)
  const pendopoGarageAccent = new THREE.Group();
  pendopoGarageAccent.visible = false;
  const gpTeakMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
  [-5.45, 5.45].forEach((px) => {
    [-4.75, 4.75].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, roomH, 0.3), gpTeakMat);
      col.position.set(px, roomH / 2, pz);
      pendopoGarageAccent.add(col);
    });
  });
  [-2.5, 2.5].forEach((bz) => {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(roomW - 0.3, 0.22, 0.24), gpTeakMat);
    truss.position.set(0, roomH - 0.22, bz);
    pendopoGarageAccent.add(truss);
  });
  group.add(pendopoGarageAccent);

  const garageLight = new THREE.PointLight(0xe0f2fe, 1.35, 18);
  garageLight.position.set(0.6, 3.45, 0.2);
  group.add(garageLight);

  function configureRoom({ houseModel = 'tropis-modern', themeId = 'standar' } = {}) {
    const cleanModel = String(houseModel || 'tropis-modern').trim().toLowerCase();
    const cleanTheme = String(themeId || 'standar').trim().toLowerCase();
    const isAqua = cleanTheme === 'bawah-air';
    const isSpace = cleanTheme === 'luar-angkasa';
    const isPendopo = !isAqua && !isSpace && cleanModel === 'pendopo-nusantara';

    standardVehiclesGroup.visible = !isAqua && !isSpace;
    underwaterPodGroup.visible = isAqua;
    spaceShuttleGroup.visible = isSpace;
    pendopoGarageAccent.visible = isPendopo;

    wallMat.color.setHex(
      isAqua ? 0x263f5c : isSpace ? 0x2c394d : isPendopo ? 0xefe3cf : 0xe2e8f0
    );
    ledBarMat.emissive.setHex(isAqua ? 0x22d3ee : isSpace ? 0x38bdf8 : 0xbae6fd);
    carBodyMat.color.setHex(isPendopo ? 0xb45309 : 0x0ea5e9);

    updateLabelSprite(
      gbLabel,
      isAqua
        ? '🫧 Papan Kontrol Kapsul Pelontar'
        : isSpace
          ? '🚀 Papan Log Pesawat Mini Orbital'
          : '🚗 Papan Tautan & Koleksi Garasi',
      isAqua ? '#facc15' : isSpace ? '#fbbf24' : '#38bdf8'
    );
    updateLabelSprite(
      exitDoor.labelSprite,
      isAqua
        ? '↩ Keluar ke Dek Bawah Air'
        : isSpace
          ? '↩ Keluar ke Dek Stasiun Orbit'
          : '↩ Keluar ke Halaman Rumah',
      isAqua ? '#22d3ee' : isSpace ? '#38bdf8' : '#38bdf8'
    );
  }

  return {
    group,
    ceilingGroup,
    floatingSprites,
    configureRoom,
    update(elapsedTime) {
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.0 + (sp.userData.phase || 0)) * 0.05;
        }
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

function createInteriorTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.3, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  group.position.y = 0.06;
  group.visible = false;
  return group;
}

function createInteriorPlayerPion() {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 22), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.05;
  group.add(baseRing);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.55,
    roughness: 0.25,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
  crystal.position.y = 0.88;
  group.add(crystal);

  group.userData = { baseRing, ringMat, crystal, crystalMat };
  return group;
}

/**
 * Menginisialisasi Scene Terisolasi untuk seluruh 6 Template Interior Modular 3D.
 */
export function createInteriorsScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1e1b2e);
  scene.fog = new THREE.FogExp2(0x1e1b2e, 0.015);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.rotation.order = 'YXZ';

  const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x78350f, 0.9);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfef3c7, 1.0);
  keyLight.position.set(2, 4, 2);
  scene.add(keyLight);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];

  const builders = {
    'interior-kamar': buildInteriorKamar(walkableObjects, interactiveObjects),
    'interior-kelas': buildInteriorKelas(walkableObjects, interactiveObjects),
    'interior-loker': buildInteriorLoker(walkableObjects, interactiveObjects),
    'interior-gua': buildInteriorGua(walkableObjects, interactiveObjects),
    'interior-kapal': buildInteriorKapal(walkableObjects, interactiveObjects),
    'interior-bawah-air': buildInteriorBawahAir(walkableObjects, interactiveObjects),
    'interior-balon': buildInteriorBalon(walkableObjects, interactiveObjects),
    'interior-orbit': buildInteriorOrbit(walkableObjects, interactiveObjects),
    'interior-cinema': buildInteriorCinema(walkableObjects, interactiveObjects),
    'interior-apollo-cockpit': buildInteriorApolloCockpit(walkableObjects, interactiveObjects),
    'interior-dapur': buildInteriorDapur(walkableObjects, interactiveObjects),
    'interior-garasi': buildInteriorGarasi(walkableObjects, interactiveObjects),
  };

  Object.values(builders).forEach((entry) => {
    scene.add(entry.group);
  });

  const tapMarker = createInteriorTapMarker();
  scene.add(tapMarker);

  const playerPion = createInteriorPlayerPion();
  scene.add(playerPion);

  // Properti 3D Perburuan 3 Benda Harta Karun Tahap 2 di dalam ruang interior (v2.9.0 — 100% tersembunyi saat Game OFF)
  const treasureProps = createTreasurePropManager(
    scene,
    interactiveObjects,
    registerInteriorInteractive
  );

  // Properti 3D Portabel Perburuan 13 Benda Anomali di dalam ruang interior (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(
    scene,
    interactiveObjects,
    registerInteriorInteractive
  );

  // Properti 3D Portabel Suaka Yantra Tahap 3 di dalam ruang interior (v2.6.3 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(
    scene,
    interactiveObjects,
    registerInteriorInteractive
  );

  let activeTemplateId = 'interior-kamar';
  let isCurrentDroneView = false;

  function syncCeilingVisibility() {
    for (const [id, entry] of Object.entries(builders)) {
      if (entry.ceilingGroup) {
        entry.ceilingGroup.visible = id === activeTemplateId ? !isCurrentDroneView : true;
      }
    }
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isCurrentDroneView = Boolean(isDroneView);
    syncCeilingVisibility();

    playerPion.position.set(x, floorY, z);
    const ud = playerPion.userData;
    if (isDroneView) {
      ud.ringMat.opacity = 0.92;
      ud.crystalMat.opacity = 0.92;
      playerPion.scale.setScalar(1.2);
    } else {
      ud.ringMat.opacity = 0.45;
      ud.crystalMat.opacity = 0.35;
      playerPion.scale.setScalar(0.85);
    }
  }

  /**
   * Mengaktifkan tepat 1 template interior & mereset atmosfer (background, fog, lighting)
   * secara terisolasi penuh.
   */
  function setActiveInterior({
    templateId = 'interior-kamar',
    variant = 'cinema',
    roomLabel = 'Kamar Tidur',
    privacy = 'public',
    houseName = 'Rumah Asal',
    houseModel = 'tropis-modern',
    themeId = 'standar',
    landmarkName = '',
    islandName = 'Pulau Asal',
  } = {}) {
    const resolvedId = resolveInteriorTemplateId(templateId);
    const tpl = INTERIOR_TEMPLATES[resolvedId] || INTERIOR_TEMPLATES['interior-kamar'];
    activeTemplateId = tpl.id;
    isCurrentDroneView = false;

    for (const [id, entry] of Object.entries(builders)) {
      entry.group.visible = id === activeTemplateId;
    }

    if (activeTemplateId === 'interior-cinema') {
      const vCfg = builders['interior-cinema'].configureVariant({
        variant,
        landmarkName,
        islandName,
      });
      scene.background.set(vCfg.bgHex);
      scene.fog.color.set(vCfg.fogHex);
      scene.fog.density = vCfg.fogDensity;
      hemiLight.color.setHex(vCfg.hemiSky);
      hemiLight.groundColor.setHex(vCfg.hemiGround);
      hemiLight.intensity = vCfg.hemiIntensity;
      ambientLight.color.setHex(vCfg.ambientColor);
      ambientLight.intensity = vCfg.ambientIntensity;
      keyLight.color.setHex(vCfg.keyLightColor);
      keyLight.intensity = vCfg.keyLightIntensity;
      keyLight.position.set(0, 4.2, -1.5);
    } else {
      builders[activeTemplateId].configureRoom({
        roomLabel,
        privacy,
        houseName,
        houseModel,
        themeId,
      });
      const atm = tpl.atmosphere;
      scene.background.set(atm.bgHex);
      scene.fog.color.set(atm.fogHex);
      scene.fog.density = atm.fogDensity;
      hemiLight.color.setHex(atm.hemiSky);
      hemiLight.groundColor.setHex(atm.hemiGround);
      hemiLight.intensity = atm.hemiIntensity;
      ambientLight.color.setHex(atm.ambientColor);
      ambientLight.intensity = atm.ambientIntensity;
      keyLight.color.setHex(atm.keyLightColor);
      keyLight.intensity = atm.keyLightIntensity;
      keyLight.position.set(...atm.keyLightPos);
    }

    syncCeilingVisibility();
    tapMarker.visible = false;
    return tpl;
  }

  function hideAll() {
    for (const entry of Object.values(builders)) {
      entry.group.visible = false;
    }
    tapMarker.visible = false;
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
  }

  function update(elapsedTime, delta = 0.016, { isIdle = false, isWalking = false } = {}) {
    const active = builders[activeTemplateId];
    if (active?.group.visible) {
      if (!isIdle) {
        active.update(elapsedTime, delta);
      }
      if (Array.isArray(active.floatingSprites) && active.floatingSprites.length > 0) {
        updateLabelClarity(active.floatingSprites, camera, delta, {
          isWalking,
          isIdle,
          isTopView: isCurrentDroneView,
        });
      }
    }

    treasureProps.update(elapsedTime);
    anomalyProp.update(elapsedTime, { isIdle });
    yantraProp.update(elapsedTime, { isIdle });

    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }

    const pud = playerPion.userData;
    pud.crystal.position.y = 0.88 + Math.sin(elapsedTime * 2.8) * 0.06;
    pud.crystal.rotation.y = elapsedTime * 1.4;
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', handleResize);

  function dispose() {
    window.removeEventListener('resize', handleResize);
    anomalyProp.dispose();
    yantraProp.dispose();
    Object.values(builders).forEach((entry) => entry.dispose?.());
  }

  return {
    scene,
    camera,
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setPlayerPionPosition,
    setActiveInterior,
    setTreasureDisplay: treasureProps.setDisplay,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    setYantraDisplay: yantraProp.setDisplay,
    getYantraWorldPosition: yantraProp.getWorldPosition,
    hideAll,
    update,
    dispose,
  };
}
