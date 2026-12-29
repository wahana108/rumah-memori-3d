/**
 * Kontrol Navigasi Hybrid untuk PC & Mobile:
 * - Natural Game Look: drag ke atas -> lihat atas, drag ke kiri -> toleh kiri.
 * - Mode Jalan (Eye-Level): WASD/Panah + mouse/touch drag + Tap-to-Go (smooth lerp)
 *   + jejak panah arah memudar + pembatasan area halaman/jalan & kolisi dinding.
 * - Mode Atas / Drone (Bird's-Eye View): sudut pandang tinggi melihat keseluruhan
 *   rumah, halaman, dan gerbang; tetap bisa digeser/diputar dan meluncur halus
 *   saat beralih kembali ke Mode Jalan.
 * - Zoom FOV Halus (45° - 84° Wide FOV di Mode Jalan / Dalam Ruangan): scroll mouse (PC),
 *   pinch-to-zoom 2 jari (HP), dan tombol mini + / − agar ruangan terasa lega tanpa
 *   memundurkan kamera menembus dinding.
 */

import * as THREE from 'three';
import { WORLD_CONFIG, getHouseRooftopProfile, getThemeFloor3Profile } from './scene.js';

const MIN_FOV = 45;
const MAX_WALK_FOV = 84; // Lensa sudut lebar (ultra-wide) di Mode Jalan / dalam ruangan
const MAX_DRONE_FOV = 76; // Batas nyaman untuk Mode Pandangan Atas
const DEFAULT_FOV = 60;
const FOV_STEP = 8; // 60 -> 68 -> 76 -> 84 (3 ketukan pas ke Wide FOV 84°)

// Kolisi dinding utama kabin/rumah (4 sisi dengan bukaan pintu depan lebar x: -1.35..1.35)
// Dipakai bersama oleh tema `standar`, `perahu-laut`, `bawah-air`, `balon-angkasa`, dan `luar-angkasa`
// agar pengguna dapat berjalan mengalir 360° mengelilingi bangunan tanpa menembus dinding.
const HOUSE_CABIN_COLLIDERS = Object.freeze([
  // Dinding depan kiri & kanan (bukaan pintu lebar x: -1.35..1.35)
  { minX: -6.45, maxX: -1.35, minZ: -0.55, maxZ: 0.55 },
  { minX: 1.35, maxX: 6.45, minZ: -0.55, maxZ: 0.55 },
  // Dinding samping & belakang bangunan
  { minX: -6.55, maxX: -5.45, minZ: -9.85, maxZ: 0.55 },
  { minX: 5.45, maxX: 6.55, minZ: -9.85, maxZ: 0.55 },
  { minX: -6.45, maxX: 6.45, minZ: -9.95, maxZ: -8.95 },
]);

// Kolisi pagar keliling 4 sisi khusus tema `standar` (gerbang terbuka x: -1.85..1.85 untuk jelajah luar pagar 360°)
const STANDARD_FENCE_COLLIDERS = Object.freeze([
  { minX: -14.75, maxX: -1.85, minZ: 9.0, maxZ: 10.0 },
  { minX: 1.85, maxX: 14.75, minZ: 9.0, maxZ: 10.0 },
  { minX: -14.75, maxX: -13.65, minZ: -17.35, maxZ: 10.0 },
  { minX: 13.65, maxX: 14.75, minZ: -17.35, maxZ: 10.0 },
  { minX: -14.75, maxX: 14.75, minZ: -17.35, maxZ: -16.25 },
]);

// Kolisi khusus Lantai 2 (Lorong & Ruang Kendali Kapal) & Upper Deck 360° pada `perahu-laut` (v2.9.0)
const SHIP_FLOOR2_COLLIDERS = Object.freeze([
  // Sudut dinding kiri & kanan lorong penghubung kabin Lt. 2 -> Ship's Bridge (x: -1.85..+1.85 bebas!)
  { minX: -5.6, maxX: -1.85, minZ: -0.45, maxZ: 2.32 },
  { minX: 1.85, maxX: 5.6, minZ: -0.45, maxZ: 2.32 },
  // Dinding samping luar sayap Bridge (x: -3.75..+3.75 bebas!)
  { minX: -5.6, maxX: -3.75, minZ: 2.1, maxZ: 5.2 },
  { minX: 3.75, maxX: 5.6, minZ: 2.1, maxZ: 5.2 },
  // Blok struktur tangga companionway Lt. 2 -> Upper Deck (x: 2.75..4.55, z: -2.65..-0.95)
  { minX: 2.75, maxX: 4.55, minZ: -2.65, maxZ: -0.95 },
]);

const SHIP_UPPER_DECK_COLLIDERS = Object.freeze([
  // Potongan sudut bahu dek haluan berbentuk T agar pemain tidak pernah keluar pagar menuju air
  { minX: -6.2, maxX: -3.88, minZ: 0.08, maxZ: 5.6 },
  { minX: 3.88, maxX: 6.2, minZ: 0.08, maxZ: 5.6 },
  // Palka tangga turun Upper Deck -> Lt. 2
  { minX: 2.75, maxX: 4.55, minZ: -2.65, maxZ: -0.88 },
  // Pedestal tiang radar/bendera sudut belakang kanan (x = 4.45, z = -7.85)
  { minX: 3.85, maxX: 5.05, minZ: -8.45, maxZ: -7.25 },
]);

// Kolisi Lantai 2 Galeri pada 7 Rumah Standar (menjaga Portal Jelajah Lt. 2, Tangga Atap, & Tabung Turun bebas tembus — v2.9.1)
const STANDARD_FLOOR2_COLLIDERS = Object.freeze([
  // Tangga / Palka Rahasia Atap (x = 3.65, z = -1.75)
  { minX: 2.85, maxX: 4.55, minZ: -2.55, maxZ: -0.85 },
  // Portal Jelajah Lantai 2 (x = 0, z = -8.58)
  { minX: -1.25, maxX: 1.25, minZ: -9.35, maxZ: -8.02 },
  // Tabung Teleportasi Turun Lt. 1 (x = -3.85, z = -1.65)
  { minX: -4.62, maxX: -3.08, minZ: -2.42, maxZ: -0.88 },
]);

// Kolisi Lantai 2 Galeri & Ruang Kendali Balon pada `balon-angkasa` (v2.9.7)
const BALLOON_FLOOR2_COLLIDERS = Object.freeze([
  ...STANDARD_FLOOR2_COLLIDERS,
  // Konsol Kendali Balon, Roda Kemudi, & Tabung Bahan Bakar di jendela panoramik depan Lt. 2
  { minX: -1.95, maxX: 1.95, minZ: -1.55, maxZ: -0.2 },
]);

const WALL_COLLIDERS = [...STANDARD_FENCE_COLLIDERS, ...HOUSE_CABIN_COLLIDERS];

