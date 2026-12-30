/**
 * Dimensi Peristirahatan — Modul On-Demand / Lazy-Load (`import()` dinamis, Fase v2.9.4).
 *
 * Filosofi & Aturan Mutlak:
 * - 100% terpisah dari alur game utama (0 timer, 0 skor, 0 kejaran, 0 HUD game, 0 hadiah gameplay).
 * - 100% bebas efek cuaca Bumi (Hujan/Salju/Terik) & bebas Megastruktur Samar Utara.
 * - 0 file 3D/gambar/audio eksternal (100% Three.js + CanvasTexture prosedural).
 * - `camera.rotation.order = 'YXZ'`, 0 `THREE.Line` kaku, *hitbox* `THREE.DoubleSide` ramah sentuh HP,
 *   patuh penuh *Smart Eco Mode* (`isIdle`: seluruh animasi berhenti bersih), & `dispose()` tuntas.
 * - Berisi 9 **Tugu Prasasti Sunyi** (murni kontemplatif/informasi tanpa portal/teleportasi apa pun)
 *   dan 1 **Gerbang Keluar Sunyi** (*"Ketika Sudah Siap — Kembali ke Dunia Memori"*).
 */

import * as THREE from 'three';
import { createQuietWorldFill } from './ambient/scene-fill.js';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel, updateLabelClarity } from './label-clarity.js';

export const REST_DIMENSION_STELES = Object.freeze([
  Object.freeze({
    id: 'rest-stele-land-houses',
    emoji: '🏡',
    title: 'Rumah Daratan & 7 Arsitektur',
    regionTag: 'Pilar Hunian Nusantara',
    accentHex: '#d97706',
    crystalColor: 0xfde68a,
    poem:
      'Tujuh wujud rumah tinggal berdiri di atas daratan — dari kaca minimalis, pendopo keraton, kastil batu, gubuk panggung, kabin A-frame, hingga kubah masa depan. Setiap sudutnya selalu menunggu kisah baru.',
  }),
  Object.freeze({
    id: 'rest-stele-sea-ships',
    emoji: '⛵',
    title: 'Samudra & Perahu Laut',
    regionTag: 'Cakrawala Ombak',
    accentHex: '#0284c7',
    crystalColor: 0xbae6fd,
    poem:
      'Di atas geladak terbuka 360° dan mercusuar dermaga, angin laut berembus pelan membawa ingatan melintasi cakrawala biru yang luas.',
  }),
  Object.freeze({
    id: 'rest-stele-underwater',
    emoji: '🫧',
    title: 'Kedalaman Bawah Air',
    regionTag: 'Kubah Dasar Laut',
    accentHex: '#0891b2',
    crystalColor: 0xa5f3fc,
    poem:
      'Di balik tabung airlock dan kubah observasi laut dalam, waktu melambat di antara pendaran biru bening dan gelembung tenang.',
  }),
  Object.freeze({
    id: 'rest-stele-sky-orbit',
    emoji: '🎈',
    title: 'Balon Langit & Stasiun Orbital',
    regionTag: 'Langit & Ruang Angkasa',
    accentHex: '#6366f1',
    crystalColor: 0xc7d2fe,
    poem:
      'Dari keranjang balon di atas lautan awan hingga sayap panel surya di keheningan orbit, masih banyak ketinggian yang bisa dipandang tanpa terburu-buru.',
  }),
  Object.freeze({
    id: 'rest-stele-maluku-elements',
    emoji: '✨',
    title: '5 Dimensi Elemen Maluku',
    regionTag: 'Tanah • Air • Api • Angin • Eter',
    accentHex: '#9333ea',
    crystalColor: 0xe9d5ff,
    poem:
      'Lima langit murni tempat serpihan kecil yang hampir tak terlihat membawamu singgah sejenak ke keheningan ini — pengingat bahwa keindahan kerap bersembunyi di detail terkecil.',
  }),
  Object.freeze({
    id: 'rest-stele-ntt-cosmos',
    emoji: '🚀',
    title: 'Kosmos Kepulauan NTT',
    regionTag: 'Gugusan Pulau Angkasa',
    accentHex: '#c026d3',
    crystalColor: 0xf5d0fe,
    poem:
      'Wahana Apollo, planet asing, dataran melayang, dan pangkalan orbit berdiri di tepian nebula — menanti langkah tenangmu kapan pun ingin kembali menjelajah.',
  }),
  Object.freeze({
    id: 'rest-stele-heaven-cluster',
    emoji: '🕊️',
    title: 'Gugusan 4 Dimensi Surga',
    regionTag: 'Suaka Cahaya di Balik Badai',
    accentHex: '#eab308',
    crystalColor: 0xfef08a,
    poem:
      'Surga Utama, Cahaya Aurora, Pertapa Yantra, dan Angin Bening — empat ruang terang tempat langkah lelah menemukan jeda di tengah perjalanan panjang.',
  }),
  Object.freeze({
    id: 'rest-stele-secret-tunnels',
    emoji: '🕳️',
    title: 'Jaringan Terowongan & Lorong Bawah Tanah',
    regionTag: 'Jalur Sunyi di Bawah Permukaan',
    accentHex: '#78716c',
    crystalColor: 0xe7e5e4,
    poem:
      'Lima simpul terowongan rahasia menghubungkan gua, kedalaman laut, cinema, arcade, dan lentera — tempat rasa ingin tahu terkadang membuka lorong batu yang tak terduga.',
  }),
  Object.freeze({
    id: 'rest-stele-nusantara-islands',
    emoji: '🗺️',
    title: '8 Pulau Nusantara',
    regionTag: 'Bali hingga Papua',
    accentHex: '#059669',
    crystalColor: 0xa7f3d0,
    poem:
      'Delapan pulau membentang dari Bali, Jawa, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, Sumatra, hingga Papua. Tak perlu tergesa — seluruh dunia memori tetap menunggumu saat sudah siap.',
  }),
]);

