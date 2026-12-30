/**
 * 5 Dimensi Neraka Berbasis Lazy-Load (`import()` dinamis — Gelombang 1 v2.9.5 & Gelombang 2 v2.9.6).
 *
 * Modul ini dipisahkan menjadi *lazy chunk* tersendiri saat `npm run build` dan hanya membangun
 * **1 dimensi aktif pada satu waktu** lewat `createSingleHellDimension(dimensionId, deps)`.
 * Saat pemain berpindah ke Dimensi Neraka lain, masuk Surga, lolos ke dunia normal, atau keluar,
 * dimensi sebelumnya dibersihkan tuntas lewat `dispose()` terlebih dahulu agar 0 *memory leak*.
 *
 * 5 Dimensi Neraka Lazy-Load (melengkapi Neraka Utama `hell-caldera` menjadi 6 Dimensi Neraka):
 * 1. `hell-tsunami`   — 🌊 Lautan Tsunami Merah (*Red Tsunami Hell*):
 *    Hamparan laut merah-bara menyala di bawah langit bara dengan pijakan karang gelap tempat
 *    portal bertingkat tersebar; dinding gelombang tsunami merah-bara raksasa melengkung merayap
 *    maju & meninggi seiring waktu berjalan hingga menggulung dataran.
 * 2. `hell-eye`       — 👁 Langit Bermata Pengintai (*All-Seeing Sky Hell*):
 *    Langit merah-gelap didominasi Mata Kolosal Prosedural raksasa yang selalu menatap pemain
 *    dan terus membesar secara bertahap, memancarkan kerucut sorot cahaya merah-oranye transparan
 *    (*additive cone*) yang menyapu mengejar posisi kamera; terperangkap terlalu lama dalam sorotan
 *    atau waktu habis saat mata mencapai ukuran penuh memicu penalti Neraka konsisten.
 * 3. `hell-shrinking` — 🌋 Dataran Menyusut (*Shrinking Lava Island*):
 *    Pulau batu obsidian dikelilingi lautan lahar mendidih yang radius pijakan visual & batas
 *    kolisi jalannya (`controls.js`) menyusut sinkron secara bertahap sementara portal-portal
 *    bergeser ke radius aman dan entitas pengejar bayangan bara (*low-poly*) terus memburu pemain.
 * 4. `hell-freefall`  — 🕳 Terjun Bebas Lahar & Bayangan Hitam (*Abyssal Freefall Hell*):
 *    Pemain melayang di atas cincin pijakan batu apung & udara transparan di tengah sumur jurang
 *    sementara lapisan dinding batu jurang & pita percikan bara/angin vertikal (mesh pipih,
 *    BUKAN `THREE.Line`) meluncur cepat ke atas (*seamless vertical wrap*), lautan lahar & taring
 *    batu dasar jurang kian naik mendekat (`freefall_lava`), dan 4 bayangan hitam melayang ala
 *    *Dementor* mengejar pemain (`wraith`).
 * 5. `hell-titan`     — 👹 Titan Penjaga Neraka Kolosal (*Colossal Hell Titan — Gaya Galactus*):
 *    Final Boss raksasa kosmis bermahkota tanduk bersayap simetris, mata kosmis menyala tajam,
 *    dan rahang tungku berpijar menjulang di cakrawala Utara (`-Z`) yang kian membesar & mendekat
 *    sambil menatap pemain (`titan_loom`), sembari *object pool* tetap 4–6 entitas pengejar
 *    *low-poly* meluncur keluar langsung dari mulut & bahu Titan lalu memburu pemain (`titan_minion`).
 *
 * Standar Wajib Anti-Bug:
 * - 0 aset 3D/gambar/audio eksternal (100% Three.js + Canvas prosedural).
 * - 0 `THREE.Line` kaku, hitbox `THREE.DoubleSide` ramah sentuh HP & PC.
 * - 0 alokasi objek/mesh baru di loop `update()` (*object pooling* ramah 60 FPS HP).
 * - Patuh penuh *Smart Eco Mode* (`isIdle` / `chasePaused`: seluruh animasi & bahaya berhenti aman).
 * - `dispose()` membersihkan 100% geometri, material, tekstur, & node scene tanpa *memory leak*.
 */

import * as THREE from 'three';
import { createQuietWorldFill } from './ambient/scene-fill.js';

const ROMAN_LABELS = Object.freeze(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
const CATCH_DISTANCE_METERS = 1.85;
const TITAN_MINION_CATCH_DISTANCE = 1.8;
const SHAKE_DISTANCE_METERS = 6.0;

function createHellSkyGradientTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRedOceanTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, '#450a0a');
  baseGrad.addColorStop(0.5, '#7f1d1d');
  baseGrad.addColorStop(1.0, '#450a0a');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Riak gelombang bara melintang
  for (let i = 0; i < 42; i += 1) {
    const y = (i / 42) * 512;
    const h = 5 + (i % 4) * 3;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(251, 146, 60, 0.34)'
        : i % 2 === 0
          ? 'rgba(239, 68, 68, 0.42)'
          : 'rgba(127, 29, 29, 0.55)';
    ctx.beginPath();
    ctx.ellipse(256 + Math.sin(i * 1.1) * 70, y, 220, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

function createTsunamiWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Gradasi vertikal: dasar merah pekat -> badan merah menyala -> puncak buih bara kuning-putih
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#fef08a');
  grad.addColorStop(0.11, '#fb923c');
  grad.addColorStop(0.28, '#dc2626');
  grad.addColorStop(0.62, '#991b1b');
  grad.addColorStop(1.0, '#2a0406');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Alur arus & riak gelombang naik
  for (let i = 0; i < 64; i += 1) {
    const x = (i / 64) * 512;
    const w = 10 + (i % 5) * 6;
    const streakGrad = ctx.createLinearGradient(x, 0, x, 512);
    streakGrad.addColorStop(0.0, 'rgba(254, 249, 195, 0.72)');
    streakGrad.addColorStop(0.25, 'rgba(249, 115, 22, 0.45)');
    streakGrad.addColorStop(0.75, 'rgba(185, 28, 28, 0.30)');
    streakGrad.addColorStop(1.0, 'rgba(42, 4, 6, 0.10)');
    ctx.fillStyle = streakGrad;
    ctx.fillRect(x, 0, w, 512);
  }

  // Puncak buih bara menyala di bagian atas tekstur
  for (let i = 0; i < 36; i += 1) {
    const cx = (i / 36) * 512 + 8;
    const cy = 22 + Math.sin(i * 1.4) * 14;
    const rad = 14 + (i % 4) * 7;
    const foamGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    foamGrad.addColorStop(0.0, 'rgba(255, 251, 235, 0.96)');
    foamGrad.addColorStop(0.55, 'rgba(251, 146, 60, 0.72)');
    foamGrad.addColorStop(1.0, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = foamGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

function createColossalEyeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Sklera gelap merah-darah
  const scleraGrad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256);
  scleraGrad.addColorStop(0.0, '#450a0a');
  scleraGrad.addColorStop(0.55, '#2b0608');
  scleraGrad.addColorStop(0.85, '#190305');
  scleraGrad.addColorStop(1.0, '#090102');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Urat merah bercabang di sklera (tanpa THREE.Line, murni 2D Canvas!)
  ctx.save();
  ctx.translate(256, 256);
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(220, 38, 38, 0.58)' : 'rgba(249, 115, 22, 0.36)';
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    const r0 = 108;
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    const midA = a + Math.sin(i * 2.1) * 0.14;
    ctx.quadraticCurveTo(Math.cos(midA) * 175, Math.sin(midA) * 175, Math.cos(a) * 246, Math.sin(a) * 246);
    ctx.stroke();
  }
  ctx.restore();

  // Iris bara berpendar tajam (kuning -> oranye -> merah tua)
  const irisGrad = ctx.createRadialGradient(256, 256, 24, 256, 256, 112);
  irisGrad.addColorStop(0.0, '#fef08a');
  irisGrad.addColorStop(0.32, '#f97316');
  irisGrad.addColorStop(0.72, '#dc2626');
  irisGrad.addColorStop(0.94, '#7f1d1d');
  irisGrad.addColorStop(1.0, 'rgba(69, 10, 10, 0)');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(256, 256, 112, 0, Math.PI * 2);
  ctx.fill();

  // Serat radial iris
  ctx.save();
  ctx.translate(256, 256);
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(127, 29, 29, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.lineTo(Math.cos(a) * 102, Math.sin(a) * 102);
    ctx.stroke();
  }
  ctx.restore();

  // Pupil celah vertikal hitam tajam + tepi pijar emas
  ctx.fillStyle = '#050102';
  ctx.beginPath();
  ctx.ellipse(256, 256, 28, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSearchlightBeamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(254, 240, 138, 0.72)');
  grad.addColorStop(0.28, 'rgba(249, 115, 22, 0.46)');
  grad.addColorStop(0.72, 'rgba(239, 68, 68, 0.28)');
  grad.addColorStop(1.0, 'rgba(220, 38, 38, 0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBoilingLavaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(256, 256, 18, 256, 256, 256);
  grad.addColorStop(0.0, '#fef08a');
  grad.addColorStop(0.32, '#fb923c');
  grad.addColorStop(0.68, '#dc2626');
  grad.addColorStop(1.0, '#7f1d1d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 54; i += 1) {
    const cx = ((i * 89) % 480) + 16;
    const cy = ((i * 137) % 480) + 16;
    const rx = 16 + (i % 5) * 8;
    const ry = 10 + (i % 4) * 6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i * 0.65) % Math.PI);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(24, 6, 6, 0.80)' : 'rgba(62, 12, 9, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.56)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.needsUpdate = true;
  return tex;
}

function createAbyssShaftWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Lapisan batu basal jurang gelap dengan guratan vertikal & retakan bara
  const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
  baseGrad.addColorStop(0.0, '#120608');
  baseGrad.addColorStop(0.5, '#1e0b0d');
  baseGrad.addColorStop(1.0, '#120608');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Guratan vertikal cadas jurang agar ilusi terjun bebas sangat terasa
  for (let i = 0; i < 46; i += 1) {
    const x = (i / 46) * 512;
    const w = 8 + (i % 5) * 6;
    ctx.fillStyle =
      i % 4 === 0
        ? 'rgba(54, 15, 16, 0.58)'
        : i % 2 === 0
          ? 'rgba(10, 3, 5, 0.72)'
          : 'rgba(82, 22, 18, 0.32)';
    ctx.fillRect(x, 0, w, 512);
  }

  // Retakan urat magma menyala memanjang
  for (let i = 0; i < 18; i += 1) {
    const sx = ((i * 73) % 480) + 16;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.65)' : 'rgba(239, 68, 68, 0.52)';
    ctx.lineWidth = i % 3 === 0 ? 3.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    for (let step = 1; step <= 8; step += 1) {
      const py = (step / 8) * 512;
      const px = sx + Math.sin(step * 1.4 + i) * 14;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  tex.needsUpdate = true;
  return tex;
}

function createWindStreakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 32, 128);

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 237, 213, 0)');
  grad.addColorStop(0.24, 'rgba(251, 146, 60, 0.55)');
  grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.92)');
  grad.addColorStop(0.76, 'rgba(239, 68, 68, 0.48)');
  grad.addColorStop(1.0, 'rgba(127, 29, 29, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(6, 0, 20, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTitanArmorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Baja kosmis gelap keunguan-obsidian dengan sekat panel & pendar bara tipis
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0.0, '#16091f');
  grad.addColorStop(0.5, '#260b24');
  grad.addColorStop(1.0, '#120614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(249, 115, 22, 0.32)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const pos = 32 + i * 64;
    ctx.strokeRect(10, pos - 24, 236, 48);
  }
  ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Membangun geometri dinding gelombang tsunami melengkung raksasa (melengkung ke atas dan
 * membusur ke arah pemain seperti puncak ombak yang siap menggulung).
 */
