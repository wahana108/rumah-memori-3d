/**
 * Operasi Batch Simpan & Ubah Urutan Item Papan (1× Write DB / localStorage) — Fase v2.8.1.
 *
 * Dipisahkan sebagai modul pendamping agar `src/config/rumah-store.js` dan `firestore.rules`
 * tetap 100% tidak berubah (0 perubahan skema, tetap 25/25 kunci `public_boards`, 0 biaya baru).
 */

import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import {
  CIRCUIT_BREAKER_MESSAGE,
  LIMITS,
  getCircuitBreakerStatus,
  recordLocalDeviceUsage,
  resolveUserTier,
} from './limits.js';
import {
  HOUSES_COLLECTION,
  PRIVATE_ROOMS_SUBCOLLECTION,
  USER_PINS_COLLECTION,
  clearPrivateRoomsCache,
  clearUserPinsCache,
  sanitizeSlug,
  validateHttpsUrl,
} from './rumah-store.js';

const VALID_PRIVATE_ROOM_IDS = new Set([
  'lantai2-publik',
  'lantai2-privat',
  'basement-kiri-1',
  'basement-kanan-1',
  'basement-kiri-2',
  'basement-kanan-2',
]);

const LOCAL_WING_BOARDS_KEY = 'rumah_memori_local_wing_boards_v1';

// Mirror cache sesi lokal agar pembaruan batch/urutan tidak memicu Read ulang tak perlu
// dan tidak pernah bertabrakan dengan cache internal `rumah-store.js`.
let sessionPinsMirror = { uid: null, pins: null };
const sessionPrivateLinksMirror = new Map();

export function getSessionUserPinsMirror(uid) {
  if (!uid || sessionPinsMirror.uid !== uid || !Array.isArray(sessionPinsMirror.pins)) {
    return null;
  }
  return sessionPinsMirror.pins.map((p) => ({ ...p }));
}

export function setSessionUserPinsMirror(uid, pins) {
  if (!uid || !Array.isArray(pins)) {
    sessionPinsMirror = { uid: null, pins: null };
    return;
  }
  sessionPinsMirror = { uid, pins: pins.map((p) => ({ ...p })) };
}

export function clearSessionBoardMirrors() {
  sessionPinsMirror = { uid: null, pins: null };
  sessionPrivateLinksMirror.clear();
}

export function getSessionPrivateLinksMirror(houseId, roomId) {
  const key = `${houseId}::${roomId}`;
  const cached = sessionPrivateLinksMirror.get(key);
  return Array.isArray(cached) ? cached.map((l) => ({ ...l })) : null;
}

export function setSessionPrivateLinksMirror(houseId, roomId, links) {
  const key = `${houseId}::${roomId}`;
  if (!Array.isArray(links)) {
    sessionPrivateLinksMirror.delete(key);
    return;
  }
  sessionPrivateLinksMirror.set(key, links.map((l) => ({ ...l })));
}

function assertBatchWritesAllowed(userOverride = null) {
  const status = getCircuitBreakerStatus(userOverride);
  if (status.writesBlockedForUser) {
    throw new Error(CIRCUIT_BREAKER_MESSAGE);
  }
}

