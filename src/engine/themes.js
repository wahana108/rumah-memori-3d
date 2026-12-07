/**
 * Sistem Tema Lingkungan Modular Ringan untuk Rumah Memori 3D (Fase v1.3).
 *
 * Seluruh 5 tema dibangun murni dari geometri dasar Three.js + tekstur kanvas
 * prosedural (Zero-Upload, tanpa file .glb berat, tanpa shadow map) agar FPS
 * tetap ringan dan stabil di perangkat mobile maupun PC.
 *
 * Daftar tema:
 * 1. `standar`       — Rumah halaman & jalan (default)
 * 2. `balon-angkasa` — Platform melayang dengan balon udara besar & lantai awan
 * 3. `perahu-laut`   — Rumah kabin di atas dek perahu di tengah lautan tenang
 * 4. `gua-basement`  — Ruang batu/gua hangat dengan penerangan lentera redup
 * 5. `bawah-air`     — Kubah/tabung kaca bawah air dengan gelembung, rumput laut & ikan
 */

import * as THREE from 'three';

export const DEFAULT_THEME_ID = 'standar';

export const ENVIRONMENT_THEMES = Object.freeze([
  {
    id: 'standar',
    label: 'Rumah Standar (Halaman & Jalan)',
    shortLabel: 'Standar',
    emoji: '🏡',
    description: 'Halaman berumput, jalan depan, langit alami, dan portal horizon aktif.',
    demoName: 'Rumah Demo (Contoh)',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    accentHex: '#10b981',
    useCustomSky: false,
    skyHex: '#93c5fd',
    fogHex: '#bfdbfe',
    fogDensity: 0.014,
    forceNight: null,
    hideStandardYard: false,
  },
  {
    id: 'balon-angkasa',
    label: 'Rumah Balon Angkasa',
    shortLabel: 'Balon Angkasa',
    emoji: '🎈',
    description: 'Platform rumah melayang di langit luas dengan balon udara besar dan hamparan awan.',
    demoName: 'Rumah Demo Balon Angkasa',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    accentHex: '#38bdf8',
    useCustomSky: true,
    skyHex: '#60a5fa',
    fogHex: '#dbeafe',
    fogDensity: 0.0085,
    forceNight: false,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0xe0f2fe,
      hemiGround: 0xfef3c7,
      hemiIntensity: 0.95,
      ambientColor: 0xffffff,
      ambientIntensity: 0.5,
      sunColor: 0xfff7ed,
      sunIntensity: 1.2,
    },
  },
  {
    id: 'perahu-laut',
    label: 'Rumah Perahu Laut',
    shortLabel: 'Perahu Laut',
    emoji: '⛵',
    description: 'Rumah kabin di atas dek perahu kayu dengan hamparan laut tenang dan horison terbuka.',
    demoName: 'Rumah Demo Perahu Laut',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    accentHex: '#06b6d4',
    useCustomSky: true,
    skyHex: '#7dd3fc',
    fogHex: '#bae6fd',
    fogDensity: 0.0095,
    forceNight: false,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0xe0f2fe,
      hemiGround: 0x0e7490,
      hemiIntensity: 0.9,
      ambientColor: 0xf0f9ff,
      ambientIntensity: 0.48,
      sunColor: 0xfffbeb,
      sunIntensity: 1.18,
    },
  },
  {
    id: 'gua-basement',
    label: 'Ruang Gua / Basement',
    shortLabel: 'Gua / Basement',
    emoji: '🪨',
    description: 'Suasana gua batu hangat dengan pencahayaan lentera redup untuk arsip bawah tanah.',
    demoName: 'Rumah Demo Gua Basement',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    accentHex: '#f59e0b',
    useCustomSky: true,
    skyHex: '#1c1917',
    fogHex: '#292524',
    fogDensity: 0.022,
    forceNight: true,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0x92400e,
      hemiGround: 0x1c1917,
      hemiIntensity: 0.52,
      ambientColor: 0xfde68a,
      ambientIntensity: 0.32,
      sunColor: 0xfbbf24,
      sunIntensity: 0.42,
    },
  },
  {
    id: 'bawah-air',
    label: 'Tabung Kaca Bawah Air',
    shortLabel: 'Bawah Air',
    emoji: '🫧',
    description: 'Kubah kaca transparan di dasar laut biru dengan gelembung naik, rumput laut, dan ikan.',
    demoName: 'Rumah Demo Bawah Air',
    badgeClass: 'border-teal-400/40 bg-teal-500/15 text-teal-200',
    accentHex: '#14b8a6',
    useCustomSky: true,
    skyHex: '#0c4a6e',
    fogHex: '#082f49',
    fogDensity: 0.0155,
    forceNight: true,
    hideStandardYard: true,
    lighting: {
      hemiSky: 0x38bdf8,
      hemiGround: 0x0f172a,
      hemiIntensity: 0.78,
      ambientColor: 0xbae6fd,
      ambientIntensity: 0.42,
      sunColor: 0x7dd3fc,
      sunIntensity: 0.72,
    },
  },
]);

