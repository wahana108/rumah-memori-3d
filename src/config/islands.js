/**
 * Registrasi Modular Pulau Nusantara — Maks. 4 Konsep/Landmark per Pulau Aktif (Fase v1.6a).
 *
 * Prinsip desain:
 * - Menambah pulau baru di masa depan cukup menambah entri pada `ISLANDS_CONFIG`.
 * - Setiap pulau aktif dibatasi maksimal 4 konsep/landmark di 4 kuadran merata agar
 *   tampilan Peta Pulau 3D tetap lega, ringan, dan nyaman di desktop maupun HP.
 * - Seluruh 8/8 Pulau Nusantara kini aktif: `bali`, `jawa`, `kalimantan`, `sulawesi`,
 *   `nusa-tenggara`, `maluku`, `sumatra`, dan `papua` (Pulau Khusus Game — Fase v2.5, 0 kunci `public_boards`).
 * - Landmark koleksi (`balai-latihan`, `cinema`, `taman-lentera`, `hanggar-arcade`, `bengkel`)
 *   dan 4 Dunia Kosmos NTT (`ntt-roket`, `ntt-planet-alien`, `ntt-dataran-terbang`, `ntt-pangkalan-orbit`)
 *   membaca cache `getCachedPublicBoards()` & `getCachedCclCatalog()` (0 Read tambahan)
 *   serta mendukung 📌 Pin Pribadi Saya tanpa mengubah `firestore.rules`.
 */

import { getCachedCclCatalog, getCachedPublicBoards } from './rumah-store.js';
import {
  ECOSYSTEM_LINKS,
  buildFallbackCosmosLinks,
  buildFallbackDemoSlots,
  buildFallbackDimensionLinks,
  buildFallbackSpotLinks,
  buildFallbackSumatraLinks,
} from './demo-data.js';

export const DEFAULT_ISLAND_ID = 'bali';
export const MAX_LANDMARKS_PER_ISLAND = 4;

// Urutan melingkar 8 wilayah Nusantara (sisi kiri = next, sisi kanan = prev)
export const NUSANTARA_RING_ORDER = Object.freeze([
  'bali',
  'jawa',
  'sumatra',
  'kalimantan',
  'sulawesi',
  'maluku',
  'papua',
  'nusa-tenggara',
]);

// 4 Kuadran simetris & lega di sekitar Plaza Kompas pusat pulau
const QUADRANTS = Object.freeze({
  SW: Object.freeze({ x: -10.2, z: 9.2, direction: 'Barat Daya' }),
  SE: Object.freeze({ x: 10.2, z: 9.2, direction: 'Tenggara' }),
  NE: Object.freeze({ x: 10.2, z: -9.2, direction: 'Timur Laut' }),
  NW: Object.freeze({ x: -10.2, z: -9.2, direction: 'Barat Laut' }),
});

