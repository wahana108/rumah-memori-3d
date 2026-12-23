/**
 * Sistem Musim & Cuaca Prosedural Ringan — Fase v2.8.0.
 *
 * Prinsip Desain & Isolasi Mutlak:
 * - 100% prosedural (Three.js `THREE.Points` + CanvasTexture; 0 file eksternal, 0 THREE.Line).
 * - Maksimal 1 draw call `THREE.Points` per scene luar aktif (~240–300 partikel) dengan
 *   bounding box melingkar mengikuti posisi kamera dan 0 alokasi GC per frame.
 * - 5 Mode Cuaca / Musim (`localStorage`, 0 Read/Write Firestore):
 *     • `auto`  — Otomatis per tema/lokasi (`kabin-pegunungan` → Salju, `oasis-gurun` → Terik,
 *                 lokasi luar daratan/laut/udara lainnya → Cerah alami).
 *     • `cerah` — Langit bersih tanpa partikel cuaca.
 *     • `hujan` — 300 rintik hujan miring halus + nuansa mendung tipis + kilat cahaya langit
 *                 lembut sesekali (interval acak 7–14 detik, aman mata) + audio hujan lembut.
 *     • `salju` — 260 keping salju putih melayang pelan berayun lembut.
 *     • `terik` — 240 partikel debu emas / udara hangat kemarau melayang perlahan.
 * - Patuh penuh Smart Eco Mode: seluruh pembaruan partikel & timer kilat berhenti total
 *   saat `isIdle === true` (> 6 detik diam), tab tersembunyi, atau modal terbuka.
 * - ISOLASI MUTLAK GAMEPLAY:
 *     • Otomatis nonaktif total (`visible = false`, 0 update, 0 kilat, 0 veil, 0 audio hujan)
 *       saat `escape_world` aktif (baik jeda 4 detik maupun fase clue Nyawa 1/2/3).
 *     • Otomatis nonaktif total di ruang interior (`interiors.js`), `gua-basement`, `bawah-air`,
 *       `spot-kapal-selam`, luar angkasa (`cosmos-scenes.js` & `luar-angkasa`), Dimensi Maluku
 *       (`dimension-scenes.js`), Peta Pulau 3D (`island`), Monumen Papua, & seluruh arena `void-*`.
 */

import * as THREE from 'three';

export const WEATHER_MODE_STORAGE_KEY = 'rumah_memori_weather_mode_v1';
export const DEFAULT_WEATHER_MODE = 'auto';

export const WEATHER_MODES = Object.freeze(['auto', 'cerah', 'hujan', 'salju', 'terik']);
export const WEATHER_EFFECT_TYPES = Object.freeze(['cerah', 'hujan', 'salju', 'terik']);

const WEATHER_MODE_SET = new Set(WEATHER_MODES);

const ELIGIBLE_BUILDING_THEMES = new Set(['standar', 'balon-angkasa', 'perahu-laut']);
const ELIGIBLE_SPOTS = new Set(['spot-dermaga', 'spot-airship']);

export const WEATHER_MODE_OPTIONS = Object.freeze([
  Object.freeze({ id: 'auto', emoji: '🌤️', label: 'Otomatis', shortLabel: 'Auto' }),
  Object.freeze({ id: 'cerah', emoji: '☀️', label: 'Cerah', shortLabel: 'Cerah' }),
  Object.freeze({ id: 'hujan', emoji: '🌧️', label: 'Hujan', shortLabel: 'Hujan' }),
  Object.freeze({ id: 'salju', emoji: '❄️', label: 'Salju', shortLabel: 'Salju' }),
  Object.freeze({ id: 'terik', emoji: '🏜️', label: 'Terik', shortLabel: 'Terik' }),
]);

const WEATHER_META_BY_ID = Object.freeze(
  Object.fromEntries(WEATHER_MODE_OPTIONS.map((opt) => [opt.id, opt]))
);

const MAX_PARTICLES = 300;
const PARTICLE_COUNTS = Object.freeze({
  cerah: 0,
  hujan: 300,
  salju: 260,
  terik: 240,
});

const BOX_HALF_X = 23;
const BOX_HALF_Z = 23;
const BOX_HEIGHT = 24;

export function normalizeWeatherMode(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return WEATHER_MODE_SET.has(clean) ? clean : DEFAULT_WEATHER_MODE;
}

export function loadSavedWeatherMode() {
  try {
    return normalizeWeatherMode(window.localStorage?.getItem(WEATHER_MODE_STORAGE_KEY));
  } catch {
    return DEFAULT_WEATHER_MODE;
  }
}

