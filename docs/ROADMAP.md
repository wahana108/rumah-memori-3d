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
- **v1.5.2 (`feat/v1.5.2-ccl-iframe-admin-winner` — Selesai):** Pemutar Iframe CCL responsif + Layar Penuh (`modal-ccl-embed.js`, pengosongan `iframe.src = 'about:blank'` saat tutup), fallback default Slot #1 ke E-Book Visi Neural Map, katalog & domain embed CCL dinamis (`system_config/ccl_catalog`, maks. 1× baca/sesi, Tab Admin **🎮 Katalog & Embed CCL**, pemilih terlipat di Rak/Pin), strip Banner Juara Siklus global di semua papan tanpa duplikasi, serta perluasan `firestore.rules`.

---

## Fase v1.6a (Sekarang — Restrukturisasi Peta Nusantara: Maks. 4 Konsep/Pulau & Fix Layout Slot #1 Desktop)
**Branch:** `feat/v1.6a-nusantara-4-islands`
**Fokus:** Penataan struktur 4 Pulau Aktif Nusantara (maks. 4 konsep/landmark per pulau), mesin Peta Pulau 3D dinamis lintas-pulau (`?pulau=<id>`), pembaruan Peta Nusantara 2D SVG, serta perbaikan tata letak kartu Slot #1 Panduan di desktop — murni sisi klien (tanpa perubahan `firestore.rules` dan 0 Read/Write Firestore tambahan).

1. **Perbaikan Layout Kartu Slot #1 Panduan (`modal-rak.js`):**
   - Susunan kontainer utama vertikal penuh (`flex flex-col gap-3`) di semua ukuran layar agar badge, judul, dan deskripsi melebar 100% penuh di atas, diikuti deretan tombol aksi horizontal fleksibel di bawah.
2. **Registrasi Modular 4 Pulau Aktif (`src/config/islands.js` & `src/config/territories.js`):**
   - **Pulau Bali (Fondasi & Keseharian):** Rumah Utama, Sekolah, Balai Latihan & Meditasi, Pasar Ekosistem.
   - **Pulau Jawa & Perairan (Samudra & Kedalaman):** Perahu Laut, Tabung Bawah Air, Spot Dermaga, Spot Kapal Selam.
   - **Pulau Kalimantan (Langit, Pegunungan & Bioskop):** Balon Angkasa, Lorong Gua / Basement, Gedung Cinema / Teater, Spot Airship.
   - **Pulau Sulawesi (Arena Bermain & Bengkel):** Taman Lentera / Bermain, Hanggar Arcade Angkasa, Bengkel & Garasi, Pelabuhan Nusantara.
   - 4 Pulau Cadangan (**Sumatra**, **Nusa Tenggara**, **Maluku**, **Papua**) tetap tercatat sebagai **"Wilayah Belum Dipetakan — Cadangan Ekspansi"**.
   - Landmark koleksi baru (`balai-latihan`, `cinema`, `taman-lentera`, `hanggar-arcade`, `bengkel`) terhubung dinamis dengan filter kategori Katalog CCL Admin (`getCachedCclCatalog()`, 0 Read tambahan) + dukungan **📌 Pin Pribadi Saya** (`houseSlug: 'pulau-<id>'`, `slotId: '<landmarkId>'`).
3. **Mesin Peta Pulau 3D Dinamis Lintas Pulau (`src/engine/island-scene.js`, `src/main.js`, `index.html`):**
   - Mendukung `?pulau=bali|jawa|kalimantan|sulawesi` dengan palet daratan, langit, kabut, orientasi pulau khas, serta tepat 4 landmark 3D interaktif per pulau dan isolasi atmosfer penuh lintas-pulau, rumah, dan spot.
4. **Pembaruan Peta Nusantara 2D SVG & Petunjuk Perburuan (`src/ui/modal-nusantara.js`, `src/config/treasure-engine.js`):**
   - 4 pulau aktif menyala interaktif di SVG lengkap dengan tombol **🏝 Masuk Peta 3D [Nama Pulau]** dan 4 pintasan langsung ke konsepnya, serta penyelarasan rute Spot Persinggahan di petunjuk perburuan.

---

## Tahapan Ekspansi Berikutnya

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