export const ISLANDS_CONFIG = Object.freeze({
  bali: Object.freeze({
    id: 'bali',
    name: 'Pulau Bali',
    shortName: 'Bali',
    emoji: '🏝️',
    status: 'active',
    badge: 'Pulau Aktif #1 • Fondasi & Keseharian',
    regionTag: 'Fondasi & Keseharian',
    description:
      'Pulau fondasi keseharian untuk Rumah Utama, Sekolah & InsightTest, Balai Latihan & Meditasi CCL, serta Pasar Ekosistem The Mother Earth Project.',
    accentHex: '#10b981',
    accentClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200',
    contourRotation: 0,
    contourScale: Object.freeze({ x: 1.0, z: 1.0 }),
    decorStyle: 'tropical-bali',
    palette: Object.freeze({
      skyHex: 0x93c5fd,
      fogHex: 0xbfdbfe,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0x166534,
      sunHex: 0xfffbeb,
      oceanHex: 0x0284c7,
      lagoonHex: 0x38bdf8,
      beachHex: 0xebd1a0,
      landHex: 0x5ea352,
      hillHex: 0x4d8f44,
      roadHex: 0xcbd5e1,
      treePrimaryHex: 0x2f855a,
      treeSecondaryHex: 0x48bb78,
      crystalHex: 0x38bdf8,
      accentHex: '#2dd4bf',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'rumah-utama',
        name: 'Rumah Utama',
        shortName: 'Rumah Utama',
        emoji: '🏡',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Rumah Standar / Demo Utama',
        description: 'Masuk ke ruang Rumah Standar / Demo Utama untuk catatan personal & MindMapper.',
        accentHex: '#10b981',
        roofHex: '#b45309',
        modelKind: 'rumah',
        requiredTheme: 'standar',
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({ type: 'territory', territoryId: 'rumah' }),
      }),
      Object.freeze({
        id: 'sekolah',
        name: 'Bangunan Sekolah',
        shortName: 'Sekolah',
        emoji: '📚',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Wilayah Sekolah & InsightTest',
        description: 'Ruang belajar, perpustakaan, serta akses cepat InsightTest (Tes & Sertifikasi).',
        accentHex: '#3b82f6',
        roofHex: '#1d4ed8',
        modelKind: 'sekolah',
        requiredTheme: 'standar',
        boardKey: 'bali-sekolah',
        boardAccentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
        cclCategories: Object.freeze(['E-Book', 'Playlist']),
        fallbackLinks: Object.freeze([
          Object.freeze({ ...ECOSYSTEM_LINKS.insighttest }),
          Object.freeze({ ...ECOSYSTEM_LINKS.cclEbook }),
          Object.freeze({ ...ECOSYSTEM_LINKS.cclPlaylist }),
        ]),
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({ type: 'facility', facilityId: 'bali-sekolah', territoryId: 'sekolah' }),
      }),
      Object.freeze({
        id: 'balai-latihan',
        name: 'Balai Latihan & Meditasi',
        shortName: 'Balai Latihan',
        emoji: '🧘',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Koleksi CCL Latihan & Fokus',
        description: 'Papan koleksi modul CCL Latihan, kebugaran, dan refleksi + Pin Pribadi Anda.',
        accentHex: '#14b8a6',
        roofHex: '#15803d',
        modelKind: 'balai',
        boardKey: 'bali-balai-latihan',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({ type: 'facility', facilityId: 'bali-balai-latihan', boardId: 'balai-latihan' }),
        boardAccentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
        cclCategories: Object.freeze(['Latihan', 'E-Book']),
        fallbackLinks: Object.freeze([
          Object.freeze({
            id: 'fallback-bali-latihan',
            title: 'CCL Latihan — Modul Latihan Harian',
            category: 'Latihan',
            description: 'Latihan terstruktur untuk fokus, refleksi, dan kebiasaan belajar harian.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan',
          }),
          Object.freeze({
            id: 'fallback-bali-ebook',
            title: 'E-Book Visi Neural Map (Panduan Ekosistem)',
            category: 'E-Book',
            description: 'Panduan interaktif Visi Neural Map untuk memahami peta memori ekosistem.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=visi-neural-map',
          }),
        ]),
      }),
      Object.freeze({
        id: 'pasar',
        name: 'Pasar Ekosistem',
        shortName: 'Pasar Ekosistem',
        emoji: '🏪',
        direction: QUADRANTS.SE.direction,
        subtitle: 'The Mother Earth Project',
        description: 'Etalase wilayah Pasar Ekosistem & The Mother Earth Project.',
        accentHex: '#f97316',
        roofHex: '#c2410c',
        modelKind: 'pasar',
        requiredTheme: 'standar',
        boardKey: 'bali-pasar',
        boardAccentClass: 'bg-orange-500/15 text-orange-200 border-orange-400/35',
        fallbackLinks: Object.freeze([
          Object.freeze({ ...ECOSYSTEM_LINKS.motherEarthMarket }),
          Object.freeze({ ...ECOSYSTEM_LINKS.mindmapper }),
        ]),
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({ type: 'facility', facilityId: 'bali-pasar', territoryId: 'pasar' }),
      }),
    ]),
  }),

  jawa: Object.freeze({
    id: 'jawa',
    name: 'Pulau Jawa & Perairan',
    shortName: 'Jawa',
    emoji: '🌊',
    status: 'active',
    badge: 'Pulau Aktif #2 • Samudra & Kedalaman',
    regionTag: 'Samudra & Kedalaman',
    description:
      'Poros maritim selatan yang menghimpun Rumah Perahu Laut, Tabung Bawah Air, Spot Dermaga, dan Spot Kapal Selam dalam satu wilayah laut.',
    accentHex: '#06b6d4',
    accentClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200',
    contourRotation: 0.24,
    contourScale: Object.freeze({ x: 1.12, z: 0.88 }),
    decorStyle: 'coastal-jawa',
    palette: Object.freeze({
      skyHex: 0x7dd3fc,
      fogHex: 0xbae6fd,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0x0f766e,
      sunHex: 0xfefce8,
      oceanHex: 0x0369a1,
      lagoonHex: 0x22d3ee,
      beachHex: 0xf3dca8,
      landHex: 0x4f9a78,
      hillHex: 0x3b7f64,
      roadHex: 0xdbeafe,
      treePrimaryHex: 0x0f766e,
      treeSecondaryHex: 0x14b8a6,
      crystalHex: 0x22d3ee,
      accentHex: '#22d3ee',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'perahu-laut',
        name: 'Rumah Perahu Laut',
        shortName: 'Perahu Laut',
        emoji: '⛵',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Tema Perahu Laut (Demo / Publik)',
        description: 'Masuk Rumah Demo Perahu Laut atau jelajahi rumah komunitas bertema Perahu Laut.',
        accentHex: '#06b6d4',
        roofHex: '#0e7490',
        modelKind: 'perahu',
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({ type: 'theme-picker', themeId: 'perahu-laut' }),
      }),
      Object.freeze({
        id: 'bawah-air',
        name: 'Tabung Bawah Air',
        shortName: 'Bawah Air',
        emoji: '🫧',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Tema Tabung Bawah Air',
        description: 'Menyelam menuju Rumah Demo Tabung Bawah Air atau pilihan rumah publik bertema serupa.',
        accentHex: '#14b8a6',
        roofHex: '#0f766e',
        modelKind: 'bawah-air',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({ type: 'theme-picker', themeId: 'bawah-air' }),
      }),
      Object.freeze({
        id: 'spot-dermaga',
        name: 'Spot Dermaga',
        shortName: 'Spot Dermaga',
        emoji: '⚓',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Spot Persinggahan Laut (0 DB)',
        description: 'Dermaga kayu & mercusuar pelayaran lintas rumah bertema laut.',
        accentHex: '#38bdf8',
        roofHex: '#0284c7',
        modelKind: 'dermaga',
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({ type: 'spot', spotId: 'spot-dermaga' }),
      }),
      Object.freeze({
        id: 'spot-kapal-selam',
        name: 'Spot Kapal Selam',
        shortName: 'Spot Kapal Selam',
        emoji: '🤿',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Spot Observasi Laut Dalam (0 DB)',
        description: 'Dek observasi perairan dalam untuk persinggahan & Pin Pribadi.',
        accentHex: '#2dd4bf',
        roofHex: '#115e59',
        modelKind: 'kapal-selam',
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({ type: 'spot', spotId: 'spot-kapal-selam' }),
      }),
    ]),
  }),

  kalimantan: Object.freeze({
    id: 'kalimantan',
    name: 'Pulau Kalimantan',
    shortName: 'Kalimantan',
    emoji: '🏔️',
    status: 'active',
    badge: 'Pulau Aktif #3 • Langit, Pegunungan & Bioskop',
    regionTag: 'Langit, Pegunungan & Bioskop',
    description:
      'Dataran tinggi rimba dan cakrawala untuk Rumah Balon Angkasa, Lorong Gua / Basement, Gedung Cinema / Teater, serta Spot Airship.',
    accentHex: '#8b5cf6',
    accentClass: 'border-violet-400/45 bg-violet-500/15 text-violet-200',
    contourRotation: -0.35,
    contourScale: Object.freeze({ x: 1.04, z: 1.08 }),
    decorStyle: 'highland-kalimantan',
    palette: Object.freeze({
      skyHex: 0xa5b4fc,
      fogHex: 0xc7d2fe,
      hemiSkyHex: 0xe0e7ff,
      hemiGroundHex: 0x1e3a2f,
      sunHex: 0xfef3c7,
      oceanHex: 0x0c4a6e,
      lagoonHex: 0x38bdf8,
      beachHex: 0xd8c39e,
      landHex: 0x3d7d4d,
      hillHex: 0x2f6840,
      roadHex: 0xcbd5e1,
      treePrimaryHex: 0x166534,
      treeSecondaryHex: 0x15803d,
      crystalHex: 0xa78bfa,
      accentHex: '#a78bfa',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'balon-angkasa',
        name: 'Rumah Balon Angkasa',
        shortName: 'Balon Angkasa',
        emoji: '🎈',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Tema Balon Angkasa',
        description: 'Terbang ke Rumah Demo Balon Angkasa atau jelajahi rumah komunitas bertema langit.',
        accentHex: '#38bdf8',
        roofHex: '#0284c7',
        modelKind: 'balon',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({ type: 'theme-picker', themeId: 'balon-angkasa' }),
      }),
      Object.freeze({
        id: 'gua-basement',
        name: 'Lorong Gua / Basement',
        shortName: 'Gua / Basement',
        emoji: '🪨',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Tema Lorong Gua Berpintu',
        description: 'Masuk ke Lorong Gua / Basement bertema kamar publik & brankas privat.',
        accentHex: '#f59e0b',
        roofHex: '#92400e',
        modelKind: 'gua',
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({ type: 'theme-picker', themeId: 'gua-basement' }),
      }),
      Object.freeze({
        id: 'cinema',
        name: 'Gedung Cinema / Teater',
        shortName: 'Gedung Cinema',
        emoji: '🎬',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Koleksi CCL Video & YouTube',
        description: 'Papan kurasi CCL Video, Playlist, & YouTube (putar langsung dalam frame) + Pin Pribadi.',
        accentHex: '#f43f5e',
        roofHex: '#be123c',
        modelKind: 'cinema',
        boardKey: 'kalimantan-cinema',
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({ type: 'collection-board', boardId: 'cinema' }),
        interior: Object.freeze({ templateId: 'interior-cinema', variant: 'cinema' }),
        boardAccentClass: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
        cclCategories: Object.freeze(['Video', 'Playlist']),
        fallbackLinks: Object.freeze([
          Object.freeze({
            id: 'fallback-kalimantan-video',
            title: 'CCL Video — Galeri Pembelajaran Visual',
            category: 'Video',
            description: 'Kumpulan tayangan visual dan materi ringkas ekosistem CCL.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video',
          }),
          Object.freeze({
            id: 'fallback-kalimantan-playlist',
            title: 'CCL Playlist — Kurasi Audio & Materi',
            category: 'Playlist',
            description: 'Daftar putar terkurasi untuk belajar sambil menyimak.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist',
          }),
        ]),
      }),
      Object.freeze({
        id: 'spot-airship',
        name: 'Spot Airship',
        shortName: 'Spot Airship',
        emoji: '🛩️',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Spot Jalur Udara (0 DB)',
        description: 'Dek pesawat udara di atas awan menuju jaringan Balon Angkasa & Gua.',
        accentHex: '#818cf8',
        roofHex: '#4f46e5',
        modelKind: 'airship',
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({ type: 'spot', spotId: 'spot-airship' }),
      }),
    ]),
  }),

  sulawesi: Object.freeze({
    id: 'sulawesi',
    name: 'Pulau Sulawesi',
    shortName: 'Sulawesi',
    emoji: '🎡',
    status: 'active',
    badge: 'Pulau Aktif #4 • Arena Bermain & Bengkel',
    regionTag: 'Arena Bermain & Bengkel',
    description:
      'Pusat kreativitas & permainan di jantung Nusantara untuk Taman Lentera, Hanggar Arcade Angkasa, Bengkel & Garasi, serta Pelabuhan Nusantara.',
    accentHex: '#f59e0b',
    accentClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200',
    contourRotation: 0.62,
    contourScale: Object.freeze({ x: 0.96, z: 1.06 }),
    decorStyle: 'arcade-sulawesi',
    palette: Object.freeze({
      skyHex: 0xfde68a,
      fogHex: 0xfef3c7,
      hemiSkyHex: 0xfef9c3,
      hemiGroundHex: 0x3f6212,
      sunHex: 0xfff7ed,
      oceanHex: 0x0284c7,
      lagoonHex: 0x38bdf8,
      beachHex: 0xf5d69b,
      landHex: 0x6b9e49,
      hillHex: 0x57833b,
      roadHex: 0xe2e8f0,
      treePrimaryHex: 0x4d7c0f,
      treeSecondaryHex: 0x65a30d,
      crystalHex: 0xfbbf24,
      accentHex: '#fbbf24',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'taman-lentera',
        name: 'Taman Lentera / Bermain',
        shortName: 'Taman Lentera',
        emoji: '🏮',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Koleksi CCL Lantern & Bermain',
        description: 'Papan koleksi aktivitas interaktif CCL Lantern & taman bermain memori + Pin Pribadi.',
        accentHex: '#f59e0b',
        roofHex: '#d97706',
        modelKind: 'lentera',
        boardKey: 'sulawesi-taman-lentera',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({ type: 'collection-board', boardId: 'taman-lentera' }),
        interior: Object.freeze({ templateId: 'interior-cinema', variant: 'lentera' }),
        boardAccentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
        cclCategories: Object.freeze(['Lantern']),
        fallbackLinks: Object.freeze([
          Object.freeze({
            id: 'fallback-sulawesi-lantern',
            title: 'CCL Lantern — Lentera Refleksi & Fokus',
            category: 'Lantern',
            description: 'Aktivitas reflektif & permainan cahaya ringan di ekosistem CCL.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern',
          }),
        ]),
      }),
      Object.freeze({
        id: 'hanggar-arcade',
        name: 'Hanggar Arcade Angkasa',
        shortName: 'Hanggar Arcade',
        emoji: '🕹️',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Koleksi Game Mandiri CCL',
        description: 'Papan koleksi mini-game CCL Gaming, Karang, & Konsep Baru (buka langsung di iframe) + Pin Pribadi.',
        accentHex: '#a855f7',
        roofHex: '#7e22ce',
        modelKind: 'arcade',
        boardKey: 'sulawesi-hanggar-arcade',
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({ type: 'collection-board', boardId: 'hanggar-arcade' }),
        interior: Object.freeze({ templateId: 'interior-cinema', variant: 'arcade' }),
        boardAccentClass: 'bg-purple-500/15 text-purple-200 border-purple-400/35',
        cclCategories: Object.freeze(['Game', 'Karang', 'Konsep Baru']),
        fallbackLinks: Object.freeze([
          Object.freeze({
            id: 'fallback-sulawesi-arcade',
            title: 'CCL Gaming Hub — Kumpulan Mini-Game Edukasi',
            category: 'Game',
            description: 'Portal mini-game interaktif CCL Gaming v2 yang dapat dimainkan langsung dalam frame.',
            url: 'https://ccl-gaming-v2.vercel.app/',
          }),
          Object.freeze({
            id: 'fallback-sulawesi-karang',
            title: 'CCL Karang — Ekosistem Terumbu & Ketahanan',
            category: 'Karang',
            description: 'Mini-game edukasi bertema terumbu karang dan ekosistem laut.',
            url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang',
          }),
        ]),
      }),
      Object.freeze({
        id: 'bengkel',
        name: 'Bengkel & Garasi',
        shortName: 'Bengkel & Garasi',
        emoji: '🛠️',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Referensi Rambu & Otomotif',
        description: 'Papan koleksi rambu lalu lintas, otomotif, & proyek teknis + Pin Pribadi Anda.',
        accentHex: '#f97316',
        roofHex: '#9a3412',
        modelKind: 'bengkel',
        boardKey: 'sulawesi-bengkel',
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({ type: 'facility', facilityId: 'sulawesi-bengkel', boardId: 'bengkel' }),
        boardAccentClass: 'bg-orange-500/15 text-orange-200 border-orange-400/35',
        cclCategories: Object.freeze(['Konsep Baru']),
        cclKeywords: Object.freeze(['bengkel', 'garasi', 'rambu', 'otomotif', 'mobil', 'motor', 'teknik']),
        fallbackLinks: Object.freeze([
          Object.freeze({
            id: 'fallback-sulawesi-bengkel-rambu',
            title: 'Referensi Rambu Lalu Lintas Indonesia (Wikipedia)',
            category: 'Referensi',
            description: 'Panduan cepat arti rambu peringatan, larangan, perintah, dan petunjuk jalan.',
            url: 'https://id.wikipedia.org/wiki/Rambu_lalu_lintas',
          }),
          Object.freeze({
            id: 'fallback-sulawesi-bengkel-ccl',
            title: 'CCL Konsep Baru — Eksperimen & Modul Teknis',
            category: 'Konsep Baru',
            description: 'Ruang eksperimen & modul terbaru dari portal CCL.',
            url: 'https://ccl-gaming-v2.vercel.app/games',
          }),
        ]),
      }),
      Object.freeze({
        id: 'pelabuhan-sulawesi',
        name: 'Pelabuhan Nusantara',
        shortName: 'Pelabuhan Nusantara',
        emoji: '⚓',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Spot Dermaga & Mercusuar (0 DB)',
        description: 'Gerbang pelayaran Nusantara yang langsung menghubungkan Pulau Sulawesi ke Spot Dermaga & Mercusuar.',
        accentHex: '#0ea5e9',
        roofHex: '#0369a1',
        modelKind: 'pelabuhan',
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({ type: 'spot', spotId: 'spot-dermaga' }),
      }),
    ]),
  }),

  // Pulau Aktif #5 — Kepulauan Nusa Tenggara (Format Gugusan 4 Pulau Kosmos Terpisah Air Laut — Fase v2.1)
  'nusa-tenggara': Object.freeze({
    id: 'nusa-tenggara',
    name: 'Kepulauan Nusa Tenggara',
    shortName: 'Nusa Tenggara',
    emoji: '🌌',
    status: 'active',
    badge: 'Pulau Aktif #5 • Gugusan 4 Pulau Kosmos & Dataran Terbang',
    regionTag: 'Gugusan Kosmos & Dataran Terbang',
    description:
      'Gugusan 4 pulau kecil terpisah hamparan laut bintang menuju Wahana Roket & Pesawat Luar Angkasa, Planet Alien Bioluminesens, Dataran Terbang Melayang (Avatar / Asgardian), dan Pangkalan Orbit Nusantara.',
    accentHex: '#e879f9',
    accentClass: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200',
    layoutMode: 'archipelago-4',
    contourRotation: 0,
    contourScale: Object.freeze({ x: 1.0, z: 1.0 }),
    decorStyle: 'cosmos-ntt',
    palette: Object.freeze({
      skyHex: 0x172554,
      fogHex: 0x1e1b4b,
      hemiSkyHex: 0xc4b5fd,
      hemiGroundHex: 0x0f172a,
      sunHex: 0xfef3c7,
      oceanHex: 0x082f49,
      lagoonHex: 0x38bdf8,
      beachHex: 0x94a3b8,
      landHex: 0x312e81,
      hillHex: 0x4c1d95,
      roadHex: 0xc084fc,
      treePrimaryHex: 0x0d9488,
      treeSecondaryHex: 0x38bdf8,
      crystalHex: 0xe879f9,
      accentHex: '#e879f9',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'ntt-roket',
        name: 'Wahana Roket & Antariksa',
        shortName: 'Wahana Roket',
        emoji: '🚀',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Landasan Peluncuran & Pesawat Antariksa',
        description:
          'Landasan peluncuran kosmos skala penuh dengan menara baja, roket siap luncur, Papan Misi, Loker Log Astronot, & Jalur Inspeksi 360°.',
        accentHex: '#fb923c',
        roofHex: '#ea580c',
        modelKind: 'cosmos-roket',
        boardKey: 'ntt-roket',
        boardAccentClass: 'bg-orange-500/15 text-orange-200 border-orange-400/35',
        isletLandHex: 0x475569,
        isletBeachHex: 0x94a3b8,
        isletLagoonHex: 0x38bdf8,
        quadrantPos: Object.freeze({ x: -12.6, z: 10.6, direction: 'Barat Daya' }),
        action: Object.freeze({ type: 'cosmos', cosmosId: 'ntt-roket' }),
      }),
      Object.freeze({
        id: 'ntt-planet-alien',
        name: 'Planet Alien',
        shortName: 'Planet Alien',
        emoji: '👽',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Kawah Eksotis & Kristal Bioluminesens',
        description:
          'Permukaan planet asing berkawah ungu-toska dengan flora bercahaya, planet cincin raksasa di langit, Monolit Riset Alien, & Jalur Eksplorasi 360°.',
        accentHex: '#2dd4bf',
        roofHex: '#7e22ce',
        modelKind: 'cosmos-alien',
        boardKey: 'ntt-planet-alien',
        boardAccentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
        isletLandHex: 0x4c1d95,
        isletBeachHex: 0x6d28d9,
        isletLagoonHex: 0x2dd4bf,
        quadrantPos: Object.freeze({ x: 12.6, z: 10.6, direction: 'Tenggara' }),
        action: Object.freeze({ type: 'cosmos', cosmosId: 'ntt-planet-alien' }),
      }),
      Object.freeze({
        id: 'ntt-dataran-terbang',
        name: 'Dataran Terbang Melayang',
        shortName: 'Dataran Terbang',
        emoji: '🏝️',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Teras Langit Avatar / Asgardian',
        description:
          'Dataran datar megah yang melayang di awan kosmos dengan pilar keemasan, batuan melayang, aliran cahaya, & Jembatan Cincin Energi 360°.',
        accentHex: '#facc15',
        roofHex: '#ca8a04',
        modelKind: 'cosmos-dataran',
        boardKey: 'ntt-dataran-terbang',
        boardAccentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
        isletLandHex: 0x15803d,
        isletBeachHex: 0xd97706,
        isletLagoonHex: 0xfacc15,
        quadrantPos: Object.freeze({ x: -12.6, z: -10.6, direction: 'Barat Laut' }),
        action: Object.freeze({ type: 'cosmos', cosmosId: 'ntt-dataran-terbang' }),
      }),
      Object.freeze({
        id: 'ntt-pangkalan-orbit',
        name: 'Pangkalan Orbit Nusantara',
        shortName: 'Pangkalan Orbit',
        emoji: '🛰️',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Stasiun Kubah & Panel Surya Orbit',
        description:
          'Stasiun antariksa publik skala penuh di ruang hampa dengan panorama Bumi, kubah komando, sayap panel surya besar, & Jalur EVA 360°.',
        accentHex: '#38bdf8',
        roofHex: '#0284c7',
        modelKind: 'cosmos-orbit',
        boardKey: 'ntt-pangkalan-orbit',
        boardAccentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
        isletLandHex: 0x1e293b,
        isletBeachHex: 0x64748b,
        isletLagoonHex: 0x38bdf8,
        quadrantPos: Object.freeze({ x: 12.6, z: -10.6, direction: 'Timur Laut' }),
        action: Object.freeze({ type: 'cosmos', cosmosId: 'ntt-pangkalan-orbit' }),
      }),
    ]),
  }),

  maluku: Object.freeze({
    id: 'maluku',
    name: 'Pulau Maluku',
    shortName: 'Maluku',
    emoji: '✨',
    status: 'active',
    badge: 'Pulau Aktif #6',
    regionTag: 'Panca Dimensi Elemen & Galaksi Andromeda',
    description:
      'Gugusan 5 pulau mistis terpisah di perairan timur Nusantara: 4 penjuru elemen (Tanah, Air, Api, Angin) mengitari pusaran Eter / Galaksi Spiral Andromeda dengan 5 dataran terbang terpisah & portal langit berotasi acak.',
    contourRotation: 0,
    contourScale: Object.freeze({ x: 1.0, z: 1.0 }),
    layoutMode: 'elements-5',
    decorStyle: 'maluku-elements',
    palette: Object.freeze({
      skyHex: 0x090b1f,
      fogHex: 0x15183a,
      hemiSkyHex: 0xc4b5fd,
      hemiGroundHex: 0x1e1b4b,
      sunHex: 0xfef3c7,
      oceanHex: 0x061b33,
      lagoonHex: 0x818cf8,
      beachHex: 0x64748b,
      landHex: 0x1e293b,
      hillHex: 0x312e81,
      roadHex: 0xa78bfa,
      treePrimaryHex: 0x0d9488,
      treeSecondaryHex: 0x38bdf8,
      crystalHex: 0xc084fc,
      accentHex: '#a78bfa',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'maluku-tanah',
        name: 'Dimensi Tanah',
        shortName: 'Dimensi Tanah',
        emoji: '🪨',
        direction: 'Utara',
        subtitle: 'Ngarai Batu & Akar Kristal 360°',
        description:
          'Dimensi langit kubah batu berlapis & kristal bumi dengan 5 dataran terbang terpisah, Monolit Prasasti, lambang astral, & 5 portal langit berotasi.',
        accentHex: '#d97706',
        roofHex: '#92400e',
        modelKind: 'dim-tanah',
        boardKey: 'maluku-tanah',
        boardAccentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
        isletLandHex: 0x78350f,
        isletBeachHex: 0xb45309,
        isletLagoonHex: 0xf59e0b,
        quadrantPos: Object.freeze({ x: 0, z: -15.4, direction: 'Utara' }),
        action: Object.freeze({ type: 'dimension', dimensionId: 'maluku-tanah' }),
      }),
      Object.freeze({
        id: 'maluku-air',
        name: 'Dimensi Air',
        shortName: 'Dimensi Air',
        emoji: '💧',
        direction: 'Timur',
        subtitle: 'Langit Bawah Air & Berkas Cahaya 360°',
        description:
          'Dimensi biru-toska menyeluruh serasa berada di dalam air dengan gelembung naik, Pilar Tirta Kaca, 5 dataran terbang terpisah, & portal langit acak.',
        accentHex: '#22d3ee',
        roofHex: '#0284c7',
        modelKind: 'dim-air',
        boardKey: 'maluku-air',
        boardAccentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
        isletLandHex: 0x0e7490,
        isletBeachHex: 0x06b6d4,
        isletLagoonHex: 0x22d3ee,
        quadrantPos: Object.freeze({ x: 15.8, z: 0, direction: 'Timur' }),
        action: Object.freeze({ type: 'dimension', dimensionId: 'maluku-air' }),
      }),
      Object.freeze({
        id: 'maluku-api',
        name: 'Dimensi Api',
        shortName: 'Dimensi Api',
        emoji: '🔥',
        direction: 'Selatan',
        subtitle: 'Jantung Bintang & Bara Kosmos 360°',
        description:
          'Dimensi merah-jingga-obsidian berpendar seperti jantung bintang dengan bara api melayang, Piramida Obor Abadi, & 5 dataran terbang terpisah.',
        accentHex: '#fb7185',
        roofHex: '#dc2626',
        modelKind: 'dim-api',
        boardKey: 'maluku-api',
        boardAccentClass: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
        isletLandHex: 0x7f1d1d,
        isletBeachHex: 0xc2410c,
        isletLagoonHex: 0xf97316,
        quadrantPos: Object.freeze({ x: 0, z: 15.4, direction: 'Selatan' }),
        action: Object.freeze({ type: 'dimension', dimensionId: 'maluku-api' }),
      }),
      Object.freeze({
        id: 'maluku-angin',
        name: 'Dimensi Angin',
        shortName: 'Dimensi Angin',
        emoji: '💨',
        direction: 'Barat',
        subtitle: 'Pusaran Awan Perak & Arus Udara 360°',
        description:
          'Dimensi langit pusaran awan putih-perak 360° dengan hembusan angin lembut, Gerbang Kincir Cahaya, 5 dataran terbang terpisah, & lambang astral.',
        accentHex: '#e2e8f0',
        roofHex: '#38bdf8',
        modelKind: 'dim-angin',
        boardKey: 'maluku-angin',
        boardAccentClass: 'bg-slate-400/15 text-slate-100 border-slate-300/35',
        isletLandHex: 0x475569,
        isletBeachHex: 0x94a3b8,
        isletLagoonHex: 0xbae6fd,
        quadrantPos: Object.freeze({ x: -15.8, z: 0, direction: 'Barat' }),
        action: Object.freeze({ type: 'dimension', dimensionId: 'maluku-angin' }),
      }),
      Object.freeze({
        id: 'maluku-eter',
        name: 'Dimensi Eter (Andromeda)',
        shortName: 'Dimensi Eter',
        emoji: '🌌',
        direction: 'Pusat',
        subtitle: 'Galaksi Spiral Andromeda & Akasa 360°',
        description:
          'Dimensi kosmos akasa dengan Galaksi Spiral Andromeda besar di puncak langit, nebula berkerlip, Cincin Kosmos Tengah, & 5 dataran terbang terpisah.',
        accentHex: '#c084fc',
        roofHex: '#7c3aed',
        modelKind: 'dim-eter',
        boardKey: 'maluku-eter',
        boardAccentClass: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
        isletLandHex: 0x3b0764,
        isletBeachHex: 0x6d28d9,
        isletLagoonHex: 0xc084fc,
        quadrantPos: Object.freeze({ x: 0, z: 0, direction: 'Pusat' }),
        action: Object.freeze({ type: 'dimension', dimensionId: 'maluku-eter' }),
      }),
    ]),
  }),

  // Pulau Aktif #7 — Pulau Sumatra (4 Varian Rumah Memori Baru — Fase v2.4)
  sumatra: Object.freeze({
    id: 'sumatra',
    name: 'Pulau Sumatra',
    shortName: 'Sumatra',
    emoji: '🌿',
    status: 'active',
    badge: 'Pulau Aktif #7 • 4 Varian Rumah Memori Nusantara',
    regionTag: '4 Varian Rumah Memori Nusantara',
    description:
      'Etalase 4 arsitektur Rumah Memori terbaru: Komplek Pertanian (Sawah & Kebun), Rumah Pusat Kota Teknologi, Kabin Pegunungan Pinus, dan Rumah Oasis Gurun — seluruh model juga dapat dipilih untuk rumah pribadi Anda.',
    accentHex: '#84cc16',
    accentClass: 'border-lime-400/45 bg-lime-500/15 text-lime-200',
    contourRotation: -0.52,
    contourScale: Object.freeze({ x: 1.14, z: 0.92 }),
    decorStyle: 'sumatra-biomes',
    palette: Object.freeze({
      skyHex: 0x86efac,
      fogHex: 0xd9f99d,
      hemiSkyHex: 0xecfccb,
      hemiGroundHex: 0x365314,
      sunHex: 0xfffbeb,
      oceanHex: 0x0369a1,
      lagoonHex: 0x2dd4bf,
      beachHex: 0xead099,
      landHex: 0x5c9b47,
      hillHex: 0x457d36,
      roadHex: 0xd6d3d1,
      treePrimaryHex: 0x15803d,
      treeSecondaryHex: 0x65a30d,
      crystalHex: 0x84cc16,
      accentHex: '#a3e635',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'sumatra-sawah-kebun',
        name: 'Komplek Pertanian (Sawah & Kebun)',
        shortName: 'Sawah & Kebun',
        emoji: '🌾',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Showcase Rumah Sawah & Kebun • Papan Publik',
        description:
          'Rumah agraria Nusantara dengan lumbung kayu, petak sawah terasering, kebun sayur, parit irigasi, & Papan Publik Pertanian.',
        accentHex: '#84cc16',
        roofHex: '#a16207',
        modelKind: 'sumatra-sawah',
        boardKey: 'sumatra-pertanian',
        boardAccentClass: 'bg-lime-500/15 text-lime-200 border-lime-400/35',
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({
          type: 'house-showcase',
          themeId: 'standar',
          houseModel: 'sawah-kebun',
          boardKey: 'sumatra-pertanian',
        }),
      }),
      Object.freeze({
        id: 'sumatra-kota-teknologi',
        name: 'Rumah Pusat Kota Teknologi',
        shortName: 'Kota Teknologi',
        emoji: '🏙️',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Showcase Kota Teknologi • Papan Publik',
        description:
          'Rumah modern-futuristik berfasad kaca-baja & aksen cyan di tengah siluet pencakar langit, terhubung ke Papan Publik Teknologi.',
        accentHex: '#22d3ee',
        roofHex: '#0f172a',
        modelKind: 'sumatra-tech',
        boardKey: 'sumatra-kota-teknologi',
        boardAccentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({
          type: 'house-showcase',
          themeId: 'standar',
          houseModel: 'kota-teknologi',
          boardKey: 'sumatra-kota-teknologi',
        }),
      }),
      Object.freeze({
        id: 'sumatra-kabin-pegunungan',
        name: 'Kabin Pegunungan Pinus',
        shortName: 'Kabin Pegunungan',
        emoji: '🏔️',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Showcase Kabin Pegunungan (Rumah Demo)',
        description:
          'Kabin kayu log chalet beratap curam di tengah hutan pinus sejuk & bebatuan pegunungan (memakai papan Rumah Demo).',
        accentHex: '#10b981',
        roofHex: '#334155',
        modelKind: 'sumatra-cabin',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({
          type: 'house-showcase',
          themeId: 'standar',
          houseModel: 'kabin-pegunungan',
        }),
      }),
      Object.freeze({
        id: 'sumatra-oasis-gurun',
        name: 'Rumah Oasis Gurun',
        shortName: 'Oasis Gurun',
        emoji: '🏜️',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Showcase Oasis Gurun (Rumah Demo)',
        description:
          'Rumah kubah batu pasir & terakota dengan kolam oasis biru jernih, pohon palem, & hamparan bukit pasir (memakai papan Rumah Demo).',
        accentHex: '#f59e0b',
        roofHex: '#b45309',
        modelKind: 'sumatra-oasis',
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({
          type: 'house-showcase',
          themeId: 'standar',
          houseModel: 'oasis-gurun',
        }),
      }),
    ]),
  }),
  // Pulau Aktif #8 — Pulau Papua (Pulau Khusus Game — Melengkapi 8/8 Pulau Nusantara, 0 kunci public_boards — Fase v2.5)
  papua: Object.freeze({
    id: 'papua',
    name: 'Pulau Papua',
    shortName: 'Papua',
    emoji: '🗻',
    status: 'active',
    badge: 'Pulau Aktif #8 • Pulau Khusus Game & 13 Anomali',
    regionTag: 'Pulau Khusus Game & 13 Anomali',
    description:
      'Bentang pegunungan mistis & kawah purba di ujung timur Nusantara sebagai Pulau Khusus Game: Monumen Perburuan 13 Benda Anomali (terbuka) serta 3 wilayah misteri bersegel (Benteng Void Hunter, Dimensi Neraka, & Dimensi Surga). 0 slot papan publik & 0 biaya DB.',
    accentHex: '#fb7185',
    accentClass: 'border-rose-400/45 bg-rose-500/15 text-rose-200',
    layoutMode: 'papua-game',
    contourRotation: 0.16,
    contourScale: Object.freeze({ x: 1.15, z: 0.94 }),
    decorStyle: 'papua-mystic',
    palette: Object.freeze({
      skyHex: 0x0f172a,
      fogHex: 0x132238,
      hemiSkyHex: 0x5eead4,
      hemiGroundHex: 0x0f2922,
      sunHex: 0xfef3c7,
      oceanHex: 0x082032,
      lagoonHex: 0x14b8a6,
      beachHex: 0x475569,
      landHex: 0x1e3a34,
      hillHex: 0x132a26,
      roadHex: 0x334155,
      treePrimaryHex: 0x0f766e,
      treeSecondaryHex: 0x115e59,
      crystalHex: 0x2dd4bf,
      accentHex: '#2dd4bf',
    }),
    landmarks: Object.freeze([
      Object.freeze({
        id: 'papua-monumen',
        name: 'Monumen Perburuan 13 Anomali',
        shortName: 'Monumen Anomali',
        emoji: '🧭',
        direction: QUADRANTS.SW.direction,
        subtitle: 'Terbuka • Plaza 13 Pilar Relik & Altar',
        description:
          'Masuk ke plaza batu purba Monumen Papua untuk memantau progres 13 Pilar Relik Anomali, mengatur perburuan visual, dan membuka gerbang menuju tantangan bos.',
        accentHex: '#2dd4bf',
        roofHex: '#0f766e',
        modelKind: 'papua-monumen',
        locked: false,
        quadrantPos: QUADRANTS.SW,
        action: Object.freeze({ type: 'papua-monument', gameId: 'papua-monumen' }),
      }),
      Object.freeze({
        id: 'papua-benteng-hunter',
        name: 'Benteng Void Hunter',
        shortName: 'Benteng Hunter',
        emoji: '🎭',
        direction: QUADRANTS.NE.direction,
        subtitle: 'Terkunci • Butuh 13 Anomali + Harta Karun',
        description:
          'Gerbang benteng obsidian bersegel yang baru terbuka setelah menyelesaikan Tahap 1 (13 Anomali) & Tahap 2 (Peti Harta Karun) — menjadi arena pelarian utama di v2.6.',
        accentHex: '#10b981',
        roofHex: '#064e3b',
        modelKind: 'papua-benteng',
        locked: true,
        lockKind: 'void-hunter',
        quadrantPos: QUADRANTS.NE,
        action: Object.freeze({
          type: 'papua-locked',
          lockKind: 'void-hunter',
          landmarkId: 'papua-benteng-hunter',
        }),
      }),
      Object.freeze({
        id: 'papua-dimensi-neraka',
        name: 'Dimensi Neraka — Labirin Bara',
        shortName: 'Dimensi Neraka',
        emoji: '🔥',
        direction: QUADRANTS.SE.direction,
        subtitle: 'Terkunci • Muncul Acak di Pelarian Hunter',
        description:
          'Kawah bara tersegel yang tidak dapat dikunjungi langsung — hanya terbuka secara tak terduga di dalam pelarian Void Hunter.',
        accentHex: '#f43f5e',
        roofHex: '#9f1239',
        modelKind: 'papua-neraka',
        locked: true,
        lockKind: 'neraka',
        quadrantPos: QUADRANTS.SE,
        action: Object.freeze({
          type: 'papua-locked',
          lockKind: 'neraka',
          landmarkId: 'papua-dimensi-neraka',
        }),
      }),
      Object.freeze({
        id: 'papua-dimensi-surga',
        name: 'Dimensi Surga — Suaka Cahaya',
        shortName: 'Dimensi Surga',
        emoji: '✨',
        direction: QUADRANTS.NW.direction,
        subtitle: 'Terkunci • Jalan Terang di Permainan Hunter',
        description:
          'Kubah cahaya suaka tersegel yang tidak dapat dikunjungi langsung — hanya terbuka secara kebetulan sebagai jalan terang di dalam permainan Void Hunter.',
        accentHex: '#fbbf24',
        roofHex: '#d97706',
        modelKind: 'papua-surga',
        locked: true,
        lockKind: 'surga',
        quadrantPos: QUADRANTS.NW,
        action: Object.freeze({
          type: 'papua-locked',
          lockKind: 'surga',
          landmarkId: 'papua-dimensi-surga',
        }),
      }),
    ]),
  }),
});