function createCurvedTsunamiGeometry(width = 108, height = 22, segX = 40, segY = 14) {
  const geo = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) + 0.5; // 0..1 kiri ke kanan
    const v = pos.getY(i) + 0.5; // 0..1 dasar ke puncak gelombang
    const xCentered = (u - 0.5) * width;
    // Lengkung horizontal memeluk pulau di depan
    const arcZ = Math.cos((u - 0.5) * Math.PI * 0.9) * 14 - 14;
    // Profil ombak menggulung: dasar miring maju, puncak melengkung ke depan (+Z) seperti barrel wave
    const curlAngle = v * Math.PI * 0.72;
    const y = Math.sin(curlAngle) * height + Math.sin(u * Math.PI * 6) * 0.65 * v;
    const forwardCurlZ = (1 - Math.cos(curlAngle)) * 9.5 + Math.pow(v, 2.2) * 5.2;
    pos.setXYZ(i, xCentered, y, arcZ + forwardCurlZ);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Membangun 1 Dimensi Neraka Lazy-Load (`'hell-tsunami' | 'hell-eye' | 'hell-shrinking' | 'hell-freefall' | 'hell-titan'`)
 * secara on-demand dengan jumlah portal bertingkat (`5..10`), hitbox `THREE.DoubleSide`,
 * kepatuhan penuh *Smart Eco Mode*, & `dispose()` bersih tanpa *memory leak*.
 */
