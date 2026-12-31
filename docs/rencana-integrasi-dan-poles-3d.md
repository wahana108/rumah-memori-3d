# Rencana Pemolesan Visual Rumah Memori 3D dan Integrasi dengan Mindmapper

Tanggal pemeriksaan: 30 Desember 2026 (WITA).
Dokumen ini hanya rencana. Tidak ada kode, branch, atau data di kedua repositori yang diubah.

Versi yang diperiksa:
- Rumah Memori 3D: `rumah-memori-3d`, branch `main`, commit `9d250c5`. Ini satu-satunya branch yang ada.
- Mindmapper: `mindmapper-with-auth`, branch `mindmapper-phase-13`, commit `eb2bf4f`. Produksi menurut catatan sebelumnya adalah `mindmapper-phase-12`.

## 1. Ringkasan

**Pemolesan visual layak dikerjakan sekarang** di satu branch baru yang terpisah, dengan syarat hanya menambah dekorasi baru dan tidak mengubah logika. Dunia 3D sudah cukup lengkap: langit bergradasi, kabut, siang/sore/malam, cuaca, dan suara alam sudah ada. Peningkatan yang paling terasa adalah menambah kehidupan kecil (burung, kupu-kupu, kunang-kunang), air bergerak, rumput dan bunga, serta bayangan lembut buatan.

**Integrasi dua arah juga realistis dan murah.** Kedua arah sebaiknya memakai daftar tautan publik (katalog JSON) yang disimpan sementara di cache Vercel dan diperbarui setiap beberapa jam. Tidak perlu cron, tidak perlu kunci rahasia tambahan, dan tidak perlu mengubah aturan Firebase.

**Sampai 3 Januari 2027:** kemungkinan besar cukup untuk memoles tampilan dunia utama dan menguji integrasi satu arah dalam bentuk pratinjau. Integrasi sebaiknya baru dimulai setelah hasil poles disetujui. Jika waktu habis, bagian yang tersisa cukup menjadi catatan ini untuk dikerjakan kemudian lewat Grok CLI.

## 2. Kondisi saat ini

### 2.1 Rumah Memori 3D

Vite, JavaScript biasa, Three.js `^0.172`, Firebase 11, di-host di `https://rumah-memori-3d.vercel.app`. Objek dibuat langsung dari kode dengan bentuk sederhana; folder `public/models/` belum berisi model. Dokumen lama `docs/CONTEXT.md` belum menggambarkan seluruh isi saat ini: proyek sudah berkembang menjadi 8 pulau, banyak dimensi, dan permainan.

| Bagian | Kondisi sekarang | File utama |
| --- | --- | --- |
| Rumah dan halaman | Satu renderer dipakai bersama. Kamera perspektif, langit berupa bola bergradasi, 360 bintang, kabut `FogExp2`. | `src/engine/scene.js` |
| Pencahayaan | Cahaya langit, cahaya merata, dan cahaya matahari terarah. Ada lentera halaman dan lampu malam. **Tidak ada bayangan nyata**, sengaja agar ringan di HP. Tidak ada pengaturan tone mapping khusus. | `src/engine/scene.js`, `src/engine/interiors.js` |
| Waktu | Otomatis menurut jam perangkat: siang, sore, malam. Pilihan disimpan di browser. Hanya berlaku di area terbuka alami. | `src/engine/time-cycle.js` |
| Cuaca | Cerah, hujan, salju, terik, otomatis; maksimal sekitar 300 partikel. | `src/engine/weather-system.js` |
| Tanah, air, tanaman | Halaman dan tanah luar masih berupa bidang warna polos. Laut di timur rumah dan lautan peta pulau adalah bidang datar tanpa animasi air. Ada 4 awan statis, pohon dan semak low-poly, bukit, serta panorama 360° (pantai, sawah, kota). Tema khusus punya animasi lingkungan sendiri. | `src/engine/scene.js`, `src/engine/island-scene.js`, `src/engine/themes.js`, `src/engine/horizon-ring.js` |
| Pulau, persinggahan, dunia lain | Tiap kelompok punya scene, kamera, cahaya, dan kabut sendiri. Peta pulau memakai latar satu warna. | `src/engine/island-scene.js`, `src/config/islands.js`, `src/config/island-symbols.js`, `src/engine/spots.js`, `src/engine/facility-scenes.js`, `src/engine/cosmos-scenes.js`, `src/engine/dimension-scenes.js` |
| Rumah dan interior | Ruang modular untuk kamar, dapur, garasi, kelas, loker, dan tema rumah lain. Dinding punya 6 corak yang dibuat dari kode. | `src/engine/interiors.js`, `src/engine/wall-textures.js`, `src/config/house-models.js` |
| Suara | Sudah ada suara alam prosedural (burung, jangkrik, hujan) dan langkah kaki. Mati secara default; pengguna dapat menyalakannya dengan tombol. | `src/engine/ambient-audio.js` |
| Performa | Pixel ratio maksimal 1,5 di HP dan 2 di komputer. Render berhenti saat tab tersembunyi atau jendela dialog terbuka. Setelah 6 detik diam turun ke sekitar 9 FPS. Beberapa dimensi dimuat hanya saat dibutuhkan. | `src/main.js` |

