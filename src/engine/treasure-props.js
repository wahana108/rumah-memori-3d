/**
 * Properti 3D Prosedural Ringan untuk Perburuan Harta Karun 3 Tahap (Fase v1.5b).
 *
 * - 100% geometri dasar Three.js (tanpa file .glb berat, tanpa shadow map).
 * - 6 Benda Anomali Tersamar (Tahap 2):
 *     1. `jangkar-mini`
 *     2. `kompas-emas`
 *     3. `bendera-kecil`
 *     4. `buku-bercahaya`
 *     5. `kunci-tua`
 *     6. `kristal-biru`
 * - 1 Peti / Relik Harta Karun Siklus (Tahap 3).
 * - Cukup menyaru dengan lingkungan namun memiliki rotasi/kilau halus agar tetap
 *   dikenali oleh mata jeli dan nyaman di-tap di HP.
 */

import * as THREE from 'three';

function createTapHitSphere(radius = 0.72) {
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 6),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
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

  // 1. Grup Benda Anomali Tahap 2 (memuat 6 model simbolik, di-toggle via `.visible`)
  const anomalyContainer = new THREE.Group();
  anomalyContainer.visible = false;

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
    new THREE.RingGeometry(0.36, 0.48, 20),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  anomalyHalo.rotation.x = -Math.PI / 2;
  anomalyHalo.position.y = 0.03;
  anomalyContainer.add(anomalyHalo);

  const anomalyHitSphere = createTapHitSphere(0.75);
  anomalyHitSphere.position.y = 0.45;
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
  const chestParts = buildTreasureChest();
  chestContainer.add(chestParts.group);

  const chestHitSphere = createTapHitSphere(0.95);
  chestHitSphere.position.y = 0.52;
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

  function setDisplay({ mode = 'none', anomalyId = '', position = null, label = '' } = {}) {
    anomalyInteractive.visible = false;
    chestInteractive.visible = false;

    if (mode === 'anomaly' && Array.isArray(position) && position.length === 3) {
      for (const [id, model] of Object.entries(anomalyModels)) {
        model.visible = id === anomalyId;
      }
      anomalyInteractive.position.set(position[0], position[1], position[2]);
      anomalyInteractive.userData.label = label || '✨ Benda Anomali Misterius';
      anomalyInteractive.userData.anomalyId = anomalyId;
      anomalyInteractive.visible = true;
      return;
    }

    if (mode === 'chest' && Array.isArray(position) && position.length === 3) {
      chestInteractive.position.set(position[0], position[1], position[2]);
      chestInteractive.userData.label = label || '💎 Harta Karun Siklus';
      chestInteractive.visible = true;
    }
  }

  function update(elapsedTime) {
    if (anomalyInteractive.visible) {
      anomalyVisualPivot.rotation.y = elapsedTime * 1.15;
      anomalyVisualPivot.position.y = Math.sin(elapsedTime * 2.2) * 0.08;
      anomalyHalo.material.opacity = 0.18 + Math.sin(elapsedTime * 2.8) * 0.09;
    }

    if (chestInteractive.visible) {
      chestParts.relicGem.rotation.y = elapsedTime * 1.65;
      chestParts.relicGem.position.y = 0.88 + Math.sin(elapsedTime * 2.6) * 0.09;
      const ringScale = 1 + Math.sin(elapsedTime * 2.4) * 0.08;
      chestParts.auraRing.scale.set(ringScale, ringScale, 1);
      chestParts.auraRing.material.opacity = 0.28 + Math.sin(elapsedTime * 2.4) * 0.12;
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
