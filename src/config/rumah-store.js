/**
 * Layanan data Rumah Memori 3D (Firestore `rumah_users` + fallback Rumah Demo lokal)
 * dengan penegakan kuota terpusat dari `src/config/limits.js`.
 *
 * Prinsip efisiensi Spark Plan:
 * - Menggunakan `getDoc` / `getDocs` terarah (tanpa listener realtime permanen)
 *   agar pembacaan Firestore seminimal mungkin (1 read per kunjungan rumah).
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase.js';
import {
  CIRCUIT_BREAKER_MESSAGE,
  DEFAULT_SYSTEM_LIMITS,
  LIMITS,
  USER_TIERS,
  clearActiveUserProfile,
  getActiveAuthUser,
  getCurrentUtcDayId,
  getGlobalLimitsConfig,
  getUserPrimaryEmail,
  isActiveUserAdmin,
  isAdminEmail,
  isGlobalBreakerTripped,
  isLocalRunawayReadsTripped,
  isLocalRunawayWritesTripped,
  normalizeCustomMaxHouses,
  normalizeSystemLimitsConfig,
  recordLocalDeviceUsage,
  resolveUserTier,
  setActiveUserProfile,
  setGlobalLimitsConfig,
} from './limits.js';
import {
  DEFAULT_PLATFORM_HELP_URL,
  ECOSYSTEM_LINKS,
  buildFallbackDemoSlots,
} from './demo-data.js';
import {
  createDefaultRoomPrivacy,
  isRoomSlotId,
  normalizeRoomPrivacy,
} from './rooms.js';
import { isValidHexColor } from '../engine/identity.js';
import {
  DEFAULT_THEME_ID,
  getThemeConfig,
  normalizeThemeId,
} from '../engine/themes.js';
import {
  DEFAULT_WALL_PATTERN,
  normalizeWallPattern,
} from '../engine/wall-textures.js';
import {
  DEFAULT_HORIZON_THEME,
  normalizeHorizonTheme,
} from '../engine/horizon-ring.js';
import {
  getDefaultHouseModel,
  resolveHouseModel,
} from './house-models.js';

export const MAX_MURAL_URL_LENGTH = 500;
export const MAX_FENCE_IMAGE_URL_LENGTH = 500;

export const HOUSES_COLLECTION = 'rumah_users';
export const PRIVATE_ROOMS_SUBCOLLECTION = 'private_rooms';
export const USER_PINS_COLLECTION = 'user_pins';
export const USER_PROFILES_COLLECTION = 'user_profiles';
export const SYSTEM_CONFIG_COLLECTION = 'system_config';
export const FEATURED_CONFIG_DOC_ID = 'featured';
export const LIMITS_CONFIG_DOC_ID = 'limits';
export const CCL_CATALOG_DOC_ID = 'ccl_catalog';
export const PUBLIC_BOARDS_DOC_ID = 'public_boards';
export const PUBLIC_FOOTPRINTS_COLLECTION = 'public_footprints';

export const HORIZON_PORTAL_META = Object.freeze({
  'balon-portal': {
    id: 'balon-portal',
    title: 'Portal Balon Angkasa',
    emoji: '🎈',
    requiredThemeId: 'balon-angkasa',
    demoThemeId: 'balon-angkasa',
    actionVerb: 'Terbang ke Rumah Ini',
    demoButtonLabel: 'Masuk Rumah Demo Balon Angkasa',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    borderClass: 'border-sky-400/40',
    description:
      'Balon udara di langit kejauhan menghubungkan halaman Anda dengan rumah bertema Balon Angkasa.',
  },
  'perahu-portal': {
    id: 'perahu-portal',
    title: 'Portal Perahu Laut',
    emoji: '⛵',
    requiredThemeId: 'perahu-laut',
    demoThemeId: 'perahu-laut',
    actionVerb: 'Berlayar ke Rumah Ini',
    demoButtonLabel: 'Masuk Rumah Demo Perahu Laut',
    badgeClass: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200',
    borderClass: 'border-cyan-400/40',
    description:
      'Perahu layar di tepi lautan menghubungkan halaman Anda dengan rumah bertema Perahu Laut.',
  },
  'ujung-jalan-portal': {
    id: 'ujung-jalan-portal',
    title: 'Portal Ujung Jalan',
    emoji: '🛣️',
    requiredThemeId: null,
    demoThemeId: null,
    actionVerb: 'Lanjut ke Rumah Ini',
    demoButtonLabel: '',
    badgeClass: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    borderClass: 'border-emerald-400/40',
    description:
      'Penanda ujung jalan mengantarkan pengunjung menuju rumah tetangga pilihan pemilik atau rumah publik acak.',
  },
  'basement-portal': {
    id: 'basement-portal',
    title: 'Akses Turun ke Basement',
    emoji: '⬇️',
    requiredThemeId: 'gua-basement',
    demoThemeId: 'gua-basement',
    allowRandomByTheme: true,
    actionVerb: 'Turun ke Basement Ini',
    demoButtonLabel: 'Masuk Lorong Demo Basement',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    borderClass: 'border-amber-400/40',
    description:
      'Palka bawah tanah menuju Lorong Gua / Basement berpintu (Kamar Publik & Brankas Privat).',
  },
  'basement-next-portal': {
    id: 'basement-next-portal',
    title: 'Portal Lorong Basement Lain',
    emoji: '🕳️',
    requiredThemeId: 'gua-basement',
    demoThemeId: 'gua-basement',
    allowRandomByTheme: true,
    actionVerb: 'Masuk ke Basement Ini',
    demoButtonLabel: 'Masuk Lorong Demo Basement',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    borderClass: 'border-amber-400/40',
    description:
      'Terowongan lanjutan yang menghubungkan lorong ini dengan basement lain (atau basement publik acak).',
  },
  'menyelam-portal': {
    id: 'menyelam-portal',
    title: 'Titik Menyelam Bawah Air',
    emoji: '🤿',
    requiredThemeId: 'bawah-air',
    demoThemeId: 'bawah-air',
    allowRandomByTheme: true,
    actionVerb: 'Menyelam ke Rumah Ini',
    demoButtonLabel: 'Masuk Rumah Demo Bawah Air',
    badgeClass: 'border-teal-400/40 bg-teal-500/15 text-teal-200',
    borderClass: 'border-teal-400/40',
    description:
      'Akses selam dari sisi dek perahu menuju ruang kubah kaca bertema Tabung Bawah Air.',
  },
  'lunas-kapal-portal': {
    id: 'lunas-kapal-portal',
    title: 'Naik ke Perahu Laut',
    emoji: '⛵',
    requiredThemeId: 'perahu-laut',
    demoThemeId: 'perahu-laut',
    allowRandomByTheme: true,
    actionVerb: 'Naik ke Perahu Ini',
    demoButtonLabel: 'Masuk Rumah Demo Perahu Laut',
    badgeClass: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    borderClass: 'border-sky-400/40',
    description:
      'Siluet bagian bawah / lunas kapal di permukaan air menuju rumah kabin bertema Perahu Laut.',
  },
});

function createDefaultPortalHorizon() {
  return {
    'balon-portal': { label: '', slug: '' },
    'perahu-portal': { label: '', slug: '' },
    'ujung-jalan-portal': { label: '', slug: '' },
    'basement-portal': { label: '', slug: '' },
    'basement-next-portal': { label: '', slug: '' },
    'menyelam-portal': { label: '', slug: '' },
    'lunas-kapal-portal': { label: '', slug: '' },
  };
}

export const SLOT_META = Object.freeze({
  'rak-utama': {
    name: 'Rak Buku Utama',
    location: 'Ruang Dalam • Dinding Belakang',
    accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Jangkar memori koleksi bacaan utama, e-book, dan peta pikiran.',
  },
  'meja-kerja': {
    name: 'Meja Belajar',
    location: 'Ruang Dalam • Sisi Kanan',
    accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    description: 'Ruang kerja ringkas untuk catatan harian, riset, dan dokumen aktif.',
  },
  'papan-taman': {
    name: 'Papan Informasi Taman',
    location: 'Halaman Depan • Sisi Kiri Jalur',
    accentClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    description: 'Pengumuman cepat dan tautan publik untuk pengunjung rumah.',
  },
});

export function createDemoHouse(themeId = DEFAULT_THEME_ID) {
  const themeCfg = getThemeConfig(themeId);
  return {
    id: 'demo',
    slug: 'demo',
    nama: themeCfg.demoName,
    name: themeCfg.demoName,
    ownerId: null,
    ownerName: 'Rumah Memori 3D',
    isDemo: true,
    isPublic: true,
    hasIsPublicField: true,
    themeId: themeCfg.id,
    houseModel: getDefaultHouseModel(themeCfg.id),
    wallPattern: DEFAULT_WALL_PATTERN,
    horizonTheme: DEFAULT_HORIZON_THEME,
    muralUrl: '',
    fenceColor: '',
    fenceImageUrl: '',
    tema: {
      warnaTembok: '#f1e9da',
      warnaLangit: themeCfg.skyHex || '#93c5fd',
      emblemEmoji: themeCfg.emoji || '🏡',
    },
    slots: buildFallbackDemoSlots(),
    roomPrivacy: createDefaultRoomPrivacy(),
    gerbang: {
      mindmapperUrl: ECOSYSTEM_LINKS.mindmapper.url,
      mapsUrl: '',
    },
    portalLangit: {
      'bulan-portal': { label: '', target: '' },
      'planet-portal': { label: '', target: '' },
    },
    portalHorizon: createDefaultPortalHorizon(),
  };
}

/**
 * Menormalkan slug URL agar hanya mengandung huruf kecil, angka, dan tanda hubung.
 */
export function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

/**
 * Membuat saran slug default dari nama pengguna.
 */
export function generateSuggestedSlug(displayName = 'rumah') {
  const base = sanitizeSlug(displayName.split(' ')[0] || 'rumah') || 'rumah';
  const suffix = Math.random().toString(36).slice(2, 6);
  return sanitizeSlug(`rumah-${base}-${suffix}`);
}

/**
 * Validasi ketat URL HTTPS sesuai kebijakan keamanan & `limits.js`.
 */
export function validateHttpsUrl(
  rawUrl,
  { allowEmpty = false, maxLength = LIMITS.maxUrlLength } = {}
) {
  const value = String(rawUrl || '').trim();

  if (!value) {
    if (allowEmpty) return { ok: true, value: '' };
    return { ok: false, error: 'URL wajib diisi.' };
  }

  if (value.length > maxLength) {
    return {
      ok: false,
      error: `Panjang URL maksimal ${maxLength} karakter.`,
    };
  }

  if (!/^https:\/\//i.test(value)) {
    return {
      ok: false,
      error: 'URL wajib diawali dengan https:// demi keamanan.',
    };
  }

  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' || !parsed.hostname) {
      return { ok: false, error: 'Format URL https:// tidak valid.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host === '[::1]'
    ) {
      return {
        ok: false,
        error: 'Alamat lokal (localhost / 127.0.0.1) tidak diizinkan untuk tautan publik.',
      };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Format URL tidak valid.' };
  }
}

/**
 * Memverifikasi keamanan tautan melalui Vercel Serverless Function `/api/cek-link`.
 *
 * Jika dijalankan di Vite dev lokal (`localhost` / `127.0.0.1` tanpa `vercel dev`)
 * dan endpoint `/api/cek-link` mengembalikan 404, otomatis melakukan fallback halus
 * ke validasi `https://` sisi klien agar pengembangan lokal tetap lancar.
 */
export async function verifyLinkWithServer(rawUrl) {
  const clientCheck = validateHttpsUrl(rawUrl, { allowEmpty: false });
  if (!clientCheck.ok) {
    return { ok: false, error: clientCheck.error };
  }

  const isLocalDev =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  try {
    const response = await fetch('/api/cek-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: clientCheck.value }),
    });

    // Fallback halus saat pengembangan lokal dengan `npm run dev` (Vite tidak menjalankan /api)
    if (response.status === 404 && isLocalDev) {
      return {
        ok: true,
        verified: true,
        mode: 'local-client-fallback',
        url: clientCheck.value,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      if (isLocalDev) {
        return {
          ok: true,
          verified: true,
          mode: 'local-client-fallback',
          url: clientCheck.value,
        };
      }
      return {
        ok: false,
        error: 'Layanan validasi tautan (/api/cek-link) mengembalikan respons tidak valid.',
      };
    }

    const data = await response.json();
    if (!response.ok || !data?.ok || !data?.verified) {
      return {
        ok: false,
        error: data?.error || 'Tautan ditolak oleh pemeriksaan keamanan server.',
      };
    }

    return {
      ok: true,
      verified: true,
      mode: data.mode || 'basic-validation',
      url: data.url || clientCheck.value,
    };
  } catch (err) {
    if (isLocalDev) {
      return {
        ok: true,
        verified: true,
        mode: 'local-client-fallback',
        url: clientCheck.value,
      };
    }
    return {
      ok: false,
      error: err?.message || 'Gagal menghubungi layanan validasi tautan (/api/cek-link).',
    };
  }
}

/**
 * Memvalidasi target portal benda langit (`https://...` atau `/?rumah=<slug>` / slug rumah lain).
 */
export function validatePortalTarget(rawTarget) {
  const value = String(rawTarget || '').trim();
  if (!value) {
    return { ok: true, value: '', kind: 'empty' };
  }

  if (value.length > LIMITS.maxUrlLength) {
    return {
      ok: false,
      error: `Panjang tujuan maksimal ${LIMITS.maxUrlLength} karakter.`,
    };
  }

  // Format relatif `/?rumah=<slug>` atau `?rumah=<slug>`
  const relMatch = value.match(/^\/?\?rumah=([a-zA-Z0-9-]+)$/);
  if (relMatch) {
    const cleanSlug = sanitizeSlug(relMatch[1]);
    if (cleanSlug.length < 3) {
      return { ok: false, error: 'Slug rumah tujuan minimal 3 karakter.' };
    }
    return { ok: true, value: `/?rumah=${cleanSlug}`, slug: cleanSlug, kind: 'slug' };
  }

  // Format slug langsung (misal `rumah-budi`, tanpa spasi/titik/skema)
  if (/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/i.test(value)) {
    const cleanSlug = sanitizeSlug(value);
    return { ok: true, value: `/?rumah=${cleanSlug}`, slug: cleanSlug, kind: 'slug' };
  }

  // Format URL penuh wajib `https://`
  const httpsCheck = validateHttpsUrl(value, { allowEmpty: false });
  if (!httpsCheck.ok) {
    return {
      ok: false,
      error: 'Tujuan wajib berupa URL https://... atau format /?rumah=<slug>.',
    };
  }

  return { ok: true, value: httpsCheck.value, kind: 'https' };
}

/**
 * Mengekstrak slug rumah lokal jika target portal mengarah ke `/?rumah=<slug>`
 * (baik relatif maupun URL pada origin yang sama).
 */
export function extractLocalRumahSlug(target) {
  const raw = String(target || '').trim();
  if (!raw) return '';

  const relMatch = raw.match(/^\/?\?rumah=([a-zA-Z0-9-]+)$/);
  if (relMatch) return sanitizeSlug(relMatch[1]);

  if (typeof window !== 'undefined') {
    try {
      const parsed = new URL(raw);
      if (parsed.origin === window.location.origin) {
        const s = sanitizeSlug(parsed.searchParams.get('rumah') || '');
        if (s) return s;
      }
    } catch {
      // Bukan URL penuh
    }
  }
  return '';
}

/**
 * Validasi input tautan rak (termasuk `imageUrl` opsional) terhadap batas kuota & panjang karakter `limits.js`.
 */