Dalam file engine dan game yang diperiksa, tidak ditemukan penggunaan `InstancedMesh` (menggambar banyak objek serupa sekaligus) maupun `LOD` (menyederhanakan objek yang jauh).

**Yang perlu diwaspadai:**
- Beberapa file sangat besar: `src/engine/scene.js` sekitar 15.200 baris, `src/main.js` sekitar 9.660 baris, `src/engine/interiors.js` sekitar 8.120 baris, `src/engine/themes.js` sekitar 4.830 baris, serta `src/ui/modal-rak.js` berukuran sekitar 156 KB. `src/main.js` menggabungkan tampilan, navigasi, data, dan permainan.
- Kabar baiknya, file di `src/engine/` tidak mengimpor langsung Firebase. Fungsi dekorasi yang sudah ada, seperti cuaca, cukup dipanggil dari beberapa baris di `src/engine/scene.js`. Cara yang sama bisa dipakai untuk dekorasi baru.
- Banyak aturan khusus: warna langit pilihan pengguna, tema khusus (bawah air, luar angkasa, gua), interior, Mode Atas, dan perubahan suasana saat permainan pelarian (`src/game/escape-atmosphere.js`). Dekorasi baru harus menyesuaikan semua ini.
- Posisi bangunan, portal, simbol pulau, titik harta karun, dan koridor utara sudah diatur dengan cermat. Dekorasi tidak boleh menutupinya.
- Tidak ada skrip tes otomatis di `package.json`; hanya `dev`, `build`, dan `preview`. Hasil perlu dicek langsung di HP.

### 2.2 Mindmapper

- Next.js 14, Firebase client SDK 10. Produksi: `https://mindmapper-with-auth-r5ts.vercel.app`. Alamat dasar diatur terpusat di `src/lib/site.ts`.
- Setiap log punya `isPublic`. `firestore.rules` mengizinkan siapa pun, termasuk yang belum login, membaca log dengan `isPublic == true`. Log privat hanya bisa dibaca pemilik, anggota yang diberi akses, dan admin. File aturan di Phase 12 dan Phase 13 sama. Yang diperiksa adalah file di repositori; aturan yang aktif di Firebase Console tidak diperiksa.
- `src/app/sitemap.ts` sudah membaca log publik dari server memakai Firebase client SDK tanpa login, hingga 500 log, dan diperbarui tiap jam. Sitemap produksi saat diperiksa berisi 37 log publik. Artinya, pembacaan dari server dengan cara ini sudah berjalan di produksi. Tidak perlu `firebase-admin`.
- Pemilih tautan internal ada di `src/components/LogFormV2.tsx` (fungsi `LogPicker`), dipakai saat membuat dan mengedit log. Pengguna mencari log miliknya, lalu memilihnya. Jenis isi cabang saat ini: tidak ada, gambar, YouTube, Log Internal, dan Google Doc (`src/types/index.ts`, `src/lib/schemas.ts`). Belum ada jenis cabang untuk tautan luar umum.
- `src/middleware.ts` melewati alamat `/api`.

