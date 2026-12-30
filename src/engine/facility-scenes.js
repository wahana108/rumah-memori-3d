/**
 * Mesin Scene 3D Prosedural Skala Penuh untuk 4 Fasilitas Publik Nusantara (Fase v1.8c).
 *
 * Prinsip Desain (selaras dengan `src/engine/spots.js` & `src/engine/interiors.js`):
 * - 100% geometri dasar Three.js + CanvasTexture prosedural (tanpa `.glb`, 0 operasi Firestore).
 * - Memiliki `THREE.Scene` & `THREE.PerspectiveCamera` terisolasi penuh (background, fog,
 *   lighting, Sky Dome, `horizon-ring.js` 360° yang otomatis sembunyi di Mode Atas, tapMarker,
 *   playerPion, dan `treasureProps`).
 * - Mematuhi Smart Eco Mode (berbagi 1 WebGLRenderer, 0 beban saat tidak aktif, animasi ringan).
 * - Seluruh papan nama & penanda pintu memakai `drawFittedSignText` (auto-wrap, auto-shrink, elipsis).
 * - Mendukung Mode Jalan 360° dengan kolisi dinding/pagar/bangunan aman, Mode Atas, Wide FOV 84°,
 *   dan menyediakan array `treasureAnchors` modular per fasilitas.
 *
 * 4 Fasilitas Publik Skala Penuh:
 * 1. `bali-sekolah`       — Gedung Sekolah Nusantara (Horizon `kota`, Pagar 360°, Koridor Lt. 1)
 * 2. `bali-pasar`         — Pasar Ekosistem (Horizon `kota`, Plaza Terbuka 360°, Kios Tenda Bergaris)
 * 3. `bali-balai-latihan` — Balai Latihan & Meditasi (Horizon `sawah`, Pendopo Terbuka 360°)
 * 4. `sulawesi-bengkel`   — Bengkel & Garasi (Horizon `kota`, Workshop & Halaman Kerja 360°)
 */

import * as THREE from 'three';
import { createHorizonRing } from './horizon-ring.js';
import { createElementHorizonPortals } from './element-horizon.js';
import { createNorthMegastructure } from './north-megastructure.js';
import { createSceneWeatherEffect } from './weather-system.js';
import { createFacilityOutdoorFill, disposeFacilityOutdoorFill } from './ambient/facility-fill.js';
import { createIslandNavPortals } from './island-portals.js';
import { drawFittedSignText } from './sign-text.js';
import { createTreasurePropManager } from './treasure-props.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import {
  TIME_CYCLE_PRESETS,
  createStaticStarField,
  createTriStopSkyTexture,
  isFacilityTimeCycleEligible,
  normalizeTimePhase,
} from './time-cycle.js';

export const FULLSCALE_FACILITY_IDS = Object.freeze([
  'bali-sekolah',
  'bali-pasar',
  'bali-balai-latihan',
  'sulawesi-bengkel',
]);

/**
 * Menghasilkan 5 kotak kolisi rapi untuk pagar keliling 4 sisi dengan bukaan gerbang depan
 * sehingga pengguna dapat berjalan keluar-masuk lewat gerbang dan mengitari luar pagar 360°
 * dalam Mode Jalan tanpa menembus tembok pagar (selaras Rumah Standar v1.8b).
 */
function buildFacilityFenceColliders({ minX, maxX, minZ, maxZ, gateHalfWidth = 2.7 }) {
  const pad = 0.55;
  const gateOpenHalf = Math.max(1.85, gateHalfWidth - 0.35);
  return [
    // Pagar depan kiri & kanan (bukaan gerbang depan terbuka lega)
    { minX: minX - pad, maxX: -gateOpenHalf, minZ: maxZ - pad, maxZ: maxZ + pad },
    { minX: gateOpenHalf, maxX: maxX + pad, minZ: maxZ - pad, maxZ: maxZ + pad },
    // Pagar sisi kiri, sisi kanan, & belakang
    { minX: minX - pad, maxX: minX + pad, minZ: minZ - pad, maxZ: maxZ + pad },
    { minX: maxX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad },
    { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: minZ + pad },
  ];
}

export const FACILITY_CONFIGS = Object.freeze({
  'bali-sekolah': Object.freeze({
    id: 'bali-sekolah',
    boardKey: 'bali-sekolah',
    islandId: 'bali',
    islandShortName: 'Bali',
    islandName: 'Pulau Bali',
    landmarkId: 'sekolah',
    territoryId: 'sekolah',
    name: 'Gedung Sekolah Nusantara',
    shortName: 'Gedung Sekolah',
    emoji: '🏫',
    subtitle: 'Pulau Bali • Koridor Lt. 1 • Ruang Guru, Kelas 3D & Loker',
    accentHex: '#38bdf8',
    horizonTheme: 'kota',
    atmosphere: Object.freeze({
      skyTop: '#2563eb',
      skyMid: '#60a5fa',
      skyHorizon: '#dbeafe',
      fogHex: '#dbeafe',
      fogDensity: 0.0038,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x3f6212,
      hemiIntensity: 0.94,
      ambientColor: 0xffffff,
      ambientIntensity: 0.48,
      sunColor: 0xfffbeb,
      sunIntensity: 1.22,
      sunPos: [20, 28, 14],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -20.4, maxX: 20.4, minZ: -18.8, maxZ: 18.6 }),
      dronePosition: new THREE.Vector3(0, 23.5, 25.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -25, maxZ: 34 }),
      colliders: Object.freeze([
        // Pagar keliling 4 sisi (gerbang depan terbuka agar bisa keluar-masuk mengitari luar pagar 360°)
        ...buildFacilityFenceColliders({
          minX: -16.2,
          maxX: 16.2,
          minZ: -14.2,
          maxZ: 13.0,
          gateHalfWidth: 2.7,
        }),
        // Badan utama Gedung Sekolah (menyisakan koridor depan z > -3.35 & keliling 360° di kiri/kanan/belakang)
        { minX: -11.6, maxX: 11.6, minZ: -9.6, maxZ: -3.35 },
        // Podium tiang bendera di sisi kiri halaman upacara
        { minX: -6.35, maxX: -4.05, minZ: 4.05, maxZ: 6.35 },
      ]),
    }),
    corridorReturnPose: Object.freeze({
      position: new THREE.Vector3(0, 1.7, 0.8),
      yaw: 0,
      pitch: -0.02,
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'sekolah-belakang-tengah',
        position: [0, 0.05, -11.8],
        areaLabel: 'jalur belakang Gedung Sekolah dekat pagar utara',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-sudut-bendera',
        position: [-12.8, 0.05, 8.8],
        areaLabel: 'sudut kiri halaman upacara di bawah pohon teduh',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-koridor-kanan',
        position: [12.8, 0.05, -2.0],
        areaLabel: 'sisi kanan koridor samping Gedung Sekolah',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-sudut-depan-kanan',
        position: [12.4, 0.05, 9.6],
        areaLabel: 'sudut kanan halaman depan dekat pagar sekolah',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-belakang-kiri',
        position: [-13.2, 0.05, -10.4],
        areaLabel: 'sudut kiri belakang kompleks Gedung Sekolah',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-luar-pagar-kiri',
        position: [-18.4, 0.05, -3.5],
        areaLabel: 'jalur setapak luar pagar sisi kiri Gedung Sekolah (keluar gerbang lalu belok kiri)',
        mountStyle: 'ground',
      },
      {
        id: 'sekolah-luar-pagar-belakang',
        position: [2.4, 0.05, -16.8],
        areaLabel: 'jalur keliling luar pagar belakang utara Gedung Sekolah',
        mountStyle: 'ground',
      },
    ]),
  }),

  'bali-pasar': Object.freeze({
    id: 'bali-pasar',
    boardKey: 'bali-pasar',
    islandId: 'bali',
    islandShortName: 'Bali',
    islandName: 'Pulau Bali',
    landmarkId: 'pasar',
    territoryId: 'pasar',
    name: 'Pasar Ekosistem Nusantara',
    shortName: 'Pasar Ekosistem',
    emoji: '🏪',
    subtitle: 'Pulau Bali • Plaza Kios Terbuka 360° • The Mother Earth Project',
    accentHex: '#fb923c',
    horizonTheme: 'kota',
    atmosphere: Object.freeze({
      skyTop: '#0284c7',
      skyMid: '#38bdf8',
      skyHorizon: '#fef3c7',
      fogHex: '#fef3c7',
      fogDensity: 0.0038,
      hemiSky: 0xfff7ed,
      hemiGround: 0x78350f,
      hemiIntensity: 0.96,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.5,
      sunColor: 0xfff7ed,
      sunIntensity: 1.24,
      sunPos: [20, 28, 14],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.4),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -20.0, maxX: 20.0, minZ: -18.8, maxZ: 18.6 }),
      dronePosition: new THREE.Vector3(0, 23.5, 25.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -25, maxZ: 34 }),
      colliders: Object.freeze([
        ...buildFacilityFenceColliders({
          minX: -15.6,
          maxX: 15.6,
          minZ: -14.6,
          maxZ: 13.4,
          gateHalfWidth: 2.8,
        }),
        // Kios Utama utara (masih bisa dikitari lewat jalur belakang z < -10.8)
        { minX: -4.2, maxX: 4.2, minZ: -10.4, maxZ: -6.9 },
        // Deretan kios tenda kiri (masih bisa dikitari lewat jalur kiri x < -11.6)
        { minX: -11.3, maxX: -7.1, minZ: -5.4, maxZ: 4.6 },
        // Deretan kios tenda kanan (masih bisa dikitari lewat jalur kanan x > 11.6)
        { minX: 7.1, maxX: 11.3, minZ: -5.4, maxZ: 4.6 },
        // Tugu lentera tengah plaza
        { minX: -1.1, maxX: 1.1, minZ: -0.9, maxZ: 1.3 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'pasar-belakang-kios-utama',
        position: [0, 0.05, -12.4],
        areaLabel: 'jalur belakang Kios Utama Pasar Ekosistem',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-lorong-kiri',
        position: [-13.1, 0.05, -0.5],
        areaLabel: 'lorong luar di belakang deretan kios sisi kiri pasar',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-lorong-kanan',
        position: [13.1, 0.05, -0.5],
        areaLabel: 'lorong luar di belakang deretan kios sisi kanan pasar',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-sudut-depan-kiri',
        position: [-11.8, 0.05, 9.8],
        areaLabel: 'sudut kiri depan plaza dekat gerbang pasar',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-sudut-depan-kanan',
        position: [11.8, 0.05, 9.8],
        areaLabel: 'sudut kanan depan plaza dekat pohon pasar',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-luar-pagar-kanan',
        position: [17.9, 0.05, 1.5],
        areaLabel: 'jalur setapak luar pagar sisi kanan Pasar Ekosistem',
        mountStyle: 'ground',
      },
      {
        id: 'pasar-luar-pagar-belakang',
        position: [-3.2, 0.05, -17.0],
        areaLabel: 'jalur keliling luar pagar belakang Pasar Ekosistem',
        mountStyle: 'ground',
      },
    ]),
  }),

  'bali-balai-latihan': Object.freeze({
    id: 'bali-balai-latihan',
    boardKey: 'bali-balai-latihan',
    islandId: 'bali',
    islandShortName: 'Bali',
    islandName: 'Pulau Bali',
    landmarkId: 'balai-latihan',
    territoryId: '',
    name: 'Balai Latihan & Meditasi',
    shortName: 'Balai Latihan',
    emoji: '🧘',
    subtitle: 'Pulau Bali • Pendopo Terbuka 360° & Hamparan Sawah • CCL Latihan',
    accentHex: '#2dd4bf',
    horizonTheme: 'sawah',
    atmosphere: Object.freeze({
      skyTop: '#0ea5e9',
      skyMid: '#7dd3fc',
      skyHorizon: '#ecfccb',
      fogHex: '#dcfce7',
      fogDensity: 0.0035,
      hemiSky: 0xf0fdf4,
      hemiGround: 0x365314,
      hemiIntensity: 0.98,
      ambientColor: 0xfffbeb,
      ambientIntensity: 0.48,
      sunColor: 0xfffbeb,
      sunIntensity: 1.18,
      sunPos: [20, 28, 14],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.8),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -20.0, maxX: 20.0, minZ: -18.8, maxZ: 18.6 }),
      dronePosition: new THREE.Vector3(0, 23.0, 25.0),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -25, maxZ: 34 }),
      colliders: Object.freeze([
        ...buildFacilityFenceColliders({
          minX: -15.6,
          maxX: 15.6,
          minZ: -14.5,
          maxZ: 13.4,
          gateHalfWidth: 2.7,
        }),
        // Kolam refleksi kiri & kanan halaman taman
        { minX: -11.4, maxX: -5.4, minZ: 4.1, maxZ: 8.5 },
        { minX: 5.4, maxX: 11.4, minZ: 4.1, maxZ: 8.5 },
        // Meja panduan kecil di pusat Pendopo
        { minX: -1.15, maxX: 1.15, minZ: -3.25, maxZ: -1.35 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'balai-belakang-pendopo',
        position: [0, 0.05, -11.8],
        areaLabel: 'taman batu di belakang Pendopo menghadap sawah',
        mountStyle: 'ground',
      },
      {
        id: 'balai-sudut-bambu-kiri',
        position: [-12.6, 0.05, -8.8],
        areaLabel: 'dekat rumpun bambu sisi kiri belakang taman',
        mountStyle: 'ground',
      },
      {
        id: 'balai-sudut-bambu-kanan',
        position: [12.6, 0.05, -8.8],
        areaLabel: 'dekat rumpun bambu sisi kanan belakang taman',
        mountStyle: 'ground',
      },
      {
        id: 'balai-tepi-kolam-kiri',
        position: [-12.6, 0.05, 6.2],
        areaLabel: 'sisi luar kolam refleksi kiri dekat pagar bambu',
        mountStyle: 'ground',
      },
      {
        id: 'balai-tepi-kolam-kanan',
        position: [12.6, 0.05, 6.2],
        areaLabel: 'sisi luar kolam refleksi kanan dekat pagar bambu',
        mountStyle: 'ground',
      },
      {
        id: 'balai-luar-pagar-sawah-kiri',
        position: [-17.9, 0.05, -2.6],
        areaLabel: 'jalur pematang luar pagar kiri Balai Latihan menghadap sawah',
        mountStyle: 'ground',
      },
      {
        id: 'balai-luar-pagar-sawah-kanan',
        position: [17.9, 0.05, -9.2],
        areaLabel: 'jalur luar pagar kanan belakang Balai Latihan di tepi sawah',
        mountStyle: 'ground',
      },
    ]),
  }),

  'sulawesi-bengkel': Object.freeze({
    id: 'sulawesi-bengkel',
    boardKey: 'sulawesi-bengkel',
    islandId: 'sulawesi',
    islandShortName: 'Sulawesi',
    islandName: 'Pulau Sulawesi',
    landmarkId: 'bengkel',
    territoryId: '',
    name: 'Bengkel & Garasi Nusantara',
    shortName: 'Bengkel & Garasi',
    emoji: '🛠️',
    subtitle: 'Pulau Sulawesi • Halaman Kerja 360° • Rambu & Otomotif',
    accentHex: '#f97316',
    horizonTheme: 'kota',
    atmosphere: Object.freeze({
      skyTop: '#0369a1',
      skyMid: '#38bdf8',
      skyHorizon: '#fed7aa',
      fogHex: '#ffedd5',
      fogDensity: 0.0039,
      hemiSky: 0xfff7ed,
      hemiGround: 0x44403c,
      hemiIntensity: 0.94,
      ambientColor: 0xffffff,
      ambientIntensity: 0.48,
      sunColor: 0xfff7ed,
      sunIntensity: 1.25,
      sunPos: [20, 28, 14],
    }),
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 10.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: Object.freeze({ minX: -20.0, maxX: 20.0, minZ: -18.8, maxZ: 18.6 }),
      dronePosition: new THREE.Vector3(0, 23.5, 25.5),
      droneYaw: 0,
      dronePitch: -0.68,
      droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -25, maxZ: 34 }),
      colliders: Object.freeze([
        ...buildFacilityFenceColliders({
          minX: -15.6,
          maxX: 15.6,
          minZ: -14.6,
          maxZ: 13.4,
          gateHalfWidth: 2.8,
        }),
        // Bangunan utama Bengkel (menyisakan koridor kanopi z > -3.15 & keliling 360° kiri/kanan/belakang)
        { minX: -9.8, maxX: 9.8, minZ: -10.2, maxZ: -3.15 },
        // Mobil servis low-poly di sisi kiri halaman kerja
        { minX: -7.5, maxX: -3.5, minZ: 0.5, maxZ: 4.3 },
        // Motor servis low-poly di sisi kanan halaman kerja
        { minX: 4.6, maxX: 7.0, minZ: 1.1, maxZ: 3.8 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      {
        id: 'bengkel-belakang-workshop',
        position: [0, 0.05, -12.2],
        areaLabel: 'jalur belakang bangunan Bengkel dekat pagar utara',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-samping-kiri',
        position: [-12.8, 0.05, -5.8],
        areaLabel: 'sisi kiri bangunan Bengkel dekat tumpukan ban',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-samping-kanan',
        position: [12.8, 0.05, -5.8],
        areaLabel: 'sisi kanan bangunan Bengkel dekat pagar baja',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-dekat-rambu-kiri',
        position: [-11.6, 0.05, 8.8],
        areaLabel: 'sudut kiri depan halaman dekat tiang rambu lalu lintas',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-dekat-rambu-kanan',
        position: [11.6, 0.05, 8.8],
        areaLabel: 'sudut kanan depan halaman dekat rambu petunjuk',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-luar-pagar-kiri',
        position: [-17.9, 0.05, -2.5],
        areaLabel: 'jalur setapak luar pagar sisi kiri Bengkel & Garasi',
        mountStyle: 'ground',
      },
      {
        id: 'bengkel-luar-pagar-belakang',
        position: [-2.8, 0.05, -17.0],
        areaLabel: 'jalur keliling luar pagar belakang Bengkel & Garasi',
        mountStyle: 'ground',
      },
    ]),
  }),
});

