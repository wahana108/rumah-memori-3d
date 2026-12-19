/**
 * Komponen Bar Autentikasi Opsional, Manajemen Multi-Rumah & Tier (Pojok Kanan Atas).
 *
 * - Belum login: Tombol "Login Google" (opsional; pengunjung tetap bebas
 *   menjelajahi rumah publik tanpa login).
 * - Sudah login: Foto/nama mini user (+ badge Tier jika Admin/Supporter/Patron),
 *   tombol "🏡 Rumah Saya" (daftar semua rumah milik akun + 1-klik pindah + "+ Buat Rumah Baru"
 *   dengan pilihan `slug` & `themeId` sesuai kuota Tier), tombol "🎨 Atur Tampilan"
 *   saat sedang berada di rumah sendiri, serta tombol Logout.
 */

import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase.js';
import {
  LIMITS,
  getAdminEmailSet,
  getUserPrimaryEmail,
  isAdminEmail,
  resolveUserTier,
} from '../config/limits.js';
import {
  clearUserProfileCache,
  createUserHouse,
  deleteUserHouse,
  fetchUserHouses,
  generateSuggestedSlug,
  sanitizeSlug,
  syncUserProfileOnce,
  updateHouseName,
} from '../config/rumah-store.js';
import { resolveHouseIdentity } from '../engine/identity.js';
import {
  DEFAULT_THEME_ID,
  ENVIRONMENT_THEMES,
  getThemeConfig,
  normalizeThemeId,
} from '../engine/themes.js';
import {
  DEFAULT_WALL_PATTERN,
  WALL_PATTERNS,
  normalizeWallPattern,
} from '../engine/wall-textures.js';
import {
  DEFAULT_HORIZON_THEME,
  HORIZON_THEMES,
  normalizeHorizonTheme,
} from '../engine/horizon-ring.js';
import {
  getDefaultHouseModel,
  getHouseModelsForTheme,
  resolveHouseModel,
} from '../config/house-models.js';
import { MAX_MURAL_URL_LENGTH } from '../config/rumah-store.js';

let createDialogEl = null;
let myHousesDialogEl = null;
let deleteHouseDialogEl = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getShortName(displayName) {
  const clean = String(displayName || 'Pengguna').trim();
  return clean.split(/\s+/)[0] || 'Pengguna';
}