export const ALL_ISLANDS_LIST = Object.freeze([
  ISLANDS_CONFIG.bali,
  ISLANDS_CONFIG.jawa,
  ISLANDS_CONFIG.kalimantan,
  ISLANDS_CONFIG.sulawesi,
  ISLANDS_CONFIG['nusa-tenggara'],
  ISLANDS_CONFIG.maluku,
  ISLANDS_CONFIG.sumatra,
  ISLANDS_CONFIG.papua,
]);

export const ACTIVE_ISLANDS_LIST = Object.freeze(
  ALL_ISLANDS_LIST.filter((island) => island.status === 'active')
);

export const ACTIVE_ISLAND_IDS = Object.freeze(ACTIVE_ISLANDS_LIST.map((island) => island.id));

export function isValidActiveIslandId(rawId) {
  const clean = String(rawId || '').trim().toLowerCase();
  return Boolean(clean && ISLANDS_CONFIG[clean]?.status === 'active');
}

export function normalizeActiveIslandId(rawId) {
  const clean = String(rawId || '').trim().toLowerCase();
  return isValidActiveIslandId(clean) ? clean : DEFAULT_ISLAND_ID;
}

export function getIslandConfig(rawId) {
  const clean = String(rawId || '').trim().toLowerCase();
  return ISLANDS_CONFIG[clean] || ISLANDS_CONFIG[DEFAULT_ISLAND_ID];
}

