/**
 * Parameter dinamis pembatasan kuota (Dynamic Quota Control), Pondasi Sistem Tier,
 * dan sakelar Circuit Breaker (Mode Darurat Read-Only) — Fase v1.4.5.
 *
 * Seluruh aktivitas baca/tulis user wajib mengacu pada konfigurasi terpusat ini
 * (dan pada v1.5 akan disinkronkan dengan dokumen Firestore `system_config/limits`)
 * agar penggunaan tetap efisien dan aman sesuai target biaya Rp 0.
 *
 * Referensi: docs/CONTEXT.md (Bagian 3.C) & docs/ROADMAP.md (Fase v1.4.5 & v1.5)
 */

// Baca langsung lewat `import.meta.env.VITE_ADMIN_EMAILS` agar Vite selalu melakukan
// static replacement yang valid pada mode dev maupun production build.
const RAW_ADMIN_EMAILS = String(import.meta.env.VITE_ADMIN_EMAILS || '');

export const USER_TIERS = Object.freeze({
  default: Object.freeze({
    id: 'default',
    label: 'Default',
    badgeClass: 'border-slate-500/40 bg-slate-700/40 text-slate-200',
    maxHouses: 1,
    maxPersonalPins: 20,
  }),
  supporter: Object.freeze({
    id: 'supporter',
    label: 'Supporter',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    maxHouses: 3,
    maxPersonalPins: 50,
  }),
  patron: Object.freeze({
    id: 'patron',
    label: 'Patron',
    badgeClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
    maxHouses: 5,
    maxPersonalPins: 100,
  }),
  admin: Object.freeze({
    id: 'admin',
    label: 'Admin',
    badgeClass: 'border-amber-400/50 bg-amber-500/20 text-amber-200',
    maxHouses: 20,
    maxPersonalPins: 200,
  }),
});

export const DEFAULT_LIMITS = Object.freeze({
  // Kuota kepemilikan & isi rumah (fallback tier default)
  maxHousesPerUser: USER_TIERS.default.maxHouses,
  maxPersonalPinsPerUser: USER_TIERS.default.maxPersonalPins,
  maxSlotsPerHouse: 12,
  maxLinksPerSlot: 10,
  maxPublicExploreItems: 10,

  // Batas panjang karakter input
  maxHouseNameLength: 40,
  maxTitleLength: 80,
  maxDescriptionLength: 200,
  maxPinNoteLength: 160,
  maxUrlLength: 500,
  maxImageUrlLength: 500,

  // Kebijakan aset & media (Zero-Upload)
  allowDirectFileUpload: false,
  maxModelSizeMB: 3,

  // Proteksi interaksi publik masa depan (Buku Tamu / Komentar)
  commentCooldownSeconds: 60,
  maxCommentsPerHouse: 50,
  maxCommentsPerUserPerHouse: 3,

  // Global Circuit Breaker (Mode Darurat Read-Only sisi klien / persiapan v1.5)
  readOnlyEmergencyMode: false,
});

export const LIMITS = { ...DEFAULT_LIMITS };

/**
 * Mengurai daftar email admin dari variabel environment `VITE_ADMIN_EMAILS`.
 * Aman terhadap spasi ekstra, huruf besar/kecil, tanda kutip pembungkus, maupun pemisah koma/titik koma.
 * @returns {Set<string>}
 */
export function getAdminEmailSet() {
  const cleanedRaw = RAW_ADMIN_EMAILS.trim().replace(/^['"]+|['"]+$/g, '');
  if (!cleanedRaw) return new Set();

  const emails = cleanedRaw
    .split(/[,;\n]+/)
    .map((item) => item.trim().replace(/^['"]+|['"]+$/g, '').toLowerCase())
    .filter(Boolean);
  return new Set(emails);
}

/**
 * Mengekstrak alamat email utama dari objek Firebase Auth User (termasuk fallback providerData).
 * @param {import('firebase/auth').User | { email?: string | null, providerData?: Array<{ email?: string | null }> } | null | undefined} user
 * @returns {string}
 */
export function getUserPrimaryEmail(user) {
  if (!user) return '';
  if (typeof user.email === 'string' && user.email.trim()) {
    return user.email.trim();
  }
  if (Array.isArray(user.providerData)) {
    for (const provider of user.providerData) {
      if (typeof provider?.email === 'string' && provider.email.trim()) {
        return provider.email.trim();
      }
    }
  }
  return '';
}

/**
 * Mengecek apakah alamat email termasuk akun Admin terdaftar di `VITE_ADMIN_EMAILS`.
 * Perbandingan dilakukan secara case-insensitive setelah trim spasi.
 * @param {string | null | undefined} email
 */
export function isAdminEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return false;
  return getAdminEmailSet().has(clean);
}

/**
 * Menentukan preset Tier dan batas kuota efektif (`maxHouses`, `maxPersonalPins`)
 * untuk user yang sedang login.
 *
 * - Akun dengan email di `VITE_ADMIN_EMAILS` otomatis mendapatkan tier `admin`.
 * - Parameter `explicitTierId` disiapkan untuk integrasi Panel Admin khusus ke depannya.
 *
 * @param {{ email?: string | null, providerData?: Array<{ email?: string | null }> } | null | undefined} user
 * @param {string | null} [explicitTierId]
 */
export function resolveUserTier(user, explicitTierId = null) {
  const email = getUserPrimaryEmail(user);
  if (email && isAdminEmail(email)) {
    return { ...USER_TIERS.admin, isAdmin: true };
  }
  const normalized = String(explicitTierId || '').trim().toLowerCase();
  if (normalized && Object.prototype.hasOwnProperty.call(USER_TIERS, normalized)) {
    return { ...USER_TIERS[normalized], isAdmin: normalized === 'admin' };
  }
  return { ...USER_TIERS.default, isAdmin: false };
}

/**
 * Mengaktifkan atau mematikan Mode Darurat Read-Only (Circuit Breaker lokal sesi).
 * Saat aktif, seluruh operasi Write ke Firestore ditahan oleh `assertWritesAllowed()`.
 * @param {boolean} enabled
 */
export function setReadOnlyEmergencyMode(enabled) {
  LIMITS.readOnlyEmergencyMode = Boolean(enabled);
  return LIMITS.readOnlyEmergencyMode;
}

export function isReadOnlyEmergencyMode() {
  return Boolean(LIMITS.readOnlyEmergencyMode);
}
