/**
 * Scene Peta 3D Pulau Bali (Pulau Aktif #1 — Fixed Territory) untuk Rumah Memori 3D.
 *
 * Fitur utama:
 * - Identitas resmi Pulau Bali (Pulau Aktif #1) dengan tugu penanda pusat pulau.
 * - Kontur pulau organik berlapis (laguna dangkal, pantai berpasir dengan teluk
 *   dermaga, dan dataran hijau luas menyisakan lahan untuk ekspansi gelombang 2).
 * - 4 bangunan miniatur proporsional di koordinat permanen:
 *     1. rumah   — Rumah Tinggal (Selatan / Pusat)
 *     2. sekolah — Sekolah / Perpustakaan (Timur)
 *     3. taman   — Taman / Sanctuary (Barat)
 *     4. bengkel — Bengkel / Gubuk Ladang (Utara)
 * - Landmark lingkungan ringan (dermaga + perahu, jalur penghubung bertepi,
 *   rumpun pohon Taman, parkiran + mobil mini Bengkel, bangku & lampu Sekolah)
 *   tanpa shadow map berat agar tetap mulus di HP & PC.
 * - Kontrol kamera orbit halus + Zoom In / Zoom Out (mouse wheel PC,
 *   pinch-to-zoom 2 jari HP, dan API tombol + / -).
 */

import * as THREE from 'three';
import { TERRITORIES, TERRITORY_LIST } from '../config/territories.js';

const CLICK_DRAG_THRESHOLD_PX = 8;
const MIN_ZOOM_RADIUS = 13;
const MAX_ZOOM_RADIUS = 58;
const ZOOM_STEP = 5.5;
const GROUND_Y = 0.5;

export const ACTIVE_ISLAND_META = Object.freeze({
  id: 'bali',
  name: 'Pulau Bali',
  badge: 'Pulau Aktif #1',
  fullLabel: 'Pulau Bali (Pulau Aktif #1)',
  emoji: '🏝️',
});

/**
 * Membuat bentuk kurva tertutup organik dari daftar titik kontrol 2D (x, z).
 */
function createOrganicShape(pointsXZ, scaleX = 1, scaleZ = 1) {
  const vecs = pointsXZ.map(([x, z]) => new THREE.Vector2(x * scaleX, -z * scaleZ));
  const shape = new THREE.Shape();
  shape.moveTo(vecs[0].x, vecs[0].y);
  shape.splineThru([...vecs.slice(1), vecs[0]]);
  return shape;
}

/**
 * Mengubah 2D Shape (X, -Z) menjadi mesh ekstrusi horizontal di bidang XZ.
 */
function createExtrudedTerrain(pointsXZ, { depth, scaleX = 1, scaleZ = 1, color, y, curveSegments = 7 }) {
  const shape = createOrganicShape(pointsXZ, scaleX, scaleZ);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments,
  });
  // Putar agar bidang shape menjadi datar di XZ dan ekstrusi naik ke +Y
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, new THREE.MeshLambertMaterial({ color }));
  mesh.position.y = y;
  return mesh;
}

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

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Lingkaran Emoji di kiri
  ctx.beginPath();
  ctx.arc(88, canvas.height / 2, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '56px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText(emoji || '🏡', 88, canvas.height / 2 + 4);

  // Nama bangunan
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 152, 68);

  // Arah / peran singkat
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 152, 114);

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
  sprite.scale.set(4.15, 1.14, 1);
  return sprite;
}

function createPineTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, GROUND_Y, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * scale, 0.15 * scale, 0.75 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x7c4a2d })
  );
  trunk.position.y = 0.37 * scale;
  tree.add(trunk);

  const lower = new THREE.Mesh(
    new THREE.ConeGeometry(0.68 * scale, 1.15 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x2f855a })
  );
  lower.position.y = 1.1 * scale;
  tree.add(lower);

  const upper = new THREE.Mesh(
    new THREE.ConeGeometry(0.48 * scale, 0.95 * scale, 7),
    new THREE.MeshLambertMaterial({ color: 0x38a169 })
  );
  upper.position.y = 1.72 * scale;
  tree.add(upper);

  return tree;
}

function createRoundTree(x, z, scale = 1, leafColor = 0x48bb78) {
  const tree = new THREE.Group();
  tree.position.set(x, GROUND_Y, z);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * scale, 0.14 * scale, 0.8 * scale, 6),
    new THREE.MeshLambertMaterial({ color: 0x8b5a2b })
  );
  trunk.position.y = 0.4 * scale;
  tree.add(trunk);

  const canopy = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.66 * scale, 0),
    new THREE.MeshLambertMaterial({ color: leafColor })
  );
  canopy.position.y = 1.18 * scale;
  canopy.scale.set(1.1, 0.92, 1.05);
  tree.add(canopy);

  return tree;
}

function createRock(x, z, radius = 0.45, y = GROUND_Y - 0.05) {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(radius, 0),
    new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
  );
  rock.position.set(x, y, z);
  rock.scale.set(1.25, 0.62, 1.0);
  return rock;
}