export function validateLinkInput({ title, url, imageUrl = '', currentCount }) {
  if (currentCount >= LIMITS.maxLinksPerSlot) {
    return {
      ok: false,
      error: `Kuota rak sudah penuh (maksimal ${LIMITS.maxLinksPerSlot} tautan).`,
    };
  }

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Judul tautan wajib diisi.' };
  }
  if (cleanTitle.length > LIMITS.maxTitleLength) {
    return {
      ok: false,
      error: `Judul maksimal ${LIMITS.maxTitleLength} karakter.`,
    };
  }

  const urlCheck = validateHttpsUrl(url, { allowEmpty: false });
  if (!urlCheck.ok) {
    return urlCheck;
  }

  const imageCheck = validateHttpsUrl(imageUrl, {
    allowEmpty: true,
    maxLength: LIMITS.maxImageUrlLength,
  });
  if (!imageCheck.ok) {
    return {
      ok: false,
      error: `Link Gambar / Thumbnail: ${imageCheck.error}`,
    };
  }

  return {
    ok: true,
    value: {
      title: cleanTitle,
      url: urlCheck.value,
      imageUrl: imageCheck.value,
    },
  };
}

function normalizeHouseDoc(docId, data) {
  const rawSlots = data?.slots && typeof data.slots === 'object' ? data.slots : {};
  const rawTema = data?.tema || {};
  const rawPortalLangit = data?.portalLangit || {};
  const rawPortalHorizon = data?.portalHorizon || {};
  const resolvedName = data?.nama || data?.name || `Rumah ${docId}`;
  const resolvedThemeId = normalizeThemeId(data?.themeId || rawTema?.themeId);
  const hasIsPublicField = typeof data?.isPublic === 'boolean';
  const hasNamaLowerField = typeof data?.namaLower === 'string' && data.namaLower.length > 0;

  // Pertahankan semua kunci slot teritori (`rak-utama`, `sekolah__rak-utama`, dll.) dalam 1 dokumen
  const normalizedSlots = {
    'rak-utama': [],
    'meja-kerja': [],
    'papan-taman': [],
  };
  for (const [key, list] of Object.entries(rawSlots)) {
    if (Array.isArray(list)) {
      normalizedSlots[key] = list;
    }
  }

  const normalizePortalItem = (entry) => ({
    label: typeof entry?.label === 'string' ? entry.label.trim() : '',
    target: typeof entry?.target === 'string' ? entry.target.trim() : '',
  });

  const normalizeHorizonItem = (entry) => ({
    label: typeof entry?.label === 'string' ? entry.label.trim() : '',
    slug: sanitizeSlug(entry?.slug || ''),
  });

  const rawCreated = data?.createdAt;
  const createdAtMs =
    typeof rawCreated?.toMillis === 'function'
      ? rawCreated.toMillis()
      : typeof rawCreated === 'number'
        ? rawCreated
        : 0;

  return {
    id: docId,
    slug: data?.slug || docId,
    nama: resolvedName,
    name: resolvedName,
    namaLower: hasNamaLowerField ? data.namaLower : resolvedName.toLowerCase(),
    ownerId: data?.ownerId || null,
    ownerName: data?.ownerName || 'Pemilik Rumah',
    isDemo: false,
    isPublic: hasIsPublicField ? data.isPublic : false,
    hasIsPublicField,
    hasNamaLowerField,
    createdAtMs,
    themeId: resolvedThemeId,
    houseModel: resolveHouseModel(resolvedThemeId, data?.houseModel),
    wallPattern: normalizeWallPattern(data?.wallPattern),
    horizonTheme: normalizeHorizonTheme(data?.horizonTheme),
    muralUrl:
      typeof data?.muralUrl === 'string' && /^https:\/\//i.test(data.muralUrl.trim())
        ? data.muralUrl.trim().slice(0, MAX_MURAL_URL_LENGTH)
        : '',
    fenceColor: isValidHexColor(data?.fenceColor) ? data.fenceColor.trim() : '',
    fenceImageUrl:
      typeof data?.fenceImageUrl === 'string' && /^https:\/\//i.test(data.fenceImageUrl.trim())
        ? data.fenceImageUrl.trim().slice(0, MAX_FENCE_IMAGE_URL_LENGTH)
        : '',
    tema: {
      warnaTembok: isValidHexColor(rawTema.warnaTembok) ? rawTema.warnaTembok : '',
      warnaLangit: isValidHexColor(rawTema.warnaLangit) ? rawTema.warnaLangit : '',
      emblemEmoji: typeof rawTema.emblemEmoji === 'string' ? rawTema.emblemEmoji.trim() : '',
    },
    slots: normalizedSlots,
    roomPrivacy: normalizeRoomPrivacy(data?.roomPrivacy),
    gerbang: {
      mindmapperUrl: data?.gerbang?.mindmapperUrl || '',
      mapsUrl: data?.gerbang?.mapsUrl || '',
    },
    portalLangit: {
      'bulan-portal': normalizePortalItem(rawPortalLangit['bulan-portal']),
      'planet-portal': normalizePortalItem(rawPortalLangit['planet-portal']),
    },
    portalHorizon: {
      'balon-portal': normalizeHorizonItem(rawPortalHorizon['balon-portal']),
      'perahu-portal': normalizeHorizonItem(rawPortalHorizon['perahu-portal']),
      'ujung-jalan-portal': normalizeHorizonItem(rawPortalHorizon['ujung-jalan-portal']),
      'basement-portal': normalizeHorizonItem(rawPortalHorizon['basement-portal']),
      'basement-next-portal': normalizeHorizonItem(rawPortalHorizon['basement-next-portal']),
      'menyelam-portal': normalizeHorizonItem(rawPortalHorizon['menyelam-portal']),
      'lunas-kapal-portal': normalizeHorizonItem(rawPortalHorizon['lunas-kapal-portal']),
    },
  };
}

function assertFirestoreReady() {
  if (!isFirebaseConfigured() || !db) {
    throw new Error('Firebase belum dikonfigurasi pada file .env.');
  }
}

function assertWritesAllowed(userOverride = null) {
  // Admin terdaftar selalu memiliki akses penuh (termasuk mematikan mode darurat / menaikkan kapasitas)
  if (isActiveUserAdmin(userOverride)) {
    return;
  }
  if (isGlobalBreakerTripped()) {
    throw new Error(CIRCUIT_BREAKER_MESSAGE);
  }
  if (isLocalRunawayWritesTripped()) {
    throw new Error(
      `Batas aman aktivitas tulis harian perangkat Anda (${LIMITS.maxLocalDailyWritesPerDevice}/hari) telah tercapai. Anda tetap dapat menjelajahi dunia 3D.`
    );
  }
}

// Penghitung aktivitas sesi ringan (hanya untuk pemantauan di Panel Admin)
const sessionQuotaMetrics = {
  reads: 0,
  writes: 0,
};

function trackRead(count = 1) {
  sessionQuotaMetrics.reads += count;
  recordLocalDeviceUsage({ reads: count });
}

function trackWrite(count = 1) {
  sessionQuotaMetrics.writes += count;
  recordLocalDeviceUsage({ writes: count });
}

export function getSessionQuotaMetrics() {
  return { ...sessionQuotaMetrics };
}

/**
 * Memuat data rumah publik berdasarkan slug dari koleksi `rumah_users` (tanpa wajib login).
 *
 * Strategi hemat kuota & ramah Security Rules:
 * 1. Baca langsung via Document ID (`getDoc` pada `rumah_users/{slug}`).
 * 2. Fallback query `where('slug', '==', slug)` WAJIB menyertakan
 *    `where('isPublic', '==', true)` agar Firestore mengizinkan pengunjung anonim.
 * @param {string} slug
 */
export async function fetchHouseBySlug(slug) {
  assertFirestoreReady();
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) return null;

  // 1. Coba baca langsung via Document ID (1 read, paling hemat kuota)
  let directPermissionError = null;
  try {
    trackRead(1);
    const directSnap = await getDoc(doc(db, HOUSES_COLLECTION, cleanSlug));
    if (directSnap.exists()) {
      return normalizeHouseDoc(directSnap.id, directSnap.data());
    }
  } catch (err) {
    // Jika doc tidak ada & rule mengecek `resource.data.isPublic`, getDoc bisa melempar permission-denied;
    // lanjutkan ke fallback query publik di bawah sebelum menyimpulkan gagal.
    if (err?.code === 'permission-denied') {
      directPermissionError = err;
    } else {
      throw err;
    }
  }

  // 2. Fallback query publik berdasarkan field `slug` + `isPublic == true`
  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('slug', '==', cleanSlug),
    where('isPublic', '==', true),
    limit(1)
  );
  const querySnap = await getDocs(q);
  if (!querySnap.empty) {
    const found = querySnap.docs[0];
    return normalizeHouseDoc(found.id, found.data());
  }

  if (directPermissionError) {
    throw directPermissionError;
  }
  return null;
}

/**
 * Mengambil daftar rumah milik user tertentu sesuai batas kuota tier (`maxHouses + 1`).
 * @param {string} uid
 * @param {number} [maxHouses]
 */
export async function fetchUserHouses(uid, maxHouses = LIMITS.maxHousesPerUser) {
  assertFirestoreReady();
  if (!uid) return [];

  const safeMax = Math.max(1, Math.min(50, Number(maxHouses) || LIMITS.maxHousesPerUser));
  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('ownerId', '==', uid),
    limit(safeMax + 1)
  );
  const snap = await getDocs(q);
  trackRead(Math.max(1, snap.docs.length));
  return snap.docs.map((d) => normalizeHouseDoc(d.id, d.data()));
}

// Cache memori singkat untuk daftar & hasil pencarian Jelajah Publik (hemat kuota baca per sesi)
let publicHousesCache = null;
const publicSearchCache = new Map();

export function clearPublicHousesCache() {
  publicHousesCache = null;
  publicSearchCache.clear();
}

/**
 * Mengembalikan salinan daftar rumah publik yang sudah ada di cache sesi (0 read Firestore).
 */
export function getCachedPublicHouses() {
  return Array.isArray(publicHousesCache) ? [...publicHousesCache] : [];
}

/**
 * Membaca daftar rumah publik bertema tertentu dari cache memori sesi (0 read Firestore).
 * @param {string} themeId
 * @returns {{ loaded: boolean, houses: object[] }}
 */
export function getCachedPublicHousesByTheme(themeId) {
  if (!Array.isArray(publicHousesCache)) {
    return { loaded: false, houses: [] };
  }
  const targetTheme = normalizeThemeId(themeId);
  return {
    loaded: true,
    houses: publicHousesCache.filter(
      (h) => h.slug && normalizeThemeId(h.themeId) === targetTheme
    ),
  };
}

/**
 * Mengambil daftar rumah publik untuk menu "Jelajah Publik" secara hemat kuota:
 * - Hanya mengambil dokumen dengan `isPublic == true`
 * - Dibatasi `LIMITS.maxPublicExploreItems` (default 10)
 * - Disimpan dalam cache memori sesi agar buka-tutup modal tidak mengulang query Firestore.
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<{ houses: object[], fromCache: boolean }>}
 */
export async function fetchPublicHouses({ forceRefresh = false } = {}) {
  if (!forceRefresh && Array.isArray(publicHousesCache)) {
    return { houses: publicHousesCache, fromCache: true, breakerActive: false };
  }

  // Saat Global Circuit Breaker atau penjaga runaway lokal aktif pada non-admin, tahan query daftar berat
  if (!isActiveUserAdmin() && (isGlobalBreakerTripped() || isLocalRunawayReadsTripped())) {
    return {
      houses: Array.isArray(publicHousesCache) ? publicHousesCache : [],
      fromCache: true,
      breakerActive: true,
    };
  }

  assertFirestoreReady();

  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('isPublic', '==', true),
    limit(LIMITS.maxPublicExploreItems)
  );
  const snap = await getDocs(q);
  trackRead(Math.max(1, snap.docs.length));
  const houses = snap.docs.map((d) => normalizeHouseDoc(d.id, d.data()));
  publicHousesCache = houses;

  return { houses, fromCache: false, breakerActive: false };
}

/**
 * Pencarian rumah publik hemat kuota (hanya dijalankan saat tombol Cari / Enter):
 * 1. Menggunakan prefix query Firestore pada `namaLower` (`>= q`, `<= q + '\uf8ff'`, `limit(10)`).
 * 2. Menyertakan filter lokal pada `publicHousesCache` sebagai cadangan agar rumah lama
 *    yang belum memiliki field `namaLower` (atau jika composite index belum dibuat) tetap ditemukan.
 * 3. Menyimpan hasil per kata kunci di cache memori sesi.
 * @param {string} keyword
 */
export async function searchPublicHouses(keyword) {
  const cleanQ = String(keyword || '').trim().toLowerCase();
  if (!cleanQ) {
    const base = await fetchPublicHouses({ forceRefresh: false });
    return { ...base, mode: base.fromCache ? 'cache' : 'list' };
  }

  if (publicSearchCache.has(cleanQ)) {
    return { houses: publicSearchCache.get(cleanQ), fromCache: true, mode: 'search-cache' };
  }

  // Saat Circuit Breaker aktif bagi non-admin, lakukan filter lokal dari cache tanpa query Firestore baru
  if (!isActiveUserAdmin() && (isGlobalBreakerTripped() || isLocalRunawayReadsTripped())) {
    const localHits = Array.isArray(publicHousesCache)
      ? publicHousesCache.filter((h) => {
          const haystack = `${h.nama || ''} ${h.slug || ''} ${h.ownerName || ''}`.toLowerCase();
          return haystack.includes(cleanQ);
        })
      : [];
    return {
      houses: localHits.slice(0, LIMITS.maxPublicExploreItems),
      fromCache: true,
      mode: 'cache-fallback',
      breakerActive: true,
    };
  }

  // Pastikan daftar cache awal tersedia sebagai cadangan filter lokal untuk rumah lama
  if (!Array.isArray(publicHousesCache)) {
    try {
      await fetchPublicHouses({ forceRefresh: false });
    } catch {
      // Tetap lanjut mencoba prefix query
    }
  }

  const matchesById = new Map();
  let usedPrefixQuery = false;

  if (isFirebaseConfigured() && db) {
    try {
      const prefixQ = query(
        collection(db, HOUSES_COLLECTION),
        where('isPublic', '==', true),
        where('namaLower', '>=', cleanQ),
        where('namaLower', '<=', `${cleanQ}\uf8ff`),
        limit(LIMITS.maxPublicExploreItems)
      );
      const snap = await getDocs(prefixQ);
      usedPrefixQuery = true;
      snap.docs.forEach((d) => {
        const normalized = normalizeHouseDoc(d.id, d.data());
        matchesById.set(normalized.id, normalized);
      });
    } catch {
      // Fallback mulus ke filter lokal cache bila composite index `(isPublic, namaLower)` belum dibuat
      usedPrefixQuery = false;
    }
  }

  // Filter lokal cadangan pada daftar yang sudah di-cache (mendukung rumah lama tanpa `namaLower`)
  if (Array.isArray(publicHousesCache)) {
    for (const h of publicHousesCache) {
      if (matchesById.size >= LIMITS.maxPublicExploreItems) break;
      if (matchesById.has(h.id)) continue;
      const haystack = `${h.nama || ''} ${h.slug || ''} ${h.ownerName || ''}`.toLowerCase();
      if (haystack.includes(cleanQ)) {
        matchesById.set(h.id, h);
      }
    }
  }

  const merged = Array.from(matchesById.values()).slice(0, LIMITS.maxPublicExploreItems);
  publicSearchCache.set(cleanQ, merged);

  return {
    houses: merged,
    fromCache: false,
    mode: usedPrefixQuery ? 'prefix-firestore' : 'cache-fallback',
  };
}

/**
 * Membuat rumah baru untuk user yang sudah login dengan validasi kuota Tier (`maxHouses`)
 * serta dukungan pilihan tema lingkungan (`themeId`).
 */
