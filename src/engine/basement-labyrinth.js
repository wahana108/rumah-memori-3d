/**
 * Labirin Bawah Tanah — Modul On-Demand / Lazy-Load (`import()` dinamis, Fase v2.9.4).
 *
 * Filosofi & Aturan Mutlak:
 * - 100% terpisah dari alur game utama (`13 Anomali → 3 Benda Harta Karun → Void Hunter` / `escape_world`).
 * - 100% bebas efek cuaca Bumi (`Hujan`/`Salju`/`Terik`) & bebas Megastruktur Samar Utara.
 * - 0 file 3D/gambar/audio eksternal (100% Three.js + CanvasTexture + Web Audio API prosedural).
 * - `camera.rotation.order = 'YXZ'`, 0 `THREE.Line` kaku, *hitbox* `THREE.DoubleSide` ramah sentuh HP,
 *   patuh penuh *Smart Eco Mode* (`isIdle`: seluruh kedipan obor & partikel debu berhenti bersih),
 *   dan `dispose()` tuntas tanpa *memory leak*.
 * - Arsitektur daur ulang hemat memori: 1 ruang batu prosedural yang mengubah konfigurasi sekat,
 *   pilar, nuansa obor, & 3–4 pintu koridor batu identik setiap kali masuk ke pintu salah
 *   (`depth = 1, 2, 3, ...`), dengan tepat 1 **Jalan Keluar Sejati** berpeluang adil (`1 / jumlahPintu`).
 */

import * as THREE from 'three';
import { createQuietWorldFill } from './ambient/scene-fill.js';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';

const CHAMBER_HALF = 10.0;
const CEILING_Y = 4.15;
const ROMAN_LABELS = Object.freeze(['I', 'II', 'III', 'IV']);

// 4 Preset konfigurasi lorong batu daur ulang (seluruh koridor memiliki lebar >= 2.5 m, 0 celah jebakan)
const LABYRINTH_LAYOUT_PRESETS = Object.freeze([
  Object.freeze({
    id: 'central-pillar-tri',
    name: 'Simpang Tiga Pilar Tengah',
    doorCount: 3,
    fogHex: 0x14100e,
    torchColorHex: 0xf59e0b,
    doors: Object.freeze([
      { x: 0, z: -9.62, rotY: 0 },
      { x: -9.62, z: -0.6, rotY: Math.PI / 2 },
      { x: 9.62, z: -0.6, rotY: -Math.PI / 2 },
    ]),
    blocks: Object.freeze([
      { x: 0, z: -0.4, w: 2.6, d: 2.6 },
      { x: -5.4, z: -5.2, w: 1.9, d: 1.9 },
      { x: 5.4, z: -5.2, w: 1.9, d: 1.9 },
    ]),
  }),
  Object.freeze({
    id: 'twin-baffle-quad',
    name: 'Aula Sekat Kembar',
    doorCount: 4,
    fogHex: 0x121114,
    torchColorHex: 0xfb923c,
    doors: Object.freeze([
      { x: -5.1, z: -9.62, rotY: 0 },
      { x: 5.1, z: -9.62, rotY: 0 },
      { x: -9.62, z: 0.7, rotY: Math.PI / 2 },
      { x: 9.62, z: 0.7, rotY: -Math.PI / 2 },
    ]),
    blocks: Object.freeze([
      { x: -4.2, z: 2.4, w: 4.4, d: 1.1 },
      { x: 4.2, z: -3.2, w: 4.4, d: 1.1 },
      { x: 0, z: -4.8, w: 1.8, d: 1.8 },
    ]),
  }),
  Object.freeze({
    id: 'four-columns-tri',
    name: 'Ruang Empat Tiang Batu',
    doorCount: 3,
    fogHex: 0x111312,
    torchColorHex: 0xfbbf24,
    doors: Object.freeze([
      { x: 0, z: -9.62, rotY: 0 },
      { x: -9.62, z: -0.8, rotY: Math.PI / 2 },
      { x: 9.62, z: -0.8, rotY: -Math.PI / 2 },
    ]),
    blocks: Object.freeze([
      { x: -3.8, z: -3.6, w: 1.7, d: 1.7 },
      { x: 3.8, z: -3.6, w: 1.7, d: 1.7 },
      { x: -3.8, z: 2.5, w: 1.7, d: 1.7 },
      { x: 3.8, z: 2.5, w: 1.7, d: 1.7 },
    ]),
  }),
  Object.freeze({
    id: 'split-vault-quad',
    name: 'Lorong Sekat Silang',
    doorCount: 4,
    fogHex: 0x16100f,
    torchColorHex: 0xea580c,
    doors: Object.freeze([
      { x: -5.1, z: -9.62, rotY: 0 },
      { x: 5.1, z: -9.62, rotY: 0 },
      { x: -9.62, z: 0.7, rotY: Math.PI / 2 },
      { x: 9.62, z: 0.7, rotY: -Math.PI / 2 },
    ]),
    blocks: Object.freeze([
      { x: 0, z: -1.8, w: 1.25, d: 5.8 },
      { x: -5.3, z: -4.5, w: 2.1, d: 1.15 },
      { x: 5.3, z: -4.5, w: 2.1, d: 1.15 },
    ]),
  }),
]);

function createDampStoneWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#241f1c';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  let seed = 4127;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r += 1) {
    const offset = (r % 2) * 32;
    for (let c = -1; c < 5; c += 1) {
      const x = c * 64 + offset;
      const y = r * rowH;
      const shade = 44 + Math.floor(rand() * 24);
      const warm = Math.floor(rand() * 8);
      ctx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.5)}, ${shade - 4})`;
      ctx.fillRect(x + 2, y + 2, 60, rowH - 4);

      // Bercak lumut lembap halus
      if (rand() < 0.28) {
        ctx.fillStyle = `rgba(52, 78, 56, ${0.14 + rand() * 0.16})`;
        ctx.fillRect(x + 6 + rand() * 22, y + 4, 18 + rand() * 14, rowH - 10);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.4);
  tex.needsUpdate = true;
  return tex;
}

function createCobbleFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1c1816';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 8219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const grid = 6;
  const cell = 256 / grid;
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      const shade = 40 + Math.floor(rand() * 22);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade + 1}, ${shade - 3})`;
      ctx.fillRect(c * cell + 2.5, r * cell + 2.5, cell - 5, cell - 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.needsUpdate = true;
  return tex;
}

function createGlowSpriteTexture(innerRgba, midRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
  grad.addColorStop(0.0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDoorLabelSprite(text, track) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 14;
  const y = 16;
  const w = canvas.width - 28;
  const h = canvas.height - 32;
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

  ctx.fillStyle = 'rgba(20, 15, 13, 0.86)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#b45309';
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: canvas.width - 66,
    maxHeight: 62,
    baseFontSize: 34,
    minFontSize: 20,
    maxLines: 1,
    fontWeight: '700',
    align: 'center',
    color: '#fef3c7',
    lineHeightRatio: 1.1,
  });

  const tex = track(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const sprite = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        fog: false,
      })
    )
  );
  sprite.scale.set(2.95, 0.72, 1);
  return sprite;
}

