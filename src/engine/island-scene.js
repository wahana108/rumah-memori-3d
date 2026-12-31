/**
 * Mesin Scene Peta Pulau 3D Dinamis Lintas Pulau (Fase v1.6a).
 *
 * Fitur utama:
 * - Mendukung 4 Pulau Aktif Nusantara (`bali`, `jawa`, `kalimantan`, `sulawesi`)
 *   melalui registrasi modular `src/config/islands.js` (`?pulau=<id>`).
 * - Setiap pulau memiliki palet daratan, langit, kabut, orientasi kontur, dan
 *   dekorasi lingkungan ringan yang khas (100% geometri prosedural Three.js,
 *   tanpa `.glb` dan tanpa shadow map berat agar mulus di HP & PC).
 * - Merender tepat 4 landmark 3D interaktif per pulau pada 4 kuadran merata.
 * - Isolasi penuh atmosfer (langit, fog, pencahayaan, & kamera) saat berpindah
 *   antar-pulau, antara Pulau ↔ Rumah, maupun antara Pulau ↔ Spot Persinggahan.
 * - Membersihkan geometri, material, dan CanvasTexture saat berganti pulau agar
 *   bebas kebocoran memori WebGL.
 */

import * as THREE from 'three';
import { drawFittedSignText } from './sign-text.js';
import { drawAssociationBadge, getIslandSymbol, getSpotSymbol } from '../config/island-symbols.js';
import { createStaticStarField } from './time-cycle.js';
import { createIslandAmbient } from './ambient/island-ambient.js';
import { createIslandOutdoorFill } from './ambient/island-fill.js';
import {
  DEFAULT_ISLAND_ID,
  MAX_LANDMARKS_PER_ISLAND,
  getActiveIslandConfig,
  getNeighborIslands,
} from '../config/islands.js';

const CLICK_DRAG_THRESHOLD_PX = 8;
const MIN_ZOOM_RADIUS = 14;
const MAX_ZOOM_RADIUS = 58;
const ZOOM_STEP = 5.5;
const GROUND_Y = 0.5;

export const ACTIVE_ISLAND_META = Object.freeze({
  id: 'bali',
  name: 'Pulau Bali',
  badge: 'Pulau Aktif #1',
  fullLabel: 'Pulau Bali (Fondasi & Keseharian)',
  emoji: '🏝️',
});

// Kontur dasar pulau organik yang dirotasi & diskalakan ringan per pulau
const BASE_ORGANIC_CONTOUR = Object.freeze([
  [0, 17.2],
  [6.5, 18.8],
  [14.2, 15.6],
  [20.4, 9.2],
  [22.6, 0.5],
  [20.2, -9.2],
  [13.4, -15.8],
  [4.6, -19.2],
  [-5.2, -18.8],
  [-14.4, -15.2],
  [-20.8, -8.4],
  [-22.4, 0.2],
  [-19.2, 9.6],
  [-13.0, 16.2],
  [-6.2, 18.4],
]);

// Kontur pulau kecil organik untuk format gugusan 4 pulau terpisah air laut (Kepulauan Nusa Tenggara v2.1)
const SMALL_ISLET_CONTOUR = Object.freeze([
  [0, 5.8],
  [3.6, 5.2],
  [5.9, 2.2],
  [6.1, -1.8],
  [4.1, -5.1],
  [0.2, -5.9],
  [-3.9, -4.9],
  [-5.9, -1.6],
  [-5.6, 2.5],
  [-3.2, 5.3],
]);

function createOrganicShape(pointsXZ, scaleX = 1, scaleZ = 1, rotRad = 0) {
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const vecs = pointsXZ.map(([rawX, rawZ]) => {
    const sx = rawX * scaleX;
    const sz = rawZ * scaleZ;
    const rx = sx * cosR - sz * sinR;
    const rz = sx * sinR + sz * cosR;
    return new THREE.Vector2(rx, -rz);
  });
  const shape = new THREE.Shape();
  shape.moveTo(vecs[0].x, vecs[0].y);
  shape.splineThru([...vecs.slice(1), vecs[0]]);
  return shape;
}

function createExtrudedTerrain(
  pointsXZ,
  { depth, scaleX = 1, scaleZ = 1, rotRad = 0, color, y, curveSegments = 7 }
) {
  const shape = createOrganicShape(pointsXZ, scaleX, scaleZ, rotRad);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.35,
    bevelSegments: 2,
    curveSegments,
  });
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, new THREE.MeshLambertMaterial({ color }));
  mesh.position.y = y;
  return mesh;
}

function createIslandLabelTexture({
  emoji,
  title,
  subtitle,
  accentHex = '#10b981',
  symbol = null,
  badgeShape = '',
}) {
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

  if (symbol) {
    drawAssociationBadge(ctx, {
      cx: 88,
      cy: canvas.height / 2,
      radius: 46,
      symbol,
      fallbackIcon: emoji || '🏡',
      accentHex: symbol.accentHex || accentHex,
      shape: badgeShape,
    });
  } else {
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
  }

  const textX = 152;
  const safeMaxW = canvas.width - textX - Math.floor(canvas.width * 0.08);
  drawFittedSignText(ctx, title, {
    x: textX,
    y: 66,
    maxWidth: safeMaxW,
    maxHeight: 68,
    baseFontSize: 33,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    align: 'left',
    color: '#f8fafc',
    lineHeightRatio: 1.12,
  });

  drawFittedSignText(ctx, subtitle, {
    x: textX,
    y: 124,
    maxWidth: safeMaxW,
    maxHeight: 38,
    baseFontSize: 21,
    minFontSize: 14,
    maxLines: 1,
    fontWeight: '600',
    align: 'left',
    color: '#cbd5e1',
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCompassRoseTexture(accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const cx = 128;
  const cy = 128;
  ctx.clearRect(0, 0, 256, 256);

  // Lingkaran dasar kompas
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Jarum 4 arah mata angin (Utara = -Z di atas kanvas, Timur = +X di kanan)
  const drawPointer = (dx, dy, fill) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 82, cy + dy * 82);
    ctx.lineTo(cx - dy * 15, cy + dx * 15);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dy * 15, cy - dx * 15);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  drawPointer(0, -1, '#f43f5e'); // Utara (-Z) merah tegas
  drawPointer(0, 1, '#94a3b8'); // Selatan (+Z)
  drawPointer(1, 0, '#e2e8f0'); // Timur (+X)
  drawPointer(-1, 0, '#cbd5e1'); // Barat (-X)

  // Label U / T / S / B
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fda4af';
  ctx.fillText('U', cx, 26);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('T', 230, cy);
  ctx.fillText('S', cx, 230);
  ctx.fillText('B', 26, cy);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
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
  sprite.scale.set(4.3, 1.18, 1);
  return sprite;
}

/**
 * Tekstur kabut cahaya / nebula kosmos sangat tipis dengan gradasi radial alpha lembut
 * (0 tepi tegas, 0 garis lurus) untuk perairan di antara 4 pulau Kepulauan Nusa Tenggara (v2.2).
 */
function createSoftCosmosMistTexture({
  innerRgba = 'rgba(192, 132, 252, 0.28)',
  midRgba = 'rgba(56, 189, 248, 0.14)',
  outerRgba = 'rgba(99, 102, 241, 0.04)',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 256, 256);

  // Lapisan gradasi radial utama yang meluruh halus ke transparan penuh sebelum tepi kanvas
  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 122);
  grad.addColorStop(0.0, innerRgba);
  grad.addColorStop(0.38, midRgba);
  grad.addColorStop(0.7, outerRgba);
  grad.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Sentuhan kabut organik tipis tidak simetris agar tampak menyebar alami seperti nebula
  const puffOffsets = [
    [98, 114, 62, midRgba],
    [156, 138, 66, outerRgba],
    [122, 152, 54, midRgba],
  ];
  for (const [px, py, pr, col] of puffOffsets) {
    const pGrad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    pGrad.addColorStop(0.0, col);
    pGrad.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function disposeObjectTree(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (mat.map) mat.map.dispose();
        mat.dispose();
      }
    }
  });
}

function createPineTree(x, z, scale = 1, primaryHex = 0x2f855a, secondaryHex = 0x38a169) {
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
    new THREE.MeshLambertMaterial({ color: primaryHex })
  );
  lower.position.y = 1.1 * scale;
  tree.add(lower);

  const upper = new THREE.Mesh(
    new THREE.ConeGeometry(0.48 * scale, 0.95 * scale, 7),
    new THREE.MeshLambertMaterial({ color: secondaryHex })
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

function createPathLamp(x, z, glowHex = 0xfbbf24) {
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
      emissive: glowHex,
      emissiveIntensity: 0.7,
    })
  );
  bulb.position.y = 1.1;
  lamp.add(bulb);

  return lamp;
}

function createHarborDockAndBoat() {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x78350f });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 6.2), woodMat);
  deck.position.set(0, 0.18, 19.6);
  group.add(deck);

  [-0.75, 0.75].forEach((px) => {
    [17.4, 19.6, 21.9].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.0, 6), postMat);
      post.position.set(px, -0.18, pz);
      group.add(post);
    });
  });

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

