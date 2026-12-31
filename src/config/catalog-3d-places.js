/**
 * Tempat tetap Rumah Memori 3D untuk katalog publik `/api/catalog-3d`.
 *
 * Daftar ini hanya memuat lokasi yang sudah punya alamat langsung di `src/main.js`.
 * Tidak mengimpor Three.js atau Firebase, supaya fungsi Vercel tetap ringan.
 * Jika ID pulau/spot/fasilitas/kosmos/dimensi/interior/game berubah, perbarui daftar ini.
 */

export const CATALOG_3D_FIXED_PLACES = Object.freeze([
  Object.freeze({
    id: 'rumah-demo',
    title: 'Rumah Demo',
    kind: 'rumah-demo',
    query: '',
  }),

  Object.freeze({ id: 'pulau-bali', title: 'Pulau Bali', kind: 'pulau', query: 'pulau=bali' }),
  Object.freeze({
    id: 'pulau-jawa',
    title: 'Pulau Jawa & Perairan',
    kind: 'pulau',
    query: 'pulau=jawa',
  }),
  Object.freeze({
    id: 'pulau-kalimantan',
    title: 'Pulau Kalimantan',
    kind: 'pulau',
    query: 'pulau=kalimantan',
  }),
  Object.freeze({
    id: 'pulau-sulawesi',
    title: 'Pulau Sulawesi',
    kind: 'pulau',
    query: 'pulau=sulawesi',
  }),
  Object.freeze({
    id: 'pulau-nusa-tenggara',
    title: 'Kepulauan Nusa Tenggara',
    kind: 'pulau',
    query: 'pulau=nusa-tenggara',
  }),
  Object.freeze({
    id: 'pulau-maluku',
    title: 'Pulau Maluku',
    kind: 'pulau',
    query: 'pulau=maluku',
  }),
  Object.freeze({
    id: 'pulau-sumatra',
    title: 'Pulau Sumatra',
    kind: 'pulau',
    query: 'pulau=sumatra',
  }),
  Object.freeze({ id: 'pulau-papua', title: 'Pulau Papua', kind: 'pulau', query: 'pulau=papua' }),

  Object.freeze({
    id: 'spot-dermaga',
    title: 'Spot Dermaga — Selat Bali',
    kind: 'spot',
    query: 'spot=spot-dermaga',
  }),
  Object.freeze({
    id: 'spot-kapal-selam',
    title: 'Spot Kapal Selam — Laut Dalam',
    kind: 'spot',
    query: 'spot=spot-kapal-selam',
  }),
  Object.freeze({
    id: 'spot-airship',
    title: 'Spot Airship — Cakrawala Gunung',
    kind: 'spot',
    query: 'spot=spot-airship',
  }),

  Object.freeze({
    id: 'fasilitas-bali-sekolah',
    title: 'Gedung Sekolah Nusantara',
    kind: 'fasilitas',
    query: 'fasilitas=bali-sekolah',
  }),
  Object.freeze({
    id: 'fasilitas-bali-pasar',
    title: 'Pasar Ekosistem Nusantara',
    kind: 'fasilitas',
    query: 'fasilitas=bali-pasar',
  }),
  Object.freeze({
    id: 'fasilitas-bali-balai-latihan',
    title: 'Balai Latihan & Meditasi',
    kind: 'fasilitas',
    query: 'fasilitas=bali-balai-latihan',
  }),
  Object.freeze({
    id: 'fasilitas-sulawesi-bengkel',
    title: 'Bengkel & Garasi Nusantara',
    kind: 'fasilitas',
    query: 'fasilitas=sulawesi-bengkel',
  }),

  Object.freeze({
    id: 'kosmos-ntt-roket',
    title: 'Wahana Roket & Antariksa',
    kind: 'kosmos',
    query: 'kosmos=ntt-roket',
  }),
  Object.freeze({
    id: 'kosmos-ntt-planet-alien',
    title: 'Planet Alien',
    kind: 'kosmos',
    query: 'kosmos=ntt-planet-alien',
  }),
  Object.freeze({
    id: 'kosmos-ntt-dataran-terbang',
    title: 'Dataran Terbang Melayang',
    kind: 'kosmos',
    query: 'kosmos=ntt-dataran-terbang',
  }),
  Object.freeze({
    id: 'kosmos-ntt-pangkalan-orbit',
    title: 'Pangkalan Orbit Nusantara',
    kind: 'kosmos',
    query: 'kosmos=ntt-pangkalan-orbit',
  }),

  Object.freeze({
    id: 'dimensi-maluku-tanah',
    title: 'Dimensi Tanah',
    kind: 'dimensi',
    query: 'dimensi=maluku-tanah',
  }),
  Object.freeze({
    id: 'dimensi-maluku-air',
    title: 'Dimensi Air',
    kind: 'dimensi',
    query: 'dimensi=maluku-air',
  }),
  Object.freeze({
    id: 'dimensi-maluku-api',
    title: 'Dimensi Api',
    kind: 'dimensi',
    query: 'dimensi=maluku-api',
  }),
  Object.freeze({
    id: 'dimensi-maluku-angin',
    title: 'Dimensi Angin',
    kind: 'dimensi',
    query: 'dimensi=maluku-angin',
  }),
  Object.freeze({
    id: 'dimensi-maluku-eter',
    title: 'Dimensi Eter (Andromeda)',
    kind: 'dimensi',
    query: 'dimensi=maluku-eter',
  }),

  Object.freeze({
    id: 'game-papua-monumen',
    title: 'Monumen Perburuan 13 Anomali',
    kind: 'game',
    query: 'game=papua-monumen',
  }),

  Object.freeze({
    id: 'interior-cinema',
    title: 'Gedung Cinema / Teater',
    kind: 'interior',
    query: 'interior=cinema',
  }),
  Object.freeze({
    id: 'interior-hanggar-arcade',
    title: 'Hanggar Arcade Angkasa',
    kind: 'interior',
    query: 'interior=hanggar-arcade',
  }),
  Object.freeze({
    id: 'interior-taman-lentera',
    title: 'Taman Lentera / Bermain',
    kind: 'interior',
    query: 'interior=taman-lentera',
  }),
  Object.freeze({
    id: 'interior-apollo-kokpit',
    title: 'Kabin Kokpit Wahana Apollo',
    kind: 'interior',
    query: 'interior=apollo-kokpit',
  }),
]);