export function saveWeatherMode(mode) {
  const clean = normalizeWeatherMode(mode);
  try {
    window.localStorage?.setItem(WEATHER_MODE_STORAGE_KEY, clean);
  } catch {
    // Abaikan bila localStorage dibatasi browser
  }
  return clean;
}

export function getNextWeatherMode(currentMode = DEFAULT_WEATHER_MODE) {
  const clean = normalizeWeatherMode(currentMode);
  const idx = WEATHER_MODES.indexOf(clean);
  return WEATHER_MODES[(idx + 1) % WEATHER_MODES.length];
}

export function isWeatherEligibleContext({
  stage = 'building',
  themeId = 'standar',
  spotId = '',
} = {}) {
  const cleanStage = String(stage || '').trim().toLowerCase();
  const cleanTheme = String(themeId || '').trim().toLowerCase();
  const cleanSpot = String(spotId || '').trim().toLowerCase();

  if (cleanStage === 'building') {
    return ELIGIBLE_BUILDING_THEMES.has(cleanTheme);
  }
  if (cleanStage === 'facility') {
    return true;
  }
  if (cleanStage === 'spot') {
    return ELIGIBLE_SPOTS.has(cleanSpot);
  }
  return false;
}

/**
 * Menentukan cuaca efektif yang tampil pada konteks scene saat ini.
 * Wajib mengembalikan `allowed: false, effectiveType: 'cerah'` ketika `isEscapeWorld === true`
 * atau berada di scene non-atmosfer Bumi (interior, gua, bawah-air, kosmos, dimensi, void-*).
 */
export function resolveEffectiveWeather({
  mode = DEFAULT_WEATHER_MODE,
  stage = 'building',
  themeId = 'standar',
  houseModel = '',
  spotId = '',
  isEscapeWorld = false,
} = {}) {
  const cleanMode = normalizeWeatherMode(mode);
  const cleanStage = String(stage || '').trim().toLowerCase();
  const cleanTheme = String(themeId || '').trim().toLowerCase();
  const cleanModel = String(houseModel || '').trim().toLowerCase();

  if (isEscapeWorld) {
    return {
      mode: cleanMode,
      allowed: false,
      pausedByEscape: true,
      reason: 'escape_world',
      effectiveType: 'cerah',
    };
  }

  if (!isWeatherEligibleContext({ stage: cleanStage, themeId: cleanTheme, spotId })) {
    return {
      mode: cleanMode,
      allowed: false,
      pausedByEscape: false,
      reason: 'ineligible_scene',
      effectiveType: 'cerah',
    };
  }

  if (cleanMode !== 'auto') {
    return {
      mode: cleanMode,
      allowed: true,
      pausedByEscape: false,
      reason: 'manual',
      effectiveType: cleanMode,
    };
  }

  // Mode Otomatis berdasarkan iklim alami tema/model bangunan
  let autoType = 'cerah';
  if (cleanStage === 'building' && cleanTheme === 'standar') {
    if (cleanModel === 'kabin-pegunungan') {
      autoType = 'salju';
    } else if (cleanModel === 'oasis-gurun') {
      autoType = 'terik';
    }
  }

  return {
    mode: 'auto',
    allowed: true,
    pausedByEscape: false,
    reason: 'auto',
    effectiveType: autoType,
  };
}