export function getActiveIslandConfig(rawId) {
  return ISLANDS_CONFIG[normalizeActiveIslandId(rawId)];
}

/**
 * Mengembalikan 2 pulau tetangga melingkar berdasarkan `NUSANTARA_RING_ORDER`:
 * - `next`: pulau sebelah kiri / selanjutnya dalam putaran (mis. bali -> jawa -> sumatra -> ... -> bali)
 * - `prev`: pulau sebelah kanan / sebelumnya dalam putaran (mis. bali -> nusa-tenggara -> papua -> ...)
 */
export function getNeighborIslands(islandId) {
  const clean = String(islandId || '').trim().toLowerCase();
  const idx = NUSANTARA_RING_ORDER.indexOf(clean);
  const safeIdx = idx >= 0 ? idx : 0;
  const len = NUSANTARA_RING_ORDER.length;
  const nextId = NUSANTARA_RING_ORDER[(safeIdx + 1) % len];
  const prevId = NUSANTARA_RING_ORDER[(safeIdx - 1 + len) % len];
  return {
    next: ISLANDS_CONFIG[nextId],
    prev: ISLANDS_CONFIG[prevId],
  };
}

/**
 * Mencari pulau berstatus aktif terdekat searah putaran (`next` atau `prev`)
 * dari suatu pulau (sangat berguna saat pengguna mengklik pulau cadangan yang belum dipetakan).
 */