const THEME_BY_ID = new Map(ENVIRONMENT_THEMES.map((t) => [t.id, t]));

export function isValidThemeId(raw) {
  return THEME_BY_ID.has(String(raw || '').trim().toLowerCase());
}

export function normalizeThemeId(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return THEME_BY_ID.has(clean) ? clean : DEFAULT_THEME_ID;
}

export function getThemeConfig(themeId) {
  return THEME_BY_ID.get(normalizeThemeId(themeId)) || ENVIRONMENT_THEMES[0];
}

/**
 * Tekstur belang warna-warni prosedural untuk balon udara (Zero-Upload).
 */
function createBalloonStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const stripes = ['#f43f5e', '#fef3c7', '#0ea5e9', '#fbbf24', '#10b981', '#fef3c7', '#8b5cf6', '#f97316'];
  const stripeW = canvas.width / stripes.length;
  stripes.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * stripeW, 0, stripeW + 1, canvas.height);
  });

  // Sabuk dekoratif horizontal di tengah balon
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.fillRect(0, canvas.height * 0.44, canvas.width, 26);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, canvas.height * 0.47, canvas.width, 10);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat gumpalan awan low-poly ringan (3 bola icosahedron kecil).
 */
function createLowPolyCloud(scale = 1, opacity = 0.94) {
  const cloud = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({
    color: 0xf8fafc,
    transparent: opacity < 1,
    opacity,
  });

  const parts = [
    [0, 0, 0, 2.2],
    [-1.9, -0.35, 0.3, 1.65],
    [2.0, -0.3, -0.2, 1.75],
    [0.4, 0.75, -0.3, 1.5],
  ];
  parts.forEach(([px, py, pz, r]) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    puff.position.set(px, py, pz);
    puff.scale.set(1.25, 0.72, 1.0);
    cloud.add(puff);
  });

  cloud.scale.setScalar(scale);
  return cloud;
}

/**
 * 1. Lingkungan Tema `balon-angkasa`:
 * Platform melayang, balon udara raksasa di atas atap rumah, tali pengikat, & hamparan awan.
 */
