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
import { LIMITS } from './limits.js';
import { isValidHexColor } from '../engine/identity.js';

export const HOUSES_COLLECTION = 'rumah_users';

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

export function createDemoHouse() {
  return {
    id: 'demo',
    slug: 'demo',
    nama: 'Rumah Demo (Contoh)',
    name: 'Rumah Demo (Contoh)',
    ownerId: null,
    ownerName: 'Rumah Memori 3D',
    isDemo: true,
    isPublic: true,
    hasIsPublicField: true,
    tema: {
      warnaTembok: '#f1e9da',
      warnaLangit: '#93c5fd',
      emblemEmoji: '🏡',
    },
    slots: {
      'rak-utama': [
        {
          id: 'demo-rak-1',
          title: 'CCL E-Book — Panduan Belajar Mandiri',
          category: 'CCL E-Book',
          description: 'Koleksi e-book interaktif ekosistem CCL (contoh tautan demo).',
          url: 'https://example.com/ccl-ebook',
        },
        {
          id: 'demo-rak-2',
          title: 'MindMapper — Peta Konsep Utama',
          category: 'MindMapper',
          description: 'Peta pikiran terhubung untuk merangkai topik pembelajaran.',
          url: 'https://example.com/mindmapper',
        },
        {
          id: 'demo-rak-3',
          title: 'Referensi Method of Loci (PDF)',
          category: 'Dokumen PDF',
          description: 'Ringkasan teknik Istana Memori untuk daya ingat spasial.',
          url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        },
        {
          id: 'demo-rak-4',
          title: 'CCL Playlist — Audio Fokus Belajar',
          category: 'CCL Playlist',
          description: 'Daftar putar audio tenang untuk sesi belajar mendalam.',
          url: 'https://example.com/ccl-playlist',
        },
      ],
      'meja-kerja': [
        {
          id: 'demo-meja-1',
          title: 'Catatan Proyek Rumah Memori 3D',
          category: 'MindMapper',
          description: 'Sketsa alur pengembangan MVP v1.0 dan struktur modular.',
          url: 'https://example.com/catatan-rumah-memori',
        },
        {
          id: 'demo-meja-2',
          title: 'Dokumentasi Resmi Three.js',
          category: 'Referensi Web',
          description: 'Panduan geometri, kamera, dan optimasi performa WebGL.',
          url: 'https://threejs.org/docs/',
        },
        {
          id: 'demo-meja-3',
          title: 'Lembar Kerja Riset Harian (PDF)',
          category: 'Dokumen PDF',
          description: 'Contoh berkas PDF eksternal yang tersimpan di meja kerja.',
          url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        },
      ],
      'papan-taman': [
        {
          id: 'demo-papan-1',
          title: 'Panduan Singkat Pengunjung',
          category: 'CCL E-Book',
          description: 'Cara menjelajah ruangan 3D dan membuka rak penyimpanan.',
          url: 'https://example.com/panduan-pengunjung',
        },
        {
          id: 'demo-papan-2',
          title: 'Direktori MindMapper Publik',
          category: 'MindMapper',
          description: 'Indeks tautan ruang belajar publik yang dapat diakses bebas.',
          url: 'https://example.com/direktori-publik',
        },
        {
          id: 'demo-papan-3',
          title: 'Brosur Virtual Sanctuary (PDF)',
          category: 'Dokumen PDF',
          description: 'Ringkasan konsep Rumah Memori 3D berbasis Method of Loci.',
          url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        },
      ],
      'sekolah__rak-utama': [
        {
          id: 'demo-sekolah-rak-1',
          title: 'CCL E-Book — Katalog Ilmu Pengetahuan',
          category: 'CCL E-Book',
          description: 'Rak khusus buku digital dan bahan bacaan mendalam.',
          url: 'https://example.com/ccl-ebook-sains',
        },
        {
          id: 'demo-sekolah-rak-2',
          title: 'Ensiklopedia Terbuka Referensi Belajar',
          category: 'Referensi',
          description: 'Tautan cepat menuju sumber belajar terbuka.',
          url: 'https://id.wikipedia.org/',
        },
      ],
      'sekolah__meja-kerja': [
        {
          id: 'demo-sekolah-meja-1',
          title: 'Ringkasan Riset & Metodologi (PDF)',
          category: 'Dokumen PDF',
          description: 'Contoh catatan riset tersimpan di Meja Riset Sekolah.',
          url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        },
      ],
      'sekolah__papan-taman': [
        {
          id: 'demo-sekolah-papan-1',
          title: 'CCL Playlist — Seri Kuliah & Audio Belajar',
          category: 'CCL Playlist',
          description: 'Kumpulan daftar putar materi pembelajaran terkurasi.',
          url: 'https://example.com/ccl-playlist-belajar',
        },
      ],
      'taman__rak-utama': [
        {
          id: 'demo-taman-rak-1',
          title: 'CCL Latihan — Panduan Peregangan & Fokus',
          category: 'CCL Latihan',
          description: 'Rutinitas latihan singkat untuk kebugaran tubuh dan pikiran.',
          url: 'https://example.com/ccl-latihan',
        },
      ],
      'taman__meja-kerja': [
        {
          id: 'demo-taman-meja-1',
          title: 'Jurnal Kontemplasi & Pernapasan Tenang',
          category: 'Kontemplasi',
          description: 'Catatan refleksi harian di Bangku Refleksi Sanctuary.',
          url: 'https://example.com/kontemplasi',
        },
      ],
      'taman__papan-taman': [
        {
          id: 'demo-taman-papan-1',
          title: 'Suara Alam & Relaksasi Harian',
          category: 'Kesehatan',
          description: 'Tautan audio suasana alam untuk jeda istirahat.',
          url: 'https://example.com/suara-alam',
        },
      ],
      'bengkel__rak-utama': [
        {
          id: 'demo-bengkel-rak-1',
          title: 'Kumpulan Alat Produktivitas & Template',
          category: 'Alat Kerja',
          description: 'Daftar utilitas web untuk mempercepat eksekusi proyek.',
          url: 'https://example.com/alat-kerja',
        },
      ],
      'bengkel__meja-kerja': [
        {
          id: 'demo-bengkel-meja-1',
          title: 'Papan Proyek Aktif & Repositori Kerja',
          category: 'Proyek',
          description: 'Tautan cepat ke dokumentasi proyek yang sedang dikerjakan.',
          url: 'https://github.com/',
        },
      ],
      'bengkel__papan-taman': [
        {
          id: 'demo-bengkel-papan-1',
          title: 'Rencana Target & Catatan Finansial',
          category: 'Finansial',
          description: 'Tautan lembar perencanaan target kerja dan keuangan.',
          url: 'https://example.com/target-finansial',
        },
      ],
    },
    gerbang: {
      mindmapperUrl: '',
      mapsUrl: '',
    },
    portalLangit: {
      'bulan-portal': { label: '', target: '' },
      'planet-portal': { label: '', target: '' },
    },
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
  const resolvedName = data?.nama || data?.name || `Rumah ${docId}`;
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
    tema: {
      warnaTembok: isValidHexColor(rawTema.warnaTembok) ? rawTema.warnaTembok : '',
      warnaLangit: isValidHexColor(rawTema.warnaLangit) ? rawTema.warnaLangit : '',
      emblemEmoji: typeof rawTema.emblemEmoji === 'string' ? rawTema.emblemEmoji.trim() : '',
    },
    slots: normalizedSlots,
    gerbang: {
      mindmapperUrl: data?.gerbang?.mindmapperUrl || '',
      mapsUrl: data?.gerbang?.mapsUrl || '',
    },
    portalLangit: {
      'bulan-portal': normalizePortalItem(rawPortalLangit['bulan-portal']),
      'planet-portal': normalizePortalItem(rawPortalLangit['planet-portal']),
    },
  };
}

