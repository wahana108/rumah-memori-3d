/**
 * Entry point Rumah Memori 3D (Tahap 6: Peta Pulau 3D dengan 4 Teritori Tetap,
 * Transisi Pulau <-> Bangunan, Menu Jelajah Publik Hemat Kuota, & Firebase).
 */

import './style.css';
import * as THREE from 'three';
import { createHouseScene } from './engine/scene.js';
import { ACTIVE_ISLAND_META, createIslandScene } from './engine/island-scene.js';
import { setupControls } from './engine/controls.js';
import { setupRaycaster } from './engine/raycaster.js';
import { resolveHouseIdentity } from './engine/identity.js';
import {
  DEFAULT_THEME_ID,
  getThemeConfig,
  isValidThemeId,
  normalizeThemeId,
} from './engine/themes.js';
import { getTerritoryConfig } from './config/territories.js';
import { getEffectiveRoomPrivacy } from './config/rooms.js';
import { openModalRak, isModalRakOpen } from './ui/modal-rak.js';
import { openModalGerbang, isModalGerbangOpen } from './ui/modal-gerbang.js';
import { openModalTema, isModalTemaOpen } from './ui/modal-tema.js';
import { openModalLangit, isModalLangitOpen } from './ui/modal-langit.js';
import { openModalHorizon, isModalHorizonOpen } from './ui/modal-horizon.js';
import { openModalAdmin, isModalAdminOpen } from './ui/modal-admin.js';
import { openModalNusantara, isModalNusantaraOpen } from './ui/modal-nusantara.js';
import { isModalYoutubeOpen } from './ui/modal-youtube.js';
import {
  openModalJelajah,
  openNeighborIslandModal,
  isModalJelajahOpen,
} from './ui/modal-jelajah.js';
import { initAuthBar, isCreateHouseDialogOpen } from './ui/auth-bar.js';
import {
  addLinkToHouseSlot,
  addLinkToPrivateRoom,
  addUserPersonalPin,
  clearPrivateRoomsCache,
  clearUserPinsCache,
  clearUserProfileCache,
  createDemoHouse,
  deleteLinkFromHouseSlot,
  deleteLinkFromPrivateRoom,
  deleteUserPersonalPin,
  ensureLegacyHousePublic,
  fetchHouseBySlug,
  fetchPrivateRoomLinks,
  getCachedUserPins,
  loadUserPinsOnce,
  sanitizeSlug,
  updateHouseGerbang,
  updateHouseName,
  updateHousePortalHorizon,
  updateHousePortalLangit,
  updateHouseRoomPrivacy,
  updateHouseTheme,
} from './config/rumah-store.js';

const container = document.getElementById('scene-container');
const authBarContainer = document.getElementById('auth-bar-container');
const houseEmblemEl = document.getElementById('house-emblem');
const houseTitleEl = document.getElementById('house-title');
const houseSubtitleEl = document.getElementById('house-subtitle');
const houseStatusDotEl = document.getElementById('house-status-dot');
const toastBannerEl = document.getElementById('toast-banner');
const hoverHint = document.getElementById('hover-hint');
const controlsHintEl = document.getElementById('controls-hint');

const toggleIslandButton = document.getElementById('btn-toggle-island');
const toggleIslandIcon = document.getElementById('btn-toggle-island-icon');
const toggleIslandLabel = document.getElementById('btn-toggle-island-label');
const openNusantaraButton = document.getElementById('btn-open-nusantara');
const openJelajahButton = document.getElementById('btn-open-jelajah');
const returnThemeButton = document.getElementById('btn-return-theme');
const returnThemeLabel = document.getElementById('btn-return-theme-label');

const buildingControlsBar = document.getElementById('building-controls-bar');
const islandControlsBar = document.getElementById('island-controls-bar');
const islandNusantaraButton = document.getElementById('btn-island-nusantara');
const resetButton = document.getElementById('btn-reset-pos');
const resetIslandButton = document.getElementById('btn-reset-island');
const buildingZoomInButton = document.getElementById('btn-building-zoom-in');
const buildingZoomOutButton = document.getElementById('btn-building-zoom-out');
const islandZoomInButton = document.getElementById('btn-island-zoom-in');
const islandZoomOutButton = document.getElementById('btn-island-zoom-out');
const toggleViewButton = document.getElementById('btn-toggle-view');
const toggleViewIcon = document.getElementById('btn-toggle-view-icon');
const toggleViewLabel = document.getElementById('btn-toggle-view-label');
const floorDownButton = document.getElementById('btn-floor-down');

const toggleHudButton = document.getElementById('btn-toggle-hud');
const toggleHudIcon = document.getElementById('btn-toggle-hud-icon');
const toggleHudLabel = document.getElementById('btn-toggle-hud-label');
const toggleFullscreenButton = document.getElementById('btn-toggle-fullscreen');
const fullscreenIcon = document.getElementById('btn-fullscreen-icon');
const fullscreenLabel = document.getElementById('btn-fullscreen-label');
const hudPanels = Array.from(document.querySelectorAll('[data-hud-panel]'));