function registerLabyrinthInteractive(group, meta) {
  group.userData = {
    ...group.userData,
    interactiveId: meta.id,
    interactiveType: meta.type,
    label: meta.label,
    highlightColor: meta.highlightColor ?? 0xf59e0b,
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

/**
 * Mesin gema bawah tanah Web Audio API subtil (0 file eksternal, hanya aktif saat audio platform ON,
 * auto-suspend penuh saat idle/hidden/modal, dan dibersihkan total pada `dispose()`).
 */
function createSubterraneanEchoAudio() {
  let ctx = null;
  let dripTimer = 0;
  let active = false;

  function ensureCtx() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext || null;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function clearTimer() {
    if (dripTimer) {
      window.clearTimeout(dripTimer);
      dripTimer = 0;
    }
  }

  function playCaveDrip() {
    if (!active) return;
    const audioCtx = ensureCtx();
    if (!audioCtx || audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const baseHz = 540 + Math.random() * 280;
    // 2 pantulan gema lembut (utama + echo samar)
    [
      { delay: 0.0, vol: 0.018, dur: 0.12 },
      { delay: 0.24, vol: 0.008, dur: 0.14 },
    ].forEach((echo) => {
      const start = now + echo.delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz, start);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 1.48, start + echo.dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(echo.vol, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + echo.dur);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(start + echo.dur + 0.02);
    });
  }

  function scheduleDrip() {
    clearTimer();
    if (!active) return;
    dripTimer = window.setTimeout(() => {
      dripTimer = 0;
      if (!active) return;
      playCaveDrip();
      scheduleDrip();
    }, 3400 + Math.random() * 4200);
  }

  function sync({ enabled = false, paused = false } = {}) {
    const shouldRun = Boolean(enabled && !paused);
    if (!shouldRun) {
      active = false;
      clearTimer();
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
      return;
    }

    const audioCtx = ensureCtx();
    if (!audioCtx) return;
    active = true;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (!dripTimer) {
      scheduleDrip();
    }
  }

  function playDoorEcho({ isExit = false } = {}) {
    if (!active) return;
    const audioCtx = ensureCtx();
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = isExit ? 'triangle' : 'sine';
    if (isExit) {
      osc.frequency.setValueAtTime(330, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.28);
    } else {
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.34);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isExit ? 0.035 : 0.042, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.38);
  }

  function dispose() {
    active = false;
    clearTimer();
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return { sync, playDoorEcho, dispose };
}

function createLabyrinthStepTrailPool(scene, track, poolSize = 10) {
  const chevron = new THREE.Shape();
  chevron.moveTo(0, 0.2);
  chevron.lineTo(0.18, -0.09);
  chevron.lineTo(0.1, -0.15);
  chevron.lineTo(0, 0.04);
  chevron.lineTo(-0.1, -0.15);
  chevron.lineTo(-0.18, -0.09);
  chevron.closePath();

  const sharedGeometry = track(new THREE.ShapeGeometry(chevron));
  sharedGeometry.rotateX(Math.PI / 2);

  const items = [];
  for (let i = 0; i < poolSize; i += 1) {
    const material = track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(sharedGeometry, material);
    mesh.visible = false;
    mesh.position.y = 0.06;
    scene.add(mesh);
    items.push({ mesh, material, active: false, delay: 0, age: 0, duration: 2.6 });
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
    if (dist < 0.75) return;

    const startOffset = Math.min(0.7, dist * 0.22);
    const endOffset = Math.min(0.5, dist * 0.18);
    const usableDist = Math.max(0.35, dist - startOffset - endOffset);
    const count = Math.min(poolSize, Math.max(2, Math.floor(usableDist / 1.0) + 1));
    const headingYaw = Math.atan2(dx, dz);

    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const stepDist = startOffset + t * usableDist;
      const item = items[i];
      item.mesh.position.set(
        fromPos.x + (dx / dist) * stepDist,
        floorY + 0.06,
        fromPos.z + (dz / dist) * stepDist
      );
      item.mesh.rotation.y = headingYaw;
      item.mesh.scale.setScalar(0.92);
      item.mesh.visible = false;
      item.material.opacity = 0;
      item.active = true;
      item.delay = i * 0.05;
      item.age = 0;
      item.duration = 2.6;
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
      const p = item.age / item.duration;
      const opacity = p < 0.1 ? (p / 0.1) * 0.75 : p < 0.35 ? 0.75 : (1 - (p - 0.35) / 0.65) * 0.75;
      item.material.opacity = Math.max(0, opacity);
    }
  }

  return { spawn, update, clear };
}

function createLabyrinthTapMarker(track) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    track(new THREE.RingGeometry(0.22, 0.36, 20)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    )
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const dot = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.11, 14)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xfde68a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    )
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.y = 0.01;
  group.add(dot);

  group.position.y = 0.055;
  group.visible = false;
  return group;
}