## 3. Daftar usulan pemolesan visual

Usulan: buat satu file baru `src/engine/ambient-life.js`, lalu sambungkan dengan sedikit baris ke scene yang sudah ada, seperti pola `src/engine/weather-system.js`. Dekorasi baru tidak didaftarkan sebagai objek yang bisa diklik, diinjak, atau ditabrak.

| No. | Peningkatan | File yang disentuh | Risiko ke logika | Beban di HP | Perkiraan kerja |
| --- | --- | --- | --- | --- | --- |
| 1 | Rumpun rumput, bunga, bebatuan kecil, dan variasi tekstur tanah; tumbuhan baru dibuat dengan instancing | `src/engine/ambient-life.js` (baru), `src/engine/scene.js`, `src/engine/island-scene.js` | Rendah, jika hanya hiasan dan menjauhi jalan setapak | Rendah dengan instancing; kurangi jumlah di HP | 3–5 jam |
| 2 | Burung kecil, kupu-kupu di siang hari, kunang-kunang di malam hari | `src/engine/ambient-life.js` (baru), `src/engine/scene.js`, `src/engine/island-scene.js`, `src/engine/time-cycle.js` | Rendah–sedang, karena harus ikut waktu dan disembunyikan saat permainan | Rendah jika hanya 5–10 ekor | 3–5 jam |
| 3 | Air laut bergerak dengan kilau ringan dan garis ombak di pantai | `src/engine/scene.js`, `src/engine/island-scene.js`, `src/engine/spots.js` | Rendah–sedang, karena warna laut diganti mengikuti pulau dan waktu | Rendah–sedang; hindari pantulan cermin | 3–4 jam |
| 4 | Awan bergerak pelan dengan bentuk lebih lembut dan warna mengikuti waktu | `src/engine/scene.js`, `src/engine/island-scene.js` | Rendah | Rendah; batasi transparansi | 2 jam |
| 5 | Bayangan lembut buatan di bawah pohon, bangunan, dan perabot | `src/engine/ambient-life.js` (baru), `src/engine/scene.js`, `src/engine/interiors.js` | Rendah; perlu diatur agar tidak berkedip di permukaan tanah | Rendah | 3–4 jam |
| 6 | Langit bergradasi dan awan kecil untuk peta 8 pulau | `src/engine/island-scene.js`, `src/engine/time-cycle.js`, `src/config/islands.js` | Rendah–sedang; palet tiap pulau harus tetap khas | Sangat rendah | 2–3 jam |
| 7 | Detail panorama: lapisan gunung dan pulau jauh yang lebih lembut | `src/engine/horizon-ring.js`, `src/engine/scene.js` | Rendah; pertahankan koridor utara dan portal | Sangat rendah | 2–3 jam |
| 8 | Hiasan interior: tanaman pot, karpet, peralatan dapur, debu cahaya lembut | `src/engine/interiors.js`, `src/engine/scene.js` | Sedang; posisi perabot dan kamera interior cukup rumit | Rendah–sedang | 4–8 jam, bisa bertahap |
| 9 | Tambahan tanaman sesuai ciri tiap pulau | `src/engine/island-scene.js`, `src/engine/spots.js`, `src/engine/facility-scenes.js` | Sedang; jangan menutupi landmark dan simbol | Rendah–sedang | 4–6 jam |
| 10 | Penyesuaian warna cahaya atau tone mapping | `src/engine/scene.js`, `src/engine/time-cycle.js` | Sedang; renderer dipakai semua dunia, jadi semua warna ikut berubah | Rendah–sedang | 2–3 jam |
| 11 | Variasi suara per pulau dan suara ombak, tetap dengan tombol yang sudah ada | `src/engine/ambient-audio.js` | Rendah | Rendah jika hanya saat dinyalakan | 2–3 jam |
| 12 | Tombol kualitas visual (lengkap/hemat) dan sembunyikan dekorasi baru yang jauh | `src/engine/ambient-life.js` (baru), `src/engine/scene.js`, `index.html` | Rendah–sedang | Menghemat baterai | 2–3 jam |
| 13 | Mengubah objek lama menjadi instancing atau LOD | Banyak file engine | Tinggi; bisa mengganggu klik dan perubahan tema | Berpotensi mengurangi beban | 1–2 hari; **tunda** |
| 14 | Bayangan nyata, efek pascaproses, atau model 3D besar | `src/engine/scene.js` dan banyak scene | Tinggi untuk performa | Tinggi | **Tidak disarankan** |

