/**
 * Modal UI Pop-up untuk menampilkan & mengelola isi slot/rak/kamar 3D (Fase v1.4.5).
 *
 * Dilengkapi 2 Tab rapi:
 * 1. "Tautan Rumah" (Default) — daftar tautan milik pemilik rumah (atau brankas
 *    privat di sub-koleksi `private_rooms` bila dibuka oleh pemilik), lengkap dengan
 *    form edit pemilik & switch privasi kamar.
 * 2. "📌 Pin Pribadi Saya" — jangkar memori personal lintas-rumah yang tersimpan
 *    di 1 dokumen tunggal `user_pins/{uid}` (maks. 1x baca per sesi, patuh kuota Tier).
 *
 * Mempertahankan proteksi jeda anti click-through (350ms) untuk layar sentuh HP.
 */

import {
  CIRCUIT_BREAKER_MESSAGE,
  LIMITS,
  getCircuitBreakerStatus,
  resolveUserTier,
} from '../config/limits.js';
import { PLATFORM_HELP_SLOT } from '../config/demo-data.js';
import {
  MAX_PUBLIC_BOARD_LINKS,
  MAX_PUBLIC_BOARD_NOTE_LENGTH,
  MAX_PUBLIC_BOARD_TITLE_LENGTH,
  getCachedCclCatalog,
  getCachedFeaturedConfig,
  getCachedPublicFootprints,
  getDailyFootprintSendCount,
  isActiveFeaturedWinner,
  sanitizeSlug,
  validateHttpsUrl,
  validateLinkInput,
  validatePersonalPinInput,
  verifyLinkWithServer,
} from '../config/rumah-store.js';
import { getSlotMetaById, getTerritoryConfig } from '../config/territories.js';
import {
  extractYouTubeVideoId,
  isYouTubeChannelUrl,
  openModalYoutube,
} from './modal-youtube.js';
import { isAllowedCclEmbedUrl, openModalCclEmbed } from './modal-ccl-embed.js';
import { confirmDeleteAction } from './modal-confirm.js';

const OPEN_CLICK_GUARD_MS = 350;

let dialogEl = null;
let guardUntil = 0;
let guardTimer = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSafeHref(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // Abaikan URL tidak valid
  }
  return '';
}

function getSafeImageUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(String(url).trim());
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return parsed.toString();
    }
  } catch {
    // Abaikan URL gambar tidak valid
  }
  return '';
}

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const linksWrap = dialogEl?.querySelector('[data-rak-links-wrap]');
  if (linksWrap) {
    linksWrap.classList.remove('pointer-events-none');
    linksWrap.removeAttribute('data-guard-active');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const linksWrap = dialog?.querySelector('[data-rak-links-wrap]');
  if (linksWrap) {
    linksWrap.classList.add('pointer-events-none');
    linksWrap.setAttribute('data-guard-active', 'true');
  }

  guardTimer = window.setTimeout(() => {
    clearInteractionGuard();
  }, OPEN_CLICK_GUARD_MS);
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-rak';
  dialogEl.setAttribute('aria-labelledby', 'modal-rak-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-white/15 bg-slate-900/92 p-0 text-slate-100 shadow-2xl backdrop-blur-md backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  // Cegah ghost click / click-through pada seluruh isi modal & backdrop selama jeda buka awal
  dialogEl.addEventListener(
    'click',
    (e) => {
      if (performance.now() < guardUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target === dialogEl) {
        dialogEl.close();
      }
    },
    true
  );

  dialogEl.addEventListener('close', () => {
    clearInteractionGuard();
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal daftar tautan & Pin Memori Pribadi untuk ID slot/kamar tertentu.
 */
export function openModalRak({
  slotId,
  house,
  isOwner = false,
  isRoom = false,
  roomPrivacy = 'public',
  initialTab = 'house',
  slotMetaOverride = null,
  isSpotBoard = false,
  isCollectionBoard = false,
  footerNoteOverride = '',
  featuredConfig = null,
  isHybridDemoBoard = false,
  onVisitFeaturedHouse = null,
  treasureStage1Card = null,
  footprintBoardId = '',
  loadFootprints = null,
  onAddFootprint = null,
  onDeleteFootprint = null,
  facilityBoard = null,
  currentUser = null,
  initialPersonalPins = [],
  loadPrivateLinks = null,
  loadPersonalPins = null,
  onAddLink = null,
  onDeleteLink = null,
  onTogglePrivacy = null,
  onAddPersonalPin = null,
  onDeletePersonalPin = null,
}) {
  const dialog = ensureDialog();
  const showFootprintsTab = Boolean(footprintBoardId && loadFootprints);
  const canAdminEditFacility = Boolean(
    facilityBoard?.isAdmin &&
      facilityBoard?.boardKey &&
      typeof facilityBoard?.onSaveLinks === 'function'
  );
  let activeHouse = house;
  let facilityCustomized = Boolean(facilityBoard?.isCustomized);
  let isAdminFacilityFormOpen = false;
  let editingFacilityIdx = -1;
  let facilityDraftTitle = '';
  let facilityDraftUrl = '';
  let facilityDraftNote = '';
  let isSavingFacility = false;
  let activeTab =
    initialTab === 'pins'
      ? 'pins'
      : initialTab === 'footprints' && showFootprintsTab
        ? 'footprints'
        : 'house'; // 'house' | 'pins' | 'footprints'
  let activePrivacy = isRoom ? (roomPrivacy === 'private' ? 'private' : 'public') : 'public';
  let privateLinks = [];
  let allPersonalPins = Array.isArray(initialPersonalPins) ? initialPersonalPins : [];
  const cachedFootprints = showFootprintsTab ? getCachedPublicFootprints(footprintBoardId) : null;
  let footprintEntries = Array.isArray(cachedFootprints) ? cachedFootprints : [];
  let hasLoadedFootprints = Array.isArray(cachedFootprints);
  let isLoadingFootprints = false;
  let footprintDraft = '';
  let isLoadingPrivate = Boolean(isRoom && activePrivacy === 'private' && isOwner && loadPrivateLinks);
  let isLoadingPins = Boolean(currentUser && loadPersonalPins && allPersonalPins.length === 0);
  let isTogglingPrivacy = false;
  let isHelpExpanded = false;
  let feedbackMsg = '';
  let feedbackTone = 'info';

  function formatFootprintTime(ts) {
    if (!ts || !Number.isFinite(ts)) return '';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  }

  function triggerLazyLoadFootprints(forceRefresh = false) {
    if (!showFootprintsTab || isLoadingFootprints) return;
    if (!forceRefresh && hasLoadedFootprints) return;

    isLoadingFootprints = true;
    render();
    Promise.resolve(loadFootprints({ forceRefresh }))
      .then((res) => {
        footprintEntries = Array.isArray(res?.entries)
          ? res.entries
          : Array.isArray(res)
            ? res
            : [];
        hasLoadedFootprints = true;
        if (res?.breakerActive) {
          feedbackMsg = CIRCUIT_BREAKER_MESSAGE;
          feedbackTone = 'info';
        }
      })
      .catch((err) => {
        feedbackMsg = err?.message || 'Gagal memuat Jejak Publik dari Firestore.';
        feedbackTone = 'error';
      })
      .finally(() => {
        isLoadingFootprints = false;
        if (dialog.open) render();
      });
  }

  const houseSlugKey = sanitizeSlug(house?.slug || '') || 'demo';
  const userTier = resolveUserTier(currentUser);

  function getActiveLinks() {
    if (isRoom && activePrivacy === 'private') {
      return Array.isArray(privateLinks) ? privateLinks : [];
    }
    return Array.isArray(activeHouse?.slots?.[slotId]) ? activeHouse.slots[slotId] : [];
  }

  function getSlotPersonalPins() {
    return allPersonalPins.filter(
      (pin) => (sanitizeSlug(pin.houseSlug || '') || 'demo') === houseSlugKey && pin.slotId === slotId
    );
  }

  function render() {
    const baseMeta = getSlotMetaById(slotId);
    const meta = slotMetaOverride ? { ...baseMeta, ...slotMetaOverride } : baseMeta;
    const isPrivateMode = isRoom && activePrivacy === 'private';

    const rawLinks = getActiveLinks();
    const maxVisibleLinks =
      isCollectionBoard || isSpotBoard || canAdminEditFacility
        ? MAX_PUBLIC_BOARD_LINKS
        : LIMITS.maxLinksPerSlot;
    const visibleLinks = rawLinks.slice(0, maxVisibleLinks);
    const isQuotaFull = visibleLinks.length >= LIMITS.maxLinksPerSlot;
    const isFacilityQuotaFull = visibleLinks.length >= MAX_PUBLIC_BOARD_LINKS;

    const slotPins = getSlotPersonalPins();
    const totalPinsCount = allPersonalPins.length;
    const isPinQuotaFull = totalPinsCount >= userTier.maxPersonalPins;
    const breakerStatus = getCircuitBreakerStatus(currentUser);
    const isAdminUser = breakerStatus.isAdmin;
    const writesBlocked = breakerStatus.writesBlockedForUser;
    const dailyFpCount = currentUser ? getDailyFootprintSendCount(currentUser.uid) : 0;
    const isDailyFpFull = !isAdminUser && dailyFpCount >= LIMITS.maxFootprintSendsPerDay;
    const isConsecutiveFp = Boolean(
      !isAdminUser &&
        currentUser?.uid &&
        footprintEntries.length > 0 &&
        footprintEntries[footprintEntries.length - 1]?.uid === currentUser.uid
    );

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 bg-slate-800/80 text-slate-200';

    const effectiveFeatured = featuredConfig || getCachedFeaturedConfig();
    const cclCatalogItems = getCachedCclCatalog()?.items || [];
    const showGlobalWinnerStrip =
      isActiveFeaturedWinner(effectiveFeatured) && !(isHybridDemoBoard && !isSpotBoard);
    const globalWinnerStripMarkup = showGlobalWinnerStrip
      ? `<div class="modal-landscape-winner-strip mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-amber-400/45 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900/85 px-3 py-1.5 shadow-sm">
          <div class="flex min-w-0 flex-1 items-center gap-1.5 text-xs">
            <span class="shrink-0" aria-hidden="true">🏆</span>
            <span class="truncate font-semibold text-amber-100">
              Juara Siklus Ini: <strong class="text-white">${escapeHtml(effectiveFeatured.winner.houseName || effectiveFeatured.winner.houseSlug)}</strong>
            </span>
          </div>
          <button
            type="button"
            data-visit-featured-winner="${escapeHtml(effectiveFeatured.winner.houseSlug)}"
            class="shrink-0 cursor-pointer rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
          >
            Kunjungi →
          </button>
        </div>`
      : '';

    const buildCatalogPickerMarkup = (prefix) => {
      if (!cclCatalogItems.length) return '';
      const categories = Array.from(new Set(cclCatalogItems.map((c) => c.category).filter(Boolean)));
      const catOpts = [
        '<option value="">Semua Kategori</option>',
        ...categories.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`),
      ].join('');
      return `
        <div class="rounded-xl border border-sky-400/30 bg-slate-900/75" data-ccl-picker="${prefix}">
          <button
            type="button"
            data-ccl-picker-toggle="${prefix}"
            aria-expanded="false"
            class="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/10"
          >
            <span>📚 Ambil dari Katalog CCL <span class="font-normal text-sky-300/80">(${cclCatalogItems.length})</span></span>
            <span data-ccl-picker-chevron="${prefix}" aria-hidden="true">▾</span>
          </button>
          <div data-ccl-picker-panel="${prefix}" class="hidden space-y-2 border-t border-white/10 p-2.5">
            <div class="grid gap-1.5 sm:grid-cols-2">
              <select
                data-ccl-picker-cat="${prefix}"
                aria-label="Filter kategori Katalog CCL"
                class="w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                ${catOpts}
              </select>
              <input
                type="search"
                data-ccl-picker-search="${prefix}"
                placeholder="Cari judul di katalog..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <ul data-ccl-picker-list="${prefix}" class="max-h-32 space-y-1 overflow-y-auto pr-0.5"></ul>
          </div>
        </div>`;
    };

    const linksMarkup = visibleLinks
      .map((item, idx) => {
        const safeHref = getSafeHref(item.url) || '#';
        const safeThumb = getSafeImageUrl(item.imageUrl);
        const ytVideoId = safeHref !== '#' ? extractYouTubeVideoId(safeHref) : null;
        const isYtChannel = Boolean(safeHref !== '#' && !ytVideoId && isYouTubeChannelUrl(safeHref));
        const isCclLink = Boolean(
          safeHref !== '#' && !ytVideoId && !isYtChannel && isAllowedCclEmbedUrl(safeHref)
        );
        const categoryBadge = item.category
          ? `<span class="inline-block rounded-md border border-slate-600/80 bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-emerald-300">${escapeHtml(item.category)}</span>`
          : '';
        const ytBadge = ytVideoId
          ? '<span class="inline-block rounded-md border border-rose-400/45 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">▶ YouTube</span>'
          : isYtChannel
            ? '<span class="inline-block rounded-md border border-rose-400/45 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">▶ Channel YouTube</span>'
            : '';
        const cclBadge = isCclLink
          ? '<span class="inline-block rounded-md border border-sky-400/45 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">🎮 CCL</span>'
          : '';
        const descText = item.description || item.note || '';
        const descMarkup = descText
          ? `<p class="text-xs leading-relaxed text-slate-300">${escapeHtml(descText)}</p>`
          : `<p class="truncate font-mono text-[11px] text-slate-400">${escapeHtml(item.url)}</p>`;
        const thumbMarkup = safeThumb
          ? `<div class="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-700/80 bg-slate-900/90" data-thumb-wrap>
              <img
                src="${escapeHtml(safeThumb)}"
                alt=""
                loading="lazy"
                referrerpolicy="no-referrer"
                data-thumb-img
                class="h-full w-full object-cover"
              />
            </div>`
          : '';

        const itemActionsMarkup = canAdminEditFacility
          ? `<div class="flex shrink-0 flex-col gap-1.5">
              <button
                type="button"
                data-facility-edit-index="${idx}"
                ${isSavingFacility ? 'disabled' : ''}
                title="Edit / ganti tautan fasilitas ini"
                class="flex-1 cursor-pointer rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25 hover:text-white disabled:opacity-50"
              >
                ✏ Edit
              </button>
              <button
                type="button"
                data-facility-delete-index="${idx}"
                ${isSavingFacility ? 'disabled' : ''}
                title="Hapus tautan fasilitas ini"
                class="flex-1 cursor-pointer rounded-xl border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
              >
                🗑 Hapus
              </button>
            </div>`
          : isOwner
            ? `<button
                type="button"
                data-delete-link="${escapeHtml(item.id || String(idx))}"
                data-delete-index="${idx}"
                title="Hapus tautan ini"
                class="shrink-0 cursor-pointer rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
              >
                Hapus
              </button>`
            : '';

        if (ytVideoId) {
          return `
        <li class="flex items-stretch gap-2">
          <div class="flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border border-rose-400/35 bg-slate-800/75 p-3 transition hover:border-rose-400/60">
            <div class="flex items-center gap-3">
              ${thumbMarkup}
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${ytBadge}
                  ${categoryBadge}
                  <span class="truncate text-sm font-semibold text-white">
                    ${escapeHtml(item.title)}
                  </span>
                </div>
                ${descMarkup}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-play-yt-id="${escapeHtml(ytVideoId)}"
                data-play-yt-title="${escapeHtml(item.title)}"
                data-play-yt-url="${escapeHtml(safeHref)}"
                data-play-yt-source="Tautan Rumah"
                class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-400 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-300"
              >
                <span aria-hidden="true">▶</span>
                <span>Putar di Sini</span>
              </button>
              <a
                href="${escapeHtml(safeHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-rose-300/60 hover:bg-slate-900 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-300"
              >
                <span aria-hidden="true">↗</span>
                <span>Buka di YouTube</span>
              </a>
            </div>
          </div>
          ${itemActionsMarkup}
        </li>`;
        }

        if (isYtChannel) {
          return `
        <li class="flex items-stretch gap-2">
          <div class="flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border border-rose-400/35 bg-slate-800/75 p-3 transition hover:border-rose-400/60">
            <div class="flex items-center gap-3">
              ${thumbMarkup}
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${ytBadge}
                  ${categoryBadge}
                  <span class="truncate text-sm font-semibold text-white">
                    ${escapeHtml(item.title)}
                  </span>
                </div>
                ${descMarkup}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <a
                href="${escapeHtml(safeHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-400 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-300"
              >
                <span aria-hidden="true">↗</span>
                <span>Buka Channel YouTube</span>
              </a>
            </div>
          </div>
          ${itemActionsMarkup}
        </li>`;
        }

        if (isCclLink) {
          return `
        <li class="flex items-stretch gap-2">
          <div class="flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border border-sky-400/35 bg-slate-800/75 p-3 transition hover:border-sky-400/65">
            <div class="flex items-center gap-3">
              ${thumbMarkup}
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  ${cclBadge}
                  ${categoryBadge}
                  <span class="truncate text-sm font-semibold text-white">
                    ${escapeHtml(item.title)}
                  </span>
                </div>
                ${descMarkup}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-open-ccl-url="${escapeHtml(safeHref)}"
                data-open-ccl-title="${escapeHtml(item.title)}"
                data-open-ccl-source="Tautan Rumah"
                class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                <span aria-hidden="true">▶</span>
                <span>Buka di Sini</span>
              </button>
              <a
                href="${escapeHtml(safeHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-300/60 hover:bg-slate-900 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-sky-300"
              >
                <span aria-hidden="true">↗</span>
                <span>Tab Baru</span>
              </a>
            </div>
          </div>
          ${itemActionsMarkup}
        </li>`;
        }

        return `
        <li class="flex items-stretch gap-2">
          <a
            href="${escapeHtml(safeHref)}"
            target="_blank"
            rel="noopener noreferrer"
            class="group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-800/70 p-3 transition hover:border-emerald-400/60 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            ${thumbMarkup}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                ${categoryBadge}
                <span class="truncate text-sm font-semibold text-white group-hover:text-emerald-300">
                  ${escapeHtml(item.title)}
                </span>
              </div>
              ${descMarkup}
            </div>
            <span
              aria-hidden="true"
              class="shrink-0 rounded-lg bg-slate-900/70 px-2 py-1 text-xs font-semibold text-slate-300 transition group-hover:bg-emerald-500 group-hover:text-slate-950"
            >
              Buka ↗
            </span>
          </a>
          ${itemActionsMarkup}
        </li>`;
      })
      .join('');

    const pinsMarkup = slotPins
      .map((pin) => {
        const safeHref = getSafeHref(pin.url);
        const ytVideoId = safeHref ? extractYouTubeVideoId(safeHref) : null;
        const isYtChannel = Boolean(safeHref && !ytVideoId && isYouTubeChannelUrl(safeHref));
        const isCclPin = Boolean(
          safeHref && !ytVideoId && !isYtChannel && isAllowedCclEmbedUrl(safeHref)
        );
        return `
        <li class="flex items-stretch gap-2">
          <div class="flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border border-violet-400/35 bg-violet-500/10 p-3">
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-md border border-violet-400/40 bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-violet-200">
                    📌 Pin Saya
                  </span>
                  ${
                    ytVideoId
                      ? '<span class="rounded-md border border-rose-400/45 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">▶ YouTube</span>'
                      : isYtChannel
                        ? '<span class="rounded-md border border-rose-400/45 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">▶ Channel YouTube</span>'
                        : isCclPin
                          ? '<span class="rounded-md border border-sky-400/45 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">🎮 CCL</span>'
                          : ''
                  }
                  <span class="truncate text-sm font-semibold text-white">
                    ${escapeHtml(pin.title)}
                  </span>
                </div>
                ${
                  pin.note
                    ? `<p class="text-xs leading-relaxed text-slate-200/95">${escapeHtml(pin.note)}</p>`
                    : ''
                }
                ${
                  safeHref
                    ? `<p class="truncate font-mono text-[11px] text-sky-300/90">${escapeHtml(safeHref)}</p>`
                    : ''
                }
              </div>
              ${
                safeHref && !ytVideoId && !isYtChannel && !isCclPin
                  ? `<a
                      href="${escapeHtml(safeHref)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="shrink-0 rounded-lg bg-violet-400 px-2.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-violet-300"
                    >
                      Buka ↗
                    </a>`
                  : ''
              }
            </div>
            ${
              ytVideoId
                ? `<div class="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-play-yt-id="${escapeHtml(ytVideoId)}"
                      data-play-yt-title="${escapeHtml(pin.title)}"
                      data-play-yt-url="${escapeHtml(safeHref)}"
                      data-play-yt-source="Pin Pribadi Saya"
                      class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-400 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-300"
                    >
                      <span aria-hidden="true">▶</span>
                      <span>Putar di Sini</span>
                    </button>
                    <a
                      href="${escapeHtml(safeHref)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-violet-300/40 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-violet-100 transition hover:border-rose-300/60 hover:bg-slate-900 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-violet-300"
                    >
                      <span aria-hidden="true">↗</span>
                      <span>Buka di YouTube</span>
                    </a>
                  </div>`
                : isYtChannel
                  ? `<div class="flex flex-wrap items-center gap-2">
                      <a
                        href="${escapeHtml(safeHref)}"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-400 active:scale-95 focus:outline-none focus:ring-2 focus:ring-rose-300"
                      >
                        <span aria-hidden="true">↗</span>
                        <span>Buka Channel YouTube</span>
                      </a>
                    </div>`
                  : isCclPin
                    ? `<div class="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-open-ccl-url="${escapeHtml(safeHref)}"
                          data-open-ccl-title="${escapeHtml(pin.title)}"
                          data-open-ccl-source="Pin Pribadi Saya"
                          class="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95 focus:outline-none focus:ring-2 focus:ring-sky-300"
                        >
                          <span aria-hidden="true">▶</span>
                          <span>Buka di Sini</span>
                        </button>
                        <a
                          href="${escapeHtml(safeHref)}"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-violet-300/40 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-violet-100 transition hover:border-sky-300/60 hover:bg-slate-900 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-violet-300"
                        >
                          <span aria-hidden="true">↗</span>
                          <span>Tab Baru</span>
                        </a>
                      </div>`
                    : ''
            }
          </div>
          <button
            type="button"
            data-delete-pin="${escapeHtml(pin.id)}"
            title="Hapus pin pribadi ini"
            class="shrink-0 cursor-pointer rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
          >
            Hapus
          </button>
        </li>`;
      })
      .join('');

    const adminBoardEntityLabel = String(facilityBoard?.entityLabel || 'Fasilitas').trim() || 'Fasilitas';
    const adminFacilityFormMarkup =
      activeTab === 'house' && canAdminEditFacility
        ? `
      <section class="mt-4 rounded-2xl border border-amber-400/35 bg-amber-950/20 p-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button
            id="btn-toggle-admin-facility-form"
            type="button"
            aria-expanded="${isAdminFacilityFormOpen}"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-100 transition hover:bg-amber-500/30 active:scale-95"
          >
            <span aria-hidden="true">⚙️</span>
            <span>${
              editingFacilityIdx >= 0
                ? `Edit Tautan ${escapeHtml(adminBoardEntityLabel)} (Admin)`
                : isAdminFacilityFormOpen
                  ? 'Tutup Form Kelola Admin'
                  : `+ Tambah Tautan ${escapeHtml(adminBoardEntityLabel)} (Admin)`
            }</span>
            <span aria-hidden="true">${isAdminFacilityFormOpen ? '▴' : '▾'}</span>
          </button>

          <div class="flex flex-wrap items-center gap-1.5">
            <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
              facilityCustomized
                ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                : 'border-slate-600/80 bg-slate-900/70 text-slate-300'
            }">
              ${facilityCustomized ? '✨ Kurasi Kustom Admin' : '📚 Bawaan / Katalog CCL'}
            </span>
            ${
              facilityCustomized && typeof facilityBoard?.onResetLinks === 'function'
                ? `<button
                    id="btn-reset-facility-board"
                    type="button"
                    ${isSavingFacility ? 'disabled' : ''}
                    class="cursor-pointer rounded-lg border border-slate-600/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-amber-300/60 hover:text-white active:scale-95 disabled:opacity-50"
                  >
                    ↺ Kembalikan ke Bawaan
                  </button>`
                : ''
            }
          </div>
        </div>

        ${
          isAdminFacilityFormOpen
            ? `<div class="mt-3 space-y-2.5 border-t border-amber-400/20 pt-3">
                ${
                  editingFacilityIdx < 0 && isFacilityQuotaFull
                    ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                        Batas maksimal (${MAX_PUBLIC_BOARD_LINKS} tautan) untuk fasilitas ini tercapai. Hapus atau edit tautan lama terlebih dahulu.
                      </p>`
                    : `<form id="form-admin-facility-link" class="space-y-2" novalidate>
                        ${buildCatalogPickerMarkup('facility')}
                        <div class="grid gap-2 sm:grid-cols-2">
                          <input
                            id="input-facility-title"
                            name="title"
                            type="text"
                            required
                            maxlength="${MAX_PUBLIC_BOARD_TITLE_LENGTH}"
                            value="${escapeHtml(facilityDraftTitle)}"
                            placeholder="Judul tautan ${escapeHtml(adminBoardEntityLabel.toLowerCase())} (maks. ${MAX_PUBLIC_BOARD_TITLE_LENGTH} kar)"
                            class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                          />
                          <input
                            id="input-facility-url"
                            name="url"
                            type="url"
                            required
                            maxlength="${LIMITS.maxUrlLength}"
                            value="${escapeHtml(facilityDraftUrl)}"
                            placeholder="https://... (wajib HTTPS)"
                            class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                          />
                        </div>
                        <div>
                          <input
                            id="input-facility-note"
                            name="note"
                            type="text"
                            maxlength="${MAX_PUBLIC_BOARD_NOTE_LENGTH}"
                            value="${escapeHtml(facilityDraftNote)}"
                            placeholder="Catatan / deskripsi singkat (opsional, maks. ${MAX_PUBLIC_BOARD_NOTE_LENGTH} kar)"
                            class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                          />
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span class="font-mono text-[10px] text-amber-200/85">
                            Kunci: ${escapeHtml(facilityBoard.boardKey)} • ${visibleLinks.length}/${MAX_PUBLIC_BOARD_LINKS}
                          </span>
                          <div class="flex items-center gap-2">
                            ${
                              editingFacilityIdx >= 0
                                ? `<button
                                    id="btn-cancel-facility-edit"
                                    type="button"
                                    ${isSavingFacility ? 'disabled' : ''}
                                    class="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                                  >
                                    Batal
                                  </button>`
                                : ''
                            }
                            <button
                              id="btn-submit-facility-link"
                              type="submit"
                              ${isSavingFacility ? 'disabled' : ''}
                              class="cursor-pointer rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-55"
                            >
                              ${
                                isSavingFacility
                                  ? 'Menyimpan...'
                                  : editingFacilityIdx >= 0
                                    ? '💾 Simpan Perubahan'
                                    : '+ Tambah Tautan'
                              }
                            </button>
                          </div>
                        </div>
                      </form>`
                }
              </div>`
            : ''
        }
      </section>`
        : '';

    const ownerFormMarkup =
      activeTab === 'house' && isOwner
        ? `
      <section class="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div class="mb-2.5 flex items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Tambah Tautan Baru
          </h3>
          <span class="text-[11px] text-slate-400">
            Wajib <code class="text-sky-300">https://</code>
          </span>
        </div>

        ${
          isQuotaFull
            ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                Kuota rak ini sudah mencapai batas maksimal (${LIMITS.maxLinksPerSlot} tautan). Hapus tautan lama untuk menambah yang baru.
              </p>`
            : `<form id="form-add-link" class="space-y-2.5" novalidate>
                ${buildCatalogPickerMarkup('link')}
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-link-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    placeholder="Judul tautan (maks. ${LIMITS.maxTitleLength} karakter)"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                  <input
                    id="input-link-url"
                    name="url"
                    type="url"
                    required
                    maxlength="${LIMITS.maxUrlLength}"
                    placeholder="https://contoh.com/materi"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                </div>
                <div>
                  <input
                    id="input-link-image-url"
                    name="imageUrl"
                    type="url"
                    maxlength="${LIMITS.maxImageUrlLength}"
                    placeholder="Link Gambar / Thumbnail (Opsional — https://..., Zero-Upload)"
                    class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                  />
                </div>
                <div class="flex items-center justify-end">
                  <button
                    id="btn-submit-link"
                    type="submit"
                    class="cursor-pointer rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    + Tambah Tautan
                  </button>
                </div>
              </form>`
        }
      </section>`
        : '';

    const pinFormMarkup =
      activeTab === 'pins' && currentUser
        ? `
      <section class="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-violet-300">
            📌 Tambah Pin Memori Pribadi
          </h3>
          <span class="text-[11px] text-slate-400">
            Total Pin: <strong class="text-violet-200">${totalPinsCount} / ${userTier.maxPersonalPins}</strong> (Tier ${escapeHtml(userTier.label)})
          </span>
        </div>

        ${
          isPinQuotaFull
            ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                Kuota Pin Pribadi Tier ${escapeHtml(userTier.label)} (${userTier.maxPersonalPins} pin) sudah penuh. Hapus pin lama untuk menambah yang baru.
              </p>`
            : `<form id="form-add-pin" class="space-y-2" novalidate>
                ${buildCatalogPickerMarkup('pin')}
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-pin-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    placeholder="Judul pin / pengingat (maks. ${LIMITS.maxTitleLength} kar)"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                  />
                  <input
                    id="input-pin-url"
                    name="url"
                    type="url"
                    maxlength="${LIMITS.maxUrlLength}"
                    placeholder="URL opsional (wajib https://)"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                  />
                </div>
                <div>
                  <input
                    id="input-pin-note"
                    name="note"
                    type="text"
                    maxlength="${LIMITS.maxPinNoteLength}"
                    placeholder="Catatan / clue memori singkat (opsional, maks. ${LIMITS.maxPinNoteLength} karakter)"
                    class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
                  />
                </div>
                <div class="flex items-center justify-between gap-2 pt-0.5">
                  <span class="text-[10px] text-slate-400">Hanya terlihat oleh akun Anda sendiri.</span>
                  <button
                    id="btn-submit-pin"
                    type="submit"
                    class="cursor-pointer rounded-lg bg-violet-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-violet-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    + Simpan Pin
                  </button>
                </div>
              </form>`
        }
      </section>`
        : '';

    const footprintFormMarkup =
      activeTab === 'footprints' && showFootprintsTab && currentUser
        ? `
      <section class="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-teal-300">
            👣 Tinggalkan Jejak Publik (FIFO Maks. ${LIMITS.maxFootprintsPerBoard})
          </h3>
          <span class="text-[11px] text-slate-400">
            ${
              isAdminUser
                ? '<strong class="text-amber-300">Mode Admin (Bebas)</strong>'
                : `Hari ini: <strong class="text-teal-200">${dailyFpCount} / ${LIMITS.maxFootprintSendsPerDay}</strong>`
            }
          </span>
        </div>

        ${
          writesBlocked
            ? `<p class="rounded-xl border border-amber-500/45 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                🛡️ ${escapeHtml(CIRCUIT_BREAKER_MESSAGE)}
              </p>`
            : isDailyFpFull
              ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                  Kuota kirim Jejak Publik harian Anda (${LIMITS.maxFootprintSendsPerDay}x/hari) sudah tercapai.
                </p>`
              : isConsecutiveFp
                ? `<p class="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs text-sky-200">
                    Anda baru saja meninggalkan jejak terakhir di papan ini. Tunggu pengunjung lain terlebih dahulu sebelum mengirim lagi.
                  </p>`
                : `<form id="form-add-footprint" class="space-y-2" novalidate>
                    <textarea
                      id="input-footprint-msg"
                      name="message"
                      rows="2"
                      required
                      maxlength="${LIMITS.maxFootprintMessageLength}"
                      placeholder="Tulis salam atau kesan kunjungan singkat (teks polos, maks. ${LIMITS.maxFootprintMessageLength} karakter)..."
                      class="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-400/30"
                    >${escapeHtml(footprintDraft)}</textarea>
                    <div class="flex items-center justify-between gap-2">
                      <span id="footprint-char-counter" class="font-mono text-[11px] text-slate-400">
                        ${footprintDraft.length}/${LIMITS.maxFootprintMessageLength}
                      </span>
                      <button
                        id="btn-submit-footprint"
                        type="submit"
                        class="cursor-pointer rounded-lg bg-teal-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        👣 Kirim Jejak
                      </button>
                    </div>
                  </form>`
        }
      </section>`
        : '';

    const footerNote =
      activeTab === 'footprints'
        ? currentUser
          ? `Jejak Publik FIFO (maks. ${LIMITS.maxFootprintsPerBoard} catatan) • Lazy Load Hemat Kuota`
          : 'Login Google di pojok kanan atas untuk meninggalkan Jejak Publik'
        : activeTab === 'pins'
        ? currentUser
          ? `Pin Pribadi tersimpan di 1 dokumen user_pins • Tier ${escapeHtml(userTier.label)}`
          : 'Login Google di pojok kanan atas untuk menyimpan Pin Pribadi lintas-rumah'
        : footerNoteOverride
          ? footerNoteOverride
        : isSpotBoard
          ? 'Spot Persinggahan Publik (0 Biaya DB) • Gunakan tab Pin Pribadi untuk catatan Anda'
          : activeHouse?.isDemo
            ? 'Rumah Demo (Read-Only) • Login & Buat Rumah untuk mengedit'
            : isOwner
              ? isPrivateMode
                ? 'Mode Pemilik • Disimpan terpisah di sub-koleksi private_rooms'
                : 'Mode Pemilik • Perubahan tersimpan ke Firestore'
              : `Rumah Publik milik ${escapeHtml(activeHouse?.ownerName || 'Pemilik')} (Read-Only)`;

    const privacyBadge = isRoom
      ? isPrivateMode
        ? '<span class="rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">🔒 Kamar Privat</span>'
        : '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">🔓 Kamar Publik</span>'
      : '';

    const privacyControlBar =
      activeTab === 'house' && isRoom && isOwner && onTogglePrivacy
        ? `
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/45 px-5 py-2.5">
          <div class="text-[11px] text-slate-300">
            ${
              isPrivateMode
                ? 'Terkunci bagi pengunjung • Tautan disimpan di <code class="text-amber-300">private_rooms</code>'
                : 'Terbuka bagi semua pengunjung • Tautan tampil di dokumen rumah publik'
            }
          </div>
          <button
            id="btn-toggle-room-privacy"
            type="button"
            ${isTogglingPrivacy || isLoadingPrivate ? 'disabled' : ''}
            class="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-60 ${
              isPrivateMode
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }"
          >
            ${
              isTogglingPrivacy
                ? 'Memindahkan...'
                : isPrivateMode
                  ? 'Ubah ke 🔓 Publik'
                  : 'Ubah ke 🔒 Privat'
            }
          </button>
        </div>`
        : '';

    let mainBodyMarkup = '';
    if (activeTab === 'house') {
      // Papan Hybrid Rumah Demo (v1.5a): Slot #1 Permanen Panduan & Slot #2 Dinamis Juara Siklus
      let hybridPinnedMarkup = '';
      if (isHybridDemoBoard && !isSpotBoard) {
        const safeHelpHref =
          getSafeHref(effectiveFeatured?.helpUrl) || getSafeHref(PLATFORM_HELP_SLOT.defaultHelpUrl);
        const helpYtId = safeHelpHref ? extractYouTubeVideoId(safeHelpHref) : null;
        const isHelpYtChannel = Boolean(
          safeHelpHref && !helpYtId && isYouTubeChannelUrl(safeHelpHref)
        );
        const isHelpCcl = Boolean(
          safeHelpHref && !helpYtId && !isHelpYtChannel && isAllowedCclEmbedUrl(safeHelpHref)
        );
        const helpEmbedTitle =
          !effectiveFeatured?.helpUrl && PLATFORM_HELP_SLOT.defaultHelpTitle
            ? PLATFORM_HELP_SLOT.defaultHelpTitle
            : PLATFORM_HELP_SLOT.title;
        const helpStepsList = PLATFORM_HELP_SLOT.steps
          .map((step, i) => `<li class="flex gap-2"><span class="font-bold text-sky-300">${i + 1}.</span><span>${escapeHtml(step)}</span></li>`)
          .join('');

        const helpActionButtons = helpYtId
          ? `<button
              type="button"
              data-play-yt-id="${escapeHtml(helpYtId)}"
              data-play-yt-title="${escapeHtml(helpEmbedTitle)}"
              data-play-yt-url="${escapeHtml(safeHelpHref)}"
              data-play-yt-source="Panduan Platform"
              class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-400 active:scale-95"
            >
              ▶ Putar di Sini
            </button>
            <a
              href="${escapeHtml(safeHelpHref)}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 rounded-lg border border-rose-400/45 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/20 active:scale-95"
            >
              ↗ Buka di YouTube
            </a>`
          : isHelpYtChannel
            ? `<a
                href="${escapeHtml(safeHelpHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-400 active:scale-95"
              >
                ↗ Buka Channel YouTube
              </a>`
            : isHelpCcl
            ? `<button
                type="button"
                data-open-ccl-url="${escapeHtml(safeHelpHref)}"
                data-open-ccl-title="${escapeHtml(helpEmbedTitle)}"
                data-open-ccl-source="Slot #1 Panduan Platform"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95"
              >
                ▶ Buka di Sini
              </button>
              <a
                href="${escapeHtml(safeHelpHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 rounded-lg border border-sky-400/45 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/20 active:scale-95"
              >
                ↗ Tab Baru
              </a>`
            : safeHelpHref
              ? `<a
                  href="${escapeHtml(safeHelpHref)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95"
                >
                  Buka Panduan ↗
                </a>`
              : '';

        const slot1HelpCard = `
          <li class="rounded-xl border border-sky-400/45 bg-gradient-to-br from-sky-500/15 via-slate-800/80 to-slate-900/90 p-3.5 shadow-sm">
            <div class="flex flex-col gap-3">
              <div class="w-full space-y-1.5">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-md border border-sky-300/45 bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                    🔒 ${escapeHtml(PLATFORM_HELP_SLOT.badge)}
                  </span>
                  ${
                    safeHelpHref
                      ? '<span class="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">CCL E-Book Aktif</span>'
                      : '<span class="rounded-md border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">CCL E-Book Segera Hadir</span>'
                  }
                </div>
                <div class="text-sm font-bold text-white">
                  ${escapeHtml(PLATFORM_HELP_SLOT.title)}
                </div>
                <p class="w-full text-xs leading-relaxed text-slate-300">
                  ${escapeHtml(PLATFORM_HELP_SLOT.summary)}
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                ${helpActionButtons}
                <button
                  type="button"
                  id="btn-toggle-platform-help"
                  aria-expanded="${isHelpExpanded}"
                  class="cursor-pointer rounded-lg border border-sky-400/45 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/20 active:scale-95"
                >
                  ${isHelpExpanded ? 'Tutup Ringkasan' : '📖 Cara Pakai'}
                </button>
              </div>
            </div>
            ${
              isHelpExpanded
                ? `<div class="mt-3 space-y-2 border-t border-sky-400/25 pt-2.5 text-xs text-slate-200">
                    <ul class="space-y-1.5 leading-relaxed">${helpStepsList}</ul>
                    ${
                      !safeHelpHref
                        ? `<p class="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                            ⏳ ${escapeHtml(PLATFORM_HELP_SLOT.ebookPendingNotice)}
                          </p>`
                        : ''
                    }
                  </div>`
                : !safeHelpHref
                  ? `<p class="mt-2 text-[11px] text-amber-200/90">
                      ⏳ ${escapeHtml(PLATFORM_HELP_SLOT.ebookPendingNotice)}
                    </p>`
                  : ''
            }
          </li>`;

        let slot2WinnerCard = '';
        if (isActiveFeaturedWinner(effectiveFeatured)) {
          const winner = effectiveFeatured.winner;
          const winnerTitle = winner.houseName || winner.houseSlug;
          slot2WinnerCard = `
          <li class="rounded-xl border border-amber-400/55 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900/90 p-3.5 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-md border border-amber-300/50 bg-amber-400/25 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    🏆 Slot #2 • Juara Siklus Ini
                  </span>
                  <span class="rounded-md border border-white/15 bg-slate-950/60 px-2 py-0.5 text-[10px] text-amber-100">
                    ✨ Spotlight Aktif
                  </span>
                </div>
                <div class="truncate text-sm font-bold text-white">
                  🏆 Juara Siklus Ini: ${escapeHtml(winnerTitle)}
                </div>
                <p class="truncate text-[11px] text-amber-100/85">
                  ${winner.winnerName ? `Oleh ${escapeHtml(winner.winnerName)} • ` : ''}<span class="font-mono text-amber-200">/?rumah=${escapeHtml(winner.houseSlug)}</span>
                </p>
              </div>
              <button
                type="button"
                data-visit-featured-winner="${escapeHtml(winner.houseSlug)}"
                class="shrink-0 cursor-pointer rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
              >
                Kunjungi Juara ↗
              </button>
            </div>
          </li>`;
        }

        hybridPinnedMarkup = `${slot1HelpCard}${slot2WinnerCard}`;
      }

      // Pintasan ekosistem otomatis untuk wilayah Sekolah (InsightTest) & Pasar (Mother Earth Project)
      let territoryEcoMarkup = '';
      if (!isSpotBoard && meta.territoryId) {
        const territoryCfg = getTerritoryConfig(meta.territoryId);
        const ecoLink = territoryCfg?.ecosystemLink;
        const alreadyListed = Boolean(
          ecoLink && visibleLinks.some((item) => item.url === ecoLink.url)
        );
        if (ecoLink && !alreadyListed) {
          territoryEcoMarkup = `
          <li>
            <a
              href="${escapeHtml(ecoLink.url)}"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex items-center justify-between gap-3 rounded-xl border border-teal-400/40 bg-teal-500/10 p-3 transition hover:border-teal-300/75 hover:bg-teal-500/15"
            >
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-md border border-teal-400/40 bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-200">
                    🌐 Tautan Ekosistem ${escapeHtml(territoryCfg.name)}
                  </span>
                </div>
                <div class="truncate text-sm font-semibold text-white group-hover:text-teal-200">
                  ${escapeHtml(ecoLink.title)}
                </div>
                <p class="text-xs leading-relaxed text-slate-300">${escapeHtml(ecoLink.description)}</p>
              </div>
              <span
                aria-hidden="true"
                class="shrink-0 rounded-lg bg-teal-400 px-2.5 py-1.5 text-xs font-bold text-slate-950 transition group-hover:bg-teal-300"
              >
                Buka ↗
              </span>
            </a>
          </li>`;
        }
      }

      mainBodyMarkup = isLoadingPrivate
        ? `<div class="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs text-amber-200">
            <span class="h-5 w-5 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
            <span>Memuat brankas tautan privat khusus pemilik...</span>
          </div>`
        : `<ul class="space-y-2.5">
            ${hybridPinnedMarkup}
            ${territoryEcoMarkup}
            ${
              linksMarkup ||
              (!hybridPinnedMarkup && !territoryEcoMarkup
                ? `<li class="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                    ${
                      isOwner
                        ? isPrivateMode
                          ? 'Kamar privat ini masih kosong. Tautan yang ditambahkan akan tersimpan terpisah khusus untuk Anda.'
                          : 'Rak/kamar ini masih kosong. Tambahkan tautan pertama Anda lewat formulir di bawah.'
                        : isSpotBoard
                          ? 'Spot Persinggahan ini bersifat publik (0 biaya DB). Beralih ke tab 📌 Pin Pribadi Saya untuk menyimpan catatan & tautan memori pribadi Anda di lokasi ini.'
                          : 'Belum ada tautan yang disimpan di ruang ini.'
                    }
                  </li>`
                : isOwner
                  ? `<li class="rounded-xl border border-dashed border-slate-700/80 p-3 text-center text-[11px] text-slate-400">
                      Slot #3 dst. masih kosong. Tambahkan tautan rumah Anda lewat formulir di bawah.
                    </li>`
                  : '')
            }
          </ul>`;
    } else if (activeTab === 'footprints') {
      const reversedEntries = [...footprintEntries].reverse();
      const footprintsMarkup = reversedEntries
        .map((entry) => {
          const canDelete = Boolean(
            currentUser && (isAdminUser || entry.uid === currentUser.uid) && !writesBlocked
          );
          const timeStr = formatFootprintTime(entry.createdAt);
          return `
            <li class="flex items-start justify-between gap-2.5 rounded-xl border border-teal-400/25 bg-teal-500/5 p-3">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-md border border-teal-400/35 bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold text-teal-200">
                    👣 ${escapeHtml(entry.authorName)}
                  </span>
                  ${
                    currentUser?.uid && entry.uid === currentUser.uid
                      ? '<span class="rounded-md border border-sky-400/35 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-sky-200">Anda</span>'
                      : ''
                  }
                  ${
                    timeStr
                      ? `<span class="text-[10px] text-slate-400">${escapeHtml(timeStr)}</span>`
                      : ''
                  }
                </div>
                <p class="break-words text-xs leading-relaxed text-slate-200">${escapeHtml(entry.message)}</p>
              </div>
              ${
                canDelete
                  ? `<button
                      type="button"
                      data-delete-footprint="${escapeHtml(entry.id)}"
                      title="${isAdminUser ? 'Moderasi: Hapus jejak ini' : 'Hapus jejak saya'}"
                      class="shrink-0 cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
                    >
                      🗑 Hapus
                    </button>`
                  : ''
              }
            </li>`;
        })
        .join('');

      mainBodyMarkup = isLoadingFootprints
        ? `<div class="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs text-teal-200">
            <span class="h-5 w-5 animate-spin rounded-full border-2 border-teal-400 border-t-transparent"></span>
            <span>Memuat Jejak Publik papan ini...</span>
          </div>`
        : `<div class="space-y-2.5">
            ${
              !currentUser
                ? `<div class="rounded-xl border border-teal-400/30 bg-teal-500/10 px-3.5 py-2.5 text-xs text-slate-200">
                    Silakan <strong>Login Google</strong> di pojok kanan atas untuk ikut meninggalkan Jejak Publik singkat di papan ini.
                  </div>`
                : ''
            }
            <ul class="space-y-2">
              ${
                footprintsMarkup ||
                `<li class="rounded-xl border border-dashed border-teal-400/30 bg-teal-500/5 p-4 text-center text-xs text-slate-300">
                  Belum ada Jejak Publik di papan ini. Jadilah pengunjung pertama yang menyapa!
                </li>`
              }
            </ul>
          </div>`;
    } else if (!currentUser) {
      mainBodyMarkup = `
        <div class="space-y-2.5 rounded-2xl border border-violet-400/35 bg-violet-500/10 p-5 text-center">
          <div class="text-2xl" aria-hidden="true">📌</div>
          <p class="text-sm font-bold text-white">Login Diperlukan untuk Pin Pribadi</p>
          <p class="text-xs leading-relaxed text-slate-300">
            Silakan <strong>Login Google</strong> terlebih dahulu di pojok kanan atas agar Anda dapat menaruh catatan &amp; tautan pribadi di rak atau kamar publik milik siapa saja sebagai jangkar memori personal.
          </p>
        </div>`;
    } else if (isLoadingPins) {
      mainBodyMarkup = `
        <div class="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs text-violet-200">
          <span class="h-5 w-5 animate-spin rounded-full border-2 border-violet-400 border-t-transparent"></span>
          <span>Memuat Pin Memori Pribadi Anda...</span>
        </div>`;
    } else {
      mainBodyMarkup = `
        <ul class="space-y-2.5">
          ${
            pinsMarkup ||
            `<li class="rounded-xl border border-dashed border-violet-400/35 bg-violet-500/5 p-4 text-center text-xs text-slate-300">
              Belum ada Pin Pribadi Anda di <strong>${escapeHtml(meta.name)}</strong>${
                isSpotBoard ? ' pada spot persinggahan ini' : ' pada rumah ini'
              }. Tambahkan catatan/tautan memori pribadi Anda di bawah!
            </li>`
          }
        </ul>`;
    }

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.accentClass}">
                ${escapeHtml(meta.location)}
              </span>
              <span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                ${
                  isSpotBoard
                    ? `📚 ${visibleLinks.length} tautan • 📌 ${slotPins.length} pin`
                    : isCollectionBoard
                      ? `📚 ${visibleLinks.length} koleksi • 📌 ${slotPins.length} pin`
                      : `${visibleLinks.length} / ${LIMITS.maxLinksPerSlot} tautan`
                }
              </span>
              ${privacyBadge}
              ${
                isOwner
                  ? '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">Mode Edit</span>'
                  : canAdminEditFacility
                    ? '<span class="rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">⚙️ Mode Admin</span>'
                    : ''
              }
            </div>
            <h2 id="modal-rak-title" class="truncate text-lg font-bold tracking-tight text-white">
              ${escapeHtml(meta.name)}
            </h2>
            <p class="modal-landscape-desc text-xs text-slate-400">${escapeHtml(meta.description)}</p>
          </div>
          <button
            type="button"
            data-close-modal
            aria-label="Tutup jendela rak"
            class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <!-- Tab Switcher: Tautan Rumah vs Pin Pribadi Saya (+ Jejak Publik untuk Papan Spot & Papan Taman) -->
        <nav
          role="tablist"
          aria-label="Tipe konten slot"
          class="modal-landscape-tabs grid shrink-0 ${showFootprintsTab ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5 border-b border-slate-800 bg-slate-950/55 px-5 py-2.5"
        >
          <button
            type="button"
            role="tab"
            data-rak-tab="house"
            aria-selected="${activeTab === 'house'}"
            class="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition active:scale-[0.99] ${
              activeTab === 'house'
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 shadow-sm'
                : 'border-white/10 bg-slate-900/45 text-slate-300 hover:border-white/25 hover:text-white'
            }"
          >
            <span aria-hidden="true">📚</span>
            <span class="truncate">Tautan</span>
            <span class="rounded-full bg-slate-950/60 px-1.5 py-0.5 text-[10px]">${visibleLinks.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            data-rak-tab="pins"
            aria-selected="${activeTab === 'pins'}"
            class="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition active:scale-[0.99] ${
              activeTab === 'pins'
                ? 'border-violet-400/55 bg-violet-500/20 text-violet-100 shadow-sm'
                : 'border-white/10 bg-slate-900/45 text-slate-300 hover:border-white/25 hover:text-white'
            }"
          >
            <span aria-hidden="true">📌</span>
            <span class="truncate">Pin Saya</span>
            ${
              currentUser
                ? `<span class="rounded-full bg-slate-950/60 px-1.5 py-0.5 text-[10px]">${slotPins.length}</span>`
                : ''
            }
          </button>
          ${
            showFootprintsTab
              ? `<button
                  type="button"
                  role="tab"
                  data-rak-tab="footprints"
                  aria-selected="${activeTab === 'footprints'}"
                  class="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition active:scale-[0.99] ${
                    activeTab === 'footprints'
                      ? 'border-teal-400/55 bg-teal-500/20 text-teal-100 shadow-sm'
                      : 'border-white/10 bg-slate-900/45 text-slate-300 hover:border-white/25 hover:text-white'
                  }"
                >
                  <span aria-hidden="true">👣</span>
                  <span class="truncate">Jejak Publik</span>
                  ${
                    hasLoadedFootprints
                      ? `<span class="rounded-full bg-slate-950/60 px-1.5 py-0.5 text-[10px]">${footprintEntries.length}</span>`
                      : ''
                  }
                </button>`
              : ''
          }
        </nav>

        ${privacyControlBar}

        <div
          data-rak-links-wrap
          class="modal-landscape-body modal-scroll-body min-h-0 flex-1 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${globalWinnerStripMarkup}
          ${
            treasureStage1Card
              ? `<div class="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-slate-900/90 p-3.5 shadow-md">
                  <div class="min-w-0 flex-1 space-y-1">
                    <span class="inline-block rounded-full border border-amber-300/50 bg-amber-400/25 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      🧭 Petunjuk Lokasi Peta • Tahap 1
                    </span>
                    <div class="text-sm font-bold text-white">
                      🗺️ Gulungan Peta 3D Terlihat di ${escapeHtml(treasureStage1Card.locationTitle || 'Wilayah Ini')}
                    </div>
                    <p class="text-xs leading-relaxed text-amber-100/90">
                      Carilah wujud <strong>Gulungan Peta 3D fisik</strong> di sekitar <strong>${escapeHtml(treasureStage1Card.areaLabel || 'area sekitar')}</strong>${
                        treasureStage1Card.mountLabel
                          ? ` (${escapeHtml(treasureStage1Card.mountLabel)})`
                          : ''
                      }, lalu klik/tap objek 3D-nya langsung untuk mengambil peta!
                    </p>
                  </div>
                  <button
                    id="btn-open-treasure-journal-hint"
                    type="button"
                    class="shrink-0 cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
                  >
                    🧭 Buka Jurnal Petunjuk
                  </button>
                </div>`
              : ''
          }
          ${
            feedbackMsg
              ? `<p class="mb-3 rounded-xl border px-3 py-2 text-xs ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
          ${mainBodyMarkup}
          ${adminFacilityFormMarkup}
          ${ownerFormMarkup}
          ${pinFormMarkup}
          ${footprintFormMarkup}
        </div>

        <footer class="modal-landscape-footer flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <span class="truncate text-[11px] text-slate-400">${footerNote}</span>
          <button
            type="button"
            data-close-modal
            class="shrink-0 cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelectorAll('[data-rak-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-rak-tab');
        const nextTab =
          raw === 'pins'
            ? 'pins'
            : raw === 'footprints' && showFootprintsTab
              ? 'footprints'
              : 'house';
        if (nextTab === activeTab) return;
        activeTab = nextTab;
        feedbackMsg = '';
        render();
        if (activeTab === 'footprints' && !hasLoadedFootprints) {
          triggerLazyLoadFootprints(false);
        }
      });
    });

    dialog.querySelector('#btn-toggle-platform-help')?.addEventListener('click', () => {
      isHelpExpanded = !isHelpExpanded;
      render();
    });

    dialog.querySelectorAll('[data-visit-featured-winner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const winnerSlug = btn.getAttribute('data-visit-featured-winner');
        if (!winnerSlug) return;
        dialog.close();
        if (typeof onVisitFeaturedHouse === 'function') {
          onVisitFeaturedHouse(winnerSlug);
        } else {
          window.location.assign(`/?rumah=${encodeURIComponent(winnerSlug)}`);
        }
      });
    });

    dialog.querySelector('#btn-open-treasure-journal-hint')?.addEventListener('click', () => {
      dialog.close();
      if (typeof treasureStage1Card?.onOpenJournal === 'function') {
        treasureStage1Card.onOpenJournal();
      }
    });

    if (activeTab === 'house' && isRoom && isOwner && onTogglePrivacy) {
      dialog.querySelector('#btn-toggle-room-privacy')?.addEventListener('click', async () => {
        const nextPrivacy = activePrivacy === 'private' ? 'public' : 'private';
        isTogglingPrivacy = true;
        feedbackMsg = '';
        render();

        try {
          const result = await onTogglePrivacy(slotId, nextPrivacy);
          if (result?.house) activeHouse = result.house;
          activePrivacy = nextPrivacy;
          if (nextPrivacy === 'private') {
            privateLinks = Array.isArray(result?.links) ? result.links : [];
          }
          feedbackMsg =
            nextPrivacy === 'private'
              ? 'Kamar kini bersifat Privat & terkunci untuk pengunjung (tautan dipindahkan ke sub-koleksi private_rooms).'
              : 'Kamar kini bersifat Publik & pintu terbuka bagi pengunjung.';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal mengubah status privasi kamar.';
          feedbackTone = 'error';
        } finally {
          isTogglingPrivacy = false;
          render();
        }
      });
    }

    // Tombol pemutar YouTube dalam frame ("▶ Putar di Sini") pada Slot #1, Tautan Rumah & Pin Pribadi
    dialog.querySelectorAll('[data-play-yt-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const videoId = btn.getAttribute('data-play-yt-id') || '';
        const title = btn.getAttribute('data-play-yt-title') || 'Video YouTube';
        const url = btn.getAttribute('data-play-yt-url') || '';
        const sourceLabel = btn.getAttribute('data-play-yt-source') || 'Tautan Video';
        if (!videoId) return;
        openModalYoutube({ videoId, title, url, sourceLabel });
      });
    });

    // Tombol pemutar Iframe CCL ("▶ Buka di Sini") pada Slot #1, Tautan Rumah & Pin Pribadi
    dialog.querySelectorAll('[data-open-ccl-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-open-ccl-url') || '';
        const title = btn.getAttribute('data-open-ccl-title') || 'Aplikasi CCL';
        const sourceLabel = btn.getAttribute('data-open-ccl-source') || 'Tautan CCL';
        if (!url) return;
        openModalCclEmbed({ url, title, sourceLabel });
      });
    });

    // Pemilih terlipat "📚 Ambil dari Katalog CCL" pada form Tambah Tautan & Tambah Pin Pribadi
    const bindCatalogPicker = (prefix, { titleInputId, urlInputId, noteInputId = '' }) => {
      const root = dialog.querySelector(`[data-ccl-picker="${prefix}"]`);
      if (!root || !cclCatalogItems.length) return;
      const toggleBtn = root.querySelector(`[data-ccl-picker-toggle="${prefix}"]`);
      const chevron = root.querySelector(`[data-ccl-picker-chevron="${prefix}"]`);
      const panel = root.querySelector(`[data-ccl-picker-panel="${prefix}"]`);
      const catSelect = root.querySelector(`[data-ccl-picker-cat="${prefix}"]`);
      const searchInput = root.querySelector(`[data-ccl-picker-search="${prefix}"]`);
      const listEl = root.querySelector(`[data-ccl-picker-list="${prefix}"]`);

      const renderPickerItems = () => {
        if (!listEl) return;
        const selectedCat = catSelect?.value || '';
        const q = String(searchInput?.value || '').trim().toLowerCase();
        const filtered = cclCatalogItems.filter((item) => {
          if (selectedCat && item.category !== selectedCat) return false;
          if (!q) return true;
          return `${item.title} ${item.category} ${item.note || ''} ${item.url}`
            .toLowerCase()
            .includes(q);
        });

        if (!filtered.length) {
          listEl.innerHTML =
            '<li class="rounded-lg border border-dashed border-slate-700 px-2.5 py-2 text-center text-[11px] text-slate-400">Tidak ada item katalog yang cocok.</li>';
          return;
        }

        listEl.innerHTML = filtered
          .map(
            (item) => `
              <li>
                <button
                  type="button"
                  data-pick-ccl-id="${escapeHtml(item.id)}"
                  class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-left transition hover:border-sky-400/55 hover:bg-sky-500/15"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <span class="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">${escapeHtml(item.category)}</span>
                      <span class="truncate text-[11px] font-semibold text-white">${escapeHtml(item.title)}</span>
                    </div>
                    ${
                      item.note
                        ? `<p class="truncate text-[10px] text-slate-400">${escapeHtml(item.note)}</p>`
                        : ''
                    }
                  </div>
                  <span class="shrink-0 text-[10px] font-bold text-sky-300">Pilih</span>
                </button>
              </li>`
          )
          .join('');

        listEl.querySelectorAll('[data-pick-ccl-id]').forEach((pickBtn) => {
          pickBtn.addEventListener('click', () => {
            const pickedId = pickBtn.getAttribute('data-pick-ccl-id');
            const item = cclCatalogItems.find((c) => c.id === pickedId);
            if (!item) return;
            const titleEl = dialog.querySelector(`#${titleInputId}`);
            const urlEl = dialog.querySelector(`#${urlInputId}`);
            const noteEl = noteInputId ? dialog.querySelector(`#${noteInputId}`) : null;
            if (titleEl) titleEl.value = String(item.title || '').slice(0, LIMITS.maxTitleLength);
            if (urlEl) urlEl.value = item.url || '';
            if (noteEl && item.note && !noteEl.value.trim()) {
              noteEl.value = String(item.note).slice(0, LIMITS.maxPinNoteLength);
            }
            if (panel) panel.classList.add('hidden');
            if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
            if (chevron) chevron.textContent = '▾';
            titleEl?.focus();
          });
        });
      };

      toggleBtn?.addEventListener('click', () => {
        const isHidden = panel?.classList.contains('hidden');
        panel?.classList.toggle('hidden', !isHidden);
        toggleBtn.setAttribute('aria-expanded', String(Boolean(isHidden)));
        if (chevron) chevron.textContent = isHidden ? '▴' : '▾';
        if (isHidden) renderPickerItems();
      });

      catSelect?.addEventListener('change', renderPickerItems);
      searchInput?.addEventListener('input', renderPickerItems);
    };

    bindCatalogPicker('link', {
      titleInputId: 'input-link-title',
      urlInputId: 'input-link-url',
    });
    bindCatalogPicker('pin', {
      titleInputId: 'input-pin-title',
      urlInputId: 'input-pin-url',
      noteInputId: 'input-pin-note',
    });
    bindCatalogPicker('facility', {
      titleInputId: 'input-facility-title',
      urlInputId: 'input-facility-url',
      noteInputId: 'input-facility-note',
    });

    if (activeTab === 'house' && canAdminEditFacility) {
      const refreshFacilitySlotFromResolver = () => {
        if (typeof facilityBoard.resolveLinks === 'function') {
          const fresh = facilityBoard.resolveLinks();
          activeHouse = {
            ...activeHouse,
            slots: {
              ...(activeHouse?.slots || {}),
              [slotId]: Array.isArray(fresh) ? fresh : [],
            },
          };
        }
      };

      dialog.querySelector('#btn-toggle-admin-facility-form')?.addEventListener('click', () => {
        isAdminFacilityFormOpen = !isAdminFacilityFormOpen;
        if (!isAdminFacilityFormOpen) {
          editingFacilityIdx = -1;
          facilityDraftTitle = '';
          facilityDraftUrl = '';
          facilityDraftNote = '';
        }
        render();
      });

      dialog.querySelector('#btn-cancel-facility-edit')?.addEventListener('click', () => {
        editingFacilityIdx = -1;
        facilityDraftTitle = '';
        facilityDraftUrl = '';
        facilityDraftNote = '';
        render();
      });

      dialog.querySelectorAll('[data-facility-edit-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-facility-edit-index'));
          const target = visibleLinks[idx];
          if (!target) return;
          editingFacilityIdx = idx;
          facilityDraftTitle = String(target.title || '');
          facilityDraftUrl = String(target.url || '');
          facilityDraftNote = String(target.note ?? target.description ?? '');
          isAdminFacilityFormOpen = true;
          feedbackMsg = '';
          render();
          dialog.querySelector('#input-facility-title')?.focus();
        });
      });

      dialog.querySelectorAll('[data-facility-delete-index]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const idx = Number(btn.getAttribute('data-facility-delete-index'));
          if (idx < 0 || idx >= visibleLinks.length || isSavingFacility) return;
          const targetItem = visibleLinks[idx];
          const targetTitle = targetItem?.title || targetItem?.url || 'tautan ini';
          const confirmed = await confirmDeleteAction({
            title: `Hapus Tautan ${adminBoardEntityLabel}?`,
            itemLabel: targetTitle,
            message: `Yakin ingin menghapus tautan "${targetTitle}" dari ${meta.name}? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: 'Ya, Hapus',
            cancelText: 'Batal',
          });
          if (!confirmed || !dialog.open) return;

          isSavingFacility = true;
          feedbackMsg = '';
          render();
          try {
            const nextList = visibleLinks
              .filter((_, i) => i !== idx)
              .map((item) => ({
                id: item.id,
                title: item.title,
                url: item.url,
                note: item.note ?? item.description ?? '',
              }));
            await facilityBoard.onSaveLinks(facilityBoard.boardKey, nextList);
            facilityCustomized = true;
            if (editingFacilityIdx === idx) {
              editingFacilityIdx = -1;
              facilityDraftTitle = '';
              facilityDraftUrl = '';
              facilityDraftNote = '';
            }
            refreshFacilitySlotFromResolver();
            feedbackMsg = `Tautan ${adminBoardEntityLabel.toLowerCase()} berhasil dihapus & disimpan.`;
            feedbackTone = 'info';
          } catch (err) {
            feedbackMsg =
              err?.message || `Gagal menghapus tautan ${adminBoardEntityLabel.toLowerCase()}.`;
            feedbackTone = 'error';
          } finally {
            isSavingFacility = false;
            if (dialog.open) render();
          }
        });
      });

      dialog.querySelector('#btn-reset-facility-board')?.addEventListener('click', async () => {
        if (isSavingFacility || typeof facilityBoard.onResetLinks !== 'function') return;
        const confirmed = await confirmDeleteAction({
          title: 'Kembalikan Daftar Tautan ke Bawaan?',
          itemLabel: meta.name,
          message: `Yakin ingin menghapus seluruh kurasi kustom pada "${meta.name}" dan mengembalikannya ke daftar bawaan / Katalog CCL?`,
          confirmText: 'Ya, Kembalikan',
          cancelText: 'Batal',
          tone: 'warning',
        });
        if (!confirmed || !dialog.open) return;

        isSavingFacility = true;
        feedbackMsg = '';
        render();
        try {
          await facilityBoard.onResetLinks(facilityBoard.boardKey);
          facilityCustomized = false;
          editingFacilityIdx = -1;
          facilityDraftTitle = '';
          facilityDraftUrl = '';
          facilityDraftNote = '';
          refreshFacilitySlotFromResolver();
          feedbackMsg = `↺ Tautan ${adminBoardEntityLabel.toLowerCase()} dikembalikan ke daftar bawaan / Katalog CCL.`;
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg =
            err?.message || `Gagal mengembalikan daftar bawaan ${adminBoardEntityLabel.toLowerCase()}.`;
          feedbackTone = 'error';
        } finally {
          isSavingFacility = false;
          if (dialog.open) render();
        }
      });

      const facilityForm = dialog.querySelector('#form-admin-facility-link');
      facilityForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingFacility) return;
        const formData = new FormData(facilityForm);
        const rawTitle = String(formData.get('title') || '').replace(/\s+/g, ' ').trim();
        const rawUrl = String(formData.get('url') || '').trim();
        const rawNote = String(formData.get('note') || '').replace(/\s+/g, ' ').trim();

        facilityDraftTitle = rawTitle;
        facilityDraftUrl = rawUrl;
        facilityDraftNote = rawNote;

        if (!rawTitle) {
          feedbackMsg = `Judul tautan ${adminBoardEntityLabel.toLowerCase()} wajib diisi.`;
          feedbackTone = 'error';
          render();
          return;
        }
        if (rawTitle.length > MAX_PUBLIC_BOARD_TITLE_LENGTH) {
          feedbackMsg = `Judul maksimal ${MAX_PUBLIC_BOARD_TITLE_LENGTH} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }
        const urlCheck = validateHttpsUrl(rawUrl, {
          allowEmpty: false,
          maxLength: LIMITS.maxUrlLength,
        });
        if (!urlCheck.ok) {
          feedbackMsg = urlCheck.error;
          feedbackTone = 'error';
          render();
          return;
        }
        if (rawNote.length > MAX_PUBLIC_BOARD_NOTE_LENGTH) {
          feedbackMsg = `Catatan maksimal ${MAX_PUBLIC_BOARD_NOTE_LENGTH} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }

        isSavingFacility = true;
        feedbackMsg = '';
        render();

        try {
          const baseList = visibleLinks.map((item) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            note: item.note ?? item.description ?? '',
          }));
          const isEdit = editingFacilityIdx >= 0 && editingFacilityIdx < baseList.length;
          const entry = {
            id: isEdit
              ? baseList[editingFacilityIdx].id || `pb-${Date.now()}`
              : `pb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: rawTitle,
            url: urlCheck.value,
            note: rawNote,
          };

          const nextList = isEdit
            ? baseList.map((item, i) => (i === editingFacilityIdx ? entry : item))
            : [...baseList, entry];

          await facilityBoard.onSaveLinks(facilityBoard.boardKey, nextList);
          facilityCustomized = true;
          editingFacilityIdx = -1;
          facilityDraftTitle = '';
          facilityDraftUrl = '';
          facilityDraftNote = '';
          refreshFacilitySlotFromResolver();
          feedbackMsg = isEdit
            ? `✅ Perubahan tautan ${adminBoardEntityLabel.toLowerCase()} berhasil disimpan!`
            : `✅ Tautan baru berhasil ditambahkan ke ${adminBoardEntityLabel.toLowerCase()}!`;
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg =
            err?.message || `Gagal menyimpan tautan ${adminBoardEntityLabel.toLowerCase()}.`;
          feedbackTone = 'error';
        } finally {
          isSavingFacility = false;
          if (dialog.open) render();
        }
      });
    }

    // Fallback rapi bila URL gambar eksternal gagal dimuat
    dialog.querySelectorAll('img[data-thumb-img]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          const wrap = img.closest('[data-thumb-wrap]');
          if (!wrap) return;
          wrap.innerHTML =
            '<div class="flex h-full w-full items-center justify-center bg-slate-800/90 text-lg text-slate-400" title="Gambar gagal dimuat" aria-hidden="true">🖼️</div>';
        },
        { once: true }
      );
    });

    if (activeTab === 'house' && isOwner && onAddLink) {
      const form = dialog.querySelector('#form-add-link');
      const submitBtn = dialog.querySelector('#btn-submit-link');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const title = String(formData.get('title') || '');
        const url = String(formData.get('url') || '');
        const imageUrl = String(formData.get('imageUrl') || '');

        const check = validateLinkInput({
          title,
          url,
          imageUrl,
          currentCount: visibleLinks.length,
        });

        if (!check.ok) {
          feedbackMsg = check.error;
          feedbackTone = 'error';
          render();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Memeriksa keamanan...';
        }

        try {
          const serverCheck = await verifyLinkWithServer(check.value.url);
          if (!serverCheck.ok) {
            feedbackMsg = serverCheck.error || 'Tautan ditolak oleh validasi keamanan.';
            feedbackTone = 'error';
            render();
            return;
          }

          let verifiedImageUrl = check.value.imageUrl;
          if (verifiedImageUrl) {
            const imgServerCheck = await verifyLinkWithServer(verifiedImageUrl);
            if (!imgServerCheck.ok) {
              feedbackMsg = `Link Gambar / Thumbnail: ${imgServerCheck.error || 'Ditolak oleh validasi keamanan.'}`;
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedImageUrl = imgServerCheck.url || verifiedImageUrl;
          }

          if (submitBtn) {
            submitBtn.textContent = 'Menyimpan...';
          }

          const saveResult = await onAddLink(
            slotId,
            {
              title: check.value.title,
              url: serverCheck.url || check.value.url,
              imageUrl: verifiedImageUrl,
            },
            { isPrivate: isRoom && activePrivacy === 'private' }
          );
          if (isRoom && activePrivacy === 'private') {
            privateLinks = Array.isArray(saveResult) ? saveResult : privateLinks;
          } else if (saveResult) {
            activeHouse = saveResult;
          }
          feedbackMsg =
            isRoom && activePrivacy === 'private'
              ? 'Tautan privat lolos validasi & tersimpan aman di sub-koleksi private_rooms.'
              : 'Tautan lolos validasi & berhasil disimpan ke rak.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan tautan ke Firestore.';
          feedbackTone = 'error';
          render();
        }
      });
    }

    if (activeTab === 'house' && isOwner && onDeleteLink) {
      dialog.querySelectorAll('[data-delete-link]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const linkId = btn.getAttribute('data-delete-link');
          const idx = Number(btn.getAttribute('data-delete-index'));
          const currentLinks = getActiveLinks();
          const targetItem =
            currentLinks.find((item) => String(item?.id || '') === String(linkId || '')) ||
            currentLinks[idx];
          const targetTitle = targetItem?.title || targetItem?.url || 'tautan ini';

          const confirmed = await confirmDeleteAction({
            title: 'Hapus Tautan?',
            itemLabel: targetTitle,
            message: `Yakin ingin menghapus tautan "${targetTitle}"? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: 'Ya, Hapus',
            cancelText: 'Batal',
          });
          if (!confirmed || !dialog.open) return;

          btn.disabled = true;
          btn.textContent = '...';

          try {
            const key = linkId && linkId !== String(idx) ? linkId : idx;
            const deleteResult = await onDeleteLink(slotId, key, {
              isPrivate: isRoom && activePrivacy === 'private',
            });
            if (isRoom && activePrivacy === 'private') {
              privateLinks = Array.isArray(deleteResult) ? deleteResult : privateLinks;
            } else if (deleteResult) {
              activeHouse = deleteResult;
            }
            feedbackMsg = 'Tautan berhasil dihapus.';
            feedbackTone = 'info';
            render();
          } catch (err) {
            feedbackMsg = err?.message || 'Gagal menghapus tautan.';
            feedbackTone = 'error';
            render();
          }
        });
      });
    }

    if (activeTab === 'pins' && currentUser && onAddPersonalPin) {
      const pinForm = dialog.querySelector('#form-add-pin');
      const pinSubmitBtn = dialog.querySelector('#btn-submit-pin');

      pinForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(pinForm);
        const title = String(formData.get('title') || '');
        const url = String(formData.get('url') || '');
        const note = String(formData.get('note') || '');

        const check = validatePersonalPinInput({
          title,
          url,
          note,
          currentTotalCount: allPersonalPins.length,
          maxPersonalPins: userTier.maxPersonalPins,
        });

        if (!check.ok) {
          feedbackMsg = check.error;
          feedbackTone = 'error';
          render();
          return;
        }

        if (pinSubmitBtn) {
          pinSubmitBtn.disabled = true;
          pinSubmitBtn.textContent = check.value.url ? 'Memeriksa URL...' : 'Menyimpan...';
        }

        try {
          let verifiedUrl = check.value.url;
          if (verifiedUrl) {
            const serverCheck = await verifyLinkWithServer(verifiedUrl);
            if (!serverCheck.ok) {
              feedbackMsg = serverCheck.error || 'URL pin ditolak pemeriksaan keamanan.';
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedUrl = serverCheck.url || verifiedUrl;
          }

          if (pinSubmitBtn) {
            pinSubmitBtn.textContent = 'Menyimpan...';
          }

          allPersonalPins = await onAddPersonalPin({
            houseSlug: houseSlugKey,
            slotId,
            title: check.value.title,
            url: verifiedUrl,
            note: check.value.note,
          });
          feedbackMsg = '📌 Pin Pribadi berhasil disimpan ke dokumen pribadi Anda.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan Pin Pribadi ke Firestore.';
          feedbackTone = 'error';
          render();
        }
      });
    }

    if (activeTab === 'pins' && currentUser && onDeletePersonalPin) {
      dialog.querySelectorAll('[data-delete-pin]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const pinId = btn.getAttribute('data-delete-pin');
          if (!pinId) return;
          const targetPin = allPersonalPins.find((p) => String(p?.id || '') === String(pinId));
          const pinTitle = targetPin?.title || targetPin?.note || 'Pin Pribadi ini';

          const confirmed = await confirmDeleteAction({
            title: 'Hapus Pin Pribadi?',
            itemLabel: pinTitle,
            message: `Yakin ingin menghapus Pin Pribadi "${pinTitle}"? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: 'Ya, Hapus',
            cancelText: 'Batal',
          });
          if (!confirmed || !dialog.open) return;

          btn.disabled = true;
          btn.textContent = '...';

          try {
            allPersonalPins = await onDeletePersonalPin(pinId);
            feedbackMsg = 'Pin Pribadi berhasil dihapus.';
            feedbackTone = 'info';
            render();
          } catch (err) {
            feedbackMsg = err?.message || 'Gagal menghapus Pin Pribadi.';
            feedbackTone = 'error';
            render();
          }
        });
      });
    }

    if (activeTab === 'footprints' && showFootprintsTab && currentUser && onAddFootprint) {
      const fpForm = dialog.querySelector('#form-add-footprint');
      const fpInput = dialog.querySelector('#input-footprint-msg');
      const fpCounter = dialog.querySelector('#footprint-char-counter');
      const fpSubmitBtn = dialog.querySelector('#btn-submit-footprint');

      fpInput?.addEventListener('input', () => {
        footprintDraft = fpInput.value;
        if (fpCounter) {
          fpCounter.textContent = `${footprintDraft.length}/${LIMITS.maxFootprintMessageLength}`;
        }
      });

      fpForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = String(fpInput?.value || footprintDraft || '');
        if (fpSubmitBtn) {
          fpSubmitBtn.disabled = true;
          fpSubmitBtn.textContent = 'Mengirim...';
        }
        try {
          footprintEntries = await onAddFootprint(footprintBoardId, msg);
          hasLoadedFootprints = true;
          footprintDraft = '';
          feedbackMsg = '👣 Jejak Publik Anda berhasil dicatat di papan ini!';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal mengirim Jejak Publik.';
          feedbackTone = 'error';
          render();
        }
      });
    }

    if (activeTab === 'footprints' && showFootprintsTab && currentUser && onDeleteFootprint) {
      dialog.querySelectorAll('[data-delete-footprint]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const entryId = btn.getAttribute('data-delete-footprint');
          if (!entryId) return;
          const targetEntry = footprintEntries.find((e) => String(e?.id || '') === String(entryId));
          const author = targetEntry?.authorName || 'Pengunjung';
          const snippet = String(targetEntry?.message || '').trim().slice(0, 72);
          const itemLabel = snippet ? `${author}: "${snippet}"` : `Catatan dari ${author}`;

          const confirmed = await confirmDeleteAction({
            title: 'Hapus Jejak Publik?',
            itemLabel,
            message: `Yakin ingin menghapus catatan Jejak Publik ${itemLabel}? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: 'Ya, Hapus',
            cancelText: 'Batal',
          });
          if (!confirmed || !dialog.open) return;

          btn.disabled = true;
          btn.textContent = '...';
          try {
            footprintEntries = await onDeleteFootprint(footprintBoardId, entryId);
            hasLoadedFootprints = true;
            feedbackMsg = 'Jejak Publik berhasil dihapus.';
            feedbackTone = 'info';
            render();
          } catch (err) {
            feedbackMsg = err?.message || 'Gagal menghapus Jejak Publik.';
            feedbackTone = 'error';
            render();
          }
        });
      });
    }
  }

  // Aktifkan jeda proteksi sentuh sebelum modal ditampilkan agar daftar tautan tidak langsung terklik tembus
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);

  // Lazy-load tautan privat dari sub-koleksi hanya bila kamar privat dibuka oleh pemiliknya
  if (isLoadingPrivate && loadPrivateLinks) {
    loadPrivateLinks(slotId)
      .then((links) => {
        privateLinks = Array.isArray(links) ? links : [];
      })
      .catch((err) => {
        feedbackMsg =
          err?.message ||
          'Gagal memuat sub-koleksi private_rooms (pastikan Firestore Security Rules sudah dipasang).';
        feedbackTone = 'error';
      })
      .finally(() => {
        isLoadingPrivate = false;
        if (dialog.open) {
          render();
        }
      });
  }

  // Ambil cache Pin Pribadi (maks. 1x baca per sesi) bila user login
  if (isLoadingPins && loadPersonalPins) {
    loadPersonalPins()
      .then((pins) => {
        allPersonalPins = Array.isArray(pins) ? pins : [];
      })
      .catch(() => {
        // Jangan ganggu tab utama bila user_pins rules belum dipasang; error tampil saat user simpan pin
      })
      .finally(() => {
        isLoadingPins = false;
        if (dialog.open) {
          render();
        }
      });
  }

  // Lazy-load Jejak Publik jika modal langsung dibuka pada tab 'footprints'
  if (activeTab === 'footprints' && showFootprintsTab && !hasLoadedFootprints) {
    triggerLazyLoadFootprints(false);
  }
}

export function closeModalRak() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalRakOpen() {
  return Boolean(dialogEl?.open);
}