const ICON_EYE_OPEN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>';
const ICON_EYE_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></svg>';
const ICON_FULLSCREEN_ENTER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>';
const ICON_FULLSCREEN_EXIT =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>';

// State aplikasi terpusat
let currentUser = null;
let currentHouse = createDemoHouse();
let activeStage = 'building'; // 'building' | 'island'
let activeTerritoryId = 'rumah'; // 'rumah' | 'sekolah' | 'taman' | 'bengkel'
let currentFloorLevel = 1; // 1 | 2
let demoThemeOverride = ''; // Terisi bila URL memakai ?demoTema=<themeId>
let returnRouteStack = [];
let isHudHidden = false;
let toastTimer = null;

const isModalOpen = () =>
  isModalRakOpen() ||
  isModalGerbangOpen() ||
  isModalTemaOpen() ||
  isModalLangitOpen() ||
  isModalHorizonOpen() ||
  isModalJelajahOpen() ||
  isModalAdminOpen() ||
  isModalNusantaraOpen() ||
  isModalYoutubeOpen() ||
  isCreateHouseDialogOpen();

const getActiveThemeId = () =>
  demoThemeOverride && isValidThemeId(demoThemeOverride)
    ? normalizeThemeId(demoThemeOverride)
    : normalizeThemeId(currentHouse?.themeId);

const isBuildingInputBlocked = () => isModalOpen() || activeStage !== 'building';
const isIslandStageActive = () => activeStage === 'island';

const isCurrentUserOwner = () =>
  Boolean(
    currentUser &&
      currentHouse &&
      !currentHouse.isDemo &&
      currentUser.uid === currentHouse.ownerId
  );

function showToast(message, tone = 'info') {
  if (!toastBannerEl || !message) return;

  window.clearTimeout(toastTimer);
  toastBannerEl.textContent = message;

  toastBannerEl.classList.remove(
    'hidden',
    'border-white/20',
    'border-emerald-400/60',
    'border-rose-400/60',
    'text-slate-100',
    'text-emerald-200',
    'text-rose-200'
  );

  if (tone === 'success') {
    toastBannerEl.classList.add('border-emerald-400/60', 'text-emerald-200');
  } else if (tone === 'error') {
    toastBannerEl.classList.add('border-rose-400/60', 'text-rose-200');
  } else {
    toastBannerEl.classList.add('border-white/20', 'text-slate-100');
  }

  toastTimer = window.setTimeout(() => {
    toastBannerEl.classList.add('hidden');
  }, 3600);
}

function setHoverHintText(text) {
  if (!hoverHint) return;
  if (text) {
    hoverHint.textContent = text;
    hoverHint.classList.remove('hidden');
  } else {
    hoverHint.classList.add('hidden');
  }
}

// 1. Inisialisasi Scene Bangunan (1 WebGLRenderer bersama)
const {
  scene: buildingScene,
  camera: buildingCamera,
  renderer,
  walkableObjects,
  obstacleObjects,
  interactiveObjects,
  tapMarker,
  setPlayerPionPosition,
  spawnStepTrail,
  clearStepTrail,
  updateCelestialLabels,
  updateHorizonLabels,
  updateRoomDoors,
  applyHouseTheme,
  resetThemeForIsland,
  updateVisuals: updateBuildingVisuals,
} = createHouseScene(container);

function openJelajahModal() {
  openModalJelajah({
    currentSlug: currentHouse.isDemo ? '' : currentHouse.slug,
    onVisitHouse(slug) {
      navigateToHouseSlug(slug);
    },
  });
}

function openNusantaraModal() {
  openModalNusantara({
    isOnIslandStage: activeStage === 'island',
    activeThemeId: getActiveThemeId(),
    onEnterBaliIsland() {
      if (activeStage === 'island') {
        island.resetOrbit();
      } else {
        setActiveStage('island');
      }
      showToast(`🏝️ Menampilkan Peta 3D ${ACTIVE_ISLAND_META.fullLabel}.`, 'info');
    },
    onEnterStandardHouse() {
      if (getActiveThemeId() !== DEFAULT_THEME_ID) {
        navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: true });
        return;
      }
      enterTerritory('rumah');
    },
    onEnterBalonAngkasa() {
      if (getActiveThemeId() === 'balon-angkasa' && activeStage === 'building') {
        showToast('🎈 Anda sudah berada di Rumah Balon Angkasa.', 'info');
        return;
      }
      navigateToDemoTheme('balon-angkasa', { pushReturnHistory: true });
    },
    onSelectSpotPreview(spot) {
      showToast(`${spot.emoji} ${spot.name} disiapkan untuk Gelombang 2 (Rp 0 DB).`, 'info');
    },
  });
}

