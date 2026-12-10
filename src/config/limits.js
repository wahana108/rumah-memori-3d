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

  // Proteksi interaksi publik (Jejak Publik FIFO — Fase v1.5c)
  commentCooldownSeconds: 60,
  maxCommentsPerHouse: 50,
  maxCommentsPerUserPerHouse: 3,
  maxFootprintsPerBoard: 15,
  maxFootprintAuthorLength: 40,
  maxFootprintMessageLength: 120,
  maxFootprintSendsPerDay: 2,

  // Penjaga Runaway Lokal Per Browser (non-admin harian)
  maxLocalDailyReadsPerDevice: 250,
  maxLocalDailyWritesPerDevice: 40,

  // Global Circuit Breaker (Mode Darurat Read-Only)
  readOnlyEmergencyMode: false,
});

export const UTC_DAY_MS = 86400000;

export const CIRCUIT_BREAKER_MESSAGE =
  'Mode Hemat Kuota sedang aktif sementara. Anda tetap dapat menjelajahi dunia 3D.';

export const DEFAULT_SYSTEM_LIMITS = Object.freeze({
  dailyReadBudget: 50000,
  dailyWriteBudget: 20000,
  tripThresholdPercent: 80,
  observedReadsToday: 0,
  observedWritesToday: 0,
  observedDayId: 0,
  manualEmergencyReadOnly: false,
  updatedAt: null,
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
 * Mengaktifkan atau mematikan Mode Darurat Read-Only (Global Circuit Breaker).
 * @param {boolean} enabled
 */
export function setReadOnlyEmergencyMode(enabled) {
  LIMITS.readOnlyEmergencyMode = Boolean(enabled);
  activeGlobalLimits = {
    ...activeGlobalLimits,
    manualEmergencyReadOnly: Boolean(enabled),
  };
  return LIMITS.readOnlyEmergencyMode;
}

export function isReadOnlyEmergencyMode() {
  return isGlobalBreakerTripped();
}

// ============================================================================
// GLOBAL CIRCUIT BREAKER 80% (`system_config/limits`) & PENJAGA RUNAWAY LOKAL
// ============================================================================

const LOCAL_DEVICE_QUOTA_KEY = 'rumah_memori_local_quota_v1';

let activeAuthUser = null;
let activeGlobalLimits = { ...DEFAULT_SYSTEM_LIMITS };

export function getCurrentUtcDayId(nowMs = Date.now()) {
  return Math.floor(nowMs / UTC_DAY_MS);
}

/**
 * Menyimpan referensi user login aktif agar seluruh pengecekan Circuit Breaker
 * otomatis memberi pengecualian penuh kepada Admin terdaftar.
 */
export function setActiveAuthUser(user) {
  activeAuthUser = user || null;
}

export function getActiveAuthUser() {
  return activeAuthUser;
}

export function isActiveUserAdmin(userOverride = null) {
  const targetUser = userOverride !== null ? userOverride : activeAuthUser;
  const email = getUserPrimaryEmail(targetUser);
  return Boolean(email && isAdminEmail(email));
}

function clampInt(val, fallback, min, max) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  const intVal = Math.trunc(num);
  return Math.max(min, Math.min(max, intVal));
}

export function normalizeSystemLimitsConfig(raw = {}) {
  return {
    dailyReadBudget: clampInt(raw?.dailyReadBudget, DEFAULT_SYSTEM_LIMITS.dailyReadBudget, 100, 50000000),
    dailyWriteBudget: clampInt(raw?.dailyWriteBudget, DEFAULT_SYSTEM_LIMITS.dailyWriteBudget, 100, 20000000),
    tripThresholdPercent: clampInt(raw?.tripThresholdPercent, DEFAULT_SYSTEM_LIMITS.tripThresholdPercent, 50, 100),
    observedReadsToday: clampInt(raw?.observedReadsToday, 0, 0, 50000000),
    observedWritesToday: clampInt(raw?.observedWritesToday, 0, 0, 20000000),
    observedDayId: clampInt(raw?.observedDayId, 0, 0, 1000000),
    manualEmergencyReadOnly: Boolean(raw?.manualEmergencyReadOnly),
    updatedAt: raw?.updatedAt || null,
  };
}

export function setGlobalLimitsConfig(raw) {
  activeGlobalLimits = normalizeSystemLimitsConfig(raw);
  LIMITS.readOnlyEmergencyMode = isGlobalBreakerTripped(activeGlobalLimits);
  return getGlobalLimitsConfig();
}

export function getGlobalLimitsConfig() {
  return { ...activeGlobalLimits };
}

export function getEffectiveObservedUsage(cfg = activeGlobalLimits, nowMs = Date.now()) {
  const todayUtc = getCurrentUtcDayId(nowMs);
  const isToday = cfg.observedDayId === todayUtc;
  return {
    todayUtc,
    isToday,
    reads: isToday ? cfg.observedReadsToday : 0,
    writes: isToday ? cfg.observedWritesToday : 0,
  };
}

/**
 * Mengecek apakah Global Circuit Breaker sedang aktif (manual ATAU >= ambang % budget harian UTC).
 */
export function isGlobalBreakerTripped(cfg = activeGlobalLimits, nowMs = Date.now()) {
  if (!cfg) return false;
  if (cfg.manualEmergencyReadOnly === true) return true;
  const { isToday, reads, writes } = getEffectiveObservedUsage(cfg, nowMs);
  if (!isToday) return false;

  const readTripped =
    cfg.dailyReadBudget > 0 && reads * 100 >= cfg.dailyReadBudget * cfg.tripThresholdPercent;
  const writeTripped =
    cfg.dailyWriteBudget > 0 && writes * 100 >= cfg.dailyWriteBudget * cfg.tripThresholdPercent;
  return readTripped || writeTripped;
}

/**
 * Penjaga Runaway Lokal Per Browser (`localStorage` harian UTC) untuk mencegah spam/loop klien tunggal.
 */
export function getLocalDeviceDailyUsage(nowMs = Date.now()) {
  const dayId = getCurrentUtcDayId(nowMs);
  const empty = { dayId, reads: 0, writes: 0 };
  if (typeof window === 'undefined' || !window.localStorage) return empty;

  try {
    const raw = window.localStorage.getItem(LOCAL_DEVICE_QUOTA_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || Number(parsed.dayId) !== dayId) {
      window.localStorage.setItem(LOCAL_DEVICE_QUOTA_KEY, JSON.stringify(empty));
      return empty;
    }
    return {
      dayId,
      reads: Math.max(0, Number.parseInt(parsed.reads, 10) || 0),
      writes: Math.max(0, Number.parseInt(parsed.writes, 10) || 0),
    };
  } catch {
    return empty;
  }
}

export function recordLocalDeviceUsage({ reads = 0, writes = 0 } = {}, nowMs = Date.now()) {
  const current = getLocalDeviceDailyUsage(nowMs);
  const next = {
    dayId: current.dayId,
    reads: current.reads + Math.max(0, Math.trunc(Number(reads) || 0)),
    writes: current.writes + Math.max(0, Math.trunc(Number(writes) || 0)),
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(LOCAL_DEVICE_QUOTA_KEY, JSON.stringify(next));
    } catch {
      // Abaikan bila localStorage tidak tersedia
    }
  }
  return next;
}

