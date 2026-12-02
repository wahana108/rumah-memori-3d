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
    │   └── limits.js          # Parameter dinamis batas kuota user (max rumah, max link, dll)
    ├── engine/
    │   ├── scene.js           # Setup Three.js (kamera, cahaya, renderer, halaman & rumah)
    │   ├── controls.js        # Kontrol Hybrid (WASD/Mouse di PC + Tap-to-Go/Touch di HP)
    │   └── raycaster.js       # Deteksi klik objek 3D (Rak, Meja, Pintu Gerbang)
    └── ui/
        ├── modal-rak.js       # Pop-up daftar tautan saat rak diklik & form tambah link
        ├── modal-gerbang.js   # Pop-up portal eksternal saat gerbang diklik
        └── auth-bar.js        # Tombol login opsional & status user
```