export function getNextActiveIsland(fromIslandId, direction = 'next') {
  const clean = String(fromIslandId || '').trim().toLowerCase();
  const idx = NUSANTARA_RING_ORDER.indexOf(clean);
  const safeIdx = idx >= 0 ? idx : 0;
  const len = NUSANTARA_RING_ORDER.length;
  const step = direction === 'prev' ? -1 : 1;

  for (let offset = 1; offset <= len; offset += 1) {
    const candidateId = NUSANTARA_RING_ORDER[(safeIdx + step * offset + len) % len];
    const cfg = ISLANDS_CONFIG[candidateId];
    if (cfg?.status === 'active') {
      return cfg;
    }
  }
  return ISLANDS_CONFIG[DEFAULT_ISLAND_ID];
}

// Daftar 7 fasilitas publik standar yang dapat dikelola langsung oleh Admin di `system_config/public_boards`
const STANDARD_PUBLIC_BOARD_SPEC = Object.freeze([
  { boardKey: 'bali-sekolah', islandId: 'bali', landmarkId: 'sekolah', territoryId: 'sekolah' },
  { boardKey: 'bali-balai-latihan', islandId: 'bali', landmarkId: 'balai-latihan', territoryId: '' },
  { boardKey: 'bali-pasar', islandId: 'bali', landmarkId: 'pasar', territoryId: 'pasar' },
  { boardKey: 'kalimantan-cinema', islandId: 'kalimantan', landmarkId: 'cinema', territoryId: '' },
  { boardKey: 'sulawesi-taman-lentera', islandId: 'sulawesi', landmarkId: 'taman-lentera', territoryId: '' },
  { boardKey: 'sulawesi-hanggar-arcade', islandId: 'sulawesi', landmarkId: 'hanggar-arcade', territoryId: '' },
  { boardKey: 'sulawesi-bengkel', islandId: 'sulawesi', landmarkId: 'bengkel', territoryId: '' },
]);

