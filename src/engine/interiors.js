/**
 * Mesin Interior Modular 3D Ringan — Rumah Memori 3D (Fase v1.6b).
 *
 * Prinsip Desain (setara ringannya dengan `src/engine/spots.js`):
 * - 100% geometri dasar Three.js + CanvasTexture prosedural (tanpa .glb, 0 beban DB).
 * - Memiliki `THREE.Scene` & `THREE.PerspectiveCamera` terisolasi penuh (background,
 *   fog, lighting, dan grup 3D tersendiri) sehingga 0 beban FPS saat berada di luar
 *   ruangan serta bebas kebocoran atmosfer antar Rumah ↔ Interior ↔ Pulau ↔ Spot.
 * - Menyediakan array `treasureAnchors` modular pada setiap template untuk ekspansi
 *   perburuan harta karun masa depan.
 *
 * 2 Template Modular:
 * 1. `interior-kamar`  — Kamar Tidur & Meja Belajar (Kamar Publik / Kamar Privat rumah)
 *    - Meja Belajar   → buka `modal-rak.js` slot kamar asal
 *    - Lemari Memori  → buka `modal-rak.js` langsung di tab 📌 Pin Pribadi Saya
 *    - Pintu Keluar   → kembali mulus ke scene Rumah asal
 * 2. `interior-cinema` — Ruang Cinema & Arcade Modular (varian: `cinema`, `arcade`, `lentera`)
 *    - Layar/Konsol Utama → buka papan koleksi CCL landmark terkait (+ Iframe CCL / YouTube)
 *    - Papan Pin Samping  → buka tab 📌 Pin Pribadi Saya (`pulau-<id>` / `<landmarkId>`)
 *    - Pintu Keluar       → kembali mulus ke Peta 3D Pulau asal
 */

