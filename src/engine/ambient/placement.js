/**
 * Zona larangan dekorasi agar jalur, rumah, pagar, pantai, dan landmark tetap bebas.
 */
const TREE_SPOTS = Object.freeze([
  [-11.8, 6.8],
  [12.2, 6.9],
  [-11.8, -3.5],
  [-11.6, -14.2],
  [11.6, -14.2],
  [-20.4, 5.2],
  [-20.6, -11.8],
  [-18.8, -22.8],
  [0, -23.2],
  [16.2, -22.8],
]);

export function isBlockedGroundSpot(x, z) {
  if (x > -7.1 && x < 7.1 && z > -10.4 && z < 1.35) return true;
  if (Math.abs(x) < 1.7 && z > 0.2 && z < 11.2) return true;
  if (z > 9.7 && z < 15.6 && Math.abs(x) < 150) return true;
  if (x > 0.6 && x < 2.6 && z > -12.8 && z < 5.4) return true;
  if (x > -9.8 && x < -7.8 && z > -12.8 && z < 5.4) return true;
  if (z > -13.6 && z < -11.6 && x > -9.6 && x < 13.0) return true;
  if (z > 4.1 && z < 5.7 && x > 0.2 && x < 12.2) return true;
  if (z > 4.1 && z < 5.7 && x > -9.0 && x < 0.2) return true;
  if (x > -17.9 && x < -15.3 && z > -20.6 && z < 11.0) return true;
  if (x > 15.3 && x < 17.9 && z > -20.6 && z < 11.0) return true;
  if (z > -20.6 && z < -17.8 && Math.abs(x) < 18.2) return true;
  if (x > 18.4) return true;
  if (Math.abs(x) > 28 || z > 18 || z < -30) return true;
  if (Math.abs(x + 14.2) < 0.7 && z > -17.2 && z < 10) return true;
  if (Math.abs(x - 14.2) < 0.7 && z > -17.2 && z < 10) return true;
  if (Math.abs(z + 16.8) < 0.7 && Math.abs(x) < 14.6) return true;
  if (Math.abs(z - 9.5) < 0.7 && Math.abs(x) > 1.8 && Math.abs(x) < 14.6) return true;

  for (let i = 0; i < TREE_SPOTS.length; i += 1) {
    const dx = x - TREE_SPOTS[i][0];
    const dz = z - TREE_SPOTS[i][1];
    if (dx * dx + dz * dz < 1.7) return true;
  }
  return false;
}

export function createSeededRng(seed = 1337) {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return function next() {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export function scatterPoints({ count, rng, minX, maxX, minZ, maxZ, attempts = 18 }) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * attempts) {
    guard += 1;
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    if (isBlockedGroundSpot(x, z)) continue;
    points.push([x, z, rng()]);
  }
  return points;
}