function assertFirestoreReady() {
  if (!isFirebaseConfigured() || !db) {
    throw new Error('Firebase belum dikonfigurasi pada file .env.');
  }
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
 * Mengambil daftar rumah milik user tertentu (dibatasi `maxHousesPerUser + 1`).
 * @param {string} uid
 */
export async function fetchUserHouses(uid) {
  assertFirestoreReady();
  if (!uid) return [];

  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('ownerId', '==', uid),
    limit(LIMITS.maxHousesPerUser + 1)
  );
  const snap = await getDocs(q);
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
 * Mengambil daftar rumah publik untuk menu "Jelajah Publik" secara hemat kuota:
 * - Hanya mengambil dokumen dengan `isPublic == true`
 * - Dibatasi `LIMITS.maxPublicExploreItems` (default 10)
 * - Disimpan dalam cache memori sesi agar buka-tutup modal tidak mengulang query Firestore.
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<{ houses: object[], fromCache: boolean }>}
 */
export async function fetchPublicHouses({ forceRefresh = false } = {}) {
  if (!forceRefresh && Array.isArray(publicHousesCache)) {
    return { houses: publicHousesCache, fromCache: true };
  }

  assertFirestoreReady();

  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('isPublic', '==', true),
    limit(LIMITS.maxPublicExploreItems)
  );
  const snap = await getDocs(q);
  const houses = snap.docs.map((d) => normalizeHouseDoc(d.id, d.data()));
  publicHousesCache = houses;

  return { houses, fromCache: false };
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
 * Membuat rumah baru untuk user yang sudah login dengan validasi kuota `maxHousesPerUser`.
 */