function buildBalonAngkasaEnvironment(walkableObjects) {
  const group = new THREE.Group();
  group.name = 'theme-env-balon-angkasa';
  group.visible = false;

  // Platform dek melayang (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xc28e5c });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.45, 25.4), deckMat);
  deck.position.set(0, -0.25, 1.9);
  deck.userData.walkable = true;
  group.add(deck);
  walkableObjects.push(deck);

  // Bingkai & lantai tepian awan di sekeliling platform
  const rimMat = new THREE.MeshLambertMaterial({ color: 0x7c4a2d });
  const underHull = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 7.6, 2.6, 8), rimMat);
  underHull.position.set(0, -1.75, 1.6);
  underHull.rotation.y = Math.PI / 8;
  group.add(underHull);

  // Pagar tali pengaman rendah di tepi platform (kiri, kanan, belakang)
  const postMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7 });
  const sideRailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.75, 24.4), postMat);
  sideRailLeft.position.set(-11.35, 0.35, 1.9);
  group.add(sideRailLeft);
  const sideRailRight = sideRailLeft.clone();
  sideRailRight.position.x = 11.35;
  group.add(sideRailRight);

  // Jalur dek masuk menuju pintu rumah (walkable)
  const deckPath = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 11.2),
    new THREE.MeshLambertMaterial({ color: 0xe2c799 })
  );
  deckPath.position.set(0, 0.0, 5.5);
  deckPath.userData.walkable = true;
  group.add(deckPath);
  walkableObjects.push(deckPath);

  // Balon Udara Raksasa di atas rumah (mengayun halus di animasi)
  const balloonPivot = new THREE.Group();
  balloonPivot.position.set(0, 14.8, -4.6);

  const balloonTex = createBalloonStripeTexture();
  const envelopeMat = new THREE.MeshStandardMaterial({
    map: balloonTex,
    roughness: 0.55,
  });
  const envelope = new THREE.Mesh(new THREE.SphereGeometry(6.8, 20, 14), envelopeMat);
  envelope.scale.set(1.0, 1.18, 1.0);
  balloonPivot.add(envelope);

  const skirt = new THREE.Mesh(
    new THREE.ConeGeometry(4.1, 4.4, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65, side: THREE.DoubleSide })
  );
  skirt.rotation.x = Math.PI;
  skirt.position.y = -6.2;
  balloonPivot.add(skirt);

  // Burner bercahaya hangat di mulut balon
  const burnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.14, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
  );
  burnerRing.rotation.x = Math.PI / 2;
  burnerRing.position.y = -8.1;
  balloonPivot.add(burnerRing);

  const burnerFlame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.62, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    })
  );
  burnerFlame.position.y = -7.6;
  burnerFlame.scale.set(0.85, 1.35, 0.85);
  balloonPivot.add(burnerFlame);

  // 4 Tali penarik dari mulut balon ke sudut atap rumah
  const cableTargets = [
    [-5.2, -10.8, 4.2],
    [5.2, -10.8, 4.2],
    [-5.2, -10.8, -4.2],
    [5.2, -10.8, -4.2],
  ];
  cableTargets.forEach(([tx, ty, tz]) => {
    const start = new THREE.Vector3(tx * 0.25, -8.1, tz * 0.25);
    const end = new THREE.Vector3(tx, ty, tz);
    const len = start.distanceTo(end);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 5), ropeMat);
    cable.position.copy(start).lerp(end, 0.5);
    cable.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      end.clone().sub(start).normalize()
    );
    balloonPivot.add(cable);
  });

  group.add(balloonPivot);

  // Lantai awan luas di bawah platform
  const cloudFloor = new THREE.Mesh(
    new THREE.CircleGeometry(150, 28),
    new THREE.MeshLambertMaterial({ color: 0xeff6ff })
  );
  cloudFloor.rotation.x = -Math.PI / 2;
  cloudFloor.position.y = -11.5;
  group.add(cloudFloor);

  // Gumpalan awan mengapung di sekitar & bawah platform
  const floatingClouds = [];
  const cloudConfigs = [
    [-22, -4.2, -18, 2.3],
    [24, -3.5, -14, 2.1],
    [-26, -2.0, 10, 2.5],
    [27, -3.0, 12, 2.2],
    [0, -6.2, -32, 3.0],
    [-16, 4.5, -36, 2.0],
    [20, 6.2, -34, 2.1],
    [-34, 1.8, -4, 2.6],
    [35, 2.5, -2, 2.4],
    [0, -5.5, 30, 2.8],
    [-14, -5.8, 24, 2.1],
    [15, -5.4, 25, 2.2],
  ];
  cloudConfigs.forEach(([cx, cy, cz, sc], idx) => {
    const c = createLowPolyCloud(sc, 0.92);
    c.position.set(cx, cy, cz);
    c.userData = { baseX: cx, baseY: cy, phase: idx * 0.7 };
    group.add(c);
    floatingClouds.push(c);
  });

  return {
    group,
    update(elapsedTime) {
      balloonPivot.position.y = 14.8 + Math.sin(elapsedTime * 1.1) * 0.35;
      balloonPivot.rotation.z = Math.sin(elapsedTime * 0.7) * 0.025;
      burnerFlame.scale.y = 1.2 + Math.sin(elapsedTime * 8.0) * 0.22;

      for (const c of floatingClouds) {
        c.position.y = c.userData.baseY + Math.sin(elapsedTime * 0.55 + c.userData.phase) * 0.4;
        c.position.x = c.userData.baseX + Math.cos(elapsedTime * 0.25 + c.userData.phase) * 0.8;
      }
    },
    dispose() {
      balloonTex.dispose();
    },
  };
}

