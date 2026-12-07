/**
 * Definisi Kamar Publik vs Kamar Privat (Fase v1.4).
 *
 * Kamar berada di:
 * - Lantai 2 / Loteng rumah (`lantai2-publik`, `lantai2-privat`)
 * - Lorong Basement (`basement-kiri-1`, `basement-kanan-1`, `basement-kiri-2`, `basement-kanan-2`)
 *
 * Keamanan:
 * - Dokumen rumah publik (`rumah_users/{slug}`) HANYA menyimpan metadata visibilitas
 *   `roomPrivacy: { [roomId]: 'public' | 'private' }` serta tautan kamar yang berstatus `public`.
 * - Seluruh tautan kamar berstatus `private` dipisahkan ke sub-koleksi khusus
 *   `rumah_users/{slug}/private_rooms/{roomId}` agar tidak pernah bocor ke pengunjung.
 */

export const ROOM_DEFINITIONS = Object.freeze({
  'lantai2-publik': {
    id: 'lantai2-publik',
    name: 'Kamar Publik Lantai 2',
    label: 'Kamar Publik Lantai 2',
    shortLabel: 'Kamar Publik Lt.2',
    location: 'Lantai 2 / Loteng • Sisi Kiri',
    area: 'lantai2',
    defaultPrivacy: 'public',
    accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Ruang jangkar memori terbuka di Lantai 2 yang dapat dijelajahi semua pengunjung.',
  },
  'lantai2-privat': {
    id: 'lantai2-privat',
    name: 'Kamar Privat Lantai 2',
    label: 'Kamar Privat Lantai 2',
    shortLabel: 'Kamar Privat Lt.2',
    location: 'Lantai 2 / Loteng • Sisi Kanan',
    area: 'lantai2',
    defaultPrivacy: 'private',
    accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    description: 'Ruang arsip pribadi di Lantai 2. Tersimpan terpisah di sub-koleksi privat khusus pemilik.',
  },
  'basement-kiri-1': {
    id: 'basement-kiri-1',
    name: 'Ruang Arsip Publik 1',
    label: 'Ruang Arsip Publik 1',
    shortLabel: 'Arsip Publik 1',
    location: 'Lorong Basement • Kiri Depan',
    area: 'basement',
    defaultPrivacy: 'public',
    accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    description: 'Kamar lorong bawah tanah terbuka untuk arsip dan catatan publik.',
  },
  'basement-kanan-1': {
    id: 'basement-kanan-1',
    name: 'Brankas Privat 1',
    label: 'Brankas Privat 1',
    shortLabel: 'Brankas Privat 1',
    location: 'Lorong Basement • Kanan Depan',
    area: 'basement',
    defaultPrivacy: 'private',
    accentClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    description: 'Brankas pribadi bawah tanah. Terkunci bagi pengunjung dan hanya bisa dibuka pemilik.',
  },
  'basement-kiri-2': {
    id: 'basement-kiri-2',
    name: 'Ruang Catatan Publik 2',
    label: 'Ruang Catatan Publik 2',
    shortLabel: 'Catatan Publik 2',
    location: 'Lorong Basement • Kiri Dalam',
    area: 'basement',
    defaultPrivacy: 'public',
    accentClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    description: 'Ruang penyimpanan publik kedua di lorong dalam bawah tanah.',
  },
  'basement-kanan-2': {
    id: 'basement-kanan-2',
    name: 'Brankas Privat 2',
    label: 'Brankas Privat 2',
    shortLabel: 'Brankas Privat 2',
    location: 'Lorong Basement • Kanan Dalam',
    area: 'basement',
    defaultPrivacy: 'private',
    accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    description: 'Brankas arsip pribadi kedua di lorong dalam. Dilindungi Firestore Security Rules.',
  },
});

export const ROOM_IDS = Object.freeze(Object.keys(ROOM_DEFINITIONS));

export function isRoomSlotId(slotId) {
  return Boolean(slotId && Object.prototype.hasOwnProperty.call(ROOM_DEFINITIONS, slotId));
}

export function getRoomDefinition(roomId) {
  return ROOM_DEFINITIONS[roomId] || null;
}

export function createDefaultRoomPrivacy() {
  const result = {};
  for (const [id, def] of Object.entries(ROOM_DEFINITIONS)) {
    result[id] = def.defaultPrivacy;
  }
  return result;
}

export function normalizeRoomPrivacy(raw) {
  const defaults = createDefaultRoomPrivacy();
  if (!raw || typeof raw !== 'object') return defaults;
  for (const id of ROOM_IDS) {
    if (raw[id] === 'public' || raw[id] === 'private') {
      defaults[id] = raw[id];
    }
  }
  return defaults;
}

export function getEffectiveRoomPrivacy(house, roomId) {
  const def = getRoomDefinition(roomId);
  if (!def) return 'public';
  const stored = house?.roomPrivacy?.[roomId];
  if (stored === 'public' || stored === 'private') return stored;
  return def.defaultPrivacy;
}
