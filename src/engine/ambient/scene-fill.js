import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import { createSoftCloudTexture } from './textures.js';
import {
  createInstancedBushes,
  createInstancedRocks,
  disableDecorPicking,
  disposeDecorGroup,
} from './props.js';

function addDriftRocks(group, count, rng, color, yBase, spread) {
  const rocks = [];
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.45, 0),
      new THREE.MeshLambertMaterial({ color })
    );
    const x = (rng() - 0.5) * spread;
    const y = yBase + rng() * 6;
    const z = (rng() - 0.5) * spread;
    mesh.position.set(x, y, z);
    mesh.userData.base = { x, y, z, phase: rng() * 6 };
    disableDecorPicking(mesh);
    group.add(mesh);
    rocks.push(mesh);
  }
  return rocks;
}

function addGlowPoints(group, count, rng, color, spread, yBase) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (rng() - 0.5) * spread;
    positions[i * 3 + 1] = yBase + rng() * 5;
    positions[i * 3 + 2] = (rng() - 0.5) * spread;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color,
    size: 0.18,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  disableDecorPicking(points);
  group.add(points);
  return { points, mat, positions, geo };
}

export function createCosmosWorldFill(cosmosId) {
  const group = new THREE.Group();
  group.name = `ambient-cosmos-fill-${cosmosId}`;
  if (!isAmbientFlagEnabled('worldFill')) {
    return { group, update() {}, dispose() {} };
  }
  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(cosmosId.length * 17 + 5);
  const rocks = addDriftRocks(
    group,
    scaledCount(cosmosId === 'ntt-planet-alien' ? 6 : 9, profile.density, 3),
    rng,
    cosmosId === 'ntt-planet-alien' ? 0x6d28d9 : 0x64748b,
    8,
    70
  );
  if (cosmosId !== 'ntt-planet-alien') {
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 12, 10),
      new THREE.MeshLambertMaterial({ color: cosmosId === 'ntt-roket' ? 0x38bdf8 : 0xa78bfa })
    );
    planet.position.set(-32, 18, -40);
    disableDecorPicking(planet);
    group.add(planet);
  }
  const glow = addGlowPoints(group, scaledCount(24, profile.density, 10), rng, 0xe0f2fe, 50, 6);

  function update(elapsed, _delta, { isIdle = false } = {}) {
    if (isIdle) return;
    rocks.forEach((rock) => {
      const b = rock.userData.base;
      rock.position.y = b.y + Math.sin(elapsed * 0.25 + b.phase) * 0.4;
      rock.rotation.y = elapsed * 0.12 + b.phase;
    });
    glow.mat.opacity = 0.5 + Math.sin(elapsed * 1.4) * 0.18;
  }

  function dispose() {
    disposeDecorGroup(group);
  }

  return { group, update, dispose };
}

export function createDimensionWorldFill(dimensionId) {
  const group = new THREE.Group();
  group.name = `ambient-dimension-fill-${dimensionId}`;
  if (!isAmbientFlagEnabled('worldFill')) {
    return { group, update() {}, dispose() {} };
  }
  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(dimensionId.length * 23 + 9);
  const palette = {
    'maluku-tanah': 0xd6d3d1,
    'maluku-air': 0x67e8f9,
    'maluku-api': 0xfb7185,
    'maluku-angin': 0xe2e8f0,
    'maluku-eter': 0xc4b5fd,
  };
  const color = palette[dimensionId] || 0xe2e8f0;
  const rocks = addDriftRocks(group, scaledCount(7, profile.density, 3), rng, color, 4, 36);
  const glow = addGlowPoints(group, scaledCount(28, profile.density, 12), rng, color, 28, 1.2);

  if (dimensionId === 'maluku-air') {
    for (let i = 0; i < scaledCount(6, profile.density, 3); i += 1) {
      const weed = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 1.4, 4),
        new THREE.MeshLambertMaterial({ color: 0x0f766e })
      );
      const ang = rng() * Math.PI * 2;
      weed.position.set(Math.cos(ang) * 8.5, 0.4, Math.sin(ang) * 8.5);
      disableDecorPicking(weed);
      group.add(weed);
    }
  }
  if (dimensionId === 'maluku-angin' || dimensionId === 'maluku-eter') {
    const tex = createSoftCloudTexture(64);
    for (let i = 0; i < 3; i += 1) {
      const wisp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: tex,
          color,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
        })
      );
      wisp.position.set(-10 + i * 9, 6 + i, -12);
      wisp.scale.set(7, 2.6, 1);
      disableDecorPicking(wisp);
      group.add(wisp);
    }
  }

  function update(elapsed, _delta, { isIdle = false } = {}) {
    if (isIdle) return;
    rocks.forEach((rock) => {
      const b = rock.userData.base;
      rock.position.y = b.y + Math.sin(elapsed * 0.3 + b.phase) * 0.25;
    });
    glow.mat.opacity = 0.45 + Math.sin(elapsed * 1.5) * 0.2;
  }

  function dispose() {
    disposeDecorGroup(group);
  }

  return { group, update, dispose };
}

