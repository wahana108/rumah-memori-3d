/**
 * Bendera visual dekoratif. Setiap efek dapat dimatikan secara mandiri
 * tanpa mengubah logika aplikasi, data, atau Firebase.
 */
export const AMBIENT_VISUAL_FLAGS = Object.freeze({
  groundCover: true,
  outdoorFill: true,
  wildlife: true,
  water: true,
  clouds: true,
  blobShadows: true,
  worldFill: true,
});

export function isAmbientFlagEnabled(flagName) {
  return AMBIENT_VISUAL_FLAGS[flagName] !== false;
}
