/**
 * Properti 3D Prosedural Ringan untuk Perburuan Harta Karun 3 Tahap (Fase v1.5b & v1.5.1).
 *
 * - 100% geometri dasar Three.js (tanpa file .glb berat, tanpa shadow map).
 * - Tahap 1: 🗺 Gulungan Peta Fisik (`treasure-stage1`).
 * - Tahap 2: 6 Benda Anomali Tersamar (`treasure-stage2`):
 *     1. `jangkar-mini`
 *     2. `kompas-emas`
 *     3. `bendera-kecil`
 *     4. `buku-bercahaya`
 *     5. `kunci-tua`
 *     6. `kristal-biru`
 * - Tahap 3: 💎 Peti / Relik Harta Karun Siklus (`treasure-stage3`).
 * - Properti pendukung ringan opsional sesuai `mountStyle`:
 *     - `'balloon'` : Balon mini menggantung benda melayang di udara.
 *     - `'boat'`    : Perahu kayu mini yang terombang-ambing di permukaan air.
 *     - `'cliff'`   : Tumpuan batu kristal tipis di tepi tebing/horizon.
 * - Setiap benda dibungkus hitbox transparan ramah jari (`opacity: 0, transparent: true,
 *   depthWrite: false`) yang lebih besar daripada mesh visualnya untuk layar sentuh HP.
 */

import * as THREE from 'three';

function createTapHitSphere(radius = 1.12) {
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 10, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  hitMesh.userData.isTreasureHitbox = true;
  return hitMesh;
}

/**
 * Membangun Gulungan Peta Misterius 3D fisik (Tahap 1).
 */
function buildMapScroll() {
  const g = new THREE.Group();

  const parchmentMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.28,
    roughness: 0.55,
  });
  const rollerWoodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0x451a03,
    emissiveIntensity: 0.16,
    roughness: 0.65,
  });
  const goldKnobMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.5,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // Tubuh utama gulungan perkamen (miring estetik)
  const scrollPivot = new THREE.Group();
  scrollPivot.position.y = 0.44;
  scrollPivot.rotation.z = 0.32;
  scrollPivot.rotation.x = 0.18;

  const paperRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.84, 14), parchmentMat);
  paperRoll.rotation.z = Math.PI / 2;
  scrollPivot.add(paperRoll);

  // Poros kayu di dalam gulungan sedikit menonjol di kedua ujung
  const woodCore = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.04, 10), rollerWoodMat);
  woodCore.rotation.z = Math.PI / 2;
  scrollPivot.add(woodCore);

  [-0.54, 0.54].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), goldKnobMat.clone());
    knob.position.x = kx;
    scrollPivot.add(knob);
  });

  // Pita merah pengikat di tengah + segel lilin bercahaya
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.13, 14), ribbonMat);
  ribbon.rotation.z = Math.PI / 2;
  scrollPivot.add(ribbon);

  const waxSeal = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), ribbonMat.clone());
  waxSeal.position.set(0, 0.18, 0.09);
  scrollPivot.add(waxSeal);

  // Tepi gulungan kecil di bawah (memberi siluet peta terbuka tipis)
  const flap = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.03, 0.28),
    parchmentMat.clone()
  );
  flap.position.set(0, -0.14, 0.14);
  flap.rotation.x = 0.42;
  scrollPivot.add(flap);

  g.add(scrollPivot);

  return g;
}

/**
 * Membangun properti pendukung ringan reusable untuk variasi penempatan:
 * - `balloon`: Balon udara mini belang yang menggantung benda melayang di langit.
 * - `boat`   : Perahu kayu mini dengan riak air tipis di bawah benda.
 * - `cliff`  : Lempeng batu kristal bercahaya tipis di tepi tebing/horizon.
 */