function registerLandmarkGroup(group, landmark) {
  group.userData = {
    landmark,
    landmarkId: landmark.id,
    label: `${landmark.emoji} ${landmark.name}`,
    accentHex: landmark.accentHex,
    highlightColor: new THREE.Color(landmark.accentHex || '#10b981').getHex(),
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
 * Membangun miniatur 3D low-poly yang berbeda secara visual untuk setiap jenis landmark pulau.
 */
function buildLandmarkModel(landmark, houseIdentity) {
  const model = new THREE.Group();
  model.scale.setScalar(0.82);

  const accentColor = new THREE.Color(landmark.accentHex || '#10b981').getHex();
  const roofColor = new THREE.Color(landmark.roofHex || '#b45309').getHex();

  // Alas lingkaran penanda landmark
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.45, 0.16, 14),
    new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.85, opacity: 0.9 })
  );
  pad.position.y = 0.08;
  model.add(pad);

  let rumahWallMat = null;

  switch (landmark.modelKind) {
    case 'rumah': {
      rumahWallMat = new THREE.MeshStandardMaterial({
        color: houseIdentity?.warnaTembok || '#f1e9da',
        roughness: 0.7,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.95, 2.7), rumahWallMat);
      body.position.y = 1.1;
      model.add(body);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.75, 1.5, 4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 })
      );
      roof.position.y = 2.78;
      roof.rotation.y = Math.PI / 4;
      model.add(roof);

      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 1.2, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 })
      );
      door.position.set(0, 0.72, 1.38);
      model.add(door);

      [-0.95, 0.95].forEach((wx) => {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.52, 0.14),
          new THREE.MeshStandardMaterial({
            color: 0x93c5fd,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.25,
          })
        );
        win.position.set(wx, 1.24, 1.38);
        model.add(win);
      });
      break;
    }

    case 'sekolah': {
      // Bangunan Sekolah: gedung memanjang berteras pilar, atap pelana klasik, & tiang bendera
      const terrace = new THREE.Mesh(
        new THREE.BoxGeometry(4.35, 0.24, 3.15),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 })
      );
      terrace.position.set(0, 0.28, 0.15);
      model.add(terrace);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 1.82, 2.15),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 })
      );
      body.position.set(0, 1.3, -0.25);
      model.add(body);

      // Pintu utama & jendela ruang kelas di fasad memanjang
      const mainDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.22, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 })
      );
      mainDoor.position.set(0, 1.0, 0.85);
      model.add(mainDoor);

      [-1.4, -0.78, 0.78, 1.4].forEach((wx) => {
        const win = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.56, 0.12),
          new THREE.MeshStandardMaterial({
            color: 0x93c5fd,
            emissive: 0x3b82f6,
            emissiveIntensity: 0.24,
          })
        );
        win.position.set(wx, 1.38, 0.85);
        model.add(win);
      });

      // Deretan pilar teras depan
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
      [-1.85, -0.95, 0, 0.95, 1.85].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.78, 8), pillarMat);
        pillar.position.set(px, 1.28, 1.48);
        model.add(pillar);
      });

      // Balok teras depan
      const verandaBeam = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.18, 0.24),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
      );
      verandaBeam.position.set(0, 2.16, 1.48);
      model.add(verandaBeam);

      // Atap pelana klasik (2 sisi miring + bubungan + dinding segitiga ujung)
      const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 });
      const slopeL = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.16, 2.05), roofMat);
      slopeL.position.set(0, 2.68, -0.72);
      slopeL.rotation.x = -0.48;
      model.add(slopeL);

      const slopeR = new THREE.Mesh(new THREE.BoxGeometry(4.55, 0.16, 2.15), roofMat);
      slopeR.position.set(0, 2.66, 0.84);
      slopeR.rotation.x = 0.48;
      model.add(slopeR);

      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, 0.18, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 })
      );
      ridge.position.set(0, 3.16, 0.05);
      model.add(ridge);

      // Dinding segitiga ujung kiri & kanan atap pelana
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-1.55, 0);
      gableShape.lineTo(1.55, 0);
      gableShape.lineTo(0, 0.94);
      gableShape.closePath();
      const gableGeom = new THREE.ExtrudeGeometry(gableShape, { depth: 0.12, bevelEnabled: false });
      gableGeom.rotateY(Math.PI / 2);
      [-2.04, 1.94].forEach((gx) => {
        const gable = new THREE.Mesh(
          gableGeom,
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 })
        );
        gable.position.set(gx, 2.2, 0.05);
        model.add(gable);
      });

      // Tiang bendera Merah Putih di halaman depan sekolah
      const flagPlinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.36, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 })
      );
      flagPlinth.position.set(2.05, 0.28, 2.18);
      model.add(flagPlinth);

      const flagPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 3.35, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4, roughness: 0.35 })
      );
      flagPole.position.set(2.05, 1.96, 2.18);
      model.add(flagPole);

      const flagTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 })
      );
      flagTop.position.set(2.05, 3.66, 2.18);
      model.add(flagTop);

      const flagRed = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.24, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
      );
      flagRed.position.set(2.44, 3.4, 2.18);
      model.add(flagRed);

      const flagWhite = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.24, 0.04),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
      );
      flagWhite.position.set(2.44, 3.16, 2.18);
      model.add(flagWhite);
      break;
    }

    case 'balai': {
      // Balai Latihan & Meditasi: Pendopo / paviliun terbuka beratap limasan bertingkat & lantai kayu hangat
      const stoneStep = new THREE.Mesh(
        new THREE.BoxGeometry(3.95, 0.22, 3.95),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
      );
      stoneStep.position.set(0, 0.26, 0);
      model.add(stoneStep);

      const woodFloor = new THREE.Mesh(
        new THREE.BoxGeometry(3.55, 0.24, 3.55),
        new THREE.MeshStandardMaterial({ color: 0xc2854c, roughness: 0.75 })
      );
      woodFloor.position.set(0, 0.48, 0);
      model.add(woodFloor);

      // Tikar meditasi & meja kecil di tengah pendopo terbuka
      const matMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.05, 1.5),
        new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.85 })
      );
      matMesh.position.set(0, 0.62, 0);
      model.add(matMesh);

      const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.72 });
      // 4 tiang sudut luar + 4 tiang soko guru dalam
      [
        [-1.52, -1.52],
        [1.52, -1.52],
        [-1.52, 1.52],
        [1.52, 1.52],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.55, 8), woodPostMat);
        post.position.set(px, 1.36, pz);
        model.add(post);
      });

      [
        [-0.72, -0.72],
        [0.72, -0.72],
        [-0.72, 0.72],
        [0.72, 0.72],
      ].forEach(([px, pz]) => {
        const innerPost = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.11, 2.1, 8),
          woodPostMat
        );
        innerPost.position.set(px, 1.62, pz);
        model.add(innerPost);
      });

      // Atap limasan bertingkat (tingkat bawah lebar + tingkat atas joglo + mustaka)
      const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.68 });
      const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.15, 0.92, 4), roofMat);
      lowerRoof.position.set(0, 2.52, 0);
      lowerRoof.rotation.y = Math.PI / 4;
      model.add(lowerRoof);

      const neckTrim = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.22, 1.78),
        new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.65 })
      );
      neckTrim.position.set(0, 2.86, 0);
      model.add(neckTrim);

      const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(1.68, 1.12, 4), roofMat);
      upperRoof.position.set(0, 3.46, 0);
      upperRoof.rotation.y = Math.PI / 4;
      model.add(upperRoof);

      const finial = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.35,
        })
      );
      finial.position.set(0, 4.12, 0);
      model.add(finial);
      break;
    }

    case 'pasar': {
      // Pasar Ekosistem: bangunan kios terbuka dengan kanopi tenda bergaris cerah & lapak pajangan
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.22, 3.25),
        new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.82 })
      );
      deck.position.set(0, 0.26, 0.15);
      model.add(deck);

      // Dinding belakang kios terbuka
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 1.75, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 })
      );
      backWall.position.set(0, 1.24, -1.05);
      model.add(backWall);

      // Tiang penyangga kios terbuka
      const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
      [
        [-1.72, -0.9],
        [1.72, -0.9],
        [-1.72, 0.85],
        [0, 0.85],
        [1.72, 0.85],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.85, 6), postMat);
        post.position.set(px, 1.28, pz);
        model.add(post);
      });

      // Kanopi tenda bergaris warna hangat cerah (7 jalur bergantian oranye & krem)
      const stripeCount = 7;
      const totalWidth = 4.06;
      const stripeW = totalWidth / stripeCount;
      for (let i = 0; i < stripeCount; i += 1) {
        const isWarm = i % 2 === 0;
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(stripeW - 0.01, 0.14, 2.55),
          new THREE.MeshStandardMaterial({
            color: isWarm ? 0xf97316 : 0xfef3c7,
            roughness: 0.55,
          })
        );
        stripe.position.set(-totalWidth / 2 + stripeW * (i + 0.5), 2.34, 0.08);
        stripe.rotation.x = 0.2;
        model.add(stripe);
      }

      // Rumbai depan kanopi bergaris
      for (let i = 0; i < stripeCount; i += 1) {
        const isWarm = i % 2 === 0;
        const valance = new THREE.Mesh(
          new THREE.BoxGeometry(stripeW - 0.01, 0.24, 0.08),
          new THREE.MeshStandardMaterial({
            color: isWarm ? 0xea580c : 0xfde68a,
            roughness: 0.55,
          })
        );
        valance.position.set(-totalWidth / 2 + stripeW * (i + 0.5), 1.98, 1.32);
        model.add(valance);
      }

      // 3 Lapak pajangan buah / kerajinan di depan kios
      const crateColors = [0x10b981, 0xfbbf24, 0xef4444];
      [-1.25, 0, 1.25].forEach((sx, idx) => {
        const table = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.56, 0.76),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 })
        );
        table.position.set(sx, 0.62, 1.15);
        model.add(table);

        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.28, 0.5),
          new THREE.MeshStandardMaterial({ color: crateColors[idx], roughness: 0.62 })
        );
        crate.position.set(sx, 1.02, 1.15);
        model.add(crate);
      });
      break;
    }

    case 'perahu': {
      // Miniatur Kapal Layar / Rumah Perahu Laut di atas kolam laguna
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.7, 0.12, 14),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.28,
        })
      );
      water.position.y = 0.2;
      model.add(water);

      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(2.9, 0.75, 1.45),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 })
      );
      hull.position.y = 0.64;
      model.add(hull);

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.0, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
      );
      cabin.position.set(-0.25, 1.42, 0);
      model.add(cabin);

      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 2.6, 6),
        new THREE.MeshStandardMaterial({ color: 0x78350f })
      );
      mast.position.set(0.7, 2.1, 0);
      model.add(mast);

      const sail = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 1.8, 3),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 })
      );
      sail.position.set(0.95, 2.2, 0);
      sail.rotation.z = -0.18;
      model.add(sail);
      break;
    }

    case 'bawah-air': {
      // Kubah kaca tabung bawah air bercahaya teal
      const baseRing = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.45, 0.45, 12),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
      );
      baseRing.position.y = 0.4;
      model.add(baseRing);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.85, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x0d9488,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          transparent: true,
          opacity: 0.85,
        })
      );
      dome.position.y = 0.62;
      model.add(dome);

      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.35, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0x2dd4bf,
          emissiveIntensity: 0.6,
        })
      );
      core.position.y = 1.25;
      model.add(core);
      break;
    }

    case 'dermaga': {
      // Mercusuar & dermaga kayu Spot Dermaga
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.28, 1.7),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
      );
      pier.position.set(0.25, 0.42, 0.35);
      model.add(pier);

      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.78, 2.8, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
      );
      tower.position.set(-0.65, 1.65, -0.25);
      model.add(tower);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.68, 0.65, 10),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 })
      );
      stripe.position.set(-0.65, 1.75, -0.25);
      model.add(stripe);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
        })
      );
      beacon.position.set(-0.65, 3.25, -0.25);
      model.add(beacon);
      break;
    }

    case 'kapal-selam': {
      // Miniatur Kapal Selam kuning-teal di dek observasi
      const hull = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.72, 1.8, 6, 10),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
      );
      hull.rotation.z = Math.PI / 2;
      hull.position.set(0, 1.15, 0);
      model.add(hull);

      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.44, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 })
      );
      tower.position.set(0.1, 1.92, 0);
      model.add(tower);

      const porthole = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.55,
        })
      );
      porthole.position.set(1.22, 1.15, 0);
      model.add(porthole);
      break;
    }

    case 'balon': {
      // Balon Udara Angkasa melayang di atas keranjang
      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.72, 0.95),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
      );
      basket.position.y = 0.72;
      model.add(basket);

      const envelope = new THREE.Mesh(
        new THREE.SphereGeometry(1.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 })
      );
      envelope.scale.set(1, 1.15, 1);
      envelope.position.y = 2.75;
      model.add(envelope);

      const band = new THREE.Mesh(
        new THREE.TorusGeometry(1.38, 0.16, 6, 14),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45 })
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 2.75;
      model.add(band);
      break;
    }

    case 'gua': {
      // Bukit batu & gerbang lengkung Lorong Gua / Basement
      const mound = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.05, 0),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
      );
      mound.scale.set(1.18, 0.85, 1.0);
      mound.position.set(0, 1.2, -0.2);
      model.add(mound);

      const arch = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.45, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
      );
      arch.position.set(0, 0.92, 1.35);
      model.add(arch);

      const torch = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 6),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
        })
      );
      torch.position.set(0.88, 1.55, 1.5);
      model.add(torch);
      break;
    }

    case 'cinema': {
      // Gedung Cinema / Teater: fasad bioskop gelap berbingkai, papan marquee menyala & karpet merah masuk
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 2.35, 2.65),
        new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.62 })
      );
      hall.position.set(0, 1.32, -0.2);
      model.add(hall);

      // Bingkai vertikal art-deco & mahkota bioskop
      const trimMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.5 });
      [-1.72, 1.72].forEach((tx) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 0.24), trimMat);
        col.position.set(tx, 1.4, 1.12);
        model.add(col);
      });

      const crown = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.36, 2.8), trimMat);
      crown.position.set(0, 2.62, -0.2);
      model.add(crown);

      const topCrest = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.34, 0.32),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.45,
        })
      );
      topCrest.position.set(0, 2.94, 1.05);
      model.add(topCrest);

      // Papan marquee menyala lembut di atas pintu masuk
      const marqueeFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.75, 0.68, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 })
      );
      marqueeFrame.position.set(0, 1.9, 1.36);
      model.add(marqueeFrame);

      const marqueeScreen = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, 0.46, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.72,
        })
      );
      marqueeScreen.position.set(0, 1.9, 1.62);
      model.add(marqueeScreen);

      // Pintu kaca teater
      const entrance = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 1.18, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.32,
        })
      );
      entrance.position.set(0, 0.78, 1.14);
      model.add(entrance);

      // Karpet merah masuk + tiang pembatas emas
      const carpet = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.06, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.78 })
      );
      carpet.position.set(0, 0.2, 2.02);
      model.add(carpet);

      const stanchionMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.45,
        roughness: 0.35,
      });
      [
        [-0.68, 1.65],
        [0.68, 1.65],
        [-0.68, 2.68],
        [0.68, 2.68],
      ].forEach(([sx, sz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.48, 6), stanchionMat);
        post.position.set(sx, 0.44, sz);
        model.add(post);
      });
      break;
    }

    case 'airship': {
      // Pesawat Udara / Airship di atas tiang tambat
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 1.8, 6),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
      );
      pylon.position.set(-0.9, 1.05, 0);
      model.add(pylon);

      const blimp = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.82, 1.95, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0xe0e7ff, roughness: 0.45 })
      );
      blimp.rotation.z = Math.PI / 2;
      blimp.position.set(0.2, 2.55, 0);
      model.add(blimp);

      const gondola = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.42, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.6 })
      );
      gondola.position.set(0.2, 1.55, 0);
      model.add(gondola);
      break;
    }

    case 'lentera': {
      // Taman Lentera / Bermain: gerbang lengkung taman, deretan lentera gantung bercahaya & bangku taman
      const gardenLawn = new THREE.Mesh(
        new THREE.CylinderGeometry(2.45, 2.6, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
      );
      gardenLawn.position.y = 0.26;
      model.add(gardenLawn);

      // Jalan setapak batu taman
      const path = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.06, 3.8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
      );
      path.position.set(0, 0.4, 0.2);
      model.add(path);

      // Gerbang lengkung taman
      const archMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
      [-1.35, 1.35].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.85, 8), archMat);
        post.position.set(px, 1.28, -0.2);
        model.add(post);
      });

      const archCurve = new THREE.Mesh(
        new THREE.TorusGeometry(1.35, 0.14, 6, 16, Math.PI),
        archMat
      );
      archCurve.position.set(0, 2.15, -0.2);
      model.add(archCurve);

      // Deretan 5 lentera gantung bercahaya hangat mengikuti lengkungan gerbang
      const lanternAngles = [0.22, 0.36, 0.5, 0.64, 0.78];
      lanternAngles.forEach((t) => {
        const ang = t * Math.PI;
        const lx = Math.cos(ang) * 1.18;
        const ly = 2.15 + Math.sin(ang) * 1.18 - 0.32;
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 8),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.85,
          })
        );
        lantern.scale.set(0.92, 1.18, 0.92);
        lantern.position.set(lx, ly, -0.08);
        model.add(lantern);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.16, 0.08, 6),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        cap.position.set(lx, ly + 0.26, -0.08);
        model.add(cap);
      });

      // 2 Bangku taman kecil di kiri & kanan jalan setapak
      const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
      [-1.42, 1.42].forEach((bx) => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 1.25), benchMat);
        seat.position.set(bx, 0.66, 1.05);
        model.add(seat);

        const back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 1.25), benchMat);
        back.position.set(bx + (bx < 0 ? -0.24 : 0.24), 0.88, 1.05);
        model.add(back);
      });
      break;
    }

    case 'arcade': {
      // Hanggar Arcade Angkasa: bangunan berkubah/hanggar futuristik beraksen neon cyan/ungu
      const padBase = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.24, 3.4),
        new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.55 })
      );
      padBase.position.set(0, 0.26, 0);
      model.add(padBase);

      const hangar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.7, 1.7, 3.1, 12, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45, metalness: 0.25 })
      );
      hangar.rotation.z = Math.PI / 2;
      hangar.rotation.y = Math.PI / 2;
      hangar.position.y = 0.34;
      model.add(hangar);

      // Aksen 2 rusuk lengkung neon (depan cyan, tengah ungu, belakang cyan)
      const cyanNeonMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.85,
      });
      const purpleNeonMat = new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa855f7,
        emissiveIntensity: 0.85,
      });

      [
        [1.52, cyanNeonMat],
        [0, purpleNeonMat],
        [-1.52, cyanNeonMat],
      ].forEach(([rz, mat]) => {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.095, 6, 16, Math.PI), mat);
        rib.position.set(0, 0.36, rz);
        model.add(rib);
      });

      // Strip neon samping di alas hanggar
      [-1.78, 1.78].forEach((sx) => {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 3.15), cyanNeonMat);
        strip.position.set(sx, 0.42, 0);
        model.add(strip);
      });

      // Pintu portal arcade bercahaya di depan
      const portalDoor = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.15, 0.12),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0x7e22ce,
          emissiveIntensity: 0.45,
        })
      );
      portalDoor.position.set(0, 0.94, 1.56);
      model.add(portalDoor);

      // Kristal/antena energi di puncak kubah hanggar
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), cyanNeonMat);
      star.position.set(0, 2.58, 0);
      model.add(star);
      break;
    }

    case 'bengkel': {
      // Bengkel & Garasi: garasi berpintu gulung (rolling door), kanopi bengkel & tiang rambu otomotif
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 0.18, 3.4),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
      );
      apron.position.set(0, 0.24, 0.25);
      model.add(apron);

      const garage = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 1.98, 2.25),
        new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.78 })
      );
      garage.position.set(-0.28, 1.28, -0.25);
      model.add(garage);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 0.22, 2.58),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 })
      );
      roof.position.set(-0.28, 2.38, -0.25);
      roof.rotation.x = 0.12;
      model.add(roof);

      // Pintu gulung (rolling door) bergaris horizontal khas garasi
      const rollerBay = new THREE.Mesh(
        new THREE.BoxGeometry(1.95, 1.42, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5, metalness: 0.25 })
      );
      rollerBay.position.set(-0.28, 1.02, 0.88);
      model.add(rollerBay);

      const slatMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
      for (let i = 0; i < 5; i += 1) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 0.16), slatMat);
        slat.position.set(-0.28, 0.56 + i * 0.24, 0.9);
        model.add(slat);
      }

      // Kanopi bengkel menjorok di atas rolling door
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(2.45, 0.12, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 })
      );
      canopy.position.set(-0.28, 1.92, 1.28);
      canopy.rotation.x = 0.16;
      model.add(canopy);

      // Tiang penanda rambu lalu lintas / otomotif di samping garasi
      const signPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, 2.45, 6),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.4 })
      );
      signPole.position.set(1.82, 1.48, 0.95);
      model.add(signPole);

      const roadSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.68, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.22,
          roughness: 0.45,
        })
      );
      roadSign.position.set(1.82, 2.52, 0.95);
      roadSign.rotation.z = Math.PI / 4;
      model.add(roadSign);

      const signStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.12, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
      );
      signStripe.position.set(1.82, 2.52, 0.96);
      model.add(signStripe);

      // Mobil pikap mini di pelataran bengkel
      const carBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.42, 0.74),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 })
      );
      carBody.position.set(-0.45, 0.52, 1.56);
      model.add(carBody);

      const carCabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.34, 0.64),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.35 })
      );
      carCabin.position.set(-0.35, 0.86, 1.56);
      model.add(carCabin);
      break;
    }

    case 'cosmos-roket': {
      // Landasan peluncuran kosmos + menara rangka baja + siluet roket tegak siap luncur
      const launchPad = new THREE.Mesh(
        new THREE.CylinderGeometry(2.55, 2.85, 0.34, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 })
      );
      launchPad.position.y = 0.32;
      model.add(launchPad);

      const blastRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.14, 6, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfb923c,
          emissive: 0xea580c,
          emissiveIntensity: 0.75,
        })
      );
      blastRing.rotation.x = Math.PI / 2;
      blastRing.position.set(0.2, 0.52, 0);
      model.add(blastRing);

      // Menara rangka baja di sisi kiri landasan
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.35 });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.72, 3.85, 0.72), towerMat);
      tower.position.set(-1.38, 2.38, -0.25);
      model.add(tower);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.24), towerMat);
      arm.position.set(-0.62, 3.25, -0.15);
      model.add(arm);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 6),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf97316,
          emissiveIntensity: 0.95,
        })
      );
      beacon.position.set(-1.38, 4.46, -0.25);
      model.add(beacon);

      // Roket tegak low-poly (badan putih + ujung kerucut oranye + 4 sirip + nyala pendorong)
      const rocketBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.68, 2.85, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 })
      );
      rocketBody.position.set(0.2, 2.28, 0);
      model.add(rocketBody);

      const rocketBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.61, 0.63, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48 })
      );
      rocketBand.position.set(0.2, 1.75, 0);
      model.add(rocketBand);

      const rocketNose = new THREE.Mesh(
        new THREE.ConeGeometry(0.57, 1.15, 10),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42 })
      );
      rocketNose.position.set(0.2, 4.26, 0);
      model.add(rocketNose);

      const viewport = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 6),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.75,
        })
      );
      viewport.position.set(0.2, 2.95, 0.54);
      model.add(viewport);

      const finMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
      [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.62), finMat);
        fin.position.set(0.2 + Math.sin(ang) * 0.72, 1.18, Math.cos(ang) * 0.72);
        fin.rotation.y = ang;
        model.add(fin);
      });

      const thrusterGlow = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 0.75, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf97316,
          emissiveIntensity: 0.95,
        })
      );
      thrusterGlow.rotation.x = Math.PI;
      thrusterGlow.position.set(0.2, 0.78, 0);
      model.add(thrusterGlow);
      break;
    }

    case 'cosmos-alien': {
      // Pulau berbatu eksotis ungu-toska dengan kawah, monolit alien & kristal bioluminesens
      const craterBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.75, 0.45, 10),
        new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.82 })
      );
      craterBase.position.y = 0.36;
      model.add(craterBase);

      const craterRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.34, 6, 12),
        new THREE.MeshStandardMaterial({ color: 0x6b21a8, roughness: 0.85 })
      );
      craterRim.rotation.x = Math.PI / 2;
      craterRim.position.y = 0.62;
      model.add(craterRim);

      const poolGlow = new THREE.Mesh(
        new THREE.CircleGeometry(1.42, 12),
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.78,
        })
      );
      poolGlow.rotation.x = -Math.PI / 2;
      poolGlow.position.y = 0.62;
      model.add(poolGlow);

      // Monolit alien melayang di pusat kawah
      const monolith = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.92, 0),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          emissive: 0x2dd4bf,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        })
      );
      monolith.scale.set(0.68, 1.85, 0.42);
      monolith.position.set(0, 2.38, 0);
      model.add(monolith);

      const alienRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.08, 6, 18),
        new THREE.MeshStandardMaterial({
          color: 0xe879f9,
          emissive: 0xc026d3,
          emissiveIntensity: 0.88,
        })
      );
      alienRing.rotation.x = 1.1;
      alienRing.position.set(0, 2.35, 0);
      model.add(alienRing);

      // Gugusan kristal bioluminesens ungu-toska di sekeliling kawah
      const crystalData = [
        [-1.65, 1.25, 0.9, 1.55, 0x2dd4bf, 0.2],
        [1.58, 1.15, -0.75, 1.45, 0xe879f9, -0.22],
        [-1.35, 1.05, -1.25, 1.25, 0x38bdf8, 0.16],
        [1.42, 1.0, 1.1, 1.15, 0x5eead4, -0.18],
      ];
      crystalData.forEach(([cx, cy, cz, ch, hex, tilt]) => {
        const crystal = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, ch, 5),
          new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.72,
            roughness: 0.25,
          })
        );
        crystal.position.set(cx, cy, cz);
        crystal.rotation.z = tilt;
        model.add(crystal);
      });
      break;
    }

    case 'cosmos-dataran': {
      // Lempeng dataran datar Avatar/Asgardian melayang di atas pulau/air dengan pilar energi cahaya di bawahnya
      const energyPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.95, 2.15, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.82,
          transparent: true,
          opacity: 0.72,
        })
      );
      energyPillar.position.y = 1.15;
      model.add(energyPillar);

      const energyRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.1, 6, 18),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.85,
        })
      );
      energyRing.rotation.x = Math.PI / 2;
      energyRing.position.y = 0.88;
      model.add(energyRing);

      // Akar batu kerucut terbalik di bawah lempeng melayang
      const rockUnderside = new THREE.Mesh(
        new THREE.ConeGeometry(2.35, 1.45, 8),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
      );
      rockUnderside.rotation.x = Math.PI;
      rockUnderside.position.y = 1.55;
      model.add(rockUnderside);

      // Lempeng dataran datar megah melayang di atas (Avatar + Asgardian)
      const plateauSlab = new THREE.Mesh(
        new THREE.CylinderGeometry(2.55, 2.4, 0.34, 10),
        new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 })
      );
      plateauSlab.position.y = 2.38;
      model.add(plateauSlab);

      const goldTerrace = new THREE.Mesh(
        new THREE.CylinderGeometry(1.65, 1.85, 0.2, 8),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.32,
          roughness: 0.38,
          metalness: 0.35,
        })
      );
      goldTerrace.position.y = 2.62;
      model.add(goldTerrace);

      // 4 Pilar keemasan Asgardian di atas dataran melayang
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xd97706,
        emissiveIntensity: 0.28,
        roughness: 0.35,
      });
      [
        [-1.1, -1.1],
        [1.1, -1.1],
        [-1.1, 1.1],
        [1.1, 1.1],
      ].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 1.25, 6), pillarMat);
        col.position.set(px, 3.3, pz);
        model.add(col);
      });

      const crownCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
        })
      );
      crownCrystal.position.set(0, 3.72, 0);
      model.add(crownCrystal);

      // Aliran cahaya/air terjun tipis jatuh dari tepi dataran
      const waterfall = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 2.1, 0.14),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.78,
          transparent: true,
          opacity: 0.82,
        })
      );
      waterfall.position.set(0, 1.35, 2.28);
      model.add(waterfall);

      // 2 Batuan melayang kecil di sisi kanan & kiri
      [
        [-2.75, 2.75, 0.45, 0.42],
        [2.72, 2.55, -0.55, 0.38],
      ].forEach(([rx, ry, rz, rr]) => {
        const floater = new THREE.Mesh(
          new THREE.DodecahedronGeometry(rr, 0),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 })
        );
        floater.position.set(rx, ry, rz);
        model.add(floater);
      });
      break;
    }

    case 'cosmos-orbit': {
      // Modul stasiun kubah + cincin orbit + sayap panel surya berkilau
      const dockBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.95, 2.25, 0.42, 10),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.3 })
      );
      dockBase.position.y = 0.36;
      model.add(dockBase);

      const stationCore = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.24, 1.35, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.25 })
      );
      stationCore.position.y = 1.25;
      model.add(stationCore);

      const commandDome = new THREE.Mesh(
        new THREE.SphereGeometry(1.08, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.58,
          roughness: 0.2,
          transparent: true,
          opacity: 0.88,
        })
      );
      commandDome.position.y = 1.92;
      model.add(commandDome);

      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.75, 0.14, 6, 20),
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.32,
          roughness: 0.4,
        })
      );
      orbitRing.rotation.x = Math.PI / 2;
      orbitRing.position.y = 1.38;
      model.add(orbitRing);

      // Sayap panel surya biru berkilau kiri & kanan
      const solarMat = new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.55,
      });
      const trussMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.45 });
      [-1, 1].forEach((dir) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.16), trussMat);
        strut.position.set(dir * 1.95, 1.55, 0);
        model.add(strut);

        const panel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 1.28), solarMat);
        panel.position.set(dir * 2.55, 1.55, 0);
        panel.rotation.x = 0.24;
        model.add(panel);
      });

      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, 0.95, 6),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      antenna.position.set(0, 3.35, 0);
      model.add(antenna);

      const dishGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 6),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.95,
        })
      );
      dishGlow.position.set(0, 3.88, 0);
      model.add(dishGlow);
      break;
    }

    case 'dim-tanah': {
      // Miniatur Dimensi Tanah: Monolit Batu Prasasti & gugusan akar kristal amber hangat
      const stoneTier1 = new THREE.Mesh(
        new THREE.CylinderGeometry(2.15, 2.55, 0.42, 8),
        new THREE.MeshStandardMaterial({ color: 0x57331a, roughness: 0.88 })
      );
      stoneTier1.position.y = 0.34;
      model.add(stoneTier1);

      const stoneTier2 = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.85, 0.34, 7),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.84 })
      );
      stoneTier2.position.y = 0.72;
      model.add(stoneTier2);

      const monolith = new THREE.Mesh(
        new THREE.BoxGeometry(1.08, 2.65, 0.64),
        new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 })
      );
      monolith.position.set(0, 2.18, 0);
      model.add(monolith);

      const runeCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.46, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.9,
          roughness: 0.22,
        })
      );
      runeCore.position.set(0, 2.32, 0.36);
      model.add(runeCore);

      [
        [-1.32, 1.15, 0.65, 1.25, 0.24],
        [1.36, 1.05, -0.58, 1.18, -0.22],
        [-0.95, 1.0, -1.05, 1.02, 0.18],
        [1.05, 0.98, 0.96, 0.96, -0.18],
      ].forEach(([cx, cy, cz, ch, tilt]) => {
        const crystal = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, ch, 5),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.68,
            roughness: 0.28,
          })
        );
        crystal.position.set(cx, cy, cz);
        crystal.rotation.z = tilt;
        model.add(crystal);
      });
      break;
    }

    case 'dim-air': {
      // Miniatur Dimensi Air: Cawan / Pilar Tirta Kaca berkilau cyan & gelembung melayang
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(2.15, 1.72, 0.44, 14),
        new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.42 })
      );
      basin.position.y = 0.36;
      model.add(basin);

      const waterPool = new THREE.Mesh(
        new THREE.CircleGeometry(1.9, 16),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.72,
          roughness: 0.16,
        })
      );
      waterPool.rotation.x = -Math.PI / 2;
      waterPool.position.y = 0.6;
      model.add(waterPool);

      const chalicePillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.42, 2.25, 10),
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.86,
          roughness: 0.15,
        })
      );
      chalicePillar.position.y = 1.72;
      model.add(chalicePillar);

      const waterRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.25, 0.09, 6, 20),
        new THREE.MeshStandardMaterial({
          color: 0xa5f3fc,
          emissive: 0x22d3ee,
          emissiveIntensity: 0.85,
        })
      );
      waterRing.rotation.x = Math.PI / 2;
      waterRing.position.y = 2.55;
      model.add(waterRing);

      const pearlDrop = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 12, 10),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.9,
          roughness: 0.12,
        })
      );
      pearlDrop.position.y = 3.25;
      model.add(pearlDrop);
      break;
    }

    case 'dim-api': {
      // Miniatur Dimensi Api: Piramida Bara Obsidian & Obor Abadi berpendar merah-jingga
      const obsidianBase = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 2.45, 0.92, 4),
        new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.68 })
      );
      obsidianBase.rotation.y = Math.PI / 4;
      obsidianBase.position.y = 0.62;
      model.add(obsidianBase);

      const brazierRim = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.16, 6, 16),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.82,
        })
      );
      brazierRim.rotation.x = Math.PI / 2;
      brazierRim.position.y = 1.25;
      model.add(brazierRim);

      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 2.35, 7),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xf97316,
          emissiveIntensity: 0.92,
          roughness: 0.25,
        })
      );
      outerFlame.position.y = 2.4;
      model.add(outerFlame);

      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.54, 1.55, 6),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: 1.0,
        })
      );
      innerFlame.position.y = 2.25;
      model.add(innerFlame);
      break;
    }

    case 'dim-angin': {
      // Miniatur Dimensi Angin: Gerbang Lonceng & Kincir Cahaya Perak-Biru Langit
      const cloudPlinth = new THREE.Mesh(
        new THREE.CylinderGeometry(2.05, 2.25, 0.36, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
      );
      cloudPlinth.position.y = 0.34;
      model.add(cloudPlinth);

      const archMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x7dd3fc,
        emissiveIntensity: 0.35,
        roughness: 0.32,
      });
      [-1.08, 1.08].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.35, 8), archMat);
        pillar.position.set(px, 1.68, 0);
        model.add(pillar);
      });

      const archRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.12, 8, 22),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.72,
        })
      );
      archRing.position.set(0, 2.55, 0);
      model.add(archRing);

      // 4 Bilah kincir cahaya melayang di tengah gerbang
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.8,
      });
      [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.08), bladeMat);
        blade.position.set(Math.sin(ang) * 0.48, 2.55 + Math.cos(ang) * 0.48, 0.06);
        blade.rotation.z = -ang;
        model.add(blade);
      });
      break;
    }

    case 'dim-eter': {
      // Miniatur Dimensi Eter: Cincin Kosmos & Bola Galaksi Spiral Andromeda di pusat Maluku
      const cosmosBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 2.55, 0.4, 14),
        new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.55 })
      );
      cosmosBase.position.y = 0.36;
      model.add(cosmosBase);

      const outerGyro = new THREE.Mesh(
        new THREE.TorusGeometry(1.62, 0.1, 8, 26),
        new THREE.MeshStandardMaterial({
          color: 0xc084fc,
          emissive: 0x9333ea,
          emissiveIntensity: 0.9,
        })
      );
      outerGyro.rotation.x = 1.15;
      outerGyro.rotation.y = 0.4;
      outerGyro.position.y = 2.38;
      model.add(outerGyro);

      const innerGyro = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.08, 8, 22),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x6366f1,
          emissiveIntensity: 0.85,
        })
      );
      innerGyro.rotation.x = -0.95;
      innerGyro.rotation.z = 0.6;
      innerGyro.position.y = 2.38;
      model.add(innerGyro);

      const coreOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 14, 12),
        new THREE.MeshStandardMaterial({
          color: 0xf5d0fe,
          emissive: 0xa855f7,
          emissiveIntensity: 1.0,
          roughness: 0.12,
        })
      );
      coreOrb.position.y = 2.38;
      model.add(coreOrb);
      break;
    }

    case 'sumatra-sawah': {
      // Miniatur Komplek Pertanian (Sawah & Kebun): petak sawah terasering + rumah agraria + lumbung kayu
      const terraceA = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.2, 3.8),
        new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 })
      );
      terraceA.position.set(0, 0.24, 0);
      model.add(terraceA);

      const terraceB = new THREE.Mesh(
        new THREE.BoxGeometry(3.5, 0.18, 2.7),
        new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.82 })
      );
      terraceB.position.set(0.15, 0.42, -0.2);
      model.add(terraceB);

      // Parit irigasi tipis biru
      const canal = new THREE.Mesh(
        new THREE.BoxGeometry(4.3, 0.08, 0.34),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.2,
          roughness: 0.2,
        })
      );
      canal.position.set(0, 0.36, 1.35);
      model.add(canal);

      // Rumah agraria beratap jerami hangat
      const farmHouse = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 1.35, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xf1e5c8, roughness: 0.78 })
      );
      farmHouse.position.set(0.55, 1.15, -0.35);
      model.add(farmHouse);

      const farmRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.95, 1.25, 4),
        new THREE.MeshStandardMaterial({ color: 0xb07c3c, roughness: 0.8 })
      );
      farmRoof.position.set(0.55, 2.42, -0.35);
      farmRoof.rotation.y = Math.PI / 4;
      model.add(farmRoof);

      // Lumbung kayu kecil di sisi kiri
      const barnBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.95, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x7c4a24, roughness: 0.82 })
      );
      barnBody.position.set(-1.35, 1.05, 0.15);
      model.add(barnBody);
      const barnRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.02, 0.95, 4),
        new THREE.MeshStandardMaterial({ color: 0x925e29, roughness: 0.8 })
      );
      barnRoof.position.set(-1.35, 1.96, 0.15);
      barnRoof.rotation.y = Math.PI / 4;
      model.add(barnRoof);
      break;
    }

    case 'sumatra-tech': {
      // Miniatur Rumah Pusat Kota Teknologi: menara kaca-baja gelap bertingkat + garis aksen cyan + antena
      const pave = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.2, 3.8),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
      );
      pave.position.y = 0.24;
      model.add(pave);

      const darkSteel = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.32,
        metalness: 0.62,
      });
      const cyanGlow = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.18,
      });

      // Menara utama kaca futuristik
      const mainTower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.05, 1.85), darkSteel);
      mainTower.position.set(0.35, 1.86, -0.2);
      model.add(mainTower);

      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1.8, 1.92), glassMat);
      glassBand.position.set(0.35, 1.92, -0.2);
      model.add(glassBand);

      [1.05, 2.55, 3.35].forEach((ly) => {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.1, 1.98), cyanGlow);
        ring.position.set(0.35, ly, -0.2);
        model.add(ring);
      });

      // Menara pendamping kiri + antena sinyal
      const sideTower = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.05, 1.35), darkSteel);
      sideTower.position.set(-1.25, 1.36, 0.4);
      model.add(sideTower);
      const sideLed = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.1, 1.42), cyanGlow);
      sideLed.position.set(-1.25, 2.34, 0.4);
      model.add(sideLed);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.15, 6), darkSteel);
      spire.position.set(0.35, 3.92, -0.2);
      model.add(spire);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), cyanGlow);
      beacon.position.set(0.35, 4.55, -0.2);
      model.add(beacon);
      break;
    }

    case 'sumatra-cabin': {
      // Miniatur Kabin Pegunungan Pinus: chalet kayu log atap miring curam + cerobong batu + 3 pohon pinus
      const logMat = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.84 });
      const chaletRoof = new THREE.MeshStandardMaterial({ color: 0x2f3e46, roughness: 0.72 });
      const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

      const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.35, 2.1), logMat);
      cabinBody.position.set(0.35, 0.92, 0);
      model.add(cabinBody);

      const slopeL = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 2.45), chaletRoof);
      slopeL.position.set(-0.35, 2.12, 0);
      slopeL.rotation.z = 0.76;
      model.add(slopeL);
      const slopeR = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 2.45), chaletRoof);
      slopeR.position.set(1.05, 2.12, 0);
      slopeR.rotation.z = -0.76;
      model.add(slopeR);

      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.35, 0.42),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
      );
      chimney.position.set(-0.25, 2.48, -0.45);
      model.add(chimney);

      // 3 Pohon pinus bertingkat & batu pegunungan
      [
        [-1.65, -0.7, 0.95],
        [-1.55, 0.95, 0.8],
        [1.85, -1.0, 0.85],
      ].forEach(([px, pz, sc]) => {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * sc, 0.11 * sc, 0.65 * sc, 6), logMat);
        trunk.position.set(px, 0.45 * sc, pz);
        model.add(trunk);
        const cone1 = new THREE.Mesh(new THREE.ConeGeometry(0.58 * sc, 1.1 * sc, 7), pineMat);
        cone1.position.set(px, 1.05 * sc, pz);
        model.add(cone1);
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.42 * sc, 0.95 * sc, 7), pineMat);
        cone2.position.set(px, 1.65 * sc, pz);
        model.add(cone2);
      });
      break;
    }

    case 'sumatra-oasis': {
      // Miniatur Rumah Oasis Gurun: kubah batu pasir/terakota + kolam oasis biru jernih + pohon palem
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xdfb479, roughness: 0.86 });
      const terraMat = new THREE.MeshStandardMaterial({ color: 0xb95f36, roughness: 0.8 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.32,
        roughness: 0.35,
      });

      const sandBase = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.25, 0.22, 14), sandMat);
      sandBase.position.y = 0.22;
      model.add(sandBase);

      // Rumah kubah batu pasir & terakota
      const houseCube = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.45, 2.0), sandMat);
      houseCube.position.set(0.5, 1.02, -0.35);
      model.add(houseCube);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        terraMat
      );
      dome.position.set(0.5, 1.72, -0.35);
      model.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 6), goldMat);
      finial.position.set(0.5, 2.95, -0.35);
      model.add(finial);

      // Kolam oasis biru jernih di depan kiri
      const oasisPool = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.14, 12),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.3,
          roughness: 0.16,
        })
      );
      oasisPool.position.set(-1.25, 0.34, 0.72);
      model.add(oasisPool);

      // 2 Pohon palem gurun mini di tepi oasis
      const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.82 });
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3d, roughness: 0.75 });
      [
        [-1.8, -0.35],
        [-0.35, 1.45],
      ].forEach(([px, pz]) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.55, 6), palmTrunkMat);
        stem.position.set(px, 1.05, pz);
        stem.rotation.z = -0.15;
        model.add(stem);
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.22), palmLeafMat);
          leaf.position.set(px + 0.12 + Math.cos(a) * 0.3, 1.82, pz + Math.sin(a) * 0.3);
          leaf.rotation.y = -a;
          leaf.rotation.z = -0.3;
          model.add(leaf);
        }
      });
      break;
    }

    case 'papua-monumen': {
      // Miniatur Monumen Perburuan 13 Anomali (Terbuka): Plaza batu lingkaran + 13 pilar relik bercahaya + altar kristal tengah
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.05, 0.34, 16), stoneMat);
      plinth.position.y = 0.3;
      model.add(plinth);

      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.08, 6, 26),
        new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.78,
          roughness: 0.25,
        })
      );
      innerRing.rotation.x = Math.PI / 2;
      innerRing.position.y = 0.5;
      model.add(innerRing);

      // 13 pilar relik mini melingkar mengelilingi altar pusat
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
      const orbColors = [
        0x2dd4bf, 0x38bdf8, 0xa78bfa, 0xf472b6, 0xfbbf24, 0x34d399, 0xfb7185,
        0x60a5fa, 0xc084fc, 0xf97316, 0x4ade80, 0x22d3ee, 0xfde047,
      ];
      for (let i = 0; i < 13; i += 1) {
        const angle = (i / 13) * Math.PI * 2;
        const px = Math.cos(angle) * 2.15;
        const pz = Math.sin(angle) * 2.15;
        const pH = 1.15 + (i % 3) * 0.16;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, pH, 6), pillarMat);
        pillar.position.set(px, 0.46 + pH / 2, pz);
        model.add(pillar);

        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.14, 0),
          new THREE.MeshStandardMaterial({
            color: orbColors[i],
            emissive: orbColors[i],
            emissiveIntensity: 0.85,
            roughness: 0.2,
          })
        );
        gem.position.set(px, 0.62 + pH, pz);
        model.add(gem);
      }

      // Altar pusat bercahaya terang
      const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.82, 0.95, 8), stoneMat);
      altarBase.position.y = 0.92;
      model.add(altarBase);

      const coreGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshStandardMaterial({
          color: 0x99f6e4,
          emissive: 0x2dd4bf,
          emissiveIntensity: 0.95,
          roughness: 0.16,
        })
      );
      coreGem.position.y = 2.08;
      model.add(coreGem);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.06, 6, 20),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
        })
      );
      halo.position.y = 2.08;
      halo.rotation.x = 0.9;
      model.add(halo);
      break;
    }

    case 'papua-benteng': {
      // Miniatur Benteng Void Hunter (Terkunci): Benteng obsidian hijau-gelap + segel gembok melayang
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x064e3b,
        emissiveIntensity: 0.35,
        roughness: 0.42,
        metalness: 0.4,
      });
      const emeraldSealMat = new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.88,
        roughness: 0.22,
      });

      const fortBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 3.2), obsidianMat);
      fortBase.position.y = 0.34;
      model.add(fortBase);

      // 4 menara sudut obsidian runcing
      [
        [-1.35, -1.2],
        [1.35, -1.2],
        [-1.35, 1.2],
        [1.35, 1.2],
      ].forEach(([tx, tz]) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.3, 0.72), obsidianMat);
        tower.position.set(tx, 1.65, tz);
        model.add(tower);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 4), obsidianMat);
        spire.position.set(tx, 3.25, tz);
        spire.rotation.y = Math.PI / 4;
        model.add(spire);
      });

      // Gerbang tengah gelap + palang segel hijau-zamrud
      const archWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.05, 1.6), obsidianMat);
      archWall.position.set(0, 1.5, -0.2);
      model.add(archWall);

      const portalSlot = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 1.45, 0.16),
        new THREE.MeshStandardMaterial({
          color: 0x022c22,
          emissive: 0x10b981,
          emissiveIntensity: 0.55,
        })
      );
      portalSlot.position.set(0, 1.28, 0.64);
      model.add(portalSlot);

      // Cincin aura segel + simbol gembok 3D di puncak
      const sealRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.08, 6, 24), emeraldSealMat);
      sealRing.rotation.x = Math.PI / 2;
      sealRing.position.y = 0.56;
      model.add(sealRing);

      const lockBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.56, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
          roughness: 0.3,
        })
      );
      lockBody.position.set(0, 3.35, 0.2);
      model.add(lockBody);
      const lockShackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.07, 6, 14, Math.PI),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.5,
        })
      );
      lockShackle.position.set(0, 3.63, 0.2);
      model.add(lockShackle);
      break;
    }

    case 'papua-neraka': {
      // Miniatur Dimensi Neraka — Labirin Bara (Terkunci): Kawah bara merah-obsidian + pilar api + segel gembok
      const basaltMat = new THREE.MeshStandardMaterial({
        color: 0x1c1917,
        emissive: 0x450a0a,
        emissiveIntensity: 0.32,
        roughness: 0.85,
      });
      const lavaMat = new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 0.95,
        roughness: 0.2,
      });

      const craterRim = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.52, 8, 16), basaltMat);
      craterRim.rotation.x = Math.PI / 2;
      craterRim.position.y = 0.62;
      model.add(craterRim);

      const lavaCore = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.55, 0.25, 14), lavaMat);
      lavaCore.position.y = 0.42;
      model.add(lavaCore);

      // 5 taring batu vulkanik menjulang mengelilingi kawah bara
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.25, 5), basaltMat);
        spike.position.set(Math.cos(a) * 1.9, 1.55, Math.sin(a) * 1.9);
        spike.rotation.z = -Math.cos(a) * 0.22;
        spike.rotation.x = Math.sin(a) * 0.22;
        model.add(spike);
      }

      // Cincin segel merah & simbol gembok
      const sealRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.08, 6, 20),
        new THREE.MeshStandardMaterial({
          color: 0xfda4af,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.9,
        })
      );
      sealRing.position.y = 2.05;
      sealRing.rotation.x = 1.1;
      model.add(sealRing);

      const lockBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.52, 0.22),
        new THREE.MeshStandardMaterial({
          color: 0xfca5a5,
          emissive: 0xdc2626,
          emissiveIntensity: 0.72,
        })
      );
      lockBody.position.set(0, 2.95, 0);
      model.add(lockBody);
      const lockShackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.065, 6, 14, Math.PI),
        new THREE.MeshStandardMaterial({
          color: 0xfef2f2,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.55,
        })
      );
      lockShackle.position.set(0, 3.21, 0);
      model.add(lockShackle);
      break;
    }

    case 'papua-surga': {
      // Miniatur Dimensi Surga — Suaka Cahaya (Terkunci): Kubah putih-emas bercahaya + cincin halo + segel gembok
      const marbleMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xfef3c7,
        emissiveIntensity: 0.3,
        roughness: 0.35,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.82,
        roughness: 0.2,
      });

      const baseTier = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.36, 16), marbleMat);
      baseTier.position.y = 0.32;
      model.add(baseTier);

      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.55, 8), marbleMat);
        col.position.set(Math.cos(a) * 1.65, 1.25, Math.sin(a) * 1.65);
        model.add(col);
      }

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        marbleMat
      );
      dome.position.y = 1.98;
      model.add(dome);

      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.08, 6, 24), goldMat);
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 2.02;
      model.add(haloRing);

      const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.22), goldMat);
      lockBody.position.set(0, 3.65, 0);
      model.add(lockBody);
      const lockShackle = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.065, 6, 14, Math.PI),
        marbleMat
      );
      lockShackle.position.set(0, 3.91, 0);
      model.add(lockShackle);
      break;
    }

    case 'pelabuhan':
    default: {
      // Pelabuhan Nusantara dengan gapura biru & kapal kecil
      const pier = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 0.3, 1.9),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
      );
      pier.position.set(0, 0.35, 0.25);
      model.add(pier);

      const gate = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.55, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.65 })
      );
      gate.position.set(0, 1.25, -0.35);
      model.add(gate);

      const gateRoof = new THREE.Mesh(
        new THREE.ConeGeometry(1.85, 1.05, 4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.6 })
      );
      gateRoof.position.set(0, 2.52, -0.35);
      gateRoof.rotation.y = Math.PI / 4;
      model.add(gateRoof);

      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 8, 8),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          emissive: 0x0284c7,
          emissiveIntensity: 0.85,
        })
      );
      orb.position.set(0, 3.2, -0.35);
      model.add(orb);
      break;
    }
  }

  return { model, rumahWallMat };
}

