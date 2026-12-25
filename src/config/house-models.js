/**
 * Registri Modular Sub-Model Bangunan 2 Lapis (`Tema Lingkungan × houseModel`) — Fase v1.8b.
 *
 * Prinsip skalabilitas:
 * - Lapis 1: `themeId` (Tema Lingkungan: daratan standar, balon angkasa, perahu laut, gua basement, bawah air, dll.)
 * - Lapis 2: `houseModel` (Bentuk / Sub-Model arsitektur bangunan di atas lingkungan tersebut).
 * - Penambahan sub-model atau tema baru cukup didaftarkan di file ini + builder 3D di `src/engine/`,
 *   tanpa perlu mengubah `firestore.rules` (validasi regex slug `^[a-z0-9-]{2,32}$`).
 */

import { DEFAULT_THEME_ID, normalizeThemeId } from '../engine/themes.js';

export const HOUSE_MODEL_SLUG_REGEX = /^[a-z0-9-]{2,32}$/;

export const DEFAULT_STANDARD_HOUSE_MODEL = 'tropis-modern';

/**
 * Setelan tampilan awal Rumah Demo default (Fase v2.9.1 — Minimalis Kaca Modern):
 * - Hanya dipakai sebagai tampilan default saat masuk Rumah Demo tanpa parameter URL kustom.
 * - Tidak pernah mengubah data rumah pribadi user yang tersimpan di Firestore.
 */
export const DEFAULT_DEMO_MODERN_PRESET = Object.freeze({
  themeId: 'standar',
  houseModel: DEFAULT_STANDARD_HOUSE_MODEL,
  nama: 'Rumah Demo Minimalis Modern',
  warnaTembok: '#eef2f6',
  warnaLangit: '#93c5fd',
  emblemEmoji: '🏡',
  fenceColor: '#cbd5e1',
  wallPattern: 'polos',
});

export const HOUSE_MODELS_BY_THEME = Object.freeze({
  standar: Object.freeze([
    Object.freeze({
      id: 'tropis-modern',
      label: 'Minimalis Kaca Modern',
      shortLabel: 'Minimalis Modern',
      emoji: '🏡',
      description:
        'Arsitektur minimalis modern asimetris beratap datar cantilever, beton putih-abu bersih berpadu wood louver hangat, kaca panoramik, carport modern, & pintu Dapur Lt. 1.',
    }),
    Object.freeze({
      id: 'pendopo-nusantara',
      label: 'Istana / Pendopo Kerajaan Nusantara',
      shortLabel: 'Pendopo Keraton',
      emoji: '🏛️',
      description:
        'Istana Pendopo Kerajaan Nusantara beratap joglo bertingkat bermahkota mustaka, tiang soko guru ukir emas, pilar benteng keraton, galeri dinding bawah keliling, Pawon, & Paviliun Garasi.',
    }),
    Object.freeze({
      id: 'studio-bengkel',
      label: 'Benteng / Kastil Batu Kreatif',
      shortLabel: 'Kastil Batu',
      emoji: '🏰',
      description:
        'Benteng/kastil batu hangat berwibawa dengan 4 menara sudut bermahkota bergerigi (merlons), gerbang lengkung berpintu kayu-besi terbuka, obor dinding hangat, galeri dinding bawah, Dapur Kastil Lt. 1, & Gudang Kereta.',
    }),
    Object.freeze({
      id: 'sawah-kebun',
      label: 'Gubuk Panggung Kayu & Tangga',
      shortLabel: 'Gubuk Panggung',
      emoji: '🌾',
      description:
        'Gubuk/saung panggung kayu tradisional estetik bertiang kokoh dengan tangga kayu depan, atap miring rumbia/ijuk lebar, lentera bambu gantung, pagar bambu terbuka, galeri dinding bawah, Dapur Tungku Lt. 1, & Lumbung Alat.',
    }),
    Object.freeze({
      id: 'kota-teknologi',
      label: 'Kapsul Kubah Masa Depan',
      shortLabel: 'Kapsul Kubah',
      emoji: '🛸',
      description:
        'Rumah kapsul kubah futuristik melengkung putih-perak ala Capsule Dome dengan sabuk cyan neon trim (berpendar Sore/Malam), jendela porthole, dek melingkar, antena komunikasi, pita dinding bawah menyambung, Dapur Sintesis Lt. 1, & Garasi Hover.',
    }),
    Object.freeze({
      id: 'kabin-pegunungan',
      label: 'Kabin Kayu Segitiga A-Frame',
      shortLabel: 'Kabin A-Frame',
      emoji: '🏔️',
      description:
        'Kabin kayu segitiga lancip (A-Frame) pegunungan beratap sirap curam hampir menyentuh pondasi batu, dinding kaca segitiga besar berpendar emas, cerobong batu, pagar pinus terbuka, galeri pondasi bawah, Dapur Kabin Lt. 1, & Gudang Kayu.',
    }),
    Object.freeze({
      id: 'oasis-gurun',
      label: 'Kubah Habitat Mars / Bio-Dome',
      shortLabel: 'Bio-Dome Gurun',
      emoji: '🏜️',
      description:
        'Kompleks Kubah Habitat Mars / Bio-Dome pasir-terakota berrusuk geodesik lengkung, kubah satelit & koridor pipa bertekanan, panel sirip surya miring, pintu airlock terbuka hangat, pita dinding bawah menyambung, Dapur Habitat Lt. 1, & Garasi Rover Gurun.',
    }),
  ]),
  'balon-angkasa': Object.freeze([
    Object.freeze({
      id: 'kabin-balon-klasik',
      label: 'Kabin Balon Klasik',
      shortLabel: 'Kabin Balon',
      emoji: '🎈',
      description:
        'Kabin rumah udara 2 lantai di atas dek melayang dengan balon udara besar penopang utama.',
    }),
  ]),
  'perahu-laut': Object.freeze([
    Object.freeze({
      id: 'kapal-layar-klasik',
      label: 'Kapal Layar Klasik',
      shortLabel: 'Kapal Layar',
      emoji: '⛵',
      description:
        'Kabin kayu di atas lambung kapal layar tenang dengan dek terbuka dan akses selam.',
    }),
  ]),
  'gua-basement': Object.freeze([
    Object.freeze({
      id: 'lorong-gua-batu',
      label: 'Lorong Gua Batu',
      shortLabel: 'Lorong Gua',
      emoji: '🪨',
      description:
        'Lorong bawah tanah berlapis batu hangat dengan 4 pintu ruang arsip publik dan brankas privat.',
    }),
  ]),
  'bawah-air': Object.freeze([
    Object.freeze({
      id: 'kubah-kaca-klasik',
      label: 'Kubah Kaca Klasik',
      shortLabel: 'Kubah Kaca',
      emoji: '🫧',
      description:
        'Stasiun kubah kaca transparan di dasar laut biru lengkap dengan dek observasi dan gelembung.',
    }),
  ]),
  'luar-angkasa': Object.freeze([
    Object.freeze({
      id: 'kubah-bulan',
      label: 'Kubah Observatorium Bulan',
      shortLabel: 'Kubah Bulan',
      emoji: '🛸',
      description:
        'Kubah observatorium & modul stasiun orbit berpanel surya dengan pagar dek keliling 360° di permukaan bulan.',
    }),
    Object.freeze({
      id: 'planet-alien',
      label: 'Pos Riset Planet Alien',
      shortLabel: 'Planet Alien',
      emoji: '👽',
      description:
        'Permukaan planet asing ungu-toska berkawah, flora jamur & kristal bioluminesens, kubah kristal-organik alien, & jalur keliling 360°.',
    }),
    Object.freeze({
      id: 'dataran-terbang',
      label: 'Dataran Terbang Asgardian',
      shortLabel: 'Dataran Terbang',
      emoji: '🏝️',
      description:
        'Pulau terbang megah Avatar / Asgardian di atas awan bintang, paviliun pilar keemasan bercahaya, & jalur cincin melayang 360°.',
    }),
  ]),
});

