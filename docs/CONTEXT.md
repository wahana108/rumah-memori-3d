# CONTEXT.md — Proyek "Rumah Memori 3D" (Virtual Sanctuary)

## 1. Visi & Ruang Lingkup Proyek
**Rumah Memori 3D** adalah platform web ringan untuk membangun **unit rumah virtual 3D modular** sebagai jangkar memori (*Method of Loci*). Pengguna dapat memilih template rumah yang tersedia, lalu menyimpan berbagai tautan (CCL E-Book, CCL Playlist, MindMapper, dokumen PDF, gambar referensi, atau tautan eksternal aman) di dalam rak/ruang penyimpanan spesifik di dalam rumah tersebut.

* **Fokus Spasial (Mikro, Bukan Open-World):** Proyek ini **tidak** membangun peta dunia luas. Setiap sesi hanya memuat **1 Rumah + Halaman Depan + Jalan/Gerbang**.
* **Gerbang sebagai Portal Eksternal:** Pintu gerbang/jalan di depan rumah berfungsi sebagai tautan penghubung ke platform eksternal (MindMapper, Google Maps, ekosistem CCL, atau metaverse lain).
* **Independen namun Terintegrasi:** Repositori ini berdiri sendiri (terpisah dari `ccl-gaming-v2` dan `MindMapper Lite`), namun dirancang agar tautan tiap rumah dapat ditempelkan dengan mudah ke kedua platform tersebut.

---

## 2. Tech Stack & Infrastruktur
* **Frontend & 3D Engine:** Vite + Vanilla JavaScript (ES Modules) + **Three.js** + Tailwind CSS.
  * *Alasan:* Ringan di HP & PC, minim *build error* jangka panjang, dan sangat hemat token saat dikelola menggunakan AI (AGY).
* **Hosting & Serverless:** Vercel (gratis, *auto-deploy* dari GitHub).
* **Backend & Database:** Firebase (**mendaur ulang proyek Firebase lama** dengan mendaftarkan Web App baru `rumah-memori-3d`).
  * Menggunakan **Firebase Auth** (Google Login) dan **Cloud Firestore**.
* **Aset 3D:** Geometri dasar Three.js untuk MVP v1.0, lalu beralih ke model `.glb` *low-poly* terkompresi (target ukuran **< 3 MB per rumah**).

---

## 3. Filosofi Operasional, Proteksi Kuota & Skalabilitas (WAJIB DIPATUHI)
Proyek ini dikembangkan secara mandiri dengan prinsip **efisiensi biaya ketat** dan **proteksi penuh terhadap batas kuota Firebase** (meskipun proyek Firebase berstatus Blaze Plan, seluruh arsitektur wajib diperlakukan seketat kuota gratis Spark Plan).

### A. Paradigma Login Opsional
* **Pengunjung (Tanpa Login):** Bebas menjelajahi rumah publik, berkeliling halaman/ruangan, dan membuka tautan di rak (*Read-Only*).
* **Pemilik / Kontributor (Login Google):** Diperlukan hanya untuk membuat rumah, mengedit isi rak, atau (di masa depan) meninggalkan komentar/catatan publik.

### B. Kebijakan "Zero-Upload" (Media Berbasis Tautan)
* **Dilarang membuat fitur upload file/gambar langsung ke Firebase Storage pada fase awal** demi keamanan dan mencegah pembengkakan biaya penyimpanan/bandwidth.
* Seluruh gambar referensi, ikon, atau aset visual menggunakan **URL publik eksternal** (misalnya tautan dari repositori aset GitHub publik atau hosting gambar publik).

### C. Pembatasan Berbasis Parameter Dinamis (*Dynamic Quota Control*)
Semua aktivitas baca/tulis user **wajib dikendalikan oleh parameter terpusat** (melalui file konfigurasi `src/config/limits.js` dan/atau dokumen Firestore `system_config/limits`) agar mudah dilonggarkan jika proyek berkembang di masa depan:
* **Batas Rumah per User:** Misal maks `1` rumah per akun di fase pengembangan.
* **Batas Tautan per Rak:** Misal maks `10` tautan per slot rak.
* **Batas Karakter:** Pembatasan panjang judul, deskripsi, dan URL.
* **Proteksi Fitur Interaksi Publik (Catatan Masa Depan):** Jika ke depan ditambahkan fitur **Buku Tamu, Komentar, atau Galeri Ruang Tamu Publik**, sistem wajib menerapkan:
  * *Rate limiting* (jeda waktu antar-postingan per user, misal 1 komentar per 60 detik).
  * Batas maksimal jumlah komentar per rumah/user.
  * Validasi ketat di **Firestore Security Rules** (sisi server), bukan hanya di UI, guna mencegah *spam* atau serangan bot yang dapat menghabiskan kuota baca/tulis Firestore.

