# ROADMAP.md — Rencana Pengembangan Bertahap Rumah Memori 3D

Dokumen ini mencatat tahapan pengembangan **Rumah Memori 3D** secara kronologis agar setiap perubahan terisolasi per fase, mudah diuji, mudah di-*debug*, serta tetap mematuhi prinsip **efisiensi biaya ketat (target Rp 0 di Blaze Plan)**, **Zero-Upload**, dan **ringan di perangkat mobile**.

---

## Ringkasan Fase Selesai (Fondasi)

- **v1.0 (`v1.0-rumah-memori` — Selesai):** Mesin 3D *low-poly* dasar, navigasi hybrid PC/HP, Mode Atas (*Bird's-Eye View*), login Google opsional, CRUD koleksi Firestore `rumah_users`, personalisasi tema dasar, Peta Pulau 3D (4 Teritori Tetap + Jelajah Publik hemat kuota), serta serverless `/api/cek-link.js` & Firestore Security Rules produksi.
- **v1.1 (`feat/v1.1-ux-pulau` — Selesai):** Sky Dome prosedural & bintang malam, Zoom FOV halus (`45°–85°`), pion 3D & jejak panah *Tap-to-Go* (object pool), thumbnail gambar opsional (*Zero-Upload*), 2 Portal Benda Langit (*Next House*), 2 Pulau Tetangga di kejauhan, serta pencarian hemat kuota di Jelajah Publik.
- **v1.2 (`feat/v1.2-mobile-ux-roadmap` — Selesai):** Perbaikan bug *click-through* modal di HP (*ghost-click guard* + jeda 350ms), *glassmorphism* tipis HUD, tombol Fokus (Hide/Show HUD), serta tombol Fullscreen dengan *graceful fallback*.
- **v1.3 (`feat/v1.3-horizon-themes` — Selesai):** 5 tema lingkungan modular ringan (`standar`, `balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`), horizon minim-void dengan 3 portal interaktif (`balon-portal`, `perahu-portal`, `ujung-jalan-portal`), validasi *Strict Theme Matching* (1x baca Firestore), tombol/portal Kembali, serta isolasi penuh atmosfer Peta Pulau.
- **v1.4 (`feat/v1.4-vertical-privacy` — Selesai):** Revisi `gua-basement` menjadi Lorong Gua Berpintu (4 pintu kamar + tangga naik + portal ujung lorong), Lantai 2 / Loteng dengan Panah Atas/Turun *smooth lerp*, akses dua arah `perahu-laut` ↔ `bawah-air`, serta sistem Kamar Publik vs Kamar Privat yang terpisah aman ke sub-koleksi `rumah_users/{slug}/private_rooms/{roomId}`.
- **v1.4.5 (`feat/v1.4.5-multi-house-pins` — Selesai):** Perbaikan visual label Lantai 2, pondasi sistem Tier (`default`, `supporter`, `patron`, `admin`) & multi-rumah di menu **🏡 Rumah Saya**, Panel Parameter Admin awal (Preset Tier, Buat Rumah Cepat, Circuit Breaker), serta fitur **📌 Pin Memori Pribadi** lintas-rumah pada 1 dokumen tunggal `user_pins/{uid}`.
- **v1.4.6 (`feat/v1.4.6-house-crud-user-tiers` — Selesai):** Edit Judul Rumah (`updateHouseName`, maks. 60 karakter, slug tetap utuh), Hapus Rumah aman (`deleteUserHouse` dengan konfirmasi ketik ulang `slug` + pembersihan sub-koleksi `private_rooms` + redirect otomatis), sinkronisasi profil hemat kuota `user_profiles/{uid}` (1x baca/sesi), Tab **👥 Kelola User** live di Panel Admin (maks. 20 user/muat), serta pembaruan utuh `firestore.rules`.
- **v1.4.7 (`feat/v1.4.7-nusantara-spots-yt` — Selesai):** Peta Nusantara 2D SVG interaktif Kepulauan Indonesia dengan penamaan resmi **Pulau Bali (Pulau Aktif #1)**, **3 Spot Persinggahan 3D** berbiaya Rp 0 DB (`spot-dermaga`, `spot-kapal-selam`, `spot-airship`) yang terhubung lintas-scene dengan isolasi atmosfer penuh & **📌 Pin Pribadi**, serta pemutar video **YouTube Dalam Frame** (`youtube-nocookie.com`) + tombol YouTube asli.
- **v1.5a (`feat/v1.5a-ecosystem-demo` — Selesai):** Integrasi tautan ekosistem nyata (MindMapper Lite, InsightTest, The Mother Earth Project), penambahan wilayah & landmark 3D **Pasar Ekosistem** di Pulau Bali, koleksi tunggal `system_config/featured` (1x baca/sesi + cache memori), Rumah Demo Editable oleh Admin (`demoHouseSlug`, `helpUrl`), pondasi Papan Hybrid (Slot #1 Panduan Permanen & Slot #2 Spotlight Pemenang), kontrol Panel Admin, serta aturan `system_config/featured` pada `firestore.rules`.
- **v1.5b (`feat/v1.5b-treasure-27h` — Selesai):** Mesin Perburuan 3 Tahap & Siklus 27 Jam deterministik anti-geser (`src/config/treasure-engine.js`, 0 Cron, 0 Write saat eksplorasi, tanpa *countdown*), standar `treasureAnchors` & properti 3D prosedural (`src/engine/treasure-props.js`: 6 Benda Anomali + Peti Harta Karun), Jurnal Petunjuk, klaim pemenang 1x Write (`claimCycleWinner`), dampak Juara Siklus (Slot #2 Papan Hybrid, #1 Jelajah Publik, sorotan Portal Ujung Jalan), kotak Debug Admin, serta aturan klaim server pada `firestore.rules`.
- **v1.5c (`feat/v1.5c-circuit-breaker` — Selesai):** Global Circuit Breaker 80% (`system_config/limits` server + client dengan pengecualian penuh Admin, penjaga *runaway* lokal, dan banner HUD), kontrol parameter budget/darurat di Panel Admin, Jejak Publik FIFO (`public_footprints/{boardId}`, *lazy-load* maks. 15 catatan, 2x/hari non-admin, moderasi Admin/pemilik), serta aturan server utuh pada `firestore.rules`.
- **v1.5.1 (`feat/v1.5.1-mobile-ux-treasure-3d` — Selesai):** Penyempurnaan tata letak modal HP mendatar (*landscape*) & form portal terlipat, Wide FOV Zoom Out dalam ruangan hingga `84°`, wujud 3D fisik **🗺 Gulungan Peta** Tahap 1, variasi titik jangkar menengah + hitbox ramah jari, serta ilustrasi SVG inline & kontrol ukuran huruf `A−` / `A+` pada Jurnal Petunjuk.

---

## Fase v1.5.2 (Sekarang — Pemutar Iframe CCL, Manajemen Katalog CCL oleh Admin, & Banner Juara Siklus Global)
**Branch:** `feat/v1.5.2-ccl-iframe-admin-winner`
**Fokus:** Integrasi pemutar *iframe* CCL responsif dengan layar penuh, manajemen katalog & domain embed CCL dinamis oleh Admin (`system_config/ccl_catalog`, maks. 1× baca/sesi), serta sorotan Juara Siklus global di seluruh papan tanpa duplikasi.

1. **Katalog & Domain Embed CCL Dinamis (`system_config/ccl_catalog`):**
   - Fallback default `helpUrl` Panduan Slot #1 ke E-Book Visi Neural Map (`ccl-gaming-v2.vercel.app`) bila Admin belum mengisinya di `system_config/featured`.
   - Dokumen global `system_config/ccl_catalog` (dibaca maks. 1×/sesi + cache memori, 0 Write non-admin) berisi `allowedEmbedOrigins` (maks. 10 origin) dan `items` (maks. 120 item CRUD penuh Admin) beserta paket awal opsional untuk tombol **📥 Muat Paket Awal**.
2. **Pemutar Iframe CCL + Layar Penuh & Integrasi Rak:**
   - Modal pemutar CCL bergaya `.hud-glass` responsif PC & HP (*portrait* maupun *landscape*) dengan header tipis, tombol **⛶ Layar Penuh**, **↗ Tab Baru**, dan **↩ Kembali ke Platform**, serta pengosongan `iframe.src = 'about:blank'` saat ditutup agar audio/loop berhenti total.
   - Aksi ganda **▶ Buka di Sini** + **↗ Tab Baru** untuk URL CCL terizinkan di Slot #1 Panduan, Tautan Rumah, dan Pin Pribadi, plus pemilih terlipat **"📚 Ambil dari Katalog CCL"** di form tambah tautan/pin.
3. **Banner Juara Siklus Global di Semua Papan:**
   - Strip sorotan ultra-ringkas `🏆 Juara Siklus Ini: [houseName]` + tombol **Kunjungi →** di bagian atas modal papan/rak seluruh rumah user & 3 Spot Persinggahan (0 Read tambahan, tanpa duplikasi pada Papan Pengumuman Utama Rumah Demo).
4. **Manajemen Katalog & Embed CCL di Panel Admin + Pembaruan `firestore.rules`:**
   - Tab/seksi **"🎮 Katalog & Embed CCL"** di Panel Admin untuk CRUD katalog & daftar origin terizinkan, disertai perluasan `firestore.rules` khusus `system_config/ccl_catalog`.

---

## Tahapan Ekspansi Berikutnya

### Fase v1.6a — Restrukturisasi Peta Nusantara
- Menata ulang kepadatan Peta Nusantara dengan batas **maks. 4 konsep/pulau**.
- Memecah kepadatan **Pulau Bali** serta mengaktifkan pulau baru (**Jawa/Perairan**, **Kalimantan**, **Sulawesi**) sebagai wadah rumah/spot bertema.

### Fase v1.6b — Interior Modular 3D
- Menambahkan ruang interior modular 3D baru: **Kamar Tidur & Meja Belajar** serta **Ruang Cinema/Arcade** lengkap dengan jangkar memori interaktif.

### Fase v1.7 — Variasi Bentuk Bangunan & Tantangan Mini-Game CCL
- Variasi bentuk bangunan spesifik per tema (**Sekolah**, **Pasar**, **Cinema**, **Taman Bermain**, **Bengkel**).
- Opsional **Tantangan Poin Mini-Game CCL** pada Harta Karun Siklus.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