export function getWeatherHudMeta(weatherState) {
  const mode = normalizeWeatherMode(weatherState?.mode);
  const effectiveType = weatherState?.effectiveType || 'cerah';
  const effMeta = WEATHER_META_BY_ID[effectiveType] || WEATHER_META_BY_ID.cerah;
  const modeMeta = WEATHER_META_BY_ID[mode] || WEATHER_META_BY_ID.auto;

  if (weatherState?.pausedByEscape) {
    return {
      icon: '⏸️',
      shortLabel: 'Jeda',
      toastLabel: '⏸️ Cuaca dijeda otomatis oleh atmosfer pelarian game',
      tooltip: 'Cuaca dijeda otomatis saat pelarian game (escape_world) aktif',
      ariaLabel: 'Cuaca dijeda otomatis oleh game',
      accentClass: 'border-rose-300/40 text-rose-100',
    };
  }

  if (!weatherState?.allowed) {
    return {
      icon: modeMeta.emoji,
      shortLabel: mode === 'auto' ? 'Auto' : modeMeta.shortLabel,
      toastLabel: `${modeMeta.emoji} Cuaca: ${modeMeta.label} (nonaktif di lokasi tertutup/non-Bumi)`,
      tooltip: `Preferensi Cuaca: ${modeMeta.label} (otomatis nonaktif di dalam ruangan / bawah air / luar angkasa / dimensi)`,
      ariaLabel: `Preferensi cuaca ${modeMeta.label}`,
      accentClass: 'border-white/20 text-slate-300',
    };
  }

  if (mode === 'auto') {
    return {
      icon: effMeta.emoji,
      shortLabel: `Auto`,
      toastLabel: `🌤️ Cuaca Otomatis (${effMeta.emoji} ${effMeta.label})`,
      tooltip: `Cuaca Otomatis • Aktif: ${effMeta.label} (klik untuk ganti ke Cerah)`,
      ariaLabel: `Cuaca otomatis, saat ini ${effMeta.label}`,
      accentClass: 'border-sky-300/40 text-sky-100',
    };
  }

  const accentMap = {
    cerah: 'border-amber-300/45 text-amber-100',
    hujan: 'border-cyan-300/55 text-cyan-100',
    salju: 'border-sky-200/60 text-sky-50',
    terik: 'border-orange-300/55 text-orange-100',
  };

  return {
    icon: effMeta.emoji,
    shortLabel: effMeta.shortLabel,
    toastLabel: `${effMeta.emoji} Cuaca: ${effMeta.label}`,
    tooltip: `Cuaca Manual: ${effMeta.label} (klik untuk ganti mode cuaca)`,
    ariaLabel: `Mode cuaca ${effMeta.label}`,
    accentClass: accentMap[effectiveType] || 'border-sky-300/40 text-sky-100',
  };
}

/* ============================================================================
 * 3 Tekstur Partikel Prosedural Ringan (0 File Eksternal, 0 THREE.Line)
 * ============================================================================ */

function createRainParticleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);

  // Rintik hujan miring halus berbentuk tetesan tipis memanjang
  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(0.14);
  const grad = ctx.createLinearGradient(0, -28, 0, 28);
  grad.addColorStop(0.0, 'rgba(186, 230, 253, 0)');
  grad.addColorStop(0.3, 'rgba(224, 242, 254, 0.72)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(1.0, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 2.4, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSnowParticleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 26);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
  grad.addColorStop(0.45, 'rgba(241, 245, 249, 0.8)');
  grad.addColorStop(1.0, 'rgba(224, 242, 254, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeatDustParticleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  grad.addColorStop(0.0, 'rgba(254, 249, 195, 0.95)');
  grad.addColorStop(0.4, 'rgba(251, 191, 36, 0.58)');
  grad.addColorStop(1.0, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function wrapAroundCenter(val, center, halfSpan) {
  const span = halfSpan * 2;
  let offset = val - center;
  if (offset > halfSpan) {
    offset = ((offset + halfSpan) % span) - halfSpan;
  } else if (offset < -halfSpan) {
    offset = span - ((-offset - halfSpan) % span) - halfSpan;
  }
  return center + offset;
}

/**
 * Membangun 1 efek cuaca `THREE.Points` super ringan untuk 1 scene luar beratmosfer Bumi.
 * - Maksimal 1 draw call (`THREE.Points`), 0 alokasi GC per frame.
 * - Kilat langit lembut (khusus `hujan`, interval 7–14 detik, non-destruktif terhadap `escapeAtmosphere`).
 */
export function createSceneWeatherEffect(scene) {
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const speeds = new Float32Array(MAX_PARTICLES);
  const phases = new Float32Array(MAX_PARTICLES);
  const drifts = new Float32Array(MAX_PARTICLES);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    positions[i * 3] = (rand() * 2 - 1) * BOX_HALF_X;
    positions[i * 3 + 1] = rand() * BOX_HEIGHT;
    positions[i * 3 + 2] = (rand() * 2 - 1) * BOX_HALF_Z;
    speeds[i] = 0.78 + rand() * 0.44;
    phases[i] = rand() * Math.PI * 2;
    drifts[i] = (rand() - 0.5) * 1.4;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);
  geometry.setDrawRange(0, 0);

  const rainTex = createRainParticleTexture();
  const snowTex = createSnowParticleTexture();
  const dustTex = createHeatDustParticleTexture();

  const material = new THREE.PointsMaterial({
    map: rainTex,
    color: 0xe0f2fe,
    size: 0.72,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    fog: false,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'procedural-weather-points';
  points.visible = false;
  points.frustumCulled = false;
  points.renderOrder = 6;
  scene.add(points);

  // Lampu kilat langit super lembut khusus mode `hujan` (intensity = 0 saat istirahat / non-hujan / escape_world)
  const lightningLight = new THREE.AmbientLight(0xdbeafe, 0);
  lightningLight.name = 'weather-lightning-ambient';
  scene.add(lightningLight);

  let activeType = 'cerah';
  let isActive = false;
  let activeTimePhase = 'siang';
  let nextFlashInSec = 8.5;
  let flashTimerSec = -1;

  function resetLightning() {
    flashTimerSec = -1;
    lightningLight.intensity = 0;
  }

  function configureMaterialForType(type, timePhase = 'siang') {
    const isNight = timePhase === 'malam';
    const isDusk = timePhase === 'sore';

    if (type === 'hujan') {
      material.map = rainTex;
      material.color.setHex(isNight ? 0x93c5fd : isDusk ? 0xdbeafe : 0xe0f2fe);
      material.size = 0.92;
      material.opacity = isNight ? 0.54 : 0.68;
      material.blending = THREE.NormalBlending;
    } else if (type === 'salju') {
      material.map = snowTex;
      material.color.setHex(isNight ? 0xe0f2fe : isDusk ? 0xfff7ed : 0xffffff);
      material.size = 0.36;
      material.opacity = isNight ? 0.72 : 0.86;
      material.blending = THREE.NormalBlending;
    } else if (type === 'terik') {
      material.map = dustTex;
      material.color.setHex(isNight ? 0xfde68a : 0xfbbf24);
      material.size = 0.42;
      material.opacity = isNight ? 0.28 : isDusk ? 0.56 : 0.48;
      material.blending = THREE.AdditiveBlending;
    }
    material.needsUpdate = true;
  }

  function setWeather({ active = false, type = 'cerah', timePhase = 'siang' } = {}) {
    const cleanType = PARTICLE_COUNTS[type] !== undefined ? type : 'cerah';
    const nextActive = Boolean(active) && cleanType !== 'cerah';
    const typeChanged = cleanType !== activeType;

    activeType = cleanType;
    activeTimePhase = timePhase === 'malam' || timePhase === 'sore' ? timePhase : 'siang';
    isActive = nextActive;

    if (!isActive) {
      points.visible = false;
      geometry.setDrawRange(0, 0);
      resetLightning();
      return;
    }

    const count = PARTICLE_COUNTS[activeType] || 0;
    geometry.setDrawRange(0, count);
    configureMaterialForType(activeType, activeTimePhase);
    points.visible = count > 0;

    if (activeType !== 'hujan') {
      resetLightning();
    } else if (typeChanged) {
      resetLightning();
      nextFlashInSec = 7.0 + Math.random() * 7.0;
    }
  }

  /**
   * Pembaruan partikel cuaca & kilat lembut.
   * Patuh penuh Smart Eco Mode: 0 perhitungan & 0 upload buffer saat `isIdle === true` atau `!isActive`.
   */
  function update(deltaSec, elapsedTime, camera, { isIdle = false } = {}) {
    if (!isActive || !points.visible) {
      if (lightningLight.intensity !== 0) lightningLight.intensity = 0;
      return;
    }

    if (isIdle) {
      // Saat idle > 6 detik, hentikan kilat & seluruh animasi partikel secara bersih
      if (lightningLight.intensity !== 0) lightningLight.intensity = 0;
      return;
    }

    const dt = Math.max(0, Math.min(0.08, Number(deltaSec) || 0.016));
    const count = PARTICLE_COUNTS[activeType] || 0;
    if (count <= 0) return;

    const cx = camera ? camera.position.x : 0;
    const cz = camera ? camera.position.z : 0;
    const baseMinY = Math.max(-1.0, (camera ? camera.position.y : 2) - 9.0);
    const maxY = baseMinY + BOX_HEIGHT;

    if (activeType === 'hujan') {
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const spd = speeds[i];
        let x = positions[i3] - 2.3 * spd * dt;
        let y = positions[i3 + 1] - 20.5 * spd * dt;
        let z = positions[i3 + 2] + 0.95 * spd * dt;

        if (y < baseMinY) {
          y = maxY - (baseMinY - y) % BOX_HEIGHT;
        } else if (y > maxY) {
          y = baseMinY + ((y - baseMinY) % BOX_HEIGHT);
        }

        positions[i3] = wrapAroundCenter(x, cx, BOX_HALF_X);
        positions[i3 + 1] = y;
        positions[i3 + 2] = wrapAroundCenter(z, cz, BOX_HALF_Z);
      }

      // Kilat cahaya langit lembut (interval acak 7–14 detik, aman untuk mata)
      if (flashTimerSec >= 0) {
        flashTimerSec += dt;
        if (flashTimerSec < 0.08) {
          lightningLight.intensity = (flashTimerSec / 0.08) * 0.44;
        } else if (flashTimerSec < 0.16) {
          lightningLight.intensity = 0.44 * (1 - (flashTimerSec - 0.08) / 0.08) * 0.4;
        } else if (flashTimerSec < 0.24) {
          lightningLight.intensity = 0.18 + ((flashTimerSec - 0.16) / 0.08) * 0.34;
        } else if (flashTimerSec < 0.42) {
          lightningLight.intensity = 0.52 * (1 - (flashTimerSec - 0.24) / 0.18);
        } else {
          resetLightning();
          nextFlashInSec = 7.0 + Math.random() * 7.0;
        }
      } else {
        nextFlashInSec -= dt;
        if (nextFlashInSec <= 0) {
          flashTimerSec = 0;
        }
      }
    } else if (activeType === 'salju') {
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const spd = speeds[i];
        const ph = phases[i];
        let x = positions[i3] + (Math.sin(elapsedTime * 0.85 + ph) * 0.72 + drifts[i] * 0.18) * dt;
        let y = positions[i3 + 1] - 1.55 * spd * dt;
        let z = positions[i3 + 2] + Math.cos(elapsedTime * 0.72 + ph) * 0.52 * dt;

        if (y < baseMinY) {
          y = maxY - ((baseMinY - y) % BOX_HEIGHT);
        } else if (y > maxY) {
          y = baseMinY + ((y - baseMinY) % BOX_HEIGHT);
        }

        positions[i3] = wrapAroundCenter(x, cx, BOX_HALF_X);
        positions[i3 + 1] = y;
        positions[i3 + 2] = wrapAroundCenter(z, cz, BOX_HALF_Z);
      }
    } else if (activeType === 'terik') {
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const spd = speeds[i];
        const ph = phases[i];
        let x = positions[i3] + (0.65 + Math.sin(elapsedTime * 0.42 + ph) * 0.45) * spd * dt;
        let y = positions[i3 + 1] + (0.16 + Math.cos(elapsedTime * 0.55 + ph) * 0.22) * dt;
        let z = positions[i3 + 2] + drifts[i] * 0.35 * dt;

        if (y > maxY) {
          y = baseMinY + ((y - maxY) % BOX_HEIGHT);
        } else if (y < baseMinY) {
          y = maxY - ((baseMinY - y) % BOX_HEIGHT);
        }

        positions[i3] = wrapAroundCenter(x, cx, BOX_HALF_X);
        positions[i3 + 1] = y;
        positions[i3 + 2] = wrapAroundCenter(z, cz, BOX_HALF_Z);
      }
    }

    posAttr.needsUpdate = true;
  }

  function dispose() {
    resetLightning();
    scene.remove(points);
    scene.remove(lightningLight);
    geometry.dispose();
    material.dispose();
    rainTex.dispose();
    snowTex.dispose();
    dustTex.dispose();
  }

  return {
    points,
    lightningLight,
    setWeather,
    update,
    dispose,
  };
}

/**
 * Lapisan nuansa atmosfer tipis (mendung lembut saat hujan / rona hangat kemarau saat terik).
 * 100% non-destruktif terhadap `scene.fog`/`skyDome` dan otomatis `display: none` saat `escape_world` aktif.
 */
export function createWeatherAtmosphereVeil() {
  const el = document.createElement('div');
  el.id = 'weather-atmosphere-veil';
  el.setAttribute('aria-hidden', 'true');
  el.style.display = 'none';
  document.body.appendChild(el);

  function sync(weatherState) {
    if (!weatherState?.allowed || weatherState?.pausedByEscape) {
      el.style.display = 'none';
      el.className = '';
      return;
    }
    const type = weatherState.effectiveType;
    if (type === 'hujan') {
      el.className = 'weather-veil-rain';
      el.style.display = 'block';
    } else if (type === 'terik') {
      el.className = 'weather-veil-heat';
      el.style.display = 'block';
    } else if (type === 'salju') {
      el.className = 'weather-veil-snow';
      el.style.display = 'block';
    } else {
      el.style.display = 'none';
      el.className = '';
    }
  }

  function dispose() {
    el.remove();
  }

  return {
    sync,
    dispose,
  };
}