---

## 4. Struktur Folder Modular
Kode wajib dipisah per fungsi agar mudah di-maintenance dan hemat token AI:

```text
rumah-memori-3d/
├── CONTEXT.md                 # Dokumen panduan ini
├── index.html                 # Entry point HTML
├── api/
│   └── cek-link.js            # Vercel Serverless Function (Validasi keamanan URL)
├── public/
│   └── models/                # Tempat menyimpan file 3D .glb (jika lokal)
└── src/
    ├── main.js                # Inisialisasi aplikasi & routing parameter URL (?rumah=...)
    ├── config/
    │   ├── firebase.js        # Inisialisasi Firebase Auth & Firestore
    │   ├── limits.js          # Parameter dinamis batas kuota user (max rumah, max link, dll)
    │   ├── territories.js     # Definisi 4 Teritori Tetap (koordinat, slot & identitas wilayah)
    │   └── rumah-store.js     # Layanan CRUD koleksi Firestore `rumah_users` & cache Jelajah Publik
    ├── engine/
    │   ├── scene.js           # Setup Three.js bangunan (kamera, cahaya, renderer, halaman, rumah & tema)
    │   ├── island-scene.js    # Scene Peta Pulau 3D organik (4 teritori tetap, orbit, pinch/wheel zoom)
    │   ├── controls.js        # Kontrol Hybrid (WASD/Mouse di PC + Tap-to-Go/Touch di HP + Mode Atas)
    │   ├── raycaster.js       # Deteksi klik objek 3D (menghormati halangan dinding/atap)
    │   └── identity.js        # Generator identitas visual otomatis berbasis hash ID (Zero-Upload)
    └── ui/
        ├── modal-rak.js       # Pop-up daftar tautan saat rak diklik & form tambah/hapus link
        ├── modal-gerbang.js   # Pop-up portal eksternal saat gerbang diklik & edit portal
        ├── modal-tema.js      # Panel personalisasi ringan (Nama/Topik, Emoji, Warna Tembok/Langit)
        ├── modal-jelajah.js   # Menu Jelajah Publik hemat kuota (isPublic == true, limit 10, cache sesi)
        └── auth-bar.js        # Tombol login opsional, manajemen rumah & tombol Atur Tampilan
```

---

## 5. Roadmap Pengembangan Lanjutan & Visi Pulau

Bagian ini menyimpan arah jangka panjang proyek agar visi tetap terjaga saat pengembangan dilanjutkan pada sesi berikutnya.