// Kolisi garasi samping (hanya aktif saat garasi Rumah Standar tampil, menyisakan koridor luas x: 10.6..13.4)
const GARAGE_COLLIDER = { minX: 5.8, maxX: 10.65, minZ: -7.15, maxZ: -0.8 };

// Helper kolisi pagar keliling 4 sisi untuk 4 tema non-daratan dengan bukaan gerbang akses keluar-masuk
// menuju jalur keliling luar pagar 360° (Fase v1.9c)
function buildOuterRingRailingColliders({
  innerMinX,
  innerMaxX,
  innerMinZ,
  innerMaxZ,
  outerClearMinX,
  outerClearMaxX,
  outerClearMinZ,
  outerClearMaxZ,
  gateOpenHalf = 1.85,
}) {
  return Object.freeze([
    // Pagar depan kiri & kanan (bukaan gerbang akses keluar-masuk di x: -gateOpenHalf..gateOpenHalf)
    Object.freeze({ minX: outerClearMinX, maxX: -gateOpenHalf, minZ: innerMaxZ, maxZ: outerClearMaxZ }),
    Object.freeze({ minX: gateOpenHalf, maxX: outerClearMaxX, minZ: innerMaxZ, maxZ: outerClearMaxZ }),
    // Pagar samping kiri, kanan, & belakang (menahan kamera menembus pagar; jalur luar bebas di luar outerClear*)
    Object.freeze({ minX: outerClearMinX, maxX: innerMinX, minZ: outerClearMinZ, maxZ: outerClearMaxZ }),
    Object.freeze({ minX: innerMaxX, maxX: outerClearMaxX, minZ: outerClearMinZ, maxZ: outerClearMaxZ }),
    Object.freeze({ minX: outerClearMinX, maxX: outerClearMaxX, minZ: outerClearMinZ, maxZ: innerMinZ }),
  ]);
}

const NON_LAND_WIDE_RING_COLLIDERS = buildOuterRingRailingColliders({
  innerMinX: -10.9,
  innerMaxX: 10.9,
  innerMinZ: -13.8,
  innerMaxZ: 14.0,
  outerClearMinX: -13.15,
  outerClearMaxX: 13.15,
  outerClearMinZ: -16.05,
  outerClearMaxZ: 16.65,
  gateOpenHalf: 1.85,
});

const NON_LAND_WIDE_WALK_BOUNDS = Object.freeze({
  minX: -15.9,
  maxX: 15.9,
  minZ: -18.8,
  maxZ: 19.3,
});

// Profil batas gerak & kolisi 360° per tema lingkungan (Fase v1.9a & v1.9c luar pagar 360°)
const THEME_NAVIGATION_PROFILES = Object.freeze({
  standar: Object.freeze({
    walkBounds: WORLD_CONFIG.bounds,
    colliders: WALL_COLLIDERS,
    allowGarage: true,
    isAlwaysIndoor: false,
  }),
  'perahu-laut': Object.freeze({
    // Dek dalam perahu + jalur dermaga apung (floating pontoon ring) 360° lewat bukaan gangplank depan
    walkBounds: Object.freeze({ minX: -15.7, maxX: 15.7, minZ: -18.7, maxZ: 19.1 }),
    colliders: Object.freeze([
      ...HOUSE_CABIN_COLLIDERS,
      ...buildOuterRingRailingColliders({
        innerMinX: -10.65,
        innerMaxX: 10.65,
        innerMinZ: -13.65,
        innerMaxZ: 13.75,
        outerClearMinX: -12.95,
        outerClearMaxX: 12.95,
        outerClearMinZ: -16.05,
        outerClearMaxZ: 16.45,
        gateOpenHalf: 1.85,
      }),
      // Pangkal tiang layar di sudut buritan kanan
      { minX: 7.75, maxX: 9.45, minZ: -13.25, maxZ: -11.55 },
    ]),
    allowGarage: false,
    isAlwaysIndoor: false,
  }),
  'bawah-air': Object.freeze({
    // Dek observasi dalam + cincin jalur observasi luar pagar 360° di dasar laut
    // Termasuk dinding samping tabung airlock transparan depan (lorong tengah x: -1.42..+1.42 100% lega!)
    // & pod kapsul pelontar darurat di sisi Timur depan (x: 6.2..7.85, z: -2.9..-1.0)
    walkBounds: NON_LAND_WIDE_WALK_BOUNDS,
    colliders: Object.freeze([
      ...HOUSE_CABIN_COLLIDERS,
      ...NON_LAND_WIDE_RING_COLLIDERS,
      { minX: -1.96, maxX: -1.42, minZ: 0.3, maxZ: 3.55 },
      { minX: 1.42, maxX: 1.96, minZ: 0.3, maxZ: 3.55 },
      { minX: 6.2, maxX: 7.85, minZ: -2.9, maxZ: -1.0 },
    ]),
    allowGarage: false,
    isAlwaysIndoor: false,
  }),
  'balon-angkasa': Object.freeze({
    // Dek/balkon dalam + cincin jembatan langit (skywalk) 360° di luar pagar keranjang balon
    walkBounds: NON_LAND_WIDE_WALK_BOUNDS,
    colliders: Object.freeze([...HOUSE_CABIN_COLLIDERS, ...NON_LAND_WIDE_RING_COLLIDERS]),
    allowGarage: false,
    isAlwaysIndoor: false,
  }),
  'gua-basement': Object.freeze({
    // Aula & jalur lingkar gua bawah tanah 360° mengelilingi dinding kamar arsip
    walkBounds: Object.freeze({ minX: -10.3, maxX: 10.3, minZ: -14.8, maxZ: 13.6 }),
    colliders: Object.freeze([
      // Blok dinding batu kamar kiri & kanan lorong tengah (menyisakan lorong tengah + jalur lingkar kiri/kanan/belakang)
      { minX: -6.5, maxX: -4.45, minZ: -8.0, maxZ: 7.8 },
      { minX: 4.45, maxX: 6.5, minZ: -8.0, maxZ: 7.8 },
      // Pangkal tangga batu naik keluar di area depan kiri
      { minX: -4.35, maxX: -1.95, minZ: 10.85, maxZ: 13.75 },
    ]),
    allowGarage: false,
    isAlwaysIndoor: true,
  }),
  'luar-angkasa': Object.freeze({
    // Landasan dek orbit dalam + jalur EVA permukaan bulan (EVA Lunar Path) 360° di luar pagar
    // Termasuk dinding samping vestibul airlock silindris depan (lorong tengah x: -1.42..+1.42 100% lega!)
    // & dock pesawat mini orbital di sisi Timur depan (x: 6.2..7.85, z: -2.9..-1.0)
    walkBounds: NON_LAND_WIDE_WALK_BOUNDS,
    colliders: Object.freeze([
      ...HOUSE_CABIN_COLLIDERS,
      ...NON_LAND_WIDE_RING_COLLIDERS,
      { minX: -1.96, maxX: -1.42, minZ: 0.3, maxZ: 3.52 },
      { minX: 1.42, maxX: 1.96, minZ: 0.3, maxZ: 3.52 },
      { minX: 6.2, maxX: 7.85, minZ: -2.9, maxZ: -1.0 },
    ]),
    allowGarage: false,
    isAlwaysIndoor: false,
  }),
});