export async function createUserHouse(
  user,
  {
    name,
    slug,
    themeId = DEFAULT_THEME_ID,
    houseModel = '',
    wallPattern = DEFAULT_WALL_PATTERN,
    horizonTheme = DEFAULT_HORIZON_THEME,
    muralUrl = '',
    fenceColor = '',
    fenceImageUrl = '',
  }
) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!user?.uid) {
    throw new Error('Silakan login terlebih dahulu untuk membuat rumah.');
  }

  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new Error('Nama rumah wajib diisi.');
  }
  if (cleanName.length > LIMITS.maxHouseNameLength) {
    throw new Error(`Nama rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`);
  }

  const cleanSlug = sanitizeSlug(slug);
  if (cleanSlug.length < 3) {
    throw new Error('Slug URL minimal 3 karakter (huruf kecil, angka, atau tanda hubung).');
  }

  const nextThemeId = normalizeThemeId(themeId);
  const nextHouseModel = resolveHouseModel(nextThemeId, houseModel);
  const nextWallPattern = normalizeWallPattern(wallPattern);
  const nextHorizonTheme = normalizeHorizonTheme(horizonTheme);
  const muralCheck = validateHttpsUrl(muralUrl, {
    allowEmpty: true,
    maxLength: MAX_MURAL_URL_LENGTH,
  });
  if (!muralCheck.ok) {
    throw new Error(`URL Mural Dinding: ${muralCheck.error}`);
  }
  const cleanFenceColor = String(fenceColor || '').trim();
  if (cleanFenceColor && !isValidHexColor(cleanFenceColor)) {
    throw new Error('Format warna pagar tidak valid.');
  }
  const fenceImgCheck = validateHttpsUrl(fenceImageUrl, {
    allowEmpty: true,
    maxLength: MAX_FENCE_IMAGE_URL_LENGTH,
  });
  if (!fenceImgCheck.ok) {
    throw new Error(`URL Gambar Pagar: ${fenceImgCheck.error}`);
  }
  const tier = resolveUserTier(user);

  // Cek batas kuota rumah per user sesuai Tier efektif (`default`, `supporter`, `patron`, `admin`)
  const existingHouses = await fetchUserHouses(user.uid, tier.maxHouses);
  if (existingHouses.length >= tier.maxHouses) {
    throw new Error(
      `Kuota Tier ${tier.label} tercapai: akun Anda maksimal memiliki ${tier.maxHouses} rumah.`
    );
  }

  // Cek ketersediaan slug
  const ref = doc(db, HOUSES_COLLECTION, cleanSlug);
  const slugSnap = await getDoc(ref);
  if (slugSnap.exists()) {
    throw new Error(`Alamat "?rumah=${cleanSlug}" sudah dipakai. Silakan pilih slug lain.`);
  }

  const cleanNamaLower = cleanName.toLowerCase().slice(0, LIMITS.maxHouseNameLength);
  const safeOwnerName =
    String(user.displayName || 'Pemilik Rumah')
      .trim()
      .slice(0, 120) || 'Pemilik Rumah';

  const payload = {
    slug: cleanSlug,
    nama: cleanName,
    name: cleanName,
    namaLower: cleanNamaLower,
    ownerId: user.uid,
    ownerName: safeOwnerName,
    isPublic: true,
    themeId: nextThemeId,
    houseModel: nextHouseModel,
    wallPattern: nextWallPattern,
    horizonTheme: nextHorizonTheme,
    muralUrl: String(muralCheck.value || ''),
    fenceColor: cleanFenceColor,
    fenceImageUrl: String(fenceImgCheck.value || ''),
    tema: {},
    slots: {
      'rak-utama': [],
      'meja-kerja': [],
      'papan-taman': [],
    },
    roomPrivacy: createDefaultRoomPrivacy(),
    gerbang: {
      mindmapperUrl: '',
      mapsUrl: '',
    },
    portalLangit: {
      'bulan-portal': { label: '', target: '' },
      'planet-portal': { label: '', target: '' },
    },
    portalHorizon: createDefaultPortalHorizon(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);
  trackWrite(1);
  clearPublicHousesCache();
  return normalizeHouseDoc(cleanSlug, payload);
}

/**
 * Melengkapi field `isPublic: true` dan `namaLower` satu kali untuk rumah lama
 * saat dibuka oleh pemiliknya sendiri.
 */
export async function ensureLegacyHousePublic(house) {
  if (!house || house.isDemo) return house;
  if (house.hasIsPublicField && house.hasNamaLowerField) return house;
  assertFirestoreReady();

  const patch = { updatedAt: serverTimestamp() };
  if (!house.hasIsPublicField) patch.isPublic = true;
  if (!house.hasNamaLowerField) {
    patch.namaLower = String(house.nama || house.name || '')
      .trim()
      .toLowerCase()
      .slice(0, LIMITS.maxHouseNameLength);
  }

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), patch);

  return {
    ...house,
    isPublic: house.hasIsPublicField ? house.isPublic : true,
    hasIsPublicField: true,
    namaLower: patch.namaLower || house.namaLower,
    hasNamaLowerField: true,
  };
}

/**
 * Menambahkan 1 tautan ke slot rak rumah di Firestore (khusus pemilik).
 */
export async function addLinkToHouseSlot(house, slotId, { title, url, imageUrl = '' }) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const currentLinks = Array.isArray(house.slots?.[slotId]) ? house.slots[slotId] : [];
  const check = validateLinkInput({
    title,
    url,
    imageUrl,
    currentCount: currentLinks.length,
  });

  if (!check.ok) {
    throw new Error(check.error);
  }

  const newItem = {
    id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: check.value.title,
    url: check.value.url,
    category: 'Tautan',
    createdAt: Date.now(),
    ...(check.value.imageUrl ? { imageUrl: check.value.imageUrl } : {}),
  };

  const updatedLinks = [...currentLinks, newItem];
  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    [`slots.${slotId}`]: updatedLinks,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    slots: {
      ...house.slots,
      [slotId]: updatedLinks,
    },
  };
}

/**
 * Menghapus 1 tautan dari slot rak rumah di Firestore (khusus pemilik).
 */
export async function deleteLinkFromHouseSlot(house, slotId, linkIndexOrId) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const currentLinks = Array.isArray(house.slots?.[slotId]) ? house.slots[slotId] : [];
  const updatedLinks = currentLinks.filter((item, idx) => {
    if (typeof linkIndexOrId === 'number') return idx !== linkIndexOrId;
    return item.id !== linkIndexOrId;
  });

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    [`slots.${slotId}`]: updatedLinks,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    slots: {
      ...house.slots,
      [slotId]: updatedLinks,
    },
  };
}

/**
 * Memperbarui URL portal eksternal Pintu Gerbang di Firestore (khusus pemilik).
 */
export async function updateHouseGerbang(house, { mindmapperUrl, mapsUrl }) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const mmCheck = validateHttpsUrl(mindmapperUrl, { allowEmpty: true });
  if (!mmCheck.ok) {
    throw new Error(`Link MindMapper: ${mmCheck.error}`);
  }

  const mapCheck = validateHttpsUrl(mapsUrl, { allowEmpty: true });
  if (!mapCheck.ok) {
    throw new Error(`Link Peta/Google Maps: ${mapCheck.error}`);
  }

  const nextGerbang = {
    mindmapperUrl: mmCheck.value,
    mapsUrl: mapCheck.value,
  };

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    gerbang: nextGerbang,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    gerbang: nextGerbang,
  };
}

/**
 * Mengekstrak slug rumah dari input pemilik (bisa berupa `slug`, `/?rumah=slug`, atau URL origin sama).
 */
export function parseHorizonSlugInput(rawValue) {
  const value = String(rawValue || '').trim();
  if (!value) return '';
  const extracted = extractLocalRumahSlug(value);
  if (extracted) return extracted;
  return sanitizeSlug(value);
}

/**
 * Validasi Strict Theme Matching (tepat 1x baca ke Firestore) untuk tautan Portal Horizon:
 * - `balon-portal` wajib menuju rumah bertema `balon-angkasa`
 * - `perahu-portal` wajib menuju rumah bertema `perahu-laut`
 * - `ujung-jalan-portal` bersifat fleksibel (semua tema diterima, cukup pastikan rumah ada & publik)
 */
export async function verifyHorizonPortalTarget(portalId, rawSlug, currentHouseSlug = '') {
  const meta = HORIZON_PORTAL_META[portalId];
  if (!meta) {
    return { ok: false, error: 'ID portal horizon tidak dikenal.' };
  }

  const rawText = String(rawSlug || '').trim();
  if (!rawText) {
    return { ok: true, slug: '', targetName: '', targetThemeId: null };
  }

  const cleanSlug = parseHorizonSlugInput(rawText);
  if (cleanSlug.length < 3) {
    return {
      ok: false,
      error: 'Slug rumah tujuan minimal 3 karakter (contoh: rumah-awan-budi).',
    };
  }

  if (currentHouseSlug && cleanSlug === sanitizeSlug(currentHouseSlug)) {
    return {
      ok: false,
      error: 'Portal horizon tidak dapat ditautkan ke rumah Anda sendiri.',
    };
  }

  assertFirestoreReady();

  // Tepat 1x baca langsung via Document ID (`rumah_users/{slug}`) demi hemat kuota Spark Plan
  let snap;
  try {
    snap = await getDoc(doc(db, HOUSES_COLLECTION, cleanSlug));
  } catch (err) {
    if (err?.code === 'permission-denied') {
      return {
        ok: false,
        error: `Rumah "${cleanSlug}" tidak dapat diakses (mungkin privat atau belum tersedia).`,
      };
    }
    throw err;
  }

  if (!snap.exists()) {
    return {
      ok: false,
      error: `Rumah tujuan dengan slug "${cleanSlug}" tidak ditemukan. Pastikan slug benar.`,
    };
  }

  const data = snap.data() || {};
  if (data.isPublic === false) {
    return {
      ok: false,
      error: `Rumah "${cleanSlug}" tidak berstatus publik sehingga tidak dapat ditautkan.`,
    };
  }

  const targetName = data.nama || data.name || cleanSlug;
  const targetThemeId = normalizeThemeId(data.themeId || data?.tema?.themeId);

  if (meta.requiredThemeId && targetThemeId !== meta.requiredThemeId) {
    const requiredCfg = getThemeConfig(meta.requiredThemeId);
    const actualCfg = getThemeConfig(targetThemeId);
    return {
      ok: false,
      error: `Tema tidak cocok! "${targetName}" memakai tema "${actualCfg.shortLabel}", sedangkan ${meta.title} hanya boleh ditautkan ke rumah bertema "${requiredCfg.shortLabel}".`,
    };
  }

  return {
    ok: true,
    slug: cleanSlug,
    targetName,
    targetThemeId,
  };
}

/**
 * Memperbarui salah satu portal horizon (`balon-portal`, `perahu-portal`, `ujung-jalan-portal`)
 * dengan validasi Strict Theme Matching (1x baca ke Firestore untuk memverifikasi `themeId`).
 */
export async function updateHousePortalHorizon(house, portalId, { label, slug }) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  if (!HORIZON_PORTAL_META[portalId]) {
    throw new Error('ID portal horizon tidak dikenal.');
  }

  const cleanLabel = String(label || '').trim();
  if (cleanLabel.length > LIMITS.maxHouseNameLength) {
    throw new Error(`Label portal maksimal ${LIMITS.maxHouseNameLength} karakter.`);
  }

  const check = await verifyHorizonPortalTarget(portalId, slug, house.slug);
  if (!check.ok) {
    throw new Error(check.error);
  }

  const nextEntry = {
    label: check.slug ? cleanLabel || check.targetName.slice(0, LIMITS.maxHouseNameLength) : '',
    slug: check.slug,
  };

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    [`portalHorizon.${portalId}`]: nextEntry,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    portalHorizon: {
      ...createDefaultPortalHorizon(),
      ...(house.portalHorizon || {}),
      [portalId]: nextEntry,
    },
  };
}

/**
 * Memilih 1 rumah publik acak dari cache sesi (0 read tambahan bila cache sudah terisi)
 * untuk fitur Portal Ujung Jalan.
 */
