# ROADMAP.md — Rencana Pengembangan Bertahap Rumah Memori 3D

Dokumen ini mencatat tahapan pengembangan **Rumah Memori 3D** secara kronologis agar setiap perubahan terisolasi per fase, mudah diuji, mudah di-*debug*, serta tetap mematuhi prinsip **efisiensi biaya ketat (target Rp 0 di Blaze Plan)**, **Zero-Upload**, dan **ringan di perangkat mobile**.

---

## Ringkasan Fase Selesai (Fondasi)

- **v1.0 (`v1.0-rumah-memori` — Selesai):** Mesin 3D *low-poly* dasar, navigasi hybrid PC/HP, Mode Atas (*Bird's-Eye View*), login Google opsional, CRUD koleksi Firestore `rumah_users`, personalisasi tema dasar, Peta Pulau 3D (4 Teritori Tetap + Jelajah Publik hemat kuota), serta serverless `/api/cek-link.js` & Firestore Security Rules produksi.
- **v1.1 (`feat/v1.1-ux-pulau` — Selesai):** Sky Dome prosedural & bintang malam, Zoom FOV halus (`45°–85°`), pion 3D & jejak panah *Tap-to-Go* (object pool), thumbnail gambar opsional (*Zero-Upload*), 2 Portal Benda Langit (*Next House*), 2 Pulau Tetangga di kejauhan, serta pencarian hemat kuota di Jelajah Publik.

---

## Fase v1.2 (Sekarang — Mobile UX & Fokus Layar)
**Branch:** `feat/v1.2-mobile-ux-roadmap`  
**Fokus:** Memperbaiki pengalaman layar sentuh di HP dan membersihkan kepadatan antarmuka (HUD) tanpa mengubah skema atau logika Firebase.

1. **Perbaikan Bug *Click-Through* Modal di HP (`src/engine/raycaster.js`, `src/ui/modal-rak.js`):**
   - Mencegah *ghost click* dari event sentuh kanvas Three.js menembus masuk dan langsung mengklik tautan di tengah modal daftar rak saat modal baru muncul.
   - Proteksi jeda `pointer-events` (~320–350ms) pada isi daftar tautan ketika modal baru dibuka, ditambah pencegahan *synthetic click* pasca-tap di layar sentuh.
2. **Optimasi Transparansi & Tombol Hide/Show HUD (Mode Bersih):**
   - Mengurangi ketebalan opacity latar gelap pada panel HUD (identitas rumah, auth bar, petunjuk, dan tombol kontrol) menjadi gaya *glassmorphism* tipis agar dunia 3D tetap terlihat lega di layar HP.
   - Menambahkan **1 tombol kecil (ikon Mata / "Fokus")** yang selalu mudah dijangkau di pojok layar untuk menyembunyikan dan menampilkan kembali seluruh panel HUD (mode eksplorasi bersih).
3. **Tombol Fullscreen:**
   - Menambahkan tombol **Fullscreen** berbasis Fullscreen API (`requestFullscreen()` / `exitFullscreen()`) dengan *graceful fallback* yang aman untuk browser mobile yang tidak mendukung API tersebut (misalnya iOS Safari).

---

## Fase v1.3 (Dunia Minim Void & Variasi Tema)
**Fokus:** Menghilangkan kesan ruang kosong (*void*) di tepi dunia 3D serta menghadirkan tema lingkungan modular yang tetap ringan.

1. **Objek Horizon Ringan & Konektivitas Ujung Jalan:**
   - Menambahkan elemen visual ringan di cakrawala: perahu di laut, rumah balon di kejauhan, dan siluet lanskap agar batas dunia terasa hidup.
   - Menjadikan **ujung jalan** interaktif (bisa diklik) sebagai portal menuju rumah tetangga atau rumah publik acak (memanfaatkan cache hemat kuota).
2. **Opsi Tema Lingkungan Modular:**
   - Menambahkan pilihan tema lingkungan ringan yang dapat dipilih pemilik rumah (tanpa aset berat / tetap *Zero-Upload*):
     - **Gua / Pegunungan**
     - **Tabung Bawah Air**
     - **Rumah Balon Angkasa**
     - **Perahu Lautan**

---

## Fase v1.4 (Navigasi Vertikal & Privasi Ruangan)
**Fokus:** Memperluas ruang eksplorasi secara vertikal dan memperkenalkan pemisahan akses konten publik vs privat.

1. **Navigasi Vertikal Interaktif:**
   - **Panah Bawah:** Portal turun menuju ruang **Basement / Gua** dengan transisi kamera & atmosfer terpisah.
   - **Panah Atas:** Meluncur halus menuju **Lantai 2** sebagai ruang jangkar memori tambahan.
2. **Sistem Kamar Publik vs Kamar Privat:**
   - **Kamar Publik:** Pintu terbuka; seluruh pengunjung dapat masuk dan membaca tautan (*Read-Only*).
   - **Kamar Privat:** Pintu tertutup bagi pengunjung non-pemilik; tautan privat disimpan di sub-koleksi khusus Firestore yang dilindungi **Firestore Security Rules** sehingga hanya dapat dibaca dan ditulis oleh `ownerId` yang terautentikasi.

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
