/**
 * Modal "Jelajah Publik" hemat kuota + Pencarian (Submit/Enter) &
 * Modal Navigasi Kepulauan untuk 2 Pulau Tetangga di Peta Pulau.
 *
 * - Pencarian hanya dijalankan saat tombol "Cari" diklik atau tekan Enter
 *   (tidak auto-query tiap ketikan demi menghemat kuota baca Firestore).
 * - Memakai prefix query Firestore (`namaLower`) + cadangan filter lokal cache
 *   agar rumah lama tanpa `namaLower` tetap bisa ditemukan.
 */

import { LIMITS } from '../config/limits.js';
import {
  fetchPublicHouses,
  isActiveFeaturedWinner,
  searchPublicHouses,
} from '../config/rumah-store.js';
import { resolveHouseIdentity } from '../engine/identity.js';
import { DEFAULT_THEME_ID, getThemeConfig } from '../engine/themes.js';

let dialogEl = null;
let neighborDialogEl = null;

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

function ensureNeighborDialog() {
  if (neighborDialogEl) return neighborDialogEl;

  neighborDialogEl = document.createElement('dialog');
  neighborDialogEl.id = 'modal-pulau-tetangga';
  neighborDialogEl.setAttribute('aria-labelledby', 'modal-neighbor-title');
  neighborDialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-teal-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  neighborDialogEl.addEventListener('click', (e) => {
    if (e.target === neighborDialogEl) {
      neighborDialogEl.close();
    }
  });

  document.body.appendChild(neighborDialogEl);
  return neighborDialogEl;
}

/**
 * Membuka modal Jelajah Publik dengan kotak pencarian hemat kuota.
 * @param {object} options
 * @param {string} [options.currentSlug]
 * @param {(slug: string) => void} options.onVisitHouse
 */