/**
 * 2. Lingkungan Tema `perahu-laut`:
 * Dek & lambung perahu kayu, tiang layar, pelampung, hamparan laut tenang, & pulau horison jauh.
 */
function buildPerahuLautEnvironment(walkableObjects) {
  const group = new THREE.Group();
  group.name = 'theme-env-perahu-laut';
  group.visible = false;

  // Hamparan air laut tenang meluas hingga horizon
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.08,
  });
  const seaPlane = new THREE.Mesh(new THREE.CircleGeometry(155, 32), seaMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.position.y = -0.52;
  group.add(seaPlane);

  // Cincin riak air tipis di sekeliling perahu
  const wakeRing = new THREE.Mesh(
    new THREE.RingGeometry(15.2, 16.4, 32),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  wakeRing.rotation.x = -Math.PI / 2;
  wakeRing.position.set(0, -0.46, 2.0);
  wakeRing.scale.set(0.95, 1.28, 1);
  group.add(wakeRing);

  // Dek perahu kayu utama (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0xb07d4f });
  const hullMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

  const boatDeck = new THREE.Mesh(new THREE.BoxGeometry(22.6, 0.52, 25.0), deckMat);
  boatDeck.position.set(0, -0.26, 2.0);
  boatDeck.userData.walkable = true;
  group.add(boatDeck);
  walkableObjects.push(boatDeck);

  // Jalur papan tengah menuju pintu kabin (walkable)
  const centerPlank = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.05, 11.2),
    new THREE.MeshLambertMaterial({ color: 0xd4a373 })
  );
  centerPlank.position.set(0, 0.01, 5.5);
  centerPlank.userData.walkable = true;
  group.add(centerPlank);
  walkableObjects.push(centerPlank);

  // Sisi lambung kiri & kanan + garis putih nautikal
  [-11.45, 11.45].forEach((hx) => {
    const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 25.4), hullMat);
    gunwale.position.set(hx, 0.12, 2.0);
    group.add(gunwale);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 25.45), trimMat);
    stripe.position.set(hx, 0.45, 2.0);
    group.add(stripe);
  });

  // Haluan runcing di bagian depan (z > 14.5) & buritan di belakang (z < -10.5)
  const bow = new THREE.Mesh(new THREE.ConeGeometry(11.6, 8.5, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.36, 1.0, 0.14);
  bow.position.set(0, -0.1, 18.6);
  group.add(bow);

  const stern = new THREE.Mesh(new THREE.BoxGeometry(23.2, 1.5, 1.8), hullMat);
  stern.position.set(0, 0.15, -11.2);
  group.add(stern);

  // Tiang layar & layar segitiga ringan di sisi kanan belakang kabin
  const mastGroup = new THREE.Group();
  mastGroup.position.set(7.8, 0, -9.8);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 14.5, 8),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  mast.position.y = 7.25;
  mastGroup.add(mast);

  const boom = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 7.6, 6),
    new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
  );
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-3.6, 4.8, 0);
  mastGroup.add(boom);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(-7.2, 0.2);
  sailShape.lineTo(0, 8.8);
  sailShape.closePath();
  const sailMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(sailShape),
    new THREE.MeshLambertMaterial({
      color: 0xfefce8,
      side: THREE.DoubleSide,
    })
  );
  sailMesh.position.set(-0.2, 4.9, 0.05);
  mastGroup.add(sailMesh);

  // Bendera merah kecil di puncak tiang
  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.45, 0.08),
    new THREE.MeshLambertMaterial({ color: 0xf43f5e })
  );
  pennant.position.set(-0.85, 14.1, 0);
  mastGroup.add(pennant);
  group.add(mastGroup);

  // 2 Pelampung merah-putih di pagar dek
  const buoyMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  [-11.1, 11.1].forEach((bx) => {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 16), buoyMat);
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(bx, 0.55, 6.2);
    group.add(buoy);
  });

  // Siluet 3 pulau kecil jauh di cakrawala laut (minim void)
  const distantIsleMat = new THREE.MeshLambertMaterial({ color: 0x2f855a });
  const distantSandMat = new THREE.MeshLambertMaterial({ color: 0xe6d29c });
  [
    [-46, -54, 1.3],
    [54, -46, 1.1],
    [52, 34, 0.95],
  ].forEach(([ix, iz, sc]) => {
    const isle = new THREE.Group();
    isle.position.set(ix, -0.5, iz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5 * sc, 7.2 * sc, 0.9, 8), distantSandMat);
    base.position.y = 0.4;
    isle.add(base);
    const hill = new THREE.Mesh(new THREE.ConeGeometry(4.8 * sc, 3.8 * sc, 7), distantIsleMat);
    hill.position.y = 2.4 * sc;
    isle.add(hill);
    group.add(isle);
  });

  return {
    group,
    update(elapsedTime) {
      const wave = Math.sin(elapsedTime * 1.45);
      seaPlane.position.y = -0.52 + wave * 0.06;
      wakeRing.position.y = -0.45 + wave * 0.05;
      const wakeScale = 1 + Math.sin(elapsedTime * 1.6) * 0.03;
      wakeRing.scale.set(0.95 * wakeScale, 1.28 * wakeScale, 1);
      pennant.rotation.y = Math.sin(elapsedTime * 3.4) * 0.22;
      sailMesh.rotation.y = Math.sin(elapsedTime * 1.2) * 0.06;
    },
    dispose() {},
  };
}

