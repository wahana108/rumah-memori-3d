import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile } from './device.js';
import { createBlobShadowTexture } from './textures.js';

const SHADOW_SPOTS = Object.freeze([
  [-20.4, 5.2, 1.8, 1.8],
  [-20.6, -11.8, 1.9, 1.9],
  [-18.8, -22.8, 1.75, 1.75],
  [0, -23.2, 1.7, 1.7],
  [16.2, -22.8, 1.75, 1.75],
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
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(geometry, material, SHADOW_SPOTS.length);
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
    material.opacity = timePhase === 'malam' ? 0.55 : timePhase === 'sore' ? 0.72 : 0.85;
  }

  function dispose() {
    texture.dispose();
    material.dispose();
    geometry.dispose();
  }

  return { group, setContext, dispose };
}
