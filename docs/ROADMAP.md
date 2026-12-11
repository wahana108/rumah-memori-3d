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

---

## Fase v1.5.1 (Sekarang — Polish UX HP Landscape, Wide FOV Indoor, & Perburuan Benda 3D)
**Branch:** `feat/v1.5.1-mobile-ux-treasure-3d`
**Fokus:** Penyempurnaan pengalaman layar HP mendatar (*landscape*), kenyamanan navigasi dalam ruangan, serta kejelasan visual perburuan 3D (murni sisi klien, tanpa perubahan `firestore.rules` dan 0 Read/Write Firestore tambahan).

1. **Tata Letak HP Mendatar (*Landscape*) & Form Portal Terlipat:** Melipat secara default seksi **"⚙ Atur Tautan Portal"** di `modal-horizon.js` di balik tombol toggle ringkas, serta merapikan `modal-horizon`, `modal-rak` (termasuk Jejak Publik), dan `modal-treasure` dengan `max-h-[90dvh] flex flex-col`, badan *scroll* mulus (`overflow-y-auto min-h-0 flex-1`), dan padding/header ringkas pada `@media (max-height: 500px)`.
2. **Wide FOV Zoom Out di Dalam Ruangan:** Memperluas batas Zoom Out (`−`) kamera di Mode Jalan (terutama di dalam ruangan) hingga sudut lebar `84°` tanpa mendorong kamera menembus dinding, tetap mulus bersama Zoom In (`+`), Reset Kamera, Pandangan Atas, dan isolasi Spot Persinggahan.
3. **Gulungan Peta Tahap 1 Berupa Benda 3D Fisik:** Menghadirkan objek 3D **🗺 Gulungan Peta** (`treasure-stage1`) yang muncul fisik pada titik jangkar 3D target Tahap 1, sementara Papan Informasi Publik (`modal-rak.js`) menampilkan kartu **🧭 Petunjuk Lokasi Peta** agar pemain mencarinya di dunia 3D.
4. **Variasi Posisi Benda Misterius & Hitbox Ramah Jari:** Menambah variasi titik jangkar menengah (melayang dengan balon mini, terombang-ambing di perahu kayu mini, dan tepi tebing/horizon) disertai *hitbox* transparan ramah jari di seluruh benda perburuan 3D serta pembaruan kotak Debug Admin.
5. **Jurnal Petunjuk Lebih Jelas & Aksesibel:** Menambahkan koleksi ilustrasi SVG inline (0 file gambar eksternal) untuk Gulungan Peta, 6 Benda Anomali, dan Peti Harta Karun, serta tombol kontrol ukuran huruf **`A−` / `A+`** (3 tingkatan tersimpan di `localStorage`).

---

## Fase v1.6 (Ekspansi Pulau Baru & Interior 3D)
**Fokus:** Memperluas wilayah Nusantara dan kedalaman jangkar memori spasial setelah Pulau Bali penuh.

1. **Pembukaan Pulau Baru di Peta Nusantara:**
   - Membuka pulau berikutnya (misal **Pulau Jawa** atau pulau Nusantara lainnya) sebagai destinasi 3D aktif baru setelah kapasitas/komunitas Pulau Bali penuh.
2. **Tema Rumah & Spot Baru:**
   - Menambahkan rumah bertema baru (misal **Bengkel & Garasi**) beserta **Spot Mobil/Motor** sebagai titik persinggahan darat baru.
3. **Interior Kamar Tidur 3D:**
   - Menambahkan ruangan interior kamar tidur 3D lengkap dengan objek jangkar memori baru (seperti **lemari** dan **meja belajar**).

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
