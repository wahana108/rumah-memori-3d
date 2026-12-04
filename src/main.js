/**
 * Entry point Rumah Memori 3D (Tahap 6: Peta Pulau 3D dengan 4 Teritori Tetap,
 * Transisi Pulau <-> Bangunan, Menu Jelajah Publik Hemat Kuota, & Firebase).
 */

import './style.css';
import * as THREE from 'three';
import { createHouseScene } from './engine/scene.js';
import { createIslandScene } from './engine/island-scene.js';
import { setupControls } from './engine/controls.js';
import { setupRaycaster } from './engine/raycaster.js';
import { resolveHouseIdentity } from './engine/identity.js';
import { getTerritoryConfig } from './config/territories.js';
import { openModalRak, isModalRakOpen } from './ui/modal-rak.js';
import { openModalGerbang, isModalGerbangOpen } from './ui/modal-gerbang.js';
import { openModalTema, isModalTemaOpen } from './ui/modal-tema.js';
import { openModalLangit, isModalLangitOpen } from './ui/modal-langit.js';
import {
  openModalJelajah,
  openNeighborIslandModal,
  isModalJelajahOpen,
} from './ui/modal-jelajah.js';
import { initAuthBar, isCreateHouseDialogOpen } from './ui/auth-bar.js';
import {
  addLinkToHouseSlot,
  createDemoHouse,
  deleteLinkFromHouseSlot,
  ensureLegacyHousePublic,
  fetchHouseBySlug,
  sanitizeSlug,
  updateHouseGerbang,
  updateHousePortalLangit,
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
const openJelajahButton = document.getElementById('btn-open-jelajah');

const buildingControlsBar = document.getElementById('building-controls-bar');
const islandControlsBar = document.getElementById('island-controls-bar');
const resetButton = document.getElementById('btn-reset-pos');
const resetIslandButton = document.getElementById('btn-reset-island');
const buildingZoomInButton = document.getElementById('btn-building-zoom-in');
const buildingZoomOutButton = document.getElementById('btn-building-zoom-out');
const islandZoomInButton = document.getElementById('btn-island-zoom-in');
const islandZoomOutButton = document.getElementById('btn-island-zoom-out');
const toggleViewButton = document.getElementById('btn-toggle-view');
const toggleViewIcon = document.getElementById('btn-toggle-view-icon');
const toggleViewLabel = document.getElementById('btn-toggle-view-label');

// State aplikasi terpusat
let currentUser = null;
let currentHouse = createDemoHouse();
let activeStage = 'building'; // 'building' | 'island'
let activeTerritoryId = 'rumah'; // 'rumah' | 'sekolah' | 'taman' | 'bengkel'
let toastTimer = null;

const isModalOpen = () =>
  isModalRakOpen() ||
  isModalGerbangOpen() ||
  isModalTemaOpen() ||
  isModalLangitOpen() ||
  isModalJelajahOpen() ||
  isCreateHouseDialogOpen();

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
    'border-slate-700/80',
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
    toastBannerEl.classList.add('border-slate-700/80', 'text-slate-100');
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
  applyHouseTheme,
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
        'border-teal-400/50',
        'bg-slate-900/85',
        'text-teal-200',
        'hover:bg-slate-800',
        'hover:text-white'
      );
      toggleIslandButton.classList.add(
        'border-teal-300',
        'bg-teal-400',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
    } else {
      if (toggleIslandIcon) toggleIslandIcon.textContent = '🏝️';
      if (toggleIslandLabel) toggleIslandLabel.textContent = 'Peta Pulau';
      toggleIslandButton.classList.remove(
        'border-teal-300',
        'bg-teal-400',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
      toggleIslandButton.classList.add(
        'border-teal-400/50',
        'bg-slate-900/85',
        'text-teal-200',
        'hover:bg-slate-800',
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
      ? '<p><strong class="text-white">Peta Pulau:</strong> Drag untuk putar • Scroll / Cubit 2 jari / +/- untuk zoom</p><p><strong class="text-white">4 Teritori Tetap:</strong> Klik salah satu bangunan untuk masuk</p>'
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

  applyHouseTheme(identity, activeTerritoryId, currentHouse.portalLangit);
  island.applyIslandTheme(identity);

  if (houseEmblemEl) {
    houseEmblemEl.textContent =
      activeStage === 'island'
        ? '🏝️'
        : activeTerritoryId === 'rumah'
          ? identity.emblemEmoji
          : territory.emoji;
  }

  const ownerMode = isCurrentUserOwner();
  houseTitleEl.textContent = identity.nama;

  const locLabel =
    activeStage === 'island' ? 'Peta Pulau (4 Teritori)' : territory.name;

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

  if (!slug) {
    currentHouse = createDemoHouse();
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

    currentHouse = createDemoHouse();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(`Rumah "${slug}" tidak ditemukan. Menampilkan Rumah Demo.`, 'error');
  } catch (err) {
    currentHouse = createDemoHouse();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(
      err?.message || 'Gagal memuat data rumah dari Firestore. Menampilkan Rumah Demo.',
      'error'
    );
  }
}

function navigateToHouseSlug(slug) {
  const cleanSlug = sanitizeSlug(slug);
  const nextUrl = cleanSlug
    ? `${window.location.pathname}?rumah=${encodeURIComponent(cleanSlug)}`
    : window.location.pathname;
  window.history.pushState({ slug: cleanSlug }, '', nextUrl);
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  controls.resetPosition();
  loadHouseFromUrl();
}

function syncViewModeUI(mode) {
  const isDrone = mode === 'drone';
  if (!toggleViewButton) return;
  toggleViewButton.setAttribute('aria-pressed', String(isDrone));

  if (isDrone) {
    if (toggleViewIcon) toggleViewIcon.textContent = '🚶';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Jalan';
    toggleViewButton.classList.remove(
      'border-emerald-400/40',
      'bg-slate-900/85',
      'text-emerald-200',
      'hover:bg-slate-800',
      'hover:text-white'
    );
    toggleViewButton.classList.add(
      'border-emerald-300',
      'bg-emerald-500',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
  } else {
    if (toggleViewIcon) toggleViewIcon.textContent = '🛰️';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Atas';
    toggleViewButton.classList.remove(
      'border-emerald-300',
      'bg-emerald-500',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
    toggleViewButton.classList.add(
      'border-emerald-400/40',
      'bg-slate-900/85',
      'text-emerald-200',
      'hover:bg-slate-800',
      'hover:text-white'
    );
  }
}

// 3. Inisialisasi Kontrol Hybrid Bangunan (Zoom FOV, Pion 3D, & Jejak Langkah Tap-to-Go)
const controls = setupControls({
  camera: buildingCamera,
  domElement: renderer.domElement,
  tapMarker,
  isBlockedByUI: isBuildingInputBlocked,
  onModeChange: syncViewModeUI,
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
      onVisitSlug: navigateToHouseSlug,
      onOpenJelajah: openJelajahModal,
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
    currentUser = user;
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
    activeTerritoryId = 'rumah';
    const nextUrl = `${window.location.pathname}?rumah=${encodeURIComponent(createdHouse.slug)}`;
    window.history.pushState({ slug: createdHouse.slug }, '', nextUrl);
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
  },
  onNavigateToSlug: navigateToHouseSlug,
  onOpenTema() {
    if (!isCurrentUserOwner()) return;
    openModalTema({
      house: currentHouse,
      async onSaveTema(payload) {
        const updated = await updateHouseTheme(currentHouse, payload);
        currentHouse = updated;
        syncHouseVisualsAndHUD();
        authBar.refreshUI();
        showToast('Tampilan rumah & pulau berhasil diperbarui!', 'success');
        return updated;
      },
    });
  },
  onToast: showToast,
});

// 6. Event Tombol HUD (Peta Pulau, Jelajah Publik, Mode Atas, Reset)
toggleIslandButton?.addEventListener('click', () => {
  setActiveStage(activeStage === 'island' ? 'building' : 'island');
});

openJelajahButton?.addEventListener('click', () => {
  openJelajahModal();
});

toggleViewButton?.addEventListener('click', () => {
  controls.toggleViewMode();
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