export const FACILITY_LIST = Object.freeze(Object.values(FACILITY_CONFIGS));

const TERRITORY_TO_FACILITY = Object.freeze({
  sekolah: 'bali-sekolah',
  pasar: 'bali-pasar',
});

export function isValidFacilityId(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(FACILITY_CONFIGS, clean);
}

export function getFacilityConfig(facilityId) {
  const clean = String(facilityId || '').trim().toLowerCase();
  return FACILITY_CONFIGS[clean] || null;
}

export function resolveFacilityIdByTerritory(territoryId) {
  const clean = String(territoryId || '').trim().toLowerCase();
  return TERRITORY_TO_FACILITY[clean] || '';
}

/* ============================================================================
 * Utilitas Tekstur, Label, & Properti Low-Poly Bersama
 * ============================================================================ */

function createFacilitySkyDomeTexture(topHex, midHex, horizonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.46, midHex);
  grad.addColorStop(0.58, horizonHex);
  grad.addColorStop(1.0, horizonHex);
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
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

function createFloatingPillSprite(text, accentColor = '#38bdf8', scaleX = 3.4, scaleY = 0.68) {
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

function registerFacilityInteractive(group, meta) {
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

function createLowPolyTree(x, z, scale = 1, crownHex = 0x2f855a, topHex = 0x38a169) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 2.2 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x7c4a2d })
  );
  trunk.position.y = 1.1 * scale;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(1.35 * scale, 1.95 * scale, 7),
    new THREE.MeshLambertMaterial({ color: crownHex })
  );
  crown.position.y = 2.6 * scale;
  tree.add(crown);

  const top = new THREE.Mesh(
    new THREE.ConeGeometry(0.92 * scale, 1.45 * scale, 7),
    new THREE.MeshLambertMaterial({ color: topHex })
  );
  top.position.y = 3.55 * scale;
  tree.add(top);

  return tree;
}

function createBambooClump(x, z, scale = 1) {
  const clump = new THREE.Group();
  clump.position.set(x, 0, z);
  const stalkMat = new THREE.MeshLambertMaterial({ color: 0x65a30d });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x4d7c0f });
  const offsets = [
    [0, 0, 4.4],
    [-0.35, 0.22, 3.8],
    [0.34, -0.18, 4.1],
    [0.16, 0.36, 3.3],
    [-0.28, -0.32, 3.6],
  ];
  offsets.forEach(([ox, oz, h]) => {
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065 * scale, 0.08 * scale, h * scale, 6),
      stalkMat
    );
    stalk.position.set(ox * scale, (h * scale) / 2, oz * scale);
    clump.add(stalk);

    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.55 * scale, 1.0 * scale, 6), leafMat);
    tuft.position.set(ox * scale, h * scale, oz * scale);
    clump.add(tuft);
  });
  return clump;
}

function createLowPolyCloud(scale = 1) {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  [
    [0, 0, 0, 2.1],
    [-1.8, -0.3, 0.2, 1.55],
    [1.9, -0.25, -0.2, 1.65],
    [0.35, 0.72, -0.2, 1.4],
  ].forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(px, py, pz);
    puff.scale.set(1.25, 0.72, 1.0);
    cloud.add(puff);
  });
  cloud.scale.setScalar(scale);
  return cloud;
}

/**
 * Membangun pagar keliling 360° dengan bukaan gerbang di sisi depan (`z = maxZ`).
 */
function buildPerimeterFence({
  minX,
  maxX,
  minZ,
  maxZ,
  gateHalfWidth = 2.6,
  height = 1.55,
  baseHex = 0xe2e8f0,
  railHex = 0x3b82f6,
  pillarHex = 0xcbd5e1,
  style = 'iron', // 'iron' | 'low-wall' | 'bamboo' | 'industrial'
}) {
  const fenceGroup = new THREE.Group();
  const baseMat = new THREE.MeshLambertMaterial({ color: baseHex });
  const railMat = new THREE.MeshLambertMaterial({ color: railHex });
  const pillarMat = new THREE.MeshLambertMaterial({ color: pillarHex });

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

    if (style === 'bamboo') {
      // Pagar bambu/kayu rendah hangat
      const railYs = [0.32, 0.78, 1.12];
      railYs.forEach((ry) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), railMat);
        rail.position.y = ry;
        seg.add(rail);
      });
      const postCount = Math.max(2, Math.round(len / 2.2));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.25, 6), pillarMat);
        post.position.set(0, 0.625, pz);
        seg.add(post);
      }
    } else if (style === 'low-wall') {
      // Pagar plaza rendah rapi dengan bingkai atas hangat
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, len), baseMat);
      wall.position.y = 0.44;
      seg.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, len + 0.04), railMat);
      cap.position.y = 0.94;
      seg.add(cap);
      const postCount = Math.max(2, Math.round(len / 3.8));
      for (let i = 0; i <= postCount; i += 1) {
        const pz = -len / 2 + (i / postCount) * len;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.22, 0.38), pillarMat);
        pillar.position.set(0, 0.61, pz);
        seg.add(pillar);
      }
    } else {
      // 'iron' (sekolah) atau 'industrial' (bengkel)
      const lowWallH = style === 'industrial' ? 0.55 : 0.68;
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, lowWallH, len), baseMat);
      lowWall.position.y = lowWallH / 2;
      seg.add(lowWall);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, len), railMat);
      topBar.position.y = height;
      seg.add(topBar);

      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, len), railMat);
      midBar.position.y = lowWallH + (height - lowWallH) * 0.52;
      seg.add(midBar);

      const barCount = Math.max(3, Math.round(len / 0.9));
      const barH = height - lowWallH;
      for (let i = 1; i < barCount; i += 1) {
        const pz = -len / 2 + (i / barCount) * len;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, barH, 0.055), railMat);
        bar.position.set(0, lowWallH + barH / 2, pz);
        seg.add(bar);
      }

      const pillarCount = Math.max(2, Math.round(len / 4.2));
      for (let i = 0; i <= pillarCount; i += 1) {
        const pz = -len / 2 + (i / pillarCount) * len;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.36, height + 0.16, 0.36), pillarMat);
        pillar.position.set(0, (height + 0.16) / 2, pz);
        seg.add(pillar);
      }
    }

    fenceGroup.add(seg);
  }

  // Sisi belakang, kiri, kanan, & depan kiri/kanan (sisakan bukaan gerbang di depan)
  addSegment(minX, minZ, maxX, minZ);
  addSegment(minX, minZ, minX, maxZ);
  addSegment(maxX, minZ, maxX, maxZ);
  addSegment(minX, maxZ, -gateHalfWidth, maxZ);
  addSegment(gateHalfWidth, maxZ, maxX, maxZ);

  return fenceGroup;
}

/**
 * Gerbang Keluar interaktif (menuju Peta 3D pulau asal) + papan nama fasilitas di atas gerbang.
 */
function buildExitGateProp({
  z = 13.0,
  title,
  subtitle,
  pillLabel,
  targetIslandId,
  pillarHex = 0x334155,
  accentHex = '#38bdf8',
  accentInt = 0x38bdf8,
  archHex = 0x1e293b,
  disposables,
  floatingSprites,
}) {
  const group = new THREE.Group();
  group.position.set(0, 0, z);

  const pillarMat = new THREE.MeshStandardMaterial({ color: pillarHex, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentInt,
    roughness: 0.45,
    emissive: accentInt,
    emissiveIntensity: 0.16,
  });

  [-2.65, 2.65].forEach((px) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.76), pillarMat.clone());
    base.position.set(px, 0.21, 0);
    group.add(base);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.65, 0.56), pillarMat.clone());
    col.position.set(px, 2.02, 0);
    group.add(col);

    const lamp = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: accentInt,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );
    lamp.position.set(px, 4.05, 0);
    group.add(lamp);
  });

  // Balok gerbang atas
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(6.1, 0.42, 0.72),
    new THREE.MeshStandardMaterial({ color: archHex, roughness: 0.65 })
  );
  beam.position.set(0, 3.88, 0);
  group.add(beam);

  const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.12, 0.78), trimMat);
  accentStrip.position.set(0, 4.14, 0);
  group.add(accentStrip);

  // Papan nama gerbang 2 sisi (terlihat dari dalam & luar)
  const signTex = createSignBoardTexture({
    title,
    subtitle,
    bgHex: '#0f172a',
    borderHex: accentHex,
    width: 768,
    height: 192,
  });
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.42,
    emissive: accentInt,
    emissiveIntensity: 0.1,
  });

  const signBackFace = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.22), signMat);
  signBackFace.position.set(0, 4.82, -0.14);
  signBackFace.rotation.y = Math.PI;
  group.add(signBackFace);

  const signFrontFace = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.22), signMat.clone());
  signFrontFace.position.set(0, 4.82, 0.14);
  group.add(signFrontFace);

  const signBacking = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 1.38, 0.22),
    new THREE.MeshStandardMaterial({ color: archHex, roughness: 0.7 })
  );
  signBacking.position.set(0, 4.82, 0);
  group.add(signBacking);

  // Portal energi bagian atas bukaan gerbang (mudah diklik/tap untuk keluar ke Pulau,
  // sekaligus menyisakan lantai bawah terbuka agar Tap-to-Go keluar ke jalur luar pagar 360° tetap lancar)
  const portalMat = new THREE.MeshStandardMaterial({
    color: accentInt,
    emissive: accentInt,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.2,
  });
  const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.0), portalMat);
  portalPlane.position.set(0, 2.65, 0);
  group.add(portalPlane);

  const pill = createFloatingPillSprite(pillLabel, accentHex, 3.9, 0.76);
  pill.position.set(0, 3.05, -0.35);
  pill.userData = { baseY: 3.05, phase: 0.6 };
  group.add(pill);
  floatingSprites.push(pill);
  disposables.push(pill.material.map);

  return registerFacilityInteractive(group, {
    id: `facility-exit-${targetIslandId}`,
    type: 'facility-exit',
    targetIslandId,
    label: pillLabel,
    highlightColor: accentInt,
  });
}

/**
 * Membangun jalur setapak keliling luar pagar 360° (Limitless Feel — Fase v1.9b)
 * agar pengunjung dapat keluar lewat bukaan gerbang depan lalu mengitari seluruh sisi luar
 * pagar fasilitas dalam Mode Jalan biasa.
 */
function buildOuterPerimeterWalkway({
  minX,
  maxX,
  minZ,
  maxZ,
  pathHex = 0xcbd5e1,
  walkableObjects,
}) {
  const pathGroup = new THREE.Group();
  pathGroup.name = 'facility-outer-perimeter-walkway';

  const offset = 2.35;
  const pathW = 2.45;
  const mat = new THREE.MeshLambertMaterial({ color: pathHex });

  const leftX = minX - offset;
  const rightX = maxX + offset;
  const backZ = minZ - offset;
  const frontZ = maxZ + offset;
  const totalW = rightX - leftX + pathW;
  const totalD = frontZ - backZ + pathW;

  const segments = [
    // Jalur luar sisi depan (menyambung kiri-kanan ke jalan keluar gerbang)
    [0, frontZ, totalW, pathW],
    // Jalur luar sisi belakang
    [0, backZ, totalW, pathW],
    // Jalur luar sisi kiri
    [leftX, (frontZ + backZ) / 2, pathW, totalD],
    // Jalur luar sisi kanan
    [rightX, (frontZ + backZ) / 2, pathW, totalD],
    // Penyambung mulus gerbang depan ke jalur luar depan
    [0, maxZ + offset / 2, 4.6, offset + 0.8],
  ];

  segments.forEach(([px, pz, pw, pd]) => {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.05, pd), mat);
    seg.position.set(px, -0.015, pz);
    seg.userData.walkable = true;
    pathGroup.add(seg);
    walkableObjects.push(seg);
  });

  return pathGroup;
}

/**
 * Portal Pintas / Landasan Transit tematik yang ditempatkan di sisi samping/belakang fasilitas
 * (anti-menumpuk di depan pintu masuk) menuju Peta Nusantara atau Spot Persinggahan relevan.
 */
function buildFacilityTransitPortal({
  id,
  x,
  z,
  rotationY = 0,
  title,
  subtitle,
  pillLabel,
  transitTarget = 'nusantara', // 'nusantara' | 'spot-dermaga' | 'spot-airship'
  accentHex = '#38bdf8',
  accentInt = 0x38bdf8,
  disposables,
  floatingSprites,
}) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentInt,
    emissive: accentInt,
    emissiveIntensity: 0.78,
    roughness: 0.22,
  });

  // Landasan pad oktagonal
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.2, 8), padMat);
  pad.position.y = 0.1;
  group.add(pad);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.075, 8, 24), glowMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.22;
  group.add(ring);

  // Dua tiang lengkung samping & balok atas
  [-1.25, 1.25].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.85, 0.24), pillarMat.clone());
    col.position.set(px, 1.52, 0);
    group.add(col);
  });
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.26, 0.34), pillarMat.clone());
  archTop.position.set(0, 2.98, 0);
  group.add(archTop);

  // Tirai cahaya tipis untuk hitbox sentuh HP/desktop yang nyaman
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 2.55),
    new THREE.MeshStandardMaterial({
      color: accentInt,
      emissive: accentInt,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.2,
    })
  );
  curtain.position.set(0, 1.52, 0);
  group.add(curtain);

  // Papan informasi 2 sisi memakai `drawFittedSignText`
  const signTex = createSignBoardTexture({
    title,
    subtitle,
    bgHex: '#0f172a',
    borderHex: accentHex,
    width: 640,
    height: 192,
  });
  disposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.38,
    emissive: accentInt,
    emissiveIntensity: 0.14,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 0.8), signMat);
  signFront.position.set(0, 3.55, 0.08);
  group.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 0.8), signMat.clone());
  signBack.position.set(0, 3.55, -0.08);
  signBack.rotation.y = Math.PI;
  group.add(signBack);

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat.clone());
  beacon.position.set(0, 4.35, 0);
  group.add(beacon);

  const pill = createFloatingPillSprite(pillLabel, accentHex, 3.8, 0.74);
  pill.position.set(0, 5.15, 0);
  pill.userData = { baseY: 5.15, phase: 1.7 };
  group.add(pill);
  floatingSprites.push(pill);
  disposables.push(pill.material.map);

  const registered = registerFacilityInteractive(group, {
    id,
    type: 'facility-transit',
    transitTarget,
    label: pillLabel,
    highlightColor: accentInt,
  });
  registered.userData.beaconMesh = beacon;
  return registered;
}

/**
 * Membangun pemandangan lapisan menengah (midground) 360° di luar pagar keliling +
 * jalan keluar melengkung halus yang menghilang di balik lereng bukit & rimbunan pohon
 * (tidak pernah tampak terpotong kotak di atas rumput kosong).
 */
