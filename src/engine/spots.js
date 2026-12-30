/**
 * 3 Scene Spot Persinggahan 3D (Jembatan Visual — 0 Biaya DB) untuk Rumah Memori 3D (Fase v1.4.7 Gelombang 2).
 *
 * Prinsip Desain:
 * - Bukan rumah milik user & 0 baca/tulis Firestore saat masuk.
 * - Menggunakan geometri dasar Three.js + CanvasTexture prosedural (tanpa .glb, tanpa shadow map berat).
 * - Memiliki THREE.Scene & THREE.PerspectiveCamera tersendiri agar atmosfer (sky, fog, cahaya,
 *   visibilitas grup 3D, dan batas gerak kamera) selalu terisolasi bersih dari Scene Rumah maupun Peta Pulau Bali.
 *
 * Daftar 3 Spot Persinggahan:
 * 1. `spot-dermaga`     — Dermaga & Perahu Nelayan (Selat Bali)
 * 2. `spot-kapal-selam` — Dek Observasi Kapal Selam (Perspektif Bawah Laut)
 * 3. `spot-airship`     — Dek Airship di Atas Awan (Perspektif Pegunungan)
 */

import * as THREE from 'three';
import { createTreasurePropManager } from './treasure-props.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';
import { createAnomalyPropManager } from '../game/anomaly-prop.js';
import { createYantraSafePropManager } from '../game/yantra-safe-prop.js';
import { createElementHorizonPortals } from './element-horizon.js';
import { createNorthMegastructure } from './north-megastructure.js';
import { createSceneWeatherEffect } from './weather-system.js';
import { attachWaterMotion } from './ambient/water.js';
import { createSpotOutdoorFill, disposeSpotOutdoorFill } from './ambient/spot-fill.js';
import { createIslandNavPortals } from './island-portals.js';
import {
  TIME_CYCLE_PRESETS,
  createStaticStarField,
  createTriStopSkyTexture,
  isSpotTimeCycleEligible,
  normalizeTimePhase,
} from './time-cycle.js';

export const SPOT_CONFIGS = Object.freeze({
  'spot-dermaga': {
    id: 'spot-dermaga',
    name: 'Spot Dermaga — Selat Bali',
    shortName: 'Spot Dermaga',
    emoji: '⚓',
    kind: 'Rute Laut',
    subtitle: 'Spot Persinggahan 3D • Selat Bali • 0 Biaya DB',
    accentHex: '#06b6d4',
    boardTitle: 'Papan Info Dermaga',
    boardLocation: 'Spot Dermaga • Selat Bali',
    boardAccentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    boardDescription:
      'Catat & sematkan Pin Pribadi Anda di Dermaga Selat Bali sebagai jangkar memori perjalanan laut.',
    atmosphere: {
      skyTop: '#0284c7',
      skyMid: '#38bdf8',
      skyHorizon: '#bae6fd',
      fogHex: '#bae6fd',
      fogDensity: 0.008,
      stars: false,
      hemiSky: 0xe0f2fe,
      hemiGround: 0x0e7490,
      hemiIntensity: 0.96,
      ambientColor: 0xffffff,
      ambientIntensity: 0.48,
      sunColor: 0xfffbeb,
      sunIntensity: 1.24,
      sunPos: [20, 28, 14],
    },
    camera: {
      startPosition: new THREE.Vector3(0, 1.7, 7.4),
      startYaw: 0,
      startPitch: -0.04,
      eyeHeight: 1.7,
      walkBounds: { minX: -5.2, maxX: 5.2, minZ: -10.8, maxZ: 9.6 },
      dronePosition: new THREE.Vector3(0, 16.5, 19.5),
      droneYaw: 0,
      dronePitch: -0.62,
      droneBounds: { minX: -18, maxX: 18, minZ: -14, maxZ: 24 },
      colliders: [],
    },
    treasureAnchors: [
      { id: 'dermaga-ujung-kiri', position: [-4.6, 0.04, -10.2], areaLabel: 'sudut kiri anjungan ujung dermaga menghadap mercusuar', mountStyle: 'ground' },
      { id: 'dermaga-ujung-kanan', position: [4.8, 0.04, -9.8], areaLabel: 'sudut kanan ujung dermaga dekat kapal selam', mountStyle: 'ground' },
      { id: 'dermaga-tengah-kanan', position: [3.4, 0.04, 1.4], areaLabel: 'sisi kanan tengah papan dermaga', mountStyle: 'ground' },
      { id: 'dermaga-dekat-gerbang', position: [-3.2, 0.04, 8.2], areaLabel: 'sisi kiri dekat gerbang darat dermaga', mountStyle: 'ground' },
      { id: 'dermaga-perahu-mini', position: [-8.4, -0.56, -3.2], areaLabel: 'mengapung di laut sebelah kiri dermaga di atas perahu kayu mini', mountStyle: 'boat' },
      { id: 'dermaga-balon-laut', position: [8.2, 4.5, -4.8], areaLabel: 'melayang di langit kanan dermaga bersama balon mini', mountStyle: 'balloon' },
    ],
  },
  'spot-kapal-selam': {
    id: 'spot-kapal-selam',
    name: 'Spot Kapal Selam — Laut Dalam',
    shortName: 'Spot Kapal Selam',
    emoji: '🤿',
    kind: 'Rute Laut Dalam',
    subtitle: 'Spot Persinggahan 3D • Perspektif Bawah Laut • 0 Biaya DB',
    accentHex: '#14b8a6',
    boardTitle: 'Papan Observasi Kapal Selam',
    boardLocation: 'Spot Kapal Selam • Perairan Dalam',
    boardAccentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
    boardDescription:
      'Catat & sematkan Pin Pribadi Anda di ruang observasi kapal selam untuk menandai jalur kubah bawah air.',
    atmosphere: {
      skyTop: '#021526',
      skyMid: '#073b5c',
      skyHorizon: '#062c43',
      fogHex: '#062c43',
      fogDensity: 0.013,
      stars: false,
      hemiSky: 0x38bdf8,
      hemiGround: 0x082f49,
      hemiIntensity: 0.82,
      ambientColor: 0x7dd3fc,
      ambientIntensity: 0.38,
      sunColor: 0x38bdf8,
      sunIntensity: 0.78,
      sunPos: [0, 26, -6],
    },
    camera: {
      startPosition: new THREE.Vector3(0, 1.7, 4.4),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: { minX: -5.1, maxX: 5.1, minZ: -4.2, maxZ: 6.2 },
      dronePosition: new THREE.Vector3(0, 13.8, 16.8),
      droneYaw: 0,
      dronePitch: -0.52,
      droneBounds: { minX: -16, maxX: 16, minZ: -12, maxZ: 22 },
      colliders: [],
    },
    treasureAnchors: [
      { id: 'sub-konsol-kiri', position: [-4.2, 0.04, -3.8], areaLabel: 'sudut kiri depan dekat jendela panorama kapal selam', mountStyle: 'ground' },
      { id: 'sub-konsol-kanan', position: [4.2, 0.04, -3.8], areaLabel: 'sudut kanan depan dekat lampu sorot kapal selam', mountStyle: 'ground' },
      { id: 'sub-belakang-kiri', position: [-4.0, 0.04, 5.2], areaLabel: 'sudut kiri belakang dek kapal selam', mountStyle: 'ground' },
      { id: 'sub-tengah-kanan', position: [4.1, 0.04, 0.6], areaLabel: 'sisi kanan tengah dek observasi kapal selam', mountStyle: 'ground' },
      { id: 'sub-tebing-luar', position: [0.0, 1.8, -8.8], areaLabel: 'tepat di luar kaca panorama depan di tepi tebing palung laut', mountStyle: 'cliff' },
    ],
  },
  'spot-airship': {
    id: 'spot-airship',
    name: 'Spot Airship — Cakrawala Gunung',
    shortName: 'Spot Airship',
    emoji: '🛩️',
    kind: 'Rute Udara',
    subtitle: 'Spot Persinggahan 3D • Perspektif Pegunungan • 0 Biaya DB',
    accentHex: '#38bdf8',
    boardTitle: 'Papan Navigasi Airship',
    boardLocation: 'Spot Airship • Lautan Awan & Pegunungan',
    boardAccentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    boardDescription:
      'Catat & sematkan Pin Pribadi Anda di papan navigasi Airship sebagai penanda jalur udara & gua pegunungan.',
    atmosphere: {
      skyTop: '#1d4ed8',
      skyMid: '#60a5fa',
      skyHorizon: '#fef3c7',
      fogHex: '#dbeafe',
      fogDensity: 0.007,
      stars: false,
      hemiSky: 0xe0f2fe,
      hemiGround: 0xfde68a,
      hemiIntensity: 0.98,
      ambientColor: 0xffffff,
      ambientIntensity: 0.5,
      sunColor: 0xfff7ed,
      sunIntensity: 1.3,
      sunPos: [20, 28, 14],
    },
    camera: {
      startPosition: new THREE.Vector3(0, 1.7, 5.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.7,
      walkBounds: { minX: -4.8, maxX: 4.8, minZ: -6.6, maxZ: 7.2 },
      dronePosition: new THREE.Vector3(0, 22.0, 23.0),
      droneYaw: 0,
      dronePitch: -0.56,
      droneBounds: { minX: -20, maxX: 20, minZ: -16, maxZ: 28 },
      colliders: [],
    },
    treasureAnchors: [
      { id: 'airship-haluan-kiri', position: [-3.8, 0.04, -5.8], areaLabel: 'sisi kiri haluan dek airship dekat kemudi', mountStyle: 'ground' },
      { id: 'airship-haluan-kanan', position: [3.8, 0.04, -5.6], areaLabel: 'sisi kanan haluan airship menghadap pegunungan', mountStyle: 'ground' },
      { id: 'airship-buritan-kiri', position: [-3.9, 0.04, 6.0], areaLabel: 'sudut kiri buritan dek airship', mountStyle: 'ground' },
      { id: 'airship-buritan-kanan', position: [3.9, 0.04, 6.0], areaLabel: 'sudut kanan buritan dekat baling-baling airship', mountStyle: 'ground' },
      { id: 'airship-balon-kanan', position: [8.0, 3.6, -2.4], areaLabel: 'melayang di luar sisi kanan dek airship bersama balon mini', mountStyle: 'balloon' },
      { id: 'airship-tebing-haluan', position: [-6.6, 2.0, -8.8], areaLabel: 'di tepi horizon kiri haluan menghadap lereng pegunungan', mountStyle: 'cliff' },
    ],
  },
});

export const SPOT_LIST = Object.freeze(Object.values(SPOT_CONFIGS));

export function isValidSpotId(raw) {
  return Object.prototype.hasOwnProperty.call(
    SPOT_CONFIGS,
    String(raw || '').trim().toLowerCase()
  );
}

export function getSpotConfig(spotId) {
  const clean = String(spotId || '').trim().toLowerCase();
  return SPOT_CONFIGS[clean] || null;
}

/**
 * Tekstur Sky Dome vertikal halus untuk Spot Persinggahan (Zero-Upload).
 */
function createSpotSkyDomeTexture(topHex, midHex, horizonHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(0.56, horizonHex);
  grad.addColorStop(1.0, horizonHex);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tekstur pil label melayang di atas objek 3D interaktif Spot.
 */
function createSpotLabelTexture(text, accentColor = '#38bdf8') {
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 31px "Segoe UI Emoji", "Apple Color Emoji", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text || '').slice(0, 34), canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSpotLabelSprite(text, accentColor = '#38bdf8', scaleX = 3.6, scaleY = 0.72, fog = false) {
  const mat = new THREE.SpriteMaterial({
    map: createSpotLabelTexture(text, accentColor),
    transparent: true,
    depthWrite: false,
    fog,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

/**
 * Tekstur papan informasi / navigasi prosedural (CanvasTexture).
 */
function createSpotBoardTexture(title, subtitle, accentHex = '#a855f7') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.fillStyle = accentHex;
  ctx.font = '700 26px "Segoe UI Emoji", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('📌 PIN PRIBADI SAYA', canvas.width / 2, 74);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 36px system-ui, sans-serif';
  ctx.fillText(title, canvas.width / 2, 152);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 212);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Klik untuk membuka catatan & tautan', canvas.width / 2, 266);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Tekstur belang prosedural untuk balon udara / badan airship.
 */
function createStripedCanvasTexture(colors) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const w = canvas.width / colors.length;
  colors.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(idx * w, 0, w + 1, canvas.height);
  });

  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(0, canvas.height * 0.44, canvas.width, 26);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, canvas.height * 0.47, canvas.width, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mendaftarkan grup 3D sebagai objek interaktif yang kompatibel penuh dengan `setupRaycaster` & `setInteractiveHighlight`.
 */
function registerSpotInteractive(group, meta) {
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

function createLowPolyCloud(scale = 1, opacity = 0.92) {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0xf8fafc,
    transparent: opacity < 1,
    opacity,
  });
  [
    [0, 0, 0, 2.2],
    [-1.9, -0.35, 0.2, 1.65],
    [2.0, -0.3, -0.2, 1.75],
    [0.4, 0.75, -0.25, 1.5],
  ].forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(px, py, pz);
    puff.scale.set(1.25, 0.72, 1.0);
    cloud.add(puff);
  });
  cloud.scale.setScalar(scale);
  return cloud;
}

function createCoastalTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 2.2 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x7c4a2d })
  );
  trunk.position.y = 1.1 * scale;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(1.35 * scale, 1.9 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x2f855a })
  );
  crown.position.y = 2.6 * scale;
  tree.add(crown);

  const topCrown = new THREE.Mesh(
    new THREE.ConeGeometry(0.95 * scale, 1.45 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x38a169 })
  );
  topCrown.position.y = 3.55 * scale;
  tree.add(topCrown);
  return tree;
}

function createPinBoardProp({ title, subtitle, accentHex, accentInt, roofColor, frameColor }) {
  const group = new THREE.Group();
  const textures = [];

  const postMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.75 });
  [-0.95, 0.95].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.25, 0.16), postMat.clone());
    post.position.set(px, 1.12, 0);
    group.add(post);
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 0.14), postMat.clone());
  frame.position.set(0, 1.62, 0);
  group.add(frame);

  const boardTex = createSpotBoardTexture(title, subtitle, accentHex);
  textures.push(boardTex);
  const faceMat = new THREE.MeshStandardMaterial({
    map: boardTex,
    roughness: 0.42,
    emissive: accentInt,
    emissiveIntensity: 0.14,
  });
  const boardFaceFront = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.18), faceMat);
  boardFaceFront.position.set(0, 1.62, 0.08);
  group.add(boardFaceFront);

  const boardFaceBack = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.18), faceMat.clone());
  boardFaceBack.position.set(0, 1.62, -0.08);
  boardFaceBack.rotation.y = Math.PI;
  group.add(boardFaceBack);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.14, 0.72),
    new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 })
  );
  roof.position.set(0, 2.38, 0);
  roof.rotation.x = 0.12;
  group.add(roof);

  const pinGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      emissive: accentInt,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  pinGem.position.set(0, 2.72, 0);
  group.add(pinGem);

  return { group, pinGem, textures };
}

/**
 * ============================================================================
 * 1. SPOT DERMAGA & PERAHU NELAYAN (`spot-dermaga`) — Selat Bali
 * ============================================================================
 */
