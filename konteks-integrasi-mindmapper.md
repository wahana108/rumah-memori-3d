# Konteks Integrasi Katalog Mindmapper

Tanggal: 31 Desember 2026  
Branch: `cursor/integrasi-mindmapper-katalog-affe`  
Dasar: `cursor/poles-visual-dunia-b3c5` (poles visual yang sudah ditinjau; belum digabung ke `main`)

Dokumen rencana lengkap ada di `docs/rencana-integrasi-dan-poles-3d.md`. File itu disalin ke repositori supaya bisa dibuka di VS Code.

## Apa yang berubah

Pengguna yang menambah atau mengedit tautan bisa menekan **Pilih dari Mindmapper**. Tombol itu membuka daftar kecil yang bisa dicari menurut judul. Jika satu log dipilih, kolom URL terisi. Jika formulir punya kolom judul, judul ikut terisi (dipotong sesuai batas karakter tautan 3D).

Data yang disimpan tetap format lama: hanya judul dan URL seperti tautan manual. Tidak ada perubahan skema Firestore, aturan Firebase, login, pembatas kuota, navigasi, kamar privat, jejak publik, atau poles visual.

Pemilih muncul di:
- formulir tambah tautan rak / papan lokal
- formulir edit tautan pemilik
- formulir tambah dan edit Pin Saya
- formulir admin papan fasilitas
- kolom URL MindMapper di jendela gerbang

Pemilih impor Katalog CCL tidak diubah.

## Cara kerja

1. Katalog **tidak** diambil saat halaman atau dunia 3D dimuat.
2. Katalog baru diambil saat pengguna menekan **Pilih dari Mindmapper**.
3. Hasil yang sah disimpan di `localStorage` sekitar 6 jam, dengan kunci `rumah-memori-3d:mindmapper-public-catalog:v1`.
4. Tidak ada polling, timer, atau kaitan ke loop render / hemat daya.
5. Setelah dipilih, pengguna tetap menekan tombol simpan yang sudah ada. Validasi `https://`, pemeriksaan keamanan, dan batas kuota lama tetap dipakai.

Arah sebaliknya (katalog Rumah Memori 3D untuk Mindmapper) **ditunda**.

## Konfigurasi

Alamat katalog dibaca dari `VITE_MINDMAPPER_CATALOG_URL`.

Jika kosong, default-nya:

`https://mindmapper-with-auth-r5ts.vercel.app/api/public-catalog`

Host tambahan untuk URL item bisa diisi di `VITE_MINDMAPPER_ALLOWED_HOSTS` (dipisah koma). Host produksi `mindmapper-with-auth-r5ts.vercel.app` selalu diizinkan. Jika alamat katalog memakai HTTPS, host katalog itu juga diizinkan agar pratinjau Mindmapper bisa diuji.

Contoh ada di `.env.example`. Setelah mengubah env di Vercel, deploy ulang.

## Keamanan

- Judul katalog ditulis dengan `textContent`, bukan `innerHTML`.
- Hanya URL `https://` pada domain Mindmapper yang diharapkan yang diterima.
- Bentuk JSON wajib `version: 1`, `source: "mindmapper"`, dan `items` berupa daftar.
- Jumlah item dibatasi 50. Item tanpa id, judul, atau URL sah dibuang.
- Permintaan katalog memakai batas waktu 5 detik, tanpa cookie.

## Cache

Cache hanya dipakai jika:
- alamat katalog sama dengan yang tersimpan
- umurnya belum lewat 6 jam
- isi cache masih lolos validasi

Kegagalan pengambilan **tidak** disimpan sebagai katalog kosong. Buka pemilih lagi untuk mencoba ulang.

## Jika katalog gagal

Jika Mindmapper mati, timeout, CORS belum siap, JSON rusak, atau endpoint belum ada:
- pemilih menampilkan catatan tenang: katalog belum tersedia
- formulir tempel URL manual tetap berjalan seperti sebelumnya
- dunia 3D tetap bisa dipakai penuh

Saat dokumen ini ditulis, `GET /api/public-catalog` di produksi Mindmapper masih 404. Itu diharapkan sampai Mindmapper merilis Phase 14.

## Tautan privat

Log privat tidak masuk katalog. Pengguna tetap menempel alamat privat secara manual. Setiap platform menjaga aksesnya sendiri. Login di satu platform tidak dikenali platform lain.

Judul dan URL yang disimpan di rak publik atau pin tetap terlihat sesuai aturan rumah 3D yang sudah ada.

## Data sungguhan

Daftar log publik sungguhan baru muncul setelah **produksi Mindmapper** menyajikan katalog Phase 14 di alamat di atas, lengkap dengan CORS.

Pratinjau Vercel Mindmapper biasanya dilindungi login Vercel (SSO). Browser rumah 3D tidak bisa membaca katalog dari pratinjau yang terkunci itu. Untuk uji lokal, pakai fixture.

## Cara uji

### Katalog tiruan

1. Jalankan server fixture dengan CORS, misalnya menyajikan `fixtures/mindmapper-public-catalog.json`.
2. Jalankan aplikasi dengan:
   `VITE_MINDMAPPER_CATALOG_URL=http://127.0.0.1:4177/mindmapper-public-catalog.json`
3. Buka rumah demo, masuk dapur atau garasi, klik papan tautan lokal.
4. Tekan **Pilih dari Mindmapper**, cari judul, pilih satu item.
5. Pastikan judul dan URL terisi, lalu simpan seperti tautan manual.
6. Judul berisi karakter HTML harus tampil sebagai teks biasa.
7. Item `http://` atau domain lain tidak boleh muncul.

Fixture memuat contoh sah dan contoh yang harus ditolak.

### Katalog gagal

1. Arahkan `VITE_MINDMAPPER_CATALOG_URL` ke alamat yang gagal, misalnya URL produksi yang masih 404, atau `https://mindmapper-with-auth-r5ts.vercel.app/api/public-catalog-tidak-ada`.
2. Buka papan yang sama, tekan pemilih.
3. Catatan "katalog belum tersedia" muncul.
4. Tempel judul dan URL manual, simpan. Alur lama harus tetap jalan.
5. Tidak boleh ada error JavaScript yang tidak tertangani.

### Build

`npm run build` harus lulus.

## Yang tidak dikerjakan di branch ini

- Katalog Rumah Memori 3D untuk Mindmapper
- Sinkronisasi realtime, login tunggal, atau penyatuan Firebase
- Katalog otomatis untuk tautan privat
- Perubahan aturan Firebase, kuota, navigasi, atau poles visual