export function createHeavenWorldFill(dimensionId = 'heaven') {
  const group = new THREE.Group();
  group.name = `ambient-heaven-fill-${dimensionId}`;
  if (!isAmbientFlagEnabled('worldFill')) {
    return { group, update() {}, dispose() {} };
  }
  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(77);
  const flowers = [];
  for (let i = 0; i < scaledCount(16, profile.density, 6); i += 1) {
    const ang = rng() * Math.PI * 2;
    const rad = 9 + rng() * 5;
    flowers.push([Math.cos(ang) * rad, 0, Math.sin(ang) * rad, 0.7 + rng() * 0.4, rng()]);
  }
  group.add(createInstancedBushes(flowers, 0xf9a8d4));
  const glow = addGlowPoints(group, scaledCount(30, profile.density, 12), rng, 0xfef3c7, 24, 0.8);

  function update(elapsed, _delta, { isIdle = false } = {}) {
    if (isIdle) return;
    glow.mat.opacity = 0.4 + Math.sin(elapsed * 1.2) * 0.18;
  }

  function dispose() {
    disposeDecorGroup(group);
  }

  return { group, update, dispose };
}

export function createQuietWorldFill(kind) {
  const group = new THREE.Group();
  group.name = `ambient-quiet-fill-${kind}`;
  if (!isAmbientFlagEnabled('worldFill')) {
    return { group, update() {}, dispose() {} };
  }
  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(kind.length * 13 + 2);
  if (kind === 'hell') {
    addDriftRocks(group, scaledCount(6, profile.density, 3), rng, 0x7f1d1d, 3, 30);
  } else if (kind === 'rest') {
    group.add(createInstancedRocks([
      [-10, 0, -8, 0.8, 0.2],
      [11, 0, -7, 0.7, 1],
      [-9, 0, 9, 0.9, 0.5],
    ], 0x64748b));
  } else if (kind === 'basement') {
    group.add(createInstancedRocks([
      [-8, 0, -6, 0.7, 0.3],
      [8, 0, 6, 0.8, 1.2],
    ], 0x44403c));
  } else if (kind === 'papua') {
    group.add(createInstancedRocks([
      [-12, 0, -10, 1.1, 0.4],
      [13, 0, -9, 1.0, 1.1],
      [0, 0, 14, 0.9, 0.7],
    ], 0x57534e));
  }
  const glow = addGlowPoints(
    group,
    scaledCount(16, profile.density, 8),
    rng,
    kind === 'hell' ? 0xfb7185 : 0xe0f2fe,
    22,
    1
  );

  function update(elapsed, _delta, { isIdle = false } = {}) {
    if (isIdle) return;
    glow.mat.opacity = 0.35 + Math.sin(elapsed * 1.1) * 0.12;
  }

  function dispose() {
    disposeDecorGroup(group);
  }

  return { group, update, dispose };
}