/**
 * Landmark: Mobil/truk low-poly mini + parkiran di dekat Bengkel (Utara).
 */
function createMiniParkingAndCar(x, z) {
  const group = new THREE.Group();
  group.position.set(x, GROUND_Y, z);

  // Lahan parkir aspal rapi
  const lot = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.06, 2.2),
    new THREE.MeshLambertMaterial({ color: 0x475569 })
  );
  lot.position.y = 0.03;
  group.add(lot);

  // Garis batas parkir
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  [-1.35, 1.35].forEach((lx) => {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.85), lineMat);
    line.position.set(lx, 0.035, 0);
    group.add(line);
  });

  // Mobil pikap low-poly ringan
  const car = new THREE.Group();
  car.position.set(0.1, 0.06, 0);
  car.rotation.y = 0.12;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.42, 0.78),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 })
  );
  body.position.y = 0.32;
  car.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.36, 0.68),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.35 })
  );
  cabin.position.set(0.18, 0.68, 0);
  car.add(cabin);

  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  [
    [-0.45, -0.38],
    [0.45, -0.38],
    [-0.45, 0.38],
    [0.45, 0.38],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 8), wheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.17, wz);
    car.add(wheel);
  });

  group.add(car);
  return group;
}

/**
 * Landmark: Dermaga kayu & perahu kecil di teluk pantai selatan.
 */
function createHarborDockAndBoat() {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

  // Papan dermaga memanjang dari pantai selatan ke laguna
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 6.2), woodMat);
  deck.position.set(0, 0.18, 19.6);
  group.add(deck);

  // Tiang pancang dermaga
  [-0.75, 0.75].forEach((px) => {
    [17.4, 19.6, 21.9].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 6), postMat);
      post.position.set(px, -0.18, pz);
      group.add(post);
    });
  });

  // Lentera ujung dermaga
  const dockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), postMat);
  dockPost.position.set(0.75, 0.65, 22.3);
  group.add(dockPost);

  const dockLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
    })
  );
  dockLantern.position.set(0.75, 1.15, 22.3);
  group.add(dockLantern);

  // Perahu kayu mini mengapung di samping dermaga
  const boat = new THREE.Group();
  boat.position.set(2.35, -0.25, 21.4);
  boat.rotation.y = -0.35;

  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.28, 2.05),
    new THREE.MeshLambertMaterial({ color: 0xb45309 })
  );
  boat.add(hull);

  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.08, 0.35),
    new THREE.MeshLambertMaterial({ color: 0xd6bfa2 })
  );
  seat.position.y = 0.14;
  boat.add(seat);

  group.add(boat);

  return { group, boat };
}

/**
 * Landmark: Lampu taman kecil di sepanjang jalan setapak.
 */
function createPathLamp(x, z) {
  const lamp = new THREE.Group();
  lamp.position.set(x, GROUND_Y, z);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 1.05, 6),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  pole.position.y = 0.52;
  lamp.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.65,
    })
  );
  bulb.position.y = 1.1;
  lamp.add(bulb);

  return lamp;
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
      mesh.material.emissiveIntensity = 0.34;
    } else if (mesh.userData.baseEmissive) {
      mesh.material.emissive.copy(mesh.userData.baseEmissive);
      mesh.material.emissiveIntensity = mesh.userData.baseEmissiveIntensity ?? 0;
    }
  }
}

/**
 * 1. Miniatur Rumah Tinggal (Selatan / Pusat) — skala proporsional
 */
function buildMiniRumah(floatingSprites) {
  const cfg = TERRITORIES.rumah;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, GROUND_Y, cfg.islandPos.z);

  const model = new THREE.Group();
  model.scale.setScalar(0.72);
  group.add(model);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.3, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  model.add(pad);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1e9da, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.95, 2.7), wallMat);
  body.position.y = 1.08;
  model.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.72, 1.5, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.72 })
  );
  roof.position.y = 2.76;
  roof.rotation.y = Math.PI / 4;
  model.add(roof);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.2, 0.12), doorMat);
  door.position.set(0, 0.7, 1.38);
  model.add(door);

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  [-0.95, 0.95].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.12), windowMat.clone());
    win.position.set(wx, 1.22, 1.38);
    model.add(win);
  });

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Catatan & MindMapper`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 3.55, 0);
  labelSprite.userData.baseY = 3.55;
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
 * 2. Miniatur Sekolah / Perpustakaan (Timur) — skala proporsional
 */
function buildMiniSekolah(floatingSprites) {
  const cfg = TERRITORIES.sekolah;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, GROUND_Y, cfg.islandPos.z);

  const model = new THREE.Group();
  model.scale.setScalar(0.72);
  group.add(model);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xbfdbfe, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  model.add(pad);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.05, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
  );
  body.position.y = 1.12;
  model.add(body);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  [-0.85, -0.28, 0.28, 0.85].forEach((pz) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.8, 8), pillarMat.clone());
    pillar.position.set(-1.95, 1.0, pz);
    model.add(pillar);
  });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(3.0, 1.45, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.65 })
  );
  roof.position.y = 2.85;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.15, 1, 0.88);
  model.add(roof);

  const bellTower = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.6, 0.6),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 })
  );
  bellTower.position.y = 3.55;
  model.add(bellTower);

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • InsightTest (Tes & Sertifikasi)`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 3.75, 0);
  labelSprite.userData.baseY = 3.75;
  labelSprite.userData.phase = 1.6;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * 3. Miniatur Taman / Sanctuary (Barat) — skala proporsional
 */
