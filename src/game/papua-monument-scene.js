/**
 * Scene 3D Ringan Plaza Monumen Papua — Pulau ke-8 Khusus Game (Fase v2.5).
 *
 * Fitur & Standar Wajib:
 * - Berdiri terisolasi di `src/game/` (0 perubahan `firestore.rules`, 0 Read/Write DB, 0 aset eksternal).
 * - `camera.rotation.order = 'YXZ'`, Mode Jalan 360°, Mode Atas, Wide FOV 84°,
 *   pion posisi 3D, indikator Tap-to-Go + jejak langkah panah (*object pool*).
 * - Pelataran batu purba melingkar dikelilingi 13 Pilar Relik Anomali yang menyala
 *   dinamis & memunculkan kristal melayang sesuai progres (`0/13` s.d. `13/13`).
 * - Altar Pemantau Anomali di pusat plaza (klik untuk status, daftar relik, & kontrol perburuan).
 * - Gerbang Segel Void Hunter di utara (terkunci saat `< 13/13`, berpendar aktif saat `13/13` sebagai jembatan v2.6).
 * - Gerbang Kembali (`↩ Pulau Papua`) di selatan.
 * - Patuh penuh Smart Eco Mode (`isIdle` menjeda seluruh animasi kristal/aura).
 */

import * as THREE from 'three';
import { drawFittedSignText } from '../engine/sign-text.js';
import { createStaticStarField } from '../engine/time-cycle.js';
import { ANOMALY_RELICS, PAPUA_MONUMENT_ANCHORS, TOTAL_ANOMALIES } from './anomaly-hunt-state.js';
import { createAnomalyPropManager } from './anomaly-prop.js';
import { createQuietWorldFill } from '../engine/ambient/scene-fill.js';

export const PAPUA_MONUMENT_CAMERA_CONFIG = Object.freeze({
  startPosition: new THREE.Vector3(0, 1.7, 11.4),
  startYaw: 0,
  startPitch: -0.02,
  eyeHeight: 1.7,
  walkBounds: Object.freeze({ minX: -16.8, maxX: 16.8, minZ: -16.8, maxZ: 16.8 }),
  dronePosition: new THREE.Vector3(0, 26.5, 29.0),
  droneYaw: 0,
  dronePitch: -0.68,
  droneBounds: Object.freeze({ minX: -28, maxX: 28, minZ: -28, maxZ: 32 }),
  colliders: Object.freeze([
    // Altar Pemantau Anomali di pusat plaza
    { minX: -2.0, maxX: 2.0, minZ: -2.0, maxZ: 2.0 },
    // Pilar kiri & kanan Gerbang Void Hunter (utara)
    { minX: -4.2, maxX: -2.0, minZ: -15.8, maxZ: -13.6 },
    { minX: 2.0, maxX: 4.2, minZ: -15.8, maxZ: -13.6 },
    // Pilar kiri & kanan Gerbang Kembali (selatan)
    { minX: -3.6, maxX: -1.8, minZ: 13.8, maxZ: 15.6 },
    { minX: 1.8, maxX: 3.6, minZ: 13.8, maxZ: 15.6 },
  ]),
});