function buildFacilityMidgroundAndRoad({
  gateZ = 13.2,
  style = 'kota', // 'kota' | 'sawah'
  roadHex = 0x94a3b8,
  curbHex = 0xdbe3ec,
  hillHexA = 0x3f7d4c,
  hillHexB = 0x4b8a57,
}) {
  const scenery = new THREE.Group();
  scenery.name = `facility-midground-${style}`;

  // 1. Jalan keluar melengkung halus dari depan gerbang menuju celah bukit di kejauhan (+Z)
  const roadPoints = [
    [0, gateZ - 0.5],
    [0, 17.5],
    [0.4, 22.5],
    [1.6, 27.5],
    [3.8, 32.5],
    [6.8, 37.5],
    [10.2, 42.5],
    [13.8, 47.5],
    [17.4, 52.8],
    [20.6, 58.2],
    [23.2, 64.0],
  ];

  const roadMat = new THREE.MeshLambertMaterial({ color: roadHex });
  const curbMat = new THREE.MeshLambertMaterial({ color: curbHex });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  for (let i = 0; i < roadPoints.length - 1; i += 1) {
    const [x1, z1] = roadPoints[i];
    const [x2, z2] = roadPoints[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz) + 0.65;
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;
    const angle = Math.atan2(dx, dz);

    const segGroup = new THREE.Group();
    segGroup.position.set(midX, 0, midZ);
    segGroup.rotation.y = angle;

    // Bahu jalan / trotoar halus
    const curb = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, segLen), curbMat);
    curb.position.y = -0.025;
    segGroup.add(curb);

    // Badan jalan
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.06, segLen), roadMat);
    deck.position.y = -0.01;
    segGroup.add(deck);

    // Marka garis tengah tipis (khusus gaya jalan kota/aspal)
    if (style === 'kota' && i >= 1 && i <= 8) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, segLen * 0.48), dashMat);
      dash.position.y = 0.026;
      segGroup.add(dash);
    }

    scenery.add(segGroup);
  }

  // Pepohonan tepi jalan melengkung agar jalan menyatu alami dengan alam sekitar
  const roadsideTrees = [
    [-4.6, 18.8, 1.15],
    [5.4, 18.4, 1.05],
    [-4.2, 26.8, 1.25],
    [6.8, 28.5, 1.15],
    [0.2, 36.2, 1.35],
    [11.6, 36.8, 1.28],
    [5.8, 45.2, 1.45],
    [18.8, 45.6, 1.4],
    [11.4, 53.5, 1.65],
    [24.4, 52.8, 1.6],
    [15.8, 59.5, 1.75],
    [27.8, 58.6, 1.7],
  ];
  roadsideTrees.forEach(([tx, tz, sc]) => {
    scenery.add(createLowPolyTree(tx, tz, sc, 0x2f855a, 0x48bb78));
  });

  // 2. Dua Lereng Bukit Besar + Bukit Penutup di Ujung Jalan (jalan menghilang alami di balik bukit)
  const hillMatA = new THREE.MeshLambertMaterial({ color: hillHexA });
  const hillMatB = new THREE.MeshLambertMaterial({ color: hillHexB });
  const hillMatFar = new THREE.MeshLambertMaterial({
    color: style === 'sawah' ? 0x3b7a47 : 0x477d5c,
  });

  const roadEndHills = [
    [6.5, 62.5, 16.5, 11.5, hillMatA],
    [34.5, 57.0, 17.5, 12.2, hillMatB],
    [22.5, 74.5, 24.0, 16.8, hillMatFar],
  ];
  roadEndHills.forEach(([hx, hz, rad, height, mat]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 8), mat);
    hill.position.set(hx, height * 0.45 - 0.15, hz);
    hill.scale.set(1.35, 1.0, 1.05);
    scenery.add(hill);
  });

  // Rimbunan pohon di kaki bukit penutup jalan agar ujung jalan tertutup penuh secara alami
  [
    [17.8, 63.5, 1.85],
    [22.4, 64.2, 1.9],
    [26.2, 62.8, 1.75],
    [13.4, 60.5, 1.7],
  ].forEach(([tx, tz, sc]) => {
    scenery.add(createLowPolyTree(tx, tz, sc, 0x166534, 0x22c55e));
  });

  // 3. Lingkaran Bukit Lapisan Menengah (Midground) 360° di luar pagar keliling
  const surroundHills = [
    [-54, -52, 22, 14.5, hillMatA],
    [-18, -64, 25, 16.0, hillMatB],
    [22, -62, 23, 14.2, hillMatA],
    [58, -48, 21, 13.5, hillMatB],
    [-66, -12, 20, 12.0, hillMatB],
    [66, -10, 21, 12.6, hillMatA],
    [-62, 32, 21, 12.2, hillMatA],
    [-34, 58, 22, 13.4, hillMatB],
    [60, 28, 20, 11.8, hillMatB],
  ];
  surroundHills.forEach(([hx, hz, rad, height, mat]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, height, 7), mat);
    hill.position.set(hx, height * 0.45 - 0.15, hz);
    hill.scale.set(1.4, 1.0, 1.05);
    scenery.add(hill);
  });

  // 4. Rumpun pepohonan & semak di sekeliling luar pagar (kedalaman 360°)
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x388e3c });
  const outerTrees = [
    [-22, -19, 1.35],
    [-8, -22, 1.25],
    [9, -22, 1.3],
    [23, -19, 1.38],
    [-23, -4, 1.28],
    [-24, 9, 1.22],
    [23, -4, 1.32],
    [24, 9, 1.2],
    [-19, 20, 1.25],
    [19, 20, 1.25],
    [-34, -28, 1.55],
    [35, -26, 1.5],
    [-36, 16, 1.45],
    [36, 14, 1.48],
  ];
  outerTrees.forEach(([tx, tz, sc], idx) => {
    scenery.add(
      createLowPolyTree(
        tx,
        tz,
        sc,
        idx % 2 === 0 ? 0x2f855a : 0x15803d,
        idx % 2 === 0 ? 0x48bb78 : 0x22c55e
      )
    );
    if (idx % 2 === 0) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 * sc, 0), bushMat);
      bush.position.set(tx + 1.5, 0.45 * sc, tz + 1.1);
      bush.scale.set(1.25, 0.7, 1.1);
      scenery.add(bush);
    }
  });

  // 5. Detail kontekstual midground per tema (Sawah vs Kota)
  if (style === 'sawah') {
    // Petak terasering sawah hijau berlapis + pematang di luar pagar kiri, kanan, & belakang
    const paddyColors = [0x84cc16, 0x65a30d, 0xa3e635, 0x4d7c0f];
    const bundMat = new THREE.MeshLambertMaterial({ color: 0xa16207 });
    const paddyZones = [
      [-32, -26, 22, 16],
      [0, -30, 32, 16],
      [32, -26, 22, 16],
      [-34, 0, 22, 24],
      [34, 0, 22, 24],
      [-30, 28, 22, 16],
      [34, 24, 20, 16],
    ];
    paddyZones.forEach(([px, pz, pw, pd], idx) => {
      const patch = new THREE.Mesh(
        new THREE.BoxGeometry(pw, 0.14, pd),
        new THREE.MeshLambertMaterial({ color: paddyColors[idx % paddyColors.length] })
      );
      patch.position.set(px, 0.02, pz);
      scenery.add(patch);

      // Pematang tipis membelah petak sawah
      const bund = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.3, 0.18, 0.36), bundMat);
      bund.position.set(px, 0.06, pz);
      scenery.add(bund);
    });

    // Rumpun bambu tambahan di tepi pematang
    [
      [-21, -18, 1.2],
      [21, -18, 1.2],
      [-22, 14, 1.15],
      [22, 14, 1.15],
    ].forEach(([bx, bz, sc]) => scenery.add(createBambooClump(bx, bz, sc)));
  } else {
    // Siluet bangunan perkotaan/kecamatan rendah di kejauhan midground (sisi kiri, kanan, belakang)
    const bldgPalette = [0xe2e8f0, 0xfef3c7, 0xcbd5e1, 0xdbeafe];
    const roofPalette = [0xc2410c, 0x475569, 0x1d4ed8, 0xb45309];
    const midBuildings = [
      [-32, -28, 8.5, 4.6, 6.0],
      [-16, -34, 9.2, 5.2, 6.4],
      [18, -33, 8.8, 4.8, 6.2],
      [34, -26, 7.6, 4.4, 5.8],
      [-34, -6, 7.2, 4.2, 8.2],
      [35, -5, 7.8, 4.5, 7.6],
      [-33, 22, 8.0, 4.0, 6.4],
      [34, 22, 8.2, 4.2, 6.2],
    ];
    midBuildings.forEach(([bx, bz, bw, bh, bd], idx) => {
      const bBody = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        new THREE.MeshLambertMaterial({ color: bldgPalette[idx % bldgPalette.length] })
      );
      bBody.position.set(bx, bh / 2, bz);
      scenery.add(bBody);

      const bRoof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(bw, bd) * 0.72, 2.3, 4),
        new THREE.MeshLambertMaterial({ color: roofPalette[idx % roofPalette.length] })
      );
      bRoof.rotation.y = Math.PI / 4;
      bRoof.position.set(bx, bh + 1.15, bz);
      scenery.add(bRoof);
    });
  }

  return scenery;
}

/**
 * Membangun 4 Portal Navigasi Ikonik Bersama untuk seluruh 4 Fasilitas Publik:
 * 1. `bulan-portal`  — Portal Bulan di langit kiri atas
 * 2. `planet-portal` — Portal Planet bercincin di langit kanan atas
 * 3. `balon-portal`  — Portal Balon Angkasa melayang di langit kejauhan
 * 4. `jalan-portal`  — Portal / Papan Penunjuk Ujung Jalan di depan jalan keluar menuju bukit
 */
