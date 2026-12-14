/**
 * Definisi Teritori Bangunan (Fixed Territory) pada Rumah Memori 3D.
 *
 * Koordinat & peran masing-masing bangunan bersifat permanen agar otak memiliki
 * jangkar spasial tetap (Method of Loci) dan posisi teritori tidak saling menggantikan.
 * Pada Fase v1.6a, tampilan Peta Pulau 3D membaca registrasi modular `src/config/islands.js`
 * (maks. 4 konsep/pulau), sementara seluruh kunci teritori lama (`rumah`, `sekolah`, `pasar`,
 * `taman`, `bengkel`) tetap dipertahankan 100% demi kompatibilitas data slot tersimpan.
 *
 * Skema ID Slot (tetap 1 dokumen `rumah_users` demi hemat kuota Firestore):
 * - Wilayah `rumah` tetap memakai ID lama (`rak-utama`, `meja-kerja`, `papan-taman`)
 *   agar data yang sudah tersimpan pada Tahap 4/5 tidak hilang.
 * - Wilayah lain memakai prefix `<territoryId>__<baseSlotKey>`.
 */

import { getRoomDefinition } from './rooms.js';
import { ECOSYSTEM_LINKS } from './demo-data.js';

export const BASE_SLOT_KEYS = Object.freeze(['rak-utama', 'meja-kerja', 'papan-taman']);

