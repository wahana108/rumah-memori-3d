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

---

## Fase v1.5 (Pra-Publikasi — Dibagi Menjadi 3 Tahap Terisolasi)
**Fokus:** Menyiapkan integrasi ekosistem nyata, Rumah Demo yang dapat diedit Admin, gamifikasi kunjungan rutin, serta pengaman biaya otomatis skala publikasi sebelum dibuka lebih luas.

### Fase v1.5a (Sekarang — Ekosistem & Rumah Demo Editable)
**Branch:** `feat/v1.5a-ecosystem-demo`
1. **Integrasi Tautan Ekosistem Nyata & Wilayah Pasar Pulau Bali:**
   - Memperbarui fallback Rumah Demo & landmark Pulau Bali agar terhubung langsung ke ekosistem nyata: **MindMapper Lite** (Papan/Rak Utama & Gerbang), **InsightTest** (Wilayah & Landmark Sekolah), dan **The Mother Earth Project** (Wilayah & Landmark Pasar Ekosistem).
2. **Konfigurasi Global `system_config/featured` (1 Dokumen Tunggal, Maks. 1x Baca/Sesi):**
   - Menyimpan `demoHouseSlug` (menunjuk rumah publik milik Admin sebagai *Default Landing House* pada `/`, fallback otomatis ke Demo statis jika kosong/gagal), `helpUrl` opsional (CCL E-Book Panduan), `winner` (pondasi pemenang siklus untuk v1.5b), dan `updatedAt`.
3. **Pondasi Papan Hybrid & Kontrol Panel Admin:**
   - **Slot #1 Permanen (`📘 Panduan & Tentang Platform`)** selalu berada di urutan teratas Papan/Rak Utama Rumah Demo (tidak tertimpa pemenang siklus).
   - **Slot #2 Dinamis (`🏆 Juara Siklus Ini`)** tampil hanya jika `winner` aktif (`Date.now() < expiresAt`) dan otomatis kembali ke tampilan default saat kedaluwarsa tanpa operasi hapus ke DB.
   - Seksi **Pengaturan Rumah Demo & Spotlight** di Panel Admin (pilih `demoHouseSlug`, atur `helpUrl`, simpan, serta tombol darurat **🔄 Reset Spotlight Pemenang**).
   - Pembaruan utuh `firestore.rules` dengan aturan `system_config/featured`.

### Fase v1.5b (Berikutnya — Perburuan 3 Tahap & Siklus 27 Jam)
1. **Mesin Perburuan Harta Karun 3 Tahap & Siklus 27 Jam (0 Biaya DB untuk Posisi):**
   - Posisi kemunculan benda misterius dihitung secara deterministik per siklus 27 jam di sisi klien berdasarkan siklus + `slug` rumah/spot (~20–30% rumah publik + Spot Persinggahan, 0 read/write tambahan).
   - Batas klaim berpoin maksimal **3x per user per hari** (setelah tercapai tetap dapat diklik lokal dengan **0 Write ke Firestore**).
   - Pemenang siklus mengisi field `winner` pada `system_config/featured` dengan `expiresAt` otomatis agar tampil di Slot #2 Papan Hybrid.

### Fase v1.5c (Lanjutan — Global Circuit Breaker 80% & Jejak Publik FIFO)
1. **Global Circuit Breaker 80% & Kapasitas Dinamis Admin:**
   - Secara otomatis menghentikan aksi berkuota bagi non-admin saat pemakaian mendekati **80% batas harian**, dengan kapasitas baca/tulis harian yang dapat dinaikkan langsung oleh Admin melalui **Panel Admin** agar proyek Firebase Blaze Plan tetap aman terkendali.
2. **Jejak Publik FIFO di Spot/Papan:**
   - Catatan singkat pengunjung secara bergiliran (*First-In First-Out* berbatas ketat) pada Papan Informasi Spot/Rumah publik dengan proteksi cooldown anti-spam.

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
