/**
 * Komponen Bar Autentikasi Opsional & Manajemen Rumah (Pojok Kanan Atas).
 *
 * - Belum login: Tombol "Login Google" (opsional; pengunjung tetap bebas
 *   menjelajahi rumah publik tanpa login).
 * - Sudah login: Foto/nama mini user, tombol "Buat Rumah Saya" (dibatasi
 *   `LIMITS.maxHousesPerUser`), tombol "Rumah Saya" / "Salin Link Rumah"
 *   (`/?rumah=<slug>`), dan tombol Logout.
 */

import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../config/firebase.js';
import { LIMITS } from '../config/limits.js';
import {
  createUserHouse,
  fetchUserHouses,
  generateSuggestedSlug,
  sanitizeSlug,
} from '../config/rumah-store.js';

let createDialogEl = null;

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

export function isCreateHouseDialogOpen() {
  return Boolean(createDialogEl?.open);
}

/**
 * Menginisialisasi Auth Bar opsional.
 * @param {object} options
 * @param {HTMLElement} options.container
 * @param {() => object | null} options.getCurrentHouse
 * @param {() => boolean} [options.isCurrentUserOwner]
 * @param {(user: import('firebase/auth').User | null, userHouses: object[]) => void} options.onAuthStateChange
 * @param {(house: object) => void} options.onHouseCreated
 * @param {(slug: string) => void} options.onNavigateToSlug
 * @param {() => void} [options.onOpenTema]
 * @param {(message: string, tone?: 'info' | 'success' | 'error') => void} options.onToast
 */
