/**
 * Data Ekosistem Nyata & Fallback Rumah Demo untuk Rumah Memori 3D (Fase v1.5a).
 *
 * Digunakan sebagai:
 * 1. Konten bawaan Rumah Demo statis ketika `system_config/featured.demoHouseSlug`
 *    belum diatur atau sedang offline/gagal dimuat.
 * 2. Sumber data permanen untuk Slot #1 Papan Hybrid ("📘 Panduan & Tentang Platform")
 *    serta tautan ekosistem resmi pada wilayah Pulau Bali (Rumah, Sekolah, Pasar).
 */

export const ECOSYSTEM_LINKS = Object.freeze({
  mindmapper: Object.freeze({
    id: 'eco-mindmapper-lite',
    title: '🧠 MindMapper Lite (Jaringan Peta Memori)',
    category: 'MindMapper',
    description:
      'Jaringan peta pikiran dan jangkar memori terhubung untuk merangkai materi lintas topik.',
    url: 'https://mindmapper-with-auth-r5ts.vercel.app/logs/rkWGqTl4kDSWqxjGP2aw',
  }),
  insighttest: Object.freeze({
    id: 'eco-insighttest',
    title: '🎓 InsightTest (Tes & Sertifikasi)',
    category: 'InsightTest',
    description:
      'Platform evaluasi pemahaman, latihan tes, dan sertifikasi belajar di ekosistem CCL.',
    url: 'https://insighttest-gamma.vercel.app/',
  }),
  motherEarthMarket: Object.freeze({
    id: 'eco-mother-earth-market',
    title: '🌍 The Mother Earth Project (Eksplorasi Pasar)',
    category: 'Pasar Ekosistem',
    description:
      'Eksplorasi pasar komunitas, karya, dan inisiatif hijau The Mother Earth Project.',
    url: 'https://earth-protector-migration.vercel.app/explore',
  }),
  cclEbook: Object.freeze({
    id: 'eco-ccl-ebook',
    title: '📘 E-Book Visi Neural Map (Panduan Ekosistem)',
    category: 'E-Book',
    description:
      'Panduan interaktif Visi Neural Map dan pengenalan peta memori ekosistem CCL.',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=visi-neural-map',
  }),
  cclPlaylist: Object.freeze({
    id: 'eco-ccl-playlist',
    title: '🎧 CCL Playlist — Kurasi Audio & Materi Belajar',
    category: 'Playlist',
    description: 'Daftar putar pembelajaran terkurasi untuk belajar sambil menyimak.',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist',
  }),
  cclLatihan: Object.freeze({
    id: 'eco-ccl-latihan',
    title: '🧘 CCL Latihan — Modul Latihan & Fokus Harian',
    category: 'Latihan',
    description: 'Latihan terstruktur untuk fokus, refleksi, dan kebiasaan belajar harian.',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan',
  }),
  cclGamingHub: Object.freeze({
    id: 'eco-ccl-gaming',
    title: '🎮 CCL Gaming Hub — Mini-Game Edukasi Interaktif',
    category: 'Game',
    description: 'Kumpulan mini-game interaktif ekosistem CCL yang dapat dimainkan langsung dalam frame.',
    url: 'https://ccl-gaming-v2.vercel.app/',
  }),
  inspiraBetterWorldYoutube: Object.freeze({
    id: 'eco-yt-inspirabetterworld',
    title: '🎬 Channel YouTube: InspiraBetterWorld',
    category: 'YouTube',
    description:
      'Channel YouTube resmi InspiraBetterWorld untuk inspirasi, pembelajaran, dan dokumentasi ekosistem.',
    url: 'https://www.youtube.com/@inspirabetterworld',
  }),
});

export const DEFAULT_PLATFORM_HELP_URL =
  'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=visi-neural-map';

