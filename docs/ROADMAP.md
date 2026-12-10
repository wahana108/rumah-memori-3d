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

---

## Fase v1.5 (Pra-Publikasi — Tahap Berjalan)
**Fokus:** Menyiapkan daya tarik kunjungan rutin melalui gamifikasi perburuan 3 tahap, serta pengaman biaya otomatis skala publikasi sebelum dibuka lebih luas.

### Fase v1.5b (Sekarang — Mesin Perburuan 3 Tahap & Siklus 27 Jam)
**Branch:** `feat/v1.5b-treasure-27h`
1. **Mesin Perburuan Deterministik 27 Jam (`src/config/treasure-engine.js` — 0 Cron, 0 Write saat eksplorasi):**
   - Siklus 27 jam (`CYCLE_DURATION_MS = 97200000` ms) tanpa jam hitung mundur (*countdown*) di UI agar jadwal siklus tetap misterius.
   - Pemilihan target dinamis anti-geser memakai *hash scoring* pada `(cycleId + ':' + locationId + ':' + stage)` terhadap kandidat 3 Spot + rumah publik dari cache sesi (plus fallback Rumah Demo), dengan progres lokal per `cycleId` di `localStorage`.
2. **Standar `treasureAnchors` & Properti 3D Prosedural (`src/engine/treasure-props.js`):**
   - Menyediakan 3–5 titik jangkar koordinat 3D pada setiap tema rumah (`standar`, `perahu-laut`, `balon-angkasa`, `gua-basement`, `bawah-air`) dan 3 Spot (`spot-dermaga`, `spot-kapal-selam`, `spot-airship`).
   - 6 Benda Anomali Tersamar 3D (Tahap 2) dan 1 Peti/Relik Harta Karun Siklus (Tahap 3) dengan aturan visibilitas ketat berbasis progres lokal.
3. **Alur Perburuan, Jurnal Petunjuk, Klaim 1x Write, & Dampak Spotlight:**
   - Tahap 1: **🗺 Gulungan Peta** di papan/pintu publik Rumah Demo atau Spot; Tahap 2: menemukan Benda Anomali 3D; Tahap 3: menemukan Harta Karun 3D & klaim pemenang (1x baca segar + 1x write jika memenuhi syarat & belum ada pemenang).
   - Pemenang aktif tampil di **Slot #2 Papan Hybrid**, disematkan di **posisi #1 Jelajah Publik** (badge **🏆 Juara Siklus**), dan menjadi sorotan utama **Portal Ujung Jalan**.
   - Dilengkapi kotak **🧭 Debug Perburuan Siklus Ini** di Panel Admin & aturan klaim pemenang terverifikasi server pada `firestore.rules`.

### Fase v1.5c (Berikutnya — Global Circuit Breaker 80% & Jejak Publik FIFO)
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