function buildSpotDermaga(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'spot-scene-dermaga';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Permukaan laut Selat Bali
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.32,
    metalness: 0.08,
  });
  const seaPlane = new THREE.Mesh(new THREE.CircleGeometry(158, 36), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -0.62;
  group.add(seaPlane);
  const seaMotion = attachWaterMotion(seaPlane, { repeatX: 10, repeatY: 10, bob: 0 });

  // Laguna dangkal dekat pantai
  const shallowLagoon = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 22),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  shallowLagoon.rotation.x = -Math.PI / 2;
  shallowLagoon.position.set(0, -0.56, 7.5);
  group.add(shallowLagoon);

  // Pantai pasir & daratan Pulau Bali di belakang dermaga (z > 10)
  const beach = new THREE.Mesh(
    new THREE.BoxGeometry(110, 0.9, 26),
    new THREE.MeshLambertMaterial({ color: 0xebd1a0 })
  );
  beach.position.set(0, -0.46, 22.5);
  group.add(beach);

  const coastalGrass = new THREE.Mesh(
    new THREE.BoxGeometry(112, 1.1, 24),
    new THREE.MeshLambertMaterial({ color: 0x52944b })
  );
  coastalGrass.position.set(0, -0.1, 35.5);
  group.add(coastalGrass);

  // Pohon pantai di tepi daratan
  [
    [-11.5, 14.5, 1.2],
    [-6.8, 16.2, 1.0],
    [7.2, 15.6, 1.1],
    [13.4, 14.8, 1.25],
    [-18.0, 17.5, 1.3],
    [18.5, 17.0, 1.15],
  ].forEach(([tx, tz, sc]) => group.add(createCoastalTree(tx, tz, sc)));

  // Dermaga Kayu Utama (walkable) — jalur memanjang + anjungan observasi ujung dermaga
  const plankMat = new THREE.MeshLambertMaterial({ color: 0xa16207 });
  const plankAltMat = new THREE.MeshLambertMaterial({ color: 0xb45309 });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

  const mainPier = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.36, 18.0), plankMat);
  mainPier.position.set(0, -0.18, 2.2);
  mainPier.userData.walkable = true;
  group.add(mainPier);
  walkableObjects.push(mainPier);

  const pierHead = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.38, 7.6), plankAltMat);
  pierHead.position.set(0, -0.17, -8.2);
  pierHead.userData.walkable = true;
  group.add(pierHead);
  walkableObjects.push(pierHead);

  // Jalur papan tengah terang
  const centerRun = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.04, 21.0),
    new THREE.MeshLambertMaterial({ color: 0xd9a066 })
  );
  centerRun.position.set(0, 0.02, -0.5);
  centerRun.userData.walkable = true;
  group.add(centerRun);
  walkableObjects.push(centerRun);

  // Tiang pancang dermaga + lentera dermaga hangat
  const lanternOrbs = [];
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  [-4.1, 4.1].forEach((px) => {
    [8.2, 3.0, -2.2].forEach((pz) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 7), postMat);
      piling.position.set(px, -0.1, pz);
      group.add(piling);
    });
  });
  [-5.7, 5.7].forEach((px, idx) => {
    [-5.0, -11.4].forEach((pz, jdx) => {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.4, 7), postMat);
      piling.position.set(px, 0.05, pz);
      group.add(piling);

      if (pz < -10) {
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat.clone());
        lamp.position.set(px, 1.48, pz);
        lamp.userData.phase = idx * 1.4 + jdx;
        group.add(lamp);
        lanternOrbs.push(lamp);
      }
    });
  });

  // Mercusuar Berlampu di ujung batu pemecah ombak kiri (landmark khas Dermaga)
  const lighthouse = new THREE.Group();
  lighthouse.position.set(-13.2, -0.5, -11.5);

  const rockBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.4, 1.6, 8),
    new THREE.MeshLambertMaterial({ color: 0x64748b })
  );
  rockBase.position.y = 0.6;
  lighthouse.add(rockBase);

  const lhBandColors = [0xf8fafc, 0xef4444, 0xf8fafc, 0xef4444, 0xf8fafc];
  lhBandColors.forEach((col, i) => {
    const rBot = 1.65 - i * 0.16;
    const rTop = 1.65 - (i + 1) * 0.16;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 1.9, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 })
    );
    seg.position.y = 2.1 + i * 1.9;
    lighthouse.add(seg);
  });

  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.15, 0.35, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  gallery.position.y = 10.9;
  lighthouse.add(gallery);

  const lhLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 1.25, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.2,
      roughness: 0.15,
      fog: false,
    })
  );
  lhLamp.position.y = 11.7;
  lighthouse.add(lhLamp);

  const lhCap = new THREE.Mesh(
    new THREE.ConeGeometry(1.12, 1.2, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
  );
  lhCap.position.y = 12.85;
  lighthouse.add(lhCap);

  // Sorotan cahaya mercusuar berputar perlahan
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 11.7;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [-1, 1].forEach((dir) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3.2, 18, 12, 1, true), beamMat);
    cone.rotation.z = dir * (Math.PI / 2);
    cone.position.x = dir * 9.6;
    beamPivot.add(cone);
  });
  lighthouse.add(beamPivot);
  group.add(lighthouse);

  // Perahu Nelayan kecil (dekorasi tradisi Selat Bali) tertambat di sisi kiri dermaga
  const fishingBoat = new THREE.Group();
  fishingBoat.position.set(-7.6, -0.42, 0.5);
  fishingBoat.rotation.y = 0.25;
  const fbHull = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.52, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.7 })
  );
  fishingBoat.add(fbHull);
  const fbTrim = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.14, 4.3),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
  );
  fbTrim.position.y = 0.26;
  fishingBoat.add(fbTrim);
  // Cadik kiri & kanan khas jukung Bali
  const outriggerMat = new THREE.MeshLambertMaterial({ color: 0xd9a066 });
  [-1.55, 1.55].forEach((ox) => {
    const floatBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), outriggerMat);
    floatBar.rotation.x = Math.PI / 2;
    floatBar.position.set(ox, -0.08, 0);
    fishingBoat.add(floatBar);
  });
  const crossPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), outriggerMat);
  crossPole.rotation.z = Math.PI / 2;
  crossPole.position.set(0, 0.14, 0.4);
  fishingBoat.add(crossPole);
  group.add(fishingBoat);

  // Pulau jauh di cakrawala + awan ringan
  const farIsleMat = new THREE.MeshLambertMaterial({ color: 0x2f855a });
  [
    [-46, -68, 16, 8],
    [48, -64, 18, 9.5],
    [62, -26, 14, 6.5],
  ].forEach(([ix, iz, rad, h]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), farIsleMat);
    hill.position.set(ix, h * 0.42 - 0.8, iz);
    hill.scale.set(1.5, 1, 1);
    group.add(hill);
  });
  [
    [-32, 22, -38, 2.0],
    [26, 25, -44, 2.3],
    [0, 28, -56, 2.5],
  ].forEach(([cx, cy, cz, sc]) => {
    const c = createLowPolyCloud(sc, 0.9);
    c.position.set(cx, cy, cz);
    group.add(c);
  });

  // --- OBJEK INTERAKTIF 1: Gugusan Perahu Laut di tengah laut -> modal tema `perahu-laut` ---
  const fleetGroup = new THREE.Group();
  fleetGroup.position.set(1.5, -0.35, -28.5);
  const fleetBoats = [];

  const createSailboatModel = (scale = 1, sailHex = 0xfefce8, hullHex = 0x92400e) => {
    const b = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.95, 6.4),
      new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.7, fog: false })
    );
    hull.position.y = 0.45;
    b.add(hull);

    const bow = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 2.4, 4),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75, fog: false })
    );
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.25, 1, 0.45);
    bow.position.set(0, 0.45, 4.2);
    b.add(bow);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.45, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55, fog: false })
    );
    cabin.position.set(0, 1.5, -0.8);
    b.add(cabin);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.13, 6.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8, fog: false })
    );
    mast.position.set(0, 3.8, 1.1);
    b.add(mast);

    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 5.2);
    sailShape.lineTo(3.6, 0.25);
    sailShape.closePath();
    const sail = new THREE.Mesh(
      new THREE.ShapeGeometry(sailShape),
      new THREE.MeshStandardMaterial({
        color: sailHex,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.2,
        side: THREE.DoubleSide,
        roughness: 0.45,
        fog: false,
      })
    );
    sail.position.set(0, 1.8, 1.15);
    sail.rotation.y = Math.PI / 2;
    b.add(sail);

    const lantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        fog: false,
      })
    );
    lantern.position.set(0, 2.55, -0.8);
    b.add(lantern);

    b.scale.setScalar(scale);
    return b;
  };

  [
    [0, 0, 1.18, -0.35, 0xfefce8, 0x92400e],
    [-9.5, -4.5, 0.86, 0.42, 0xe0f2fe, 0x7c2d12],
    [9.8, -3.5, 0.9, -0.58, 0xfef3c7, 0x854d0e],
  ].forEach(([bx, bz, sc, ry, sHex, hHex], idx) => {
    const boat = createSailboatModel(sc, sHex, hHex);
    boat.position.set(bx, 0, bz);
    boat.rotation.y = ry;
    boat.userData.phase = idx * 1.6;
    fleetGroup.add(boat);
    fleetBoats.push(boat);
  });

  const fleetLabel = createSpotLabelSprite('⛵ Gugusan Perahu Laut', '#22d3ee', 10.6, 2.1, false);
  fleetLabel.position.set(0, 10.2, 0);
  fleetLabel.userData = { baseY: 10.2, phase: 0.4 };
  tagClarityLabel(fleetLabel, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 6.0,
    idealFar: 48.0,
    farDist: 92.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.28,
  });
  fleetGroup.add(fleetLabel);
  floatingSprites.push(fleetLabel);
  disposables.push(fleetLabel.material.map);

  const perahuClusterObj = registerSpotInteractive(fleetGroup, {
    id: 'spot-dermaga-perahu',
    type: 'spot-theme',
    targetThemeId: 'perahu-laut',
    originSpotId: 'spot-dermaga',
    originLabel: 'Gugusan Perahu Laut di Selat Bali',
    label: '⛵ Gugusan Perahu Laut (Jelajahi Rumah Perahu Laut)',
    highlightColor: 0x06b6d4,
  });
  group.add(perahuClusterObj);
  interactiveObjects.push(perahuClusterObj);

  // --- OBJEK INTERAKTIF 2: Kapal Selam di sisi dermaga -> pindah ke `?spot=spot-kapal-selam` ---
  const subGroup = new THREE.Group();
  subGroup.position.set(10.8, -0.35, -5.8);
  subGroup.rotation.y = -0.38;

  const subVisual = new THREE.Group();
  const subHullMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.16,
    roughness: 0.4,
  });
  const subTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });

  const subBody = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 6.2, 14), subHullMat);
  subBody.rotation.x = Math.PI / 2;
  subBody.position.y = 0.65;
  subVisual.add(subBody);

  const subNose = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 10), subHullMat.clone());
  subNose.position.set(0, 0.65, -3.1);
  subVisual.add(subNose);

  const subTail = new THREE.Mesh(new THREE.ConeGeometry(1.35, 2.4, 12), subTrimMat);
  subTail.rotation.x = Math.PI / 2;
  subTail.position.set(0, 0.65, 4.25);
  subVisual.add(subTail);

  const conningTower = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 1.85, 10), subHullMat.clone());
  conningTower.position.set(0, 2.15, -0.5);
  subVisual.add(conningTower);

  const periscope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 6), subTrimMat.clone());
  periscope.position.set(0, 3.45, -0.5);
  subVisual.add(periscope);

  const portholeMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  [-1.7, 0, 1.7].forEach((pz) => {
    [-1.34, 1.34].forEach((px) => {
      const win = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), portholeMat.clone());
      win.position.set(px, 0.72, pz);
      win.scale.set(0.35, 1, 1);
      subVisual.add(win);
    });
  });

  const subProp = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.22, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
  );
  subProp.position.set(0, 0.65, 5.45);
  subVisual.add(subProp);

  const subRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.4, 0.12, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  subRing.rotation.x = Math.PI / 2;
  subRing.position.set(0, -0.15, 0.2);
  subGroup.add(subRing);
  subGroup.add(subVisual);

  const subLabel = createSpotLabelSprite('🤿 Masuk Kapal Selam', '#2dd4bf', 4.8, 0.96, false);
  subLabel.position.set(0, 4.95, 0);
  subLabel.userData = { baseY: 4.95, phase: 1.5 };
  tagClarityLabel(subLabel, { isPortal: true, nearMinOpacity: 0.16, farMinOpacity: 0.22 });
  subGroup.add(subLabel);
  floatingSprites.push(subLabel);
  disposables.push(subLabel.material.map);

  const subPortalObj = registerSpotInteractive(subGroup, {
    id: 'spot-kapal-selam',
    type: 'spot',
    targetSpotId: 'spot-kapal-selam',
    label: '🤿 Kapal Selam (Menyelam ke Spot Kapal Selam)',
    highlightColor: 0x14b8a6,
  });
  group.add(subPortalObj);
  interactiveObjects.push(subPortalObj);

  // --- OBJEK INTERAKTIF 3: Papan Info Dermaga -> Modal Rak tab Pin Pribadi (`spot-dermaga`, `papan-spot`) ---
  const boardProp = createPinBoardProp({
    title: 'PAPAN INFO DERMAGA',
    subtitle: 'Selat Bali • Spot Persinggahan',
    accentHex: '#a855f7',
    accentInt: 0xa855f7,
    roofColor: 0x9a3412,
    frameColor: 0x78350f,
  });
  boardProp.group.position.set(-3.4, 0, 2.2);
  boardProp.group.rotation.y = 0.52;
  disposables.push(...boardProp.textures);

  const boardLabel = createSpotLabelSprite('📌 Papan Info Dermaga', '#c084fc', 3.45, 0.7, false);
  boardLabel.position.set(0, 3.45, 0);
  boardLabel.userData = { baseY: 3.45, phase: 2.7 };
  tagClarityLabel(boardLabel, { isPortal: false, nearMinOpacity: 0.14, farMinOpacity: 0.16 });
  boardProp.group.add(boardLabel);
  floatingSprites.push(boardLabel);
  disposables.push(boardLabel.material.map);

  const boardObj = registerSpotInteractive(boardProp.group, {
    id: 'papan-spot',
    type: 'spot-pin',
    spotId: 'spot-dermaga',
    slotId: 'papan-spot',
    label: '📌 Papan Info Dermaga (Pin Pribadi Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(boardObj);
  interactiveObjects.push(boardObj);

  // --- OBJEK INTERAKTIF 4: Gerbang Darat / Kembali ---
  const gateGroup = new THREE.Group();
  gateGroup.position.set(0, 0, 10.6);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 });
  [-2.1, 2.1].forEach((gx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.3, 0.75), stoneMat.clone());
    col.position.set(gx, 1.65, 0);
    gateGroup.add(col);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.75, 4), trimMat.clone());
    cap.position.set(gx, 3.65, 0);
    cap.rotation.y = Math.PI / 4;
    gateGroup.add(cap);
  });

  const gateLint = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.42, 0.56), stoneMat.clone());
  gateLint.position.set(0, 3.15, 0);
  gateGroup.add(gateLint);

  const gateCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  gateCrystal.position.set(0, 3.85, 0);
  gateGroup.add(gateCrystal);

  const gateLabel = createSpotLabelSprite('↩️ Gerbang Darat / Pulau Bali', '#38bdf8', 4.2, 0.84, false);
  gateLabel.position.set(0, 4.75, 0);
  gateLabel.userData = { baseY: 4.75, phase: 3.8 };
  tagClarityLabel(gateLabel, { isPortal: true, nearMinOpacity: 0.18, farMinOpacity: 0.22 });
  gateGroup.add(gateLabel);
  floatingSprites.push(gateLabel);
  disposables.push(gateLabel.material.map);

  const gateObj = registerSpotInteractive(gateGroup, {
    id: 'spot-dermaga-return',
    type: 'spot-return',
    spotId: 'spot-dermaga',
    label: '↩️ Gerbang Darat / Kembali ke Pulau Bali atau Rumah Asal',
    highlightColor: 0x38bdf8,
  });
  group.add(gateObj);
  interactiveObjects.push(gateObj);

  return {
    group,
    floatingSprites,
    update(elapsedTime, _delta = 0.016, { isIdle = false } = {}) {
      seaPlane.position.y = -0.62 + Math.sin(elapsedTime * 1.4) * 0.05;
      seaMotion.update(elapsedTime, _delta, { isIdle });
      beamPivot.rotation.y = elapsedTime * 0.65;

      fishingBoat.position.y = -0.42 + Math.sin(elapsedTime * 1.8) * 0.07;
      fishingBoat.rotation.z = Math.sin(elapsedTime * 1.4) * 0.045;

      for (const b of fleetBoats) {
        b.position.y = Math.sin(elapsedTime * 1.35 + b.userData.phase) * 0.14;
        b.rotation.z = Math.sin(elapsedTime * 1.1 + b.userData.phase) * 0.04;
      }

      subVisual.position.y = Math.sin(elapsedTime * 1.6) * 0.09;
      subProp.rotation.z = elapsedTime * 3.0;
      const ringSc = 1 + Math.sin(elapsedTime * 2.2) * 0.04;
      subRing.scale.set(ringSc, ringSc, 1);

      boardProp.pinGem.rotation.y = elapsedTime * 1.8;
      gateCrystal.rotation.y = elapsedTime * 1.6;
      gateCrystal.position.y = 3.85 + Math.sin(elapsedTime * 2.4) * 0.1;

      for (const orb of lanternOrbs) {
        orb.material.emissiveIntensity = 0.82 + Math.sin(elapsedTime * 3.5 + orb.userData.phase) * 0.18;
      }
      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.1;
      }
    },
    dispose() {
      seaMotion.dispose();
      disposables.forEach((d) => d?.dispose?.());
    },
  };
}

