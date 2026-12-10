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

---

## Fase v1.5 (Pra-Publikasi — Tahap Akhir)
**Fokus:** Menyiapkan pengaman biaya otomatis skala publikasi (server + client) serta interaksi Jejak Publik FIFO yang hemat kuota sebelum dibuka lebih luas.

### Fase v1.5c (Sekarang — Global Circuit Breaker 80% & Jejak Publik FIFO)
**Branch:** `feat/v1.5c-circuit-breaker`
1. **Global Circuit Breaker 80% (`system_config/limits` — Server + Client):**
   - Dokumen tunggal `system_config/limits` (dibaca maks. 1x/sesi + cache memori) menyimpan kapasitas harian (`dailyReadBudget`, `dailyWriteBudget`), ambang batas trip (`tripThresholdPercent`, default `80%`), pemakaian harian terpantau (`observedReadsToday`, `observedWritesToday`, `observedDayId` berbasis hari UTC), serta sakelar darurat manual (`manualEmergencyReadOnly`).
   - Saat aktif, seluruh operasi tulis non-admin ditahan (baik di klien maupun server `firestore.rules`) dan query daftar berat jatuh ke cache/fallback, sementara Admin tetap memiliki akses penuh untuk menaikkan kapasitas atau mematikan mode darurat langsung dari Panel Admin.
   - Dilengkapi penjaga *runaway* lokal per browser (`localStorage` harian) dan banner status tipis non-intrusif di HUD.
2. **Jejak Publik FIFO (`public_footprints/{boardId}` — Lazy Load & Anti-Spam):**
   - 1 dokumen per papan (`spot-dermaga`, `spot-kapal-selam`, `spot-airship`, dan `house-<slug>` untuk `papan-taman`), dimuat *lazy* hanya saat tab **👣 Jejak Publik** dibuka (lalu di-cache di memori sesi).
   - Maksimal **15 catatan FIFO** (maks. 120 karakter polos), batas kirim non-admin **2x/hari**, anti pesan beruntun 2x oleh UID sama di papan yang sama, serta moderasi hapus oleh Admin atau pemilik catatan.

---

## Fase v1.5.1 (Berikutnya — Polish UX HP & Perburuan 3D)
**Fokus:** Penyempurnaan pengalaman layar HP mendatar (*landscape*), kenyamanan navigasi dalam ruangan, serta kejelasan visual perburuan 3D sebelum ekspansi pulau baru.

1. **Form Portal Ramah Layar HP Mendatar:** Melipat secara default form **"Atur Tautan Portal"** pada layar HP *landscape* agar tombol aksi utama langsung terlihat tanpa scroll panjang.
2. **Gulungan Peta Tahap 1 Berupa Benda 3D Fisik:** Menghadirkan objek gulungan peta 3D fisik yang dapat ditemukan dan diklik langsung di dekat papan/ruang target Tahap 1.
3. **Variasi Posisi Benda Misterius & Hitbox Ramah Jari:** Menambah variasi penempatan benda misterius (termasuk balon mini / perahu kecil) disertai *hitbox* yang lebih nyaman di-tap dengan jari di perangkat layar sentuh.
4. **Jurnal Petunjuk Lebih Jelas & Aksesibel:** Menambahkan ilustrasi SVG benda target serta tombol perbesar/perkecil teks **`A− / A+`** pada modal Jurnal Petunjuk.
5. **Wide FOV Zoom Out di Dalam Ruangan:** Memperlebar batas *Zoom Out FOV* saat berada di dalam ruangan rumah agar sudut pandang terasa lebih lega di layar HP.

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
