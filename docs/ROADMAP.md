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

---

## Fase v1.4.7 (Sekarang — Peta Nusantara, 3 Spot Persinggahan + Pin Pribadi, & Pemutar YouTube Dalam Frame)
**Branch:** `feat/v1.4.7-nusantara-spots-yt`  
**Fokus:** Memperluas konteks geografis Method of Loci lewat **Peta Nusantara** (dengan **Pulau Bali** sebagai Pulau Aktif #1), menghadirkan **3 Spot Persinggahan 3D statis** berbiaya database **Rp 0** yang terhubung ke sistem **Pin Pribadi**, serta pemutar video YouTube dalam frame yang aman dan hemat baterai.

1. **Peta Besar Kepulauan Indonesia ("Peta Nusantara") & Penamaan Pulau Bali:**
   - Menetapkan nama resmi **Pulau Bali (Pulau Aktif #1)** pada Peta Pulau 3D saat ini.
   - Modal **🗺 Peta Nusantara** (`src/ui/modal-nusantara.js`) bergaya `.hud-glass` dengan **peta 2D SVG interaktif ringan** Kepulauan Indonesia (0 beban FPS, 0 biaya DB):
     - **Pulau Bali (Aktif #1 — Terbuka):** Menyala/aktif dengan tombol cepat ke **Peta 3D Pulau Bali**, **Selat Bali / Spot Dermaga**, **Spot Kapal Selam**, dan **Jalur Udara / Spot Airship**.
     - **Pulau Lainnya (Sumatra, Jawa, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, Papua):** Dapat diklik dengan kartu status **"Wilayah Belum Dipetakan — Segera Hadir"** (ekspansi dibuka setelah Pulau Bali penuh).
2. **3 Spot Persinggahan Statis 3D (0 Biaya DB + Pin Pribadi):**
   - Dapat diakses melalui URL `?spot=<id>` maupun portal 3D lintas-scene (`src/engine/spots.js`), dengan isolasi atmosfer penuh (`sky`, `fog`, pencahayaan, dan visibilitas grup):
     - **`spot-dermaga` (Spot Dermaga — Selat Bali):** Dermaga kayu, mercusuar, siluet kapal, laut tenang; terhubung ke Rumah Perahu Laut, Spot Kapal Selam, Peta Bali, & Rumah Standar.
     - **`spot-kapal-selam` (Spot Kapal Selam — Perairan Dalam):** Dek observasi kapal selam, siluet ikan/gelembung, bayangan lunas kapal; terhubung ke Tabung Bawah Air, Spot Dermaga, & Rumah Perahu Laut.
     - **`spot-airship` (Spot Airship — Jalur Pegunungan):** Dek pesawat udara di atas lautan awan & puncak gunung; terhubung ke Rumah Balon Angkasa, Lorong Gua/Basement, & Peta Bali.
   - Setiap Spot memiliki **Papan Informasi Publik** interaktif yang membuka tab **📌 Pin Pribadi Saya** memakai `houseSlug` virtual (`spot-dermaga`, `spot-kapal-selam`, `spot-airship`) dan `slotId: 'papan-spot'` pada `user_pins/{uid}` yang sudah ada **tanpa mengubah `firestore.rules`**.
3. **Pemutar YouTube Dalam Frame + Tombol YouTube Asli:**
   - Deteksi otomatis tautan YouTube (`watch?v=`, `youtu.be/`, `shorts/`, `live/`) pada tab **📚 Tautan Rumah** dan **📌 Pin Pribadi Saya** (`src/ui/modal-rak.js` & `src/ui/modal-youtube.js`).
   - Menyediakan tombol **▶ Putar di Sini** (`youtube-nocookie.com/embed/<id>`, responsif 16:9, mengosongkan `iframe.src` saat ditutup agar audio/video langsung berhenti) dan **↗ Buka di YouTube** (tab/aplikasi YouTube asli yang lebih hemat baterai di HP).

---

## Fase v1.5 (Pra-Publikasi — Gamifikasi Harta Karun, Featured House, Jejak Publik, & Circuit Breaker 80%)
**Fokus:** Menyiapkan daya tarik kunjungan rutin serta pengaman biaya otomatis skala publikasi sebelum dibuka lebih luas.

1. **Harta Karun / Benda Misterius Deterministik (0 Biaya DB untuk Posisi):**
   - Posisi kemunculan benda misterius dihitung secara deterministik harian di sisi klien berdasarkan tanggal + `slug` rumah/spot (~20–30% rumah publik + Spot Persinggahan setiap hari, 0 read/write tambahan).
   - Batas klaim berpoin maksimal **3x per user per hari** (setelah tercapai tetap dapat diklik lokal dengan **0 Write ke Firestore**).
2. **Pengganti Rumah Demo (`system_config/featured`):**
   - Menggunakan **1 dokumen tunggal** `system_config/featured` yang menyimpan `topHouseSlug` sebagai destinasi beranda utama pengganti Rumah Demo statis.
3. **Jejak Publik FIFO di Spot/Papan:**
   - Catatan singkat pengunjung secara bergiliran (*First-In First-Out* berbatas ketat) pada Papan Informasi Spot/Rumah publik dengan proteksi cooldown anti-spam.
4. **Global Circuit Breaker 80% & Kapasitas Dinamis Admin:**
   - Secara otomatis menghentikan aksi berkuota bagi non-admin saat pemakaian mendekati **80% batas harian**, dengan kapasitas baca/tulis harian yang dapat dinaikkan langsung oleh Admin melalui **Panel Admin** agar proyek Firebase Blaze Plan tetap aman terkendali.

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