import * as THREE from 'three';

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
        // Area tempat tidur di sisi kiri
        { minX: -4.6, maxX: -1.65, minZ: -3.2, maxZ: 0.55 },
        // Area meja belajar di tengah-depan
        { minX: -1.45, maxX: 1.45, minZ: -4.5, maxZ: -2.45 },
        // Area lemari memori di sisi kanan
        { minX: 2.85, maxX: 4.6, minZ: -2.2, maxZ: 1.4 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'kamar-sudut-jendela', position: [-3.4, 0.05, -3.5], areaLabel: 'sudut kiri dekat jendela kamar', mountStyle: 'ground' },
      { id: 'kamar-samping-meja', position: [2.1, 0.05, -3.1], areaLabel: 'sisi kanan meja belajar', mountStyle: 'ground' },
      { id: 'kamar-dekat-pintu', position: [-2.6, 0.05, 3.1], areaLabel: 'dekat sudut pintu keluar kamar', mountStyle: 'ground' },
    ]),
  }),
  'interior-cinema': Object.freeze({
    id: 'interior-cinema',
    name: 'Ruang Cinema & Arcade',
    emoji: '🎬',
    camera: Object.freeze({
      startPosition: new THREE.Vector3(0, 1.7, 3.6),
      startYaw: 0,
      startPitch: 0.03,
      eyeHeight: 1.7,
      isIndoor: true,
      walkBounds: Object.freeze({ minX: -4.6, maxX: 4.6, minZ: -3.4, maxZ: 4.4 }),
      dronePosition: new THREE.Vector3(0, 10.6, 9.4),
      droneYaw: 0,
      dronePitch: -0.8,
      droneBounds: Object.freeze({ minX: -6.5, maxX: 6.5, minZ: -5.5, maxZ: 11.5 }),
      colliders: Object.freeze([
        // Area kursi / panggung tengah kiri & kanan (lorong tengah tetap lega untuk jalan)
        { minX: -4.6, maxX: -1.55, minZ: -1.5, maxZ: 1.65 },
        { minX: 1.55, maxX: 4.6, minZ: -1.5, maxZ: 1.65 },
      ]),
    }),
    treasureAnchors: Object.freeze([
      { id: 'cinema-panggung-kiri', position: [-4.1, 0.05, -3.3], areaLabel: 'sudut kiri depan dekat layar utama', mountStyle: 'ground' },
      { id: 'cinema-panggung-kanan', position: [4.1, 0.05, -3.3], areaLabel: 'sudut kanan depan dekat layar utama', mountStyle: 'ground' },
      { id: 'cinema-dekat-pin', position: [3.6, 0.05, 2.7], areaLabel: 'sisi kanan dekat papan pin samping', mountStyle: 'ground' },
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
 * Tekstur jendela pemandangan langit hangat (Zero-Upload).
 */
function createWindowViewTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.55, '#bae6fd');
  grad.addColorStop(0.82, '#fef3c7');
  grad.addColorStop(1, '#86efac');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Matahari lembut & awan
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

  // Siluet perbukitan di bawah jendela
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(64, 175, 132, 204);
  ctx.quadraticCurveTo(195, 178, 256, 198);
  ctx.lineTo(256, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Tekstur pil label melayang di atas objek 3D interaktif interior.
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

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 29px "Segoe UI Emoji", "Apple Color Emoji", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(text || '').slice(0, 36), canvas.width / 2, canvas.height / 2 + 2);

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
 * Tekstur papan dinding / layar utama / papan pin / papan keluar prosedural.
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

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (badge) {
    ctx.fillStyle = accentHex;
    ctx.font = '700 24px "Segoe UI Emoji", "Apple Color Emoji", system-ui, sans-serif';
    ctx.fillText(badge.slice(0, 42), width / 2, height * 0.22);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 38px "Segoe UI Emoji", "Apple Color Emoji", system-ui, sans-serif';
  ctx.fillText(String(title || '').slice(0, 32), width / 2, height * 0.48);

  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(String(subtitle).slice(0, 52), width / 2, height * 0.67);
  }

  if (cta) {
    const pillW = Math.min(width - 96, 420);
    const pillH = 44;
    const px = (width - pillW) / 2;
    const py = height * 0.82 - pillH / 2;
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 14);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 20px "Segoe UI Emoji", system-ui, sans-serif';
    ctx.fillText(cta.slice(0, 38), width / 2, height * 0.82 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Mendaftarkan grup 3D sebagai objek interaktif yang kompatibel penuh dengan `setupRaycaster` & `setInteractiveHighlight`.
 * Men-set `isInterior: false` agar raycaster di scene terisolasi tidak dicegat cek koordinat rumah luar.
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
 * Membangun objek Pintu Keluar standar yang dipakai kedua template interior.
 */
function createExitDoorGroup({ zPos, accentHex = '#f59e0b', doorHex = 0x7c4a2d, signSubtitle = 'Kembali ke Rumah' }) {
  const group = new THREE.Group();
  group.position.set(0, 0, zPos);
  group.rotation.y = Math.PI; // Menghadap ke dalam ruangan (-Z)

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const doorMat = new THREE.MeshStandardMaterial({ color: doorHex, roughness: 0.68 });
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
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

  // Daun pintu berpanel
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.34, 0.12), doorMat);
  leaf.position.set(0, 1.17, 0.02);
  group.add(leaf);

  const panelAccent = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.84, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  panelAccent.position.set(0, 1.56, 0.08);
  group.add(panelAccent);

  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), handleMat);
  handle.position.set(0.54, 1.12, 0.12);
  group.add(handle);

  // Papan penanda EXIT bercahaya di atas pintu
  const signTex = createPanelTexture({
    badge: '↩️ PINTU KELUAR',
    title: 'KELUAR RUANGAN',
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
  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.66), signMat);
  signBoard.position.set(0, 2.94, 0.1);
  group.add(signBoard);

  const labelSprite = createLabelSprite(`🚪 Pintu Keluar — ${signSubtitle}`, accentHex, 2.7, 0.54);
  labelSprite.position.set(0, 3.45, 0.25);
  labelSprite.userData = { baseY: 3.45, phase: 2.1 };
  group.add(labelSprite);

  return { group, signMat, labelSprite };
}

