import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng } from './placement.js';
import { createSoftCloudTexture } from './textures.js';
import {
  createInstancedReeds,
  createInstancedRocks,
  createSimpleBoat,
  createSimpleLantern,
  disableDecorPicking,
  disposeDecorGroup,
} from './props.js';

function makePoints(count, rng, placer) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const [x, y, z] = placer(rng, i);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    phases[i] = rng() * Math.PI * 2;
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(positions, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  return { geo, attr, positions, phases };
}

function addPoints(group, bundle, { color, size, opacity = 0.85, blending = THREE.AdditiveBlending }) {
  const mat = new THREE.PointsMaterial({
    color,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    blending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(bundle.geo, mat);
  points.frustumCulled = false;
  disableDecorPicking(points);
  group.add(points);
  return { points, mat };
}

function createPlanet(x, y, z, radius, color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 10),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  disableDecorPicking(mesh);
  return mesh;
}

function createAsteroid(x, y, z, scale, color = 0x78716c) {
  const mesh = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.7, 0),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(scale);
  mesh.userData.base = { x, y, z, phase: scale * 3.1 };
  disableDecorPicking(mesh);
  return mesh;
}

function createGull(x, y, z) {
  const gull = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const wing = new THREE.PlaneGeometry(0.55, 0.12);
  const left = new THREE.Mesh(wing, mat);
  left.position.x = -0.22;
  const right = new THREE.Mesh(wing, mat);
  right.position.x = 0.22;
  gull.add(left, right);
  gull.position.set(x, y, z);
  gull.userData = { left, right, baseY: y, phase: x * 0.2 };
  disableDecorPicking(gull);
  gull.traverse(disableDecorPicking);
  return gull;
}

function createBuoy(x, z) {
  const buoy = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.55, 8),
    new THREE.MeshLambertMaterial({ color: 0xef4444 })
  );
  body.position.y = 0.2;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 6, 5),
    new THREE.MeshLambertMaterial({ color: 0xf8fafc })
  );
  cap.position.y = 0.52;
  buoy.add(body, cap);
  buoy.position.set(x, -0.35, z);
  buoy.userData.baseY = -0.35;
  disableDecorPicking(buoy);
  buoy.traverse(disableDecorPicking);
  return buoy;
}

function createFish(x, y, z, color = 0x38bdf8) {
  const fish = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.42, 5),
    new THREE.MeshLambertMaterial({ color })
  );
  fish.rotation.z = Math.PI / 2;
  fish.position.set(x, y, z);
  fish.userData.base = { x, y, z, phase: x + z };
  disableDecorPicking(fish);
  return fish;
}

function createCoral(x, z, color) {
  const coral = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.9, 5),
    new THREE.MeshLambertMaterial({ color })
  );
  coral.position.set(x, 0.2, z);
  disableDecorPicking(coral);
  return coral;
}

function createLightRay(x, z, color = 0x7dd3fc) {
  const ray = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 8),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  ray.position.set(x, 3.2, z);
  ray.rotation.z = 0.18;
  disableDecorPicking(ray);
  return ray;
}

function createKite(x, y, z, color) {
  const kite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.7, 0.9),
    new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })
  );
  kite.position.set(x, y, z);
  kite.userData.baseY = y;
  disableDecorPicking(kite);
  return kite;
}

