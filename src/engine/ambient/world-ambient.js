import { isAmbientFlagEnabled } from './config.js';
import { createBlobShadows } from './blob-shadows.js';
import { createSoftClouds } from './clouds.js';
import { createGroundCover } from './ground-cover.js';
import { createHouseOutdoorFill } from './outdoor-fill.js';
import { attachWaterMotion } from './water.js';
import { createWildlife } from './wildlife.js';

/**
 * Dekorasi visual dunia rumah. Tidak masuk daftar klik/jalan/tabrak.
 * Animasi hanya berjalan dari updateVisuals yang sudah terikat Smart Eco Mode.
 */
export function createWorldAmbient({ sceneParent, grassMesh, outerGroundMesh, eastSeaMesh }) {
  const root = sceneParent;
  const ground = createGroundCover({ grassMesh, outerGroundMesh });
  const outdoorFill = createHouseOutdoorFill();
  const wildlife = createWildlife();
  const clouds = createSoftClouds();
  const shadows = createBlobShadows();
  const water = attachWaterMotion(eastSeaMesh, { repeatX: 8, repeatY: 10, bob: 0.016 });

  root.add(outdoorFill.group);
  root.add(wildlife.group);
  root.add(clouds.group);
  root.add(shadows.group);

  let context = {
    outdoor: true,
    timePhase: 'siang',
    houseModel: '',
    paused: false,
  };

  function setContext(next = {}) {
    context = { ...context, ...next };
    ground.setContext(context);
    outdoorFill.setContext(context);
    wildlife.setContext(context);
    clouds.setContext(context);
    shadows.setContext(context);
  }

  function update(elapsedTime, delta, { isIdle = false } = {}) {
    if (!context.outdoor || context.paused) return;
    wildlife.update(elapsedTime, delta, { isIdle });
    clouds.update(elapsedTime, delta, { isIdle });
    water.update(elapsedTime, delta, { isIdle });
  }

  function dispose() {
    ground.dispose();
    outdoorFill.dispose();
    wildlife.dispose();
    clouds.dispose();
    shadows.dispose();
    water.dispose();
    root.remove(outdoorFill.group);
    root.remove(wildlife.group);
    root.remove(clouds.group);
    root.remove(shadows.group);
  }

  return {
    flags: {
      groundCover: isAmbientFlagEnabled('groundCover'),
      outdoorFill: isAmbientFlagEnabled('outdoorFill'),
      wildlife: isAmbientFlagEnabled('wildlife'),
      water: isAmbientFlagEnabled('water'),
      clouds: isAmbientFlagEnabled('clouds'),
      blobShadows: isAmbientFlagEnabled('blobShadows'),
    },
    setContext,
    update,
    dispose,
    waterMaterial: water.material,
  };
}