/**
 * Membuat 1 instance modul Labirin Bawah Tanah daur ulang secara on-demand (*lazy-load*).
 * Wajib dipanggil `dispose()` saat pemain keluar atau menyerah dari Labirin.
 */
export function createBasementLabyrinthScene() {
  const trackedDisposables = new Set();
  const track = (res) => {
    if (res && typeof res.dispose === 'function') {
      trackedDisposables.add(res);
    }
    return res;
  };
  const trackTree = (obj) => {
    obj.traverse((child) => {
      if (child.geometry) track(child.geometry);
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          track(m);
          if (m.map) track(m.map);
        });
      }
    });
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14100e);
  scene.fog = new THREE.FogExp2(0x14100e, 0.048);

  const camera = new THREE.PerspectiveCamera(
    64,
    window.innerWidth / window.innerHeight,
    0.1,
    80
  );
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.65, 7.6);

  // Pencahayaan redup hangat namun tetap jelas terbaca di layar HP & PC
  const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x1c1917, 0.56);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xd6d3d1, 0.34);
  scene.add(ambientLight);
  const basementFill = createQuietWorldFill('basement');
  scene.add(basementFill.group);

  const torchLights = [];
  [
    [0, 3.1, 6.2],
    [-6.2, 3.0, -5.8],
    [6.2, 3.0, -5.8],
  ].forEach(([lx, ly, lz], idx) => {
    const pl = new THREE.PointLight(0xf59e0b, idx === 0 ? 1.45 : 1.35, 19, 1.45);
    pl.position.set(lx, ly, lz);
    scene.add(pl);
    torchLights.push({ light: pl, baseIntensity: pl.intensity, phase: idx * 2.1 });
  });

  const walkableObjects = [];
  const interactiveObjects = [];
  const obstacleObjects = [];
  const clarityLabels = [];

  const stoneWallTex = track(createDampStoneWallTexture());
  const cobbleTex = track(createCobbleFloorTexture());
  const torchGlowTex = track(
    createGlowSpriteTexture('rgba(254, 240, 138, 0.92)', 'rgba(245, 158, 11, 0.35)')
  );

  const stoneWallMat = track(
    new THREE.MeshStandardMaterial({
      map: stoneWallTex,
      color: 0x9c9288,
      roughness: 0.92,
      metalness: 0.05,
    })
  );
  const darkStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b3430,
      roughness: 0.88,
      metalness: 0.08,
    })
  );
  const timberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3f2a1d,
      roughness: 0.85,
    })
  );
  const doorLeafMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2c1d14,
      roughness: 0.72,
      metalness: 0.14,
    })
  );
  const ironBandMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.55,
      metalness: 0.48,
    })
  );
  const emberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );

  // 1. Lantai Batu Lembap Walkable (y = 0) & Langit-Langit Berpalang Kayu Rendah (y = 4.15)
  const floorMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(CHAMBER_HALF * 2, CHAMBER_HALF * 2)),
    track(
      new THREE.MeshStandardMaterial({
        map: cobbleTex,
        color: 0xa89f96,
        roughness: 0.9,
      })
    )
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0;
  floorMesh.userData.walkable = true;
  scene.add(floorMesh);
  walkableObjects.push(floorMesh);

  const ceilingMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(CHAMBER_HALF * 2, CHAMBER_HALF * 2)),
    darkStoneMat
  );
  ceilingMesh.rotation.x = Math.PI / 2;
  ceilingMesh.position.y = CEILING_Y;
  scene.add(ceilingMesh);

  // Balok palang langit-langit batu/kayu (membentuk suasana lorong bawah tanah)
  for (let z = -7.5; z <= 7.5; z += 3.75) {
    const beam = new THREE.Mesh(
      track(new THREE.BoxGeometry(CHAMBER_HALF * 2, 0.34, 0.42)),
      timberMat
    );
    beam.position.set(0, CEILING_Y - 0.17, z);
    scene.add(beam);
  }

  // 4 Dinding Perimeter Batu Lembap (juga masuk obstacleObjects agar klik tidak menembus dinding)
  const wallGeoNS = track(new THREE.BoxGeometry(CHAMBER_HALF * 2 + 0.8, CEILING_Y + 0.4, 0.55));
  const wallGeoEW = track(new THREE.BoxGeometry(0.55, CEILING_Y + 0.4, CHAMBER_HALF * 2 + 0.8));

  const northWall = new THREE.Mesh(wallGeoNS, stoneWallMat);
  northWall.position.set(0, CEILING_Y / 2, -CHAMBER_HALF);
  scene.add(northWall);
  obstacleObjects.push(northWall);

  const southWall = new THREE.Mesh(wallGeoNS, stoneWallMat);
  southWall.position.set(0, CEILING_Y / 2, CHAMBER_HALF);
  scene.add(southWall);
  obstacleObjects.push(southWall);

  const westWall = new THREE.Mesh(wallGeoEW, stoneWallMat);
  westWall.position.set(-CHAMBER_HALF, CEILING_Y / 2, 0);
  scene.add(westWall);
  obstacleObjects.push(westWall);

  const eastWall = new THREE.Mesh(wallGeoEW, stoneWallMat);
  eastWall.position.set(CHAMBER_HALF, CEILING_Y / 2, 0);
  scene.add(eastWall);
  obstacleObjects.push(eastWall);

  // 2. Pool Sekat / Pilar Batu Daur Ulang (maks. 4 blok, diposisikan & diskalakan ulang tiap depth)
  const MAX_BAFFLES = 4;
  const baffleUnitGeo = track(new THREE.BoxGeometry(1, CEILING_Y, 1));
  const baffleCapGeo = track(new THREE.BoxGeometry(1.06, 0.24, 1.06));
  const bafflePool = [];
  for (let i = 0; i < MAX_BAFFLES; i += 1) {
    const bGroup = new THREE.Group();
    const body = new THREE.Mesh(baffleUnitGeo, stoneWallMat);
    body.position.y = CEILING_Y / 2;
    bGroup.add(body);
    obstacleObjects.push(body);

    const baseTrim = new THREE.Mesh(baffleCapGeo, darkStoneMat);
    baseTrim.position.y = 0.12;
    bGroup.add(baseTrim);

    const topTrim = new THREE.Mesh(baffleCapGeo, darkStoneMat);
    topTrim.position.y = CEILING_Y - 0.12;
    bGroup.add(topTrim);

    bGroup.visible = false;
    scene.add(bGroup);
    bafflePool.push(bGroup);
  }

  // 3. Obor Dinding Prosedural Bergetar Halus (patuh Smart Eco Mode)
  const torchFlames = [];
  function createWallTorch(x, y, z, rotY = 0) {
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);
    tGroup.rotation.y = rotY;

    const bracket = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.42, 0.26)), ironBandMat);
    bracket.position.set(0, -0.05, 0.12);
    tGroup.add(bracket);

    const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.04, 0.44, 6)), timberMat);
    handle.position.set(0, 0.08, 0.22);
    handle.rotation.x = 0.24;
    tGroup.add(handle);

    const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.1, 0.28, 6)), emberMat);
    flame.position.set(0, 0.38, 0.28);
    tGroup.add(flame);

    const glowSprite = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: torchGlowTex,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    glowSprite.scale.set(1.35, 1.35, 1);
    glowSprite.position.set(0, 0.36, 0.3);
    tGroup.add(glowSprite);

    scene.add(tGroup);
    torchFlames.push({ flame, glowSprite, phase: x * 0.7 + z * 0.5 });
  }

  // Obor dinding tetap di sekeliling lorong
  createWallTorch(-3.8, 2.2, 9.65, Math.PI);
  createWallTorch(3.8, 2.2, 9.65, Math.PI);
  createWallTorch(-9.65, 2.2, 5.2, Math.PI / 2);
  createWallTorch(9.65, 2.2, 5.2, -Math.PI / 2);
  createWallTorch(-9.65, 2.2, -5.6, Math.PI / 2);
  createWallTorch(9.65, 2.2, -5.6, -Math.PI / 2);

  // 4. Pool 4 Pintu Koridor Batu Identik (tampak serupa secara visual, hitbox DoubleSide ramah HP)
  const doorPool = [];
  for (let i = 0; i < 4; i += 1) {
    const dGroup = new THREE.Group();
    dGroup.name = `labyrinth-corridor-door-${i + 1}`;

    // Kusen batu tebal + ambang atas
    [-1.08, 1.08].forEach((px) => {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 2.72, 0.54)), darkStoneMat);
      jamb.position.set(px, 1.36, 0.04);
      dGroup.add(jamb);
    });
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(2.58, 0.34, 0.58)), darkStoneMat);
    lintel.position.set(0, 2.74, 0.06);
    dGroup.add(lintel);

    // Daun pintu kayu tua berpalang besi (identik di semua pintu — 0 bocoran pintu benar)
    const leaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.82, 2.54, 0.22)), doorLeafMat);
    leaf.position.set(0, 1.27, 0.02);
    dGroup.add(leaf);

    [0.65, 1.38, 2.05].forEach((by) => {
      const strap = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, 0.09, 0.05)), ironBandMat);
      strap.position.set(0, by, 0.14);
      dGroup.add(strap);
    });

    const ringHandle = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.14, 0.032, 6, 14)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x92400e,
          emissiveIntensity: 0.42,
          roughness: 0.35,
          metalness: 0.55,
        })
      )
    );
    ringHandle.position.set(0.52, 1.22, 0.18);
    dGroup.add(ringHandle);

    // Lentera obor mini kembar di kanan-kiri pintu
    const sconceFlame = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.22, 5)), emberMat);
    sconceFlame.position.set(0, 3.08, 0.24);
    dGroup.add(sconceFlame);

    const sconceGlow = new THREE.Sprite(
      track(
        new THREE.SpriteMaterial({
          map: torchGlowTex,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    sconceGlow.scale.set(1.05, 1.05, 1);
    sconceGlow.position.set(0, 3.08, 0.26);
    dGroup.add(sconceGlow);
    torchFlames.push({ flame: sconceFlame, glowSprite: sconceGlow, phase: i * 1.45 + 0.6 });

    // Label generik netral (TIDAK pernah membocorkan mana Jalan Keluar Sejati)
    const labelSprite = createDoorLabelSprite(`🚪 Lorong Batu ${ROMAN_LABELS[i]}`, track);
    labelSprite.position.set(0, 3.55, 0.24);
    tagClarityLabel(labelSprite, {
      isPortal: true,
      closeDist: 2.5,
      idealNear: 3.5,
      idealFar: 13.5,
      farDist: 18.5,
      nearMinOpacity: 0.28,
      farMinOpacity: 0.26,
    });
    dGroup.add(labelSprite);
    clarityLabels.push(labelSprite);

    // Hitbox luas DoubleSide ramah sentuh HP
    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.85, 3.45, 1.45)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    hitbox.position.set(0, 1.72, 0.36);
    dGroup.add(hitbox);

    registerLabyrinthInteractive(dGroup, {
      id: `labyrinth-door-${i}`,
      type: 'labyrinth-door',
      doorIndex: i,
      label: `🚪 Lorong Batu ${ROMAN_LABELS[i]} (Masuk ke Lorong Berikutnya)`,
      highlightColor: 0xf59e0b,
    });

    dGroup.visible = false;
    scene.add(dGroup);
    interactiveObjects.push(dGroup);
    doorPool.push(dGroup);
  }

  // 5. Partikel Debu Bawah Tanah Halus (1 draw call THREE.Points — berhenti bersih saat idle)
  const DUST_COUNT = 72;
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustPhases = new Float32Array(DUST_COUNT);
  let dustSeed = 3191;
  const dustRand = () => {
    dustSeed = (dustSeed * 16807) % 2147483647;
    return (dustSeed - 1) / 2147483646;
  };
  for (let i = 0; i < DUST_COUNT; i += 1) {
    dustPositions[i * 3] = (dustRand() * 2 - 1) * 9.0;
    dustPositions[i * 3 + 1] = 0.35 + dustRand() * 3.4;
    dustPositions[i * 3 + 2] = (dustRand() * 2 - 1) * 9.0;
    dustPhases[i] = dustRand() * Math.PI * 2;
  }
  const dustGeo = track(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    track(
      new THREE.PointsMaterial({
        map: torchGlowTex,
        color: 0xd6d3d1,
        size: 0.16,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    )
  );
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);

  // 6. Tap-to-Go Marker, Step Trail, & Audio Gema Bawah Tanah Prosedural
  const tapMarker = createLabyrinthTapMarker(track);
  scene.add(tapMarker);
  const stepTrail = createLabyrinthStepTrailPool(scene, track, 10);
  const echoAudio = createSubterraneanEchoAudio();

  let currentDepth = 1;
  let activePresetIndex = -1;
  let activeDoorCount = 3;
  let trueExitDoorIndex = 0;
  let activeColliders = [];

  function configureRoom(depth = 1, { avoidSamePreset = true } = {}) {
    currentDepth = Math.max(1, Math.floor(Number(depth) || 1));

    // Pilih preset sekat acak yang berbeda dari ruang sebelumnya agar terasa berubah nyata
    const candidateIndexes = LABYRINTH_LAYOUT_PRESETS.map((_, i) => i).filter(
      (i) => !avoidSamePreset || i !== activePresetIndex
    );
    activePresetIndex =
      candidateIndexes[Math.floor(Math.random() * candidateIndexes.length)] ?? 0;
    const preset = LABYRINTH_LAYOUT_PRESETS[activePresetIndex];

    // Terapkan nuansa warna kabut & obor lorong
    scene.background.setHex(preset.fogHex);
    scene.fog.color.setHex(preset.fogHex);
    torchLights.forEach((tl) => {
      tl.light.color.setHex(preset.torchColorHex);
    });

    // Atur ulang pool sekat & pilar batu + sinkronkan colliders presisi
    activeColliders = [];
    for (let i = 0; i < bafflePool.length; i += 1) {
      const bMesh = bafflePool[i];
      const spec = preset.blocks[i];
      if (!spec) {
        bMesh.visible = false;
        continue;
      }
      bMesh.position.set(spec.x, 0, spec.z);
      bMesh.scale.set(spec.w, 1, spec.d);
      bMesh.visible = true;
      activeColliders.push({
        minX: spec.x - spec.w / 2 - 0.12,
        maxX: spec.x + spec.w / 2 + 0.12,
        minZ: spec.z - spec.d / 2 - 0.12,
        maxZ: spec.z + spec.d / 2 + 0.12,
      });
    }

    // Atur 3–4 pintu koridor batu identik & acak adil 1 Jalan Keluar Sejati (probabilitas murni 1 / jumlahPintu)
    activeDoorCount = preset.doors.length;
    trueExitDoorIndex = Math.floor(Math.random() * activeDoorCount);

    for (let i = 0; i < doorPool.length; i += 1) {
      const dGroup = doorPool[i];
      const dSpec = preset.doors[i];
      if (!dSpec) {
        dGroup.visible = false;
        continue;
      }
      dGroup.position.set(dSpec.x, 0, dSpec.z);
      dGroup.rotation.y = dSpec.rotY;
      dGroup.visible = true;
    }

    stepTrail.clear();
    tapMarker.visible = false;

    const cameraConfig = {
      startPosition: new THREE.Vector3(0, 1.65, 7.6),
      startYaw: 0,
      startPitch: -0.02,
      eyeHeight: 1.65,
      walkBounds: Object.freeze({ minX: -8.75, maxX: 8.75, minZ: -8.75, maxZ: 8.75 }),
      dronePosition: new THREE.Vector3(0, 11.5, 9.5),
      droneYaw: 0,
      dronePitch: -0.82,
      droneBounds: Object.freeze({ minX: -9, maxX: 9, minZ: -9, maxZ: 9 }),
      colliders: activeColliders,
    };

    return {
      depth: currentDepth,
      presetId: preset.id,
      presetName: preset.name,
      doorCount: activeDoorCount,
      cameraConfig,
    };
  }

  function evaluateDoorChoice(doorIndex) {
    const idx = Number(doorIndex);
    const isTrueExit = idx === trueExitDoorIndex;
    echoAudio.playDoorEcho({ isExit: isTrueExit });
    return {
      isTrueExit,
      depth: currentDepth,
      doorCount: activeDoorCount,
    };
  }

  function syncAudio({ enabled = false, paused = false } = {}) {
    echoAudio.sync({ enabled, paused });
  }

  function update(elapsedTime, delta, { isIdle = false, isWalking = false } = {}) {
    stepTrail.update(delta);
    basementFill.update(elapsedTime, delta, { isIdle });
    // Smart Eco Mode: hentikan bersih seluruh kedipan obor & debu melayang saat idle
    if (isIdle) return;

    const dt = Math.min(delta, 0.08);
    for (const tl of torchLights) {
      const flicker =
        Math.sin(elapsedTime * 7.2 + tl.phase) * 0.12 +
        Math.cos(elapsedTime * 11.8 + tl.phase * 1.7) * 0.06;
      tl.light.intensity = Math.max(0.85, tl.baseIntensity + flicker);
    }

    for (const tf of torchFlames) {
      const pulse = 1 + Math.sin(elapsedTime * 8.4 + tf.phase) * 0.14;
      tf.flame.scale.set(0.95 + (pulse - 1) * 0.4, pulse, 0.95 + (pulse - 1) * 0.4);
      tf.glowSprite.material.opacity = 0.46 + Math.sin(elapsedTime * 6.5 + tf.phase) * 0.1;
    }

    const posAttr = dustGeo.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < DUST_COUNT; i += 1) {
      const ix = i * 3;
      const iy = ix + 1;
      arr[iy] += Math.sin(elapsedTime * 0.55 + dustPhases[i]) * dt * 0.12;
      arr[ix] += Math.cos(elapsedTime * 0.4 + dustPhases[i]) * dt * 0.08;
    }
    posAttr.needsUpdate = true;

    updateLabelClarity(clarityLabels, camera, delta, {
      isWalking,
      isIdle,
      isTopView: false,
    });

    if (tapMarker.visible) {
      const p = 1 + Math.sin(elapsedTime * 5.6) * 0.12;
      tapMarker.scale.set(p, 1, p);
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize);

  // Inisialisasi ruang pertama (Lorong #1)
  const initialRoom = configureRoom(1, { avoidSamePreset: false });

  function dispose() {
    basementFill.dispose();
    window.removeEventListener('resize', handleResize);
    echoAudio.dispose();
    stepTrail.clear();
    trackTree(scene);
    trackedDisposables.forEach((res) => {
      try {
        res.dispose();
      } catch {
        // Abaikan bila sudah ter-dispose
      }
    });
    trackedDisposables.clear();
    scene.clear();
    walkableObjects.length = 0;
    interactiveObjects.length = 0;
    obstacleObjects.length = 0;
    clarityLabels.length = 0;
    bafflePool.length = 0;
    doorPool.length = 0;
    torchLights.length = 0;
    torchFlames.length = 0;
  }

  return {
    scene,
    camera,
    initialRoom,
    walkableObjects,
    interactiveObjects,
    obstacleObjects,
    tapMarker,
    configureRoom,
    evaluateDoorChoice,
    getState: () => ({
      depth: currentDepth,
      doorCount: activeDoorCount,
    }),
    syncAudio,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    update,
    dispose,
  };
}