/**
 * Mengembalikan daftar sub-model bangunan yang tersedia untuk sebuah `themeId`.
 * @param {string} themeId
 */
export function getHouseModelsForTheme(themeId = DEFAULT_THEME_ID) {
  const cleanTheme = normalizeThemeId(themeId);
  return HOUSE_MODELS_BY_THEME[cleanTheme] || HOUSE_MODELS_BY_THEME[DEFAULT_THEME_ID];
}

/**
 * Mengembalikan ID sub-model bawaan untuk `themeId` tertentu.
 * @param {string} themeId
 * @returns {string}
 */
export function getDefaultHouseModel(themeId = DEFAULT_THEME_ID) {
  const list = getHouseModelsForTheme(themeId);
  return list[0]?.id || DEFAULT_STANDARD_HOUSE_MODEL;
}

/**
 * Validasi format slug `houseModel` agar selaras dengan `firestore.rules`.
 * @param {unknown} raw
 * @returns {boolean}
 */
export function isValidHouseModelSlug(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return HOUSE_MODEL_SLUG_REGEX.test(clean);
}

/**
 * Menyelesaikan `houseModel` yang valid untuk `themeId` aktif.
 * Jika kosong atau tidak dikenal (mis. rumah lama pra-v1.8b atau setelah ganti tema),
 * otomatis jatuh aman ke model default tema tersebut.
 *
 * @param {string} themeId
 * @param {unknown} rawHouseModel
 * @returns {string}
 */
export function resolveHouseModel(themeId = DEFAULT_THEME_ID, rawHouseModel = '') {
  const models = getHouseModelsForTheme(themeId);
  const clean = String(rawHouseModel || '').trim().toLowerCase();
  if (clean && models.some((m) => m.id === clean)) {
    return clean;
  }
  return models[0]?.id || DEFAULT_STANDARD_HOUSE_MODEL;
}

/**
 * Mengembalikan objek metadata sub-model bangunan yang aktif untuk `themeId`.
 * @param {string} themeId
 * @param {unknown} rawHouseModel
 */
export function getHouseModelConfig(themeId = DEFAULT_THEME_ID, rawHouseModel = '') {
  const models = getHouseModelsForTheme(themeId);
  const resolvedId = resolveHouseModel(themeId, rawHouseModel);
  return models.find((m) => m.id === resolvedId) || models[0];
}