export function isLocalRunawayReadsTripped(nowMs = Date.now()) {
  return getLocalDeviceDailyUsage(nowMs).reads >= LIMITS.maxLocalDailyReadsPerDevice;
}

export function isLocalRunawayWritesTripped(nowMs = Date.now()) {
  return getLocalDeviceDailyUsage(nowMs).writes >= LIMITS.maxLocalDailyWritesPerDevice;
}

/**
 * Mengembalikan ringkasan lengkap status Global Circuit Breaker + Runaway Guard untuk HUD, Store, & Panel Admin.
 */
export function getCircuitBreakerStatus(userOverride = null, nowMs = Date.now()) {
  const cfg = activeGlobalLimits;
  const isAdmin = isActiveUserAdmin(userOverride);
  const { todayUtc, isToday, reads, writes } = getEffectiveObservedUsage(cfg, nowMs);

  const readPercent = cfg.dailyReadBudget > 0 ? Math.min(999, Math.round((reads / cfg.dailyReadBudget) * 100)) : 0;
  const writePercent = cfg.dailyWriteBudget > 0 ? Math.min(999, Math.round((writes / cfg.dailyWriteBudget) * 100)) : 0;
  const readTripped = isToday && cfg.dailyReadBudget > 0 && reads * 100 >= cfg.dailyReadBudget * cfg.tripThresholdPercent;
  const writeTripped = isToday && cfg.dailyWriteBudget > 0 && writes * 100 >= cfg.dailyWriteBudget * cfg.tripThresholdPercent;
  const globalTripped = Boolean(cfg.manualEmergencyReadOnly || readTripped || writeTripped);

  const localUsage = getLocalDeviceDailyUsage(nowMs);
  const localReadsTripped = localUsage.reads >= LIMITS.maxLocalDailyReadsPerDevice;
  const localWritesTripped = localUsage.writes >= LIMITS.maxLocalDailyWritesPerDevice;

  return {
    config: { ...cfg },
    todayUtc,
    isAdmin,
    globalTripped,
    manualEmergency: Boolean(cfg.manualEmergencyReadOnly),
    readTripped,
    writeTripped,
    observedReads: reads,
    observedWrites: writes,
    readPercent,
    writePercent,
    localUsage,
    localReadsTripped,
    localWritesTripped,
    writesBlockedForUser: !isAdmin && (globalTripped || localWritesTripped),
    readsBlockedForUser: !isAdmin && (globalTripped || localReadsTripped),
  };
}