export const TERRITORIES = Object.freeze({
  rumah: {
    id: 'rumah',
    name: 'Rumah Tinggal',
    direction: 'Selatan / Pusat',
    emoji: '🏡',
    description: 'Catatan personal, arsip umum, dan MindMapper.',
    gateTitle: 'GERBANG RUMAH TINGGAL',
    gateSubtitle: 'Klik untuk portal eksternal MindMapper / Peta',
    accentHex: '#10b981',
    roofHex: '#b45309',
    islandPos: { x: 0, z: 10.5 },
    slots: {
      'rak-utama': {
        id: 'rak-utama',
        label: 'Rak Buku Utama',
        shortLabel: 'Rak Buku Utama',
        location: 'Rumah Tinggal • Dinding Belakang',
        accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        description: 'Jangkar memori koleksi bacaan utama, arsip umum, dan MindMapper.',
      },
      'meja-kerja': {
        id: 'meja-kerja',
        label: 'Meja Belajar',
        shortLabel: 'Meja Belajar',
        location: 'Rumah Tinggal • Sisi Kanan',
        accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        description: 'Ruang kerja ringkas untuk catatan personal dan dokumen aktif.',
      },
      'papan-taman': {
        id: 'papan-taman',
        label: 'Papan Informasi Taman',
        shortLabel: 'Papan Taman',
        location: 'Halaman Rumah • Sisi Kiri Jalur',
        accentClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        description: 'Pengumuman cepat dan tautan publik untuk pengunjung rumah.',
      },
    },
  },
  sekolah: {
    id: 'sekolah',
    name: 'Sekolah / Perpustakaan',
    direction: 'Timur',
    emoji: '📚',
    requiredTheme: 'standar',
    publicBoardKey: 'bali-sekolah',
    floor1AreaLabel: '👩‍🏫 Ruang Guru & Administrasi',
    roomDoorLabels: Object.freeze({
      'lantai2-publik': 'Ruang Kelas',
      'lantai2-privat': 'Ruang Kepala / Arsip Privat',
    }),
    description: 'InsightTest (Tes & Sertifikasi), ilmu pengetahuan, dan CCL E-Book.',
    gateTitle: 'GERBANG SEKOLAH',
    gateSubtitle: 'Wilayah Sekolah • Ruang Guru & Ruang Kelas 3D',
    accentHex: '#3b82f6',
    roofHex: '#1d4ed8',
    islandPos: { x: 13.5, z: -0.5 },
    ecosystemLink: ECOSYSTEM_LINKS.insighttest,
    slots: {
      'rak-utama': {
        id: 'sekolah__rak-utama',
        label: '👩‍🏫 Ruang Guru & Administrasi',
        shortLabel: 'Rak Ruang Guru',
        location: 'Sekolah • Ruang Guru & Kurikulum (Lt. 1)',
        accentClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        description: 'Koleksi Kurikulum, InsightTest (Tes & Sertifikasi), CCL E-Book, dan referensi Ruang Guru.',
      },
      'meja-kerja': {
        id: 'sekolah__meja-kerja',
        label: '👩‍🏫 Meja Guru & Kurikulum',
        shortLabel: 'Meja Ruang Guru',
        location: 'Sekolah • Ruang Guru & Administrasi (Lt. 1)',
        accentClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        description: 'Meja administrasi guru untuk modul latihan InsightTest, makalah, dan sumber ilmiah.',
      },
      'papan-taman': {
        id: 'sekolah__papan-taman',
        label: '🏫 Papan Pengumuman Sekolah',
        shortLabel: 'Papan Sekolah',
        location: 'Halaman Sekolah • Sisi Kiri Jalur',
        accentClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
        description: 'Pengumuman Sekolah, akses cepat InsightTest (Tes & Sertifikasi), dan playlist belajar.',
      },
    },
  },
  pasar: {
    id: 'pasar',
    name: 'Pasar Ekosistem',
    direction: 'Tenggara',
    emoji: '🏪',
    requiredTheme: 'standar',
    publicBoardKey: 'bali-pasar',
    floor1AreaLabel: '🏪 Kios & Pasar Ekosistem',
    description: 'The Mother Earth Project (Eksplorasi Pasar) & etalase komunitas.',
    gateTitle: 'GERBANG PASAR EKOSISTEM',
    gateSubtitle: 'Wilayah Tenggara • Kios & The Mother Earth Project',
    accentHex: '#f97316',
    roofHex: '#c2410c',
    islandPos: { x: 9.6, z: 8.4 },
    ecosystemLink: ECOSYSTEM_LINKS.motherEarthMarket,
    slots: {
      'rak-utama': {
        id: 'pasar__rak-utama',
        label: '🏪 Kios Pasar Ekosistem',
        shortLabel: 'Kios Pasar',
        location: 'Pasar Ekosistem • Kios Utama',
        accentClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
        description: 'Etalase The Mother Earth Project (Eksplorasi Pasar) & karya komunitas.',
      },
      'meja-kerja': {
        id: 'pasar__meja-kerja',
        label: '🏪 Meja Kurasi Pasar Ekosistem',
        shortLabel: 'Meja Kurasi',
        location: 'Pasar Ekosistem • Sisi Kanan',
        accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        description: 'Catatan inisiatif, katalog proyek, dan kolaborasi pasar ekosistem.',
      },
      'papan-taman': {
        id: 'pasar__papan-taman',
        label: '🏪 Papan Informasi Pasar Ekosistem',
        shortLabel: 'Papan Pasar',
        location: 'Halaman Pasar • Sisi Kiri Jalur',
        accentClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
        description: 'Tautan cepat menuju The Mother Earth Project (Eksplorasi Pasar).',
      },
    },
  },
  taman: {
    id: 'taman',
    name: 'Taman / Sanctuary',
    direction: 'Barat',
    emoji: '🌿',
    description: 'Kesehatan, kontemplasi, dan CCL Latihan.',
    gateTitle: 'GERBANG TAMAN SANCTUARY',
    gateSubtitle: 'Wilayah Barat • Kesehatan & Kontemplasi',
    accentHex: '#14b8a6',
    roofHex: '#15803d',
    islandPos: { x: -13.5, z: -0.5 },
    slots: {
      'rak-utama': {
        id: 'taman__rak-utama',
        label: 'Gazebo Latihan',
        shortLabel: 'Gazebo Latihan',
        location: 'Taman Sanctuary • Ruang Dalam',
        accentClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
        description: 'Kumpulan panduan CCL Latihan, kebugaran, dan rutinitas sehat.',
      },
      'meja-kerja': {
        id: 'taman__meja-kerja',
        label: 'Bangku Refleksi',
        shortLabel: 'Bangku Refleksi',
        location: 'Taman Sanctuary • Sisi Kanan',
        accentClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        description: 'Tautan jurnal kontemplasi, pernapasan, dan ketenangan batin.',
      },
      'papan-taman': {
        id: 'taman__papan-taman',
        label: 'Papan Alam',
        shortLabel: 'Papan Alam',
        location: 'Halaman Taman • Sisi Kiri Jalur',
        accentClass: 'bg-lime-500/15 text-lime-300 border-lime-500/30',
        description: 'Inspirasi alam, catatan kesehatan harian, dan tautan relaksasi.',
      },
    },
  },
  bengkel: {
    id: 'bengkel',
    name: 'Bengkel / Gubuk Ladang',
    direction: 'Utara',
    emoji: '🛠️',
    description: 'Proyek, pekerjaan, dan finansial.',
    gateTitle: 'GERBANG BENGKEL & LADANG',
    gateSubtitle: 'Wilayah Utara • Proyek, Kerja & Finansial',
    accentHex: '#f59e0b',
    roofHex: '#78350f',
    islandPos: { x: 0, z: -12.0 },
    slots: {
      'rak-utama': {
        id: 'bengkel__rak-utama',
        label: 'Rak Alat',
        shortLabel: 'Rak Alat',
        location: 'Bengkel / Ladang • Dinding Belakang',
        accentClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        description: 'Kumpulan tools kerja, template produktivitas, dan utilitas proyek.',
      },
      'meja-kerja': {
        id: 'bengkel__meja-kerja',
        label: 'Meja Proyek',
        shortLabel: 'Meja Proyek',
        location: 'Bengkel / Ladang • Sisi Kanan',
        accentClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
        description: 'Repositori proyek aktif, dokumen pekerjaan, dan papan tugas.',
      },
      'papan-taman': {
        id: 'bengkel__papan-taman',
        label: 'Papan Target',
        shortLabel: 'Papan Target',
        location: 'Halaman Bengkel • Sisi Kiri Jalur',
        accentClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
        description: 'Pencatatan target finansial, rencana kerja, dan milestone.',
      },
    },
  },
});