export async function pickRandomPublicHouse(excludeSlug = '') {
  const cleanExclude = sanitizeSlug(excludeSlug);
  const { houses } = await fetchPublicHouses({ forceRefresh: false });
  const candidates = houses.filter((h) => h.slug && h.slug !== cleanExclude);
  if (candidates.length === 0) return null;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

/**
 * Memilih 1 rumah publik acak dengan `themeId` tertentu dari cache sesi
 * (mis. untuk Portal Basement, Menyelam, atau Lunas Kapal saat belum ditautkan pemilik).
 */
export async function pickRandomPublicHouseByTheme(themeId, excludeSlug = '') {
  const targetTheme = normalizeThemeId(themeId);
  const cleanExclude = sanitizeSlug(excludeSlug);
  const { houses } = await fetchPublicHouses({ forceRefresh: false });
  const candidates = houses.filter(
    (h) => h.slug && h.slug !== cleanExclude && normalizeThemeId(h.themeId) === targetTheme
  );
  if (candidates.length === 0) return null;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

// Cache memori sesi khusus tautan Kamar Privat (hanya terisi untuk pemilik terautentikasi)
const privateRoomLinksCache = new Map();

export function clearPrivateRoomsCache() {
  privateRoomLinksCache.clear();
}

function assertPrivateRoomOwner(house, roomId, currentUser) {
  assertFirestoreReady();
  if (!house || house.isDemo) {
    throw new Error('Kamar privat hanya tersedia pada rumah milik akun yang login.');
  }
  if (!isRoomSlotId(roomId)) {
    throw new Error('ID kamar tidak valid.');
  }
  if (!currentUser?.uid || currentUser.uid !== house.ownerId) {
    throw new Error('Akses ditolak: kamar privat hanya dapat diakses oleh pemilik rumah.');
  }
}

/**
 * Memuat tautan dari sub-koleksi khusus `rumah_users/{slug}/private_rooms/{roomId}`.
 * WAJIB hanya dipanggil jika user login adalah pemilik rumah (`auth.uid === ownerId`).
 * Pengunjung tidak pernah memicu pembacaan ke sub-koleksi ini.
 */
export async function fetchPrivateRoomLinks(house, roomId, currentUser, { forceRefresh = false } = {}) {
  assertPrivateRoomOwner(house, roomId, currentUser);

  const cacheKey = `${house.id}::${roomId}`;
  if (!forceRefresh && privateRoomLinksCache.has(cacheKey)) {
    return privateRoomLinksCache.get(cacheKey);
  }

  const ref = doc(db, HOUSES_COLLECTION, house.id, PRIVATE_ROOMS_SUBCOLLECTION, roomId);
  const snap = await getDoc(ref);
  const rawLinks = snap.exists() && Array.isArray(snap.data()?.links) ? snap.data().links : [];
  const links = rawLinks.slice(0, LIMITS.maxLinksPerSlot);
  privateRoomLinksCache.set(cacheKey, links);
  return links;
}

/**
 * Menambahkan 1 tautan ke sub-koleksi privat `rumah_users/{slug}/private_rooms/{roomId}`
 * dengan penegakan kuota penuh dari `src/config/limits.js` (tidak pernah menyentuh dokumen publik).
 */
export async function addLinkToPrivateRoom(house, roomId, { title, url, imageUrl = '' }, currentUser) {
  assertPrivateRoomOwner(house, roomId, currentUser);
  assertWritesAllowed();

  const currentLinks = await fetchPrivateRoomLinks(house, roomId, currentUser);
  const check = validateLinkInput({
    title,
    url,
    imageUrl,
    currentCount: currentLinks.length,
  });

  if (!check.ok) {
    throw new Error(check.error);
  }

  const newItem = {
    id: `prv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: check.value.title,
    url: check.value.url,
    category: 'Privat',
    createdAt: Date.now(),
    ...(check.value.imageUrl ? { imageUrl: check.value.imageUrl } : {}),
  };

  const updatedLinks = [...currentLinks, newItem].slice(0, LIMITS.maxLinksPerSlot);
  const ref = doc(db, HOUSES_COLLECTION, house.id, PRIVATE_ROOMS_SUBCOLLECTION, roomId);
  await setDoc(
    ref,
    {
      ownerId: currentUser.uid,
      roomId,
      links: updatedLinks,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  privateRoomLinksCache.set(`${house.id}::${roomId}`, updatedLinks);
  return updatedLinks;
}

/**
 * Menghapus 1 tautan dari sub-koleksi privat `rumah_users/{slug}/private_rooms/{roomId}`.
 */
export async function deleteLinkFromPrivateRoom(house, roomId, linkIndexOrId, currentUser) {
  assertPrivateRoomOwner(house, roomId, currentUser);
  assertWritesAllowed();

  const currentLinks = await fetchPrivateRoomLinks(house, roomId, currentUser);
  const updatedLinks = currentLinks.filter((item, idx) => {
    if (typeof linkIndexOrId === 'number') return idx !== linkIndexOrId;
    return item.id !== linkIndexOrId;
  });

  const ref = doc(db, HOUSES_COLLECTION, house.id, PRIVATE_ROOMS_SUBCOLLECTION, roomId);
  await setDoc(
    ref,
    {
      ownerId: currentUser.uid,
      roomId,
      links: updatedLinks,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  privateRoomLinksCache.set(`${house.id}::${roomId}`, updatedLinks);
  return updatedLinks;
}

/**
 * Mengubah status privasi kamar (`public` <-> `private`) sekaligus memindahkan tautannya
 * secara aman antara dokumen publik `rumah_users/{slug}` dan sub-koleksi `private_rooms/{roomId}`
 * sehingga tautan privat tidak pernah tertinggal di dokumen publik.
 */
export async function updateHouseRoomPrivacy(house, roomId, nextPrivacy, currentUser) {
  assertPrivateRoomOwner(house, roomId, currentUser);
  assertWritesAllowed();
  if (nextPrivacy !== 'public' && nextPrivacy !== 'private') {
    throw new Error('Status privasi kamar harus "public" atau "private".');
  }

  const houseRef = doc(db, HOUSES_COLLECTION, house.id);
  const privateRef = doc(db, HOUSES_COLLECTION, house.id, PRIVATE_ROOMS_SUBCOLLECTION, roomId);
  const prevPrivacy = normalizeRoomPrivacy(house.roomPrivacy)[roomId];

  if (prevPrivacy === nextPrivacy) {
    const existingLinks =
      nextPrivacy === 'private'
        ? await fetchPrivateRoomLinks(house, roomId, currentUser)
        : Array.isArray(house.slots?.[roomId])
          ? house.slots[roomId]
          : [];
    return { house, links: existingLinks };
  }

  if (nextPrivacy === 'private') {
    // Pindahkan tautan dari dokumen publik ke sub-koleksi privat, lalu bersihkan slot publik
    const publicLinks = Array.isArray(house.slots?.[roomId])
      ? house.slots[roomId].slice(0, LIMITS.maxLinksPerSlot)
      : [];
    const existingPrivate = await fetchPrivateRoomLinks(house, roomId, currentUser).catch(() => []);
    const mergedLinks = [...existingPrivate, ...publicLinks].slice(0, LIMITS.maxLinksPerSlot);

    await setDoc(
      privateRef,
      {
        ownerId: currentUser.uid,
        roomId,
        links: mergedLinks,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await updateDoc(houseRef, {
      [`roomPrivacy.${roomId}`]: 'private',
      [`slots.${roomId}`]: [],
      updatedAt: serverTimestamp(),
    });

    privateRoomLinksCache.set(`${house.id}::${roomId}`, mergedLinks);

    const updatedHouse = {
      ...house,
      roomPrivacy: {
        ...normalizeRoomPrivacy(house.roomPrivacy),
        [roomId]: 'private',
      },
      slots: {
        ...house.slots,
        [roomId]: [],
      },
    };
    return { house: updatedHouse, links: mergedLinks };
  }

  // Ubah dari privat -> publik: pindahkan ke dokumen publik & kosongkan dokumen privat
  const privateLinks = await fetchPrivateRoomLinks(house, roomId, currentUser);
  const existingPublic = Array.isArray(house.slots?.[roomId]) ? house.slots[roomId] : [];
  const mergedPublicLinks = [...existingPublic, ...privateLinks].slice(0, LIMITS.maxLinksPerSlot);

  await updateDoc(houseRef, {
    [`roomPrivacy.${roomId}`]: 'public',
    [`slots.${roomId}`]: mergedPublicLinks,
    updatedAt: serverTimestamp(),
  });

  await setDoc(
    privateRef,
    {
      ownerId: currentUser.uid,
      roomId,
      links: [],
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  privateRoomLinksCache.set(`${house.id}::${roomId}`, []);

  const updatedHouse = {
    ...house,
    roomPrivacy: {
      ...normalizeRoomPrivacy(house.roomPrivacy),
      [roomId]: 'public',
    },
    slots: {
      ...house.slots,
      [roomId]: mergedPublicLinks,
    },
  };
  return { house: updatedHouse, links: mergedPublicLinks };
}

/**
 * Memperbarui nama/topik, tema lingkungan (`themeId`), personalisasi warna/emblem,
 * serta opsional tautan Portal Horizon (dengan validasi Strict Theme Matching) di Firestore.
 */
export async function updateHouseTheme(
  house,
  {
    nama,
    tema,
    themeId,
    houseModel = undefined,
    portalHorizon = null,
    wallPattern = undefined,
    horizonTheme = undefined,
    muralUrl = undefined,
    fenceColor = undefined,
    fenceImageUrl = undefined,
  }
) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const cleanNama = String(nama || '').trim();
  if (!cleanNama) {
    throw new Error('Nama / Topik rumah wajib diisi.');
  }
  if (cleanNama.length > LIMITS.maxHouseNameLength) {
    throw new Error(`Nama / Topik rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`);
  }

  const warnaTembok = String(tema?.warnaTembok || '').trim();
  const warnaLangit = String(tema?.warnaLangit || '').trim();
  const emblemEmoji = String(tema?.emblemEmoji || '').trim().slice(0, 8);
  const nextThemeId = normalizeThemeId(themeId ?? house.themeId);
  const nextHouseModel = resolveHouseModel(
    nextThemeId,
    houseModel !== undefined && houseModel !== null ? houseModel : house.houseModel
  );
  const nextWallPattern = normalizeWallPattern(
    wallPattern !== undefined && wallPattern !== null ? wallPattern : house.wallPattern
  );
  const nextHorizonTheme = normalizeHorizonTheme(
    horizonTheme !== undefined && horizonTheme !== null ? horizonTheme : house.horizonTheme
  );
  const muralRaw =
    muralUrl !== undefined && muralUrl !== null
      ? String(muralUrl).trim()
      : String(house.muralUrl || '').trim();
  const muralCheck = validateHttpsUrl(muralRaw, {
    allowEmpty: true,
    maxLength: MAX_MURAL_URL_LENGTH,
  });
  if (!muralCheck.ok) {
    throw new Error(`URL Mural Dinding: ${muralCheck.error}`);
  }
  const nextMuralUrl = String(muralCheck.value || '');

  const nextFenceColor =
    fenceColor !== undefined && fenceColor !== null
      ? String(fenceColor).trim()
      : String(house.fenceColor || '').trim();
  if (nextFenceColor && !isValidHexColor(nextFenceColor)) {
    throw new Error('Format warna pagar tidak valid.');
  }

  const fenceImgRaw =
    fenceImageUrl !== undefined && fenceImageUrl !== null
      ? String(fenceImageUrl).trim()
      : String(house.fenceImageUrl || '').trim();
  const fenceImgCheck = validateHttpsUrl(fenceImgRaw, {
    allowEmpty: true,
    maxLength: MAX_FENCE_IMAGE_URL_LENGTH,
  });
  if (!fenceImgCheck.ok) {
    throw new Error(`URL Gambar Pagar: ${fenceImgCheck.error}`);
  }
  const nextFenceImageUrl = String(fenceImgCheck.value || '');

  if (warnaTembok && !isValidHexColor(warnaTembok)) {
    throw new Error('Format warna tembok tidak valid.');
  }
  if (warnaLangit && !isValidHexColor(warnaLangit)) {
    throw new Error('Format warna langit tidak valid.');
  }
  if (!emblemEmoji) {
    throw new Error('Silakan pilih 1 Emblem Emoji.');
  }

  const nextTema = {
    warnaTembok,
    warnaLangit,
    emblemEmoji,
  };

  // Bangun peta portalHorizon secara ketat hanya untuk 7 key valid agar tidak membawa key/panjang ilegal dari dokumen lama
  const nextPortalHorizon = createDefaultPortalHorizon();
  for (const portalId of Object.keys(HORIZON_PORTAL_META)) {
    const existing = house.portalHorizon?.[portalId];
    if (existing && typeof existing === 'object') {
      nextPortalHorizon[portalId] = {
        label: String(existing.label || '').trim().slice(0, LIMITS.maxHouseNameLength),
        slug: sanitizeSlug(existing.slug || ''),
      };
    }
  }

  if (portalHorizon && typeof portalHorizon === 'object') {
    for (const portalId of Object.keys(HORIZON_PORTAL_META)) {
      if (!(portalId in portalHorizon)) continue;
      const incoming = portalHorizon[portalId] || {};
      const prevSlug = nextPortalHorizon[portalId].slug;
      const prevLabel = nextPortalHorizon[portalId].label;
      const nextRawSlug = parseHorizonSlugInput(incoming.slug || '');
      const nextLabel = String(incoming.label || '').trim().slice(0, LIMITS.maxHouseNameLength);

      // Hanya lakukan 1x read verifikasi Firestore jika slug diisi & berubah (atau portal terikat tema)
      if (!nextRawSlug) {
        nextPortalHorizon[portalId] = { label: '', slug: '' };
      } else if (nextRawSlug !== prevSlug) {
        const check = await verifyHorizonPortalTarget(portalId, nextRawSlug, house.slug);
        if (!check.ok) {
          throw new Error(check.error);
        }
        nextPortalHorizon[portalId] = {
          label: (nextLabel || check.targetName).slice(0, LIMITS.maxHouseNameLength),
          slug: sanitizeSlug(check.slug),
        };
      } else {
        nextPortalHorizon[portalId] = {
          label: (nextLabel || prevLabel).slice(0, LIMITS.maxHouseNameLength),
          slug: prevSlug,
        };
      }
    }
  }

  const cleanNamaLower = cleanNama.toLowerCase().slice(0, LIMITS.maxHouseNameLength);

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    nama: cleanNama,
    name: cleanNama,
    namaLower: cleanNamaLower,
    themeId: nextThemeId,
    houseModel: nextHouseModel,
    wallPattern: nextWallPattern,
    horizonTheme: nextHorizonTheme,
    muralUrl: nextMuralUrl,
    fenceColor: nextFenceColor,
    fenceImageUrl: nextFenceImageUrl,
    tema: nextTema,
    portalHorizon: nextPortalHorizon,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);
  clearPublicHousesCache();

  return {
    ...house,
    nama: cleanNama,
    name: cleanNama,
    namaLower: cleanNamaLower,
    hasNamaLowerField: true,
    themeId: nextThemeId,
    houseModel: nextHouseModel,
    wallPattern: nextWallPattern,
    horizonTheme: nextHorizonTheme,
    muralUrl: nextMuralUrl,
    fenceColor: nextFenceColor,
    fenceImageUrl: nextFenceImageUrl,
    tema: nextTema,
    portalHorizon: nextPortalHorizon,
  };
}

/**
 * Memperbarui hanya nama tampilan rumah (`name` / `nama`, maks 60 karakter) tanpa mengubah `slug`
 * agar seluruh tautan portal tetap utuh.
 */
export async function updateHouseName(house, newName) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const cleanName = String(newName || '').trim();
  if (!cleanName) {
    throw new Error('Nama rumah wajib diisi.');
  }
  if (cleanName.length > LIMITS.maxHouseNameLength) {
    throw new Error(`Nama rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`);
  }

  const cleanNameLower = cleanName.toLowerCase().slice(0, LIMITS.maxHouseNameLength);

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    nama: cleanName,
    name: cleanName,
    namaLower: cleanNameLower,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);
  clearPublicHousesCache();

  return {
    ...house,
    nama: cleanName,
    name: cleanName,
    namaLower: cleanNameLower,
    hasNamaLowerField: true,
  };
}

/**
 * Menghapus rumah milik user sekaligus membersihkan seluruh dokumen sub-koleksi `private_rooms`
 * di bawah rumah tersebut agar tidak meninggalkan data yatim (orphan data).
 *
 * Catatan urutan keamanan Firestore Rules:
 * Dokumen sub-koleksi `private_rooms` WAJIB dihapus terlebih dahulu sebelum dokumen induk
 * `rumah_users/{houseId}` dihapus karena rule `isParentHouseOwner()` memeriksa eksistensi dokumen induk.
 */
export async function deleteUserHouse(house, currentUser) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo tidak dapat dihapus.');
  }
  if (!currentUser?.uid || (house.ownerId && house.ownerId !== currentUser.uid)) {
    throw new Error('Akses ditolak: hanya pemilik rumah yang dapat menghapus rumah ini.');
  }

  // 1. Bersihkan seluruh dokumen sub-koleksi `private_rooms` di bawah rumah ini terlebih dahulu
  const privateRoomsColRef = collection(
    db,
    HOUSES_COLLECTION,
    house.id,
    PRIVATE_ROOMS_SUBCOLLECTION
  );
  const privateSnap = await getDocs(privateRoomsColRef);
  trackRead(Math.max(1, privateSnap.docs.length));

  let deletedPrivateRoomsCount = 0;
  for (const roomDoc of privateSnap.docs) {
    await deleteDoc(roomDoc.ref);
    trackWrite(1);
    deletedPrivateRoomsCount += 1;
  }

  // Bersihkan cache memori kamar privat untuk rumah ini
  const prefix = `${house.id}::`;
  for (const key of Array.from(privateRoomLinksCache.keys())) {
    if (key.startsWith(prefix)) {
      privateRoomLinksCache.delete(key);
    }
  }

  // 2. Hapus dokumen induk rumah di koleksi `rumah_users`
  await deleteDoc(doc(db, HOUSES_COLLECTION, house.id));
  trackWrite(1);
  clearPublicHousesCache();

  return {
    deletedId: house.id,
    deletedSlug: house.slug,
    deletedPrivateRoomsCount,
  };
}

/**
 * Memperbarui konfigurasi salah satu portal benda langit (`bulan-portal` / `planet-portal`)
 * di field opsional `portalLangit` pada dokumen Firestore `rumah_users`.
 */
export async function updateHousePortalLangit(house, portalId, { label, target }) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  if (portalId !== 'bulan-portal' && portalId !== 'planet-portal') {
    throw new Error('ID portal langit tidak dikenal.');
  }

  const cleanLabel = String(label || '').trim();
  if (cleanLabel.length > LIMITS.maxHouseNameLength) {
    throw new Error(`Label portal maksimal ${LIMITS.maxHouseNameLength} karakter.`);
  }

  const targetCheck = validatePortalTarget(target);
  if (!targetCheck.ok) {
    throw new Error(targetCheck.error);
  }

  const nextPortalEntry = {
    label: cleanLabel,
    target: targetCheck.value,
  };

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    [`portalLangit.${portalId}`]: nextPortalEntry,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    portalLangit: {
      ...(house.portalLangit || {}),
      [portalId]: nextPortalEntry,
    },
  };
}

// ============================================================================
// PIN MEMORI PRIBADI LINTAS-RUMAH (`user_pins/{uid}` — 1 Dokumen / 1x Baca Sesi)
// ============================================================================

let userPinsCache = {
  uid: null,
  loaded: false,
  pins: [],
};

export function clearUserPinsCache() {
  userPinsCache = { uid: null, loaded: false, pins: [] };
}

export function getCachedUserPins(uid) {
  if (!uid || !userPinsCache.loaded || userPinsCache.uid !== uid) return [];
  return userPinsCache.pins;
}

function normalizePersonalPinItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, LIMITS.maxTitleLength);
  const houseSlug = sanitizeSlug(raw.houseSlug || '') || 'demo';
  const slotId = String(raw.slotId || '').trim().slice(0, 64);
  if (!title || !slotId) return null;

  const urlCheck = validateHttpsUrl(raw.url || '', { allowEmpty: true });
  const note = String(raw.note || '').trim().slice(0, LIMITS.maxPinNoteLength);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 64)
        : `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    houseSlug,
    slotId,
    title,
    url: urlCheck.ok ? urlCheck.value : '',
    note,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  };
}

/**
 * Validasi input Pin Memori Pribadi terhadap batas tier (`maxPersonalPins`) & panjang karakter.
 */
export function validatePersonalPinInput({
  title,
  url = '',
  note = '',
  currentTotalCount = 0,
  maxPersonalPins = LIMITS.maxPersonalPinsPerUser,
}) {
  if (currentTotalCount >= maxPersonalPins) {
    return {
      ok: false,
      error: `Kuota Pin Pribadi penuh (${currentTotalCount} / ${maxPersonalPins} pin). Hapus pin lama untuk menambah yang baru.`,
    };
  }

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) {
    return { ok: false, error: 'Judul pin pribadi wajib diisi.' };
  }
  if (cleanTitle.length > LIMITS.maxTitleLength) {
    return {
      ok: false,
      error: `Judul pin maksimal ${LIMITS.maxTitleLength} karakter.`,
    };
  }

  const urlCheck = validateHttpsUrl(url, { allowEmpty: true });
  if (!urlCheck.ok) {
    return { ok: false, error: `URL opsional: ${urlCheck.error}` };
  }

  const cleanNote = String(note || '').trim();
  if (cleanNote.length > LIMITS.maxPinNoteLength) {
    return {
      ok: false,
      error: `Catatan / clue singkat maksimal ${LIMITS.maxPinNoteLength} karakter.`,
    };
  }

  return {
    ok: true,
    value: {
      title: cleanTitle,
      url: urlCheck.value,
      note: cleanNote,
    },
  };
}

/**
 * Memuat seluruh Pin Memori Pribadi milik user dari 1 dokumen tunggal `user_pins/{uid}`
 * maksimal 1x per sesi lalu menyimpannya di cache memori lokal (0 read untuk panggilan berikutnya).
 */
export async function loadUserPinsOnce(user, { forceRefresh = false } = {}) {
  if (!user?.uid) {
    clearUserPinsCache();
    return [];
  }

  if (!forceRefresh && userPinsCache.loaded && userPinsCache.uid === user.uid) {
    return userPinsCache.pins;
  }

  if (!isFirebaseConfigured() || !db) {
    userPinsCache = { uid: user.uid, loaded: true, pins: [] };
    return [];
  }

  const tier = resolveUserTier(user);
  const ref = doc(db, USER_PINS_COLLECTION, user.uid);
  trackRead(1);
  const snap = await getDoc(ref);
  const rawList = snap.exists() && Array.isArray(snap.data()?.pins) ? snap.data().pins : [];
  const normalized = rawList
    .map(normalizePersonalPinItem)
    .filter(Boolean)
    .slice(0, tier.maxPersonalPins);

  userPinsCache = {
    uid: user.uid,
    loaded: true,
    pins: normalized,
  };
  return normalized;
}

/**
 * Menambahkan 1 Pin Memori Pribadi ke dokumen tunggal `user_pins/{uid}`
 * dengan penegakan kuota `maxPersonalPins` sesuai Tier user.
 */
export async function addUserPersonalPin(
  user,
  { houseSlug, slotId, title, url = '', note = '' }
) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!user?.uid) {
    throw new Error('Silakan login dengan Google untuk menyimpan Pin Pribadi.');
  }

  const cleanHouseSlug = sanitizeSlug(houseSlug || '') || 'demo';
  const cleanSlotId = String(slotId || '').trim().slice(0, 64);
  if (!cleanSlotId) {
    throw new Error('Slot penyimpanan pin tidak valid.');
  }

  const tier = resolveUserTier(user);
  const currentPins = await loadUserPinsOnce(user);
  const check = validatePersonalPinInput({
    title,
    url,
    note,
    currentTotalCount: currentPins.length,
    maxPersonalPins: tier.maxPersonalPins,
  });

  if (!check.ok) {
    throw new Error(check.error);
  }

  const newPin = {
    id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    houseSlug: cleanHouseSlug,
    slotId: cleanSlotId,
    title: check.value.title,
    url: check.value.url,
    note: check.value.note,
    createdAt: Date.now(),
  };

  const updatedPins = [...currentPins, newPin].slice(0, tier.maxPersonalPins);
  const ref = doc(db, USER_PINS_COLLECTION, user.uid);
  await setDoc(
    ref,
    {
      uid: user.uid,
      pins: updatedPins,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  trackWrite(1);

  userPinsCache = {
    uid: user.uid,
    loaded: true,
    pins: updatedPins,
  };
  return updatedPins;
}

/**
 * Menghapus 1 Pin Memori Pribadi dari dokumen tunggal `user_pins/{uid}`.
 */
export async function deleteUserPersonalPin(user, pinId) {
  assertFirestoreReady();
  assertWritesAllowed();
  if (!user?.uid) {
    throw new Error('Silakan login terlebih dahulu.');
  }

  const currentPins = await loadUserPinsOnce(user);
  const updatedPins = currentPins.filter((item) => item.id !== pinId);

  const ref = doc(db, USER_PINS_COLLECTION, user.uid);
  await setDoc(
    ref,
    {
      uid: user.uid,
      pins: updatedPins,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  trackWrite(1);

  userPinsCache = {
    uid: user.uid,
    loaded: true,
    pins: updatedPins,
  };
  return updatedPins;
}

// ============================================================================
// PROFIL USER & MANAJEMEN TIER LIVE (`user_profiles/{uid}` — Hemat Kuota)
// ============================================================================

let userProfileCache = {
  uid: null,
  loaded: false,
  profile: null,
};

let adminUsersCache = null;

export function clearUserProfileCache() {
  userProfileCache = { uid: null, loaded: false, profile: null };
  adminUsersCache = null;
  clearActiveUserProfile();
}

export function clearAdminUsersCache() {
  adminUsersCache = null;
}

export function getCachedUserProfile(uid) {
  if (!uid || !userProfileCache.loaded || userProfileCache.uid !== uid) return null;
  return userProfileCache.profile ? { ...userProfileCache.profile } : null;
}

function normalizeUserProfileDoc(docId, data = {}) {
  const rawTier = String(data?.tier || 'default').trim().toLowerCase();
  const safeTier = Object.prototype.hasOwnProperty.call(USER_TIERS, rawTier)
    ? rawTier
    : 'default';

  return {
    uid: String(data?.uid || docId || '').trim(),
    email: String(data?.email || '').trim().toLowerCase(),
    displayName: String(data?.displayName || '').trim() || 'Pengguna',
    tier: safeTier,
    customMaxHouses: normalizeCustomMaxHouses(data?.customMaxHouses),
    createdAt: data?.createdAt || null,
    updatedAt: data?.updatedAt || null,
  };
}

/**
 * Menyinkronkan dokumen `user_profiles/{uid}` maksimal 1x per sesi login (cache memori).
 * - Jika dokumen belum ada, otomatis dibuat dengan `tier: 'default'` dan `customMaxHouses: null`.
 * - Hasil langsung disinkronkan ke `setActiveUserProfile()` agar `resolveUserTier()` memakai limit live.
 */
export async function syncUserProfileOnce(user, { forceRefresh = false } = {}) {
  if (!user?.uid) {
    clearUserProfileCache();
    return null;
  }

  if (!forceRefresh && userProfileCache.loaded && userProfileCache.uid === user.uid) {
    return userProfileCache.profile;
  }

  const email = getUserPrimaryEmail(user).toLowerCase();
  const displayName = String(user.displayName || '').trim().slice(0, 80) || 'Pengguna';

  if (!isFirebaseConfigured() || !db) {
    const localProfile = normalizeUserProfileDoc(user.uid, {
      uid: user.uid,
      email,
      displayName,
      tier: 'default',
      customMaxHouses: null,
    });
    userProfileCache = { uid: user.uid, loaded: true, profile: localProfile };
    setActiveUserProfile(localProfile);
    return localProfile;
  }

  const ref = doc(db, USER_PROFILES_COLLECTION, user.uid);
  trackRead(1);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    const profile = normalizeUserProfileDoc(snap.id, snap.data());
    userProfileCache = { uid: user.uid, loaded: true, profile };
    setActiveUserProfile(profile);
    return profile;
  }

  // Jika Global Circuit Breaker / Runaway lokal aktif bagi non-admin, kembalikan fallback lokal tanpa Write
  if (!isActiveUserAdmin(user) && (isGlobalBreakerTripped() || isLocalRunawayWritesTripped())) {
    const fallbackProfile = normalizeUserProfileDoc(user.uid, {
      uid: user.uid,
      email,
      displayName,
      tier: 'default',
      customMaxHouses: null,
    });
    userProfileCache = { uid: user.uid, loaded: true, profile: fallbackProfile };
    setActiveUserProfile(fallbackProfile);
    return fallbackProfile;
  }

  const payload = {
    uid: user.uid,
    email,
    displayName,
    tier: 'default',
    customMaxHouses: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);
  trackWrite(1);

  const createdProfile = normalizeUserProfileDoc(user.uid, payload);
  userProfileCache = { uid: user.uid, loaded: true, profile: createdProfile };
  setActiveUserProfile(createdProfile);
  return createdProfile;
}

/**
 * Mengambil daftar profil user untuk Tab "Kelola User" di Panel Admin.
 * Dibatasi maksimal `LIMITS.maxAdminUsersPerQuery` (20) user per muat agar hemat Read Firestore.
 *
 * - Tanpa keyword: muat 20 user pertama (disimpan di cache sesi sampai Muat Ulang).
 * - Dengan keyword: prefix query Firestore pada `email` (maks 20) + filter lokal pada cache sesi
 *   untuk mendukung pencarian berdasarkan `displayName` maupun substring `email` (0 read ekstra).
 */
export async function fetchAdminUserProfiles({ search = '', forceRefresh = false } = {}) {
  assertFirestoreReady();

  const maxItems = LIMITS.maxAdminUsersPerQuery;
  const cleanQ = String(search || '').trim().toLowerCase();

  if (!cleanQ) {
    if (!forceRefresh && Array.isArray(adminUsersCache)) {
      return { users: adminUsersCache.map((u) => ({ ...u })), fromCache: true };
    }

    const q = query(collection(db, USER_PROFILES_COLLECTION), limit(maxItems));
    const snap = await getDocs(q);
    trackRead(Math.max(1, snap.docs.length));
    const users = snap.docs.map((d) => normalizeUserProfileDoc(d.id, d.data()));
    adminUsersCache = users;
    return { users: users.map((u) => ({ ...u })), fromCache: false };
  }

  const matchesByUid = new Map();

  // 1. Prefix query Firestore pada field `email` (maks 20 dokumen)
  try {
    const emailPrefixQ = query(
      collection(db, USER_PROFILES_COLLECTION),
      where('email', '>=', cleanQ),
      where('email', '<=', `${cleanQ}\uf8ff`),
      limit(maxItems)
    );
    const snap = await getDocs(emailPrefixQ);
    trackRead(Math.max(1, snap.docs.length));
    snap.docs.forEach((d) => {
      const normalized = normalizeUserProfileDoc(d.id, d.data());
      matchesByUid.set(normalized.uid, normalized);
    });
  } catch (err) {
    // Jika terjadi error permission-denied, lempar agar Admin tahu aturan Firestore belum dipasang
    if (err?.code === 'permission-denied') {
      throw err;
    }
  }

  // 2. Filter lokal pada cache batch awal untuk kecocokan nama (`displayName`) atau potongan email
  if (!Array.isArray(adminUsersCache)) {
    try {
      const baseQ = query(collection(db, USER_PROFILES_COLLECTION), limit(maxItems));
      const baseSnap = await getDocs(baseQ);
      trackRead(Math.max(1, baseSnap.docs.length));
      adminUsersCache = baseSnap.docs.map((d) => normalizeUserProfileDoc(d.id, d.data()));
    } catch {
      // Abaikan bila gagal; hasil prefix query tetap ditampilkan
    }
  }

  if (Array.isArray(adminUsersCache)) {
    for (const u of adminUsersCache) {
      if (matchesByUid.size >= maxItems) break;
      if (matchesByUid.has(u.uid)) continue;
      const haystack = `${u.displayName || ''} ${u.email || ''} ${u.uid || ''}`.toLowerCase();
      if (haystack.includes(cleanQ)) {
        matchesByUid.set(u.uid, { ...u });
      }
    }
  }

  return {
    users: Array.from(matchesByUid.values()).slice(0, maxItems),
    fromCache: false,
  };
}

/**
 * Memperbarui `tier` dan/atau `customMaxHouses` milik user tertentu di `user_profiles/{uid}`
 * (hanya diizinkan untuk Admin oleh Firestore Security Rules).
 */
export async function updateAdminUserProfileTier(targetUid, { tier, customMaxHouses = null }) {
  assertFirestoreReady();
  assertWritesAllowed();

  const cleanUid = String(targetUid || '').trim();
  if (!cleanUid) {
    throw new Error('UID pengguna target tidak valid.');
  }

  const normalizedTier = String(tier || '').trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(USER_TIERS, normalizedTier)) {
    throw new Error('Pilihan Tier tidak valid (harus default, supporter, patron, atau admin).');
  }

  let normalizedCustomLimit = null;
  if (customMaxHouses !== null && customMaxHouses !== undefined && String(customMaxHouses).trim() !== '') {
    const parsed = Number(String(customMaxHouses).trim());
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > LIMITS.maxCustomHousesLimit) {
      throw new Error(
        `Custom Limit Rumah harus berupa bilangan bulat antara 1 hingga ${LIMITS.maxCustomHousesLimit}, atau kosongkan untuk mengikuti preset Tier.`
      );
    }
    normalizedCustomLimit = parsed;
  }

  await updateDoc(doc(db, USER_PROFILES_COLLECTION, cleanUid), {
    tier: normalizedTier,
    customMaxHouses: normalizedCustomLimit,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);

  // Sinkronkan cache lokal Admin & profil aktif bila yang diubah adalah akun sendiri
  if (Array.isArray(adminUsersCache)) {
    adminUsersCache = adminUsersCache.map((u) =>
      u.uid === cleanUid
        ? { ...u, tier: normalizedTier, customMaxHouses: normalizedCustomLimit }
        : u
    );
  }

  if (userProfileCache.loaded && userProfileCache.uid === cleanUid && userProfileCache.profile) {
    const nextProfile = {
      ...userProfileCache.profile,
      tier: normalizedTier,
      customMaxHouses: normalizedCustomLimit,
    };
    userProfileCache = { uid: cleanUid, loaded: true, profile: nextProfile };
    setActiveUserProfile(nextProfile);
  }

  return {
    uid: cleanUid,
    tier: normalizedTier,
    customMaxHouses: normalizedCustomLimit,
  };
}

// ============================================================================
// KONFIGURASI GLOBAL FEATURED (`system_config/featured` — Maks. 1x Baca/Sesi)
// ============================================================================

function createDefaultFeaturedConfig() {
  return {
    demoHouseSlug: '',
    helpUrl: '',
    winner: null,
    updatedAt: null,
  };
}

let featuredConfigCache = {
  loaded: false,
  data: createDefaultFeaturedConfig(),
};

export function clearFeaturedConfigCache() {
  featuredConfigCache = {
    loaded: false,
    data: createDefaultFeaturedConfig(),
  };
}

export function getCachedFeaturedConfig() {
  return {
    ...featuredConfigCache.data,
    winner: featuredConfigCache.data.winner ? { ...featuredConfigCache.data.winner } : null,
  };
}

function normalizeFeaturedWinner(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const houseSlug = sanitizeSlug(raw.houseSlug || '');
  if (!houseSlug || houseSlug.length < 3) return null;

  const expiresAt = Number(raw.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) return null;

  const parsedCycleId = Number.parseInt(raw.cycleId, 10);
  if (!Number.isInteger(parsedCycleId) || parsedCycleId <= 0) return null;

  const houseName =
    String(raw.houseName || '').trim().slice(0, LIMITS.maxHouseNameLength) || houseSlug;
  const winnerUid = String(raw.winnerUid || '').trim().slice(0, 128) || 'unknown';
  const winnerName = String(raw.winnerName || '').trim().slice(0, 80) || 'Pemenang';

  return {
    cycleId: parsedCycleId,
    houseSlug,
    houseName,
    winnerUid,
    winnerName,
    expiresAt: Math.trunc(expiresAt),
  };
}

function normalizeFeaturedConfigDoc(raw = {}) {
  const slug = sanitizeSlug(raw?.demoHouseSlug || '');
  const helpCheck = validateHttpsUrl(raw?.helpUrl || '', { allowEmpty: true });
  return {
    demoHouseSlug: slug.length >= 3 ? slug : '',
    helpUrl: helpCheck.ok ? helpCheck.value : '',
    winner: normalizeFeaturedWinner(raw?.winner),
    updatedAt: raw?.updatedAt || null,
  };
}

/**
 * Mengecek apakah data pemenang siklus pada `system_config/featured` masih aktif
 * berdasarkan waktu klien (`Date.now() < expiresAt`) tanpa perlu operasi hapus ke DB.
 */
export function isActiveFeaturedWinner(featuredConfig) {
  const winner = featuredConfig?.winner;
  if (!winner || !winner.houseSlug) return false;
  return typeof winner.expiresAt === 'number' && Date.now() < winner.expiresAt;
}

/**
 * Memuat 1 dokumen tunggal `system_config/featured` maksimal 1x per sesi lalu menyimpannya di cache memori.
 * Aman untuk pengunjung anonim (fallback halus ke config kosong bila dokumen belum ada / offline).
 */
export async function loadFeaturedConfigOnce({ forceRefresh = false } = {}) {
  if (!forceRefresh && featuredConfigCache.loaded) {
    return getCachedFeaturedConfig();
  }

  if (!isFirebaseConfigured() || !db) {
    featuredConfigCache = { loaded: true, data: createDefaultFeaturedConfig() };
    return getCachedFeaturedConfig();
  }

  try {
    const ref = doc(db, SYSTEM_CONFIG_COLLECTION, FEATURED_CONFIG_DOC_ID);
    trackRead(1);
    const snap = await getDoc(ref);
    const normalized = snap.exists()
      ? normalizeFeaturedConfigDoc(snap.data())
      : createDefaultFeaturedConfig();
    featuredConfigCache = { loaded: true, data: normalized };
    return getCachedFeaturedConfig();
  } catch {
    featuredConfigCache = { loaded: true, data: createDefaultFeaturedConfig() };
    return getCachedFeaturedConfig();
  }
}

/**
 * Memperbarui dokumen tunggal `system_config/featured` (Khusus Admin terverifikasi).
 * Mempertahankan field `winner` yang ada kecuali `resetWinner: true` atau `winner` diberikan eksplisit.
 */
export async function updateFeaturedConfig(
  user,
  { demoHouseSlug = '', helpUrl = '', winner = undefined, resetWinner = false } = {}
) {
  assertFirestoreReady();
  assertWritesAllowed();

  const email = getUserPrimaryEmail(user);
  if (!user?.uid || !isAdminEmail(email)) {
    throw new Error('Akses ditolak: hanya Admin terdaftar yang dapat mengubah pengaturan Demo.');
  }

  const rawSlugText = String(demoHouseSlug || '').trim();
  let cleanSlug = '';
  if (rawSlugText) {
    cleanSlug = parseHorizonSlugInput(rawSlugText);
    if (cleanSlug.length < 3) {
      throw new Error('Slug Rumah Demo minimal 3 karakter (atau kosongkan untuk Demo Bawaan).');
    }
    const targetHouse = await fetchHouseBySlug(cleanSlug);
    if (!targetHouse) {
      throw new Error(`Rumah dengan slug "${cleanSlug}" tidak ditemukan di Firestore.`);
    }
    if (targetHouse.isPublic === false) {
      throw new Error(`Rumah "${cleanSlug}" tidak berstatus publik sehingga tidak dapat dijadikan Rumah Demo.`);
    }
  }

  const helpCheck = validateHttpsUrl(helpUrl, { allowEmpty: true });
  if (!helpCheck.ok) {
    throw new Error(`URL Panduan / CCL E-Book: ${helpCheck.error}`);
  }

  const current = featuredConfigCache.loaded
    ? featuredConfigCache.data
    : await loadFeaturedConfigOnce();

  const nextWinner = resetWinner
    ? null
    : winner !== undefined
      ? normalizeFeaturedWinner(winner)
      : current.winner;

  const payload = {
    demoHouseSlug: cleanSlug,
    helpUrl: helpCheck.value,
    winner: nextWinner,
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, FEATURED_CONFIG_DOC_ID);
  await setDoc(ref, payload);
  trackWrite(1);

  const normalized = {
    demoHouseSlug: cleanSlug,
    helpUrl: helpCheck.value,
    winner: nextWinner,
    updatedAt: Date.now(),
  };
  featuredConfigCache = { loaded: true, data: normalized };
  return getCachedFeaturedConfig();
}

/**
 * Tombol darurat Admin untuk mengosongkan spotlight pemenang siklus (`winner: null`)
 * tanpa mengubah `demoHouseSlug` maupun `helpUrl`.
 */
export async function resetFeaturedWinner(user) {
  const current = featuredConfigCache.loaded
    ? featuredConfigCache.data
    : await loadFeaturedConfigOnce();

  return updateFeaturedConfig(user, {
    demoHouseSlug: current.demoHouseSlug,
    helpUrl: current.helpUrl,
    resetWinner: true,
  });
}

/**
 * Mengklaim status Juara Siklus 27 Jam (tepat 1x Write ke `system_config/featured`)
 * tanpa mengubah `demoHouseSlug` maupun `helpUrl`.
 * Validasi penuh juga ditegakkan di sisi server oleh Firestore Security Rules.
 */
export async function claimCycleWinner(user, { cycleId, cycleEndMs, house }) {
  assertFirestoreReady();
  assertWritesAllowed();

  if (!user?.uid) {
    throw new Error('Silakan login dengan Google terlebih dahulu untuk mengklaim Juara Siklus.');
  }

  const houseSlug = sanitizeSlug(house?.slug || '');
  if (!houseSlug || houseSlug.length < 3) {
    throw new Error('Pilih rumah publik milik Anda yang valid untuk ditampilkan sebagai Juara Siklus.');
  }
  if (house.isPublic === false) {
    throw new Error('Rumah yang dipilih tidak berstatus publik.');
  }
  if (house.ownerId && house.ownerId !== user.uid) {
    throw new Error('Anda hanya dapat menautkan rumah publik milik akun Anda sendiri.');
  }

  const cleanCycleId = Number.parseInt(cycleId, 10);
  const cleanExpiresAt = Math.trunc(Number(cycleEndMs));
  if (!Number.isInteger(cleanCycleId) || cleanCycleId <= 0 || !Number.isFinite(cleanExpiresAt) || cleanExpiresAt <= 0) {
    throw new Error('Data siklus perburuan tidak valid.');
  }

  const winnerPayload = {
    cycleId: cleanCycleId,
    houseSlug,
    houseName: String(house.nama || house.name || houseSlug)
      .trim()
      .slice(0, LIMITS.maxHouseNameLength),
    winnerUid: user.uid,
    winnerName: String(user.displayName || 'Penjelajah').trim().slice(0, 80) || 'Penjelajah',
    expiresAt: cleanExpiresAt,
  };

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, FEATURED_CONFIG_DOC_ID);
  try {
    await updateDoc(ref, {
      winner: winnerPayload,
      updatedAt: serverTimestamp(),
    });
    trackWrite(1);
  } catch (err) {
    // Jika dokumen `system_config/featured` belum dibuat dan yang klaim adalah Admin, buat sekali
    const isAdmin = isAdminEmail(getUserPrimaryEmail(user));
    if (err?.code === 'not-found' && isAdmin) {
      await setDoc(ref, {
        demoHouseSlug: '',
        helpUrl: '',
        winner: winnerPayload,
        updatedAt: serverTimestamp(),
      });
      trackWrite(1);
    } else if (err?.code === 'not-found') {
      throw new Error(
        'Dokumen konfigurasi system_config/featured belum diinisialisasi oleh Admin. Silakan hubungi Admin.'
      );
    } else if (err?.code === 'permission-denied') {
      throw new Error(
        'Klaim ditolak oleh aturan keamanan server (mungkin siklus ini sudah diklaim lebih dulu, sedang cooldown 1 siklus, atau jam perangkat tidak sinkron).'
      );
    } else {
      throw err;
    }
  }

  const prev = featuredConfigCache.loaded
    ? featuredConfigCache.data
    : createDefaultFeaturedConfig();
  featuredConfigCache = {
    loaded: true,
    data: {
      ...prev,
      winner: winnerPayload,
      updatedAt: Date.now(),
    },
  };
  return getCachedFeaturedConfig();
}

