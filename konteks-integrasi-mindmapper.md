# Konteks Integrasi Katalog Mindmapper

Tanggal: 31 Desember 2026  
Branch: `cursor/normalize-mindmapper-url-964f`  
Dasar: `main`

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
3. Hasil yang sah dan tidak kosong disimpan di `localStorage` sekitar 6 jam. Kunci cache memuat versi dan alamat katalog, misalnya `rumah-memori-3d:mindmapper-public-catalog:v2:<url>`.
4. Tidak ada polling, timer, atau kaitan ke loop render / hemat daya.
5. Setelah dipilih, pengguna tetap menekan tombol simpan yang sudah ada. Validasi `https://`, pemeriksaan keamanan, dan batas kuota lama tetap dipakai.

Arah sebaliknya (katalog Rumah Memori 3D untuk Mindmapper) **ditunda**.

## Konfigurasi

Alamat katalog dibaca dari `VITE_MINDMAPPER_CATALOG_URL`.

Jika kosong, default-nya:

`https://mindmapper-with-auth.vercel.app/api/public-catalog`

Host tambahan untuk URL item bisa diisi di `VITE_MINDMAPPER_ALLOWED_HOSTS` (dipisah koma). Dua host berikut selalu diizinkan:
- `mindmapper-with-auth.vercel.app` (alamat katalog produksi Phase 14)
- `mindmapper-with-auth-r5ts.vercel.app` (alamat item log yang masih dikirim katalog, karena `SITE_URL` Mindmapper)

Keduanya tetap diizinkan. Jika alamat katalog memakai HTTPS, host katalog itu juga diizinkan agar pratinjau Mindmapper bisa diuji.

Tautan yang sudah tersimpan di Firestore (rak, Pin Saya, papan fasilitas, gerbang, dan sejenisnya) tidak dimigrasi. Saat tautan dibuka atau ditampilkan, `normalizeMindmapperUrl` menulis ulang hanya URL `https` yang host-nya persis `mindmapper-with-auth-r5ts.vercel.app` ke path/query/hash yang sama di `mindmapper-with-auth.vercel.app`. URL lain tidak diubah. Pemilih juga menulis ulang URL katalog sebelum mengisi formulir, jadi simpanan baru memakai host baru. Data dan aturan Firestore tidak diubah. Tautan lama tetap bisa dihapus atau diedit seperti biasa.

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
- isi cache masih lolos validasi dan berisi minimal satu item

Kegagalan pengambilan **tidak** disimpan. Katalog kosong juga tidak disimpan lama. Cache lama berkunci `v1` dihapus saat pemilih dibuka, supaya kegagalan atau daftar kosong dari URL sebelumnya tidak menahan katalog baru. Buka pemilih lagi untuk mencoba ulang.

## Jika katalog gagal

Jika Mindmapper mati, timeout, CORS belum siap, JSON rusak, atau endpoint belum ada:
- pemilih menampilkan catatan tenang: katalog belum tersedia
- formulir tempel URL manual tetap berjalan seperti sebelumnya
- dunia 3D tetap bisa dipakai penuh

Alamat katalog lama `https://mindmapper-with-auth-r5ts.vercel.app/api/public-catalog` masih 404 karena proyek itu menjalankan phase lama. Katalog Phase 14 ada di host baru di atas.

## Tautan privat

Log privat tidak masuk katalog. Pengguna tetap menempel alamat privat secara manual. Setiap platform menjaga aksesnya sendiri. Login di satu platform tidak dikenali platform lain.

Judul dan URL yang disimpan di rak publik atau pin tetap terlihat sesuai aturan rumah 3D yang sudah ada.

## Data sungguhan

Produksi Mindmapper Phase 14 sudah menyajikan katalog di `https://mindmapper-with-auth.vercel.app/api/public-catalog` dengan CORS `*`. Item saat ini masih memakai URL `https://mindmapper-with-auth-r5ts.vercel.app/logs/<id>`. Rumah 3D menulis ulang host itu ke `mindmapper-with-auth.vercel.app` saat memilih, menampilkan, atau membuka tautan.

Pratinjau Vercel Mindmapper biasanya dilindungi login Vercel (SSO). Browser rumah 3D tidak bisa membaca katalog dari pratinjau yang terkunci itu. Untuk uji lokal tanpa jaringan, pakai fixture.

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

1. Arahkan `VITE_MINDMAPPER_CATALOG_URL` ke alamat yang gagal, misalnya `https://mindmapper-with-auth-r5ts.vercel.app/api/public-catalog` atau `https://mindmapper-with-auth.vercel.app/api/public-catalog-tidak-ada`.
2. Buka papan yang sama, tekan pemilih.
3. Catatan "katalog belum tersedia" muncul.
4. Tempel judul dan URL manual, simpan. Alur lama harus tetap jalan.
5. Tidak boleh ada error JavaScript yang tidak tertangani.

### Katalog produksi

1. Jalankan aplikasi tanpa override env, atau dengan default baru.
2. Buka papan tautan yang bisa diedit, tekan **Pilih dari Mindmapper**.
3. Daftar harus menampilkan log publik sungguhan, misalnya judul seperti `Matematika`.
4. Pilih satu log, pastikan judul dan URL terisi, lalu simpan.
5. Jika katalog masih mengirim host `mindmapper-with-auth-r5ts.vercel.app`, kolom URL harus terisi dengan `mindmapper-with-auth.vercel.app`.
6. Tautan lama yang sudah tersimpan dengan host `r5ts` harus terbuka di host baru, tanpa mengubah data Firestore.

### Build

`npm run build` harus lulus.

## Yang tidak dikerjakan di branch ini

- Katalog Rumah Memori 3D untuk Mindmapper
- Sinkronisasi realtime, login tunggal, atau penyatuan Firebase
- Katalog otomatis untuk tautan privat
- Perubahan aturan Firebase, kuota, navigasi, atau poles visual
