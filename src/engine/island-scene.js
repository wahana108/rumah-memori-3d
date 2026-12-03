/**
 * Scene Peta Pulau 3D (Fixed Territory) untuk Rumah Memori 3D.
 *
 * Menampilkan pulau low-poly ringan (daratan hijau, pantai pasir, laut biru,
 * plaza tengah, dan jalur 4 penjuru) dengan 4 bangunan miniatur di koordinat
 * permanen:
 *   1. rumah   — Rumah Tinggal (Selatan / Pusat)
 *   2. sekolah — Sekolah / Perpustakaan (Timur)
 *   3. taman   — Taman / Sanctuary (Barat)
 *   4. bengkel — Bengkel / Gubuk Ladang (Utara)
 *
 * Mendukung kamera orbit atas (drag mouse/touch + zoom), hover highlight,
 * dan klik Raycaster untuk langsung masuk ke bangunan yang dipilih.
 */

import * as THREE from 'three';
import { TERRITORIES, TERRITORY_LIST } from '../config/territories.js';

const CLICK_DRAG_THRESHOLD_PX = 8;

/**
 * Membuat label sprite CanvasTexture (Emoji + Nama + Arah/Peran) di atas bangunan pulau.
 */
function createIslandLabelTexture({ emoji, title, subtitle, accentHex = '#10b981' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 14;
  const y = 14;
  const w = canvas.width - 28;
  const h = canvas.height - 28;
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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Lingkaran Emoji di kiri
  ctx.beginPath();
  ctx.arc(88, canvas.height / 2, 48, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '60px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(emoji || '🏡', 88, canvas.height / 2 + 4);

  // Nama bangunan
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 156, 68);

  // Arah / peran singkat
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 156, 114);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createLabelSprite(options) {
  const texture = createIslandLabelTexture(options);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(5.4, 1.48, 1);
  return sprite;
}

function createMiniTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0.4, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.18 * scale, 0.9 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x7c4a2d })
  );
  trunk.position.y = 0.45 * scale;
  tree.add(trunk);

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.75 * scale, 1.65 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x2f855a })
  );
  crown.position.y = 1.45 * scale;
  tree.add(crown);

  return tree;
}

function createRock(x, z, radius = 0.5) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(radius, 0),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  rock.position.set(x, 0.35, z);
  rock.scale.set(1.2, 0.65, 1.0);
  return rock;
}

function registerBuildingGroup(group, territory) {
  group.userData = {
    territoryId: territory.id,
    label: `${territory.emoji} ${territory.name}`,
    accentHex: territory.accentHex,
    highlightColor: new THREE.Color(territory.accentHex).getHex(),
    highlightMeshes: [],
  };

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.buildingGroup = group;
      if (child.material && 'emissive' in child.material) {
        child.userData.baseEmissive = child.material.emissive.clone();
        child.userData.baseEmissiveIntensity = child.material.emissiveIntensity ?? 0;
        group.userData.highlightMeshes.push(child);
      }
    } else if (child.isSprite) {
      child.userData.buildingGroup = group;
    }
  });

  return group;
}

function setBuildingHighlight(group, active) {
  if (!group?.userData?.highlightMeshes) return;
  const color = group.userData.highlightColor ?? 0x10b981;

  for (const mesh of group.userData.highlightMeshes) {
    if (active) {
      mesh.material.emissive.setHex(color);
      mesh.material.emissiveIntensity = 0.32;
    } else if (mesh.userData.baseEmissive) {
      mesh.material.emissive.copy(mesh.userData.baseEmissive);
      mesh.material.emissiveIntensity = mesh.userData.baseEmissiveIntensity ?? 0;
    }
  }
}

/**
 * 1. Miniatur Rumah Tinggal (Selatan / Pusat)
 */