/**
 * 3. Lingkungan Tema `gua-basement`:
 * Kubah batu gua lega (aman untuk Mode Atas), stalaktit, lantai batu, lentera & kristal hangat.
 */
function buildGuaBasementEnvironment(walkableObjects) {
  const group = new THREE.Group();
  group.name = 'theme-env-gua-basement';
  group.visible = false;

  // Lantai batu gua (walkable)
  const stoneFloorMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const caveWalkFloor = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.4, 26.0), stoneFloorMat);
  caveWalkFloor.position.set(0, -0.22, 2.0);
  caveWalkFloor.userData.walkable = true;
  group.add(caveWalkFloor);
  walkableObjects.push(caveWalkFloor);

  const outerCaveFloor = new THREE.Mesh(
    new THREE.CircleGeometry(56, 24),
    new THREE.MeshLambertMaterial({ color: 0x292524 })
  );
  outerCaveFloor.rotation.x = -Math.PI / 2;
  outerCaveFloor.position.set(0, -0.26, 2.0);
  group.add(outerCaveFloor);

  // Jalur batu pijakan menuju pintu rumah (walkable)
  const stonePath = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.05, 10.8),
    new THREE.MeshLambertMaterial({ color: 0x78716c })
  );
  stonePath.position.set(0, 0.01, 5.2);
  stonePath.userData.walkable = true;
  group.add(stonePath);
  walkableObjects.push(stonePath);

  // Kubah batu gua besar (radius 48m agar kamera Mode Atas tetap berada lega di dalam gua)
  const domeMat = new THREE.MeshLambertMaterial({
    color: 0x3b332e,
    side: THREE.BackSide,
  });
  const cavernDome = new THREE.Mesh(new THREE.SphereGeometry(48, 16, 12), domeMat);
  cavernDome.position.set(0, -2, 3);
  cavernDome.scale.set(1.05, 0.66, 1.05);
  group.add(cavernDome);

  // Formasi pilar & bongkahan batu mengelilingi halaman gua
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x57534e });
  const darkRockMat = new THREE.MeshLambertMaterial({ color: 0x44403c });
  const rockPositions = [
    [-14.5, 2.2, 8.5, 2.6, 4.4],
    [14.5, 2.0, 8.2, 2.4, 4.0],
    [-16.0, 3.0, -3.5, 3.0, 6.2],
    [16.2, 3.2, -4.0, 3.1, 6.5],
    [-12.5, 2.6, -14.2, 2.8, 5.2],
    [12.5, 2.8, -14.0, 2.7, 5.5],
    [0, 3.5, -17.5, 4.2, 6.8],
    [-15.5, 1.8, 16.0, 2.4, 3.8],
    [15.5, 1.9, 15.8, 2.5, 3.9],
  ];
  rockPositions.forEach(([rx, ry, rz, rad, h], idx) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(rad, 0),
      idx % 2 === 0 ? rockMat : darkRockMat
    );
    rock.position.set(rx, ry, rz);
    rock.scale.set(1.1, h / (rad * 1.4), 1.0);
    rock.rotation.y = idx * 0.8;
    group.add(rock);
  });

  // Stalaktit menggantung di atas gua
  const stalactiteCoords = [
    [-10, 21.5, -10, 1.2, 5.5],
    [11, 21.0, -8, 1.3, 5.8],
    [-15, 19.5, 4, 1.4, 5.2],
    [15, 19.8, 5, 1.2, 4.8],
    [0, 22.8, -14, 1.6, 6.0],
    [-6, 22.2, 12, 1.1, 4.4],
    [7, 22.0, 11, 1.2, 4.6],
  ];
  stalactiteCoords.forEach(([sx, sy, sz, sr, sh]) => {
    const stalactite = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), darkRockMat);
    stalactite.rotation.x = Math.PI;
    stalactite.position.set(sx, sy, sz);
    group.add(stalactite);
  });

  // Lentera gua hangat + 2 PointLight lembut agar suasana hangat & terbaca
  const lanternOrbs = [];
  const lanternPostMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
  const lanternPositions = [
    [-6.2, 8.2],
    [6.2, 8.2],
    [-8.5, 1.6],
    [8.5, 1.6],
    [-8.2, -8.5],
    [8.2, -8.5],
  ];
  lanternPositions.forEach(([lx, lz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.2, 6), lanternPostMat);
    post.position.set(lx, 1.1, lz);
    group.add(post);

    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), orbMat);
    orb.position.set(lx, 2.38, lz);
    orb.userData.phase = idx * 1.1;
    group.add(orb);
    lanternOrbs.push(orb);
  });

  const warmLightLeft = new THREE.PointLight(0xfbbf24, 1.45, 26);
  warmLightLeft.position.set(-7, 4.2, 4.5);
  group.add(warmLightLeft);

  const warmLightRight = new THREE.PointLight(0xfb923c, 1.35, 26);
  warmLightRight.position.set(7, 4.2, 4.5);
  group.add(warmLightRight);

  // Kristal gua bercahaya lembut sebagai aksen
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });
  [
    [-10.4, 0.7, 4.4],
    [10.4, 0.7, 3.8],
    [-9.8, 0.8, -11.2],
    [10.2, 0.8, -11.0],
  ].forEach(([cx, cy, cz], idx) => {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.45, 5), crystalMat);
    shard.position.set(cx, cy, cz);
    shard.rotation.z = idx % 2 === 0 ? 0.22 : -0.22;
    group.add(shard);
  });

  return {
    group,
    update(elapsedTime) {
      for (const orb of lanternOrbs) {
        const flicker = 0.88 + Math.sin(elapsedTime * 4.2 + orb.userData.phase) * 0.18;
        orb.material.emissiveIntensity = flicker;
        orb.rotation.y = elapsedTime * 0.6;
      }
      warmLightLeft.intensity = 1.35 + Math.sin(elapsedTime * 3.1) * 0.14;
      warmLightRight.intensity = 1.25 + Math.cos(elapsedTime * 2.7) * 0.14;
    },
    dispose() {},
  };
}

