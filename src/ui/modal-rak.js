/**
 * Modal UI Pop-up untuk menampilkan & mengelola isi slot/rak/kamar 3D (Fase v1.4.5 — v2.8.1).
 *
 * Dilengkapi hingga 3 Tab rapi:
 * 1. "📚 Tautan" (Default) — daftar tautan milik pemilik rumah / papan publik Admin / papan lokal
 *    Dapur & Garasi / brankas privat `private_rooms`, lengkap dengan:
 *    - Pemilih Impor Cepat Katalog Produksi CCL (56 tautan, 9 kategori, multi-centang, 1× batch simpan)
 *    - Formulir tambah manual & edit penuh (judul, deskripsi, URL, gambar/thumbnail)
 *    - Fitur Ubah Urutan Tampilan (`▲` / `▼`) hemat Write DB (0 Write saat menyusun, 1× Write saat Simpan Urutan)
 * 2. "📌 Pin Saya" — jangkar memori personal lintas-rumah di 1 dokumen `user_pins/{uid}` (lengkap dengan
 *    impor Katalog CCL, edit, hapus, dan ubah urutan `▲` / `▼`).
 * 3. "👣 Jejak Publik" — papan sapaan pengunjung FIFO (*lazy-load* hemat kuota).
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
  PRODUCTION_CCL_CATALOG,
  PRODUCTION_CCL_CATEGORIES,
  normalizeCatalogUrlKey,
} from '../config/ccl-catalog.js';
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
import {
  bindMindmapperPickerTriggers,
  mindmapperPickerTriggerMarkup,
} from './mindmapper-picker.js';
import { normalizeMindmapperUrl } from '../config/mindmapper-catalog.js';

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
    if (parsed.protocol === 'https:') return normalizeMindmapperUrl(parsed.toString());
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
 * Menggabungkan 56 tautan produksi CCL (`src/config/ccl-catalog.js`) dengan item kustom
 * tambahan dari `system_config/ccl_catalog` (jika Admin menambah tautan ekstra di Firestore),
 * tanpa duplikasi URL.
 */