function createMountSupportRig() {
  const rigRoot = new THREE.Group();

  // 1. Balon mini melayang di atas benda
  const balloonGroup = new THREE.Group();
  balloonGroup.visible = false;

  const envTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 10),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.24,
      roughness: 0.45,
    })
  );
  envTop.scale.set(1.0, 1.18, 1.0);
  envTop.position.y = 2.05;
  balloonGroup.add(envTop);

  const envBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.09, 6, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    })
  );
  envBand.rotation.x = Math.PI / 2;
  envBand.position.y = 2.04;
  balloonGroup.add(envBand);

  const envNeck = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.56, 10, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.6,
      side: THREE.DoubleSide,
    })
  );
  envNeck.rotation.x = Math.PI;
  envNeck.position.y = 1.24;
  balloonGroup.add(envNeck);

  const ropeMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  [-0.24, 0.24].forEach((rx) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.05, 5), ropeMat);
    rope.position.set(rx * 0.7, 0.72, 0);
    rope.rotation.z = rx > 0 ? 0.14 : -0.14;
    balloonGroup.add(rope);
  });

  const cradle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.36, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
  );
  cradle.position.y = -0.02;
  balloonGroup.add(cradle);

  rigRoot.add(balloonGroup);

  // 2. Perahu kayu mini di permukaan perairan
  const boatGroup = new THREE.Group();
  boatGroup.visible = false;

  const woodHullMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    emissive: 0x451a03,
    emissiveIntensity: 0.14,
    roughness: 0.72,
  });
  const trimBoatMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.5,
  });

  const hullBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 2.25), woodHullMat);
  hullBody.position.y = -0.16;
  boatGroup.add(hullBody);

  // Haluan & buritan meruncing sederhana
  [-1.28, 1.28].forEach((bz) => {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.68, 4), woodHullMat.clone());
    prow.rotation.x = bz > 0 ? Math.PI / 2 : -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(1.0, 0.42, 1.0);
    prow.position.set(0, -0.14, bz);
    boatGroup.add(prow);
  });

  const boatBench = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.38), trimBoatMat);
  boatBench.position.set(0, 0.02, 0);
  boatGroup.add(boatBench);

  const waterRipple = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.56, 22),
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  waterRipple.rotation.x = -Math.PI / 2;
  waterRipple.position.y = -0.24;
  boatGroup.add(waterRipple);

  rigRoot.add(boatGroup);

  // 3. Lempeng tumpuan tebing/horizon tipis
  const cliffGroup = new THREE.Group();
  cliffGroup.visible = false;

  const ledge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.44, 0.24, 7),
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.78,
    })
  );
  ledge.position.y = -0.14;
  cliffGroup.add(ledge);

  const cliffAura = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.94, 20),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  cliffAura.rotation.x = -Math.PI / 2;
  cliffAura.position.y = -0.01;
  cliffGroup.add(cliffAura);

  rigRoot.add(cliffGroup);

  function setStyle(style) {
    balloonGroup.visible = style === 'balloon';
    boatGroup.visible = style === 'boat';
    cliffGroup.visible = style === 'cliff';
  }

  function update(elapsedTime, style) {
    if (style === 'balloon' && balloonGroup.visible) {
      balloonGroup.rotation.z = Math.sin(elapsedTime * 1.45) * 0.06;
    } else if (style === 'boat' && boatGroup.visible) {
      boatGroup.rotation.z = Math.sin(elapsedTime * 1.9) * 0.065;
      boatGroup.rotation.x = Math.cos(elapsedTime * 1.4) * 0.04;
      const rScale = 1 + Math.sin(elapsedTime * 2.2) * 0.08;
      waterRipple.scale.set(rScale, rScale, 1);
    } else if (style === 'cliff' && cliffGroup.visible) {
      cliffAura.material.opacity = 0.24 + Math.sin(elapsedTime * 2.5) * 0.12;
    }
  }

  return { group: rigRoot, setStyle, update };
}

function buildJangkarMini() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.55,
  });

  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 8), steelMat);
  shank.position.y = 0.36;
  g.add(shank);

  const stock = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.52, 8), steelMat.clone());
  stock.rotation.z = Math.PI / 2;
  stock.position.y = 0.58;
  g.add(stock);

  const crownArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 6, 14, Math.PI),
    steelMat.clone()
  );
  crownArc.rotation.z = Math.PI;
  crownArc.position.y = 0.28;
  g.add(crownArc);

  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 12), steelMat.clone());
  topRing.position.y = 0.82;
  g.add(topRing);

  return g;
}

function buildKompasEmas() {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.5,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.14, 16), brassMat);
  rim.position.y = 0.32;
  rim.rotation.x = 0.32;
  g.add(rim);

  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  dial.position.y = 0.32;
  dial.rotation.x = 0.32;
  g.add(dial);

  const needle = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  needle.scale.set(0.35, 0.35, 1.45);
  needle.position.set(0, 0.42, 0.03);
  needle.rotation.x = 0.32;
  g.add(needle);

  return g;
}

