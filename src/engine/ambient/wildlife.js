import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import { createFireflyTexture } from './textures.js';

function disablePicking(object) {
  object.raycast = () => {};
  object.userData.ambientDecor = true;
}

function createBirdMesh() {
  const bird = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), bodyMat);
  body.scale.set(1.5, 0.7, 0.7);
  bird.add(body);

  const wingMat = new THREE.MeshLambertMaterial({ color: 0x334155, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(0.58, 0.16);
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.16, 0.02, 0);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.16, 0.02, 0);
  bird.add(leftWing);
  bird.add(rightWing);
  bird.userData.leftWing = leftWing;
  bird.userData.rightWing = rightWing;
  disablePicking(bird);
  bird.traverse(disablePicking);
  return bird;
}

function createButterflyMesh(colorHex) {
  const group = new THREE.Group();
  const wingMat = new THREE.MeshLambertMaterial({
    color: colorHex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });
  const wingGeo = new THREE.PlaneGeometry(0.16, 0.12);
  const left = new THREE.Mesh(wingGeo, wingMat);
  left.position.x = -0.07;
  const right = new THREE.Mesh(wingGeo, wingMat);
  right.position.x = 0.07;
  group.add(left);
  group.add(right);
  group.userData.leftWing = left;
  group.userData.rightWing = right;
  disablePicking(group);
  group.traverse(disablePicking);
  return group;
}

export function createWildlife() {
  const group = new THREE.Group();
  group.name = 'ambient-wildlife';

  if (!isAmbientFlagEnabled('wildlife')) {
    return {
      group,
      setContext() {},
      update() {},
      dispose() {},
    };
  }

  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(4242);
  const birdCount = scaledCount(6, profile.wildlifeScale, 3);
  const butterflyCount = scaledCount(8, profile.wildlifeScale, 3);
  const fireflyCount = scaledCount(42, profile.wildlifeScale, 16);

  const birds = [];
  for (let i = 0; i < birdCount; i += 1) {
    const bird = createBirdMesh();
    bird.userData.radius = 11 + rng() * 10;
    bird.userData.speed = 0.18 + rng() * 0.16;
    bird.userData.phase = rng() * Math.PI * 2;
    bird.userData.height = 8.4 + rng() * 4.2;
    bird.userData.cx = 10 + rng() * 16;
    bird.userData.cz = -10 + rng() * 14;
    group.add(bird);
    birds.push(bird);
  }

  const butterflies = [];
  const butterflyColors = [0xf9a8d4, 0xfde68a, 0xc4b5fd, 0xfdba74, 0xfda4af];
  for (let i = 0; i < butterflyCount; i += 1) {
    const fly = createButterflyMesh(butterflyColors[i % butterflyColors.length]);
    fly.userData.cx = -28 + rng() * 16;
    fly.userData.cz = -26 + rng() * 18;
    fly.userData.phase = rng() * Math.PI * 2;
    fly.userData.radius = 0.7 + rng() * 1.1;
    group.add(fly);
    butterflies.push(fly);
  }

  const fireflyTex = createFireflyTexture();
  const fireflyPositions = new Float32Array(fireflyCount * 3);
  const fireflyPhases = new Float32Array(fireflyCount);
  for (let i = 0; i < fireflyCount; i += 1) {
    fireflyPositions[i * 3] = -30 + rng() * 18;
    fireflyPositions[i * 3 + 1] = 0.45 + rng() * 1.6;
    fireflyPositions[i * 3 + 2] = -28 + rng() * 16;
    fireflyPhases[i] = rng() * Math.PI * 2;
  }
  const fireflyGeo = new THREE.BufferGeometry();
  const fireflyAttr = new THREE.BufferAttribute(fireflyPositions, 3);
  fireflyAttr.setUsage(THREE.DynamicDrawUsage);
  fireflyGeo.setAttribute('position', fireflyAttr);
  const fireflyMat = new THREE.PointsMaterial({
    map: fireflyTex,
    color: 0xfef9c3,
    size: profile.lowPower ? 0.28 : 0.34,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  fireflies.name = 'ambient-fireflies';
  fireflies.frustumCulled = false;
  disablePicking(fireflies);
  group.add(fireflies);

  let outdoor = true;
  let paused = false;
  let timePhase = 'siang';

  function applyVisibility() {
    const show = outdoor && !paused;
    group.visible = show;
    const night = timePhase === 'malam';
    const dayish = timePhase !== 'malam';
    birds.forEach((bird) => {
      bird.visible = show && dayish;
    });
    butterflies.forEach((fly) => {
      fly.visible = show && dayish;
    });
    fireflies.visible = show && night;
  }

  function setContext({ outdoor: nextOutdoor = true, timePhase: nextPhase = 'siang', paused: nextPaused = false } = {}) {
    outdoor = Boolean(nextOutdoor);
    paused = Boolean(nextPaused);
    timePhase = nextPhase === 'malam' || nextPhase === 'sore' ? nextPhase : 'siang';
    applyVisibility();
  }

  function update(elapsedTime, _delta, { isIdle = false } = {}) {
    if (!group.visible || isIdle) return;

    if (timePhase !== 'malam') {
      for (let i = 0; i < birds.length; i += 1) {
        const bird = birds[i];
        const t = elapsedTime * bird.userData.speed + bird.userData.phase;
        bird.position.set(
          bird.userData.cx + Math.cos(t) * bird.userData.radius,
          bird.userData.height + Math.sin(t * 1.7) * 0.35,
          bird.userData.cz + Math.sin(t) * bird.userData.radius * 0.72
        );
        bird.rotation.y = -t + Math.PI * 0.5;
        const flap = Math.sin(elapsedTime * 10 + bird.userData.phase) * 0.55;
        bird.userData.leftWing.rotation.z = flap;
        bird.userData.rightWing.rotation.z = -flap;
      }

      for (let i = 0; i < butterflies.length; i += 1) {
        const fly = butterflies[i];
        const t = elapsedTime * 0.7 + fly.userData.phase;
        fly.position.set(
          fly.userData.cx + Math.cos(t) * fly.userData.radius,
          0.55 + Math.sin(t * 2.4) * 0.22,
          fly.userData.cz + Math.sin(t * 1.3) * fly.userData.radius
        );
        fly.rotation.y = t;
        const flap = 0.35 + Math.abs(Math.sin(elapsedTime * 14 + fly.userData.phase)) * 0.9;
        fly.userData.leftWing.rotation.y = flap;
        fly.userData.rightWing.rotation.y = -flap;
      }
    } else {
      for (let i = 0; i < fireflyCount; i += 1) {
        const phase = fireflyPhases[i];
        fireflyPositions[i * 3] += Math.sin(elapsedTime * 0.6 + phase) * 0.004;
        fireflyPositions[i * 3 + 1] = 0.5 + Math.sin(elapsedTime * 1.3 + phase) * 0.28 + (i % 5) * 0.12;
        fireflyPositions[i * 3 + 2] += Math.cos(elapsedTime * 0.5 + phase) * 0.004;
      }
      fireflyAttr.needsUpdate = true;
      fireflyMat.opacity = 0.55 + Math.sin(elapsedTime * 2.4) * 0.28;
    }
  }

  function dispose() {
    fireflyGeo.dispose();
    fireflyMat.dispose();
    fireflyTex.dispose();
    group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((mat) => mat.dispose());
        else child.material.dispose();
      }
    });
  }

  applyVisibility();
  return { group, setContext, update, dispose };
}