export const PUBLIC_FACILITY_BOARDS = Object.freeze(
  STANDARD_PUBLIC_BOARD_SPEC.map((spec) => {
    const island = ISLANDS_CONFIG[spec.islandId];
    const landmark = island?.landmarks?.find((lm) => lm.id === spec.landmarkId);
    return Object.freeze({
      boardKey: spec.boardKey,
      islandId: spec.islandId,
      islandName: island?.name || spec.islandId,
      islandShortName: island?.shortName || spec.islandId,
      landmarkId: spec.landmarkId,
      territoryId: spec.territoryId || '',
      landmark,
      island,
      name: landmark?.name || spec.boardKey,
      shortName: landmark?.shortName || spec.boardKey,
      emoji: landmark?.emoji || '🏛️',
      direction: landmark?.direction || '',
      subtitle: landmark?.subtitle || '',
      description: landmark?.description || '',
      accentClass:
        landmark?.boardAccentClass || 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    });
  })
);

export function getPublicFacilityBoardMeta(boardKey) {
  const clean = String(boardKey || '').trim().toLowerCase();
  return PUBLIC_FACILITY_BOARDS.find((item) => item.boardKey === clean) || null;
}

export function getPublicFacilityBoardByTerritory(territoryId) {
  const clean = String(territoryId || '').trim().toLowerCase();
  return PUBLIC_FACILITY_BOARDS.find((item) => item.territoryId === clean) || null;
}

export function hasCustomPublicBoard(boardKey) {
  const clean = String(boardKey || '').trim().toLowerCase();
  if (!clean) return false;
  const boards = getCachedPublicBoards()?.boards || {};
  return Object.prototype.hasOwnProperty.call(boards, clean);
}

/**
 * Mengambil tautan koleksi untuk landmark papan/rak pulau atau fasilitas publik:
 * 1. Jika Admin sudah menyimpan entri khusus di `system_config/public_boards` untuk `boardKey`
 *    (termasuk daftar kosong yang sengaja dikosongkan Admin), gunakan daftar tersebut.
 * 2. Jika belum dikustomisasi Admin, baca cache Katalog CCL Admin (`getCachedCclCatalog()`, 0 Read tambahan)
 *    lalu fallback ke daftar bawaan ekosistem tanpa menampilkan tautan kosong/mati.
 */
export function resolveLandmarkCollectionLinks(landmark, { boardKey = '' } = {}) {
  if (!landmark && !boardKey) return [];

  const effectiveBoardKey = String(boardKey || landmark?.boardKey || '')
    .trim()
    .toLowerCase();

  if (effectiveBoardKey) {
    const cachedBoards = getCachedPublicBoards()?.boards || {};
    if (Object.prototype.hasOwnProperty.call(cachedBoards, effectiveBoardKey)) {
      const adminList = Array.isArray(cachedBoards[effectiveBoardKey])
        ? cachedBoards[effectiveBoardKey]
        : [];
      return adminList
        .filter((item) => item && item.title && item.url)
        .map((item) => ({
          id: item.id,
          title: item.title,
          url: item.url,
          description: item.note || '',
          note: item.note || '',
          category: 'Kurasi Admin',
        }));
    }
  }

  const targetLandmark = landmark || getPublicFacilityBoardMeta(effectiveBoardKey)?.landmark;
  if (!targetLandmark) return [];

  const catalogItems = getCachedCclCatalog()?.items || [];
  const allowedCats = Array.isArray(targetLandmark.cclCategories) ? targetLandmark.cclCategories : [];
  const keywords = Array.isArray(targetLandmark.cclKeywords) ? targetLandmark.cclKeywords : [];

  const matchedFromCatalog = [];
  const seenUrls = new Set();

  if (catalogItems.length > 0 && (allowedCats.length > 0 || keywords.length > 0)) {
    for (const item of catalogItems) {
      if (!item?.title || !item?.url) continue;
      const catMatch = allowedCats.includes(item.category);
      const kwMatch =
        keywords.length > 0 &&
        keywords.some((kw) =>
          `${item.title || ''} ${item.note || ''} ${item.url || ''}`
            .toLowerCase()
            .includes(String(kw).toLowerCase())
        );

      if (keywords.length > 0 ? kwMatch || catMatch : catMatch) {
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          matchedFromCatalog.push({
            id: item.id,
            title: item.title,
            category: item.category,
            description: item.note || '',
            note: item.note || '',
            url: item.url,
          });
        }
      }
    }
  }

  if (matchedFromCatalog.length > 0) {
    return matchedFromCatalog;
  }

  return Array.isArray(targetLandmark.fallbackLinks)
    ? targetLandmark.fallbackLinks
        .filter((item) => item && item.title && item.url)
        .map((item) => ({
          ...item,
          note: item.note || item.description || '',
        }))
    : [];
}

export const DEMO_HOUSE_BOARDS = Object.freeze([
  Object.freeze({
    boardKey: 'demo-papan-taman',
    slotId: 'papan-taman',
    aliases: Object.freeze(['papan-taman']),
    name: 'Papan Informasi Taman (Demo)',
    shortName: 'Papan Taman',
    emoji: '📋',
    location: 'Rumah Demo • Halaman Depan / Log Stasiun',
    description:
      'Papan pengumuman publik utama Rumah Demo lintas 6 tema (Standar, Laut, Bawah Air, Balon, Gua, Luar Angkasa).',
    accentClass: 'bg-purple-500/15 text-purple-200 border-purple-400/35',
    footprintBoardId: 'house-demo',
  }),
  Object.freeze({
    boardKey: 'demo-rak-utama',
    slotId: 'rak-utama',
    aliases: Object.freeze(['rak-utama']),
    name: 'Rak Buku Utama (Demo)',
    shortName: 'Rak Utama',
    emoji: '📚',
    location: 'Rumah Demo • Ruang Dalam / Rak Orbit',
    description:
      'Rak koleksi utama Rumah Demo berisi bacaan ekosistem, E-Book CCL, MindMapper, & tautan kurasi Admin.',
    accentClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
    footprintBoardId: 'facility-demo-rak-utama',
  }),
  Object.freeze({
    boardKey: 'demo-meja-tamu',
    slotId: 'meja-kerja',
    aliases: Object.freeze(['meja-kerja', 'meja-tamu']),
    name: 'Meja Belajar / Meja Tamu (Demo)',
    shortName: 'Meja Tamu / Belajar',
    emoji: '🖥️',
    location: 'Rumah Demo • Ruang Dalam / Meja Kontrol',
    description:
      'Meja belajar & ruang tamu interaktif Rumah Demo untuk modul latihan, catatan, dan referensi cepat.',
    accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    footprintBoardId: 'facility-demo-meja-tamu',
  }),
  Object.freeze({
    boardKey: 'demo-lantai2-publik',
    slotId: 'lantai2-publik',
    aliases: Object.freeze(['lantai2-publik']),
    name: 'Ruang Publik Lantai 2 (Demo)',
    shortName: 'Ruang Publik Lt. 2',
    emoji: '🚪',
    location: 'Rumah Demo • Lantai 2 / Interior Tematik',
    description:
      'Koleksi tautan publik untuk Kamar Tidur, Kabin Kapal, Kapsul Laut, Dek Langit, & Stasiun Orbit di Rumah Demo.',
    accentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    footprintBoardId: 'facility-demo-lantai2-publik',
  }),
]);

export function getDemoHouseBoardMeta(boardKey) {
  const clean = String(boardKey || '').trim().toLowerCase();
  return DEMO_HOUSE_BOARDS.find((item) => item.boardKey === clean) || null;
}

export function getDemoHouseBoardBySlotId(slotId) {
  const clean = String(slotId || '').trim().toLowerCase();
  return (
    DEMO_HOUSE_BOARDS.find(
      (item) => item.slotId === clean || item.aliases.includes(clean)
    ) || null
  );
}

