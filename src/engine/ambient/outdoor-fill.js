import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import {
  createInstancedBamboo,
  createInstancedBushes,
  createInstancedPalms,
  createInstancedReeds,
  createInstancedRicePatches,
  createInstancedRocks,
  createSimpleBoat,
  createSimpleLantern,
  disposeDecorGroup,
} from './props.js';

function isOutsideYard(x, z) {
  const inYard = x > -15.2 && x < 15.2 && z > -17.8 && z < 10.4;
  const onRoad = z > 9.6 && z < 15.8 && Math.abs(x) < 150;
  const onOuterPath =
    (Math.abs(x + 16.6) < 1.6 && z > -21 && z < 11) ||
    (Math.abs(x - 16.6) < 1.6 && z > -21 && z < 11) ||
    (z > -20.8 && z < -17.6 && Math.abs(x) < 19);
  return !inYard && !onRoad && !onOuterPath;
}

function scatterOutside({ count, rng, minX, maxX, minZ, maxZ, y = 0 }) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 20) {
    guard += 1;
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    if (!isOutsideYard(x, z)) continue;
    if (x > 24.5) continue;
    points.push([x, y, z, 0.75 + rng() * 0.55, rng() * Math.PI * 2]);
  }
  return points;
}

export function createHouseOutdoorFill() {
  const group = new THREE.Group();
  group.name = 'ambient-house-outdoor-fill';

  if (!isAmbientFlagEnabled('outdoorFill') && !isAmbientFlagEnabled('groundCover')) {
    return { group, setContext() {}, dispose() {} };
  }

  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(19021);
  const bushCount = scaledCount(46, profile.density, 16);
  const rockCount = scaledCount(22, profile.density, 8);
  const reedCount = scaledCount(28, profile.density, 10);
  const palmCount = scaledCount(10, profile.density, 4);
  const bambooCount = scaledCount(14, profile.density, 6);
  const riceCount = scaledCount(8, profile.density, 3);

  group.add(createInstancedBushes(scatterOutside({ count: bushCount, rng, minX: -34, maxX: 17, minZ: -34, maxZ: 8 }), 0x3f7a3a));
  group.add(createInstancedRocks(scatterOutside({ count: rockCount, rng, minX: -32, maxX: 22, minZ: -32, maxZ: 6 }), 0x78716c));
  group.add(createInstancedReeds(scatterOutside({ count: reedCount, rng, minX: 18.6, maxX: 23.6, minZ: -28, maxZ: 10 }), 0x4d7c0f));
  group.add(createInstancedPalms(scatterOutside({ count: palmCount, rng, minX: 18.8, maxX: 23.2, minZ: -24, maxZ: 6 })));
  group.add(createInstancedBamboo(scatterOutside({ count: bambooCount, rng, minX: -33, maxX: -18, minZ: -28, maxZ: 4 })));
  group.add(createInstancedRicePatches(scatterOutside({ count: riceCount, rng, minX: -32, maxX: -19, minZ: -18, maxZ: 2 }), 0x4d7c0f));

  group.add(createSimpleLantern(-18.4, 0, 11.8));
  group.add(createSimpleLantern(18.4, 0, 11.8));
  group.add(createSimpleBoat(28.5, -0.08, -6.5, 0.4));
  group.add(createSimpleBoat(34.2, -0.08, 8.2, -0.7, 0x78350f));

  function setContext({ outdoor = true } = {}) {
    group.visible = Boolean(outdoor);
  }

  function dispose() {
    disposeDecorGroup(group);
  }

  return { group, setContext, dispose };
}
