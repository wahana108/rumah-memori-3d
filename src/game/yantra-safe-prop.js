/**
 * Prop 3D Suaka Yantra — Lambang Yantra / Sigil Suaka Bercahaya (Fase v2.6 — `src/game/`).
 *
 * - 100% prosedural Three.js + Canvas Texture (0 file eksternal, 0 shadow map).
 * - Berwujud cakram geometris Sri Yantra / bintang suci berpendar emas-toska dengan
 *   2 cincin suci berputar & pilar sinar vertikal lembut agar mudah dikenali dari jarak
 *   jauh saat pemain berlari panik di dunia memori normal (`phase === 'escape_world'`).
 * - Hitbox sentuh luas ramah PC & HP.
 * - Patuh penuh Smart Eco Mode: 0 kalkulasi saat tersembunyi atau `isIdle === true`.
 */

import * as THREE from 'three';
import { drawFittedSignText } from '../engine/sign-text.js';

function createYantraSigilTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);

  // Aura dasar emas-toska lembut
  const bgGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 248);
  bgGrad.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
  bgGrad.addColorStop(0.42, 'rgba(45, 212, 191, 0.72)');
  bgGrad.addColorStop(0.78, 'rgba(13, 148, 136, 0.42)');
  bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 248, 0, Math.PI * 2);
  ctx.fill();

  // Lingkaran suci luar
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 220, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Kelopak teratai 12 penjuru
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 12; i += 1) {
    ctx.rotate((Math.PI * 2) / 12);
    ctx.beginPath();
    ctx.moveTo(-16, -158);
    ctx.quadraticCurveTo(0, -214, 16, -158);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.68)' : 'rgba(94, 234, 212, 0.65)';
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Geometri Sri Yantra (segitiga naik & turun saling mengunci)
  const drawTriangle = (radius, upward, strokeColor, lineWidth) => {
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const angle = (upward ? -Math.PI / 2 : Math.PI / 2) + (i * Math.PI * 2) / 3;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  };

  drawTriangle(152, true, '#fef08a', 7);
  drawTriangle(152, false, '#5eead4', 7);
  drawTriangle(108, true, '#fde047', 6);
  drawTriangle(108, false, '#99f6e4', 6);
  drawTriangle(66, true, '#ffffff', 5);
  drawTriangle(66, false, '#fde047', 5);

  // Bindu (titik inti bercahaya di pusat)
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createYantraLabelSprite(text = '🛡️ Suaka Yantra (Klik!)') {
  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 132;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 12;
  const y = 12;
  const w = canvas.width - 24;
  const h = canvas.height - 24;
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

  ctx.fillStyle = 'rgba(12, 31, 34, 0.9)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  drawFittedSignText(ctx, text, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 2,
    maxWidth: canvas.width - 64,
    maxHeight: 74,
    baseFontSize: 34,
    minFontSize: 18,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: '#fef08a',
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
  sprite.scale.set(4.8, 1.12, 1);
  return sprite;
}

