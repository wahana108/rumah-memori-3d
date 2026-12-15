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
- **v1.7a (`feat/v1.7a-theme-interiors-eco-fixes` — Selesai):** Interior modular 3D lengkap untuk seluruh 5 tema rumah (`interior-kamar`, `interior-bunker`, `interior-kapal`, `interior-kapsul`, `interior-kabin-langit`), Smart Eco Mode hemat baterai HP (`pixelRatio` adaptif maks. 1.5 mobile / 2 desktop, auto-pause tab tersembunyi & saat modal terbuka, mode idle ~9 FPS setelah 6 detik diam), helper auto-fit teks `drawFittedSignText` untuk papan gerbang/fasad/pulau/interior, serta perbaikan geometri *headboard* kasur.
- **v1.7b (`feat/v1.7b-island-nav-facility-admin` — Selesai):** Navigasi melingkar 8 wilayah Nusantara (`NUSANTARA_RING_ORDER`, 2 pulau tetangga 3D interaktif + tombol HUD `⬅`/`➡` + modal lompat cepat pulau cadangan), fix bug "Sekolah Laut" lewat penguncian `requiredTheme: 'standar'` pada landmark daratan, manajemen tautan 7 fasilitas publik oleh Admin (`system_config/public_boards`, maks. 1× baca/sesi + CRUD di tempat + ringkasan Panel Admin), konsistensi 3 tab (`📚 Tautan`, `📌 Pin Saya`, `👣 Jejak Publik` *lazy-load* `facility-*`), contoh & deteksi aman Channel YouTube `@inspirabetterworld`, serta pembaruan utuh `firestore.rules`.
- **v1.7c (`feat/v1.7c-unique-buildings-school` — Selesai):** 7 arsitektur landmark 3D low-poly unik di Peta 3D 4 Pulau (Sekolah, Balai Latihan Pendopo, Pasar Kanopi Bergaris, Cinema Marquee & Karpet Merah, Taman Lentera, Hanggar Arcade Neon, Bengkel Rolling Door & Rambu), template interior baru **`interior-kelas` (Ruang Kelas 3D)** lengkap dengan Papan Tulis, Meja Guru, bangku siswa, & Lemari Arsip Pin, serta konteks visual/label Sekolah (**Ruang Guru & Administrasi** + tiang bendera) dan Pasar (kanopi tenda) yang terisolasi bersih dari Rumah Standar.
- **v1.8a (`feat/v1.8a-house-360-locker-personalization` — Selesai):** Ruang Loker Murid Sekolah (`interior-loker`) untuk semua user login terhubung ke `user_pins`, perombakan eksterior Rumah Standar tropis modern + Garasi Samping interaktif + pagar keliling 360° + eksplorasi belakang rumah, 6 corak dinding prosedural (`wall-textures.js`), cincin panorama horizon 360° (`horizon-ring.js`), Panel Mural URL anti-CORS, fix z-fighting Lantai 2 (lis eksterior berongga + transisi lantai aman), serta validasi `affectedKeys()` diff-safe pada `firestore.rules`.

---

## Fase v1.8b (Sekarang — Master Blueprint v2.0, Fix Horizon Mode Atas, Pagar Tinggi + Jelajah Luar Pagar 360°, Personalisasi Pagar Anti-CORS, & Skema 2 Lapis `Lingkungan × houseModel`)
**Branch:** `feat/v1.8b-horizon-fix-outer-fence-house-models`
**Fokus:** Dokumentasi Cetak Biru v2.0, perbaikan cincin horizon di Mode Atas, peningkatan pagar & eksplorasi 360° di luar pagar dalam Mode Jalan biasa, personalisasi warna & gambar pagar anti-CORS, serta arsitektur skalabel 2 lapis (`themeId × houseModel`) dengan 3 sub-model bangunan daratan yang kontras + penguncian skema skalabel terakhir di `firestore.rules`.

1. **Fix Cincin Horizon di Mode Atas (`horizon-ring.js`, `scene.js`, `main.js`):**
   - Memperbesar radius cincin horizon jauh di luar halaman, jalur luar pagar, dan area dermaga/tower Spot Laut sehingga garis panorama tidak pernah memotong tower maupun papan labelnya.
   - Menyembunyikan cincin horizon otomatis saat **Mode Atas** aktif (`horizonRing.visible = false`) agar tampilan denah & label Spot Laut 100% bersih, dan menampilkannya kembali saat kembali ke Mode Jalan (khusus lingkungan daratan standar).
2. **Pagar Lebih Tinggi, Jelajah Luar Pagar 360° (Mode Jalan), & Personalisasi Pagar Anti-CORS:**
   - Pagar keliling setinggi ~1.65m dengan pilar, lis atas/bawah elegan, serta perluasan daratan + jalur lingkar luar pagar di keempat sisi + kolisi pagar utuh di `controls.js` (keluar lewat bukaan gerbang depan lalu mengitari seluruh sisi luar pagar 360° dalam Mode Jalan biasa).
   - Variasi 2 `treasureAnchors` opsional di jalur luar pagar (sisi kiri & belakang luar pagar).
   - 2 field opsional kompatibel-mundur (`fenceColor`, `fenceImageUrl`) dengan proteksi CORS + timeout 6 detik + fallback otomatis ke warna pagar tanpa error/hitam + kontrol UI di modal Atur Tampilan.
