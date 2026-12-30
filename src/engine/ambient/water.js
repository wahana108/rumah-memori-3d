import { isAmbientFlagEnabled } from './config.js';
import { getAmbientDeviceProfile } from './device.js';
import { createWaterRippleTexture } from './textures.js';

/**
 * Gerak air murah: menempelkan tekstur riak prosedural pada material laut yang sudah ada,
 * lalu menggeser offset-nya. Warna laut lama (`material.color`) tetap dipakai siklus waktu.
 */
export function attachWaterMotion(mesh, { repeatX = 6, repeatY = 8, bob = 0.018 } = {}) {
  if (!mesh || !isAmbientFlagEnabled('water')) {
    return {
      material: mesh?.material || null,
      update() {},
      dispose() {},
    };
  }

  const profile = getAmbientDeviceProfile();
  const texture = createWaterRippleTexture(profile.lowPower ? 128 : 256);
  texture.repeat.set(repeatX, repeatY);

  const material = mesh.material;
  if (material) {
    material.map = texture;
    material.needsUpdate = true;
  }

  const baseY = mesh.position.y;

  function update(elapsedTime, _delta, { isIdle = false } = {}) {
    if (isIdle || !mesh.visible) return;
    texture.offset.x = (elapsedTime * 0.018) % 1;
    texture.offset.y = (elapsedTime * 0.012) % 1;
    mesh.position.y = baseY + Math.sin(elapsedTime * 0.85) * bob;
  }

  function dispose() {
    if (material?.map === texture) {
      material.map = null;
      material.needsUpdate = true;
    }
    texture.dispose();
  }

  return { material, update, dispose };
}
