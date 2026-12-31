import { isAmbientFlagEnabled } from './config.js';

/**
 * Halaman rumah dikembalikan seperti semula.
 * Rumput/bunga tidak lagi ditanam di halaman maupun di dalam rumah.
 * Pengisian area luar pagar ditangani `outdoor-fill.js`.
 */
export function createGroundCover() {
  const group = { visible: false };
  if (!isAmbientFlagEnabled('groundCover')) {
    return { group, setContext() {}, dispose() {} };
  }
  return {
    group,
    setContext() {},
    dispose() {},
  };
}
