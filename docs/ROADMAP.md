# ROADMAP.md — Rencana Pengembangan Bertahap Rumah Memori 3D

Dokumen ini mencatat tahapan pengembangan **Rumah Memori 3D** secara kronologis agar setiap perubahan terisolasi per fase, mudah diuji, mudah di-*debug*, serta tetap mematuhi prinsip **efisiensi biaya ketat (target Rp 0 di Blaze Plan)**, **Zero-Upload**, dan **ringan di perangkat mobile**.

---

## Ringkasan Fase Selesai (Fondasi)

- **v1.0 (`v1.0-rumah-memori` — Selesai):** Mesin 3D *low-poly* dasar, navigasi hybrid PC/HP, Mode Atas (*Bird's-Eye View*), login Google opsional, CRUD koleksi Firestore `rumah_users`, personalisasi tema dasar, Peta Pulau 3D (4 Teritori Tetap + Jelajah Publik hemat kuota), serta serverless `/api/cek-link.js` & Firestore Security Rules produksi.
- **v1.1 (`feat/v1.1-ux-pulau` — Selesai):** Sky Dome prosedural & bintang malam, Zoom FOV halus (`45°–85°`), pion 3D & jejak panah *Tap-to-Go* (object pool), thumbnail gambar opsional (*Zero-Upload*), 2 Portal Benda Langit (*Next House*), 2 Pulau Tetangga di kejauhan, serta pencarian hemat kuota di Jelajah Publik.
- **v1.2 (`feat/v1.2-mobile-ux-roadmap` — Selesai):** Perbaikan bug *click-through* modal di HP (*ghost-click guard* + jeda 350ms), *glassmorphism* tipis HUD, tombol Fokus (Hide/Show HUD), serta tombol Fullscreen dengan *graceful fallback*.
- **v1.3 (`feat/v1.3-horizon-themes` — Selesai):** 5 tema lingkungan modular ringan (`standar`, `balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`), horizon minim-void dengan 3 portal interaktif (`balon-portal`, `perahu-portal`, `ujung-jalan-portal`), validasi *Strict Theme Matching* (1x baca Firestore), tombol/portal Kembali, serta isolasi penuh atmosfer Peta Pulau.

---

## Fase v1.4 (Sekarang — Navigasi Vertikal, Lorong Basement, & Privasi Kamar)
**Branch:** `feat/v1.4-vertical-privacy`  
**Fokus:** Memperluas ruang eksplorasi secara vertikal, mengubah tema `gua-basement` menjadi lorong berpintu yang imersif, menambah konektivitas dua arah antar-tema (`perahu-laut` ↔ `bawah-air`), serta memisahkan konten kamar publik vs privat secara aman di Firestore.

1. **Revisi Tema `gua-basement` Menjadi Lorong Berpintu:**
   - Mengganti tampilan rumah utuh di dalam gua menjadi **lorong bawah tanah/gua** dengan 4 pintu kamar di sisi kiri & kanan, tangga naik kembali ke permukaan/rumah standar, serta portal ujung lorong menuju basement lain/acak (minimal 2 akses keluar).
2. **Navigasi Vertikal & Konektivitas Dua Arah:**
   - **Panah Atas (Lantai 2 / Loteng):** Kamera meluncur halus (*smooth lerp*) naik ke ruang Lantai 2 yang dilengkapi pintu kamar tambahan & panah turun kembali ke Lantai 1.
   - **Panah Bawah (Akses Basement):** Portal terikat tema menuju `gua-basement` (bisa ditautkan ke slug basement pemilik dengan validasi tema, atau masuk ke demo/acak basement).
   - **Akses Dua Arah `perahu-laut` ↔ `bawah-air`:** Titik menyelam di dek perahu menuju `bawah-air`, dan siluet lunas kapal di permukaan atas kubah kaca `bawah-air` menuju `perahu-laut`.
3. **Sistem Kamar Publik vs Kamar Privat (Aman di Firestore):**
   - **Kamar Publik:** Pintu terbuka; seluruh pengunjung dapat membaca tautan (*Read-Only*).
   - **Kamar Privat:** Pintu tertutup/terkunci bagi pengunjung non-pemilik; tautan privat dipisahkan ke sub-koleksi khusus `rumah_users/{slug}/private_rooms/{roomId}` (tidak pernah disimpan di dokumen rumah publik) dan dilindungi **Firestore Security Rules** agar hanya dapat dibaca dan ditulis oleh `ownerId`.

---

## Fase v1.4.5 (Berikutnya — Spot Persinggahan / Hub Pemandangan 0 Biaya DB)
**Fokus:** Menghadirkan ruang persinggahan publik statis (*client-side*, **0 biaya baca/tulis Firestore**) sebagai jembatan visual antar-tema sekaligus panggung interaksi sosial & eksplorasi ringan.

1. **Konsep Spot Persinggahan Statis (0 Biaya DB):**
   - Lingkungan 3D ringan yang dirender murni di sisi klien tanpa dokumen Firestore khusus, berfungsi sebagai *hub* pemandangan sekaligus titik transit antar-tema:
     - **Dermaga Persinggahan:** Hub tepi laut yang menghubungkan halaman daratan standar dengan pelayaran menuju tema `perahu-laut` & kapal selam.
     - **Kapal Selam / Stasiun Selam:** Titik transit pemandangan laut dalam menuju berbagai rumah bertema `bawah-air` maupun kembali ke permukaan.
     - **Airship / Stasiun Langit (ISS):** Hub angkasa tinggi yang menghubungkan peluncuran ke rumah-rumah bertema `balon-angkasa` dan panorama horison kepulauan.
2. **Integrasi Masa Depan dengan Gamifikasi v1.5:**
   - Spot Persinggahan juga dirancang sebagai calon lokasi kemunculan **benda misterius / harta karun deterministik harian** pada Fase v1.5 agar pengunjung memiliki alasan rutin untuk singgah dan menjelajah antar-hub tanpa menambah beban database.

---

## Fase v1.5 (Gamifikasi Harta Karun & Circuit Breaker)
**Fokus:** Menambah daya tarik kunjungan antar-rumah dengan biaya database minimal sekaligus memasang rem pengaman biaya global.

1. **Harta Karun / Benda Misterius Deterministik (0 Biaya DB untuk Posisi):**
   - Posisi kemunculan benda misterius dihitung secara deterministik harian di sisi klien berdasarkan tanggal + `slug` rumah (0 pembacaan/penulisan DB tambahan).
   - Hanya muncul di sekitar **~20–30% rumah publik** setiap hari untuk menjaga rasa penasaran dan mendorong eksplorasi.
2. **Batas Klaim Berpoin (Anti-Spam & Hemat Write):**
   - Maksimal **3x klaim berpoin per user per hari**.
   - Setelah kuota 3x tercapai, benda misterius tetap dapat diklik sebagai hiburan/interaksi lokal dengan **0 Write ke Firestore**.
3. **Pengganti Rumah Demo (`system_config/featured`):**
   - Menggunakan **1 dokumen tunggal** `system_config/featured` yang menyimpan `topHouseSlug` (rumah juara teratas) sebagai destinasi beranda utama pengganti Rumah Demo statis.
4. **Global Circuit Breaker & Parameter Admin:**
   - Kontrol terpusat untuk batas baca/tulis harian, batas komentar/baris, serta **mode darurat *Read-Only*** (mematikan seluruh operasi Write sementara bila trafik melonjak) agar proyek Firebase Blaze Plan tetap beroperasi di biaya **Rp 0** selama fase pengembangan.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