Animasi baru boleh tetap berjalan pelan pada mode idle sekitar 9 FPS yang sudah ada, atau berhenti seperti efek cuaca. Apa pun pilihannya, animasi harus tetap berhenti saat tab tersembunyi atau dialog terbuka.

**Aturan aman untuk agent pemrograman:**
- Buat branch baru, misalnya `feat/poles-visual-3d`, dari `main`.
- Jangan ubah `firestore.rules`, `src/config/rumah-store.js`, `src/config/limits.js`, kontrol, portal, dan posisi landmark.
- Jangan memecah atau menata ulang file besar hanya karena besar.
- Hiasan baru harus dibuang dari memori saat pindah pulau atau menutup scene, mengikuti cara pembersihan yang sudah ada.
- Satu kelompok perubahan per commit. Jalankan `npm run build`, lalu periksa pratinjau Vercel di HP: rumah standar, beberapa pulau, interior, tema khusus, siang dan malam, serta mode permainan.

**Kesimpulan:** penambahan dekorasi terbatas selama sekitar 2–3 hari oleh agent pemrograman cloud adalah realistis dan cukup aman. Memoles seluruh dimensi, interior, dan arena permainan sekaligus tidak realistis dalam waktu itu.

## 4. Rancangan integrasi dua arah

### 4.1 Prinsip

Setiap platform hanya menerbitkan daftar judul dan alamat tautan publik. Platform lain membaca daftar itu supaya pengguna bisa mencari dan memilih tautan. Tautan yang dipilih disimpan sebagai tautan biasa. Jika platform asal sedang mati, platform penerima tetap berjalan dan tautan yang sudah tersimpan tetap ada.

Format kedua katalog dibuat sama:

```json
{
  "version": 1,
  "source": "mindmapper",
  "generatedAt": "2026-12-31T00:00:00Z",
  "items": [
    {
      "id": "contoh",
      "title": "Judul log",
      "url": "https://mindmapper-with-auth-r5ts.vercel.app/logs/contoh",
      "type": "log",
      "updatedAt": "2026-12-30T00:00:00Z"
    }
  ]
}
```

Isi log, deskripsi, email, ID pemilik, dan isi rak tidak ikut diterbitkan. Pembuat katalog hanya menyusun item dari kolom-kolom yang diizinkan, bukan menyalin seluruh dokumen.

### 4.2 Arah 1: Mindmapper → Rumah Memori 3D

**Disarankan:** tambahkan alamat `GET /api/public-catalog` melalui `src/app/api/public-catalog/route.ts`, meniru `src/app/sitemap.ts`.
- Ambil maksimal 50 log publik terbaru dengan filter `isPublic == true`, urut `updatedAt` terbaru. Pola query ini sudah dipakai sitemap. Periksa lagi `isPublic === true` pada setiap hasil.
- Hasil berupa judul, URL `/logs/<id>`, dan waktu pembaruan. Gunakan `SITE_URL`.
- Simpan hasil di cache selama 6 jam (`revalidate = 21600`), atau 24 jam jika ingin lebih hemat. Cache diperbarui saat ada permintaan berikutnya setelah masa simpannya habis.
- Jika pembacaan gagal, jangan menyimpan daftar kosong sebagai hasil sukses. Saat pembaruan gagal, usahakan hasil lama tetap tersimpan. Pastikan juga kegagalan pembacaan saat build pertama tidak menggagalkan seluruh build.
- Uji di pratinjau bahwa respons benar-benar tersimpan di cache Vercel.

