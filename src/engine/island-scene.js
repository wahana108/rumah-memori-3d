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
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 2.05, 2.55),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
      );
      body.position.y = 1.14;
      model.add(body);

      [-0.85, -0.28, 0.28, 0.85].forEach((px) => {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.12, 1.8, 8),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
        );
        pillar.position.set(px, 1.04, 1.42);
        model.add(pillar);
      });

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.0, 1.45, 4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.65 })
      );
      roof.position.y = 2.86;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1, 0.88);
      model.add(roof);

      const bell = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.58, 0.58),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.5 })
      );
      bell.position.y = 3.55;
      model.add(bell);
      break;
    }

    case 'balai': {
      // Gazebo Balai Latihan & Meditasi dengan kolam ketenangan
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.9, 0.36, 6),
        new THREE.MeshStandardMaterial({ color: 0xd6bfa2, roughness: 0.8 })
      );
      deck.position.set(-0.3, 0.3, -0.15);
      model.add(deck);

      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 1.72, 6),
          new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.75 })
        );
        post.position.set(-0.3 + Math.cos(angle) * 1.42, 1.28, -0.15 + Math.sin(angle) * 1.42);
        model.add(post);
      }

      const gazeboRoof = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 1.25, 6),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.7 })
      );
      gazeboRoof.position.set(-0.3, 2.72, -0.15);
      model.add(gazeboRoof);

      const pond = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.05, 0.08, 12),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x0891b2,
          emissiveIntensity: 0.3,
        })
      );
      pond.position.set(1.42, 0.2, 1.0);
      model.add(pond);
      break;
    }

    case 'pasar': {
      const baseBody = new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 1.55, 2.45),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 })
      );
      baseBody.position.set(0, 0.9, -0.1);
      model.add(baseBody);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.85, 1.35, 4),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.68 })
      );
      roof.position.set(0, 2.4, -0.1);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1, 0.92);
      model.add(roof);

      [
        [-1.12, 0x10b981],
        [1.12, 0xf97316],
      ].forEach(([sx, awningHex]) => {
        const counter = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.56, 0.7),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 })
        );
        counter.position.set(sx, 0.44, 1.52);
        model.add(counter);

        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, 0.12, 0.92),
          new THREE.MeshStandardMaterial({ color: awningHex, roughness: 0.55 })
        );
        awning.position.set(sx, 1.18, 1.52);
        awning.rotation.x = 0.18;
        model.add(awning);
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
      // Gedung Cinema / Teater dengan layar marquee menyala
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 2.15, 2.55),
        new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 })
      );
      hall.position.y = 1.22;
      model.add(hall);

      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.42, 2.7),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.55 })
      );
      crown.position.y = 2.45;
      model.add(crown);

      const marquee = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.72, 0.25),
        new THREE.MeshStandardMaterial({
          color: 0xfda4af,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.7,
        })
      );
      marquee.position.set(0, 1.85, 1.36);
      model.add(marquee);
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
      // Gerbang Taman Lentera dengan 3 lampion hangat bercahaya
      const baseDeck = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.25, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.8 })
      );
      baseDeck.position.y = 0.3;
      model.add(baseDeck);

      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
      [-1.15, 1.15].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.25, 8), pillarMat);
        post.position.set(px, 1.45, 0);
        model.add(post);
      });

      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.24, 0.32), pillarMat);
      beam.position.set(0, 2.55, 0);
      model.add(beam);

      [-0.75, 0, 0.75].forEach((lx, i) => {
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 8),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.85,
          })
        );
        lantern.position.set(lx, 2.05 - (i === 1 ? 0.12 : 0), 0.12);
        model.add(lantern);
      });
      break;
    }

    case 'arcade': {
      // Hanggar Arcade Angkasa berdesain futuristik neon ungu
      const hangar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.6, 3.0, 10, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 })
      );
      hangar.rotation.z = Math.PI / 2;
      hangar.rotation.y = Math.PI / 2;
      hangar.position.y = 0.25;
      model.add(hangar);

      const neonArch = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.12, 6, 14, Math.PI),
        new THREE.MeshStandardMaterial({
          color: 0xe879f9,
          emissive: 0xa855f7,
          emissiveIntensity: 0.85,
        })
      );
      neonArch.position.set(0, 0.28, 1.5);
      model.add(neonArch);

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.8,
        })
      );
      star.position.set(0, 2.35, 0);
      model.add(star);
      break;
    }

    case 'bengkel': {
      // Bengkel & Garasi lengkap dengan atap miring dan mobil pikap mini
      const garage = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 1.85, 2.3),
        new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.78 })
      );
      garage.position.set(-0.25, 1.08, -0.2);
      model.add(garage);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 0.22, 2.6),
        new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72 })
      );
      roof.position.set(-0.25, 2.15, -0.2);
      roof.rotation.x = 0.14;
      model.add(roof);

      const carBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.45, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55 })
      );
      carBody.position.set(0.55, 0.45, 1.45);
      model.add(carBody);

      const carCabin = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.35, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.35 })
      );
      carCabin.position.set(0.68, 0.82, 1.45);
      model.add(carCabin);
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

  const labelSprite = createLabelSprite({
    emoji: islandCfg.emoji || '🏝️',
    title: titleText,
    subtitle: subtitleText,
    accentHex,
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

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x166534, 0.92);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sunLight.position.set(22, 34, 24);
  scene.add(sunLight);

  // Lautan utama (warna diperbarui otomatis per pulau)
  const oceanMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.55;
  scene.add(ocean);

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

    oceanMat.color.setHex(p.oceanHex);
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

    const p = islandCfg.palette;
    const rotRad = islandCfg.contourRotation || 0;
    const sx = islandCfg.contourScale?.x ?? 1;
    const sz = islandCfg.contourScale?.z ?? 1;

    // 1. Laguna, pantai berpasir, & daratan utama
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
      new THREE.RingGeometry(1.6, 1.9, 20),
      new THREE.MeshBasicMaterial({ color: 0x64748b, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, GROUND_Y + 0.11, 0);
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

    // Banner identitas pulau melayang di atas plaza tengah
    const islandBannerSprite = createLabelSprite({
      emoji: islandCfg.emoji,
      title: islandCfg.name,
      subtitle: `${islandCfg.regionTag} • ${islandCfg.landmarks.length} Konsep`,
      accentHex: p.accentHex,
    });
    islandBannerSprite.position.set(0, GROUND_Y + 2.75, 0);
    islandBannerSprite.scale.set(4.8, 1.32, 1);
    islandBannerSprite.userData.baseY = GROUND_Y + 2.75;
    islandBannerSprite.userData.phase = 0.6;
    dynamicRoot.add(islandBannerSprite);
    dynamicFloatingSprites.push(islandBannerSprite);

    // 4. Render tepat maks. 4 Landmark 3D interaktif sesuai konfigurasi pulau
    const landmarkGroups = [];
    const landmarks = islandCfg.landmarks.slice(0, MAX_LANDMARKS_PER_ISLAND);

    landmarks.forEach((landmark, idx) => {
      const group = new THREE.Group();
      group.position.set(landmark.quadrantPos.x, GROUND_Y, landmark.quadrantPos.z);

      const { model, rumahWallMat } = buildLandmarkModel(landmark, lastHouseIdentity);
      group.add(model);

      const isRumahUtama = landmark.id === 'rumah-utama';
      const labelTitle = landmark.name;
      const labelSub =
        isRumahUtama && lastHouseIdentity.nama
          ? `${landmark.direction} • ${String(lastHouseIdentity.nama).slice(0, 24)}`
          : `${landmark.direction} • ${landmark.subtitle}`;

      const labelSprite = createLabelSprite({
        emoji: isRumahUtama && lastHouseIdentity.emblemEmoji ? lastHouseIdentity.emblemEmoji : landmark.emoji,
        title: labelTitle,
        subtitle: labelSub,
        accentHex: landmark.accentHex,
      });
      labelSprite.position.set(0, 3.85, 0);
      labelSprite.userData.baseY = 3.85;
      labelSprite.userData.phase = idx * 1.45;
      group.add(labelSprite);
      dynamicFloatingSprites.push(labelSprite);

      if (isRumahUtama) {
        activeRumahWallMat = rumahWallMat;
        activeRumahLabelSprite = labelSprite;
        activeRumahLandmark = landmark;
      }

      registerLandmarkGroup(group, landmark);
      dynamicRoot.add(group);
      landmarkGroups.push(group);
    });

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
      activeRumahLabelSprite.material.map = createIslandLabelTexture({
        emoji: emblemEmoji || activeRumahLandmark.emoji,
        title: activeRumahLandmark.name,
        subtitle: `${activeRumahLandmark.direction} • ${String(nama || activeRumahLandmark.subtitle).slice(0, 24)}`,
        accentHex: activeRumahLandmark.accentHex,
      });
      activeRumahLabelSprite.material.needsUpdate = true;
      prevMap?.dispose();
    }
  }

  function update(elapsedTime, delta = 0.016) {
    const dt = Math.min(delta, 0.1);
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
  }

  return {
    scene,
    camera,
    getActiveIslandConfig: () => activeIslandConfig,
    setActiveIsland,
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