// ============================================================================
// GLOBAL CIRCUIT BREAKER 80% (`system_config/limits` — Maks. 1x Baca/Sesi)
// ============================================================================

let systemLimitsCache = {
  loaded: false,
  data: { ...DEFAULT_SYSTEM_LIMITS },
};

export function clearSystemLimitsCache() {
  systemLimitsCache = { loaded: false, data: { ...DEFAULT_SYSTEM_LIMITS } };
  setGlobalLimitsConfig(DEFAULT_SYSTEM_LIMITS);
}

/**
 * Memuat 1 dokumen tunggal `system_config/limits` maksimal 1x per sesi lalu menyimpannya
 * di cache memori dan menyinkronkannya ke `limits.js`.
 */
export async function loadSystemLimitsOnce({ forceRefresh = false } = {}) {
  if (!forceRefresh && systemLimitsCache.loaded) {
    return getGlobalLimitsConfig();
  }

  if (!isFirebaseConfigured() || !db) {
    systemLimitsCache = { loaded: true, data: { ...DEFAULT_SYSTEM_LIMITS } };
    return setGlobalLimitsConfig(DEFAULT_SYSTEM_LIMITS);
  }

  try {
    const ref = doc(db, SYSTEM_CONFIG_COLLECTION, LIMITS_CONFIG_DOC_ID);
    trackRead(1);
    const snap = await getDoc(ref);
    const normalized = snap.exists()
      ? normalizeSystemLimitsConfig(snap.data())
      : { ...DEFAULT_SYSTEM_LIMITS };
    systemLimitsCache = { loaded: true, data: normalized };
    return setGlobalLimitsConfig(normalized);
  } catch {
    systemLimitsCache = { loaded: true, data: { ...DEFAULT_SYSTEM_LIMITS } };
    return setGlobalLimitsConfig(DEFAULT_SYSTEM_LIMITS);
  }
}

