/**
 * Modul Override Atmosfer Pelarian Non-Destruktif (`escape_world`) — Fase v2.6.2.
 *
 * Prinsip Desain & Isolasi:
 * - 100% prosedural (0 aset 3D/gambar/audio eksternal, 0 operasi Firestore).
 * - Peta 2D Nusantara & Peta 3D Pulau (`stage === 'island'`) 100% NETRAL di semua sisa nyawa!
 *   Petunjuk atmosfer HANYA aktif ketika pemain benar-benar masuk menjelajahi lokasi di dalam pulau
 *   (`building`, `facility`, `spot`, `cosmos`, `dimension`, `papua-monument`).
 * - Ruang Interior (`interior`) dan Arena Void (`void-fortress`, `void-hell`, `void-heaven`) 100% netral.
 * - Mode Atmosfer Berbasis Sisa Nyawa & Level Pulau (`currentIslandId === targetIslandId`):
 *     • `'normal'`          — di luar `escape_world`, di Peta 3D Pulau / interior / arena Void,
 *                             atau `lives === 3` (semua lokasi normal),
 *                             atau `lives === 2` di Pulau Bukan Target.
 *     • `'subtle_bright'`   — `lives === 2` di 4–5 lokasi dalam Pulau Target:
 *                             kecerahan langit, cahaya ambient/hemisphere, & kejernihan kabut
 *                             meningkat sangat ringan & halus (~12–18%), TANPA tint tepi layar.
 *     • `'dread_hell'`      — `lives === 1` di lokasi Pulau Bukan Target:
 *                             langit merah padam mencekam, kabut gelap-merah, & tint merah tepi layar.
 *     • `'sanctuary_white'` — `lives === 1` di 4–5 lokasi dalam Pulau Target:
 *                             langit terang putih bersih bernuansa surga & pendaran halus.
 * - Jeda Aktivasi + Transisi Masuk Perlahan (*Fade-In*):
 *     • Setiap masuk lokasi baru (atau perubahan `lives` / `targetIslandId`), mulai 100% normal (`blend = 0`).
 *     • Jeda awal `4.0 detik` (100% normal tidak terbaca), lalu *fade-in* halus (`lerp` `2.5 detik`) `0 → 1`.
 *     • Terikat ke detak aktif (`!paused`), berhenti saat modal terbuka, dan 0 overhead begitu `blend === 1`.
 * - Non-destruktif 100%: selalu menyimpan salinan lengkap `background`, `fog`, lampu,
 *   visibilitas bintang, & warna cincin horizon sebelum menimpa, lalu memulihkannya utuh.
 */

import * as THREE from 'three';
import { createTriStopSkyTexture } from '../engine/time-cycle.js';

export const ESCAPE_ATMOSPHERE_MODES = Object.freeze([
  'normal',
  'subtle_bright',
  'dread_hell',
  'sanctuary_white',
]);

export const ESCAPE_ATMOSPHERE_DELAY_SEC = 4.0;
export const ESCAPE_ATMOSPHERE_FADE_SEC = 2.5;

const EXCLUDED_STAGES = new Set([
  'island',
  'interior',
  'void-fortress',
  'void-hell',
  'void-heaven',
]);

const WARM_BRIGHT_COLOR = new THREE.Color(0xfffbeb);

