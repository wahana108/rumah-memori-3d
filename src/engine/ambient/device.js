/**
 * Deteksi perangkat hemat daya. Dipakai hanya untuk menurunkan kepadatan dekorasi.
 * Tidak mengubah pixel ratio, renderer, atau Smart Eco Mode yang sudah ada.
 */
export function getAmbientDeviceProfile() {
  const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  const narrow = window.innerWidth <= 900;
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const isMobile = coarsePointer || narrow || mobileUa;
  const cores = Number(navigator.hardwareConcurrency) || 8;
  const saveData = Boolean(navigator.connection?.saveData);
  const lowPower = isMobile || cores <= 4 || saveData;

  return Object.freeze({
    isMobile,
    lowPower,
    density: lowPower ? 0.42 : 1,
    wildlifeScale: lowPower ? 0.55 : 1,
  });
}

export function scaledCount(baseCount, density, minCount = 1) {
  return Math.max(minCount, Math.round(baseCount * density));
}
