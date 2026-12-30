# Konteks Poles Visual Dunia 3D

Tanggal: 30 Desember 2026  
Branch: `cursor/poles-visual-dunia-b3c5`  
Tujuan: membuat dunia 3D lebih hidup tanpa mengubah logika aplikasi, data, atau Firebase.

## Apa yang berubah

Dekorasi baru hanya bersifat visual. Objek baru tidak masuk daftar klik, jalan, atau tabrak.

1. **Rumput, bunga, dan tekstur tanah**  
   Rumput dan bunga memakai `InstancedMesh`. Tekstur tanah dibuat dari canvas prosedural. Jalur, rumah, pagar, pantai, dan pohon tetap dikosongkan. Model `kota-teknologi` dan `oasis-gurun` tidak menampilkan rumput/bunga tropis.

2. **Burung, kupu-kupu, dan kunang-kunang**  
   Beberapa burung dan kupu-kupu tampil saat siang/sore. Kunang-kunang hanya tampil saat malam.

3. **Air bergerak pelan**  
   Laut rumah, laut peta pulau, dan laut spot dermaga memakai tekstur riak canvas yang bergeser pelan. Warna laut lama tetap mengikuti siklus waktu dan palet pulau.

4. **Awan lembut yang bergerak**  
   Awan lama diganti sprite lembut yang hanyut pelan. Warna awan mengikuti siang, sore, dan malam.

5. **Bayangan blob murah**  
   Bayangan lembut palsu diletakkan di bawah rumah, pohon, semak, bangku, dan garasi. Tidak memakai shadow map.

## File yang disentuh

Baru:
- `src/engine/ambient/config.js`
- `src/engine/ambient/device.js`
- `src/engine/ambient/textures.js`
- `src/engine/ambient/placement.js`
- `src/engine/ambient/ground-cover.js`
- `src/engine/ambient/wildlife.js`
- `src/engine/ambient/water.js`
- `src/engine/ambient/clouds.js`
- `src/engine/ambient/blob-shadows.js`
- `src/engine/ambient/world-ambient.js`
- `src/engine/ambient/island-ambient.js`
- `konteks-poles-visual.md`

Kait minimal:
- `src/engine/scene.js` — membuat dekorasi, memanggil update, dispose, dan konteks tema/waktu
- `src/engine/island-scene.js` — air + awan peta pulau
- `src/engine/spots.js` — riak laut dermaga
- `src/main.js` — meneruskan `isIdle` ke peta pulau, dan menjeda satwa saat `escape_world`

Tidak diubah: Firebase rules, auth, kuota, navigasi, slot/tautan, kamar privat, jejak, gerbang MindMapper.

## Cara mematikan setiap efek

Buka `src/engine/ambient/config.js`, lalu set bendera ke `false`:

```js
export const AMBIENT_VISUAL_FLAGS = Object.freeze({
  groundCover: true,
  wildlife: true,
  water: true,
  clouds: true,
  blobShadows: true,
});
```

- `groundCover` — rumput, bunga, tekstur tanah
- `wildlife` — burung, kupu-kupu, kunang-kunang
- `water` — gerak air
- `clouds` — awan lembut (jika `false`, awan low-poly lama dipakai lagi)
- `blobShadows` — bayangan blob

## Hemat daya

- Tidak ada `requestAnimationFrame`, `setInterval`, atau timer baru.
- Animasi hanya dipanggil dari loop Smart Eco yang sudah ada.
- Saat idle (> 6 detik), update dekorasi baru berhenti seperti cuaca. Loop lama tetap ~9 FPS untuk hal yang memang sudah beranimasi sebelumnya.
- Saat tab tersembunyi, loop lama membatalkan `requestAnimationFrame`.
- Saat modal terbuka, loop lama berhenti.
- Kepadatan rumput/satwa/awan diturunkan di HP, perangkat hemat data, atau CPU sedikit core.
- Pixel ratio, renderer, dan pengaturan performa lama tidak diubah.
- Tidak ada dependensi baru dan tidak ada unduhan aset besar.

## Yang belum dikerjakan

- Poles interior, bayangan blob di dalam rumah, dan tanaman khas tiap pulau.
- Langit gradasi khusus peta 8 pulau.
- Bayangan blob di fasilitas/spot selain halaman rumah.
- Tombol HUD untuk kualitas visual lengkap/hemat (saat ini hanya bendera kode + deteksi perangkat).
- Uji langsung di HP fisik. Verifikasi dilakukan di browser desktop/headless.

## Ide lanjutan

- Goyangan rumput sangat pelan saat pemain aktif, tetap berhenti saat idle.
- Sedikit batu kecil instanced di tepi halaman.
- Awan dan air yang lebih selaras dengan cuaca hujan/salju.
