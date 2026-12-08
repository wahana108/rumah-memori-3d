/**
 * Parameter dinamis pembatasan kuota (Dynamic Quota Control), Sistem Tier Live (`user_profiles`),
 * dan sakelar Circuit Breaker (Mode Darurat Read-Only) — Fase v1.4.6.
 *
 * Seluruh aktivitas baca/tulis user wajib mengacu pada konfigurasi terpusat ini
 * (dan pada v1.5 akan disinkronkan dengan dokumen Firestore `system_config/limits`)
 * agar penggunaan tetap efisien dan aman sesuai target biaya Rp 0.
 *
 * Referensi: docs/CONTEXT.md (Bagian 3.C) & docs/ROADMAP.md (Fase v1.4.6 & v1.5)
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
  maxAdminUsersPerQuery: 20,
  maxCustomHousesLimit: 100,

  // Batas panjang karakter input
  maxHouseNameLength: 60,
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

export const VALID_TIER_IDS = Object.freeze(Object.keys(USER_TIERS));

// Cache memori sesi profil aktif (`user_profiles/{uid}`) agar `resolveUserTier(user)`
// otomatis memakai `tier` & `customMaxHouses` live tanpa pembacaan Firestore berulang.
let activeUserProfile = null;

/**
 * Menormalkan angka `customMaxHouses` (integer 1..100, atau `null` bila mengikuti preset tier).
 * @param {unknown} rawValue
 * @returns {number | null}
 */
export function normalizeCustomMaxHouses(rawValue) {
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return null;
  }
  const num = Number(rawValue);
  if (!Number.isInteger(num) || num < 1 || num > LIMITS.maxCustomHousesLimit) {
    return null;
  }
  return num;
}

/**
 * Menyimpan profil aktif hasil sinkronisasi `user_profiles/{uid}` di cache memori sesi.
 * @param {{ uid?: string, tier?: string, customMaxHouses?: number | null } | null} profile
 */
export function setActiveUserProfile(profile) {
  if (!profile || !profile.uid) {
    activeUserProfile = null;
    return null;
  }
  const normalizedTier = String(profile.tier || 'default').trim().toLowerCase();
  const safeTier = Object.prototype.hasOwnProperty.call(USER_TIERS, normalizedTier)
    ? normalizedTier
    : 'default';

  activeUserProfile = {
    uid: String(profile.uid),
    email: String(profile.email || '').trim().toLowerCase(),
    displayName: String(profile.displayName || '').trim(),
    tier: safeTier,
    customMaxHouses: normalizeCustomMaxHouses(profile.customMaxHouses),
  };
  return activeUserProfile;
}

export function clearActiveUserProfile() {
  activeUserProfile = null;
}

export function getActiveUserProfile(uid = null) {
  if (!activeUserProfile) return null;
  if (uid && activeUserProfile.uid !== uid) return null;
  return { ...activeUserProfile };
}

/**
 * Menentukan preset Tier dan batas kuota efektif (`maxHouses`, `maxPersonalPins`)
 * untuk user yang sedang login.
 *
 * Prioritas penentuan limit:
 * 1. Akun dengan email di `VITE_ADMIN_EMAILS` SELALU diprioritaskan mendapat tier `admin`.
 * 2. Selain itu, mengambil `tier` dan `customMaxHouses` dari profil `user_profiles/{uid}`
 *    (baik lewat parameter kedua maupun dari cache memori sesi `activeUserProfile`).
 * 3. Fallback ke preset `default` bila profil belum tersedia.
 *
 * @param {{ uid?: string, email?: string | null, providerData?: Array<{ email?: string | null }> } | null | undefined} user
 * @param {string | { tier?: string | null, customMaxHouses?: number | null } | null} [profileOrTier]
 */
export function resolveUserTier(user, profileOrTier = null) {
  let profile = null;
  if (profileOrTier && typeof profileOrTier === 'object') {
    profile = profileOrTier;
  } else if (typeof profileOrTier === 'string' && profileOrTier.trim()) {
    profile = { tier: profileOrTier, customMaxHouses: null };
  } else if (user?.uid && activeUserProfile?.uid === user.uid) {
    profile = activeUserProfile;
  }

  const customMaxHouses = normalizeCustomMaxHouses(profile?.customMaxHouses);
  const email = getUserPrimaryEmail(user);

  if (email && isAdminEmail(email)) {
    const base = USER_TIERS.admin;
    return {
      ...base,
      maxHouses: customMaxHouses ?? base.maxHouses,
      baseMaxHouses: base.maxHouses,
      customMaxHouses,
      isAdmin: true,
      isEnvAdmin: true,
    };
  }

  const normalized = String(profile?.tier || '').trim().toLowerCase();
  const base =
    normalized && Object.prototype.hasOwnProperty.call(USER_TIERS, normalized)
      ? USER_TIERS[normalized]
      : USER_TIERS.default;

  return {
    ...base,
    maxHouses: customMaxHouses ?? base.maxHouses,
    baseMaxHouses: base.maxHouses,
    customMaxHouses,
    isAdmin: base.id === 'admin',
    isEnvAdmin: false,
  };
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