export const TERRITORY_LIST = Object.freeze([
  TERRITORIES.rumah,
  TERRITORIES.sekolah,
  TERRITORIES.pasar,
  TERRITORIES.taman,
  TERRITORIES.bengkel,
]);

export function getTerritoryConfig(territoryId) {
  return TERRITORIES[territoryId] || TERRITORIES.rumah;
}

/**
 * Mengembalikan seluruh metadata slot dari ke-4 teritori diindeks berdasarkan slotId penuh.
 */
export const ALL_SLOT_META = Object.freeze(
  TERRITORY_LIST.reduce((acc, territory) => {
    for (const baseKey of BASE_SLOT_KEYS) {
      const slot = territory.slots[baseKey];
      acc[slot.id] = {
        ...slot,
        name: slot.label,
        territoryId: territory.id,
        baseKey,
      };
    }
    return acc;
  }, {})
);

export function getSlotMetaById(slotId) {
  const roomDef = getRoomDefinition(slotId);
  if (roomDef) {
    return roomDef;
  }
  if (slotId === 'papan-spot') {
    return {
      id: 'papan-spot',
      name: 'Papan Info Spot Persinggahan',
      label: 'Papan Info Spot Persinggahan',
      location: 'Spot Persinggahan 3D • 0 Biaya DB',
      accentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
      description: 'Sematkan Pin Pribadi Anda di Spot Persinggahan ini sebagai jangkar memori lintas-rute.',
    };
  }
  return (
    ALL_SLOT_META[slotId] || {
      id: slotId,
      name: `Slot: ${slotId}`,
      label: `Slot: ${slotId}`,
      location: 'Rumah Memori 3D',
      accentClass: 'bg-slate-700/50 text-slate-200 border-slate-600',
      description: 'Slot penyimpanan tautan di dalam teritori.',
    }
  );
}
