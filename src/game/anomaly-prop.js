/**
 * Wujud 3D Portabel Benda Anomali — Artefak Oktahedron/Kristal + 2 Cincin Energi (Fase v2.5).
 *
 * - 100% prosedural Three.js low-poly (0 file eksternal, 0 shadow map).
 * - Sangat kontras dari Harta Karun 27-jam reguler (oktahedron kristal berpendar,
 *   2 cincin energi berputar berlawanan, aura pendaran lembut, warna unik #1 s.d. #13).
 * - Hitbox sentuh luas transparan nyaman diklik di PC & HP.
 * - Patuh penuh Smart Eco Mode: 0 kalkulasi saat tersembunyi atau `isIdle === true`.
 */

import * as THREE from 'three';

export function createAnomalyPropManager(scene, interactiveObjects, registerInteractive) {
  const root = new THREE.Group();
  root.name = 'game-anomaly-prop-root';
  root.visible = false;

  // Inti kristal oktahedron luar
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.92,
    roughness: 0.16,
    metalness: 0.25,
  });
  const outerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
  outerCrystal.scale.set(0.85, 1.32, 0.85);
  outerCrystal.position.y = 1.15;
  root.add(outerCrystal);

  // Inti prismatik dalam (kontras putih-terang)
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfef08a,
    emissiveIntensity: 0.85,
    roughness: 0.12,
  });
  const innerCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), innerMat);
  innerCrystal.position.y = 1.15;
  root.add(innerCrystal);

  // 2 Cincin energi bercahaya berputar mengelilingi kristal
  const ringMat1 = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const energyRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.038, 6, 24), ringMat1);
  energyRing1.position.y = 1.15;
  energyRing1.rotation.x = 1.1;
  root.add(energyRing1);

  const ringMat2 = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.88,
    roughness: 0.2,
  });
  const energyRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.028, 6, 26), ringMat2);
  energyRing2.position.y = 1.15;
  energyRing2.rotation.y = 0.8;
  energyRing2.rotation.x = 0.55;
  root.add(energyRing2);

  // Aura pendaran tanah lembut
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundAura = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.98, 24), auraMat);
  groundAura.rotation.x = -Math.PI / 2;
  groundAura.position.y = 0.05;
  root.add(groundAura);

  // Tiang pendar vertikal tipis (membantu mata menangkap artefak di kejauhan tanpa silau)
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lightBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.48, 2.3, 10, 1, true), beamMat);
  lightBeam.position.y = 1.18;
  root.add(lightBeam);

  // Hitbox sentuh luas ramah jari PC & HP
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 10, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  hitbox.position.y = 1.1;
  hitbox.userData.isAnomalyHitbox = true;
  root.add(hitbox);

  const interactive = registerInteractive(root, {
    id: 'game-anomaly-relic',
    type: 'game-anomaly',
    label: '🔮 Benda Anomali Misterius',
    highlightColor: 0x2dd4bf,
    isInterior: false,
  });

  scene.add(interactive);
  interactiveObjects.push(interactive);

  const activePosition = new THREE.Vector3();
  let isCurrentlyVisible = false;

  function setDisplay({
    visible = false,
    position = null,
    anomalyNum = 1,
    colorNum = 0x2dd4bf,
    ringHex = 0xfef08a,
    scale = 1.0,
    label = '🔮 Benda Anomali Misterius',
  } = {}) {
    if (!visible || !Array.isArray(position) || position.length < 3) {
      interactive.visible = false;
      isCurrentlyVisible = false;
      return;
    }

    activePosition.set(position[0], position[1], position[2]);
    interactive.position.copy(activePosition);
    interactive.scale.setScalar(Number(scale) > 0 ? Number(scale) : 1.0);
    interactive.userData.label = label;
    interactive.userData.anomalyNum = anomalyNum;
    interactive.userData.highlightColor = colorNum;

    coreMat.color.setHex(colorNum);
    coreMat.emissive.setHex(colorNum);
    ringMat1.color.setHex(ringHex);
    ringMat1.emissive.setHex(colorNum);
    ringMat2.color.setHex(colorNum);
    ringMat2.emissive.setHex(ringHex);
    auraMat.color.setHex(colorNum);
    beamMat.color.setHex(colorNum);

    // Sinkronkan baseEmissive untuk raycaster highlight
    outerCrystal.userData.baseEmissive?.setHex(colorNum);
    energyRing1.userData.baseEmissive?.setHex(colorNum);
    energyRing2.userData.baseEmissive?.setHex(ringHex);

    interactive.visible = true;
    isCurrentlyVisible = true;
  }

  function getWorldPosition(target = new THREE.Vector3()) {
    if (!isCurrentlyVisible) return null;
    return target.copy(activePosition);
  }

  function update(elapsedTime, { isIdle = false } = {}) {
    if (!isCurrentlyVisible || isIdle) return;

    const bob = Math.sin(elapsedTime * 2.4) * 0.14;
    outerCrystal.position.y = 1.15 + bob;
    outerCrystal.rotation.y = elapsedTime * 1.15;
    outerCrystal.rotation.z = Math.sin(elapsedTime * 1.4) * 0.16;

    innerCrystal.position.y = 1.15 + bob;
    innerCrystal.rotation.y = -elapsedTime * 2.1;
    innerCrystal.rotation.x = elapsedTime * 1.3;

    energyRing1.position.y = 1.15 + bob;
    energyRing1.rotation.z = elapsedTime * 1.45;
    energyRing1.rotation.y = elapsedTime * 0.75;

    energyRing2.position.y = 1.15 + bob;
    energyRing2.rotation.z = -elapsedTime * 1.1;
    energyRing2.rotation.x = 0.55 + Math.sin(elapsedTime * 1.2) * 0.25;

    const auraPulse = 1 + Math.sin(elapsedTime * 2.8) * 0.1;
    groundAura.scale.set(auraPulse, auraPulse, 1);
    auraMat.opacity = 0.3 + Math.sin(elapsedTime * 2.8) * 0.14;
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  return {
    setDisplay,
    getWorldPosition,
    isVisible: () => isCurrentlyVisible,
    update,
    dispose,
  };
}