export const ESCAPE_ATMOSPHERE_PRESETS = Object.freeze({
  subtle_bright: Object.freeze({
    id: 'subtle_bright',
    kind: 'relative-bright',
    skyTop: '#fffdf2',
    skyMid: '#f8fafc',
    skyHorizon: '#fef9c3',
    skyMaxOpacity: 0.16,
    bgBrightenFactor: 0.16,
    fogBrightenFactor: 0.16,
    fogDensityScale: 0.86,
    fallbackFogDensity: 0.0018,
    hemiBrightenColorFactor: 0.14,
    hemiGroundBrightenFactor: 0.1,
    hemiIntensityBoost: 0.16,
    ambientBrightenColorFactor: 0.15,
    ambientIntensityBoost: 0.18,
    sunBrightenColorFactor: 0.12,
    sunIntensityBoost: 0.14,
    horizonTintHex: 0xffffff,
    hideStarsAtBlend: 2, // Tidak pernah menyembunyikan bintang pada subtle_bright
    tintClass: '', // TANPA tint tepi layar di Nyawa 2!
  }),
  dread_hell: Object.freeze({
    id: 'dread_hell',
    kind: 'absolute',
    skyTop: '#1f0305',
    skyMid: '#7a0f14',
    skyHorizon: '#dc2626',
    skyMaxOpacity: 0.96,
    bgHex: 0x5c090d,
    fogHex: 0x7f1115,
    fogDensityOutdoor: 0.0175,
    hemiSky: 0xf87171,
    hemiGround: 0x2a0507,
    hemiIntensity: 0.86,
    ambientColor: 0xfca5a5,
    ambientIntensity: 0.46,
    sunColor: 0xef4444,
    sunIntensity: 1.18,
    horizonTintHex: 0xef5350,
    hideStarsAtBlend: 2,
    tintClass: 'escape-tint-dread-hell',
  }),
  sanctuary_white: Object.freeze({
    id: 'sanctuary_white',
    kind: 'absolute',
    skyTop: '#ffffff',
    skyMid: '#f8fafc',
    skyHorizon: '#fef9c3',
    skyMaxOpacity: 0.98,
    bgHex: 0xf8fafc,
    fogHex: 0xf8fafc,
    fogDensityOutdoor: 0.0082,
    hemiSky: 0xffffff,
    hemiGround: 0xfef3c7,
    hemiIntensity: 1.32,
    ambientColor: 0xffffff,
    ambientIntensity: 0.82,
    sunColor: 0xfffbeb,
    sunIntensity: 1.38,
    horizonTintHex: 0xffffff,
    hideStarsAtBlend: 0.62,
    tintClass: 'escape-tint-sanctuary-white',
  }),
});

function smoothstep01(x) {
  const t = Math.max(0, Math.min(1, Number(x) || 0));
  return t * t * (3 - 2 * t);
}

/**
 * Menghitung mode atmosfer pelarian berdasarkan status `escape_world`, stage aktif,
 * sisa nyawa, serta kesamaan pulau (`currentIslandId === targetIslandId`).
 * Peta 3D Pulau (`stage === 'island'`) & interior selalu menghasilkan `'normal'`.
 */
export function resolveEscapeAtmosphereMode({
  isEscapeWorld = false,
  activeStage = 'building',
  lives = 3,
  currentIslandId = '',
  targetIslandId = '',
  isLocationScene = true,
} = {}) {
  if (!isEscapeWorld || !isLocationScene) return 'normal';
  if (EXCLUDED_STAGES.has(String(activeStage || '').trim().toLowerCase())) {
    return 'normal';
  }

  const livesNum = Math.max(0, Math.round(Number(lives) || 0));
  if (livesNum >= 3 || livesNum <= 0) return 'normal';

  const cur = String(currentIslandId || '').trim().toLowerCase();
  const tgt = String(targetIslandId || '').trim().toLowerCase();
  if (!tgt) return 'normal';

  const isTargetIsland = Boolean(cur && cur === tgt);

  if (livesNum === 2) {
    // Dibalik & sangat halus: hanya lokasi di Pulau Target yang sedikit lebih cerah; pulau salah 100% normal
    return isTargetIsland ? 'subtle_bright' : 'normal';
  }
  return isTargetIsland ? 'sanctuary_white' : 'dread_hell';
}