// 2. Inisialisasi Scene Peta Pulau 3D (4 Teritori Tetap + 2 Pulau Tetangga, berbagi renderer)
const island = createIslandScene({
  domElement: renderer.domElement,
  isActive: isIslandStageActive,
  isBlockedByUI: isModalOpen,
  onSelectTerritory(territoryId) {
    enterTerritory(territoryId);
  },
  onSelectNeighborIsland(neighbor) {
    openNeighborIslandModal({
      neighbor,
      onOpenJelajah: openJelajahModal,
    });
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik untuk jelajah: ${label}` : null);
  },
});

function syncStageUI() {
  const isIsland = activeStage === 'island';
  const territory = getTerritoryConfig(activeTerritoryId);

  if (toggleIslandButton) {
    toggleIslandButton.setAttribute('aria-pressed', String(isIsland));
    if (isIsland) {
      if (toggleIslandIcon) toggleIslandIcon.textContent = territory.emoji;
      if (toggleIslandLabel) toggleIslandLabel.textContent = `Masuk ${territory.name.split(' ')[0]}`;
      toggleIslandButton.classList.remove(
        'hud-glass',
        'border-teal-300/40',
        'text-teal-100',
        'hover:border-teal-300/70',
        'hover:bg-slate-900/65',
        'hover:text-white'
      );
      toggleIslandButton.classList.add(
        'border-teal-300',
        'bg-teal-400/95',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
    } else {
      if (toggleIslandIcon) toggleIslandIcon.textContent = ACTIVE_ISLAND_META.emoji;
      if (toggleIslandLabel) toggleIslandLabel.textContent = ACTIVE_ISLAND_META.name;
      toggleIslandButton.classList.remove(
        'border-teal-300',
        'bg-teal-400/95',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
      toggleIslandButton.classList.add(
        'hud-glass',
        'border-teal-300/40',
        'text-teal-100',
        'hover:border-teal-300/70',
        'hover:bg-slate-900/65',
        'hover:text-white'
      );
    }
  }

  buildingControlsBar?.classList.toggle('hidden', isIsland);
  buildingControlsBar?.classList.toggle('flex', !isIsland);

  islandControlsBar?.classList.toggle('hidden', !isIsland);
  islandControlsBar?.classList.toggle('flex', isIsland);

  if (controlsHintEl) {
    controlsHintEl.innerHTML = isIsland
      ? '<p><strong class="text-white">Pulau Bali (Pulau Aktif #1):</strong> Drag untuk putar • Scroll / Cubit 2 jari / +/- untuk zoom</p><p><strong class="text-white">4 Teritori Tetap:</strong> Klik bangunan untuk masuk • Gunakan <strong>🗺️ Peta Nusantara</strong> untuk peta kepulauan</p>'
      : '<p><strong class="text-white">PC:</strong> WASD / Panah • Drag menoleh • Scroll / +/- untuk zoom</p><p><strong class="text-white">HP / PC:</strong> Tap lantai (jejak panah) • Cubit 2 jari zoom • Masuk rumah klik rak</p>';
  }
}

/**
 * Menyinkronkan identitas visual 3D (Scene Bangunan & Scene Peta Pulau)
 * serta HUD atas kiri berdasarkan rumah & teritori aktif.
 */
function syncHouseVisualsAndHUD(loadingLabel = null) {
  if (!houseTitleEl || !houseSubtitleEl || !houseStatusDotEl) return;

  if (loadingLabel) {
    houseTitleEl.textContent = loadingLabel;
    houseSubtitleEl.textContent = 'Mengambil data dari Firestore...';
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 animate-pulse rounded-full bg-sky-400';
    return;
  }

  const identity = resolveHouseIdentity(currentHouse);
  const territory = getTerritoryConfig(activeTerritoryId);
  const activeThemeId = getActiveThemeId();
  const envTheme = getThemeConfig(activeThemeId);
  const ownerMode = isCurrentUserOwner();

  controls?.setNavigationMode(activeThemeId === 'gua-basement' ? 'basement' : 'house');

  if (activeStage === 'island') {
    // Isolasi penuh mode Peta Pulau: sembunyikan grup tema khusus & reset atmosfer daratan standar
    resetThemeForIsland();
    island.resetIslandAtmosphere();
    island.applyIslandTheme(identity);
  } else {
    // Kembalikan / terapkan suasana tema rumah aktif & status pintu Publik/Privat secara penuh
    applyHouseTheme(
      identity,
      activeTerritoryId,
      currentHouse.portalLangit,
      activeThemeId,
      currentHouse.portalHorizon,
      currentHouse.roomPrivacy,
      ownerMode
    );
    island.applyIslandTheme(identity);
  }

  if (houseEmblemEl) {
    houseEmblemEl.textContent =
      activeStage === 'island'
        ? '🏝️'
        : activeTerritoryId === 'rumah'
          ? activeThemeId !== DEFAULT_THEME_ID && currentHouse.isDemo
            ? envTheme.emoji
            : identity.emblemEmoji
          : territory.emoji;
  }

  houseTitleEl.textContent = identity.nama;

  const themeTag = activeThemeId !== DEFAULT_THEME_ID ? ` • ${envTheme.emoji} ${envTheme.shortLabel}` : '';
  const floorTag =
    activeStage === 'building' && activeThemeId !== 'gua-basement' && currentFloorLevel === 2
      ? ' • Lantai 2'
      : '';
  const locLabel =
    activeStage === 'island'
      ? `${ACTIVE_ISLAND_META.fullLabel} • 4 Teritori`
      : `${territory.name}${themeTag}${floorTag}`;

  if (currentHouse.isDemo) {
    houseSubtitleEl.textContent = `${locLabel} • Demo (Baca)`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-amber-400';
  } else if (ownerMode) {
    houseSubtitleEl.textContent = `${locLabel} • Mode Edit`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-emerald-400';
  } else {
    houseSubtitleEl.textContent = `${locLabel} • Publik (${currentHouse.ownerName})`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-sky-400';
  }

  // Tampilkan tombol HUD "Kembali" saat berada di tema khusus atau memiliki riwayat portal
  if (returnThemeButton) {
    const showReturn = activeThemeId !== DEFAULT_THEME_ID || returnRouteStack.length > 0;
    returnThemeButton.classList.toggle('hidden', !showReturn);
    returnThemeButton.classList.toggle('flex', showReturn);
    if (returnThemeLabel) {
      returnThemeLabel.textContent =
        returnRouteStack.length > 0 ? 'Kembali' : 'Ke Standar';
    }
  }

  document.title = `${identity.emblemEmoji} ${identity.nama} — Rumah Memori 3D`;
  syncStageUI();
}

function setActiveStage(nextStage) {
  if (nextStage === activeStage) return;
  activeStage = nextStage;
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  syncHouseVisualsAndHUD();
}

function enterTerritory(territoryId) {
  const territory = getTerritoryConfig(territoryId);
  activeTerritoryId = territory.id;
  activeStage = 'building';
  setHoverHintText(null);
  island.clearHover();
  controls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(`Memasuki ${territory.emoji} ${territory.name} (${territory.direction})`, 'info');
}

function getSlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeSlug(params.get('rumah') || '');
}

function getDemoTemaFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('demoTema') || '').trim().toLowerCase();
  return isValidThemeId(raw) ? normalizeThemeId(raw) : '';
}

function getCurrentRouteSnapshot() {
  return {
    slug: getSlugFromUrl(),
    demoTema: getDemoTemaFromUrl(),
  };
}

function buildRouteUrl({ slug = '', demoTema = '' } = {}) {
  const params = new URLSearchParams();
  const cleanSlug = sanitizeSlug(slug);
  if (cleanSlug) params.set('rumah', cleanSlug);
  if (demoTema && isValidThemeId(demoTema)) {
    params.set('demoTema', normalizeThemeId(demoTema));
  }
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

async function maybeUpgradeLegacyPublicFlag() {
  if (!isCurrentUserOwner()) return;
  if (currentHouse.hasIsPublicField && currentHouse.hasNamaLowerField) return;
  try {
    currentHouse = await ensureLegacyHousePublic(currentHouse);
  } catch {
    // Abaikan diam-diam jika sementara offline; akan dicoba lagi pada sesi berikutnya
  }
}

async function loadHouseFromUrl() {
  const slug = getSlugFromUrl();
  demoThemeOverride = getDemoTemaFromUrl();

  if (!slug) {
    currentHouse = createDemoHouse(demoThemeOverride || DEFAULT_THEME_ID);
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    return;
  }

  syncHouseVisualsAndHUD(`Memuat "${slug}"...`);

  try {
    const loaded = await fetchHouseBySlug(slug);
    if (loaded) {
      currentHouse = loaded;
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      maybeUpgradeLegacyPublicFlag();
      return;
    }

    currentHouse = createDemoHouse(demoThemeOverride || DEFAULT_THEME_ID);
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(`Rumah "${slug}" tidak ditemukan. Menampilkan Rumah Demo.`, 'error');
  } catch (err) {
    currentHouse = createDemoHouse(demoThemeOverride || DEFAULT_THEME_ID);
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(
      err?.message || 'Gagal memuat data rumah dari Firestore. Menampilkan Rumah Demo.',
      'error'
    );
  }
}

function navigateToHouseSlug(slug, { pushReturnHistory = false } = {}) {
  const cleanSlug = sanitizeSlug(slug);
  if (pushReturnHistory) {
    returnRouteStack.push(getCurrentRouteSnapshot());
  }
  const nextUrl = buildRouteUrl({ slug: cleanSlug, demoTema: '' });
  window.history.pushState({ slug: cleanSlug, demoTema: '' }, '', nextUrl);
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  controls.resetPosition();
  loadHouseFromUrl();
}

function navigateToDemoTheme(themeId, { pushReturnHistory = true } = {}) {
  const cleanTheme = normalizeThemeId(themeId);
  if (pushReturnHistory) {
    returnRouteStack.push(getCurrentRouteSnapshot());
  }
  const nextUrl = buildRouteUrl({
    slug: '',
    demoTema: cleanTheme === DEFAULT_THEME_ID ? '' : cleanTheme,
  });
  window.history.pushState({ slug: '', demoTema: cleanTheme }, '', nextUrl);
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  controls.resetPosition();
  loadHouseFromUrl();

  const cfg = getThemeConfig(cleanTheme);
  showToast(`Memasuki ${cfg.emoji} ${cfg.demoName}`, 'info');
}

function navigateReturnFromTheme() {
  const previous = returnRouteStack.pop();
  const targetRoute = previous || { slug: '', demoTema: '' };
  const nextUrl = buildRouteUrl(targetRoute);
  window.history.pushState(targetRoute, '', nextUrl);
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  controls.resetPosition();
  loadHouseFromUrl();
  showToast(
    previous?.slug
      ? `Kembali ke rumah "${previous.slug}".`
      : 'Kembali ke Rumah Standar.',
    'info'
  );
}

function syncViewModeUI(mode) {
  const isDrone = mode === 'drone';
  if (!toggleViewButton) return;
  toggleViewButton.setAttribute('aria-pressed', String(isDrone));

  if (isDrone) {
    if (toggleViewIcon) toggleViewIcon.textContent = '🚶';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Jalan';
    toggleViewButton.classList.remove(
      'hud-glass',
      'border-emerald-300/35',
      'text-emerald-100',
      'hover:border-emerald-300/70',
      'hover:bg-slate-900/65',
      'hover:text-white'
    );
    toggleViewButton.classList.add(
      'border-emerald-300',
      'bg-emerald-500/95',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
  } else {
    if (toggleViewIcon) toggleViewIcon.textContent = '🛰️';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Atas';
    toggleViewButton.classList.remove(
      'border-emerald-300',
      'bg-emerald-500/95',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
    toggleViewButton.classList.add(
      'hud-glass',
      'border-emerald-300/35',
      'text-emerald-100',
      'hover:border-emerald-300/70',
      'hover:bg-slate-900/65',
      'hover:text-white'
    );
  }
}

function syncFloorUI(floor) {
  currentFloorLevel = floor === 2 ? 2 : 1;
  if (floorDownButton) {
    const showDown = currentFloorLevel === 2;
    floorDownButton.classList.toggle('hidden', !showDown);
    floorDownButton.classList.toggle('flex', showDown);
  }
}

// 3. Inisialisasi Kontrol Hybrid Bangunan (Zoom FOV, Pion 3D, Lantai 1/2, & Jejak Langkah Tap-to-Go)
const controls = setupControls({
  camera: buildingCamera,
  domElement: renderer.domElement,
  tapMarker,
  isBlockedByUI: isBuildingInputBlocked,
  onModeChange: syncViewModeUI,
  onFloorChange(floor) {
    syncFloorUI(floor);
    syncHouseVisualsAndHUD();
  },
  onSpawnStepTrail: spawnStepTrail,
  onClearStepTrail: clearStepTrail,
  onUpdatePlayerPosition: setPlayerPionPosition,
});

// 4. Inisialisasi Raycaster Bangunan (rak, gerbang, & 2 portal benda langit)
const buildingRaycaster = setupRaycaster({
  camera: buildingCamera,
  domElement: renderer.domElement,
  interactiveObjects,
  walkableObjects,
  obstacleObjects,
  isBlockedByUI: isBuildingInputBlocked,
  onSelectSlot(slotId) {
    openModalRak({
      slotId,
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      currentUser,
      initialPersonalPins: getCachedUserPins(currentUser?.uid),
      loadPersonalPins: () => loadUserPinsOnce(currentUser),
      async onAddLink(targetSlotId, payload) {
        const updated = await addLinkToHouseSlot(currentHouse, targetSlotId, payload);
        currentHouse = updated;
        return updated;
      },
      async onDeleteLink(targetSlotId, linkKey) {
        const updated = await deleteLinkFromHouseSlot(currentHouse, targetSlotId, linkKey);
        currentHouse = updated;
        return updated;
      },
      async onAddPersonalPin(pinPayload) {
        return addUserPersonalPin(currentUser, pinPayload);
      },
      async onDeletePersonalPin(pinId) {
        return deleteUserPersonalPin(currentUser, pinId);
      },
    });
  },
  onSelectGerbang() {
    openModalGerbang({
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      async onSaveGerbang(payload) {
        const updated = await updateHouseGerbang(currentHouse, payload);
        currentHouse = updated;
        return updated;
      },
    });
  },
  onSelectLangit(portalId) {
    openModalLangit({
      portalId,
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      async onSavePortal(targetPortalId, payload) {
        const updated = await updateHousePortalLangit(currentHouse, targetPortalId, payload);
        currentHouse = updated;
        updateCelestialLabels(updated.portalLangit);
        showToast('Portal benda langit berhasil diperbarui!', 'success');
        return updated;
      },
      onVisitSlug: (slug) => navigateToHouseSlug(slug, { pushReturnHistory: true }),
      onOpenJelajah: openJelajahModal,
    });
  },
  onSelectHorizon(portalId) {
    openModalHorizon({
      portalId,
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      async onSaveHorizon(targetPortalId, payload) {
        const updated = await updateHousePortalHorizon(currentHouse, targetPortalId, payload);
        currentHouse = updated;
        updateHorizonLabels(updated.portalHorizon);
        showToast('Tautan portal horizon berhasil diverifikasi & disimpan!', 'success');
        return updated;
      },
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
    });
  },
  onSelectReturn() {
    navigateReturnFromTheme();
  },
  onSelectVertical(actionId) {
    if (actionId === 'naik-lantai2') {
      controls.goToFloor(2);
      showToast('⬆️ Meluncur naik ke Lantai 2 (Loteng)...', 'info');
    } else if (actionId === 'turun-lantai1') {
      controls.goToFloor(1);
      showToast('⬇️ Turun kembali ke Lantai 1.', 'info');
    }
  },
  onSelectRoom(roomId) {
    const ownerMode = isCurrentUserOwner();
    const privacy = getEffectiveRoomPrivacy(currentHouse, roomId);

    // Pengunjung non-pemilik tidak boleh membuka kamar privat & 0 baca ke sub-koleksi privat
    if (privacy === 'private' && !ownerMode) {
      showToast(
        '🔒 Kamar ini bersifat privat dan terkunci. Hanya pemilik rumah yang dapat membukanya.',
        'info'
      );
      return;
    }

    openModalRak({
      slotId: roomId,
      house: currentHouse,
      isOwner: ownerMode,
      isRoom: true,
      roomPrivacy: privacy,
      currentUser,
      initialPersonalPins: getCachedUserPins(currentUser?.uid),
      loadPersonalPins: () => loadUserPinsOnce(currentUser),
      async loadPrivateLinks(targetRoomId) {
        return fetchPrivateRoomLinks(currentHouse, targetRoomId, currentUser);
      },
      async onAddLink(targetSlotId, payload, { isPrivate } = {}) {
        if (isPrivate) {
          return addLinkToPrivateRoom(currentHouse, targetSlotId, payload, currentUser);
        }
        const updated = await addLinkToHouseSlot(currentHouse, targetSlotId, payload);
        currentHouse = updated;
        return updated;
      },
      async onDeleteLink(targetSlotId, linkKey, { isPrivate } = {}) {
        if (isPrivate) {
          return deleteLinkFromPrivateRoom(currentHouse, targetSlotId, linkKey, currentUser);
        }
        const updated = await deleteLinkFromHouseSlot(currentHouse, targetSlotId, linkKey);
        currentHouse = updated;
        return updated;
      },
      async onTogglePrivacy(targetRoomId, nextPrivacy) {
        const result = await updateHouseRoomPrivacy(
          currentHouse,
          targetRoomId,
          nextPrivacy,
          currentUser
        );
        currentHouse = result.house;
        updateRoomDoors(currentHouse.roomPrivacy, isCurrentUserOwner());
        showToast(
          nextPrivacy === 'private'
            ? '🔒 Pintu kamar dikunci (Privat) & tautan dipindahkan ke brankas private_rooms.'
            : '🔓 Pintu kamar dibuka untuk umum (Publik).',
          'success'
        );
        return result;
      },
      async onAddPersonalPin(pinPayload) {
        return addUserPersonalPin(currentUser, pinPayload);
      },
      async onDeletePersonalPin(pinId) {
        return deleteUserPersonalPin(currentUser, pinId);
      },
    });
  },
  onTapFloor(point) {
    controls.moveTo(point);
  },
  onInteriorBlocked(label) {
    showToast(`Masuk ke dalam bangunan terlebih dahulu untuk mengakses ${label}.`, 'info');
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik untuk membuka: ${label}` : null);
  },
});

