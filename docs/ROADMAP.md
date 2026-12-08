# ROADMAP.md — Rencana Pengembangan Bertahap Rumah Memori 3D

Dokumen ini mencatat tahapan pengembangan **Rumah Memori 3D** secara kronologis agar setiap perubahan terisolasi per fase, mudah diuji, mudah di-*debug*, serta tetap mematuhi prinsip **efisiensi biaya ketat (target Rp 0 di Blaze Plan)**, **Zero-Upload**, dan **ringan di perangkat mobile**.

---

## Ringkasan Fase Selesai (Fondasi)

- **v1.0 (`v1.0-rumah-memori` — Selesai):** Mesin 3D *low-poly* dasar, navigasi hybrid PC/HP, Mode Atas (*Bird's-Eye View*), login Google opsional, CRUD koleksi Firestore `rumah_users`, personalisasi tema dasar, Peta Pulau 3D (4 Teritori Tetap + Jelajah Publik hemat kuota), serta serverless `/api/cek-link.js` & Firestore Security Rules produksi.
- **v1.1 (`feat/v1.1-ux-pulau` — Selesai):** Sky Dome prosedural & bintang malam, Zoom FOV halus (`45°–85°`), pion 3D & jejak panah *Tap-to-Go* (object pool), thumbnail gambar opsional (*Zero-Upload*), 2 Portal Benda Langit (*Next House*), 2 Pulau Tetangga di kejauhan, serta pencarian hemat kuota di Jelajah Publik.
- **v1.2 (`feat/v1.2-mobile-ux-roadmap` — Selesai):** Perbaikan bug *click-through* modal di HP (*ghost-click guard* + jeda 350ms), *glassmorphism* tipis HUD, tombol Fokus (Hide/Show HUD), serta tombol Fullscreen dengan *graceful fallback*.
- **v1.3 (`feat/v1.3-horizon-themes` — Selesai):** 5 tema lingkungan modular ringan (`standar`, `balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`), horizon minim-void dengan 3 portal interaktif (`balon-portal`, `perahu-portal`, `ujung-jalan-portal`), validasi *Strict Theme Matching* (1x baca Firestore), tombol/portal Kembali, serta isolasi penuh atmosfer Peta Pulau.
- **v1.4 (`feat/v1.4-vertical-privacy` — Selesai):** Revisi `gua-basement` menjadi Lorong Gua Berpintu (4 pintu kamar + tangga naik + portal ujung lorong), Lantai 2 / Loteng dengan Panah Atas/Turun *smooth lerp*, akses dua arah `perahu-laut` ↔ `bawah-air`, serta sistem Kamar Publik vs Kamar Privat yang terpisah aman ke sub-koleksi `rumah_users/{slug}/private_rooms/{roomId}`.

---

## Fase v1.4.5 (Sekarang — Pondasi Tier, Multi-Rumah, Pin Memori Pribadi, & Konsep Spot Persinggahan)
**Branch:** `feat/v1.4.5-multi-house-pins`  
**Fokus:** Memoles visual Lantai 2, menyiapkan pondasi hak akses berbasis **Tier** dan multi-rumah, serta memungkinkan setiap user menaruh **Pin Memori Pribadi** lintas-rumah secara sangat hemat kuota Firestore.

1. **Perbaikan Visual Label Lantai 2:**
   - Menyesuaikan tinggi plafon Lantai 2 & posisi Y label pintu kamar (`lantai2-publik`, `lantai2-privat`) agar seluruh label objek interaktif di Lantai 1, Lantai 2, dan Lorong Basement terlihat utuh dari sudut pandang normal maupun Mode Atas.
2. **Skema Hak Akses Sistem Tier & Multi-Rumah (Siap Panel Admin Khusus):**
   - Mengadopsi sistem **Tier** terpusat (`src/config/limits.js`) yang nantinya dikelola melalui halaman **Panel Admin** khusus:
     - **`default`:** maks `1` rumah, `20` Pin Pribadi.
     - **`supporter`:** maks `3` rumah, `50` Pin Pribadi.
     - **`patron`:** maks `5` rumah, `100` Pin Pribadi.
     - **`admin`:** maks `20` rumah, `200` Pin Pribadi (deteksi awal aman via `VITE_ADMIN_EMAILS`).
   - Menu **"Rumah Saya"** di Auth Bar untuk melihat seluruh rumah milik akun, berpindah rumah 1-klik, dan membuat rumah baru dengan pilihan `slug` & `themeId` sesuai batas tier.
3. **Pin Memori Pribadi Lintas-Rumah (`user_pins/{uid}`):**
   - Menyimpan seluruh pin catatan/tautan pribadi milik user pada rak/kamar publik rumah mana saja dalam **1 dokumen tunggal** `user_pins/{uid}` (maksimal **1x baca per sesi** + cache memori lokal) agar tetap efisien Spark/Blaze Rp 0.
   - Antarmuka 2 tab di modal rak/kamar: **Tautan Rumah** dan **📌 Pin Pribadi Saya**.
4. **Konsep Spot Persinggahan Statis (Lanjutan v1.4.5 — 0 Biaya DB):**
   - Lingkungan 3D ringan yang dirender murni di sisi klien tanpa dokumen Firestore khusus, berfungsi sebagai *hub* pemandangan sekaligus titik transit antar-tema:
     - **Dermaga Persinggahan:** Hub tepi laut yang menghubungkan halaman daratan standar dengan pelayaran menuju tema `perahu-laut` & kapal selam.
     - **Kapal Selam / Stasiun Selam:** Titik transit pemandangan laut dalam menuju berbagai rumah bertema `bawah-air` maupun kembali ke permukaan.
     - **Airship / Stasiun Langit (ISS):** Hub angkasa tinggi yang menghubungkan peluncuran ke rumah-rumah bertema `balon-angkasa` dan panorama horison kepulauan.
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