function getInitials(displayName) {
  const parts = String(displayName || 'U')
    .trim()
    .split(/\s+/);
  return (parts[0]?.[0] || 'U').toUpperCase();
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function ensureCreateDialog() {
  if (createDialogEl) return createDialogEl;

  createDialogEl = document.createElement('dialog');
  createDialogEl.id = 'modal-buat-rumah';
  createDialogEl.setAttribute('aria-labelledby', 'modal-buat-rumah-title');
  createDialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-emerald-500/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  createDialogEl.addEventListener('click', (e) => {
    if (e.target === createDialogEl) {
      createDialogEl.close();
    }
  });

  document.body.appendChild(createDialogEl);
  return createDialogEl;
}

function ensureMyHousesDialog() {
  if (myHousesDialogEl) return myHousesDialogEl;

  myHousesDialogEl = document.createElement('dialog');
  myHousesDialogEl.id = 'modal-rumah-saya';
  myHousesDialogEl.setAttribute('aria-labelledby', 'modal-rumah-saya-title');
  myHousesDialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-emerald-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  myHousesDialogEl.addEventListener('click', (e) => {
    if (e.target === myHousesDialogEl) {
      myHousesDialogEl.close();
    }
  });

  document.body.appendChild(myHousesDialogEl);
  return myHousesDialogEl;
}

function ensureDeleteHouseDialog() {
  if (deleteHouseDialogEl) return deleteHouseDialogEl;

  deleteHouseDialogEl = document.createElement('dialog');
  deleteHouseDialogEl.id = 'modal-hapus-rumah';
  deleteHouseDialogEl.setAttribute('aria-labelledby', 'modal-hapus-rumah-title');
  deleteHouseDialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-rose-500/45 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

  deleteHouseDialogEl.addEventListener('click', (e) => {
    if (e.target === deleteHouseDialogEl) {
      deleteHouseDialogEl.close();
    }
  });

  document.body.appendChild(deleteHouseDialogEl);
  return deleteHouseDialogEl;
}

export function isCreateHouseDialogOpen() {
  return Boolean(createDialogEl?.open || myHousesDialogEl?.open || deleteHouseDialogEl?.open);
}

/**
 * Menginisialisasi Auth Bar opsional & manajemen Multi-Rumah berbasis Tier.
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {() => object | null} options.getCurrentHouse
 * @param {() => boolean} [options.isCurrentUserOwner]
 * @param {(user: import('firebase/auth').User | null, userHouses: object[]) => void} options.onAuthStateChange
 * @param {(house: object) => void} options.onHouseCreated
 * @param {(house: object) => void} [options.onHouseRenamed]
 * @param {(deletedHouse: object, remainingHouses: object[]) => void} [options.onHouseDeleted]
 * @param {(slug: string) => void} options.onNavigateToSlug
 * @param {() => void} [options.onOpenTema]
 * @param {() => void} [options.onOpenAdminPanel]
 * @param {(message: string, tone?: 'info' | 'success' | 'error') => void} options.onToast
 */
export function initAuthBar({
  container,
  getCurrentHouse,
  isCurrentUserOwner = () => false,
  onAuthStateChange,
  onHouseCreated,
  onHouseRenamed = () => {},
  onHouseDeleted = () => {},
  onNavigateToSlug,
  onOpenTema = () => {},
  onOpenAdminPanel = () => {},
  onToast = () => {},
}) {
  let currentUser = null;
  let userHouses = [];
  let isBusy = false;

  function getActiveTier() {
    return resolveUserTier(currentUser);
  }

  function openCreateHouseModal() {
    if (!currentUser) return;
    const tier = getActiveTier();
    if (userHouses.length >= tier.maxHouses) {
      onToast(
        `Kuota Tier ${tier.label} tercapai (${userHouses.length} / ${tier.maxHouses} rumah).`,
        'info'
      );
      return;
    }

    const dialog = ensureCreateDialog();
    const houseIndexLabel = userHouses.length > 0 ? ` #${userHouses.length + 1}` : '';
    const defaultName = `Rumah Memori ${getShortName(currentUser.displayName)}${houseIndexLabel}`.slice(
      0,
      LIMITS.maxHouseNameLength
    );
    const defaultSlug = generateSuggestedSlug(currentUser.displayName);
    let selectedThemeId = DEFAULT_THEME_ID;
    let selectedHouseModel = getDefaultHouseModel(selectedThemeId);

    const buildModelOptionsHtml = (themeId, activeModelId) =>
      getHouseModelsForTheme(themeId)
        .map(
          (m) =>
            `<option value="${m.id}" ${m.id === activeModelId ? 'selected' : ''}>${escapeHtml(m.emoji)} ${escapeHtml(m.label)}</option>`
        )
        .join('');

    const themeOptions = ENVIRONMENT_THEMES.map(
      (item) =>
        `<option value="${item.id}">${escapeHtml(item.emoji)} ${escapeHtml(item.label)}</option>`
    ).join('');
    const wallPatternOptions = WALL_PATTERNS.map(
      (item) =>
        `<option value="${item.id}">${escapeHtml(item.emoji)} ${escapeHtml(item.label)}</option>`
    ).join('');
    const horizonThemeOptions = HORIZON_THEMES.map(
      (item) =>
        `<option value="${item.id}">${escapeHtml(item.emoji)} ${escapeHtml(item.label)}</option>`
    ).join('');

    dialog.innerHTML = `
      <form id="form-buat-rumah" class="flex max-h-[90dvh] flex-col overflow-hidden" novalidate>
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${tier.badgeClass}">
                Tier ${escapeHtml(tier.label)}
              </span>
              <span class="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                Kuota: ${userHouses.length} / ${tier.maxHouses} Rumah
              </span>
            </div>
            <h2 id="modal-buat-rumah-title" class="text-lg font-bold text-white">
              Buat Rumah Baru
            </h2>
            <p class="text-xs text-slate-400">
              Pilih nama, slug URL unik, dan tema lingkungan 3D untuk rumah baru Anda.
            </p>
          </div>
          <button
            type="button"
            data-close-create
            aria-label="Tutup form buat rumah"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4">
          <div class="space-y-1">
            <label for="input-house-name" class="block text-xs font-semibold text-slate-200">
              Nama Rumah <span class="font-normal text-slate-400">(maks. ${LIMITS.maxHouseNameLength} karakter)</span>
            </label>
            <input
              id="input-house-name"
              name="name"
              type="text"
              required
              maxlength="${LIMITS.maxHouseNameLength}"
              value="${escapeHtml(defaultName)}"
              placeholder="Contoh: Kapal Arsip Budi"
              class="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            />
          </div>

          <div class="space-y-1">
            <label for="input-house-slug" class="block text-xs font-semibold text-slate-200">
              Alamat Slug URL
            </label>
            <input
              id="input-house-slug"
              name="slug"
              type="text"
              required
              maxlength="40"
              value="${escapeHtml(defaultSlug)}"
              placeholder="contoh: rumah-budi"
              class="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 font-mono text-sm text-emerald-300 placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            />
            <p class="text-[11px] text-slate-400">
              Pratinjau tautan: <span id="slug-preview" class="font-mono text-sky-300">/?rumah=${escapeHtml(defaultSlug)}</span>
            </p>
          </div>

          <div class="space-y-1">
            <label for="select-create-theme" class="block text-xs font-semibold text-slate-200">
              Tema Lingkungan 3D
            </label>
            <select
              id="select-create-theme"
              name="themeId"
              class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            >
              ${themeOptions}
            </select>
            <p id="create-theme-desc" class="text-[11px] leading-snug text-slate-400">
              ${escapeHtml(getThemeConfig(selectedThemeId).description)}
            </p>
          </div>

          <div class="space-y-1">
            <div class="flex items-center justify-between gap-2">
              <label for="select-create-house-model" class="block text-xs font-semibold text-slate-200">
                Bentuk / Model Bangunan
              </label>
              <span id="create-house-model-count" class="text-[10px] text-emerald-300/90">
                ${getHouseModelsForTheme(selectedThemeId).length} Pilihan
              </span>
            </div>
            <select
              id="select-create-house-model"
              name="houseModel"
              class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            >
              ${buildModelOptionsHtml(selectedThemeId, selectedHouseModel)}
            </select>
            <p id="create-house-model-desc" class="text-[11px] leading-snug text-slate-400">
              ${escapeHtml(getHouseModelsForTheme(selectedThemeId)[0]?.description || '')}
            </p>
          </div>

          <!-- Personalisasi Corak Dinding, Horizon 360°, & Mural Opsional (Tema Standar) -->
          <div class="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/55 p-3">
            <div class="grid gap-2.5 sm:grid-cols-2">
              <div class="space-y-1">
                <label for="select-create-wall-pattern" class="block text-[11px] font-semibold text-slate-200">
                  Corak Dinding
                </label>
                <select
                  id="select-create-wall-pattern"
                  name="wallPattern"
                  class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                >
                  ${wallPatternOptions}
                </select>
              </div>
              <div class="space-y-1">
                <label for="select-create-horizon-theme" class="block text-[11px] font-semibold text-slate-200">
                  Pemandangan Sekitar (Horizon)
                </label>
                <select
                  id="select-create-horizon-theme"
                  name="horizonTheme"
                  class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                >
                  ${horizonThemeOptions}
                </select>
              </div>
            </div>
            <div class="space-y-1">
              <label for="input-create-mural-url" class="block text-[11px] font-semibold text-slate-200">
                🖼️ URL Gambar Mural Dinding <span class="font-normal text-slate-400">(Opsional, HTTPS)</span>
              </label>
              <input
                id="input-create-mural-url"
                name="muralUrl"
                type="url"
                maxlength="${MAX_MURAL_URL_LENGTH}"
                placeholder="https://... (kosong = corak bawaan)"
                class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
              />
              <p class="text-[10px] leading-snug text-slate-400">
                Otomatis kembali rapi ke corak dinding bawaan bila situs gambar memblokir CORS atau gagal dimuat.
              </p>
            </div>
          </div>

          <p id="create-house-error" class="hidden rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"></p>
        </div>

        <footer class="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <button
            type="button"
            data-close-create
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Batal
          </button>
          <button
            id="btn-submit-create-house"
            type="submit"
            class="cursor-pointer rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Buat Rumah
          </button>
        </footer>
      </form>
    `;

    const form = dialog.querySelector('#form-buat-rumah');
    const slugInput = dialog.querySelector('#input-house-slug');
    const slugPreview = dialog.querySelector('#slug-preview');
    const themeSelect = dialog.querySelector('#select-create-theme');
    const themeDescEl = dialog.querySelector('#create-theme-desc');
    const modelSelect = dialog.querySelector('#select-create-house-model');
    const modelDescEl = dialog.querySelector('#create-house-model-desc');
    const modelCountEl = dialog.querySelector('#create-house-model-count');
    const errorEl = dialog.querySelector('#create-house-error');
    const submitBtn = dialog.querySelector('#btn-submit-create-house');

    slugInput?.addEventListener('input', () => {
      const cleaned = sanitizeSlug(slugInput.value);
      if (slugPreview) {
        slugPreview.textContent = `/?rumah=${cleaned || '...'}`;
      }
    });

    themeSelect?.addEventListener('change', () => {
      selectedThemeId = normalizeThemeId(themeSelect.value);
      selectedHouseModel = getDefaultHouseModel(selectedThemeId);
      if (themeDescEl) {
        themeDescEl.textContent = getThemeConfig(selectedThemeId).description;
      }
      if (modelSelect) {
        modelSelect.innerHTML = buildModelOptionsHtml(selectedThemeId, selectedHouseModel);
        modelSelect.value = selectedHouseModel;
      }
      if (modelDescEl) {
        const models = getHouseModelsForTheme(selectedThemeId);
        modelDescEl.textContent = models[0]?.description || '';
      }
      if (modelCountEl) {
        const count = getHouseModelsForTheme(selectedThemeId).length;
        modelCountEl.textContent = count > 1 ? `${count} Pilihan` : 'Model Bawaan';
      }
    });

    modelSelect?.addEventListener('change', () => {
      selectedHouseModel = resolveHouseModel(selectedThemeId, modelSelect.value);
      if (modelDescEl) {
        const matched = getHouseModelsForTheme(selectedThemeId).find(
          (m) => m.id === selectedHouseModel
        );
        modelDescEl.textContent = matched?.description || '';
      }
    });

    dialog.querySelectorAll('[data-close-create]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser || !submitBtn) return;

      const formData = new FormData(form);
      const name = String(formData.get('name') || '');
      const slug = String(formData.get('slug') || '');
      const themeId = normalizeThemeId(String(formData.get('themeId') || selectedThemeId));
      const houseModel = resolveHouseModel(
        themeId,
        String(formData.get('houseModel') || selectedHouseModel)
      );
      const wallPattern = normalizeWallPattern(
        String(formData.get('wallPattern') || DEFAULT_WALL_PATTERN)
      );
      const horizonTheme = normalizeHorizonTheme(
        String(formData.get('horizonTheme') || DEFAULT_HORIZON_THEME)
      );
      const muralUrl = String(formData.get('muralUrl') || '').trim();

      if (errorEl) {
        errorEl.classList.add('hidden');
        errorEl.textContent = '';
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';

      try {
        const created = await createUserHouse(currentUser, {
          name,
          slug,
          themeId,
          houseModel,
          wallPattern,
          horizonTheme,
          muralUrl,
        });
        userHouses = [created, ...userHouses];
        dialog.close();
        render();
        onHouseCreated(created);
        const envCfg = getThemeConfig(created.themeId);
        onToast(`Rumah "${created.name}" (${envCfg.shortLabel}) berhasil dibuat!`, 'success');
      } catch (err) {
        if (errorEl) {
          errorEl.textContent = err?.message || 'Gagal membuat rumah di Firestore.';
          errorEl.classList.remove('hidden');
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Buat Rumah';
      }
    });

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  function openDeleteHouseConfirmModal(targetHouse) {
    if (!currentUser || !targetHouse || targetHouse.isDemo) return;
    if (targetHouse.ownerId && targetHouse.ownerId !== currentUser.uid) {
      onToast('Hanya pemilik rumah yang dapat menghapus rumah ini.', 'error');
      return;
    }

    const dialog = ensureDeleteHouseDialog();
    const identity = resolveHouseIdentity(targetHouse);
    const expectedSlug = String(targetHouse.slug || targetHouse.id || '').trim();
    let isDeleting = false;

    dialog.innerHTML = `
      <form id="form-hapus-rumah" class="flex max-h-[88dvh] flex-col" novalidate>
        <header class="flex items-start justify-between gap-3 border-b border-rose-500/25 bg-rose-950/25 px-5 py-4">
          <div class="space-y-1">
            <span class="inline-block rounded-full border border-rose-400/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
              ⚠️ Konfirmasi Keamanan
            </span>
            <h2 id="modal-hapus-rumah-title" class="text-lg font-bold text-white">
              🗑 Hapus Rumah Permanen
            </h2>
            <p class="text-xs text-slate-300">
              Tindakan ini tidak dapat dibatalkan. Seluruh tautan rak dan data kamar privat (<code class="font-mono text-rose-200">private_rooms</code>) di rumah ini juga akan dihapus.
            </p>
          </div>
          <button
            type="button"
            data-close-delete
            aria-label="Tutup dialog hapus rumah"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4">
          <div class="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3">
            <div class="flex items-center gap-2.5">
              <span class="text-xl" aria-hidden="true">${escapeHtml(identity.emblemEmoji)}</span>
              <div class="min-w-0">
                <div class="truncate text-sm font-bold text-white">${escapeHtml(identity.nama)}</div>
                <div class="truncate font-mono text-xs text-rose-300">/?rumah=${escapeHtml(expectedSlug)}</div>
              </div>
            </div>
          </div>

          <div class="space-y-1.5">
            <label for="input-confirm-delete-slug" class="block text-xs font-semibold text-slate-200">
              Ketik ulang slug rumah berikut untuk mengaktifkan tombol hapus:
            </label>
            <div class="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-mono text-xs font-bold text-rose-200 select-all">
              ${escapeHtml(expectedSlug)}
            </div>
            <input
              id="input-confirm-delete-slug"
              name="confirmSlug"
              type="text"
              autocomplete="off"
              spellcheck="false"
              placeholder="Ketik: ${escapeHtml(expectedSlug)}"
              class="w-full rounded-xl border border-slate-700 bg-slate-950/85 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-400/30"
            />
          </div>

          <p id="delete-house-error" class="hidden rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-2 text-xs text-rose-200" role="alert"></p>
        </div>

        <footer class="flex items-center justify-end gap-2.5 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <button
            type="button"
            data-close-delete
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Batal
          </button>
          <button
            id="btn-confirm-delete-house"
            type="submit"
            disabled
            class="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500 active:scale-95 disabled:cursor-not-allowed disabled:bg-rose-900/50 disabled:text-rose-300/60"
          >
            🗑 Hapus Rumah
          </button>
        </footer>
      </form>
    `;

    const form = dialog.querySelector('#form-hapus-rumah');
    const confirmInput = dialog.querySelector('#input-confirm-delete-slug');
    const confirmBtn = dialog.querySelector('#btn-confirm-delete-house');
    const errorEl = dialog.querySelector('#delete-house-error');

    const syncConfirmButtonState = () => {
      if (!confirmBtn || !confirmInput) return;
      const matches = confirmInput.value.trim() === expectedSlug;
      confirmBtn.disabled = isDeleting || !matches;
    };

    confirmInput?.addEventListener('input', syncConfirmButtonState);

    dialog.querySelectorAll('[data-close-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isDeleting) dialog.close();
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isDeleting || !confirmInput || confirmInput.value.trim() !== expectedSlug) return;

      isDeleting = true;
      if (errorEl) {
        errorEl.classList.add('hidden');
        errorEl.textContent = '';
      }
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Menghapus...';
      }

      try {
        await deleteUserHouse(targetHouse, currentUser);
        const wasCurrent =
          !getCurrentHouse?.()?.isDemo && getCurrentHouse?.()?.slug === targetHouse.slug;
        userHouses = userHouses.filter((h) => h.slug !== targetHouse.slug);

        dialog.close();
        if (wasCurrent && myHousesDialogEl?.open) {
          myHousesDialogEl.close();
        } else if (myHousesDialogEl?.open) {
          openMyHousesModal();
        }
        render();
        onHouseDeleted(targetHouse, [...userHouses]);
      } catch (err) {
        isDeleting = false;
        if (errorEl) {
          errorEl.textContent = err?.message || 'Gagal menghapus rumah dari Firestore.';
          errorEl.classList.remove('hidden');
        }
        if (confirmBtn) {
          confirmBtn.textContent = '🗑 Hapus Rumah';
        }
        syncConfirmButtonState();
      }
    });

    if (!dialog.open) {
      dialog.showModal();
    }
    confirmInput?.focus();
  }

  function openMyHousesModal() {
    if (!currentUser) return;
    const dialog = ensureMyHousesDialog();
    let editingSlug = null;
    let editingNameDraft = '';
    let editingError = '';
    let isRenaming = false;

    function renderMyHousesDialog() {
      const tier = getActiveTier();
      const currentHouse = getCurrentHouse?.();
      const canCreateMore = userHouses.length < tier.maxHouses;

      const listMarkup = userHouses
        .map((house) => {
          const identity = resolveHouseIdentity(house);
          const envTheme = getThemeConfig(house.themeId);
          const isCurrent = Boolean(!currentHouse?.isDemo && currentHouse?.slug === house.slug);
          const isOwned = Boolean(currentUser?.uid && house.ownerId === currentUser.uid);
          const isEditing = editingSlug === house.slug;

          return `
          <li class="flex flex-col gap-3 rounded-xl border p-3.5 transition ${
            isCurrent
              ? 'border-emerald-400/50 bg-emerald-500/10'
              : 'border-slate-700/80 bg-slate-800/70 hover:border-slate-500 hover:bg-slate-800'
          }">
            <!-- Baris 1: Identitas Rumah -->
            <div class="flex items-start gap-3">
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-600/80 text-xl"
                style="background: linear-gradient(135deg, ${identity.warnaLangit}40, #0f172a 75%);"
                aria-hidden="true"
              >
                ${escapeHtml(identity.emblemEmoji)}
              </div>
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span class="break-words text-sm font-bold leading-snug text-white">${escapeHtml(identity.nama)}</span>
                  <span class="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${envTheme.badgeClass}">
                    ${escapeHtml(envTheme.emoji)} ${escapeHtml(envTheme.shortLabel)}
                  </span>
                </div>
                <p class="break-all font-mono text-[11px] text-sky-300/90">/?rumah=${escapeHtml(house.slug)}</p>
              </div>
            </div>

            <!-- Baris 2: Baris Aksi -->
            <div class="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2.5">
              ${
                isCurrent
                  ? `<span class="inline-flex items-center rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
                      Aktif
                    </span>`
                  : `<button
                      type="button"
                      data-visit-my-slug="${escapeHtml(house.slug)}"
                      class="cursor-pointer rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
                    >
                      Masuk
                    </button>`
              }
              <button
                type="button"
                data-copy-my-slug="${escapeHtml(house.slug)}"
                title="Salin tautan rumah"
                class="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
              >
                Salin
              </button>
              ${
                isOwned
                  ? `<button
                      type="button"
                      data-rename-my-slug="${escapeHtml(house.slug)}"
                      title="Ubah nama tampilan rumah (slug tetap utuh)"
                      class="cursor-pointer rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25 active:scale-95"
                    >
                      ✏ Ubah Nama
                    </button>
                    <button
                      type="button"
                      data-delete-my-slug="${escapeHtml(house.slug)}"
                      title="Hapus rumah ini secara permanen"
                      class="cursor-pointer rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25 active:scale-95"
                    >
                      🗑 Hapus Rumah
                    </button>`
                  : ''
              }
            </div>

            ${
              isEditing
                ? `<form data-form-rename-slug="${escapeHtml(house.slug)}" class="flex flex-col gap-2 rounded-xl border border-amber-400/35 bg-slate-950/75 p-3" novalidate>
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <label for="input-inline-rename" class="min-w-0 text-[11px] font-semibold text-amber-200">
                        Ubah Judul Rumah <span class="font-normal text-slate-400">(slug <code class="font-mono text-sky-300">/?rumah=${escapeHtml(house.slug)}</code> tetap utuh)</span>
                      </label>
                      <span id="inline-rename-count" class="shrink-0 text-[10px] text-slate-400">
                        ${editingNameDraft.length} / ${LIMITS.maxHouseNameLength}
                      </span>
                    </div>
                    <div class="flex flex-col gap-2 sm:flex-row">
                      <input
                        id="input-inline-rename"
                        type="text"
                        required
                        maxlength="${LIMITS.maxHouseNameLength}"
                        value="${escapeHtml(editingNameDraft)}"
                        placeholder="Nama tampilan baru..."
                        class="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                      />
                      <div class="flex shrink-0 items-center justify-end gap-1.5">
                        <button
                          type="button"
                          data-cancel-rename
                          ${isRenaming ? 'disabled' : ''}
                          class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          ${isRenaming ? 'disabled' : ''}
                          class="cursor-pointer rounded-lg bg-amber-400 px-3.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-55"
                        >
                          ${isRenaming ? 'Menyimpan...' : 'Simpan'}
                        </button>
                      </div>
                    </div>
                    ${
                      editingError
                        ? `<p class="text-[11px] text-rose-300" role="alert">${escapeHtml(editingError)}</p>`
                        : ''
                    }
                  </form>`
                : ''
            }
          </li>`;
        })
        .join('');

      dialog.innerHTML = `
        <div class="flex max-h-[86dvh] flex-col">
          <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${tier.badgeClass}">
                  Tier ${escapeHtml(tier.label)}
                </span>
                <span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                  ${userHouses.length} / ${tier.maxHouses} Rumah${tier.customMaxHouses !== null ? ' (Custom)' : ''}
                </span>
                <span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                  Maks. ${tier.maxPersonalPins} Pin Pribadi
                </span>
              </div>
              <h2 id="modal-rumah-saya-title" class="text-lg font-bold tracking-tight text-white">
                🏡 Rumah Saya
              </h2>
              <p class="text-xs text-slate-400">
                Pindah antar rumah milik akun Anda, ubah judul tampilan, hapus rumah, atau buat rumah bertema baru.
              </p>
            </div>
            <button
              type="button"
              data-close-my-houses
              aria-label="Tutup daftar rumah saya"
              class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              ✕
            </button>
          </header>

          <div class="space-y-3 overflow-y-auto px-5 py-4">
            ${
              listMarkup
                ? `<ul class="space-y-2.5">${listMarkup}</ul>`
                : `<div class="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
                    Anda belum memiliki rumah sendiri. Klik tombol <strong>+ Buat Rumah Baru</strong> di bawah untuk memulai!
                  </div>`
            }

            ${
              !canCreateMore
                ? `<p class="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    Kuota rumah untuk Tier <strong>${escapeHtml(tier.label)}</strong> (${tier.maxHouses} rumah) telah terpenuhi. Anda tetap bisa menaruh hingga ${tier.maxPersonalPins} 📌 Pin Pribadi di rumah publik siapa saja.
                  </p>`
                : ''
            }
          </div>

          <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
            ${
              canCreateMore
                ? `<button
                    id="btn-my-houses-create"
                    type="button"
                    class="cursor-pointer rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
                  >
                    + Buat Rumah Baru
                  </button>`
                : `<span class="text-[11px] text-slate-400">Kuota penuh (${userHouses.length}/${tier.maxHouses})</span>`
            }
            <button
              type="button"
              data-close-my-houses
              class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
            >
              Tutup
            </button>
          </footer>
        </div>
      `;

      dialog.querySelectorAll('[data-close-my-houses]').forEach((btn) => {
        btn.addEventListener('click', () => dialog.close());
      });

      dialog.querySelector('#btn-my-houses-create')?.addEventListener('click', () => {
        dialog.close();
        openCreateHouseModal();
      });

      dialog.querySelectorAll('[data-visit-my-slug]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slug = btn.getAttribute('data-visit-my-slug');
          dialog.close();
          if (slug) {
            onNavigateToSlug(slug);
          }
        });
      });

      dialog.querySelectorAll('[data-copy-my-slug]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const slug = btn.getAttribute('data-copy-my-slug');
          if (!slug) return;
          const shareUrl = `${window.location.origin}/?rumah=${encodeURIComponent(slug)}`;
          try {
            await copyTextToClipboard(shareUrl);
            btn.textContent = 'Tersalin ✓';
            onToast(`Link rumah disalin: /?rumah=${slug}`, 'success');
            window.setTimeout(() => {
              if (btn.isConnected) btn.textContent = 'Salin';
            }, 1600);
          } catch {
            onToast(`Salin manual link ini: ${shareUrl}`, 'info');
          }
        });
      });

      dialog.querySelectorAll('[data-rename-my-slug]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slug = btn.getAttribute('data-rename-my-slug');
          if (!slug) return;
          if (editingSlug === slug) {
            editingSlug = null;
            editingNameDraft = '';
            editingError = '';
          } else {
            const target = userHouses.find((h) => h.slug === slug);
            if (!target) return;
            editingSlug = slug;
            editingNameDraft = resolveHouseIdentity(target).nama;
            editingError = '';
          }
          renderMyHousesDialog();
          dialog.querySelector('#input-inline-rename')?.focus();
        });
      });

      dialog.querySelectorAll('[data-delete-my-slug]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slug = btn.getAttribute('data-delete-my-slug');
          const target = userHouses.find((h) => h.slug === slug);
          if (!target) return;
          openDeleteHouseConfirmModal(target);
        });
      });

      const inlineRenameInput = dialog.querySelector('#input-inline-rename');
      const inlineRenameCount = dialog.querySelector('#inline-rename-count');
      inlineRenameInput?.addEventListener('input', () => {
        editingNameDraft = inlineRenameInput.value;
        if (inlineRenameCount) {
          inlineRenameCount.textContent = `${editingNameDraft.length} / ${LIMITS.maxHouseNameLength}`;
        }
      });

      dialog.querySelector('[data-cancel-rename]')?.addEventListener('click', () => {
        if (isRenaming) return;
        editingSlug = null;
        editingNameDraft = '';
        editingError = '';
        renderMyHousesDialog();
      });

      dialog.querySelector('[data-form-rename-slug]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isRenaming || !editingSlug) return;

        const targetHouse = userHouses.find((h) => h.slug === editingSlug);
        if (!targetHouse) return;

        const cleanName = String(editingNameDraft || '').trim();
        if (!cleanName) {
          editingError = 'Nama rumah wajib diisi.';
          renderMyHousesDialog();
          return;
        }
        if (cleanName.length > LIMITS.maxHouseNameLength) {
          editingError = `Nama rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`;
          renderMyHousesDialog();
          return;
        }

        isRenaming = true;
        editingError = '';
        renderMyHousesDialog();

        try {
          const updated = await updateHouseName(targetHouse, cleanName);
          userHouses = userHouses.map((h) => (h.slug === updated.slug ? updated : h));
          isRenaming = false;
          editingSlug = null;
          editingNameDraft = '';
          editingError = '';
          renderMyHousesDialog();
          render();
          onHouseRenamed(updated);
          onToast(`Nama rumah diperbarui menjadi "${updated.name}".`, 'success');
        } catch (err) {
          isRenaming = false;
          editingError = err?.message || 'Gagal memperbarui nama rumah.';
          renderMyHousesDialog();
        }
      });
    }

    renderMyHousesDialog();

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  function render() {
    if (!container) return;

    if (!isFirebaseConfigured()) {
      container.innerHTML = `
        <div class="hud-glass max-w-full truncate rounded-xl border border-amber-300/35 px-2.5 py-1.5 text-[11px] font-medium text-amber-100 shadow-md shadow-slate-950/20 sm:px-3 sm:py-2">
          Mode Demo
        </div>
      `;
      return;
    }

    if (!currentUser) {
      container.innerHTML = `
        <button
          id="btn-login-google"
          type="button"
          ${isBusy ? 'disabled' : ''}
          class="hud-glass hud-auth-btn flex min-h-9 max-w-full cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-slate-950/20 transition hover:border-emerald-300/60 hover:bg-slate-900/65 active:scale-95 disabled:opacity-60 sm:min-h-10 sm:gap-2 sm:px-3.5 sm:py-2"
        >
          <span class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-900">G</span>
          <span class="truncate">${isBusy ? 'Memproses...' : 'Login Google'}</span>
        </button>
      `;

      container.querySelector('#btn-login-google')?.addEventListener('click', async () => {
        if (!auth || !googleProvider) return;
        isBusy = true;
        render();
        try {
          await signInWithPopup(auth, googleProvider);
        } catch (err) {
          if (err?.code === 'auth/popup-closed-by-user') {
            onToast('Login dibatalkan.', 'info');
          } else if (err?.code === 'auth/unauthorized-domain') {
            onToast(
              'Domain belum diizinkan di Firebase Auth (tambahkan localhost di Authorized Domains).',
              'error'
            );
          } else {
            onToast(err?.message || 'Gagal login dengan Google.', 'error');
          }
        } finally {
          isBusy = false;
          render();
        }
      });
      return;
    }

    const tier = getActiveTier();
    const isAdmin = isAdminEmail(getUserPrimaryEmail(currentUser));
    const currentHouse = getCurrentHouse?.();
    const ownerEditingCurrent = Boolean(isCurrentUserOwner?.());
    const activeCopyHouse =
      ownerEditingCurrent && currentHouse?.slug ? currentHouse : userHouses[0] || null;
    const canCreateMore = userHouses.length < tier.maxHouses;

    const avatarHtml = currentUser.photoURL
      ? `<img src="${escapeHtml(currentUser.photoURL)}" alt="" referrerpolicy="no-referrer" class="h-6 w-6 rounded-full border border-slate-600 object-cover" />`
      : `<span class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-300">${escapeHtml(getInitials(currentUser.displayName))}</span>`;

    const tierMiniBadge =
      tier.id !== 'default'
        ? `<span class="hud-auth-secondary shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${tier.badgeClass}">${escapeHtml(tier.label)}</span>`
        : '';

    container.innerHTML = `
      <div class="hud-glass hud-auth-panel flex max-w-full flex-wrap items-center justify-end gap-1 rounded-xl border border-white/15 p-1 shadow-lg shadow-slate-950/20 sm:gap-1.5 sm:rounded-2xl sm:p-1.5">
        <div class="flex min-w-0 max-w-full items-center gap-1.5 px-1 py-0.5 sm:gap-2 sm:px-2 sm:py-1">
          ${avatarHtml}
          <span class="hud-auth-name max-w-[18vw] truncate text-[11px] font-semibold text-white sm:max-w-28 sm:text-xs">
            ${escapeHtml(getShortName(currentUser.displayName))}
          </span>
          ${tierMiniBadge}
        </div>

        <button
          id="btn-open-my-houses"
          type="button"
          title="Lihat daftar rumah milik Anda (${userHouses.length}/${tier.maxHouses}) & buat rumah baru"
          class="hud-auth-btn shrink-0 cursor-pointer rounded-lg border border-emerald-300/45 bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95 sm:px-2.5 sm:py-1.5"
        >
          🏡 <span class="hud-auth-btn-text">Rumah Saya</span>${userHouses.length > 0 ? ` (${userHouses.length})` : ''}
        </button>

        ${
          isAdmin
            ? `<button
                id="btn-open-admin-panel"
                type="button"
                title="Buka Panel Parameter Admin (Tier, Buat Rumah Cepat & Circuit Breaker)"
                class="hud-auth-btn shrink-0 cursor-pointer rounded-lg border border-amber-300/60 bg-amber-500/25 px-2 py-1 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/35 active:scale-95 sm:px-2.5 sm:py-1.5"
              >
                ⚙ <span class="hud-auth-btn-text">Admin</span>
              </button>`
            : ''
        }

        ${
          userHouses.length === 0 && canCreateMore
            ? `<button
                id="btn-create-house"
                type="button"
                class="hud-auth-btn shrink-0 cursor-pointer rounded-lg bg-emerald-500/90 px-2 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95 sm:px-2.5 sm:py-1.5"
              >
                + Buat
              </button>`
            : ''
        }

        ${
          ownerEditingCurrent
            ? `<button
                id="btn-open-tema"
                type="button"
                title="Ubah nama, tema lingkungan, emblem emoji, warna tembok & portal horizon"
                class="hud-auth-btn shrink-0 cursor-pointer rounded-lg border border-amber-300/45 bg-amber-500/20 px-2 py-1 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/30 active:scale-95 sm:px-2.5 sm:py-1.5"
              >
                🎨 <span class="hud-auth-btn-text">Tampilan</span>
              </button>`
            : ''
        }

        ${
          activeCopyHouse
            ? `<button
                id="btn-copy-house-link"
                type="button"
                title="Salin URL rumah: /?rumah=${escapeHtml(activeCopyHouse.slug)}"
                class="hud-auth-btn hud-auth-secondary shrink-0 cursor-pointer rounded-lg border border-sky-300/45 bg-sky-500/20 px-2 py-1 text-[11px] font-semibold text-sky-100 transition hover:bg-sky-500/30 active:scale-95 sm:px-2.5 sm:py-1.5"
              >
                Salin Link
              </button>`
            : ''
        }

        <button
          id="btn-logout"
          type="button"
          class="hud-auth-btn shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/45 px-2 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-800/75 hover:text-white active:scale-95 sm:px-2.5 sm:py-1.5"
        >
          Logout
        </button>
      </div>
    `;

    container.querySelector('#btn-open-my-houses')?.addEventListener('click', () => {
      openMyHousesModal();
    });

    container.querySelector('#btn-open-admin-panel')?.addEventListener('click', () => {
      onOpenAdminPanel();
    });

    container.querySelector('#btn-create-house')?.addEventListener('click', () => {
      openCreateHouseModal();
    });

    container.querySelector('#btn-open-tema')?.addEventListener('click', () => {
      onOpenTema();
    });

    const copyBtn = container.querySelector('#btn-copy-house-link');
    copyBtn?.addEventListener('click', async () => {
      if (!activeCopyHouse) return;
      const shareUrl = `${window.location.origin}/?rumah=${encodeURIComponent(activeCopyHouse.slug)}`;
      try {
        await copyTextToClipboard(shareUrl);
        copyBtn.textContent = 'Tersalin ✓';
        onToast(`Link rumah disalin: /?rumah=${activeCopyHouse.slug}`, 'success');
        window.setTimeout(() => {
          if (copyBtn.isConnected) copyBtn.textContent = 'Salin Link';
        }, 1800);
      } catch {
        onToast(`Salin manual link ini: ${shareUrl}`, 'info');
      }
    });

    container.querySelector('#btn-logout')?.addEventListener('click', async () => {
      if (!auth) return;
      try {
        await signOut(auth);
        onToast('Anda telah logout.', 'info');
      } catch (err) {
        onToast(err?.message || 'Gagal logout.', 'error');
      }
    });
  }

  // Pantau status login Firebase (tidak memaksa login)
  let unsubscribeAuth = () => {};
  if (isFirebaseConfigured() && auth) {
    unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      userHouses = [];
      const userEmail = getUserPrimaryEmail(user);
      const isAdmin = isAdminEmail(userEmail);
      console.log('[Auth] User Email:', userEmail || null, 'isAdmin:', isAdmin);
      if (user && !isAdmin && getAdminEmailSet().size === 0) {
        console.info(
          '[Auth] VITE_ADMIN_EMAILS saat ini kosong. Tambahkan VITE_ADMIN_EMAILS di .env (atau Environment Variables Vercel) lalu restart server Vite.'
        );
      }
      if (!user) {
        clearUserProfileCache();
      }
      render();

      if (user) {
        // 1. Sinkronkan `user_profiles/{uid}` maksimal 1x per sesi agar `resolveUserTier()` memakai tier & limit live
        try {
          await syncUserProfileOnce(user);
        } catch (err) {
          console.warn('[Profile] Gagal sinkronisasi user_profiles (fallback tier default/env):', err?.message || err);
        }

        // 2. Muat daftar rumah milik akun sesuai kuota efektif dari profil/tier
        const tier = resolveUserTier(user);
        try {
          userHouses = await fetchUserHouses(user.uid, tier.maxHouses);
        } catch (err) {
          onToast(
            err?.message || 'Gagal memuat daftar rumah milik akun Anda (cek Firestore Rules).',
            'error'
          );
        }
      }

      onAuthStateChange(currentUser, userHouses);
      render();
    });
  } else {
    onAuthStateChange(null, []);
    render();
  }

  return {
    refreshUI: render,
    addHouseToCache(createdHouse) {
      if (!createdHouse?.slug) return;
      if (!userHouses.some((h) => h.slug === createdHouse.slug)) {
        userHouses = [createdHouse, ...userHouses];
      }
      render();
    },
    syncUpdatedHouse(updatedHouse) {
      if (!updatedHouse?.slug) return;
      const idx = userHouses.findIndex((h) => h.slug === updatedHouse.slug);
      if (idx >= 0) {
        userHouses[idx] = updatedHouse;
      }
      render();
    },
    getUser: () => currentUser,
    getUserHouses: () => userHouses,
    dispose() {
      unsubscribeAuth();
    },
  };
}