function sanitizeSlotLinkItem(raw, fallbackIdx = 0, { isPrivate = false } = {}) {
  const rawTitle = String(raw?.title || '').replace(/\s+/g, ' ').trim();
  const title = rawTitle.slice(0, LIMITS.maxTitleLength);
  if (!title) {
    throw new Error(`Judul tautan #${fallbackIdx + 1} tidak boleh kosong.`);
  }

  const urlCheck = validateHttpsUrl(raw?.url || '', {
    allowEmpty: false,
    maxLength: LIMITS.maxUrlLength,
  });
  if (!urlCheck.ok) {
    throw new Error(`URL tautan "${title}": ${urlCheck.error}`);
  }

  const rawImage = String(raw?.imageUrl || '').trim();
  let safeImageUrl = '';
  if (rawImage) {
    const imgCheck = validateHttpsUrl(rawImage, {
      allowEmpty: true,
      maxLength: LIMITS.maxImageUrlLength,
    });
    if (!imgCheck.ok) {
      throw new Error(`Link Gambar "${title}": ${imgCheck.error}`);
    }
    safeImageUrl = imgCheck.value;
  }

  const rawDesc = String(raw?.description ?? raw?.note ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.maxDescriptionLength);

  const rawCategory = String(raw?.category || (isPrivate ? 'Privat' : 'Tautan'))
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);

  const cleanId =
    String(raw?.id || '')
      .trim()
      .slice(0, 64) ||
    `${isPrivate ? 'prv' : 'lnk'}-${Date.now()}-${fallbackIdx}-${Math.random().toString(36).slice(2, 5)}`;

  const createdAt =
    typeof raw?.createdAt === 'number' && Number.isFinite(raw.createdAt) && raw.createdAt > 0
      ? raw.createdAt
      : Date.now();

  // Sesuai ketat dengan `isValidPrivateLink` pada `firestore.rules`
  const sanitized = {
    id: cleanId,
    title,
    url: urlCheck.value,
    category: rawCategory || (isPrivate ? 'Privat' : 'Tautan'),
    createdAt,
  };
  if (rawDesc) sanitized.description = rawDesc;
  if (safeImageUrl) sanitized.imageUrl = safeImageUrl;
  return sanitized;
}

/**
 * Menyimpan array lengkap tautan untuk 1 slot rumah pemilik dalam tepat 1× Firestore Write
 * (dipakai untuk impor batch Katalog CCL, edit item, maupun simpan urutan baru).
 */