function buildMiniTaman(floatingSprites) {
  const cfg = TERRITORIES.taman;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, GROUND_Y, cfg.islandPos.z);

  const model = new THREE.Group();
  model.scale.setScalar(0.74);
  group.add(model);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.3, 3.5, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  model.add(pad);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.7, 0.34, 6),
    new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.8 })
  );
  base.position.set(-0.35, 0.28, -0.2);
  model.add(base);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 });
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.68, 6), postMat.clone());
    post.position.set(-0.35 + Math.cos(angle) * 1.28, 1.24, -0.2 + Math.sin(angle) * 1.28);
    model.add(post);
  }

  const gazeboRoof = new THREE.Mesh(
    new THREE.ConeGeometry(2.05, 1.18, 6),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.7 })
  );
  gazeboRoof.position.set(-0.35, 2.65, -0.2);
  model.add(gazeboRoof);

  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.08, 12),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    })
  );
  pond.position.set(1.4, 0.16, 1.05);
  model.add(pond);

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Kesehatan & Latihan`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 3.45, 0);
  labelSprite.userData.baseY = 3.45;
  labelSprite.userData.phase = 3.1;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * 4. Miniatur Bengkel / Gubuk Ladang (Utara) — skala proporsional
 */
function buildMiniBengkel(floatingSprites) {
  const cfg = TERRITORIES.bengkel;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, GROUND_Y, cfg.islandPos.z);

  const model = new THREE.Group();
  model.scale.setScalar(0.72);
  group.add(model);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  model.add(pad);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(3.1, 1.85, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.8 })
  );
  cabin.position.set(-0.28, 1.02, 0);
  model.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 1.4, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.78 })
  );
  roof.position.set(-0.28, 2.6, 0);
  roof.rotation.y = Math.PI / 4;
  model.add(roof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 1.05, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
  );
  chimney.position.set(0.62, 2.82, -0.42);
  model.add(chimney);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 });
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 });
  [-0.52, 0.36].forEach((bz) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.52), soilMat.clone());
    bed.position.set(1.98, 0.22, bz);
    model.add(bed);

    const crop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 0.34), cropMat.clone());
    crop.position.set(1.98, 0.38, bz);
    model.add(crop);
  });

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Proyek & Finansial`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 3.55, 0);
  labelSprite.userData.baseY = 3.55;
  labelSprite.userData.phase = 4.6;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * 5. Miniatur Pasar Ekosistem (Tenggara) — The Mother Earth Project (Fase v1.5a)
 */
function buildMiniPasar(floatingSprites) {
  const cfg = TERRITORIES.pasar;
  const group = new THREE.Group();
  group.position.set(cfg.islandPos.x, GROUND_Y, cfg.islandPos.z);

  const model = new THREE.Group();
  model.scale.setScalar(0.72);
  group.add(model);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.4, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.85 })
  );
  pad.position.y = 0.07;
  model.add(pad);

  // Pendopo pasar utama dengan atap terakota hangat
  const baseBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 1.55, 2.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 })
  );
  baseBody.position.set(0, 0.88, -0.1);
  model.add(baseBody);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.85, 1.35, 4),
    new THREE.MeshStandardMaterial({ color: cfg.roofHex, roughness: 0.68 })
  );
  roof.position.set(0, 2.38, -0.1);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.15, 1, 0.92);
  model.add(roof);

  // 2 Tenda kios depan warna hijau-oranye (nuansa Mother Earth Market)
  const stallWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  [
    [-1.15, 0x10b981],
    [1.15, 0xf97316],
  ].forEach(([sx, awningHex]) => {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.7), stallWoodMat.clone());
    counter.position.set(sx, 0.42, 1.55);
    model.add(counter);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.12, 0.92),
      new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.55 })
    );
    awning.position.set(sx, 1.18, 1.55);
    awning.rotation.x = 0.18;
    model.add(awning);
  });

  // Lentera pasar hangat di puncak
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
    })
  );
  orb.position.set(0, 3.15, -0.1);
  model.add(orb);

  const labelSprite = createLabelSprite({
    emoji: cfg.emoji,
    title: cfg.name,
    subtitle: `${cfg.direction} • Mother Earth Project`,
    accentHex: cfg.accentHex,
  });
  labelSprite.position.set(0, 3.65, 0);
  labelSprite.userData.baseY = 3.65;
  labelSprite.userData.phase = 5.4;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  return registerBuildingGroup(group, cfg);
}