/**
 * Memperbarui dokumen global `system_config/limits` di Firestore (Khusus Admin terdaftar).
 * Admin selalu bebas mengubah kapasitas budget, angka terpantau, atau sakelar darurat.
 */
export async function updateSystemLimitsConfig(user, rawPayload = {}) {
  assertFirestoreReady();

  const email = getUserPrimaryEmail(user);
  if (!user?.uid || !isAdminEmail(email)) {
    throw new Error('Akses ditolak: hanya Admin terdaftar yang dapat mengubah parameter Circuit Breaker.');
  }

  const dailyReadBudget = Number.parseInt(rawPayload.dailyReadBudget, 10);
  const dailyWriteBudget = Number.parseInt(rawPayload.dailyWriteBudget, 10);
  const tripThresholdPercent = Number.parseInt(rawPayload.tripThresholdPercent, 10);
  const observedReadsToday = Number.parseInt(rawPayload.observedReadsToday ?? 0, 10);
  const observedWritesToday = Number.parseInt(rawPayload.observedWritesToday ?? 0, 10);
  const observedDayId = Number.isInteger(Number(rawPayload.observedDayId))
    ? Math.trunc(Number(rawPayload.observedDayId))
    : getCurrentUtcDayId();
  const manualEmergencyReadOnly = Boolean(rawPayload.manualEmergencyReadOnly);

  if (!Number.isInteger(dailyReadBudget) || dailyReadBudget < 100 || dailyReadBudget > 50000000) {
    throw new Error('Kapasitas Baca Harian harus berupa bilangan bulat antara 100 hingga 50.000.000.');
  }
  if (!Number.isInteger(dailyWriteBudget) || dailyWriteBudget < 100 || dailyWriteBudget > 20000000) {
    throw new Error('Kapasitas Tulis Harian harus berupa bilangan bulat antara 100 hingga 20.000.000.');
  }
  if (!Number.isInteger(tripThresholdPercent) || tripThresholdPercent < 50 || tripThresholdPercent > 100) {
    throw new Error('Ambang Batas Trip (%) harus antara 50 hingga 100.');
  }
  if (!Number.isInteger(observedReadsToday) || observedReadsToday < 0 || observedReadsToday > 50000000) {
    throw new Error('Pemakaian Baca Terpantau Hari Ini tidak valid (0..50.000.000).');
  }
  if (!Number.isInteger(observedWritesToday) || observedWritesToday < 0 || observedWritesToday > 20000000) {
    throw new Error('Pemakaian Tulis Terpantau Hari Ini tidak valid (0..20.000.000).');
  }

  const payload = {
    dailyReadBudget,
    dailyWriteBudget,
    tripThresholdPercent,
    observedReadsToday,
    observedWritesToday,
    observedDayId,
    manualEmergencyReadOnly,
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, LIMITS_CONFIG_DOC_ID);
  await setDoc(ref, payload);
  trackWrite(1);

  const normalized = normalizeSystemLimitsConfig({
    ...payload,
    updatedAt: Date.now(),
  });
  systemLimitsCache = { loaded: true, data: normalized };
  return setGlobalLimitsConfig(normalized);
}

// ============================================================================
// JEJAK PUBLIK FIFO (`public_footprints/{boardId}` — Lazy Load & Anti-Spam)
// ============================================================================

const FOOTPRINT_BOARD_REGEX = /^(spot-[a-z0-9-]+|house-[a-z0-9-]+|facility-[a-z0-9-]+)$/;
const FOOTPRINT_DAILY_STORAGE_KEY = 'rumah_memori_footprint_daily_v1';

const publicFootprintsCache = new Map(); // boardId -> entries[]

export function clearPublicFootprintsCache() {
  publicFootprintsCache.clear();
}

export function isValidFootprintBoardId(boardId) {
  const clean = String(boardId || '').trim().toLowerCase();
  return clean.length >= 6 && clean.length <= 64 && FOOTPRINT_BOARD_REGEX.test(clean);
}

export function buildFootprintBoardId({ spotId = '', houseSlug = '', facilityKey = '' } = {}) {
  const cleanFacility = sanitizeSlug(facilityKey);
  if (cleanFacility) {
    const id = `facility-${cleanFacility}`;
    return isValidFootprintBoardId(id) ? id : '';
  }
  const cleanSpot = sanitizeSlug(spotId);
  if (cleanSpot && cleanSpot.startsWith('spot-')) {
    return isValidFootprintBoardId(cleanSpot) ? cleanSpot : '';
  }
  const cleanHouse = sanitizeSlug(houseSlug);
  if (cleanHouse) {
    const id = `house-${cleanHouse}`;
    return isValidFootprintBoardId(id) ? id : '';
  }
  return '';
}

