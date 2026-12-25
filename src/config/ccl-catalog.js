/**
 * Kamus Katalog Tautan Produksi CCL — Fase v2.8.1 (56 Tautan Aktif dalam 9 Kategori).
 *
 * Seluruh entri bersifat lokal/statis (0 Read/Write Firestore tambahan) dan dipakai oleh
 * pemilih impor cepat di Modal Papan (`src/ui/modal-rak.js`). Item yang diimpor masuk
 * sebagai entri papan biasa sehingga 100% dapat diedit, dihapus, dan diubah urutannya.
 *
 * PENTING: Pertahankan ejaan asli URL produksi (`ccl-video-player` vs `ccl-vidio-player`).
 */

export const PRODUCTION_CCL_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'ccl-ebook',
    label: 'CCL E-Book',
    shortLabel: 'E-Book',
    emoji: '📖',
  }),
  Object.freeze({
    id: 'ccl-latihan-v1',
    label: 'CCL Latihan v1',
    shortLabel: 'Latihan v1',
    emoji: '🧘',
  }),
  Object.freeze({
    id: 'ccl-latihan-v2',
    label: 'CCL Latihan v2 Multi-Sesi',
    shortLabel: 'Latihan v2',
    emoji: '🕉️',
  }),
  Object.freeze({
    id: 'ccl-playlist',
    label: 'CCL Playlist / Referensi',
    shortLabel: 'Playlist',
    emoji: '📚',
  }),
  Object.freeze({
    id: 'ccl-video',
    label: 'CCL Video Universal',
    shortLabel: 'Video',
    emoji: '🎬',
  }),
  Object.freeze({
    id: 'ccl-video-legacy',
    label: 'CCL Video Player Legacy VP1–VP12',
    shortLabel: 'VP1–VP12',
    emoji: '🎞️',
  }),
  Object.freeze({
    id: 'ccl-lantern',
    label: 'CCL Lantern: Night Garden',
    shortLabel: 'Lantern',
    emoji: '🏮',
  }),
  Object.freeze({
    id: 'ccl-karang',
    label: 'CCL Karang: Reef Dive',
    shortLabel: 'Karang',
    emoji: '🪸',
  }),
  Object.freeze({
    id: 'ccl-games',
    label: 'Game Mandiri Lainnya',
    shortLabel: 'Game Lain',
    emoji: '🕹️',
  }),
]);