export async function createUserHouse(user, { name, slug }) {
  assertFirestoreReady();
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

  // Cek batas kuota rumah per user dari limits.js
  const existingHouses = await fetchUserHouses(user.uid);
  if (existingHouses.length >= LIMITS.maxHousesPerUser) {
    throw new Error(
      `Kuota tercapai: setiap akun saat ini maksimal memiliki ${LIMITS.maxHousesPerUser} rumah.`
    );
  }

  // Cek ketersediaan slug
  const ref = doc(db, HOUSES_COLLECTION, cleanSlug);
  const slugSnap = await getDoc(ref);
  if (slugSnap.exists()) {
    throw new Error(`Alamat "?rumah=${cleanSlug}" sudah dipakai. Silakan pilih slug lain.`);
  }

  const payload = {
    slug: cleanSlug,
    nama: cleanName,
    name: cleanName,
    namaLower: cleanName.toLowerCase(),
    ownerId: user.uid,
    ownerName: user.displayName || 'Pemilik Rumah',
    isPublic: true,
    tema: {},
    slots: {
      'rak-utama': [],
      'meja-kerja': [],
      'papan-taman': [],
    },
    gerbang: {
      mindmapperUrl: '',
      mapsUrl: '',
    },
    portalLangit: {
      'bulan-portal': { label: '', target: '' },
      'planet-portal': { label: '', target: '' },
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);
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
  if (!house.hasNamaLowerField) patch.namaLower = String(house.nama || house.name || '').toLowerCase();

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
 * Memperbarui nama/topik dan personalisasi tema visual rumah di Firestore (khusus pemilik).
 */
export async function updateHouseTheme(house, { nama, tema }) {
  assertFirestoreReady();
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

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    nama: cleanNama,
    name: cleanNama,
    namaLower: cleanNama.toLowerCase(),
    tema: nextTema,
    updatedAt: serverTimestamp(),
  });
  clearPublicHousesCache();

  return {
    ...house,
    nama: cleanNama,
    name: cleanNama,
    namaLower: cleanNama.toLowerCase(),
    hasNamaLowerField: true,
    tema: nextTema,
  };
}

/**
 * Memperbarui konfigurasi salah satu portal benda langit (`bulan-portal` / `planet-portal`)
 * di field opsional `portalLangit` pada dokumen Firestore `rumah_users`.
 */
export async function updateHousePortalLangit(house, portalId, { label, target }) {
  assertFirestoreReady();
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