function buildFacilityNavigationPortals(interactiveObjects) {
  const container = new THREE.Group();
  container.name = 'facility-navigation-portals';
  const disposables = [];

  // 1. Portal Bulan (`bulan-portal` — sejajar kedalaman langit jauh di belakang lingkar bukit r ~65m)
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

  const bulanHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(3.85, 10, 8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  bulanGroup.add(bulanHitbox);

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

  const bulanLabel = createFloatingPillSprite('🌙 Portal Bulan', '#fde68a', 9.6, 2.0);
  bulanLabel.position.set(0, -4.9, 0);
  bulanGroup.add(bulanLabel);
  disposables.push(bulanLabel.material.map);

  const bulanPortal = registerFacilityInteractive(bulanGroup, {
    id: 'bulan-portal',
    type: 'langit',
    label: '🌙 Portal Bulan (Jelajah & Juara Siklus)',
    highlightColor: 0xfbbf24,
  });
  container.add(bulanPortal);
  interactiveObjects.push(bulanPortal);

  // 2. Portal Planet Bercincin (`planet-portal` — sejajar kedalaman langit jauh di belakang lingkar bukit)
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
    new THREE.IcosahedronGeometry(2.45, 2),
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.52,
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
      emissiveIntensity: 0.42,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      roughness: 0.35,
      fog: false,
    })
  );
  planetRing.rotation.x = 1.24;
  planetRing.rotation.y = -0.25;
  planetPivot.add(planetRing);
  planetGroup.add(planetPivot);

  const planetLabel = createFloatingPillSprite('🪐 Portal Planet', '#c4b5fd', 9.6, 2.0);
  planetLabel.position.set(0, -4.9, 0);
  planetGroup.add(planetLabel);
  disposables.push(planetLabel.material.map);

  const planetPortal = registerFacilityInteractive(planetGroup, {
    id: 'planet-portal',
    type: 'langit',
    label: '🪐 Portal Planet (Jelajah & Rumah Acak)',
    highlightColor: 0xa855f7,
  });
  container.add(planetPortal);
  interactiveObjects.push(planetPortal);

  // 3. Portal Balon Angkasa (`balon-portal`) melayang di sisi langit kiri kejauhan
  const balonGroup = new THREE.Group();
  balonGroup.position.set(-27, 13.8, -11);

  const balonVisual = new THREE.Group();
  const balonBody = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.24,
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
      emissiveIntensity: 0.36,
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

  const balonLabel = createFloatingPillSprite('🎈 Balon Angkasa', '#38bdf8', 8.4, 1.8);
  balonLabel.position.set(0, 4.45, 0);
  balonGroup.add(balonLabel);
  disposables.push(balonLabel.material.map);

  const balonPortal = registerFacilityInteractive(balonGroup, {
    id: 'balon-portal',
    type: 'horizon',
    label: '🎈 Portal Balon Angkasa (Spot Udara & Jelajah)',
    highlightColor: 0x38bdf8,
  });
  container.add(balonPortal);
  interactiveObjects.push(balonPortal);

  // 4. Portal / Gapura Ujung Jalan (`jalan-portal`) tepat di tengah & melintang di atas badan jalan
  // sebelum jalan melengkung menghilang di balik bukit (berlaku seragam untuk keempat fasilitas publik)
  const jalanGroup = new THREE.Group();
  const roadTangentAngle = Math.atan2(6.8 - 1.6, 37.5 - 27.5);
  jalanGroup.position.set(3.8, 0, 32.5);
  jalanGroup.rotation.y = roadTangentAngle + Math.PI;

  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, fog: false });
  const pillarBaseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, fog: false });
  const archAccentMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    fog: false,
  });

  // Dua pilar kokoh mengapit bahu jalan kiri & kanan (lebar jalan 4.5m + bahu 5.6m)
  [-2.95, 2.95].forEach((px) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.42, 0.82), pillarBaseMat.clone());
    plinth.position.set(px, 0.21, 0);
    jalanGroup.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 4.1, 0.54), postMat.clone());
    pillar.position.set(px, 2.25, 0);
    jalanGroup.add(pillar);

    const sideLamp = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({
        color: 0xa7f3d0,
        emissive: 0x10b981,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        fog: false,
      })
    );
    sideLamp.position.set(px, 4.62, 0);
    jalanGroup.add(sideLamp);
  });

  // Balok gapura melintang di atas badan jalan + strip cahaya emerald
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.44, 0.68), postMat.clone());
  topBeam.position.set(0, 4.26, 0);
  jalanGroup.add(topBeam);

  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.14, 0.74), archAccentMat);
  glowStrip.position.set(0, 4.54, 0);
  jalanGroup.add(glowStrip);

  // Tirai energi portal transparan tepat melintang di atas badan jalan (hitbox besar ramah HP & desktop)
  const portalCurtainMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.2,
    depthWrite: false,
    fog: false,
  });
  const portalCurtain = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 3.85), portalCurtainMat);
  portalCurtain.position.set(0, 2.02, 0);
  jalanGroup.add(portalCurtain);

  // Papan nama gapura 2 sisi memakai `drawFittedSignText`
  const jalanSignTex = createSignBoardTexture({
    title: '🛣️ PORTAL UJUNG JALAN',
    subtitle: 'Jelajah Publik • Juara Siklus • Rumah Acak',
    bgHex: '#064e3b',
    borderHex: '#34d399',
    width: 768,
    height: 192,
  });
  disposables.push(jalanSignTex);
  const jalanSignMat = new THREE.MeshStandardMaterial({
    map: jalanSignTex,
    roughness: 0.38,
    emissive: 0x10b981,
    emissiveIntensity: 0.16,
    fog: false,
  });
  const jalanSignBacking = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.38, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, fog: false })
  );
  jalanSignBacking.position.set(0, 5.26, 0);
  jalanGroup.add(jalanSignBacking);

  const jalanSignFront = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.22), jalanSignMat);
  jalanSignFront.position.set(0, 5.26, 0.14);
  jalanGroup.add(jalanSignFront);
  const jalanSignBack = new THREE.Mesh(new THREE.PlaneGeometry(4.95, 1.22), jalanSignMat.clone());
  jalanSignBack.position.set(0, 5.26, -0.14);
  jalanSignBack.rotation.y = Math.PI;
  jalanGroup.add(jalanSignBack);

  const jalanBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.92,
      roughness: 0.2,
      fog: false,
    })
  );
  jalanBeacon.position.set(0, 6.45, 0);
  jalanGroup.add(jalanBeacon);

  const jalanLabel = createFloatingPillSprite('🛣️ Portal Ujung Jalan', '#34d399', 7.4, 1.55);
  jalanLabel.position.set(0, 7.65, 0);
  jalanGroup.add(jalanLabel);
  disposables.push(jalanLabel.material.map);

  const jalanPortal = registerFacilityInteractive(jalanGroup, {
    id: 'jalan-portal',
    type: 'horizon',
    label: '🛣️ Portal Ujung Jalan (Jelajah & Peta)',
    highlightColor: 0x34d399,
  });
  container.add(jalanPortal);
  interactiveObjects.push(jalanPortal);

  return {
    container,
    update(elapsedTime) {
      moonSphere.rotation.y = elapsedTime * 0.14;
      planetPivot.rotation.y = elapsedTime * 0.22;
      balonVisual.position.y = Math.sin(elapsedTime * 1.15) * 0.65;
      balonVisual.rotation.y = Math.sin(elapsedTime * 0.55) * 0.12;
      jalanBeacon.rotation.y = elapsedTime * 1.6;
      jalanBeacon.position.y = 6.45 + Math.sin(elapsedTime * 2.4) * 0.12;
      portalCurtainMat.opacity = 0.19 + Math.sin(elapsedTime * 2.0) * 0.04;
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 1. GEDUNG SEKOLAH NUSANTARA (`bali-sekolah`)
 * ============================================================================ */
function buildSchoolFacility(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'facility-scene-bali-sekolah';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Daratan rumput luas hingga horizon (walkable untuk eksplorasi luar pagar 360°)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(138, 36),
    new THREE.MeshLambertMaterial({ color: 0x5c9b52 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.userData.walkable = true;
  group.add(outerGround);
  walkableObjects.push(outerGround);

  // Jalur setapak keliling luar pagar 360° (Limitless Feel)
  group.add(
    buildOuterPerimeterWalkway({
      minX: -16.2,
      maxX: 16.2,
      minZ: -14.2,
      maxZ: 13.0,
      pathHex: 0xdbe3ec,
      walkableObjects,
    })
  );

  // Kompleks halaman dalam pagar (walkable)
  const yardLawn = new THREE.Mesh(
    new THREE.BoxGeometry(32.0, 0.1, 27.6),
    new THREE.MeshLambertMaterial({ color: 0x65a34e })
  );
  yardLawn.position.set(0, -0.05, -0.6);
  yardLawn.userData.walkable = true;
  group.add(yardLawn);
  walkableObjects.push(yardLawn);

  // Lapangan upacara berpaving rapi
  const ceremonyCourt = new THREE.Mesh(
    new THREE.BoxGeometry(21.0, 0.08, 12.2),
    new THREE.MeshLambertMaterial({ color: 0xdbe3ec })
  );
  ceremonyCourt.position.set(0, 0.01, 5.2);
  ceremonyCourt.userData.walkable = true;
  group.add(ceremonyCourt);
  walkableObjects.push(ceremonyCourt);

  // Garis tepi lapangan upacara
  const courtBorder = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.02, 10.8),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  courtBorder.position.set(0, 0.052, 5.2);
  group.add(courtBorder);

  // Jalur jalan masuk dari gerbang ke koridor tengah
  const entryPath = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.06, 15.2),
    new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  );
  entryPath.position.set(0, 0.03, 5.8);
  entryPath.userData.walkable = true;
  group.add(entryPath);
  walkableObjects.push(entryPath);

  // Jalur keliling di belakang & samping gedung sekolah (mendukung jalan 360°)
  const perimeterPathMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  [
    [0, -11.4, 29.0, 2.6],
    [-13.4, -5.6, 2.6, 14.2],
    [13.4, -5.6, 2.6, 14.2],
  ].forEach(([px, pz, pw, pd]) => {
    const path = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.06, pd), perimeterPathMat);
    path.position.set(px, 0.02, pz);
    path.userData.walkable = true;
    group.add(path);
    walkableObjects.push(path);
  });

  // Pagar Sekolah Keliling 360°
  group.add(
    buildPerimeterFence({
      minX: -16.2,
      maxX: 16.2,
      minZ: -14.2,
      maxZ: 13.0,
      gateHalfWidth: 2.7,
      height: 1.65,
      baseHex: 0xf1f5f9,
      railHex: 0x2563eb,
      pillarHex: 0xe2e8f0,
      style: 'iron',
    })
  );

  // Pepohonan sudut halaman sekolah
  [
    [-13.2, 10.2, 1.18],
    [13.2, 10.2, 1.22],
    [-13.8, -11.8, 1.15],
    [13.8, -11.8, 1.2],
    [-13.5, 2.8, 0.95],
    [13.5, 2.8, 1.0],
  ].forEach(([tx, tz, sc]) => group.add(createLowPolyTree(tx, tz, sc)));

  // Awan ringan di langit
  [
    [-28, 22, -40, 2.0],
    [24, 25, -45, 2.2],
    [0, 27, -58, 2.4],
  ].forEach(([cx, cy, cz, sc]) => {
    const c = createLowPolyCloud(sc);
    c.position.set(cx, cy, cz);
    group.add(c);
  });

  // --- TIANG BENDERA MERAH PUTIH DI HALAMAN UPACARA (sisi kiri-tengah agar pandangan koridor lega) ---
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-5.2, 0, 5.2);

  const plinth1 = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.24, 1.9),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  plinth1.position.y = 0.12;
  flagGroup.add(plinth1);

  const plinth2 = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.26, 1.18),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  plinth2.position.y = 0.37;
  flagGroup.add(plinth2);

  const flagPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.085, 7.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.45, roughness: 0.3 })
  );
  flagPole.position.y = 4.05;
  flagGroup.add(flagPole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.35 })
  );
  finial.position.y = 7.72;
  flagGroup.add(finial);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0, 6.85, 0);

  const flagRed = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.52, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  flagRed.position.set(0.9, 0.26, 0);
  flagPivot.add(flagRed);

  const flagWhite = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.52, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
  );
  flagWhite.position.set(0.9, -0.26, 0);
  flagPivot.add(flagWhite);

  flagGroup.add(flagPivot);
  group.add(flagGroup);

  // --- GEDUNG SEKOLAH MEMANJANG 1 LANTAI BERGAYA NUSANTARA ---
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const plinthMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0xc2410c });
  const roofRidgeMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const pillarWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.16,
    roughness: 0.25,
  });

  // Lantai koridor teras memanjang (walkable)
  const corridorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(23.6, 0.18, 3.0),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  corridorFloor.position.set(0, 0.09, -2.2);
  corridorFloor.userData.walkable = true;
  group.add(corridorFloor);
  walkableObjects.push(corridorFloor);

  // Badan utama gedung sekolah 1 lantai memanjang
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(22.4, 4.1, 5.8), wallMat);
  mainBody.position.set(0, 2.05, -6.5);
  group.add(mainBody);

  // Plint bawah gedung (bebas z-fighting, sedikit lebih lebar)
  const baseBand = new THREE.Mesh(new THREE.BoxGeometry(22.52, 0.56, 5.92), plinthMat);
  baseBand.position.set(0, 0.28, -6.5);
  group.add(baseBand);

  // Lis kayu atas fasad
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(22.7, 0.2, 6.1), woodMat);
  topTrim.position.set(0, 4.15, -6.5);
  group.add(topTrim);

  // 7 Pilar Koridor Teras Berpilar di muka gedung
  const corridorPillarsX = [-10.8, -7.2, -3.6, 0, 3.6, 7.2, 10.8];
  corridorPillarsX.forEach((px) => {
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), plinthMat);
    pBase.position.set(px, 0.36, -0.95);
    group.add(pBase);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.2, 0.28), pillarWhiteMat);
    col.position.set(px, 2.05, -0.95);
    group.add(col);
  });

  // Balok lisplang teras
  const corridorBeam = new THREE.Mesh(new THREE.BoxGeometry(22.9, 0.32, 0.34), woodMat);
  corridorBeam.position.set(0, 3.68, -0.95);
  group.add(corridorBeam);

  // Atap kanopi teras miring menaungi seluruh koridor
  const corridorRoof = new THREE.Mesh(new THREE.BoxGeometry(23.5, 0.18, 3.4), roofMat);
  corridorRoof.position.set(0, 4.02, -2.15);
  corridorRoof.rotation.x = 0.22;
  group.add(corridorRoof);

  // Atap Pelana Genteng Nusantara memanjang (2 bidang miring + 2 gable segitiga + bubungan)
  const slopeWidth = 4.6;
  const frontRoofSlope = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.24, slopeWidth), roofMat);
  frontRoofSlope.position.set(0, 5.38, -4.75);
  frontRoofSlope.rotation.x = 0.46;
  group.add(frontRoofSlope);

  const backRoofSlope = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.24, slopeWidth), roofMat);
  backRoofSlope.position.set(0, 5.38, -8.25);
  backRoofSlope.rotation.x = -0.46;
  group.add(backRoofSlope);

  const roofRidge = new THREE.Mesh(new THREE.BoxGeometry(23.85, 0.28, 0.42), roofRidgeMat);
  roofRidge.position.set(0, 6.45, -6.5);
  group.add(roofRidge);

  // Gable segitiga kiri & kanan atap pelana
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-3.1, 0);
  gableShape.lineTo(3.1, 0);
  gableShape.lineTo(0, 2.25);
  gableShape.closePath();
  const gableGeo = new THREE.ShapeGeometry(gableShape);
  const gableMat = new THREE.MeshLambertMaterial({ color: 0xfde68a, side: THREE.DoubleSide });
  [-11.22, 11.22].forEach((gx) => {
    const gable = new THREE.Mesh(gableGeo, gableMat);
    gable.position.set(gx, 4.18, -6.5);
    gable.rotation.y = Math.PI / 2;
    group.add(gable);
  });

  // Deretan jendela kelas berkusen kayu di fasad depan & belakang gedung
  const frontWindowXs = [-9.6, -3.5, 3.5, 9.6];
  frontWindowXs.forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.42, 0.16), woodMat);
    frame.position.set(wx, 2.15, -3.55);
    group.add(frame);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.18), glassMat);
    glass.position.set(wx, 2.15, -3.45);
    group.add(glass);
  });

  // Jendela belakang gedung (terlihat rapi saat berjalan 360° ke belakang sekolah)
  [-8.0, -3.2, 1.6, 6.4].forEach((wx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.35, 0.16), woodMat);
    frame.position.set(wx, 2.15, -9.45);
    group.add(frame);

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.12), glassMat);
    glass.position.set(wx, 2.15, -9.55);
    glass.rotation.y = Math.PI;
    group.add(glass);
  });

  // Papan Fasad Besar di atas teras tengah
  const facadeSignTex = createSignBoardTexture({
    title: '🏫 GEDUNG SEKOLAH NUSANTARA',
    subtitle: 'PULAU BALI • RUANG GURU • RUANG KELAS 3D • RUANG LOKER',
    bgHex: '#0f172a',
    borderHex: '#38bdf8',
    width: 1024,
    height: 224,
  });
  disposables.push(facadeSignTex);
  const facadeSignBack = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 1.56, 0.2),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  facadeSignBack.position.set(0, 4.92, -1.05);
  group.add(facadeSignBack);

  const facadeSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.55, 1.38),
    new THREE.MeshBasicMaterial({ map: facadeSignTex })
  );
  facadeSignFace.position.set(0, 4.92, -0.93);
  group.add(facadeSignFace);

  // Helper pembangun pintu koridor interaktif yang jelas & mudah diklik
  function buildCorridorDoor({
    x,
    doorHex,
    frameHex = 0x78350f,
    signTitle,
    signSubtitle,
    accentHex,
    accentInt,
    pillText,
  }) {
    const dGroup = new THREE.Group();
    dGroup.position.set(x, 0.18, -3.52);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.18, 2.66, 0.24),
      new THREE.MeshStandardMaterial({ color: frameHex, roughness: 0.72 })
    );
    frame.position.set(0, 1.33, 0);
    dGroup.add(frame);

    const leafMat = new THREE.MeshStandardMaterial({
      color: doorHex,
      roughness: 0.55,
      emissive: accentInt,
      emissiveIntensity: 0.12,
    });
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.46, 0.14), leafMat);
    leaf.position.set(0, 1.24, 0.1);
    dGroup.add(leaf);

    // Kaca daun pintu
    const doorGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.84),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: accentInt,
        emissiveIntensity: 0.28,
        roughness: 0.2,
      })
    );
    doorGlass.position.set(0, 1.78, 0.19);
    dGroup.add(doorGlass);

    // Gagang pintu
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.28, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 })
    );
    handle.position.set(0.68, 1.12, 0.2);
    dGroup.add(handle);

    // Papan nama di atas pintu
    const dSignTex = createSignBoardTexture({
      title: signTitle,
      subtitle: signSubtitle,
      bgHex: '#0f172a',
      borderHex: accentHex,
      width: 640,
      height: 176,
    });
    disposables.push(dSignTex);
    const dSignMat = new THREE.MeshStandardMaterial({
      map: dSignTex,
      roughness: 0.4,
      emissive: accentInt,
      emissiveIntensity: 0.08,
    });
    const dSign = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.66), dSignMat);
    dSign.position.set(0, 3.04, 0.15);
    dGroup.add(dSign);

    const pill = createFloatingPillSprite(pillText, accentHex, 3.55, 0.72);
    pill.position.set(0, 3.85, 0.35);
    pill.userData = { baseY: 3.85, phase: x * 0.2 };
    dGroup.add(pill);
    floatingSprites.push(pill);
    disposables.push(pill.material.map);

    return { dGroup, leafMat, dSignMat, pill };
  }

  // --- INTERAKTIF 1 (KIRI KORIDOR): Papan Pengumuman & Pintu Ruang Guru & Administrasi ---
  const teacherBuilt = buildCorridorDoor({
    x: -6.7,
    doorHex: 0x1d4ed8,
    signTitle: '👩‍🏫 RUANG GURU & ADMIN',
    signSubtitle: 'Papan Sekolah • 3 Tab & Kurasi Admin',
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    pillText: '👩‍🏫 Ruang Guru & Papan Sekolah',
  });

  // Papan Pengumuman Sekolah di samping pintu Ruang Guru (bagian dari grup interaktif yang sama)
  const noticeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.28, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  noticeFrame.position.set(-2.15, 1.56, 0.12);
  teacherBuilt.dGroup.add(noticeFrame);

  const noticeTex = createSignBoardTexture({
    title: '📋 PAPAN PENGUMUMAN',
    subtitle: 'InsightTest • E-Book • Jejak Publik',
    bgHex: '#0c4a6e',
    borderHex: '#38bdf8',
    width: 512,
    height: 320,
  });
  disposables.push(noticeTex);
  const noticeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.08),
    new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.45 })
  );
  noticeFace.position.set(-2.15, 1.56, 0.21);
  teacherBuilt.dGroup.add(noticeFace);

  const teacherObj = registerFacilityInteractive(teacherBuilt.dGroup, {
    id: 'sekolah-ruang-guru',
    type: 'facility-board',
    boardKey: 'bali-sekolah',
    initialTab: 'house',
    label: '👩‍🏫 Ruang Guru & Papan Pengumuman Sekolah',
    highlightColor: 0x38bdf8,
  });
  group.add(teacherObj);
  interactiveObjects.push(teacherObj);

  // --- INTERAKTIF 2 (TENGAH KORIDOR): Pintu Ruang Kelas 3D (`interior-kelas`) ---
  const classBuilt = buildCorridorDoor({
    x: 0,
    doorHex: 0x059669,
    signTitle: '🏫 RUANG KELAS 3D',
    signSubtitle: 'Klik untuk Masuk ke Dalam Kelas',
    accentHex: '#34d399',
    accentInt: 0x10b981,
    pillText: '🏫 Masuk Ruang Kelas 3D',
  });
  // Karpet sambutan di depan pintu Ruang Kelas
  const classMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.04, 1.0),
    new THREE.MeshLambertMaterial({ color: 0x10b981 })
  );
  classMat.position.set(0, 0.02, 0.72);
  classBuilt.dGroup.add(classMat);

  const classObj = registerFacilityInteractive(classBuilt.dGroup, {
    id: 'sekolah-ruang-kelas',
    type: 'facility-school-class',
    boardKey: 'bali-sekolah',
    label: '🏫 Masuk Ruang Kelas 3D (Interior)',
    highlightColor: 0x10b981,
  });
  group.add(classObj);
  interactiveObjects.push(classObj);

  // --- INTERAKTIF 3 (KANAN KORIDOR): Pintu Ruang Loker Murid (`interior-loker`, Opsi B) ---
  const lockerBuilt = buildCorridorDoor({
    x: 6.7,
    doorHex: 0x475569,
    signTitle: '🔐 RUANG LOKER MURID',
    signSubtitle: 'Login Google untuk Membuka Loker Pribadi',
    accentHex: '#f59e0b',
    accentInt: 0xf59e0b,
    pillText: '🔐 Ruang Loker Murid (Login Google)',
  });

  // Gembok 3D kuning yang tampil saat belum login (disembunyikan otomatis saat sudah login)
  const padlockGroup = new THREE.Group();
  padlockGroup.position.set(0, 1.25, 0.28);
  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.36, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  padlockGroup.add(lockBody);
  const lockShackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.04, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, metalness: 0.6, roughness: 0.3 })
  );
  lockShackle.position.y = 0.18;
  padlockGroup.add(lockShackle);
  lockerBuilt.dGroup.add(padlockGroup);

  const lockerObj = registerFacilityInteractive(lockerBuilt.dGroup, {
    id: 'sekolah-ruang-loker',
    type: 'facility-school-locker',
    boardKey: 'bali-sekolah',
    label: '🔐 Ruang Loker Murid (Login Google)',
    highlightColor: 0xf59e0b,
  });
  group.add(lockerObj);
  interactiveObjects.push(lockerObj);

  let lastLockerLoggedIn = null;
  function setSchoolLockerState(isLoggedIn) {
    const logged = Boolean(isLoggedIn);
    if (logged === lastLockerLoggedIn) return;
    lastLockerLoggedIn = logged;

    padlockGroup.visible = !logged;
    lockerBuilt.leafMat.color.setHex(logged ? 0x6d28d9 : 0x475569);
    lockerBuilt.leafMat.emissive.setHex(logged ? 0x8b5cf6 : 0xf59e0b);
    lockerBuilt.leafMat.emissiveIntensity = logged ? 0.18 : 0.12;
    lockerObj.userData.highlightColor = logged ? 0xa78bfa : 0xf59e0b;
    lockerObj.userData.label = logged
      ? '🗄️ Masuk Ruang Loker Murid (Pin Saya)'
      : '🔐 Ruang Loker Murid (Login Google untuk Membuka)';

    const nextSignTex = createSignBoardTexture({
      title: logged ? '🗄️ RUANG LOKER MURID' : '🔐 RUANG LOKER MURID',
      subtitle: logged ? 'Terbuka • Klik Masuk Loker Pribadi' : 'Login Google untuk Membuka',
      bgHex: '#0f172a',
      borderHex: logged ? '#a78bfa' : '#f59e0b',
      width: 640,
      height: 176,
    });
    const prevSign = lockerBuilt.dSignMat.map;
    lockerBuilt.dSignMat.map = nextSignTex;
    lockerBuilt.dSignMat.needsUpdate = true;
    prevSign?.dispose();
    disposables.push(nextSignTex);

    const nextPillTex = createFloatingPillTexture(
      logged ? '🗄️ Ruang Loker Murid (Pin Saya)' : '🔐 Loker Murid (Login Google)',
      logged ? '#a78bfa' : '#f59e0b'
    );
    const prevPill = lockerBuilt.pill.material.map;
    lockerBuilt.pill.material.map = nextPillTex;
    lockerBuilt.pill.material.needsUpdate = true;
    prevPill?.dispose();
    disposables.push(nextPillTex);
  }

  // --- INTERAKTIF 4: Gerbang Keluar Sekolah → Pulau Bali ---
  const exitGate = buildExitGateProp({
    z: 13.0,
    title: '🏫 GERBANG SEKOLAH NUSANTARA',
    subtitle: 'Pulau Bali • Klik untuk Kembali ke Peta Pulau Bali',
    pillLabel: '🏝️ Gerbang Keluar ke Pulau Bali',
    targetIslandId: 'bali',
    pillarHex: 0x1e3a8a,
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    archHex: 0x0f172a,
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // Portal Pintas / Pos Transit Nusantara di sisi luar pagar kanan (tidak menumpuk di depan)
  const schoolTransitPortal = buildFacilityTransitPortal({
    id: 'facility-transit-sekolah-nusantara',
    x: 18.6,
    z: -5.8,
    rotationY: -Math.PI / 2,
    title: '🧭 POS TRANSIT NUSANTARA',
    subtitle: 'Buka Peta Nusantara & Lintas 8 Pulau',
    pillLabel: '🧭 Pos Transit Nusantara',
    transitTarget: 'nusantara',
    accentHex: '#38bdf8',
    accentInt: 0x38bdf8,
    disposables,
    floatingSprites,
  });
  group.add(schoolTransitPortal);
  interactiveObjects.push(schoolTransitPortal);

  // Midground 360° + Jalan melengkung keluar menuju perbukitan
  group.add(
    buildFacilityMidgroundAndRoad({
      gateZ: 13.0,
      style: 'kota',
      roadHex: 0x94a3b8,
      curbHex: 0xe2e8f0,
    })
  );

  return {
    group,
    setSchoolLockerState,
    update(elapsedTime) {
      // Kibaran lembut bendera Merah Putih
      flagPivot.rotation.y = Math.sin(elapsedTime * 2.5) * 0.16;
      flagPivot.rotation.z = Math.sin(elapsedTime * 1.8) * 0.03;
      if (schoolTransitPortal.userData.beaconMesh) {
        schoolTransitPortal.userData.beaconMesh.rotation.y = elapsedTime * 1.5;
      }

      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.2 + (sp.userData.phase || 0)) * 0.09;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 2. PASAR EKOSISTEM NUSANTARA (`bali-pasar`)
 * ============================================================================ */
function buildMarketFacility(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'facility-scene-bali-pasar';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];
  const lanternOrbs = [];

  // Daratan luar luas (walkable untuk eksplorasi luar pagar 360°)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(138, 36),
    new THREE.MeshLambertMaterial({ color: 0x6b9e49 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.userData.walkable = true;
  group.add(outerGround);
  walkableObjects.push(outerGround);

  // Jalur setapak keliling luar pagar 360° (Limitless Feel)
  group.add(
    buildOuterPerimeterWalkway({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.6,
      maxZ: 13.4,
      pathHex: 0xe7d9be,
      walkableObjects,
    })
  );

  // Plaza pasar terbuka berpaving hangat (walkable)
  const plazaFloor = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.12, 28.4),
    new THREE.MeshLambertMaterial({ color: 0xe7d8c5 })
  );
  plazaFloor.position.set(0, -0.06, -0.5);
  plazaFloor.userData.walkable = true;
  group.add(plazaFloor);
  walkableObjects.push(plazaFloor);

  // Pola lingkaran paving pusat plaza pasar
  const centerCircle = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.6, 0.05, 24),
    new THREE.MeshLambertMaterial({ color: 0xfef3c7 })
  );
  centerCircle.position.set(0, 0.02, 0.2);
  centerCircle.userData.walkable = true;
  group.add(centerCircle);
  walkableObjects.push(centerCircle);

  const centerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.4, 24),
    new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide })
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(0, 0.055, 0.2);
  group.add(centerRing);

  // Pagar keliling rendah/rapi 360°
  group.add(
    buildPerimeterFence({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.6,
      maxZ: 13.4,
      gateHalfWidth: 2.8,
      baseHex: 0xfde68a,
      railHex: 0xc2410c,
      pillarHex: 0xb45309,
      style: 'low-wall',
    })
  );

  // Tugu Lentera Pasar di pusat plaza (rendah & hangat, menyisakan ruang jalan memutar luas)
  const centerPost = new THREE.Group();
  centerPost.position.set(0, 0, 0.2);
  const cpBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.15, 0.45, 8),
    new THREE.MeshLambertMaterial({ color: 0xb45309 })
  );
  cpBase.position.y = 0.225;
  centerPost.add(cpBase);
  const cpPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 3.8, 8),
    new THREE.MeshLambertMaterial({ color: 0x78350f })
  );
  cpPole.position.y = 2.1;
  centerPost.add(cpPole);
  const cpOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  cpOrb.position.y = 4.25;
  cpOrb.userData.phase = 0.5;
  centerPost.add(cpOrb);
  lanternOrbs.push(cpOrb);
  group.add(centerPost);

  // Lampu gantung pasar (string lights) menghubungkan tugu pusat ke 4 tiang sudut plaza
  const stringPoleMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const corners = [
    [-7.6, -6.2],
    [7.6, -6.2],
    [-7.6, 7.0],
    [7.6, 7.0],
  ];
  corners.forEach(([cx, cz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.3, 6), stringPoleMat);
    pole.position.set(cx, 2.15, cz);
    group.add(pole);

    // 4 lampu gantung hangat di sepanjang garis antara tiang sudut dan pusat
    for (let s = 1; s <= 4; s += 1) {
      const t = s / 5;
      const bx = cx * (1 - t);
      const bz = cz * (1 - t) + 0.2 * t;
      const sag = Math.sin(t * Math.PI) * 0.45;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), bulbMat);
      bulb.position.set(bx, 4.15 - sag, bz);
      bulb.userData.phase = idx + s * 0.6;
      group.add(bulb);
      lanternOrbs.push(bulb);
    }
  });

  // Helper pembangun Kios Tenda Bergaris warna hangat
  function buildMarketStall({
    width = 3.6,
    depth = 2.4,
    stripeColorA = 0xf97316,
    stripeColorB = 0xfef3c7,
    crateColors = [0x10b981, 0xfbbf24, 0xef4444],
  }) {
    const stall = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
    const counterMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 });

    // 4 tiang kios
    [
      [-width / 2 + 0.15, -depth / 2 + 0.15],
      [width / 2 - 0.15, -depth / 2 + 0.15],
      [-width / 2 + 0.15, depth / 2 - 0.15],
      [width / 2 - 0.15, depth / 2 - 0.15],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 2.75, 6), postMat.clone());
      post.position.set(px, 1.375, pz);
      stall.add(post);
    });

    // Atap tenda bergaris miring (6 jalur)
    const stripes = 6;
    const sw = (width + 0.4) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      const col = i % 2 === 0 ? stripeColorA : stripeColorB;
      const roofSeg = new THREE.Mesh(
        new THREE.BoxGeometry(sw - 0.015, 0.1, depth + 0.6),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
      );
      roofSeg.position.set(-(width + 0.4) / 2 + sw * (i + 0.5), 2.86, 0.08);
      roofSeg.rotation.x = 0.18;
      stall.add(roofSeg);

      const flap = new THREE.Mesh(
        new THREE.BoxGeometry(sw - 0.015, 0.24, 0.06),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
      );
      flap.position.set(-(width + 0.4) / 2 + sw * (i + 0.5), 2.52, (depth + 0.6) / 2 + 0.04);
      stall.add(flap);
    }

    // Meja pajangan & peti karya/produk warna hangat
    const counter = new THREE.Mesh(new THREE.BoxGeometry(width - 0.35, 0.88, depth * 0.56), counterMat);
    counter.position.set(0, 0.44, 0.22);
    stall.add(counter);

    const crateCount = 3;
    for (let c = 0; c < crateCount; c += 1) {
      const cx = (c - 1) * ((width - 1.1) / 2);
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.34, 0.56),
        new THREE.MeshStandardMaterial({ color: crateColors[c % crateColors.length], roughness: 0.65 })
      );
      crate.position.set(cx, 1.05, 0.22);
      stall.add(crate);
    }

    return stall;
  }

  // Kios dekoratif tambahan di sisi kiri & kanan agar deretan kios pasar terasa hidup
  const leftBackStall = buildMarketStall({
    width: 3.4,
    depth: 2.3,
    stripeColorA: 0xdc2626,
    stripeColorB: 0xfef3c7,
    crateColors: [0xf59e0b, 0x22c55e, 0x38bdf8],
  });
  leftBackStall.position.set(-9.2, 0, -3.5);
  leftBackStall.rotation.y = Math.PI / 2;
  group.add(leftBackStall);

  const leftFrontStall = buildMarketStall({
    width: 3.4,
    depth: 2.3,
    stripeColorA: 0x0d9488,
    stripeColorB: 0xfef3c7,
    crateColors: [0xf97316, 0x10b981, 0xfbbf24],
  });
  leftFrontStall.position.set(-9.2, 0, 2.8);
  leftFrontStall.rotation.y = Math.PI / 2;
  group.add(leftFrontStall);

  const rightBackStall = buildMarketStall({
    width: 3.4,
    depth: 2.3,
    stripeColorA: 0xea580c,
    stripeColorB: 0xfef3c7,
    crateColors: [0xa855f7, 0xfbbf24, 0x10b981],
  });
  rightBackStall.position.set(9.2, 0, -3.5);
  rightBackStall.rotation.y = -Math.PI / 2;
  group.add(rightBackStall);

  const rightFrontStall = buildMarketStall({
    width: 3.4,
    depth: 2.3,
    stripeColorA: 0xd97706,
    stripeColorB: 0xfef3c7,
    crateColors: [0x38bdf8, 0xf43f5e, 0x84cc16],
  });
  rightFrontStall.position.set(9.2, 0, 2.8);
  rightFrontStall.rotation.y = -Math.PI / 2;
  group.add(rightFrontStall);

  // Pepohonan sudut pasar
  [
    [-13.0, 10.6, 1.1],
    [13.0, 10.6, 1.15],
    [-13.2, -11.6, 1.15],
    [13.2, -11.6, 1.1],
  ].forEach(([tx, tz, sc]) => group.add(createLowPolyTree(tx, tz, sc, 0x15803d, 0x22c55e)));

  // --- INTERAKTIF 1 (UTARA TENGAH): Kios Utama / Papan Pasar Ekosistem (3 Tab + Admin) ---
  const mainKiosk = buildMarketStall({
    width: 7.4,
    depth: 3.1,
    stripeColorA: 0xf97316,
    stripeColorB: 0xfef3c7,
    crateColors: [0x10b981, 0xf59e0b, 0x06b6d4],
  });
  mainKiosk.position.set(0, 0, -8.6);

  const mainSignTex = createSignBoardTexture({
    title: '🏪 KIOS UTAMA PASAR EKOSISTEM',
    subtitle: 'The Mother Earth Project • 3 Tab & Edit Admin',
    bgHex: '#431407',
    borderHex: '#fb923c',
    width: 896,
    height: 208,
  });
  disposables.push(mainSignTex);
  const mainSignBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.3),
    new THREE.MeshStandardMaterial({
      map: mainSignTex,
      roughness: 0.4,
      emissive: 0xf97316,
      emissiveIntensity: 0.12,
    })
  );
  mainSignBoard.position.set(0, 3.65, 1.45);
  mainKiosk.add(mainSignBoard);

  const mainPill = createFloatingPillSprite('🏪 Kios Utama Pasar Ekosistem (3 Tab)', '#fb923c', 4.1, 0.78);
  mainPill.position.set(0, 4.75, 0.4);
  mainPill.userData = { baseY: 4.75, phase: 0.3 };
  mainKiosk.add(mainPill);
  floatingSprites.push(mainPill);
  disposables.push(mainPill.material.map);

  const mainKioskObj = registerFacilityInteractive(mainKiosk, {
    id: 'pasar-kios-utama',
    type: 'facility-board',
    boardKey: 'bali-pasar',
    initialTab: 'house',
    label: '🏪 Kios Utama Pasar Ekosistem (Tautan, Pin, Jejak)',
    highlightColor: 0xf97316,
  });
  group.add(mainKioskObj);
  interactiveObjects.push(mainKioskObj);

  // --- INTERAKTIF 2 (SISI KIRI): Lapak Pin Pengunjung → tab 📌 Pin Saya ---
  const pinStall = buildMarketStall({
    width: 3.6,
    depth: 2.3,
    stripeColorA: 0x7c3aed,
    stripeColorB: 0xfef3c7,
    crateColors: [0xa855f7, 0xc084fc, 0xfbbf24],
  });
  pinStall.position.set(-9.0, 0, -0.35);
  pinStall.rotation.y = Math.PI / 2;

  const pinSignTex = createSignBoardTexture({
    title: '📌 LAPAK PIN PENGUNJUNG',
    subtitle: 'Simpan Catatan & Tautan Pribadi',
    bgHex: '#2e1065',
    borderHex: '#c084fc',
    width: 640,
    height: 176,
  });
  disposables.push(pinSignTex);
  const pinSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.84),
    new THREE.MeshStandardMaterial({ map: pinSignTex, roughness: 0.4 })
  );
  pinSign.position.set(0, 3.45, 1.15);
  pinStall.add(pinSign);

  const pinPill = createFloatingPillSprite('📌 Lapak Pin Pengunjung (Pin Saya)', '#c084fc', 3.8, 0.74);
  pinPill.position.set(0, 4.35, 0.3);
  pinPill.userData = { baseY: 4.35, phase: 1.2 };
  pinStall.add(pinPill);
  floatingSprites.push(pinPill);
  disposables.push(pinPill.material.map);

  const pinStallObj = registerFacilityInteractive(pinStall, {
    id: 'pasar-lapak-pin',
    type: 'facility-pin',
    boardKey: 'bali-pasar',
    initialTab: 'pins',
    label: '📌 Lapak Pin Pengunjung Pasar (Pin Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(pinStallObj);
  interactiveObjects.push(pinStallObj);

  // --- INTERAKTIF 3 (SISI KANAN): Papan Jejak Pengunjung Pasar → tab 👣 Jejak Publik ---
  const fpStall = buildMarketStall({
    width: 3.6,
    depth: 2.3,
    stripeColorA: 0x0d9488,
    stripeColorB: 0xfef3c7,
    crateColors: [0x2dd4bf, 0x38bdf8, 0xfbbf24],
  });
  fpStall.position.set(9.0, 0, -0.35);
  fpStall.rotation.y = -Math.PI / 2;

  const fpSignTex = createSignBoardTexture({
    title: '👣 JEJAK PENGUNJUNG PASAR',
    subtitle: 'Klik untuk Baca & Tulis Jejak Publik',
    bgHex: '#042f2e',
    borderHex: '#2dd4bf',
    width: 640,
    height: 176,
  });
  disposables.push(fpSignTex);
  const fpSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.84),
    new THREE.MeshStandardMaterial({ map: fpSignTex, roughness: 0.4 })
  );
  fpSign.position.set(0, 3.45, 1.15);
  fpStall.add(fpSign);

  const fpPill = createFloatingPillSprite('👣 Papan Jejak Pengunjung Pasar', '#2dd4bf', 3.8, 0.74);
  fpPill.position.set(0, 4.35, 0.3);
  fpPill.userData = { baseY: 4.35, phase: 2.1 };
  fpStall.add(fpPill);
  floatingSprites.push(fpPill);
  disposables.push(fpPill.material.map);

  const fpStallObj = registerFacilityInteractive(fpStall, {
    id: 'pasar-papan-jejak',
    type: 'facility-footprints',
    boardKey: 'bali-pasar',
    initialTab: 'footprints',
    label: '👣 Papan Jejak Pengunjung Pasar (Jejak Publik)',
    highlightColor: 0x2dd4bf,
  });
  group.add(fpStallObj);
  interactiveObjects.push(fpStallObj);

  // --- INTERAKTIF 4: Gerbang Lengkung Keluar Pasar → Pulau Bali ---
  const exitGate = buildExitGateProp({
    z: 13.4,
    title: '🏪 GERBANG PASAR EKOSISTEM',
    subtitle: 'Pulau Bali • The Mother Earth Project',
    pillLabel: '🏝️ Gerbang Keluar ke Pulau Bali',
    targetIslandId: 'bali',
    pillarHex: 0x9a3412,
    accentHex: '#fb923c',
    accentInt: 0xf97316,
    archHex: 0x431407,
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // Portal Pintas Dermaga Pasar di sisi luar pagar kiri (menuju Spot Dermaga & Mercusuar)
  const marketTransitPortal = buildFacilityTransitPortal({
    id: 'facility-transit-pasar-dermaga',
    x: -18.0,
    z: -6.2,
    rotationY: Math.PI / 2,
    title: '⚓ DERMAGA PINTAS PASAR',
    subtitle: 'Berlayar ke Spot Dermaga & Mercusuar',
    pillLabel: '⚓ Transit Spot Dermaga',
    transitTarget: 'spot-dermaga',
    accentHex: '#22d3ee',
    accentInt: 0x06b6d4,
    disposables,
    floatingSprites,
  });
  group.add(marketTransitPortal);
  interactiveObjects.push(marketTransitPortal);

  // Midground 360° + Jalan melengkung keluar menuju perbukitan
  group.add(
    buildFacilityMidgroundAndRoad({
      gateZ: 13.4,
      style: 'kota',
      roadHex: 0xb09e8a,
      curbHex: 0xfde68a,
    })
  );

  return {
    group,
    update(elapsedTime) {
      if (marketTransitPortal.userData.beaconMesh) {
        marketTransitPortal.userData.beaconMesh.rotation.y = elapsedTime * 1.5;
      }
      for (const orb of lanternOrbs) {
        const phase = orb.userData?.phase || 0;
        orb.scale.setScalar(1 + Math.sin(elapsedTime * 2.4 + phase) * 0.08);
      }
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.2 + (sp.userData.phase || 0)) * 0.09;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * 3. BALAI LATIHAN & MEDITASI (`bali-balai-latihan`) — Pendopo + Sawah 360°
 * ============================================================================ */
function buildTrainingHallFacility(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'facility-scene-bali-balai-latihan';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Hamparan tanah hijau luas menuju horizon sawah (walkable untuk eksplorasi luar pagar 360°)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(138, 36),
    new THREE.MeshLambertMaterial({ color: 0x65a30d })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.userData.walkable = true;
  group.add(outerGround);
  walkableObjects.push(outerGround);

  // Jalur pematang batu keliling luar pagar 360° menyusuri tepi sawah
  group.add(
    buildOuterPerimeterWalkway({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.5,
      maxZ: 13.4,
      pathHex: 0xd6d3d1,
      walkableObjects,
    })
  );

  // Halaman taman asri dalam pagar bambu 360° (walkable)
  const gardenLawn = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.1, 28.2),
    new THREE.MeshLambertMaterial({ color: 0x5ea352 })
  );
  gardenLawn.position.set(0, -0.05, -0.5);
  gardenLawn.userData.walkable = true;
  group.add(gardenLawn);
  walkableObjects.push(gardenLawn);

  // Jalan setapak batu taman dari gerbang ke Pendopo + batu pijakan lingkar 360°
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 });
  for (let z = 11.4; z >= 3.4; z -= 1.25) {
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.08, 8), stoneMat);
    stone.position.set(Math.sin(z * 0.4) * 0.22, 0.03, z);
    stone.userData.walkable = true;
    group.add(stone);
    walkableObjects.push(stone);
  }

  // Jalan setapak batu keliling belakang & samping Pendopo
  [
    [0, -10.8, 22.0, 2.0],
    [-10.8, -2.5, 2.0, 16.5],
    [10.8, -2.5, 2.0, 16.5],
  ].forEach(([px, pz, pw, pd]) => {
    const path = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.06, pd), stoneMat);
    path.position.set(px, 0.02, pz);
    path.userData.walkable = true;
    group.add(path);
    walkableObjects.push(path);
  });

  // Pagar Bambu / Kayu Rendah 360°
  group.add(
    buildPerimeterFence({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.5,
      maxZ: 13.4,
      gateHalfWidth: 2.7,
      baseHex: 0xa16207,
      railHex: 0xb45309,
      pillarHex: 0x78350f,
      style: 'bamboo',
    })
  );

  // 2 Kolam Refleksi tenang dengan batu taman & daun teratai di kiri & kanan halaman
  const waterMeshes = [];
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.16,
    roughness: 0.18,
    metalness: 0.12,
  });
  const pondRimMat = new THREE.MeshLambertMaterial({ color: 0xa8a29e });
  const lilyMat = new THREE.MeshLambertMaterial({ color: 0x22c55e });
  const lotusMat = new THREE.MeshLambertMaterial({ color: 0xf472b6 });

  [-8.4, 8.4].forEach((px, idx) => {
    const pondGroup = new THREE.Group();
    pondGroup.position.set(px, 0, 6.3);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 4.0), pondRimMat);
    rim.position.y = 0.12;
    pondGroup.add(rim);

    const water = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 3.4), waterMat);
    water.position.y = 0.18;
    pondGroup.add(water);
    waterMeshes.push(water);

    // Batu taman & teratai low-poly
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 0), pondRimMat);
    rock.position.set(idx === 0 ? -1.4 : 1.4, 0.34, -0.7);
    rock.scale.set(1.3, 0.72, 1.0);
    pondGroup.add(rock);

    [
      [-0.6, 0.5],
      [0.9, -0.3],
      [0.2, 0.8],
    ].forEach(([lx, lz], lIdx) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 8), lilyMat);
      pad.position.set(lx, 0.29, lz);
      pondGroup.add(pad);
      if (lIdx === 0) {
        const flower = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 6), lotusMat);
        flower.position.set(lx, 0.38, lz);
        pondGroup.add(flower);
      }
    });

    group.add(pondGroup);
  });

  // Rumpun bambu & pohon teduh di sudut taman
  [
    [-13.4, -11.4, 1.15],
    [13.4, -11.4, 1.15],
    [-13.6, -2.2, 1.0],
    [13.6, -2.2, 1.0],
  ].forEach(([bx, bz, sc]) => group.add(createBambooClump(bx, bz, sc)));

  [
    [-13.0, 10.6, 1.05],
    [13.0, 10.6, 1.05],
  ].forEach(([tx, tz, sc]) => group.add(createLowPolyTree(tx, tz, sc, 0x15803d, 0x4ade80)));

  // --- BANGUNAN UTAMA: PENDOPO KAYU TERBUKA BERATAP LIMASAN BERTINGKAT + MUSTAKA ---
  const pendopo = new THREE.Group();
  pendopo.position.set(0, 0, -2.2);

  const teakMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const warmWoodMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const stageFloorMat = new THREE.MeshLambertMaterial({ color: 0xd9a066 });
  const umpakMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const jogloRoofMat = new THREE.MeshLambertMaterial({ color: 0x9a3412 });
  const jogloTrimMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });

  // Lantai panggung kayu hangat 2 undakan landai (walkable)
  const stageBase = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.14, 10.2), warmWoodMat);
  stageBase.position.y = 0.07;
  stageBase.userData.walkable = true;
  pendopo.add(stageBase);
  walkableObjects.push(stageBase);

  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.14, 9.0), stageFloorMat);
  stageDeck.position.y = 0.21;
  stageDeck.userData.walkable = true;
  pendopo.add(stageDeck);
  walkableObjects.push(stageDeck);

  // 8 Pilar Kayu Jati (4 Soko Guru tengah + 4 pilar tepi sudut) dengan umpak batu
  const pillars = [
    [-2.4, -1.8, 0.24, 3.85],
    [2.4, -1.8, 0.24, 3.85],
    [-2.4, 1.8, 0.24, 3.85],
    [2.4, 1.8, 0.24, 3.85],
    [-5.6, -3.9, 0.19, 3.2],
    [5.6, -3.9, 0.19, 3.2],
    [-5.6, 3.9, 0.19, 3.2],
    [5.6, 3.9, 0.19, 3.2],
  ];
  pillars.forEach(([px, pz, r, h]) => {
    const umpak = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, 0.36, r * 2.4), umpakMat);
    umpak.position.set(px, 0.42, pz);
    pendopo.add(umpak);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, h, 8), teakMat);
    post.position.set(px, 0.42 + h / 2, pz);
    pendopo.add(post);
  });

  // Balok blandar & tumpang sari
  const outerRingBeam1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 0.28), teakMat);
  outerRingBeam1.position.set(0, 3.65, 3.9);
  pendopo.add(outerRingBeam1);
  const outerRingBeam2 = outerRingBeam1.clone();
  outerRingBeam2.position.set(0, 3.65, -3.9);
  pendopo.add(outerRingBeam2);
  const outerRingBeam3 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 8.1), teakMat);
  outerRingBeam3.position.set(-5.6, 3.65, 0);
  pendopo.add(outerRingBeam3);
  const outerRingBeam4 = outerRingBeam3.clone();
  outerRingBeam4.position.set(5.6, 3.65, 0);
  pendopo.add(outerRingBeam4);

  // Atap Limasan Bertingkat (Lapisan bawah lebar + tajuk atas curam + mahkota Mustaka emas)
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.25, 4), jogloRoofMat);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.scale.set(1.16, 1.0, 0.88);
  lowerRoof.position.y = 4.65;
  pendopo.add(lowerRoof);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(5.1, 2.65, 4), jogloRoofMat);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.1, 1.0, 0.9);
  upperRoof.position.y = 6.55;
  pendopo.add(upperRoof);

  const roofCollar = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 4.4), jogloTrimMat);
  roofCollar.position.y = 5.3;
  pendopo.add(roofCollar);

  // Mahkota Mustaka emas di puncak atap Pendopo
  const mustakaBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.42, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.45, roughness: 0.3 })
  );
  mustakaBase.position.y = 7.95;
  pendopo.add(mustakaBase);

  const mustakaSpire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  mustakaSpire.position.y = 8.38;
  pendopo.add(mustakaSpire);

  // Papan nama Pendopo di balok depan
  const pendopoSignTex = createSignBoardTexture({
    title: '🧘 BALAI LATIHAN & MEDITASI',
    subtitle: 'PENDOPO NUSANTARA • KOLEKSI CCL LATIHAN',
    bgHex: '#042f2e',
    borderHex: '#2dd4bf',
    width: 768,
    height: 184,
  });
  disposables.push(pendopoSignTex);
  const pendopoSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 1.28),
    new THREE.MeshBasicMaterial({ map: pendopoSignTex })
  );
  pendopoSign.position.set(0, 3.65, 4.08);
  pendopo.add(pendopoSign);

  // Susunan Alas / Matras Latihan warna toska & krem di lantai panggung kayu
  const matTeal = new THREE.MeshLambertMaterial({ color: 0x0d9488 });
  const matCream = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  [
    [-3.6, 1.4, matTeal],
    [-3.6, -1.6, matCream],
    [3.6, 1.4, matTeal],
    [0, 2.3, matCream],
  ].forEach(([mx, mz, mMat]) => {
    const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.95), mMat);
    matMesh.position.set(mx, 0.305, mz);
    matMesh.userData.walkable = true;
    pendopo.add(matMesh);
    walkableObjects.push(matMesh);
  });

  group.add(pendopo);

  // --- INTERAKTIF 1 (TENGAH PENDOPO): Meja / Papan Panduan Latihan (CCL + 3 Tab + Admin) ---
  const guideGroup = new THREE.Group();
  guideGroup.position.set(0, 0.28, -2.2);

  const guideTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 0.72, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
  );
  guideTable.position.y = 0.36;
  guideGroup.add(guideTable);

  const guideStand = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.92, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 })
  );
  guideStand.position.set(0, 1.15, -0.18);
  guideStand.rotation.x = -0.25;
  guideGroup.add(guideStand);

  const guideTex = createSignBoardTexture({
    title: '🧘 PANDUAN LATIHAN CCL',
    subtitle: 'Klik • Buka di Sini (Iframe) & 3 Tab',
    bgHex: '#042f2e',
    borderHex: '#2dd4bf',
    width: 640,
    height: 360,
  });
  disposables.push(guideTex);
  const guideFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.8),
    new THREE.MeshStandardMaterial({
      map: guideTex,
      roughness: 0.35,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.18,
    })
  );
  guideFace.position.set(0, 1.16, -0.11);
  guideFace.rotation.x = -0.25;
  guideGroup.add(guideFace);

  const guideOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  guideOrb.position.set(0, 1.92, -0.18);
  guideGroup.add(guideOrb);

  const guidePill = createFloatingPillSprite('🧘 Meja Panduan Latihan (CCL & 3 Tab)', '#2dd4bf', 4.1, 0.78);
  guidePill.position.set(0, 2.55, 0);
  guidePill.userData = { baseY: 2.55, phase: 0.4 };
  guideGroup.add(guidePill);
  floatingSprites.push(guidePill);
  disposables.push(guidePill.material.map);

  const guideObj = registerFacilityInteractive(guideGroup, {
    id: 'balai-panduan-latihan',
    type: 'facility-board',
    boardKey: 'bali-balai-latihan',
    initialTab: 'house',
    label: '🧘 Meja Panduan Latihan & Meditasi (CCL & 3 Tab)',
    highlightColor: 0x14b8a6,
  });
  group.add(guideObj);
  interactiveObjects.push(guideObj);

  // --- INTERAKTIF 2 (SUDUT KANAN PENDOPO): Sudut Catatan Pribadi → tab 📌 Pin Saya ---
  const noteGroup = new THREE.Group();
  noteGroup.position.set(4.3, 0.28, -4.6);

  const noteDesk = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.78, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
  );
  noteDesk.position.y = 0.39;
  noteGroup.add(noteDesk);

  const noteBoardTex = createSignBoardTexture({
    title: '📌 CATATAN PRIBADI',
    subtitle: 'Tab Pin Saya • Refleksi & Fokus',
    bgHex: '#2e1065',
    borderHex: '#c084fc',
    width: 512,
    height: 288,
  });
  disposables.push(noteBoardTex);
  const noteBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.74),
    new THREE.MeshStandardMaterial({
      map: noteBoardTex,
      roughness: 0.38,
      emissive: 0xa855f7,
      emissiveIntensity: 0.14,
    })
  );
  noteBoard.position.set(0, 1.24, 0.05);
  noteGroup.add(noteBoard);

  const noteBacking = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.86, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
  );
  noteBacking.position.set(0, 1.24, -0.02);
  noteGroup.add(noteBacking);

  const notePill = createFloatingPillSprite('📌 Sudut Catatan Pribadi (Pin Saya)', '#c084fc', 3.7, 0.72);
  notePill.position.set(0, 2.25, 0);
  notePill.userData = { baseY: 2.25, phase: 1.5 };
  noteGroup.add(notePill);
  floatingSprites.push(notePill);
  disposables.push(notePill.material.map);

  const noteObj = registerFacilityInteractive(noteGroup, {
    id: 'balai-catatan-pribadi',
    type: 'facility-pin',
    boardKey: 'bali-balai-latihan',
    initialTab: 'pins',
    label: '📌 Sudut Catatan Pribadi Balai Latihan (Pin Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(noteObj);
  interactiveObjects.push(noteObj);

  // --- INTERAKTIF 3: Gerbang Keluar Balai → Pulau Bali ---
  const exitGate = buildExitGateProp({
    z: 13.4,
    title: '🧘 GERBANG BALAI LATIHAN',
    subtitle: 'Pulau Bali • Pendopo & Meditasi Nusantara',
    pillLabel: '🏝️ Gerbang Keluar ke Pulau Bali',
    targetIslandId: 'bali',
    pillarHex: 0x78350f,
    accentHex: '#2dd4bf',
    accentInt: 0x14b8a6,
    archHex: 0x042f2e,
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // Landasan Transit Udara di jalur luar pagar belakang menghadap hamparan sawah (menuju Spot Airship)
  const balaiTransitPortal = buildFacilityTransitPortal({
    id: 'facility-transit-balai-airship',
    x: 0,
    z: -16.9,
    rotationY: 0,
    title: '🛩️ LANDASAN TRANSIT UDARA',
    subtitle: 'Terbang ke Spot Airship & Pegunungan',
    pillLabel: '🛩️ Transit Spot Airship',
    transitTarget: 'spot-airship',
    accentHex: '#2dd4bf',
    accentInt: 0x14b8a6,
    disposables,
    floatingSprites,
  });
  group.add(balaiTransitPortal);
  interactiveObjects.push(balaiTransitPortal);

  // Midground 360° bernuansa sawah & perbukitan hijau + Jalan melengkung menuju bukit
  group.add(
    buildFacilityMidgroundAndRoad({
      gateZ: 13.4,
      style: 'sawah',
      roadHex: 0xc8beae,
      curbHex: 0xd6d3d1,
      hillHexA: 0x3b7a42,
      hillHexB: 0x4d8c4a,
    })
  );

  return {
    group,
    update(elapsedTime) {
      if (balaiTransitPortal.userData.beaconMesh) {
        balaiTransitPortal.userData.beaconMesh.rotation.y = elapsedTime * 1.5;
      }
      guideOrb.rotation.y = elapsedTime * 1.3;
      guideOrb.position.y = 1.92 + Math.sin(elapsedTime * 2.2) * 0.08;
      mustakaSpire.rotation.y = elapsedTime * 0.6;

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
 * 4. BENGKEL & GARASI NUSANTARA (`sulawesi-bengkel`) — Workshop + Kota 360°
 * ============================================================================ */
function buildWorkshopFacility(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'facility-scene-sulawesi-bengkel';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Daratan luar luas (walkable untuk eksplorasi luar pagar 360°)
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(138, 36),
    new THREE.MeshLambertMaterial({ color: 0x64748b })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.userData.walkable = true;
  group.add(outerGround);
  walkableObjects.push(outerGround);

  // Jalur keliling aspal luar pagar 360° Bengkel & Garasi
  group.add(
    buildOuterPerimeterWalkway({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.6,
      maxZ: 13.4,
      pathHex: 0x94a3b8,
      walkableObjects,
    })
  );

  // Halaman kerja beton / aspal workshop 360° (walkable)
  const yardConcrete = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 0.12, 28.4),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  yardConcrete.position.set(0, -0.06, -0.5);
  yardConcrete.userData.walkable = true;
  group.add(yardConcrete);
  walkableObjects.push(yardConcrete);

  // Area apron servis depan bengkel lebih gelap + garis keselamatan kuning
  const serviceApron = new THREE.Mesh(
    new THREE.BoxGeometry(20.6, 0.04, 10.6),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  serviceApron.position.set(0, 0.02, 2.2);
  serviceApron.userData.walkable = true;
  group.add(serviceApron);
  walkableObjects.push(serviceApron);

  const safetyYellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  [
    [0, 7.45, 20.6, 0.2],
    [-10.2, 2.2, 0.2, 10.6],
    [10.2, 2.2, 0.2, 10.6],
  ].forEach(([sx, sz, sw, sd]) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.02, sd), safetyYellowMat);
    line.position.set(sx, 0.055, sz);
    group.add(line);
  });

  // Pagar Bengkel Keliling 360° (gaya industrial baja)
  group.add(
    buildPerimeterFence({
      minX: -15.6,
      maxX: 15.6,
      minZ: -14.6,
      maxZ: 13.4,
      gateHalfWidth: 2.8,
      height: 1.72,
      baseHex: 0x475569,
      railHex: 0xf97316,
      pillarHex: 0x334155,
      style: 'industrial',
    })
  );

  // --- BANGUNAN BENGKEL INDUSTRIAL BERATAP MIRING (MONO-PITCH) + ROLLING DOOR + KANOPI SERVIS ---
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xd6d3d1 });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const accentOrangeMat = new THREE.MeshLambertMaterial({ color: 0xea580c });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

  // Badan bangunan bengkel
  const body = new THREE.Mesh(new THREE.BoxGeometry(19.0, 4.8, 6.6), wallMat);
  body.position.set(0, 2.4, -6.7);
  group.add(body);

  // Strip oranye keselamatan mengelilingi fasad bangunan
  const stripeBand = new THREE.Mesh(new THREE.BoxGeometry(19.14, 0.34, 6.74), accentOrangeMat);
  stripeBand.position.set(0, 4.35, -6.7);
  group.add(stripeBand);

  // Atap miring tunggal (mono-pitch) industrial
  const monoRoof = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.26, 7.8), roofMat);
  monoRoof.position.set(0, 5.28, -6.6);
  monoRoof.rotation.x = -0.14;
  group.add(monoRoof);

  // 2 Pintu Gulung (Rolling Door) bergaris horizontal: kiri terbuka penuh, kanan terbuka setengah
  // Diposisikan bersih di depan bidang fasad body (z = -3.40) dengan selisih >= 0.06m agar 0 z-fighting
  function buildRollingDoor(x, openRatio = 0.85) {
    const rd = new THREE.Group();
    rd.position.set(x, 0, -3.3);

    // Bingkai baja pintu gulung (menancap rapi ke dinding -3.40 dan menonjol ke depan)
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, 0.26), steelMat);
    frameTop.position.set(0, 3.45, -0.02);
    rd.add(frameTop);
    [-2.2, 2.2].forEach((fx) => {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.5, 0.26), steelMat);
      side.position.set(fx, 1.75, -0.02);
      rd.add(side);
    });

    // Ruang bay dalam gelap-hangat di balik rolling door (world z = -3.34, bersih +0.06m di depan fasad -3.40)
    const bayBack = new THREE.Mesh(
      new THREE.PlaneGeometry(4.15, 3.28),
      new THREE.MeshLambertMaterial({ color: 0x1e293b, side: THREE.FrontSide })
    );
    bayBack.position.set(0, 1.7, -0.04);
    rd.add(bayBack);

    // Daun pintu gulung bergaris (world z = -3.28..-3.20, bersih +0.06m di depan bayBack)
    const closedHeight = Math.max(0.55, 3.3 * (1 - openRatio));
    const slatCount = Math.max(3, Math.round(closedHeight / 0.24));
    const slatH = closedHeight / slatCount;
    for (let i = 0; i < slatCount; i += 1) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(4.14, slatH - 0.03, 0.08),
        new THREE.MeshLambertMaterial({ color: i % 2 === 0 ? 0x94a3b8 : 0x64748b })
      );
      slat.position.set(0, 3.32 - (i + 0.5) * slatH, 0.06);
      rd.add(slat);
    }

    return rd;
  }

  group.add(buildRollingDoor(-4.5, 0.86)); // Terbuka hampir penuh
  group.add(buildRollingDoor(4.5, 0.45)); // Terbuka setengah

  // Kanopi Servis Industrial menonjol ke halaman depan + 4 tiang baja + lampu servis
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.2, 3.6), steelMat);
  canopy.position.set(0, 3.92, -1.65);
  canopy.rotation.x = 0.08;
  group.add(canopy);

  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(19.7, 0.14, 0.16), accentOrangeMat);
  canopyTrim.position.set(0, 3.76, 0.14);
  group.add(canopyTrim);

  [-9.2, -3.1, 3.1, 9.2].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 0.24), steelMat);
    col.position.set(px, 1.92, 0.02);
    group.add(col);
  });

  // Papan Fasad Besar Bengkel
  const wsSignTex = createSignBoardTexture({
    title: '🛠️ BENGKEL & GARASI NUSANTARA',
    subtitle: 'PULAU SULAWESI • REFERENSI RAMBU & OTOMOTIF',
    bgHex: '#1c1917',
    borderHex: '#f97316',
    width: 1024,
    height: 224,
  });
  disposables.push(wsSignTex);
  const wsSignFace = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 1.48),
    new THREE.MeshBasicMaterial({ map: wsSignTex })
  );
  wsSignFace.position.set(0, 5.1, -3.2);
  group.add(wsSignFace);

  // --- KENDARAAN LOW-POLY: MOBIL SERVIS (KIRI) & MOTOR SERVIS (KANAN) ---
  const carGroup = new THREE.Group();
  carGroup.position.set(-5.5, 0, 2.4);
  carGroup.rotation.y = 0.22;
  const carBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.72, 3.7),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  carBody.position.y = 0.68;
  carGroup.add(carBody);
  const carCabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.82, 0.62, 1.85),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  carCabin.position.set(0, 1.32, -0.18);
  carGroup.add(carCabin);
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  [
    [-1.08, -1.15],
    [1.08, -1.15],
    [-1.08, 1.15],
    [1.08, 1.15],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.36, wz);
    carGroup.add(wheel);
  });
  group.add(carGroup);

  // Sepeda Motor Low-Poly di sisi kanan halaman servis
  const bikeGroup = new THREE.Group();
  bikeGroup.position.set(5.8, 0, 2.45);
  bikeGroup.rotation.y = -0.35;
  const bikeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.56, 1.55),
    new THREE.MeshLambertMaterial({ color: 0x2563eb })
  );
  bikeFrame.position.y = 0.72;
  bikeGroup.add(bikeFrame);
  const bikeSeat = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.16, 0.78),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  bikeSeat.position.set(0, 1.04, -0.15);
  bikeGroup.add(bikeSeat);
  const handleBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.08, 0.08),
    new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
  );
  handleBar.position.set(0, 1.16, 0.55);
  bikeGroup.add(handleBar);
  [-0.65, 0.65].forEach((wz) => {
    const bw = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 10), wheelMat);
    bw.rotation.z = Math.PI / 2;
    bw.position.set(0, 0.34, wz);
    bikeGroup.add(bw);
  });
  group.add(bikeGroup);

  // Kerucut keselamatan oranye di halaman servis
  const coneMat = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  [
    [-8.6, 5.2],
    [8.6, 5.2],
    [-2.4, 4.8],
  ].forEach(([cx, cz]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 7), coneMat);
    cone.position.set(cx, 0.31, cz);
    group.add(cone);
  });

  // --- TIANG RAMBU LALU LINTAS DI HALAMAN DEPAN (ciri khas koleksi Rambu & Otomotif) ---
  function buildTrafficSignPost(x, z, kind) {
    const postGroup = new THREE.Group();
    postGroup.position.set(x, 0, z);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.075, 3.1, 8),
      new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
    );
    pole.position.y = 1.55;
    postGroup.add(pole);

    if (kind === 'warning') {
      // Rambu Peringatan Belah Ketupat Kuning
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.95, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
      );
      plate.position.set(0, 2.75, 0);
      plate.rotation.z = Math.PI / 4;
      postGroup.add(plate);
    } else if (kind === 'prohibit') {
      // Rambu Larangan Bulat Merah-Putih
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.08, 14),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.set(0, 2.75, 0);
      postGroup.add(disc);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.16, 0.12),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      bar.position.set(0, 2.75, 0);
      postGroup.add(bar);
    } else {
      // Rambu Petunjuk Hijau
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.72, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 })
      );
      board.position.set(0, 2.75, 0);
      postGroup.add(board);
    }
    return postGroup;
  }

  group.add(buildTrafficSignPost(-8.2, 8.6, 'warning'));
  group.add(buildTrafficSignPost(8.2, 8.6, 'prohibit'));
  group.add(buildTrafficSignPost(-11.4, 3.8, 'guide'));

  // Rak perkakas dekoratif di sisi kiri koridor bengkel
  const toolRack = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.0, 0.7),
    new THREE.MeshLambertMaterial({ color: 0xb91c1c })
  );
  toolRack.position.set(-7.4, 1.0, -2.55);
  group.add(toolRack);

  // --- INTERAKTIF 1 (AREA SERVIS TENGAH): Meja Kerja / Papan Referensi Bengkel (3 Tab + CCL + Admin) ---
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-1.4, 0, -2.35);

  const benchBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 0.92, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 })
  );
  benchBase.position.y = 0.46;
  benchGroup.add(benchBase);

  const benchTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.26, 0.12, 1.32),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
  );
  benchTop.position.y = 0.96;
  benchGroup.add(benchTop);

  const refTex = createSignBoardTexture({
    title: '🛠️ REFERENSI BENGKEL & RAMBU',
    subtitle: 'Otomotif • Rambu Lalu Lintas • CCL & 3 Tab',
    bgHex: '#1c1917',
    borderHex: '#f97316',
    width: 768,
    height: 360,
  });
  disposables.push(refTex);
  const refBoardBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.44, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  refBoardBack.position.set(0, 1.88, -0.42);
  benchGroup.add(refBoardBack);

  const refBoardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.28),
    new THREE.MeshStandardMaterial({
      map: refTex,
      roughness: 0.38,
      emissive: 0xf97316,
      emissiveIntensity: 0.14,
    })
  );
  refBoardFace.position.set(0, 1.88, -0.31);
  benchGroup.add(refBoardFace);

  const benchPill = createFloatingPillSprite('🛠️ Meja Kerja & Referensi Bengkel (3 Tab)', '#fb923c', 4.2, 0.78);
  benchPill.position.set(0, 3.05, 0);
  benchPill.userData = { baseY: 3.05, phase: 0.4 };
  benchGroup.add(benchPill);
  floatingSprites.push(benchPill);
  disposables.push(benchPill.material.map);

  const benchObj = registerFacilityInteractive(benchGroup, {
    id: 'bengkel-meja-referensi',
    type: 'facility-board',
    boardKey: 'sulawesi-bengkel',
    initialTab: 'house',
    label: '🛠️ Meja Kerja & Papan Referensi Bengkel (3 Tab)',
    highlightColor: 0xf97316,
  });
  group.add(benchObj);
  interactiveObjects.push(benchObj);

  // --- INTERAKTIF 2 (KANAN AREA SERVIS): Lemari Perkakas Pin → tab 📌 Pin Saya ---
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(5.4, 0, -2.35);

  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 2.05, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  cabBody.position.y = 1.025;
  cabinetGroup.add(cabBody);

  // 4 garis laci perkakas perak
  const drawerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 });
  [0.42, 0.85, 1.28, 1.7].forEach((dy) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.1), drawerMat);
    handle.position.set(0, dy, 0.49);
    cabinetGroup.add(handle);
  });

  const cabSignTex = createSignBoardTexture({
    title: '📌 LEMARI PERKAKAS PIN',
    subtitle: 'Simpan Catatan Teknis Pribadi',
    bgHex: '#2e1065',
    borderHex: '#c084fc',
    width: 512,
    height: 176,
  });
  disposables.push(cabSignTex);
  const cabSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 0.66),
    new THREE.MeshStandardMaterial({ map: cabSignTex, roughness: 0.38 })
  );
  cabSign.position.set(0, 2.48, 0.12);
  cabinetGroup.add(cabSign);

  const cabPill = createFloatingPillSprite('📌 Lemari Perkakas Pin (Pin Saya)', '#c084fc', 3.7, 0.72);
  cabPill.position.set(0, 3.25, 0);
  cabPill.userData = { baseY: 3.25, phase: 1.7 };
  cabinetGroup.add(cabPill);
  floatingSprites.push(cabPill);
  disposables.push(cabPill.material.map);

  const cabinetObj = registerFacilityInteractive(cabinetGroup, {
    id: 'bengkel-lemari-pin',
    type: 'facility-pin',
    boardKey: 'sulawesi-bengkel',
    initialTab: 'pins',
    label: '📌 Lemari Perkakas Pin Bengkel (Pin Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(cabinetObj);
  interactiveObjects.push(cabinetObj);

  // --- INTERAKTIF 3: Gerbang Keluar Bengkel → Pulau Sulawesi ---
  const exitGate = buildExitGateProp({
    z: 13.4,
    title: '🛠️ GERBANG BENGKEL & GARASI',
    subtitle: 'Pulau Sulawesi • Klik untuk Kembali ke Pulau Sulawesi',
    pillLabel: '🏝️ Gerbang Keluar ke Pulau Sulawesi',
    targetIslandId: 'sulawesi',
    pillarHex: 0x334155,
    accentHex: '#f97316',
    accentInt: 0xf97316,
    archHex: 0x1e293b,
    disposables,
    floatingSprites,
  });
  group.add(exitGate);
  interactiveObjects.push(exitGate);

  // Pos Transit Pelabuhan di sisi luar pagar kanan Bengkel Sulawesi (menuju Spot Dermaga & Mercusuar)
  const workshopTransitPortal = buildFacilityTransitPortal({
    id: 'facility-transit-bengkel-dermaga',
    x: 18.0,
    z: -5.8,
    rotationY: -Math.PI / 2,
    title: '⚓ POS TRANSIT PELABUHAN',
    subtitle: 'Menuju Spot Dermaga & Mercusuar Nusantara',
    pillLabel: '⚓ Transit Spot Dermaga',
    transitTarget: 'spot-dermaga',
    accentHex: '#f97316',
    accentInt: 0xf97316,
    disposables,
    floatingSprites,
  });
  group.add(workshopTransitPortal);
  interactiveObjects.push(workshopTransitPortal);

  // Midground 360° + Jalan aspal keluar melengkung menuju perbukitan
  group.add(
    buildFacilityMidgroundAndRoad({
      gateZ: 13.4,
      style: 'kota',
      roadHex: 0x64748b,
      curbHex: 0xcbd5e1,
    })
  );

  return {
    group,
    update(elapsedTime) {
      if (workshopTransitPortal.userData.beaconMesh) {
        workshopTransitPortal.userData.beaconMesh.rotation.y = elapsedTime * 1.5;
      }
      for (const sp of floatingSprites) {
        if (sp.userData?.baseY !== undefined) {
          sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + (sp.userData.phase || 0)) * 0.08;
        }
      }
    },
    dispose() {
      disposables.forEach((tex) => tex?.dispose?.());
    },
  };
}