export function getCachedPublicFootprints(boardId) {
  if (!boardId || !publicFootprintsCache.has(boardId)) return null;
  return publicFootprintsCache.get(boardId).map((item) => ({ ...item }));
}

function readDailyFootprintStore() {
  const dayId = getCurrentUtcDayId();
  if (typeof window === 'undefined' || !window.localStorage) {
    return { dayId, counts: {} };
  }
  try {
    const raw = window.localStorage.getItem(FOOTPRINT_DAILY_STORAGE_KEY);
    if (!raw) return { dayId, counts: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || Number(parsed.dayId) !== dayId || typeof parsed.counts !== 'object') {
      return { dayId, counts: {} };
    }
    return { dayId, counts: parsed.counts || {} };
  } catch {
    return { dayId, counts: {} };
  }
}

export function getDailyFootprintSendCount(uid) {
  if (!uid) return 0;
  const store = readDailyFootprintStore();
  return Math.max(0, Number.parseInt(store.counts?.[uid], 10) || 0);
}

function incrementDailyFootprintSendCount(uid) {
  if (!uid || typeof window === 'undefined' || !window.localStorage) return;
  try {
    const store = readDailyFootprintStore();
    store.counts[uid] = (Number.parseInt(store.counts[uid], 10) || 0) + 1;
    window.localStorage.setItem(FOOTPRINT_DAILY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Abaikan jika localStorage dibatasi
  }
}

function normalizeFootprintEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = String(raw.id || '').trim().slice(0, 64);
  const uid = String(raw.uid || '').trim().slice(0, 128);
  const authorName = String(raw.authorName || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.maxFootprintAuthorLength);
  const message = String(raw.message || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.maxFootprintMessageLength);
  const createdAt = Number(raw.createdAt);
  if (!id || !uid || !authorName || !message || !Number.isFinite(createdAt) || createdAt <= 0) {
    return null;
  }
  return {
    id,
    uid,
    authorName,
    message,
    createdAt: Math.trunc(createdAt),
  };
}

/**
 * Memuat 1 dokumen `public_footprints/{boardId}` secara LAZY (hanya dipanggil saat tab
 * Jejak Publik dibuka) lalu menyimpannya di cache memori sesi (0 Read pada buka ulang).
 */
export async function loadPublicFootprintsOnce(boardId, { forceRefresh = false } = {}) {
  const cleanBoardId = String(boardId || '').trim().toLowerCase();
  if (!isValidFootprintBoardId(cleanBoardId)) {
    return { entries: [], fromCache: true, breakerActive: false };
  }

  if (!forceRefresh && publicFootprintsCache.has(cleanBoardId)) {
    return {
      entries: getCachedPublicFootprints(cleanBoardId),
      fromCache: true,
      breakerActive: false,
    };
  }

  if (!isActiveUserAdmin() && (isGlobalBreakerTripped() || isLocalRunawayReadsTripped())) {
    return {
      entries: getCachedPublicFootprints(cleanBoardId) || [],
      fromCache: true,
      breakerActive: true,
    };
  }

  if (!isFirebaseConfigured() || !db) {
    publicFootprintsCache.set(cleanBoardId, []);
    return { entries: [], fromCache: true, breakerActive: false };
  }

  const ref = doc(db, PUBLIC_FOOTPRINTS_COLLECTION, cleanBoardId);
  trackRead(1);
  const snap = await getDoc(ref);
  const rawList = snap.exists() && Array.isArray(snap.data()?.entries) ? snap.data().entries : [];
  const entries = rawList
    .map(normalizeFootprintEntry)
    .filter(Boolean)
    .slice(-LIMITS.maxFootprintsPerBoard);

  publicFootprintsCache.set(cleanBoardId, entries);
  return {
    entries: entries.map((item) => ({ ...item })),
    fromCache: false,
    breakerActive: false,
  };
}

/**
 * Mengirim 1 catatan Jejak Publik FIFO (maks. 15 catatan; jika penuh geser 1 terlama).
 * Menerapkan batas 2x/hari untuk non-admin & mencegah 2 pesan beruntun oleh UID sama di papan sama.
 */
export async function addPublicFootprint(user, boardId, rawMessage) {
  assertFirestoreReady();
  assertWritesAllowed(user);

  if (!user?.uid) {
    throw new Error('Silakan login dengan Google terlebih dahulu untuk meninggalkan Jejak Publik.');
  }

  const cleanBoardId = String(boardId || '').trim().toLowerCase();
  if (!isValidFootprintBoardId(cleanBoardId)) {
    throw new Error('ID papan Jejak Publik tidak valid.');
  }

  const isAdmin = isActiveUserAdmin(user);
  if (!isAdmin && getDailyFootprintSendCount(user.uid) >= LIMITS.maxFootprintSendsPerDay) {
    throw new Error(
      `Batas kirim Jejak Publik harian Anda (${LIMITS.maxFootprintSendsPerDay}x/hari) telah tercapai. Silakan tinggalkan jejak lagi besok.`
    );
  }

  const cleanMessage = String(rawMessage || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanMessage) {
    throw new Error('Pesan Jejak Publik tidak boleh kosong.');
  }
  if (cleanMessage.length > LIMITS.maxFootprintMessageLength) {
    throw new Error(`Pesan Jejak Publik maksimal ${LIMITS.maxFootprintMessageLength} karakter.`);
  }

  const cleanAuthor =
    String(user.displayName || 'Penjelajah')
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, LIMITS.maxFootprintAuthorLength) || 'Penjelajah';

  // Ambil daftar terbaru di papan ini (dari cache atau 1x baca bila belum pernah dibuka)
  const { entries: currentEntries } = await loadPublicFootprintsOnce(cleanBoardId, {
    forceRefresh: false,
  });

  if (
    !isAdmin &&
    currentEntries.length > 0 &&
    currentEntries[currentEntries.length - 1].uid === user.uid
  ) {
    throw new Error(
      'Anda baru saja meninggalkan jejak terakhir di papan ini. Tunggu pengunjung lain terlebih dahulu sebelum mengirim lagi.'
    );
  }

  const newEntry = {
    id: `fp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    uid: user.uid,
    authorName: cleanAuthor,
    message: cleanMessage,
    createdAt: Date.now(),
  };

  // FIFO maks 15 catatan: jika sudah 15, buang elemen terlama (index 0)
  const kept =
    currentEntries.length >= LIMITS.maxFootprintsPerBoard
      ? currentEntries.slice(-(LIMITS.maxFootprintsPerBoard - 1))
      : currentEntries;
  const nextEntries = [...kept, newEntry];

  const ref = doc(db, PUBLIC_FOOTPRINTS_COLLECTION, cleanBoardId);
  try {
    await setDoc(ref, {
      boardId: cleanBoardId,
      entries: nextEntries,
      updatedAt: serverTimestamp(),
    });
    trackWrite(1);
  } catch (err) {
    if (err?.code === 'permission-denied') {
      throw new Error(
        'Pengiriman ditolak oleh aturan keamanan server (pastikan tidak mengirim 2x beruntun di papan yang sama dan Mode Hemat Kuota tidak aktif).'
      );
    }
    throw err;
  }

  if (!isAdmin) {
    incrementDailyFootprintSendCount(user.uid);
  }
  publicFootprintsCache.set(cleanBoardId, nextEntries);
  return nextEntries.map((item) => ({ ...item }));
}

/**
 * Menghapus 1 catatan Jejak Publik (moderasi Admin atau penghapusan catatan milik sendiri).
 */
export async function deletePublicFootprintEntry(user, boardId, entryId) {
  assertFirestoreReady();
  assertWritesAllowed(user);

  if (!user?.uid) {
    throw new Error('Silakan login terlebih dahulu.');
  }

  const cleanBoardId = String(boardId || '').trim().toLowerCase();
  if (!isValidFootprintBoardId(cleanBoardId)) {
    throw new Error('ID papan Jejak Publik tidak valid.');
  }

  const { entries: currentEntries } = await loadPublicFootprintsOnce(cleanBoardId, {
    forceRefresh: false,
  });
  const target = currentEntries.find((item) => item.id === entryId);
  if (!target) {
    return currentEntries;
  }

  const isAdmin = isActiveUserAdmin(user);
  if (!isAdmin && target.uid !== user.uid) {
    throw new Error('Anda hanya dapat menghapus Jejak Publik milik Anda sendiri.');
  }

  const nextEntries = currentEntries.filter((item) => item.id !== entryId);
  const ref = doc(db, PUBLIC_FOOTPRINTS_COLLECTION, cleanBoardId);
  await setDoc(ref, {
    boardId: cleanBoardId,
    entries: nextEntries,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);

  publicFootprintsCache.set(cleanBoardId, nextEntries);
  return nextEntries.map((item) => ({ ...item }));
}

// ============================================================================
// KATALOG & DOMAIN EMBED CCL DINAMIS (`system_config/ccl_catalog` — 1x Baca/Sesi)
// ============================================================================

export const DEFAULT_CCL_ALLOWED_ORIGINS = Object.freeze([
  'https://ccl-gaming-v2.vercel.app',
]);

export const CCL_CATALOG_CATEGORIES = Object.freeze([
  'E-Book',
  'Latihan',
  'Playlist',
  'Video',
  'Lantern',
  'Karang',
  'Game',
  'Konsep Baru',
]);

export const MAX_CCL_ALLOWED_ORIGINS = 10;
export const MAX_CCL_CATALOG_ITEMS = 120;
export const MAX_CCL_ITEM_TITLE_LENGTH = 100;
export const MAX_CCL_ITEM_NOTE_LENGTH = 120;

const CCL_CATEGORY_SET = new Set(CCL_CATALOG_CATEGORIES);

function createDefaultCclCatalogConfig() {
  return {
    allowedEmbedOrigins: [...DEFAULT_CCL_ALLOWED_ORIGINS],
    items: [],
    updatedAt: null,
  };
}

let cclCatalogCache = {
  loaded: false,
  existsInDb: false,
  data: createDefaultCclCatalogConfig(),
};

export function clearCclCatalogCache() {
  cclCatalogCache = {
    loaded: false,
    existsInDb: false,
    data: createDefaultCclCatalogConfig(),
  };
}

/**
 * Menormalkan string URL/origin menjadi origin HTTPS bersih (mis. `https://ccl-gaming-v2.vercel.app`).
 * Menolak skema non-HTTPS dan alamat lokal.
 */
export function normalizeCclOrigin(rawOrigin) {
  const check = validateHttpsUrl(rawOrigin, { allowEmpty: false, maxLength: 200 });
  if (!check.ok) {
    return { ok: false, error: check.error };
  }
  try {
    const parsed = new URL(check.value);
    if (parsed.protocol !== 'https:' || !parsed.origin) {
      return { ok: false, error: 'Origin domain wajib berformat https://domain-anda.com.' };
    }
    return { ok: true, value: parsed.origin };
  } catch {
    return { ok: false, error: 'Format origin domain tidak valid.' };
  }
}

function normalizeCclCatalogItem(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;

  const rawId = String(raw.id || '').trim().slice(0, 64);
  const id = rawId || `ccl-${Date.now()}-${fallbackIdx}`;
  const title = String(raw.title || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CCL_ITEM_TITLE_LENGTH);
  const urlCheck = validateHttpsUrl(raw.url, { allowEmpty: false, maxLength: LIMITS.maxUrlLength });
  if (!title || !urlCheck.ok) return null;

  const rawCategory = String(raw.category || '').trim();
  const category = CCL_CATEGORY_SET.has(rawCategory) ? rawCategory : 'Konsep Baru';
  const note = String(raw.note || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CCL_ITEM_NOTE_LENGTH);

  return {
    id,
    title,
    url: urlCheck.value,
    category,
    note,
  };
}

function normalizeCclCatalogDoc(raw = {}) {
  const rawOrigins = Array.isArray(raw?.allowedEmbedOrigins) ? raw.allowedEmbedOrigins : null;
  let origins;
  if (rawOrigins === null) {
    origins = [...DEFAULT_CCL_ALLOWED_ORIGINS];
  } else {
    const seen = new Set();
    origins = [];
    for (const entry of rawOrigins) {
      const check = normalizeCclOrigin(entry);
      if (check.ok && !seen.has(check.value)) {
        seen.add(check.value);
        origins.push(check.value);
        if (origins.length >= MAX_CCL_ALLOWED_ORIGINS) break;
      }
    }
  }

  const rawItems = Array.isArray(raw?.items) ? raw.items : [];
  const items = [];
  const seenIds = new Set();
  for (let i = 0; i < rawItems.length && items.length < MAX_CCL_CATALOG_ITEMS; i += 1) {
    const item = normalizeCclCatalogItem(rawItems[i], i);
    if (!item) continue;
    let uniqueId = item.id;
    if (seenIds.has(uniqueId)) {
      uniqueId = `${item.id.slice(0, 56)}-${i}`;
    }
    seenIds.add(uniqueId);
    items.push({ ...item, id: uniqueId });
  }

  return {
    allowedEmbedOrigins: origins,
    items,
    updatedAt: raw?.updatedAt || null,
  };
}

/**
 * Mengembalikan salinan cache memori `system_config/ccl_catalog` (0 Read Firestore).
 */
export function getCachedCclCatalog() {
  return {
    allowedEmbedOrigins: [...cclCatalogCache.data.allowedEmbedOrigins],
    items: cclCatalogCache.data.items.map((item) => ({ ...item })),
    updatedAt: cclCatalogCache.data.updatedAt || null,
    loaded: cclCatalogCache.loaded,
    existsInDb: cclCatalogCache.existsInDb,
  };
}

/**
 * Paket contoh awal ringkas (termasuk E-Book Visi Neural Map & perwakilan tiap kategori CCL)
 * khusus untuk tombol "📥 Muat Paket Awal" di Panel Admin ketika katalog masih kosong.
 * Tidak pernah mengunci atau menimpa data yang sudah diedit/dihapus Admin.
 */
export function getDefaultCclStarterItems() {
  return [
    {
      id: 'ccl-starter-ebook-visi-neural-map',
      title: 'E-Book Visi Neural Map (Panduan Ekosistem)',
      url: DEFAULT_PLATFORM_HELP_URL,
      category: 'E-Book',
      note: 'Panduan interaktif Visi Neural Map & pengenalan ekosistem CCL.',
    },
    {
      id: 'ccl-starter-latihan-fokus',
      title: 'CCL Latihan — Modul Latihan Harian',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan',
      category: 'Latihan',
      note: 'Latihan terstruktur untuk penguatan fokus & konsistensi belajar.',
    },
    {
      id: 'ccl-starter-playlist-utama',
      title: 'CCL Playlist — Kurasi Audio & Materi',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist',
      category: 'Playlist',
      note: 'Daftar putar materi dan sesi belajar lintas topik.',
    },
    {
      id: 'ccl-starter-video-hub',
      title: 'CCL Video — Galeri Pembelajaran Visual',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video',
      category: 'Video',
      note: 'Kumpulan video panduan singkat dan presentasi konsep.',
    },
    {
      id: 'ccl-starter-lantern',
      title: 'CCL Lantern — Lentera Refleksi & Fokus',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern',
      category: 'Lantern',
      note: 'Aktivitas reflektif ringan bertema cahaya & kesadaran.',
    },
    {
      id: 'ccl-starter-karang',
      title: 'CCL Karang — Ekosistem Terumbu & Ketahanan',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang',
      category: 'Karang',
      note: 'Eksplorasi interaktif bertema ekosistem laut & konservasi.',
    },
    {
      id: 'ccl-starter-game-arcade',
      title: 'CCL Gaming Hub — Kumpulan Mini-Game Edukasi',
      url: 'https://ccl-gaming-v2.vercel.app/',
      category: 'Game',
      note: 'Beranda portal mini-game interaktif CCL Gaming v2.',
    },
    {
      id: 'ccl-starter-konsep-baru',
      title: 'CCL Konsep Baru — Eksperimen & Rilis Terbaru',
      url: 'https://ccl-gaming-v2.vercel.app/games',
      category: 'Konsep Baru',
      note: 'Slot terbuka untuk modul eksperimen atau rilis CCL terbaru.',
    },
  ];
}

/**
 * Memuat 1 dokumen tunggal `system_config/ccl_catalog` maksimal 1x per sesi
 * lalu menyimpannya di cache memori (0 Write untuk non-admin, aman bila dokumen belum ada).
 */
export async function loadCclCatalogOnce({ forceRefresh = false } = {}) {
  if (!forceRefresh && cclCatalogCache.loaded) {
    return getCachedCclCatalog();
  }

  if (!isFirebaseConfigured() || !db) {
    cclCatalogCache = {
      loaded: true,
      existsInDb: false,
      data: createDefaultCclCatalogConfig(),
    };
    return getCachedCclCatalog();
  }

  try {
    const ref = doc(db, SYSTEM_CONFIG_COLLECTION, CCL_CATALOG_DOC_ID);
    trackRead(1);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const normalized = normalizeCclCatalogDoc(snap.data());
      cclCatalogCache = { loaded: true, existsInDb: true, data: normalized };
    } else {
      cclCatalogCache = {
        loaded: true,
        existsInDb: false,
        data: createDefaultCclCatalogConfig(),
      };
    }
    return getCachedCclCatalog();
  } catch {
    cclCatalogCache = {
      loaded: true,
      existsInDb: false,
      data: createDefaultCclCatalogConfig(),
    };
    return getCachedCclCatalog();
  }
}