### 1. Status Terkini (Selesai hingga Tahap 4)
* Mesin 3D *low-poly* dasar (jalan depan, gerbang portal, halaman, 1 rumah terbuka, `rak-utama`, `meja-kerja`, `papan-taman`).
* Kontrol navigasi hybrid PC (`WASD`/Panah + *Natural Game Look* mouse drag) & HP (*Tap-to-Go* + *touch drag*), serta **Mode Atas (Bird's-Eye View)** dengan atap rumah tetap solid/utuh dan raycaster yang menghormati halangan dinding/atap.
* Login Google opsional (`auth-bar.js`), routing `/?rumah=<slug>`, dan baca/tulis koleksi Firestore `rumah_users` dengan proteksi kuota (`src/config/limits.js`).

### 2. Tahap 5 (Selesai) — Identitas Visual Otomatis & Personalisasi Ringan
* **Identitas Visual Otomatis (`src/engine/identity.js`):** Hash deterministik dari `slug` atau `ownerId` menghasilkan tema default unik (`warnaTembok`, `warnaLangit`, dan `emblemEmoji` besar via `THREE.CanvasTexture`, tetap mematuhi kebijakan **Zero-Upload**).
* **Personalisasi Ringan Pemilik (`src/ui/modal-tema.js`):** Pemilik rumah dapat mengubah **Nama/Topik Rumah** (maks. 40 karakter), memilih **Emblem Emoji**, serta preset **Warna Tembok** dan **Warna Langit** dengan pembaruan visual 3D secara *real-time*.

### 3. Tahap 6 (Selesai & Dipoles) — Peta Pulau 3D (*Fixed Territory*)
Mengembangkan ruang 1 rumah menjadi **Peta Pulau 3D organik** yang lega dengan **4 bangunan esensial di koordinat permanen** agar otak memiliki jangkar spasial tetap (*Method of Loci*):
* **Rumah Tinggal (Selatan / Pusat):** Catatan personal, arsip umum, MindMapper.
* **Sekolah / Perpustakaan (Timur):** Ilmu pengetahuan, CCL E-Book, CCL Playlist.
* **Taman / Sanctuary (Barat):** Kesehatan, kontemplasi, CCL Latihan.
* **Bengkel / Gubuk Ladang (Utara):** Proyek, pekerjaan, finansial.
* **Aturan Teritori & Jelajah Publik:**
  * Posisi teritori permanen **tidak boleh saling menggantikan**.
  * Tombol pojok **"Jelajah Publik"** melakukan query hemat kuota (`isPublic == true`, `limit(10)`) dengan *cache* memori sesi agar tetap aman dalam batas Spark Plan.
  * Mendukung kontrol zoom halus (scroll *wheel* di PC, *pinch-to-zoom* di HP, serta tombol mini `+` / `-`).
* **Catatan Arsitektur Penskalaan Pulau & Skin (Masa Depan):**
  * Setiap pulau tetap memakai **Teritori Kategori Tetap** (posisi kategori tidak pernah ditukar agar memori spasial pengguna tetap konsisten).
  * Ke depannya, pemilik dapat memilih variasi **Bentuk Pulau (`islandTemplate`)** dan **Model/Skin Bangunan (`buildingModels`)** yang **terkunci sesuai kategori masing-masing** (slot Rumah hanya boleh memakai katalog model rumah, Sekolah hanya model sekolah/perpustakaan, Taman hanya model taman/sanctuary, dan Bengkel hanya model bengkel/ladang).
  * Lahan kosong di kuadran diagonal pulau sengaja disisakan lega untuk bangunan ekspansi gelombang kedua.

### 4. Tahap 7 (Selesai — Rilis `v1.0-rumah-memori`) — Deploy Produksi v1.0 & Keamanan Tautan
* Deploy produksi **v1.0** ke **Vercel** (*auto-deploy* dari GitHub branch `main`).
* Aktivasi Vercel Serverless Function **`/api/cek-link.js`** untuk validasi keamanan URL eksternal (`https://`, tolak skrip & IP privat, + dukungan opsional Google Safe Browsing API v4).
* Penerapan **Firestore Security Rules** produksi pada sisi server.

### 5. Rencana Pengembangan v1.1 (`feat/v1.1-ux-pulau`)
Peningkatan kenyamanan eksplorasi visual, pengalaman mobile, dan konektivitas antar-pulau dengan tetap menjaga performa ringan serta kebijakan *Zero-Upload* & hemat kuota Firestore:
* **v1.1 Gelombang 1 (Sedang Dikerjakan):**
  * **Atmosfer Horizon & Langit Hidup:** Sky Dome prosedural bergradasi halus (`CanvasTexture`), hamparan luas di luar pagar menyatu dengan kabut eksponensial (`THREE.FogExp2`), serta dinamika siang/malam otomatis (300–400 bintang `THREE.Points` saat tema gelap/malam; pendaran hangat horizon saat siang/senja).
  * **Zoom FOV di Eksplorasi Rumah:** Zoom kamera halus (`FOV 45°–85°`) melalui *scroll* mouse (PC), *pinch-to-zoom* 2 jari (HP), dan tombol mini `+` / `−` di pojok layar.
  * **Jejak Langkah / Panah Arah Memudar:** Jejak panah bercahaya ringan (*object pool*) yang muncul berurutan menuju titik *Tap-to-Go* lalu memudar (*fade out*).
  * **Thumbnail Gambar Opsional di Rak & Papan Informasi:** Input opsional `imageUrl` (`https://`, *Zero-Upload*) dengan pratinjau `loading="lazy"` dan *fallback* aman saat gambar gagal dimuat.
* **v1.1 Gelombang 2 (Berikutnya):**
  * **2 Portal Benda Langit (*"Next House"*):** Objek langit interaktif untuk berpindah/melompat cepat ke rumah publik berikutnya.
  * **2 Pulau Tetangga Terpotong di Peta Pulau:** Siluet 2 pulau tetangga di kejauhan untuk memperkaya nuansa kepulauan hidup tanpa membebani performa.
  * **Pencarian Hemat Kuota di Jelajah Publik:** Filter/pencarian cepat di sisi klien/query terbatas pada menu Jelajah Publik agar tetap aman dalam kuota baca Spark Plan.

### 6. Tahap 8 (Ekspansi Masa Depan)
* **Komentar / Buku Tamu Terbatas:** Pemilik rumah dapat menghapus atau menyembunyikan komentar; dibatasi jumlah komentar per hari & jeda waktu (*cooldown*) melalui parameter global (`system_config/limits`) serta validasi ketat di Firestore Rules untuk mencegah *spam* dan kebocoran kuota.
* **Pintu Kamar / Gerbang Terkunci:** Secara *default* terbuka; tertutup otomatis jika pemilik memasang kata sandi (*password*) sederhana.
* **Ekspansi Bangunan Gelombang 2:** Penambahan bangunan baru (Rumah Sakit, Taman Bermain, dll.) pada slot lahan kosong di pulau tanpa menggeser 4 teritori esensial.
