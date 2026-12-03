/**
 * Entry point Rumah Memori 3D (Tahap 5: Identitas Visual Otomatis,
 * Personalisasi Ringan Pemilik, Integrasi Firebase, & Dynamic Quota Control).
 */

import './style.css';
import * as THREE from 'three';
import { createHouseScene } from './engine/scene.js';
import { setupControls } from './engine/controls.js';
import { setupRaycaster } from './engine/raycaster.js';
import { resolveHouseIdentity } from './engine/identity.js';
import { openModalRak, isModalRakOpen } from './ui/modal-rak.js';
import { openModalGerbang, isModalGerbangOpen } from './ui/modal-gerbang.js';
import { openModalTema, isModalTemaOpen } from './ui/modal-tema.js';
import { initAuthBar, isCreateHouseDialogOpen } from './ui/auth-bar.js';
import {
  addLinkToHouseSlot,
  createDemoHouse,
  deleteLinkFromHouseSlot,
  fetchHouseBySlug,
  sanitizeSlug,
  updateHouseGerbang,
  updateHouseTheme,
} from './config/rumah-store.js';

const container = document.getElementById('scene-container');
const authBarContainer = document.getElementById('auth-bar-container');
const houseEmblemEl = document.getElementById('house-emblem');
const houseTitleEl = document.getElementById('house-title');
const houseSubtitleEl = document.getElementById('house-subtitle');
const houseStatusDotEl = document.getElementById('house-status-dot');
const toastBannerEl = document.getElementById('toast-banner');
const resetButton = document.getElementById('btn-reset-pos');
const toggleViewButton = document.getElementById('btn-toggle-view');
const toggleViewIcon = document.getElementById('btn-toggle-view-icon');
const toggleViewLabel = document.getElementById('btn-toggle-view-label');
const hoverHint = document.getElementById('hover-hint');

// State aplikasi terpusat
let currentUser = null;
let currentHouse = createDemoHouse();
let toastTimer = null;

const isModalOpen = () =>
  isModalRakOpen() ||
  isModalGerbangOpen() ||
  isModalTemaOpen() ||
  isCreateHouseDialogOpen();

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

// 1. Inisialisasi Dunia 3D Dasar (atap tetap solid utuh di semua mode)
const {
  scene,
  camera,
  renderer,
  walkableObjects,
  obstacleObjects,
  interactiveObjects,
  tapMarker,
  applyHouseTheme,
  updateVisuals,
} = createHouseScene(container);

/**
 * Menyinkronkan identitas visual 3D (warna tembok, langit/kabut, papan emblem)
 * dan tampilan HUD atas kiri berdasarkan state `currentHouse` saat ini.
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
  applyHouseTheme(identity);

  if (houseEmblemEl) {
    houseEmblemEl.textContent = identity.emblemEmoji;
  }

  const ownerMode = isCurrentUserOwner();
  houseTitleEl.textContent = identity.nama;

  if (currentHouse.isDemo) {
    houseSubtitleEl.textContent = 'Mode Baca • Data Demo Lokal';
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-amber-400';
    document.title = `${identity.emblemEmoji} ${identity.nama} — Rumah Memori 3D`;
  } else if (ownerMode) {
    houseSubtitleEl.textContent = `Mode Edit (Pemilik) • /?rumah=${currentHouse.slug}`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-emerald-400';
    document.title = `${identity.emblemEmoji} ${identity.nama} — Rumah Memori 3D`;
  } else {
    houseSubtitleEl.textContent = `Mode Baca (Publik) • ${currentHouse.ownerName}`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-sky-400';
    document.title = `${identity.emblemEmoji} ${identity.nama} — Rumah Memori 3D`;
  }
}

function getSlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeSlug(params.get('rumah') || '');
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

// 2. Inisialisasi Kontrol Hybrid (Natural Game Look, Tap-to-Go, & Mode Atas/Drone)
const controls = setupControls({
  camera,
  domElement: renderer.domElement,
  tapMarker,
  isBlockedByUI: isModalOpen,
  onModeChange: syncViewModeUI,
});

// 3. Inisialisasi Raycaster Klik Objek (menghormati halangan dinding/atap & akses dalam ruangan)
setupRaycaster({
  camera,
  domElement: renderer.domElement,
  interactiveObjects,
  walkableObjects,
  obstacleObjects,
  isBlockedByUI: isModalOpen,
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
  onTapFloor(point) {
    controls.moveTo(point);
  },
  onInteriorBlocked(label) {
    showToast(`Masuk ke dalam rumah terlebih dahulu untuk mengakses ${label}.`, 'info');
  },
  onHoverChange(label) {
    if (!hoverHint) return;
    if (label) {
      hoverHint.textContent = `Klik untuk membuka: ${label}`;
      hoverHint.classList.remove('hidden');
    } else {
      hoverHint.classList.add('hidden');
    }
  },
});

// 4. Inisialisasi Bar Autentikasi Opsional, Manajemen Rumah & Tombol Atur Tampilan
const authBar = initAuthBar({
  container: authBarContainer,
  getCurrentHouse: () => currentHouse,
  isCurrentUserOwner,
  onAuthStateChange(user) {
    currentUser = user;
    syncHouseVisualsAndHUD();
  },
  onHouseCreated(createdHouse) {
    currentHouse = createdHouse;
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
        showToast('Tampilan rumah berhasil diperbarui!', 'success');
        return updated;
      },
    });
  },
  onToast: showToast,
});

// 5. Tombol Kontrol Cepat & Routing URL
toggleViewButton?.addEventListener('click', () => {
  controls.toggleViewMode();
});

resetButton?.addEventListener('click', () => {
  controls.resetPosition();
});

window.addEventListener('popstate', () => {
  loadHouseFromUrl();
});

// Muat rumah berdasarkan ?rumah=<slug> (tanpa mewajibkan login)
loadHouseFromUrl();

// 6. Render Loop Utama
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.elapsedTime;

  controls.update(delta);
  updateVisuals(elapsed);
  renderer.render(scene, camera);
}

animate();