/* ============================================================================
 * Penanda Tap-to-Go & Pion Pemain khusus Scene Fasilitas Publik
 * ============================================================================ */

function createFacilityTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.44, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 14),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.y = 0.01;
  group.add(dot);

  group.visible = false;
  return group;
}

function createFacilityPlayerPion() {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 22), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.06;
  group.add(baseRing);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.6,
    roughness: 0.25,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
  crystal.position.y = 0.96;
  group.add(crystal);

  group.userData = { baseRing, ringMat, crystal, crystalMat };
  return group;
}

/* ============================================================================
 * Factory Utama: Scene Terisolasi untuk ke-4 Fasilitas Publik Skala Penuh
 * ============================================================================ */

export function createFacilitiesScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbeafe);
  scene.fog = new THREE.FogExp2(0xdbeafe, 0.0038);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    380
  );
  camera.rotation.order = 'YXZ';

  // Sky Dome prosedural terisolasi khusus Fasilitas Publik
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: createFacilitySkyDomeTexture('#2563eb', '#60a5fa', '#dbeafe'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), skyDomeMat);
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  // Taburan bintang statis malam (0 animasi per-frame, tersembunyi di Siang/Sore & Mode Atas)
  const starField = createStaticStarField(280, 165, 2441);
  starField.renderOrder = -6;
  scene.add(starField);

  // Cincin Panorama Horizon 360° (`horizon-ring.js`), otomatis sembunyi di Mode Atas
  const horizonRing = createHorizonRing();
  horizonRing.mesh.visible = false;
  scene.add(horizonRing.mesh);

  // Pencahayaan terisolasi (di-reset penuh setiap berpindah fasilitas)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 0.94);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.48);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.22);
  sunLight.position.set(20, 28, 14);
  scene.add(sunLight);

  // Lentera halaman & pencahayaan hangat malam/senja bersama (tanpa shadow map, 0 beban per-frame)
  const facilityNightRig = new THREE.Group();
  facilityNightRig.name = 'facility-night-lantern-rig';
  facilityNightRig.visible = false;

  const lanternPostMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const facilityLanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.16,
    roughness: 0.25,
  });
  [
    [-3.8, 11.4],
    [3.8, 11.4],
    [-6.6, 2.0],
    [6.6, 2.0],
  ].forEach(([lx, lz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6), lanternPostMat);
    post.position.set(lx, 1.1, lz);
    facilityNightRig.add(post);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 6), lanternPostMat);
    cap.position.set(lx, 2.46, lz);
    facilityNightRig.add(cap);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), facilityLanternMat);
    orb.position.set(lx, 2.24, lz);
    facilityNightRig.add(orb);
  });

  const corridorWarmLight = new THREE.PointLight(0xffd28a, 0, 28);
  corridorWarmLight.position.set(0, 3.8, 0.2);
  facilityNightRig.add(corridorWarmLight);

  const plazaWarmLight = new THREE.PointLight(0xffd494, 0, 24);
  plazaWarmLight.position.set(0, 3.4, 9.6);
  facilityNightRig.add(plazaWarmLight);
  scene.add(facilityNightRig);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];

  const builders = {
    'bali-sekolah': buildSchoolFacility(walkableObjects, interactiveObjects),
    'bali-pasar': buildMarketFacility(walkableObjects, interactiveObjects),
    'bali-balai-latihan': buildTrainingHallFacility(walkableObjects, interactiveObjects),
    'sulawesi-bengkel': buildWorkshopFacility(walkableObjects, interactiveObjects),
  };

  const facilityFills = {};
  Object.entries(builders).forEach(([facilityId, entry]) => {
    const fill = createFacilityOutdoorFill(facilityId);
    entry.group.add(fill);
    facilityFills[facilityId] = fill;
    scene.add(entry.group);
  });

  const tapMarker = createFacilityTapMarker();
  scene.add(tapMarker);

  const playerPion = createFacilityPlayerPion();
  scene.add(playerPion);

  // 4 Portal Navigasi Ikonik Bersama (Bulan, Planet, Balon Angkasa, Ujung Jalan)
  const navPortals = buildFacilityNavigationPortals(interactiveObjects);
  navPortals.container.visible = false;
  scene.add(navPortals.container);

  // 5 Lambang Portal Elemen Pulau Maluku di ujung horizon 4 arah mata angin + Andromeda di zenith (v2.3)
  const elementHorizonPortals = createElementHorizonPortals(interactiveObjects);
  elementHorizonPortals.setVisible(false);
  scene.add(elementHorizonPortals.container);

  // Megastruktur Samar Penunjuk Arah Utara (`z = -142`, bebas kolisi & raycaster — v2.8.0)
  const northMegastructure = createNorthMegastructure();
  northMegastructure.setVisible(false);
  scene.add(northMegastructure.container);

  // Sistem Musim & Cuaca Prosedural Ringan (1 draw call THREE.Points — v2.8.0)
  const weatherEffect = createSceneWeatherEffect(scene);

  // Properti 3D Perburuan Harta Karun modular khusus Scene Fasilitas Publik
  const treasureProps = createTreasurePropManager(
    scene,
    interactiveObjects,
    registerFacilityInteractive
  );

  // Properti 3D Portabel Perburuan 13 Benda Anomali (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(
    scene,
    interactiveObjects,
    registerFacilityInteractive
  );

  // Properti 3D Portabel Suaka Yantra Tahap 3 (v2.6 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(
    scene,
    interactiveObjects,
    registerFacilityInteractive
  );

  // 3 Gerbang Navigasi Pulau: ↩ Peta 3D Pulau & ◀ / ▶ Pindah Spot Melingkar 360° (v2.6.3)
  const islandNavPortals = createIslandNavPortals(
    scene,
    interactiveObjects,
    registerFacilityInteractive,
    { prefix: 'facility' }
  );

  let activeFacilityId = 'bali-sekolah';
  let isTopView = false;
  let isFacilityVisible = false;
  let isStarFieldAllowed = false;

  function syncHorizonVisibility() {
    horizonRing.mesh.visible = isFacilityVisible && !isTopView;
    starField.visible = isFacilityVisible && isStarFieldAllowed && !isTopView;
    elementHorizonPortals.setVisible(isFacilityVisible);
    elementHorizonPortals.setTopViewMode(isTopView);
    northMegastructure.setVisible(isFacilityVisible);
    northMegastructure.setTopViewMode(isTopView);
  }

  function setTopViewMode(nextTopView) {
    isTopView = Boolean(nextTopView);
    syncHorizonVisibility();
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isTopView = Boolean(isDroneView);
    syncHorizonVisibility();

    playerPion.position.set(x, floorY, z);
    const ud = playerPion.userData;
    if (isDroneView) {
      ud.ringMat.opacity = 0.92;
      ud.crystalMat.opacity = 0.92;
      playerPion.scale.setScalar(1.25);
    } else {
      ud.ringMat.opacity = 0.55;
      ud.crystalMat.opacity = 0.45;
      playerPion.scale.setScalar(0.9);
    }
  }

  function setSchoolLockerState(isLoggedIn) {
    builders['bali-sekolah']?.setSchoolLockerState?.(Boolean(isLoggedIn));
  }

  /**
   * Mengaktifkan tepat 1 Fasilitas Publik & mereset penuh atmosfer (sky, fog, lighting, horizon-ring, siklus waktu).
   */
  function setActiveFacility(facilityId, { isLoggedIn = false, timePhase = 'siang' } = {}) {
    const cfg = getFacilityConfig(facilityId) || FACILITY_CONFIGS['bali-sekolah'];
    activeFacilityId = cfg.id;
    isFacilityVisible = true;

    for (const [id, entry] of Object.entries(builders)) {
      entry.group.visible = id === activeFacilityId;
    }

    const atm = cfg.atmosphere;
    const activePhase = normalizeTimePhase(timePhase);
    const useTimeCycleOverride =
      isFacilityTimeCycleEligible(cfg.id) && (activePhase === 'sore' || activePhase === 'malam');

    if (useTimeCycleOverride) {
      const preset = TIME_CYCLE_PRESETS[activePhase];
      const prevSkyMap = skyDomeMat.map;
      skyDomeMat.map = createTriStopSkyTexture(preset.skyTop, preset.skyMid, preset.skyHorizon);
      skyDomeMat.needsUpdate = true;
      prevSkyMap?.dispose();

      scene.background.set(preset.fogHex);
      scene.fog.color.set(preset.fogHex);
      scene.fog.density = atm.fogDensity * preset.fogDensityScale;

      hemiLight.color.setHex(preset.hemiSky);
      hemiLight.groundColor.setHex(preset.hemiGround);
      hemiLight.intensity = preset.hemiIntensity;

      ambientLight.color.setHex(preset.ambientColor);
      ambientLight.intensity = preset.ambientIntensity;

      sunLight.color.setHex(preset.sunColor);
      sunLight.intensity = preset.sunIntensity;
      sunLight.position.set(preset.sunPos[0], preset.sunPos[1], preset.sunPos[2]);

      horizonRing.setTheme(cfg.horizonTheme || 'kota', activePhase);
      northMegastructure.applyAtmosphere({
        timePhase: activePhase,
        fogColor: scene.fog.color,
      });
      isStarFieldAllowed = preset.starsVisible;

      const f = preset.nightLightFactor;
      facilityNightRig.visible = true;
      facilityLanternMat.emissiveIntensity = 0.42 + f * 1.05;
      corridorWarmLight.intensity = 0.65 + f * 1.45;
      plazaWarmLight.intensity = 0.55 + f * 1.15;
    } else {
      const prevSkyMap = skyDomeMat.map;
      skyDomeMat.map = createFacilitySkyDomeTexture(atm.skyTop, atm.skyMid, atm.skyHorizon);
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

      horizonRing.setTheme(cfg.horizonTheme || 'kota', 'siang');
      northMegastructure.applyAtmosphere({
        timePhase: 'siang',
        fogColor: scene.fog.color,
      });
      isStarFieldAllowed = false;
      facilityNightRig.visible = true;
      facilityLanternMat.emissiveIntensity = 0.16;
      corridorWarmLight.intensity = 0;
      plazaWarmLight.intensity = 0;
    }

    navPortals.container.visible = true;
    syncHorizonVisibility();

    if (activeFacilityId === 'bali-sekolah') {
      setSchoolLockerState(isLoggedIn);
    }

    tapMarker.visible = false;
    return cfg;
  }

  function hideAll() {
    isFacilityVisible = false;
    isStarFieldAllowed = false;
    for (const entry of Object.values(builders)) {
      entry.group.visible = false;
    }
    navPortals.container.visible = false;
    facilityNightRig.visible = false;
    corridorWarmLight.intensity = 0;
    plazaWarmLight.intensity = 0;
    horizonRing.mesh.visible = false;
    starField.visible = false;
    elementHorizonPortals.setVisible(false);
    northMegastructure.setVisible(false);
    weatherEffect.setWeather({ active: false });
    tapMarker.visible = false;
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
    islandNavPortals.configure({ visible: false });
  }

  function update(elapsedTime, delta = 0.016, { isIdle = false } = {}) {
    const active = builders[activeFacilityId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta);
    }

    if (navPortals.container.visible) {
      navPortals.update(elapsedTime);
    }

    elementHorizonPortals.update(elapsedTime);
    northMegastructure.update(elapsedTime, { isIdle });
    weatherEffect.update(delta, elapsedTime, camera, { isIdle });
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
    horizonRing.dispose();
    elementHorizonPortals.dispose();
    northMegastructure.dispose();
    weatherEffect.dispose();
    navPortals.dispose();
    treasureProps.dispose();
    anomalyProp.dispose();
    yantraProp.dispose();
    islandNavPortals.dispose();
    Object.values(facilityFills).forEach((fill) => disposeFacilityOutdoorFill(fill));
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
      skyRadius: 182,
      getSkyObjects: () => [skyDome],
      getStarObjects: () => [starField],
      getTintMaterials: () => [horizonRing.mesh.material],
    },
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setPlayerPionPosition,
    setTopViewMode,
    setActiveFacility,
    setSchoolLockerState,
    setTreasureDisplay: treasureProps.setDisplay,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    setYantraDisplay: yantraProp.setDisplay,
    getYantraWorldPosition: yantraProp.getWorldPosition,
    setIslandNavPortals: islandNavPortals.configure,
    setNorthLandmark: northMegastructure.setLandmark,
    setWeatherEffect: weatherEffect.setWeather,
    hideAll,
    update,
    dispose,
  };
}
