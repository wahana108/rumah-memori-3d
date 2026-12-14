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
- **v1.6a (`feat/v1.6a-nusantara-4-islands` — Selesai):** Perbaikan tata letak vertikal penuh kartu Slot #1 Panduan di desktop, registrasi modular 4 Pulau Aktif Nusantara (`bali`, `jawa`, `kalimantan`, `sulawesi`, maks. 4 konsep/landmark per pulau) + 4 pulau cadangan, mesin Peta Pulau 3D dinamis lintas-pulau (`?pulau=<id>`), pembaruan Peta Nusantara 2D SVG interaktif & rute petunjuk perburuan — murni sisi klien tanpa perubahan `firestore.rules` dan 0 Read/Write Firestore tambahan.
- **v1.6b (`feat/v1.6b-modular-interiors-hud-fix` — Selesai):** Fix total modal Portal "Next House" & semua portal di HP mendatar (form pengaturan pemilik terlipat secara default di bawah daftar tujuan + scroll `90dvh`), HUD atas & bawah anti-tumpang-tindih di semua ukuran layar HP portrait/landscape, mesin interior modular 3D ringan (`src/engine/interiors.js`: `interior-kamar` & `interior-cinema` varian `cinema`/`arcade`/`lentera`), dukungan Wide FOV `84°`, serta isolasi atmosfer penuh lintas-stage.

---

## Fase v1.7a (Sekarang — Interior Modular Lengkap 4 Tema Rumah Sisanya + Smart Eco Mode Hemat Baterai HP + Fix Teks Gerbang & Kasur)
**Branch:** `feat/v1.7a-theme-interiors-eco-fixes`
**Fokus:** Melengkapi interior 3D bawaan otomatis untuk seluruh 5 tema rumah, menerapkan penghematan GPU & baterai HP (Smart Eco Renderer), serta memperbaiki auto-fit teks papan nama 3D dan geometri kasur — murni sisi klien tanpa perubahan `firestore.rules` dan 0 Read/Write Firestore tambahan.

1. **Smart Eco Mode / Hemat Daya Renderer (`src/engine/scene.js`, `src/main.js`):**
   - Batas `pixelRatio` adaptif (`max 1.5` di mobile, `max 2` di desktop, tersinkron saat `resize`).
   - Auto-pause render WebGL saat tab tidak terlihat (`document.hidden`) maupun saat modal/pemutar terbuka (`isModalOpen()`), lalu render 1 frame segar saat modal ditutup.
   - Mode idle otomatis: setelah **6 detik** tanpa interaksi dan kamera diam, laju render turun ke ~8–10 FPS dan langsung kembali ke 60 FPS seketika pada frame pertama saat user berinteraksi.
2. **Fix Auto-Fit Teks Papan Gerbang & Fix Geometri Kasur (`src/engine/scene.js`, `src/engine/themes.js`, `src/engine/island-scene.js`, `src/engine/interiors.js`):**
   - Utilitas `drawFittedSignText` dengan *word-wrap* maksimal 2 baris, auto-shrink huruf, padding aman kiri-kanan minimal 10%, dan elipsis otomatis untuk papan nama gerbang, papan penanda pulau, dan papan pintu interior.
   - Perbaikan posisi/rotasi *headboard* pada kasur `interior-kamar` agar bersih dan proporsional tanpa palang melintang di atas kasur.
3. **Interior Modular Tematik untuk 4 Tema Rumah Sisanya (`src/engine/interiors.js`, `src/engine/themes.js`, `src/main.js`):**
   - **`gua-basement` → Ruang Bunker / Lab Bawah Tanah** (Meja Riset/Konsol Lab, Brankas Memori Pin, Pintu Baja Keluar).
   - **`perahu-laut` → Kabin Nakhoda Kayu** (jendela bundar *porthole*, Meja Peta/Navigasi, Peti Kayu Memori Pin, Pintu Palka Keluar).
   - **`bawah-air` → Kapsul Riset Laut Dalam** (jendela observasi biru dalam, Konsol Riset Bawah Air, Loker Memori Pin, Pintu Kedap Air Keluar).
   - **`balon-angkasa` → Dek Kontrol / Kabin Langit** (kabin observasi awan cerah, Meja Kemudi & Catatan Langit, Lemari Kompas Memori Pin, Pintu Dek Keluar).
   - Seluruh varian mendukung pembeda halus Publik vs. Privat (proteksi non-pemilik tetap utuh), `treasureAnchors` modular, plafon *cutaway* saat Mode Atas, Wide FOV `84°`, tombol **↩ Kembali**, dan isolasi penuh atmosfer.

---

## Tahapan Ekspansi Berikutnya

### Fase v1.7b — Personalisasi Bentuk Bangunan Luar & Label Ruang per Topik
- Variasi bentuk bangunan luar & label ruang spesifik per topik (**Sekolah** → Ruang Kelas & Ruang Guru, **Pasar**, **Balai Latihan**, **Cinema**, **Taman Lentera**, **Hanggar Arcade**, **Bengkel**).
- Opsional **Tantangan Poin Mini-Game CCL** pada Harta Karun Siklus.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
