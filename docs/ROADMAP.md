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

---

## Fase v1.4.6 (Sekarang — Edit/Hapus Rumah & Manajemen Tier User Live di Panel Admin)
**Branch:** `feat/v1.4.6-house-crud-user-tiers`  
**Fokus:** Melengkapi siklus hidup manajemen rumah pemilik (ubah judul & hapus rumah dengan konfirmasi aman) serta menghadirkan manajemen **Tier User** dan **Custom Limit Rumah** secara live melalui koleksi `user_profiles/{uid}` di Panel Admin.

1. **Edit Judul Rumah (`updateHouseName`):**
   - Pemilik dapat mengubah nama tampilan rumah (`name`, maks. `60` karakter) langsung dari panel **"🎨 Atur Tampilan"** maupun dari daftar **"🏡 Rumah Saya"**.
   - Perubahan nama tidak mengubah `slug` URL sehingga seluruh tautan portal tetap utuh, dan judul di HUD & papan 3D langsung diperbarui secara real-time.
2. **Hapus Rumah Aman (`deleteUserHouse`):**
   - Tombol **🗑 Hapus Rumah** pada setiap kartu rumah milik user di modal **"🏡 Rumah Saya"** dengan dialog konfirmasi keamanan (wajib mengetik ulang `slug` rumah sebelum tombol hapus aktif).
   - Membersihkan dokumen sub-koleksi `private_rooms` terlebih dahulu sebelum menghapus dokumen utama rumah agar tidak ada data yatim (*orphan data*).
   - Jika rumah yang dihapus sedang dibuka, pengguna otomatis dialihkan ke rumah lain miliknya (atau ke Rumah Demo bila sudah tidak memiliki rumah).
3. **Sinkronisasi Profil Hemat Kuota (`user_profiles/{uid}`) & Tab "Kelola User" di Panel Admin:**
   - Saat login, aplikasi membaca dokumen `user_profiles/{uid}` maksimal **1x per sesi** (tersimpan di cache memori dan dibersihkan saat logout), serta membuat profil default otomatis (`tier: 'default'`, `customMaxHouses: null`) bila belum ada.
   - `resolveUserTier()` menggunakan `tier` dan `customMaxHouses` dari `user_profiles/{uid}` sebagai acuan limit aktif, sambil tetap memprioritaskan tier `admin` bagi email yang terdaftar di `VITE_ADMIN_EMAILS`.
   - Tab **"👥 Kelola User"** khusus Admin di `modal-admin.js` dengan kolom pencarian email/nama (dibatasi maksimal **20 user per muat**), dropdown ubah Tier (`default`, `supporter`, `patron`, `admin`), dan input opsional `Custom Limit Rumah`.
4. **Pembaruan Utuh `firestore.rules`:**
   - Menambahkan blok aturan aman `match /user_profiles/{userId}` (user hanya boleh `get` miliknya & `create` awal dengan `tier == 'default'` dan `customMaxHouses == null`; hanya Admin terverifikasi yang boleh `list` dan `update` `tier` / `customMaxHouses`) tanpa merusak aturan `rumah_users`, `private_rooms`, `user_pins`, dan *default deny*.

---

## Konsep Lanjutan (Spot Persinggahan Statis — 0 Biaya DB)
- Lingkungan 3D ringan sisi klien tanpa dokumen Firestore khusus (**Dermaga Persinggahan**, **Kapal Selam / Stasiun Selam**, **Airship / Stasiun Langit**) sebagai *hub* transit antar-tema dan calon lokasi harta karun harian di Fase v1.5.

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