/**
 * Membangun potongan tepi pulau tetangga di kejauhan (Timur / Barat) yang sedikit
 * memudar ke kabut horizon untuk memberi nuansa kepulauan luas + bisa diklik.
 */
function buildNeighborIsland(
  { id, name, direction, emoji, description, x, z, accentHex, landmarkKind },
  floatingSprites
) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Kontur tanjung/potongan pantai kecil (sisi yang menghadap pulau utama)
  const headlandContour =
    x > 0
      ? [
          [-6.5, -2.2],
          [-2.0, -7.8],
          [6.8, -8.5],
          [8.6, 0.4],
          [6.4, 8.2],
          [-2.4, 7.2],
          [-6.2, 2.4],
        ]
      : [
          [6.5, -2.4],
          [2.4, -7.4],
          [-6.6, -8.2],
          [-8.6, 0.2],
          [-6.4, 8.4],
          [2.0, 7.6],
          [6.2, 2.2],
        ];

  const beach = createExtrudedTerrain(headlandContour, {
    depth: 0.44,
    scaleX: 1.0,
    scaleZ: 1.0,
    color: 0xe2c799,
    y: -0.34,
    curveSegments: 5,
  });
  group.add(beach);

  const meadow = createExtrudedTerrain(headlandContour, {
    depth: 0.34,
    scaleX: 0.84,
    scaleZ: 0.84,
    color: 0x52944b,
    y: 0.02,
    curveSegments: 5,
  });
  group.add(meadow);

  // Siluet pohon & landmark ringan di tepi pulau tetangga
  if (landmarkKind === 'lighthouse') {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    tower.position.set(-1.5, GROUND_Y + 1.6, -0.5);
    group.add(tower);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
      })
    );
    beacon.position.set(-1.5, GROUND_Y + 3.4, -0.5);
    group.add(beacon);

    group.add(createPineTree(1.2, 2.6, 0.95));
    group.add(createRoundTree(1.8, -2.8, 0.9, 0x38a169));
  } else {
    // Dermaga/gerbang arsip di pulau barat
    const archBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.5, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.75 })
    );
    archBody.position.set(1.2, GROUND_Y + 0.75, 0.2);
    group.add(archBody);

    const archRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 1.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 })
    );
    archRoof.position.set(1.2, GROUND_Y + 2.05, 0.2);
    archRoof.rotation.y = Math.PI / 4;
    group.add(archRoof);

    group.add(createRoundTree(-1.5, -2.5, 1.0, 0x2f855a));
    group.add(createPineTree(-1.8, 2.8, 0.92));
  }

  // Papan nama pulau tetangga (CanvasTexture)
  const labelSprite = createLabelSprite({
    emoji,
    title: name,
    subtitle: `${direction} • Klik untuk Jelajah Kepulauan`,
    accentHex,
  });
  labelSprite.position.set(x > 0 ? -1.2 : 1.2, 5.2, 0);
  labelSprite.scale.set(5.1, 1.4, 1);
  labelSprite.userData.baseY = 5.2;
  labelSprite.userData.phase = x > 0 ? 2.2 : 3.9;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  group.userData = {
    neighborIsland: { id, name, direction, emoji, description, accentHex },
    label: `${emoji} ${name} (${direction})`,
    highlightColor: new THREE.Color(accentHex).getHex(),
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

/**
 * Menginisialisasi Scene Peta Pulau 3D organik (berbagi 1 WebGLRenderer dengan scene bangunan).
 * @param {object} options
 * @param {HTMLElement} options.domElement - Kanvas WebGLRenderer
 * @param {(territoryId: string) => void} options.onSelectTerritory
 * @param {(neighborInfo: object) => void} [options.onSelectNeighborIsland]
 * @param {(label: string | null) => void} [options.onHoverChange]
 * @param {() => boolean} options.isActive
 * @param {() => boolean} [options.isBlockedByUI]
 */
export function createIslandScene({
  domElement,
  onSelectTerritory,
  onSelectNeighborIsland = () => {},
  onHoverChange = () => {},
  isActive,
  isBlockedByUI = () => false,
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x93c5fd);
  scene.fog = new THREE.Fog(0xbfdbfe, 46, 118);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    260
  );

  // Pencahayaan ringan (tanpa shadow map berat agar tetap mulus di HP)
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x166534, 0.92);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(22, 34, 24);
  scene.add(sunLight);

  // 1. Lautan luas + perairan laguna dangkal organik
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 320),
    new THREE.MeshLambertMaterial({ color: 0x0284c7 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  scene.add(ocean);

  // Kontur dasar pulau organik dengan teluk selatan, tanjung timur, teluk barat, dan bukit utara
  const organicContour = [
    [0, 17.2],     // Teluk dermaga selatan (agak menjorok masuk alami)
    [6.5, 18.8],   // Tanjung tenggara
    [14.2, 15.6],  // Lahan luas tenggara (slot masa depan)
    [20.4, 9.2],
    [22.6, 0.5],   // Tanjung timur (Sekolah)
    [20.2, -9.2],  // Lahan luas timur laut (slot masa depan)
    [13.4, -15.8],
    [4.6, -19.2],  // Dataran utara (Bengkel)
    [-5.2, -18.8],
    [-14.4, -15.2], // Lahan luas barat laut (slot masa depan)
    [-20.8, -8.4],
    [-22.4, 0.2],  // Teluk barat (Taman Sanctuary)
    [-19.2, 9.6],  // Lahan luas barat daya (slot masa depan)
    [-13.0, 16.2],
    [-6.2, 18.4],
  ];

  // Laguna perairan dangkal di sekitar pantai
  const lagoonShape = createOrganicShape(organicContour, 1.18, 1.18);
  const lagoonGeom = new THREE.ShapeGeometry(lagoonShape, 8);
  lagoonGeom.rotateX(-Math.PI / 2);
  const lagoon = new THREE.Mesh(
    lagoonGeom,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })
  );
  lagoon.position.y = -0.43;
  scene.add(lagoon);

  // Pantai berpasir organik
  const beachMesh = createExtrudedTerrain(organicContour, {
    depth: 0.48,
    scaleX: 1.05,
    scaleZ: 1.05,
    color: 0xebd1a0,
    y: -0.34,
  });
  scene.add(beachMesh);

  // Daratan rumput hijau organik utama (permukaan atas di y ≈ 0.5)
  const grassMesh = createExtrudedTerrain(organicContour, {
    depth: 0.36,
    scaleX: 0.92,
    scaleZ: 0.91,
    color: 0x5ea352,
    y: 0.02,
  });
  scene.add(grassMesh);

  // Sedikit kontur bukit rumput landai di tepian diagonal untuk kedalaman visual
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x4d8f44 });
  [
    [-15.2, -10.8, 3.4, 0.55],
    [15.0, -10.4, 3.1, 0.48],
    [15.4, 11.4, 2.4, 0.4],
    [-14.6, 10.2, 3.0, 0.45],
  ].forEach(([hx, hz, hr, hh]) => {
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.65, hr, hh, 10), hillMat);
    hill.position.set(hx, GROUND_Y + hh * 0.35, hz);
    scene.add(hill);
  });

  // 2. Plaza Tengah & Jalan Penghubung Rapi 4 Penjuru
  const roadMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
  const curbMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

  const centerPlaza = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.12, 16), roadMat);
  centerPlaza.position.set(0, GROUND_Y + 0.04, -0.5);
  scene.add(centerPlaza);

  const centerRing = new THREE.Mesh(
    new THREE.RingGeometry(1.55, 1.85, 20),
    new THREE.MeshBasicMaterial({ color: 0x64748b, side: THREE.DoubleSide })
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.set(0, GROUND_Y + 0.11, -0.5);
  scene.add(centerRing);

  // Tugu kompas pusat
  const compassBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.52, 0.48, 8),
    new THREE.MeshLambertMaterial({ color: 0x64748b })
  );
  compassBase.position.set(0, GROUND_Y + 0.3, -0.5);
  scene.add(compassBase);

  const compassCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.34, 0),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  compassCrystal.position.set(0, GROUND_Y + 0.95, -0.5);
  scene.add(compassCrystal);

  // Jalan Utara–Selatan (Bengkel <-> Pusat <-> Rumah <-> Pantai)
  const pathNS = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 22.8), roadMat);
  pathNS.position.set(0, GROUND_Y + 0.03, -0.6);
  scene.add(pathNS);

  // Jalur pasir menuju dermaga selatan
  const beachPath = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 5.4), curbMat);
  beachPath.position.set(0, GROUND_Y - 0.14, 14.5);
  scene.add(beachPath);

  // Jalan Barat–Timur (Taman <-> Pusat <-> Sekolah)
  const pathEW = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.08, 1.55), roadMat);
  pathEW.position.set(0, GROUND_Y + 0.03, -0.5);
  scene.add(pathEW);

  // Jalan cabang diagonal menuju Pasar Ekosistem (Tenggara)
  const pathPasar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 11.5), roadMat);
  pathPasar.position.set(4.9, GROUND_Y + 0.025, 4.1);
  pathPasar.rotation.y = -0.82;
  scene.add(pathPasar);

  // Lampu jalan hangat di sepanjang persimpangan utama
  [
    [-1.4, 4.4],
    [1.4, 4.4],
    [-1.4, -5.8],
    [1.4, -5.8],
    [6.2, -1.8],
    [6.2, 0.8],
    [-6.2, -1.8],
    [-6.2, 0.8],
  ].forEach(([lx, lz]) => scene.add(createPathLamp(lx, lz)));

  // 3. Landmark Lingkungan Ringan
  // a) Dermaga selatan & perahu mini
  const { group: harborGroup, boat } = createHarborDockAndBoat();
  scene.add(harborGroup);

  // b) Parkiran & mobil pikap mini di dekat Bengkel (Utara)
  scene.add(createMiniParkingAndCar(-4.3, -11.4));

  // c) Rumpun pepohonan low-poly di area Taman / Sanctuary (Barat)
  const tamanTrees = [
    [-16.8, -3.6, 1.05, 'round'],
    [-17.4, 1.6, 0.95, 'pine'],
    [-15.6, 3.8, 0.9, 'round'],
    [-11.8, -4.4, 0.85, 'pine'],
    [-11.4, 3.5, 0.82, 'round'],
    [-17.8, -0.8, 1.1, 'pine'],
  ];
  tamanTrees.forEach(([tx, tz, ts, kind]) => {
    scene.add(kind === 'pine' ? createPineTree(tx, tz, ts) : createRoundTree(tx, tz, ts));
  });

  // d) Pepohonan tepian pulau (menjaga tengah kuadran diagonal tetap lega untuk gelombang 2)
  const edgeTrees = [
    [-9.2, 13.8, 0.95, 'round'],
    [9.4, 13.6, 0.92, 'round'],
    [17.2, 5.2, 0.95, 'pine'],
    [17.0, -5.6, 1.0, 'round'],
    [7.2, -15.6, 0.9, 'pine'],
    [-7.8, -15.4, 0.96, 'pine'],
    [-16.2, -9.2, 0.88, 'pine'],
    [15.6, -9.0, 0.85, 'pine'],
  ];
  edgeTrees.forEach(([tx, tz, ts, kind]) => {
    scene.add(
      kind === 'pine' ? createPineTree(tx, tz, ts) : createRoundTree(tx, tz, ts, 0x38a169)
    );
  });

  // e) Batu-batu pantai organik
  [
    [-18.8, 6.4, 0.65],
    [18.6, 6.8, 0.6],
    [-17.6, -7.8, 0.58],
    [17.8, -7.4, 0.62],
    [-8.6, 16.5, 0.55],
    [8.8, 16.2, 0.52],
  ].forEach(([rx, rz, rr]) => scene.add(createRock(rx, rz, rr, 0.14)));

  // 4. Bangun 4 Teritori Tetap (Fixed Territory) dengan skala proporsional
  const floatingSprites = [];

  // Papan nama resmi Pulau Bali (Pulau Aktif #1) melayang di atas tugu kompas pusat
  const islandBannerSprite = createLabelSprite({
    emoji: ACTIVE_ISLAND_META.emoji,
    title: ACTIVE_ISLAND_META.name,
    subtitle: `${ACTIVE_ISLAND_META.badge} • 5 Teritori Ekosistem`,
    accentHex: '#2dd4bf',
  });
  islandBannerSprite.position.set(0, GROUND_Y + 2.65, -0.5);
  islandBannerSprite.scale.set(4.55, 1.25, 1);
  islandBannerSprite.userData.baseY = GROUND_Y + 2.65;
  islandBannerSprite.userData.phase = 0.8;
  scene.add(islandBannerSprite);
  floatingSprites.push(islandBannerSprite);

  const { group: rumahGroup, wallMat: rumahWallMat, labelSprite: rumahLabelSprite } =
    buildMiniRumah(floatingSprites);
  const sekolahGroup = buildMiniSekolah(floatingSprites);
  const pasarGroup = buildMiniPasar(floatingSprites);
  const tamanGroup = buildMiniTaman(floatingSprites);
  const bengkelGroup = buildMiniBengkel(floatingSprites);

  const buildingGroups = [rumahGroup, sekolahGroup, pasarGroup, tamanGroup, bengkelGroup];
  buildingGroups.forEach((g) => scene.add(g));

  // 4b. 2 Pulau Tetangga Terpotong di sisi Timur & Barat (memudar lembut ke kabut horizon)
  const pulauTimur = buildNeighborIsland(
    {
      id: 'pulau-timur',
      name: 'Pulau Nusantara II',
      direction: 'Timur',
      emoji: '🏝️',
      description:
        'Gerbang pelayaran menuju gugusan pulau memori sisi timur dan daftar rumah publik komunitas.',
      x: 35.5,
      z: -3.5,
      accentHex: '#38bdf8',
      landmarkKind: 'lighthouse',
    },
    floatingSprites
  );
  const pulauBarat = buildNeighborIsland(
    {
      id: 'pulau-barat',
      name: 'Pulau Arsip Komunitas',
      direction: 'Barat',
      emoji: '🗺️',
      description:
        'Pelabuhan arsip bersama di cakrawala barat — siap terhubung ke peta pulau komunitas masa depan.',
      x: -35.5,
      z: 2.5,
      accentHex: '#a78bfa',
      landmarkKind: 'archive',
    },
    floatingSprites
  );

  const neighborGroups = [pulauTimur, pulauBarat];
  neighborGroups.forEach((g) => scene.add(g));

  const clickableTargets = [...buildingGroups, ...neighborGroups];

  // 5. Kontrol Orbit Kamera Pulau + Zoom Halus (Mouse Wheel, Pinch-to-Zoom HP, & Tombol +/-)
  const orbitTarget = new THREE.Vector3(0, 0.6, 0);
  const getDefaultRadius = () => (window.innerWidth < 640 ? 42 : 34);

  let azimuth = 0;
  let polar = 0.82;
  let radius = getDefaultRadius();

  let targetAzimuth = azimuth;
  let targetPolar = polar;
  let targetRadius = radius;

  function applyCameraTransform() {
    const sinP = Math.sin(polar);
    camera.position.set(
      orbitTarget.x + radius * sinP * Math.sin(azimuth),
      orbitTarget.y + radius * Math.cos(polar),
      orbitTarget.z + radius * sinP * Math.cos(azimuth)
    );
    camera.lookAt(orbitTarget);
  }

  function resetOrbit() {
    targetAzimuth = 0;
    targetPolar = 0.82;
    targetRadius = getDefaultRadius();
  }

  function zoomIn() {
    targetRadius = THREE.MathUtils.clamp(targetRadius - ZOOM_STEP, MIN_ZOOM_RADIUS, MAX_ZOOM_RADIUS);
  }

  function zoomOut() {
    targetRadius = THREE.MathUtils.clamp(targetRadius + ZOOM_STEP, MIN_ZOOM_RADIUS, MAX_ZOOM_RADIUS);
  }

  applyCameraTransform();

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  // Pelacakan multi-pointer untuk mendukung 1-jari orbit & 2-jari pinch-to-zoom di HP
  const activePointers = new Map();
  let primaryPointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let prevPinchDist = null;
  let isDragging = false;
  let hadMultiTouch = false;
  let hoveredBuilding = null;

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function findBuildingGroup(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData?.territoryId || cur.userData?.neighborIsland) return cur;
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

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      primaryPointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      isDragging = false;
      hadMultiTouch = false;
      prevPinchDist = null;

      if (e.pointerType === 'mouse') {
        domElement.style.cursor = 'grabbing';
      }
    } else if (activePointers.size === 2) {
      hadMultiTouch = true;
      isDragging = true;
      prevPinchDist = getPinchDistance();
    }
  }

  function onPointerMove(e) {
    if (!isActive() || isBlockedByUI()) return;

    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Mode 2 jari: Pinch-to-Zoom halus di HP/Tablet
      if (activePointers.size === 2) {
        const dist = getPinchDistance();
        if (dist !== null && prevPinchDist !== null) {
          const deltaDist = dist - prevPinchDist;
          targetRadius = THREE.MathUtils.clamp(
            targetRadius - deltaDist * 0.085,
            MIN_ZOOM_RADIUS,
            MAX_ZOOM_RADIUS
          );
        }
        prevPinchDist = dist;
        return;
      }

      // Mode 1 jari / mouse drag: Orbit memutar pulau
      if (primaryPointerId === e.pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        if (Math.hypot(e.clientX - startX, e.clientY - startY) > CLICK_DRAG_THRESHOLD_PX) {
          isDragging = true;
        }

        const sens = e.pointerType === 'touch' ? 0.006 : 0.0048;
        targetAzimuth -= dx * sens;
        targetPolar = THREE.MathUtils.clamp(targetPolar - dy * sens, 0.34, 1.24);
      }
      return;
    }

    if (e.pointerType !== 'mouse') return;

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableTargets, true);
    const hitGroup = hits[0] ? findBuildingGroup(hits[0].object) : null;

    if (hitGroup !== hoveredBuilding) {
      if (hoveredBuilding) {
        setBuildingHighlight(hoveredBuilding, false);
        hoveredBuilding.scale.set(1, 1, 1);
      }
      hoveredBuilding = hitGroup;
      if (hoveredBuilding) {
        setBuildingHighlight(hoveredBuilding, true);
        if (hoveredBuilding.userData?.territoryId) {
          hoveredBuilding.scale.set(1.08, 1.08, 1.08);
        }
        domElement.style.cursor = 'pointer';
        onHoverChange(hoveredBuilding.userData.label || null);
      } else {
        domElement.style.cursor = 'grab';
        onHoverChange(null);
      }
    }
  }

  function onPointerUp(e) {
    const wasPrimary = primaryPointerId === e.pointerId;
    activePointers.delete(e.pointerId);

    // Jika masih ada 1 jari tersisa setelah pinch selesai, sinkronkan ulang posisi drag
    if (activePointers.size === 1) {
      const [remainingId, pos] = activePointers.entries().next().value;
      primaryPointerId = remainingId;
      lastX = pos.x;
      lastY = pos.y;
      prevPinchDist = null;
      return;
    }

    if (activePointers.size === 0) {
      prevPinchDist = null;
    }

    if (!wasPrimary) return;

    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    const isPureTap = !isDragging && !hadMultiTouch && dist <= CLICK_DRAG_THRESHOLD_PX;

    primaryPointerId = null;
    if (isActive() && e.pointerType === 'mouse') {
      domElement.style.cursor = hoveredBuilding ? 'pointer' : 'grab';
    }

    if (!isActive() || !isPureTap || isBlockedByUI()) return;

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(clickableTargets, true);
    const hitGroup = hits[0] ? findBuildingGroup(hits[0].object) : null;

    if (hitGroup?.userData?.territoryId) {
      clearHover();
      onSelectTerritory(hitGroup.userData.territoryId);
    } else if (hitGroup?.userData?.neighborIsland) {
      clearHover();
      onSelectNeighborIsland(hitGroup.userData.neighborIsland);
    }
  }

  function onPointerCancel(e) {
    activePointers.delete(e.pointerId);
    if (primaryPointerId === e.pointerId) {
      primaryPointerId = null;
      isDragging = false;
    }
    if (activePointers.size < 2) {
      prevPinchDist = null;
    }
  }

  function onWheel(e) {
    if (!isActive() || isBlockedByUI()) return;
    e.preventDefault();
    targetRadius = THREE.MathUtils.clamp(
      targetRadius + e.deltaY * 0.018,
      MIN_ZOOM_RADIUS,
      MAX_ZOOM_RADIUS
    );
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

  // Suasana daratan standar Peta Pulau (selalu terisolasi dari tema khusus rumah)
  const STANDARD_ATMOSPHERE = Object.freeze({
    backgroundHex: 0x93c5fd,
    fogHex: 0xbfdbfe,
    fogNear: 46,
    fogFar: 118,
    hemiSkyHex: 0xe0f2fe,
    hemiGroundHex: 0x166534,
    hemiIntensity: 0.92,
    ambientHex: 0xffffff,
    ambientIntensity: 0.45,
    sunHex: 0xfffbeb,
    sunIntensity: 1.15,
  });

  /**
   * Mereset atmosfer visual Peta Pulau (langit, kabut/fog, & pencahayaan)
   * ke suasana daratan standar agar tidak pernah terpengaruh tema khusus rumah
   * seperti `bawah-air`, `gua-basement`, `perahu-laut`, atau `balon-angkasa`.
   */
  function resetIslandAtmosphere() {
    scene.background.setHex(STANDARD_ATMOSPHERE.backgroundHex);
    scene.fog.color.setHex(STANDARD_ATMOSPHERE.fogHex);
    scene.fog.near = STANDARD_ATMOSPHERE.fogNear;
    scene.fog.far = STANDARD_ATMOSPHERE.fogFar;

    hemiLight.color.setHex(STANDARD_ATMOSPHERE.hemiSkyHex);
    hemiLight.groundColor.setHex(STANDARD_ATMOSPHERE.hemiGroundHex);
    hemiLight.intensity = STANDARD_ATMOSPHERE.hemiIntensity;

    ambientLight.color.setHex(STANDARD_ATMOSPHERE.ambientHex);
    ambientLight.intensity = STANDARD_ATMOSPHERE.ambientIntensity;

    sunLight.color.setHex(STANDARD_ATMOSPHERE.sunHex);
    sunLight.intensity = STANDARD_ATMOSPHERE.sunIntensity;
  }

  /**
   * Menyinkronkan identitas miniatur Rumah Tinggal pada Peta Pulau dengan rumah aktif,
   * sambil selalu mempertahankan suasana daratan standar Peta Pulau.
   */
  function applyIslandTheme({ nama, warnaTembok, emblemEmoji }) {
    resetIslandAtmosphere();

    if (warnaTembok) {
      rumahWallMat.color.set(warnaTembok);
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

  function update(elapsedTime, delta = 0.016) {
    const dt = Math.min(delta, 0.1);
    const smoothAlpha = 1 - Math.exp(-10 * dt);

    // Lerp halus untuk rotasi orbit & zoom (scroll, pinch, maupun tombol + / -)
    azimuth += (targetAzimuth - azimuth) * smoothAlpha;
    polar += (targetPolar - polar) * smoothAlpha;
    radius += (targetRadius - radius) * smoothAlpha;
    applyCameraTransform();

    // Animasi halus tugu kompas, perahu dermaga, & label melayang
    compassCrystal.rotation.y = elapsedTime * 0.9;
    compassCrystal.position.y = GROUND_Y + 0.95 + Math.sin(elapsedTime * 2.1) * 0.09;

    boat.position.y = -0.25 + Math.sin(elapsedTime * 1.8) * 0.05;
    boat.rotation.z = Math.sin(elapsedTime * 1.4) * 0.04;

    for (const sprite of floatingSprites) {
      sprite.position.y =
        sprite.userData.baseY + Math.sin(elapsedTime * 2.0 + sprite.userData.phase) * 0.1;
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
    islandMeta: ACTIVE_ISLAND_META,
    territories: TERRITORY_LIST,
    applyIslandTheme,
    resetIslandAtmosphere,
    resetOrbit,
    zoomIn,
    zoomOut,
    clearHover,
    update,
    dispose,
  };
}