export function initAuthBar({
  container,
  getCurrentHouse,
  isCurrentUserOwner = () => false,
  onAuthStateChange,
  onHouseCreated,
  onNavigateToSlug,
  onOpenTema = () => {},
  onToast = () => {},
}) {
  let currentUser = null;
  let userHouses = [];
  let isBusy = false;

  function openCreateHouseModal() {
    if (!currentUser) return;
    const dialog = ensureCreateDialog();
    const defaultName = `Rumah Memori ${getShortName(currentUser.displayName)}`;
    const defaultSlug = generateSuggestedSlug(currentUser.displayName);

    dialog.innerHTML = `
      <form id="form-buat-rumah" class="flex flex-col" novalidate>
        <header class="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <span class="inline-block rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              Kuota: ${userHouses.length} / ${LIMITS.maxHousesPerUser} Rumah
            </span>
            <h2 id="modal-buat-rumah-title" class="text-lg font-bold text-white">
              Buat Rumah Memori Saya
            </h2>
            <p class="text-xs text-slate-400">
              Rumah baru akan tersimpan di Firestore dan bisa dibagikan lewat tautan publik.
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

        <div class="space-y-3.5 px-5 py-4">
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
              placeholder="Contoh: Rumah Belajar Budi"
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

          <p id="create-house-error" class="hidden rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"></p>
        </div>

        <footer class="flex items-center justify-end gap-2.5 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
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
    const errorEl = dialog.querySelector('#create-house-error');
    const submitBtn = dialog.querySelector('#btn-submit-create-house');

    slugInput?.addEventListener('input', () => {
      const cleaned = sanitizeSlug(slugInput.value);
      if (slugPreview) {
        slugPreview.textContent = `/?rumah=${cleaned || '...'}`;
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

      if (errorEl) {
        errorEl.classList.add('hidden');
        errorEl.textContent = '';
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';

      try {
        const created = await createUserHouse(currentUser, { name, slug });
        userHouses = [created, ...userHouses];
        dialog.close();
        render();
        onHouseCreated(created);
        onToast(`Rumah "${created.name}" berhasil dibuat!`, 'success');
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

  function render() {
    if (!container) return;

    if (!isFirebaseConfigured()) {
      container.innerHTML = `
        <div class="hud-glass rounded-xl border border-amber-300/35 px-2.5 py-1.5 text-[11px] font-medium text-amber-100 shadow-md shadow-slate-950/20 sm:px-3 sm:py-2">
          Firebase (.env) belum diisi • Mode Demo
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
          class="hud-glass flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 px-2.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-slate-950/20 transition hover:border-emerald-300/60 hover:bg-slate-900/65 active:scale-95 disabled:opacity-60 sm:min-h-10 sm:gap-2 sm:px-3.5 sm:py-2"
        >
          <span class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-slate-900">G</span>
          <span>${isBusy ? 'Memproses...' : 'Login Google'}</span>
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

    const myHouse = userHouses[0] || null;
    const canCreateMore = userHouses.length < LIMITS.maxHousesPerUser;
    const currentHouse = getCurrentHouse?.();
    const isViewingOwnHouse = Boolean(myHouse && currentHouse?.slug === myHouse.slug);
    const ownerEditingCurrent = Boolean(isCurrentUserOwner?.());

    const avatarHtml = currentUser.photoURL
      ? `<img src="${escapeHtml(currentUser.photoURL)}" alt="" referrerpolicy="no-referrer" class="h-6 w-6 rounded-full border border-slate-600 object-cover" />`
      : `<span class="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-300">${escapeHtml(getInitials(currentUser.displayName))}</span>`;

    container.innerHTML = `
      <div class="hud-glass flex flex-wrap items-center justify-end gap-1.5 rounded-2xl border border-white/15 p-1.5 shadow-lg shadow-slate-950/20">
        <div class="flex items-center gap-1.5 px-1.5 py-1 sm:gap-2 sm:px-2">
          ${avatarHtml}
          <span class="max-w-20 truncate text-xs font-semibold text-white sm:max-w-32">
            ${escapeHtml(getShortName(currentUser.displayName))}
          </span>
        </div>

        ${
          canCreateMore
            ? `<button
                id="btn-create-house"
                type="button"
                class="cursor-pointer rounded-lg bg-emerald-500/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95"
              >
                + Buat Rumah Saya
              </button>`
            : ''
        }

        ${
          ownerEditingCurrent
            ? `<button
                id="btn-open-tema"
                type="button"
                title="Ubah nama, emblem emoji, warna tembok & langit rumah"
                class="cursor-pointer rounded-lg border border-amber-300/45 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-amber-100 transition hover:bg-amber-500/30 active:scale-95"
              >
                🎨 Atur Tampilan
              </button>`
            : ''
        }

        ${
          myHouse && !isViewingOwnHouse
            ? `<button
                id="btn-goto-my-house"
                type="button"
                class="cursor-pointer rounded-lg border border-emerald-300/45 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95"
              >
                Rumah Saya
              </button>`
            : ''
        }

        ${
          myHouse
            ? `<button
                id="btn-copy-house-link"
                type="button"
                title="Salin URL rumah: /?rumah=${escapeHtml(myHouse.slug)}"
                class="cursor-pointer rounded-lg border border-sky-300/45 bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-sky-100 transition hover:bg-sky-500/30 active:scale-95"
              >
                Salin Link Rumah
              </button>`
            : ''
        }

        <button
          id="btn-logout"
          type="button"
          class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/45 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-800/75 hover:text-white active:scale-95"
        >
          Logout
        </button>
      </div>
    `;

    container.querySelector('#btn-create-house')?.addEventListener('click', () => {
      openCreateHouseModal();
    });

    container.querySelector('#btn-open-tema')?.addEventListener('click', () => {
      onOpenTema();
    });

    container.querySelector('#btn-goto-my-house')?.addEventListener('click', () => {
      if (myHouse) {
        onNavigateToSlug(myHouse.slug);
      }
    });

    const copyBtn = container.querySelector('#btn-copy-house-link');
    copyBtn?.addEventListener('click', async () => {
      if (!myHouse) return;
      const shareUrl = `${window.location.origin}/?rumah=${encodeURIComponent(myHouse.slug)}`;
      try {
        await copyTextToClipboard(shareUrl);
        copyBtn.textContent = 'Tersalin ✓';
        onToast(`Link rumah disalin: /?rumah=${myHouse.slug}`, 'success');
        window.setTimeout(() => {
          if (copyBtn.isConnected) copyBtn.textContent = 'Salin Link Rumah';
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
      render();

      if (user) {
        try {
          userHouses = await fetchUserHouses(user.uid);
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
    getUser: () => currentUser,
    getUserHouses: () => userHouses,
    dispose() {
      unsubscribeAuth();
    },
  };
}