/**
 * 4. Lingkungan Tema `bawah-air`:
 * Kubah kaca transparan, rangka cincin logam, dasar laut, rumput laut berayun,
 * kawanan ikan low-poly berenang melingkar, & partikel gelembung ringan.
 */
function buildBawahAirEnvironment(walkableObjects) {
  const group = new THREE.Group();
  group.name = 'theme-env-bawah-air';
  group.visible = false;

  // Platform dek observasi bawah air (walkable)
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
  const stationFloor = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.42, 25.0), deckMat);
  stationFloor.position.set(0, -0.23, 2.0);
  stationFloor.userData.walkable = true;
  group.add(stationFloor);
  walkableObjects.push(stationFloor);

  // Jalur kaca/baja bercahaya cyan menuju rumah (walkable)
  const aquaPath = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.05, 10.8),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.28,
      roughness: 0.4,
    })
  );
  aquaPath.position.set(0, 0.01, 5.2);
  aquaPath.userData.walkable = true;
  group.add(aquaPath);
  walkableObjects.push(aquaPath);

  // Dasar laut biru gelap di luar kubah kaca
  const seabed = new THREE.Mesh(
    new THREE.CircleGeometry(145, 28),
    new THREE.MeshLambertMaterial({ color: 0x0c4a6e })
  );
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.y = -0.85;
  group.add(seabed);

  // Kubah kaca transparan besar (radius 36m agar Mode Atas tetap nyaman di dalam kubah)
  const domeCenterZ = 2.5;
  const domeRadius = 35.5;
  const glassDomeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.14,
    roughness: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glassDome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    glassDomeMat
  );
  glassDome.position.set(0, -0.5, domeCenterZ);
  group.add(glassDome);

  // Rangka struktur logam kubah (ring dasar + 3 busur silang)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x0284c7,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(domeRadius - 0.15, 0.32, 8, 40), frameMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, -0.1, domeCenterZ);
  group.add(baseRing);

  [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((rotY) => {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(domeRadius - 0.15, 0.22, 6, 36, Math.PI),
      frameMat
    );
    arch.position.set(0, -0.5, domeCenterZ);
    arch.rotation.y = rotY;
    group.add(arch);
  });

  // Siluet rumput laut sederhana di luar kaca
  const seaweeds = [];
  const kelpMat = new THREE.MeshLambertMaterial({ color: 0x0f766e });
  for (let i = 0; i < 18; i += 1) {
    const angle = (i / 18) * Math.PI * 2 + 0.15;
    const dist = 39 + (i % 3) * 6.5;
    const height = 5.5 + (i % 4) * 2.2;
    const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.65, height, 5), kelpMat);
    stalk.position.set(
      Math.cos(angle) * dist,
      height * 0.5 - 0.85,
      domeCenterZ + Math.sin(angle) * dist
    );
    stalk.userData = { phase: i * 0.65 };
    group.add(stalk);
    seaweeds.push(stalk);
  }

  // Kawanan ikan low-poly berenang melingkar di luar kubah kaca
  const fishes = [];
  const fishColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0x2dd4bf, 0xa5f3fc];
  for (let i = 0; i < 12; i += 1) {
    const fish = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({
      color: fishColors[i % fishColors.length],
      emissive: fishColors[i % fishColors.length],
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 5), fMat);
    body.rotation.x = Math.PI / 2;
    fish.add(body);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), fMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.92;
    fish.add(tail);

    const orbitRadius = 39.5 + (i % 4) * 3.8;
    const height = 4.5 + (i % 5) * 3.0;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 3) * 0.045);
    const scale = 0.85 + (i % 3) * 0.3;
    fish.scale.setScalar(scale);
    fish.userData = {
      orbitRadius,
      baseY: height,
      speed,
      offset: (i / 12) * Math.PI * 2,
    };
    group.add(fish);
    fishes.push(fish);
  }

  // Partikel gelembung ringan (160 titik THREE.Points melayang naik pelan)
  const bubbleCount = 160;
  const bubblePos = new Float32Array(bubbleCount * 3);
  const bubbleSpeeds = new Float32Array(bubbleCount);
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < bubbleCount; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 14 + rand() * 38;
    bubblePos[i * 3] = Math.cos(angle) * r;
    bubblePos[i * 3 + 1] = rand() * 28;
    bubblePos[i * 3 + 2] = domeCenterZ + Math.sin(angle) * r;
    bubbleSpeeds[i] = 0.7 + rand() * 1.4;
  }
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
  const bubbleMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.45,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
  group.add(bubbles);

  return {
    group,
    update(elapsedTime, delta) {
      const dt = Math.min(delta, 0.1);
      // Rumput laut melambai pelan
      for (const s of seaweeds) {
        s.rotation.z = Math.sin(elapsedTime * 1.15 + s.userData.phase) * 0.11;
      }
      // Ikan berenang melingkar di luar kubah
      for (const f of fishes) {
        const ud = f.userData;
        const a = ud.offset + elapsedTime * ud.speed;
        const nx = Math.cos(a) * ud.orbitRadius;
        const nz = domeCenterZ + Math.sin(a) * ud.orbitRadius;
        f.position.set(nx, ud.baseY + Math.sin(elapsedTime * 1.8 + ud.offset) * 0.45, nz);
        // Arahkan hidung ikan searah tangen orbit
        const tangentAngle = a + (ud.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
        f.rotation.y = Math.atan2(Math.cos(tangentAngle), Math.sin(tangentAngle));
      }
      // Gelembung naik perlahan & loop
      const attr = bubbleGeo.getAttribute('position');
      for (let i = 0; i < bubbleCount; i += 1) {
        let by = attr.getY(i) + bubbleSpeeds[i] * dt;
        if (by > 28) by = 0.4;
        attr.setY(i, by);
      }
      attr.needsUpdate = true;
    },
    dispose() {
      bubbleGeo.dispose();
      bubbleMat.dispose();
    },
  };
}

