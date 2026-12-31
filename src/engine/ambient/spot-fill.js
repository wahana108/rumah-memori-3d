import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import {
  createInstancedBushes,
  createInstancedPalms,
  createInstancedReeds,
  createInstancedRocks,
  createSimpleBoat,
  createSimpleLantern,
  disposeDecorGroup,
} from './props.js';

function scatter({ count, rng, minX, maxX, minZ, maxZ, y, blocked }) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 20) {
    guard += 1;
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    if (blocked?.(x, z)) continue;
    points.push([x, y, z, 0.7 + rng() * 0.5, rng() * Math.PI * 2]);
  }
  return points;
}

export function createSpotOutdoorFill(spotId) {
  const group = new THREE.Group();
  group.name = `ambient-spot-fill-${spotId}`;
  if (!isAmbientFlagEnabled('outdoorFill')) return group;

  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(spotId.length * 53 + 7);

  if (spotId === 'spot-dermaga') {
    const pierBlocked = (x, z) => Math.abs(x) < 6.4 && z > -12 && z < 11;
    const sidePalms = [
      [-9.2, 0.02, -6.8, 1.15, 0.3],
      [9.4, 0.02, -6.4, 1.05, 1.2],
      [-11.6, 0.02, -1.2, 1.0, 0.7],
      [12.0, 0.02, -0.6, 0.95, 1.6],
    ];
    group.add(createInstancedPalms(sidePalms));
    group.add(createInstancedRocks(scatter({ count: scaledCount(12, profile.density, 6), rng, minX: -18, maxX: 18, minZ: -10, maxZ: 10, y: -0.15, blocked: pierBlocked }), 0x78716c));
    group.add(createInstancedReeds(scatter({ count: scaledCount(14, profile.density, 6), rng, minX: -16, maxX: 16, minZ: -8, maxZ: 9, y: -0.28, blocked: pierBlocked })));
    group.add(createSimpleLantern(-6.4, 0.1, 8.4));
    group.add(createSimpleLantern(6.4, 0.1, 8.4));
    group.add(createSimpleBoat(-14.5, -0.55, -8.5, 0.5));
    group.add(createSimpleBoat(16.2, -0.55, -3.2, -0.8));
  } else if (spotId === 'spot-kapal-selam') {
    const deckBlocked = (x, z) => Math.abs(x) < 5 && Math.abs(z) < 6;
    group.add(createInstancedRocks(scatter({ count: scaledCount(18, profile.density, 8), rng, minX: -28, maxX: 28, minZ: -36, maxZ: 10, y: -3.6, blocked: deckBlocked }), 0x164e63));
    group.add(createInstancedReeds(scatter({ count: scaledCount(22, profile.density, 8), rng, minX: -26, maxX: 26, minZ: -34, maxZ: 8, y: -3.7, blocked: deckBlocked }), 0x0f766e));
    group.add(createInstancedBushes(scatter({ count: scaledCount(10, profile.density, 4), rng, minX: -24, maxX: 24, minZ: -30, maxZ: 6, y: -3.5, blocked: deckBlocked }), 0x115e59));
  } else if (spotId === 'spot-airship') {
    const deckBlocked = (x, z) => Math.abs(x) < 6 && Math.abs(z) < 7;
    group.add(createInstancedRocks(scatter({ count: scaledCount(10, profile.density, 4), rng, minX: -30, maxX: 30, minZ: -34, maxZ: 8, y: -8, blocked: deckBlocked }), 0x64748b));
    group.add(createInstancedBushes(scatter({ count: scaledCount(8, profile.density, 3), rng, minX: -28, maxX: 28, minZ: -30, maxZ: 4, y: -7.6, blocked: deckBlocked }), 0x3f6212));
  }

  return group;
}

export function disposeSpotOutdoorFill(group) {
  if (group) disposeDecorGroup(group);
}