/**
 * Resolusi tautan 1 slot Rumah Demo (0 Read Firestore tambahan):
 * 1. Jika Admin sudah menyimpan override di `system_config/public_boards` (`demo-<slot>`), gunakan itu.
 * 2. Jika belum dikustomisasi Admin, kembalikan daftar fallback bawaan dari `demo-data.js`.
 */
export function resolveDemoHouseBoardLinks(boardKeyOrSlotId) {
  const meta =
    getDemoHouseBoardMeta(boardKeyOrSlotId) || getDemoHouseBoardBySlotId(boardKeyOrSlotId);
  if (!meta) return [];

  const cachedBoards = getCachedPublicBoards()?.boards || {};
  if (Object.prototype.hasOwnProperty.call(cachedBoards, meta.boardKey)) {
    const adminList = Array.isArray(cachedBoards[meta.boardKey])
      ? cachedBoards[meta.boardKey]
      : [];
    return adminList
      .filter((item) => item && item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        description: item.note || '',
        note: item.note || '',
        category: 'Kurasi Admin',
      }));
  }

  const fallbackSlots = buildFallbackDemoSlots();
  const list = fallbackSlots[meta.slotId] || [];
  return list
    .filter((item) => item && item.title && item.url)
    .map((item) => ({
      ...item,
      note: item.note || item.description || '',
    }));
}

/**
 * Daftar 3 Spot Persinggahan Publik yang dikelola Admin di `system_config/public_boards` (Fase v1.9c).
 * Total kunci public_boards = 7 Fasilitas + 4 Rumah Demo + 3 Spot = 14 kunci (batas rules: 25).
 * Menggunakan `footprintBoardId` & `spotId` asli agar Jejak Publik & Pin Pribadi lama tetap utuh.
 */
export const SPOT_PUBLIC_BOARDS = Object.freeze([
  Object.freeze({
    boardKey: 'spot-dermaga',
    spotId: 'spot-dermaga',
    name: 'Papan Info Dermaga & Mercusuar',
    shortName: 'Dermaga & Mercusuar',
    emoji: '⚓',
    location: 'Spot Dermaga • Selat Bali',
    description:
      'Papan pengumuman publik Dermaga & Mercusuar berisi tautan ekosistem, info Perburuan Harta Karun, Pin Pribadi, & Jejak Publik.',
    accentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    footprintBoardId: 'spot-dermaga',
  }),
  Object.freeze({
    boardKey: 'spot-airship',
    spotId: 'spot-airship',
    name: 'Papan Navigasi Airship',
    shortName: 'Airship / Dek Udara',
    emoji: '🛩️',
    location: 'Spot Airship • Lautan Awan & Pegunungan',
    description:
      'Papan navigasi publik Dek Airship berisi tautan kurasi jalur udara, info Perburuan Harta Karun, Pin Pribadi, & Jejak Publik.',
    accentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    footprintBoardId: 'spot-airship',
  }),
  Object.freeze({
    boardKey: 'spot-kapal-selam',
    spotId: 'spot-kapal-selam',
    name: 'Papan Observasi Kapal Selam',
    shortName: 'Spot Laut / Kapal Selam',
    emoji: '🤿',
    location: 'Spot Kapal Selam • Perairan Dalam',
    description:
      'Papan observasi publik ruang kapal selam berisi tautan laut dalam, info Perburuan Harta Karun, Pin Pribadi, & Jejak Publik.',
    accentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
    footprintBoardId: 'spot-kapal-selam',
  }),
]);

export function getSpotPublicBoardMeta(boardKeyOrSpotId) {
  const clean = String(boardKeyOrSpotId || '').trim().toLowerCase();
  return (
    SPOT_PUBLIC_BOARDS.find((item) => item.boardKey === clean || item.spotId === clean) || null
  );
}

/**
 * Resolusi tautan 1 papan Spot Persinggahan (0 Read Firestore tambahan):
 * 1. Prioritaskan daftar kustom Admin di `getCachedPublicBoards().boards[boardKey]`.
 * 2. Jika belum dikustomisasi Admin, kembalikan fallback bawaan ekosistem dari `demo-data.js`.
 */
export function resolveSpotBoardLinks(spotId) {
  const meta = getSpotPublicBoardMeta(spotId);
  if (!meta) return [];

  const cachedBoards = getCachedPublicBoards()?.boards || {};
  if (Object.prototype.hasOwnProperty.call(cachedBoards, meta.boardKey)) {
    const adminList = Array.isArray(cachedBoards[meta.boardKey])
      ? cachedBoards[meta.boardKey]
      : [];
    return adminList
      .filter((item) => item && item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        description: item.note || '',
        note: item.note || '',
        category: 'Kurasi Admin',
      }));
  }

  return buildFallbackSpotLinks(meta.spotId).filter((item) => item && item.title && item.url);
}

/**
 * Daftar 4 Dunia Kosmos Kepulauan Nusa Tenggara yang dikelola Admin di `system_config/public_boards` (Fase v2.1).
 * Total kunci public_boards = 7 Fasilitas + 4 Rumah Demo + 3 Spot + 4 Kosmos NTT = 18 kunci (batas rules: 25).
 */
export const COSMOS_PUBLIC_BOARDS = Object.freeze([
  Object.freeze({
    boardKey: 'ntt-roket',
    cosmosId: 'ntt-roket',
    islandId: 'nusa-tenggara',
    name: 'Papan Misi & Kokpit Wahana Roket',
    shortName: 'Wahana Roket & Antariksa',
    emoji: '🚀',
    location: 'Kepulauan Nusa Tenggara • Landasan Peluncuran Kosmos',
    description:
      'Papan misi publik Wahana Roket & Pesawat Luar Angkasa berisi tautan eksplorasi antariksa, Pin Pribadi, & Jejak Kru.',
    accentClass: 'bg-orange-500/15 text-orange-200 border-orange-400/35',
    footprintBoardId: 'facility-ntt-roket',
  }),
  Object.freeze({
    boardKey: 'ntt-planet-alien',
    cosmosId: 'ntt-planet-alien',
    islandId: 'nusa-tenggara',
    name: 'Monolit Riset Planet Alien',
    shortName: 'Planet Alien',
    emoji: '👽',
    location: 'Kepulauan Nusa Tenggara • Permukaan Planet Asing',
    description:
      'Monolit riset publik Planet Alien berisi tautan eksoplanet & kurasi Admin, Pin Ekspedisi, & Jejak Penjelajah.',
    accentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
    footprintBoardId: 'facility-ntt-planet-alien',
  }),
  Object.freeze({
    boardKey: 'ntt-dataran-terbang',
    cosmosId: 'ntt-dataran-terbang',
    islandId: 'nusa-tenggara',
    name: 'Altar Puncak Dataran Terbang',
    shortName: 'Dataran Terbang Melayang',
    emoji: '🏝️',
    location: 'Kepulauan Nusa Tenggara • Teras Langit Avatar / Asgardian',
    description:
      'Altar puncak publik Dataran Terbang Melayang berisi tautan inspirasi & fokus, Pin Pribadi, & Jejak Langit.',
    accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    footprintBoardId: 'facility-ntt-dataran-terbang',
  }),
  Object.freeze({
    boardKey: 'ntt-pangkalan-orbit',
    cosmosId: 'ntt-pangkalan-orbit',
    islandId: 'nusa-tenggara',
    name: 'Konsol Komando Pangkalan Orbit',
    shortName: 'Pangkalan Orbit Nusantara',
    emoji: '🛰️',
    location: 'Kepulauan Nusa Tenggara • Stasiun Antariksa Orbit',
    description:
      'Konsol komando publik Pangkalan Orbit Nusantara berisi tautan riset ruang angkasa, Pin Orbit, & Jejak Orbit.',
    accentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
    footprintBoardId: 'facility-ntt-pangkalan-orbit',
  }),
]);

export function getCosmosPublicBoardMeta(boardKeyOrCosmosId) {
  const clean = String(boardKeyOrCosmosId || '').trim().toLowerCase();
  return (
    COSMOS_PUBLIC_BOARDS.find(
      (item) => item.boardKey === clean || item.cosmosId === clean
    ) || null
  );
}

/**
 * Resolusi tautan 1 papan Dunia Kosmos NTT (0 Read Firestore tambahan):
 * 1. Prioritaskan daftar kustom Admin di `getCachedPublicBoards().boards[boardKey]`.
 * 2. Jika belum dikustomisasi Admin, kembalikan fallback bawaan ekosistem dari `demo-data.js`.
 */
export function resolveCosmosBoardLinks(cosmosId) {
  const meta = getCosmosPublicBoardMeta(cosmosId);
  if (!meta) return [];

  const cachedBoards = getCachedPublicBoards()?.boards || {};
  if (Object.prototype.hasOwnProperty.call(cachedBoards, meta.boardKey)) {
    const adminList = Array.isArray(cachedBoards[meta.boardKey])
      ? cachedBoards[meta.boardKey]
      : [];
    return adminList
      .filter((item) => item && item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        description: item.note || '',
        note: item.note || '',
        category: 'Kurasi Admin',
      }));
  }

  return buildFallbackCosmosLinks(meta.cosmosId).filter(
    (item) => item && item.title && item.url
  );
}

/**
 * Daftar 5 Dimensi Elemen Pulau Maluku yang dikelola Admin di `system_config/public_boards` (Fase v2.3).
 * Total kunci public_boards = 7 Fasilitas + 4 Rumah Demo + 3 Spot + 4 Kosmos NTT + 5 Dimensi Maluku = 23 kunci (batas rules: 25).
 */