// 5. Inisialisasi Bar Autentikasi Opsional, Manajemen Rumah & Tombol Atur Tampilan
const authBar = initAuthBar({
  container: authBarContainer,
  getCurrentHouse: () => currentHouse,
  isCurrentUserOwner,
  onAuthStateChange(user) {
    if (!user) {
      clearUserProfileCache();
    }
    if (!user || user.uid !== currentUser?.uid) {
      clearPrivateRoomsCache();
      clearUserPinsCache();
    }
    currentUser = user;
    if (user) {
      // Muat dokumen tunggal `user_pins/{uid}` maksimal 1x per sesi lalu simpan di cache memori
      loadUserPinsOnce(user).catch(() => {
        // Abaikan diam-diam saat awal login bila rules user_pins belum dipasang
      });
    }
    const urlSlug = getSlugFromUrl();
    if (user && urlSlug && currentHouse.isDemo) {
      loadHouseFromUrl();
      return;
    }
    syncHouseVisualsAndHUD();
    maybeUpgradeLegacyPublicFlag();
  },
  onHouseCreated(createdHouse) {
    currentHouse = createdHouse;
    demoThemeOverride = '';
    activeTerritoryId = 'rumah';
    activeStage = 'building';
    const nextUrl = `${window.location.pathname}?rumah=${encodeURIComponent(createdHouse.slug)}`;
    window.history.pushState({ slug: createdHouse.slug, demoTema: '' }, '', nextUrl);
    controls.resetPosition();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
  },
  onHouseRenamed(updatedHouse) {
    if (!currentHouse.isDemo && currentHouse.slug === updatedHouse.slug) {
      currentHouse = updatedHouse;
      syncHouseVisualsAndHUD();
    }
  },
  onHouseDeleted(deletedHouse, remainingHouses) {
    returnRouteStack = returnRouteStack.filter((item) => item?.slug !== deletedHouse.slug);
    const deletedIsCurrent = !currentHouse.isDemo && currentHouse.slug === deletedHouse.slug;

    if (deletedIsCurrent) {
      if (Array.isArray(remainingHouses) && remainingHouses.length > 0) {
        const nextHouse = remainingHouses[0];
        navigateToHouseSlug(nextHouse.slug);
        showToast(
          `Rumah "${deletedHouse.name}" telah dihapus. Dialihkan ke "${nextHouse.name}".`,
          'info'
        );
      } else {
        const nextUrl = buildRouteUrl({ slug: '', demoTema: '' });
        window.history.pushState({ slug: '', demoTema: '' }, '', nextUrl);
        demoThemeOverride = '';
        activeTerritoryId = 'rumah';
        activeStage = 'building';
        setHoverHintText(null);
        controls.resetPosition();
        loadHouseFromUrl();
        showToast(`Rumah "${deletedHouse.name}" telah dihapus. Dialihkan ke Rumah Demo.`, 'info');
      }
      return;
    }

    authBar.refreshUI();
    showToast(`Rumah "${deletedHouse.name}" berhasil dihapus.`, 'success');
  },
  onNavigateToSlug: navigateToHouseSlug,
  onOpenTema() {
    if (!isCurrentUserOwner()) return;
    openModalTema({
      house: currentHouse,
      async onUpdateName(newName) {
        const updated = await updateHouseName(currentHouse, newName);
        currentHouse = updated;
        syncHouseVisualsAndHUD();
        authBar.syncUpdatedHouse(updated);
        showToast(`Judul rumah diperbarui menjadi "${updated.name}"!`, 'success');
        return updated;
      },
      async onSaveTema(payload) {
        const updated = await updateHouseTheme(currentHouse, payload);
        currentHouse = updated;
        demoThemeOverride = '';
        syncHouseVisualsAndHUD();
        authBar.syncUpdatedHouse(updated);
        showToast('Tema lingkungan & tampilan rumah berhasil diperbarui!', 'success');
        return updated;
      },
    });
  },
  onOpenAdminPanel() {
    openModalAdmin({
      user: currentUser,
      userHouses: authBar.getUserHouses(),
      onHouseCreated(createdHouse) {
        authBar.addHouseToCache(createdHouse);
        currentHouse = createdHouse;
        demoThemeOverride = '';
        activeTerritoryId = 'rumah';
        activeStage = 'building';
        const nextUrl = `${window.location.pathname}?rumah=${encodeURIComponent(createdHouse.slug)}`;
        window.history.pushState({ slug: createdHouse.slug, demoTema: '' }, '', nextUrl);
        controls.resetPosition();
        syncHouseVisualsAndHUD();
        authBar.refreshUI();
      },
      onUserTierUpdated() {
        authBar.refreshUI();
      },
      onToast: showToast,
    });
  },
  onToast: showToast,
});