export const PLATFORM_HELP_SLOT = Object.freeze({
  title: '📘 Panduan & Tentang Platform',
  badge: 'Slot #1 • Permanen',
  defaultHelpUrl: DEFAULT_PLATFORM_HELP_URL,
  defaultHelpTitle: '📘 E-Book Visi Neural Map (Panduan Platform)',
  summary:
    'Rumah Memori 3D adalah ruang jangkar memori (Method of Loci) ringan di browser untuk mengelompokkan tautan belajar, catatan, dan ekosistem digital ke dalam lokasi 3D.',
  steps: Object.freeze([
    'Jelajahi ruangan dengan WASD / Panah, drag untuk menoleh, atau tap lantai untuk meluncur (Tap-to-Go).',
    'Klik Rak, Meja, Papan, atau Pintu Kamar untuk membuka tautan publik maupun menyimpan 📌 Pin Pribadi Anda.',
    'Gunakan tombol 🏝️ Pulau Bali dan 🗺️ Peta Nusantara untuk berpindah antar wilayah (Rumah, Sekolah, Pasar, Taman, Bengkel) serta 3 Spot Persinggahan 3D.',
    'Login Google (opsional) di pojok kanan atas untuk membuat rumah memori 3D milik Anda sendiri.',
  ]),
  ebookPendingNotice:
    'Tautan resmi CCL E-Book Panduan Platform dapat diatur atau diganti kapan saja oleh Admin lewat Panel Admin.',
});

/**
 * Membangun objek `slots` default untuk Rumah Demo fallback dengan tautan ekosistem nyata.
 * Seluruh 4 slot publik utama (`papan-taman`, `rak-utama`, `meja-kerja` / alias `meja-tamu`,
 * dan `lantai2-publik`) terisi lengkap untuk semua 6 tema demo.
 */
export function buildFallbackDemoSlots() {
  const mejaLinks = [
    { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-meja-mindmapper' },
    { ...ECOSYSTEM_LINKS.cclLatihan, id: 'demo-meja-ccl-latihan' },
    { ...ECOSYSTEM_LINKS.cclPlaylist, id: 'demo-meja-ccl-playlist' },
    { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-meja-yt-inspirabetterworld' },
    {
      id: 'demo-meja-wiki',
      title: 'Referensi Method of Loci (Wikipedia)',
      category: 'Referensi',
      description: 'Penjelasan ringkas teknik Istana Memori untuk daya ingat spasial.',
      url: 'https://en.wikipedia.org/wiki/Method_of_loci',
    },
  ];

  return {
    'rak-utama': [
      { ...ECOSYSTEM_LINKS.cclEbook, id: 'demo-rak-ccl-ebook' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-rak-mindmapper' },
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-rak-insighttest' },
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-rak-market' },
      { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-rak-yt-inspirabetterworld' },
      {
        id: 'demo-rak-threejs',
        title: 'Dokumentasi Resmi Three.js',
        category: 'Referensi Web',
        description: 'Panduan geometri ringan, kamera, dan optimasi WebGL di browser.',
        url: 'https://threejs.org/docs/',
      },
    ],
    'meja-kerja': mejaLinks,
    'meja-tamu': mejaLinks.map((item) => ({ ...item })),
    'papan-taman': [
      { ...ECOSYSTEM_LINKS.cclEbook, id: 'demo-papan-ccl-ebook' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-papan-mindmapper' },
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-papan-insighttest' },
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-papan-market' },
      { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-papan-yt-inspirabetterworld' },
    ],
    'sekolah__rak-utama': [
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-sekolah-insighttest' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-sekolah-mindmapper' },
      {
        id: 'demo-sekolah-wiki',
        title: 'Ensiklopedia Terbuka Referensi Belajar',
        category: 'Referensi',
        description: 'Tautan cepat menuju sumber belajar terbuka lintas bidang.',
        url: 'https://id.wikipedia.org/',
      },
    ],
    'sekolah__meja-kerja': [
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-sekolah-meja-insighttest' },
    ],
    'sekolah__papan-taman': [
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-sekolah-papan-insighttest' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-sekolah-papan-mindmapper' },
    ],
    'pasar__rak-utama': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-pasar-market' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-pasar-mindmapper' },
    ],
    'pasar__meja-kerja': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-pasar-meja-market' },
    ],
    'pasar__papan-taman': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-pasar-papan-market' },
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-pasar-papan-insighttest' },
    ],
    'taman__rak-utama': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-taman-earth' },
    ],
    'taman__meja-kerja': [
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-taman-mindmapper' },
    ],
    'taman__papan-taman': [
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-taman-insighttest' },
    ],
    'bengkel__rak-utama': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-bengkel-market' },
    ],
    'bengkel__meja-kerja': [
      {
        id: 'demo-bengkel-github',
        title: 'GitHub — Repositori & Proyek Terbuka',
        category: 'Proyek',
        description: 'Tautan cepat ke repositori pengembangan dan dokumentasi proyek.',
        url: 'https://github.com/',
      },
    ],
    'bengkel__papan-taman': [
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-bengkel-mindmapper' },
    ],
    'lantai2-publik': [
      { ...ECOSYSTEM_LINKS.cclGamingHub, id: 'demo-lt2-ccl-gaming' },
      { ...ECOSYSTEM_LINKS.cclPlaylist, id: 'demo-lt2-ccl-playlist' },
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-lt2-mindmapper' },
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-lt2-insighttest' },
      { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-lt2-yt-inspirabetterworld' },
    ],
    'basement-kiri-1': [
      { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-bsm-mindmapper' },
      { ...ECOSYSTEM_LINKS.cclEbook, id: 'demo-bsm-ccl-ebook' },
      { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-bsm-yt-inspirabetterworld' },
    ],
    'basement-kiri-2': [
      { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-bsm-market' },
      { ...ECOSYSTEM_LINKS.cclLatihan, id: 'demo-bsm-ccl-latihan' },
      { ...ECOSYSTEM_LINKS.insighttest, id: 'demo-bsm-insighttest' },
    ],
  };
}

/**
 * Daftar tautan fallback bawaan ekosistem untuk seluruh 3 Spot Persinggahan 3D
 * (`spot-dermaga`, `spot-kapal-selam`, `spot-airship`) — Fase v1.9c.
 * Digunakan otomatis apabila Admin belum menyimpan kurasi kustom pada `system_config/public_boards`.
 */
export const SPOT_FALLBACK_LINKS = Object.freeze({
  'spot-dermaga': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'spot-dermaga-market',
    }),
    Object.freeze({
      id: 'spot-dermaga-ccl-karang',
      title: '🪸 CCL Karang — Ekosistem Terumbu & Ketahanan Laut',
      category: 'Karang',
      description:
        'Mini-game edukasi bertema pelestarian terumbu karang dan jalur laut Nusantara.',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'spot-dermaga-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'spot-dermaga-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'spot-dermaga-yt',
    }),
  ]),
  'spot-kapal-selam': Object.freeze([
    Object.freeze({
      id: 'spot-sub-ccl-karang',
      title: '🪸 CCL Karang — Eksplorasi Laut Dalam & Terumbu',
      category: 'Karang',
      description:
        'Selami keterhubungan ekosistem terumbu karang dan ketahanan laut dalam lewat mini-game CCL.',
      url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclLatihan,
      id: 'spot-sub-latihan',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclPlaylist,
      id: 'spot-sub-playlist',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'spot-sub-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'spot-sub-market',
    }),
  ]),
  'spot-airship': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'spot-airship-gaming',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'spot-airship-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'spot-airship-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'spot-airship-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'spot-airship-yt',
    }),
  ]),
});

