# Konteks Poles Visual Dunia 3D

Tanggal: 30 Desember 2026  
Branch: `cursor/poles-visual-dunia-b3c5`  
Tujuan: membuat dunia 3D lebih hidup tanpa mengubah logika aplikasi, data, atau Firebase.

## Apa yang berubah

Dekorasi baru hanya bersifat visual. Objek baru tidak masuk daftar klik, jalan, atau tabrak.

Revisi pemilik:
- Rumput dan bunga dihapus dari halaman rumah dan dari dalam rumah.
- Halaman rumah dikembalikan seperti semula.
- Fokus pengisian dipindah ke area kosong di luar pagar, tepi pulau, pantai, laut, dermaga, dan fasilitas.

### Rumah dan halaman
- Halaman dalam pagar tidak ditambah rumput, bunga, atau bayangan baru.
- Di luar pagar: semak, batu, bambu sisi barat, petak padi tipis, palem dan alang-alang di tepi pantai timur, 2 lentera di tepi jalan, 2 perahu kecil di laut.
- Burung terbang di atas laut/timur. Kupu-kupu dan kunang-kunang dipindah ke luar halaman.
- Awan lembut, air bergerak, dan bayangan blob hanya untuk pohon di luar pagar.

### Peta 8 pulau
Setiap pulau mendapat isi tepi yang sesuai tema, tanpa menutup landmark, jalur, atau simbol:
- **Bali:** palem, semak tropis, batu pantai, petak padi kecil, perahu.
- **Jawa:** batu pantai lebih banyak, alang-alang, semak pesisir, beberapa perahu.
- **Kalimantan:** bambu dan semak rimba lebih rapat di tepian, sedikit palem.
- **Sulawesi:** campuran palem, bambu, batu, dan semak.
- **Nusa Tenggara:** palem/batu/semak di tepi 4 pulau kecil, perahu di laut antar-pulau.
- **Maluku:** batu dan semak di tepi 5 pulau elemen, palem tipis, perahu.
- **Sumatra:** bambu, palem, semak bioma, sedikit petak padi.
- **Papua:** batu dan semak mistis di tepian, tanpa menutup kawah atau zona game.

Air laut peta pulau tetap bergerak pelan. Awan lembut tetap ada.

### Spot
- **Dermaga Selat Bali:** palem, batu, alang-alang di luar jalur dermaga, lentera tepi, perahu kecil.
- **Kapal selam:** batu karang dan rumput laut tambahan di dasar laut yang kosong, jauh dari dek.
- **Airship:** batu dan semak jauh di bawah dek, tidak mengganggu jalur jalan.

### Fasilitas
- Sekolah, pasar, balai latihan, dan bengkel: semak/batu/palem di hamparan luar pagar, jauh dari bangunan dan papan.

### Tema rumah khusus
- **Balon Angkasa:** awan tipis, burung dan layang-layang saat siang/sore, lentera dan bintang saat malam.
- **Perahu Laut:** camar, pelampung, perahu kecil, ikan yang meloncat.
- **Bawah Air:** karang, rumput laut, kawanan ikan, gelembung, berkas cahaya.
- **Luar Angkasa:** planet jauh, asteroid, satelit, nebula tipis, bintang berkelip.
- **Gua Basement:** batu tepi, lentera, kristal redup. Tidak menambah rumput.

### Dunia kosmos NTT
- Roket, planet alien, dataran terbang, dan pangkalan orbit: asteroid/batu melayang, planet jauh, partikel cahaya. Tidak menutup papan atau portal.

### Dimensi Maluku
- Tanah, air, api, angin, eter: batu/partikel sesuai elemen. Dimensi air mendapat rumput laut di tepi dataran. Angin dan eter mendapat kabut tipis.

### Surga, neraka, dan dunia game lain
- **Surga** (plaza dan 3 dimensi lazy): bunga tepi dan partikel cahaya lembut.
- **Neraka lazy:** batu bara dan partikel merah jauh dari jalur kejar.
- **Dimensi istirahat, labirin basement, monumen Papua:** batu tepi dan partikel tenang, tanpa menutup tugu, pintu, atau pilar.

Interior rumah tetap bersih. Tidak ada rumput di dalam ruangan.

## File yang disentuh

Baru:
- `src/engine/ambient/config.js`
- `src/engine/ambient/device.js`
- `src/engine/ambient/textures.js`
- `src/engine/ambient/placement.js`
- `src/engine/ambient/props.js`
- `src/engine/ambient/ground-cover.js`
- `src/engine/ambient/outdoor-fill.js`
- `src/engine/ambient/island-fill.js`
- `src/engine/ambient/spot-fill.js`
- `src/engine/ambient/facility-fill.js`
- `src/engine/ambient/wildlife.js`
- `src/engine/ambient/water.js`
- `src/engine/ambient/clouds.js`
- `src/engine/ambient/blob-shadows.js`
- `src/engine/ambient/world-ambient.js`
- `src/engine/ambient/island-ambient.js`
- `src/engine/ambient/theme-fill.js`
- `src/engine/ambient/scene-fill.js`
- `konteks-poles-visual.md`

Kait minimal:
- `src/engine/scene.js`
- `src/engine/island-scene.js`
- `src/engine/spots.js`
- `src/engine/facility-scenes.js`
- `src/main.js`

Tidak diubah: Firebase rules, auth, kuota, navigasi, slot/tautan, kamar privat, jejak, gerbang MindMapper.

## Cara mematikan setiap efek

Buka `src/engine/ambient/config.js`, lalu set bendera ke `false`:

```js
export const AMBIENT_VISUAL_FLAGS = Object.freeze({
  groundCover: true,
  outdoorFill: true,
  wildlife: true,
  water: true,
  clouds: true,
  blobShadows: true,
  worldFill: true,
});
```

- `groundCover` — cadangan; halaman rumah tidak lagi diisi rumput
- `outdoorFill` — isi area luar rumah, pulau, spot, dan fasilitas
- `wildlife` — burung, kupu-kupu, kunang-kunang
- `water` — gerak air
- `clouds` — awan lembut
- `blobShadows` — bayangan blob pohon luar pagar
- `worldFill` — isi tema rumah khusus, kosmos, dimensi, surga, neraka, dan dunia game lain

## Hemat daya

- Tidak ada `requestAnimationFrame`, `setInterval`, atau timer baru.
- Animasi hanya dipanggil dari loop Smart Eco yang sudah ada.
- Saat idle, update dekorasi baru berhenti. Saat tab tersembunyi atau modal terbuka, loop lama berhenti.
- Kepadatan diturunkan di HP, perangkat hemat data, atau CPU sedikit core.
- Tidak ada dependensi baru dan tidak ada unduhan aset besar.

## Yang belum dikerjakan

- Poles interior rumah.
- Tombol HUD kualitas visual.
- Uji langsung di HP fisik.

## Ide lanjutan

- Rumah menjadi rimbun/ditumbuhi tanaman hanya jika pemiliknya tidak berkunjung selama beberapa hari. Jangan dibangun sekarang.
- Goyangan alang-alang sangat pelan saat pemain aktif, tetap berhenti saat idle.
- Awan dan air yang lebih selaras dengan cuaca hujan/salju.