/**
 * ============================================================================
 * TEMPLATE 1: `interior-kamar` — Kamar Tidur & Meja Belajar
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

  // Dinding berbingkai kayu hangat
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf5ebe0, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 });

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

  // Lis kayu bawah (skirting) & bingkai panel dinding dekoratif
  const skirtingConfigs = [
    [roomW, 0.18, 0.08, 0, 0.09, -roomD / 2 + 0.04],
    [roomW, 0.18, 0.08, 0, 0.09, roomD / 2 - 0.04],
    [0.08, 0.18, roomD, -roomW / 2 + 0.04, 0.09, 0],
    [0.08, 0.18, roomD, roomW / 2 - 0.04, 0.09, 0],
    // Bingkai atas dinding
    [roomW, 0.14, 0.1, 0, roomH - 0.07, -roomD / 2 + 0.05],
    [roomW, 0.14, 0.1, 0, roomH - 0.07, roomD / 2 - 0.05],
    [0.1, 0.14, roomD, -roomW / 2 + 0.05, roomH - 0.07, 0],
    [0.1, 0.14, roomD, roomW / 2 - 0.05, roomH - 0.07, 0],
  ];
  skirtingConfigs.forEach(([w, h, d, x, y, z]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trimMat);
    bar.position.set(x, y, z);
    group.add(bar);
  });

  // Plafon (disembunyikan otomatis saat Mode Atas agar tampilan cutaway lega)
  const ceilingGroup = new THREE.Group();
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 0xfef9f3, roughness: 0.9 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  ceilingGroup.add(ceiling);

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
  group.add(ceilingGroup);

  // Jendela cahaya lembut di dinding kiri-belakang
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-2.95, 2.05, -roomD / 2 + 0.06);
  const windowTex = createWindowViewTexture();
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

  // Kusen & palang jendela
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

  // Tirai lembut kiri & kanan jendela
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 });
  [-1.24, 1.24].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.98, 0.16), curtainMat);
    curtain.position.set(cx, -0.05, 0.1);
    windowGroup.add(curtain);
  });

  // Berkas cahaya hangat tipis masuk dari jendela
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

  // Tempat Tidur low-poly nyaman di sisi kiri ruangan
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-3.1, 0, -1.25);

  const bedFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.42, 3.1),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 })
  );
  bedFrame.position.y = 0.25;
  bedGroup.add(bedFrame);

  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.15, 2.24),
    new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.7 })
  );
  headboard.position.set(-1.12, 0.68, 0);
  headboard.rotation.y = Math.PI / 2;
  bedGroup.add(headboard);

  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.34, 2.94),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
  );
  mattress.position.y = 0.56;
  bedGroup.add(mattress);

  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.82 });
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 1.95), blanketMat);
  blanket.position.set(0, 0.74, 0.48);
  bedGroup.add(blanket);

  [-0.5, 0.5].forEach((px) => {
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.18, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 })
    );
    pillow.position.set(px, 0.8, -1.04);
    bedGroup.add(pillow);
  });

  // Meja nakas kecil + lampu tidur hangat
  const nightstand = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.62, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 })
  );
  nightstand.position.set(0.1, 0.31, 1.92);
  bedGroup.add(nightstand);

  const bedLamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.26, 10),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
    })
  );
  bedLamp.position.set(0.1, 0.82, 1.92);
  bedGroup.add(bedLamp);
  group.add(bedGroup);

  // Tanaman pot mungil & bingkai dinding dekoratif (atmosfer ruang hidup)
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

  // Kaki & laci meja belajar
  const drawerCabinet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 1.02), deskWoodMat);
  drawerCabinet.position.set(0.84, 0.39, 0);
  deskGroup.add(drawerCabinet);

  [-1.08, -1.08].forEach((lx, idx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), deskWoodMat);
    leg.position.set(lx, 0.39, idx === 0 ? -0.46 : 0.46);
    deskGroup.add(leg);
  });

  // Kursi belajar low-poly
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

  // Buku terbuka, tumpukan buku, & lampu meja belajar bercahaya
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

  // Lampu meja belajar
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

  // Papan katalog di dinding tepat di atas Meja Belajar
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

  // Sekat & kotak memori warna-warni di lemari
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

  // Pencahayaan hangat lokal kamar
  const warmPointLight = new THREE.PointLight(0xffedd5, 1.3, 14);
  warmPointLight.position.set(0, 3.05, -0.3);
  group.add(warmPointLight);

  function configureRoom({ roomLabel = 'Kamar Tidur', privacy = 'public', houseName = 'Rumah Asal' } = {}) {
    const isPrivate = privacy === 'private';
    const accentHex = isPrivate ? '#fbbf24' : '#34d399';
    const badgeText = isPrivate ? '🔒 MEJA BELAJAR PRIVAT' : '📚 MEJA BELAJAR PUBLIK';

    blanketMat.color.setHex(isPrivate ? 0xb45309 : 0x0d9488);

    const prevBoardMap = deskBoardMat.map;
    deskBoardMat.map = createPanelTexture({
      badge: badgeText,
      title: roomLabel.toUpperCase(),
      subtitle: isPrivate
        ? 'Brankas privat pemilik • Tersimpan aman'
        : 'Tautan terbuka kamar • Klik untuk lihat / edit',
      cta: 'Buka Daftar Tautan',
      bgTop: isPrivate ? '#451a03' : '#064e3b',
      bgBottom: '#0f172a',
      accentHex,
      width: 640,
      height: 320,
    });
    deskBoardMat.emissive.set(accentHex);
    deskBoardMat.needsUpdate = true;
    prevBoardMap?.dispose();

    updateLabelSprite(deskLabel, `${isPrivate ? '🔒' : '📚'} Meja Belajar — ${roomLabel}`, accentHex);
    deskGroup.userData.label = `${isPrivate ? '🔒' : '📚'} Meja Belajar (${roomLabel})`;

    const exitSubtitle = `Kembali ke ${houseName}`.slice(0, 32);
    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR KAMAR',
      subtitle: exitSubtitle,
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
 * TEMPLATE 2: `interior-cinema` — Ruang Cinema & Arcade Modular
 * (mendukung varian `cinema`, `arcade`, `lentera`)
 * ============================================================================
 */