function registerMonumentInteractive(group, meta) {
  group.userData = {
    ...group.userData,
    interactiveId: meta.id,
    interactiveType: meta.type,
    label: meta.label,
    highlightColor: meta.highlightColor ?? 0x2dd4bf,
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

function createSkyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#040814');
  grad.addColorStop(0.35, '#0b1d2c');
  grad.addColorStop(0.62, '#133a3d');
  grad.addColorStop(0.84, '#0f292e');
  grad.addColorStop(1.0, '#061117');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloatingSignSprite(text, accentHex = '#2dd4bf', scaleX = 5.4, scaleY = 1.24) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 148;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 14;
  const y = 14;
  const w = canvas.width - 28;
  const h = canvas.height - 28;
  const r = 40;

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

  ctx.fillStyle = 'rgba(10, 18, 30, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 2,
    maxWidth: canvas.width - 76,
    maxHeight: 82,
    baseFontSize: 36,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: '#f8fafc',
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

function updateSignSprite(sprite, text, accentHex) {
  if (!sprite?.material?.map) return;
  const prevMap = sprite.material.map;
  const fresh = createFloatingSignSprite(text, accentHex, sprite.scale.x, sprite.scale.y);
  sprite.material.map = fresh.material.map;
  sprite.material.needsUpdate = true;
  prevMap.dispose();
  fresh.material.dispose();
}

function createStepTrailPool(scene) {
  const POOL_SIZE = 10;
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.34);
  arrowShape.lineTo(0.22, -0.14);
  arrowShape.lineTo(0.08, -0.14);
  arrowShape.lineTo(0.08, -0.34);
  arrowShape.lineTo(-0.08, -0.34);
  arrowShape.lineTo(-0.08, -0.14);
  arrowShape.lineTo(-0.22, -0.14);
  arrowShape.closePath();

  const sharedGeom = new THREE.ShapeGeometry(arrowShape);
  sharedGeom.rotateX(-Math.PI / 2);

  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedGeom, mat);
    mesh.visible = false;
    scene.add(mesh);
    items.push({ mesh, mat, age: 0, lifetime: 0.72, active: false });
  }

  function spawn(fromPos, toPos) {
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.0) return;

    const count = Math.min(POOL_SIZE, Math.max(2, Math.floor(dist / 2.2)));
    const yaw = Math.atan2(dx, dz);

    for (let i = 0; i < items.length; i += 1) {
      const slot = items[i];
      if (i < count) {
        const t = (i + 1) / (count + 1);
        slot.mesh.position.set(fromPos.x + dx * t, 0.08, fromPos.z + dz * t);
        slot.mesh.rotation.y = yaw;
        slot.mesh.visible = true;
        slot.age = -i * 0.055;
        slot.lifetime = 0.78;
        slot.active = true;
        slot.mat.opacity = 0;
      } else {
        slot.active = false;
        slot.mesh.visible = false;
      }
    }
  }

  function clear() {
    for (const slot of items) {
      slot.active = false;
      slot.mesh.visible = false;
    }
  }

  function update(delta) {
    for (const slot of items) {
      if (!slot.active) continue;
      slot.age += delta;
      if (slot.age < 0) continue;
      const ratio = slot.age / slot.lifetime;
      if (ratio >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
        slot.mat.opacity = 0;
      } else {
        slot.mat.opacity = Math.sin(ratio * Math.PI) * 0.85;
      }
    }
  }

  function dispose() {
    sharedGeom.dispose();
    for (const slot of items) {
      slot.mat.dispose();
    }
  }

  return { spawn, clear, update, dispose };
}