// 6. Event Tombol HUD (Peta Pulau, Jelajah Publik, Mode Atas, Reset, Fokus, Fullscreen)
function setHudHidden(hidden) {
  isHudHidden = Boolean(hidden);
  document.body.classList.toggle('hud-hidden', isHudHidden);

  hudPanels.forEach((panel) => {
    panel.inert = isHudHidden;
    panel.setAttribute('aria-hidden', String(isHudHidden));
  });

  if (toggleHudButton) {
    toggleHudButton.setAttribute('aria-pressed', String(isHudHidden));
    toggleHudButton.setAttribute(
      'aria-label',
      isHudHidden ? 'Tampilkan kembali HUD' : 'Sembunyikan HUD (Mode Fokus)'
    );
    toggleHudButton.title = isHudHidden
      ? 'Tampilkan kembali seluruh panel HUD'
      : 'Mode Fokus — Sembunyikan seluruh panel HUD';
    toggleHudButton.classList.toggle('opacity-70', isHudHidden);
    toggleHudButton.classList.toggle('hover:opacity-100', isHudHidden);
    toggleHudButton.classList.toggle('min-w-10', isHudHidden);
  }

  if (toggleHudIcon) {
    toggleHudIcon.innerHTML = isHudHidden ? ICON_EYE_OFF : ICON_EYE_OPEN;
  }

  if (toggleHudLabel) {
    toggleHudLabel.classList.toggle('hidden', isHudHidden);
  }
}

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function isFullscreenSupported() {
  const el = document.documentElement;
  const enabled =
    document.fullscreenEnabled ??
    document.webkitFullscreenEnabled ??
    document.mozFullScreenEnabled ??
    document.msFullscreenEnabled;
  if (enabled === false) return false;
  return Boolean(
    el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen
  );
}

