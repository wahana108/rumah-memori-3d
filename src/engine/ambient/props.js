import * as THREE from 'three';

const dummy = new THREE.Object3D();

export function disableDecorPicking(object) {
  object.raycast = () => {};
  object.userData.ambientDecor = true;
}

function applyInstances(mesh, points, writer) {
  points.forEach((point, index) => {
    writer(point, index);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.count = points.length;
  disableDecorPicking(mesh);
  return mesh;
}

export function createInstancedPalms(points, { trunkHex = 0x8d5b34, leafHex = 0x3f8f3d } = {}) {
  const group = new THREE.Group();
  if (!points.length) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.13, 1.7, 5);
  trunkGeo.translate(0, 0.85, 0);
  const leafGeo = new THREE.ConeGeometry(0.72, 0.28, 5);
  leafGeo.translate(0, 1.78, 0);
  const trunkMat = new THREE.MeshLambertMaterial({ color: trunkHex });
  const leafMat = new THREE.MeshLambertMaterial({ color: leafHex });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, points.length);
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, points.length);

  applyInstances(trunks, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0.08, rot, 0.04);
    dummy.scale.setScalar(scale);
  });
  applyInstances(leaves, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(scale * 1.15, scale * 0.7, scale * 1.15);
  });
  group.add(trunks, leaves);
  return group;
}

export function createInstancedBamboo(points, colorHex = 0x4d7c0f) {
  const group = new THREE.Group();
  if (!points.length) return group;
  const geo = new THREE.CylinderGeometry(0.045, 0.055, 2.1, 5);
  geo.translate(0, 1.05, 0);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.InstancedMesh(geo, mat, points.length);
  applyInstances(mesh, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set((scale - 1) * 0.08, rot, 0.03);
    dummy.scale.set(1, scale, 1);
  });
  group.add(mesh);
  return group;
}

export function createInstancedBushes(points, colorHex = 0x3f7d38) {
  const group = new THREE.Group();
  if (!points.length) return group;
  const geo = new THREE.IcosahedronGeometry(0.38, 0);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.InstancedMesh(geo, mat, points.length);
  applyInstances(mesh, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y + 0.22 * scale, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(scale * 1.15, scale * 0.75, scale);
  });
  group.add(mesh);
  return group;
}

export function createInstancedRocks(points, colorHex = 0x78716c) {
  const group = new THREE.Group();
  if (!points.length) return group;
  const geo = new THREE.DodecahedronGeometry(0.32, 0);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.InstancedMesh(geo, mat, points.length);
  applyInstances(mesh, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y + 0.12 * scale, z);
    dummy.rotation.set(rot * 0.4, rot, rot * 0.2);
    dummy.scale.set(scale * 1.2, scale * 0.7, scale);
  });
  group.add(mesh);
  return group;
}

export function createInstancedReeds(points, colorHex = 0x4d7c0f) {
  const group = new THREE.Group();
  if (!points.length) return group;
  const geo = new THREE.ConeGeometry(0.06, 0.85, 4);
  geo.translate(0, 0.42, 0);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.InstancedMesh(geo, mat, points.length);
  applyInstances(mesh, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, rot, (scale - 1) * 0.12);
    dummy.scale.setScalar(scale);
  });
  group.add(mesh);
  return group;
}

export function createInstancedRicePatches(points, colorHex = 0x65a30d) {
  const group = new THREE.Group();
  if (!points.length) return group;
  const geo = new THREE.BoxGeometry(1.6, 0.08, 1.1);
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const mesh = new THREE.InstancedMesh(geo, mat, points.length);
  applyInstances(mesh, points, ([x, y, z, scale, rot]) => {
    dummy.position.set(x, y + 0.04, z);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.setScalar(scale);
  });
  group.add(mesh);
  return group;
}

export function createSimpleBoat(x, y, z, rotY = 0, hullHex = 0x92400e) {
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.28, 0.48),
    new THREE.MeshLambertMaterial({ color: hullHex })
  );
  hull.position.y = 0.1;
  boat.add(hull);
  boat.position.set(x, y, z);
  boat.rotation.y = rotY;
  disableDecorPicking(boat);
  boat.traverse(disableDecorPicking);
  return boat;
}

export function createSimpleLantern(x, y, z) {
  const lantern = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.05, 1.3, 5),
    new THREE.MeshLambertMaterial({ color: 0x44403c })
  );
  pole.position.y = 0.65;
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.22),
    new THREE.MeshLambertMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.35 })
  );
  lamp.position.y = 1.38;
  lantern.add(pole, lamp);
  lantern.position.set(x, y, z);
  disableDecorPicking(lantern);
  lantern.traverse(disableDecorPicking);
  return lantern;
}

export function disposeDecorGroup(group) {
  group.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => mat.dispose());
    }
  });
}
