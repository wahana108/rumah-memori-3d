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

---

## Fase v1.8a (Sekarang — Ruang Loker Murid Sekolah, Rombak Eksterior Rumah 360° + Garasi, Corak Dinding, Horizon 360°, & Panel Mural Anti-Error)
**Branch:** `feat/v1.8a-house-360-locker-personalization`
**Fokus:** Ruang Loker Murid (`interior-loker`) untuk semua user login di Sekolah, perombakan eksterior Rumah Standar tropis modern + Garasi Samping + pagar keliling 360° + eksplorasi keliling + `treasureAnchors` halaman belakang, 6 corak dinding prosedural, 3 panorama horizon 360°, Panel Mural URL opsional dengan fallback anti-error total, serta pembaruan utuh `firestore.rules`.

1. **Opsi B Sekolah — Ruang Belajar Pribadi / Loker Murid (`interior-loker`):**
   - Pintu kedua Lantai 2 Sekolah (`lantai2-privat`) dibuka untuk semua akun Google login (non-login mendapat ajakan login ramah; rumah pribadi user tetap 100% privat khusus pemilik).
   - Interior modular baru `interior-loker` (deretan loker murid, meja baca individu, papan catatan, Wide FOV 84°, plafon *cutaway*) terhubung langsung ke tab **📌 Pin Saya** (`user_pins` yang sudah ada, 0 koleksi baru).
2. **Rombak Eksterior Rumah Standar + Garasi + Pagar Keliling 360°:**
   - Eksterior modern tropis 2 lantai yang proporsional (teras berpilar, jendela berbingkai sekeliling, balkon atas, atap rapi) + **Garasi Samping** berpintu gulung interaktif (pintasan ke Peta Pulau / Portal Navigasi).
   - Pagar keliling utuh 4 sisi + halaman belakang (jalan setapak keliling, tanaman sudut, bangku taman belakang), perluasan batas gerak & kolisi dinding di `controls.js` untuk eksplorasi mengalir 360°, serta variasi `treasureAnchors` halaman belakang & samping garasi.
3. **Corak Dinding Prosedural, Panorama Horizon 360°, & Panel Mural Anti-Error:**
   - 6 corak dinding prosedural (`polos`, `bata`, `kayu`, `beton`, `batu-alam`, `garis-modern`) di `src/engine/wall-textures.js` (100% `CanvasTexture`, 0 CORS).
   - Cincin panorama horizon 360° ultra-ringan di `src/engine/horizon-ring.js` (`pantai`, `sawah`, `kota`), aktif khusus di daratan standar.
   - Panel Mural URL opsional (`muralUrl`, HTTPS) dengan validasi dimensi, timeout 6 detik, dan fallback otomatis tanpa error ke corak dinding prosedural.
   - 3 field opsional kompatibel-mundur pada `rumah_users` (`wallPattern`, `horizonTheme`, `muralUrl`) + kontrol UI pada modal buat & atur tampilan rumah + pembaruan utuh `firestore.rules`.

---

## Tahapan Ekspansi Berikutnya

### Fase v1.8b — Perombakan Skala Penuh Gedung Sekolah & Pasar Ekosistem
- Gedung Sekolah skala penuh dengan koridor kelas langsung di Lantai 1 serta Pasar Ekosistem berupa plaza kios terbuka 360°.

### Fase v1.8c — Sinergi 360° pada 4 Tema Rumah Lainnya & Wujud Skala Penuh Bengkel + Balai Latihan
- Sinergi pagar keliling, eksplorasi mengalir, & panorama horizon pada 4 tema rumah lainnya (**Perahu Laut**, **Bawah Air**, **Balon Angkasa**, **Gua Basement**) serta wujud skala penuh **Bengkel** & **Balai Latihan**.
- Opsional **Tantangan Poin Mini-Game CCL** pada Harta Karun Siklus.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