function buildBenderaKecil() {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.2,
    roughness: 0.4,
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 8), poleMat);
  pole.position.y = 0.52;
  g.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
  );
  finial.position.y = 1.08;
  g.add(finial);

  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.66, 0.14);
  flagShape.lineTo(0, 0.36);
  flagShape.closePath();

  const pennant = new THREE.Mesh(
    new THREE.ShapeGeometry(flagShape),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.45,
    })
  );
  pennant.position.set(0.03, 0.64, 0);
  g.add(pennant);

  return g;
}

function buildBukuBercahaya() {
  const g = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x2563eb,
    emissiveIntensity: 0.34,
    roughness: 0.42,
  });
  const pagesMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.38,
    roughness: 0.5,
  });

  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.46), coverMat);
  cover.position.y = 0.35;
  cover.rotation.z = 0.14;
  g.add(cover);

  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.4), pagesMat);
  pages.position.set(0.02, 0.36, 0);
  pages.rotation.z = 0.14;
  g.add(pages);

  const bookmark = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.03, 0.52),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.65,
    })
  );
  bookmark.position.set(0.08, 0.45, 0.04);
  bookmark.rotation.z = 0.14;
  g.add(bookmark);

  return g;
}

function buildKunciTua() {
  const g = new THREE.Group();
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.34,
    roughness: 0.32,
    metalness: 0.48,
  });

  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 14), bronzeMat);
  bow.position.set(-0.26, 0.42, 0);
  g.add(bow);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8), bronzeMat.clone());
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(0.14, 0.42, 0);
  g.add(shaft);

  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.05), bronzeMat.clone());
  tooth1.position.set(0.32, 0.32, 0);
  g.add(tooth1);

  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.05), bronzeMat.clone());
  tooth2.position.set(0.43, 0.34, 0);
  g.add(tooth2);

  return g;
}

function buildKristalBiru() {
  const g = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.2,
  });

  const mainShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
  mainShard.scale.set(0.75, 1.55, 0.75);
  mainShard.position.y = 0.46;
  g.add(mainShard);

  const leftShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat.clone());
  leftShard.scale.set(0.72, 1.35, 0.72);
  leftShard.position.set(-0.2, 0.32, 0.08);
  leftShard.rotation.z = 0.35;
  g.add(leftShard);

  const rightShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), crystalMat.clone());
  rightShard.scale.set(0.72, 1.25, 0.72);
  rightShard.position.set(0.18, 0.28, -0.06);
  rightShard.rotation.z = -0.32;
  g.add(rightShard);

  return g;
}

/**
 * Membangun Peti / Relik Harta Karun Siklus (Tahap 3) dengan kilau halus.
 */
function buildTreasureChest() {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    emissive: 0x451a03,
    emissiveIntensity: 0.18,
    roughness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.5,
  });

  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.64), woodMat);
  baseBox.position.y = 0.26;
  g.add(baseBox);

  // Sabuk emas pengikat peti
  [-0.32, 0.32].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.68), goldMat.clone());
    band.position.set(bx, 0.27, 0);
    g.add(band);
  });

  // Tutup peti sedikit terbuka menampakkan kilau relik
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.64), woodMat.clone());
  lid.position.set(0, 0.62, -0.14);
  lid.rotation.x = -0.38;
  g.add(lid);

  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.08), goldMat.clone());
  lockPlate.position.set(0, 0.42, 0.34);
  g.add(lockPlate);

  // Relik berlian bercahaya halus di atas celah peti
  const relicGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.82,
      roughness: 0.14,
    })
  );
  relicGem.position.set(0, 0.88, 0.06);
  g.add(relicGem);

  // Cincin pendar halus di dasar peti
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  g.add(auraRing);

  return { group: g, relicGem, auraRing };
}

/**
 * Menginisialisasi manajer properti 3D perburuan pada 1 THREE.Scene (Rumah atau Spot).
 * Hanya 1 benda aktif yang ditampilkan pada satu waktu sesuai progres lokal user.
 */