function createSkyGradientTexture(stops) {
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

function createSoftGlowTexture(innerRgba, midRgba) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
  grad.addColorStop(0.0, innerRgba);
  grad.addColorStop(0.42, midRgba);
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHorizonCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 160);

  const puffs = [
    { x: 110, y: 94, rx: 95, ry: 34, a: 0.42 },
    { x: 195, y: 78, rx: 112, ry: 44, a: 0.56 },
    { x: 295, y: 74, rx: 118, ry: 46, a: 0.62 },
    { x: 388, y: 92, rx: 96, ry: 34, a: 0.44 },
  ];
  for (const p of puffs) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, p.ry / p.rx);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, p.rx);
    g.addColorStop(0.0, `rgba(255, 255, 255, ${p.a})`);
    g.addColorStop(0.55, `rgba(241, 245, 249, ${p.a * 0.55})`);
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCalmPortalCurtainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.4, 'rgba(254, 249, 195, 0.68)');
  grad.addColorStop(0.75, 'rgba(186, 230, 253, 0.36)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCalmPillSprite(text, accentHex = '#94a3b8', scaleX = 4.6, scaleY = 0.98) {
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

  ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 2,
    maxWidth: canvas.width - 78,
    maxHeight: 74,
    baseFontSize: 34,
    minFontSize: 19,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: '#1e293b',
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

function registerRestInteractive(group, meta) {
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

function createRestStepTrailPool(scene, track, poolSize = 10) {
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
        color: 0xd97706,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const mesh = new THREE.Mesh(sharedGeometry, material);
    mesh.visible = false;
    mesh.position.y = 0.065;
    scene.add(mesh);
    items.push({ mesh, material, active: false, delay: 0, age: 0, duration: 2.8 });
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
    const count = Math.min(poolSize, Math.max(2, Math.floor(usableDist / 1.1) + 1));
    const headingYaw = Math.atan2(dx, dz);

    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const stepDist = startOffset + t * usableDist;
      const item = items[i];
      item.mesh.position.set(
        fromPos.x + (dx / dist) * stepDist,
        floorY + 0.065,
        fromPos.z + (dz / dist) * stepDist
      );
      item.mesh.rotation.y = headingYaw;
      item.mesh.scale.setScalar(0.92);
      item.mesh.visible = false;
      item.material.opacity = 0;
      item.active = true;
      item.delay = i * 0.055;
      item.age = 0;
      item.duration = 2.8;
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
      const opacity = p < 0.1 ? (p / 0.1) * 0.68 : p < 0.36 ? 0.68 : (1 - (p - 0.36) / 0.64) * 0.68;
      item.material.opacity = Math.max(0, opacity);
    }
  }

  return { spawn, update, clear };
}