export function buildFallbackSpotLinks(spotId) {
  const clean = String(spotId || '').trim().toLowerCase();
  const list = SPOT_FALLBACK_LINKS[clean] || [];
  return list.map((item) => ({
    ...item,
    note: item.note || item.description || '',
  }));
}

/**
 * Daftar tautan fallback bawaan ekosistem untuk 4 Dunia Kosmos & Dataran Terbang
 * Kepulauan Nusa Tenggara (`ntt-roket`, `ntt-planet-alien`, `ntt-dataran-terbang`,
 * `ntt-pangkalan-orbit`) — Fase v2.1.
 * Digunakan otomatis apabila Admin belum menyimpan kurasi kustom pada `system_config/public_boards`.
 */
export const COSMOS_FALLBACK_LINKS = Object.freeze({
  'ntt-roket': Object.freeze([
    Object.freeze({
      id: 'cosmos-roket-nasa',
      title: '🚀 NASA Missions & Spacecraft — Eksplorasi Antariksa',
      category: 'Antariksa',
      description: 'Referensi resmi misi peluncuran roket, wahana antariksa, dan teknologi penerbangan luar angkasa.',
      url: 'https://www.nasa.gov/missions/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'cosmos-roket-ccl-gaming',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'cosmos-roket-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'cosmos-roket-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'cosmos-roket-yt',
    }),
  ]),
  'ntt-planet-alien': Object.freeze([
    Object.freeze({
      id: 'cosmos-alien-exoplanets',
      title: '👽 NASA Exoplanet Exploration — Dunia di Luar Tata Surya',
      category: 'Eksoplanet',
      description: 'Katalog dan riset planet asing (eksoplanet) serta pencarian jejak kehidupan kosmos.',
      url: 'https://science.nasa.gov/exoplanets/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'cosmos-alien-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'cosmos-alien-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclPlaylist,
      id: 'cosmos-alien-playlist',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'cosmos-alien-earth',
    }),
  ]),
  'ntt-dataran-terbang': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclLatihan,
      id: 'cosmos-dataran-latihan',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'cosmos-dataran-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'cosmos-dataran-mindmapper',
    }),
    Object.freeze({
      id: 'cosmos-dataran-loci',
      title: '🏝️ Teknik Method of Loci & Arsitektur Memori Spasial',
      category: 'Referensi',
      description: 'Inspirasi merancang istana memori imajinatif layaknya dataran terbang di cakrawala.',
      url: 'https://en.wikipedia.org/wiki/Method_of_loci',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'cosmos-dataran-yt',
    }),
  ]),
  'ntt-pangkalan-orbit': Object.freeze([
    Object.freeze({
      id: 'cosmos-orbit-iss',
      title: '🛰️ International Space Station — Laboratorium Orbit Bumi',
      category: 'Stasiun Orbit',
      description: 'Mengenal modul stasiun luar angkasa, panel surya raksasa, dan aktivitas EVA para astronot.',
      url: 'https://www.nasa.gov/international-space-station/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'cosmos-orbit-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'cosmos-orbit-gaming',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'cosmos-orbit-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'cosmos-orbit-earth',
    }),
  ]),
});

