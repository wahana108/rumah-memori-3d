import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile } from './device.js';
import { createBlobShadowTexture } from './textures.js';

const SHADOW_SPOTS = Object.freeze([
  [0, -4.6, 7.4, 5.6],
  [-11.8, 6.8, 1.7, 1.7],
  [12.2, 6.9, 1.6, 1.6],
  [-11.8, -3.5, 1.8, 1.8],
  [-11.6, -14.2, 1.85, 1.85],
  [11.6, -14.2, 1.75, 1.75],
  [-20.4, 5.2, 1.8, 1.8],
  [-20.6, -11.8, 1.9, 1.9],
  [-18.8, -22.8, 1.75, 1.75],
  [0, -23.2, 1.7, 1.7],
  [16.2, -22.8, 1.75, 1.75],
  [-5.8, 8.3, 1.15, 1.15],
  [5.8, 8.2, 1.1, 1.1],
  [-6.2, -14.8, 1.15, 1.15],
  [6.2, -14.8, 1.1, 1.1],
  [0, -14.8, 1.8, 0.9],
  [8.6, 3.4, 3.4, 2.6],
]);

export function createBlobShadows() {
  const group = new THREE.Group();
  group.name = 'ambient-blob-shadows';

  if (!isAmbientFlagEnabled('blobShadows')) {
    return {
      group,
      setContext() {},
      dispose() {},
    };
  }

  const profile = getAmbientDeviceProfile();
  const texture = createBlobShadowTexture(profile.lowPower ? 64 : 128);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const count = SHADOW_SPOTS.length;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = 'ambient-blob-shadow-instances';
  mesh.raycast = () => {};
  mesh.renderOrder = 1;
  mesh.userData.ambientDecor = true;

  const dummy = new THREE.Object3D();
  SHADOW_SPOTS.forEach(([x, z, sx, sz], index) => {
    dummy.position.set(x, 0.025, z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(sx, sz, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  function setContext({ outdoor = true, timePhase = 'siang' } = {}) {
    group.visible = Boolean(outdoor);
    material.opacity = timePhase === 'malam' ? 0.62 : timePhase === 'sore' ? 0.86 : 1;
  }

  function dispose() {
    texture.dispose();
    material.dispose();
    geometry.dispose();
  }

  return { group, setContext, dispose };
}
