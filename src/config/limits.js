/**
 * Parameter dinamis pembatasan kuota (Dynamic Quota Control).
 *
 * Seluruh aktivitas baca/tulis user wajib mengacu pada konfigurasi terpusat ini
 * (dan nantinya dapat disinkronkan dengan dokumen Firestore `system_config/limits`)
 * agar penggunaan tetap efisien dan aman sesuai batas Spark Plan.
 *
 * Referensi: docs/CONTEXT.md (Bagian 3.C)
 */

export const DEFAULT_LIMITS = Object.freeze({
  // Kuota kepemilikan & isi rumah
  maxHousesPerUser: 1,
  maxSlotsPerHouse: 12,
  maxLinksPerSlot: 10,
  maxPublicExploreItems: 10,

  // Batas panjang karakter input
  maxHouseNameLength: 40,
  maxTitleLength: 80,
  maxDescriptionLength: 200,
  maxUrlLength: 500,
  maxImageUrlLength: 500,

  // Kebijakan aset & media (Zero-Upload)
  allowDirectFileUpload: false,
  maxModelSizeMB: 3,

  // Proteksi interaksi publik masa depan (Buku Tamu / Komentar)
  commentCooldownSeconds: 60,
  maxCommentsPerHouse: 50,
  maxCommentsPerUserPerHouse: 3,
});

export const LIMITS = { ...DEFAULT_LIMITS };
