import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import {
  createInstancedBushes,
  createInstancedPalms,
  createInstancedRocks,
  disposeDecorGroup,
} from './props.js';

const FACILITY_STYLE = Object.freeze({
  'bali-sekolah': { bush: 0x3f8f3d, palm: true },
  'bali-pasar': { bush: 0x4d7c0f, palm: true },
  'bali-balai-latihan': { bush: 0x3f6212, palm: false },
  'sulawesi-bengkel': { bush: 0x3f6212, palm: false },
});

export function createFacilityOutdoorFill(facilityId) {
  const group = new THREE.Group();
  group.name = `ambient-facility-fill-${facilityId}`;
  if (!isAmbientFlagEnabled('outdoorFill')) return group;

  const style = FACILITY_STYLE[facilityId] || FACILITY_STYLE['bali-sekolah'];
  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(facilityId.length * 41 + 3);
  const bushCount = scaledCount(16, profile.density, 6);
  const rockCount = scaledCount(8, profile.density, 3);
  const palmCount = style.palm ? scaledCount(6, profile.density, 2) : 0;

  const bushes = [];
  const rocks = [];
  const palms = [];
  for (let i = 0; i < bushCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    bushes.push([side * (18 + rng() * 8), 0, -16 + rng() * 28, 0.75 + rng() * 0.4, rng() * Math.PI]);
  }
  for (let i = 0; i < rockCount; i += 1) {
    rocks.push([(rng() - 0.5) * 40, 0, -22 - rng() * 6, 0.7 + rng() * 0.4, rng()]);
  }
  for (let i = 0; i < palmCount; i += 1) {
    palms.push([(rng() - 0.5) * 36, 0, 16 + rng() * 6, 0.8 + rng() * 0.35, rng() * Math.PI]);
  }

  group.add(createInstancedBushes(bushes, style.bush));
  group.add(createInstancedRocks(rocks));
  if (palms.length) group.add(createInstancedPalms(palms));
  return group;
}

export function disposeFacilityOutdoorFill(group) {
  if (group) disposeDecorGroup(group);
}