3. **Arsitektur 2 Lapis Skalabel (`themeId × houseModel`) & 3 Sub-Model Daratan Kontras:**
   - Registri modular `src/config/house-models.js` (`HOUSE_MODELS_BY_THEME`, `resolveHouseModel`) untuk semua 5 tema lingkungan.
   - 3 siluet arsitektur daratan (`standar`) yang kontras penuh dengan 100% slot & interior tetap berfungsi utuh:
     - `tropis-modern` (Default — Rumah Tropis Modern 2 Lantai + balkon + garasi samping).
     - `pendopo-nusantara` (Pendopo / Joglo Nusantara — atap limasan/joglo bertingkat lebar, mahkota *mustaka*, pilar kayu hangat & *umpak* batu).
     - `studio-bengkel` (Studio & Bengkel Industrial — atap miring tunggal *mono-pitch*, rangka besi gelap & *X-bracing*, jendela tinggi, kanopi kerja menonjol).
   - Penguncian skema skalabel terakhir di `firestore.rules` (regex `^[a-z0-9-]{2,32}$` untuk `themeId` & `houseModel`, plus `fenceColor` & `fenceImageUrl`, mempertahankan `isVerifiedAdmin()` & *diff-safe* `isValidHouseUpdate()`).

---

## Cetak Biru Menuju v2.0 (Master Blueprint)

### Prinsip Pemisahan Properti (2 Pilar Data)
1. **Rumah Pribadi User (`rumah_users/{houseId}` + `private_rooms`):**
   - Aset personal milik akun pengguna (identitas visual, slot tautan pribadi/publik, kamar privat, portal horizon/langit, corak dinding, pagar, mural, tema lingkungan & model bangunan).
   - Dilindungi validasi `affectedKeys()` *diff-safe* + Global Circuit Breaker 80%.
2. **Fasilitas Publik Admin (`system_config/public_boards` + `public_footprints/facility-*`):**
   - Aset komunitas bersama di 4 Pulau Nusantara (Sekolah, Pasar Ekosistem, Balai Latihan, Cinema/Arcade, Taman Lentera, Bengkel, dll.) yang tautannya dikurasi Admin tanpa mencampur data rumah pribadi user, tetap ramah kuota (1× baca/sesi + *lazy-load* jejak publik).

### Arsitektur Rumah 2 Lapis Skalabel (`Lingkungan × houseModel`)
- **Lapis 1 — Tema Lingkungan (`themeId`):** Menentukan dunia sekitar, atmosfer langit/kabut, daratan/lautan/awan/gua, dan portal kontekstual (`standar`, `balon-angkasa`, `perahu-laut`, `gua-basement`, `bawah-air`, siap diperluas ke `luar-angkasa` dsb.).
- **Lapis 2 — Sub-Model Bangunan (`houseModel`):** Menentukan wujud arsitektur bangunan di atas lingkungan tersebut (mis. `tropis-modern`, `pendopo-nusantara`, `studio-bengkel` pada `standar`).
- Keduanya divalidasi dengan pola slug aman `^[a-z0-9-]{2,32}$` di `firestore.rules` sehingga penambahan tema atau sub-model baru ke depan cukup dilakukan di kode klien (`src/config/house-models.js` & `src/engine/`) **tanpa perlu mengubah `firestore.rules` lagi**.

### Peta Tahapan Menuju v2.0
1. **v1.8b (Sekarang):** Master Blueprint v2.0, fix horizon Mode Atas, pagar tinggi + jelajah luar pagar 360° + personalisasi pagar anti-CORS, skema 2 lapis `themeId × houseModel` + 3 model daratan kontras, & penguncian skema skalabel `firestore.rules`.
2. **v1.8c — Wujud Skala Penuh Fasilitas Publik:** Perombakan skala penuh **Gedung Sekolah** (koridor kelas langsung di Lantai 1), **Pasar Ekosistem** (plaza kios terbuka 360°), **Balai Latihan**, dan **Bengkel**.
3. **v1.9a — Sinergi 360° Lintas Tema & Ekspansi Lingkungan Baru:** Sinergi pagar/dek keliling, jelajah 360°, & variasi sub-model pada 4 tema rumah lainnya (`perahu-laut`, `bawah-air`, `balon-angkasa`, `gua-basement`) + opsi tema lingkungan baru (seperti **Luar Angkasa / Stasiun Orbit**).
4. **v1.9b — Siklus Waktu Dinamis & Audio Prosedural Opsional:** Siklus suasana **Siang / Sore / Malam berbintang** yang halus serta audio prosedural ultra-ringan Web Audio API (burung, jangkrik, langkah kaki, ombak — *mute* default/opsional, 0 file MP3 berat, patuh penuh pada Smart Eco Idle & tab tersembunyi).
5. **v2.0 — Production Ready:** Audit performa menyeluruh PC/HP, pemolesan aksesibilitas & UX onboarding, dokumentasi rilis penuh, dan stabilisasi produksi berbiaya Rp 0.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** dikunci skalabel pada v1.8b agar ekspansi tema & model bangunan berikutnya bebas dari perubahan rules berulang.
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