**CORS:** Katalog akan dibaca dari situs lain, sehingga browser membutuhkan izin CORS. Tambahkan header `Access-Control-Allow-Origin: *`, atau izinkan khusus alamat rumah 3D melalui pengaturan `headers()` di `next.config.js`. Karena isinya publik dan tidak memakai cookie, izin `*` dapat diterima. Jangan membaca header permintaan di dalam route, karena hal itu membuatnya dinamis dan dapat menghilangkan cache. Permintaan GET sederhana tidak memerlukan permintaan awal OPTIONS.

**Alternatif GitHub Actions:** bisa membaca log publik tanpa kunci admin melalui Firestore REST, lalu menyimpan JSON ke repo. Namun setiap commit akan memicu deploy Vercel. Selain itu, alur terjadwal GitHub berjalan pada branch default, sedangkan Mindmapper memakai branch per-phase. Karena itu cara ini tidak disarankan untuk Mindmapper.

**Tampilan memilih tautan di 3D:** `src/ui/modal-rak.js` adalah jendela rak dengan tiga tab. Di bagian "Tambah Tautan Baru", tambahkan tombol **"Pilih dari Mindmapper"** di atas formulir `#form-add-link`. Tombol ini membuka kotak pencarian. Saat item dipilih, kolom `#input-link-title` dan `#input-link-url` terisi otomatis, lalu pengguna menekan simpan. Dengan begitu, validasi, pemeriksaan keamanan, batas 10 tautan per rak, dan penyimpanan lama tetap dipakai.
- Judul Mindmapper bisa sampai 150 karakter; judul tautan 3D maksimal 80 karakter, jadi judul perlu dipotong.
- Semua tautan 3D wajib `https://`.
- Sudah ada pemilih impor katalog CCL di file yang sama, yang bisa menjadi contoh tampilan. Jangan mengubah pemilih CCL tersebut.
- Nantinya pemilih yang sama dapat ditambahkan ke Pin Saya (`#form-add-pin`) dan jendela gerbang `src/ui/modal-gerbang.js`.

### 4.3 Arah 2: Rumah Memori 3D → Mindmapper

**Alamat langsung yang sudah ada** di `src/main.js`:
- `?rumah=<slug>` untuk rumah
- `?pulau=<id>` untuk peta pulau
- `?spot=<id>` untuk persinggahan
- `?fasilitas=<id>`, `?kosmos=<id>`, `?dimensi=<id>`, `?game=papua-monumen`
- `?interior=<id>` hanya untuk cinema, hanggar arcade, taman lentera, dan kokpit Apollo

**Belum ada alamat langsung ke kamar tertentu di dalam rumah pengguna**, seperti dapur atau kamar lantai 2. Tahap awal cukup menautkan ke rumahnya. Jika nanti dibutuhkan, tambahkan parameter opsional seperti `?rumah=<slug>&kamar=<id>` di `src/main.js`, yang memindahkan pengguna setelah rumah selesai dimuat dan tetap memeriksa izin kamar tersebut.

**Data publik:** `firestore.rules` rumah 3D mengizinkan siapa pun membaca rumah dengan `isPublic == true`; menu Jelajah Publik sudah memakai query ini (`fetchPublicHouses` di `src/config/rumah-store.js`). Isi kamar privat di `private_rooms` hanya bisa dibaca pemilik. `public_footprints` tidak bisa diambil sebagai daftar seluruh koleksi, dan memang tidak perlu diterbitkan.

