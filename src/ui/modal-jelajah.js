/**
 * Modal "Jelajah Publik" hemat kuota untuk Rumah Memori 3D.
 *
 * - Dapat dibuka oleh pengunjung tanpa login maupun user yang sudah login.
 * - Mengambil daftar rumah publik dari Firestore (`isPublic == true`,
 *   `limit(LIMITS.maxPublicExploreItems)` = 10).
 * - Memanfaatkan cache memori sesi di `fetchPublicHouses()` agar menutup lalu
 *   membuka ulang modal tidak mengulang query Firestore.
 */

import { LIMITS } from '../config/limits.js';
import { fetchPublicHouses } from '../config/rumah-store.js';
import { resolveHouseIdentity } from '../engine/identity.js';

let dialogEl = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-jelajah';
  dialogEl.setAttribute('aria-labelledby', 'modal-jelajah-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-sky-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal Jelajah Publik.
 * @param {object} options
 * @param {string} [options.currentSlug]
 * @param {(slug: string) => void} options.onVisitHouse
 */
export function openModalJelajah({ currentSlug = '', onVisitHouse }) {
  const dialog = ensureDialog();

  let isLoading = true;
  let fromCache = false;
  let errorMsg = '';
  let houses = [];

  function render() {
    const cardsMarkup = houses
      .map((house) => {
        const identity = resolveHouseIdentity(house);
        const isCurrent = Boolean(currentSlug && currentSlug === house.slug);

        return `
        <li class="flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-800/70 p-3 transition hover:border-sky-400/50 hover:bg-slate-800">
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-600/80 text-2xl shadow-inner"
              style="background: linear-gradient(135deg, ${identity.warnaLangit}40, #0f172a 75%);"
              aria-hidden="true"
            >
              ${escapeHtml(identity.emblemEmoji)}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span
                  class="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                  style="background-color: ${identity.warnaTembok};"
                ></span>
                <span class="truncate text-sm font-bold text-white">
                  ${escapeHtml(identity.nama)}
                </span>
              </div>
              <p class="truncate text-[11px] text-slate-400">
                ${escapeHtml(house.ownerName || 'Pemilik')} • <span class="font-mono text-sky-300/90">/?rumah=${escapeHtml(house.slug)}</span>
              </p>
            </div>
          </div>

          ${
            isCurrent
              ? `<span class="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                  Aktif
                </span>`
              : `<button
                  type="button"
                  data-visit-slug="${escapeHtml(house.slug)}"
                  class="shrink-0 cursor-pointer rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-sky-400 active:scale-95"
                >
                  Kunjungi
                </button>`
          }
        </li>`;
      })
      .join('');

    let bodyContent = '';
    if (isLoading) {
      bodyContent = `
        <div class="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-slate-300">
          <span class="h-6 w-6 animate-spin rounded-full border-2 border-sky-400 border-t-transparent"></span>
          <span>Memuat daftar pulau & rumah publik...</span>
        </div>`;
    } else if (errorMsg) {
      bodyContent = `
        <div class="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-200">
          <p class="font-semibold">Gagal memuat daftar rumah publik.</p>
          <p class="text-rose-200/90">${escapeHtml(errorMsg)}</p>
        </div>`;
    } else if (houses.length === 0) {
      bodyContent = `
        <div class="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          Belum ada rumah publik yang tersedia di Firestore saat ini. Login dengan Google dan buat rumah pertama Anda!
        </div>`;
    } else {
      bodyContent = `<ul class="space-y-2.5">${cardsMarkup}</ul>`;
    }

    const cacheBadge = isLoading
      ? ''
      : fromCache
        ? '<span class="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">Cache Sesi (0 Read)</span>'
        : '<span class="rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">Data Terbaru</span>';

    dialog.innerHTML = `
      <div class="flex max-h-[85dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                Maks. ${LIMITS.maxPublicExploreItems} Rumah Publik
              </span>
              ${cacheBadge}
            </div>
            <h2 id="modal-jelajah-title" class="text-lg font-bold tracking-tight text-white">
              🌐 Jelajah Publik
            </h2>
            <p class="text-xs text-slate-400">
              Kunjungi pulau & rumah memori publik lainnya secara langsung tanpa perlu login.
            </p>
          </div>
          <button
            type="button"
            data-close-jelajah
            aria-label="Tutup jendela jelajah publik"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="overflow-y-auto px-5 py-4">
          ${bodyContent}
        </div>

        <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <div class="flex items-center gap-2">
            <button
              id="btn-refresh-jelajah"
              type="button"
              ${isLoading ? 'disabled' : ''}
              class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white disabled:opacity-50"
            >
              ↻ Muat Ulang
            </button>
            ${
              currentSlug
                ? `<button
                    id="btn-visit-demo"
                    type="button"
                    class="cursor-pointer rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20"
                  >
                    Rumah Demo
                  </button>`
                : ''
            }
          </div>

          <button
            type="button"
            data-close-jelajah
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-jelajah]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelectorAll('[data-visit-slug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-visit-slug');
        dialog.close();
        if (slug) {
          onVisitHouse(slug);
        }
      });
    });

    dialog.querySelector('#btn-visit-demo')?.addEventListener('click', () => {
      dialog.close();
      onVisitHouse('');
    });

    dialog.querySelector('#btn-refresh-jelajah')?.addEventListener('click', () => {
      loadData(true);
    });
  }

  async function loadData(forceRefresh = false) {
    isLoading = true;
    errorMsg = '';
    render();

    try {
      const result = await fetchPublicHouses({ forceRefresh });
      houses = result.houses;
      fromCache = result.fromCache;
    } catch (err) {
      errorMsg = err?.message || 'Tidak dapat mengambil daftar rumah publik dari Firestore.';
      houses = [];
    } finally {
      isLoading = false;
      render();
    }
  }

  if (!dialog.open) {
    dialog.showModal();
  }
  loadData(false);
}

export function closeModalJelajah() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalJelajahOpen() {
  return Boolean(dialogEl?.open);
}