function buildMiniRumah(floatingSprites) {
  const cfg = TERRITORIES.rumah;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, 0.4, cfg.islandPos.z);

  // Landasan halaman rumah
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  group.add(pad);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1e9da, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 2.8), wallMat);
  body.position.y = 1.1;
  group.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.85, 1.55, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.72 })
  );
  roof.position.y = 2.82;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  // Pintu & jendela depan (menghadap Selatan & Utara agar cantik dari segala sisi)
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.12), doorMat);
  door.position.set(0, 0.72, 1.42);
  group.add(door);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  [-1.0, 1.0].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.12), windowMat.clone());
    win.position.set(wx, 1.25, 1.42);
    group.add(win);
  });

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Catatan & MindMapper`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 4.75, 0);
  labelSprite.userData.baseY = 4.75;
  labelSprite.userData.phase = 0;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return {
    group: registerBuildingGroup(group, cfg),
    wallMat,
    labelSprite,
  };
}

/**
 * 2. Miniatur Sekolah / Perpustakaan (Timur)
 */
function buildMiniSekolah(floatingSprites) {
  const cfg = TERRITORIES.sekolah;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, 0.4, cfg.islandPos.z);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.5, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  group.add(pad);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.15, 2.7),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
  );
  body.position.y = 1.18;
  group.add(body);

  // Pilar klasik perpustakaan di sisi barat (menghadap pusat pulau)
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  [-0.9, -0.3, 0.3, 0.9].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.9, 8), pillarMat.clone());
    pillar.position.set(-2.05, 1.05, pz);
    group.add(pillar);
  });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.15, 1.5, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.65 })
  );
  roof.position.y = 2.95;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.15, 1, 0.88);
  group.add(roof);

  // Menara lonceng kecil di puncak
  const bellTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.65, 0.65),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 })
  );
  bellTower.position.y = 3.7;
  group.add(bellTower);

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Ilmu & CCL E-Book`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 5.0, 0);
  labelSprite.userData.baseY = 5.0;
  labelSprite.userData.phase = 1.6;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * 3. Miniatur Taman / Sanctuary (Barat)
 */
function buildMiniTaman(floatingSprites) {
  const cfg = TERRITORIES.taman;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, 0.4, cfg.islandPos.z);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.6, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  group.add(pad);

  // Gazebo terbuka segi enam
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.8, 0.35, 6),
    new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.8 })
  );
  base.position.set(-0.35, 0.28, -0.2);
  group.add(base);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 });
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.75, 6), postMat.clone());
    post.position.set(-0.35 + Math.cos(angle) * 1.35, 1.3, -0.2 + Math.sin(angle) * 1.35);
    group.add(post);
  }

  const gazeboRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.15, 1.25, 6),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.7 })
  );
  gazeboRoof.position.set(-0.35, 2.75, -0.2);
  group.add(gazeboRoof);

  // Kolam refleksi mini di sebelah gazebo
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.08, 12),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    })
  );
  pond.position.set(1.45, 0.16, 1.1);
  group.add(pond);

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Kesehatan & Latihan`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 4.6, 0);
  labelSprite.userData.baseY = 4.6;
  labelSprite.userData.phase = 3.1;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * 4. Miniatur Bengkel / Gubuk Ladang (Utara)
 */
function buildMiniBengkel(floatingSprites) {
  const cfg = TERRITORIES.bengkel;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, 0.4, cfg.islandPos.z);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.5, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  group.add(pad);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.9, 2.4),
    new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.8 })
  );
  cabin.position.set(-0.3, 1.05, 0);
  group.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.7, 1.45, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.78 })
  );
  roof.position.set(-0.3, 2.68, 0);
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  // Cerobong bengkel
  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 1.1, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
  );
  chimney.position.set(0.65, 2.9, -0.45);
  group.add(chimney);

  // Petak ladang rapi di sisi kanan gubuk
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 });
  [-0.55, 0.35].forEach((bz) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 0.55), soilMat.clone());
    bed.position.set(2.05, 0.22, bz);
    group.add(bed);

    const crop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.35), cropMat.clone());
    crop.position.set(2.05, 0.38, bz);
    group.add(crop);
  });

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Proyek & Finansial`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 4.7, 0);
  labelSprite.userData.baseY = 4.7;
  labelSprite.userData.phase = 4.6;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * Menginisialisasi Scene Peta Pulau 3D (berbagi 1 WebGLRenderer dengan scene bangunan).
 * @param {object} options
 * @param {HTMLElement} options.domElement - Kanvas WebGLRenderer
 * @param {(territoryId: string) => void} options.onSelectTerritory
 * @param {(label: string | null) => void} [options.onHoverChange]
 * @param {() => boolean} options.isActive
 * @param {() => boolean} [options.isBlockedByUI]
 */