function createRestTapMarker(track) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    track(new THREE.RingGeometry(0.24, 0.38, 24)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0xd97706,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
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
        color: 0xfef3c7,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    )
  );
  dot.rotation.x = -Math.PI / 2;
  dot.position.y = 0.012;
  group.add(dot);

  group.position.y = 0.06;
  group.visible = false;
  return group;
}

function createRestPlayerPion(track) {
  const group = new THREE.Group();
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  const baseRing = new THREE.Mesh(track(new THREE.RingGeometry(0.28, 0.44, 24)), ringMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.065;
  group.add(baseRing);

  const crystalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.68,
      roughness: 0.22,
      depthWrite: false,
    })
  );
  const crystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.2, 0)), crystalMat);
  crystal.position.y = 0.95;
  group.add(crystal);

  group.position.set(0, 0, 9.5);
  group.userData = { baseRing, crystal, ringMat, crystalMat };
  return group;
}

/**
 * Membuat instance lengkap Dimensi Peristirahatan secara on-demand (*lazy-load*).
 * Wajib dipanggil `dispose()` saat pemain meninggalkan Dimensi Peristirahatan.
 */
export function createRestDimensionScene() {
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
  scene.background = new THREE.Color(0xedf6fb);
  scene.fog = new THREE.FogExp2(0xeef6fb, 0.0085);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    300
  );
  camera.rotation.order = 'YXZ';
  camera.position.set(0, 1.7, 9.5);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.18);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xfffbeb, 0.62);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.05);
  sunLight.position.set(16, 36, -20);
  scene.add(sunLight);

  const restFill = createQuietWorldFill('rest');
  scene.add(restFill.group);

  const walkableObjects = [];
  const interactiveObjects = [];
  const obstacleObjects = [];
  const clarityLabels = [];
  const colliders = [];

  // 1. Kubah Langit Fajar-Mutiara Tenang (serupa keindahan tenang Dimensi Surga)
  const skyTex = track(
    createSkyGradientTexture([
      [0.0, '#d8ecfa'],
      [0.26, '#eaf4fc'],
      [0.54, '#fdfaf1'],
      [0.78, '#fffdf7'],
      [1.0, '#f1f5f9'],
    ])
  );
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(148, 22, 16)),
    track(
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    )
  );
  scene.add(skyDome);

  // Matahari / pendar fajar lembut di kejauhan horizon utara-timur (0 hitbox)
  const dawnGlowTex = track(
    createSoftGlowTexture('rgba(255, 253, 238, 0.92)', 'rgba(254, 240, 138, 0.34)')
  );
  const dawnHalo = new THREE.Sprite(
    track(
      new THREE.SpriteMaterial({
        map: dawnGlowTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    )
  );
  dawnHalo.scale.set(56, 56, 1);
  dawnHalo.position.set(18, 26, -112);
  scene.add(dawnHalo);

  // 2. Hamparan Cermin Air Tenang & Pelataran Pualam Lapang (dipisah tegas >= 0.36m agar 0 z-fighting)
  const mirrorWater = new THREE.Mesh(
    track(new THREE.CircleGeometry(132, 48)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xdbeeff,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.24,
        roughness: 0.14,
        metalness: 0.18,
      })
    )
  );
  mirrorWater.rotation.x = -Math.PI / 2;
  mirrorWater.position.y = -0.38;
  scene.add(mirrorWater);

  const marbleMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfdfcf8,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.12,
      roughness: 0.34,
      metalness: 0.06,
    })
  );
  const marbleTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe7e5e4,
      roughness: 0.45,
      metalness: 0.08,
    })
  );

  // Pelataran utama walkable (y = 0)
  const sanctuaryFloor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(20.6, 21.8, 0.42, 48)),
    marbleMat
  );
  sanctuaryFloor.position.y = -0.21;
  sanctuaryFloor.userData.walkable = true;
  scene.add(sanctuaryFloor);
  walkableObjects.push(sanctuaryFloor);

  // Cincin pualam dekoratif tipis di atas permukaan (y = 0.032, aman dari z-fighting)
  [
    { inner: 4.8, outer: 5.05, col: 0xfde68a, op: 0.46 },
    { inner: 13.4, outer: 13.68, col: 0xbae6fd, op: 0.42 },
    { inner: 19.8, outer: 20.4, col: 0xe2e8f0, op: 0.68 },
  ].forEach((spec) => {
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(spec.inner, spec.outer, 56)),
      track(
        new THREE.MeshBasicMaterial({
          color: spec.col,
          transparent: true,
          opacity: spec.op,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.032;
    scene.add(ring);
  });

  // Kolam refleksi mini tenang di pusat pelataran (tidak menghalangi jalan, menenangkan mata)
  const centerBasinRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.6, 0.18, 10, 32)),
    marbleTrimMat
  );
  centerBasinRim.rotation.x = Math.PI / 2;
  centerBasinRim.position.y = 0.12;
  scene.add(centerBasinRim);

  const centerBasinWater = new THREE.Mesh(
    track(new THREE.CircleGeometry(2.48, 28)),
    track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.26,
        roughness: 0.12,
        metalness: 0.15,
      })
    )
  );
  centerBasinWater.rotation.x = -Math.PI / 2;
  centerBasinWater.position.y = 0.09;
  scene.add(centerBasinWater);
  colliders.push({ minX: -2.75, maxX: 2.75, minZ: -2.75, maxZ: 2.75 });

  // 3. Awan Halus Jauh & Teratai Putih di Permukaan Air Horizon
  const cloudTex = track(createHorizonCloudTexture());
  const cloudRing = [];
  const cloudGeo = track(new THREE.PlaneGeometry(34, 11));
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + 0.18;
    const dist = 58 + (i % 3) * 14;
    const mat = track(
      new THREE.MeshBasicMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.54 + (i % 2) * 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const cloud = new THREE.Mesh(cloudGeo, mat);
    const y = 7.5 + (i % 4) * 3.8;
    cloud.position.set(Math.cos(angle) * dist, y, Math.sin(angle) * dist);
    cloud.lookAt(0, y, 0);
    scene.add(cloud);
    cloudRing.push({
      mesh: cloud,
      angle,
      dist,
      baseY: y,
      speed: 0.008 + (i % 3) * 0.003,
      phase: i * 0.9,
    });
  }

  // Hamparan bunga teratai tenang di air luar pelataran
  const lotusPadGeo = track(new THREE.CircleGeometry(0.75, 12));
  const lotusPadMat = track(
    new THREE.MeshStandardMaterial({ color: 0xa7f3d0, roughness: 0.72 })
  );
  const lotusPetalGeo = track(new THREE.ConeGeometry(0.24, 0.36, 5));
  const lotusPetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    })
  );
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + 0.22;
    const rad = 24.5 + (i % 4) * 5.2;
    const lx = Math.cos(angle) * rad;
    const lz = Math.sin(angle) * rad;

    const pad = new THREE.Mesh(lotusPadGeo, lotusPadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(lx, -0.34, lz);
    scene.add(pad);

    const flower = new THREE.Mesh(lotusPetalGeo, lotusPetalMat);
    flower.position.set(lx, -0.18, lz);
    scene.add(flower);
  }

  // 4. Pendar Partikel Cahaya Tenang (1 draw call THREE.Points — berhenti bersih saat idle)
  const MOTE_COUNT = 96;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  let seed = 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < MOTE_COUNT; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 3 + rand() * 24;
    motePositions[i * 3] = Math.cos(a) * r;
    motePositions[i * 3 + 1] = 0.4 + rand() * 11;
    motePositions[i * 3 + 2] = Math.sin(a) * r;
    moteSpeeds[i] = 0.22 + rand() * 0.38;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteTex = track(
    createSoftGlowTexture('rgba(255, 255, 255, 0.95)', 'rgba(254, 240, 138, 0.52)')
  );
  const motePoints = new THREE.Points(
    moteGeo,
    track(
      new THREE.PointsMaterial({
        map: moteTex,
        size: 0.36,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  // 5. Deretan 9 Tugu Prasasti Sunyi Melingkari Pelataran (Murni Informasi, 0 Portal)
  const steleBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xf1f5f9,
      emissiveIntensity: 0.14,
      roughness: 0.36,
      metalness: 0.08,
    })
  );
  const steleBaseMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.48,
      metalness: 0.08,
    })
  );

  const animatedCrystals = [];
  const STELE_RADIUS = 13.8;
  // Bentang melingkar terbuka: sisakan koridor luas di Utara (z = -16.5 untuk Gerbang Keluar) & Selatan (spawn z = 9.5)
  const steleAnglesDeg = [-138, -110, -82, -54, -28, 28, 56, 86, 118];

  REST_DIMENSION_STELES.forEach((stele, idx) => {
    const rad = (steleAnglesDeg[idx] * Math.PI) / 180;
    // angle 0 = -Z (Utara), +90 = +X (Timur), -90 = -X (Barat)
    const sx = Math.sin(rad) * STELE_RADIUS;
    const sz = -Math.cos(rad) * STELE_RADIUS;

    const group = new THREE.Group();
    group.position.set(sx, 0, sz);
    group.lookAt(0, 0, 0);

    const plinth = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.84, 1.02, 0.34, 8)),
      steleBaseMat
    );
    plinth.position.y = 0.17;
    group.add(plinth);

    const monolith = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.96, 2.55, 0.42)),
      steleBodyMat
    );
    monolith.position.y = 1.62;
    group.add(monolith);

    // Aksen bingkai tipis di depan prasasti
    const accentColor = new THREE.Color(stele.accentHex);
    const inlayMat = track(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.36,
        roughness: 0.25,
      })
    );
    const inlayBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 0.08, 0.04)),
      inlayMat
    );
    inlayBand.position.set(0, 2.62, 0.22);
    group.add(inlayBand);

    // Kristal hening melayang halus di puncak tugu
    const orb = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.26, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: stele.crystalColor,
          emissive: accentColor,
          emissiveIntensity: 0.45,
          roughness: 0.2,
        })
      )
    );
    orb.position.set(0, 3.35, 0);
    group.add(orb);
    animatedCrystals.push({ mesh: orb, baseY: 3.35, phase: idx * 0.72 });

    const labelSprite = createCalmPillSprite(
      `${stele.emoji} ${stele.title}`,
      stele.accentHex,
      4.15,
      0.86
    );
    labelSprite.position.set(0, 4.18, 0);
    tagClarityLabel(labelSprite, {
      isPortal: false,
      closeDist: 2.8,
      idealNear: 3.8,
      idealFar: 15.0,
      farDist: 22.0,
      nearMinOpacity: 0.24,
      farMinOpacity: 0.22,
    });
    group.add(labelSprite);
    clarityLabels.push(labelSprite);

    // Hitbox DoubleSide ramah sentuh HP
    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.4, 3.9, 2.1)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    hitbox.position.set(0, 1.95, 0.15);
    group.add(hitbox);

    registerRestInteractive(group, {
      id: stele.id,
      type: 'rest-stele',
      steleData: stele,
      label: `🪨 Prasasti Sunyi: ${stele.emoji} ${stele.title} (Baca Renungan)`,
      highlightColor: accentColor.getHex(),
    });

    trackTree(group);
    scene.add(group);
    interactiveObjects.push(group);

    colliders.push({
      minX: sx - 1.15,
      maxX: sx + 1.15,
      minZ: sz - 1.15,
      maxZ: sz + 1.15,
    });
  });

  // 6. Satu Pintu / Gerbang Keluar Sunyi Tunggal di Utara (z = -16.6)
  const exitGroup = new THREE.Group();
  exitGroup.position.set(0, 0, -16.6);

  const exitPillarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef9c3,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.12,
    })
  );
  const exitGoldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.35,
    })
  );

  [-2.25, 2.25].forEach((px) => {
    const pillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.42, 4.8, 12)),
      exitPillarMat
    );
    pillar.position.set(px, 2.4, 0);
    exitGroup.add(pillar);

    const cap = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.36, 0)), exitGoldMat);
    cap.position.set(px, 5.15, 0);
    exitGroup.add(cap);
  });

  const exitArch = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.25, 0.14, 10, 32, Math.PI)),
    exitGoldMat
  );
  exitArch.position.set(0, 4.7, 0);
  exitGroup.add(exitArch);

  const curtainTex = track(createCalmPortalCurtainTexture());
  const exitCurtain = new THREE.Mesh(
    track(new THREE.PlaneGeometry(4.1, 4.9)),
    track(
      new THREE.MeshBasicMaterial({
        map: curtainTex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  exitCurtain.position.set(0, 2.6, 0);
  exitGroup.add(exitCurtain);

  const exitLabel = createCalmPillSprite(
    '🕊 Ketika Sudah Siap — Kembali ke Dunia Memori',
    '#d97706',
    6.4,
    1.16
  );
  exitLabel.position.set(0, 6.25, 0.15);
  tagClarityLabel(exitLabel, {
    isPortal: true,
    closeDist: 3.0,
    idealNear: 4.5,
    idealFar: 26.0,
    farDist: 34.0,
    nearMinOpacity: 0.32,
    farMinOpacity: 0.34,
  });
  exitGroup.add(exitLabel);
  clarityLabels.push(exitLabel);

  const exitHitbox = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.2, 5.8, 2.6)),
    track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  exitHitbox.position.set(0, 2.9, 0.3);
  exitGroup.add(exitHitbox);

  registerRestInteractive(exitGroup, {
    id: 'rest-dimension-exit-gate',
    type: 'rest-exit',
    label: '🕊 Ketika Sudah Siap — Kembali ke Dunia Memori',
    highlightColor: 0xf59e0b,
  });
  trackTree(exitGroup);
  scene.add(exitGroup);
  interactiveObjects.push(exitGroup);

  // 7. Penanda Tap-to-Go, Jejak Langkah, & Pion 3D Pemain
  const tapMarker = createRestTapMarker(track);
  scene.add(tapMarker);
  const stepTrail = createRestStepTrailPool(scene, track, 10);
  const playerPion = createRestPlayerPion(track);
  scene.add(playerPion);

  let isTopView = false;

  const cameraConfig = Object.freeze({
    startPosition: new THREE.Vector3(0, 1.7, 9.5),
    startYaw: 0,
    startPitch: -0.02,
    eyeHeight: 1.7,
    walkBounds: Object.freeze({ minX: -18.4, maxX: 18.4, minZ: -18.4, maxZ: 18.4 }),
    dronePosition: new THREE.Vector3(0, 26.5, 29.0),
    droneYaw: 0,
    dronePitch: -0.74,
    droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -28, maxZ: 28 }),
    colliders,
  });

  function setTopViewMode(isTop) {
    isTopView = Boolean(isTop);
    playerPion.scale.setScalar(isTopView ? 1.45 : 0.92);
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    isTopView = Boolean(isDroneView);
    playerPion.position.set(x, floorY, z);
    playerPion.scale.setScalar(isTopView ? 1.45 : 0.92);
  }

  function update(elapsedTime, delta, { isIdle = false, isWalking = false } = {}) {
    stepTrail.update(delta);
    restFill.update(elapsedTime, delta, { isIdle });
    // Smart Eco Mode: hentikan bersih seluruh animasi awan, partikel, & kristal saat idle
    if (isIdle) return;

    const dt = Math.min(delta, 0.08);
    const posAttr = moteGeo.attributes.position;
    const arr = posAttr.array;
    for (let i = 0; i < MOTE_COUNT; i += 1) {
      const iy = i * 3 + 1;
      arr[iy] += moteSpeeds[i] * dt;
      if (arr[iy] > 12.2) arr[iy] = 0.35;
    }
    posAttr.needsUpdate = true;

    for (const c of cloudRing) {
      c.angle += c.speed * dt;
      const y = c.baseY + Math.sin(elapsedTime * 0.4 + c.phase) * 0.45;
      c.mesh.position.set(Math.cos(c.angle) * c.dist, y, Math.sin(c.angle) * c.dist);
      c.mesh.lookAt(0, y, 0);
    }

    for (const item of animatedCrystals) {
      item.mesh.rotation.y = elapsedTime * 0.42 + item.phase;
      item.mesh.position.y = item.baseY + Math.sin(elapsedTime * 1.1 + item.phase) * 0.07;
    }

    exitCurtain.material.opacity = 0.64 + Math.sin(elapsedTime * 1.2) * 0.08;

    updateLabelClarity(clarityLabels, camera, delta, {
      isWalking,
      isIdle,
      isTopView,
    });

    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 5.2) * 0.12;
      tapMarker.scale.set(pulse, 1, pulse);
    }
    if (playerPion.userData?.crystal) {
      playerPion.userData.crystal.rotation.y = elapsedTime * 0.9;
      playerPion.userData.crystal.position.y = 0.95 + Math.sin(elapsedTime * 2.0) * 0.06;
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize);

  function dispose() {
    restFill.dispose();
    window.removeEventListener('resize', handleResize);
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
  }

  return {
    scene,
    camera,
    cameraConfig,
    walkableObjects,
    interactiveObjects,
    obstacleObjects,
    tapMarker,
    setTopViewMode,
    setPlayerPionPosition,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    update,
    dispose,
  };
}