export function createPapuaMonumentScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1d2c);
  scene.fog = new THREE.FogExp2(0x0d2530, 0.0095);
  const papuaFill = createQuietWorldFill('papua');
  scene.add(papuaFill.group);

  const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    240
  );
  // Standar Kamera Wajib: urutan rotasi YXZ konsisten dengan seluruh Rumah Memori 3D
  camera.rotation.order = 'YXZ';

  // Pencahayaan mistis Papua (terisolasi dari siklus waktu siang/malam)
  const hemiLight = new THREE.HemisphereLight(0x99f6e4, 0x0f172a, 0.96);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xdbeafe, 0.5);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfef3c7, 1.05);
  sunLight.position.set(20, 28, 14);
  scene.add(sunLight);

  const altarLight = new THREE.PointLight(0x2dd4bf, 2.2, 26, 1.6);
  altarLight.position.set(0, 3.6, 0);
  scene.add(altarLight);

  // Sky Dome & Bintang statis
  const skyTex = createSkyTexture();
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 14), skyDomeMat);
  scene.add(skyDome);

  const starField = createStaticStarField(260, 125, 2508);
  starField.visible = true;
  scene.add(starField);

  const walkableObjects = [];
  const obstacleObjects = [];
  const interactiveObjects = [];

  // 1. Pelataran Batu Purba Melingkar + Lembah Pegunungan Papua 360°
  const valleyFloor = new THREE.Mesh(
    new THREE.CircleGeometry(115, 28),
    new THREE.MeshLambertMaterial({ color: 0x0f2523 })
  );
  valleyFloor.rotation.x = -Math.PI / 2;
  valleyFloor.position.y = -0.18;
  scene.add(valleyFloor);

  // Pelataran plaza batu walkable (radius 18.2m)
  const plazaStone = new THREE.Mesh(
    new THREE.CylinderGeometry(18.2, 19.2, 0.24, 32),
    new THREE.MeshStandardMaterial({ color: 0x263544, roughness: 0.88 })
  );
  plazaStone.position.y = -0.12;
  plazaStone.userData.walkable = true;
  scene.add(plazaStone);
  walkableObjects.push(plazaStone);

  // Cincin ukiran batu konsentris di lantai plaza
  const innerCircleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x0f766e,
    emissiveIntensity: 0.35,
    roughness: 0.72,
  });
  [3.6, 11.2, 17.5].forEach((rad, i) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rad - 0.18, rad + 0.18, 36),
      innerCircleMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02 + i * 0.002;
    scene.add(ring);
  });

  // Siluet pegunungan Papua melingkar di kejauhan 360°
  const mountainMat = new THREE.MeshLambertMaterial({ color: 0x102a29 });
  const mountainCapMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2 + 0.15;
    const dist = 48 + (i % 3) * 14;
    const mh = 16 + (i % 4) * 7.5;
    const mr = 14 + (i % 3) * 5;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mountainMat);
    peak.position.set(Math.cos(a) * dist, mh * 0.46 - 0.5, Math.sin(a) * dist);
    scene.add(peak);
    if (i % 2 === 0) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.34, mh * 0.3, 6), mountainCapMat);
      cap.position.set(Math.cos(a) * dist, mh * 0.78 - 0.5, Math.sin(a) * dist);
      scene.add(cap);
    }
  }

  // 2. 13 Pilar Relik Anomali mengelilingi plaza (radius 11.2m, menyisakan koridor bersih di Utara & Selatan)
  const pillarSlots = [];
  const pillarStoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const pillarCapMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 });

  // Distribusikan 13 pilar: 6 di sisi barat, 7 di sisi timur, menghadap pusat altar dengan sudut lega
  const pillarAngles = [];
  for (let i = 0; i < 6; i += 1) {
    // Sisi barat: dari ~210° ke ~330° (radian relatif dari +Z)
    const t = i / 5;
    pillarAngles.push(Math.PI * 0.24 + t * Math.PI * 0.52);
  }
  for (let i = 0; i < 7; i += 1) {
    // Sisi timur: dari ~-30° ke ~-150°
    const t = i / 6;
    pillarAngles.push(-Math.PI * 0.22 - t * Math.PI * 0.56);
  }

  ANOMALY_RELICS.forEach((relic, idx) => {
    const angle = pillarAngles[idx];
    const px = Math.sin(angle) * 11.2;
    const pz = Math.cos(angle) * 11.2;

    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(px, 0, pz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.45, 8), pillarStoneMat);
    base.position.y = 0.22;
    pillarGroup.add(base);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.75, 8), pillarStoneMat);
    col.position.y = 1.8;
    pillarGroup.add(col);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.48, 0.26, 8), pillarCapMat);
    cap.position.y = 3.25;
    pillarGroup.add(cap);

    // Sabuk rune pada pilar yang menyala saat relik ke-N sudah ditemukan
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: relic.colorNum,
      emissiveIntensity: 0.04,
      roughness: 0.4,
    });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.28, 8), bandMat);
    band.position.y = 2.45;
    pillarGroup.add(band);

    // Kristal relik melayang di puncak pilar (tampil hanya saat ditemukan)
    const crystalPivot = new THREE.Group();
    crystalPivot.position.y = 4.18;
    crystalPivot.visible = false;

    const crystalMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshStandardMaterial({
        color: relic.colorNum,
        emissive: relic.colorNum,
        emissiveIntensity: 0.92,
        roughness: 0.16,
      })
    );
    crystalMesh.scale.set(0.84, 1.32, 0.84);
    crystalPivot.add(crystalMesh);

    const crystalRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.032, 6, 18),
      new THREE.MeshStandardMaterial({
        color: relic.ringHex,
        emissive: relic.colorNum,
        emissiveIntensity: 0.82,
      })
    );
    crystalRing.rotation.x = 1.05;
    crystalPivot.add(crystalRing);
    pillarGroup.add(crystalPivot);

    scene.add(pillarGroup);
    pillarSlots.push({
      num: relic.num,
      relic,
      bandMat,
      crystalPivot,
      phase: idx * 0.55,
    });
  });

  // 3. Altar Pemantau Anomali di Pusat Plaza (Interaktif)
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, 0, 0);

  const altarStep = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.45, 0.34, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
  );
  altarStep.position.y = 0.17;
  altarGroup.add(altarStep);

  const altarPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.18, 1.48, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  altarPedestal.position.y = 1.05;
  altarGroup.add(altarPedestal);

  const altarRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.35, 0.06, 6, 26),
    new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
    })
  );
  altarRing.rotation.x = Math.PI / 2;
  altarRing.position.y = 1.85;
  altarGroup.add(altarRing);

  const altarOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.58, 1),
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    })
  );
  altarOrb.position.y = 2.65;
  altarGroup.add(altarOrb);

  const altarOrbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.04, 6, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.82,
    })
  );
  altarOrbitRing.position.y = 2.65;
  altarOrbitRing.rotation.x = 0.9;
  altarGroup.add(altarOrbitRing);

  const altarLabel = createFloatingSignSprite('🔮 Altar Pemantau Anomali (0/13)', '#2dd4bf', 5.6, 1.24);
  altarLabel.position.set(0, 4.35, 0);
  altarGroup.add(altarLabel);

  const altarInteractive = registerMonumentInteractive(altarGroup, {
    id: 'papua-altar',
    type: 'game-papua-altar',
    label: '🔮 Altar Pemantau Anomali (Progres & Kontrol Perburuan)',
    highlightColor: 0x2dd4bf,
  });
  scene.add(altarInteractive);
  interactiveObjects.push(altarInteractive);

  // 4. Gerbang Segel Void Hunter di Utara (z = -14.8) — Terkunci < 13/13, Aktif di 13/13 (Jembatan v2.6)
  const voidGateGroup = new THREE.Group();
  voidGateGroup.position.set(0, 0, -14.8);

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x064e3b,
    emissiveIntensity: 0.25,
    roughness: 0.45,
    metalness: 0.35,
  });

  [-3.1, 3.1].forEach((gx) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 6.2, 1.55), obsidianMat);
    tower.position.set(gx, 3.1, 0);
    voidGateGroup.add(tower);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.02, 2.1, 4), obsidianMat);
    spire.position.set(gx, 7.25, 0);
    spire.rotation.y = Math.PI / 4;
    voidGateGroup.add(spire);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.9, 1.1, 1.65), obsidianMat);
  lintel.position.set(0, 6.1, 0);
  voidGateGroup.add(lintel);

  const voidPortalMat = new THREE.MeshStandardMaterial({
    color: 0x042f2e,
    emissive: 0x065f46,
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const voidPortalCore = new THREE.Mesh(new THREE.PlaneGeometry(4.65, 5.45), voidPortalMat);
  voidPortalCore.position.set(0, 2.85, 0);
  voidGateGroup.add(voidPortalCore);

  // Palang segel terkunci (disembunyikan otomatis saat 13/13 tercapai)
  const sealBarsGroup = new THREE.Group();
  const sealBarMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
  });
  [0.65, -0.65].forEach((rotZ) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 0.22), sealBarMat);
    bar.position.set(0, 2.85, 0.16);
    bar.rotation.z = rotZ;
    sealBarsGroup.add(bar);
  });
  const lockEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.34), sealBarMat);
  lockEmblem.position.set(0, 2.85, 0.26);
  sealBarsGroup.add(lockEmblem);
  voidGateGroup.add(sealBarsGroup);

  const voidGateLabel = createFloatingSignSprite('🔒 Gerbang Segel Void Hunter (0/13)', '#fb7185', 6.2, 1.32);
  voidGateLabel.position.set(0, 8.65, 0);
  voidGateGroup.add(voidGateLabel);

  const voidGateInteractive = registerMonumentInteractive(voidGateGroup, {
    id: 'papua-void-gate',
    type: 'game-papua-void-gate',
    label: '🔒 Gerbang Segel Void Hunter (Butuh 13/13 Anomali)',
    highlightColor: 0x10b981,
  });
  scene.add(voidGateInteractive);
  interactiveObjects.push(voidGateInteractive);

  // 5. Gerbang Kembali (`↩ Pulau Papua`) di Selatan (z = 14.8)
  const exitGateGroup = new THREE.Group();
  exitGateGroup.position.set(0, 0, 14.8);

  const exitStoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.76 });
  [-2.6, 2.6].forEach((gx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.1, 0.95), exitStoneMat);
    post.position.set(gx, 2.05, 0);
    exitGateGroup.add(post);
  });
  const exitBeam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.65, 1.1), exitStoneMat);
  exitBeam.position.set(0, 4.25, 0);
  exitGateGroup.add(exitBeam);

  const exitAura = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 3.8),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  exitAura.position.set(0, 1.95, 0);
  exitGateGroup.add(exitAura);

  const exitLabel = createFloatingSignSprite('↩ Pulau Papua', '#38bdf8', 4.6, 1.1);
  exitLabel.position.set(0, 5.55, 0);
  exitGateGroup.add(exitLabel);

  const exitInteractive = registerMonumentInteractive(exitGateGroup, {
    id: 'papua-exit',
    type: 'game-papua-exit',
    label: '↩ Kembali ke Peta 3D Pulau Papua',
    highlightColor: 0x38bdf8,
  });
  scene.add(exitInteractive);
  interactiveObjects.push(exitInteractive);

  // 6. Indikator Tap-to-Go + Pion Posisi 3D + Jejak Langkah (100% konsisten dengan Rumah Memori)
  const tapMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.56, 24),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  tapMarker.rotation.x = -Math.PI / 2;
  tapMarker.position.y = 0.06;
  tapMarker.visible = false;
  scene.add(tapMarker);

  const playerPion = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.62, 24),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.05;
  playerPion.add(baseRing);

  const pionCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({
      color: 0x99f6e4,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  pionCrystal.position.y = 1.05;
  playerPion.add(pionCrystal);

  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.25, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.08;
  beaconRing.visible = false;
  playerPion.add(beaconRing);

  playerPion.userData = { crystal: pionCrystal, baseRing, beaconRing };
  playerPion.position.set(0, 0, 11.4);
  scene.add(playerPion);

  const stepTrail = createStepTrailPool(scene);

  // 7. Manajer Benda Anomali Portabel (untuk pemicu organik #1 di Monumen Papua bila 0/13)
  const anomalyProp = createAnomalyPropManager(scene, interactiveObjects, registerMonumentInteractive);

  let isTopView = false;
  let lastProgressKey = '';

  function applyPionStyle(topView) {
    isTopView = Boolean(topView);
    beaconRing.visible = isTopView;
    pionCrystal.scale.setScalar(isTopView ? 1.55 : 1.0);
  }

  function setTopViewMode(topView) {
    applyPionStyle(topView);
  }

  function setPlayerPionPosition(x, z, isDroneView = false, floorY = 0) {
    playerPion.position.set(x, floorY, z);
    applyPionStyle(isDroneView);
  }

  /**
   * Memperbarui 13 Pilar Relik, Altar, & Gerbang Segel Void Hunter secara dinamis sesuai 3 tahap:
   * - `anomalies` (0/13..12/13): Pilar menyala sesuai jumlah, gerbang terkunci butuh 13 anomali.
   * - `treasure_hunt` (13/13): Semua 13 pilar menyala, gerbang menunggu Peti Harta Karun (Tahap 2).
   * - `void_gate_unlocked`: Semua 13 pilar menyala & Gerbang Void Hunter berpendar merah-hijau terbuka penuh (siap v2.6).
   */
  function syncProgress(foundCount = 0, gameStage = 'anomalies') {
    const safeCount = Math.max(0, Math.min(TOTAL_ANOMALIES, Number(foundCount) || 0));
    const safeStage =
      gameStage === 'void_gate_unlocked' || gameStage === 'treasure_hunt'
        ? gameStage
        : 'anomalies';
    const key = `${safeStage}:${safeCount}`;
    if (key === lastProgressKey) return;
    lastProgressKey = key;

    const isVoidGateOpen = safeStage === 'void_gate_unlocked';
    const isStage2Treasure = safeStage === 'treasure_hunt';

    for (const slot of pillarSlots) {
      const lit = slot.num <= safeCount;
      slot.crystalPivot.visible = lit;
      slot.bandMat.color.setHex(lit ? slot.relic.colorNum : 0x475569);
      slot.bandMat.emissiveIntensity = lit ? 0.92 : 0.04;
    }

    updateSignSprite(
      altarLabel,
      isVoidGateOpen
        ? '⚠️ Altar Papua — Void Hunter Terbangun!'
        : isStage2Treasure
          ? '🗺️ Tahap 2: Buru Peti Harta Karun (13/13)'
          : `🔮 Altar Pemantau Anomali (${safeCount}/13)`,
      isVoidGateOpen ? '#fb7185' : isStage2Treasure ? '#fde047' : '#2dd4bf'
    );

    sealBarsGroup.visible = !isVoidGateOpen;
    if (isVoidGateOpen) {
      // Gerbang berpendar merah-hijau terbuka penuh — langsung masuk Arena Benteng Void Hunter (Tahap 3)
      voidPortalMat.color.setHex(0x10b981);
      voidPortalMat.emissive.setHex(0xef4444);
      voidPortalMat.emissiveIntensity = 1.15;
      voidGateInteractive.userData.label =
        '🎭 Gerbang Benteng Void Hunter — TERBUKA (Klik untuk Masuk Tahap 3)';
      updateSignSprite(
        voidGateLabel,
        '🎭 Benteng Void Hunter — KLIK MASUK',
        '#34d399'
      );
    } else if (isStage2Treasure) {
      // 13 pilar menyala, menunggu Peti Harta Karun (Tahap 2)
      voidPortalMat.color.setHex(0x451a03);
      voidPortalMat.emissive.setHex(0xf59e0b);
      voidPortalMat.emissiveIntensity = 0.62;
      voidGateInteractive.userData.label =
        '🗺️ Gerbang Segel Void Hunter (Tahap 2: Selesaikan Perburuan Harta Karun)';
      updateSignSprite(
        voidGateLabel,
        '🗺️ Segel Tahap 2: Buru Peti Harta Karun',
        '#fbbf24'
      );
    } else {
      voidPortalMat.color.setHex(0x042f2e);
      voidPortalMat.emissive.setHex(0x065f46);
      voidPortalMat.emissiveIntensity = 0.3;
      voidGateInteractive.userData.label = `🔒 Gerbang Segel Void Hunter (${safeCount}/13 Anomali)`;
      updateSignSprite(
        voidGateLabel,
        `🔒 Gerbang Segel Void Hunter (${safeCount}/13)`,
        '#fb7185'
      );
    }
  }

  // Inisialisasi tampilan default 0/13
  syncProgress(0, 'anomalies');

  function update(elapsedTime, delta = 0.016, { isIdle = false } = {}) {
    stepTrail.update(delta);
    papuaFill.update(elapsedTime, delta, { isIdle });
    anomalyProp.update(elapsedTime, { isIdle });

    // Smart Eco Mode: jeda animasi saat idle > 6 detik
    if (isIdle) return;

    altarOrb.rotation.y = elapsedTime * 0.95;
    altarOrb.position.y = 2.65 + Math.sin(elapsedTime * 2.1) * 0.12;
    altarOrbitRing.rotation.z = elapsedTime * 1.15;
    altarOrbitRing.position.y = altarOrb.position.y;

    for (const slot of pillarSlots) {
      if (!slot.crystalPivot.visible) continue;
      slot.crystalPivot.rotation.y = elapsedTime * 1.3 + slot.phase;
      slot.crystalPivot.position.y = 4.18 + Math.sin(elapsedTime * 2.3 + slot.phase) * 0.12;
    }

    if (tapMarker.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6) * 0.14;
      tapMarker.scale.set(pulse, 1, pulse);
    }

    pionCrystal.position.y = 1.05 + Math.sin(elapsedTime * 2.8) * 0.08;
    pionCrystal.rotation.y = elapsedTime * 1.4;
    if (isTopView) {
      const bScale = 1 + Math.sin(elapsedTime * 2.4) * 0.12;
      beaconRing.scale.set(bScale, bScale, 1);
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', handleResize);

  function dispose() {
    window.removeEventListener('resize', handleResize);
    papuaFill.dispose();
    skyTex.dispose();
    skyDome.geometry.dispose();
    skyDomeMat.dispose();
    starField.geometry.dispose();
    starField.material.dispose();
    stepTrail.dispose();
    anomalyProp.dispose();
    altarLabel.material.map?.dispose();
    voidGateLabel.material.map?.dispose();
    exitLabel.material.map?.dispose();
  }

  return {
    scene,
    camera,
    atmosphereHandles: {
      scene,
      hemiLight,
      ambientLight,
      sunLight,
      skyRadius: 138,
      getSkyObjects: () => [skyDome],
      getStarObjects: () => [starField],
    },
    cameraConfig: PAPUA_MONUMENT_CAMERA_CONFIG,
    anchors: PAPUA_MONUMENT_ANCHORS,
    walkableObjects,
    obstacleObjects,
    interactiveObjects,
    tapMarker,
    setTopViewMode,
    setPlayerPionPosition,
    spawnStepTrail: stepTrail.spawn,
    clearStepTrail: stepTrail.clear,
    syncProgress,
    setAnomalyDisplay: anomalyProp.setDisplay,
    getAnomalyWorldPosition: anomalyProp.getWorldPosition,
    update,
    dispose,
  };
}