export function buildFallbackCosmosLinks(cosmosId) {
  const clean = String(cosmosId || '').trim().toLowerCase();
  const list = COSMOS_FALLBACK_LINKS[clean] || [];
  return list.map((item) => ({
    ...item,
    note: item.note || item.description || '',
  }));
}

/**
 * Tautan fallback bawaan untuk 5 Dimensi Elemen Pulau Maluku (Fase v2.3).
 * Otomatis digunakan bila Admin belum menyimpan daftar kustom pada `system_config/public_boards`.
 */
export const DIMENSION_FALLBACK_LINKS = Object.freeze({
  'maluku-tanah': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'dim-tanah-earth',
    }),
    Object.freeze({
      id: 'dim-tanah-geology',
      title: '🪨 USGS Earth & Mineral Resources — Inti Bumi & Geologi',
      category: 'Elemen Tanah',
      description: 'Referensi geologi, mineral kristal, struktur batuan bumi, dan fondasi kehidupan daratan.',
      url: 'https://www.usgs.gov/science/science-explorer/geology',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'dim-tanah-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'dim-tanah-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'dim-tanah-yt',
    }),
  ]),
  'maluku-air': Object.freeze([
    Object.freeze({
      id: 'dim-air-ocean',
      title: '💧 NOAA Ocean Exploration — Dunia Bawah Air & Arus Samudra',
      category: 'Elemen Air',
      description: 'Eksplorasi samudra, aliran air bumi, terumbu karang, dan ekosistem laut dalam.',
      url: 'https://oceanexplorer.noaa.gov/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclLatihan,
      id: 'dim-air-latihan',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclPlaylist,
      id: 'dim-air-playlist',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'dim-air-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'dim-air-earth',
    }),
  ]),
  'maluku-api': Object.freeze([
    Object.freeze({
      id: 'dim-api-sun',
      title: '🔥 NASA Solar Dynamics — Jantung Bintang & Energi Matahari',
      category: 'Elemen Api',
      description: 'Mengenal energi fusi bintang, plasma surya, dan kobaran semangat transformasi kosmos.',
      url: 'https://science.nasa.gov/sun/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'dim-api-gaming',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclLatihan,
      id: 'dim-api-latihan',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'dim-api-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'dim-api-yt',
    }),
  ]),
  'maluku-angin': Object.freeze([
    Object.freeze({
      id: 'dim-angin-atmosphere',
      title: '💨 NASA Atmosphere & Wind — Arus Awan & Langit Terbuka',
      category: 'Elemen Angin',
      description: 'Dinamika atmosfer, arus angin global, dan kejernihan ruang pikir yang lapang.',
      url: 'https://science.nasa.gov/earth/earth-atmosphere/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'dim-angin-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'dim-angin-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclPlaylist,
      id: 'dim-angin-playlist',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'dim-angin-yt',
    }),
  ]),
  'maluku-eter': Object.freeze([
    Object.freeze({
      id: 'dim-eter-andromeda',
      title: '🌌 NASA Andromeda Galaxy (M31) — Galaksi Spiral Tetangga',
      category: 'Elemen Eter',
      description: 'Menjelajahi Galaksi Spiral Andromeda, ruang hampa akasa, dan skala luas alam semesta.',
      url: 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-31/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'dim-eter-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'dim-eter-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'dim-eter-insighttest',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'dim-eter-gaming',
    }),
  ]),
});

