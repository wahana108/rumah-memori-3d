import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import { createSoftCloudTexture } from './textures.js';

function disablePicking(object) {
  object.raycast = () => {};
  object.userData.ambientDecor = true;
}

export function createSoftClouds() {
  const group = new THREE.Group();
  group.name = 'ambient-soft-clouds';

  if (!isAmbientFlagEnabled('clouds')) {
    return {
      group,
      setContext() {},
      update() {},
      dispose() {},
    };
  }

  const profile = getAmbientDeviceProfile();
  const texture = createSoftCloudTexture(profile.lowPower ? 64 : 128);
  const rng = createSeededRng(777);
  const cloudCount = scaledCount(7, profile.density, 4);
  const clouds = [];

  for (let i = 0; i < cloudCount; i += 1) {
    const cloud = new THREE.Group();
    const puffCount = profile.lowPower ? 3 : 5;
    const material = new THREE.SpriteMaterial({
      map: texture,
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      fog: true,
    });
    for (let p = 0; p < puffCount; p += 1) {
      const sprite = new THREE.Sprite(material);
      sprite.position.set((p - 2) * 1.7 + rng() * 0.4, (rng() - 0.5) * 0.6, (rng() - 0.5) * 0.8);
      const s = 4.2 + rng() * 2.4;
      sprite.scale.set(s * 1.35, s * 0.72, 1);
      disablePicking(sprite);
      cloud.add(sprite);
    }
    cloud.position.set(-48 + rng() * 96, 16 + rng() * 6, -36 + rng() * 70);
    cloud.userData.speed = 0.35 + rng() * 0.28;
    cloud.userData.baseY = cloud.position.y;
    cloud.userData.phase = rng() * Math.PI * 2;
    disablePicking(cloud);
    group.add(cloud);
    clouds.push({ cloud, material });
  }

  let outdoor = true;
  let timePhase = 'siang';

  function applyTint() {
    const color = timePhase === 'malam' ? 0x94a3b8 : timePhase === 'sore' ? 0xfde4cc : 0xf8fafc;
    const opacity = timePhase === 'malam' ? 0.38 : timePhase === 'sore' ? 0.7 : 0.78;
    clouds.forEach(({ material }) => {
      material.color.setHex(color);
      material.opacity = opacity;
    });
  }

  function setContext({ outdoor: nextOutdoor = true, timePhase: nextPhase = 'siang' } = {}) {
    outdoor = Boolean(nextOutdoor);
    timePhase = nextPhase === 'malam' || nextPhase === 'sore' ? nextPhase : 'siang';
    group.visible = outdoor;
    applyTint();
  }

  function update(elapsedTime, delta, { isIdle = false } = {}) {
    if (!group.visible || isIdle) return;
    const dt = Math.min(0.08, Number(delta) || 0.016);
    clouds.forEach(({ cloud }) => {
      cloud.position.x += cloud.userData.speed * dt;
      cloud.position.y = cloud.userData.baseY + Math.sin(elapsedTime * 0.18 + cloud.userData.phase) * 0.25;
      if (cloud.position.x > 58) cloud.position.x = -58;
    });
  }

  function dispose() {
    texture.dispose();
    clouds.forEach(({ material }) => material.dispose());
  }

  applyTint();
  return { group, setContext, update, dispose };
}