export async function saveHouseSlotLinksBatch(house, slotId, rawLinks = [], currentUser = null) {
  if (!db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  assertBatchWritesAllowed(currentUser);
  if (!house || house.isDemo) {
    throw new Error('Rumah demo bersifat baca-saja di Firestore.');
  }

  const safeList = (Array.isArray(rawLinks) ? rawLinks : [])
    .slice(0, LIMITS.maxLinksPerSlot)
    .map((item, idx) => sanitizeSlotLinkItem(item, idx, { isPrivate: false }));

  await updateDoc(doc(db, HOUSES_COLLECTION, house.id), {
    [`slots.${slotId}`]: safeList,
    updatedAt: serverTimestamp(),
  });
  recordLocalDeviceUsage({ writes: 1 });

  return {
    ...house,
    slots: {
      ...(house.slots || {}),
      [slotId]: safeList,
    },
  };
}

/**
 * Menyimpan array lengkap tautan untuk 1 kamar privat dalam tepat 1× Firestore Write.
 */
export async function savePrivateRoomLinksBatch(house, roomId, rawLinks = [], currentUser = null) {
  if (!db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  assertBatchWritesAllowed(currentUser);
  if (!currentUser?.uid) {
    throw new Error('Silakan login dengan Google untuk menyimpan tautan kamar privat.');
  }
  if (!house || house.isDemo || house.ownerId !== currentUser.uid) {
    throw new Error('Hanya pemilik rumah yang dapat mengubah kamar privat ini.');
  }
  if (!VALID_PRIVATE_ROOM_IDS.has(roomId)) {
    throw new Error('ID kamar privat tidak valid.');
  }

  const safeList = (Array.isArray(rawLinks) ? rawLinks : [])
    .slice(0, LIMITS.maxLinksPerSlot)
    .map((item, idx) => sanitizeSlotLinkItem(item, idx, { isPrivate: true }));

  const ref = doc(db, HOUSES_COLLECTION, house.id, PRIVATE_ROOMS_SUBCOLLECTION, roomId);
  await setDoc(
    ref,
    {
      ownerId: currentUser.uid,
      roomId,
      links: safeList,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  recordLocalDeviceUsage({ writes: 1 });
  clearPrivateRoomsCache();
  setSessionPrivateLinksMirror(house.id, roomId, safeList);
  return safeList;
}

/**
 * Menyimpan array lengkap Pin Memori Pribadi pada dokumen tunggal `user_pins/{uid}`
 * dalam tepat 1× Firestore Write (impor batch, edit pin, maupun ubah urutan pin).
 */
export async function saveUserPersonalPinsBatch(user, rawPins = []) {
  if (!db) {
    throw new Error('Firebase belum dikonfigurasi.');
  }
  assertBatchWritesAllowed(user);
  if (!user?.uid) {
    throw new Error('Silakan login dengan Google untuk menyimpan Pin Pribadi.');
  }

  const tier = resolveUserTier(user);
  const safePins = (Array.isArray(rawPins) ? rawPins : [])
    .slice(0, tier.maxPersonalPins)
    .map((raw, idx) => {
      const title = String(raw?.title || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, LIMITS.maxTitleLength);
      if (!title) {
        throw new Error(`Judul pin #${idx + 1} tidak boleh kosong.`);
      }

      const rawUrl = String(raw?.url || '').trim();
      let safeUrl = '';
      if (rawUrl) {
        const check = validateHttpsUrl(rawUrl, {
          allowEmpty: true,
          maxLength: LIMITS.maxUrlLength,
        });
        if (!check.ok) {
          throw new Error(`URL pin "${title}": ${check.error}`);
        }
        safeUrl = check.value;
      }

      const note = String(raw?.note ?? raw?.description ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, LIMITS.maxPinNoteLength);
      const houseSlug = sanitizeSlug(raw?.houseSlug || '') || 'demo';
      const slotId = String(raw?.slotId || '').trim().slice(0, 64) || 'papan-taman';
      const id =
        String(raw?.id || '')
          .trim()
          .slice(0, 64) ||
        `pin-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
      const createdAt =
        typeof raw?.createdAt === 'number' && Number.isFinite(raw.createdAt) && raw.createdAt >= 0
          ? raw.createdAt
          : Date.now();

      // Sesuai ketat dengan `isValidPinItem` pada `firestore.rules` (tepat 7 field)
      return {
        id,
        houseSlug,
        slotId,
        title,
        url: safeUrl,
        note,
        createdAt,
      };
    });

  const ref = doc(db, USER_PINS_COLLECTION, user.uid);
  await setDoc(
    ref,
    {
      uid: user.uid,
      pins: safePins,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  recordLocalDeviceUsage({ writes: 1 });
  clearUserPinsCache();
  setSessionUserPinsMirror(user.uid, safePins);
  return safePins;
}

// ============================================================================
// PENYIMPANAN LOKAL (`localStorage`) UNTUK PAPAN MODULAR DEMO (DAPUR & GARASI)
// 0 Biaya Database, 100% bertahan setelah reload halaman.
// ============================================================================

function readLocalWingBoardsMap() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_WING_BOARDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalWingBoardsMap(mapObj) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_WING_BOARDS_KEY, JSON.stringify(mapObj));
  } catch {
    // Abaikan bila kuota localStorage browser penuh
  }
}

export function loadLocalWingBoardLinks(slotId, fallbackLinks = []) {
  const mapObj = readLocalWingBoardsMap();
  if (Array.isArray(mapObj[slotId])) {
    return mapObj[slotId];
  }
  return Array.isArray(fallbackLinks) ? fallbackLinks.map((item) => ({ ...item })) : [];
}

export function hasCustomLocalWingBoard(slotId) {
  const mapObj = readLocalWingBoardsMap();
  return Array.isArray(mapObj[slotId]);
}

export function saveLocalWingBoardLinks(slotId, rawLinks = []) {
  const safeList = (Array.isArray(rawLinks) ? rawLinks : [])
    .slice(0, LIMITS.maxLinksPerSlot)
    .map((item, idx) => sanitizeSlotLinkItem(item, idx, { isPrivate: false }));

  const mapObj = readLocalWingBoardsMap();
  mapObj[slotId] = safeList;
  writeLocalWingBoardsMap(mapObj);
  return safeList;
}

export function resetLocalWingBoardLinks(slotId, fallbackLinks = []) {
  const mapObj = readLocalWingBoardsMap();
  delete mapObj[slotId];
  writeLocalWingBoardsMap(mapObj);
  return Array.isArray(fallbackLinks) ? fallbackLinks.map((item) => ({ ...item })) : [];
}