function isBlockedByBoxes(x, z, boxes) {
  if (!Array.isArray(boxes) || boxes.length === 0) return false;
  for (const box of boxes) {
    if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) {
      return true;
    }
  }
  return false;
}

function isBlocked(x, z, includeGarage = false, themeProfileId = 'standar') {
  const profile = THEME_NAVIGATION_PROFILES[themeProfileId] || THEME_NAVIGATION_PROFILES.standar;
  if (isBlockedByBoxes(x, z, profile.colliders)) {
    return true;
  }
  if (
    profile.allowGarage &&
    includeGarage &&
    x > GARAGE_COLLIDER.minX &&
    x < GARAGE_COLLIDER.maxX &&
    z > GARAGE_COLLIDER.minZ &&
    z < GARAGE_COLLIDER.maxZ
  ) {
    return true;
  }
  return false;
}

function clampToBounds(x, z, bounds, walkRadius = 0, walkCenter = null) {
  let cx = THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX);
  let cz = THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ);
  if (walkRadius > 0) {
    const ox = walkCenter?.x || 0;
    const oz = walkCenter?.z || 0;
    const dx = cx - ox;
    const dz = cz - oz;
    const dist = Math.hypot(dx, dz);
    if (dist > walkRadius && dist > 0.0001) {
      const scale = walkRadius / dist;
      cx = ox + dx * scale;
      cz = oz + dz * scale;
    }
  }
  return { x: cx, z: cz };
}

function resolveCircleColliders(x, z, circleColliders) {
  if (!Array.isArray(circleColliders) || circleColliders.length === 0) {
    return { x, z };
  }
  let rx = x;
  let rz = z;
  for (let i = 0; i < circleColliders.length; i += 1) {
    const c = circleColliders[i];
    const dx = rx - c.x;
    const dz = rz - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c.radius || 0.5;
    if (dist < minDist) {
      if (dist > 0.0001) {
        const push = minDist / dist;
        rx = c.x + dx * push;
        rz = c.z + dz * push;
      } else {
        rx = c.x + minDist;
      }
    }
  }
  return { x: rx, z: rz };
}