export function createThemeWorldFill(scene) {
  const root = new THREE.Group();
  root.name = 'ambient-theme-world-fill';
  scene.add(root);

  if (!isAmbientFlagEnabled('worldFill')) {
    return { setContext() {}, update() {}, dispose() {} };
  }

  const profile = getAmbientDeviceProfile();
  const rng = createSeededRng(424242);
  const cloudTex = createSoftCloudTexture(profile.lowPower ? 64 : 128);

  const groups = {
    'balon-angkasa': new THREE.Group(),
    'perahu-laut': new THREE.Group(),
    'bawah-air': new THREE.Group(),
    'luar-angkasa': new THREE.Group(),
    'gua-basement': new THREE.Group(),
  };
  Object.values(groups).forEach((g) => {
    g.visible = false;
    root.add(g);
  });

  const balloon = groups['balon-angkasa'];
  const balloonBirds = [];
  const balloonKites = [];
  const balloonWisps = [];
  for (let i = 0; i < scaledCount(5, profile.wildlifeScale, 2); i += 1) {
    const bird = createGull(-18 + rng() * 36, 8 + rng() * 6, -22 + rng() * 30);
    balloon.add(bird);
    balloonBirds.push(bird);
  }
  balloonKites.push(createKite(-12, 11, -16, 0xf472b6), createKite(14, 12.5, -10, 0xfacc15));
  balloonKites.forEach((k) => balloon.add(k));
  for (let i = 0; i < scaledCount(6, profile.density, 3); i += 1) {
    const wisp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.55, depthWrite: false })
    );
    wisp.position.set(-24 + rng() * 48, 4 + rng() * 5, -28 + rng() * 40);
    wisp.scale.set(8, 3.2, 1);
    disableDecorPicking(wisp);
    balloon.add(wisp);
    balloonWisps.push(wisp);
  }
  const balloonLanterns = [createSimpleLantern(-16, 2.2, -8), createSimpleLantern(16, 2.4, -6)];
  balloonLanterns.forEach((l) => balloon.add(l));
  const balloonStars = makePoints(scaledCount(80, profile.density, 30), rng, (r) => [
    (r() - 0.5) * 90,
    10 + r() * 28,
    (r() - 0.5) * 90,
  ]);
  const balloonStarView = addPoints(balloon, balloonStars, { color: 0xfef9c3, size: 0.28, opacity: 0.0 });

  const sea = groups['perahu-laut'];
  const gulls = [];
  const buoys = [];
  const jumpers = [];
  for (let i = 0; i < scaledCount(5, profile.wildlifeScale, 2); i += 1) {
    const gull = createGull(-20 + rng() * 40, 6 + rng() * 4, -18 + rng() * 28);
    sea.add(gull);
    gulls.push(gull);
  }
  [
    [-18, -8],
    [16, -12],
    [-14, 14],
    [20, 10],
  ].forEach(([x, z]) => {
    const buoy = createBuoy(x, z);
    sea.add(buoy);
    buoys.push(buoy);
  });
  sea.add(createSimpleBoat(-22, -0.4, 6, 0.5));
  sea.add(createSimpleBoat(24, -0.4, -4, -0.8, 0x78350f));
  for (let i = 0; i < scaledCount(4, profile.wildlifeScale, 2); i += 1) {
    const fish = createFish(-10 + rng() * 20, -0.2, -16 + rng() * 12, 0x7dd3fc);
    sea.add(fish);
    jumpers.push(fish);
  }

  const aqua = groups['bawah-air'];
  const aquaFish = [];
  for (let i = 0; i < scaledCount(10, profile.density, 4); i += 1) {
    const x = (rng() > 0.5 ? 1 : -1) * (12 + rng() * 10);
    aqua.add(createCoral(x, -16 + rng() * 28, [0xf472b6, 0xfb7185, 0x2dd4bf, 0xf59e0b][i % 4]));
    aqua.add(createInstancedReeds([[x + 1.2, -0.2, -10 + rng() * 18, 1.1, rng()]], 0x0f766e));
  }
  for (let i = 0; i < scaledCount(8, profile.wildlifeScale, 3); i += 1) {
    const fish = createFish(-16 + rng() * 32, 1 + rng() * 3, -14 + rng() * 24, 0x67e8f9);
    aqua.add(fish);
    aquaFish.push(fish);
  }
  aqua.add(createLightRay(-8, -10), createLightRay(9, -6, 0xa5f3fc));
  const bubbles = makePoints(scaledCount(36, profile.density, 14), rng, (r) => [
    (r() - 0.5) * 28,
    r() * 8,
    (r() - 0.5) * 28,
  ]);
  const bubbleView = addPoints(aqua, bubbles, { color: 0xe0f2fe, size: 0.16, opacity: 0.55, blending: THREE.NormalBlending });

  const space = groups['luar-angkasa'];
  const asteroids = [];
  space.add(createPlanet(-38, 16, -42, 5.5, 0x38bdf8));
  space.add(createPlanet(42, 12, -36, 3.2, 0xf59e0b));
  space.add(createPlanet(28, 22, 30, 2.2, 0xa78bfa));
  for (let i = 0; i < scaledCount(10, profile.density, 4); i += 1) {
    const rock = createAsteroid(-30 + rng() * 60, 6 + rng() * 10, -30 + rng() * 50, 0.6 + rng() * 0.9);
    space.add(rock);
    asteroids.push(rock);
  }
  const sat = new THREE.Group();
  const satBody = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.4, 0.4), new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }));
  const satWing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.5), new THREE.MeshLambertMaterial({ color: 0x1d4ed8 }));
  sat.add(satBody, satWing);
  sat.position.set(18, 14, -20);
  disableDecorPicking(sat);
  sat.traverse(disableDecorPicking);
  space.add(sat);
  const nebula = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: cloudTex, color: 0x818cf8, transparent: true, opacity: 0.28, depthWrite: false })
  );
  nebula.position.set(-20, 18, -48);
  nebula.scale.set(22, 10, 1);
  disableDecorPicking(nebula);
  space.add(nebula);
  const spaceStars = makePoints(scaledCount(90, profile.density, 36), rng, (r) => [
    (r() - 0.5) * 110,
    8 + r() * 30,
    (r() - 0.5) * 110,
  ]);
  const spaceStarView = addPoints(space, spaceStars, { color: 0xf8fafc, size: 0.32, opacity: 0.8 });

  const cave = groups['gua-basement'];
  cave.add(createInstancedRocks([
    [-14, 0, -8, 1.2, 0.2],
    [15, 0, -6, 1.1, 1.1],
    [-12, 0, 10, 1.0, 0.6],
    [13, 0, 9, 1.3, 1.4],
  ], 0x57534e));
  [createSimpleLantern(-10, 0, -12), createSimpleLantern(10, 0, -12), createSimpleLantern(-11, 0, 8)].forEach((l) => cave.add(l));
  const crystals = [];
  [[-8, 0.6, -15], [9, 0.7, -14], [0, 0.5, 14]].forEach(([x, y, z], i) => {
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.35, 0),
      new THREE.MeshLambertMaterial({ color: 0x67e8f9, emissive: 0x0891b2, emissiveIntensity: 0.45 })
    );
    crystal.position.set(x, y, z);
    disableDecorPicking(crystal);
    cave.add(crystal);
    crystals.push(crystal);
  });

  let activeTheme = 'standar';
  let timePhase = 'siang';

  function applyBalloonMood() {
    const night = timePhase === 'malam';
    const dusk = timePhase === 'sore';
    balloonBirds.forEach((b) => {
      b.visible = !night;
    });
    balloonKites.forEach((k) => {
      k.visible = !night;
    });
    balloonLanterns.forEach((l) => {
      l.visible = night || dusk;
    });
    balloonStarView.points.visible = night;
    balloonStarView.mat.opacity = night ? 0.85 : 0;
    balloonWisps.forEach((w) => {
      w.material.color.setHex(night ? 0x94a3b8 : dusk ? 0xfde4cc : 0xf8fafc);
      w.material.opacity = night ? 0.28 : dusk ? 0.62 : 0.5;
    });
  }

  function setContext({ themeId = 'standar', timePhase: nextPhase = 'siang' } = {}) {
    activeTheme = themeId;
    timePhase = nextPhase === 'malam' || nextPhase === 'sore' ? nextPhase : 'siang';
    Object.entries(groups).forEach(([id, group]) => {
      group.visible = id === activeTheme;
    });
    if (activeTheme === 'balon-angkasa') applyBalloonMood();
  }

  function update(elapsed, delta, { isIdle = false } = {}) {
    if (isIdle || !groups[activeTheme]?.visible) return;
    const dt = Math.min(0.08, Number(delta) || 0.016);

    if (activeTheme === 'balon-angkasa') {
      balloonBirds.forEach((bird, i) => {
        if (!bird.visible) return;
        bird.position.x += Math.sin(elapsed * 0.4 + i) * dt * 1.4;
        bird.position.y = bird.userData.baseY + Math.sin(elapsed * 1.3 + i) * 0.35;
        bird.userData.left.rotation.z = Math.sin(elapsed * 9 + i) * 0.5;
        bird.userData.right.rotation.z = -Math.sin(elapsed * 9 + i) * 0.5;
      });
      balloonKites.forEach((kite, i) => {
        if (!kite.visible) return;
        kite.position.y = kite.userData.baseY + Math.sin(elapsed * 0.8 + i) * 0.4;
        kite.rotation.z = Math.sin(elapsed * 0.7 + i) * 0.15;
      });
    }

    if (activeTheme === 'perahu-laut') {
      gulls.forEach((gull, i) => {
        gull.position.x += Math.cos(elapsed * 0.35 + i) * dt * 1.6;
        gull.position.y = gull.userData.baseY + Math.sin(elapsed * 1.4 + i) * 0.3;
        gull.userData.left.rotation.z = Math.sin(elapsed * 8 + i) * 0.45;
        gull.userData.right.rotation.z = -Math.sin(elapsed * 8 + i) * 0.45;
      });
      buoys.forEach((buoy, i) => {
        buoy.position.y = buoy.userData.baseY + Math.sin(elapsed * 1.5 + i) * 0.08;
      });
      jumpers.forEach((fish) => {
        const t = (elapsed * 0.7 + fish.userData.base.phase) % 3.2;
        fish.position.y = fish.userData.base.y + Math.max(0, Math.sin(t * Math.PI)) * 1.1;
        fish.rotation.x = Math.sin(t * Math.PI) * 0.8;
      });
    }

    if (activeTheme === 'bawah-air') {
      aquaFish.forEach((fish) => {
        const b = fish.userData.base;
        fish.position.x = b.x + Math.sin(elapsed * 0.6 + b.phase) * 1.4;
        fish.position.z = b.z + Math.cos(elapsed * 0.5 + b.phase) * 1.1;
      });
      for (let i = 0; i < bubbles.phases.length; i += 1) {
        bubbles.positions[i * 3 + 1] += dt * (0.6 + (i % 4) * 0.12);
        if (bubbles.positions[i * 3 + 1] > 8) bubbles.positions[i * 3 + 1] = 0.2;
      }
      bubbles.attr.needsUpdate = true;
    }

    if (activeTheme === 'luar-angkasa') {
      asteroids.forEach((rock) => {
        const b = rock.userData.base;
        rock.position.x = b.x + Math.sin(elapsed * 0.12 + b.phase) * 1.6;
        rock.rotation.y = elapsed * 0.15 + b.phase;
      });
      sat.rotation.y = elapsed * 0.08;
      spaceStarView.mat.opacity = 0.62 + Math.sin(elapsed * 1.6) * 0.18;
    }
  }

  function dispose() {
    cloudTex.dispose();
    disposeDecorGroup(root);
    scene.remove(root);
  }

  return { setContext, update, dispose };
}
