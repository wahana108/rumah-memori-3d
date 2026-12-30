import { isAmbientFlagEnabled } from './config.js';
import { attachWaterMotion } from './water.js';
import { createSoftClouds } from './clouds.js';

/**
 * Poles ringan untuk peta pulau: air bergerak + awan lembut.
 * Tidak mengubah landmark, klik, atau palet pulau.
 */
export function createIslandAmbient({ scene, oceanMesh }) {
  const water = attachWaterMotion(oceanMesh, { repeatX: 14, repeatY: 14, bob: 0.02 });
  const clouds = isAmbientFlagEnabled('clouds') ? createSoftClouds() : null;
  if (clouds) {
    clouds.group.position.y = -4;
    scene.add(clouds.group);
    clouds.setContext({ outdoor: true, timePhase: 'siang' });
  }

  function update(elapsedTime, delta, { isIdle = false } = {}) {
    water.update(elapsedTime, delta, { isIdle });
    clouds?.update(elapsedTime, delta, { isIdle });
  }

  function dispose() {
    water.dispose();
    if (clouds) {
      scene.remove(clouds.group);
      clouds.dispose();
    }
  }

  return {
    oceanMaterial: water.material,
    update,
    dispose,
  };
}
