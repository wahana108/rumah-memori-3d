import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import {
  createInstancedBamboo,
  createInstancedBushes,
  createInstancedPalms,
  createInstancedReeds,
  createInstancedRocks,
  createSimpleBoat,
  disposeDecorGroup,
} from './props.js';

const STYLE_PRESETS = Object.freeze({
  'tropical-bali': { palms: 14, bamboo: 6, bushes: 18, rocks: 10, reeds: 10, rice: 6, boats: 2, bushHex: 0x3f8f3d, palmLeaf: 0x3f8f3d },
  'coastal-jawa': { palms: 8, bamboo: 4, bushes: 14, rocks: 16, reeds: 14, rice: 2, boats: 3, bushHex: 0x0f766e, palmLeaf: 0x14b8a6 },
  'highland-kalimantan': { palms: 4, bamboo: 12, bushes: 22, rocks: 12, reeds: 4, rice: 0, boats: 1, bushHex: 0x166534, palmLeaf: 0x15803d },
  'arcade-sulawesi': { palms: 8, bamboo: 6, bushes: 16, rocks: 12, reeds: 8, rice: 2, boats: 2, bushHex: 0x3f6212, palmLeaf: 0x4d7c0f },
  'cosmos-ntt': { palms: 6, bamboo: 0, bushes: 8, rocks: 10, reeds: 4, rice: 0, boats: 2, bushHex: 0x5b21b6, palmLeaf: 0x38bdf8 },
  'maluku-elements': { palms: 6, bamboo: 2, bushes: 10, rocks: 12, reeds: 6, rice: 0, boats: 2, bushHex: 0x0f766e, palmLeaf: 0x67e8f9 },
  'sumatra-biomes': { palms: 8, bamboo: 10, bushes: 20, rocks: 10, reeds: 6, rice: 4, boats: 1, bushHex: 0x3f6212, palmLeaf: 0x4d7c0f },
  'papua-mystic': { palms: 3, bamboo: 4, bushes: 12, rocks: 16, reeds: 4, rice: 0, boats: 1, bushHex: 0x115e59, palmLeaf: 0x0f766e },
});

function blockedStandardIsland(x, z, landmarks = []) {
  if (x * x + z * z < 18) return true;
  const spots = landmarks.length
    ? landmarks.map((lm) => [lm.quadrantPos.x, lm.quadrantPos.z])
    : [
        [-10.2, 9.2],
        [10.2, 9.2],
        [10.2, -9.2],
        [-10.2, -9.2],
      ];
  for (const [lx, lz] of spots) {
    const dx = x - lx;
    const dz = z - lz;
    if (dx * dx + dz * dz < 46) return true;
  }
  if (Math.abs(x) < 1.3 && z > 2 && z < 18) return true;
  const diag = Math.abs(Math.abs(x) - Math.abs(z));
  if (diag < 1.3 && Math.abs(x) < 13 && Math.abs(z) < 13) return true;
  return false;
}

function scatterRing({ count, rng, minR, maxR, y, blocked }) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 24) {
    guard += 1;
    const ang = rng() * Math.PI * 2;
    const rad = minR + rng() * (maxR - minR);
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (blocked?.(x, z)) continue;
    points.push([x, y, z, 0.7 + rng() * 0.5, rng() * Math.PI * 2]);
  }
  return points;
}

function scatterAroundLandmarks(landmarks, count, rng, y, radius = 5.4) {
  const points = [];
  if (!landmarks?.length) return points;
  for (let i = 0; i < count; i += 1) {
    const lm = landmarks[i % landmarks.length];
    const ang = rng() * Math.PI * 2;
    const rad = radius + rng() * 1.4;
    points.push([
      lm.quadrantPos.x + Math.cos(ang) * rad,
      y,
      lm.quadrantPos.z + Math.sin(ang) * rad,
      0.65 + rng() * 0.4,
      rng() * Math.PI * 2,
    ]);
  }
  return points;
}

export function createIslandOutdoorFill(islandCfg) {
  const group = new THREE.Group();
  group.name = `ambient-island-fill-${islandCfg?.id || 'island'}`;
  if (!isAmbientFlagEnabled('outdoorFill') || !islandCfg) return group;

  const profile = getAmbientDeviceProfile();
  const preset = STYLE_PRESETS[islandCfg.decorStyle] || STYLE_PRESETS['tropical-bali'];
  const rng = createSeededRng(islandCfg.id.length * 97 + 11);
  const layout = islandCfg.layoutMode || 'single';
  const y = 0.5;
  const multi = layout === 'archipelago-4' || layout === 'elements-5';

  const scaleCount = (n) => (n <= 0 ? 0 : scaledCount(n, profile.density, Math.min(2, n)));

  if (multi) {
    const palms = scatterAroundLandmarks(islandCfg.landmarks, scaleCount(preset.palms), rng, y, 5.6);
    const rocks = scatterAroundLandmarks(islandCfg.landmarks, scaleCount(preset.rocks), rng, y, 5.1);
    const bushes = scatterAroundLandmarks(islandCfg.landmarks, scaleCount(preset.bushes), rng, y, 4.8);
    group.add(createInstancedPalms(palms, { leafHex: preset.palmLeaf }));
    group.add(createInstancedRocks(rocks, 0x64748b));
    group.add(createInstancedBushes(bushes, preset.bushHex));
  } else {
    const blocked = (x, z) => blockedStandardIsland(x, z, islandCfg.landmarks);
    group.add(createInstancedPalms(scatterRing({ count: scaleCount(preset.palms), rng, minR: 15.4, maxR: 18.6, y, blocked }), { leafHex: preset.palmLeaf }));
    group.add(createInstancedBamboo(scatterRing({ count: scaleCount(preset.bamboo), rng, minR: 14.8, maxR: 17.6, y, blocked }), preset.bushHex));
    group.add(createInstancedBushes(scatterRing({ count: scaleCount(preset.bushes), rng, minR: 14.6, maxR: 17.8, y, blocked }), preset.bushHex));
    group.add(createInstancedRocks(scatterRing({ count: scaleCount(preset.rocks), rng, minR: 17.2, maxR: 19.8, y: 0.12, blocked }), 0x78716c));
    group.add(createInstancedReeds(scatterRing({ count: scaleCount(preset.reeds), rng, minR: 17.6, maxR: 20.2, y: 0.05, blocked }), 0x4d7c0f));
  }

  const boatCount = scaleCount(preset.boats);
  for (let i = 0; i < boatCount; i += 1) {
    const ang = rng() * Math.PI * 2;
    const rad = multi ? 16 + rng() * 6 : 24 + rng() * 5;
    group.add(createSimpleBoat(Math.cos(ang) * rad, -0.42, Math.sin(ang) * rad, ang));
  }

  return group;
}

export function disposeIslandOutdoorFill(group) {
  if (group) disposeDecorGroup(group);
}