export function createYantraSafePropManager(scene, interactiveObjects, registerInteractive) {
  const root = new THREE.Group();
  root.name = 'game-yantra-safe-root';
  root.visible = false;

  const sigilTex = createYantraSigilTexture();

  // Cakram Sri Yantra melayang tegak menghadap ruang
  const discGroup = new THREE.Group();
  discGroup.position.y = 1.65;

  const discMat = new THREE.MeshBasicMaterial({
    map: sigilTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const discMesh = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32), discMat);
  discGroup.add(discMesh);

  // Bingkai torus emas di sekeliling cakram
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.55,
  });
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.055, 8, 32), rimMat);
  discGroup.add(rimRing);

  // Cincin toska ortogonal berputar
  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.04, 6, 30), outerRingMat);
  outerRing.rotation.x = 1.1;
  discGroup.add(outerRing);

  root.add(discGroup);

  // Pilar sinar suaka vertikal lembut setinggi ~12m agar mudah dikenali dari kejauhan saat panik
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const skyBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.05, 12.5, 14, 1, true), beamMat);
  skyBeam.position.y = 6.25;
  root.add(skyBeam);

  const innerBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 11.5, 12, 1, true), innerBeamMat);
  innerBeam.position.y = 5.75;
  root.add(innerBeam);

  // Aura sigil di permukaan lantai
  const groundAuraMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const groundAura = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.55, 28), groundAuraMat);
  groundAura.rotation.x = -Math.PI / 2;
  groundAura.position.y = 0.06;
  root.add(groundAura);

  // Label melayang jelas (clickable)
  const labelSprite = createYantraLabelSprite('🛡️ Suaka Yantra (Klik!)');
  labelSprite.position.set(0, 3.65, 0);
  root.add(labelSprite);

  // Hitbox luas ramah PC & layar sentuh HP saat berlari panik
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(1.65, 10, 8),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  hitbox.position.y = 1.6;
  hitbox.userData.isYantraHitbox = true;
  root.add(hitbox);

  const interactive = registerInteractive(root, {
    id: 'game-yantra-safe',
    type: 'game-yantra',
    label: '🛡️ Suaka Yantra — Klik untuk Amankan Diri & Reset Waktu!',
    highlightColor: 0xfbbf24,
    isInterior: false,
  });

  scene.add(interactive);
  interactiveObjects.push(interactive);

  // ============================================================================
  // Mode 2 (v2.6.3): Pilar Sinar Vertikal Tembus Atap + Pendaran Pintu Masuk
  // (Non-interaktif dari luar — memberi sinyal jelas bahwa Suaka Yantra ada di dalam ruangan!)
  // ============================================================================
  const roofBeaconRoot = new THREE.Group();
  roofBeaconRoot.name = 'game-yantra-roof-beacon';
  roofBeaconRoot.visible = false;

  const roofOuterBeamMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const roofOuterBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.85, 28.0, 16, 1, true),
    roofOuterBeamMat
  );
  roofOuterBeam.position.y = 14.0;
  roofBeaconRoot.add(roofOuterBeam);

  const roofInnerBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const roofInnerBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.78, 28.0, 14, 1, true),
    roofInnerBeamMat
  );
  roofInnerBeam.position.y = 14.0;
  roofBeaconRoot.add(roofInnerBeam);

  const roofHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const roofHaloLow = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.75, 28), roofHaloMat);
  roofHaloLow.rotation.x = -Math.PI / 2;
  roofHaloLow.position.y = 8.6;
  roofBeaconRoot.add(roofHaloLow);

  const roofHaloHigh = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.38, 28), roofHaloMat);
  roofHaloHigh.rotation.x = -Math.PI / 2;
  roofHaloHigh.position.y = 12.8;
  roofBeaconRoot.add(roofHaloHigh);

  const roofBeaconLabel = createYantraLabelSprite('🚪✨ Suaka Yantra di Dalam Ruangan!');
  roofBeaconLabel.scale.set(6.4, 1.45, 1);
  roofBeaconLabel.position.set(0, 11.4, 0);
  roofBeaconRoot.add(roofBeaconLabel);

  // Pendaran halus di sekitar pintu masuk bangunan
  const entranceGlowGroup = new THREE.Group();
  entranceGlowGroup.visible = false;
  const entranceDiscMat = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const entranceRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.45, 26), entranceDiscMat);
  entranceRing.rotation.x = -Math.PI / 2;
  entranceRing.position.y = 0.07;
  entranceGlowGroup.add(entranceRing);

  const entrancePillarMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const entrancePillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.95, 3.2, 14, 1, true),
    entrancePillarMat
  );
  entrancePillar.position.y = 1.6;
  entranceGlowGroup.add(entrancePillar);

  scene.add(roofBeaconRoot);
  scene.add(entranceGlowGroup);

  const activePosition = new THREE.Vector3();
  let isCurrentlyVisible = false;
  let isRoofBeaconVisible = false;

  function setDisplay({
    visible = false,
    mode = 'clickable', // 'clickable' | 'roof-beacon'
    position = null,
    entrancePosition = null,
    scale = 1.0,
    isIndoorRoom = false,
    label = '🛡️ Suaka Yantra — Klik untuk Amankan Diri!',
  } = {}) {
    if (!visible || !Array.isArray(position) || position.length < 3) {
      interactive.visible = false;
      roofBeaconRoot.visible = false;
      entranceGlowGroup.visible = false;
      isCurrentlyVisible = false;
      isRoofBeaconVisible = false;
      return;
    }

    if (mode === 'roof-beacon') {
      interactive.visible = false;
      isCurrentlyVisible = false;
      roofBeaconRoot.position.set(position[0], position[1], position[2]);
      roofBeaconRoot.visible = true;
      isRoofBeaconVisible = true;
      if (Array.isArray(entrancePosition) && entrancePosition.length >= 3) {
        entranceGlowGroup.position.set(entrancePosition[0], entrancePosition[1], entrancePosition[2]);
        entranceGlowGroup.visible = true;
      } else {
        entranceGlowGroup.visible = false;
      }
      return;
    }

    roofBeaconRoot.visible = false;
    entranceGlowGroup.visible = false;
    isRoofBeaconVisible = false;

    const clampedScale = Math.max(0.45, Math.min(1.5, Number(scale) || 1.0));
    activePosition.set(position[0], position[1], position[2]);
    interactive.position.copy(activePosition);
    interactive.scale.setScalar(clampedScale);
    interactive.userData.label = label;
    // Di ruang interior, sesuaikan tinggi pilar sinar agar rapi di bawah plafon
    skyBeam.scale.set(1, isIndoorRoom ? 0.28 : 1, 1);
    skyBeam.position.y = isIndoorRoom ? 1.85 : 6.25;
    innerBeam.scale.set(1, isIndoorRoom ? 0.28 : 1, 1);
    innerBeam.position.y = isIndoorRoom ? 1.72 : 5.75;
    interactive.visible = true;
    isCurrentlyVisible = true;
  }

  function getWorldPosition(target = new THREE.Vector3()) {
    if (!isCurrentlyVisible) return null;
    return target.copy(activePosition);
  }

  function update(elapsedTime, { isIdle = false } = {}) {
    if ((!isCurrentlyVisible && !isRoofBeaconVisible) || isIdle) return;

    if (isCurrentlyVisible) {
      const bob = Math.sin(elapsedTime * 2.3) * 0.16;
      discGroup.position.y = 1.65 + bob;
      discGroup.rotation.y = elapsedTime * 0.9;
      outerRing.rotation.z = -elapsedTime * 1.35;
      outerRing.rotation.x = 1.1 + Math.sin(elapsedTime * 1.4) * 0.28;

      const auraPulse = 1 + Math.sin(elapsedTime * 3.1) * 0.14;
      groundAura.scale.set(auraPulse, auraPulse, 1);
      groundAuraMat.opacity = 0.36 + Math.sin(elapsedTime * 3.1) * 0.18;
      beamMat.opacity = 0.17 + Math.sin(elapsedTime * 2.6) * 0.06;
      labelSprite.position.y = 3.65 + bob * 0.6;
    }

    if (isRoofBeaconVisible) {
      const pulse = 1 + Math.sin(elapsedTime * 2.8) * 0.14;
      roofOuterBeamMat.opacity = 0.24 + Math.sin(elapsedTime * 2.4) * 0.08;
      roofInnerBeamMat.opacity = 0.36 + Math.cos(elapsedTime * 3.1) * 0.1;
      roofHaloLow.scale.set(pulse, pulse, 1);
      roofHaloHigh.scale.set(1.06 - (pulse - 1) * 0.6, 1.06 - (pulse - 1) * 0.6, 1);
      roofBeaconLabel.position.y = 11.4 + Math.sin(elapsedTime * 2.0) * 0.28;
      if (entranceGlowGroup.visible) {
        entranceRing.scale.set(pulse, pulse, 1);
        entranceDiscMat.opacity = 0.42 + Math.sin(elapsedTime * 3.2) * 0.18;
        entrancePillarMat.opacity = 0.18 + Math.sin(elapsedTime * 2.6) * 0.08;
      }
    }
  }

  function dispose() {
    sigilTex.dispose();
    labelSprite.material.map?.dispose();
    roofBeaconLabel.material.map?.dispose();
    [root, roofBeaconRoot, entranceGlowGroup].forEach((grp) => {
      grp.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
    });
  }

  return {
    setDisplay,
    getWorldPosition,
    isVisible: () => isCurrentlyVisible || isRoofBeaconVisible,
    update,
    dispose,
  };
}