export function buildFallbackDimensionLinks(dimensionId) {
  const clean = String(dimensionId || '').trim().toLowerCase();
  const list = DIMENSION_FALLBACK_LINKS[clean] || [];
  return list.map((item) => ({
    ...item,
    note: item.note || item.description || '',
  }));
}

/**
 * Tautan fallback bawaan untuk 2 papan publik Showcase Pulau Sumatra (Fase v2.4):
 * - `sumatra-pertanian`      (Komplek Pertanian: Sawah & Kebun)
 * - `sumatra-kota-teknologi` (Rumah Pusat Kota Teknologi)
 * Menggenapi batas keras `system_config/public_boards` tepat 25/25 kunci.
 */
export const SUMATRA_FALLBACK_LINKS = Object.freeze({
  'sumatra-pertanian': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.motherEarthMarket,
      id: 'sumatra-tani-earth',
    }),
    Object.freeze({
      id: 'sumatra-tani-agroekologi',
      title: '🌾 FAO Agroecology — Pertanian Berkelanjutan & Ketahanan Pangan',
      category: 'Pertanian & Ekologi',
      description:
        'Referensi agroekologi, tata air irigasi, kebun pangan organik, dan kemandirian lingkungan hidup.',
      url: 'https://www.fao.org/agroecology/home/en/',
    }),
    Object.freeze({
      id: 'sumatra-tani-wiki',
      title: '🌱 Referensi Pertanian Berkelanjutan (Wikipedia Indonesia)',
      category: 'Kemandirian',
      description:
        'Ringkasan prinsip bertani ramah lingkungan, konservasi tanah, dan pemanfaatan kebun pekarangan.',
      url: 'https://id.wikipedia.org/wiki/Pertanian_berkelanjutan',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'sumatra-tani-mindmapper',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube,
      id: 'sumatra-tani-yt',
    }),
  ]),
  'sumatra-kota-teknologi': Object.freeze([
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclGamingHub,
      id: 'sumatra-tech-ccl-gaming',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.insighttest,
      id: 'sumatra-tech-insighttest',
    }),
    Object.freeze({
      id: 'sumatra-tech-mdn',
      title: '💻 MDN Web Docs — Referensi Pemrograman Web Modern',
      category: 'Coding & Web',
      description:
        'Dokumentasi terbuka HTML, CSS, JavaScript, WebGL, dan Web APIs untuk membangun karya digital.',
      url: 'https://developer.mozilla.org/',
    }),
    Object.freeze({
      id: 'sumatra-tech-ai',
      title: '🤖 Google AI & Machine Learning — Dasar Kecerdasan Buatan',
      category: 'AI & Teknologi',
      description:
        'Materi terbuka pembelajaran AI, teknologi masa depan, dan eksperimen aplikasi cerdas.',
      url: 'https://ai.google/education/',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.cclEbook,
      id: 'sumatra-tech-ebook',
    }),
    Object.freeze({
      ...ECOSYSTEM_LINKS.mindmapper,
      id: 'sumatra-tech-mindmapper',
    }),
  ]),
});

export function buildFallbackSumatraLinks(boardKey) {
  const clean = String(boardKey || '').trim().toLowerCase();
  const list = SUMATRA_FALLBACK_LINKS[clean] || [];
  return list.map((item) => ({
    ...item,
    note: item.note || item.description || '',
  }));
}