function buildInteriorCinema(walkableObjects, interactiveObjects) {
  const group = new THREE.Group();
  group.name = 'interior-template-cinema';
  group.visible = false;

  const floatingSprites = [];
  const animatedLanterns = [];
  const floorStripMats = [];

  const roomW = 11.2;
  const roomD = 11.2;
  const roomH = 4.6;

  // Material yang diperbarui secara dinamis per varian (`cinema` / `arcade` / `lentera`)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x26131c, roughness: 0.72 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e1624, roughness: 0.78 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x3b1224, roughness: 0.65 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // Lantai utama & karpet lorong tengah (walkable)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.userData.walkable = true;
  group.add(floor);
  walkableObjects.push(floor);

  const aisleCarpet = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.03, roomD - 1.2), carpetMat);
  aisleCarpet.position.set(0, 0.015, 0.1);
  aisleCarpet.userData.walkable = true;
  group.add(aisleCarpet);
  walkableObjects.push(aisleCarpet);

  // Strip lampu lantai kiri & kanan lorong
  [-1.44, 1.44].forEach((sx) => {
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    floorStripMats.push(stripMat);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, roomD - 2.0), stripMat);
    strip.position.set(sx, 0.02, 0.1);
    group.add(strip);
  });

  // Dinding 4 sisi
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

  // Pilar akustik dinding samping kiri & kanan + lampu dinding vertikal
  [-3.2, -0.6, 2.0].forEach((pz) => {
    [-roomW / 2 + 0.12, roomW / 2 - 0.12].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.26, roomH - 0.3, 0.56), panelMat);
      pillar.position.set(px, roomH / 2, pz);
      group.add(pillar);

      const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.2, 0.08), trimMat);
      accentBar.position.set(px + (px < 0 ? 0.14 : -0.14), 2.1, pz);
      group.add(accentBar);
    });
  });

  // Plafon gelap elegan (disembunyikan saat Mode Atas)
  const ceilingGroup = new THREE.Group();
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ color: 0x0b0f1a, roughness: 0.92 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  ceilingGroup.add(ceiling);

  // Balok lampu plafon & proyektor
  [-2.6, 0.6, 3.2].forEach((cz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW - 1.2, 0.12, 0.22), panelMat);
    beam.position.set(0, roomH - 0.08, cz);
    ceilingGroup.add(beam);
  });
  group.add(ceilingGroup);

  // Deretan kursi teater / dudukan low-poly di sisi kiri & kanan lorong
  const seatingGroup = new THREE.Group();
  const baseSeatFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  [-1.05, 0.15, 1.35].forEach((rowZ, rowIdx) => {
    const rowLift = rowIdx * 0.14;
    [-3.6, -2.55, 2.55, 3.6].forEach((sx) => {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36 + rowLift, 0.68), baseSeatFrameMat);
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

  // Dekorasi khusus varian `arcade`: 2 kabinet arcade neon di sisi kiri ruangan
  const arcadePropsGroup = new THREE.Group();
  [-3.8, -3.8].forEach((ax, idx) => {
    const az = idx === 0 ? -3.1 : 2.9;
    const cab = new THREE.Group();
    cab.position.set(ax, 0, az);
    cab.rotation.y = Math.PI / 2;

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
        emissive: idx === 0 ? 0x22d3ee : 0xa855f7,
        emissiveIntensity: 0.95,
      })
    );
    miniScreen.position.set(0, 1.36, 0.37);
    miniScreen.rotation.x = -0.2;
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

  // Dekorasi khusus varian `lentera`: lentera kertas melayang hangat
  const lenteraPropsGroup = new THREE.Group();
  [
    [-3.6, 3.25, -2.8, 0.2],
    [-2.1, 3.55, -0.4, 1.1],
    [2.2, 3.45, -1.2, 2.2],
    [3.5, 3.2, 1.6, 3.1],
    [-3.2, 3.4, 2.3, 4.0],
    [0, 3.7, 0.6, 5.0],
  ].forEach(([lx, ly, lz, phase]) => {
    const lantern = new THREE.Group();
    lantern.position.set(lx, ly, lz);
    lantern.userData = { baseY: ly, phase };

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.48, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.3,
      })
    );
    lantern.add(body);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    cap.position.y = 0.26;
    lantern.add(cap);

    lenteraPropsGroup.add(lantern);
    animatedLanterns.push(lantern);
  });
  group.add(lenteraPropsGroup);

  // --- OBJEK INTERAKTIF 1: LAYAR UTAMA / KONSOL UTAMA BERCAHAYA ---
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 0, -4.85);

  // Panggung rendah di depan layar
  const stagePlatform = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.28, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
  );
  stagePlatform.position.set(0, 0.14, 0.1);
  screenGroup.add(stagePlatform);

  // Bingkai layar lebar
  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.45, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  screenFrame.position.set(0, 2.35, -0.35);
  screenGroup.add(screenFrame);

  // Tirai / pilar neon samping layar
  [-3.72, 3.72].forEach((cx) => {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.65, 0.34), panelMat);
    curtain.position.set(cx, 2.35, -0.26);
    screenGroup.add(curtain);
  });

  // Permukaan layar bercahaya (diperbarui dinamis per varian & landmark)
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
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.72, 3.05), screenMat);
  screenPlane.position.set(0, 2.35, -0.22);
  screenGroup.add(screenPlane);

  const screenLabel = createLabelSprite('🎬 Layar Utama Cinema (Koleksi CCL)', '#f43f5e', 3.4, 0.66);
  screenLabel.position.set(0, 4.18, 0.15);
  screenLabel.userData = { baseY: 4.18, phase: 0.3 };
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

  // --- OBJEK INTERAKTIF 2: PAPAN PIN SAMPING ---
  const sidePinGroup = new THREE.Group();
  sidePinGroup.position.set(roomW / 2 - 0.32, 0, -2.05);
  sidePinGroup.rotation.y = -Math.PI / 2;

  const pinFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 1.55, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
  );
  pinFrame.position.set(0, 1.85, 0);
  sidePinGroup.add(pinFrame);

  const sidePinMat = new THREE.MeshStandardMaterial({
    map: createPanelTexture({
      badge: '📌 PIN PRIBADI SAYA',
      title: 'PAPAN PIN SAMPING',
      subtitle: 'Sematkan catatan & tautan pribadi Anda di landmark ini',
      cta: 'Buka Tab Pin Pribadi',
      bgTop: '#2e1065',
      bgBottom: '#0f172a',
      accentHex: '#c084fc',
      width: 512,
      height: 300,
    }),
    emissive: 0xa855f7,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });
  const sidePinFace = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.32), sidePinMat);
  sidePinFace.position.set(0, 1.85, 0.1);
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
  sidePinGem.position.set(0, 2.86, 0.12);
  sidePinGroup.add(sidePinGem);

  const sidePinLabel = createLabelSprite('📌 Papan Pin Samping (Pin Saya)', '#c084fc', 2.85, 0.56);
  sidePinLabel.position.set(0, 3.35, 0.15);
  sidePinLabel.userData = { baseY: 3.35, phase: 1.5 };
  sidePinGroup.add(sidePinLabel);
  floatingSprites.push(sidePinLabel);

  registerInteriorInteractive(sidePinGroup, {
    id: 'cinema-papan-pin',
    type: 'interior-pin',
    label: '📌 Papan Pin Samping (Pin Pribadi Saya)',
    highlightColor: 0xc084fc,
  });
  group.add(sidePinGroup);
  interactiveObjects.push(sidePinGroup);

  // --- OBJEK INTERAKTIF 3: PINTU KELUAR ---
  const exitDoor = createExitDoorGroup({
    zPos: roomD / 2 - 0.04,
    accentHex: '#38bdf8',
    doorHex: 0x1e293b,
    signSubtitle: 'Kembali ke Peta Pulau',
  });
  floatingSprites.push(exitDoor.labelSprite);
  registerInteriorInteractive(exitDoor.group, {
    id: 'cinema-pintu-keluar',
    type: 'interior-exit',
    label: '🚪 Pintu Keluar — Kembali ke Peta Pulau',
    highlightColor: 0x38bdf8,
  });
  group.add(exitDoor.group);
  interactiveObjects.push(exitDoor.group);

  // Pencahayaan aksen dalam ruang cinema/arcade
  const screenGlowLight = new THREE.PointLight(0xf43f5e, 1.5, 16);
  screenGlowLight.position.set(0, 2.8, -3.2);
  group.add(screenGlowLight);

  const roomFillLight = new THREE.PointLight(0xfef3c7, 0.85, 15);
  roomFillLight.position.set(0, 3.8, 1.8);
  group.add(roomFillLight);

  function configureVariant({ variant = 'cinema', landmarkName = '', islandName = 'Pulau Asal' } = {}) {
    const v = getCinemaVariantConfig(variant);

    floorMat.color.setHex(v.floorColor);
    carpetMat.color.setHex(v.carpetColor);
    wallMat.color.setHex(v.wallColor);
    panelMat.color.setHex(v.panelColor);
    seatMat.color.setHex(v.seatColor);
    trimMat.color.setHex(v.trimColor);
    trimMat.emissive.setHex(v.accentInt);

    floorStripMats.forEach((m) => {
      m.emissive.setHex(v.secondaryInt);
    });

    arcadePropsGroup.visible = v.id === 'arcade';
    lenteraPropsGroup.visible = v.id === 'lentera';

    screenGlowLight.color.setHex(v.accentInt);
    roomFillLight.color.setHex(v.keyLightColor);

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

    const exitSubtitle = `Kembali ke ${islandName}`.slice(0, 32);
    const prevExitMap = exitDoor.signMat.map;
    exitDoor.signMat.map = createPanelTexture({
      badge: '↩️ PINTU KELUAR',
      title: 'KELUAR RUANGAN',
      subtitle: exitSubtitle,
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
    configureVariant,
    update(elapsedTime) {
      sidePinGem.rotation.y = elapsedTime * 1.6;
      sidePinGem.position.y = 2.86 + Math.sin(elapsedTime * 2.5) * 0.07;
      screenMat.emissiveIntensity = 0.24 + Math.sin(elapsedTime * 1.8) * 0.05;

      if (lenteraPropsGroup.visible) {
        for (const l of animatedLanterns) {
          l.position.y = l.userData.baseY + Math.sin(elapsedTime * 1.9 + l.userData.phase) * 0.1;
          l.rotation.y = elapsedTime * 0.5 + l.userData.phase;
        }
      }

      for (const sp of floatingSprites) {
        sp.position.y = sp.userData.baseY + Math.sin(elapsedTime * 2.1 + sp.userData.phase) * 0.06;
      }
    },
    dispose() {
      screenMat.map?.dispose();
      sidePinMat.map?.dispose();
      exitDoor.signMat.map?.dispose();
      floatingSprites.forEach((sp) => sp.material?.map?.dispose());
    },
  };
}

/**
 * Penanda cincin Tap-to-Go & Pion 3D posisi berdiri khusus di Scene Interior.
 */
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
 * Menginisialisasi Scene Terisolasi untuk Interior Modular 3D (berbagi 1 WebGLRenderer).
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
    'interior-cinema': buildInteriorCinema(walkableObjects, interactiveObjects),
  };

  Object.values(builders).forEach((entry) => {
    scene.add(entry.group);
  });

  const tapMarker = createInteriorTapMarker();
  scene.add(tapMarker);

  const playerPion = createInteriorPlayerPion();
  scene.add(playerPion);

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
    landmarkName = '',
    islandName = 'Pulau Asal',
  } = {}) {
    const tpl = INTERIOR_TEMPLATES[templateId] || INTERIOR_TEMPLATES['interior-kamar'];
    activeTemplateId = tpl.id;
    isCurrentDroneView = false;

    for (const [id, entry] of Object.entries(builders)) {
      entry.group.visible = id === activeTemplateId;
    }

    if (activeTemplateId === 'interior-kamar') {
      builders['interior-kamar'].configureRoom({ roomLabel, privacy, houseName });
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
    } else {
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
  }

  function update(elapsedTime, delta = 0.016) {
    const active = builders[activeTemplateId];
    if (active?.group.visible) {
      active.update(elapsedTime, delta);
    }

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
    hideAll,
    update,
    dispose,
  };
}