export function createSingleHellDimension(
  dimensionId,
  {
    decorRoot,
    raycastRoot,
    portalCount = 5,
    hellDepth = 1,
    registerInteractive,
    createFloatingSignSprite,
    createPortalSwirlTexture,
    createSoftParticleTexture,
  }
) {
  const trackedDisposables = new Set();
  const track = (resource) => {
    if (resource && typeof resource.dispose === 'function') {
      trackedDisposables.add(resource);
    }
    return resource;
  };
  const trackTreeResources = (rootObj) => {
    rootObj.traverse((child) => {
      if (child.geometry) track(child.geometry);
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          track(m);
          if (m.map) track(m.map);
          if (m.emissiveMap) track(m.emissiveMap);
        });
      }
    });
  };

  const clampedPortalCount = Math.max(5, Math.min(10, Math.floor(Number(portalCount) || 5)));

  const decorGroup = new THREE.Group();
  decorGroup.name = `lazy-${dimensionId}-decor`;
  decorRoot.add(decorGroup);
  const hellFill = createQuietWorldFill('hell');
  decorGroup.add(hellFill.group);

  const raycastGroup = new THREE.Group();
  raycastGroup.name = `lazy-${dimensionId}-raycast`;
  raycastRoot.add(raycastGroup);

  // Portal Bara Identik (0 kebocoran visual!) — dipakai seragam oleh seluruh portal di dimensi aktif
  const portalSwirlTex = track(createPortalSwirlTexture('#fef08a', '#f97316', '#991b1b'));
  const portalStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a0c0a,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.42,
      roughness: 0.48,
      metalness: 0.42,
    })
  );
  const portalGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 1.15,
      roughness: 0.2,
    })
  );
  const portalCurtainMat = track(
    new THREE.MeshBasicMaterial({
      map: portalSwirlTex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const portalRingFloorMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const portalHitboxMat = track(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  const sharedPortalColGeo = track(new THREE.BoxGeometry(0.48, 3.85, 0.62));
  const sharedPortalArchGeo = track(new THREE.BoxGeometry(3.18, 0.56, 0.7));
  const sharedPortalRingGeo = track(new THREE.TorusGeometry(1.38, 0.06, 6, 26));
  const sharedPortalCurtainGeo = track(new THREE.CircleGeometry(1.34, 24));
  const sharedPortalFloorRingGeo = track(new THREE.RingGeometry(0.86, 1.24, 22));
  const sharedPortalHitboxGeo = track(new THREE.BoxGeometry(3.6, 4.6, 2.4));

  const builtPortals = [];
  function createIdenticalHellPortal(doorIndex, { accentHex = '#fb923c', prefix = '🔥 Portal Bara' } = {}) {
    const roman = ROMAN_LABELS[doorIndex % ROMAN_LABELS.length];
    const group = new THREE.Group();

    const colL = new THREE.Mesh(sharedPortalColGeo, portalStoneMat);
    colL.position.set(-1.32, 1.92, 0);
    group.add(colL);

    const colR = new THREE.Mesh(sharedPortalColGeo, portalStoneMat);
    colR.position.set(1.32, 1.92, 0);
    group.add(colR);

    const arch = new THREE.Mesh(sharedPortalArchGeo, portalStoneMat);
    arch.position.set(0, 4.02, 0);
    group.add(arch);

    const innerRing = new THREE.Mesh(sharedPortalRingGeo, portalGlowMat);
    innerRing.position.set(0, 2.02, 0.02);
    group.add(innerRing);

    const curtain = new THREE.Mesh(sharedPortalCurtainGeo, portalCurtainMat);
    curtain.position.set(0, 2.02, 0.04);
    group.add(curtain);

    const floorSigil = new THREE.Mesh(sharedPortalFloorRingGeo, portalRingFloorMat);
    floorSigil.rotation.x = -Math.PI / 2;
    floorSigil.position.set(0, 0.055, 0.45);
    group.add(floorSigil);

    const labelSprite = createFloatingSignSprite(
      `${prefix} ${roman}`,
      accentHex,
      'rgba(18, 6, 6, 0.88)',
      '#fef3c7',
      3.7,
      0.9
    );
    labelSprite.position.set(0, 4.88, 0.1);
    group.add(labelSprite);
    if (labelSprite.material?.map) track(labelSprite.material.map);
    if (labelSprite.material) track(labelSprite.material);

    const hitbox = new THREE.Mesh(sharedPortalHitboxGeo, portalHitboxMat);
    hitbox.position.set(0, 2.25, 0.25);
    group.add(hitbox);

    const interactive = registerInteractive(group, {
      id: `${dimensionId}-portal-${doorIndex}`,
      type: 'void-portal',
      doorIndex,
      arenaPhase: 'hell',
      label: `${prefix} ${roman} — Klik untuk Masuk Portal`,
      highlightColor: 0xfb923c,
    });
    raycastGroup.add(interactive);
    builtPortals.push({ group: interactive, curtain, floorSigil, innerRing, angle: 0, phase: doorIndex * 0.7 });
    return interactive;
  }

  let customUpdate = () => ({
    hazardTriggered: false,
    hazardReason: '',
    hazardIntensity: 0,
    hazardWarningText: '',
    dynamicWalkRadius: 0,
    stalkerDistance: Infinity,
  });

  // =========================================================================
  // 1. `hell-tsunami` — 🌊 LAUTAN TSUNAMI MERAH (*Red Tsunami Hell*)
  // =========================================================================
  if (dimensionId === 'hell-tsunami') {
    const skyTex = track(
      createHellSkyGradientTexture([
        [0.0, '#090102'],
        [0.3, '#2d0607'],
        [0.58, '#7f1d1d'],
        [0.8, '#dc2626'],
        [0.95, '#f97316'],
        [1.0, '#fef08a'],
      ])
    );
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(132, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(skyDome);

    // Hamparan laut merah gelap menyala
    const redOceanTex = track(createRedOceanTexture());
    const redOceanMat = track(
      new THREE.MeshStandardMaterial({
        map: redOceanTex,
        color: 0xdc2626,
        emissive: 0x991b1b,
        emissiveMap: redOceanTex,
        emissiveIntensity: 1.15,
        roughness: 0.28,
        metalness: 0.22,
      })
    );
    const redOcean = new THREE.Mesh(track(new THREE.CircleGeometry(122, 40)), redOceanMat);
    redOcean.rotation.x = -Math.PI / 2;
    redOcean.position.y = -1.1;
    decorGroup.add(redOcean);

    // Pijakan karang / pelataran basalt gelap tempat pemain & portal berdiri
    const reefMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a0e10,
        emissive: 0x450a0a,
        emissiveIntensity: 0.32,
        roughness: 0.82,
        metalness: 0.18,
      })
    );
    const reefPlatform = new THREE.Mesh(track(new THREE.CylinderGeometry(17.8, 19.6, 1.4, 32)), reefMat);
    reefPlatform.position.y = -0.7;
    reefPlatform.userData.walkable = true;
    raycastGroup.add(reefPlatform);

    // Cincin tepi karang & batu-batu karang keliling
    const emberEdgeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const reefEdgeGlow = new THREE.Mesh(track(new THREE.RingGeometry(17.2, 18.0, 40)), emberEdgeMat);
    reefEdgeGlow.rotation.x = -Math.PI / 2;
    reefEdgeGlow.position.y = 0.03;
    decorGroup.add(reefEdgeGlow);

    const coralRockGeo = track(new THREE.DodecahedronGeometry(1.5, 0));
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + 0.15;
      const rad = 18.2 + (i % 3) * 0.9;
      const rock = new THREE.Mesh(coralRockGeo, reefMat);
      rock.position.set(Math.cos(a) * rad, -0.35 + (i % 2) * 0.35, Math.sin(a) * rad);
      rock.scale.set(1.1 + (i % 3) * 0.3, 0.85 + (i % 4) * 0.35, 1.0);
      rock.rotation.set(i * 0.4, a, i * 0.2);
      decorGroup.add(rock);
    }

    // Dinding Gelombang Tsunami Merah-Bara Raksasa Melengkung
    const tsunamiGroup = new THREE.Group();
    const tsunamiTex = track(createTsunamiWallTexture());
    const tsunamiGeo = track(createCurvedTsunamiGeometry(114, 22, 40, 14));
    const tsunamiMat = track(
      new THREE.MeshStandardMaterial({
        map: tsunamiTex,
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveMap: tsunamiTex,
        emissiveIntensity: 1.35,
        roughness: 0.22,
        metalness: 0.15,
        side: THREE.DoubleSide,
      })
    );
    const tsunamiMesh = new THREE.Mesh(tsunamiGeo, tsunamiMat);
    tsunamiGroup.add(tsunamiMesh);

    // Puncak buih pijar raksasa sepanjang punggung gelombang
    const crestFoamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.74,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const crestFoam = new THREE.Mesh(track(new THREE.CylinderGeometry(1.2, 2.8, 108, 12, 1, true)), crestFoamMat);
    crestFoam.rotation.z = Math.PI / 2;
    crestFoam.position.set(0, 19.6, 9.2);
    tsunamiGroup.add(crestFoam);

    // Kabut semprotan merah di kaki gelombang
    const baseSprayMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const baseSpray = new THREE.Mesh(track(new THREE.PlaneGeometry(112, 6.2)), baseSprayMat);
    baseSpray.position.set(0, 2.2, 8.2);
    tsunamiGroup.add(baseSpray);

    const waveLight = new THREE.PointLight(0xff3b1f, 4.2, 72, 1.1);
    waveLight.position.set(0, 14, 14);
    tsunamiGroup.add(waveLight);

    const START_WAVE_Z = -74;
    const END_WAVE_Z = 14;
    tsunamiGroup.position.set(0, -1.2, START_WAVE_Z);
    tsunamiGroup.scale.set(1, 0.72, 1);
    decorGroup.add(tsunamiGroup);

    // Partikel buih bara melayang (1 draw call)
    const SPRAY_COUNT = 160;
    const sprayPositions = new Float32Array(SPRAY_COUNT * 3);
    const spraySpeeds = new Float32Array(SPRAY_COUNT);
    for (let i = 0; i < SPRAY_COUNT; i += 1) {
      sprayPositions[i * 3] = (Math.random() - 0.5) * 48;
      sprayPositions[i * 3 + 1] = Math.random() * 14;
      sprayPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
      spraySpeeds[i] = 1.2 + Math.random() * 2.2;
    }
    const sprayGeom = track(new THREE.BufferGeometry());
    sprayGeom.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
    const sprayTex = track(
      createSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(239, 68, 68, 0.75)')
    );
    const sprayPoints = new THREE.Points(
      sprayGeom,
      track(
        new THREE.PointsMaterial({
          map: sprayTex,
          size: 0.55,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(sprayPoints);

    // Sebar `portalCount` (5..10) portal identik secara acak melingkar di pelataran karang
    const angleOffset = Math.random() * Math.PI * 2;
    const portalRadius = 13.6;
    for (let i = 0; i < clampedPortalCount; i += 1) {
      const a = angleOffset + (i / clampedPortalCount) * Math.PI * 2;
      const p = createIdenticalHellPortal(i, {
        accentHex: '#fb7185',
        prefix: '🌊 Portal Ombak',
      });
      p.position.set(Math.cos(a) * portalRadius, 0, Math.sin(a) * portalRadius);
      p.lookAt(0, 0, 0);
      builtPortals[i].angle = a;
    }

    let waveProgress = 0;
    customUpdate = (elapsed, dt, { isIdle, chasePaused, cameraPosition, timerRatio }) => {
      if (!chasePaused) {
        const targetProg = Math.max(0, Math.min(1, 1 - (Number(timerRatio) ?? 1)));
        waveProgress = Math.max(waveProgress, targetProg);
      }

      const waveZ = THREE.MathUtils.lerp(START_WAVE_Z, END_WAVE_Z, waveProgress);
      const waveHeightScale = THREE.MathUtils.lerp(0.72, 1.88, waveProgress);
      tsunamiGroup.position.z = waveZ;
      tsunamiGroup.scale.set(1, waveHeightScale, 1);

      if (!isIdle) {
        redOceanTex.offset.y = (redOceanTex.offset.y + dt * 0.16) % 1;
        tsunamiTex.offset.x = (tsunamiTex.offset.x + dt * 0.08) % 1;
        crestFoamMat.opacity = 0.62 + Math.sin(elapsed * 5.2) * 0.18;
        waveLight.intensity = 3.8 + waveProgress * 2.4 + Math.sin(elapsed * 6.5) * 0.6;

        const posAttr = sprayGeom.getAttribute('position');
        for (let i = 0; i < SPRAY_COUNT; i += 1) {
          let z = posAttr.getZ(i) + spraySpeeds[i] * dt * 2.1;
          let y = posAttr.getY(i) + Math.sin(elapsed * 2 + i) * dt * 0.6;
          if (z > 24) z = -24;
          if (y < 0.3 || y > 15) y = 1.0 + (i % 7);
          posAttr.setY(i, y);
          posAttr.setZ(i, z);
        }
        posAttr.needsUpdate = true;
      }

      const waveFrontZ = waveZ + 10.5;
      const distToPlayer = (cameraPosition?.z ?? 10) - waveFrontZ;
      const proximityIntensity = Math.max(0, Math.min(1, 1 - distToPlayer / 34));
      const hazardIntensity = Math.max(waveProgress * 0.72, proximityIntensity);
      const engulfed = !chasePaused && (distToPlayer <= 0.6 || waveProgress >= 0.992);

      let hazardWarningText = '';
      if (distToPlayer < 16 || waveProgress > 0.68) {
        hazardWarningText = `🌊 TSUNAMI MERAH MENDEKAT! (${Math.max(0, Math.round(distToPlayer))}m) — SEGERA MASUK PORTAL!`;
      } else if (waveProgress > 0.32) {
        hazardWarningText = `🌊 Gelombang Tsunami Merah merayap maju (${Math.round(waveProgress * 100)}%)`;
      }

      return {
        hazardTriggered: engulfed,
        hazardReason: engulfed ? 'tsunami' : '',
        hazardIntensity,
        hazardWarningText,
        dynamicWalkRadius: 16.4,
        stalkerDistance: Math.max(0.5, distToPlayer),
      };
    };
  }

  // =========================================================================
  // 2. `hell-eye` — 👁 LANGIT BERMATA PENGINTAI (*All-Seeing Sky Hell*)
  // =========================================================================
  else if (dimensionId === 'hell-eye') {
    const skyTex = track(
      createHellSkyGradientTexture([
        [0.0, '#070104'],
        [0.28, '#26040a'],
        [0.56, '#5c0c14'],
        [0.82, '#991b1b'],
        [1.0, '#dc2626'],
      ])
    );
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(132, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(skyDome);

    // Pelataran obsidian gelap tempat portal tersebar
    const plainMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x160a0d,
        emissive: 0x3b0810,
        emissiveIntensity: 0.28,
        roughness: 0.52,
        metalness: 0.26,
      })
    );
    const obsidianPlain = new THREE.Mesh(track(new THREE.CylinderGeometry(20.5, 22.0, 1.2, 36)), plainMat);
    obsidianPlain.position.y = -0.6;
    obsidianPlain.userData.walkable = true;
    raycastGroup.add(obsidianPlain);

    // Cincin rune samar di lantai
    const runeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    [6.5, 13.0, 19.6].forEach((rr) => {
      const rMesh = new THREE.Mesh(track(new THREE.RingGeometry(rr, rr + 0.16, 40)), runeMat);
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.y = 0.025;
      decorGroup.add(rMesh);
    });

    // Siluet monolit tajam di horizon jauh
    const spireMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a0709,
        emissive: 0x450a0a,
        emissiveIntensity: 0.25,
        roughness: 0.85,
      })
    );
    const spireGeo = track(new THREE.ConeGeometry(2.8, 18, 5));
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const rad = 33 + (i % 3) * 5;
      const sp = new THREE.Mesh(spireGeo, spireMat);
      sp.position.set(Math.cos(a) * rad, 6 + (i % 4) * 1.8, Math.sin(a) * rad);
      sp.rotation.y = a;
      decorGroup.add(sp);
    }

    // MATA KOLOSAL PROSEDURAL di Cakrawala Atas
    const eyePivot = new THREE.Group();
    const EYE_POS = new THREE.Vector3(0, 27.5, -42.0);
    eyePivot.position.copy(EYE_POS);
    decorGroup.add(eyePivot);

    const eyeTex = track(createColossalEyeTexture());
    const eyeMat = track(
      new THREE.MeshStandardMaterial({
        map: eyeTex,
        emissive: 0xef4444,
        emissiveMap: eyeTex,
        emissiveIntensity: 1.45,
        roughness: 0.24,
        metalness: 0.12,
      })
    );
    // Bola mata menghadap +Z lokal (sisi UV tengah ditaruh di +Z via rotasi Y -PI/2)
    const eyeSphere = new THREE.Mesh(track(new THREE.SphereGeometry(10.5, 28, 20)), eyeMat);
    eyeSphere.rotation.y = -Math.PI / 2;
    eyePivot.add(eyeSphere);

    // Kelopak & lingkaran halo bara berputar mengelilingi mata kolosal
    const eyeHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const eyeHaloOuter = new THREE.Mesh(track(new THREE.TorusGeometry(13.2, 0.38, 8, 36)), eyeHaloMat);
    eyePivot.add(eyeHaloOuter);

    const eyeHaloInner = new THREE.Mesh(track(new THREE.TorusGeometry(11.6, 0.24, 6, 32)), eyeHaloMat);
    eyePivot.add(eyeHaloInner);

    const eyePointLight = new THREE.PointLight(0xff4500, 4.5, 95, 1.1);
    eyePointLight.position.set(0, 0, 12);
    eyePivot.add(eyePointLight);

    // Kerucut Sorot Cahaya Merah-Oranye Transparan (*Additive Cone*) dari pupil ke daratan
    const beamTex = track(createSearchlightBeamTexture());
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        map: beamTex,
        color: 0xff5a1f,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    // Geometri kerucut dengan pangkal (ujung lancip) di y=0 dan dasar lingkaran (r=1) di y=-1 agar mudah di-scale & di-orientasikan
    const beamGeo = track(new THREE.ConeGeometry(1, 1, 24, 1, true));
    beamGeo.translate(0, -0.5, 0);
    const searchlightCone = new THREE.Mesh(beamGeo, beamMat);
    searchlightCone.position.copy(EYE_POS);
    decorGroup.add(searchlightCone);

    // Cakram sorotan & cincin bahaya di permukaan daratan
    const spotGroundGroup = new THREE.Group();
    spotGroundGroup.position.set(0, 0.07, -4);
    decorGroup.add(spotGroundGroup);

    const spotDiscMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const spotDisc = new THREE.Mesh(track(new THREE.CircleGeometry(1, 32)), spotDiscMat);
    spotDisc.rotation.x = -Math.PI / 2;
    spotGroundGroup.add(spotDisc);

    const spotRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const spotRing = new THREE.Mesh(track(new THREE.RingGeometry(0.92, 1.04, 36)), spotRingMat);
    spotRing.rotation.x = -Math.PI / 2;
    spotRing.position.y = 0.02;
    spotGroundGroup.add(spotRing);

    // Partikel abu bara tipis (1 draw call)
    const ASH_COUNT = 130;
    const ashPos = new Float32Array(ASH_COUNT * 3);
    for (let i = 0; i < ASH_COUNT; i += 1) {
      ashPos[i * 3] = (Math.random() - 0.5) * 46;
      ashPos[i * 3 + 1] = Math.random() * 18;
      ashPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    const ashGeom = track(new THREE.BufferGeometry());
    ashGeom.setAttribute('position', new THREE.BufferAttribute(ashPos, 3));
    const ashTex = track(createSoftParticleTexture('rgba(254, 215, 170, 0.95)', 'rgba(220, 38, 38, 0.55)'));
    const ashPoints = new THREE.Points(
      ashGeom,
      track(
        new THREE.PointsMaterial({
          map: ashTex,
          size: 0.42,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(ashPoints);

    // Sebar `portalCount` (5..10) portal identik di sekeliling pelataran
    const angleOffset = Math.random() * Math.PI * 2;
    const portalRadius = 15.6;
    for (let i = 0; i < clampedPortalCount; i += 1) {
      const a = angleOffset + (i / clampedPortalCount) * Math.PI * 2;
      const p = createIdenticalHellPortal(i, {
        accentHex: '#f97316',
        prefix: '👁 Portal Intai',
      });
      p.position.set(Math.cos(a) * portalRadius, 0, Math.sin(a) * portalRadius);
      p.lookAt(0, 0, 0);
      builtPortals[i].angle = a;
    }

    const spotPos = new THREE.Vector3(0, 0.07, -6);
    const beamDir = new THREE.Vector3();
    const beamUp = new THREE.Vector3(0, -1, 0);
    const beamQuat = new THREE.Quaternion();
    const pupilOrigin = new THREE.Vector3();
    let eyeExposure = 0; // 0..1 (penuh = terbakar sorotan mata)
    let eyeProgress = 0;

    customUpdate = (elapsed, dt, { isIdle, chasePaused, cameraPosition, timerRatio }) => {
      const camX = cameraPosition?.x ?? 0;
      const camZ = cameraPosition?.z ?? 10;

      if (!chasePaused) {
        const targetProg = Math.max(0, Math.min(1, 1 - (Number(timerRatio) ?? 1)));
        eyeProgress = Math.max(eyeProgress, targetProg);
      }

      // Mata terus membesar bertahap seiring waktu berjalan & selalu menatap pemain
      const eyeScale = THREE.MathUtils.lerp(0.62, 1.56, eyeProgress);
      eyePivot.scale.setScalar(eyeScale);
      eyePivot.lookAt(camX, 1.7, camZ);

      if (!isIdle) {
        eyeHaloOuter.rotation.z = elapsed * 0.55;
        eyeHaloInner.rotation.z = -elapsed * 0.85;
        eyeMat.emissiveIntensity = 1.35 + eyeProgress * 0.55 + Math.sin(elapsed * 4.2) * 0.16;

        const posAttr = ashGeom.getAttribute('position');
        for (let i = 0; i < ASH_COUNT; i += 1) {
          let y = posAttr.getY(i) - dt * (0.45 + (i % 4) * 0.15);
          if (y < 0.2) y = 18;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      // Sorot mata menyapu mengejar pemain (kecepatan wajar agar pemain bisa menghindar sambil berlari)
      const beamRadius = 4.1 + eyeProgress * 1.35;
      if (!chasePaused) {
        const sweepX = camX + Math.sin(elapsed * 1.35) * 1.9;
        const sweepZ = camZ + Math.cos(elapsed * 1.05) * 1.9;
        const dx = sweepX - spotPos.x;
        const dz = sweepZ - spotPos.z;
        const d = Math.hypot(dx, dz);
        const trackSpeed = Math.min(4.4, 3.05 + hellDepth * 0.18 + eyeProgress * 0.55);
        if (d > 0.08) {
          const step = Math.min(d, trackSpeed * dt);
          spotPos.x += (dx / d) * step;
          spotPos.z += (dz / d) * step;
        }
        // Batasi titik sorot tetap di dalam pelataran
        const rSpot = Math.hypot(spotPos.x, spotPos.z);
        if (rSpot > 18.2) {
          spotPos.x = (spotPos.x / rSpot) * 18.2;
          spotPos.z = (spotPos.z / rSpot) * 18.2;
        }
      }

      // Orientasikan kerucut sorot dari pusat pupil ke titik sorotan daratan
      pupilOrigin.copy(EYE_POS);
      beamDir.subVectors(spotPos, pupilOrigin);
      const beamLen = Math.max(1, beamDir.length());
      beamDir.divideScalar(beamLen);
      beamQuat.setFromUnitVectors(beamUp, beamDir);

      searchlightCone.position.copy(pupilOrigin);
      searchlightCone.quaternion.copy(beamQuat);
      searchlightCone.scale.set(beamRadius, beamLen, beamRadius);

      spotGroundGroup.position.set(spotPos.x, 0.07, spotPos.z);
      spotGroundGroup.scale.set(beamRadius, 1, beamRadius);

      const playerDistToBeam = Math.hypot(camX - spotPos.x, camZ - spotPos.z);
      const inBeam = playerDistToBeam <= beamRadius;

      if (!chasePaused) {
        if (inBeam) {
          eyeExposure = Math.min(1, eyeExposure + dt * 0.33);
        } else {
          eyeExposure = Math.max(0, eyeExposure - dt * 0.25);
        }
      }

      beamMat.opacity = inBeam ? 0.52 + Math.sin(elapsed * 14) * 0.12 : 0.32;
      spotDiscMat.opacity = inBeam ? 0.58 + Math.sin(elapsed * 16) * 0.14 : 0.34;
      spotDiscMat.color.setHex(inBeam ? 0xef4444 : 0xf97316);
      spotRingMat.color.setHex(inBeam ? 0xffffff : 0xfef08a);

      const burned = !chasePaused && eyeExposure >= 1.0;
      const hazardIntensity = Math.max(eyeExposure, eyeProgress * 0.55);
      let hazardWarningText = '';
      if (inBeam) {
        hazardWarningText = `👁 TERKUNCI SOROT MATA! LARI KELUAR! (${Math.round(eyeExposure * 100)}%)`;
      } else if (eyeExposure > 0.15) {
        hazardWarningText = `👁 Waspada sorot mata raksasa (${Math.round(eyeExposure * 100)}%)`;
      } else if (eyeProgress > 0.65) {
        hazardWarningText = `👁 Mata Pengintai hampir penuh (${Math.round(eyeProgress * 100)}%) — Cepat pilih portal!`;
      }

      return {
        hazardTriggered: burned,
        hazardReason: burned ? 'eye_beam' : '',
        hazardIntensity,
        hazardWarningText,
        dynamicWalkRadius: 19.2,
        stalkerDistance: inBeam ? Math.max(1.0, (1 - eyeExposure) * 5.0) : Math.max(4.5, playerDistToBeam),
      };
    };
  }

  // =========================================================================
  // 3. `hell-shrinking` — 🌋 DATARAN MENYUSUT (*Shrinking Lava Island*)
  // =========================================================================
  else if (dimensionId === 'hell-shrinking') {
    const skyTex = track(
      createHellSkyGradientTexture([
        [0.0, '#120202'],
        [0.32, '#450a0a'],
        [0.62, '#991b1b'],
        [0.84, '#ea580c'],
        [1.0, '#fde047'],
      ])
    );
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(132, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(skyDome);

    // Lautan lahar mendidih mengelilingi pulau obsidian
    const lavaTex = track(createBoilingLavaTexture());
    const lavaSeaMat = track(
      new THREE.MeshStandardMaterial({
        map: lavaTex,
        color: 0xff5a1f,
        emissive: 0xea580c,
        emissiveMap: lavaTex,
        emissiveIntensity: 1.5,
        roughness: 0.34,
      })
    );
    const lavaSea = new THREE.Mesh(track(new THREE.CircleGeometry(124, 42)), lavaSeaMat);
    lavaSea.rotation.x = -Math.PI / 2;
    lavaSea.position.y = -0.82;
    decorGroup.add(lavaSea);

    // Kerucut gunung berapi jauh di horizon
    const volcanoMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1c0b09,
        emissive: 0x450a0a,
        emissiveIntensity: 0.28,
        roughness: 0.88,
      })
    );
    const volcanoGeo = track(new THREE.ConeGeometry(8.5, 22, 6));
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const rad = 42 + (i % 3) * 8;
      const vol = new THREE.Mesh(volcanoGeo, volcanoMat);
      vol.position.set(Math.cos(a) * rad, 8.5, Math.sin(a) * rad);
      vol.rotation.y = a;
      decorGroup.add(vol);
    }

    // Pulau / Dataran Batu Obsidian yang menyusut dinamis (radius dasar = 1, di-scale setiap frame)
    const START_RADIUS = 19.2;
    const MIN_RADIUS = 4.8;

    const islandMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a1114,
        emissive: 0x3b0d08,
        emissiveIntensity: 0.34,
        roughness: 0.72,
        metalness: 0.25,
      })
    );
    const islandMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(1, 1.07, 1.4, 36)), islandMat);
    islandMesh.position.y = -0.7;
    islandMesh.scale.set(START_RADIUS, 1, START_RADIUS);
    islandMesh.userData.walkable = true;
    raycastGroup.add(islandMesh);

    // Cincin tepian lahar berpijar (menyusut sinkron dengan pulau agar batas bahaya 100% jelas!)
    const rimMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const lavaRimRing = new THREE.Mesh(track(new THREE.RingGeometry(0.955, 1.045, 48)), rimMat);
    lavaRimRing.rotation.x = -Math.PI / 2;
    lavaRimRing.position.y = 0.04;
    lavaRimRing.scale.set(START_RADIUS, START_RADIUS, 1);
    decorGroup.add(lavaRimRing);

    const outerMagmaHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const outerMagmaHalo = new THREE.Mesh(track(new THREE.RingGeometry(1.02, 1.18, 48)), outerMagmaHaloMat);
    outerMagmaHalo.rotation.x = -Math.PI / 2;
    outerMagmaHalo.position.y = -0.35;
    outerMagmaHalo.scale.set(START_RADIUS, START_RADIUS, 1);
    decorGroup.add(outerMagmaHalo);

    // Entitas Pengejar Neraka (*Low-Poly* Bayangan Bara) yang terus memburu pemain di dataran menyusut
    const stalkerGroup = new THREE.Group();
    stalkerGroup.name = 'hell-shrinking-ember-stalker';
    const stalkerBodyMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f0608,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.72,
        roughness: 0.48,
        metalness: 0.35,
      })
    );
    const stalkerCoreMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 1.85,
        roughness: 0.18,
      })
    );
    const stalkerCloak = new THREE.Mesh(track(new THREE.ConeGeometry(0.88, 2.35, 7, 1, true)), stalkerBodyMat);
    stalkerCloak.position.y = 1.38;
    stalkerGroup.add(stalkerCloak);

    const stalkerTorso = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.55, 0)), stalkerCoreMat);
    stalkerTorso.scale.set(0.85, 1.25, 0.75);
    stalkerTorso.position.y = 2.08;
    stalkerGroup.add(stalkerTorso);

    const stalkerHead = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.4, 0)), stalkerBodyMat);
    stalkerHead.position.y = 2.86;
    stalkerGroup.add(stalkerHead);

    [-0.22, 0.22].forEach((hx) => {
      const horn = new THREE.Mesh(track(new THREE.ConeGeometry(0.1, 0.54, 4)), stalkerCoreMat);
      horn.position.set(hx, 3.22, 0);
      horn.rotation.z = hx < 0 ? 0.35 : -0.35;
      stalkerGroup.add(horn);
    });

    const eyeGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
      })
    );
    [-0.14, 0.14].forEach((ex) => {
      const eye = new THREE.Mesh(track(new THREE.BoxGeometry(0.13, 0.06, 0.08)), eyeGlowMat);
      eye.position.set(ex, 2.9, 0.3);
      stalkerGroup.add(eye);
    });

    const stalkerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.12, 0.05, 6, 22)), stalkerCoreMat);
    stalkerRing.position.y = 1.95;
    stalkerRing.rotation.x = 1.1;
    stalkerGroup.add(stalkerRing);

    const stalkerAura = new THREE.Mesh(
      track(new THREE.RingGeometry(0.6, 1.35, 22)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.44,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    stalkerAura.rotation.x = -Math.PI / 2;
    stalkerAura.position.y = 0.06;
    stalkerGroup.add(stalkerAura);

    const stalkerLight = new THREE.PointLight(0xf97316, 2.8, 15, 1.4);
    stalkerLight.position.set(0, 2.4, 0.4);
    stalkerGroup.add(stalkerLight);

    stalkerGroup.position.set(0, 0, -13.5);
    decorGroup.add(stalkerGroup);

    // Partikel bara api naik (1 draw call)
    const EMBER_COUNT = 160;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberSpeeds = new Float32Array(EMBER_COUNT);
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      emberPositions[i * 3] = (Math.random() - 0.5) * 46;
      emberPositions[i * 3 + 1] = Math.random() * 14;
      emberPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
      emberSpeeds[i] = 1.1 + Math.random() * 2.0;
    }
    const emberGeom = track(new THREE.BufferGeometry());
    emberGeom.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    const emberTex = track(createSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(249, 115, 22, 0.78)'));
    const emberPoints = new THREE.Points(
      emberGeom,
      track(
        new THREE.PointsMaterial({
          map: emberTex,
          size: 0.5,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(emberPoints);

    // Sebar `portalCount` (5..10) portal identik di tepi aman pulau (akan ikut bergeser masuk saat pulau menyusut!)
    const angleOffset = Math.random() * Math.PI * 2;
    const initialPortalRad = START_RADIUS - 2.3;
    for (let i = 0; i < clampedPortalCount; i += 1) {
      const a = angleOffset + (i / clampedPortalCount) * Math.PI * 2;
      const p = createIdenticalHellPortal(i, {
        accentHex: '#fde047',
        prefix: '🌋 Portal Lahar',
      });
      p.position.set(Math.cos(a) * initialPortalRad, 0, Math.sin(a) * initialPortalRad);
      p.lookAt(0, 0, 0);
      builtPortals[i].angle = a;
    }

    let shrinkProgress = 0;
    let spawnGrace = 1.85;
    const stalkerSpeed = Math.min(4.25, 3.25 + hellDepth * 0.14);

    customUpdate = (elapsed, dt, { isIdle, chasePaused, cameraPosition, timerRatio }) => {
      const camX = cameraPosition?.x ?? 0;
      const camZ = cameraPosition?.z ?? 12;

      if (!chasePaused) {
        const targetProg = Math.max(0, Math.min(1, 1 - (Number(timerRatio) ?? 1)));
        shrinkProgress = Math.max(shrinkProgress, targetProg);
        if (spawnGrace > 0) spawnGrace = Math.max(0, spawnGrace - dt);
      }

      const currentRadius = THREE.MathUtils.lerp(START_RADIUS, MIN_RADIUS, shrinkProgress);
      const safeWalkRadius = Math.max(2.6, currentRadius - 0.85);

      islandMesh.scale.set(currentRadius, 1, currentRadius);
      lavaRimRing.scale.set(currentRadius, currentRadius, 1);
      outerMagmaHalo.scale.set(currentRadius, currentRadius, 1);

      // Geser portal secara halus agar tetap berada di radius aman di atas batu obsidian
      const portalRadius = Math.max(2.9, currentRadius - 1.95);
      for (let i = 0; i < builtPortals.length; i += 1) {
        const bp = builtPortals[i];
        bp.group.position.x = Math.cos(bp.angle) * portalRadius;
        bp.group.position.z = Math.sin(bp.angle) * portalRadius;
      }

      // Gerakkan entitas pengejar bayangan bara memburu pemain di atas dataran menyusut
      const dx = camX - stalkerGroup.position.x;
      const dz = camZ - stalkerGroup.position.z;
      const dist = Math.hypot(dx, dz);
      stalkerGroup.rotation.y = Math.atan2(dx, dz);

      if (!chasePaused && dist > 0.25) {
        const step = Math.min(dist, stalkerSpeed * dt);
        stalkerGroup.position.x += (dx / dist) * step;
        stalkerGroup.position.z += (dz / dist) * step;
      }
      // Pastikan pengejar juga tetap berada di dalam radius pulau
      const sr = Math.hypot(stalkerGroup.position.x, stalkerGroup.position.z);
      const maxStalkerR = Math.max(2.2, currentRadius - 0.8);
      if (sr > maxStalkerR && sr > 0.001) {
        stalkerGroup.position.x = (stalkerGroup.position.x / sr) * maxStalkerR;
        stalkerGroup.position.z = (stalkerGroup.position.z / sr) * maxStalkerR;
      }

      if (!isIdle) {
        lavaTex.offset.x = (lavaTex.offset.x + dt * 0.045) % 1;
        lavaTex.offset.y = (lavaTex.offset.y + dt * 0.03) % 1;
        lavaSeaMat.emissiveIntensity = 1.38 + Math.sin(elapsed * 2.8) * 0.22;
        rimMat.opacity = 0.72 + Math.sin(elapsed * 6.0) * 0.2;
        stalkerRing.rotation.z = elapsed * 1.6;
        stalkerTorso.rotation.y = elapsed * 1.4;
        stalkerHead.position.y = 2.86 + Math.sin(elapsed * 3.1) * 0.1;

        const posAttr = emberGeom.getAttribute('position');
        for (let i = 0; i < EMBER_COUNT; i += 1) {
          let y = posAttr.getY(i) + emberSpeeds[i] * dt;
          if (y > 14.5) y = 0.2;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      const caughtByStalker = !chasePaused && spawnGrace <= 0 && dist < CATCH_DISTANCE_METERS;
      const proxUrgency = dist < SHAKE_DISTANCE_METERS ? Math.max(0, 1 - dist / SHAKE_DISTANCE_METERS) : 0;
      const hazardIntensity = Math.max(shrinkProgress * 0.8, proxUrgency);

      let hazardWarningText = '';
      if (currentRadius < 9.5) {
        hazardWarningText = `🌋 DATARAN TINGGAL ${currentRadius.toFixed(1)}m! Cepat masuk portal!`;
      } else if (dist < 6.5) {
        hazardWarningText = `🔥 Bayangan Bara mendekat (${dist.toFixed(1)}m) — Dataran ${currentRadius.toFixed(1)}m`;
      }

      return {
        hazardTriggered: caughtByStalker,
        hazardReason: caughtByStalker ? 'stalker' : '',
        hazardIntensity,
        hazardWarningText,
        dynamicWalkRadius: safeWalkRadius,
        stalkerDistance: dist,
      };
    };
  }

  // =========================================================================
  // 4. `hell-freefall` — 🕳 TERJUN BEBAS LAHAR & BAYANGAN HITAM (*Abyssal Freefall Hell*)
  // =========================================================================
  else if (dimensionId === 'hell-freefall') {
    const skyTex = track(
      createHellSkyGradientTexture([
        [0.0, '#040106'],
        [0.26, '#140308'],
        [0.54, '#3d070c'],
        [0.78, '#991b1b'],
        [0.92, '#ea580c'],
        [1.0, '#fde047'],
      ])
    );
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(132, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(skyDome);

    // A. Pijakan Cincin Batu Apung & Udara Transparan di Tengah Sumur Jurang
    // (100% nyaman untuk WASD + Tap-to-Go HP tanpa memutar kamera, sambil memperlihatkan jurang lahar di bawah!)
    const WALK_DISC_RADIUS = 14.8;
    const SAFE_WALK_RADIUS = 14.2;

    // Bidang tap-to-go tak terlihat penuh mencakup seluruh lingkaran aman
    const walkableAirDisc = new THREE.Mesh(
      track(new THREE.CylinderGeometry(WALK_DISC_RADIUS, WALK_DISC_RADIUS, 0.24, 36)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    walkableAirDisc.position.y = -0.12;
    walkableAirDisc.userData.walkable = true;
    raycastGroup.add(walkableAirDisc);

    // Visual cincin batu apung melingkar & pusaran angin penahan
    const floatStoneMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1c1216,
        emissive: 0x450a0a,
        emissiveIntensity: 0.34,
        roughness: 0.78,
        metalness: 0.2,
      })
    );
    const outerStoneRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(13.6, 1.35, 7, 30)),
      floatStoneMat
    );
    outerStoneRing.rotation.x = Math.PI / 2;
    outerStoneRing.scale.set(1, 1, 0.42);
    outerStoneRing.position.y = -0.28;
    decorGroup.add(outerStoneRing);

    const innerStoneHub = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.4, 2.7, 0.65, 16)),
      floatStoneMat
    );
    innerStoneHub.position.y = -0.34;
    decorGroup.add(innerStoneHub);

    // 6 jembatan jari-jari batu tipis menghubungkan pusat ke cincin luar agar pijakan terasa nyata
    const spokeGeo = track(new THREE.BoxGeometry(1.15, 0.28, 10.6));
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(spokeGeo, floatStoneMat);
      spoke.position.set(Math.sin(a) * 8.2, -0.22, Math.cos(a) * 8.2);
      spoke.rotation.y = a;
      decorGroup.add(spoke);
    }

    // Cakram udara transparan berpendar merah-oranye di celah antar jari-jari (tembus pandang ke dasar lahar!)
    const airCushionMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const airCushionDisc = new THREE.Mesh(track(new THREE.RingGeometry(3.3, 12.6, 36)), airCushionMat);
    airCushionDisc.rotation.x = -Math.PI / 2;
    airCushionDisc.position.y = -0.04;
    decorGroup.add(airCushionDisc);

    const airRingInnerMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const airRingInner = new THREE.Mesh(track(new THREE.RingGeometry(12.45, 12.85, 42)), airRingInnerMat);
    airRingInner.rotation.x = -Math.PI / 2;
    airRingInner.position.y = 0.02;
    decorGroup.add(airRingInner);

    // B. Lapisan Cincin Dinding Batu Jurang Bertingkat (Meluncur Cepat ke Atas — Seamless Vertical Wrap!)
    const WALL_RING_COUNT = 6;
    const WALL_SPACING = 16;
    const WALL_SPAN = WALL_RING_COUNT * WALL_SPACING; // 96m
    const WALL_TOP_Y = 48;
    const abyssWallTex = track(createAbyssShaftWallTexture());
    const abyssWallMat = track(
      new THREE.MeshStandardMaterial({
        map: abyssWallTex,
        color: 0x3b1214,
        emissive: 0x7f1d1d,
        emissiveMap: abyssWallTex,
        emissiveIntensity: 0.65,
        roughness: 0.86,
        side: THREE.BackSide,
      })
    );
    const shaftCylinderGeo = track(new THREE.CylinderGeometry(24.5, 25.5, WALL_SPACING + 0.5, 14, 1, true));
    const cliffLedgeGeo = track(new THREE.DodecahedronGeometry(2.5, 0));
    const cliffLedgeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a090c,
        emissive: 0x450a0a,
        emissiveIntensity: 0.35,
        roughness: 0.9,
      })
    );

    const wallRings = [];
    for (let i = 0; i < WALL_RING_COUNT; i += 1) {
      const ringGroup = new THREE.Group();
      const cyl = new THREE.Mesh(shaftCylinderGeo, abyssWallMat);
      ringGroup.add(cyl);

      // 4 tonjolan batu tebing per lapisan agar gerakan naik terasa sangat kencang
      for (let j = 0; j < 4; j += 1) {
        const a = (j / 4) * Math.PI * 2 + i * 0.55;
        const ledge = new THREE.Mesh(cliffLedgeGeo, cliffLedgeMat);
        ledge.position.set(Math.cos(a) * 23.2, (j % 2 === 0 ? -2.8 : 2.8), Math.sin(a) * 23.2);
        ledge.scale.set(1.5, 0.72 + (j % 3) * 0.25, 1.35);
        ledge.rotation.set(j * 0.4, a, i * 0.3);
        ringGroup.add(ledge);
      }

      ringGroup.position.y = WALL_TOP_Y - WALL_SPAN + i * WALL_SPACING;
      decorGroup.add(ringGroup);
      wallRings.push(ringGroup);
    }

    // C. Garis Percikan Bara / Angin Vertikal (Mesh Pipih Tipis PlaneGeometry — BUKAN THREE.Line!)
    const STREAK_COUNT = 44;
    const windStreakTex = track(createWindStreakTexture());
    const windStreakMat = track(
      new THREE.MeshBasicMaterial({
        map: windStreakTex,
        color: 0xffedd5,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const windStreakGeo = track(new THREE.PlaneGeometry(0.18, 6.4));
    const windStreaks = [];
    for (let i = 0; i < STREAK_COUNT; i += 1) {
      const a = (i / STREAK_COUNT) * Math.PI * 2 + (i % 3) * 0.14;
      const rad = 15.6 + (i % 5) * 1.65;
      const sx = Math.cos(a) * rad;
      const sz = Math.sin(a) * rad;
      const mesh = new THREE.Mesh(windStreakGeo, windStreakMat);
      mesh.position.set(sx, -38 + ((i * 9.7) % 80), sz);
      mesh.rotation.y = Math.atan2(-sx, -sz);
      mesh.scale.set(0.75 + (i % 3) * 0.35, 0.75 + (i % 4) * 0.35, 1);
      decorGroup.add(mesh);
      windStreaks.push({
        mesh,
        speed: 42 + (i % 5) * 5.2,
      });
    }

    // Partikel bara naik super cepat (1 draw call)
    const SPARK_COUNT = 140;
    const sparkPos = new Float32Array(SPARK_COUNT * 3);
    const sparkSpeeds = new Float32Array(SPARK_COUNT);
    for (let i = 0; i < SPARK_COUNT; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 13.5;
      sparkPos[i * 3] = Math.cos(a) * r;
      sparkPos[i * 3 + 1] = -32 + Math.random() * 68;
      sparkPos[i * 3 + 2] = Math.sin(a) * r;
      sparkSpeeds[i] = 24 + Math.random() * 18;
    }
    const sparkGeom = track(new THREE.BufferGeometry());
    sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkTex = track(createSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(239, 68, 68, 0.78)'));
    const sparkPoints = new THREE.Points(
      sparkGeom,
      track(
        new THREE.PointsMaterial({
          map: sparkTex,
          size: 0.48,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(sparkPoints);

    // D. Dasar Jurang Lahar Menyala & Taring Batu Dasar yang Kian Mendekat
    const START_LAVA_Y = -46.0;
    const END_LAVA_Y = -0.25;
    const lavaFloorGroup = new THREE.Group();
    lavaFloorGroup.position.y = START_LAVA_Y;
    decorGroup.add(lavaFloorGroup);

    const pitLavaTex = track(createBoilingLavaTexture());
    const pitLavaMat = track(
      new THREE.MeshStandardMaterial({
        map: pitLavaTex,
        color: 0xff5a1f,
        emissive: 0xea580c,
        emissiveMap: pitLavaTex,
        emissiveIntensity: 1.65,
        roughness: 0.3,
      })
    );
    const pitLavaDisc = new THREE.Mesh(track(new THREE.CircleGeometry(30, 32)), pitLavaMat);
    pitLavaDisc.rotation.x = -Math.PI / 2;
    lavaFloorGroup.add(pitLavaDisc);

    const pitGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xff3b1f,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const pitGlowDisc = new THREE.Mesh(track(new THREE.CircleGeometry(24.5, 28)), pitGlowMat);
    pitGlowDisc.rotation.x = -Math.PI / 2;
    pitGlowDisc.position.y = 1.4;
    lavaFloorGroup.add(pitGlowDisc);

    // 14 taring batu obsidian runcing menjulang dari dasar jurang lahar
    const fangGeo = track(new THREE.ConeGeometry(2.2, 9.2, 5));
    const fangMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x160708,
        emissive: 0x7c2d12,
        emissiveIntensity: 0.45,
        roughness: 0.8,
      })
    );
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      const rad = i % 3 === 0 ? 7.5 : 14.5 + (i % 4) * 2.1;
      const fang = new THREE.Mesh(fangGeo, fangMat);
      fang.position.set(Math.cos(a) * rad, 3.6 + (i % 3) * 0.9, Math.sin(a) * rad);
      fang.scale.set(0.8 + (i % 3) * 0.25, 0.85 + (i % 4) * 0.22, 0.8 + (i % 3) * 0.25);
      fang.rotation.y = a;
      lavaFloorGroup.add(fang);
    }

    const lavaUnderLight = new THREE.PointLight(0xff3d00, 3.0, 68, 1.05);
    lavaUnderLight.position.set(0, 4.5, 0);
    lavaFloorGroup.add(lavaUnderLight);

    // E. Kawanan 4 Bayangan Hitam Melayang (Ala *Dementor*) — Low-Poly & Zero Allocation di update()
    const WRAITH_COUNT = 4;
    const wraithCloakMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x060409,
        emissive: 0x1e0712,
        emissiveIntensity: 0.55,
        roughness: 0.9,
        side: THREE.DoubleSide,
      })
    );
    const wraithVoidHoodMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x020104,
      })
    );
    const wraithSmokeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x09040d,
        transparent: true,
        opacity: 0.54,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const wraithEyeGlowMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfca5a5,
      })
    );
    const wraithCloakGeo = track(new THREE.ConeGeometry(0.84, 2.55, 7, 1, true));
    const wraithHoodGeo = track(new THREE.SphereGeometry(0.46, 8, 7));
    const wraithFaceGeo = track(new THREE.CircleGeometry(0.28, 10));
    const wraithSleeveGeo = track(new THREE.ConeGeometry(0.23, 1.35, 5));
    const wraithRibbonGeo = track(new THREE.PlaneGeometry(0.46, 2.15));
    const wraithEyeGeo = track(new THREE.BoxGeometry(0.09, 0.045, 0.05));

    const wraiths = [];
    for (let i = 0; i < WRAITH_COUNT; i += 1) {
      const wGroup = new THREE.Group();
      wGroup.name = `hell-freefall-wraith-${i}`;

      const cloak = new THREE.Mesh(wraithCloakGeo, wraithCloakMat);
      cloak.position.y = 1.45;
      wGroup.add(cloak);

      const hood = new THREE.Mesh(wraithHoodGeo, wraithCloakMat);
      hood.scale.set(0.92, 1.15, 1.05);
      hood.position.set(0, 2.75, 0.05);
      wGroup.add(hood);

      const voidFace = new THREE.Mesh(wraithFaceGeo, wraithVoidHoodMat);
      voidFace.position.set(0, 2.72, 0.44);
      wGroup.add(voidFace);

      // Kilau samar dingin di dalam tudung gelap
      [-0.1, 0.1].forEach((ex) => {
        const eye = new THREE.Mesh(wraithEyeGeo, wraithEyeGlowMat);
        eye.position.set(ex, 2.76, 0.46);
        wGroup.add(eye);
      });

      // Dua lengan jubah terkoyak terulur ke depan
      const leftArm = new THREE.Mesh(wraithSleeveGeo, wraithCloakMat);
      leftArm.position.set(-0.56, 2.08, 0.42);
      leftArm.rotation.set(1.15, 0, 0.35);
      wGroup.add(leftArm);

      const rightArm = new THREE.Mesh(wraithSleeveGeo, wraithCloakMat);
      rightArm.position.set(0.56, 2.08, 0.42);
      rightArm.rotation.set(1.15, 0, -0.35);
      wGroup.add(rightArm);

      // 3 pita asap gelap transparan berombak di belakang/bawah
      const ribbons = [];
      for (let r = 0; r < 3; r += 1) {
        const rib = new THREE.Mesh(wraithRibbonGeo, wraithSmokeMat);
        rib.position.set((r - 1) * 0.36, 0.65 - r * 0.12, -0.32 - (r % 2) * 0.18);
        wGroup.add(rib);
        ribbons.push(rib);
      }

      const startAngle = -Math.PI * 0.78 + (i / WRAITH_COUNT) * Math.PI * 2;
      const startRad = 15.8 + (i % 2) * 2.0;
      wGroup.position.set(Math.cos(startAngle) * startRad, 0.8 + (i % 2) * 0.4, Math.sin(startAngle) * startRad);
      decorGroup.add(wGroup);

      wraiths.push({
        group: wGroup,
        ribbons,
        phase: i * 1.57,
        flankSign: i % 2 === 0 ? 1 : -1,
        speed: Math.min(3.65, 2.55 + (i % 3) * 0.22 + hellDepth * 0.1),
      });
    }

    // F. 5..10 Portal Bertingkat Melayang Stabil di Sekitar Cincin Pijakan
    const angleOffset = Math.random() * Math.PI * 2;
    const portalRadius = 11.8;
    for (let i = 0; i < clampedPortalCount; i += 1) {
      const a = angleOffset + (i / clampedPortalCount) * Math.PI * 2;
      const p = createIdenticalHellPortal(i, {
        accentHex: '#f87171',
        prefix: '🕳 Portal Jurang',
      });
      p.position.set(Math.cos(a) * portalRadius, 0.12, Math.sin(a) * portalRadius);
      p.lookAt(0, 0.12, 0);
      builtPortals[i].angle = a;
    }

    let lavaProgress = 0;
    let spawnGrace = 1.85;

    customUpdate = (elapsed, dt, { isIdle, chasePaused, cameraPosition, timerRatio }) => {
      const camX = cameraPosition?.x ?? 0;
      const camZ = cameraPosition?.z ?? 9.2;

      if (!chasePaused) {
        const targetProg = Math.max(0, Math.min(1, 1 - (Number(timerRatio) ?? 1)));
        lavaProgress = Math.max(lavaProgress, targetProg);
        if (spawnGrace > 0) spawnGrace = Math.max(0, spawnGrace - dt);
      }

      // 1. Naikkan dasar lahar mendekati ketinggian pemain
      const currentLavaY = THREE.MathUtils.lerp(START_LAVA_Y, END_LAVA_Y, lavaProgress);
      lavaFloorGroup.position.y = currentLavaY;
      const lavaDistMeters = Math.max(0, 0.1 - currentLavaY);

      if (!isIdle) {
        // 2. Luncurkan lapisan dinding jurang & pita angin/bara cepat ke atas (*seamless vertical wrap*)
        const rushSpeed = 28 + lavaProgress * 12;
        for (let i = 0; i < wallRings.length; i += 1) {
          const ring = wallRings[i];
          ring.position.y += rushSpeed * dt;
          if (ring.position.y > WALL_TOP_Y) {
            ring.position.y -= WALL_SPAN;
          }
        }
        for (let i = 0; i < windStreaks.length; i += 1) {
          const st = windStreaks[i];
          st.mesh.position.y += st.speed * dt;
          if (st.mesh.position.y > 42) {
            st.mesh.position.y -= 80;
          }
        }

        const posAttr = sparkGeom.getAttribute('position');
        for (let i = 0; i < SPARK_COUNT; i += 1) {
          let y = posAttr.getY(i) + sparkSpeeds[i] * dt;
          if (y > 36) y = -32;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;

        // Denyut lahar, pendar bawah, & portal melayang
        pitLavaTex.offset.x = (pitLavaTex.offset.x + dt * 0.05) % 1;
        pitLavaTex.offset.y = (pitLavaTex.offset.y + dt * 0.04) % 1;
        pitLavaMat.emissiveIntensity = 1.45 + lavaProgress * 0.7 + Math.sin(elapsed * 3.4) * 0.2;
        pitGlowMat.opacity = 0.28 + lavaProgress * 0.42 + Math.sin(elapsed * 4.5) * 0.08;
        lavaUnderLight.intensity = 2.8 + lavaProgress * 4.8 + Math.sin(elapsed * 5.2) * 0.6;
        airCushionMat.opacity = 0.14 + lavaProgress * 0.16 + Math.sin(elapsed * 4.0) * 0.03;

        for (let i = 0; i < builtPortals.length; i += 1) {
          const bp = builtPortals[i];
          bp.group.position.y = 0.12 + Math.sin(elapsed * 2.1 + bp.phase) * 0.12;
        }
      }

      // 3. Kawanan Bayangan Hitam (Dementor) meluncur mengejar pemain dari berbagai sisi
      let minWraithDist = Infinity;
      for (let i = 0; i < wraiths.length; i += 1) {
        const w = wraiths[i];
        const dx = camX - w.group.position.x;
        const dz = camZ - w.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minWraithDist) minWraithDist = dist;

        w.group.rotation.y = Math.atan2(dx, dz);

        if (!chasePaused && dist > 0.25) {
          // Saat jauh, sedikit mengapit melingkar; saat dekat, meluncur lurus menyergap
          const flankStrength = dist > 5.5 ? 0.34 * w.flankSign : 0.08 * w.flankSign;
          const nx = dx / dist;
          const nz = dz / dist;
          const moveX = nx - nz * flankStrength;
          const moveZ = nz + nx * flankStrength;
          const mLen = Math.hypot(moveX, moveZ) || 1;
          const step = Math.min(dist, w.speed * dt);
          w.group.position.x += (moveX / mLen) * step;
          w.group.position.z += (moveZ / mLen) * step;
        }

        if (!isIdle) {
          w.group.position.y = 0.65 + Math.sin(elapsed * 2.6 + w.phase) * 0.42;
          for (let r = 0; r < w.ribbons.length; r += 1) {
            const rib = w.ribbons[r];
            rib.rotation.x = 0.22 + Math.sin(elapsed * 5.5 + w.phase + r * 1.1) * 0.32;
            rib.rotation.z = Math.cos(elapsed * 4.2 + w.phase + r) * 0.24;
          }
        }
      }

      const caughtByWraith = !chasePaused && spawnGrace <= 0 && minWraithDist < CATCH_DISTANCE_METERS;
      const hitLavaFloor = !chasePaused && (lavaProgress >= 0.992 || currentLavaY >= -0.35);
      const hazardTriggered = caughtByWraith || hitLavaFloor;
      const hazardReason = caughtByWraith ? 'wraith' : hitLavaFloor ? 'freefall_lava' : '';

      const wraithUrgency =
        minWraithDist < SHAKE_DISTANCE_METERS
          ? Math.max(0, 1 - minWraithDist / SHAKE_DISTANCE_METERS)
          : 0;
      const hazardIntensity = Math.max(lavaProgress * 0.85, wraithUrgency);

      let hazardWarningText = '';
      if (minWraithDist < 5.5) {
        hazardWarningText = `👻 Bayangan Mendekat! (${minWraithDist.toFixed(1)}m) — Lahar ${Math.round(lavaDistMeters)}m di bawah!`;
      } else if (lavaDistMeters < 16 || lavaProgress > 0.62) {
        hazardWarningText = `🕳 Lahar Mendekat! (${Math.round(lavaDistMeters)}m di bawah) — Cepat masuk portal!`;
      } else {
        hazardWarningText = `🕳 Lahar Mendekat (${Math.round(lavaDistMeters)}m) • Waspada 4 Bayangan Hitam`;
      }

      return {
        hazardTriggered,
        hazardReason,
        hazardIntensity,
        hazardWarningText,
        dynamicWalkRadius: SAFE_WALK_RADIUS,
        stalkerDistance: Math.min(minWraithDist, Math.max(0.8, lavaDistMeters * 0.35)),
      };
    };
  }

  // =========================================================================
  // 5. `hell-titan` — 👹 TITAN PENJAGA NERAKA KOLOSAL (*Colossal Hell Titan — Gaya Galactus*)
  // =========================================================================
  else if (dimensionId === 'hell-titan') {
    const skyTex = track(
      createHellSkyGradientTexture([
        [0.0, '#050108'],
        [0.24, '#1b0412'],
        [0.52, '#4c0712'],
        [0.76, '#991b1b'],
        [0.92, '#ea580c'],
        [1.0, '#fbbf24'],
      ])
    );
    const skyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(136, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: skyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(skyDome);

    // A. Pelataran Obsidian Luas & Parit Lahar Horizon
    const COURTYARD_RADIUS = 20.6;
    const SAFE_WALK_RADIUS = 19.2;

    const courtyardMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x160c11,
        emissive: 0x3b0812,
        emissiveIntensity: 0.3,
        roughness: 0.62,
        metalness: 0.28,
      })
    );
    const courtyardMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(COURTYARD_RADIUS, COURTYARD_RADIUS + 2.2, 1.5, 36)),
      courtyardMat
    );
    courtyardMesh.position.y = -0.75;
    courtyardMesh.userData.walkable = true;
    raycastGroup.add(courtyardMesh);

    const courtyardRimMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const courtyardRim = new THREE.Mesh(track(new THREE.RingGeometry(19.9, 20.7, 48)), courtyardRimMat);
    courtyardRim.rotation.x = -Math.PI / 2;
    courtyardRim.position.y = 0.035;
    decorGroup.add(courtyardRim);

    const titanLavaTex = track(createBoilingLavaTexture());
    const titanLavaMat = track(
      new THREE.MeshStandardMaterial({
        map: titanLavaTex,
        color: 0xea580c,
        emissive: 0xc2410c,
        emissiveMap: titanLavaTex,
        emissiveIntensity: 1.25,
        roughness: 0.36,
      })
    );
    const outerLavaSea = new THREE.Mesh(track(new THREE.RingGeometry(20.4, 118, 42)), titanLavaMat);
    outerLavaSea.rotation.x = -Math.PI / 2;
    outerLavaSea.position.y = -1.25;
    decorGroup.add(outerLavaSea);

    // Tebing bergerigi jauh di sisi Timur/Barat/Selatan saja (koridor Utara -Z 100% terbuka untuk Titan!)
    const ridgeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x17060a,
        emissive: 0x3f0a10,
        emissiveIntensity: 0.24,
        roughness: 0.88,
      })
    );
    const ridgeGeo = track(new THREE.ConeGeometry(5.8, 19, 5));
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      // Kosongkan busur Utara (-PI/2 ± 0.92 rad) agar siluet Titan tak terhalang!
      const normA = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(normA - -Math.PI / 2) < 0.92) continue;
      const rad = 42 + (i % 3) * 7;
      const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
      ridge.position.set(Math.cos(a) * rad, 7.2 + (i % 3) * 1.8, Math.sin(a) * rad);
      ridge.rotation.y = a;
      decorGroup.add(ridge);
    }

    // B. FINAL BOSS TITAN PENJAGA NERAKA KOLOSAL (Gaya Galactus — Cakrawala Utara `-Z`)
    const START_TITAN_Z = -74;
    const END_TITAN_Z = -44;
    const START_TITAN_Y = -13.0;
    const END_TITAN_Y = -6.5;

    const titanRoot = new THREE.Group();
    titanRoot.name = 'hell-titan-colossal-boss';
    titanRoot.position.set(0, START_TITAN_Y, START_TITAN_Z);
    titanRoot.scale.setScalar(0.78);
    decorGroup.add(titanRoot);

    const titanArmorTex = track(createTitanArmorTexture());
    const titanArmorMat = track(
      new THREE.MeshStandardMaterial({
        map: titanArmorTex,
        color: 0x2a1030,
        emissive: 0x450a1e,
        emissiveIntensity: 0.48,
        roughness: 0.36,
        metalness: 0.62,
      })
    );
    const titanTrimMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xdc2626,
        emissiveIntensity: 1.25,
        roughness: 0.25,
        metalness: 0.55,
      })
    );
    const titanFurnaceMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
      })
    );
    const titanEyeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfffbeb,
      })
    );
    const titanHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    // Dada & Torso Raksasa Lapis Baja
    const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(12.2, 16.5, 25, 8)), titanArmorMat);
    torso.position.y = 12.5;
    titanRoot.add(torso);

    // Tungku inti dada Titan
    const chestCore = new THREE.Mesh(track(new THREE.OctahedronGeometry(4.2, 0)), titanTrimMat);
    chestCore.scale.set(1.1, 1.35, 0.55);
    chestCore.position.set(0, 17.5, 11.4);
    titanRoot.add(chestCore);

    // Bahu Lapis Baja Kolosal kiri & kanan (titik luncur entitas bahu!)
    const pauldronGeo = track(new THREE.BoxGeometry(11.5, 6.2, 10.5));
    const pauldronSpikeGeo = track(new THREE.ConeGeometry(2.6, 8.5, 4));
    const shoulderVentL = new THREE.Group();
    const shoulderVentR = new THREE.Group();

    [-1, 1].forEach((side) => {
      const pauldron = new THREE.Mesh(pauldronGeo, titanArmorMat);
      pauldron.position.set(side * 15.8, 22.8, 1.2);
      pauldron.rotation.z = side * -0.22;
      titanRoot.add(pauldron);

      const trim = new THREE.Mesh(track(new THREE.BoxGeometry(11.8, 1.1, 10.9)), titanTrimMat);
      trim.position.set(side * 15.8, 25.8, 1.2);
      trim.rotation.z = side * -0.22;
      titanRoot.add(trim);

      const spike = new THREE.Mesh(pauldronSpikeGeo, titanArmorMat);
      spike.position.set(side * 20.4, 28.4, 1.0);
      spike.rotation.z = side * -0.46;
      titanRoot.add(spike);

      const ventGlow = new THREE.Mesh(track(new THREE.CircleGeometry(2.4, 14)), titanFurnaceMat);
      ventGlow.position.set(side * 14.2, 22.0, 6.6);
      titanRoot.add(ventGlow);

      const ventAnchor = side < 0 ? shoulderVentL : shoulderVentR;
      ventAnchor.position.set(side * 14.2, 22.0, 7.2);
      titanRoot.add(ventAnchor);
    });

    // Korona Kosmis Berputar di Belakang Kepala Titan
    const titanCorona = new THREE.Mesh(track(new THREE.TorusGeometry(20.5, 0.55, 6, 36)), titanHaloMat);
    titanCorona.position.set(0, 31.5, -4.5);
    titanRoot.add(titanCorona);

    // Kepala & Helm Bersayap Tanduk Runcing Simetris Gaya Galactus (selalu menatap pemain!)
    const titanHeadPivot = new THREE.Group();
    titanHeadPivot.position.set(0, 29.8, 2.2);
    titanRoot.add(titanHeadPivot);

    const headCore = new THREE.Mesh(track(new THREE.CylinderGeometry(6.2, 5.1, 10.8, 6)), titanArmorMat);
    headCore.position.y = 1.6;
    titanHeadPivot.add(headCore);

    // Pelindung alis & pipi lapis baja
    const browPlate = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 2.2, 7.6)), titanArmorMat);
    browPlate.position.set(0, 4.6, 1.8);
    titanHeadPivot.add(browPlate);

    // Jambul tengah mahkota kosmis
    const crownCrest = new THREE.Mesh(track(new THREE.ConeGeometry(2.2, 11.5, 4)), titanTrimMat);
    crownCrest.position.set(0, 11.2, 0.8);
    titanHeadPivot.add(crownCrest);

    // Mahkota / Helm Bersayap Tanduk Runcing Simetris Kiri & Kanan (ikonik gaya Galactus!)
    const wingHornGeo = track(new THREE.BoxGeometry(3.2, 18.5, 1.6));
    const wingTipGeo = track(new THREE.ConeGeometry(1.9, 7.8, 4));
    const cheekFinGeo = track(new THREE.BoxGeometry(1.4, 8.2, 3.8));
    [-1, 1].forEach((side) => {
      const wingHorn = new THREE.Mesh(wingHornGeo, titanArmorMat);
      wingHorn.position.set(side * 9.8, 9.2, 0.2);
      wingHorn.rotation.z = side * -0.44;
      titanHeadPivot.add(wingHorn);

      const wingTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 17.6, 1.9)), titanTrimMat);
      wingTrim.position.set(side * 8.4, 8.8, 0.45);
      wingTrim.rotation.z = side * -0.44;
      titanHeadPivot.add(wingTrim);

      const wingTip = new THREE.Mesh(wingTipGeo, titanTrimMat);
      wingTip.position.set(side * 14.3, 18.8, 0.2);
      wingTip.rotation.z = side * -0.44;
      titanHeadPivot.add(wingTip);

      const cheekFin = new THREE.Mesh(cheekFinGeo, titanArmorMat);
      cheekFin.position.set(side * 6.4, 1.2, 2.6);
      cheekFin.rotation.z = side * -0.14;
      titanHeadPivot.add(cheekFin);
    });

    // Sepasang Mata Kosmis Menyala Tajam + Halo Additive
    const eyeFlareGeo = track(new THREE.CircleGeometry(2.0, 14));
    const eyeBeamHaloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const titanEyeHalos = [];
    [-2.55, 2.55].forEach((ex) => {
      const eyeSlit = new THREE.Mesh(track(new THREE.BoxGeometry(2.35, 0.82, 0.5)), titanEyeMat);
      eyeSlit.position.set(ex, 2.85, 5.45);
      eyeSlit.rotation.z = ex < 0 ? -0.18 : 0.18;
      titanHeadPivot.add(eyeSlit);

      const halo = new THREE.Mesh(eyeFlareGeo, eyeBeamHaloMat);
      halo.position.set(ex, 2.85, 5.75);
      titanHeadPivot.add(halo);
      titanEyeHalos.push(halo);
    });

    // Mulut / Rahang Tungku Berpijar Terbuka (titik utama keluarnya kawanan pengejar!)
    const mouthCavity = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 3.2, 2.4)), titanFurnaceMat);
    mouthCavity.position.set(0, -1.65, 4.95);
    titanHeadPivot.add(mouthCavity);

    const lowerJaw = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 1.4, 5.4)), titanArmorMat);
    lowerJaw.position.set(0, -3.55, 3.8);
    titanHeadPivot.add(lowerJaw);

    // Taring/jeruji tungku di bibir mulut Titan
    const toothGeo = track(new THREE.ConeGeometry(0.42, 1.25, 4));
    for (let t = -2; t <= 2; t += 1) {
      const toothTop = new THREE.Mesh(toothGeo, titanArmorMat);
      toothTop.position.set(t * 1.15, -0.35, 6.0);
      toothTop.rotation.x = Math.PI;
      titanHeadPivot.add(toothTop);
    }

    const mouthAnchor = new THREE.Group();
    mouthAnchor.position.set(0, -1.65, 6.2);
    titanHeadPivot.add(mouthAnchor);

    const titanMouthLight = new THREE.PointLight(0xff5a1f, 5.0, 120, 1.0);
    titanMouthLight.position.set(0, -1.5, 11.0);
    titanHeadPivot.add(titanMouthLight);

    // C. OBJECT POOL TETAP 4–6 ENTITAS PENGEJAR DARI MULUT & BAHU TITAN (0 Alokasi di update()!)
    const MINION_POOL_SIZE = 6;
    const activeMinionCap = Math.min(MINION_POOL_SIZE, 4 + Math.floor(Math.max(0, hellDepth - 1) / 2));

    const minionBodyMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x110509,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.72,
        roughness: 0.52,
      })
    );
    const minionCoreMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 1.9,
        roughness: 0.15,
      })
    );
    const minionWingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const minionRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );

    const minionCloakGeo = track(new THREE.ConeGeometry(0.56, 1.52, 6, 1, true));
    const minionHeadGeo = track(new THREE.OctahedronGeometry(0.42, 0));
    const minionWingGeo = track(new THREE.PlaneGeometry(1.18, 0.56));
    const minionGroundRingGeo = track(new THREE.RingGeometry(0.45, 0.92, 16));

    const minionPool = [];
    for (let i = 0; i < MINION_POOL_SIZE; i += 1) {
      const mGroup = new THREE.Group();
      mGroup.name = `hell-titan-minion-${i}`;
      mGroup.visible = false;

      const body = new THREE.Mesh(minionCloakGeo, minionBodyMat);
      body.position.y = 0.85;
      mGroup.add(body);

      const head = new THREE.Mesh(minionHeadGeo, minionCoreMat);
      head.position.y = 1.82;
      mGroup.add(head);

      const wingL = new THREE.Group();
      wingL.position.set(-0.32, 1.48, -0.08);
      const wingLMesh = new THREE.Mesh(minionWingGeo, minionWingMat);
      wingLMesh.position.x = -0.58;
      wingL.add(wingLMesh);
      mGroup.add(wingL);

      const wingR = new THREE.Group();
      wingR.position.set(0.32, 1.48, -0.08);
      const wingRMesh = new THREE.Mesh(minionWingGeo, minionWingMat);
      wingRMesh.position.x = 0.58;
      wingR.add(wingRMesh);
      mGroup.add(wingR);

      const groundRing = new THREE.Mesh(minionGroundRingGeo, minionRingMat);
      groundRing.rotation.x = -Math.PI / 2;
      groundRing.position.y = 0.06;
      mGroup.add(groundRing);

      decorGroup.add(mGroup);

      minionPool.push({
        group: mGroup,
        head,
        wingL,
        wingR,
        groundRing,
        state: 'dormant', // 'dormant' | 'diving' | 'chasing'
        diveT: 0,
        diveDuration: 1.35,
        startX: 0,
        startY: 20,
        startZ: -55,
        landX: 0,
        landZ: -6,
        chaseAge: 0,
        maxChaseAge: 10.5 + (i % 3) * 1.4,
        cooldown: 0.35 + i * 0.85,
        phase: i * 1.15,
        speed: Math.min(4.25, 3.35 + (i % 3) * 0.2 + hellDepth * 0.12),
      });
    }

    // Partikel bara vulkanik (1 draw call)
    const EMBER_COUNT = 140;
    const emberPos = new Float32Array(EMBER_COUNT * 3);
    const emberSpeeds = new Float32Array(EMBER_COUNT);
    for (let i = 0; i < EMBER_COUNT; i += 1) {
      emberPos[i * 3] = (Math.random() - 0.5) * 58;
      emberPos[i * 3 + 1] = Math.random() * 26;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 66 - 10;
      emberSpeeds[i] = 1.2 + Math.random() * 2.4;
    }
    const emberGeom = track(new THREE.BufferGeometry());
    emberGeom.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberTex = track(createSoftParticleTexture('rgba(254, 240, 138, 1)', 'rgba(239, 68, 68, 0.72)'));
    const emberPoints = new THREE.Points(
      emberGeom,
      track(
        new THREE.PointsMaterial({
          map: emberTex,
          size: 0.52,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(emberPoints);

    // D. 5..10 Portal Bertingkat di Sekeliling Pelataran Obsidian (koridor pandang Titan Utara dijaga tetap jelas)
    const portalStep = (Math.PI * 2) / clampedPortalCount;
    const baseOffset = -Math.PI / 2 + portalStep * 0.5;
    const portalRadius = 15.8;
    for (let i = 0; i < clampedPortalCount; i += 1) {
      const a = baseOffset + i * portalStep;
      const p = createIdenticalHellPortal(i, {
        accentHex: '#f97316',
        prefix: '👹 Portal Titan',
      });
      p.position.set(Math.cos(a) * portalRadius, 0, Math.sin(a) * portalRadius);
      p.lookAt(0, 0, 0);
      builtPortals[i].angle = a;
    }

    // Pre-allocated scratch vectors (0 alokasi per frame di update()!)
    const tmpMouthWorld = new THREE.Vector3();
    const tmpShoulderLWorld = new THREE.Vector3();
    const tmpShoulderRWorld = new THREE.Vector3();
    let titanProgress = 0;
    let spawnGrace = 1.85;
    let mouthFlare = 0;
    let launchCounter = 0;

    customUpdate = (elapsed, dt, { isIdle, chasePaused, cameraPosition, timerRatio }) => {
      const camX = cameraPosition?.x ?? 0;
      const camZ = cameraPosition?.z ?? 13.5;

      if (!chasePaused) {
        const targetProg = Math.max(0, Math.min(1, 1 - (Number(timerRatio) ?? 1)));
        titanProgress = Math.max(titanProgress, targetProg);
        if (spawnGrace > 0) spawnGrace = Math.max(0, spawnGrace - dt);
        if (mouthFlare > 0) mouthFlare = Math.max(0, mouthFlare - dt * 1.8);
      }

      // 1. Titan perlahan membesar & mendekat melampaui horizon Utara sambil menatap pemain
      const titanScale = THREE.MathUtils.lerp(0.78, 1.48, titanProgress);
      const titanZ = THREE.MathUtils.lerp(START_TITAN_Z, END_TITAN_Z, titanProgress);
      const titanY = THREE.MathUtils.lerp(START_TITAN_Y, END_TITAN_Y, titanProgress);
      titanRoot.position.set(0, titanY, titanZ);
      titanRoot.scale.setScalar(titanScale);

      // Kepala Titan menatap halus mengikuti pergerakan pemain
      const lookYaw = THREE.MathUtils.clamp(Math.atan2(camX, Math.max(12, camZ - titanZ)), -0.58, 0.58);
      titanHeadPivot.rotation.y = lookYaw;
      titanHeadPivot.rotation.x = 0.08 + titanProgress * 0.14;

      if (!isIdle) {
        titanCorona.rotation.z = elapsed * 0.35;
        chestCore.rotation.y = elapsed * 1.1;
        titanLavaTex.offset.x = (titanLavaTex.offset.x + dt * 0.035) % 1;
        titanLavaTex.offset.y = (titanLavaTex.offset.y + dt * 0.025) % 1;
        titanMouthLight.intensity = 4.6 + titanProgress * 3.8 + mouthFlare * 5.0 + Math.sin(elapsed * 4.5) * 0.6;
        const eyePulse = 0.9 + Math.sin(elapsed * 5.2) * 0.16 + titanProgress * 0.25;
        for (let e = 0; e < titanEyeHalos.length; e += 1) {
          titanEyeHalos[e].scale.setScalar(eyePulse);
        }

        const posAttr = emberGeom.getAttribute('position');
        for (let i = 0; i < EMBER_COUNT; i += 1) {
          let y = posAttr.getY(i) + emberSpeeds[i] * dt;
          if (y > 26) y = 0.4;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }

      // Perbarui matriks dunia Titan sekali agar titik mulut & bahu 100% akurat untuk peluncuran minion
      titanRoot.updateMatrixWorld(true);
      mouthAnchor.getWorldPosition(tmpMouthWorld);
      shoulderVentL.getWorldPosition(tmpShoulderLWorld);
      shoulderVentR.getWorldPosition(tmpShoulderRWorld);

      // 2. Daur ulang & gerakkan *Object Pool* kawanan entitas pengejar Titan
      let minMinionDist = Infinity;
      let activeMinionCount = 0;

      for (let i = 0; i < activeMinionCap; i += 1) {
        const m = minionPool[i];

        if (m.state === 'dormant') {
          if (!chasePaused) {
            m.cooldown -= dt;
            if (m.cooldown <= 0) {
              // Luncurkan langsung dari mulut berpijar (mayoritas) atau bahu kiri/kanan Titan!
              const sourceRoll = launchCounter % 3;
              launchCounter += 1;
              if (sourceRoll === 0) {
                m.startX = tmpMouthWorld.x;
                m.startY = tmpMouthWorld.y;
                m.startZ = tmpMouthWorld.z;
                mouthFlare = 1.0;
              } else if (sourceRoll === 1) {
                m.startX = tmpShoulderLWorld.x;
                m.startY = tmpShoulderLWorld.y;
                m.startZ = tmpShoulderLWorld.z;
              } else {
                m.startX = tmpShoulderRWorld.x;
                m.startY = tmpShoulderRWorld.y;
                m.startZ = tmpShoulderRWorld.z;
              }

              // Pilih titik pendaratan adil di pelataran obsidian (selalu >= 6.8m dari pemain)
              const landAngle = -Math.PI / 2 + ((i - activeMinionCap * 0.5) * 0.55) + Math.sin(elapsed + i) * 0.45;
              const landRad = 7.5 + (i % 3) * 3.2;
              let lx = Math.cos(landAngle) * landRad;
              let lz = Math.sin(landAngle) * landRad;
              const dToCam = Math.hypot(lx - camX, lz - camZ);
              if (dToCam < 6.8) {
                lx = -camX * 0.65;
                lz = Math.min(-4.0, -camZ * 0.55);
              }
              m.landX = THREE.MathUtils.clamp(lx, -15.5, 15.5);
              m.landZ = THREE.MathUtils.clamp(lz, -15.5, 15.5);
              m.diveT = 0;
              m.diveDuration = 1.25 + (i % 3) * 0.16;
              m.chaseAge = 0;
              m.state = 'diving';
              m.group.visible = true;
              m.groundRing.visible = false;
              m.group.position.set(m.startX, m.startY, m.startZ);
            }
          }
          continue;
        }

        activeMinionCount += 1;

        if (m.state === 'diving') {
          if (!chasePaused) {
            m.diveT = Math.min(1, m.diveT + dt / m.diveDuration);
          }
          const t = m.diveT;
          const easeT = t * t * (3 - 2 * t);
          const x = THREE.MathUtils.lerp(m.startX, m.landX, easeT);
          const z = THREE.MathUtils.lerp(m.startZ, m.landZ, easeT);
          const arcLift = Math.sin(t * Math.PI) * 6.5;
          const y = THREE.MathUtils.lerp(m.startY, 0.15, easeT) + arcLift;
          m.group.position.set(x, y, z);
          m.group.rotation.y = Math.atan2(m.landX - m.startX, m.landZ - m.startZ);

          if (!isIdle) {
            const flap = Math.sin(elapsed * 16 + m.phase) * 0.72;
            m.wingL.rotation.z = flap;
            m.wingR.rotation.z = -flap;
            m.head.rotation.y = elapsed * 2.6 + m.phase;
          }

          if (m.diveT >= 1) {
            m.state = 'chasing';
            m.group.position.y = 0.08;
            m.groundRing.visible = true;
          }
          continue;
        }

        // state === 'chasing': memburu pemain di pelataran obsidian
        const dx = camX - m.group.position.x;
        const dz = camZ - m.group.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minMinionDist) minMinionDist = dist;

        m.group.rotation.y = Math.atan2(dx, dz);

        if (!chasePaused) {
          m.chaseAge += dt;
          if (dist > 0.25) {
            const step = Math.min(dist, m.speed * dt);
            m.group.position.x += (dx / dist) * step;
            m.group.position.z += (dz / dist) * step;
          }
          const mr = Math.hypot(m.group.position.x, m.group.position.z);
          if (mr > 18.6 && mr > 0.001) {
            m.group.position.x = (m.group.position.x / mr) * 18.6;
            m.group.position.z = (m.group.position.z / mr) * 18.6;
          }

          // Daur ulang minion kembali ke pool setelah masa buru selesai agar gelombang baru keluar dari Titan!
          if (m.chaseAge >= m.maxChaseAge) {
            m.state = 'dormant';
            m.group.visible = false;
            m.cooldown = 1.35 + (i % 3) * 0.55;
            continue;
          }
        }

        if (!isIdle) {
          m.group.position.y = 0.12 + Math.sin(elapsed * 6.5 + m.phase) * 0.1;
          const flap = Math.sin(elapsed * 13 + m.phase) * 0.58;
          m.wingL.rotation.z = flap;
          m.wingR.rotation.z = -flap;
          m.head.rotation.y = elapsed * 2.2 + m.phase;
        }
      }

      const caughtByMinion =
        !chasePaused && spawnGrace <= 0 && minMinionDist < TITAN_MINION_CATCH_DISTANCE;
      const titanReachedFull = !chasePaused && titanProgress >= 0.992;
      const hazardTriggered = caughtByMinion || titanReachedFull;
      const hazardReason = caughtByMinion ? 'titan_minion' : titanReachedFull ? 'titan_loom' : '';

      const minionUrgency =
        minMinionDist < SHAKE_DISTANCE_METERS
          ? Math.max(0, 1 - minMinionDist / SHAKE_DISTANCE_METERS)
          : 0;
      const hazardIntensity = Math.max(titanProgress * 0.85, minionUrgency);

      let hazardWarningText = '';
      if (minMinionDist < 6.5) {
        hazardWarningText = `🔥 Kawanan Titan Memburu! (${minMinionDist.toFixed(1)}m) — Titan ${Math.round(titanProgress * 100)}%`;
      } else if (titanProgress > 0.65) {
        hazardWarningText = `👹 Titan Mendekat (${Math.round(titanProgress * 100)}%) — SEGERA MASUK PORTAL!`;
      } else {
        hazardWarningText = `👹 Titan Mendekat (${Math.round(titanProgress * 100)}%) • ${activeMinionCount} Kawanan Pengejar`;
      }

      return {
        hazardTriggered,
        hazardReason,
        hazardIntensity,
        hazardWarningText,
        dynamicWalkRadius: SAFE_WALK_RADIUS,
        stalkerDistance: Math.min(minMinionDist, Math.max(1.2, (1 - titanProgress) * 14)),
      };
    };
  }

  trackTreeResources(decorGroup);
  trackTreeResources(raycastGroup);

  function update(elapsed, delta = 0.016, opts = {}) {
    const dt = Math.min(Math.max(0, Number(delta) || 0.016), 0.12);
    const isIdle = Boolean(opts.isIdle);
    hellFill.update(elapsed, delta, { isIdle });
    if (!isIdle) {
      for (let i = 0; i < builtPortals.length; i += 1) {
        const bp = builtPortals[i];
        bp.curtain.rotation.z = elapsed * 0.75 + bp.phase;
        bp.floorSigil.rotation.z = -elapsed * 0.9;
      }
    }
    return customUpdate(elapsed, dt, opts);
  }

  function dispose() {
    hellFill.dispose();
    decorRoot.remove(decorGroup);
    raycastRoot.remove(raycastGroup);
    for (const res of trackedDisposables) {
      try {
        res.dispose();
      } catch {
        // Abaikan jika sudah dibersihkan
      }
    }
    trackedDisposables.clear();
    builtPortals.length = 0;
  }

  return {
    dimensionId,
    portalCount: clampedPortalCount,
    update,
    dispose,
  };
}