export function createEscapeAtmosphereController({ scenes = {} } = {}) {
  // Paksa kecualikan `island` dan `interior` walau sempat diteruskan pemanggil
  const registeredScenes = {};
  for (const [key, handles] of Object.entries(scenes || {})) {
    if (!EXCLUDED_STAGES.has(key) && handles?.scene) {
      registeredScenes[key] = handles;
    }
  }

  const backups = new Map(); // stageKey -> saved snapshot
  const overrideDomes = new Map(); // stageKey -> { mesh, material }
  const overrideFogs = new Map(); // stageKey -> THREE.FogExp2
  const skyTextures = new Map(); // modeId -> THREE.CanvasTexture

  // Reusable scratch colors agar 0 alokasi GC selama fade-in 2.5 detik
  const scratchColorA = new THREE.Color();
  const scratchColorB = new THREE.Color();

  // Lapisan tint atmosfer tipis (khusus Nyawa 1; pointer-events: none, display: none saat normal / Nyawa 2)
  const tintOverlayEl = document.createElement('div');
  tintOverlayEl.id = 'escape-atmosphere-tint';
  tintOverlayEl.setAttribute('aria-hidden', 'true');
  tintOverlayEl.style.display = 'none';
  document.body.appendChild(tintOverlayEl);

  let currentMode = 'normal';
  let currentStageKey = '';
  let activeTransitionKey = '';
  let elapsedInLocationSec = 0;
  let currentBlend = 0; // 0 = 100% normal, 1 = penuh sesuai preset
  let isSettled = true;

  function getSkyTextureForMode(modeId) {
    const preset = ESCAPE_ATMOSPHERE_PRESETS[modeId];
    if (!preset) return null;
    if (!skyTextures.has(modeId)) {
      skyTextures.set(
        modeId,
        createTriStopSkyTexture(preset.skyTop, preset.skyMid, preset.skyHorizon)
      );
    }
    return skyTextures.get(modeId);
  }

  function ensureOverrideDome(stageKey, handles) {
    if (overrideDomes.has(stageKey)) {
      return overrideDomes.get(stageKey);
    }
    const radius = Math.max(80, Number(handles.skyRadius) || 146);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 14), material);
    mesh.name = `escape-atmosphere-sky-${stageKey}`;
    mesh.visible = false;
    mesh.renderOrder = -8;
    handles.scene.add(mesh);

    const entry = { mesh, material };
    overrideDomes.set(stageKey, entry);
    return entry;
  }

  function ensureOverrideFog(stageKey) {
    if (!overrideFogs.has(stageKey)) {
      overrideFogs.set(stageKey, new THREE.FogExp2(0x000000, 0.001));
    }
    return overrideFogs.get(stageKey);
  }

  function resolveHandlesArray(maybeFn) {
    if (typeof maybeFn === 'function') {
      const list = maybeFn();
      return Array.isArray(list) ? list.filter(Boolean) : [];
    }
    if (Array.isArray(maybeFn)) {
      return maybeFn.filter(Boolean);
    }
    return [];
  }

  function backupSceneIfNeeded(stageKey, handles) {
    if (backups.has(stageKey)) return;

    const { scene, hemiLight, ambientLight, sunLight } = handles;
    const starObjects = resolveHandlesArray(handles.getStarObjects).map((obj) => ({
      obj,
      visible: Boolean(obj.visible),
    }));
    const tintMaterials = resolveHandlesArray(handles.getTintMaterials)
      .filter((mat) => mat?.color instanceof THREE.Color)
      .map((mat) => ({
        mat,
        color: mat.color.clone(),
      }));

    backups.set(stageKey, {
      bgColor:
        scene.background instanceof THREE.Color ? scene.background.clone() : null,
      fogRef: scene.fog || null,
      fogColor: scene.fog?.color instanceof THREE.Color ? scene.fog.color.clone() : null,
      fogDensity: scene.fog?.isFogExp2 ? scene.fog.density : null,
      fogNear: scene.fog?.isFog ? scene.fog.near : null,
      fogFar: scene.fog?.isFog ? scene.fog.far : null,
      hemi: hemiLight
        ? {
            color: hemiLight.color.clone(),
            groundColor: hemiLight.groundColor.clone(),
            intensity: hemiLight.intensity,
          }
        : null,
      ambient: ambientLight
        ? {
            color: ambientLight.color.clone(),
            intensity: ambientLight.intensity,
          }
        : null,
      sun: sunLight
        ? {
            color: sunLight.color.clone(),
            intensity: sunLight.intensity,
          }
        : null,
      starObjects,
      tintMaterials,
    });
  }

  function restoreScene(stageKey) {
    const handles = registeredScenes[stageKey];
    const saved = backups.get(stageKey);
    const domeEntry = overrideDomes.get(stageKey);

    if (domeEntry) {
      domeEntry.mesh.visible = false;
      domeEntry.material.opacity = 0;
    }

    if (!handles || !saved) {
      backups.delete(stageKey);
      return;
    }

    const { scene, hemiLight, ambientLight, sunLight } = handles;

    if (saved.bgColor && scene.background instanceof THREE.Color) {
      scene.background.copy(saved.bgColor);
    }

    scene.fog = saved.fogRef;
    if (scene.fog) {
      if (saved.fogColor && scene.fog.color instanceof THREE.Color) {
        scene.fog.color.copy(saved.fogColor);
      }
      if (scene.fog.isFogExp2 && saved.fogDensity !== null) {
        scene.fog.density = saved.fogDensity;
      }
      if (scene.fog.isFog) {
        if (saved.fogNear !== null) scene.fog.near = saved.fogNear;
        if (saved.fogFar !== null) scene.fog.far = saved.fogFar;
      }
    }

    if (hemiLight && saved.hemi) {
      hemiLight.color.copy(saved.hemi.color);
      hemiLight.groundColor.copy(saved.hemi.groundColor);
      hemiLight.intensity = saved.hemi.intensity;
    }
    if (ambientLight && saved.ambient) {
      ambientLight.color.copy(saved.ambient.color);
      ambientLight.intensity = saved.ambient.intensity;
    }
    if (sunLight && saved.sun) {
      sunLight.color.copy(saved.sun.color);
      sunLight.intensity = saved.sun.intensity;
    }

    for (const item of saved.starObjects) {
      if (item.obj) item.obj.visible = item.visible;
    }
    for (const item of saved.tintMaterials) {
      if (item.mat?.color) item.mat.color.copy(item.color);
    }

    backups.delete(stageKey);
  }

  function clearTintOverlay() {
    tintOverlayEl.style.display = 'none';
    tintOverlayEl.style.opacity = '0';
    tintOverlayEl.className = '';
    tintOverlayEl.removeAttribute('data-escape-mode');
  }

  /**
   * Memulihkan seluruh *scene* ke kondisi 100% asli SEBELUM *scene* menerapkan tema/Siklus Waktu
   * baru (menjaga progres jeda/fade-in bila pemain tetap di lokasi yang sama, mis. ganti Siklus Waktu).
   */
  function restoreBeforeSceneSync() {
    for (const key of [...backups.keys()]) {
      restoreScene(key);
    }
    for (const domeEntry of overrideDomes.values()) {
      domeEntry.mesh.visible = false;
      domeEntry.material.opacity = 0;
    }
    clearTintOverlay();
  }

  /**
   * Pemulihan penuh & reset total progres jeda/fade-in (dipakai saat keluar `escape_world`,
   * masuk Peta 3D Pulau / Interior / Arena Void, Menyerah, Menang, atau Game Over).
   */
  function restoreAll() {
    restoreBeforeSceneSync();
    currentMode = 'normal';
    currentStageKey = '';
    activeTransitionKey = '';
    elapsedInLocationSec = 0;
    currentBlend = 0;
    isSettled = true;
  }

  /**
   * Menerapkan interpolasi atmosfer halus pada faktor `blend` (`0` = 100% normal, `1` = penuh).
   */
  function applyBlendedPreset(stageKey, handles, modeId, rawBlend) {
    const preset = ESCAPE_ATMOSPHERE_PRESETS[modeId];
    if (!preset || !handles) return;

    const t = smoothstep01(rawBlend);

    // Selama jeda awal (t === 0): pastikan scene 100% normal tanpa override aktif
    if (t <= 0.0005) {
      restoreScene(stageKey);
      clearTintOverlay();
      return;
    }

    backupSceneIfNeeded(stageKey, handles);
    const saved = backups.get(stageKey);
    if (!saved) return;

    const { scene, hemiLight, ambientLight, sunLight } = handles;
    const domeEntry = ensureOverrideDome(stageKey, handles);
    const skyTex = getSkyTextureForMode(modeId);

    if (domeEntry.material.map !== skyTex) {
      domeEntry.material.map = skyTex;
      domeEntry.material.needsUpdate = true;
    }
    domeEntry.material.opacity = preset.skyMaxOpacity * t;
    domeEntry.mesh.visible = domeEntry.material.opacity > 0.002;

    for (const item of saved.starObjects) {
      if (item.obj) {
        item.obj.visible = t >= preset.hideStarsAtBlend ? false : item.visible;
      }
    }

    if (preset.kind === 'relative-bright') {
      // Mode Nyawa 2 (`subtle_bright`): kecerahan langit, kabut, & cahaya sangat ringan & halus (~12–18%)
      if (saved.bgColor && scene.background instanceof THREE.Color) {
        scratchColorA.copy(saved.bgColor).lerp(WARM_BRIGHT_COLOR, preset.bgBrightenFactor);
        scene.background.copy(saved.bgColor).lerp(scratchColorA, t);
      }

      if (saved.fogRef?.isFogExp2 && saved.fogColor && saved.fogDensity !== null) {
        scene.fog = saved.fogRef;
        scratchColorA.copy(saved.fogColor).lerp(WARM_BRIGHT_COLOR, preset.fogBrightenFactor);
        scene.fog.color.copy(saved.fogColor).lerp(scratchColorA, t);
        const targetDensity = saved.fogDensity * preset.fogDensityScale;
        scene.fog.density = saved.fogDensity + (targetDensity - saved.fogDensity) * t;
      } else if (!saved.fogRef) {
        const fog = ensureOverrideFog(stageKey);
        fog.color.copy(WARM_BRIGHT_COLOR);
        fog.density = preset.fallbackFogDensity * t;
        scene.fog = fog;
      }

      if (hemiLight && saved.hemi) {
        scratchColorA.copy(saved.hemi.color).lerp(WARM_BRIGHT_COLOR, preset.hemiBrightenColorFactor);
        hemiLight.color.copy(saved.hemi.color).lerp(scratchColorA, t);
        scratchColorB
          .copy(saved.hemi.groundColor)
          .lerp(WARM_BRIGHT_COLOR, preset.hemiGroundBrightenFactor);
        hemiLight.groundColor.copy(saved.hemi.groundColor).lerp(scratchColorB, t);
        hemiLight.intensity = saved.hemi.intensity * (1 + preset.hemiIntensityBoost * t);
      }
      if (ambientLight && saved.ambient) {
        scratchColorA
          .copy(saved.ambient.color)
          .lerp(WARM_BRIGHT_COLOR, preset.ambientBrightenColorFactor);
        ambientLight.color.copy(saved.ambient.color).lerp(scratchColorA, t);
        ambientLight.intensity = saved.ambient.intensity * (1 + preset.ambientIntensityBoost * t);
      }
      if (sunLight && saved.sun) {
        scratchColorA.copy(saved.sun.color).lerp(WARM_BRIGHT_COLOR, preset.sunBrightenColorFactor);
        sunLight.color.copy(saved.sun.color).lerp(scratchColorA, t);
        sunLight.intensity = saved.sun.intensity * (1 + preset.sunIntensityBoost * t);
      }

      // TANPA tint tepi layar yang mencolok pada Nyawa 2!
      clearTintOverlay();
      return;
    }

    // Mode Nyawa 1 (`dread_hell` & `sanctuary_white`): transisi lerp penuh menuju klimaks
    if (saved.bgColor && scene.background instanceof THREE.Color) {
      scratchColorA.setHex(preset.bgHex);
      scene.background.copy(saved.bgColor).lerp(scratchColorA, t);
    }

    const fog = ensureOverrideFog(stageKey);
    scratchColorA.setHex(preset.fogHex);
    if (saved.fogColor) {
      fog.color.copy(saved.fogColor).lerp(scratchColorA, t);
    } else {
      fog.color.copy(scratchColorA);
    }
    const baseFogDensity =
      saved.fogDensity !== null && saved.fogDensity !== undefined ? saved.fogDensity : 0.0002;
    fog.density = baseFogDensity + (preset.fogDensityOutdoor - baseFogDensity) * t;
    scene.fog = fog;

    if (hemiLight && saved.hemi) {
      scratchColorA.setHex(preset.hemiSky);
      hemiLight.color.copy(saved.hemi.color).lerp(scratchColorA, t);
      scratchColorB.setHex(preset.hemiGround);
      hemiLight.groundColor.copy(saved.hemi.groundColor).lerp(scratchColorB, t);
      hemiLight.intensity = saved.hemi.intensity + (preset.hemiIntensity - saved.hemi.intensity) * t;
    }
    if (ambientLight && saved.ambient) {
      scratchColorA.setHex(preset.ambientColor);
      ambientLight.color.copy(saved.ambient.color).lerp(scratchColorA, t);
      ambientLight.intensity =
        saved.ambient.intensity + (preset.ambientIntensity - saved.ambient.intensity) * t;
    }
    if (sunLight && saved.sun) {
      scratchColorA.setHex(preset.sunColor);
      sunLight.color.copy(saved.sun.color).lerp(scratchColorA, t);
      sunLight.intensity = saved.sun.intensity + (preset.sunIntensity - saved.sun.intensity) * t;
    }

    scratchColorA.setHex(preset.horizonTintHex);
    for (const item of saved.tintMaterials) {
      if (item.mat?.color) {
        item.mat.color.copy(item.color).lerp(scratchColorA, t);
      }
    }

    if (preset.tintClass) {
      tintOverlayEl.className = preset.tintClass;
      tintOverlayEl.setAttribute('data-escape-mode', modeId);
      tintOverlayEl.style.opacity = t.toFixed(3);
      tintOverlayEl.style.display = 'block';
    } else {
      clearTintOverlay();
    }
  }

  /**
   * Menyinkronkan target atmosfer pelarian untuk lokasi aktif saat ini.
   * Jika pemain masuk lokasi baru (atau `lives`/`targetIslandId` berubah), jeda 4.0d & blend
   * otomatis direset ke `0` (100% normal) agar tidak bisa mengintip 0,5 detik lalu keluar.
   */
  function sync({
    activeStage = 'building',
    locationKey = '',
    isEscapeWorld = false,
    lives = 3,
    currentIslandId = '',
    targetIslandId = '',
  } = {}) {
    const handles = registeredScenes[activeStage] || null;
    const isLocationScene = Boolean(handles);
    const nextMode = resolveEscapeAtmosphereMode({
      isEscapeWorld,
      activeStage,
      lives,
      currentIslandId,
      targetIslandId,
      isLocationScene,
    });

    if (nextMode === 'normal' || !handles) {
      restoreAll();
      return 'normal';
    }

    // Pastikan tidak ada scene lain yang masih tertinggal dalam kondisi override
    for (const key of [...backups.keys()]) {
      if (key !== activeStage) {
        restoreScene(key);
      }
    }

    const nextTransitionKey = `${activeStage}|${locationKey || currentIslandId}|${nextMode}|${lives}|${targetIslandId}`;
    if (nextTransitionKey !== activeTransitionKey) {
      // Masuk lokasi baru / ganti nyawa / ganti target -> mulai 100% normal & reset jeda 4.0 detik!
      restoreScene(activeStage);
      clearTintOverlay();
      activeTransitionKey = nextTransitionKey;
      currentMode = nextMode;
      currentStageKey = activeStage;
      elapsedInLocationSec = 0;
      currentBlend = 0;
      isSettled = false;
      return 'normal';
    }

    // Lokasi & mode sama (mis. habis re-sync Siklus Waktu / View Mode): terapkan ulang di progres blend saat ini
    currentMode = nextMode;
    currentStageKey = activeStage;
    applyBlendedPreset(activeStage, handles, nextMode, currentBlend);
    return getEffectiveMode();
  }

  /**
   * Menjalankan detak jeda awal `4.0d` + transisi *fade-in* `2.5d` selama game aktif (`!paused`).
   * Otomatis 0 overhead begitu `blend === 1` (`isSettled === true`) atau mode `'normal'`.
   * Mengembalikan `true` jika ada perubahan visual pada frame ini.
   */
  function tick(deltaSec, { paused = false } = {}) {
    if (currentMode === 'normal' || isSettled || paused || !currentStageKey) {
      return false;
    }

    const handles = registeredScenes[currentStageKey];
    if (!handles) {
      isSettled = true;
      return false;
    }

    const dt = Math.max(0, Math.min(0.25, Number(deltaSec) || 0));
    if (dt <= 0) return false;

    elapsedInLocationSec += dt;

    // Fase 1: Jeda aktivasi 4.0 detik pertama — suasana tetap 100% normal
    if (elapsedInLocationSec <= ESCAPE_ATMOSPHERE_DELAY_SEC) {
      return false;
    }

    // Fase 2: Transisi fade-in halus selama 2.5 detik (`blend: 0 -> 1`)
    const fadeProgress =
      (elapsedInLocationSec - ESCAPE_ATMOSPHERE_DELAY_SEC) / ESCAPE_ATMOSPHERE_FADE_SEC;
    const nextBlend = Math.max(0, Math.min(1, fadeProgress));
    currentBlend = nextBlend;
    applyBlendedPreset(currentStageKey, handles, currentMode, currentBlend);

    if (nextBlend >= 1) {
      isSettled = true;
    }
    return true;
  }

  /**
   * Mode efektif yang sudah mulai terlihat pemain (`'normal'` selama jeda 4.0 detik belum lewat).
   */
  function getEffectiveMode() {
    if (currentMode === 'normal' || currentBlend < 0.08) {
      return 'normal';
    }
    return currentMode;
  }

  function dispose() {
    restoreAll();
    tintOverlayEl.remove();
    for (const tex of skyTextures.values()) {
      tex.dispose();
    }
    skyTextures.clear();
    for (const [stageKey, domeEntry] of overrideDomes.entries()) {
      const handles = registeredScenes[stageKey];
      handles?.scene?.remove(domeEntry.mesh);
      domeEntry.mesh.geometry.dispose();
      domeEntry.material.dispose();
    }
    overrideDomes.clear();
    overrideFogs.clear();
  }

  return {
    sync,
    tick,
    restoreBeforeSceneSync,
    restoreAll,
    getCurrentMode: () => currentMode,
    getEffectiveMode,
    getCurrentBlend: () => currentBlend,
    getElapsedInLocationSec: () => elapsedInLocationSec,
    isSettled: () => isSettled,
    getCurrentStageKey: () => currentStageKey,
    dispose,
  };
}