function buildUnifiedCclCatalog() {
  const seenUrlKeys = new Set();
  const items = [];

  for (const prod of PRODUCTION_CCL_CATALOG) {
    const key = normalizeCatalogUrlKey(prod.url);
    seenUrlKeys.add(key);
    items.push({
      ...prod,
      urlKey: key,
      isProduction: true,
    });
  }

  const firestoreItems = getCachedCclCatalog()?.items || [];
  let extraCustomCount = 0;
  for (const fsItem of firestoreItems) {
    const key = normalizeCatalogUrlKey(fsItem?.url);
    if (!key || seenUrlKeys.has(key)) continue;
    seenUrlKeys.add(key);
    extraCustomCount += 1;
    items.push({
      id: `fs-${fsItem.id || extraCustomCount}`,
      categoryId: 'custom-admin',
      categoryLabel: fsItem.category ? `Kustom Admin • ${fsItem.category}` : 'Kustom Admin',
      title: String(fsItem.title || 'Tautan CCL').trim(),
      url: String(fsItem.url || '').trim(),
      description: String(fsItem.note || '').trim(),
      urlKey: key,
      isProduction: false,
    });
  }

  const categories = PRODUCTION_CCL_CATEGORIES.map((cat) => ({
    ...cat,
    count: items.filter((item) => item.categoryId === cat.id).length,
  }));

  if (extraCustomCount > 0) {
    categories.push({
      id: 'custom-admin',
      label: 'Kustom Admin',
      shortLabel: 'Kustom',
      emoji: '✨',
      count: extraCustomCount,
    });
  }

  return {
    items,
    categories,
    productionCount: PRODUCTION_CCL_CATALOG.length,
    extraCustomCount,
  };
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
  isLocalEditable = false,
  hasLocalCustomLinks = false,
  onResetLocalLinks = null,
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
  onSaveLinksBatch = null,
  onTogglePrivacy = null,
  onAddPersonalPin = null,
  onDeletePersonalPin = null,
  onSavePinsBatch = null,
}) {
  const dialog = ensureDialog();
  const showFootprintsTab = Boolean(footprintBoardId && loadFootprints);
  const canAdminEditFacility = Boolean(
    facilityBoard?.isAdmin &&
      facilityBoard?.boardKey &&
      typeof facilityBoard?.onSaveLinks === 'function'
  );
  const canEditOwnerLinks = Boolean((isOwner || isLocalEditable) && !canAdminEditFacility);
  const canReorderHouseLinks = Boolean(
    canAdminEditFacility || (canEditOwnerLinks && typeof onSaveLinksBatch === 'function')
  );
  const canReorderPins = Boolean(currentUser && typeof onSavePinsBatch === 'function');

  let activeHouse = house;
  let facilityCustomized = Boolean(facilityBoard?.isCustomized);
  let localCustomized = Boolean(hasLocalCustomLinks);
  let isAdminFacilityFormOpen = false;
  let editingFacilityIdx = -1;
  let facilityDraftTitle = '';
  let facilityDraftUrl = '';
  let facilityDraftNote = '';
  let isSavingFacility = false;

  // State Edit inline untuk Pemilik / Papan Lokal & Pin Saya (v2.8.1)
  let editingOwnerIdx = -1;
  let ownerEditDraft = null;
  let isSavingOwnerBatch = false;
  let editingPinId = '';
  let pinEditDraft = null;
  let isSavingPinsBatch = false;

  // State Ubah Urutan (▲ / ▼) in-memory (0 Write Firestore sampai klik "Simpan Urutan")
  let linkOrderDraft = null; // Array link sementara saat urutan diubah
  let isLinkOrderDirty = false;
  let isSavingLinkOrder = false;

  let pinOrderDraft = null; // Array pin slot sementara saat urutan diubah
  let isPinOrderDirty = false;
  let isSavingPinOrder = false;

  // State Pemilih Katalog Produksi CCL (56 item, 9 kategori, multi-centang)
  const catalogPickerState = {
    facility: { open: false, categoryId: '', search: '', selectedIds: new Set() },
    link: { open: false, categoryId: '', search: '', selectedIds: new Set() },
    pin: { open: false, categoryId: '', search: '', selectedIds: new Set() },
  };
  let isImportingCatalog = false;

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

  function resetLinkOrderDraft() {
    linkOrderDraft = null;
    isLinkOrderDirty = false;
  }

  function resetPinOrderDraft() {
    pinOrderDraft = null;
    isPinOrderDirty = false;
  }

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

  function getSavedActiveLinks() {
    if (isRoom && activePrivacy === 'private') {
      return Array.isArray(privateLinks) ? privateLinks : [];
    }
    return Array.isArray(activeHouse?.slots?.[slotId]) ? activeHouse.slots[slotId] : [];
  }

  function getDisplayedActiveLinks() {
    if (isLinkOrderDirty && Array.isArray(linkOrderDraft)) {
      return linkOrderDraft;
    }
    return getSavedActiveLinks();
  }

  function isPinInCurrentSlot(pin) {
    return (
      (sanitizeSlug(pin.houseSlug || '') || 'demo') === houseSlugKey && pin.slotId === slotId
    );
  }

  function getSavedSlotPersonalPins() {
    return allPersonalPins.filter(isPinInCurrentSlot);
  }

  function getDisplayedSlotPersonalPins() {
    if (isPinOrderDirty && Array.isArray(pinOrderDraft)) {
      return pinOrderDraft;
    }
    return getSavedSlotPersonalPins();
  }

  function mergeReorderedSlotPinsIntoAll(reorderedSlotPins) {
    const others = allPersonalPins.filter((p) => !isPinInCurrentSlot(p));
    return [...others, ...reorderedSlotPins];
  }

  function refreshFacilitySlotFromResolver() {
    if (typeof facilityBoard?.resolveLinks === 'function') {
      const fresh = facilityBoard.resolveLinks();
      activeHouse = {
        ...activeHouse,
        slots: {
          ...(activeHouse?.slots || {}),
          [slotId]: Array.isArray(fresh) ? fresh : [],
        },
      };
    }
  }

  async function persistHouseLinksBatch(nextList) {
    if (canAdminEditFacility) {
      const payload = nextList.slice(0, MAX_PUBLIC_BOARD_LINKS).map((item, idx) => ({
        id: item.id || `pb-${Date.now()}-${idx}`,
        title: String(item.title || '').slice(0, MAX_PUBLIC_BOARD_TITLE_LENGTH),
        url: item.url,
        note: String(item.note ?? item.description ?? '').slice(0, MAX_PUBLIC_BOARD_NOTE_LENGTH),
      }));
      await facilityBoard.onSaveLinks(facilityBoard.boardKey, payload);
      facilityCustomized = true;
      refreshFacilitySlotFromResolver();
      return;
    }

    if (typeof onSaveLinksBatch === 'function') {
      const isPrivate = Boolean(isRoom && activePrivacy === 'private');
      const result = await onSaveLinksBatch(slotId, nextList, { isPrivate });
      if (isPrivate) {
        privateLinks = Array.isArray(result) ? result : nextList;
      } else if (result?.slots) {
        activeHouse = result;
      } else if (Array.isArray(result)) {
        activeHouse = {
          ...activeHouse,
          slots: {
            ...(activeHouse?.slots || {}),
            [slotId]: result,
          },
        };
      }
      if (isLocalEditable) {
        localCustomized = true;
      }
    }
  }

  function render() {
    const baseMeta = getSlotMetaById(slotId);
    const meta = slotMetaOverride ? { ...baseMeta, ...slotMetaOverride } : baseMeta;
    const isPrivateMode = isRoom && activePrivacy === 'private';

    const rawLinks = getDisplayedActiveLinks();
    const maxVisibleLinks =
      isCollectionBoard || isSpotBoard || canAdminEditFacility
        ? MAX_PUBLIC_BOARD_LINKS
        : LIMITS.maxLinksPerSlot;
    const visibleLinks = rawLinks.slice(0, maxVisibleLinks);
    const isQuotaFull = visibleLinks.length >= LIMITS.maxLinksPerSlot;
    const isFacilityQuotaFull = visibleLinks.length >= MAX_PUBLIC_BOARD_LINKS;

    const slotPins = getDisplayedSlotPersonalPins();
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
    const unifiedCatalog = buildUnifiedCclCatalog();
    const catalogBtnCountLabel =
      unifiedCatalog.extraCustomCount > 0
        ? `${unifiedCatalog.productionCount}+${unifiedCatalog.extraCustomCount}`
        : String(unifiedCatalog.productionCount);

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

    const buildCatalogPickerMarkup = (prefix, { existingUrls, maxAllowed, currentCount, targetLabel }) => {
      const st = catalogPickerState[prefix];
      const remainingSlots = Math.max(0, maxAllowed - currentCount);
      const selectedCount = st.selectedIds.size;
      const exceedsQuota = selectedCount > remainingSlots;
      const isBusy = isImportingCatalog || isSavingFacility || isSavingOwnerBatch || isSavingPinsBatch;

      const catOpts = [
        `<option value="">Semua Kategori (${unifiedCatalog.items.length})</option>`,
        ...unifiedCatalog.categories.map(
          (cat) =>
            `<option value="${escapeHtml(cat.id)}" ${st.categoryId === cat.id ? 'selected' : ''}>${escapeHtml(cat.emoji)} ${escapeHtml(cat.label)} (${cat.count})</option>`
        ),
      ].join('');

      const catPills = [
        `<button
          type="button"
          data-ccl-pill-cat="${prefix}"
          data-cat-id=""
          class="shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
            !st.categoryId
              ? 'border-sky-400 bg-sky-500/25 text-white'
              : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-sky-400/50 hover:text-white'
          }"
        >Semua (${unifiedCatalog.items.length})</button>`,
        ...unifiedCatalog.categories.map(
          (cat) =>
            `<button
              type="button"
              data-ccl-pill-cat="${prefix}"
              data-cat-id="${escapeHtml(cat.id)}"
              class="shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                st.categoryId === cat.id
                  ? 'border-sky-400 bg-sky-500/25 text-white'
                  : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-sky-400/50 hover:text-white'
              }"
            >${escapeHtml(cat.emoji)} ${escapeHtml(cat.shortLabel)} (${cat.count})</button>`
        ),
      ].join('');

      return `
        <div class="rounded-xl border border-sky-400/35 bg-slate-900/80" data-ccl-picker="${prefix}">
          <button
            type="button"
            data-ccl-picker-toggle="${prefix}"
            aria-expanded="${st.open}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-bold text-sky-100 transition hover:bg-sky-500/15"
          >
            <span class="flex items-center gap-1.5">
              <span>📚 Pilih dari Katalog CCL (${escapeHtml(catalogBtnCountLabel)})</span>
              ${
                selectedCount > 0
                  ? `<span class="rounded-full bg-sky-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">${selectedCount} dipilih</span>`
                  : ''
              }
            </span>
            <span data-ccl-picker-chevron="${prefix}" aria-hidden="true">${st.open ? '▴' : '▾'}</span>
          </button>
          <div data-ccl-picker-panel="${prefix}" class="${st.open ? '' : 'hidden '}space-y-2 border-t border-white/10 p-2.5">
            <div class="flex gap-1 overflow-x-auto pb-1">${catPills}</div>
            <div class="grid gap-1.5 sm:grid-cols-2">
              <select
                data-ccl-picker-cat="${prefix}"
                aria-label="Filter kategori Katalog CCL"
                class="w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                ${catOpts}
              </select>
              <input
                type="search"
                data-ccl-picker-search="${prefix}"
                value="${escapeHtml(st.search)}"
                placeholder="Cari judul, paket, atau topik..."
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <ul
              data-ccl-picker-list="${prefix}"
              data-existing-count="${existingUrls.size}"
              class="max-h-52 space-y-1 overflow-y-auto pr-0.5"
            ></ul>
            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
              <span class="text-[10px] ${exceedsQuota ? 'font-semibold text-amber-300' : 'text-slate-300'}" data-ccl-picker-status="${prefix}">
                ${
                  remainingSlots <= 0
                    ? `Kuota ${escapeHtml(targetLabel)} penuh (${currentCount}/${maxAllowed}).`
                    : exceedsQuota
                      ? `Terpilih ${selectedCount}, sisa kuota ${remainingSlots} slot (kurangi ${selectedCount - remainingSlots}).`
                      : `Sisa kuota: <strong class="text-sky-200">${remainingSlots}</strong> slot • 1× simpan batch`
                }
              </span>
              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-ccl-picker-clear="${prefix}"
                  ${selectedCount === 0 || isBusy ? 'disabled' : ''}
                  class="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Reset Pilih
                </button>
                <button
                  type="button"
                  data-ccl-picker-import="${prefix}"
                  ${selectedCount === 0 || remainingSlots <= 0 || exceedsQuota || isBusy ? 'disabled' : ''}
                  class="cursor-pointer rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  ${
                    isImportingCatalog
                      ? 'Menyimpan...'
                      : `➕ Masukkan Terpilih ke ${escapeHtml(targetLabel)}${selectedCount > 0 ? ` (${selectedCount})` : ''}`
                  }
                </button>
              </div>
            </div>
          </div>
        </div>`;
    };

    const existingHouseUrlSet = new Set(
      visibleLinks.map((item) => normalizeCatalogUrlKey(item?.url)).filter(Boolean)
    );
    const existingPinUrlSet = new Set(
      slotPins.map((pin) => normalizeCatalogUrlKey(pin?.url)).filter(Boolean)
    );

    const buildReorderButtonsMarkup = (idx, total, dataPrefix, disabledAll) => {
      if (total <= 1) return '';
      return `
        <div class="flex items-center gap-1">
          <button
            type="button"
            data-${dataPrefix}-move-up="${idx}"
            ${idx === 0 || disabledAll ? 'disabled' : ''}
            title="Geser naik (urutan lebih atas)"
            aria-label="Geser item ke atas"
            class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-900/90 text-[11px] font-bold text-slate-200 transition hover:border-sky-400/70 hover:bg-sky-500/20 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            ▲
          </button>
          <button
            type="button"
            data-${dataPrefix}-move-down="${idx}"
            ${idx === total - 1 || disabledAll ? 'disabled' : ''}
            title="Geser turun (urutan lebih bawah)"
            aria-label="Geser item ke bawah"
            class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-900/90 text-[11px] font-bold text-slate-200 transition hover:border-sky-400/70 hover:bg-sky-500/20 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            ▼
          </button>
        </div>`;
    };

    const linkOrderDirtyBarMarkup =
      activeTab === 'house' && isLinkOrderDirty && canReorderHouseLinks
        ? `<div class="sticky top-0 z-10 mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/60 bg-slate-950/95 px-3 py-2 shadow-lg backdrop-blur-sm">
            <div class="text-[11px] font-semibold text-amber-200">
              ↕ Urutan diubah <span class="font-normal text-slate-300">(belum disimpan • 1× tulis DB)</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                id="btn-cancel-link-order"
                type="button"
                ${isSavingLinkOrder ? 'disabled' : ''}
                class="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                id="btn-save-link-order"
                type="button"
                ${isSavingLinkOrder ? 'disabled' : ''}
                class="cursor-pointer rounded-lg bg-emerald-400 px-3 py-1 text-[11px] font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300 active:scale-95 disabled:opacity-55"
              >
                ${isSavingLinkOrder ? 'Menyimpan...' : '💾 Simpan Urutan'}
              </button>
            </div>
          </div>`
        : '';

    const pinOrderDirtyBarMarkup =
      activeTab === 'pins' && isPinOrderDirty && canReorderPins
        ? `<div class="sticky top-0 z-10 mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-400/60 bg-slate-950/95 px-3 py-2 shadow-lg backdrop-blur-sm">
            <div class="text-[11px] font-semibold text-violet-200">
              ↕ Urutan Pin diubah <span class="font-normal text-slate-300">(belum disimpan • 1× tulis DB)</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                id="btn-cancel-pin-order"
                type="button"
                ${isSavingPinOrder ? 'disabled' : ''}
                class="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                id="btn-save-pin-order"
                type="button"
                ${isSavingPinOrder ? 'disabled' : ''}
                class="cursor-pointer rounded-lg bg-violet-400 px-3 py-1 text-[11px] font-bold text-slate-950 shadow-sm transition hover:bg-violet-300 active:scale-95 disabled:opacity-55"
              >
                ${isSavingPinOrder ? 'Menyimpan...' : '💾 Simpan Urutan'}
              </button>
            </div>
          </div>`
        : '';

    const linksMarkup = visibleLinks
      .map((item, idx) => {
        // Inline form Edit untuk Pemilik Rumah / Papan Lokal
        if (canEditOwnerLinks && editingOwnerIdx === idx && ownerEditDraft) {
          return `
            <li class="rounded-xl border border-emerald-400/55 bg-emerald-950/30 p-3">
              <form id="form-edit-owner-link" class="space-y-2" novalidate>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                    ✏ Edit Tautan #${idx + 1}
                  </span>
                  <span class="text-[10px] text-slate-400">Wajib https://</span>
                </div>
                ${mindmapperPickerTriggerMarkup('edit-link', {
                  titleSelector: '#input-edit-owner-title',
                  urlSelector: '#input-edit-owner-url',
                  maxTitleLength: LIMITS.maxTitleLength,
                })}
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-edit-owner-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    value="${escapeHtml(ownerEditDraft.title)}"
                    placeholder="Judul tautan"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                  <input
                    id="input-edit-owner-url"
                    name="url"
                    type="url"
                    required
                    maxlength="${LIMITS.maxUrlLength}"
                    value="${escapeHtml(ownerEditDraft.url)}"
                    placeholder="https://..."
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-sky-200 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <input
                  id="input-edit-owner-desc"
                  name="description"
                  type="text"
                  maxlength="${LIMITS.maxDescriptionLength}"
                  value="${escapeHtml(ownerEditDraft.description)}"
                  placeholder="Deskripsi singkat (opsional, maks. ${LIMITS.maxDescriptionLength} kar)"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-400 focus:outline-none"
                />
                <input
                  id="input-edit-owner-image"
                  name="imageUrl"
                  type="url"
                  maxlength="${LIMITS.maxImageUrlLength}"
                  value="${escapeHtml(ownerEditDraft.imageUrl)}"
                  placeholder="Link Gambar / Thumbnail (Opsional — https://...)"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                />
                <div class="flex items-center justify-end gap-1.5 pt-0.5">
                  <button
                    id="btn-cancel-owner-edit"
                    type="button"
                    ${isSavingOwnerBatch ? 'disabled' : ''}
                    class="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-owner-edit"
                    type="submit"
                    ${isSavingOwnerBatch ? 'disabled' : ''}
                    class="cursor-pointer rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-300 disabled:opacity-55"
                  >
                    ${isSavingOwnerBatch ? 'Menyimpan...' : '💾 Simpan'}
                  </button>
                </div>
              </form>
            </li>`;
        }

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
          : `<p class="truncate font-mono text-[11px] text-slate-400">${escapeHtml(normalizeMindmapperUrl(item.url))}</p>`;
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

        const reorderControls = canReorderHouseLinks
          ? buildReorderButtonsMarkup(
              idx,
              visibleLinks.length,
              'link',
              isSavingFacility || isSavingOwnerBatch || isSavingLinkOrder || isImportingCatalog
            )
          : '';

        const itemActionsMarkup = canAdminEditFacility
          ? `<div class="flex shrink-0 flex-col items-end justify-between gap-1.5">
              ${reorderControls}
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  data-facility-edit-index="${idx}"
                  ${isSavingFacility || isSavingLinkOrder ? 'disabled' : ''}
                  title="Edit / ganti tautan fasilitas ini"
                  class="cursor-pointer rounded-lg border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25 hover:text-white disabled:opacity-50"
                >
                  ✏
                </button>
                <button
                  type="button"
                  data-facility-delete-index="${idx}"
                  ${isSavingFacility || isSavingLinkOrder ? 'disabled' : ''}
                  title="Hapus tautan fasilitas ini"
                  class="cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
                >
                  🗑
                </button>
              </div>
            </div>`
          : canEditOwnerLinks
            ? `<div class="flex shrink-0 flex-col items-end justify-between gap-1.5">
                ${reorderControls}
                <div class="flex items-center gap-1">
                  ${
                    typeof onSaveLinksBatch === 'function'
                      ? `<button
                          type="button"
                          data-owner-edit-index="${idx}"
                          ${isSavingOwnerBatch || isSavingLinkOrder ? 'disabled' : ''}
                          title="Edit judul, deskripsi, URL, atau gambar"
                          class="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25 hover:text-white disabled:opacity-50"
                        >
                          ✏
                        </button>`
                      : ''
                  }
                  <button
                    type="button"
                    data-delete-link="${escapeHtml(item.id || String(idx))}"
                    data-delete-index="${idx}"
                    ${isSavingOwnerBatch || isSavingLinkOrder ? 'disabled' : ''}
                    title="Hapus tautan ini"
                    class="cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
                  >
                    🗑
                  </button>
                </div>
              </div>`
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
      .map((pin, idx) => {
        if (editingPinId === pin.id && pinEditDraft) {
          return `
            <li class="rounded-xl border border-violet-400/55 bg-violet-950/35 p-3">
              <form id="form-edit-pin" class="space-y-2" novalidate>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-violet-200">
                    ✏ Edit Pin Pribadi
                  </span>
                </div>
                ${mindmapperPickerTriggerMarkup('edit-pin', {
                  titleSelector: '#input-edit-pin-title',
                  urlSelector: '#input-edit-pin-url',
                  maxTitleLength: LIMITS.maxTitleLength,
                })}
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-edit-pin-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    value="${escapeHtml(pinEditDraft.title)}"
                    placeholder="Judul pin"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-violet-400 focus:outline-none"
                  />
                  <input
                    id="input-edit-pin-url"
                    name="url"
                    type="url"
                    maxlength="${LIMITS.maxUrlLength}"
                    value="${escapeHtml(pinEditDraft.url)}"
                    placeholder="URL opsional (https://...)"
                    class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-sky-200 focus:border-violet-400 focus:outline-none"
                  />
                </div>
                <input
                  id="input-edit-pin-note"
                  name="note"
                  type="text"
                  maxlength="${LIMITS.maxPinNoteLength}"
                  value="${escapeHtml(pinEditDraft.note)}"
                  placeholder="Catatan singkat (opsional)"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-violet-400 focus:outline-none"
                />
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    id="btn-cancel-pin-edit"
                    type="button"
                    ${isSavingPinsBatch ? 'disabled' : ''}
                    class="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    id="btn-save-pin-edit"
                    type="submit"
                    ${isSavingPinsBatch ? 'disabled' : ''}
                    class="cursor-pointer rounded-lg bg-violet-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-violet-300 disabled:opacity-55"
                  >
                    ${isSavingPinsBatch ? 'Menyimpan...' : '💾 Simpan'}
                  </button>
                </div>
              </form>
            </li>`;
        }

        const safeHref = getSafeHref(pin.url);
        const ytVideoId = safeHref ? extractYouTubeVideoId(safeHref) : null;
        const isYtChannel = Boolean(safeHref && !ytVideoId && isYouTubeChannelUrl(safeHref));
        const isCclPin = Boolean(
          safeHref && !ytVideoId && !isYtChannel && isAllowedCclEmbedUrl(safeHref)
        );
        const pinReorderBtns = canReorderPins
          ? buildReorderButtonsMarkup(
              idx,
              slotPins.length,
              'pin',
              isSavingPinsBatch || isSavingPinOrder || isImportingCatalog
            )
          : '';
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
          <div class="flex shrink-0 flex-col items-end justify-between gap-1.5">
            ${pinReorderBtns}
            <div class="flex items-center gap-1">
              ${
                typeof onSavePinsBatch === 'function'
                  ? `<button
                      type="button"
                      data-edit-pin="${escapeHtml(pin.id)}"
                      ${isSavingPinsBatch || isSavingPinOrder ? 'disabled' : ''}
                      title="Edit pin pribadi ini"
                      class="cursor-pointer rounded-lg border border-violet-400/40 bg-violet-500/15 px-2 py-1 text-[11px] font-semibold text-violet-200 transition hover:bg-violet-500/25 hover:text-white disabled:opacity-50"
                    >
                      ✏
                    </button>`
                  : ''
              }
              <button
                type="button"
                data-delete-pin="${escapeHtml(pin.id)}"
                ${isSavingPinsBatch || isSavingPinOrder ? 'disabled' : ''}
                title="Hapus pin pribadi ini"
                class="cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
              >
                🗑
              </button>
            </div>
          </div>
        </li>`;
      })
      .join('');

    const adminBoardEntityLabel = String(facilityBoard?.entityLabel || 'Fasilitas').trim() || 'Fasilitas';
    const adminFacilityFormMarkup =
      activeTab === 'house' && canAdminEditFacility
        ? `
      <section class="mt-4 space-y-2.5 rounded-2xl border border-amber-400/35 bg-amber-950/20 p-3">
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
                  ? 'Tutup Form Manual'
                  : `+ Tambah Manual (${escapeHtml(adminBoardEntityLabel)})`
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

        ${buildCatalogPickerMarkup('facility', {
          existingUrls: existingHouseUrlSet,
          maxAllowed: MAX_PUBLIC_BOARD_LINKS,
          currentCount: visibleLinks.length,
          targetLabel: 'Papan Ini',
        })}

        ${
          isAdminFacilityFormOpen
            ? `<div class="space-y-2.5 border-t border-amber-400/20 pt-3">
                ${
                  editingFacilityIdx < 0 && isFacilityQuotaFull
                    ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                        Batas maksimal (${MAX_PUBLIC_BOARD_LINKS} tautan) untuk fasilitas ini tercapai. Hapus atau edit tautan lama terlebih dahulu.
                      </p>`
                    : `<form id="form-admin-facility-link" class="space-y-2" novalidate>
                        ${mindmapperPickerTriggerMarkup('facility', {
                          titleSelector: '#input-facility-title',
                          urlSelector: '#input-facility-url',
                          maxTitleLength: MAX_PUBLIC_BOARD_TITLE_LENGTH,
                        })}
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
      activeTab === 'house' && canEditOwnerLinks
        ? `
      <section class="mt-4 space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-300">
            ${isLocalEditable ? 'Kelola Tautan Lokal (0 DB)' : 'Tambah Tautan Baru'}
          </h3>
          <div class="flex flex-wrap items-center gap-1.5">
            ${
              isLocalEditable && localCustomized && typeof onResetLocalLinks === 'function'
                ? `<button
                    id="btn-reset-local-board"
                    type="button"
                    class="cursor-pointer rounded-lg border border-slate-600/80 bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:border-amber-300/60 hover:text-white"
                  >
                    ↺ Reset Bawaan
                  </button>`
                : ''
            }
            <span class="text-[11px] text-slate-400">
              Wajib <code class="text-sky-300">https://</code>
            </span>
          </div>
        </div>

        ${
          typeof onSaveLinksBatch === 'function'
            ? buildCatalogPickerMarkup('link', {
                existingUrls: existingHouseUrlSet,
                maxAllowed: LIMITS.maxLinksPerSlot,
                currentCount: visibleLinks.length,
                targetLabel: 'Papan Ini',
              })
            : ''
        }

        ${
          isQuotaFull
            ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                Kuota rak ini sudah mencapai batas maksimal (${LIMITS.maxLinksPerSlot} tautan). Hapus tautan lama untuk menambah yang baru.
              </p>`
            : `<form id="form-add-link" class="space-y-2" novalidate>
                ${mindmapperPickerTriggerMarkup('link', {
                  titleSelector: '#input-link-title',
                  urlSelector: '#input-link-url',
                  maxTitleLength: LIMITS.maxTitleLength,
                })}
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-link-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    placeholder="Judul tautan manual (maks. ${LIMITS.maxTitleLength} kar)"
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
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-link-description"
                    name="description"
                    type="text"
                    maxlength="${LIMITS.maxDescriptionLength}"
                    placeholder="Deskripsi singkat (opsional)"
                    class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                  <input
                    id="input-link-image-url"
                    name="imageUrl"
                    type="url"
                    maxlength="${LIMITS.maxImageUrlLength}"
                    placeholder="Link Gambar / Thumbnail (Opsional — https://...)"
                    class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                  />
                </div>
                <div class="flex items-center justify-end">
                  <button
                    id="btn-submit-link"
                    type="submit"
                    class="cursor-pointer rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    + Tambah Tautan Manual
                  </button>
                </div>
              </form>`
        }
      </section>`
        : '';

    const pinFormMarkup =
      activeTab === 'pins' && currentUser
        ? `
      <section class="mt-4 space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-violet-300">
            📌 Tambah Pin Memori Pribadi
          </h3>
          <span class="text-[11px] text-slate-400">
            Total Pin: <strong class="text-violet-200">${totalPinsCount} / ${userTier.maxPersonalPins}</strong> (Tier ${escapeHtml(userTier.label)})
          </span>
        </div>

        ${
          typeof onSavePinsBatch === 'function'
            ? buildCatalogPickerMarkup('pin', {
                existingUrls: existingPinUrlSet,
                maxAllowed: userTier.maxPersonalPins,
                currentCount: totalPinsCount,
                targetLabel: 'Pin Saya',
              })
            : ''
        }

        ${
          isPinQuotaFull
            ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                Kuota Pin Pribadi Tier ${escapeHtml(userTier.label)} (${userTier.maxPersonalPins} pin) sudah penuh. Hapus pin lama untuk menambah yang baru.
              </p>`
            : `<form id="form-add-pin" class="space-y-2" novalidate>
                ${mindmapperPickerTriggerMarkup('pin', {
                  titleSelector: '#input-pin-title',
                  urlSelector: '#input-pin-url',
                  maxTitleLength: LIMITS.maxTitleLength,
                })}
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
        : isLocalEditable
          ? 'Papan Lokal Browser (localStorage • 0 Biaya DB) • Bertahan setelah reload'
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
              href="${escapeHtml(normalizeMindmapperUrl(ecoLink.url))}"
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
        : `${linkOrderDirtyBarMarkup}<ul class="space-y-2.5">
            ${hybridPinnedMarkup}
            ${territoryEcoMarkup}
            ${
              linksMarkup ||
              (!hybridPinnedMarkup && !territoryEcoMarkup
                ? `<li class="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                    ${
                      canEditOwnerLinks
                        ? isPrivateMode
                          ? 'Kamar privat ini masih kosong. Tautan yang ditambahkan akan tersimpan terpisah khusus untuk Anda.'
                          : 'Rak/papan ini masih kosong. Pilih dari Katalog CCL (56) atau tambahkan tautan manual di bawah.'
                        : isSpotBoard
                          ? 'Spot Persinggahan ini bersifat publik (0 biaya DB). Beralih ke tab 📌 Pin Pribadi Saya untuk menyimpan catatan & tautan memori pribadi Anda di lokasi ini.'
                          : 'Belum ada tautan yang disimpan di ruang ini.'
                    }
                  </li>`
                : canEditOwnerLinks
                  ? `<li class="rounded-xl border border-dashed border-slate-700/80 p-3 text-center text-[11px] text-slate-400">
                      Slot #3 dst. masih kosong. Tambahkan tautan rumah Anda lewat Katalog CCL atau formulir manual di bawah.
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
        ${pinOrderDirtyBarMarkup}
        <ul class="space-y-2.5">
          ${
            pinsMarkup ||
            `<li class="rounded-xl border border-dashed border-violet-400/35 bg-violet-500/5 p-4 text-center text-xs text-slate-300">
              Belum ada Pin Pribadi Anda di <strong>${escapeHtml(meta.name)}</strong>${
                isSpotBoard ? ' pada spot persinggahan ini' : ' pada rumah ini'
              }. Pilih dari Katalog CCL atau tambahkan catatan/tautan memori pribadi Anda di bawah!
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
                isLocalEditable
                  ? '<span class="rounded-full border border-teal-400/45 bg-teal-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">💾 Edit Lokal</span>'
                  : isOwner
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

        <!-- Tab Switcher: Tautan vs Pin Saya (+ Jejak Publik) -->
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

    bindMindmapperPickerTriggers(dialog);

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
        resetLinkOrderDraft();
        editingOwnerIdx = -1;
        ownerEditDraft = null;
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

    // Tombol pemutar YouTube dalam frame ("▶ Putar di Sini")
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

    // Tombol pemutar Iframe CCL ("▶ Buka di Sini")
    dialog.querySelectorAll('[data-open-ccl-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-open-ccl-url') || '';
        const title = btn.getAttribute('data-open-ccl-title') || 'Aplikasi CCL';
        const sourceLabel = btn.getAttribute('data-open-ccl-source') || 'Tautan CCL';
        if (!url) return;
        openModalCclEmbed({ url, title, sourceLabel });
      });
    });

    // =========================================================================
    // PEMILIH IMPOR CEPAT KATALOG PRODUKSI CCL (56 ITEM • MULTI-CENTANG • 1× BATCH)
    // =========================================================================
    const bindMultiCatalogPicker = (
      prefix,
      { existingUrls, maxAllowed, currentCount, targetLabel, onBatchImport }
    ) => {
      const root = dialog.querySelector(`[data-ccl-picker="${prefix}"]`);
      if (!root) return;
      const st = catalogPickerState[prefix];
      const toggleBtn = root.querySelector(`[data-ccl-picker-toggle="${prefix}"]`);
      const catSelect = root.querySelector(`[data-ccl-picker-cat="${prefix}"]`);
      const searchInput = root.querySelector(`[data-ccl-picker-search="${prefix}"]`);
      const listEl = root.querySelector(`[data-ccl-picker-list="${prefix}"]`);
      const clearBtn = root.querySelector(`[data-ccl-picker-clear="${prefix}"]`);
      const importBtn = root.querySelector(`[data-ccl-picker-import="${prefix}"]`);
      const statusEl = root.querySelector(`[data-ccl-picker-status="${prefix}"]`);

      const syncPickerFooterOnly = () => {
        const remaining = Math.max(0, maxAllowed - currentCount);
        const selCount = st.selectedIds.size;
        const over = selCount > remaining;
        if (statusEl) {
          statusEl.className = `text-[10px] ${over ? 'font-semibold text-amber-300' : 'text-slate-300'}`;
          statusEl.innerHTML =
            remaining <= 0
              ? `Kuota ${escapeHtml(targetLabel)} penuh (${currentCount}/${maxAllowed}).`
              : over
                ? `Terpilih ${selCount}, sisa kuota ${remaining} slot (kurangi ${selCount - remaining}).`
                : `Sisa kuota: <strong class="text-sky-200">${remaining}</strong> slot • 1× simpan batch`;
        }
        if (clearBtn) clearBtn.disabled = selCount === 0 || isImportingCatalog;
        if (importBtn) {
          importBtn.disabled = selCount === 0 || remaining <= 0 || over || isImportingCatalog;
          importBtn.textContent = isImportingCatalog
            ? 'Menyimpan...'
            : `➕ Masukkan Terpilih ke ${targetLabel}${selCount > 0 ? ` (${selCount})` : ''}`;
        }
      };

      const renderPickerItems = () => {
        if (!listEl) return;
        const selectedCat = st.categoryId || '';
        const q = String(st.search || '').trim().toLowerCase();
        const filtered = unifiedCatalog.items.filter((item) => {
          if (selectedCat && item.categoryId !== selectedCat) return false;
          if (!q) return true;
          return `${item.title} ${item.categoryLabel} ${item.description || ''} ${item.url}`
            .toLowerCase()
            .includes(q);
        });

        if (!filtered.length) {
          listEl.innerHTML =
            '<li class="rounded-lg border border-dashed border-slate-700 px-2.5 py-3 text-center text-[11px] text-slate-400">Tidak ada tautan CCL yang cocok dengan filter / pencarian.</li>';
          return;
        }

        listEl.innerHTML = filtered
          .map((item) => {
            const alreadyInstalled = existingUrls.has(item.urlKey);
            const isChecked = !alreadyInstalled && st.selectedIds.has(item.id);
            return `
              <li>
                <label class="flex items-start gap-2 rounded-lg border px-2.5 py-2 transition ${
                  alreadyInstalled
                    ? 'cursor-not-allowed border-emerald-500/25 bg-emerald-950/20 opacity-75'
                    : isChecked
                      ? 'cursor-pointer border-sky-400/70 bg-sky-500/15'
                      : 'cursor-pointer border-white/10 bg-slate-950/75 hover:border-sky-400/45 hover:bg-sky-500/10'
                }">
                  <input
                    type="checkbox"
                    data-ccl-check="${escapeHtml(item.id)}"
                    ${alreadyInstalled ? 'disabled' : ''}
                    ${isChecked ? 'checked' : ''}
                    class="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-sky-400 disabled:cursor-not-allowed"
                  />
                  <div class="min-w-0 flex-1 space-y-0.5">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">${escapeHtml(item.categoryLabel)}</span>
                      ${
                        alreadyInstalled
                          ? '<span class="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">✓ Sudah ada</span>'
                          : ''
                      }
                    </div>
                    <div class="text-[11px] font-semibold leading-snug text-white">${escapeHtml(item.title)}</div>
                    ${
                      item.description
                        ? `<p class="line-clamp-1 text-[10px] text-slate-400">${escapeHtml(item.description)}</p>`
                        : ''
                    }
                  </div>
                </label>
              </li>`;
          })
          .join('');

        listEl.querySelectorAll('input[data-ccl-check]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const itemId = cb.getAttribute('data-ccl-check');
            if (!itemId) return;
            if (cb.checked) {
              st.selectedIds.add(itemId);
            } else {
              st.selectedIds.delete(itemId);
            }
            const labelRow = cb.closest('label');
            if (labelRow) {
              labelRow.classList.toggle('border-sky-400/70', cb.checked);
              labelRow.classList.toggle('bg-sky-500/15', cb.checked);
              labelRow.classList.toggle('border-white/10', !cb.checked);
              labelRow.classList.toggle('bg-slate-950/75', !cb.checked);
            }
            syncPickerFooterOnly();
          });
        });
      };

      toggleBtn?.addEventListener('click', () => {
        st.open = !st.open;
        render();
      });

      root.querySelectorAll(`[data-ccl-pill-cat="${prefix}"]`).forEach((pillBtn) => {
        pillBtn.addEventListener('click', () => {
          st.categoryId = pillBtn.getAttribute('data-cat-id') || '';
          render();
        });
      });

      catSelect?.addEventListener('change', () => {
        st.categoryId = catSelect.value || '';
        render();
      });

      searchInput?.addEventListener('input', () => {
        st.search = searchInput.value || '';
        renderPickerItems();
      });

      clearBtn?.addEventListener('click', () => {
        st.selectedIds.clear();
        render();
      });

      importBtn?.addEventListener('click', async () => {
        if (isImportingCatalog || st.selectedIds.size === 0) return;
        const chosenItems = unifiedCatalog.items.filter(
          (item) => st.selectedIds.has(item.id) && !existingUrls.has(item.urlKey)
        );
        if (!chosenItems.length) {
          st.selectedIds.clear();
          feedbackMsg = 'Semua tautan terpilih sudah ada di papan ini.';
          feedbackTone = 'info';
          render();
          return;
        }
        const remaining = Math.max(0, maxAllowed - currentCount);
        if (chosenItems.length > remaining) {
          feedbackMsg = `Sisa kuota hanya ${remaining} slot. Kurangi pilihan Anda terlebih dahulu.`;
          feedbackTone = 'error';
          render();
          return;
        }

        isImportingCatalog = true;
        feedbackMsg = '';
        render();
        try {
          await onBatchImport(chosenItems);
          st.selectedIds.clear();
          st.open = false;
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal mengimpor tautan dari Katalog CCL.';
          feedbackTone = 'error';
        } finally {
          isImportingCatalog = false;
          if (dialog.open) render();
        }
      });

      if (st.open) {
        renderPickerItems();
      }
    };

    if (activeTab === 'house' && canAdminEditFacility) {
      bindMultiCatalogPicker('facility', {
        existingUrls: existingHouseUrlSet,
        maxAllowed: MAX_PUBLIC_BOARD_LINKS,
        currentCount: visibleLinks.length,
        targetLabel: 'Papan Ini',
        async onBatchImport(chosenItems) {
          const baseList = visibleLinks.map((item) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            note: item.note ?? item.description ?? '',
          }));
          const now = Date.now();
          const appended = chosenItems.map((catItem, i) => ({
            id: `pb-${now}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            title: String(catItem.title || '').slice(0, MAX_PUBLIC_BOARD_TITLE_LENGTH),
            url: catItem.url,
            note: String(catItem.description || catItem.categoryLabel || '').slice(
              0,
              MAX_PUBLIC_BOARD_NOTE_LENGTH
            ),
          }));
          await persistHouseLinksBatch([...baseList, ...appended]);
          resetLinkOrderDraft();
          feedbackMsg = `✅ ${appended.length} tautan dari Katalog CCL berhasil dimasukkan (1× simpan batch)!`;
          feedbackTone = 'success';
        },
      });
    }

    if (activeTab === 'house' && canEditOwnerLinks && typeof onSaveLinksBatch === 'function') {
      bindMultiCatalogPicker('link', {
        existingUrls: existingHouseUrlSet,
        maxAllowed: LIMITS.maxLinksPerSlot,
        currentCount: visibleLinks.length,
        targetLabel: 'Papan Ini',
        async onBatchImport(chosenItems) {
          const now = Date.now();
          const isPrivate = Boolean(isRoom && activePrivacy === 'private');
          const appended = chosenItems.map((catItem, i) => ({
            id: `${isPrivate ? 'prv' : 'lnk'}-${now}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            title: String(catItem.title || '').slice(0, LIMITS.maxTitleLength),
            url: catItem.url,
            description: String(catItem.description || '').slice(0, LIMITS.maxDescriptionLength),
            category: String(catItem.categoryLabel || (isPrivate ? 'Privat' : 'CCL')).slice(0, 40),
            createdAt: now + i,
          }));
          await persistHouseLinksBatch([...visibleLinks, ...appended]);
          resetLinkOrderDraft();
          feedbackMsg = `✅ ${appended.length} tautan dari Katalog CCL berhasil dimasukkan (1× simpan batch)!`;
          feedbackTone = 'success';
        },
      });
    }

    if (activeTab === 'pins' && currentUser && typeof onSavePinsBatch === 'function') {
      bindMultiCatalogPicker('pin', {
        existingUrls: existingPinUrlSet,
        maxAllowed: userTier.maxPersonalPins,
        currentCount: totalPinsCount,
        targetLabel: 'Pin Saya',
        async onBatchImport(chosenItems) {
          const now = Date.now();
          const currentOrderedSlotPins = getDisplayedSlotPersonalPins();
          const appended = chosenItems.map((catItem, i) => ({
            id: `pin-${now}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            houseSlug: houseSlugKey,
            slotId,
            title: String(catItem.title || '').slice(0, LIMITS.maxTitleLength),
            url: catItem.url,
            note: String(catItem.description || catItem.categoryLabel || '').slice(
              0,
              LIMITS.maxPinNoteLength
            ),
            createdAt: now + i,
          }));
          const nextAll = mergeReorderedSlotPinsIntoAll([...currentOrderedSlotPins, ...appended]);
          allPersonalPins = await onSavePinsBatch(nextAll);
          resetPinOrderDraft();
          feedbackMsg = `✅ ${appended.length} tautan dari Katalog CCL berhasil dimasukkan ke Pin Saya (1× simpan batch)!`;
          feedbackTone = 'success';
        },
      });
    }

    // =========================================================================
    // UBAH URUTAN TAMPILAN (`▲` / `▼`) + BAR `💾 SIMPAN URUTAN` / `BATAL`
    // =========================================================================
    if (activeTab === 'house' && canReorderHouseLinks) {
      const swapHouseLinks = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= visibleLinks.length) return;
        const copy = visibleLinks.map((item) => ({ ...item }));
        const temp = copy[fromIdx];
        copy[fromIdx] = copy[toIdx];
        copy[toIdx] = temp;
        linkOrderDraft = copy;
        isLinkOrderDirty = true;
        editingFacilityIdx = -1;
        editingOwnerIdx = -1;
        ownerEditDraft = null;
        feedbackMsg = '';
        render();
      };

      dialog.querySelectorAll('[data-link-move-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-link-move-up'));
          swapHouseLinks(idx, idx - 1);
        });
      });

      dialog.querySelectorAll('[data-link-move-down]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-link-move-down'));
          swapHouseLinks(idx, idx + 1);
        });
      });

      dialog.querySelector('#btn-cancel-link-order')?.addEventListener('click', () => {
        resetLinkOrderDraft();
        feedbackMsg = 'Perubahan urutan dibatalkan.';
        feedbackTone = 'info';
        render();
      });

      dialog.querySelector('#btn-save-link-order')?.addEventListener('click', async () => {
        if (isSavingLinkOrder || !isLinkOrderDirty || !Array.isArray(linkOrderDraft)) return;
        isSavingLinkOrder = true;
        feedbackMsg = '';
        render();
        try {
          await persistHouseLinksBatch(linkOrderDraft);
          resetLinkOrderDraft();
          feedbackMsg = isLocalEditable
            ? '✅ Urutan tampilan baru berhasil disimpan ke penyimpanan lokal browser!'
            : '✅ Urutan tampilan baru berhasil disimpan (1× simpan)!';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan urutan baru.';
          feedbackTone = 'error';
        } finally {
          isSavingLinkOrder = false;
          if (dialog.open) render();
        }
      });
    }

    if (activeTab === 'pins' && canReorderPins) {
      const swapSlotPins = (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= slotPins.length) return;
        const copy = slotPins.map((p) => ({ ...p }));
        const temp = copy[fromIdx];
        copy[fromIdx] = copy[toIdx];
        copy[toIdx] = temp;
        pinOrderDraft = copy;
        isPinOrderDirty = true;
        editingPinId = '';
        pinEditDraft = null;
        feedbackMsg = '';
        render();
      };

      dialog.querySelectorAll('[data-pin-move-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-pin-move-up'));
          swapSlotPins(idx, idx - 1);
        });
      });

      dialog.querySelectorAll('[data-pin-move-down]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-pin-move-down'));
          swapSlotPins(idx, idx + 1);
        });
      });

      dialog.querySelector('#btn-cancel-pin-order')?.addEventListener('click', () => {
        resetPinOrderDraft();
        feedbackMsg = 'Perubahan urutan Pin dibatalkan.';
        feedbackTone = 'info';
        render();
      });

      dialog.querySelector('#btn-save-pin-order')?.addEventListener('click', async () => {
        if (isSavingPinOrder || !isPinOrderDirty || !Array.isArray(pinOrderDraft)) return;
        isSavingPinOrder = true;
        feedbackMsg = '';
        render();
        try {
          const nextAll = mergeReorderedSlotPinsIntoAll(pinOrderDraft);
          allPersonalPins = await onSavePinsBatch(nextAll);
          resetPinOrderDraft();
          feedbackMsg = '✅ Urutan Pin Pribadi berhasil disimpan (1× simpan)!';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan urutan Pin Pribadi.';
          feedbackTone = 'error';
        } finally {
          isSavingPinOrder = false;
          if (dialog.open) render();
        }
      });
    }

    // =========================================================================
    // ADMIN PAPAN PUBLIK CRUD
    // =========================================================================
    if (activeTab === 'house' && canAdminEditFacility) {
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
            const nextList = visibleLinks.filter((_, i) => i !== idx);
            await persistHouseLinksBatch(nextList);
            resetLinkOrderDraft();
            if (editingFacilityIdx === idx) {
              editingFacilityIdx = -1;
              facilityDraftTitle = '';
              facilityDraftUrl = '';
              facilityDraftNote = '';
            }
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
          resetLinkOrderDraft();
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

          await persistHouseLinksBatch(nextList);
          resetLinkOrderDraft();
          editingFacilityIdx = -1;
          facilityDraftTitle = '';
          facilityDraftUrl = '';
          facilityDraftNote = '';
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

    // =========================================================================
    // PEMILIK RUMAH / PAPAN LOKAL: TAMBAH MANUAL, EDIT INLINE, HAPUS, RESET LOKAL
    // =========================================================================
    if (activeTab === 'house' && canEditOwnerLinks) {
      dialog.querySelector('#btn-reset-local-board')?.addEventListener('click', async () => {
        if (typeof onResetLocalLinks !== 'function') return;
        const confirmed = await confirmDeleteAction({
          title: 'Reset Papan Lokal ke Bawaan?',
          itemLabel: meta.name,
          message: `Yakin ingin mengembalikan daftar tautan lokal pada "${meta.name}" ke contoh bawaan?`,
          confirmText: 'Ya, Reset',
          cancelText: 'Batal',
          tone: 'warning',
        });
        if (!confirmed || !dialog.open) return;
        const restored = await onResetLocalLinks(slotId);
        activeHouse = {
          ...activeHouse,
          slots: {
            ...(activeHouse?.slots || {}),
            [slotId]: Array.isArray(restored) ? restored : [],
          },
        };
        localCustomized = false;
        resetLinkOrderDraft();
        editingOwnerIdx = -1;
        ownerEditDraft = null;
        feedbackMsg = '↺ Papan lokal dikembalikan ke daftar bawaan.';
        feedbackTone = 'info';
        render();
      });

      dialog.querySelectorAll('[data-owner-edit-index]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-owner-edit-index'));
          const target = visibleLinks[idx];
          if (!target) return;
          editingOwnerIdx = idx;
          ownerEditDraft = {
            title: String(target.title || ''),
            url: String(target.url || ''),
            description: String(target.description ?? target.note ?? ''),
            imageUrl: String(target.imageUrl || ''),
          };
          feedbackMsg = '';
          render();
          dialog.querySelector('#input-edit-owner-title')?.focus();
        });
      });

      dialog.querySelector('#btn-cancel-owner-edit')?.addEventListener('click', () => {
        editingOwnerIdx = -1;
        ownerEditDraft = null;
        render();
      });

      const ownerEditForm = dialog.querySelector('#form-edit-owner-link');
      ownerEditForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingOwnerBatch || editingOwnerIdx < 0 || editingOwnerIdx >= visibleLinks.length) {
          return;
        }
        const formData = new FormData(ownerEditForm);
        const title = String(formData.get('title') || '').replace(/\s+/g, ' ').trim();
        const url = String(formData.get('url') || '').trim();
        const description = String(formData.get('description') || '').replace(/\s+/g, ' ').trim();
        const imageUrl = String(formData.get('imageUrl') || '').trim();

        ownerEditDraft = { title, url, description, imageUrl };

        const check = validateLinkInput({
          title,
          url,
          imageUrl,
          currentCount: Math.max(0, visibleLinks.length - 1),
        });
        if (!check.ok) {
          feedbackMsg = check.error;
          feedbackTone = 'error';
          render();
          return;
        }
        if (description.length > LIMITS.maxDescriptionLength) {
          feedbackMsg = `Deskripsi maksimal ${LIMITS.maxDescriptionLength} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }

        isSavingOwnerBatch = true;
        feedbackMsg = '';
        render();

        try {
          let verifiedUrl = check.value.url;
          const prevUrl = visibleLinks[editingOwnerIdx]?.url || '';
          if (verifiedUrl !== prevUrl && !isLocalEditable) {
            const serverCheck = await verifyLinkWithServer(verifiedUrl);
            if (!serverCheck.ok) {
              feedbackMsg = serverCheck.error || 'Tautan ditolak oleh validasi keamanan.';
              feedbackTone = 'error';
              isSavingOwnerBatch = false;
              render();
              return;
            }
            verifiedUrl = serverCheck.url || verifiedUrl;
          }

          let verifiedImageUrl = check.value.imageUrl;
          const prevImageUrl = visibleLinks[editingOwnerIdx]?.imageUrl || '';
          if (verifiedImageUrl && verifiedImageUrl !== prevImageUrl && !isLocalEditable) {
            const imgServerCheck = await verifyLinkWithServer(verifiedImageUrl);
            if (!imgServerCheck.ok) {
              feedbackMsg = `Link Gambar: ${imgServerCheck.error || 'Ditolak oleh validasi keamanan.'}`;
              feedbackTone = 'error';
              isSavingOwnerBatch = false;
              render();
              return;
            }
            verifiedImageUrl = imgServerCheck.url || verifiedImageUrl;
          }

          const existing = visibleLinks[editingOwnerIdx];
          const updatedItem = {
            ...existing,
            id: existing.id || `lnk-${Date.now()}`,
            title: check.value.title,
            url: verifiedUrl,
            description,
            imageUrl: verifiedImageUrl,
          };
          const nextList = visibleLinks.map((item, i) => (i === editingOwnerIdx ? updatedItem : item));
          await persistHouseLinksBatch(nextList);
          resetLinkOrderDraft();
          editingOwnerIdx = -1;
          ownerEditDraft = null;
          feedbackMsg = '✅ Perubahan tautan berhasil disimpan!';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan perubahan tautan.';
          feedbackTone = 'error';
        } finally {
          isSavingOwnerBatch = false;
          if (dialog.open) render();
        }
      });

      const form = dialog.querySelector('#form-add-link');
      const submitBtn = dialog.querySelector('#btn-submit-link');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const title = String(formData.get('title') || '');
        const url = String(formData.get('url') || '');
        const description = String(formData.get('description') || '').replace(/\s+/g, ' ').trim();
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
        if (description.length > LIMITS.maxDescriptionLength) {
          feedbackMsg = `Deskripsi maksimal ${LIMITS.maxDescriptionLength} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = isLocalEditable ? 'Menyimpan...' : 'Memeriksa keamanan...';
        }

        try {
          let verifiedUrl = check.value.url;
          let verifiedImageUrl = check.value.imageUrl;

          if (!isLocalEditable) {
            const serverCheck = await verifyLinkWithServer(check.value.url);
            if (!serverCheck.ok) {
              feedbackMsg = serverCheck.error || 'Tautan ditolak oleh validasi keamanan.';
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedUrl = serverCheck.url || verifiedUrl;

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
          }

          if (submitBtn) {
            submitBtn.textContent = 'Menyimpan...';
          }

          const isPrivate = Boolean(isRoom && activePrivacy === 'private');
          if (typeof onSaveLinksBatch === 'function') {
            const newItem = {
              id: `${isPrivate ? 'prv' : 'lnk'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title: check.value.title,
              url: verifiedUrl,
              category: isPrivate ? 'Privat' : 'Tautan',
              createdAt: Date.now(),
              ...(description ? { description } : {}),
              ...(verifiedImageUrl ? { imageUrl: verifiedImageUrl } : {}),
            };
            await persistHouseLinksBatch([...visibleLinks, newItem]);
            resetLinkOrderDraft();
          } else if (onAddLink) {
            const saveResult = await onAddLink(
              slotId,
              {
                title: check.value.title,
                url: verifiedUrl,
                imageUrl: verifiedImageUrl,
              },
              { isPrivate }
            );
            if (isPrivate) {
              privateLinks = Array.isArray(saveResult) ? saveResult : privateLinks;
            } else if (saveResult) {
              activeHouse = saveResult;
            }
          }

          feedbackMsg = isLocalEditable
            ? '✅ Tautan manual berhasil disimpan ke penyimpanan lokal browser.'
            : isPrivate
              ? 'Tautan privat lolos validasi & tersimpan aman di sub-koleksi private_rooms.'
              : 'Tautan manual lolos validasi & berhasil disimpan ke rak.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan tautan.';
          feedbackTone = 'error';
          render();
        }
      });

      dialog.querySelectorAll('[data-delete-link]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const linkId = btn.getAttribute('data-delete-link');
          const idx = Number(btn.getAttribute('data-delete-index'));
          const targetItem =
            visibleLinks.find((item) => String(item?.id || '') === String(linkId || '')) ||
            visibleLinks[idx];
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
            if (typeof onSaveLinksBatch === 'function') {
              const nextList = visibleLinks.filter((_, i) => i !== idx);
              await persistHouseLinksBatch(nextList);
              resetLinkOrderDraft();
            } else if (onDeleteLink) {
              const key = linkId && linkId !== String(idx) ? linkId : idx;
              const deleteResult = await onDeleteLink(slotId, key, {
                isPrivate: isRoom && activePrivacy === 'private',
              });
              if (isRoom && activePrivacy === 'private') {
                privateLinks = Array.isArray(deleteResult) ? deleteResult : privateLinks;
              } else if (deleteResult) {
                activeHouse = deleteResult;
              }
            }
            if (editingOwnerIdx === idx) {
              editingOwnerIdx = -1;
              ownerEditDraft = null;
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

    // =========================================================================
    // TAB PIN PRIBADI SAYA: TAMBAH, EDIT INLINE, HAPUS
    // =========================================================================
    if (activeTab === 'pins' && currentUser) {
      dialog.querySelectorAll('[data-edit-pin]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pinId = btn.getAttribute('data-edit-pin');
          const target = slotPins.find((p) => String(p?.id || '') === String(pinId));
          if (!target) return;
          editingPinId = target.id;
          pinEditDraft = {
            title: String(target.title || ''),
            url: String(target.url || ''),
            note: String(target.note || ''),
          };
          feedbackMsg = '';
          render();
          dialog.querySelector('#input-edit-pin-title')?.focus();
        });
      });

      dialog.querySelector('#btn-cancel-pin-edit')?.addEventListener('click', () => {
        editingPinId = '';
        pinEditDraft = null;
        render();
      });

      const editPinForm = dialog.querySelector('#form-edit-pin');
      editPinForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingPinsBatch || !editingPinId || typeof onSavePinsBatch !== 'function') return;
        const formData = new FormData(editPinForm);
        const title = String(formData.get('title') || '');
        const url = String(formData.get('url') || '');
        const note = String(formData.get('note') || '');
        pinEditDraft = { title, url, note };

        const check = validatePersonalPinInput({
          title,
          url,
          note,
          currentTotalCount: Math.max(0, allPersonalPins.length - 1),
          maxPersonalPins: userTier.maxPersonalPins,
        });
        if (!check.ok) {
          feedbackMsg = check.error;
          feedbackTone = 'error';
          render();
          return;
        }

        isSavingPinsBatch = true;
        feedbackMsg = '';
        render();
        try {
          let verifiedUrl = check.value.url;
          const prevPin = slotPins.find((p) => p.id === editingPinId);
          if (verifiedUrl && verifiedUrl !== (prevPin?.url || '')) {
            const serverCheck = await verifyLinkWithServer(verifiedUrl);
            if (!serverCheck.ok) {
              feedbackMsg = serverCheck.error || 'URL pin ditolak pemeriksaan keamanan.';
              feedbackTone = 'error';
              isSavingPinsBatch = false;
              render();
              return;
            }
            verifiedUrl = serverCheck.url || verifiedUrl;
          }

          const updatedSlotPins = slotPins.map((p) =>
            p.id === editingPinId
              ? { ...p, title: check.value.title, url: verifiedUrl, note: check.value.note }
              : p
          );
          const nextAll = mergeReorderedSlotPinsIntoAll(updatedSlotPins);
          allPersonalPins = await onSavePinsBatch(nextAll);
          resetPinOrderDraft();
          editingPinId = '';
          pinEditDraft = null;
          feedbackMsg = '✅ Perubahan Pin Pribadi berhasil disimpan!';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan perubahan Pin Pribadi.';
          feedbackTone = 'error';
        } finally {
          isSavingPinsBatch = false;
          if (dialog.open) render();
        }
      });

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

          if (typeof onSavePinsBatch === 'function') {
            const newPin = {
              id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              houseSlug: houseSlugKey,
              slotId,
              title: check.value.title,
              url: verifiedUrl,
              note: check.value.note,
              createdAt: Date.now(),
            };
            const nextAll = mergeReorderedSlotPinsIntoAll([...slotPins, newPin]);
            allPersonalPins = await onSavePinsBatch(nextAll);
            resetPinOrderDraft();
          } else if (onAddPersonalPin) {
            allPersonalPins = await onAddPersonalPin({
              houseSlug: houseSlugKey,
              slotId,
              title: check.value.title,
              url: verifiedUrl,
              note: check.value.note,
            });
          }
          feedbackMsg = '📌 Pin Pribadi berhasil disimpan ke dokumen pribadi Anda.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan Pin Pribadi ke Firestore.';
          feedbackTone = 'error';
          render();
        }
      });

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
            if (typeof onSavePinsBatch === 'function') {
              const nextSlotPins = slotPins.filter((p) => String(p.id) !== String(pinId));
              const nextAll = mergeReorderedSlotPinsIntoAll(nextSlotPins);
              allPersonalPins = await onSavePinsBatch(nextAll);
              resetPinOrderDraft();
            } else if (onDeletePersonalPin) {
              allPersonalPins = await onDeletePersonalPin(pinId);
            }
            if (editingPinId === pinId) {
              editingPinId = '';
              pinEditDraft = null;
            }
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