/**
 * Membangun seluruh 4 grup lingkungan tema khusus sekali saja (lazy visibility switch),
 * sehingga pergantian tema real-time berjalan instan tanpa alokasi geometri ulang.
 */
export function buildThemeEnvironments(scene, walkableObjects) {
  const envs = {
    'balon-angkasa': buildBalonAngkasaEnvironment(walkableObjects),
    'perahu-laut': buildPerahuLautEnvironment(walkableObjects),
    'gua-basement': buildGuaBasementEnvironment(walkableObjects),
    'bawah-air': buildBawahAirEnvironment(walkableObjects),
  };

  Object.values(envs).forEach((entry) => {
    scene.add(entry.group);
  });

  let activeId = DEFAULT_THEME_ID;

  function setActiveTheme(themeId) {
    activeId = normalizeThemeId(themeId);
    for (const [id, entry] of Object.entries(envs)) {
      entry.group.visible = id === activeId;
    }
  }

  function hideAll() {
    for (const entry of Object.values(envs)) {
      entry.group.visible = false;
    }
  }

  function update(elapsedTime, delta) {
    const active = envs[activeId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta);
    }
  }

  function dispose() {
    Object.values(envs).forEach((entry) => entry.dispose?.());
  }

  return {
    setActiveTheme,
    hideAll,
    update,
    dispose,
  };
}