function syncFullscreenUI() {
  if (!toggleFullscreenButton) return;
  const supported = isFullscreenSupported();
  const isFullscreen = Boolean(getFullscreenElement());

  toggleFullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  toggleFullscreenButton.setAttribute(
    'aria-label',
    isFullscreen ? 'Keluar dari Layar Penuh' : 'Aktifkan Layar Penuh'
  );
  toggleFullscreenButton.title = !supported
    ? 'Fullscreen tidak didukung browser ini (gunakan Mode Fokus)'
    : isFullscreen
      ? 'Keluar dari Layar Penuh'
      : 'Layar Penuh (Fullscreen)';
  toggleFullscreenButton.classList.toggle('opacity-65', !supported);

  if (fullscreenIcon) {
    fullscreenIcon.innerHTML = isFullscreen ? ICON_FULLSCREEN_EXIT : ICON_FULLSCREEN_ENTER;
  }

  if (fullscreenLabel) {
    fullscreenLabel.textContent = isFullscreen ? 'Keluar' : 'Layar Penuh';
  }
}

async function toggleFullscreen() {
  if (!isFullscreenSupported()) {
    showToast(
      'Browser HP ini belum mendukung Fullscreen otomatis. Gunakan tombol Fokus (ikon mata) atau "Tambahkan ke Layar Utama".',
      'info'
    );
    return;
  }

  try {
    if (getFullscreenElement()) {
      const exitFn =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (exitFn) {
        await exitFn.call(document);
      }
    } else {
      const el = document.documentElement;
      const reqFn =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;
      if (reqFn) {
        await reqFn.call(el);
      }
    }
  } catch {
    showToast(
      'Mode Fullscreen dibatasi oleh browser perangkat ini. Gunakan Mode Fokus untuk layar bersih.',
      'info'
    );
  } finally {
    syncFullscreenUI();
  }
}