**Disarankan:** buat katalog gabungan di rumah 3D.
1. **Tempat tetap:** 8 pulau, persinggahan, fasilitas, dan dimensi publik disusun dari konfigurasi (`src/config/islands.js` dan daftar lokasi yang ada). Biaya Firebase: nol.
2. **Rumah publik:** tambahkan fungsi Vercel `api/catalog-3d.js`, mirip `api/cek-link.js` yang sudah ada. Fungsi ini membaca Firestore REST tanpa login, hanya rumah publik, maksimal 20 rumah, dengan cache CDN 6–24 jam. Fungsi ini mengembalikan tempat tetap dan rumah publik sekaligus, beserta CORS. Konfigurasi Firebase yang dipakai sudah ada di Vercel, jadi tidak perlu rahasia baru.
3. Hanya kirim nama rumah, alamat `?rumah=<slug>`, jenis, dan waktu pembaruan. Jangan kirim isi kamar, ID pemilik, atau nama pemilik. Jika tidak ingin semua rumah publik tercantum, batasi pada daftar rumah yang dipilih pemilik platform, atau berikan pilihan untuk tidak ikut terdaftar.

**Alternatif:**
- **JSON statis saat build:** hanya berisi tempat tetap. Paling sederhana, tetapi rumah pengguna tidak ikut tercantum secara otomatis.
- **GitHub Actions harian di repo publik:** juga bisa tanpa rahasia admin melalui Firestore REST, dengan ID proyek sebagai konfigurasi. Hasilnya disimpan ke `public/`. Setiap perubahan memicu deploy rumah 3D, jadi commit sebaiknya hanya jika isi berubah. Ini layak, tetapi fungsi Vercel lebih konsisten dengan Mindmapper.
- **Dibaca langsung oleh browser Mindmapper:** memungkinkan karena data publik, tetapi setiap pengunjung menambah pembacaan, dan pembacaan itu tidak tercatat oleh pembatas di situs 3D. Tidak disarankan untuk semua pengguna.

### 4.4 Tampilan memilih tautan di Mindmapper

Tambahkan jenis cabang baru **"Rumah Memori 3D"** di sebelah "Log Internal" pada `src/components/LogFormV2.tsx`, dengan kotak pencarian yang meniru `LogPicker`.
- Tambahkan jenis baru, misalnya `world3d`, ke `src/types/index.ts` dan `src/lib/schemas.ts`.
- Tambahkan tampilan tautan di `src/components/LogDetail.tsx` dengan peringatan tautan luar yang sudah ada, serta ikon di `src/components/MindMapCanvas.tsx`.
- Nilai `linkedLogId` harus dikosongkan.
- Sediakan kolom untuk menempel alamat manual pada jenis ini, untuk tautan privat atau bila katalog tidak tersedia.
- Jangan memakai jenis Google Doc, karena Phase 13 membatasi jenis itu.

### 4.5 Tautan privat

Tautan privat tidak dimasukkan ke katalog publik. Karena kedua Firebase berbeda, login di satu platform tidak dikenali platform lain. Pengguna menempel alamat privat secara manual.

Menurut aturan di repositori, isi log dan rumah dilindungi di platform asalnya:
- Log Mindmapper `/logs/<id>` yang privat hanya terbaca oleh pemilik, anggota yang diberi akses, dan admin. Gunakan alamat `/logs/<id>`, bukan `/share/<id>`, karena halaman `/share/<id>` membaca koleksi berbagi yang terpisah.
- Rumah 3D privat hanya terbaca pemilik dan admin. Isi `private_rooms` hanya terbaca pemilik, termasuk ketika rumahnya publik.