function buildNeighborIsland(
  { islandCfg, direction, side, x, z, landmarkKind },
  floatingSprites
) {
  const isActive = islandCfg.status === 'active';
  const accentHex = isActive ? islandCfg.accentHex || '#38bdf8' : '#94a3b8';
  const titleText = side === 'left' ? `⬅ ${islandCfg.name}` : `${islandCfg.name} ➡`;
  const subtitleText = isActive
    ? `${islandCfg.regionTag || 'Pulau Aktif'} • Klik untuk Pindah`
    : '(Belum Dipetakan) • Cadangan Ekspansi';

  const group = new THREE.Group();
  group.position.set(x, 0, z);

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
    color: isActive ? 0xe2c799 : 0xcbd5e1,
    y: -0.34,
    curveSegments: 5,
  });
  group.add(beach);

  const meadow = createExtrudedTerrain(headlandContour, {
    depth: 0.34,
    scaleX: 0.84,
    scaleZ: 0.84,
    color: isActive ? islandCfg.palette?.landHex || 0x52944b : 0x64748b,
    y: 0.02,
    curveSegments: 5,
  });
  group.add(meadow);

  if (landmarkKind === 'lighthouse') {
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.72, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: isActive ? 0xf8fafc : 0xcbd5e1, roughness: 0.7 })
    );
    tower.position.set(-1.5, GROUND_Y + 1.6, -0.5);
    group.add(tower);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 8, 6),
      new THREE.MeshStandardMaterial({
        color: isActive ? 0xfef08a : 0x94a3b8,
        emissive: isActive ? 0xf59e0b : 0x475569,
        emissiveIntensity: isActive ? 0.75 : 0.35,
      })
    );
    beacon.position.set(-1.5, GROUND_Y + 3.4, -0.5);
    group.add(beacon);

    group.add(
      createPineTree(
        1.2,
        2.6,
        0.95,
        isActive ? 0x1e6b3f : 0x475569,
        isActive ? 0x2f855a : 0x64748b
      )
    );
    group.add(createRoundTree(1.8, -2.8, 0.9, isActive ? 0x38a169 : 0x64748b));
  } else {
    const archBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.5, 2.0),
      new THREE.MeshStandardMaterial({ color: isActive ? 0xdbeafe : 0xcbd5e1, roughness: 0.75 })
    );
    archBody.position.set(1.2, GROUND_Y + 0.75, 0.2);
    group.add(archBody);

    const archRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 1.2, 4),
      new THREE.MeshStandardMaterial({ color: isActive ? 0x0284c7 : 0x475569, roughness: 0.7 })
    );
    archRoof.position.set(1.2, GROUND_Y + 2.05, 0.2);
    archRoof.rotation.y = Math.PI / 4;
    group.add(archRoof);

    group.add(createRoundTree(-1.5, -2.5, 1.0, isActive ? 0x2f855a : 0x64748b));
    group.add(
      createPineTree(
        -1.8,
        2.8,
        0.92,
        isActive ? 0x1e6b3f : 0x475569,
        isActive ? 0x2f855a : 0x64748b
      )
    );
  }

  // Hitbox luas transparan agar pulau tetangga mudah disentuh di layar HP
  const tapHitbox = new THREE.Mesh(
    new THREE.CylinderGeometry(8.8, 9.4, 7.6, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  tapHitbox.position.set(0, 2.6, 0);
  tapHitbox.userData.isHitbox = true;
  group.add(tapHitbox);

  const neighborSymbol = getIslandSymbol(islandCfg.id);
  const labelSprite = createLabelSprite({
    emoji: neighborSymbol?.icon || islandCfg.emoji || '🏝️',
    title: titleText,
    subtitle: neighborSymbol ? `${neighborSymbol.keyword} • ${subtitleText}` : subtitleText,
    accentHex,
    symbol: neighborSymbol,
    badgeShape: 'shield',
  });
  labelSprite.position.set(x > 0 ? -1.2 : 1.2, 5.2, 0);
  labelSprite.scale.set(5.4, 1.48, 1);
  labelSprite.userData.baseY = 5.2;
  labelSprite.userData.phase = x > 0 ? 2.2 : 3.9;
  group.add(labelSprite);
  floatingSprites.push(labelSprite);

  group.userData = {
    neighborIsland: {
      id: islandCfg.id,
      name: islandCfg.name,
      shortName: islandCfg.shortName,
      status: islandCfg.status,
      emoji: islandCfg.emoji,
      badge: islandCfg.badge,
      regionTag: islandCfg.regionTag,
      description: islandCfg.description,
      accentHex,
      direction,
      side,
    },
    label: isActive
      ? `${islandCfg.emoji} ${titleText} (${islandCfg.regionTag || 'Pulau Aktif'})`
      : `${islandCfg.emoji} ${titleText} (Belum Dipetakan)`,
    highlightColor: new THREE.Color(accentHex).getHex(),
    highlightMeshes: [],
  };

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.buildingGroup = group;
      if (!child.userData.isHitbox && child.material && 'emissive' in child.material) {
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
 * Menginisialisasi Scene Peta Pulau 3D dinamis (berbagi 1 WebGLRenderer dengan scene bangunan).
 */
export function createIslandScene({
  domElement,
  onSelectLandmark = () => {},
  onSelectTerritory = null,
  onSelectNeighborIsland = () => {},
  onHoverChange = () => {},
  isActive,
  isBlockedByUI = () => false,
}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x93c5fd);
  scene.fog = new THREE.Fog(0xbfdbfe, 46, 120);

  const camera = new THREE.PerspectiveCamera(
    48,
    window.innerWidth / window.innerHeight,
    0.1,
    260
  );
  camera.rotation.order = 'YXZ';

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x166534, 0.92);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(20, 32, 14);
  scene.add(sunLight);

  // Lautan utama (warna diperbarui otomatis per pulau)
  const oceanMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  scene.add(ocean);
  const islandAmbient = createIslandAmbient({ scene, oceanMesh: ocean });

  // State pulau aktif dinamis (termasuk 2 pulau tetangga melingkar Nusantara)
  let activeIslandConfig = getActiveIslandConfig(DEFAULT_ISLAND_ID);
  let lastHouseIdentity = { nama: '', warnaTembok: '', emblemEmoji: '' };
  let dynamicRoot = null;
  let dynamicFloatingSprites = [];
  let activeCompassCrystal = null;
  let activeHarborBoat = null;
  let activeRumahWallMat = null;
  let activeRumahLabelSprite = null;
  let activeRumahLandmark = null;
  let activePapuaVoidGateLabelSprite = null;
  let activePapuaVoidGateLandmark = null;
  let lastPapuaVoidGateStatus = { stage: 'anomalies', foundCount: 0 };
  let clickableTargets = [];
  let hoveredBuilding = null;

  function applyIslandAtmosphere(islandCfg = activeIslandConfig) {
    const p = islandCfg.palette;
    scene.background.setHex(p.skyHex);
    scene.fog.color.setHex(p.fogHex);
    scene.fog.near = 46;
    scene.fog.far = 122;

    hemiLight.color.setHex(p.hemiSkyHex);
    hemiLight.groundColor.setHex(p.hemiGroundHex);
    hemiLight.intensity = 0.92;

    ambientLight.color.setHex(0xffffff);
    ambientLight.intensity = 0.45;

    sunLight.color.setHex(p.sunHex);
    sunLight.intensity = 1.15;

    (islandAmbient.oceanMaterial || oceanMat).color.setHex(p.oceanHex);
  }

  function rebuildIslandGeometry(islandCfg) {
    clearHover();
    if (dynamicRoot) {
      scene.remove(dynamicRoot);
      disposeObjectTree(dynamicRoot);
      dynamicRoot = null;
    }

    dynamicRoot = new THREE.Group();
    dynamicFloatingSprites = [];
    activeCompassCrystal = null;
    activeHarborBoat = null;
    activeRumahWallMat = null;
    activeRumahLabelSprite = null;
    activeRumahLandmark = null;
    activePapuaVoidGateLabelSprite = null;
    activePapuaVoidGateLandmark = null;

    const p = islandCfg.palette;
    const rotRad = islandCfg.contourRotation || 0;
    const sx = islandCfg.contourScale?.x ?? 1;
    const sz = islandCfg.contourScale?.z ?? 1;
    const isArchipelago = islandCfg.layoutMode === 'archipelago-4';
    const isElements5 = islandCfg.layoutMode === 'elements-5';
    const isPapuaGame = islandCfg.layoutMode === 'papua-game';
    const isMultiIslet = isArchipelago || isElements5;
    const landmarks = isElements5
      ? islandCfg.landmarks
      : islandCfg.landmarks.slice(0, MAX_LANDMARKS_PER_ISLAND);

    if (isArchipelago) {
      // FORMAT KHUSUS KEPULAUAN NUSA TENGGARA (v2.1):
      // Gugusan 4 pulau kecil terpisah oleh hamparan air laut + jalur cahaya bintang penghubung di atas laut
      const cosmosStars = createStaticStarField(210, 125, 7771);
      cosmosStars.visible = true;
      dynamicRoot.add(cosmosStars);

      // Bangun 4 pulau kecil organik yang terpisah jelas oleh air laut di masing-masing koordinat landmark
      landmarks.forEach((landmark, idx) => {
        const lx = landmark.quadrantPos.x;
        const lz = landmark.quadrantPos.z;
        const isletRot = idx * 0.78 + 0.25;

        const isletGroup = new THREE.Group();
        isletGroup.position.set(lx, 0, lz);

        // Cincin laguna bercahaya di sekitar pulau kecil
        const lagoonShape = createOrganicShape(SMALL_ISLET_CONTOUR, 1.24, 1.24, isletRot);
        const lagoonGeom = new THREE.ShapeGeometry(lagoonShape, 7);
        lagoonGeom.rotateX(-Math.PI / 2);
        const isletLagoon = new THREE.Mesh(
          lagoonGeom,
          new THREE.MeshBasicMaterial({
            color: landmark.isletLagoonHex || p.lagoonHex,
            transparent: true,
            opacity: 0.42,
          })
        );
        isletLagoon.position.y = -0.43;
        isletGroup.add(isletLagoon);

        // Tepian pantai/batuan pulau kecil
        isletGroup.add(
          createExtrudedTerrain(SMALL_ISLET_CONTOUR, {
            depth: 0.44,
            scaleX: 1.06,
            scaleZ: 1.06,
            rotRad: isletRot,
            color: landmark.isletBeachHex || p.beachHex,
            y: -0.34,
            curveSegments: 6,
          })
        );

        // Daratan utama pulau kecil
        isletGroup.add(
          createExtrudedTerrain(SMALL_ISLET_CONTOUR, {
            depth: 0.36,
            scaleX: 0.88,
            scaleZ: 0.88,
            rotRad: isletRot,
            color: landmark.isletLandHex || p.landHex,
            y: 0.02,
            curveSegments: 6,
          })
        );

        // Batuan & kristal kecil dekoratif di tepian pulau
        [
          [-3.8, 2.2, 0.38],
          [3.9, -2.4, 0.42],
        ].forEach(([rx, rz, rr]) => {
          isletGroup.add(createRock(rx, rz, rr, 0.28));
        });

        dynamicRoot.add(isletGroup);
      });

      // Kabut cahaya / nebula kosmos sangat tipis & lembut di atas perairan antara 4 pulau (v2.2)
      // Menggunakan tekstur gradasi radial alpha lembut tanpa tepi tegas dan tanpa garis penghubung kaku
      const coreMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(167, 139, 250, 0.24)',
        midRgba: 'rgba(56, 189, 248, 0.12)',
        outerRgba: 'rgba(192, 132, 252, 0.03)',
      });
      const cyanMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(56, 189, 248, 0.2)',
        midRgba: 'rgba(129, 140, 248, 0.1)',
        outerRgba: 'rgba(56, 189, 248, 0.02)',
      });
      const magentaMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(232, 121, 249, 0.19)',
        midRgba: 'rgba(139, 92, 246, 0.09)',
        outerRgba: 'rgba(99, 102, 241, 0.02)',
      });

      const addSoftSeaMistLayer = ({ x, y, z, width, depth, rotY = 0, tex, opacity = 0.72 }) => {
        const mistMat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mistMat);
        mistPlane.rotation.x = -Math.PI / 2;
        mistPlane.rotation.z = rotY;
        mistPlane.position.set(x, y, z);
        dynamicRoot.add(mistPlane);
      };

      // Selubung kabut kosmos utama yang menyebar halus di perairan tengah gugusan
      addSoftSeaMistLayer({
        x: 0,
        y: -0.34,
        z: 0,
        width: 34,
        depth: 32,
        rotY: 0.22,
        tex: coreMistTex,
        opacity: 0.75,
      });

      // 4 selubung nebula tipis menyebar lembut di celah laut antar-pulau (tanpa bentuk garis lurus)
      [
        { x: -6.2, y: -0.29, z: -2.4, width: 20, depth: 18, rotY: 0.5, tex: cyanMistTex, opacity: 0.65 },
        { x: 6.4, y: -0.27, z: -1.8, width: 21, depth: 17, rotY: -0.4, tex: magentaMistTex, opacity: 0.62 },
        { x: -2.2, y: -0.25, z: 6.4, width: 22, depth: 16, rotY: 0.85, tex: magentaMistTex, opacity: 0.58 },
        { x: 2.6, y: -0.23, z: -6.6, width: 22, depth: 16, rotY: -0.7, tex: cyanMistTex, opacity: 0.6 },
      ].forEach(addSoftSeaMistLayer);

      // Pelampung Kompas Bintang mengambang di tengah perairan (tanpa daratan tengah agar 4 pulau 100% terpisah air)
      const seaCompassRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.14, 6, 22),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.72,
        })
      );
      seaCompassRing.rotation.x = Math.PI / 2;
      seaCompassRing.position.set(0, -0.22, 0);
      dynamicRoot.add(seaCompassRing);

      activeCompassCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.54, 0),
        new THREE.MeshStandardMaterial({
          color: p.crystalHex,
          emissive: p.crystalHex,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        })
      );
      activeCompassCrystal.position.set(0, GROUND_Y + 0.96, 0);
      dynamicRoot.add(activeCompassCrystal);
    } else if (isElements5) {
      // FORMAT KHUSUS PULAU MALUKU — PANCA DIMENSI ELEMEN (v2.3):
      // Gugusan 5 pulau mistis terpisah di atas air (4 penjuru elemen + 1 pusat Eter/Andromeda)
      // dihubungkan HANYA dengan kabut cahaya/nebula tipis radial (0 garis kaku THREE.Line).
      const elementStars = createStaticStarField(220, 130, 8831);
      elementStars.visible = true;
      dynamicRoot.add(elementStars);

      landmarks.forEach((landmark, idx) => {
        const lx = landmark.quadrantPos.x;
        const lz = landmark.quadrantPos.z;
        const isCenter = lx === 0 && lz === 0;
        const isletScale = isCenter ? 0.96 : 0.88;
        const isletRot = idx * 0.65 + 0.18;

        const isletGroup = new THREE.Group();
        isletGroup.position.set(lx, 0, lz);

        // Cincin laguna mistis berpendar sesuai warna elemennya
        const lagoonShape = createOrganicShape(
          SMALL_ISLET_CONTOUR,
          1.26 * isletScale,
          1.26 * isletScale,
          isletRot
        );
        const lagoonGeom = new THREE.ShapeGeometry(lagoonShape, 7);
        lagoonGeom.rotateX(-Math.PI / 2);
        const isletLagoon = new THREE.Mesh(
          lagoonGeom,
          new THREE.MeshBasicMaterial({
            color: landmark.isletLagoonHex || p.lagoonHex,
            transparent: true,
            opacity: isCenter ? 0.5 : 0.44,
          })
        );
        isletLagoon.position.y = -0.43;
        isletGroup.add(isletLagoon);

        // Cincin cahaya tipis melingkari pulau mistis di atas permukaan air
        const auraRing = new THREE.Mesh(
          new THREE.TorusGeometry(5.65 * isletScale, 0.11, 6, 26),
          new THREE.MeshStandardMaterial({
            color: landmark.isletLagoonHex || p.crystalHex,
            emissive: landmark.isletLagoonHex || p.crystalHex,
            emissiveIntensity: 0.72,
            transparent: true,
            opacity: 0.7,
          })
        );
        auraRing.rotation.x = Math.PI / 2;
        auraRing.position.y = -0.28;
        isletGroup.add(auraRing);

        isletGroup.add(
          createExtrudedTerrain(SMALL_ISLET_CONTOUR, {
            depth: 0.44,
            scaleX: 1.04 * isletScale,
            scaleZ: 1.04 * isletScale,
            rotRad: isletRot,
            color: landmark.isletBeachHex || p.beachHex,
            y: -0.34,
            curveSegments: 6,
          })
        );

        isletGroup.add(
          createExtrudedTerrain(SMALL_ISLET_CONTOUR, {
            depth: 0.36,
            scaleX: 0.86 * isletScale,
            scaleZ: 0.86 * isletScale,
            rotRad: isletRot,
            color: landmark.isletLandHex || p.landHex,
            y: 0.02,
            curveSegments: 6,
          })
        );

        dynamicRoot.add(isletGroup);
      });

      // Kabut cahaya elemen/nebula sangat tipis & menyebar di perairan antar-5 pulau (0 garis kaku)
      const etherMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(192, 132, 252, 0.25)',
        midRgba: 'rgba(99, 102, 241, 0.12)',
        outerRgba: 'rgba(168, 85, 247, 0.025)',
      });
      const earthMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(245, 158, 11, 0.2)',
        midRgba: 'rgba(217, 119, 6, 0.09)',
        outerRgba: 'rgba(180, 83, 9, 0.02)',
      });
      const waterMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(34, 211, 238, 0.22)',
        midRgba: 'rgba(14, 165, 233, 0.1)',
        outerRgba: 'rgba(6, 182, 212, 0.02)',
      });
      const fireMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(251, 113, 133, 0.2)',
        midRgba: 'rgba(249, 115, 22, 0.1)',
        outerRgba: 'rgba(239, 68, 68, 0.02)',
      });
      const windMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(226, 232, 240, 0.22)',
        midRgba: 'rgba(125, 211, 252, 0.1)',
        outerRgba: 'rgba(148, 163, 184, 0.02)',
      });

      const addElementMistLayer = ({ x, y, z, width, depth, rotY = 0, tex, opacity = 0.68 }) => {
        const mistMat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const mistPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mistMat);
        mistPlane.rotation.x = -Math.PI / 2;
        mistPlane.rotation.z = rotY;
        mistPlane.position.set(x, y, z);
        dynamicRoot.add(mistPlane);
      };

      [
        { x: 0, y: -0.35, z: 0, width: 34, depth: 34, rotY: 0.3, tex: etherMistTex, opacity: 0.72 },
        { x: 0, y: -0.3, z: -8.6, width: 18, depth: 18, rotY: 0.2, tex: earthMistTex, opacity: 0.62 },
        { x: 8.8, y: -0.28, z: 0, width: 18, depth: 18, rotY: -0.4, tex: waterMistTex, opacity: 0.64 },
        { x: 0, y: -0.26, z: 8.6, width: 18, depth: 18, rotY: 0.7, tex: fireMistTex, opacity: 0.62 },
        { x: -8.8, y: -0.24, z: 0, width: 18, depth: 18, rotY: -0.6, tex: windMistTex, opacity: 0.62 },
      ].forEach(addElementMistLayer);
    } else if (isPapuaGame) {
      // FORMAT KHUSUS PULAU PAPUA — PULAU KHUSUS GAME & KAWAH PURBA (v2.5):
      // Pegunungan mistis, kawah purba bercahaya di tengah, & kabut cahaya radial lembut (0 THREE.Line kaku)
      const papuaStars = createStaticStarField(210, 128, 9413);
      papuaStars.visible = true;
      dynamicRoot.add(papuaStars);

      const lagoonShape = createOrganicShape(BASE_ORGANIC_CONTOUR, 1.2 * sx, 1.2 * sz, rotRad);
      const lagoonGeom = new THREE.ShapeGeometry(lagoonShape, 8);
      lagoonGeom.rotateX(-Math.PI / 2);
      const lagoon = new THREE.Mesh(
        lagoonGeom,
        new THREE.MeshBasicMaterial({ color: p.lagoonHex, transparent: true, opacity: 0.36 })
      );
      lagoon.position.y = -0.43;
      dynamicRoot.add(lagoon);

      dynamicRoot.add(
        createExtrudedTerrain(BASE_ORGANIC_CONTOUR, {
          depth: 0.5,
          scaleX: 1.06 * sx,
          scaleZ: 1.06 * sz,
          rotRad,
          color: p.beachHex,
          y: -0.34,
        })
      );

      dynamicRoot.add(
        createExtrudedTerrain(BASE_ORGANIC_CONTOUR, {
          depth: 0.4,
          scaleX: 0.94 * sx,
          scaleZ: 0.93 * sz,
          rotRad,
          color: p.landHex,
          y: 0.02,
        })
      );

      // Rangkaian puncak pegunungan mistis khas Papua di tepi utara, barat, & timur (tidak menghalangi 4 landmark)
      const peakMat = new THREE.MeshLambertMaterial({ color: p.hillHex });
      const snowCapMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      [
        [0, -15.6, 3.8, 3.6, true],
        [-5.2, -14.8, 2.7, 2.6, false],
        [5.4, -14.6, 2.9, 2.9, true],
        [-18.6, -1.2, 3.3, 3.1, true],
        [-17.2, 4.6, 2.4, 2.1, false],
        [18.8, -0.8, 3.4, 3.2, true],
        [17.4, 4.8, 2.5, 2.2, false],
        [0, 15.6, 2.8, 1.9, false],
      ].forEach(([mx, mz, mr, mh, hasCap]) => {
        const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), peakMat);
        peak.position.set(mx, GROUND_Y + mh * 0.44, mz);
        dynamicRoot.add(peak);
        if (hasCap) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.36, mh * 0.32, 6), snowCapMat);
          cap.position.set(mx, GROUND_Y + mh * 0.78, mz);
          dynamicRoot.add(cap);
        }
      });

      // Kawah purba mistis di jantung pulau dengan cincin batu & kristal pemandu melayang
      const craterOuter = new THREE.Mesh(
        new THREE.TorusGeometry(4.1, 0.62, 8, 20),
        new THREE.MeshLambertMaterial({ color: 0x1e293b })
      );
      craterOuter.rotation.x = Math.PI / 2;
      craterOuter.position.set(0, GROUND_Y + 0.12, 0);
      dynamicRoot.add(craterOuter);

      const craterPool = new THREE.Mesh(
        new THREE.CylinderGeometry(3.6, 3.4, 0.14, 18),
        new THREE.MeshStandardMaterial({
          color: 0x0f766e,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.72,
          roughness: 0.2,
        })
      );
      craterPool.position.set(0, GROUND_Y + 0.04, 0);
      dynamicRoot.add(craterPool);

      const runeRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.9, 0.09, 6, 28),
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.82,
          transparent: true,
          opacity: 0.78,
        })
      );
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.set(0, GROUND_Y + 0.36, 0);
      dynamicRoot.add(runeRing);

      activeCompassCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.68, 0),
        new THREE.MeshStandardMaterial({
          color: 0x5eead4,
          emissive: 0x14b8a6,
          emissiveIntensity: 0.92,
          roughness: 0.18,
        })
      );
      activeCompassCrystal.position.set(0, GROUND_Y + 1.35, 0);
      dynamicRoot.add(activeCompassCrystal);

      // Kabut cahaya radial lembut (0 THREE.Line kaku) menyelimuti kawah & 4 zona game
      const tealMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(45, 212, 191, 0.26)',
        midRgba: 'rgba(16, 185, 129, 0.12)',
        outerRgba: 'rgba(15, 118, 110, 0.025)',
      });
      const crimsonMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(244, 63, 94, 0.22)',
        midRgba: 'rgba(225, 29, 72, 0.1)',
        outerRgba: 'rgba(159, 18, 57, 0.02)',
      });
      const goldMistTex = createSoftCosmosMistTexture({
        innerRgba: 'rgba(251, 191, 36, 0.22)',
        midRgba: 'rgba(245, 158, 11, 0.1)',
        outerRgba: 'rgba(217, 119, 6, 0.02)',
      });

      const addPapuaMist = ({ x, y, z, width, depth, rotY = 0, tex, opacity = 0.68 }) => {
        const mistMat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mistMat);
        plane.rotation.x = -Math.PI / 2;
        plane.rotation.z = rotY;
        plane.position.set(x, y, z);
        dynamicRoot.add(plane);
      };

      [
        { x: 0, y: GROUND_Y + 0.18, z: 0, width: 24, depth: 24, rotY: 0.2, tex: tealMistTex, opacity: 0.72 },
        { x: -10.2, y: GROUND_Y + 0.22, z: 9.2, width: 12, depth: 12, rotY: 0.5, tex: tealMistTex, opacity: 0.56 },
        { x: 10.2, y: GROUND_Y + 0.22, z: -9.2, width: 12, depth: 12, rotY: -0.3, tex: tealMistTex, opacity: 0.52 },
        { x: 10.2, y: GROUND_Y + 0.24, z: 9.2, width: 12, depth: 12, rotY: 0.6, tex: crimsonMistTex, opacity: 0.56 },
        { x: -10.2, y: GROUND_Y + 0.24, z: -9.2, width: 12, depth: 12, rotY: -0.5, tex: goldMistTex, opacity: 0.56 },
      ].forEach(addPapuaMist);

      // Pepohonan rimba gelap & bebatuan purba di tepian pulau
      [
        [-15.2, -5.6, 1.05],
        [-14.6, 2.2, 0.96],
        [15.4, -5.2, 1.04],
        [14.8, 2.4, 0.94],
        [-4.2, 13.6, 0.9],
        [4.4, 13.8, 0.92],
      ].forEach(([tx, tz, ts]) => {
        dynamicRoot.add(createPineTree(tx, tz, ts, p.treePrimaryHex, p.treeSecondaryHex));
      });

      [
        [-6.2, -2.8, 0.62],
        [6.4, -2.4, 0.58],
        [-5.8, 4.4, 0.54],
        [6.0, 4.2, 0.6],
      ].forEach(([rx, rz, rr]) => dynamicRoot.add(createRock(rx, rz, rr, GROUND_Y + 0.04)));
    } else {
      // 1. Laguna, pantai berpasir, & daratan utama (Format 1 Pulau Utuh untuk Bali, Jawa, Kalimantan, Sulawesi)
      const lagoonShape = createOrganicShape(BASE_ORGANIC_CONTOUR, 1.18 * sx, 1.18 * sz, rotRad);
      const lagoonGeom = new THREE.ShapeGeometry(lagoonShape, 8);
      lagoonGeom.rotateX(-Math.PI / 2);
      const lagoon = new THREE.Mesh(
        lagoonGeom,
        new THREE.MeshBasicMaterial({ color: p.lagoonHex, transparent: true, opacity: 0.44 })
      );
      lagoon.position.y = -0.43;
      dynamicRoot.add(lagoon);

      dynamicRoot.add(
        createExtrudedTerrain(BASE_ORGANIC_CONTOUR, {
          depth: 0.48,
          scaleX: 1.05 * sx,
          scaleZ: 1.05 * sz,
          rotRad,
          color: p.beachHex,
          y: -0.34,
        })
      );

      dynamicRoot.add(
        createExtrudedTerrain(BASE_ORGANIC_CONTOUR, {
          depth: 0.36,
          scaleX: 0.92 * sx,
          scaleZ: 0.91 * sz,
          rotRad,
          color: p.landHex,
          y: 0.02,
        })
      );

      // Bukit ringan di tepian agar terasa organik tanpa menghalangi 4 kuadran landmark
      const hillMat = new THREE.MeshLambertMaterial({ color: p.hillHex });
      const hillHeightMult = islandCfg.decorStyle === 'highland-kalimantan' ? 1.55 : 1.0;
      [
        [0, -15.2, 3.3, 0.65 * hillHeightMult],
        [16.8, 0, 2.8, 0.5 * hillHeightMult],
        [-16.8, 0, 3.0, 0.55 * hillHeightMult],
      ].forEach(([hx, hz, hr, hh]) => {
        const hill = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.6, hr, hh, 10), hillMat);
        hill.position.set(hx, GROUND_Y + hh * 0.35, hz);
        dynamicRoot.add(hill);
      });

      // 2. Plaza Kompas Pusat + 4 Jalur Diagonal menuju 4 Kuadran Landmark
      const roadMat = new THREE.MeshLambertMaterial({ color: p.roadHex });
      const centerPlaza = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.12, 16), roadMat);
      centerPlaza.position.set(0, GROUND_Y + 0.04, 0);
      dynamicRoot.add(centerPlaza);

      const centerRing = new THREE.Mesh(
        new THREE.CircleGeometry(2.15, 28),
        new THREE.MeshBasicMaterial({
          map: createCompassRoseTexture(p.accentHex || '#38bdf8'),
          transparent: true,
          depthWrite: false,
        })
      );
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.set(0, GROUND_Y + 0.12, 0);
      dynamicRoot.add(centerRing);

      const compassBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.54, 0.48, 8),
        new THREE.MeshLambertMaterial({ color: 0x64748b })
      );
      compassBase.position.set(0, GROUND_Y + 0.3, 0);
      dynamicRoot.add(compassBase);

      activeCompassCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({
          color: p.crystalHex,
          emissive: p.crystalHex,
          emissiveIntensity: 0.65,
          roughness: 0.2,
        })
      );
      activeCompassCrystal.position.set(0, GROUND_Y + 0.96, 0);
      dynamicRoot.add(activeCompassCrystal);

      // 2 Jalur silang diagonal rapi ke 4 kuadran
      [Math.PI / 4, -Math.PI / 4].forEach((angle) => {
        const diagRoad = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 25.5), roadMat);
        diagRoad.position.set(0, GROUND_Y + 0.03, 0);
        diagRoad.rotation.y = angle;
        dynamicRoot.add(diagRoad);
      });

      // Jalur selatan menuju dermaga pantai
      const beachPath = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.06, 15.2),
        new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
      );
      beachPath.position.set(0, GROUND_Y + 0.01, 9.6);
      dynamicRoot.add(beachPath);

      // Lampu jalan hangat di sekitar plaza
      [
        [-3.1, 3.1],
        [3.1, 3.1],
        [3.1, -3.1],
        [-3.1, -3.1],
      ].forEach(([lx, lz]) => dynamicRoot.add(createPathLamp(lx, lz, p.crystalHex)));

      // 3. Dermaga selatan & perahu + pepohonan & batuan tepian
      const { group: harborGroup, boat } = createHarborDockAndBoat();
      activeHarborBoat = boat;
      dynamicRoot.add(harborGroup);

      const decorTrees = [
        [-15.8, -3.2, 1.0, 'pine'],
        [-15.2, 3.6, 0.95, 'round'],
        [15.8, -3.0, 1.02, 'round'],
        [15.4, 3.5, 0.92, 'pine'],
        [-3.8, -14.8, 0.95, 'pine'],
        [3.8, -14.6, 0.95, 'round'],
        [-5.4, 14.5, 0.9, 'round'],
        [5.4, 14.5, 0.92, 'pine'],
      ];
      decorTrees.forEach(([tx, tz, ts, kind]) => {
        dynamicRoot.add(
          kind === 'pine'
            ? createPineTree(tx, tz, ts, p.treePrimaryHex, p.treeSecondaryHex)
            : createRoundTree(tx, tz, ts, p.treeSecondaryHex)
        );
      });

      [
        [-18.2, 6.2, 0.62],
        [18.2, 6.4, 0.58],
        [-17.4, -7.2, 0.56],
        [17.6, -7.0, 0.6],
      ].forEach(([rx, rz, rr]) => dynamicRoot.add(createRock(rx, rz, rr, 0.14)));
    }

    // Banner identitas pulau melayang di atas pusat pulau / lautan bintang (dilengkapi lambang induk permanen v2.7.0)
    const islandSymbol = getIslandSymbol(islandCfg.id);
    const islandBannerSprite = createLabelSprite({
      emoji: islandSymbol?.icon || islandCfg.emoji,
      title: islandCfg.name,
      subtitle: isElements5
        ? `${islandSymbol.keyword} • Panca Dimensi (${islandCfg.landmarks.length})`
        : isArchipelago
          ? `${islandSymbol.keyword} • 4 Pulau Kosmos`
          : isPapuaGame
            ? `${islandSymbol.keyword} • Pulau Khusus Game`
            : `${islandSymbol.keyword} • ${islandCfg.regionTag}`,
      accentHex: islandSymbol?.accentHex || p.accentHex,
      symbol: islandSymbol,
      badgeShape: 'shield',
    });
    const bannerBaseY = isElements5 ? GROUND_Y + 6.9 : GROUND_Y + 2.75;
    islandBannerSprite.position.set(0, bannerBaseY, 0);
    islandBannerSprite.scale.set(isMultiIslet ? 5.2 : 4.8, isMultiIslet ? 1.42 : 1.32, 1);
    islandBannerSprite.userData.baseY = bannerBaseY;
    islandBannerSprite.userData.phase = 0.6;
    dynamicRoot.add(islandBannerSprite);
    dynamicFloatingSprites.push(islandBannerSprite);

    // 4. Render Landmark 3D interaktif sesuai konfigurasi pulau (4 kuadran atau 5 pulau elemen Maluku)
    const landmarkGroups = [];

    landmarks.forEach((landmark, idx) => {
      const group = new THREE.Group();
      group.position.set(landmark.quadrantPos.x, GROUND_Y, landmark.quadrantPos.z);

      const { model, rumahWallMat } = buildLandmarkModel(landmark, lastHouseIdentity);
      group.add(model);

      // Hitbox sentuh luas ramah jari untuk gugusan pulau terpisah (NTT 4 pulau & Maluku 5 dimensi)
      if (isMultiIslet) {
        const tapHitbox = new THREE.Mesh(
          new THREE.CylinderGeometry(4.4, 5.0, 5.0, 10),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          })
        );
        tapHitbox.position.set(0, 2.2, 0);
        tapHitbox.userData.isHitbox = true;
        group.add(tapHitbox);
      }

      const isRumahUtama = landmark.id === 'rumah-utama';
      const spotSymbol = getSpotSymbol(landmark.id);
      const symbolPrefix = spotSymbol ? `${spotSymbol.keyword} • ` : '';
      const labelTitle = landmark.locked ? `🔒 ${landmark.name}` : landmark.name;
      const labelSub =
        isRumahUtama && lastHouseIdentity.nama
          ? `${symbolPrefix}${landmark.direction} • ${String(lastHouseIdentity.nama).slice(0, 20)}`
          : `${symbolPrefix}${landmark.direction} • ${landmark.subtitle}`;

      const labelSprite = createLabelSprite({
        emoji:
          spotSymbol?.icon ||
          (isRumahUtama && lastHouseIdentity.emblemEmoji ? lastHouseIdentity.emblemEmoji : landmark.emoji),
        title: labelTitle,
        subtitle: labelSub,
        accentHex: spotSymbol?.accentHex || landmark.accentHex,
        symbol: spotSymbol,
        badgeShape: 'circle',
      });
      const labelY = isMultiIslet ? 4.35 : 3.85;
      labelSprite.position.set(0, labelY, 0);
      labelSprite.userData.baseY = labelY;
      labelSprite.userData.phase = idx * 1.45;
      group.add(labelSprite);
      dynamicFloatingSprites.push(labelSprite);

      if (isRumahUtama) {
        activeRumahWallMat = rumahWallMat;
        activeRumahLabelSprite = labelSprite;
        activeRumahLandmark = landmark;
      }
      if (landmark.id === 'papua-benteng-hunter') {
        activePapuaVoidGateLabelSprite = labelSprite;
        activePapuaVoidGateLandmark = landmark;
      }

      registerLandmarkGroup(group, landmark);
      dynamicRoot.add(group);
      landmarkGroups.push(group);
    });

    if (activePapuaVoidGateLabelSprite && activePapuaVoidGateLandmark) {
      applyPapuaVoidGateLabelTexture(lastPapuaVoidGateStatus);
    }

    // 5. Render 2 Pulau Tetangga Melingkar Nusantara di Sisi Kiri (next) & Sisi Kanan (prev)
    const { next: leftNeighborCfg, prev: rightNeighborCfg } = getNeighborIslands(islandCfg.id);
    const leftNeighborGroup = buildNeighborIsland(
      {
        islandCfg: leftNeighborCfg,
        direction: 'next',
        side: 'left',
        x: -36.5,
        z: 2.0,
        landmarkKind: 'archive',
      },
      dynamicFloatingSprites
    );
    const rightNeighborGroup = buildNeighborIsland(
      {
        islandCfg: rightNeighborCfg,
        direction: 'prev',
        side: 'right',
        x: 36.5,
        z: -2.0,
        landmarkKind: 'lighthouse',
      },
      dynamicFloatingSprites
    );
    dynamicRoot.add(leftNeighborGroup);
    dynamicRoot.add(rightNeighborGroup);
    dynamicRoot.add(createIslandOutdoorFill(islandCfg));

    scene.add(dynamicRoot);
    clickableTargets = [...landmarkGroups, leftNeighborGroup, rightNeighborGroup];
  }

  function setActiveIsland(islandId) {
    const nextCfg = getActiveIslandConfig(islandId);
    const changed = !dynamicRoot || nextCfg.id !== activeIslandConfig.id;
    activeIslandConfig = nextCfg;
    if (changed) {
      rebuildIslandGeometry(activeIslandConfig);
    }
    applyIslandAtmosphere(activeIslandConfig);
    return activeIslandConfig;
  }

  // Bangun pulau default pertama kali (Pulau Bali)
  rebuildIslandGeometry(activeIslandConfig);
  applyIslandAtmosphere(activeIslandConfig);

  // 5. Kontrol Orbit Kamera Pulau + Zoom Halus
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

  const activePointers = new Map();
  let primaryPointerId = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let prevPinchDist = null;
  let isDragging = false;
  let hadMultiTouch = false;

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  function findBuildingGroup(obj) {
    let cur = obj;
    while (cur) {
      if (cur.userData?.landmark || cur.userData?.neighborIsland) return cur;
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
        if (hoveredBuilding.userData?.landmark) {
          hoveredBuilding.scale.set(1.07, 1.07, 1.07);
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

    if (hitGroup?.userData?.landmark) {
      const clickedLandmark = hitGroup.userData.landmark;
      clearHover();
      if (typeof onSelectLandmark === 'function') {
        onSelectLandmark(clickedLandmark, activeIslandConfig);
      } else if (
        clickedLandmark.action?.type === 'territory' &&
        typeof onSelectTerritory === 'function'
      ) {
        onSelectTerritory(clickedLandmark.action.territoryId);
      }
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

  function resetIslandAtmosphere() {
    applyIslandAtmosphere(activeIslandConfig);
  }

  function applyPapuaVoidGateLabelTexture({ stage = 'anomalies', foundCount = 0 } = {}) {
    if (!activePapuaVoidGateLabelSprite?.material || !activePapuaVoidGateLandmark) return;
    const isUnlocked = stage === 'void_gate_unlocked';
    const isStage2 = stage === 'treasure_hunt';
    const clampedCount = Math.max(0, Math.min(13, Number(foundCount) || 0));

    const prevMap = activePapuaVoidGateLabelSprite.material.map;
    const gateSymbol = getSpotSymbol(activePapuaVoidGateLandmark.id);
    const gatePrefix = gateSymbol ? `${gateSymbol.keyword} • ` : '';
    activePapuaVoidGateLabelSprite.material.map = createIslandLabelTexture({
      emoji: gateSymbol?.icon || activePapuaVoidGateLandmark.emoji,
      title: isUnlocked
        ? `🔓 ${activePapuaVoidGateLandmark.name}`
        : `🔒 ${activePapuaVoidGateLandmark.name}`,
      subtitle: isUnlocked
        ? `${gatePrefix}TERBUKA • Klik Masuk Tahap 3`
        : isStage2
          ? `${gatePrefix}Tahap 2 • Klaim Harta Karun`
          : `${gatePrefix}Tahap 1 • ${clampedCount}/13 Anomali`,
      accentHex: isUnlocked ? '#ef4444' : isStage2 ? '#fbbf24' : activePapuaVoidGateLandmark.accentHex,
      symbol: gateSymbol,
      badgeShape: 'circle',
    });
    activePapuaVoidGateLabelSprite.material.needsUpdate = true;
    prevMap?.dispose();
  }

  function setPapuaVoidGateStatus({ stage = 'anomalies', foundCount = 0 } = {}) {
    const nextStage = String(stage || 'anomalies');
    const nextCount = Math.max(0, Math.min(13, Number(foundCount) || 0));
    const unchanged =
      lastPapuaVoidGateStatus.stage === nextStage &&
      lastPapuaVoidGateStatus.foundCount === nextCount;
    lastPapuaVoidGateStatus = { stage: nextStage, foundCount: nextCount };
    if (!unchanged || activePapuaVoidGateLabelSprite) {
      applyPapuaVoidGateLabelTexture(lastPapuaVoidGateStatus);
    }
  }

  function applyIslandTheme({ nama, warnaTembok, emblemEmoji } = {}) {
    lastHouseIdentity = {
      nama: nama || '',
      warnaTembok: warnaTembok || '',
      emblemEmoji: emblemEmoji || '',
    };
    resetIslandAtmosphere();

    if (activeRumahWallMat && warnaTembok) {
      activeRumahWallMat.color.set(warnaTembok);
    }
    if (activeRumahLabelSprite?.material && activeRumahLandmark) {
      const prevMap = activeRumahLabelSprite.material.map;
      const rumahSymbol = getSpotSymbol(activeRumahLandmark.id);
      const rumahPrefix = rumahSymbol ? `${rumahSymbol.keyword} • ` : '';
      activeRumahLabelSprite.material.map = createIslandLabelTexture({
        emoji: rumahSymbol?.icon || emblemEmoji || activeRumahLandmark.emoji,
        title: activeRumahLandmark.name,
        subtitle: `${rumahPrefix}${activeRumahLandmark.direction} • ${String(nama || activeRumahLandmark.subtitle).slice(0, 20)}`,
        accentHex: rumahSymbol?.accentHex || activeRumahLandmark.accentHex,
        symbol: rumahSymbol,
        badgeShape: 'circle',
      });
      activeRumahLabelSprite.material.needsUpdate = true;
      prevMap?.dispose();
    }
  }

  function update(elapsedTime, delta = 0.016, { isIdle = false } = {}) {
    const dt = Math.min(delta, 0.1);
    islandAmbient.update(elapsedTime, delta, { isIdle });
    const smoothAlpha = 1 - Math.exp(-10 * dt);

    azimuth += (targetAzimuth - azimuth) * smoothAlpha;
    polar += (targetPolar - polar) * smoothAlpha;
    radius += (targetRadius - radius) * smoothAlpha;
    applyCameraTransform();

    if (activeCompassCrystal) {
      activeCompassCrystal.rotation.y = elapsedTime * 0.9;
      activeCompassCrystal.position.y = GROUND_Y + 0.96 + Math.sin(elapsedTime * 2.1) * 0.09;
    }

    if (activeHarborBoat) {
      activeHarborBoat.position.y = -0.25 + Math.sin(elapsedTime * 1.8) * 0.05;
      activeHarborBoat.rotation.z = Math.sin(elapsedTime * 1.4) * 0.04;
    }

    for (const sprite of dynamicFloatingSprites) {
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
    if (dynamicRoot) {
      disposeObjectTree(dynamicRoot);
    }
    islandAmbient.dispose();
  }

  return {
    scene,
    camera,
    getActiveIslandConfig: () => activeIslandConfig,
    setActiveIsland,
    applyIslandTheme,
    setPapuaVoidGateStatus,
    resetIslandAtmosphere,
    resetOrbit,
    zoomIn,
    zoomOut,
    clearHover,
    update,
    dispose,
  };
}
