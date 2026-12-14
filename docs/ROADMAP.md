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

---

## Fase v1.7c (Sekarang — Personalisasi Bentuk Arsitektur Unik per Topik & Konteks Khusus Sekolah: Ruang Guru + Ruang Kelas 3D)
**Branch:** `feat/v1.7c-unique-buildings-school`
**Fokus:** Murni peningkatan visual 3D prosedural ringan dan konteks ruangan di sisi klien — **tanpa mengubah `firestore.rules`** dan **tanpa mengubah `src/config/rumah-store.js`** (0 operasi Read/Write Firestore tambahan).

1. **7 Bentuk Arsitektur Landmark Unik di Peta 3D 4 Pulau (`src/engine/island-scene.js`):**
   - **Pulau Bali:** `sekolah` (gedung memanjang berteras pilar, atap pelana klasik, tiang bendera), `balai-latihan` (pendopo/paviliun terbuka beratap limasan bertingkat & lantai kayu hangat), `pasar` (kios terbuka dengan kanopi tenda bergaris & lapak pajangan).
   - **Pulau Kalimantan:** `cinema` (fasad bioskop gelap berbingkai marquee menyala *emissive* lembut + karpet merah masuk).
   - **Pulau Sulawesi:** `taman-lentera` (gerbang lengkung dengan deretan lentera gantung bercahaya & bangku taman), `hanggar-arcade` (hanggar berkubah futuristik beraksen neon cyan/ungu), `bengkel` (garasi berpintu gulung *rolling door*, kanopi bengkel, & tiang penanda rambu otomotif).
2. **Template Interior Baru `interior-kelas` — Ruang Kelas 3D (`src/engine/interiors.js`):**
   - Ruangan kelas terang hangat dengan papan tulis hijau besar + rak kapur, meja guru, 2–3 baris bangku + meja siswa, lemari arsip kelas, pintu keluar, plafon *cutaway* Mode Atas, dukungan Wide FOV `84°`, `treasureAnchors` modular, dan `drawFittedSignText`.
   - Interaksi: Papan Tulis / Meja Guru → papan tautan slot kelas (3 tab konsisten), Lemari Arsip → tab **📌 Pin Saya**, Pintu Keluar → kembali ke Lantai 2 Sekolah.
3. **Konteks Visual & Label Bangunan Sekolah + Pasar (`src/engine/scene.js`, `src/config/territories.js`, `src/main.js`, `src/ui/modal-rak.js`):**
   - Dekorasi eksterior opsional per wilayah: tiang bendera + label **Ruang Guru & Administrasi** (Lantai 1) & pintu **Ruang Kelas** / **Ruang Kepala / Arsip Privat** (Lantai 2) di Sekolah; kanopi kios tenda bergaris di Pasar; tersembunyi 100% bersih saat di Rumah Standar / Rumah User biasa.
   - Routing pintu publik Lantai 2 (`lantai2-publik`) di wilayah Sekolah menuju `interior-kelas`, serta penyesuaian konteks judul modal Sekolah & Pasar sambil menjaga 3 tab konsisten dan edit Admin `public_boards`.

---

## Tahapan Ekspansi Berikutnya

### Fase v1.8 — Ekspansi Interaktif & Mini-Game Ekosistem
- Opsional **Tantangan Poin Mini-Game CCL** pada Harta Karun Siklus dan perluasan pulau cadangan Nusantara berikutnya.

---

## Catatan Disiplin Pengembangan

- Setiap fase wajib dikerjakan di branch fitur terpisah dari posisi terbaru `main` dan diuji (PC & HP) sebelum *merge*.
- Perubahan **Firestore Security Rules** wajib disinkronkan dan diaudit khusus pada fase yang menyentuh skema/koleksi baru (v1.4 & v1.5).
- Seluruh fitur UI dan 3D wajib menjaga ukuran bundle ringan serta mematuhi kebijakan **Zero-Upload** dan kuota ketat `src/config/limits.js`.