Beberapa hal yang tetap perlu diperhatikan:
- **Judul dan alamat yang ditempel akan terlihat** jika disimpan di rak publik atau log publik. Gunakan judul netral, dan tampilkan pengingat kecil saat pengguna memasukkan tautan manual ke tempat publik.
- Pengguna harus login secara terpisah di platform tujuan untuk membuka isi privatnya.
- Log atau rumah yang berubah menjadi privat langsung tidak bisa dibuka orang lain, tetapi judul lamanya bisa masih muncul di katalog sampai cache diperbarui. Judul yang sudah disimpan di platform lain juga tetap ada.

### 4.6 Jika katalog gagal diambil

- Katalog diambil hanya saat pengguna membuka formulir tambah tautan, dan hasilnya disimpan sementara di browser.
- Beri batas waktu sekitar 4–5 detik. Jika gagal, format salah, atau kosong, sembunyikan pilihan pencarian baru tanpa pesan error. Formulir manual tetap berfungsi.
- Di Mindmapper, cabang yang sudah tersimpan sebagai tautan 3D tetap harus tampil dan bisa diedit.
- Tampilkan judul sebagai teks biasa, terima hanya URL `https://` dari domain platform yang diharapkan, dan batasi jumlah item.
- Alamat katalog sebaiknya dapat diatur lewat konfigurasi agar mudah saat berganti domain.

## 5. Perkiraan biaya

Kuota gratis Firestore: 50.000 pembacaan dan 20.000 penulisan per hari untuk setiap proyek. Perkiraan di bawah menganggap cache bekerja sesuai rencana.

| Bagian | Pembacaan Firebase per hari | Penulisan |
| --- | --- | --- |
| Pemolesan visual | 0 | 0 |
| Mindmapper, maks. 50 log, cache 6 jam | sekitar 200; dengan 37 log sekarang sekitar 150 | 0 dari katalog |
| Mindmapper, maks. 50 log, cache 24 jam | sekitar 50 | 0 |
| Mindmapper, maks. 50 log, cache 1 jam | sekitar 1.200 | 0 |
| Rumah 3D, 20 rumah publik, cache 24 jam | sekitar 20–25 | 0 |
| Rumah 3D, 20 rumah publik, cache 6 jam | sekitar 80–100 | 0 |
| Tempat tetap 3D | 0 | 0 |
| Membuka pemilih dan mencari | 0 pembacaan Firebase | 0 |
| Menyimpan tautan terpilih | sesuai alur simpan yang ada | 1 penulisan, sama seperti menyimpan tautan manual |

Catatan:
- Setiap build dan deployment pratinjau juga dapat membaca data beberapa kali.
- Cache bisa berbeda antarwilayah, sehingga jumlah sebenarnya bisa sedikit lebih tinggi, tetapi tetap jauh di bawah kuota gratis.
- Pembanding tanpa cache: 100 kali membuka pemilih dengan 50 log setiap kali menghasilkan 5.000 pembacaan.
- Pengunjung tidak memakai kuota 250 pembacaan per browser di rumah 3D untuk membuka katalog, karena yang dibaca adalah cache Vercel. Pembatas kuota yang ada tidak perlu diubah.
- Beban Vercel hanya permintaan file kecil dan sedikit pemanggilan fungsi, sesuai untuk Vercel Hobby pada penggunaan pribadi.

## 6. Tahapan

### Tahap 0 — Pemolesan 3D (sekitar 2–3 hari)
- 31 Des: branch baru; rumput, bunga, tekstur tanah, dan awan bergerak.
- 1 Jan: air bergerak, burung, kupu-kupu, kunang-kunang.
- 2 Jan: langit peta pulau, bayangan lembut, sedikit hiasan interior; uji di HP.
- Pengguna melihat pratinjau dan memutuskan apakah akan digabungkan ke `main`.

### Tahap 1 — Mindmapper → 3D (sekitar setengah sampai 1 hari)
- Mindmapper: branch baru `mindmapper-phase-14` dari `mindmapper-phase-13`, hanya menambah katalog.
- Rumah 3D: branch terpisah `feat/integrasi-mindmapper`, dibuat setelah poles selesai.
- Uji: memilih tautan, tautan duplikat, rak penuh, rak privat, dan simulasi katalog tidak tersedia.