export const PRODUCTION_CCL_CATALOG = Object.freeze([
  // =========================================================================
  // Kategori 1 — CCL E-Book (4)
  // =========================================================================
  Object.freeze({
    id: 'ebook-contoh-perdana',
    categoryId: 'ccl-ebook',
    categoryLabel: 'CCL E-Book',
    title: 'Arsitektur Fokus & Literasi Digital (2 bab)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=contoh-perdana',
    description: 'E-Book interaktif CCL (2 bab) tentang arsitektur fokus dan literasi digital.',
  }),
  Object.freeze({
    id: 'ebook-fenomena-noumena',
    categoryId: 'ccl-ebook',
    categoryLabel: 'CCL E-Book',
    title: 'Ramayana & Mitologi Yunani: Fenomena vs Noumena (5 bab)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=fenomena-noumena',
    description: 'E-Book interaktif CCL (5 bab) perbandingan Ramayana, mitologi Yunani, fenomena & noumena.',
  }),
  Object.freeze({
    id: 'ebook-anunnaki',
    categoryId: 'ccl-ebook',
    categoryLabel: 'CCL E-Book',
    title: 'Evolusi, Anunnaki, dan Rahasia DNA Manusia (5 bab)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=anunnaki',
    description: 'E-Book interaktif CCL (5 bab) membahas evolusi, kisah Anunnaki, dan rahasia DNA manusia.',
  }),
  Object.freeze({
    id: 'ebook-komputer-kuantum',
    categoryId: 'ccl-ebook',
    categoryLabel: 'CCL E-Book',
    title: 'Alam Semesta Bekerja dengan Probabilitas — Komputer Kuantum (5 bab)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-ebook?paket=komputer-kuantum',
    description: 'E-Book interaktif CCL (5 bab) pengantar probabilitas alam semesta dan komputer kuantum.',
  }),

  // =========================================================================
  // Kategori 2 — CCL Latihan v1 (10)
  // =========================================================================
  Object.freeze({
    id: 'latihan-perdana',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga & Pernapasan Dasar (2 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-perdana',
    description: 'Panduan pelatihan yoga dan pernapasan dasar (2 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-fokus-02',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga Dasar & Fokus Harian (5 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-fokus-02',
    description: 'Latihan yoga dasar dan fokus harian terpandu (5 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-fokus-pagi-01',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga Dasar & Fokus Harian Sesi Pagi (5 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-fokus-pagi-01',
    description: 'Latihan yoga dasar dan fokus harian khusus sesi pagi (5 siklus).',
  }),
  Object.freeze({
    id: 'latihan-isha-upa-yoga',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Isha Upa Yoga Practices (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-isha-upa-yoga',
    description: 'Rangkaian praktik Isha Upa Yoga terpandu (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-nadi-shuddhi-yoga',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Isha Upa Yoga Nadi Shuddhi Practices (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-nadi-shuddhi-yoga',
    description: 'Latihan pernapasan dan keseimbangan Isha Upa Yoga Nadi Shuddhi (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-shambhavi-mudra',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Shambhavi Mudra — Yoga untuk Eksplorasi Diri (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=yoga-untuk-eksplorasi-diri',
    description: 'Panduan Shambhavi Mudra dan yoga untuk eksplorasi diri (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-namaskar',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga Namaskar dan Peregangan Otot (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-namaskar',
    description: 'Pelatihan Yoga Namaskar dipadukan dengan peregangan otot (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-untuk-kesehatan',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga untuk Kesehatan dan Peregangan Otot (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-untuk-kesehatan',
    description: 'Pelatihan yoga rutin untuk kesehatan tubuh dan peregangan otot (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-aum',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga — Yoga AUM (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-aum',
    description: 'Pelatihan resonansi dan meditasi Yoga AUM (8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-yoga-namaskar-penyatuan',
    categoryId: 'ccl-latihan-v1',
    categoryLabel: 'CCL Latihan v1',
    title: 'Pelatihan Yoga Namaskar Penyatuan (8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan?paket=latihan-yoga-namaskar-penyatuan',
    description: 'Sesi pelatihan Yoga Namaskar Penyatuan terpandu (8 siklus).',
  }),

  // =========================================================================
  // Kategori 3 — CCL Latihan v2 Multi-Sesi (2)
  // =========================================================================
  Object.freeze({
    id: 'latihan-v2-isha-kriya',
    categoryId: 'ccl-latihan-v2',
    categoryLabel: 'CCL Latihan v2 Multi-Sesi',
    title: 'Isha Kriya: Meditasi Terpandu oleh Sadhguru (2 sesi/hari, 8 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan-v2?paket=latihan-isha-kriya',
    description: 'Latihan multi-sesi Isha Kriya meditasi terpandu oleh Sadhguru (2 sesi/hari, 8 siklus).',
  }),
  Object.freeze({
    id: 'latihan-v2-puja-trisandhiya',
    categoryId: 'ccl-latihan-v2',
    categoryLabel: 'CCL Latihan v2 Multi-Sesi',
    title: 'PUJA TRISANDHYA (3 sesi/hari, 13 siklus)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-latihan-v2?paket=puja-trisandhiya',
    description: 'Panduan latihan multi-sesi Puja Trisandhya (3 sesi/hari, 13 siklus).',
  }),

  // =========================================================================
  // Kategori 4 — CCL Playlist / Referensi (5)
  // =========================================================================
  Object.freeze({
    id: 'playlist-referensi-perdana',
    categoryId: 'ccl-playlist',
    categoryLabel: 'CCL Playlist / Referensi',
    title: 'Eksplorasi Kosmos & Kognisi (2 video, 10 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist?paket=referensi-perdana',
    description: 'Playlist referensi eksplorasi kosmos dan kognisi (2 video, 10 soal).',
  }),
  Object.freeze({
    id: 'playlist-referensi-rambu',
    categoryId: 'ccl-playlist',
    categoryLabel: 'CCL Playlist / Referensi',
    title: 'Referensi Pemahaman Rambu dan Pembuatan SIM C (4 video, 80 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist?paket=referensi-rambu',
    description: 'Referensi rambu lalu lintas dan persiapan pembuatan SIM C (4 video, 80 soal).',
  }),
  Object.freeze({
    id: 'playlist-rambu-lalulintas',
    categoryId: 'ccl-playlist',
    categoryLabel: 'CCL Playlist / Referensi',
    title: 'Memahami Rambu Lalu Lintas (7 video, 100 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist?paket=rambu-lalulintas',
    description: 'Paket belajar memahami rambu lalu lintas lengkap (7 video, 100 soal).',
  }),
  Object.freeze({
    id: 'playlist-referensi-sd',
    categoryId: 'ccl-playlist',
    categoryLabel: 'CCL Playlist / Referensi',
    title: 'Eksplorasi Pengetahuan Dasar — Sekolah Dasar (26 video, 80 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist?paket=referensi-sekolah-dasar',
    description: 'Playlist eksplorasi pengetahuan dasar untuk jenjang Sekolah Dasar (26 video, 80 soal).',
  }),
  Object.freeze({
    id: 'playlist-sd-advance',
    categoryId: 'ccl-playlist',
    categoryLabel: 'CCL Playlist / Referensi',
    title: 'Eksplorasi Pengetahuan Lanjut — Kelas 4–6 (26 video, 36 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-playlist?paket=sekolah-dasar-advance',
    description: 'Playlist eksplorasi pengetahuan lanjut SD kelas 4–6 (26 video, 36 soal).',
  }),

  // =========================================================================
  // Kategori 5 — CCL Video Universal (5)
  // =========================================================================
  Object.freeze({
    id: 'video-era-uhi',
    categoryId: 'ccl-video',
    categoryLabel: 'CCL Video Universal',
    title: 'Era UHI Kelimpahan Dimulai — Prediksi Elon Musk (1 video, 43 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video?paket=era-uhi-kelimpahan-dimulai',
    description: 'Video interaktif tentang era kelimpahan UHI dan prediksi Elon Musk (43 soal).',
  }),
  Object.freeze({
    id: 'video-evolusi-creature',
    categoryId: 'ccl-video',
    categoryLabel: 'CCL Video Universal',
    title: 'Evolusi Creature — Apakah Manusia Semakin Lemah? (1 video, 41 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video?paket=evolusi-creature',
    description: 'Video interaktif membahas evolusi makhluk hidup dan ketahanan manusia (41 soal).',
  }),
  Object.freeze({
    id: 'video-arsitektur-kesadaran',
    categoryId: 'ccl-video',
    categoryLabel: 'CCL Video Universal',
    title: 'Arsitektur Kesadaran — Antena Kosmis (1 video, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video?paket=arsitektur-kesadaran',
    description: 'Video interaktif mengeksplorasi arsitektur kesadaran dan antena kosmis (50 soal).',
  }),
  Object.freeze({
    id: 'video-hirarki',
    categoryId: 'ccl-video',
    categoryLabel: 'CCL Video Universal',
    title: 'Hirarki — Kenapa Alam Semesta Membenci Kesetaraan? (1 video)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video?paket=hirarki',
    description: 'Video refleksi tentang struktur hirarki dan dinamika alam semesta (1 video).',
  }),
  Object.freeze({
    id: 'video-rambu-lalulintas',
    categoryId: 'ccl-video',
    categoryLabel: 'CCL Video Universal',
    title: 'Rambu Lalu Lintas — Video Rambu Lalu Lintas (1 video, 13 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video?paket=rambu-lalulintas',
    description: 'Video interaktif pengenalan rambu lalu lintas (1 video, 13 soal).',
  }),

  // =========================================================================
  // Kategori 6 — CCL Video Player Legacy VP1–VP12 (12)
  // =========================================================================
  Object.freeze({
    id: 'vp-01',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP1 — Asal-Usul Kosmik Manusia: Dimensi, Arsitek, dan Atlantis (7 cp, 37 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video-player',
    description: 'Video Player Legacy VP1: asal-usul kosmik manusia, dimensi, arsitek, dan Atlantis (7 cp, 37 soal).',
  }),
  Object.freeze({
    id: 'vp-02',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP2 — Kiamat Penuaan Sudah Tiba — Dr. David Sinclair (7 cp, 60 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video-player-2',
    description: 'Video Player Legacy VP2: sains anti-penuaan Dr. David Sinclair (7 cp, 60 soal).',
  }),
  Object.freeze({
    id: 'vp-03',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP3 — Waktu Tidak Mengalir: Double Slit & Block Universe (10 cp, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-3',
    description: 'Video Player Legacy VP3: eksperimen Double Slit & konsep Block Universe (10 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-04',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP4 — Arsitektur Kesadaran: Antena Kosmis (10 cp, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-4',
    description: 'Video Player Legacy VP4: arsitektur kesadaran & antena kosmis (10 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-05',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP5 — Proof of Sustainability: Protokol Ekonomi (11 cp, 40 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-5',
    description: 'Video Player Legacy VP5: protokol ekonomi Proof of Sustainability (11 cp, 40 soal).',
  }),
  Object.freeze({
    id: 'vp-06',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP6 — Pekerjaan yang Akan Hilang & Lahir di Era Otomasi Total 2027 (11 cp, 45 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-6',
    description: 'Video Player Legacy VP6: transformasi pekerjaan di era otomasi total 2027 (11 cp, 45 soal).',
  }),
  Object.freeze({
    id: 'vp-07',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: "VP7 — Menanamkan 'Jiwa' ke Dalam Mesin? Manifesto AtmaChain 1.2 (7 cp, 50 soal)",
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-7',
    description: 'Video Player Legacy VP7: Manifesto AtmaChain 1.2 & kesadaran mesin (7 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-08',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP8 — Menjawab Paradoks Karma & Penciptaan — Sadhguru (5 cp, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-8',
    description: 'Video Player Legacy VP8: paradoks karma dan penciptaan bersama Sadhguru (5 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-09',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP9 — Anatomi Kebohongan Dogma (5 cp, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-9',
    description: 'Video Player Legacy VP9: membedah anatomi kebohongan dogma (5 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-10',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP10 — Alam Semesta Bekerja dengan Probabilitas: Komputer Kuantum (13 cp, 50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-video-player-10',
    description: 'Video Player Legacy VP10: alam semesta probabilistik & komputer kuantum (13 cp, 50 soal).',
  }),
  Object.freeze({
    id: 'vp-11',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP11 — Kenapa Alam Semesta Mematuhi Matematika? (13 cp, 30 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-11',
    description: 'Video Player Legacy VP11: keteraturan matematis di alam semesta (13 cp, 30 soal).',
  }),
  Object.freeze({
    id: 'vp-12',
    categoryId: 'ccl-video-legacy',
    categoryLabel: 'CCL Video Player Legacy VP1–VP12',
    title: 'VP12 — Dekonstruksi Empati & Masa Depan Kolektif (9 cp, 40 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-vidio-player-12',
    description: 'Video Player Legacy VP12: dekonstruksi empati dan masa depan kolektif (9 cp, 40 soal).',
  }),

  // =========================================================================
  // Kategori 7 — CCL Lantern: Night Garden (7)
  // =========================================================================
  Object.freeze({
    id: 'lantern-bebas',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Mode Bebas (Default Umum)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern',
    description: 'Game edukasi CCL Lantern Night Garden mode bebas (default umum).',
  }),
  Object.freeze({
    id: 'lantern-umum',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack Umum (30 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/umum.json',
    description: 'CCL Lantern Night Garden dengan paket pengetahuan umum (30 soal).',
  }),
  Object.freeze({
    id: 'lantern-matematika',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack Matematika (30 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/matematika.json',
    description: 'CCL Lantern Night Garden dengan paket latihan matematika (30 soal).',
  }),
  Object.freeze({
    id: 'lantern-hidup-sehat',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack Cara Hidup Sehat (56 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/hidup-sehat.json',
    description: 'CCL Lantern Night Garden dengan paket cara hidup sehat (56 soal).',
  }),
  Object.freeze({
    id: 'lantern-kesehatan',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack Kesehatan (80 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/kesehatan.json',
    description: 'CCL Lantern Night Garden dengan paket kesehatan lengkap (80 soal).',
  }),
  Object.freeze({
    id: 'lantern-sd',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack SD Kelas 1–3 (36 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/sd.json',
    description: 'CCL Lantern Night Garden dengan paket belajar SD kelas 1–3 (36 soal).',
  }),
  Object.freeze({
    id: 'lantern-k3-pasca',
    categoryId: 'ccl-lantern',
    categoryLabel: 'CCL Lantern: Night Garden',
    title: 'CCL Lantern — Pack K3-PASCA (50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-lantern?pack=packs/k3-pasca.json',
    description: 'CCL Lantern Night Garden dengan paket K3-PASCA (50 soal).',
  }),

  // =========================================================================
  // Kategori 8 — CCL Karang: Reef Dive (7)
  // =========================================================================
  Object.freeze({
    id: 'karang-bebas',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Mode Bebas (Default Umum)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang',
    description: 'Game edukasi CCL Karang Reef Dive mode bebas (default umum).',
  }),
  Object.freeze({
    id: 'karang-umum',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack Umum (30 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/umum.json',
    description: 'CCL Karang Reef Dive dengan paket pengetahuan umum (30 soal).',
  }),
  Object.freeze({
    id: 'karang-matematika',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack Matematika (30 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/matematika.json',
    description: 'CCL Karang Reef Dive dengan paket latihan matematika (30 soal).',
  }),
  Object.freeze({
    id: 'karang-hidup-sehat',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack Cara Hidup Sehat (56 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/hidup-sehat.json',
    description: 'CCL Karang Reef Dive dengan paket cara hidup sehat (56 soal).',
  }),
  Object.freeze({
    id: 'karang-kesehatan',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack Kesehatan (80 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/kesehatan.json',
    description: 'CCL Karang Reef Dive dengan paket kesehatan lengkap (80 soal).',
  }),
  Object.freeze({
    id: 'karang-sd',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack SD Kelas 1–3 (36 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/sd.json',
    description: 'CCL Karang Reef Dive dengan paket belajar SD kelas 1–3 (36 soal).',
  }),
  Object.freeze({
    id: 'karang-k3-pasca',
    categoryId: 'ccl-karang',
    categoryLabel: 'CCL Karang: Reef Dive',
    title: 'CCL Karang — Pack K3-PASCA (50 soal)',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-karang?pack=packs/k3-pasca.json',
    description: 'CCL Karang Reef Dive dengan paket K3-PASCA (50 soal).',
  }),

  // =========================================================================
  // Kategori 9 — Game Mandiri Lainnya (4)
  // =========================================================================
  Object.freeze({
    id: 'game-ccl-runner',
    categoryId: 'ccl-games',
    categoryLabel: 'Game Mandiri Lainnya',
    title: 'CCL Runner — Endless Runner',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-runner-embed',
    description: 'Game arcade CCL Runner bergenre Endless Runner.',
  }),
  Object.freeze({
    id: 'game-space-commander-v2',
    categoryId: 'ccl-games',
    categoryLabel: 'Game Mandiri Lainnya',
    title: 'CCL Space Commander — Space Shooter v2.0',
    url: 'https://ccl-gaming-v2.vercel.app/games/space-commander',
    description: 'Game arcade tembak luar angkasa CCL Space Commander v2.0.',
  }),
  Object.freeze({
    id: 'game-space-commander-v3',
    categoryId: 'ccl-games',
    categoryLabel: 'Game Mandiri Lainnya',
    title: 'Space Commander v3 — Space Shooter v3.0',
    url: 'https://ccl-gaming-v2.vercel.app/games/space-commander-v3',
    description: 'Game arcade tembak luar angkasa Space Commander generasi v3.0.',
  }),
  Object.freeze({
    id: 'game-ccl-fleet-defender',
    categoryId: 'ccl-games',
    categoryLabel: 'Game Mandiri Lainnya',
    title: 'CCL Fleet Defender — Strategy / Shooter',
    url: 'https://ccl-gaming-v2.vercel.app/games/ccl-fleet-defender',
    description: 'Game strategi & pertahanan armada CCL Fleet Defender.',
  }),
]);

/**
 * Menormalkan URL untuk pembandingan anti-duplikat yang akurat
 * (case-insensitive pada origin, mempertahankan path & query persis tanpa trailing slash berlebih).
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeCatalogUrlKey(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    const cleanPath =
      parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : parsed.pathname;
    return `${parsed.origin.toLowerCase()}${cleanPath}${parsed.search}`;
  } catch {
    return trimmed.replace(/\/+$/, '').toLowerCase();
  }
}

export function getProductionCclCatalogCount() {
  return PRODUCTION_CCL_CATALOG.length;
}