export function openModalJelajah({
  currentSlug = '',
  featuredConfig = null,
  onVisitHouse,
}) {
  const dialog = ensureDialog();

  let isLoading = true;
  let fromCache = false;
  let breakerActive = false;
  let searchMode = 'list';
  let activeQuery = '';
  let inputQuery = '';
  let errorMsg = '';
  let houses = [];

  function render() {
    const activeWinner = !activeQuery && isActiveFeaturedWinner(featuredConfig)
      ? featuredConfig.winner
      : null;

    let pinnedWinnerMarkup = '';
    if (activeWinner) {
      const matchedHouse = houses.find((h) => h.slug === activeWinner.houseSlug) || null;
      const winnerTitle = matchedHouse
        ? resolveHouseIdentity(matchedHouse).nama
        : activeWinner.houseName || activeWinner.houseSlug;
      const winnerEmoji = matchedHouse
        ? resolveHouseIdentity(matchedHouse).emblemEmoji
        : '🏆';
      const winnerOwner = matchedHouse?.ownerName || activeWinner.winnerName || 'Juara Siklus';
      const isCurrentWinner = Boolean(currentSlug && currentSlug === activeWinner.houseSlug);

      pinnedWinnerMarkup = `
        <li class="flex items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900/90 p-3 shadow-sm">
          <div class="flex min-w-0 flex-1 items-center gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/60 bg-amber-500/20 text-2xl shadow-inner"
              aria-hidden="true"
            >
              ${escapeHtml(winnerEmoji)}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="shrink-0 rounded-full border border-amber-300/55 bg-amber-400/25 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  🏆 Juara Siklus
                </span>
                <span class="truncate text-sm font-bold text-white">
                  ${escapeHtml(winnerTitle)}
                </span>
              </div>
              <p class="truncate text-[11px] text-amber-100/85">
                ${escapeHtml(winnerOwner)} • <span class="font-mono text-amber-200">/?rumah=${escapeHtml(activeWinner.houseSlug)}</span>
              </p>
            </div>
          </div>

          ${
            isCurrentWinner
              ? `<span class="shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                  Aktif
                </span>`
              : `<button
                  type="button"
                  data-visit-slug="${escapeHtml(activeWinner.houseSlug)}"
                  class="shrink-0 cursor-pointer rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
                >
                  Kunjungi
                </button>`
          }
        </li>`;
    }

    const filteredHouses = activeWinner
      ? houses.filter((h) => h.slug !== activeWinner.houseSlug)
      : houses;

    const cardsMarkup = filteredHouses
      .map((house) => {
        const identity = resolveHouseIdentity(house);
        const envTheme = getThemeConfig(house.themeId);
        const themeBadge =
          envTheme.id !== DEFAULT_THEME_ID
            ? `<span class="shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${envTheme.badgeClass}">${escapeHtml(envTheme.emoji)} ${escapeHtml(envTheme.shortLabel)}</span>`
            : '';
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
              <div class="flex flex-wrap items-center gap-1.5">
                <span
                  class="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                  style="background-color: ${identity.warnaTembok};"
                ></span>
                <span class="truncate text-sm font-bold text-white">
                  ${escapeHtml(identity.nama)}
                </span>
                ${themeBadge}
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
          <span>${activeQuery ? `Mencari "${escapeHtml(activeQuery)}"...` : 'Memuat daftar pulau & rumah publik...'}</span>
        </div>`;
    } else if (errorMsg) {
      bodyContent = `
        <div class="space-y-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-4 text-xs text-rose-200">
          <p class="font-semibold">Gagal memuat daftar rumah publik.</p>
          <p class="text-rose-200/90">${escapeHtml(errorMsg)}</p>
        </div>`;
    } else if (houses.length === 0 && !pinnedWinnerMarkup) {
      bodyContent = `
        <div class="rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
          ${
            activeQuery
              ? `Tidak ditemukan rumah publik yang cocok dengan "${escapeHtml(activeQuery)}".`
              : 'Belum ada rumah publik yang tersedia di Firestore saat ini. Login dengan Google dan buat rumah pertama Anda!'
          }
        </div>`;
    } else {
      bodyContent = `<ul class="space-y-2.5">${pinnedWinnerMarkup}${cardsMarkup}</ul>`;
    }

    let statusBadge = '';
    if (!isLoading) {
      if (fromCache) {
        statusBadge =
          '<span class="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">Cache Sesi (0 Read)</span>';
      } else if (searchMode === 'prefix-firestore') {
        statusBadge =
          '<span class="rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">Prefix Firestore</span>';
      } else if (searchMode === 'cache-fallback') {
        statusBadge =
          '<span class="rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">Filter Cache Lokal</span>';
      } else {
        statusBadge =
          '<span class="rounded-full border border-sky-400/30 bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-300">Data Terbaru</span>';
      }
    }

    dialog.innerHTML = `
      <div class="flex max-h-[86dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                Maks. ${LIMITS.maxPublicExploreItems} Rumah Publik
              </span>
              ${statusBadge}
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

        <!-- Kotak Pencarian Hemat Kuota (hanya berjalan saat klik Cari atau tekan Enter) -->
        <form id="form-search-jelajah" class="flex items-center gap-2 border-b border-slate-800/80 bg-slate-950/45 px-5 py-3" novalidate>
          <input
            id="input-search-jelajah"
            name="q"
            type="search"
            maxlength="${LIMITS.maxHouseNameLength}"
            value="${escapeHtml(inputQuery)}"
            placeholder="Cari nama rumah publik... (tekan Enter / Cari)"
            class="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          />
          <button
            type="submit"
            ${isLoading ? 'disabled' : ''}
            class="shrink-0 cursor-pointer rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400 active:scale-95 disabled:opacity-60"
          >
            Cari
          </button>
          ${
            activeQuery
              ? `<button
                  id="btn-clear-search"
                  type="button"
                  class="shrink-0 cursor-pointer rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
                >
                  Reset
                </button>`
              : ''
          }
        </form>

        <div class="overflow-y-auto px-5 py-4">
          ${
            breakerActive
              ? `<p class="mb-3 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                  🛡️ Mode Hemat Kuota sedang aktif sementara — menampilkan data dari cache lokal tanpa menambah pembacaan baru.
                </p>`
              : ''
          }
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

    const searchInput = dialog.querySelector('#input-search-jelajah');
    searchInput?.addEventListener('input', () => {
      // Hanya simpan nilai input di state lokal — JANGAN auto-query Firestore!
      inputQuery = searchInput.value;
    });

    dialog.querySelector('#form-search-jelajah')?.addEventListener('submit', (e) => {
      e.preventDefault();
      runSearch(inputQuery);
    });

    dialog.querySelector('#btn-clear-search')?.addEventListener('click', () => {
      inputQuery = '';
      activeQuery = '';
      loadData(false);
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
      inputQuery = '';
      activeQuery = '';
      loadData(true);
    });
  }

  async function loadData(forceRefresh = false) {
    isLoading = true;
    errorMsg = '';
    searchMode = 'list';
    render();

    try {
      const result = await fetchPublicHouses({ forceRefresh });
      houses = result.houses;
      fromCache = result.fromCache;
      breakerActive = Boolean(result.breakerActive);
    } catch (err) {
      errorMsg = err?.message || 'Tidak dapat mengambil daftar rumah publik dari Firestore.';
      houses = [];
    } finally {
      isLoading = false;
      render();
    }
  }

  async function runSearch(rawKeyword) {
    const trimmed = String(rawKeyword || '').trim();
    activeQuery = trimmed;
    inputQuery = trimmed;

    if (!trimmed) {
      loadData(false);
      return;
    }

    isLoading = true;
    errorMsg = '';
    render();

    try {
      const result = await searchPublicHouses(trimmed);
      houses = result.houses;
      fromCache = result.fromCache;
      breakerActive = Boolean(result.breakerActive);
      searchMode = result.mode || 'prefix-firestore';
    } catch (err) {
      errorMsg = err?.message || 'Gagal menjalankan pencarian rumah publik.';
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

/**
 * Modal informasi saat pulau tetangga yang diklik masih berstatus cadangan (Belum Dipetakan).
 * Menampilkan 2 tombol instan: Lanjut ke Pulau Aktif Berikutnya & Buka Peta Nusantara.
 */
export function openNeighborIslandModal({
  neighbor,
  nextActiveIsland = null,
  onEnterIsland = null,
  onOpenNusantara = null,
  onOpenJelajah = null,
}) {
  const dialog = ensureNeighborDialog();
  const islandName = neighbor?.name || 'Pulau Cadangan';
  const title = `${islandName} — Wilayah Belum Dipetakan`;
  const nextActiveName = nextActiveIsland?.name || 'Pulau Bali';
  const nextActiveEmoji = nextActiveIsland?.emoji || '🏝️';

  dialog.innerHTML = `
    <div class="flex max-h-[90dvh] flex-col overflow-hidden">
      <header class="flex shrink-0 items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <div class="min-w-0 space-y-1">
          <span class="inline-block rounded-full border border-slate-400/35 bg-slate-700/40 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
            ${escapeHtml(neighbor?.emoji || '🗺️')} Wilayah Cadangan Ekspansi
          </span>
          <h2 id="modal-neighbor-title" class="text-base font-bold tracking-tight text-white sm:text-lg">
            ${escapeHtml(title)}
          </h2>
        </div>
        <button
          type="button"
          data-close-neighbor
          aria-label="Tutup informasi pulau cadangan"
          class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
        >
          ✕
        </button>
      </header>

      <div class="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4">
        <p class="text-xs leading-relaxed text-slate-300">
          ${escapeHtml(neighbor?.description || 'Wilayah ini disiapkan sebagai cadangan ekspansi kepulauan Nusantara berikutnya.')}
        </p>

        <div class="rounded-xl border border-slate-700/70 bg-slate-800/60 px-3.5 py-2.5 text-[11px] text-slate-300">
          Pulau ini belum dipetakan menjadi scene 3D aktif. Anda dapat langsung melompat ke pulau aktif terdekat searah putaran atau membuka Peta Nusantara lengkap.
        </div>

        <div class="space-y-2">
          ${
            nextActiveIsland && typeof onEnterIsland === 'function'
              ? `<button
                  id="btn-neighbor-next-active"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:bg-teal-300 active:scale-[0.99]"
                >
                  <span>➡</span>
                  <span>Lanjut ke Pulau Aktif Berikutnya (${escapeHtml(nextActiveEmoji)} ${escapeHtml(nextActiveName)})</span>
                </button>`
              : ''
          }

          ${
            typeof onOpenNusantara === 'function'
              ? `<button
                  id="btn-neighbor-open-nusantara"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-[0.99]"
                >
                  <span>🗺️</span>
                  <span>Buka Peta Nusantara</span>
                </button>`
              : typeof onOpenJelajah === 'function'
                ? `<button
                    id="btn-neighbor-open-jelajah"
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:bg-teal-300 active:scale-[0.99]"
                  >
                    <span>🌐</span>
                    <span>Buka Daftar Jelajah Publik</span>
                  </button>`
                : ''
          }
        </div>
      </div>

      <footer class="flex shrink-0 justify-end border-t border-slate-800 bg-slate-900/70 px-5 py-3">
        <button
          type="button"
          data-close-neighbor
          class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-white"
        >
          Tutup
        </button>
      </footer>
    </div>
  `;

  dialog.querySelectorAll('[data-close-neighbor]').forEach((btn) => {
    btn.addEventListener('click', () => dialog.close());
  });

  dialog.querySelector('#btn-neighbor-next-active')?.addEventListener('click', () => {
    dialog.close();
    if (nextActiveIsland?.id) {
      onEnterIsland?.(nextActiveIsland.id);
    }
  });

  dialog.querySelector('#btn-neighbor-open-nusantara')?.addEventListener('click', () => {
    dialog.close();
    onOpenNusantara?.();
  });

  dialog.querySelector('#btn-neighbor-open-jelajah')?.addEventListener('click', () => {
    dialog.close();
    onOpenJelajah?.();
  });

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeModalJelajah() {
  if (dialogEl?.open) dialogEl.close();
  if (neighborDialogEl?.open) neighborDialogEl.close();
}

export function isModalJelajahOpen() {
  return Boolean(dialogEl?.open || neighborDialogEl?.open);
}