export const DIMENSION_PUBLIC_BOARDS = Object.freeze([
  Object.freeze({
    boardKey: 'maluku-tanah',
    dimensionId: 'maluku-tanah',
    islandId: 'maluku',
    name: 'Monolit Prasasti Dimensi Tanah',
    shortName: 'Dimensi Tanah',
    emoji: '🪨',
    location: 'Pulau Maluku • Panca Dimensi (Utara • Elemen Tanah)',
    description:
      'Monolit batu & akar kristal Dimensi Tanah berisi tautan kurasi Admin, Pin Pribadi, & Jejak Penjelajah.',
    accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
    footprintBoardId: 'facility-maluku-tanah',
  }),
  Object.freeze({
    boardKey: 'maluku-air',
    dimensionId: 'maluku-air',
    islandId: 'maluku',
    name: 'Pilar Tirta Kaca Dimensi Air',
    shortName: 'Dimensi Air',
    emoji: '💧',
    location: 'Pulau Maluku • Panca Dimensi (Timur • Elemen Air)',
    description:
      'Pilar tirta bawah air Dimensi Air berisi tautan kurasi Admin, Pin Pribadi, & Jejak Samudra.',
    accentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    footprintBoardId: 'facility-maluku-air',
  }),
  Object.freeze({
    boardKey: 'maluku-api',
    dimensionId: 'maluku-api',
    islandId: 'maluku',
    name: 'Piramida Obor Abadi Dimensi Api',
    shortName: 'Dimensi Api',
    emoji: '🔥',
    location: 'Pulau Maluku • Panca Dimensi (Selatan • Elemen Api)',
    description:
      'Obor abadi jantung bintang Dimensi Api berisi tautan kurasi Admin, Pin Pribadi, & Jejak Bara.',
    accentClass: 'bg-rose-500/15 text-rose-200 border-rose-400/35',
    footprintBoardId: 'facility-maluku-api',
  }),
  Object.freeze({
    boardKey: 'maluku-angin',
    dimensionId: 'maluku-angin',
    islandId: 'maluku',
    name: 'Gerbang Kincir Cahaya Dimensi Angin',
    shortName: 'Dimensi Angin',
    emoji: '💨',
    location: 'Pulau Maluku • Panca Dimensi (Barat • Elemen Angin)',
    description:
      'Gerbang kincir cahaya arus awan Dimensi Angin berisi tautan kurasi Admin, Pin Pribadi, & Jejak Langit.',
    accentClass: 'bg-slate-400/15 text-slate-100 border-slate-300/35',
    footprintBoardId: 'facility-maluku-angin',
  }),
  Object.freeze({
    boardKey: 'maluku-eter',
    dimensionId: 'maluku-eter',
    islandId: 'maluku',
    name: 'Cincin Kosmos Dimensi Eter (Andromeda)',
    shortName: 'Dimensi Eter (Andromeda)',
    emoji: '🌌',
    location: 'Pulau Maluku • Panca Dimensi (Pusat / Zenith • Elemen Eter)',
    description:
      'Cincin kosmos Galaksi Spiral Andromeda berisi tautan akasa kurasi Admin, Pin Pribadi, & Jejak Bintang.',
    accentClass: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
    footprintBoardId: 'facility-maluku-eter',
  }),
]);

export function getDimensionPublicBoardMeta(boardKeyOrDimId) {
  const clean = String(boardKeyOrDimId || '').trim().toLowerCase();
  return (
    DIMENSION_PUBLIC_BOARDS.find(
      (item) => item.boardKey === clean || item.dimensionId === clean
    ) || null
  );
}

/**
 * Resolusi tautan 1 papan Dimensi Elemen Pulau Maluku (0 Read Firestore tambahan):
 * 1. Prioritaskan daftar kustom Admin di `getCachedPublicBoards().boards[boardKey]`.
 * 2. Jika belum dikustomisasi Admin, kembalikan fallback bawaan ekosistem dari `demo-data.js`.
 */
export function resolveDimensionBoardLinks(dimensionId) {
  const meta = getDimensionPublicBoardMeta(dimensionId);
  if (!meta) return [];

  const cachedBoards = getCachedPublicBoards()?.boards || {};
  if (Object.prototype.hasOwnProperty.call(cachedBoards, meta.boardKey)) {
    const adminList = Array.isArray(cachedBoards[meta.boardKey])
      ? cachedBoards[meta.boardKey]
      : [];
    return adminList
      .filter((item) => item && item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        description: item.note || '',
        note: item.note || '',
        category: 'Kurasi Admin',
      }));
  }

  return buildFallbackDimensionLinks(meta.dimensionId).filter(
    (item) => item && item.title && item.url
  );
}

/**
 * Daftar 2 Papan Publik Showcase Pulau Sumatra yang dikelola Admin di `system_config/public_boards` (Fase v2.4).
 * Total kunci public_boards = 7 Fasilitas + 4 Rumah Demo + 3 Spot + 4 Kosmos NTT + 5 Dimensi Maluku + 2 Sumatra = 25/25 kunci (batas keras rules: 25).
 * Papan ini HANYA aktif saat mode Showcase/Demo Sumatra, dan TIDAK pernah menimpa isi papan Rumah Pribadi User.
 */
export const SUMATRA_PUBLIC_BOARDS = Object.freeze([
  Object.freeze({
    boardKey: 'sumatra-pertanian',
    houseModel: 'sawah-kebun',
    islandId: 'sumatra',
    name: 'Papan Komplek Pertanian (Sawah & Kebun)',
    shortName: 'Komplek Pertanian (Sawah & Kebun)',
    emoji: '🌾',
    location: 'Pulau Sumatra • Showcase Rumah Sawah & Kebun',
    description:
      'Papan publik kurasi topik pertanian, ekologi, kemandirian, & The Mother Earth Project pada Showcase Rumah Sawah & Kebun.',
    accentClass: 'bg-lime-500/15 text-lime-200 border-lime-400/35',
    footprintBoardId: 'facility-sumatra-pertanian',
  }),
  Object.freeze({
    boardKey: 'sumatra-kota-teknologi',
    houseModel: 'kota-teknologi',
    islandId: 'sumatra',
    name: 'Papan Pusat Kota Teknologi',
    shortName: 'Pusat Kota Teknologi',
    emoji: '🏙️',
    location: 'Pulau Sumatra • Showcase Rumah Pusat Kota Teknologi',
    description:
      'Papan publik kurasi topik AI, teknologi, pemrograman, & ekosistem CCL pada Showcase Rumah Pusat Kota Teknologi.',
    accentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
    footprintBoardId: 'facility-sumatra-kota-teknologi',
  }),
]);

export function getSumatraPublicBoardMeta(boardKey) {
  const clean = String(boardKey || '').trim().toLowerCase();
  return SUMATRA_PUBLIC_BOARDS.find((item) => item.boardKey === clean) || null;
}

export function getSumatraPublicBoardByHouseModel(houseModel) {
  const clean = String(houseModel || '').trim().toLowerCase();
  return SUMATRA_PUBLIC_BOARDS.find((item) => item.houseModel === clean) || null;
}

/**
 * Resolusi tautan 1 papan Showcase Pulau Sumatra (0 Read Firestore tambahan):
 * 1. Prioritaskan daftar kustom Admin di `getCachedPublicBoards().boards[boardKey]`.
 * 2. Jika belum dikustomisasi Admin, kembalikan fallback bawaan ekosistem dari `demo-data.js`.
 */
export function resolveSumatraBoardLinks(boardKey) {
  const meta = getSumatraPublicBoardMeta(boardKey);
  if (!meta) return [];

  const cachedBoards = getCachedPublicBoards()?.boards || {};
  if (Object.prototype.hasOwnProperty.call(cachedBoards, meta.boardKey)) {
    const adminList = Array.isArray(cachedBoards[meta.boardKey])
      ? cachedBoards[meta.boardKey]
      : [];
    return adminList
      .filter((item) => item && item.title && item.url)
      .map((item) => ({
        id: item.id,
        title: item.title,
        url: item.url,
        description: item.note || '',
        note: item.note || '',
        category: 'Kurasi Admin',
      }));
  }

  return buildFallbackSumatraLinks(meta.boardKey).filter(
    (item) => item && item.title && item.url
  );
}

export function resolvePublicBoardLinks(boardKey) {
  const demoMeta = getDemoHouseBoardMeta(boardKey);
  if (demoMeta) {
    return resolveDemoHouseBoardLinks(demoMeta.boardKey);
  }
  const spotMeta = getSpotPublicBoardMeta(boardKey);
  if (spotMeta) {
    return resolveSpotBoardLinks(spotMeta.spotId);
  }
  const cosmosMeta = getCosmosPublicBoardMeta(boardKey);
  if (cosmosMeta) {
    return resolveCosmosBoardLinks(cosmosMeta.cosmosId);
  }
  const dimensionMeta = getDimensionPublicBoardMeta(boardKey);
  if (dimensionMeta) {
    return resolveDimensionBoardLinks(dimensionMeta.dimensionId);
  }
  const sumatraMeta = getSumatraPublicBoardMeta(boardKey);
  if (sumatraMeta) {
    return resolveSumatraBoardLinks(sumatraMeta.boardKey);
  }
  const meta = getPublicFacilityBoardMeta(boardKey);
  return resolveLandmarkCollectionLinks(meta?.landmark || null, { boardKey });
}