toggleHudButton?.addEventListener('click', () => {
  const nextHidden = !isHudHidden;
  setHudHidden(nextHidden);
  if (nextHidden) {
    showToast('Mode Fokus aktif — ketuk ikon mata di pojok kiri bawah untuk menampilkan HUD.', 'info');
  }
});

toggleFullscreenButton?.addEventListener('click', () => {
  toggleFullscreen();
});

const handleFullscreenChange = () => {
  syncFullscreenUI();
  window.dispatchEvent(new Event('resize'));
};

document.addEventListener('fullscreenchange', handleFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
syncFullscreenUI();

toggleIslandButton?.addEventListener('click', () => {
  setActiveStage(activeStage === 'island' ? 'building' : 'island');
});

openNusantaraButton?.addEventListener('click', () => {
  openNusantaraModal();
});

islandNusantaraButton?.addEventListener('click', () => {
  openNusantaraModal();
});

openJelajahButton?.addEventListener('click', () => {
  openJelajahModal();
});

returnThemeButton?.addEventListener('click', () => {
  navigateReturnFromTheme();
});

toggleViewButton?.addEventListener('click', () => {
  controls.toggleViewMode();
});

floorDownButton?.addEventListener('click', () => {
  controls.goToFloor(1);
  showToast('⬇️ Turun kembali ke Lantai 1.', 'info');
});

buildingZoomInButton?.addEventListener('click', () => {
  controls.zoomIn();
});

buildingZoomOutButton?.addEventListener('click', () => {
  controls.zoomOut();
});

resetButton?.addEventListener('click', () => {
  controls.resetPosition();
});

resetIslandButton?.addEventListener('click', () => {
  island.resetOrbit();
});

islandZoomInButton?.addEventListener('click', () => {
  island.zoomIn();
});

islandZoomOutButton?.addEventListener('click', () => {
  island.zoomOut();
});

window.addEventListener('popstate', () => {
  loadHouseFromUrl();
});

// Muat rumah berdasarkan ?rumah=<slug> (tanpa mewajibkan login)
loadHouseFromUrl();

// 7. Render Loop Utama (1 WebGLRenderer merender scene aktif)
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  if (activeStage === 'island') {
    island.update(elapsed, delta);
    renderer.render(island.scene, island.camera);
  } else {
    controls.update(delta);
    updateBuildingVisuals(elapsed, delta);
    renderer.render(buildingScene, buildingCamera);
  }
}

animate();