export function createIslandScene({
  domElement,
  onSelectTerritory,
  onHoverChange = () => {},
  isActive,
  isBlockedByUI = () => false,
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x93c5fd);
  scene.fog = new THREE.Fog(0xbfdbfe, 42, 118);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    220
  );

  // Pencahayaan ringan (tanpa shadow map berat agar tetap 60 FPS di HP)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x166534, 0.9);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(18, 30, 20);
  scene.add(sunLight);

  // 1. Lautan biru & perairan dangkal di sekitar pulau
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  scene.add(ocean);

  const shallows = new THREE.Mesh(
    new THREE.CircleGeometry(22.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
  );
  shallows.rotation.x = -Math.PI / 2;
  shallows.position.y = -0.42;
  scene.add(shallows);

  // 2. Pantai pasir & daratan pulau hijau low-poly
  const beach = new THREE.Mesh(
    new THREE.CylinderGeometry(17.8, 19.8, 0.9, 16),
    new THREE.MeshLambertMaterial({ color: 0xebd1a0 })
  );
  beach.position.y = -0.35;
  scene.add(beach);

  const islandTerrain = new THREE.Mesh(
    new THREE.CylinderGeometry(16.0, 17.4, 0.95, 16),
    new THREE.MeshLambertMaterial({ color: 0x5ea352 })
  );
  islandTerrain.position.y = -0.08;
  scene.add(islandTerrain);

  // 3. Plaza tengah & jalur setapak penghubung 4 penjuru
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const centerPlaza = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 0.14, 14), pathMat);
  centerPlaza.position.set(0, 0.44, 0);
  scene.add(centerPlaza);

  // Tugu kompas mini di pusat pulau
  const compassBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.65, 0.55, 8),
    new THREE.MeshLambertMaterial({ color: 0x64748b })
  );
  compassBase.position.set(0, 0.78, 0);
  scene.add(compassBase);

  const compassCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    })
  );
  compassCrystal.position.set(0, 1.55, 0);
  scene.add(compassCrystal);

  // Jalan Utara–Selatan (Bengkel <-> Rumah) & Barat–Timur (Taman <-> Sekolah)
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 18.6), pathMat);
  pathNS.position.set(0, 0.43, -0.5);
  scene.add(pathNS);

  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.08, 1.9), pathMat);
  pathEW.position.set(0, 0.43, -0.4);
  scene.add(pathEW);

  // Dermaga kayu mini di pantai selatan
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.16, 4.2),
    new THREE.MeshLambertMaterial({ color: 0x92400e })
  );
  pier.position.set(0, 0.05, 17.5);
  scene.add(pier);

  // Dekorasi pohon & batu di 4 kuadran diagonal (tidak menghalangi 4 bangunan utama)
  const treeCoords = [
    [-6.8, 7.6, 1.1],
    [-9.5, 6.2, 0.95],
    [6.8, 7.8, 1.05],
    [9.4, 6.0, 0.9],
    [-7.2, -7.8, 1.15],
    [-9.6, -5.8, 0.95],
    [7.2, -7.6, 1.1],
    [9.5, -5.8, 0.9],
    [-5.2, 4.2, 0.8],
    [5.4, -4.4, 0.85],
  ];
  treeCoords.forEach(([tx, tz, ts]) => scene.add(createMiniTree(tx, tz, ts)));

  [
    [-14.2, 4.2, 0.65],
    [14.0, 4.8, 0.55],
    [-13.5, -6.5, 0.6],
    [13.8, -6.2, 0.58],
  ].forEach(([rx, rz, rr]) => scene.add(createRock(rx, rz, rr)));

  // 4. Bangun 4 Teritori Tetap (Fixed Territory)
  const floatingSprites = [];
  const { group: rumahGroup, wallMat: rumahWallMat, labelSprite: rumahLabelSprite } =
    buildMiniRumah(floatingSprites);
  const sekolahGroup = buildMiniSekolah(floatingSprites);
  const tamanGroup = buildMiniTaman(floatingSprites);
  const bengkelGroup = buildMiniBengkel(floatingSprites);

  const buildingGroups = [rumahGroup, sekolahGroup, tamanGroup, bengkelGroup];
  buildingGroups.forEach((g) => scene.add(g));

  // 5. Kontrol Orbit Kamera Pulau (Drag Mouse/Touch + Wheel Zoom) & Raycaster
  const orbitTarget = new THREE.Vector3(0, 0.8, 0);
  const getDefaultRadius = () => (window.innerWidth < 640 ? 34 : 27);
  let azimuth = 0; // 0 = Selatan di bawah, Utara di atas, Timur di kanan, Barat di kiri
  let polar = 0.84; // sudut elevasi lega dari atas
  let radius = getDefaultRadius();

  function updateCameraTransform() {
    const sinP = Math.sin(polar);
    camera.position.set(
      orbitTarget.x + radius * sinP * Math.sin(azimuth),
      orbitTarget.y + radius * Math.cos(polar),
      orbitTarget.z + radius * sinP * Math.cos(azimuth)
    );
    camera.lookAt(orbitTarget);
  }

  function resetOrbit() {
    azimuth = 0;
    polar = 0.84;
    radius = getDefaultRadius();
    updateCameraTransform();
  }

  updateCameraTransform();

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const activePointers = new Set();
  let dragPointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let isDragging = false;
  let hadMultiTouch = false;
  let hoveredBuilding = null;

  function findBuildingGroup(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData?.territoryId) return cur;
      if (cur.userData?.buildingGroup) return cur.userData.buildingGroup;
      cur = cur.parent;
    }
    return null;
  }

  function setPointerFromEvent(e) {
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function clearHover() {
    if (hoveredBuilding) {
      setBuildingHighlight(hoveredBuilding, false);
      hoveredBuilding.scale.set(1, 1, 1);
      hoveredBuilding = null;
      onHoverChange(null);
    }
    if (isActive()) {
      domElement.style.cursor = 'grab';
    }
  }

  function onPointerDown(e) {
    if (!isActive() || isBlockedByUI()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    activePointers.add(e.pointerId);
    if (activePointers.size > 1) {
      hadMultiTouch = true;
      isDragging = true;
      return;
    }

    dragPointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    isDragging = false;
    hadMultiTouch = false;

    if (e.pointerType === 'mouse') {
      domElement.style.cursor = 'grabbing';
    }
  }

  function onPointerMove(e) {
    if (!isActive() || isBlockedByUI()) return;

    if (dragPointerId === e.pointerId) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      if (Math.hypot(e.clientX - startX, e.clientY - startY) > CLICK_DRAG_THRESHOLD_PX) {
        isDragging = true;
      }

      const sens = e.pointerType === 'touch' ? 0.006 : 0.0048;
      azimuth -= dx * sens;
      polar = THREE.MathUtils.clamp(polar - dy * sens, 0.36, 1.24);
      updateCameraTransform();
      return;
    }

    if (e.pointerType !== 'mouse') return;

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(buildingGroups, true);
    const hitGroup = hits[0] ? findBuildingGroup(hits[0].object) : null;

    if (hitGroup !== hoveredBuilding) {
      if (hoveredBuilding) {
        setBuildingHighlight(hoveredBuilding, false);
        hoveredBuilding.scale.set(1, 1, 1);
      }
      hoveredBuilding = hitGroup;
      if (hoveredBuilding) {
        setBuildingHighlight(hoveredBuilding, true);
        hoveredBuilding.scale.set(1.06, 1.06, 1.06);
        domElement.style.cursor = 'pointer';
        onHoverChange(hoveredBuilding.userData.label || null);
      } else {
        domElement.style.cursor = 'grab';
        onHoverChange(null);
      }
    }
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);
    if (dragPointerId !== e.pointerId) return;

    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    const isPureTap = !isDragging && !hadMultiTouch && dist <= CLICK_DRAG_THRESHOLD_PX;

    dragPointerId = null;
    if (isActive() && e.pointerType === 'mouse') {
      domElement.style.cursor = hoveredBuilding ? 'pointer' : 'grab';
    }

    if (!isActive() || !isPureTap || isBlockedByUI()) return;

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(buildingGroups, true);
    const hitGroup = hits[0] ? findBuildingGroup(hits[0].object) : null;

    if (hitGroup?.userData?.territoryId) {
      clearHover();
      onSelectTerritory(hitGroup.userData.territoryId);
    }
  }

  function onPointerCancel(e) {
    activePointers.delete(e.pointerId);
    if (dragPointerId === e.pointerId) {
      dragPointerId = null;
      isDragging = false;
    }
  }

  function onWheel(e) {
    if (!isActive() || isBlockedByUI()) return;
    e.preventDefault();
    radius = THREE.MathUtils.clamp(radius + e.deltaY * 0.015, 16, 42);
    updateCameraTransform();
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('pointerleave', clearHover);
  domElement.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('resize', handleResize);

  /**
   * Menyinkronkan tema pulau (langit, warna tembok & emblem Rumah Tinggal) dengan rumah aktif.
   */
  function applyIslandTheme({ nama, warnaTembok, warnaLangit, fogHex, emblemEmoji }) {
    if (warnaTembok) {
      rumahWallMat.color.set(warnaTembok);
    }
    if (warnaLangit) {
      scene.background.set(warnaLangit);
      const skyTint = new THREE.Color(warnaLangit).lerp(new THREE.Color(0xffffff), 0.45);
      hemiLight.color.copy(skyTint);
    }
    if (fogHex || warnaLangit) {
      scene.fog.color.set(fogHex || warnaLangit);
    }
    if (rumahLabelSprite?.material) {
      const cfg = TERRITORIES.rumah;
      const prevMap = rumahLabelSprite.material.map;
      rumahLabelSprite.material.map = createIslandLabelTexture({
        emoji: emblemEmoji || cfg.emoji,
        title: cfg.name,
        subtitle: `${cfg.direction} • ${String(nama || 'Catatan & MindMapper').slice(0, 26)}`,
        accentHex: cfg.accentHex,
      });
      rumahLabelSprite.material.needsUpdate = true;
      prevMap?.dispose();
    }
  }

  function update(elapsedTime) {
    compassCrystal.rotation.y = elapsedTime * 0.9;
    compassCrystal.position.y = 1.55 + Math.sin(elapsedTime * 2.1) * 0.1;

    for (const sprite of floatingSprites) {
      sprite.position.y =
        sprite.userData.baseY + Math.sin(elapsedTime * 2.0 + sprite.userData.phase) * 0.12;
    }
  }

  function dispose() {
    clearHover();
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('pointermove', onPointerMove);
    domElement.removeEventListener('pointerleave', clearHover);
    domElement.removeEventListener('wheel', onWheel);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('resize', handleResize);
    floatingSprites.forEach((s) => s.material?.map?.dispose());
  }

  return {
    scene,
    camera,
    territories: TERRITORY_LIST,
    applyIslandTheme,
    resetOrbit,
    clearHover,
    update,
    dispose,
  };
}