export function createTreasurePropManager(scene, interactiveObjects, registerInteractive) {
  const root = new THREE.Group();
  root.name = 'treasure-props-root';
  scene.add(root);

  let activeMountStyle = 'ground';
  let activeBasePosition = new THREE.Vector3();

  // 0. Grup Gulungan Peta Fisik Tahap 1 (`treasure-stage1`)
  const mapContainer = new THREE.Group();
  mapContainer.visible = false;

  const mapMountRig = createMountSupportRig();
  mapContainer.add(mapMountRig.group);

  const mapVisualPivot = new THREE.Group();
  mapVisualPivot.add(buildMapScroll());
  mapContainer.add(mapVisualPivot);

  const mapHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 22),
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  mapHalo.rotation.x = -Math.PI / 2;
  mapHalo.position.y = 0.04;
  mapContainer.add(mapHalo);

  const mapHitSphere = createTapHitSphere(1.12);
  mapHitSphere.position.y = 0.5;
  mapContainer.add(mapHitSphere);

  const mapInteractive = registerInteractive(mapContainer, {
    id: 'treasure-map-scroll',
    type: 'treasure-stage1',
    label: '🗺️ Gulungan Peta Misterius (Tahap 1)',
    highlightColor: 0xf59e0b,
    isInterior: false,
  });
  root.add(mapInteractive);
  interactiveObjects.push(mapInteractive);

  // 1. Grup Benda Anomali Tahap 2 (memuat 6 model simbolik, di-toggle via `.visible`)
  const anomalyContainer = new THREE.Group();
  anomalyContainer.visible = false;

  const anomalyMountRig = createMountSupportRig();
  anomalyContainer.add(anomalyMountRig.group);

  const anomalyVisualPivot = new THREE.Group();
  const anomalyModels = {
    'jangkar-mini': buildJangkarMini(),
    'kompas-emas': buildKompasEmas(),
    'bendera-kecil': buildBenderaKecil(),
    'buku-bercahaya': buildBukuBercahaya(),
    'kunci-tua': buildKunciTua(),
    'kristal-biru': buildKristalBiru(),
  };
  Object.values(anomalyModels).forEach((m) => {
    m.visible = false;
    anomalyVisualPivot.add(m);
  });
  anomalyContainer.add(anomalyVisualPivot);

  // Cincin kilau tipis di bawah benda anomali (menyaru tapi terlihat mata jeli)
  const anomalyHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.5, 20),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  anomalyHalo.rotation.x = -Math.PI / 2;
  anomalyHalo.position.y = 0.03;
  anomalyContainer.add(anomalyHalo);

  const anomalyHitSphere = createTapHitSphere(1.12);
  anomalyHitSphere.position.y = 0.5;
  anomalyContainer.add(anomalyHitSphere);

  const anomalyInteractive = registerInteractive(anomalyContainer, {
    id: 'treasure-anomaly',
    type: 'treasure-stage2',
    label: '✨ Benda Anomali Misterius',
    highlightColor: 0xfbbf24,
    isInterior: false,
  });
  root.add(anomalyInteractive);
  interactiveObjects.push(anomalyInteractive);

  // 2. Grup Harta Karun Siklus Tahap 3
  const chestContainer = new THREE.Group();
  chestContainer.visible = false;

  const chestMountRig = createMountSupportRig();
  chestContainer.add(chestMountRig.group);

  const chestParts = buildTreasureChest();
  chestContainer.add(chestParts.group);

  const chestHitSphere = createTapHitSphere(1.28);
  chestHitSphere.position.y = 0.58;
  chestContainer.add(chestHitSphere);

  const chestInteractive = registerInteractive(chestContainer, {
    id: 'treasure-chest',
    type: 'treasure-stage3',
    label: '💎 Harta Karun Siklus',
    highlightColor: 0xf59e0b,
    isInterior: false,
  });
  root.add(chestInteractive);
  interactiveObjects.push(chestInteractive);

  function applyHitboxScale(hitSphere, mountStyle) {
    const isMidRangeMount = mountStyle === 'balloon' || mountStyle === 'boat' || mountStyle === 'cliff';
    hitSphere.scale.setScalar(isMidRangeMount ? 1.48 : 1.0);
    hitSphere.position.y = mountStyle === 'balloon' ? 1.15 : 0.55;
  }

  function setDisplay({
    mode = 'none',
    anomalyId = '',
    mountStyle = 'ground',
    position = null,
    label = '',
    scale = 1.0,
  } = {}) {
    mapInteractive.visible = false;
    anomalyInteractive.visible = false;
    chestInteractive.visible = false;
    activeMountStyle = mountStyle || 'ground';
    const propScale = Number.isFinite(scale) && scale > 0 ? scale : 1.0;

    if (!Array.isArray(position) || position.length !== 3) {
      return;
    }

    activeBasePosition.set(position[0], position[1], position[2]);

    if (mode === 'map') {
      mapMountRig.setStyle(activeMountStyle);
      applyHitboxScale(mapHitSphere, activeMountStyle);
      mapInteractive.scale.setScalar(propScale);
      mapInteractive.position.copy(activeBasePosition);
      mapInteractive.userData.label = label || '🗺️ Gulungan Peta Misterius (Benda 1/3)';
      mapInteractive.visible = true;
      return;
    }

    if (mode === 'anomaly') {
      for (const [id, model] of Object.entries(anomalyModels)) {
        model.visible = id === anomalyId;
      }
      anomalyMountRig.setStyle(activeMountStyle);
      applyHitboxScale(anomalyHitSphere, activeMountStyle);
      anomalyInteractive.scale.setScalar(propScale);
      anomalyInteractive.position.copy(activeBasePosition);
      anomalyInteractive.userData.label = label || '✨ Relik Harta Karun (Benda 2/3)';
      anomalyInteractive.userData.anomalyId = anomalyId;
      anomalyInteractive.visible = true;
      return;
    }

    if (mode === 'chest') {
      chestMountRig.setStyle(activeMountStyle);
      applyHitboxScale(chestHitSphere, activeMountStyle);
      chestInteractive.scale.setScalar(propScale);
      chestInteractive.position.copy(activeBasePosition);
      chestInteractive.userData.label = label || '💎 Peti Harta Karun Siklus (Benda 3/3)';
      chestInteractive.visible = true;
    }
  }

  function getMountBobOffset(elapsedTime) {
    if (activeMountStyle === 'balloon') {
      return Math.sin(elapsedTime * 1.45) * 0.24;
    }
    if (activeMountStyle === 'boat') {
      return Math.sin(elapsedTime * 2.1) * 0.08;
    }
    return 0;
  }

  function update(elapsedTime) {
    const bobOffset = getMountBobOffset(elapsedTime);

    if (mapInteractive.visible) {
      mapInteractive.position.y = activeBasePosition.y + bobOffset;
      mapVisualPivot.rotation.y = elapsedTime * 1.1;
      mapVisualPivot.position.y = Math.sin(elapsedTime * 2.3) * 0.09;
      mapHalo.material.opacity = 0.24 + Math.sin(elapsedTime * 2.8) * 0.11;
      mapMountRig.update(elapsedTime, activeMountStyle);
    }

    if (anomalyInteractive.visible) {
      anomalyInteractive.position.y = activeBasePosition.y + bobOffset;
      anomalyVisualPivot.rotation.y = elapsedTime * 1.15;
      anomalyVisualPivot.position.y = Math.sin(elapsedTime * 2.2) * 0.08;
      anomalyHalo.material.opacity = 0.18 + Math.sin(elapsedTime * 2.8) * 0.09;
      anomalyMountRig.update(elapsedTime, activeMountStyle);
    }

    if (chestInteractive.visible) {
      chestInteractive.position.y = activeBasePosition.y + bobOffset;
      chestParts.relicGem.rotation.y = elapsedTime * 1.65;
      chestParts.relicGem.position.y = 0.88 + Math.sin(elapsedTime * 2.6) * 0.09;
      const ringScale = 1 + Math.sin(elapsedTime * 2.4) * 0.08;
      chestParts.auraRing.scale.set(ringScale, ringScale, 1);
      chestParts.auraRing.material.opacity = 0.28 + Math.sin(elapsedTime * 2.4) * 0.12;
      chestMountRig.update(elapsedTime, activeMountStyle);
    }
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m?.dispose?.());
        } else {
          obj.material?.dispose?.();
        }
      }
    });
  }

  return {
    setDisplay,
    update,
    dispose,
  };
}