function normalizeAngleDiff(target, current) {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Menginisialisasi kontrol navigasi hybrid pada kamera & elemen kanvas.
 * @param {object} options
 * @param {THREE.PerspectiveCamera} options.camera
 * @param {HTMLElement} options.domElement
 * @param {THREE.Object3D} [options.tapMarker]
 * @param {() => boolean} [options.isBlockedByUI]
 * @param {(mode: 'walk' | 'drone') => void} [options.onModeChange]
 * @param {(floor: 1 | 2) => void} [options.onFloorChange]
 * @param {(fromPos: THREE.Vector3, toPos: THREE.Vector3, floorY?: number) => void} [options.onSpawnStepTrail]
 * @param {() => void} [options.onClearStepTrail]
 * @param {(x: number, z: number, isDroneView: boolean, floorY?: number) => void} [options.onUpdatePlayerPosition]
 */
export function setupControls({
  camera,
  domElement,
  tapMarker = null,
  isBlockedByUI = () => false,
  onModeChange = () => {},
  onFloorChange = () => {},
  onSpawnStepTrail = () => {},
  onClearStepTrail = () => {},
  onUpdatePlayerPosition = () => {},
  onFootstep = null,
}) {
  const keys = new Set();
  let viewMode = 'walk'; // 'walk' | 'drone'
  let navigationMode = 'house'; // 'house' | 'basement'
  let activeThemeProfile = 'standar';
  let activeHouseModel = 'tropis-modern';
  let garageColliderActive = true;
  let floorLevel = 1; // 1 | 2 | 3 (Lantai 1, Lantai 2 / Bridge, atau Teras Atap 360° / Upper Deck)
  let customZoneConfig = null; // Konfigurasi batas & pose kamera khusus Spot Persinggahan
  let yaw = WORLD_CONFIG.startYaw;
  let pitch = WORLD_CONFIG.startPitch;
  let targetFov = DEFAULT_FOV;

  // Simpan posisi terakhir Mode Jalan agar transisi kembali dari Mode Atas terasa mulus
  const savedWalkPose = {
    position: WORLD_CONFIG.startPosition.clone(),
    yaw: WORLD_CONFIG.startYaw,
    pitch: WORLD_CONFIG.startPitch,
  };

  // State transisi halus antar Mode Jalan <-> Mode Atas (Drone)
  let transitionTarget = null;

  // Pelacakan multi-pointer untuk 1-jari drag & 2-jari pinch-to-zoom di HP
  const activePointers = new Map();
  let primaryPointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let prevPinchDist = null;

  // State Tap-to-Go (smooth lerp) & akumulator jarak langkah kaki (Mode Jalan)
  let moveTarget = null;
  let stepDistanceAccum = 0;
  let lastFootstepMs = 0;

  const STEP_STRIDE_METERS = 1.2; // ~1.15–1.25 meter per ketukan langkah alami
  const MIN_STEP_INTERVAL_MS = 340; // Jeda minimal ~340ms antar langkah

  const walkSpeed = 5.4;
  const droneSpeed = 9.5;
  const lerpStrength = 4.6;
  const transitionStrength = 6.2;
  const fovLerpStrength = 10;
  const lookSensitivityMouse = 0.0032;
  const lookSensitivityTouch = 0.0045;

  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function getMaxFov() {
    return viewMode === 'drone' ? MAX_DRONE_FOV : MAX_WALK_FOV;
  }

  function isCameraIndoors() {
    if (customZoneConfig) return Boolean(customZoneConfig.isIndoor);
    if (floorLevel === 3) {
      // Kubah Observasi `bawah-air` & Kupola Antariksa `luar-angkasa` adalah ruang kaca bertekanan tertutup;
      // Upper Deck `perahu-laut`, Dek Pembakar 360° `balon-angkasa`, & 7 Teras Atap rumah standar terbuka penuh di udara luar.
      return activeThemeProfile === 'bawah-air' || activeThemeProfile === 'luar-angkasa';
    }
    if (navigationMode === 'basement' || floorLevel === 2) return true;
    const { x, z } = camera.position;
    return x > -6.1 && x < 6.1 && z > -9.5 && z < 0.25;
  }

  function clampFov(nextFov) {
    return THREE.MathUtils.clamp(nextFov, MIN_FOV, getMaxFov());
  }

  function getPitchLimits() {
    if (viewMode === 'drone') {
      return { min: -Math.PI / 2.15, max: 0.15 };
    }
    return { min: -Math.PI / 3, max: Math.PI / 3 };
  }

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return null;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  // Pastikan urutan Euler kamera selalu YXZ (yaw dulu, lalu pitch) agar drag atas-bawah 100% konsisten di semua arah hadap
  if (camera?.rotation) {
    camera.rotation.order = 'YXZ';
  }

  function applyCameraRotation() {
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
  }

  function resetFootstepAccumulator() {
    stepDistanceAccum = 0;
  }

  function recordWalkDisplacement(movedMeters, source = 'keyboard') {
    if (!onFootstep || viewMode !== 'walk') {
      stepDistanceAccum = 0;
      return;
    }
    if (movedMeters <= 0.0025) return;

    stepDistanceAccum += movedMeters;
    const nowMs = performance.now();
    if (
      stepDistanceAccum >= STEP_STRIDE_METERS &&
      nowMs - lastFootstepMs >= MIN_STEP_INTERVAL_MS
    ) {
      stepDistanceAccum = Math.min(
        stepDistanceAccum - STEP_STRIDE_METERS,
        STEP_STRIDE_METERS * 0.35
      );
      lastFootstepMs = nowMs;
      onFootstep({
        isIndoor: isCameraIndoors(),
        themeProfile: activeThemeProfile,
        source,
      });
    }
  }

  function clearMoveTarget() {
    moveTarget = null;
    resetFootstepAccumulator();
    if (tapMarker) {
      tapMarker.visible = false;
    }
  }

  function getActiveFloor3Profile() {
    if (navigationMode !== 'house') return null;
    if (activeThemeProfile === 'standar') {
      return getHouseRooftopProfile(activeHouseModel);
    }
    if (
      activeThemeProfile === 'bawah-air' ||
      activeThemeProfile === 'luar-angkasa' ||
      activeThemeProfile === 'balon-angkasa'
    ) {
      return getThemeFloor3Profile(activeThemeProfile);
    }
    return null;
  }

  function supportsFloor3() {
    if (navigationMode !== 'house') return false;
    return (
      activeThemeProfile === 'perahu-laut' ||
      activeThemeProfile === 'standar' ||
      activeThemeProfile === 'bawah-air' ||
      activeThemeProfile === 'luar-angkasa' ||
      activeThemeProfile === 'balon-angkasa'
    );
  }

  function getActiveWalkCircleParams() {
    if (customZoneConfig) {
      return {
        walkRadius: customZoneConfig.walkRadius || 0,
        walkCenter: customZoneConfig.walkCenter || null,
        circleColliders: customZoneConfig.circleColliders || null,
        boxColliders: customZoneConfig.colliders || null,
      };
    }
    if (floorLevel === 3 && activeThemeProfile !== 'perahu-laut') {
      const floor3Profile = getActiveFloor3Profile();
      if (floor3Profile) {
        return {
          walkRadius: floor3Profile.walkRadius || 0,
          walkCenter: floor3Profile.walkCenter || null,
          circleColliders: floor3Profile.circleColliders || null,
          boxColliders: floor3Profile.colliders || null,
        };
      }
    }
    return {
      walkRadius: 0,
      walkCenter: null,
      circleColliders: null,
      boxColliders: null,
    };
  }

  function getCurrentFloorBaseY() {
    if (customZoneConfig) return 0;
    if (navigationMode !== 'house') return 0;
    if (floorLevel === 3) {
      if (activeThemeProfile === 'perahu-laut') {
        return WORLD_CONFIG.upperDeckSurfaceY;
      }
      const floor3Profile = getActiveFloor3Profile();
      if (floor3Profile) return floor3Profile.surfaceY;
    }
    return floorLevel === 2 ? WORLD_CONFIG.floor2SurfaceY : 0;
  }

  function getCurrentEyeHeight() {
    if (customZoneConfig) {
      return customZoneConfig.eyeHeight ?? WORLD_CONFIG.eyeHeight;
    }
    if (navigationMode === 'house' && floorLevel === 3) {
      if (activeThemeProfile === 'perahu-laut') {
        return WORLD_CONFIG.upperDeckEyeHeight;
      }
      const floor3Profile = getActiveFloor3Profile();
      if (floor3Profile) return floor3Profile.eyeHeight;
    }
    return navigationMode === 'house' && floorLevel === 2
      ? WORLD_CONFIG.floor2EyeHeight
      : WORLD_CONFIG.eyeHeight;
  }

  function getActiveWalkBounds() {
    if (customZoneConfig?.walkBounds) return customZoneConfig.walkBounds;
    if (navigationMode === 'basement' || activeThemeProfile === 'gua-basement') {
      return THEME_NAVIGATION_PROFILES['gua-basement'].walkBounds;
    }
    if (floorLevel === 3) {
      if (activeThemeProfile === 'perahu-laut') {
        return WORLD_CONFIG.shipUpperDeckBounds;
      }
      const floor3Profile = getActiveFloor3Profile();
      if (floor3Profile?.walkBounds) return floor3Profile.walkBounds;
    }
    if (floorLevel === 2) {
      return activeThemeProfile === 'perahu-laut'
        ? WORLD_CONFIG.shipFloor2Bounds
        : WORLD_CONFIG.floor2Bounds;
    }
    const profile =
      THEME_NAVIGATION_PROFILES[activeThemeProfile] || THEME_NAVIGATION_PROFILES.standar;
    return profile.walkBounds;
  }

  function getActiveDroneBounds() {
    return customZoneConfig?.droneBounds || WORLD_CONFIG.droneBounds;
  }

  function getDronePose() {
    if (customZoneConfig?.dronePosition) {
      return {
        position: customZoneConfig.dronePosition.clone(),
        yaw: customZoneConfig.droneYaw ?? WORLD_CONFIG.droneYaw,
        pitch: customZoneConfig.dronePitch ?? WORLD_CONFIG.dronePitch,
      };
    }
    return {
      position: WORLD_CONFIG.dronePosition.clone(),
      yaw: WORLD_CONFIG.droneYaw,
      pitch: WORLD_CONFIG.dronePitch,
    };
  }

  function getStartPose() {
    if (customZoneConfig?.startPosition) {
      return {
        position: customZoneConfig.startPosition.clone(),
        yaw: customZoneConfig.startYaw ?? WORLD_CONFIG.startYaw,
        pitch: customZoneConfig.startPitch ?? WORLD_CONFIG.startPitch,
      };
    }
    return {
      position: WORLD_CONFIG.startPosition.clone(),
      yaw: WORLD_CONFIG.startYaw,
      pitch: WORLD_CONFIG.startPitch,
    };
  }

  function isWalkPointBlocked(x, z) {
    if (customZoneConfig) {
      if (isBlockedByBoxes(x, z, customZoneConfig.colliders)) return true;
      if (Array.isArray(customZoneConfig.circleColliders)) {
        for (let i = 0; i < customZoneConfig.circleColliders.length; i += 1) {
          const c = customZoneConfig.circleColliders[i];
          if (Math.hypot(x - c.x, z - c.z) < (c.radius || 0.5) * 0.96) {
            return true;
          }
        }
      }
      return false;
    }
    if (floorLevel === 3) {
      if (activeThemeProfile === 'perahu-laut') {
        return isBlockedByBoxes(x, z, SHIP_UPPER_DECK_COLLIDERS);
      }
      const floor3Profile = getActiveFloor3Profile();
      if (floor3Profile) {
        if (isBlockedByBoxes(x, z, floor3Profile.colliders)) return true;
        if (Array.isArray(floor3Profile.circleColliders)) {
          for (let i = 0; i < floor3Profile.circleColliders.length; i += 1) {
            const c = floor3Profile.circleColliders[i];
            if (Math.hypot(x - c.x, z - c.z) < (c.radius || 0.5) * 0.96) {
              return true;
            }
          }
        }
        return false;
      }
    }
    if (floorLevel === 2) {
      if (activeThemeProfile === 'perahu-laut') {
        return isBlockedByBoxes(x, z, SHIP_FLOOR2_COLLIDERS);
      }
      if (activeThemeProfile === 'balon-angkasa') {
        return isBlockedByBoxes(x, z, BALLOON_FLOOR2_COLLIDERS);
      }
      if (
        activeThemeProfile === 'standar' ||
        activeThemeProfile === 'bawah-air' ||
        activeThemeProfile === 'luar-angkasa'
      ) {
        return isBlockedByBoxes(x, z, STANDARD_FLOOR2_COLLIDERS);
      }
      return false;
    }
    const profileId =
      navigationMode === 'basement' ? 'gua-basement' : activeThemeProfile;
    return isBlocked(x, z, garageColliderActive, profileId);
  }

  function trySetWalkPosition(nextX, nextZ) {
    const { walkRadius, walkCenter, circleColliders: circleCols, boxColliders } =
      getActiveWalkCircleParams();

    let clamped = clampToBounds(nextX, nextZ, getActiveWalkBounds(), walkRadius, walkCenter);
    if (circleCols && circleCols.length > 0) {
      clamped = resolveCircleColliders(clamped.x, clamped.z, circleCols);
      clamped = clampToBounds(clamped.x, clamped.z, getActiveWalkBounds(), walkRadius, walkCenter);
    }

    const prevX = camera.position.x;
    const prevZ = camera.position.z;

    // Resolusi kolisi per sumbu agar kamera bisa meluncur mulus di tepi dinding
    if (!isWalkPointBlocked(clamped.x, prevZ)) {
      camera.position.x = clamped.x;
    }
    if (!isWalkPointBlocked(camera.position.x, clamped.z)) {
      camera.position.z = clamped.z;
    }
    if (circleCols && circleCols.length > 0) {
      const nudged = resolveCircleColliders(camera.position.x, camera.position.z, circleCols);
      const reClamped = clampToBounds(
        nudged.x,
        nudged.z,
        getActiveWalkBounds(),
        walkRadius,
        walkCenter
      );
      if (!isBlockedByBoxes(reClamped.x, reClamped.z, boxColliders)) {
        camera.position.x = reClamped.x;
        camera.position.z = reClamped.z;
      }
    }
    camera.position.y = getCurrentEyeHeight();
    onUpdatePlayerPosition(camera.position.x, camera.position.z, false, getCurrentFloorBaseY());

    return Math.hypot(camera.position.x - prevX, camera.position.z - prevZ);
  }

  function setDronePosition(nextX, nextZ) {
    const dronePose = getDronePose();
    const clamped = clampToBounds(nextX, nextZ, getActiveDroneBounds());
    camera.position.x = clamped.x;
    camera.position.z = clamped.z;
    camera.position.y = dronePose.position.y;
  }

  function onKeyDown(e) {
    if (isBlockedByUI()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      keys.add(code);
      clearMoveTarget();
      transitionTarget = null;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onWindowBlur() {
    keys.clear();
    activePointers.clear();
    primaryPointerId = null;
    prevPinchDist = null;
  }

  function onPointerDown(e) {
    if (isBlockedByUI()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1) {
      primaryPointerId = e.pointerId;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      prevPinchDist = null;
    } else if (activePointers.size === 2) {
      prevPinchDist = getPinchDistance();
    }
  }

  function onPointerMove(e) {
    if (!activePointers.has(e.pointerId)) return;

    if (isBlockedByUI()) {
      activePointers.clear();
      primaryPointerId = null;
      prevPinchDist = null;
      return;
    }

    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Mode 2 jari: Pinch-to-Zoom FOV halus di HP/Tablet
    if (activePointers.size === 2) {
      const dist = getPinchDistance();
      if (dist !== null && prevPinchDist !== null) {
        const deltaDist = dist - prevPinchDist;
        targetFov = clampFov(targetFov - deltaDist * 0.14);
      }
      prevPinchDist = dist;
      return;
    }

    // Mode 1 jari / mouse drag: Natural Game Look
    if (primaryPointerId !== e.pointerId) return;

    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (Math.hypot(dx, dy) > 1 && transitionTarget) {
      if (transitionTarget.isFloorTransition) {
        // Saat transisi naik/turun lantai, biarkan kamera menyelesaikan luncuran vertikal ke lantai tujuan
        // sambil mengizinkan user menoleh bebas (mencegah kamera berhenti terjebak di dalam pelat lantai/plafon)
        transitionTarget.freeLook = true;
      } else {
        transitionTarget = null;
        if (viewMode === 'walk') {
          trySetWalkPosition(camera.position.x, camera.position.z);
        }
      }
    }

    const sensitivity = e.pointerType === 'touch' ? lookSensitivityTouch : lookSensitivityMouse;
    const { min, max } = getPitchLimits();

    yaw -= dx * sensitivity;
    pitch = THREE.MathUtils.clamp(pitch - dy * sensitivity, min, max);
    applyCameraRotation();
  }

  function onPointerEnd(e) {
    activePointers.delete(e.pointerId);

    if (activePointers.size === 1) {
      const [remainingId, pos] = activePointers.entries().next().value;
      primaryPointerId = remainingId;
      lastPointerX = pos.x;
      lastPointerY = pos.y;
      prevPinchDist = null;
      return;
    }

    if (activePointers.size === 0) {
      primaryPointerId = null;
      prevPinchDist = null;
    }
  }

  function onWheel(e) {
    if (isBlockedByUI()) return;
    e.preventDefault();
    targetFov = clampFov(targetFov + e.deltaY * 0.03);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);

  applyCameraRotation();
  onUpdatePlayerPosition(camera.position.x, camera.position.z, false);

  function zoomIn() {
    targetFov = clampFov(targetFov - FOV_STEP);
    return getFovState();
  }

  function zoomOut() {
    targetFov = clampFov(targetFov + FOV_STEP);
    return getFovState();
  }

  function getFovState() {
    const maxFov = getMaxFov();
    return {
      fov: Math.round(camera.fov),
      targetFov: Math.round(targetFov),
      minFov: MIN_FOV,
      maxFov,
      defaultFov: DEFAULT_FOV,
      isWideAngle: targetFov >= 74,
      isMaxWide: targetFov >= maxFov - 0.5,
      isIndoor: isCameraIndoors(),
    };
  }

  /**
   * Menggerakkan kamera secara halus menuju titik lantai yang diklik/tap
   * sambil memunculkan jejak langkah panah bercahaya memudar.
   * @param {THREE.Vector3} point
   */
  function moveTo(point) {
    transitionTarget = null;

    if (viewMode === 'drone') {
      const dronePose = getDronePose();
      const clamped = clampToBounds(point.x, point.z + 8, getActiveDroneBounds());
      moveTarget = new THREE.Vector3(clamped.x, dronePose.position.y, clamped.z);
      if (tapMarker) {
        tapMarker.position.set(point.x, 0.08, point.z);
        tapMarker.visible = true;
      }
      return;
    }

    const { walkRadius, walkCenter } = getActiveWalkCircleParams();
    const clamped = clampToBounds(
      point.x,
      point.z,
      getActiveWalkBounds(),
      walkRadius,
      walkCenter
    );
    if (isWalkPointBlocked(clamped.x, clamped.z)) return;

    const floorY = getCurrentFloorBaseY();
    const travelDist = Math.hypot(clamped.x - camera.position.x, clamped.z - camera.position.z);
    moveTarget = new THREE.Vector3(clamped.x, getCurrentEyeHeight(), clamped.z);
    // Pre-charge ringan agar langkah pertama Tap-to-Go segera terasa alami saat mulai meluncur
    if (travelDist >= 0.45) {
      stepDistanceAccum = Math.max(stepDistanceAccum, STEP_STRIDE_METERS * 0.68);
    } else {
      resetFootstepAccumulator();
    }
    if (tapMarker) {
      tapMarker.position.set(clamped.x, floorY + 0.08, clamped.z);
      tapMarker.visible = true;
    }
    onSpawnStepTrail(camera.position, moveTarget, floorY);
  }

  /**
   * Meluncur halus (smooth lerp) antar Lantai 1, Lantai 2 (Loteng / Bridge),
   * & Upper Deck 360° (khusus `perahu-laut`).
   * @param {1 | 2 | 3} nextFloor
   */
  function goToFloor(nextFloor) {
    const prevFloor = floorLevel;
    const allowFloor3 = supportsFloor3();
    const isShip = navigationMode === 'house' && activeThemeProfile === 'perahu-laut';
    const targetFloor =
      nextFloor === 3 && allowFloor3
        ? 3
        : nextFloor === 2 && navigationMode === 'house'
          ? 2
          : 1;
    clearMoveTarget();
    onClearStepTrail();
    keys.clear();

    if (viewMode !== 'walk') {
      viewMode = 'walk';
      onModeChange('walk');
    }

    floorLevel = targetFloor;
    let targetPos = WORLD_CONFIG.floor1ReturnPosition.clone();
    let targetYaw = 0;
    let targetPitch = -0.05;

    if (targetFloor === 3) {
      if (isShip) {
        targetPos = WORLD_CONFIG.upperDeckPosition.clone();
        targetYaw = 0; // Menghadap Utara (-Z) ke laut terbuka & Megastruktur Utara
        targetPitch = -0.02;
      } else {
        const floor3Profile = getActiveFloor3Profile();
        targetPos = floor3Profile
          ? floor3Profile.spawnPosition.clone()
          : WORLD_CONFIG.upperDeckPosition.clone();
        targetYaw = floor3Profile?.spawnYaw ?? 0;
        targetPitch = -0.02;
      }
    } else if (targetFloor === 2) {
      if (prevFloor === 3 && isShip) {
        targetPos = WORLD_CONFIG.shipFloor2ReturnPosition.clone();
        targetYaw = 0.22;
      } else if (
        prevFloor === 3 &&
        (activeThemeProfile === 'standar' ||
          activeThemeProfile === 'bawah-air' ||
          activeThemeProfile === 'luar-angkasa' ||
          activeThemeProfile === 'balon-angkasa')
      ) {
        targetPos = WORLD_CONFIG.floor2RooftopReturnPosition.clone();
        targetYaw = 0.35; // Menghadap tengah galeri/kabin Lantai 2 & Portal Jelajah Utara
      } else {
        targetPos = WORLD_CONFIG.floor2Position.clone();
        targetYaw = isShip ? Math.PI : 0; // Di kapal menghadap haluan/Lorong Bridge (+Z); lainnya menghadap Portal Jelajah (-Z)
      }
    }

    savedWalkPose.position.copy(targetPos);
    savedWalkPose.yaw = targetYaw;
    savedWalkPose.pitch = targetPitch;

    transitionTarget = {
      position: targetPos,
      yaw: targetYaw,
      pitch: targetPitch,
      isFloorTransition: true,
      freeLook: false,
    };

    onUpdatePlayerPosition(targetPos.x, targetPos.z, false, getCurrentFloorBaseY());
    onFloorChange(floorLevel);
  }

  function setZoneConfig(nextConfig) {
    customZoneConfig = nextConfig ? { ...nextConfig } : null;
  }

  function setDynamicWalkRadius(nextRadius) {
    if (!customZoneConfig) return;
    const clampedRadius = Math.max(0, Number(nextRadius) || 0);
    if (Math.abs((customZoneConfig.walkRadius || 0) - clampedRadius) < 0.001) return;
    customZoneConfig.walkRadius = clampedRadius;
    if (clampedRadius > 0 && moveTarget && viewMode === 'walk') {
      const ox = customZoneConfig.walkCenter?.x || 0;
      const oz = customZoneConfig.walkCenter?.z || 0;
      const dx = moveTarget.x - ox;
      const dz = moveTarget.z - oz;
      const dist = Math.hypot(dx, dz);
      if (dist > clampedRadius && dist > 0.0001) {
        const s = clampedRadius / dist;
        moveTarget.x = ox + dx * s;
        moveTarget.z = oz + dz * s;
        if (tapMarker && tapMarker.visible) {
          tapMarker.position.x = moveTarget.x;
          tapMarker.position.z = moveTarget.z;
        }
      }
    }
  }

  function setNavigationMode(nextNavMode) {
    const normalized = nextNavMode === 'basement' ? 'basement' : 'house';
    if (normalized === navigationMode) return;
    navigationMode = normalized;
    if (navigationMode === 'basement') {
      activeThemeProfile = 'gua-basement';
      if (floorLevel !== 1) {
        floorLevel = 1;
        onFloorChange(1);
      }
    } else if (activeThemeProfile === 'gua-basement') {
      activeThemeProfile = 'standar';
    }
  }

  function setThemeProfile(themeId = 'standar', houseModel = '') {
    const clean = String(themeId || 'standar').trim().toLowerCase();
    const resolved = THEME_NAVIGATION_PROFILES[clean] ? clean : 'standar';
    const prevTheme = activeThemeProfile;
    const prevModel = activeHouseModel;
    if (houseModel) {
      activeHouseModel = String(houseModel).trim().toLowerCase() || 'tropis-modern';
    }
    activeThemeProfile = resolved;
    navigationMode = resolved === 'gua-basement' ? 'basement' : 'house';

    const resolvedSupportsFloor3 =
      resolved === 'perahu-laut' ||
      resolved === 'standar' ||
      resolved === 'bawah-air' ||
      resolved === 'luar-angkasa' ||
      resolved === 'balon-angkasa';

    if ((navigationMode === 'basement' && floorLevel !== 1) || (floorLevel === 3 && !resolvedSupportsFloor3)) {
      floorLevel = 1;
      onFloorChange(1);
    }

    // Jika sedang di Lantai 3 dan pengguna mengganti tema/sub-model, pindahkan mulus ke titik aman Lantai 3 tujuan
    if (
      viewMode === 'walk' &&
      !customZoneConfig &&
      floorLevel === 3 &&
      (prevTheme !== resolved || prevModel !== activeHouseModel)
    ) {
      const nextFloor3 = getActiveFloor3Profile();
      if (nextFloor3) {
        camera.position.copy(nextFloor3.spawnPosition);
        savedWalkPose.position.copy(nextFloor3.spawnPosition);
        onUpdatePlayerPosition(camera.position.x, camera.position.z, false, getCurrentFloorBaseY());
        return;
      }
    }

    // Pastikan posisi kamera Mode Jalan segera aman di dalam batas dek & bebas kolisi saat berganti tema
    if (viewMode === 'walk' && !customZoneConfig) {
      const { walkRadius, walkCenter, circleColliders } = getActiveWalkCircleParams();
      let safeClamped = clampToBounds(
        camera.position.x,
        camera.position.z,
        getActiveWalkBounds(),
        walkRadius,
        walkCenter
      );
      if (circleColliders && circleColliders.length > 0) {
        safeClamped = resolveCircleColliders(safeClamped.x, safeClamped.z, circleColliders);
        safeClamped = clampToBounds(
          safeClamped.x,
          safeClamped.z,
          getActiveWalkBounds(),
          walkRadius,
          walkCenter
        );
      }
      if (isWalkPointBlocked(safeClamped.x, safeClamped.z)) {
        const startPose = getStartPose();
        camera.position.set(startPose.position.x, getCurrentEyeHeight(), startPose.position.z);
        savedWalkPose.position.copy(camera.position);
      } else {
        camera.position.set(safeClamped.x, getCurrentEyeHeight(), safeClamped.z);
      }
      onUpdatePlayerPosition(camera.position.x, camera.position.z, false, getCurrentFloorBaseY());
    }
  }

  function getFloorLevel() {
    return floorLevel;
  }

  /**
   * Beralih antara Mode Jalan ('walk') dan Mode Pandangan Atas ('drone') secara halus.
   * @param {'walk' | 'drone'} nextMode
   */
  function setViewMode(nextMode) {
    if (nextMode === viewMode) return;

    clearMoveTarget();
    onClearStepTrail();
    keys.clear();

    if (nextMode === 'drone') {
      savedWalkPose.position.set(camera.position.x, getCurrentEyeHeight(), camera.position.z);
      savedWalkPose.yaw = yaw;
      savedWalkPose.pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 3, Math.PI / 3);

      viewMode = 'drone';
      targetFov = Math.min(targetFov, MAX_DRONE_FOV);
      onUpdatePlayerPosition(
        savedWalkPose.position.x,
        savedWalkPose.position.z,
        true,
        getCurrentFloorBaseY()
      );
      const dronePose = getDronePose();
      transitionTarget = {
        position: dronePose.position,
        yaw: dronePose.yaw,
        pitch: dronePose.pitch,
      };
    } else {
      viewMode = 'walk';
      onUpdatePlayerPosition(
        savedWalkPose.position.x,
        savedWalkPose.position.z,
        false,
        getCurrentFloorBaseY()
      );
      transitionTarget = {
        position: savedWalkPose.position.clone(),
        yaw: savedWalkPose.yaw,
        pitch: savedWalkPose.pitch,
      };
    }

    onModeChange(viewMode);
  }

  function toggleViewMode() {
    setViewMode(viewMode === 'walk' ? 'drone' : 'walk');
    return viewMode;
  }

  function getViewMode() {
    return viewMode;
  }

  function setPose({ position, yaw: nextYaw = 0, pitch: nextPitch = -0.02 } = {}) {
    clearMoveTarget();
    onClearStepTrail();
    transitionTarget = null;
    keys.clear();

    if (floorLevel !== 1) {
      floorLevel = 1;
      onFloorChange(1);
    }

    if (viewMode !== 'walk') {
      viewMode = 'walk';
      onModeChange('walk');
    }

    const startPose = getStartPose();
    const targetPos = position ? position.clone() : startPose.position.clone();
    const clamped = clampToBounds(
      targetPos.x,
      targetPos.z,
      getActiveWalkBounds(),
      customZoneConfig?.walkRadius || 0,
      customZoneConfig?.walkCenter || null
    );
    targetPos.set(clamped.x, getCurrentEyeHeight(), clamped.z);

    savedWalkPose.position.copy(targetPos);
    savedWalkPose.yaw = nextYaw;
    savedWalkPose.pitch = nextPitch;

    camera.position.copy(targetPos);
    yaw = nextYaw;
    pitch = nextPitch;
    applyCameraRotation();
    onUpdatePlayerPosition(camera.position.x, camera.position.z, false, getCurrentFloorBaseY());
  }

  /**
   * Mengembalikan kamera & FOV ke posisi awal di depan gerbang menghadap rumah (Mode Jalan).
   */
  function resetPosition() {
    clearMoveTarget();
    onClearStepTrail();
    transitionTarget = null;
    keys.clear();
    targetFov = DEFAULT_FOV;

    const startPose = getStartPose();
    savedWalkPose.position.copy(startPose.position);
    savedWalkPose.yaw = startPose.yaw;
    savedWalkPose.pitch = startPose.pitch;

    if (floorLevel !== 1) {
      floorLevel = 1;
      onFloorChange(1);
    }

    if (viewMode !== 'walk') {
      viewMode = 'walk';
      onModeChange('walk');
    }

    camera.position.copy(startPose.position);
    yaw = startPose.yaw;
    pitch = startPose.pitch;
    applyCameraRotation();
    onUpdatePlayerPosition(camera.position.x, camera.position.z, false, 0);
  }

  /**
   * Memperbarui posisi, FOV zoom, & transisi kamera setiap frame.
   * @param {number} delta Detik sejak frame terakhir
   */
  function update(delta) {
    if (isBlockedByUI()) {
      keys.clear();
      resetFootstepAccumulator();
      return;
    }

    const dt = Math.min(delta, 0.1);

    // 0. Interpolasi Zoom FOV halus (45° - 84° Wide FOV Mode Jalan)
    const activeMaxFov = getMaxFov();
    if (targetFov > activeMaxFov) {
      targetFov = activeMaxFov;
    }
    if (Math.abs(targetFov - camera.fov) > 0.04) {
      const fovAlpha = 1 - Math.exp(-fovLerpStrength * dt);
      camera.fov += (targetFov - camera.fov) * fovAlpha;
      camera.updateProjectionMatrix();
    } else if (camera.fov !== targetFov) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // 1. Transisi halus Mode Jalan <-> Mode Atas (Drone) atau Naik/Turun Lantai
    if (transitionTarget) {
      const alpha = 1 - Math.exp(-transitionStrength * dt);
      camera.position.lerp(transitionTarget.position, alpha);

      let rotDist = 0;
      if (!transitionTarget.freeLook) {
        const yawDiff = normalizeAngleDiff(transitionTarget.yaw, yaw);
        yaw += yawDiff * alpha;
        pitch += (transitionTarget.pitch - pitch) * alpha;
        applyCameraRotation();
        rotDist = Math.abs(yawDiff) + Math.abs(transitionTarget.pitch - pitch);
      }

      const posDist = camera.position.distanceTo(transitionTarget.position);
      if (posDist < 0.05 && (transitionTarget.freeLook || rotDist < 0.015)) {
        camera.position.copy(transitionTarget.position);
        if (!transitionTarget.freeLook) {
          yaw = transitionTarget.yaw;
          pitch = transitionTarget.pitch;
          applyCameraRotation();
        }
        transitionTarget = null;
      }
      return;
    }

    // Jaga agar kamera Mode Jalan (khususnya Lantai 2 & Teras Atap Lt. 3) tidak pernah berada pada ketinggian/batas ilegal
    if (viewMode === 'walk') {
      const expectedY = getCurrentEyeHeight();
      if (Math.abs(camera.position.y - expectedY) > 0.001) {
        camera.position.y = expectedY;
      }
      const walkBounds = getActiveWalkBounds();
      const { walkRadius, walkCenter, circleColliders } = getActiveWalkCircleParams();
      let clampedPos = clampToBounds(
        camera.position.x,
        camera.position.z,
        walkBounds,
        walkRadius,
        walkCenter
      );
      if (circleColliders && circleColliders.length > 0) {
        clampedPos = resolveCircleColliders(clampedPos.x, clampedPos.z, circleColliders);
        clampedPos = clampToBounds(clampedPos.x, clampedPos.z, walkBounds, walkRadius, walkCenter);
      }
      if (
        Math.abs(clampedPos.x - camera.position.x) > 0.0005 ||
        Math.abs(clampedPos.z - camera.position.z) > 0.0005
      ) {
        camera.position.x = clampedPos.x;
        camera.position.z = clampedPos.z;
        onUpdatePlayerPosition(camera.position.x, camera.position.z, false, getCurrentFloorBaseY());
      }
    }

    // 2. Navigasi Keyboard (WASD / Panah)
    let moveForward = 0;
    let moveRight = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;

    if (moveForward !== 0 || moveRight !== 0) {
      forwardVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rightVec.set(Math.cos(yaw), 0, -Math.sin(yaw));

      const stepX = forwardVec.x * moveForward + rightVec.x * moveRight;
      const stepZ = forwardVec.z * moveForward + rightVec.z * moveRight;
      const len = Math.hypot(stepX, stepZ) || 1;
      const speed = viewMode === 'drone' ? droneSpeed : walkSpeed;

      const nextX = camera.position.x + (stepX / len) * speed * dt;
      const nextZ = camera.position.z + (stepZ / len) * speed * dt;

      if (viewMode === 'drone') {
        setDronePosition(nextX, nextZ);
        resetFootstepAccumulator();
      } else {
        const moved = trySetWalkPosition(nextX, nextZ);
        recordWalkDisplacement(moved, 'keyboard');
      }
      return;
    }

    // 3. Navigasi Tap-to-Go (Smooth Lerp menuju target kursor/lantai)
    if (moveTarget) {
      const dx = moveTarget.x - camera.position.x;
      const dz = moveTarget.z - camera.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        if (viewMode === 'drone') {
          setDronePosition(moveTarget.x, moveTarget.z);
        } else {
          trySetWalkPosition(moveTarget.x, moveTarget.z);
        }
        clearMoveTarget();
      } else {
        const alpha = 1 - Math.exp(-lerpStrength * dt);
        const nextX = camera.position.x + dx * alpha;
        const nextZ = camera.position.z + dz * alpha;

        if (viewMode === 'drone') {
          setDronePosition(nextX, nextZ);
          resetFootstepAccumulator();
        } else {
          const moved = trySetWalkPosition(nextX, nextZ);
          if (moved < 0.002) {
            clearMoveTarget();
          } else {
            recordWalkDisplacement(moved, 'tap');
          }
        }
      }
    } else if (stepDistanceAccum > 0) {
      // Hentikan & bersihkan akumulator seketika saat pengguna diam
      resetFootstepAccumulator();
    }
  }

  function isWalking() {
    return Boolean(viewMode === 'walk' && (keys.size > 0 || moveTarget));
  }

  function isMoving() {
    return Boolean(
      transitionTarget ||
        moveTarget ||
        keys.size > 0 ||
        activePointers.size > 0 ||
        Math.abs(targetFov - camera.fov) > 0.08
    );
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onWindowBlur);
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('wheel', onWheel);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
  }

  function setGarageColliderActive(active) {
    garageColliderActive = Boolean(active);
  }

  return {
    moveTo,
    goToFloor,
    getFloorLevel,
    isCameraIndoors,
    setNavigationMode,
    setThemeProfile,
    setGarageColliderActive,
    setZoneConfig,
    setDynamicWalkRadius,
    setPose,
    zoomIn,
    zoomOut,
    getFovState,
    setViewMode,
    toggleViewMode,
    getViewMode,
    resetPosition,
    isWalking,
    isMoving,
    update,
    dispose,
  };
}
