# Konteks Katalog Publik Rumah Memori 3D untuk Mindmapper

Tanggal: 31 Desember 2026  
Branch: `cursor/katalog-3d-untuk-mindmapper-fb29`  
Dasar: `cursor/integrasi-mindmapper-katalog-affe` (poles visual + pemilih Mindmapper; belum digabung ke `main`)

Dokumen ini menjelaskan arah sebaliknya dari `konteks-integrasi-mindmapper.md`: Rumah Memori 3D menerbitkan katalog tautan publik agar Mindmapper nanti bisa menawarkan pemilih **Rumah Memori 3D**. Pemilih di Mindmapper **tidak** dikerjakan di branch ini.

## Apa yang berubah

Ditambahkan fungsi Vercel read-only:

`GET /api/catalog-3d`

Tidak ada perubahan aturan Firebase, data, login, pembatas kuota, navigasi, tampilan 3D, atau pemilih Mindmapper yang sudah berjalan.

Katalog hanya berisi judul dan alamat. Isi kamar, ID pemilik, nama pemilik, dan email tidak diterbitkan. Rumah publik boleh dicantumkan karena yang terlihat di katalog hanyalah nama rumah dan tautan `?rumah=<slug>`. Kamar terkunci tetap dilindungi aturan Firestore di aplikasi 3D.

## Bentuk JSON

```json
{
  "version": 1,
  "source": "rumah-memori-3d",
  "generatedAt": "2026-12-31T00:00:00.000Z",
  "items": [
    {
      "id": "pulau-bali",
      "title": "Pulau Bali",
      "url": "https://rumah-memori-3d.vercel.app/?pulau=bali",
      "kind": "pulau"
    },
    {
      "id": "rumah-ramone-zlsx",
      "title": "Rumah Memori Ramone",
      "url": "https://rumah-memori-3d.vercel.app/?rumah=rumah-ramone-zlsx",
      "kind": "rumah",
      "updatedAt": "2026-12-31T05:18:11.368Z"
    }
  ]
}
```

`kind` yang dipakai: `rumah-demo`, `pulau`, `spot`, `fasilitas`, `kosmos`, `dimensi`, `game`, `interior`, `rumah`.

## Isi katalog

### Tempat tetap (0 pembacaan Firebase)

Disusun dari daftar di `src/config/catalog-3d-places.js`, mengikuti alamat langsung yang sudah ada di `src/main.js`:

- Rumah Demo (`/`)
- 8 pulau (`?pulau=`)
- 3 spot persinggahan (`?spot=`)
- 4 fasilitas (`?fasilitas=`)
- 4 dunia kosmos NTT (`?kosmos=`)
- 5 dimensi Maluku (`?dimensi=`)
- Monumen Papua (`?game=papua-monumen`)
- 4 interior yang sudah punya alamat langsung (`?interior=`): cinema, hanggar arcade, taman lentera, kokpit Apollo

Tidak dicantumkan: dimensi surga/neraka, dimensi istirahat, labirin basement, kamar di dalam rumah pengguna, dan varian `?demoTema=`. Lokasi itu belum punya parameter URL yang stabil, atau memang bagian dari permainan.

### Rumah publik

Fungsi membaca Firestore REST tanpa login:

- koleksi `rumah_users`
- filter `isPublic == true`
- maksimal 100 rumah
- hanya `slug`, nama rumah (`nama` atau `name`), dan `updatedAt`

Tautan rumah: `https://rumah-memori-3d.vercel.app/?rumah=<slug>`

Jika pembacaan Firestore gagal, timeout, atau konfigurasi tidak lengkap, katalog tetap mengembalikan tempat tetap dengan status 200.

## Alamat dan konfigurasi

Alamat item memakai dasar:

`https://rumah-memori-3d.vercel.app`

Bisa diganti lewat `CATALOG_3D_BASE_URL` (wajib `https://`).

Batas rumah bisa diatur `CATALOG_3D_HOUSE_LIMIT` (1–100, default 100).

Kredensial baca Firestore memakai env yang sudah ada di Vercel:

- `FIREBASE_PROJECT_ID` / `FIREBASE_API_KEY`, atau
- `VITE_FIREBASE_PROJECT_ID` / `VITE_FIREBASE_API_KEY`

Jika env kosong, fungsi memakai konfigurasi web publik yang sama dengan bundel klien produksi. Tidak perlu rahasia admin, `firebase-admin`, atau cron.

## Cache dan biaya

- Header sukses: `Cache-Control: public, s-maxage=21600, stale-while-revalidate=86400` (sekitar 6 jam, lalu boleh menyajikan salinan lama sambil memperbarui)
- Jika rumah gagal dibaca: cache pendek sekitar 60 detik, supaya tempat tetap tetap tersedia tanpa menahan daftar rumah kosong terlalu lama
- CORS: `Access-Control-Allow-Origin: *` karena isinya publik dan tidak memakai cookie
- Setiap pembaruan cache membaca paling banyak 100 dokumen rumah publik
- Dengan cache 6 jam, perkiraan sekitar 4 pembaruan per wilayah per hari, jauh di bawah kuota gratis Firestore
- Pengunjung Mindmapper tidak menambah pembacaan kuota browser rumah 3D; yang dibaca adalah cache Vercel
- Tempat tetap tidak memakai Firebase sama sekali

Rumah yang baru dijadikan privat bisa masih muncul di katalog sampai cache habis. Membuka tautannya tetap mengikuti aturan Firebase: rumah privat tidak bisa dibaca orang lain.

## Kapan katalog hidup

Endpoint ini **baru tersedia di produksi setelah branch terkait digabung ke `main` dan Vercel men-deploy ulang**. Saat ini produksi `https://rumah-memori-3d.vercel.app/api/catalog-3d` belum ada.

Pratinjau Vercel biasanya dilindungi login Vercel (SSO). Mindmapper di produksi tidak bisa membaca katalog dari URL pratinjau yang terkunci. Uji katalog di pratinjau hanya jika sesi Vercel sudah login, atau uji lokal seperti di bawah.

## Cara uji

### Lokal, fungsi langsung

```bash
node --input-type=module -e "
import handler from './api/catalog-3d.js';
const headers = {};
const res = {
  setHeader(k, v) { headers[k] = v; },
  status(code) { this.statusCode = code; return this; },
  json(body) { console.log(JSON.stringify({ status: this.statusCode, headers, body }, null, 2)); },
  end() { console.log(JSON.stringify({ status: this.statusCode, headers })); }
};
await handler({ method: 'GET' }, res);
"
```

Yang perlu dicek:

- `version` = 1 dan `source` = `rumah-memori-3d`
- ada 8 pulau, spot, fasilitas, kosmos, dimensi, game, interior, dan rumah demo
- rumah publik muncul dengan `kind: "rumah"` dan URL `?rumah=<slug>`
- tidak ada field `ownerId`, `ownerName`, `email`, atau `slots`
- header CORS `*` dan cache `s-maxage=21600`

Uji gagal Firestore: jalankan dengan `FIREBASE_PROJECT_ID=proyek-tidak-ada FIREBASE_API_KEY=kunci-salah`, atau putus jaringan. Tempat tetap harus tetap keluar.

`vercel dev` juga bisa dipakai jika CLI Vercel tersedia. `vite` saja tidak menjalankan folder `api/`.

### Tautan dalam aplikasi

Buka beberapa URL katalog di aplikasi, lalu pastikan lokasi yang tampil sesuai judul:

- `/?pulau=bali`
- `/?spot=spot-dermaga`
- `/?fasilitas=bali-sekolah`
- `/?kosmos=ntt-roket`
- `/?dimensi=maluku-air`
- `/?game=papua-monumen`
- `/?interior=cinema`
- `/?rumah=<slug-rumah-publik>`

### Build

`npm run build` harus lulus.

## Yang tidak dikerjakan di branch ini

- Pemilih tautan Rumah Memori 3D di aplikasi Mindmapper
- Perubahan aturan Firebase, kuota, navigasi, visual, atau pemilih Mindmapper di rumah 3D
- Katalog tautan privat lintas platform
- Alamat langsung ke kamar tertentu di dalam rumah pengguna
