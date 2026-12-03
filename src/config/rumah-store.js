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
    },
    gerbang: {
      mindmapperUrl: '',
      mapsUrl: '',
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
export function validateHttpsUrl(rawUrl, { allowEmpty = false } = {}) {
  const value = String(rawUrl || '').trim();

  if (!value) {
    if (allowEmpty) return { ok: true, value: '' };
    return { ok: false, error: 'URL wajib diisi.' };
  }

  if (value.length > LIMITS.maxUrlLength) {
    return {
      ok: false,
      error: `Panjang URL maksimal ${LIMITS.maxUrlLength} karakter.`,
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
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Format URL tidak valid.' };
  }
}

/**
 * Validasi input tautan rak terhadap batas kuota & panjang karakter `limits.js`.
 */
export function validateLinkInput({ title, url, currentCount }) {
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

  return {
    ok: true,
    value: {
      title: cleanTitle,
      url: urlCheck.value,
    },
  };
}

function normalizeHouseDoc(docId, data) {
  const rawSlots = data?.slots || {};
  const rawTema = data?.tema || {};
  const resolvedName = data?.nama || data?.name || `Rumah ${docId}`;

  return {
    id: docId,
    slug: data?.slug || docId,
    nama: resolvedName,
    name: resolvedName,
    ownerId: data?.ownerId || null,
    ownerName: data?.ownerName || 'Pemilik Rumah',
    isDemo: false,
    tema: {
      warnaTembok: isValidHexColor(rawTema.warnaTembok) ? rawTema.warnaTembok : '',
      warnaLangit: isValidHexColor(rawTema.warnaLangit) ? rawTema.warnaLangit : '',
      emblemEmoji: typeof rawTema.emblemEmoji === 'string' ? rawTema.emblemEmoji.trim() : '',
    },
    slots: {
      'rak-utama': Array.isArray(rawSlots['rak-utama']) ? rawSlots['rak-utama'] : [],
      'meja-kerja': Array.isArray(rawSlots['meja-kerja']) ? rawSlots['meja-kerja'] : [],
      'papan-taman': Array.isArray(rawSlots['papan-taman']) ? rawSlots['papan-taman'] : [],
    },
    gerbang: {
      mindmapperUrl: data?.gerbang?.mindmapperUrl || '',
      mapsUrl: data?.gerbang?.mapsUrl || '',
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
 * @param {string} slug
 */
export async function fetchHouseBySlug(slug) {
  assertFirestoreReady();
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) return null;

  // 1. Coba baca langsung via Document ID (1 read, paling hemat kuota)
  const directSnap = await getDoc(doc(db, HOUSES_COLLECTION, cleanSlug));
  if (directSnap.exists()) {
    return normalizeHouseDoc(directSnap.id, directSnap.data());
  }

  // 2. Fallback query berdasarkan field `slug`
  const q = query(
    collection(db, HOUSES_COLLECTION),
    where('slug', '==', cleanSlug),
    limit(1)
  );
  const querySnap = await getDocs(q);
  if (querySnap.empty) return null;

  const found = querySnap.docs[0];
  return normalizeHouseDoc(found.id, found.data());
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
    ownerId: user.uid,
    ownerName: user.displayName || 'Pemilik Rumah',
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, payload);
  return normalizeHouseDoc(cleanSlug, payload);
}

/**
 * Menambahkan 1 tautan ke slot rak rumah di Firestore (khusus pemilik).
 */
export async function addLinkToHouseSlot(house, slotId, { title, url }) {
  assertFirestoreReady();
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja.');
  }

  const currentLinks = Array.isArray(house.slots?.[slotId]) ? house.slots[slotId] : [];
  const check = validateLinkInput({
    title,
    url,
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
    tema: nextTema,
    updatedAt: serverTimestamp(),
  });

  return {
    ...house,
    nama: cleanNama,
    name: cleanNama,
    tema: nextTema,
  };
}