### Tahap 2 — 3D → Mindmapper (sekitar 1 hari)
- Rumah 3D menerbitkan katalog tempat tetap dan rumah publik.
- Mindmapper menambah jenis cabang "Rumah Memori 3D". Kerjakan di Phase 14 jika belum dirilis, atau di phase baru jika Phase 14 sudah menjadi produksi. Jangan mengubah branch phase lama.
- Uji tampilan publik dan kanvas mindmap, serta pembukaan log lama.

### Tahap 3 — Opsional: privat dan per pengguna
- Awali dengan cara sederhana: tombol "Salin tautan" di masing-masing platform untuk memudahkan menyalin tautan pribadi.
- Tambahkan alamat langsung ke kamar tertentu di dalam rumah jika diperlukan.
- Pilihan lebih maju: pemilih lokal yang mengingat tautan pribadi yang pernah ditempel, disimpan hanya di browser tersebut.
- Login lintas platform atau pertukaran token tidak disarankan karena menambah kerumitan dan risiko keamanan.

Pengujian integrasi di pratinjau perlu mengarahkan pemilih sementara ke alamat pratinjau platform lain. Vercel dapat melindungi pratinjau dengan login; jika itu terjadi, pilihan katalog akan tersembunyi. Untuk pengguna umum, katalog Mindmapper baru tersedia dari alamat produksi setelah pengguna sendiri memindahkan produksi Mindmapper ke phase yang memuat katalog.

## 7. Risiko

| Risiko | Penanganan |
| --- | --- |
| File 3D besar dan banyak tema khusus | Tambah file dekorasi baru; perubahan kecil; uji beberapa dunia |
| HP melambat atau baterai cepat habis | Instancing, jumlah hiasan lebih sedikit di HP, pertahankan Smart Eco Mode |
| Judul privat bocor | Katalog hanya untuk data publik; kolom keluaran dibatasi; jangan sertakan kamar privat |
| Judul lama masih muncul setelah konten dijadikan privat | Cache 6 jam; akses ke isi tetap mengikuti aturan Firebase |
| Satu platform mati | Pilihan katalog tersembunyi; tautan manual tetap ada |
| Domain berubah | Gunakan konfigurasi alamat dasar |
| Rollback Mindmapper ke phase lama | Log yang sudah memakai jenis cabang 3D baru mungkin tidak tampil atau sulit diedit di phase lama. Uji sebelum merilis Tahap 2; jangan ubah jenis cabang lama |
| Pekerjaan saling bertabrakan | Pisahkan branch poles dan branch integrasi; jangan sentuh branch phase lama |

## 8. Yang ditunda

- Sinkronisasi realtime, login tunggal, dan penyatuan Firebase.
- Katalog otomatis untuk tautan privat lintas platform.
- Alamat langsung ke setiap kamar dan setiap rak di dalam rumah.
- Memasukkan jejak publik (`public_footprints`) ke katalog.
- Bayangan nyata, efek visual berat, model `.glb` besar, serta perubahan menyeluruh ke instancing/LOD.
- Pemolesan seluruh dimensi dan arena permainan.
- Refactor file-file besar.

## 9. Rekomendasi

**Lakukan pemolesan visual sekarang di branch terpisah**, karena beberapa tambahan sederhana sudah cukup membuat dunia 3D terasa lebih hidup dan risikonya rendah. Fokuskan pada usulan 1–6.

**Integrasi tidak harus berhenti sebagai catatan.** Tahap 1 layak dicoba sebelum 3 Januari 2027 jika pemolesan sudah disetujui, terutama sebagai pratinjau. Jika waktu sempit atau muncul kendala, berhenti setelah pemolesan dan simpan dokumen ini untuk Tahap 1–3 di kemudian hari. Tahap 2 dan 3 lebih aman dikerjakan terpisah setelah Tahap 1 terbukti berjalan.
