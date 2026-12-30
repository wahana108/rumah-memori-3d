import * as THREE from 'three';
import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile, scaledCount } from './device.js';
import { createSeededRng, scatterPoints } from './placement.js';
import { createGroundAlbedoTexture } from './textures.js';

const URBAN_MODELS = new Set(['kota-teknologi']);
const ARID_MODELS = new Set(['oasis-gurun']);

function disablePicking(object) {
  object.raycast = () => {};
  object.userData.ambientDecor = true;
}

function applyGroundMap(material, texture, repeatX, repeatY) {
  if (!material || !texture) return;
  material.map = texture;
  texture.repeat.set(repeatX, repeatY);
  material.needsUpdate = true;
}

export function createGroundCover({ grassMesh, outerGroundMesh }) {
  const group = new THREE.Group();
  group.name = 'ambient-ground-cover';

  if (!isAmbientFlagEnabled('groundCover')) {
    return {
      group,
      setContext() {},
      dispose() {},
    };
  }

  const profile = getAmbientDeviceProfile();
  const groundTex = createGroundAlbedoTexture(profile.lowPower ? 128 : 256);
  applyGroundMap(grassMesh?.material, groundTex, 16, 18);
  applyGroundMap(outerGroundMesh?.material, groundTex, 28, 28);

  const grassCount = scaledCount(460, profile.density, 90);
  const flowerCount = scaledCount(78, profile.density, 16);
  const rng = createSeededRng(90210);
  const grassPoints = scatterPoints({
    count: grassCount,
    rng,
    minX: -24,
    maxX: 17.6,
    minZ: -27,
    maxZ: 9.2,
  });
  const flowerPoints = scatterPoints({
    count: flowerCount,
    rng,
    minX: -13.4,
    maxX: 13.4,
    minZ: -16.2,
    maxZ: 8.8,
  });

  const bladeGeo = new THREE.ConeGeometry(0.11, 0.62, 4);
  bladeGeo.translate(0, 0.31, 0);
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0x3f8f3c });
  const grassMeshInst = new THREE.InstancedMesh(bladeGeo, bladeMat, Math.max(1, grassPoints.length));
  grassMeshInst.count = grassPoints.length;
  grassMeshInst.name = 'ambient-grass-instances';
  disablePicking(grassMeshInst);

  const dummy = new THREE.Object3D();
  grassPoints.forEach(([x, z, jitter], index) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, jitter * Math.PI * 2, (jitter - 0.5) * 0.18);
    const s = 0.95 + jitter * 0.85;
    dummy.scale.set(s, 0.95 + jitter * 0.7, s);
    dummy.updateMatrix();
    grassMeshInst.setMatrixAt(index, dummy.matrix);
  });
  grassMeshInst.instanceMatrix.needsUpdate = true;
  group.add(grassMeshInst);

  const stemGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.28, 4);
  stemGeo.translate(0, 0.14, 0);
  const headGeo = new THREE.SphereGeometry(0.08, 6, 5);
  headGeo.translate(0, 0.32, 0);
  const stemMat = new THREE.MeshLambertMaterial({ color: 0x3f7d38 });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const stemMesh = new THREE.InstancedMesh(stemGeo, stemMat, Math.max(1, flowerPoints.length));
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, Math.max(1, flowerPoints.length));
  stemMesh.count = flowerPoints.length;
  headMesh.count = flowerPoints.length;
  disablePicking(stemMesh);
  disablePicking(headMesh);

  const flowerPalette = [0xf472b6, 0xfacc15, 0xf8fafc, 0xc084fc, 0xfb7185, 0xfdba74];
  const color = new THREE.Color();
  flowerPoints.forEach(([x, z, jitter], index) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, jitter * Math.PI * 2, 0);
    const s = 0.85 + jitter * 0.45;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    stemMesh.setMatrixAt(index, dummy.matrix);
    headMesh.setMatrixAt(index, dummy.matrix);
    color.setHex(flowerPalette[index % flowerPalette.length]);
    headMesh.setColorAt(index, color);
  });
  stemMesh.instanceMatrix.needsUpdate = true;
  headMesh.instanceMatrix.needsUpdate = true;
  if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  group.add(stemMesh);
  group.add(headMesh);

  function setContext({ outdoor = true, houseModel = '', timePhase = 'siang' } = {}) {
    const urban = URBAN_MODELS.has(houseModel);
    const arid = ARID_MODELS.has(houseModel);
    const showPlants = Boolean(outdoor) && !urban && !arid;
    group.visible = Boolean(outdoor);
    grassMeshInst.visible = showPlants;
    stemMesh.visible = showPlants;
    headMesh.visible = showPlants;

    const useGrassMap = showPlants;
    if (grassMesh?.material) {
      grassMesh.material.map = useGrassMap ? groundTex : null;
      grassMesh.material.needsUpdate = true;
    }
    if (outerGroundMesh?.material) {
      outerGroundMesh.material.map = useGrassMap ? groundTex : null;
      outerGroundMesh.material.needsUpdate = true;
    }

    if (timePhase === 'malam') {
      bladeMat.color.setHex(0x2f5d34);
    } else if (timePhase === 'sore') {
      bladeMat.color.setHex(0x4b7f3a);
    } else {
      bladeMat.color.setHex(0x4d9a45);
    }
  }

  function dispose() {
    groundTex.dispose();
    bladeGeo.dispose();
    bladeMat.dispose();
    stemGeo.dispose();
    headGeo.dispose();
    stemMat.dispose();
    headMat.dispose();
  }

  return { group, setContext, dispose };
}