/**
 * Memperbarui dokumen global `system_config/ccl_catalog` (Khusus Admin terdaftar).
 * Admin tetap bebas menulis walau Global Circuit Breaker sedang aktif.
 *
 * Mendukung pemanggilan:
 * - `updateCclCatalogConfig({ allowedEmbedOrigins, items })` (memakai user aktif)
 * - `updateCclCatalogConfig(user, { allowedEmbedOrigins, items })`
 */
export async function updateCclCatalogConfig(userOrPayload = {}, maybePayload = undefined) {
  assertFirestoreReady();

  const hasExplicitUser =
    maybePayload !== undefined &&
    userOrPayload &&
    typeof userOrPayload === 'object' &&
    'uid' in userOrPayload;
  const user = hasExplicitUser
    ? userOrPayload
    : userOrPayload?.user || getActiveAuthUser();
  const rawPayload = hasExplicitUser ? maybePayload || {} : userOrPayload || {};

  const email = getUserPrimaryEmail(user);
  if (!user?.uid || !isAdminEmail(email)) {
    throw new Error(
      'Akses ditolak: hanya Admin terdaftar yang dapat mengubah Katalog & Domain Embed CCL.'
    );
  }

  const rawOrigins = Array.isArray(rawPayload.allowedEmbedOrigins)
    ? rawPayload.allowedEmbedOrigins
    : cclCatalogCache.data.allowedEmbedOrigins;

  if (rawOrigins.length > MAX_CCL_ALLOWED_ORIGINS) {
    throw new Error(`Maksimal ${MAX_CCL_ALLOWED_ORIGINS} origin domain embed yang diizinkan.`);
  }

  const normalizedOrigins = [];
  const seenOrigins = new Set();
  for (const entry of rawOrigins) {
    const check = normalizeCclOrigin(entry);
    if (!check.ok) {
      throw new Error(`Domain Embed tidak valid ("${entry}"): ${check.error}`);
    }
    if (!seenOrigins.has(check.value)) {
      seenOrigins.add(check.value);
      normalizedOrigins.push(check.value);
    }
  }

  const rawItems = Array.isArray(rawPayload.items)
    ? rawPayload.items
    : cclCatalogCache.data.items;

  if (rawItems.length > MAX_CCL_CATALOG_ITEMS) {
    throw new Error(`Katalog CCL maksimal memuat ${MAX_CCL_CATALOG_ITEMS} item.`);
  }

  const normalizedItems = [];
  const seenIds = new Set();
  for (let i = 0; i < rawItems.length; i += 1) {
    const entry = rawItems[i];
    const cleanTitle = String(entry?.title || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanTitle) {
      throw new Error(`Item katalog #${i + 1}: judul wajib diisi.`);
    }
    if (cleanTitle.length > MAX_CCL_ITEM_TITLE_LENGTH) {
      throw new Error(
        `Item "${cleanTitle.slice(0, 24)}...": judul maksimal ${MAX_CCL_ITEM_TITLE_LENGTH} karakter.`
      );
    }

    const urlCheck = validateHttpsUrl(entry?.url, {
      allowEmpty: false,
      maxLength: LIMITS.maxUrlLength,
    });
    if (!urlCheck.ok) {
      throw new Error(`Item "${cleanTitle}": ${urlCheck.error}`);
    }

    const category = String(entry?.category || '').trim();
    if (!CCL_CATEGORY_SET.has(category)) {
      throw new Error(`Item "${cleanTitle}": kategori "${category}" tidak valid.`);
    }

    const note = String(entry?.note || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (note.length > MAX_CCL_ITEM_NOTE_LENGTH) {
      throw new Error(
        `Item "${cleanTitle}": catatan maksimal ${MAX_CCL_ITEM_NOTE_LENGTH} karakter.`
      );
    }

    let cleanId = String(entry?.id || '').trim().slice(0, 64);
    if (!cleanId) {
      cleanId = `ccl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${i}`;
    }
    if (seenIds.has(cleanId)) {
      cleanId = `${cleanId.slice(0, 56)}-${i}`;
    }
    seenIds.add(cleanId);

    normalizedItems.push({
      id: cleanId,
      title: cleanTitle,
      url: urlCheck.value,
      category,
      note,
    });
  }

  const payload = {
    allowedEmbedOrigins: normalizedOrigins,
    items: normalizedItems,
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, CCL_CATALOG_DOC_ID);
  await setDoc(ref, payload);
  trackWrite(1);

  cclCatalogCache = {
    loaded: true,
    existsInDb: true,
    data: {
      allowedEmbedOrigins: normalizedOrigins,
      items: normalizedItems,
      updatedAt: Date.now(),
    },
  };
  return getCachedCclCatalog();
}

// ============================================================================
// MANAJEMEN TAUTAN FASILITAS PUBLIK OLEH ADMIN (`system_config/public_boards`)
// ============================================================================

export const MAX_PUBLIC_BOARD_KEYS = 25;
export const MAX_PUBLIC_BOARD_LINKS = 24;
export const MAX_PUBLIC_BOARD_TITLE_LENGTH = 100;
export const MAX_PUBLIC_BOARD_NOTE_LENGTH = 140;

function createDefaultPublicBoardsConfig() {
  return {
    boards: {},
    updatedAt: null,
  };
}

let publicBoardsCache = {
  loaded: false,
  existsInDb: false,
  data: createDefaultPublicBoardsConfig(),
};

export function clearPublicBoardsCache() {
  publicBoardsCache = {
    loaded: false,
    existsInDb: false,
    data: createDefaultPublicBoardsConfig(),
  };
}

export function sanitizePublicBoardKey(rawKey) {
  return String(rawKey || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function normalizePublicBoardLink(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const rawId = String(raw.id || '').trim().slice(0, 64);
  const id = rawId || `pb-${Date.now()}-${fallbackIdx}`;
  const title = String(raw.title || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PUBLIC_BOARD_TITLE_LENGTH);
  const urlCheck = validateHttpsUrl(raw.url, {
    allowEmpty: false,
    maxLength: LIMITS.maxUrlLength,
  });
  if (!title || !urlCheck.ok) return null;
  const note = String(raw.note ?? raw.description ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PUBLIC_BOARD_NOTE_LENGTH);

  return {
    id,
    title,
    url: urlCheck.value,
    note,
  };
}

function normalizePublicBoardsDoc(raw = {}) {
  const rawBoards =
    raw?.boards && typeof raw.boards === 'object' && !Array.isArray(raw.boards)
      ? raw.boards
      : {};
  const boards = {};
  const keys = Object.keys(rawBoards).slice(0, MAX_PUBLIC_BOARD_KEYS);

  for (const rawKey of keys) {
    const cleanKey = sanitizePublicBoardKey(rawKey);
    if (!cleanKey) continue;
    const rawList = rawBoards[rawKey];
    if (!Array.isArray(rawList)) continue;

    const links = [];
    const seenIds = new Set();
    for (let i = 0; i < rawList.length && links.length < MAX_PUBLIC_BOARD_LINKS; i += 1) {
      const normalized = normalizePublicBoardLink(rawList[i], i);
      if (!normalized) continue;
      let uniqueId = normalized.id;
      if (seenIds.has(uniqueId)) {
        uniqueId = `${uniqueId.slice(0, 56)}-${i}`;
      }
      seenIds.add(uniqueId);
      links.push({ ...normalized, id: uniqueId });
    }
    boards[cleanKey] = links;
  }

  return {
    boards,
    updatedAt: raw?.updatedAt || null,
  };
}

/**
 * Mengembalikan salinan cache memori `system_config/public_boards` (0 Read Firestore).
 */
export function getCachedPublicBoards() {
  const clonedBoards = {};
  for (const [k, list] of Object.entries(publicBoardsCache.data.boards || {})) {
    clonedBoards[k] = Array.isArray(list) ? list.map((item) => ({ ...item })) : [];
  }
  return {
    boards: clonedBoards,
    updatedAt: publicBoardsCache.data.updatedAt || null,
    loaded: publicBoardsCache.loaded,
    existsInDb: publicBoardsCache.existsInDb,
  };
}

/**
 * Memuat 1 dokumen tunggal `system_config/public_boards` maksimal 1x per sesi
 * lalu menyimpannya di cache memori (0 Write untuk non-admin).
 */
export async function loadPublicBoardsOnce({ forceRefresh = false } = {}) {
  if (!forceRefresh && publicBoardsCache.loaded) {
    return getCachedPublicBoards();
  }

  if (!isFirebaseConfigured() || !db) {
    publicBoardsCache = {
      loaded: true,
      existsInDb: false,
      data: createDefaultPublicBoardsConfig(),
    };
    return getCachedPublicBoards();
  }

  try {
    const ref = doc(db, SYSTEM_CONFIG_COLLECTION, PUBLIC_BOARDS_DOC_ID);
    trackRead(1);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const normalized = normalizePublicBoardsDoc(snap.data());
      publicBoardsCache = { loaded: true, existsInDb: true, data: normalized };
    } else {
      publicBoardsCache = {
        loaded: true,
        existsInDb: false,
        data: createDefaultPublicBoardsConfig(),
      };
    }
    return getCachedPublicBoards();
  } catch {
    publicBoardsCache = {
      loaded: true,
      existsInDb: false,
      data: createDefaultPublicBoardsConfig(),
    };
    return getCachedPublicBoards();
  }
}

/**
 * Memperbarui daftar tautan 1 papan fasilitas publik pada `system_config/public_boards`.
 * Khusus Admin terdaftar (bebas menulis walau Global Circuit Breaker aktif).
 */
export async function updatePublicBoardLinks(boardKey, rawLinks = [], explicitUser = null) {
  assertFirestoreReady();

  const user = explicitUser || getActiveAuthUser();
  const email = getUserPrimaryEmail(user);
  if (!user?.uid || !isAdminEmail(email)) {
    throw new Error(
      'Akses ditolak: hanya Admin terdaftar yang dapat mengelola tautan fasilitas publik.'
    );
  }

  const cleanKey = sanitizePublicBoardKey(boardKey);
  if (!cleanKey) {
    throw new Error('Kunci fasilitas publik tidak valid.');
  }

  const list = Array.isArray(rawLinks) ? rawLinks : [];
  if (list.length > MAX_PUBLIC_BOARD_LINKS) {
    throw new Error(`Maksimal ${MAX_PUBLIC_BOARD_LINKS} tautan per fasilitas publik.`);
  }

  const normalizedLinks = [];
  const seenIds = new Set();
  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    const cleanTitle = String(entry?.title || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanTitle) {
      throw new Error(`Tautan #${i + 1}: judul wajib diisi.`);
    }
    if (cleanTitle.length > MAX_PUBLIC_BOARD_TITLE_LENGTH) {
      throw new Error(
        `Tautan "${cleanTitle.slice(0, 24)}...": judul maksimal ${MAX_PUBLIC_BOARD_TITLE_LENGTH} karakter.`
      );
    }

    const urlCheck = validateHttpsUrl(entry?.url, {
      allowEmpty: false,
      maxLength: LIMITS.maxUrlLength,
    });
    if (!urlCheck.ok) {
      throw new Error(`Tautan "${cleanTitle}": ${urlCheck.error}`);
    }

    const cleanNote = String(entry?.note ?? entry?.description ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanNote.length > MAX_PUBLIC_BOARD_NOTE_LENGTH) {
      throw new Error(
        `Tautan "${cleanTitle}": catatan maksimal ${MAX_PUBLIC_BOARD_NOTE_LENGTH} karakter.`
      );
    }

    let cleanId = String(entry?.id || '').trim().slice(0, 64);
    if (!cleanId) {
      cleanId = `pb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${i}`;
    }
    if (seenIds.has(cleanId)) {
      cleanId = `${cleanId.slice(0, 56)}-${i}`;
    }
    seenIds.add(cleanId);

    normalizedLinks.push({
      id: cleanId,
      title: cleanTitle,
      url: urlCheck.value,
      note: cleanNote,
    });
  }

  if (!publicBoardsCache.loaded) {
    await loadPublicBoardsOnce({ forceRefresh: false });
  }

  const nextBoards = { ...getCachedPublicBoards().boards };
  nextBoards[cleanKey] = normalizedLinks;
  if (Object.keys(nextBoards).length > MAX_PUBLIC_BOARD_KEYS) {
    throw new Error(`Maksimal ${MAX_PUBLIC_BOARD_KEYS} papan fasilitas publik yang dapat disimpan.`);
  }

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, PUBLIC_BOARDS_DOC_ID);
  await setDoc(ref, {
    boards: nextBoards,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);

  publicBoardsCache = {
    loaded: true,
    existsInDb: true,
    data: {
      boards: nextBoards,
      updatedAt: Date.now(),
    },
  };
  return getCachedPublicBoards();
}

/**
 * Menghapus override kustom Admin untuk 1 fasilitas publik sehingga kembali ke daftar bawaan / Katalog CCL.
 */
export async function resetPublicBoardLinks(boardKey, explicitUser = null) {
  assertFirestoreReady();

  const user = explicitUser || getActiveAuthUser();
  const email = getUserPrimaryEmail(user);
  if (!user?.uid || !isAdminEmail(email)) {
    throw new Error(
      'Akses ditolak: hanya Admin terdaftar yang dapat mereset tautan fasilitas publik.'
    );
  }

  const cleanKey = sanitizePublicBoardKey(boardKey);
  if (!cleanKey) {
    throw new Error('Kunci fasilitas publik tidak valid.');
  }

  if (!publicBoardsCache.loaded) {
    await loadPublicBoardsOnce({ forceRefresh: false });
  }

  const nextBoards = { ...getCachedPublicBoards().boards };
  delete nextBoards[cleanKey];

  const ref = doc(db, SYSTEM_CONFIG_COLLECTION, PUBLIC_BOARDS_DOC_ID);
  await setDoc(ref, {
    boards: nextBoards,
    updatedAt: serverTimestamp(),
  });
  trackWrite(1);

  publicBoardsCache = {
    loaded: true,
    existsInDb: true,
    data: {
      boards: nextBoards,
      updatedAt: Date.now(),
    },
  };
  return getCachedPublicBoards();
}