/**
 * ============================================================================
 * 2. SPOT KAPAL SELAM (`spot-kapal-selam`) — Perspektif Bawah Laut
 * ============================================================================
 */
function buildSpotKapalSelam(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'spot-scene-kapal-selam';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Dasar laut biru gelap
  const seabed = new THREE.Mesh(
    new THREE.CircleGeometry(150, 32),
    new THREE.MeshLambertMaterial({ color: 0x082f49 })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -3.8;
  group.add(seabed);

  // Bukitan batu karang & rumput laut melambai di dasar laut
  const reefMat = new THREE.MeshLambertMaterial({ color: 0x0f3b57 });
  [
    [-16, -20, 4.5, 3.6],
    [18, -22, 5.2, 4.2],
    [-22, -6, 4.2, 3.2],
    [22, -4, 4.8, 3.8],
    [-14, -40, 6.0, 5.4],
    [16, -42, 6.4, 5.8],
  ].forEach(([rx, rz, rad, h]) => {
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), reefMat);
    mound.position.set(rx, -3.8 + h * 0.32, rz);
    mound.scale.set(1.25, h / rad, 1.0);
    group.add(mound);
  });

  const seaweeds = [];
  const kelpMat = new THREE.MeshLambertMaterial({ color: 0x0f766e });
  for (let i = 0; i < 20; i += 1) {
    const angle = (i / 20) * Math.PI * 2 + 0.2;
    const dist = 14 + (i % 4) * 6.5;
    const h = 4.2 + (i % 4) * 1.9;
    const kelp = new THREE.Mesh(new THREE.ConeGeometry(0.55, h, 5), kelpMat);
    kelp.position.set(Math.cos(angle) * dist, -3.8 + h * 0.48, -10 + Math.sin(angle) * dist);
    kelp.userData.phase = i * 0.7;
    group.add(kelp);
    seaweeds.push(kelp);
  }

  // Dek Observasi Kapal Selam (walkable) — berbingkai baja & jendela panorama terbuka ke atas/depan
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const grateMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });

  const subDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.42, 12.2), deckMat);
  subDeck.position.set(0, -0.21, 1.0);
  subDeck.userData.walkable = true;
  group.add(subDeck);
  walkableObjects.push(subDeck);

  const deckWalkway = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 9.6), grateMat);
  deckWalkway.position.set(0, 0.02, 0.8);
  deckWalkway.userData.walkable = true;
  group.add(deckWalkway);
  walkableObjects.push(deckWalkway);

  // Lambung bawah & dinding konsol rendah (tidak menghalangi pandangan ke depan maupun Mode Atas)
  const hullShellMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const accentBrassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  const underHull = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 4.6, 2.2, 10), hullShellMat);
  underHull.position.set(0, -1.52, 1.0);
  group.add(underHull);

  // Pagar pengaman rendah di sisi kiri, kanan, belakang & konsol depan
  [-5.65, 5.65].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 11.8), hullShellMat);
    rail.position.set(rx, 0.48, 1.0);
    group.add(rail);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 11.85), accentBrassMat);
    trim.position.set(rx, 0.96, 1.0);
    group.add(trim);
  });

  const frontConsole = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.78, 0.65), hullShellMat);
  frontConsole.position.set(0, 0.39, -4.95);
  group.add(frontConsole);

  // Busur bingkai jendela panorama kaca kapal selam (transparan tinggi agar Mode Atas tetap jernih)
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    roughness: 0.45,
  });
  [-4.6, 0.4, 5.4].forEach((az) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.16, 6, 22, Math.PI), archMat);
    rib.position.set(0, 0.4, az);
    group.add(rib);
  });

  // Kaca jendela depan tipis semi-transparan
  const frontGlass = new THREE.Mesh(
    new THREE.SphereGeometry(6.2, 18, 10, Math.PI * 1.12, Math.PI * 0.76, 0.35, Math.PI * 0.45),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.11,
      roughness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  frontGlass.position.set(0, 0.3, -1.2);
  group.add(frontGlass);

  // Dua lampu sorot kapal selam menyorot kubah kaca di depan
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [-3.8, 3.8].forEach((lx) => {
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.2,
      })
    );
    headlight.position.set(lx, 0.3, -5.4);
    group.add(headlight);

    const beam = new THREE.Mesh(new THREE.ConeGeometry(3.8, 19, 12, 1, true), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(lx * 0.7, -0.8, -14.8);
    group.add(beam);
  });

  // Pencahayaan interior dek hangat + cahaya pendar kubah depan
  const deckLight = new THREE.PointLight(0xfbbf24, 1.25, 18);
  deckLight.position.set(0, 3.8, 1.5);
  group.add(deckLight);

  const domeGlowLight = new THREE.PointLight(0x2dd4bf, 2.2, 42);
  domeGlowLight.position.set(0, 2.5, -24);
  group.add(domeGlowLight);

  // Kawanan ikan low-poly berenang melingkar di perairan depan & samping
  const fishes = [];
  const fishColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0x2dd4bf, 0xa5f3fc, 0xfb923c];
  for (let i = 0; i < 14; i += 1) {
    const fish = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({
      color: fishColors[i % fishColors.length],
      emissive: fishColors[i % fishColors.length],
      emissiveIntensity: 0.3,
      roughness: 0.35,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.35, 5), fMat);
    body.rotation.x = Math.PI / 2;
    fish.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 4), fMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.82;
    fish.add(tail);

    fish.scale.setScalar(0.8 + (i % 3) * 0.28);
    fish.userData = {
      centerX: (i % 2 === 0 ? -1 : 1) * (4 + (i % 3) * 4),
      centerZ: -16 - (i % 4) * 3.5,
      orbitRadius: 9 + (i % 5) * 3.2,
      baseY: 1.5 + (i % 5) * 2.4,
      speed: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 3) * 0.06),
      offset: (i / 14) * Math.PI * 2,
    };
    group.add(fish);
    fishes.push(fish);
  }

  // Gelembung naik perlahan (180 titik THREE.Points)
  const bubbleCount = 180;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < bubbleCount; i += 1) {
    bubblePos[i * 3] = (rand() - 0.5) * 64;
    bubblePos[i * 3 + 1] = -3.2 + rand() * 29;
    bubblePos[i * 3 + 2] = -42 + rand() * 58;
    bubbleSpeeds[i] = 0.8 + rand() * 1.5;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.42,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  group.add(bubbles);
  disposables.push(bubbleGeo, bubbleMat);

  // --- OBJEK INTERAKTIF 1: Kubah Kaca Bawah Air bercahaya di dasar laut depan -> modal `bawah-air` ---
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, -3.5, -28.5);

  const domePad = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 9.2, 0.85, 18),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, fog: false })
  );
  domePad.position.y = 0.42;
  domeGroup.add(domePad);

  const domeShell = new THREE.Mesh(
    new THREE.SphereGeometry(7.6, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  domeShell.position.y = 0.6;
  domeGroup.add(domeShell);

  const domeRingMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.85,
    roughness: 0.25,
    fog: false,
  });
  const domeBaseRing = new THREE.Mesh(new THREE.TorusGeometry(7.7, 0.22, 8, 32), domeRingMat);
  domeBaseRing.rotation.x = Math.PI / 2;
  domeBaseRing.position.y = 0.85;
  domeGroup.add(domeBaseRing);

  [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((ry) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(7.65, 0.14, 6, 28, Math.PI), domeRingMat.clone());
    rib.position.y = 0.6;
    rib.rotation.y = ry;
    domeGroup.add(rib);
  });

  // Miniatur rumah hangat bercahaya di dalam kubah kaca bawah laut
  const innerHouse = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.4, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.4,
      fog: false,
    })
  );
  innerHouse.position.y = 2.05;
  domeGroup.add(innerHouse);

  const innerRoof = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 1.7, 4),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.5,
      fog: false,
    })
  );
  innerRoof.position.y = 4.05;
  innerRoof.rotation.y = Math.PI / 4;
  domeGroup.add(innerRoof);

  const domeLabel = createSpotLabelSprite('🫧 Kubah Kaca Bawah Air', '#2dd4bf', 10.4, 2.05, false);
  domeLabel.position.set(0, 10.4, 0);
  domeLabel.userData = { baseY: 10.4, phase: 0.6 };
  tagClarityLabel(domeLabel, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 6.0,
    idealFar: 46.0,
    farDist: 88.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.26,
  });
  domeGroup.add(domeLabel);
  floatingSprites.push(domeLabel);
  disposables.push(domeLabel.material.map);

  const domeObj = registerSpotInteractive(domeGroup, {
    id: 'spot-kapal-selam-kubah',
    type: 'spot-theme',
    targetThemeId: 'bawah-air',
    originSpotId: 'spot-kapal-selam',
    originLabel: 'Kubah Kaca Bawah Air dari Kapal Selam',
    label: '🫧 Kubah Kaca Bawah Air (Jelajahi Rumah Bawah Air)',
    highlightColor: 0x14b8a6,
  });
  group.add(domeObj);
  interactiveObjects.push(domeObj);

  // --- OBJEK INTERAKTIF 2: Siluet Lunas Kapal di permukaan atas -> modal `perahu-laut` ---
  const keelGroup = new THREE.Group();
  keelGroup.position.set(-5.2, 19.5, -16.5);
  keelGroup.rotation.y = 0.34;

  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0369a1,
    emissiveIntensity: 0.42,
    roughness: 0.45,
    fog: false,
  });
  const keelBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 11.8), hullDarkMat);
  keelGroup.add(keelBody);

  const keelV = new THREE.Mesh(new THREE.ConeGeometry(2.6, 11.8, 3), hullDarkMat.clone());
  keelV.rotation.x = Math.PI / 2;
  keelV.rotation.z = Math.PI;
  keelV.position.y = -1.0;
  keelV.scale.set(0.85, 1.0, 0.52);
  keelGroup.add(keelV);

  const keelBow = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.4, 4), hullDarkMat.clone());
  keelBow.rotation.x = Math.PI / 2;
  keelBow.rotation.y = Math.PI / 4;
  keelBow.position.z = 7.8;
  keelBow.scale.set(1.25, 1.0, 0.45);
  keelGroup.add(keelBow);

  const keelProp = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.26, 0.16),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      fog: false,
    })
  );
  keelProp.position.set(0, -1.15, -6.2);
  keelGroup.add(keelProp);

  const surfaceHalo = new THREE.Mesh(
    new THREE.RingGeometry(5.5, 8.0, 28),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    })
  );
  surfaceHalo.rotation.x = Math.PI / 2;
  surfaceHalo.position.y = 0.85;
  keelGroup.add(surfaceHalo);

  const keelLabel = createSpotLabelSprite('⛵ Siluet Lunas Kapal (Perahu Laut)', '#7dd3fc', 10.6, 2.1, false);
  keelLabel.position.set(0, -3.5, 0);
  keelLabel.userData = { baseY: -3.5, phase: 1.8 };
  tagClarityLabel(keelLabel, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 6.0,
    idealFar: 46.0,
    farDist: 88.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.26,
  });
  keelGroup.add(keelLabel);
  floatingSprites.push(keelLabel);
  disposables.push(keelLabel.material.map);

  const keelObj = registerSpotInteractive(keelGroup, {
    id: 'spot-kapal-selam-lunas',
    type: 'spot-theme',
    targetThemeId: 'perahu-laut',
    originSpotId: 'spot-kapal-selam',
    originLabel: 'Siluet Lunas Kapal di Permukaan Laut',
    label: '⛵ Siluet Lunas Kapal (Jelajahi Rumah Perahu Laut)',
    highlightColor: 0x38bdf8,
  });
  group.add(keelObj);
  interactiveObjects.push(keelObj);

  // --- OBJEK INTERAKTIF 3: Palka Naik -> kembali ke `?spot=spot-dermaga` ---
  const hatchGroup = new THREE.Group();
  hatchGroup.position.set(4.1, 0, 3.8);
  hatchGroup.rotation.y = -0.45;

  const hatchRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.25, 0.36, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  hatchRing.position.y = 0.18;
  hatchGroup.add(hatchRing);

  const ladderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 });
  [-0.38, 0.38].forEach((lx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), ladderMat);
    rail.position.set(lx, 1.5, -0.15);
    hatchGroup.add(rail);
  });
  for (let r = 0; r < 6; r += 1) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.76, 6), ladderMat);
    rung.rotation.z = Math.PI / 2;
    rung.position.set(0, 0.48 + r * 0.42, -0.15);
    hatchGroup.add(rung);
  }

  const upBeacon = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.7, 6),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  upBeacon.position.set(0, 3.15, 0);
  hatchGroup.add(upBeacon);

  const hatchLabel = createSpotLabelSprite('⚓ Palka Naik ke Dermaga', '#22d3ee', 3.7, 0.74, false);
  hatchLabel.position.set(0, 4.1, 0);
  hatchLabel.userData = { baseY: 4.1, phase: 2.9 };
  tagClarityLabel(hatchLabel, { isPortal: true, nearMinOpacity: 0.16, farMinOpacity: 0.22 });
  hatchGroup.add(hatchLabel);
  floatingSprites.push(hatchLabel);
  disposables.push(hatchLabel.material.map);

  const hatchObj = registerSpotInteractive(hatchGroup, {
    id: 'spot-dermaga',
    type: 'spot',
    targetSpotId: 'spot-dermaga',
    label: '⚓ Palka Naik (Kembali ke Spot Dermaga)',
    highlightColor: 0x06b6d4,
  });
  group.add(hatchObj);
  interactiveObjects.push(hatchObj);

  // --- OBJEK INTERAKTIF 4: Papan Observasi -> Modal Rak tab Pin Pribadi (`spot-kapal-selam`, `papan-spot`) ---
  const obsBoard = createPinBoardProp({
    title: 'PAPAN OBSERVASI',
    subtitle: 'Kapal Selam • Laut Dalam',
    accentHex: '#2dd4bf',
    accentInt: 0x14b8a6,
    roofColor: 0x0f766e,
    frameColor: 0x334155,
  });
  obsBoard.group.position.set(-4.1, 0, 1.8);
  obsBoard.group.rotation.y = 0.62;
  disposables.push(...obsBoard.textures);

  const obsLabel = createSpotLabelSprite('📌 Papan Observasi', '#c084fc', 3.3, 0.68, false);
  obsLabel.position.set(0, 3.45, 0);
  obsLabel.userData = { baseY: 3.45, phase: 4.0 };
  tagClarityLabel(obsLabel, { isPortal: false, nearMinOpacity: 0.14, farMinOpacity: 0.16 });
  obsBoard.group.add(obsLabel);
  floatingSprites.push(obsLabel);
  disposables.push(obsLabel.material.map);

  const obsBoardObj = registerSpotInteractive(obsBoard.group, {
    id: 'papan-spot',
    type: 'spot-pin',
    spotId: 'spot-kapal-selam',
    slotId: 'papan-spot',
    label: '📌 Papan Observasi (Pin Pribadi Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(obsBoardObj);
  interactiveObjects.push(obsBoardObj);

  return {
    group,
    floatingSprites,
    update(elapsedTime, delta = 0.016) {
      const dt = Math.min(delta, 0.1);
      for (const s of seaweeds) {
        s.rotation.z = Math.sin(elapsedTime * 1.15 + s.userData.phase) * 0.12;
      }
      for (const f of fishes) {
        const ud = f.userData;
        const a = ud.offset + elapsedTime * ud.speed;
        const nx = ud.centerX + Math.cos(a) * ud.orbitRadius;
        const nz = ud.centerZ + Math.sin(a) * ud.orbitRadius;
        f.position.set(nx, ud.baseY + Math.sin(elapsedTime * 1.7 + ud.offset) * 0.45, nz);
        const tangent = a + (ud.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
        f.rotation.y = Math.atan2(Math.cos(tangent), Math.sin(tangent));
      }

      const posAttr = bubbleGeo.getAttribute('position');
      for (let i = 0; i < bubbleCount; i += 1) {
        let by = posAttr.getY(i) + bubbleSpeeds[i] * dt;
        if (by > 25) by = -3.2;
        posAttr.setY(i, by);
      }
      posAttr.needsUpdate = true;

      domeShell.material.emissiveIntensity = 0.36 + Math.sin(elapsedTime * 2.0) * 0.1;
      keelGroup.position.y = 19.5 + Math.sin(elapsedTime * 1.05) * 0.38;
      keelGroup.rotation.z = Math.sin(elapsedTime * 0.9) * 0.04;
      keelProp.rotation.z = elapsedTime * 2.2;

      upBeacon.position.y = 3.15 + Math.sin(elapsedTime * 2.6) * 0.12;
      upBeacon.rotation.y = elapsedTime * 1.5;
      obsBoard.pinGem.rotation.y = elapsedTime * 1.8;

      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.1;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
    },
  };
}

/**
 * ============================================================================
 * 3. SPOT AIRSHIP (`spot-airship`) — Perspektif Pegunungan di Atas Lautan Awan
 * ============================================================================
 */
function buildSpotAirship(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'spot-scene-airship';
  group.visible = false;
  const disposables = [];
  const floatingSprites = [];

  // Lautan awan luas di bawah dek Airship
  const cloudFloor = new THREE.Mesh(
    new THREE.CircleGeometry(165, 32),
    new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
  );
  cloudFloor.rotation.x = -Math.PI / 2;
  cloudFloor.position.y = -11.5;
  group.add(cloudFloor);

  // Gumpalan awan mengapung di sekeliling & bawah Airship
  const driftingClouds = [];
  [
    [-26, -6.5, -18, 2.5],
    [28, -5.8, -14, 2.4],
    [-22, -4.5, 10, 2.3],
    [24, -5.2, 12, 2.2],
    [0, -7.8, -24, 3.1],
    [-34, -1.5, -36, 2.8],
    [34, -2.0, -34, 2.7],
    [-14, -6.5, 22, 2.4],
    [16, -6.0, 24, 2.3],
    [0, -7.2, 28, 2.9],
  ].forEach(([cx, cy, cz, sc], idx) => {
    const c = createLowPolyCloud(sc, 0.92);
    c.position.set(cx, cy, cz);
    c.userData = { baseX: cx, baseY: cy, phase: idx * 0.75 };
    group.add(c);
    driftingClouds.push(c);
  });

  // Dek Kapal Udara (Airship Gondola Deck — walkable)
  const deckWoodMat = new THREE.MeshLambertMaterial({ color: 0xb07d4f });
  const hullTimberMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.35 });

  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.42, 15.2), deckWoodMat);
  mainDeck.position.set(0, -0.21, 0.4);
  mainDeck.userData.walkable = true;
  group.add(mainDeck);
  walkableObjects.push(mainDeck);

  const centerPlank = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.04, 13.6),
    new THREE.MeshLambertMaterial({ color: 0xe2c799 })
  );
  centerPlank.position.set(0, 0.02, 0.3);
  centerPlank.userData.walkable = true;
  group.add(centerPlank);
  walkableObjects.push(centerPlank);

  // Haluan & lambung bawah gondola
  const bowDeck = new THREE.Mesh(new THREE.ConeGeometry(5.6, 4.2, 4), hullTimberMat);
  bowDeck.rotation.x = -Math.PI / 2;
  bowDeck.rotation.y = Math.PI / 4;
  bowDeck.scale.set(1.36, 1.0, 0.25);
  bowDeck.position.set(0, -0.28, -9.2);
  group.add(bowDeck);

  const keelPod = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.6, 12.8), hullTimberMat);
  keelPod.position.set(0, -1.2, 0.6);
  group.add(keelPod);

  // Pagar kayu + tiang kuningan
  [-5.35, 5.35].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 14.8), hullTimberMat);
    rail.position.set(rx, 0.42, 0.4);
    group.add(rail);

    const brassTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 14.9), brassMat);
    brassTop.position.set(rx, 0.88, 0.4);
    group.add(brassTop);
  });

  // Kemudi kapal udara (helm wheel) di haluan depan
  const helmPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.55), hullTimberMat);
  helmPedestal.position.set(0, 0.58, -6.5);
  group.add(helmPedestal);

  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 16), brassMat);
  helmWheel.position.set(0, 1.25, -6.18);
  group.add(helmWheel);

  // Dua mesin baling-baling samping (berputar di update)
  const propellers = [];
  [-6.8, 6.8].forEach((px) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 0.45), brassMat);
    strut.position.set(px > 0 ? 5.9 : -5.9, 0.45, 1.2);
    group.add(strut);

    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 2.2, 10), hullTimberMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(px, 0.45, 1.2);
    group.add(nacelle);

    const prop = new THREE.Group();
    prop.position.set(px, 0.45, 2.38);
    const bladeA = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.18, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
    );
    const bladeB = bladeA.clone();
    bladeB.rotation.z = Math.PI / 2;
    prop.add(bladeA, bladeB);
    group.add(prop);
    propellers.push(prop);
  });

  // Lambung Balon Zeppelin Raksasa di atas dek (dipasang cukup tinggi agar Mode Atas tetap lapang)
  const zeppelinPivot = new THREE.Group();
  zeppelinPivot.position.set(0, 12.6, 2.4);

  const airshipTex = createStripedCanvasTexture([
    '#fef3c7',
    '#dc2626',
    '#fef3c7',
    '#0284c7',
    '#fef3c7',
    '#f59e0b',
  ]);
  disposables.push(airshipTex);

  const hullEnvelope = new THREE.Mesh(
    new THREE.SphereGeometry(4.1, 20, 14),
    new THREE.MeshStandardMaterial({ map: airshipTex, roughness: 0.55 })
  );
  hullEnvelope.scale.set(1.0, 0.9, 2.35);
  zeppelinPivot.add(hullEnvelope);

  // Sirip ekor zeppelin
  const finMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.8, 3.8), finMat);
  topFin.position.set(0, 2.7, 6.2);
  zeppelinPivot.add(topFin);

  [-2.6, 2.6].forEach((fx) => {
    const sideFin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 3.6), finMat.clone());
    sideFin.position.set(fx, 0, 6.2);
    zeppelinPivot.add(sideFin);
  });

  // 4 kabel pengikat dari balon zeppelin ke dek gondola
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  [
    [-4.8, -12.2, -5.2],
    [4.8, -12.2, -5.2],
    [-4.8, -12.2, 4.4],
    [4.8, -12.2, 4.4],
  ].forEach(([tx, ty, tz]) => {
    const start = new THREE.Vector3(tx * 0.52, -3.2, tz * 0.9);
    const end = new THREE.Vector3(tx, ty, tz);
    const len = start.distanceTo(end);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 5), cableMat);
    cable.position.copy(start).lerp(end, 0.5);
    cable.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    zeppelinPivot.add(cable);
  });
  group.add(zeppelinPivot);

  // Bentang Pegunungan Tinggi di Hadapan Airship (z = -38..-62)
  const mountainRockMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const mountainSlopeMat = new THREE.MeshLambertMaterial({ color: 0x3f6212 });
  const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  [
    [-34, -52, 22, 32, true],
    [-14, -54, 24, 38, true],
    [4, -44, 23, 30, true], // Gunung utama tempat Mulut Gua Bercahaya berada!
    [25, -52, 25, 36, true],
    [46, -46, 20, 28, false],
    [-50, -40, 18, 24, false],
  ].forEach(([mx, mz, rad, h, hasSnow]) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, -11.5, mz);

    const base = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mountainSlopeMat);
    base.position.y = h * 0.5;
    mGroup.add(base);

    const upper = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.62, h * 0.65, 7), mountainRockMat);
    upper.position.y = h * 0.68;
    mGroup.add(upper);

    if (hasSnow) {
      const snow = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.28, h * 0.28, 7), snowCapMat);
      snow.position.y = h * 0.87;
      mGroup.add(snow);
    }
    group.add(mGroup);
  });

  // --- OBJEK INTERAKTIF 1: Mulut Gua Bercahaya di Lereng Gunung -> modal `gua-basement` ---
  const caveGroup = new THREE.Group();
  caveGroup.position.set(3.2, -1.8, -32.0);
  caveGroup.rotation.y = -0.1;

  const caveRockMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.82,
    fog: false,
  });
  // Lengkungan tebing batu mulut gua
  const caveArch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 1.35, 7, 14, Math.PI), caveRockMat);
  caveArch.position.y = 2.6;
  caveGroup.add(caveArch);

  [-4.4, 4.4].forEach((cx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.4, 3.2), caveRockMat.clone());
    wall.position.set(cx, 2.2, 0);
    caveGroup.add(wall);
  });

  // Bukaan gua gelap dengan cahaya amber hangat menyala dari dalam lereng gunung
  const caveCore = new THREE.Mesh(
    new THREE.CircleGeometry(4.0, 16, 0, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.88,
      side: THREE.DoubleSide,
      roughness: 0.3,
      fog: false,
    })
  );
  caveCore.position.set(0, 2.2, 0.25);
  caveGroup.add(caveCore);

  const caveLowerGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 2.6),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  caveLowerGlow.position.set(0, 1.0, 0.22);
  caveGroup.add(caveLowerGlow);

  // Dua lentera batu di sisi mulut gua
  const caveTorches = [];
  [-3.8, 3.8].forEach((tx, idx) => {
    const torch = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.65, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.15,
        fog: false,
      })
    );
    torch.position.set(tx, 2.8, 1.7);
    torch.userData.phase = idx * 1.6;
    caveGroup.add(torch);
    caveTorches.push(torch);
  });

  const caveLabel = createSpotLabelSprite('🪨 Mulut Gua Pegunungan (Basement)', '#fbbf24', 12.2, 2.3, false);
  caveLabel.position.set(0, 9.6, 1.2);
  caveLabel.userData = { baseY: 9.6, phase: 0.5 };
  tagClarityLabel(caveLabel, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 6.0,
    idealFar: 52.0,
    farDist: 98.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.26,
  });
  caveGroup.add(caveLabel);
  floatingSprites.push(caveLabel);
  disposables.push(caveLabel.material.map);

  const caveObj = registerSpotInteractive(caveGroup, {
    id: 'spot-airship-gua',
    type: 'spot-theme',
    targetThemeId: 'gua-basement',
    originSpotId: 'spot-airship',
    originLabel: 'Mulut Gua Pegunungan dari Dek Airship',
    label: '🪨 Mulut Gua Bercahaya (Jelajahi Lorong Gua / Basement)',
    highlightColor: 0xf59e0b,
  });
  group.add(caveObj);
  interactiveObjects.push(caveObj);

  // --- OBJEK INTERAKTIF 2: Balon Udara di Kejauhan -> modal `balon-angkasa` ---
  const balloonGroup = new THREE.Group();
  balloonGroup.position.set(-22.5, 9.2, -23.5);

  const balloonVisual = new THREE.Group();
  const bTex = createStripedCanvasTexture([
    '#f43f5e',
    '#fef3c7',
    '#0ea5e9',
    '#fbbf24',
    '#10b981',
    '#8b5cf6',
  ]);
  disposables.push(bTex);

  const bEnvelope = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 18, 12),
    new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.48, fog: false })
  );
  bEnvelope.scale.set(1, 1.18, 1);
  balloonVisual.add(bEnvelope);

  const bNeck = new THREE.Mesh(
    new THREE.ConeGeometry(2.1, 2.3, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6, fog: false })
  );
  bNeck.rotation.x = Math.PI;
  bNeck.position.y = -3.35;
  balloonVisual.add(bNeck);

  const bBasket = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.05, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8, fog: false })
  );
  bBasket.position.y = -5.45;
  balloonVisual.add(bBasket);

  const bFlame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.15,
      fog: false,
    })
  );
  bFlame.position.y = -4.25;
  balloonVisual.add(bFlame);
  balloonGroup.add(balloonVisual);

  const balloonLabel = createSpotLabelSprite('🎈 Balon Udara (Balon Angkasa)', '#38bdf8', 10.6, 2.1, false);
  balloonLabel.position.set(0, 5.7, 0);
  balloonLabel.userData = { baseY: 5.7, phase: 1.8 };
  tagClarityLabel(balloonLabel, {
    isPortal: true,
    closeDist: 3.2,
    idealNear: 6.0,
    idealFar: 48.0,
    farDist: 92.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.26,
  });
  balloonGroup.add(balloonLabel);
  floatingSprites.push(balloonLabel);
  disposables.push(balloonLabel.material.map);

  const balloonObj = registerSpotInteractive(balloonGroup, {
    id: 'spot-airship-balon',
    type: 'spot-theme',
    targetThemeId: 'balon-angkasa',
    originSpotId: 'spot-airship',
    originLabel: 'Balon Udara di Kejauhan dari Dek Airship',
    label: '🎈 Balon Udara di Kejauhan (Jelajahi Rumah Balon Angkasa)',
    highlightColor: 0x38bdf8,
  });
  group.add(balloonObj);
  interactiveObjects.push(balloonObj);

  // --- OBJEK INTERAKTIF 3: Kompas Pulau Bali -> kembali ke Peta 3D Pulau Bali / riwayat asal ---
  const compassGroup = new THREE.Group();
  compassGroup.position.set(3.8, 0, 1.6);
  compassGroup.rotation.y = -0.45;

  const compPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.88, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
  );
  compPedestal.position.y = 0.58;
  compassGroup.add(compPedestal);

  const compDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.86, 0.14, 16),
    brassMat.clone()
  );
  compDial.position.y = 1.2;
  compassGroup.add(compDial);

  const compNeedle = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  compNeedle.position.y = 1.85;
  compNeedle.scale.set(0.65, 1.25, 0.65);
  compassGroup.add(compNeedle);

  const compRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.07, 8, 22),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    })
  );
  compRing.position.y = 1.85;
  compassGroup.add(compRing);

  const compLabel = createSpotLabelSprite('🏝️ Kompas Pulau Bali / Kembali', '#34d399', 4.1, 0.8, false);
  compLabel.position.set(0, 3.15, 0);
  compLabel.userData = { baseY: 3.15, phase: 2.9 };
  tagClarityLabel(compLabel, { isPortal: true, nearMinOpacity: 0.16, farMinOpacity: 0.2 });
  compassGroup.add(compLabel);
  floatingSprites.push(compLabel);
  disposables.push(compLabel.material.map);

  const compassObj = registerSpotInteractive(compassGroup, {
    id: 'spot-airship-return',
    type: 'spot-return',
    spotId: 'spot-airship',
    label: '🏝️ Kompas Pulau Bali (Kembali ke Peta Bali / Riwayat Asal)',
    highlightColor: 0x10b981,
  });
  group.add(compassObj);
  interactiveObjects.push(compassObj);

  // --- OBJEK INTERAKTIF 4: Papan Navigasi Airship -> Modal Rak tab Pin Pribadi (`spot-airship`, `papan-spot`) ---
  const navBoard = createPinBoardProp({
    title: 'PAPAN NAVIGASI AIRSHIP',
    subtitle: 'Rute Udara & Pegunungan',
    accentHex: '#38bdf8',
    accentInt: 0x0ea5e9,
    roofColor: 0x1e3a8a,
    frameColor: 0x78350f,
  });
  navBoard.group.position.set(-3.9, 0, 1.8);
  navBoard.group.rotation.y = 0.56;
  disposables.push(...navBoard.textures);

  const navLabel = createSpotLabelSprite('📌 Papan Navigasi Airship', '#c084fc', 3.7, 0.74, false);
  navLabel.position.set(0, 3.45, 0);
  navLabel.userData = { baseY: 3.45, phase: 3.9 };
  tagClarityLabel(navLabel, { isPortal: false, nearMinOpacity: 0.14, farMinOpacity: 0.16 });
  navBoard.group.add(navLabel);
  floatingSprites.push(navLabel);
  disposables.push(navLabel.material.map);

  const navBoardObj = registerSpotInteractive(navBoard.group, {
    id: 'papan-spot',
    type: 'spot-pin',
    spotId: 'spot-airship',
    slotId: 'papan-spot',
    label: '📌 Papan Navigasi Airship (Pin Pribadi Saya)',
    highlightColor: 0xa855f7,
  });
  group.add(navBoardObj);
  interactiveObjects.push(navBoardObj);

  return {
    group,
    floatingSprites,
    update(elapsedTime) {
      zeppelinPivot.position.y = 12.6 + Math.sin(elapsedTime * 1.0) * 0.25;
      zeppelinPivot.rotation.z = Math.sin(elapsedTime * 0.65) * 0.02;

      for (const prop of propellers) {
        prop.rotation.z = elapsedTime * 10.5;
      }
      for (const c of driftingClouds) {
        c.position.y = c.userData.baseY + Math.sin(elapsedTime * 0.55 + c.userData.phase) * 0.35;
        c.position.x = c.userData.baseX + Math.cos(elapsedTime * 0.22 + c.userData.phase) * 0.9;
      }

      balloonVisual.position.y = Math.sin(elapsedTime * 1.15) * 0.65;
      balloonVisual.rotation.y = elapsedTime * 0.16;
      bFlame.scale.y = 1.1 + Math.sin(elapsedTime * 7.5) * 0.22;

      caveCore.material.emissiveIntensity = 0.78 + Math.sin(elapsedTime * 2.4) * 0.14;
      for (const t of caveTorches) {
        t.rotation.y = elapsedTime * 1.4;
        t.material.emissiveIntensity = 1.0 + Math.sin(elapsedTime * 4.5 + t.userData.phase) * 0.2;
      }

      compNeedle.rotation.y = elapsedTime * 1.7;
      compRing.rotation.y = -elapsedTime * 0.9;
      navBoard.pinGem.rotation.y = elapsedTime * 1.8;

      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.1;
      }
    },
    dispose() {
      disposables.forEach((d) => d?.dispose?.());
    },
  };
}

/**
 * Penanda cincin Tap-to-Go & Pion 3D posisi berdiri khusus di Scene Spot.
 */
function createSpotTapMarker() {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.36, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);
  group.position.y = 0.08;
  group.visible = false;
  return group;
}

function createSpotPlayerPion() {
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

/**
 * Menginisialisasi Scene Terisolasi untuk ke-3 Spot Persinggahan 3D (berbagi 1 WebGLRenderer).
 */
export function createSpotsScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbae6fd);
  scene.fog = new THREE.FogExp2(0xbae6fd, 0.008);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    360
  );
  camera.rotation.order = 'YXZ';

  // Sky Dome prosedural terisolasi khusus Spot
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: createSpotSkyDomeTexture('#0284c7', '#38bdf8', '#bae6fd'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(185, 24, 16), skyDomeMat);
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  // Taburan bintang statis malam (hanya tampil pada Spot Terbuka saat fase Malam & bukan Mode Atas)
  const starField = createStaticStarField(260, 165, 3779);
  starField.renderOrder = -6;
  scene.add(starField);

  // Pencahayaan terisolasi khusus Spot (di-reset penuh tiap kali berpindah Spot)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0e7490, 0.95);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.48);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.24);
  sunLight.position.set(20, 28, 14);
  scene.add(sunLight);

  // Cahaya lentera hangat malam/senja khusus Spot Terbuka (`spot-dermaga` & `spot-airship`, 0 untuk kapal selam)
  const spotWarmLight = new THREE.PointLight(0xffd28a, 0, 24);
  spotWarmLight.position.set(0, 3.6, 0);
  scene.add(spotWarmLight);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];

  const spotBuilders = {
    'spot-dermaga': buildSpotDermaga(walkableObjects, interactiveObjects),
    'spot-kapal-selam': buildSpotKapalSelam(walkableObjects, interactiveObjects),
    'spot-airship': buildSpotAirship(walkableObjects, interactiveObjects),
  };

  Object.entries(spotBuilders).forEach(([spotId, entry]) => {
    const fill = createSpotOutdoorFill(spotId);
    entry.group.add(fill);
    entry.outdoorFill = fill;
    scene.add(entry.group);
  });

  const tapMarker = createSpotTapMarker();
  scene.add(tapMarker);

  const playerPion = createSpotPlayerPion();
  scene.add(playerPion);

  // Properti 3D Perburuan Harta Karun (Tahap 2 Benda Anomali & Tahap 3 Peti Harta Karun) khusus Scene Spot
  const treasureProps = createTreasurePropManager(scene, interactiveObjects, registerSpotInteractive);

  // Properti 3D Portabel Perburuan 13 Benda Anomali (v2.5 — 0 beban saat nonaktif/idle)
  const anomalyProp = createAnomalyPropManager(scene, interactiveObjects, registerSpotInteractive);

  // Properti 3D Portabel Suaka Yantra Tahap 3 (v2.6 — 0 beban saat nonaktif/idle)
  const yantraProp = createYantraSafePropManager(scene, interactiveObjects, registerSpotInteractive);

  // 3 Gerbang Navigasi Pulau: ↩ Peta 3D Pulau & ◀ / ▶ Pindah Spot Melingkar 360° (v2.6.3)
  const islandNavPortals = createIslandNavPortals(
    scene,
    interactiveObjects,
    registerSpotInteractive,
    { prefix: 'spot' }
  );

  // 5 Lambang Portal Elemen Pulau Maluku (hanya pada Spot Terbuka: spot-dermaga & spot-airship, BUKAN kapal selam)
  const elementHorizonPortals = createElementHorizonPortals(interactiveObjects);
  elementHorizonPortals.setVisible(false);
  scene.add(elementHorizonPortals.container);

  // Megastruktur Samar Penunjuk Arah Utara (hanya spot-dermaga & spot-airship, BUKAN spot-kapal-selam — v2.8.0)
  const northMegastructure = createNorthMegastructure();
  northMegastructure.setVisible(false);
  scene.add(northMegastructure.container);

  // Sistem Musim & Cuaca Prosedural Ringan (1 draw call THREE.Points — v2.8.0)
  const weatherEffect = createSceneWeatherEffect(scene);

  let activeSpotId = 'spot-dermaga';
  let isSpotVisible = false;
  let isStarFieldAllowed = false;
  let isTopView = false;

  function syncStarVisibility() {
    starField.visible = isSpotVisible && isStarFieldAllowed && !isTopView;
    const isOpenSpot = activeSpotId === 'spot-dermaga' || activeSpotId === 'spot-airship';
    elementHorizonPortals.setVisible(isSpotVisible && isOpenSpot);
    elementHorizonPortals.setTopViewMode(isTopView);
    northMegastructure.setVisible(isSpotVisible && isOpenSpot);
    northMegastructure.setTopViewMode(isTopView);
  }

  function setTopViewMode(nextTopView) {
    isTopView = Boolean(nextTopView);
    syncStarVisibility();
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isTopView = Boolean(isDroneView);
    syncStarVisibility();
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

  /**
   * Mengaktifkan tepat 1 Spot Persinggahan & mereset penuh atmosfer (sky, fog, lighting, siklus waktu)
   * agar tidak ada kebocoran warna langit/kabut antar Spot maupun dari Rumah/Pulau.
   * `spot-kapal-selam` terisolasi penuh dan selalu mempertahankan atmosfer bawah lautnya.
   */
  function setActiveSpot(spotId, { timePhase = 'siang' } = {}) {
    const cfg = getSpotConfig(spotId) || SPOT_CONFIGS['spot-dermaga'];
    activeSpotId = cfg.id;
    isSpotVisible = true;

    for (const [id, entry] of Object.entries(spotBuilders)) {
      entry.group.visible = id === activeSpotId;
    }

    const atm = cfg.atmosphere;
    const activePhase = normalizeTimePhase(timePhase);
    const useTimeCycleOverride =
      isSpotTimeCycleEligible(cfg.id) && (activePhase === 'sore' || activePhase === 'malam');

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

      isStarFieldAllowed = preset.starsVisible;
      northMegastructure.applyAtmosphere({
        timePhase: activePhase,
        fogColor: scene.fog.color,
      });
      spotWarmLight.position.set(0, 3.6, activeSpotId === 'spot-dermaga' ? -1.8 : 0.8);
      spotWarmLight.intensity = 0.55 + preset.nightLightFactor * 1.25;
    } else {
      const prevSkyMap = skyDomeMat.map;
      skyDomeMat.map = createSpotSkyDomeTexture(atm.skyTop, atm.skyMid, atm.skyHorizon);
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

      isStarFieldAllowed = false;
      if (isSpotTimeCycleEligible(cfg.id)) {
        northMegastructure.applyAtmosphere({
          timePhase: 'siang',
          fogColor: scene.fog.color,
        });
      }
      spotWarmLight.intensity = 0;
    }

    syncStarVisibility();
    tapMarker.visible = false;
    return cfg;
  }

  function hideAll() {
    isSpotVisible = false;
    isStarFieldAllowed = false;
    starField.visible = false;
    elementHorizonPortals.setVisible(false);
    northMegastructure.setVisible(false);
    weatherEffect.setWeather({ active: false });
    spotWarmLight.intensity = 0;
    for (const entry of Object.values(spotBuilders)) {
      entry.group.visible = false;
    }
    tapMarker.visible = false;
    treasureProps.setDisplay({ mode: 'none' });
    anomalyProp.setDisplay({ visible: false });
    yantraProp.setDisplay({ visible: false });
    islandNavPortals.configure({ visible: false });
  }

  function update(elapsedTime, delta = 0.016, { isIdle = false, isWalking = false } = {}) {
    const active = spotBuilders[activeSpotId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta, { isIdle });
      updateLabelClarity(active.floatingSprites, camera, delta, {
        isWalking,
        isIdle,
        isTopView,
      });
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
    treasureProps.dispose();
    anomalyProp.dispose();
    yantraProp.dispose();
    islandNavPortals.dispose();
    elementHorizonPortals.dispose();
    northMegastructure.dispose();
    weatherEffect.dispose();
    Object.values(spotBuilders).forEach((entry) => {
      disposeSpotOutdoorFill(entry.outdoorFill);
      entry.dispose?.();
    });
  }

  return {
    scene,
    camera,
    atmosphereHandles: {
      scene,
      hemiLight,
      ambientLight,
      sunLight,
      skyRadius: 180,
      getSkyObjects: () => [skyDome],
      getStarObjects: () => [starField],
    },
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setPlayerPionPosition,
    setTopViewMode,
    setActiveSpot,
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
