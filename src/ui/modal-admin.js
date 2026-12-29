/**
 * Panel Parameter Admin (Khusus akun terdaftar pada `VITE_ADMIN_EMAILS`) — Fase v1.4.6.
 *
 * Fitur:
 * Tab 1 — Ringkasan & Kuota:
 *   1. Ringkasan Akun Admin (email aktif, status badge Admin, jumlah rumah & pin sesi).
 *   2. Tabel Preset Tier (default, supporter, patron, admin) langsung dari `src/config/limits.js`.
 *   3. Formulir Cepat Buat Rumah Khusus Admin (pilih tema apa saja sesuai kuota tier admin).
 *   4. Status Kuota Sesi & Sakelar Mode Darurat Read-Only (Global Circuit Breaker).
 * Tab 2 — Kelola User (Live `user_profiles/{uid}`):
 *   - Pencarian user berdasarkan email/nama (dibatasi maksimal 20 user per muat agar hemat Read).
 *   - Ubah dropdown Tier (`default`, `supporter`, `patron`, `admin`) & Custom Limit Rumah langsung dari UI.
 */

import {
  LIMITS,
  USER_TIERS,
  VALID_TIER_IDS,
  getCircuitBreakerStatus,
  getCurrentUtcDayId,
  getGlobalLimitsConfig,
  getUserPrimaryEmail,
  isAdminEmail,
  resolveUserTier,
} from '../config/limits.js';
import {
  CCL_CATALOG_CATEGORIES,
  MAX_CCL_ALLOWED_ORIGINS,
  MAX_CCL_CATALOG_ITEMS,
  MAX_CCL_ITEM_NOTE_LENGTH,
  MAX_CCL_ITEM_TITLE_LENGTH,
  createUserHouse,
  fetchAdminUserProfiles,
  generateSuggestedSlug,
  getCachedCclCatalog,
  getCachedFeaturedConfig,
  getCachedPublicBoards,
  getCachedUserPins,
  getDefaultCclStarterItems,
  getSessionQuotaMetrics,
  isActiveFeaturedWinner,
  loadCclCatalogOnce,
  loadFeaturedConfigOnce,
  loadPublicBoardsOnce,
  loadSystemLimitsOnce,
  normalizeCclOrigin,
  resetFeaturedWinner,
  sanitizeSlug,
  updateAdminUserProfileTier,
  updateCclCatalogConfig,
  updateFeaturedConfig,
  updateSystemLimitsConfig,
  validateHttpsUrl,
} from '../config/rumah-store.js';
import { DEFAULT_PLATFORM_HELP_URL } from '../config/demo-data.js';
import {
  COSMOS_PUBLIC_BOARDS,
  DEMO_HOUSE_BOARDS,
  DIMENSION_PUBLIC_BOARDS,
  PUBLIC_FACILITY_BOARDS,
  SPOT_PUBLIC_BOARDS,
  SUMATRA_PUBLIC_BOARDS,
  hasCustomPublicBoard,
  resolveCosmosBoardLinks,
  resolveDemoHouseBoardLinks,
  resolveDimensionBoardLinks,
  resolvePublicBoardLinks,
  resolveSpotBoardLinks,
  resolveSumatraBoardLinks,
} from '../config/islands.js';
import { confirmDeleteAction } from './modal-confirm.js';
import {
  DEFAULT_THEME_ID,
  ENVIRONMENT_THEMES,
  getThemeConfig,
  normalizeThemeId,
} from '../engine/themes.js';
import {
  NORTH_LANDMARK_ADMIN_OPTIONS,
  NORTH_LANDMARK_META,
} from '../engine/north-megastructure.js';
import { WEATHER_MODE_OPTIONS } from '../engine/weather-system.js';

let dialogEl = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getInitials(name) {
  const parts = String(name || 'A')
    .trim()
    .split(/\s+/);
  return (parts[0]?.[0] || 'A').toUpperCase();
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-panel-admin';
  dialogEl.setAttribute('aria-labelledby', 'modal-admin-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-amber-400/40 bg-slate-950/88 p-0 text-slate-100 shadow-2xl backdrop-blur-xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka Panel Parameter Admin (hanya jika `isAdminEmail(user.email) === true`).
 * @param {object} options
 * @param {import('firebase/auth').User | null} options.user
 * @param {object[]} [options.userHouses]
 * @param {(house: object) => void} options.onHouseCreated
 * @param {(result: { uid: string, tier: string, customMaxHouses: number | null }) => void} [options.onUserTierUpdated]
 * @param {(message: string, tone?: 'info' | 'success' | 'error') => void} [options.onToast]
 */
export function openModalAdmin({
  user,
  userHouses = [],
  featuredConfig = null,
  treasureDebug = null,
  gameDebug = null,
  environmentDebug = null,
  explorationDebug = null,
  onHouseCreated = () => {},
  onUserTierUpdated = () => {},
  onFeaturedConfigUpdated = () => {},
  onLimitsConfigUpdated = () => {},
  onCclCatalogUpdated = () => {},
  onOpenPublicFacilityBoard = null,
  onToast = () => {},
}) {
  const email = getUserPrimaryEmail(user);
  if (!user || !isAdminEmail(email)) {
    onToast('Akses ditolak: Panel Parameter Admin hanya untuk akun Admin terdaftar.', 'error');
    return;
  }

  const dialog = ensureDialog();

  let activeTab = 'overview'; // 'overview' | 'users' | 'ccl'
  let activePublicBoardGroup = 'all'; // 'all' | 'facilities' | 'demo' | 'spots' | 'cosmos'
  let ownedHouses = Array.isArray(userHouses) ? [...userHouses] : [];
  let currentFeatured = featuredConfig || getCachedFeaturedConfig();
  let currentTreasureDebug = treasureDebug;
  let currentGameDebug = gameDebug;
  let currentEnvDebug = environmentDebug;
  let currentExplorationDebug = explorationDebug;
  let isGameTestExpanded = false;
  let draftDemoSlug = currentFeatured.demoHouseSlug || '';
  let draftHelpUrl = currentFeatured.helpUrl || '';
  let isSavingFeatured = false;
  let isResettingWinner = false;

  // State khusus Tab "🎮 Katalog & Embed CCL" (`system_config/ccl_catalog`)
  const initCclCatalog = getCachedCclCatalog();
  let draftCclOrigins = [...initCclCatalog.allowedEmbedOrigins];
  let draftCclItems = initCclCatalog.items.map((item) => ({ ...item }));
  let cclCatalogDirty = false;
  let isSavingCclCatalog = false;
  let cclFilterCategory = '';
  let cclSearchDraft = '';
  let cclNewTitle = '';
  let cclNewUrl = '';
  let cclNewCategory = CCL_CATALOG_CATEGORIES[0];
  let cclNewNote = '';
  let cclNewOriginDraft = '';
  let editingCclItemId = '';
  let editingCclDraft = null;

  // Draft parameter Global Circuit Breaker (`system_config/limits`)
  const initLimits = getGlobalLimitsConfig();
  const initUtcDay = getCurrentUtcDayId();
  let draftReadBudget = String(initLimits.dailyReadBudget);
  let draftWriteBudget = String(initLimits.dailyWriteBudget);
  let draftTripPercent = String(initLimits.tripThresholdPercent);
  let draftObsReads = String(
    initLimits.observedDayId === initUtcDay ? initLimits.observedReadsToday : 0
  );
  let draftObsWrites = String(
    initLimits.observedDayId === initUtcDay ? initLimits.observedWritesToday : 0
  );
  let draftManualEmergency = Boolean(initLimits.manualEmergencyReadOnly);
  let isSavingLimits = false;

  let draftName = `Rumah Admin #${ownedHouses.length + 1}`.slice(0, LIMITS.maxHouseNameLength);
  let draftSlug = generateSuggestedSlug(`admin-${ownedHouses.length + 1}`);
  let draftThemeId = DEFAULT_THEME_ID;
  let feedbackMsg = '';
  let feedbackTone = 'info';
  let isCreating = false;

  // State khusus Tab "Kelola User"
  let userSearchDraft = '';
  let lastAppliedSearch = '';
  let adminUsers = [];
  let hasLoadedUsers = false;
  let isLoadingUsers = false;
  let usersError = '';
  const userDraftEdits = new Map(); // uid -> { tier: string, customMaxHouses: string }
  const savingUserUids = new Set();

  function getUserDraft(u) {
    if (userDraftEdits.has(u.uid)) {
      return userDraftEdits.get(u.uid);
    }
    return {
      tier: u.tier || 'default',
      customMaxHouses: u.customMaxHouses !== null && u.customMaxHouses !== undefined ? String(u.customMaxHouses) : '',
    };
  }

  async function loadUsersList({ search = userSearchDraft, forceRefresh = false } = {}) {
    if (isLoadingUsers) return;
    isLoadingUsers = true;
    usersError = '';
    lastAppliedSearch = String(search || '').trim();
    render();

    try {
      const result = await fetchAdminUserProfiles({
        search: lastAppliedSearch,
        forceRefresh,
      });
      adminUsers = Array.isArray(result.users) ? result.users : [];
      hasLoadedUsers = true;
      // Sinkronkan draft untuk user yang belum sedang diedit
      for (const u of adminUsers) {
        if (!savingUserUids.has(u.uid)) {
          userDraftEdits.set(u.uid, {
            tier: u.tier || 'default',
            customMaxHouses:
              u.customMaxHouses !== null && u.customMaxHouses !== undefined
                ? String(u.customMaxHouses)
                : '',
          });
        }
      }
    } catch (err) {
      hasLoadedUsers = true;
      usersError =
        err?.code === 'permission-denied'
          ? 'Akses Firestore ditolak (permission-denied). Pastikan firestore.rules terbaru sudah dipasang & email Admin Anda cocok di daftar admin rules.'
          : err?.message || 'Gagal memuat daftar user dari koleksi user_profiles.';
    } finally {
      isLoadingUsers = false;
      render();
    }
  }

  function render() {
    const adminTier = resolveUserTier(user);
    const breakerStatus = getCircuitBreakerStatus(user);
    const emergencyOn = breakerStatus.globalTripped;
    const metrics = getSessionQuotaMetrics();
    const pinsCount = getCachedUserPins(user.uid).length;
    const canCreateMore = ownedHouses.length < adminTier.maxHouses;
    const selectedThemeCfg = getThemeConfig(draftThemeId);
    const readBarWidth = Math.min(100, breakerStatus.readPercent);
    const writeBarWidth = Math.min(100, breakerStatus.writePercent);

    const avatarHtml = user.photoURL
      ? `<img src="${escapeHtml(user.photoURL)}" alt="" referrerpolicy="no-referrer" class="h-11 w-11 shrink-0 rounded-xl border border-amber-400/50 object-cover" />`
      : `<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/20 text-base font-bold text-amber-200">${escapeHtml(getInitials(user.displayName))}</span>`;

    const tierRowsMarkup = Object.values(USER_TIERS)
      .map((tier) => {
        const isCurrent = tier.id === adminTier.id;
        return `
          <tr class="border-t border-white/10 ${isCurrent ? 'bg-amber-500/10' : ''}">
            <td class="px-3 py-2">
              <span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tier.badgeClass}">
                ${escapeHtml(tier.label)}
              </span>
              ${isCurrent ? '<span class="ml-1 text-[10px] font-semibold text-amber-300">• Aktif</span>' : ''}
            </td>
            <td class="px-3 py-2 font-mono text-xs text-slate-200">${tier.maxHouses} rumah</td>
            <td class="px-3 py-2 font-mono text-xs text-slate-200">${tier.maxPersonalPins} pin</td>
          </tr>`;
      })
      .join('');

    const themeOptions = ENVIRONMENT_THEMES.map(
      (item) =>
        `<option value="${item.id}" ${item.id === draftThemeId ? 'selected' : ''}>${escapeHtml(item.emoji)} ${escapeHtml(item.label)}</option>`
    ).join('');

    const hasDraftSlugInOwned = ownedHouses.some((h) => h.slug === draftDemoSlug);
    const featuredHouseOptions = [
      `<option value="" ${!draftDemoSlug ? 'selected' : ''}>— Gunakan Demo Bawaan (Fallback Statis) —</option>`,
      ...ownedHouses.map(
        (h) =>
          `<option value="${escapeHtml(h.slug)}" ${h.slug === draftDemoSlug ? 'selected' : ''}>🏡 ${escapeHtml(h.name || h.nama || h.slug)} (/?rumah=${escapeHtml(h.slug)})</option>`
      ),
      ...(draftDemoSlug && !hasDraftSlugInOwned
        ? [
            `<option value="${escapeHtml(draftDemoSlug)}" selected>🔗 Slug Kustom: /?rumah=${escapeHtml(draftDemoSlug)}</option>`,
          ]
        : []),
    ].join('');

    const winnerActive = isActiveFeaturedWinner(currentFeatured);
    const winnerBadgeText = winnerActive
      ? `🏆 Aktif: ${currentFeatured.winner.houseName || currentFeatured.winner.houseSlug}`
      : currentFeatured.winner
        ? '⏱ Kedaluwarsa (Tersembunyi)'
        : 'Kosong (null)';
    const winnerBadgeClass = winnerActive
      ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
      : 'border-white/15 bg-slate-950/60 text-slate-300';

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
          : 'border-sky-500/40 bg-sky-500/15 text-sky-200';

    const usersCardsMarkup = adminUsers
      .map((u) => {
        const draft = getUserDraft(u);
        const currentTierCfg = USER_TIERS[u.tier] || USER_TIERS.default;
        const draftTierCfg = USER_TIERS[draft.tier] || USER_TIERS.default;
        const effectiveTier = resolveUserTier({ uid: u.uid, email: u.email }, u);
        const isEnvAdmin = isAdminEmail(u.email);
        const isSelf = u.uid === user.uid;
        const isSavingRow = savingUserUids.has(u.uid);

        const tierOptions = VALID_TIER_IDS.map((tid) => {
          const cfg = USER_TIERS[tid];
          return `<option value="${tid}" ${draft.tier === tid ? 'selected' : ''}>${escapeHtml(cfg.label)} (${cfg.maxHouses} rumah)</option>`;
        }).join('');

        return `
          <li class="space-y-2.5 rounded-xl border border-white/10 bg-slate-950/60 p-3">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="truncate text-xs font-bold text-white">${escapeHtml(u.displayName || 'Pengguna')}</span>
                  <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold ${currentTierCfg.badgeClass}">
                    ${escapeHtml(currentTierCfg.label)}
                  </span>
                  ${
                    isEnvAdmin
                      ? '<span class="rounded-full border border-amber-400/50 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-200">Admin Env</span>'
                      : ''
                  }
                  ${
                    isSelf
                      ? '<span class="rounded-full border border-sky-400/40 bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-sky-200">Anda</span>'
                      : ''
                  }
                </div>
                <p class="mt-0.5 truncate font-mono text-[11px] text-slate-300">${escapeHtml(u.email || '(tanpa email)')}</p>
              </div>
              <div class="shrink-0 text-right text-[10px] text-slate-400">
                <div>Limit aktif: <strong class="font-mono text-emerald-200">${effectiveTier.maxHouses}</strong> rumah</div>
                ${
                  u.customMaxHouses !== null
                    ? `<div class="text-amber-300">Custom: ${u.customMaxHouses}</div>`
                    : '<div>Mengikuti Tier</div>'
                }
              </div>
            </div>

            <div class="grid items-end gap-2 sm:grid-cols-[1fr_130px_auto]">
              <div class="space-y-1">
                <label for="select-tier-${escapeHtml(u.uid)}" class="block text-[10px] font-medium text-slate-400">
                  Tier User
                </label>
                <select
                  id="select-tier-${escapeHtml(u.uid)}"
                  data-user-tier-uid="${escapeHtml(u.uid)}"
                  ${isSavingRow ? 'disabled' : ''}
                  class="w-full cursor-pointer rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:opacity-55"
                >
                  ${tierOptions}
                </select>
              </div>

              <div class="space-y-1">
                <label for="input-limit-${escapeHtml(u.uid)}" class="block text-[10px] font-medium text-slate-400">
                  Custom Limit Rumah
                </label>
                <input
                  id="input-limit-${escapeHtml(u.uid)}"
                  type="number"
                  min="1"
                  max="${LIMITS.maxCustomHousesLimit}"
                  step="1"
                  inputmode="numeric"
                  data-user-limit-uid="${escapeHtml(u.uid)}"
                  value="${escapeHtml(draft.customMaxHouses)}"
                  placeholder="Default (${draftTierCfg.maxHouses})"
                  ${isSavingRow ? 'disabled' : ''}
                  class="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:opacity-55"
                />
              </div>

              <button
                type="button"
                data-save-user-uid="${escapeHtml(u.uid)}"
                ${isSavingRow ? 'disabled' : ''}
                class="cursor-pointer rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
              >
                ${isSavingRow ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </li>`;
      })
      .join('');

    const overviewTabContent = `
          <!-- 1. Ringkasan Akun Admin -->
          <section class="rounded-2xl border border-amber-400/30 bg-slate-900/55 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                ${avatarHtml}
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="truncate text-sm font-bold text-white">
                      ${escapeHtml(user.displayName || 'Administrator')}
                    </span>
                    <span class="rounded-full border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      ADMIN
                    </span>
                  </div>
                  <p class="truncate font-mono text-xs text-amber-200/90">${escapeHtml(email)}</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 text-[11px]">
                <span class="rounded-lg border border-white/15 bg-slate-950/60 px-2.5 py-1 text-slate-200">
                  🏡 <strong class="text-white">${ownedHouses.length}</strong> / ${adminTier.maxHouses} Rumah
                </span>
                <span class="rounded-lg border border-white/15 bg-slate-950/60 px-2.5 py-1 text-slate-200">
                  📌 <strong class="text-white">${pinsCount}</strong> / ${adminTier.maxPersonalPins} Pin
                </span>
              </div>
            </div>
          </section>

          <!-- 1b. Pengaturan Rumah Demo & Spotlight (system_config/featured — Fase v1.5a) -->
          <section class="space-y-3 rounded-2xl border border-sky-400/30 bg-slate-900/50 p-3.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                  🌟 Pengaturan Rumah Demo &amp; Spotlight (system_config/featured)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Tunjuk salah satu rumah publik milik Admin sebagai <strong>Default Landing House</strong> pada beranda (<code class="text-sky-300">/</code>) &amp; atur URL Panduan Slot #1.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span class="rounded-full border px-2 py-0.5 font-semibold ${
                  currentFeatured.demoHouseSlug
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/15 bg-slate-950/60 text-slate-300'
                }">
                  Demo: ${escapeHtml(currentFeatured.demoHouseSlug || 'Fallback Bawaan')}
                </span>
                <span class="rounded-full border px-2 py-0.5 font-semibold ${winnerBadgeClass}">
                  Spotlight: ${escapeHtml(winnerBadgeText)}
                </span>
              </div>
            </div>

            <form id="form-admin-featured-config" class="space-y-2.5" novalidate>
              <div class="grid gap-2 sm:grid-cols-2">
                <div class="space-y-1">
                  <label for="admin-featured-select" class="block text-[11px] font-medium text-slate-300">
                    Pilih Rumah Demo Aktif (dari Rumah Admin)
                  </label>
                  <select
                    id="admin-featured-select"
                    ${isSavingFeatured || isResettingWinner ? 'disabled' : ''}
                    class="w-full cursor-pointer rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 disabled:opacity-55"
                  >
                    ${featuredHouseOptions}
                  </select>
                </div>

                <div class="space-y-1">
                  <label for="admin-featured-slug" class="block text-[11px] font-medium text-slate-300">
                    Slug Rumah Demo (<code class="text-sky-300">demoHouseSlug</code>)
                  </label>
                  <input
                    id="admin-featured-slug"
                    name="demoHouseSlug"
                    type="text"
                    maxlength="40"
                    value="${escapeHtml(draftDemoSlug)}"
                    placeholder="Kosongkan untuk Demo Bawaan"
                    ${isSavingFeatured || isResettingWinner ? 'disabled' : ''}
                    class="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 font-mono text-xs text-sky-200 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 disabled:opacity-55"
                  />
                </div>
              </div>

              <div class="space-y-1">
                <label for="admin-featured-help-url" class="block text-[11px] font-medium text-slate-300">
                  URL Panduan / CCL E-Book untuk Slot #1 Permanen (<code class="text-sky-300">helpUrl</code>, opsional)
                </label>
                <input
                  id="admin-featured-help-url"
                  name="helpUrl"
                  type="url"
                  maxlength="${LIMITS.maxUrlLength}"
                  value="${escapeHtml(draftHelpUrl)}"
                  placeholder="Kosongkan untuk fallback default: ${escapeHtml(DEFAULT_PLATFORM_HELP_URL)}"
                  ${isSavingFeatured || isResettingWinner ? 'disabled' : ''}
                  class="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30 disabled:opacity-55"
                />
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <button
                  id="btn-reset-featured-winner"
                  type="button"
                  ${isSavingFeatured || isResettingWinner ? 'disabled' : ''}
                  class="cursor-pointer rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  ${isResettingWinner ? 'Mereset...' : '🔄 Reset Spotlight Pemenang'}
                </button>

                <button
                  id="btn-save-featured-config"
                  type="submit"
                  ${isSavingFeatured || isResettingWinner ? 'disabled' : ''}
                  class="cursor-pointer rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  ${isSavingFeatured ? 'Menyimpan...' : '💾 Simpan Pengaturan Demo'}
                </button>
              </div>
            </form>
          </section>

          ${
            currentTreasureDebug?.huntPlan
              ? `<!-- 1c. Alat Bantu Uji Perburuan Siklus Ini (Khusus Admin — Fase v1.5b) -->
          <section class="space-y-2.5 rounded-2xl border border-amber-400/35 bg-amber-950/20 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-amber-200">
                  🧭 Debug Perburuan Siklus Ini (Khusus Admin)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Siklus <code class="font-mono text-amber-200">#${escapeHtml(String(currentTreasureDebug.huntPlan.cycleId))}</code> • Progres lokal Anda: <strong class="text-emerald-200">Tahap ${escapeHtml(String(currentTreasureDebug.progress?.stage ?? 0))}/3</strong>
                </p>
              </div>
              <button
                id="btn-admin-reset-local-hunt"
                type="button"
                class="cursor-pointer rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/25 active:scale-95"
              >
                🔄 Reset Progres Lokal Saya
              </button>
            </div>
            <div class="grid gap-1.5 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-[11px] leading-relaxed text-slate-200">
              <div>
                <strong class="text-amber-200">Tahap 1 (🗺️ Gulungan Peta 3D):</strong>
                <strong>${escapeHtml(currentTreasureDebug.huntPlan.stage1?.locationTitle || '-')}</strong>
                (${escapeHtml(currentTreasureDebug.huntPlan.stage1?.anchor?.areaLabel || '-')}${
                  currentTreasureDebug.huntPlan.stage1?.anchor?.mountStyle &&
                  currentTreasureDebug.huntPlan.stage1.anchor.mountStyle !== 'ground'
                    ? ` • ${escapeHtml(currentTreasureDebug.huntPlan.stage1.anchor.mountStyle)}`
                    : ''
                })
              </div>
              <div>
                <strong class="text-sky-200">Tahap 2 (✨ Anomali):</strong>
                ${escapeHtml(currentTreasureDebug.huntPlan.stage2?.item?.emoji || '')}
                <strong>${escapeHtml(currentTreasureDebug.huntPlan.stage2?.item?.name || '-')}</strong>
                di <strong>${escapeHtml(currentTreasureDebug.huntPlan.stage2?.title || '-')}</strong>
                (${escapeHtml(currentTreasureDebug.huntPlan.stage2?.anchor?.areaLabel || '-')}${
                  currentTreasureDebug.huntPlan.stage2?.anchor?.mountStyle &&
                  currentTreasureDebug.huntPlan.stage2.anchor.mountStyle !== 'ground'
                    ? ` • ${escapeHtml(currentTreasureDebug.huntPlan.stage2.anchor.mountStyle)}`
                    : ''
                })
              </div>
              <div>
                <strong class="text-emerald-200">Tahap 3 (💎 Harta Karun):</strong>
                <strong>${escapeHtml(currentTreasureDebug.huntPlan.stage3?.title || '-')}</strong>
                (${escapeHtml(currentTreasureDebug.huntPlan.stage3?.anchor?.areaLabel || '-')}${
                  currentTreasureDebug.huntPlan.stage3?.anchor?.mountStyle &&
                  currentTreasureDebug.huntPlan.stage3.anchor.mountStyle !== 'ground'
                    ? ` • ${escapeHtml(currentTreasureDebug.huntPlan.stage3.anchor.mountStyle)}`
                    : ''
                })
              </div>
            </div>
          </section>`
              : ''
          }

          ${
            currentEnvDebug?.getSnapshot
              ? (() => {
                  const envSnap = currentEnvDebug.getSnapshot();
                  const cal = envSnap.calendarDetection;
                  const activeLandmarkMeta =
                    NORTH_LANDMARK_META[envSnap.activeNorthLandmarkId] ||
                    NORTH_LANDMARK_META.himalaya;
                  const weatherSt = envSnap.weatherState || {};
                  const weatherMeta =
                    WEATHER_MODE_OPTIONS.find((w) => w.id === weatherSt.effectiveType) ||
                    WEATHER_MODE_OPTIONS[1];
                  const selectedWeatherOpt =
                    WEATHER_MODE_OPTIONS.find((w) => w.id === weatherSt.mode) ||
                    WEATHER_MODE_OPTIONS[0];

                  const northSelectOptions = NORTH_LANDMARK_ADMIN_OPTIONS.map(
                    (opt) =>
                      `<option value="${escapeHtml(opt.value)}" ${opt.value === envSnap.northLandmarkOverride ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`
                  ).join('');

                  const adminWeatherBtns = WEATHER_MODE_OPTIONS.map((opt) => {
                    const isSelected = opt.id === weatherSt.mode;
                    return `<button
                      type="button"
                      data-admin-weather-mode="${escapeHtml(opt.id)}"
                      aria-pressed="${isSelected}"
                      class="cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-semibold transition active:scale-95 ${
                        isSelected
                          ? 'border-sky-400 bg-sky-500/25 text-white ring-1 ring-sky-400/45'
                          : 'border-white/15 bg-slate-900/75 text-slate-300 hover:border-white/35 hover:text-white'
                      }"
                    >
                      ${escapeHtml(opt.emoji)} ${escapeHtml(opt.label)}
                    </button>`;
                  }).join('');

                  const weatherStatusBadge = weatherSt.pausedByEscape
                    ? `<span class="inline-flex items-center gap-1 rounded-full border border-rose-400/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-100">⏸️ Dijeda Otomatis oleh escape_world</span>`
                    : !weatherSt.allowed
                      ? `<span class="inline-flex items-center gap-1 rounded-full border border-slate-500/45 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300">🚫 Nonaktif di lokasi tertutup / non-Bumi</span>`
                      : `<span class="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-100">${escapeHtml(weatherMeta.emoji)} Aktif: ${escapeHtml(weatherMeta.label)}</span>`;

                  return `<!-- 1c-2. Kontrol Uji Megastruktur Utara & Cuaca Prosedural (v2.8.0 • 0 Biaya DB) -->
          <section class="space-y-3 rounded-2xl border border-sky-400/35 bg-sky-950/20 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                🏔️ Megastruktur Utara &amp; Cuaca Prosedural (v2.8.0)
              </h3>
              <span class="rounded-full border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                Lokal • 0 Biaya DB
              </span>
            </div>

            <div class="space-y-1.5">
              <label for="select-admin-north-landmark" class="block text-[11px] font-semibold text-slate-200">
                🏔️ Pratinjau Instan Siluet Megastruktur Utara (7 Siluet)
              </label>
              <select
                id="select-admin-north-landmark"
                class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
              >
                ${northSelectOptions}
              </select>
            </div>

            <div class="space-y-1.5">
              <div class="text-[11px] font-semibold text-slate-200">
                🌦️ Mode Cuaca / Musim (Tersimpan Lokal)
              </div>
              <div class="flex flex-wrap gap-1.5">
                ${adminWeatherBtns}
              </div>
            </div>

            <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-2.5 text-[11px] leading-relaxed text-slate-200">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <span>
                  <strong class="text-sky-200">Kalender Lokal (${escapeHtml(cal?.dateLabel || '-')}):</strong>
                  ${escapeHtml(cal?.meta?.emoji || '🏔️')} <strong>${escapeHtml(cal?.holidayName || 'Hari Biasa')}</strong>
                </span>
                <span class="rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  Tampil: ${escapeHtml(activeLandmarkMeta.emoji)} ${escapeHtml(activeLandmarkMeta.shortLabel)}${envSnap.northLandmarkOverride !== 'auto' ? ' (Preview)' : ''}
                </span>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <span>
                  <strong class="text-cyan-200">Preferensi Cuaca:</strong>
                  ${escapeHtml(selectedWeatherOpt.emoji)} ${escapeHtml(selectedWeatherOpt.label)}
                </span>
                ${weatherStatusBadge}
              </div>
            </div>
          </section>`;
                })()
              : ''
          }

          ${
            currentExplorationDebug?.getSnapshot
              ? (() => {
                  const expSnap = currentExplorationDebug.getSnapshot();
                  const shard = expSnap.shard || null;
                  const coordText =
                    Array.isArray(shard?.position) && shard.position.length === 3
                      ? `(${shard.position.map((n) => Number(n).toFixed(1)).join(', ')})`
                      : '—';
                  const cooldownText =
                    expSnap.basementLabyrinthCooldown > 0
                      ? `Cooldown aktif (sisa ${expSnap.basementLabyrinthCooldown} kunjungan)`
                      : 'Siap (0 cooldown)';
                  const nextChanceText = expSnap.gameModeActive
                    ? '0% (Mode Game Aktif)'
                    : expSnap.basementLabyrinthCooldown > 0
                      ? '0% (Cooldown)'
                      : `${expSnap.nextTriggerChancePercent}% di kunjungan berikutnya`;

                  return `<!-- 1c-3. Uji Eksplorasi Sunyi & Labirin (v2.9.4 • Terpisah dari Game Utama • Lazy-Load • 0 DB) -->
          <section class="space-y-3 rounded-2xl border border-indigo-400/35 bg-indigo-950/20 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-indigo-200">
                🧭 Uji Eksplorasi Sunyi &amp; Labirin (v2.9.4)
              </h3>
              <span class="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-200">
                Terpisah dari Game • Lazy-Load
              </span>
            </div>

            <!-- Sub-blok 1: Dimensi Peristirahatan & Benda Mikro Tersamar -->
            <div class="space-y-2 rounded-xl border border-white/10 bg-slate-950/65 p-3 text-[11px] leading-relaxed text-slate-200">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <span class="font-bold text-amber-200">🕊️ Dimensi Peristirahatan &amp; Benda Mikro Tersamar</span>
                <span class="rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                  expSnap.gameModeActive
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
                    : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                }">
                  ${expSnap.gameModeActive ? '🚫 Nonaktif saat Mode Game ON' : '✨ Aktif di Dimensi Maluku'}
                </span>
              </div>
              <div>
                <strong class="text-sky-200">Target Dimensi Maluku:</strong>
                ${escapeHtml(shard?.dimensionEmoji || '✨')} <strong>${escapeHtml(shard?.dimensionName || '-')}</strong>
                • <span class="text-slate-300">${escapeHtml(shard?.plateauLabel || '-')}</span>
              </div>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-300">
                <span>Koordinat: <code class="font-mono text-amber-200">${escapeHtml(coordText)}</code></span>
                <span>Kamuflase: <strong class="text-indigo-200">${escapeHtml(shard?.camouflageLabel || '-')}</strong></span>
              </div>
              <div class="flex flex-wrap gap-1.5 pt-1">
                <button
                  id="btn-admin-exp-jump-shard"
                  type="button"
                  class="cursor-pointer rounded-lg border border-sky-400/55 bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/30 active:scale-95"
                >
                  🔍 Lompat ke Dimensi Benda Tersamar
                </button>
                <button
                  id="btn-admin-exp-enter-rest"
                  type="button"
                  class="cursor-pointer rounded-lg border border-amber-300/60 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/30 active:scale-95"
                >
                  🕊 Masuk Langsung Dimensi Peristirahatan
                </button>
              </div>
            </div>

            <!-- Sub-blok 2: Kejutan Labirin Bawah Tanah -->
            <div class="space-y-2 rounded-xl border border-white/10 bg-slate-950/65 p-3 text-[11px] leading-relaxed text-slate-200">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <span class="font-bold text-orange-200">🧱 Labirin Bawah Tanah (Kejutan Basement)</span>
                <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  expSnap.gameModeActive
                    ? 'border-rose-400/50 bg-rose-500/20 text-rose-100'
                    : expSnap.basementLabyrinthCooldown > 0
                      ? 'border-amber-400/45 bg-amber-500/15 text-amber-100'
                      : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                }">
                  ${escapeHtml(expSnap.gameModeActive ? '🚫 Nonaktif (Mode Game ON)' : cooldownText)}
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-300">
                <span>Streak Basement: <strong class="font-mono text-white">${escapeHtml(String(expSnap.basementVisitStreak))}</strong></span>
                <span>Peluang Berikutnya: <strong class="font-mono text-amber-200">${escapeHtml(nextChanceText)}</strong></span>
              </div>
              <div class="flex flex-wrap gap-1.5 pt-1">
                <button
                  id="btn-admin-exp-enter-labyrinth"
                  type="button"
                  class="cursor-pointer rounded-lg border border-orange-400/55 bg-orange-500/20 px-2.5 py-1.5 text-[11px] font-bold text-orange-100 transition hover:bg-orange-500/30 active:scale-95"
                >
                  🧱 Masuk Langsung Labirin Bawah Tanah
                </button>
                <button
                  id="btn-admin-exp-reset-reroll"
                  type="button"
                  class="cursor-pointer rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95"
                >
                  🔄 Reset Cooldown &amp; Acak Ulang Benda
                </button>
              </div>
            </div>
          </section>`;
                })()
              : ''
          }

          ${
            currentGameDebug?.getSnapshot
              ? (() => {
                  const snap = currentGameDebug.getSnapshot();
                  const treasureHint =
                    typeof currentGameDebug.getTreasureHint === 'function'
                      ? currentGameDebug.getTreasureHint()
                      : null;
                  const treasureStageInfo =
                    typeof currentGameDebug.getTreasureStageInfo === 'function'
                      ? currentGameDebug.getTreasureStageInfo()
                      : { stage: 0, isActive: false, plan: currentTreasureDebug?.huntPlan || null };
                  const tStage = Math.max(0, Math.min(3, Number(treasureStageInfo?.stage) || 0));
                  const tPlan = treasureStageInfo?.plan || currentTreasureDebug?.huntPlan || null;

                  const stageSummaryBadge = snap.dismissed
                    ? 'Nonaktif (Keluar)'
                    : snap.isVoidGateUnlocked
                      ? '🎭 Siap Tahap 3: Void Hunter'
                      : snap.isStage2Treasure
                        ? `🗺️ Tahap 2: 3 Benda Harta Karun (${tStage}/3)`
                        : `🔮 Tahap 1: ${snap.foundCount}/${snap.total}`;

                  const stageDetailText = snap.dismissed
                    ? 'Permainan sedang dinonaktifkan.'
                    : snap.isVoidGateUnlocked
                      ? '⚠️ Tahap 1 (13 Anomali) & Tahap 2 (3/3 Benda Harta Karun) selesai — siap menghadapi Void Hunter & Pelarian!'
                      : snap.isStage2Treasure
                        ? `🗺️ Babak 2 aktif (<strong>${tStage}/3</strong> terkumpul) — target saat ini di <strong>${escapeHtml(treasureHint?.title || 'Lokasi Nusantara')}</strong>${
                            treasureHint?.anchor?.areaLabel
                              ? ` <span class="text-slate-400">(${escapeHtml(treasureHint.anchor.areaLabel)})</span>`
                              : ''
                          }.`
                        : `Mode Normal / Tahap 1: <strong>${snap.remainingCount}</strong> anomali aktif (<strong>${snap.remainingOutdoorCount}</strong> [Luar] • <strong>${snap.remainingInteriorCount}</strong> [Interior]). <span class="text-emerald-300">3 Benda Harta Karun 100% tersembunyi.</span>`;

                  const stage2ThreeItemsHtml = tPlan
                    ? `<div class="mt-2 space-y-1.5 rounded-lg border border-amber-400/35 bg-amber-950/25 p-2.5 text-[10.5px] leading-relaxed text-slate-200">
                        <div class="flex flex-wrap items-center justify-between gap-1.5">
                          <span class="font-bold uppercase tracking-wider text-amber-200">
                            🗺️ 3 Lokasi Aktif Benda Harta Karun (Tahap 2: ${tStage}/3)
                          </span>
                          <span class="rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold ${
                            treasureStageInfo?.isActive
                              ? 'border-amber-300/60 bg-amber-500/20 text-amber-100'
                              : 'border-slate-500/50 bg-slate-800/80 text-slate-300'
                          }">
                            ${treasureStageInfo?.isActive ? 'AKTIF DI DUNIA' : '100% TERSEMBUNYI (Game OFF / Bukan Tahap 2)'}
                          </span>
                        </div>
                        <div>
                          <strong class="text-amber-200">1/3 🗺️ Gulungan Peta:</strong>
                          ${escapeHtml(tPlan.stage1?.emoji || '')} <strong>${escapeHtml(tPlan.stage1?.title || '-')}</strong>
                          <span class="text-slate-400">(${escapeHtml(tPlan.stage1?.anchor?.areaLabel || '-')})</span>
                        </div>
                        <div>
                          <strong class="text-sky-200">2/3 ${escapeHtml(tPlan.stage2?.item?.emoji || '✨')} ${escapeHtml(tPlan.stage2?.item?.name || 'Relik')}:</strong>
                          ${escapeHtml(tPlan.stage2?.emoji || '')} <strong>${escapeHtml(tPlan.stage2?.title || '-')}</strong>
                          <span class="text-slate-400">(${escapeHtml(tPlan.stage2?.anchor?.areaLabel || '-')})</span>
                        </div>
                        <div>
                          <strong class="text-emerald-200">3/3 💎 Peti Harta Karun:</strong>
                          ${escapeHtml(tPlan.stage3?.emoji || '')} <strong>${escapeHtml(tPlan.stage3?.title || '-')}</strong>
                          <span class="text-slate-400">(${escapeHtml(tPlan.stage3?.anchor?.areaLabel || '-')})</span>
                        </div>
                      </div>`
                    : '';

                  const remainingListHtml =
                    !snap.dismissed && snap.isStage1Anomalies && snap.remainingSpawns?.length
                      ? `<div class="mt-2 space-y-1">
                          <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Daftar Lokasi Anomali Tersisa (${snap.remainingSpawns.length} titik aktif)
                          </div>
                          <ul class="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-slate-900/75 p-2 text-[10px] leading-snug">
                            ${snap.remainingSpawns
                              .map((sp) => {
                                const isInt = sp.kind === 'interior';
                                const tagCls = isInt
                                  ? 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200'
                                  : 'border-teal-400/45 bg-teal-500/15 text-teal-200';
                                return `<li class="flex items-center justify-between gap-2 rounded-md border border-white/5 bg-slate-950/60 px-2 py-1">
                                  <span class="min-w-0 truncate text-slate-100">
                                    <span class="mr-1 inline-block rounded border px-1 py-0.5 font-mono text-[9px] font-bold ${tagCls}">${isInt ? '[Interior]' : '[Luar]'}</span>
                                    ${escapeHtml(sp.location?.emoji || '🔮')} <strong>${escapeHtml(sp.location?.name || sp.locationId)}</strong>
                                  </span>
                                  <span class="shrink-0 text-[9px] text-slate-400">${escapeHtml(sp.islandMeta?.emoji || '')} ${escapeHtml(sp.islandMeta?.shortName || '')}</span>
                                </li>`;
                              })
                              .join('')}
                          </ul>
                        </div>`
                      : '';

                  const canJumpOutdoor =
                    !snap.dismissed && snap.isStage1Anomalies && snap.remainingOutdoorCount > 0;
                  const canJumpInterior =
                    !snap.dismissed && snap.isStage1Anomalies && snap.remainingInteriorCount > 0;

                  const voidSnap =
                    typeof currentGameDebug.getVoidSnapshot === 'function'
                      ? currentGameDebug.getVoidSnapshot()
                      : null;
                  const voidPhaseLabelMap = {
                    idle: 'Nonaktif',
                    fortress: '🎭 Benteng Void Hunter',
                    hell: '🔥 Dimensi Neraka',
                    heaven: '✨ Dimensi Surga (Jeda)',
                    escape_world: '🏃 Pelarian Dunia Normal',
                    victory: '🏆 Menang (3/3 Suaka)',
                    gameover: '💀 Game Over',
                  };
                  const voidPhaseText = voidSnap
                    ? voidPhaseLabelMap[voidSnap.phase] || voidSnap.phase
                    : 'Nonaktif';
                  const voidTimerText = !voidSnap?.active
                    ? '—'
                    : voidSnap.phase === 'heaven'
                      ? '✨ JEDA (Surga)'
                      : `${Math.ceil(voidSnap.timerSec || 0)}d`;
                  const activeYantra = voidSnap?.activeYantraTarget || null;
                  const canJumpYantra = Boolean(voidSnap?.active && activeYantra);

                  return `<!-- 1d. Mode Uji Game 3 Tahap (Khusus Admin — Fase v2.5 & v2.6, terlipat rapi) -->
          <details
            id="details-admin-game-test"
            ${isGameTestExpanded ? 'open' : ''}
            class="rounded-2xl border border-teal-400/35 bg-teal-950/25 p-3.5"
          >
            <summary class="flex cursor-pointer list-none items-center justify-between gap-2 select-none">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-teal-200">
                  🧪 Mode Uji Game 3 Tahap (Admin)
                </span>
                <span class="rounded-full border border-teal-400/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-100">
                  ${escapeHtml(stageSummaryBadge)}
                </span>
              </div>
              <span class="text-[11px] font-semibold text-teal-300">▾ Buka/Lipat</span>
            </summary>

            <div class="mt-3 space-y-2.5 border-t border-white/10 pt-3">
              <div class="space-y-1 rounded-xl border border-white/10 bg-slate-950/65 p-3 text-[11px] leading-relaxed text-slate-200">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong class="text-teal-200">Tahap Aktif:</strong> <strong class="text-white">${escapeHtml(stageSummaryBadge)}</strong>
                  </span>
                  <span class="font-mono text-[10px] text-slate-400">
                    stage=${escapeHtml(snap.stage)}
                  </span>
                </div>
                <div>${stageDetailText}</div>
                ${stage2ThreeItemsHtml}
                ${remainingListHtml}
              </div>

              <div class="space-y-1.5">
                <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Uji Langsung Tiap Babak Game Panjang (0 Biaya DB • 13 Anomali → 3 Benda Harta Karun → Void Hunter)
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    id="btn-admin-game-exit-normal"
                    type="button"
                    class="cursor-pointer rounded-lg border border-rose-400/55 bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-bold text-rose-100 transition hover:bg-rose-500/30 active:scale-95"
                  >
                    🚪 Keluar / Reset ke Mode Normal (3 Benda Hilang Total)
                  </button>
                  <button
                    type="button"
                    data-admin-game-preset="first-stage1"
                    class="cursor-pointer rounded-lg border border-teal-400/50 bg-teal-500/15 px-2.5 py-1.5 text-[11px] font-bold text-teal-100 transition hover:bg-teal-500/25 active:scale-95"
                  >
                    🔮 Uji Tahap 1 (1/13)
                  </button>
                  <button
                    type="button"
                    data-admin-game-preset="almost-stage1"
                    class="cursor-pointer rounded-lg border border-orange-400/50 bg-orange-500/15 px-2.5 py-1.5 text-[11px] font-bold text-orange-100 transition hover:bg-orange-500/25 active:scale-95"
                  >
                    🔥 Uji Tahap 1 (12/13 → Transisi)
                  </button>
                  <button
                    type="button"
                    data-admin-game-preset="treasure_hunt"
                    class="cursor-pointer rounded-lg border border-amber-300/65 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/30 active:scale-95"
                  >
                    🗺️ Uji Tahap 2: 3 Benda Harta Karun (0/3)
                  </button>
                  <button
                    type="button"
                    data-admin-game-preset="treasure_hunt_s1"
                    class="cursor-pointer rounded-lg border border-sky-300/55 bg-sky-500/20 px-2.5 py-1.5 text-[11px] font-bold text-sky-100 transition hover:bg-sky-500/30 active:scale-95"
                  >
                    ✨ Uji Benda 2/3
                  </button>
                  <button
                    type="button"
                    data-admin-game-preset="treasure_hunt_s2"
                    class="cursor-pointer rounded-lg border border-emerald-300/55 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95"
                  >
                    💎 Uji Benda 3/3 (→ Void Hunter)
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  id="btn-admin-game-jump-outdoor"
                  type="button"
                  ${canJumpOutdoor ? '' : 'disabled'}
                  class="cursor-pointer rounded-xl bg-teal-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-teal-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  ⚡ Lompat Anomali [Luar]
                </button>
                <button
                  id="btn-admin-game-jump-interior"
                  type="button"
                  ${canJumpInterior ? '' : 'disabled'}
                  class="cursor-pointer rounded-xl bg-fuchsia-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-fuchsia-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  🚪 Lompat Anomali [Interior]
                </button>
                <button
                  id="btn-admin-game-jump-gua"
                  type="button"
                  class="cursor-pointer rounded-xl border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-100 shadow-sm transition hover:bg-amber-500/30 active:scale-95"
                >
                  🕳 Lompat Anomali Gua/Basement
                </button>
                <button
                  type="button"
                  data-admin-jump-treasure="0"
                  class="cursor-pointer rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
                >
                  🗺️ Lompat Benda 1/3
                </button>
                <button
                  type="button"
                  data-admin-jump-treasure="1"
                  class="cursor-pointer rounded-xl bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95"
                >
                  ✨ Lompat Benda 2/3
                </button>
                <button
                  type="button"
                  data-admin-jump-treasure="2"
                  class="cursor-pointer rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300 active:scale-95"
                >
                  💎 Lompat Benda 3/3
                </button>
                <button
                  id="btn-admin-game-open-papua"
                  type="button"
                  class="cursor-pointer rounded-xl border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-100 transition hover:bg-rose-500/25 active:scale-95"
                >
                  🗺 Buka Pulau Papua
                </button>
                <button
                  id="btn-admin-game-open-monument"
                  type="button"
                  class="cursor-pointer rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95"
                >
                  🧭 Masuk Monumen Papua
                </button>
              </div>

              ${
                voidSnap
                  ? `<!-- Seksi Khusus Uji Tahap 3 (Void Hunter, Surga/Neraka, 3 Suaka Yantra & Klaim 27 Jam — Fase v2.6) -->
              <div class="space-y-2.5 rounded-xl border border-rose-400/40 bg-rose-950/25 p-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-rose-200">
                    🎭 Uji Langsung Tahap 3 — Void Hunter &amp; 3 Suaka Yantra
                  </span>
                  <span class="rounded-full border border-rose-400/45 bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-100">
                    phase=${escapeHtml(voidSnap.phase)}
                  </span>
                </div>

                <div class="grid gap-1.5 rounded-lg border border-white/10 bg-slate-950/70 p-2.5 text-[11px] text-slate-200 sm:grid-cols-2">
                  <div>
                    <span class="text-slate-400">Fase:</span>
                    <strong class="text-white">${escapeHtml(voidPhaseText)}</strong>
                  </div>
                  <div>
                    <span class="text-slate-400">Nyawa / Waktu:</span>
                    <strong class="text-rose-200">❤️ ${escapeHtml(String(voidSnap.lives))}/${escapeHtml(String(voidSnap.maxLives))}</strong>
                    • <strong class="font-mono text-amber-200">${escapeHtml(voidTimerText)}</strong>
                  </div>
                  <div>
                    <span class="text-slate-400">Progres Suaka:</span>
                    <strong class="text-teal-200">🛡️ ${escapeHtml(String(voidSnap.yantraFound))}/${escapeHtml(String(voidSnap.targetYantra))}</strong>
                  </div>
                  <div>
                    <span class="text-slate-400">Geser Void / Batas:</span>
                    <strong class="font-mono text-fuchsia-200">${escapeHtml(String(voidSnap.voidShiftCount || 0))}× • ${escapeHtml(String(voidSnap.currentTimerCapSec || 40))}d</strong>
                    <span class="text-[10px] text-slate-400">(${
                      voidSnap.isIntroActive
                        ? 'Intimidasi 3.5d'
                        : voidSnap.isSealActive
                          ? `Segel ${Math.ceil(voidSnap.sealRemainingSec)}d`
                          : 'Terbuka'
                    })</span>
                  </div>
                  <div class="truncate sm:col-span-2">
                    <span class="rounded border border-amber-400/45 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200">
                      Info Khusus Admin
                    </span>
                    <span class="ml-1 text-slate-400">Pulau &amp; Lokasi Suaka Aktif:</span>
                    <strong class="text-amber-200">${
                      activeYantra
                        ? `${escapeHtml(activeYantra.islandEmoji)} ${escapeHtml(activeYantra.islandName)} → ${activeYantra.isInterior ? '[Interior] ' : ''}${escapeHtml(activeYantra.emoji)} ${escapeHtml(activeYantra.name)}`
                        : 'Belum diacak'
                    }</strong>
                    ${
                      voidSnap.heavenClueUnlocked
                        ? '<span class="ml-1 rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-100">✨ Surga 1× Aktif</span>'
                        : ''
                    }
                  </div>
                </div>

                <!-- 3 Tombol Uji Instan Level Atmosfer & Timer Pelarian (v2.6.2) -->
                <div class="space-y-1.5 rounded-lg border border-teal-400/30 bg-slate-950/60 p-2">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-teal-200">
                    🌈 Uji Cepat 3 Level Atmosfer &amp; Kurva Waktu Pelarian (v2.6.2)
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      id="btn-admin-void-escape-3"
                      type="button"
                      class="cursor-pointer rounded-lg border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95"
                    >
                      ❤️3 Pelarian (135d • Normal)
                    </button>
                    <button
                      id="btn-admin-void-escape-2"
                      type="button"
                      class="cursor-pointer rounded-lg border border-amber-300/55 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-100 transition hover:bg-amber-500/30 active:scale-95"
                    >
                      ❤️2 Pelarian (115d • Cerah Halus Target)
                    </button>
                    <button
                      id="btn-admin-void-escape-1"
                      type="button"
                      class="cursor-pointer rounded-lg border border-red-400/70 bg-gradient-to-r from-red-700/45 to-amber-300/30 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-50 transition hover:brightness-110 active:scale-95"
                    >
                      ❤️1 Pelarian (95d • Merah Padam vs Putih)
                    </button>
                  </div>
                </div>

                <div class="flex flex-wrap gap-1.5">
                  <button
                    id="btn-admin-void-fortress"
                    type="button"
                    class="cursor-pointer rounded-lg border border-emerald-400/55 bg-emerald-500/20 px-2.5 py-1.5 text-[11px] font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95"
                  >
                    🎭 Masuk Benteng Void Hunter
                  </button>
                  <button
                    id="btn-admin-void-hell"
                    type="button"
                    class="cursor-pointer rounded-lg border border-orange-400/55 bg-orange-500/20 px-2.5 py-1.5 text-[11px] font-bold text-orange-100 transition hover:bg-orange-500/30 active:scale-95"
                  >
                    🔥 Uji Dimensi Neraka
                  </button>
                  <button
                    id="btn-admin-void-escape"
                    type="button"
                    class="cursor-pointer rounded-lg border border-teal-300/55 bg-teal-500/20 px-2.5 py-1.5 text-[11px] font-bold text-teal-100 transition hover:bg-teal-500/30 active:scale-95"
                  >
                    🏃 Uji Pelarian Dunia Normal (0/3 Yantra)
                  </button>
                  <button
                    id="btn-admin-void-test-yantra-interior"
                    type="button"
                    class="cursor-pointer rounded-lg border border-fuchsia-300/60 bg-fuchsia-500/20 px-2.5 py-1.5 text-[11px] font-bold text-fuchsia-100 transition hover:bg-fuchsia-500/30 active:scale-95"
                  >
                    🚪 Uji Suaka Yantra [Interior]
                  </button>
                  <button
                    id="btn-admin-void-jump-yantra"
                    type="button"
                    ${canJumpYantra ? '' : 'disabled'}
                    class="cursor-pointer rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    ⚡ Lompat ke Lokasi Suaka Yantra Aktif
                  </button>
                  <button
                    id="btn-admin-void-victory"
                    type="button"
                    class="cursor-pointer rounded-lg bg-gradient-to-r from-amber-300 to-emerald-300 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-950 transition hover:brightness-110 active:scale-95"
                  >
                    🏆 Simulasi Menang Tahap 3 (Buka Klaim 27 Jam)
                  </button>
                </div>

                <div class="mt-2 rounded-lg border border-orange-400/40 bg-red-950/35 p-2.5">
                  <div class="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                    <p class="text-[10px] font-bold uppercase tracking-wider text-orange-200">
                      🔥 Uji Instan 6 Dimensi Neraka &amp; Eskalasi Portal (v2.9.6)
                    </p>
                    <span class="rounded-full border border-orange-300/50 bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-orange-100">
                      Depth=${escapeHtml(String(voidSnap.hellDepth || 0))} • ${escapeHtml(String(voidSnap.hellPortalComposition?.total || 5))} Portal (${escapeHtml(String(voidSnap.hellPortalComposition?.escapeFraction || '1/5'))} / ${escapeHtml(String(voidSnap.hellPortalComposition?.escapeChancePct || 20))}%)
                    </span>
                  </div>
                  <div class="mb-2 grid gap-1 rounded-md border border-white/10 bg-slate-950/65 px-2 py-1.5 text-[10.5px] text-slate-200 sm:grid-cols-2">
                    <div>
                      <span class="text-slate-400">hellDepth Aktif:</span>
                      <strong class="text-orange-200">${voidSnap.phase === 'hell' ? `Lapisan #${escapeHtml(String(voidSnap.hellDepth || 1))}` : '0 (Di luar Neraka)'}</strong>
                      <span class="text-slate-400">(${escapeHtml(String(voidSnap.hellDimension || 'hell-caldera'))})</span>
                    </div>
                    <div>
                      <span class="text-slate-400">Komposisi Portal:</span>
                      <strong class="text-amber-200">1 Keluar + 1 Surga + ${escapeHtml(String(voidSnap.hellPortalComposition?.loopCount || 3))} Loop</strong>
                      <span class="font-mono text-rose-200">(${escapeHtml(String(voidSnap.hellPortalComposition?.escapeChancePct || 20))}%)</span>
                    </div>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      id="btn-admin-void-hell-caldera"
                      type="button"
                      class="cursor-pointer rounded-lg border border-orange-400/65 bg-orange-500/25 px-2.5 py-1.5 text-[11px] font-bold text-orange-50 transition hover:bg-orange-500/35 active:scale-95"
                    >
                      🔥 Neraka Utama
                    </button>
                    <button
                      id="btn-admin-void-hell-tsunami"
                      type="button"
                      class="cursor-pointer rounded-lg border border-rose-400/65 bg-rose-600/25 px-2.5 py-1.5 text-[11px] font-bold text-rose-50 transition hover:bg-rose-600/35 active:scale-95"
                    >
                      🌊 Tsunami Merah
                    </button>
                    <button
                      id="btn-admin-void-hell-eye"
                      type="button"
                      class="cursor-pointer rounded-lg border border-red-400/65 bg-red-600/25 px-2.5 py-1.5 text-[11px] font-bold text-red-50 transition hover:bg-red-600/35 active:scale-95"
                    >
                      👁 Langit Bermata
                    </button>
                    <button
                      id="btn-admin-void-hell-shrinking"
                      type="button"
                      class="cursor-pointer rounded-lg border border-amber-400/65 bg-amber-600/25 px-2.5 py-1.5 text-[11px] font-bold text-amber-50 transition hover:bg-amber-600/35 active:scale-95"
                    >
                      🌋 Dataran Menyusut
                    </button>
                    <button
                      id="btn-admin-void-hell-freefall"
                      type="button"
                      class="cursor-pointer rounded-lg border border-rose-300/65 bg-rose-950/75 px-2.5 py-1.5 text-[11px] font-bold text-rose-100 transition hover:bg-rose-900/75 active:scale-95"
                    >
                      🕳 Terjun Bebas Lahar
                    </button>
                    <button
                      id="btn-admin-void-hell-titan"
                      type="button"
                      class="cursor-pointer rounded-lg border border-purple-400/70 bg-purple-950/70 px-2.5 py-1.5 text-[11px] font-bold text-purple-100 transition hover:bg-purple-900/75 active:scale-95"
                    >
                      👹 Titan Penjaga Neraka
                    </button>
                    <button
                      id="btn-admin-void-hell-depth-plus"
                      type="button"
                      class="cursor-pointer rounded-lg border border-fuchsia-300/65 bg-fuchsia-500/25 px-2.5 py-1.5 text-[11px] font-bold text-fuchsia-50 transition hover:bg-fuchsia-500/35 active:scale-95"
                    >
                      ⬇ Tambah Kedalaman (+1 Depth)
                    </button>
                    <button
                      id="btn-admin-void-hell-exit-normal"
                      type="button"
                      class="cursor-pointer rounded-lg border border-slate-300/50 bg-slate-800/75 px-2.5 py-1.5 text-[11px] font-bold text-slate-100 transition hover:bg-slate-700 active:scale-95"
                    >
                      🚪 Keluar ke Dunia Normal
                    </button>
                  </div>
                </div>

                <div class="mt-2 rounded-lg border border-amber-300/30 bg-amber-500/10 p-2">
                  <p class="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    🕊️ Uji Instan 4 Dimensi Surga (v2.9.3 — Lazy-Load • Timer Jeda)
                  </p>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      id="btn-admin-void-heaven"
                      type="button"
                      class="cursor-pointer rounded-lg border border-amber-300/65 bg-amber-400/25 px-2.5 py-1.5 text-[11px] font-bold text-amber-50 transition hover:bg-amber-400/35 active:scale-95"
                    >
                      🕊 Surga Utama
                    </button>
                    <button
                      id="btn-admin-void-heaven-light"
                      type="button"
                      class="cursor-pointer rounded-lg border border-cyan-300/65 bg-cyan-400/25 px-2.5 py-1.5 text-[11px] font-bold text-cyan-50 transition hover:bg-cyan-400/35 active:scale-95"
                    >
                      ✨ Surga Cahaya
                    </button>
                    <button
                      id="btn-admin-void-heaven-sage"
                      type="button"
                      class="cursor-pointer rounded-lg border border-slate-200/65 bg-white/20 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/30 active:scale-95"
                    >
                      🪷 Surga Pertapa
                    </button>
                    <button
                      id="btn-admin-void-heaven-wind"
                      type="button"
                      class="cursor-pointer rounded-lg border border-sky-300/65 bg-sky-400/25 px-2.5 py-1.5 text-[11px] font-bold text-sky-50 transition hover:bg-sky-400/35 active:scale-95"
                    >
                      🌬 Surga Angin Bening
                    </button>
                    <button
                      id="btn-admin-void-heaven-exit-normal"
                      type="button"
                      class="cursor-pointer rounded-lg border border-rose-300/60 bg-rose-500/25 px-2.5 py-1.5 text-[11px] font-bold text-rose-100 transition hover:bg-rose-500/35 active:scale-95"
                    >
                      🚪 Keluar ke Dunia Normal
                    </button>
                  </div>
                  <div class="mt-1.5 flex flex-wrap gap-1.5">
                    <button
                      id="btn-admin-void-heaven-clouds"
                      type="button"
                      class="cursor-pointer rounded-lg border border-sky-300/45 bg-sky-400/15 px-2 py-1 text-[10px] font-semibold text-sky-100 transition hover:bg-sky-400/25 active:scale-95"
                    >
                      ☁️ Awan Putih
                    </button>
                    <button
                      id="btn-admin-void-heaven-mirror"
                      type="button"
                      class="cursor-pointer rounded-lg border border-cyan-300/45 bg-cyan-400/15 px-2 py-1 text-[10px] font-semibold text-cyan-100 transition hover:bg-cyan-400/25 active:scale-95"
                    >
                      🪞 Cermin Langit
                    </button>
                    <button
                      id="btn-admin-void-heaven-colonnade"
                      type="button"
                      class="cursor-pointer rounded-lg border border-yellow-300/45 bg-yellow-400/15 px-2 py-1 text-[10px] font-semibold text-yellow-100 transition hover:bg-yellow-400/25 active:scale-95"
                    >
                      🏛️ Serambi Cahaya
                    </button>
                  </div>
                </div>
              </div>`
                  : ''
              }
            </div>
          </details>`;
                })()
              : ''
          }

          <!-- 2. Tabel Preset Tier (src/config/limits.js) -->
          <section class="space-y-2 rounded-2xl border border-white/10 bg-slate-900/45 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                Preset Tier &amp; Kuota (limits.js)
              </h3>
              <span class="text-[10px] text-slate-400">Live per user di Tab Kelola User</span>
            </div>
            <div class="overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th class="px-3 py-2 font-semibold">Tier</th>
                    <th class="px-3 py-2 font-semibold">Maks. Rumah</th>
                    <th class="px-3 py-2 font-semibold">Maks. Pin Pribadi</th>
                  </tr>
                </thead>
                <tbody>
                  ${tierRowsMarkup}
                </tbody>
              </table>
            </div>
          </section>

          <!-- 3. Formulir Cepat Buat Rumah Khusus Admin -->
          <section class="space-y-2.5 rounded-2xl border border-emerald-400/25 bg-slate-900/45 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-200">
                ⚡ Buat Rumah Cepat (Khusus Admin)
              </h3>
              <span class="text-[11px] text-slate-400">
                Sisa kuota: <strong class="text-emerald-200">${Math.max(0, adminTier.maxHouses - ownedHouses.length)}</strong>
              </span>
            </div>

            ${
              !canCreateMore
                ? `<p class="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                    Batas maksimal Tier Admin (${adminTier.maxHouses} rumah) telah tercapai.
                  </p>`
                : `<form id="form-admin-quick-house" class="space-y-2.5" novalidate>
                    <div class="grid gap-2 sm:grid-cols-2">
                      <div class="space-y-1">
                        <label for="admin-house-name" class="block text-[11px] font-medium text-slate-300">
                          Nama Rumah
                        </label>
                        <input
                          id="admin-house-name"
                          name="name"
                          type="text"
                          required
                          maxlength="${LIMITS.maxHouseNameLength}"
                          value="${escapeHtml(draftName)}"
                          placeholder="Contoh: Kapal Hub Admin"
                          class="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                        />
                      </div>
                      <div class="space-y-1">
                        <label for="admin-house-slug" class="block text-[11px] font-medium text-slate-300">
                          Slug URL (<span id="admin-slug-preview" class="font-mono text-sky-300">/?rumah=${escapeHtml(sanitizeSlug(draftSlug) || '...')}</span>)
                        </label>
                        <input
                          id="admin-house-slug"
                          name="slug"
                          type="text"
                          required
                          maxlength="40"
                          value="${escapeHtml(draftSlug)}"
                          placeholder="contoh: kapal-hub-admin"
                          class="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 font-mono text-xs text-emerald-300 placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                        />
                      </div>
                    </div>

                    <div class="grid items-end gap-2 sm:grid-cols-[1fr_auto]">
                      <div class="space-y-1">
                        <label for="admin-house-theme" class="block text-[11px] font-medium text-slate-300">
                          Tema Lingkungan 3D
                        </label>
                        <select
                          id="admin-house-theme"
                          name="themeId"
                          class="w-full cursor-pointer rounded-xl border border-white/15 bg-slate-950/85 px-3 py-2 text-xs text-white focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                        >
                          ${themeOptions}
                        </select>
                      </div>
                      <button
                        id="btn-admin-create-house"
                        type="submit"
                        ${isCreating ? 'disabled' : ''}
                        class="cursor-pointer rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        ${isCreating ? 'Membuat...' : '⚡ Buat Rumah Admin'}
                      </button>
                    </div>
                    <p id="admin-theme-desc" class="text-[11px] text-slate-400">
                      ${escapeHtml(selectedThemeCfg.description)}
                    </p>
                  </form>`
            }
          </section>

          <!-- 4. Global Circuit Breaker 80% (system_config/limits — Fase v1.5c) -->
          <section class="space-y-3 rounded-2xl border ${
            emergencyOn ? 'border-rose-400/55 bg-rose-950/30' : 'border-emerald-400/25 bg-slate-900/50'
          } p-3.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-amber-200">
                  🛡️ Global Circuit Breaker 80% (<code class="text-sky-300">system_config/limits</code>)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Rem kuota global (server + client) untuk melindungi Firebase. Saat aktif, seluruh aksi tulis non-admin ditahan sementara <strong>Admin tetap bebas penuh</strong>.
                </p>
              </div>
              <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                emergencyOn
                  ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                  : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100'
              }">
                <span>${emergencyOn ? '🔴 CIRCUIT BREAKER AKTIF (Non-Admin Ditahan)' : '🟢 NORMAL'}</span>
              </span>
            </div>

            <!-- Bar Persentase Pemakaian Terpantau vs Kapasitas Harian (UTC Day #${breakerStatus.todayUtc}) -->
            <div class="grid gap-2.5 sm:grid-cols-2">
              <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="text-slate-300">Baca Hari Ini (UTC)</span>
                  <span class="font-mono font-bold ${breakerStatus.readTripped ? 'text-rose-300' : 'text-sky-200'}">
                    ${breakerStatus.observedReads.toLocaleString('id-ID')} / ${breakerStatus.config.dailyReadBudget.toLocaleString('id-ID')} (${breakerStatus.readPercent}%)
                  </span>
                </div>
                <div class="relative h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    class="h-full rounded-full transition-all ${breakerStatus.readTripped ? 'bg-rose-500' : 'bg-sky-400'}"
                    style="width: ${readBarWidth}%"
                  ></div>
                </div>
              </div>

              <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
                <div class="flex items-center justify-between text-[11px]">
                  <span class="text-slate-300">Tulis Hari Ini (UTC)</span>
                  <span class="font-mono font-bold ${breakerStatus.writeTripped ? 'text-rose-300' : 'text-emerald-200'}">
                    ${breakerStatus.observedWrites.toLocaleString('id-ID')} / ${breakerStatus.config.dailyWriteBudget.toLocaleString('id-ID')} (${breakerStatus.writePercent}%)
                  </span>
                </div>
                <div class="relative h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    class="h-full rounded-full transition-all ${breakerStatus.writeTripped ? 'bg-rose-500' : 'bg-emerald-400'}"
                    style="width: ${writeBarWidth}%"
                  ></div>
                </div>
              </div>
            </div>

            <!-- Formulir Parameter Dinamis Circuit Breaker -->
            <form id="form-admin-system-limits" class="space-y-2.5" novalidate>
              <div class="grid gap-2 sm:grid-cols-3">
                <div class="space-y-1">
                  <label for="limits-read-budget" class="block text-[10px] font-medium text-slate-300">
                    Kapasitas Baca Harian
                  </label>
                  <input
                    id="limits-read-budget"
                    type="number"
                    min="100"
                    max="50000000"
                    step="100"
                    value="${escapeHtml(draftReadBudget)}"
                    ${isSavingLimits ? 'disabled' : ''}
                    class="w-full rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-sky-200 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div class="space-y-1">
                  <label for="limits-write-budget" class="block text-[10px] font-medium text-slate-300">
                    Kapasitas Tulis Harian
                  </label>
                  <input
                    id="limits-write-budget"
                    type="number"
                    min="100"
                    max="20000000"
                    step="100"
                    value="${escapeHtml(draftWriteBudget)}"
                    ${isSavingLimits ? 'disabled' : ''}
                    class="w-full rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-emerald-200 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div class="space-y-1">
                  <label for="limits-trip-percent" class="block text-[10px] font-medium text-slate-300">
                    Ambang Batas Trip (%)
                  </label>
                  <input
                    id="limits-trip-percent"
                    type="number"
                    min="50"
                    max="100"
                    step="1"
                    value="${escapeHtml(draftTripPercent)}"
                    ${isSavingLimits ? 'disabled' : ''}
                    class="w-full rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-amber-200 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div class="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <div class="space-y-1">
                  <label for="limits-obs-reads" class="block text-[10px] font-medium text-slate-300">
                    Pemakaian Baca Terpantau Hari Ini
                  </label>
                  <input
                    id="limits-obs-reads"
                    type="number"
                    min="0"
                    max="50000000"
                    step="1"
                    value="${escapeHtml(draftObsReads)}"
                    ${isSavingLimits ? 'disabled' : ''}
                    class="w-full rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div class="space-y-1">
                  <label for="limits-obs-writes" class="block text-[10px] font-medium text-slate-300">
                    Pemakaian Tulis Terpantau Hari Ini
                  </label>
                  <input
                    id="limits-obs-writes"
                    type="number"
                    min="0"
                    max="20000000"
                    step="1"
                    value="${escapeHtml(draftObsWrites)}"
                    ${isSavingLimits ? 'disabled' : ''}
                    class="w-full rounded-lg border border-white/15 bg-slate-950/80 px-2.5 py-1.5 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <button
                  id="btn-reset-observed-today"
                  type="button"
                  ${isSavingLimits ? 'disabled' : ''}
                  class="cursor-pointer rounded-lg border border-white/15 bg-slate-800/80 px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95 disabled:opacity-55"
                >
                  ↻ Reset Angka Hari Ini
                </button>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5">
                <div class="space-y-0.5">
                  <div class="text-xs font-bold text-rose-200">🚨 Kunci Darurat Global (Manual Read-Only)</div>
                  <p class="text-[10px] text-slate-400">
                    Aktifkan seketika untuk menahan semua tulis non-admin meski ambang % belum tercapai.
                  </p>
                </div>
                <button
                  id="btn-toggle-manual-emergency"
                  type="button"
                  role="switch"
                  aria-checked="${draftManualEmergency}"
                  ${isSavingLimits ? 'disabled' : ''}
                  class="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                    draftManualEmergency
                      ? 'border-rose-400 bg-rose-500 text-white hover:bg-rose-400'
                      : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }"
                >
                  <span class="h-2.5 w-2.5 rounded-full ${draftManualEmergency ? 'bg-white' : 'bg-slate-400'}"></span>
                  <span>${draftManualEmergency ? 'Manual Kunci: ON' : 'Manual Kunci: OFF'}</span>
                </button>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span class="text-[10px] text-slate-400">
                  Sesi: <strong class="text-sky-200">${metrics.reads}R</strong> / <strong class="text-emerald-200">${metrics.writes}W</strong> • Perangkat Hari Ini: <strong class="text-slate-200">${breakerStatus.localUsage.reads}/${LIMITS.maxLocalDailyReadsPerDevice}R</strong>, <strong class="text-slate-200">${breakerStatus.localUsage.writes}/${LIMITS.maxLocalDailyWritesPerDevice}W</strong>
                </span>
                <button
                  id="btn-save-system-limits"
                  type="submit"
                  ${isSavingLimits ? 'disabled' : ''}
                  class="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-55"
                >
                  ${isSavingLimits ? 'Menyimpan...' : '💾 Simpan Parameter Circuit Breaker'}
                </button>
              </div>
            </form>
          </section>

          <!-- 5. Kelola Seluruh Papan Publik — 25 Area dalam 6 Kelompok (system_config/public_boards — v2.4) -->
          ${(() => {
            const facCustomCount = PUBLIC_FACILITY_BOARDS.filter((f) =>
              hasCustomPublicBoard(f.boardKey)
            ).length;
            const demoCustomCount = DEMO_HOUSE_BOARDS.filter((d) =>
              hasCustomPublicBoard(d.boardKey)
            ).length;
            const spotCustomCount = SPOT_PUBLIC_BOARDS.filter((s) =>
              hasCustomPublicBoard(s.boardKey)
            ).length;
            const cosmosCustomCount = COSMOS_PUBLIC_BOARDS.filter((c) =>
              hasCustomPublicBoard(c.boardKey)
            ).length;
            const dimensionCustomCount = DIMENSION_PUBLIC_BOARDS.filter((d) =>
              hasCustomPublicBoard(d.boardKey)
            ).length;
            const sumatraCustomCount = SUMATRA_PUBLIC_BOARDS.filter((s) =>
              hasCustomPublicBoard(s.boardKey)
            ).length;
            const totalAreas =
              PUBLIC_FACILITY_BOARDS.length +
              DEMO_HOUSE_BOARDS.length +
              SPOT_PUBLIC_BOARDS.length +
              COSMOS_PUBLIC_BOARDS.length +
              DIMENSION_PUBLIC_BOARDS.length +
              SUMATRA_PUBLIC_BOARDS.length;
            const totalCustomCount =
              facCustomCount +
              demoCustomCount +
              spotCustomCount +
              cosmosCustomCount +
              dimensionCustomCount +
              sumatraCustomCount;

            const groups = [
              {
                id: 'facilities',
                emoji: '🏛️',
                title: `Fasilitas Publik (${PUBLIC_FACILITY_BOARDS.length} Area)`,
                shortLabel: `🏛️ Fasilitas (${PUBLIC_FACILITY_BOARDS.length})`,
                subtitle: 'Sekolah, Balai Latihan, Pasar, Cinema, Taman Lentera, Hanggar Arcade, Bengkel.',
                customCount: facCustomCount,
                totalCount: PUBLIC_FACILITY_BOARDS.length,
                borderClass: 'border-sky-400/25 bg-slate-950/45',
                titleClass: 'text-sky-200',
                badgeClass: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
                btnClass:
                  'border-sky-400/40 bg-sky-500/15 text-sky-100 hover:bg-sky-400 hover:text-slate-950',
                items: PUBLIC_FACILITY_BOARDS.map((fac) => ({
                  boardKey: fac.boardKey,
                  emoji: fac.emoji,
                  name: fac.name,
                  metaLabel: fac.islandShortName,
                  isCustom: hasCustomPublicBoard(fac.boardKey),
                  count: resolvePublicBoardLinks(fac.boardKey).length,
                })),
              },
              {
                id: 'demo',
                emoji: '🏡',
                title: `Rumah Demo (${DEMO_HOUSE_BOARDS.length} Slot)`,
                shortLabel: `🏡 Rumah Demo (${DEMO_HOUSE_BOARDS.length})`,
                subtitle: 'Papan Taman, Rak Utama, Meja Kerja/Tamu, & Ruang Publik Lantai 2 lintas 6 tema.',
                customCount: demoCustomCount,
                totalCount: DEMO_HOUSE_BOARDS.length,
                borderClass: 'border-emerald-400/25 bg-slate-950/45',
                titleClass: 'text-emerald-200',
                badgeClass: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
                btnClass:
                  'border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-400 hover:text-slate-950',
                items: DEMO_HOUSE_BOARDS.map((demoBoard) => ({
                  boardKey: demoBoard.boardKey,
                  emoji: demoBoard.emoji,
                  name: demoBoard.shortName || demoBoard.name,
                  metaLabel: demoBoard.boardKey,
                  isCustom: hasCustomPublicBoard(demoBoard.boardKey),
                  count: resolveDemoHouseBoardLinks(demoBoard.boardKey).length,
                })),
              },
              {
                id: 'spots',
                emoji: '🧭',
                title: `Spot Persinggahan (${SPOT_PUBLIC_BOARDS.length} Lokasi)`,
                shortLabel: `🧭 Spot (${SPOT_PUBLIC_BOARDS.length})`,
                subtitle: 'Dermaga & Mercusuar, Airship / Dek Udara, & Spot Laut / Kapal Selam.',
                customCount: spotCustomCount,
                totalCount: SPOT_PUBLIC_BOARDS.length,
                borderClass: 'border-cyan-400/25 bg-slate-950/45',
                titleClass: 'text-cyan-200',
                badgeClass: 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200',
                btnClass:
                  'border-cyan-400/40 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-400 hover:text-slate-950',
                items: SPOT_PUBLIC_BOARDS.map((spotBoard) => ({
                  boardKey: spotBoard.boardKey,
                  emoji: spotBoard.emoji,
                  name: spotBoard.shortName || spotBoard.name,
                  metaLabel: spotBoard.location,
                  isCustom: hasCustomPublicBoard(spotBoard.boardKey),
                  count: resolveSpotBoardLinks(spotBoard.spotId).length,
                })),
              },
              {
                id: 'cosmos',
                emoji: '🌌',
                title: `Kepulauan Kosmos NTT (${COSMOS_PUBLIC_BOARDS.length} Dunia)`,
                shortLabel: `🌌 Kosmos NTT (${COSMOS_PUBLIC_BOARDS.length})`,
                subtitle: 'Wahana Roket, Planet Alien, Dataran Terbang Melayang, & Pangkalan Orbit Nusantara.',
                customCount: cosmosCustomCount,
                totalCount: COSMOS_PUBLIC_BOARDS.length,
                borderClass: 'border-fuchsia-400/25 bg-slate-950/45',
                titleClass: 'text-fuchsia-200',
                badgeClass: 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-200',
                btnClass:
                  'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-100 hover:bg-fuchsia-400 hover:text-slate-950',
                items: COSMOS_PUBLIC_BOARDS.map((cosmosBoard) => ({
                  boardKey: cosmosBoard.boardKey,
                  emoji: cosmosBoard.emoji,
                  name: cosmosBoard.shortName || cosmosBoard.name,
                  metaLabel: cosmosBoard.boardKey,
                  isCustom: hasCustomPublicBoard(cosmosBoard.boardKey),
                  count: resolveCosmosBoardLinks(cosmosBoard.cosmosId).length,
                })),
              },
              {
                id: 'dimensions',
                emoji: '✨',
                title: `Panca Dimensi Maluku (${DIMENSION_PUBLIC_BOARDS.length} Elemen)`,
                shortLabel: `✨ Dimensi Maluku (${DIMENSION_PUBLIC_BOARDS.length})`,
                subtitle:
                  'Dimensi Tanah, Dimensi Air, Dimensi Api, Dimensi Angin, & Dimensi Eter (Andromeda).',
                customCount: dimensionCustomCount,
                totalCount: DIMENSION_PUBLIC_BOARDS.length,
                borderClass: 'border-indigo-400/25 bg-slate-950/45',
                titleClass: 'text-indigo-200',
                badgeClass: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
                btnClass:
                  'border-indigo-400/40 bg-indigo-500/15 text-indigo-100 hover:bg-indigo-400 hover:text-slate-950',
                items: DIMENSION_PUBLIC_BOARDS.map((dimBoard) => ({
                  boardKey: dimBoard.boardKey,
                  emoji: dimBoard.emoji,
                  name: dimBoard.shortName || dimBoard.name,
                  metaLabel: dimBoard.boardKey,
                  isCustom: hasCustomPublicBoard(dimBoard.boardKey),
                  count: resolveDimensionBoardLinks(dimBoard.dimensionId).length,
                })),
              },
              {
                id: 'sumatra',
                emoji: '🌿',
                title: `Showcase Sumatra (${SUMATRA_PUBLIC_BOARDS.length} Rumah)`,
                shortLabel: `🌿 Showcase Sumatra (${SUMATRA_PUBLIC_BOARDS.length})`,
                subtitle:
                  'Komplek Pertanian (Sawah & Kebun) & Rumah Pusat Kota Teknologi (hanya aktif di mode Showcase/Demo).',
                customCount: sumatraCustomCount,
                totalCount: SUMATRA_PUBLIC_BOARDS.length,
                borderClass: 'border-lime-400/25 bg-slate-950/45',
                titleClass: 'text-lime-200',
                badgeClass: 'border-lime-400/35 bg-lime-500/15 text-lime-200',
                btnClass:
                  'border-lime-400/40 bg-lime-500/15 text-lime-100 hover:bg-lime-400 hover:text-slate-950',
                items: SUMATRA_PUBLIC_BOARDS.map((sumBoard) => ({
                  boardKey: sumBoard.boardKey,
                  emoji: sumBoard.emoji,
                  name: sumBoard.shortName || sumBoard.name,
                  metaLabel: sumBoard.boardKey,
                  isCustom: hasCustomPublicBoard(sumBoard.boardKey),
                  count: resolveSumatraBoardLinks(sumBoard.boardKey).length,
                })),
              },
            ];

            const visibleGroups =
              activePublicBoardGroup === 'all'
                ? groups
                : groups.filter((g) => g.id === activePublicBoardGroup);

            const filterButtonsHtml = [
              { id: 'all', label: `Semua (${totalAreas})` },
              ...groups.map((g) => ({
                id: g.id,
                label: g.shortLabel,
              })),
            ]
              .map((opt) => {
                const isSelected = activePublicBoardGroup === opt.id;
                return `<button
                  type="button"
                  data-admin-board-group="${opt.id}"
                  aria-pressed="${isSelected}"
                  class="cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                    isSelected
                      ? 'border-sky-400/60 bg-sky-500/25 text-white'
                      : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25 hover:text-white'
                  }"
                >
                  ${escapeHtml(opt.label)}
                </button>`;
              })
              .join('');

            const groupsMarkup = visibleGroups
              .map(
                (grp) => `
                <div class="space-y-2 rounded-xl border ${grp.borderClass} p-3">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h4 class="text-xs font-bold ${grp.titleClass}">
                        ${escapeHtml(grp.emoji)} ${escapeHtml(grp.title)}
                      </h4>
                      <p class="mt-0.5 text-[10px] text-slate-400">${escapeHtml(grp.subtitle)}</p>
                    </div>
                    <span class="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${grp.badgeClass}">
                      ${grp.customCount} / ${grp.totalCount} kustom
                    </span>
                  </div>

                  <ul class="grid gap-2 sm:grid-cols-2">
                    ${grp.items
                      .map(
                        (item) => `
                      <li class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2">
                        <div class="min-w-0 flex-1">
                          <div class="flex items-center gap-1.5">
                            <span aria-hidden="true">${escapeHtml(item.emoji)}</span>
                            <span class="truncate text-xs font-bold text-white">${escapeHtml(item.name)}</span>
                          </div>
                          <div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-400">
                            <span class="truncate">${escapeHtml(item.metaLabel)}</span>
                            <span>•</span>
                            <span class="${item.isCustom ? 'font-semibold text-amber-300' : 'text-slate-300'}">
                              ${item.isCustom ? `✨ Kustom (${item.count})` : `Bawaan (${item.count})`}
                            </span>
                          </div>
                        </div>
                        ${
                          typeof onOpenPublicFacilityBoard === 'function'
                            ? `<button
                                type="button"
                                data-admin-open-facility="${escapeHtml(item.boardKey)}"
                                class="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition active:scale-95 ${grp.btnClass}"
                              >
                                ✏ Buka
                              </button>`
                            : ''
                        }
                      </li>`
                      )
                      .join('')}
                  </ul>
                </div>`
              )
              .join('');

            return `
          <section class="space-y-3 rounded-2xl border border-sky-400/35 bg-slate-900/55 p-3.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                  🌐 Kelola Seluruh Papan Publik (${totalAreas} Area)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Kelola langsung 7 Fasilitas Publik, 4 Slot Rumah Demo, 3 Spot Persinggahan, 4 Dunia Kosmos NTT, 5 Panca Dimensi Maluku, &amp; 2 Showcase Sumatra dalam 1 dokumen <code class="text-amber-300">system_config/public_boards</code> (${totalAreas} dari maks. 25 kunci, 0 Read tambahan).
                </p>
              </div>
              <span class="shrink-0 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                ${totalCustomCount} / ${totalAreas} kustom
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter kelompok papan publik">
              ${filterButtonsHtml}
            </div>

            <div class="space-y-2.5">
              ${groupsMarkup}
            </div>
          </section>`;
          })()}
    `;

    const usersTabContent = `
          <section class="space-y-3 rounded-2xl border border-amber-400/25 bg-slate-900/45 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-amber-200">
                  👥 Kelola Tier &amp; Limit User (user_profiles)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Cari user berdasarkan email atau nama. Query dibatasi maksimal <strong>${LIMITS.maxAdminUsersPerQuery} user</strong> per muat agar hemat kuota Read Firestore.
                </p>
              </div>
              <span class="rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                ${adminUsers.length} / ${LIMITS.maxAdminUsersPerQuery} tampil
              </span>
            </div>

            <form id="form-admin-user-search" class="flex flex-col gap-2 sm:flex-row" novalidate>
              <input
                id="input-admin-user-search"
                type="search"
                value="${escapeHtml(userSearchDraft)}"
                placeholder="Cari email atau nama user (tekan Enter / Cari)..."
                class="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
              <div class="flex shrink-0 items-center gap-1.5">
                <button
                  type="submit"
                  ${isLoadingUsers ? 'disabled' : ''}
                  class="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-55"
                >
                  🔍 Cari
                </button>
                <button
                  id="btn-admin-refresh-users"
                  type="button"
                  ${isLoadingUsers ? 'disabled' : ''}
                  title="Muat ulang daftar user dari Firestore"
                  class="cursor-pointer rounded-xl border border-white/15 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95 disabled:opacity-55"
                >
                  ↻ Muat Ulang
                </button>
              </div>
            </form>

            ${
              emergencyOn
                ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-[11px] text-amber-200">
                    🛡️ Global Circuit Breaker sedang aktif bagi non-admin. Anda login sebagai <strong>Admin</strong> sehingga tetap dapat mengelola Tier user secara penuh.
                  </p>`
                : ''
            }

            ${
              usersError
                ? `<p class="rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-2 text-xs text-rose-200" role="alert">${escapeHtml(usersError)}</p>`
                : ''
            }

            ${
              isLoadingUsers
                ? `<div class="rounded-xl border border-white/10 bg-slate-950/50 px-4 py-8 text-center text-xs text-slate-300">
                    Memuat daftar user dari Firestore (maks. ${LIMITS.maxAdminUsersPerQuery} dokumen)...
                  </div>`
                : adminUsers.length > 0
                  ? `<ul class="space-y-2.5">${usersCardsMarkup}</ul>`
                  : `<div class="rounded-xl border border-dashed border-slate-700 px-4 py-8 text-center text-xs text-slate-400">
                      ${
                        lastAppliedSearch
                          ? `Tidak ada user yang cocok dengan kata kunci "<strong class="text-slate-200">${escapeHtml(lastAppliedSearch)}</strong>".`
                          : 'Belum ada dokumen di koleksi <code>user_profiles</code>. Profil dibuat otomatis saat user login.'
                      }
                    </div>`
            }

            <p class="text-[10px] leading-relaxed text-slate-400">
              • Kosongkan kolom <strong>Custom Limit Rumah</strong> agar user mengikuti kuota bawaan Tier.<br />
              • Perubahan Tier/Limit langsung tersimpan di <code>user_profiles/{uid}</code> dan berlaku saat sesi berikutnya (atau langsung bila mengubah akun Anda sendiri).
            </p>
          </section>
    `;

    const buildFilteredCclItemsMarkup = () => {
      const q = String(cclSearchDraft || '').trim().toLowerCase();
      const filtered = draftCclItems.filter((item) => {
        if (cclFilterCategory && item.category !== cclFilterCategory) return false;
        if (!q) return true;
        return `${item.title} ${item.url} ${item.category} ${item.note || ''}`
          .toLowerCase()
          .includes(q);
      });

      const listHtml = filtered.length
        ? filtered
            .map((item) => {
              const isEditing = editingCclItemId === item.id && editingCclDraft;
              if (isEditing) {
                const editCatOpts = CCL_CATALOG_CATEGORIES.map(
                  (cat) =>
                    `<option value="${escapeHtml(cat)}" ${editingCclDraft.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
                ).join('');
                return `
                  <li class="space-y-2 rounded-xl border border-sky-400/55 bg-sky-950/35 p-3">
                    <div class="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        data-ccl-edit-field="title"
                        maxlength="${MAX_CCL_ITEM_TITLE_LENGTH}"
                        value="${escapeHtml(editingCclDraft.title)}"
                        placeholder="Judul tautan CCL"
                        class="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                      />
                      <select
                        data-ccl-edit-field="category"
                        class="w-full cursor-pointer rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                      >
                        ${editCatOpts}
                      </select>
                    </div>
                    <input
                      type="url"
                      data-ccl-edit-field="url"
                      maxlength="${LIMITS.maxUrlLength}"
                      value="${escapeHtml(editingCclDraft.url)}"
                      placeholder="https://..."
                      class="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-sky-200 focus:border-sky-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      data-ccl-edit-field="note"
                      maxlength="${MAX_CCL_ITEM_NOTE_LENGTH}"
                      value="${escapeHtml(editingCclDraft.note || '')}"
                      placeholder="Catatan singkat (opsional, maks. ${MAX_CCL_ITEM_NOTE_LENGTH} kar)"
                      class="w-full rounded-lg border border-white/15 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                    />
                    <div class="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        data-ccl-cancel-edit
                        class="cursor-pointer rounded-lg border border-white/15 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        data-ccl-apply-edit="${escapeHtml(item.id)}"
                        class="cursor-pointer rounded-lg bg-sky-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-300"
                      >
                        ✓ Terapkan
                      </button>
                    </div>
                  </li>`;
              }

              return `
                <li class="flex flex-wrap items-start justify-between gap-2.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="rounded-md border border-sky-400/40 bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                        ${escapeHtml(item.category)}
                      </span>
                      <span class="truncate text-xs font-bold text-white">${escapeHtml(item.title)}</span>
                    </div>
                    <p class="truncate font-mono text-[11px] text-sky-300/90">${escapeHtml(item.url)}</p>
                    ${
                      item.note
                        ? `<p class="text-[11px] leading-snug text-slate-300">${escapeHtml(item.note)}</p>`
                        : ''
                    }
                  </div>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <a
                      href="${escapeHtml(item.url)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Buka di Tab Baru"
                      class="rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-300/60 hover:text-white"
                    >
                      ↗
                    </a>
                    <button
                      type="button"
                      data-ccl-edit-id="${escapeHtml(item.id)}"
                      ${isSavingCclCatalog ? 'disabled' : ''}
                      class="cursor-pointer rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-100 transition hover:bg-sky-500/25 disabled:opacity-50"
                    >
                      ✏ Edit
                    </button>
                    <button
                      type="button"
                      data-ccl-delete-id="${escapeHtml(item.id)}"
                      ${isSavingCclCatalog ? 'disabled' : ''}
                      class="cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      🗑 Hapus
                    </button>
                  </div>
                </li>`;
            })
            .join('')
        : `<li class="rounded-xl border border-dashed border-slate-700 px-4 py-6 text-center text-xs text-slate-400">
            ${
              draftCclItems.length === 0
                ? 'Katalog CCL masih kosong. Klik <strong>📥 Muat Paket Awal CCL</strong> atau tambah tautan baru di atas.'
                : 'Tidak ada item katalog yang cocok dengan filter / kata kunci saat ini.'
            }
          </li>`;

      return { filteredCount: filtered.length, listHtml };
    };

    const { filteredCount: cclFilteredCount, listHtml: cclItemsListHtml } =
      buildFilteredCclItemsMarkup();

    const cclCategoryFilterOpts = [
      '<option value="">Semua Kategori</option>',
      ...CCL_CATALOG_CATEGORIES.map(
        (cat) =>
          `<option value="${escapeHtml(cat)}" ${cclFilterCategory === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
      ),
    ].join('');

    const cclNewCategoryOpts = CCL_CATALOG_CATEGORIES.map(
      (cat) =>
        `<option value="${escapeHtml(cat)}" ${cclNewCategory === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
    ).join('');

    const cclOriginsListHtml = draftCclOrigins.length
      ? draftCclOrigins
          .map(
            (origin) => `
              <li class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/65 px-3 py-2">
                <span class="truncate font-mono text-xs text-emerald-200">${escapeHtml(origin)}</span>
                <button
                  type="button"
                  data-ccl-remove-origin="${escapeHtml(origin)}"
                  ${isSavingCclCatalog ? 'disabled' : ''}
                  class="shrink-0 cursor-pointer rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-50"
                >
                  🗑 Hapus
                </button>
              </li>`
          )
          .join('')
      : `<li class="rounded-xl border border-dashed border-slate-700 px-3 py-3 text-center text-[11px] text-slate-400">
          Belum ada domain iframe yang diizinkan. Tambahkan <code class="text-sky-300">https://ccl-gaming-v2.vercel.app</code> atau domain HTTPS lain di bawah.
        </li>`;

    const cclTabContent = `
          <!-- 1. Kelola Tautan CCL (CRUD penuh — system_config/ccl_catalog) -->
          <section class="space-y-3 rounded-2xl border border-sky-400/30 bg-slate-900/50 p-3.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                  🎮 Kelola Katalog Tautan CCL (<code class="text-sky-300">system_config/ccl_catalog</code>)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Tambah, edit/ganti, atau hapus tautan CCL yang muncul di pemilih <strong>📚 Ambil dari Katalog CCL</strong> pada Rak &amp; Pin. Dibaca maks. 1× per sesi.
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span class="rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-0.5 font-semibold text-slate-200">
                  ${draftCclItems.length} / ${MAX_CCL_CATALOG_ITEMS} item
                </span>
                ${
                  cclCatalogDirty
                    ? '<span class="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 font-bold text-amber-200">• Belum Disimpan</span>'
                    : '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200">✓ Tersinkron</span>'
                }
              </div>
            </div>

            <!-- Bar Aksi Cepat Katalog -->
            <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2">
              <div class="flex flex-wrap items-center gap-1.5">
                ${
                  draftCclItems.length === 0
                    ? `<button
                        id="btn-ccl-load-starter"
                        type="button"
                        ${isSavingCclCatalog ? 'disabled' : ''}
                        class="cursor-pointer rounded-lg border border-sky-400/50 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-100 transition hover:bg-sky-500/30 active:scale-95 disabled:opacity-55"
                      >
                        📥 Muat Paket Awal CCL
                      </button>`
                    : `<span id="ccl-admin-filter-count" class="text-[11px] text-slate-300">
                        Menampilkan <strong class="text-white">${cclFilteredCount}</strong> dari ${draftCclItems.length} tautan
                      </span>`
                }
              </div>
              <button
                type="button"
                data-ccl-save-catalog
                ${isSavingCclCatalog ? 'disabled' : ''}
                class="cursor-pointer rounded-xl bg-sky-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
              >
                ${isSavingCclCatalog ? 'Menyimpan...' : '💾 Simpan Perubahan Katalog'}
              </button>
            </div>

            <!-- Form + Tambah Tautan CCL Baru -->
            <form id="form-ccl-add-item" class="space-y-2 rounded-xl border border-emerald-400/25 bg-slate-950/55 p-3" novalidate>
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  + Tambah Tautan CCL Baru
                </h4>
                <span class="text-[10px] text-slate-400">Wajib <code class="text-sky-300">https://</code></span>
              </div>
              <div class="grid gap-2 sm:grid-cols-[1fr_140px]">
                <input
                  id="ccl-new-title"
                  type="text"
                  maxlength="${MAX_CCL_ITEM_TITLE_LENGTH}"
                  value="${escapeHtml(cclNewTitle)}"
                  placeholder="Judul tautan (maks. ${MAX_CCL_ITEM_TITLE_LENGTH} karakter)"
                  ${isSavingCclCatalog ? 'disabled' : ''}
                  class="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <select
                  id="ccl-new-category"
                  ${isSavingCclCatalog ? 'disabled' : ''}
                  class="w-full cursor-pointer rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-emerald-400 focus:outline-none"
                >
                  ${cclNewCategoryOpts}
                </select>
              </div>
              <div class="grid gap-2 sm:grid-cols-2">
                <input
                  id="ccl-new-url"
                  type="url"
                  maxlength="${LIMITS.maxUrlLength}"
                  value="${escapeHtml(cclNewUrl)}"
                  placeholder="https://ccl-gaming-v2.vercel.app/..."
                  ${isSavingCclCatalog ? 'disabled' : ''}
                  class="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-sky-200 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <input
                  id="ccl-new-note"
                  type="text"
                  maxlength="${MAX_CCL_ITEM_NOTE_LENGTH}"
                  value="${escapeHtml(cclNewNote)}"
                  placeholder="Catatan singkat opsional (maks. ${MAX_CCL_ITEM_NOTE_LENGTH} kar)"
                  ${isSavingCclCatalog ? 'disabled' : ''}
                  class="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div class="flex items-center justify-end">
                <button
                  type="submit"
                  ${isSavingCclCatalog || draftCclItems.length >= MAX_CCL_CATALOG_ITEMS ? 'disabled' : ''}
                  class="cursor-pointer rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 active:scale-95 disabled:opacity-55"
                >
                  + Tambah ke Daftar
                </button>
              </div>
            </form>

            <!-- Filter Kategori & Pencarian Judul -->
            <div class="grid gap-2 sm:grid-cols-[160px_1fr]">
              <select
                id="ccl-filter-category"
                aria-label="Filter kategori katalog CCL"
                class="w-full cursor-pointer rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
              >
                ${cclCategoryFilterOpts}
              </select>
              <input
                id="ccl-filter-search"
                type="search"
                value="${escapeHtml(cclSearchDraft)}"
                placeholder="Cari judul, URL, atau catatan di katalog..."
                class="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <!-- Daftar Tautan Katalog -->
            <ul id="ccl-admin-items-list" class="max-h-72 space-y-2 overflow-y-auto pr-0.5">
              ${cclItemsListHtml}
            </ul>
          </section>

          <!-- 2. Kelola Domain Iframe CCL (allowedEmbedOrigins) -->
          <section class="space-y-3 rounded-2xl border border-emerald-400/25 bg-slate-900/50 p-3.5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-200">
                  🌐 Domain Iframe CCL Terizinkan (<code class="text-sky-300">allowedEmbedOrigins</code>)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Hanya tautan HTTPS yang berasal dari origin di daftar ini yang menampilkan tombol <strong>▶ Buka di Sini</strong> (Iframe CCL + Layar Penuh).
                </p>
              </div>
              <span class="rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200">
                ${draftCclOrigins.length} / ${MAX_CCL_ALLOWED_ORIGINS} domain
              </span>
            </div>

            <ul class="space-y-1.5">
              ${cclOriginsListHtml}
            </ul>

            <form id="form-ccl-add-origin" class="flex flex-col gap-2 sm:flex-row" novalidate>
              <input
                id="ccl-new-origin"
                type="url"
                maxlength="200"
                value="${escapeHtml(cclNewOriginDraft)}"
                placeholder="https://domain-baru.vercel.app"
                ${isSavingCclCatalog || draftCclOrigins.length >= MAX_CCL_ALLOWED_ORIGINS ? 'disabled' : ''}
                class="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 font-mono text-xs text-emerald-200 placeholder-slate-500 focus:border-emerald-400 focus:outline-none disabled:opacity-55"
              />
              <button
                type="submit"
                ${isSavingCclCatalog || draftCclOrigins.length >= MAX_CCL_ALLOWED_ORIGINS ? 'disabled' : ''}
                class="shrink-0 cursor-pointer rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-100 transition hover:bg-emerald-500/30 active:scale-95 disabled:opacity-55"
              >
                + Tambah Domain
              </button>
            </form>

            <div class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <span class="text-[10px] text-slate-400">
                Admin bebas menyimpan katalog &amp; domain walau Circuit Breaker aktif (1× Write).
              </span>
              <button
                type="button"
                data-ccl-save-catalog
                ${isSavingCclCatalog ? 'disabled' : ''}
                class="cursor-pointer rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
              >
                ${isSavingCclCatalog ? 'Menyimpan...' : '💾 Simpan Perubahan Katalog'}
              </button>
            </div>
          </section>
    `;

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-4 border-b border-white/10 bg-slate-950/45 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                🛡️ Khusus Admin
              </span>
              <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                emergencyOn
                  ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              }">
                ${emergencyOn ? '🔴 Read-Only Darurat' : '🟢 Operasional Normal'}
              </span>
            </div>
            <h2 id="modal-admin-title" class="text-lg font-bold tracking-tight text-white">
              ⚙ Panel Parameter Admin
            </h2>
            <p class="modal-landscape-desc text-xs text-slate-300/90">
              Pemantauan preset Tier, kelola Tier &amp; limit user live, katalog &amp; iframe CCL, pembuatan rumah cepat, serta kontrol Circuit Breaker.
            </p>
          </div>
          <button
            type="button"
            data-close-admin
            aria-label="Tutup Panel Parameter Admin"
            class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/60 px-2.5 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <!-- Navigasi Tab Panel Admin -->
        <div role="tablist" aria-label="Bagian Panel Admin" class="modal-landscape-tabs flex shrink-0 flex-wrap gap-1.5 border-b border-white/10 bg-slate-950/35 px-5 py-2.5">
          <button
            id="tab-admin-overview"
            type="button"
            role="tab"
            aria-selected="${activeTab === 'overview'}"
            aria-controls="panel-admin-content"
            data-admin-tab="overview"
            class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'overview'
                ? 'border border-amber-400/50 bg-amber-500/20 text-amber-100'
                : 'border border-transparent bg-slate-900/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }"
          >
            ⚙ Ringkasan &amp; Kuota
          </button>
          <button
            id="tab-admin-users"
            type="button"
            role="tab"
            aria-selected="${activeTab === 'users'}"
            aria-controls="panel-admin-content"
            data-admin-tab="users"
            class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'users'
                ? 'border border-amber-400/50 bg-amber-500/20 text-amber-100'
                : 'border border-transparent bg-slate-900/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }"
          >
            👥 Kelola User
          </button>
          <button
            id="tab-admin-ccl"
            type="button"
            role="tab"
            aria-selected="${activeTab === 'ccl'}"
            aria-controls="panel-admin-content"
            data-admin-tab="ccl"
            class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              activeTab === 'ccl'
                ? 'border border-sky-400/55 bg-sky-500/20 text-sky-100'
                : 'border border-transparent bg-slate-900/50 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }"
          >
            🎮 Katalog &amp; Embed CCL
          </button>
        </div>

        <div id="panel-admin-content" role="tabpanel" class="modal-landscape-body modal-scroll-body min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          ${
            activeTab === 'overview'
              ? overviewTabContent
              : activeTab === 'users'
                ? usersTabContent
                : cclTabContent
          }

          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
        </div>

        <footer class="modal-landscape-footer flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-slate-950/55 px-5 py-3.5">
          <span class="text-[11px] text-slate-400">
            Diverifikasi melalui <code class="text-amber-300">VITE_ADMIN_EMAILS</code>
          </span>
          <button
            type="button"
            data-close-admin
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-admin]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-admin-tab');
        if (!nextTab || nextTab === activeTab) return;
        activeTab = nextTab;
        feedbackMsg = '';
        render();
        if (activeTab === 'users' && !hasLoadedUsers && !isLoadingUsers) {
          loadUsersList({ search: userSearchDraft, forceRefresh: false });
        }
      });
    });

    if (activeTab === 'overview') {
      const featuredSelect = dialog.querySelector('#admin-featured-select');
      const featuredSlugInput = dialog.querySelector('#admin-featured-slug');
      const featuredHelpInput = dialog.querySelector('#admin-featured-help-url');

      featuredSelect?.addEventListener('change', () => {
        draftDemoSlug = featuredSelect.value;
        if (featuredSlugInput) {
          featuredSlugInput.value = draftDemoSlug;
        }
      });

      featuredSlugInput?.addEventListener('input', () => {
        draftDemoSlug = featuredSlugInput.value;
      });

      featuredHelpInput?.addEventListener('input', () => {
        draftHelpUrl = featuredHelpInput.value;
      });

      dialog.querySelector('#form-admin-featured-config')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingFeatured || isResettingWinner) return;

        isSavingFeatured = true;
        feedbackMsg = '';
        render();

        try {
          const updated = await updateFeaturedConfig(user, {
            demoHouseSlug: draftDemoSlug,
            helpUrl: draftHelpUrl,
          });
          currentFeatured = updated;
          draftDemoSlug = updated.demoHouseSlug || '';
          draftHelpUrl = updated.helpUrl || '';
          feedbackMsg = updated.demoHouseSlug
            ? `Pengaturan Demo tersimpan! Beranda default (/) kini menampilkan /?rumah=${updated.demoHouseSlug}.`
            : 'Pengaturan Demo tersimpan! Beranda default (/) menggunakan Rumah Demo Bawaan (Fallback Statis).';
          feedbackTone = 'success';
          onFeaturedConfigUpdated(updated);
          onToast(feedbackMsg, 'success');
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan pengaturan Rumah Demo ke system_config/featured.';
          feedbackTone = 'error';
        } finally {
          isSavingFeatured = false;
          render();
        }
      });

      dialog.querySelector('#btn-reset-featured-winner')?.addEventListener('click', async () => {
        if (isSavingFeatured || isResettingWinner) return;
        const winnerName =
          currentFeatured?.winner?.houseName ||
          currentFeatured?.winner?.houseSlug ||
          'Juara Siklus Aktif';
        const confirmed = await confirmDeleteAction({
          title: 'Reset Spotlight Pemenang Siklus?',
          itemLabel: winnerName,
          message: `Yakin ingin mereset Spotlight Juara Siklus ("${winnerName}") menjadi kosong di Firestore?`,
          confirmText: 'Ya, Reset',
          cancelText: 'Batal',
          tone: 'warning',
        });
        if (!confirmed || !dialog.open) return;

        isResettingWinner = true;
        feedbackMsg = '';
        render();

        try {
          const updated = await resetFeaturedWinner(user);
          currentFeatured = updated;
          feedbackMsg = '🔄 Spotlight Pemenang Siklus (winner) berhasil direset menjadi kosong (null).';
          feedbackTone = 'success';
          onFeaturedConfigUpdated(updated);
          onToast(feedbackMsg, 'success');
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal mereset spotlight pemenang di system_config/featured.';
          feedbackTone = 'error';
        } finally {
          isResettingWinner = false;
          render();
        }
      });

      dialog.querySelector('#btn-admin-reset-local-hunt')?.addEventListener('click', async () => {
        if (typeof currentTreasureDebug?.onResetProgress !== 'function') return;
        const confirmed = await confirmDeleteAction({
          title: 'Reset Progres Perburuan Lokal?',
          itemLabel: 'Progres Perburuan Tahap Lokal (0/3)',
          message: 'Yakin ingin mengembalikan progres perburuan lokal Anda di browser ini ke Tahap 0/3?',
          confirmText: 'Ya, Reset',
          cancelText: 'Batal',
          tone: 'warning',
        });
        if (!confirmed || !dialog.open) return;

        const next = currentTreasureDebug.onResetProgress();
        if (next) {
          currentTreasureDebug = { ...currentTreasureDebug, ...next };
        }
        feedbackMsg = '🧭 Progres perburuan lokal Anda berhasil direset ke Tahap 0/3.';
        feedbackTone = 'success';
        onToast(feedbackMsg, 'info');
        render();
      });

      dialog.querySelector('#select-admin-north-landmark')?.addEventListener('change', (e) => {
        if (typeof currentEnvDebug?.onChangeNorthLandmark !== 'function') return;
        const val = e.target.value;
        currentEnvDebug.onChangeNorthLandmark(val);
        const opt = NORTH_LANDMARK_ADMIN_OPTIONS.find((o) => o.value === val);
        feedbackMsg = `🏔️ Megastruktur Utara diubah ke: ${opt?.label || val}. Arahkan pandangan ke Utara (-Z) di lokasi luar.`;
        feedbackTone = 'success';
        onToast(feedbackMsg, 'success');
        render();
      });

      dialog.querySelectorAll('[data-admin-weather-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof currentEnvDebug?.onChangeWeatherMode !== 'function') return;
          const mode = btn.getAttribute('data-admin-weather-mode') || 'auto';
          currentEnvDebug.onChangeWeatherMode(mode);
          const opt = WEATHER_MODE_OPTIONS.find((w) => w.id === mode);
          feedbackMsg = `🌦️ Mode cuaca diubah ke: ${opt ? `${opt.emoji} ${opt.label}` : mode}.`;
          feedbackTone = 'success';
          onToast(feedbackMsg, 'info');
          render();
        });
      });

      dialog.querySelector('#btn-admin-exp-jump-shard')?.addEventListener('click', () => {
        if (typeof currentExplorationDebug?.onJumpToShardDimension !== 'function') return;
        dialog.close();
        currentExplorationDebug.onJumpToShardDimension();
      });

      dialog.querySelector('#btn-admin-exp-enter-rest')?.addEventListener('click', () => {
        if (typeof currentExplorationDebug?.onEnterRestDimension !== 'function') return;
        dialog.close();
        currentExplorationDebug.onEnterRestDimension();
      });

      dialog.querySelector('#btn-admin-exp-enter-labyrinth')?.addEventListener('click', () => {
        if (typeof currentExplorationDebug?.onEnterBasementLabyrinth !== 'function') return;
        dialog.close();
        currentExplorationDebug.onEnterBasementLabyrinth();
      });

      dialog.querySelector('#btn-admin-exp-reset-reroll')?.addEventListener('click', () => {
        if (typeof currentExplorationDebug?.onResetCooldownAndReroll !== 'function') return;
        currentExplorationDebug.onResetCooldownAndReroll();
        feedbackMsg =
          '🔄 Cooldown & streak Labirin direset ke 0, dan Benda Mikro Tersamar diacak ulang di 5 Dimensi Maluku.';
        feedbackTone = 'success';
        render();
      });

      const gameDetailsEl = dialog.querySelector('#details-admin-game-test');
      gameDetailsEl?.addEventListener('toggle', () => {
        isGameTestExpanded = Boolean(gameDetailsEl.open);
      });

      dialog.querySelectorAll('[data-admin-game-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof currentGameDebug?.onApplyPreset !== 'function') return;
          const preset = btn.getAttribute('data-admin-game-preset') || 'reset';
          isGameTestExpanded = true;
          currentGameDebug.onApplyPreset(preset);
          const labels = {
            reset: '↺ Siklus direset ke Mode Normal (0/13) — 3 Benda Harta Karun disembunyikan 100%.',
            'first-stage1': '🔮 Tahap 1 diatur ke 1/13 — Mode Game Otomatis langsung aktif!',
            'almost-stage1': '🔥 Tahap 1 diatur ke 12/13 — ambil 1 anomali lagi untuk menguji transisi otomatis ke Tahap 2 (3 Benda Harta Karun)!',
            treasure_hunt: '🗺️ Uji Tahap 2 aktif (0/3): 3 Benda Harta Karun kini muncul di dunia!',
            treasure_hunt_s1: '✨ Uji Tahap 2 aktif (1/3): Benda 2/3 siap dikumpulkan!',
            treasure_hunt_s2: '💎 Uji Tahap 2 aktif (2/3): klik Peti Harta Karun (3/3) untuk otomatis masuk Void Hunter!',
            void_gate_unlocked: '🎭 Langsung Siap Tahap 3: Gerbang Benteng Void Hunter terbuka!',
          };
          feedbackMsg = labels[preset] || `🧪 Preset game "${preset}" diterapkan.`;
          feedbackTone = 'success';
          onToast(feedbackMsg, 'success');
          render();
        });
      });

      dialog.querySelector('#btn-admin-game-exit-normal')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onExitAndResetToNormal !== 'function') return;
        isGameTestExpanded = true;
        currentGameDebug.onExitAndResetToNormal();
        feedbackMsg =
          '🚪 Keluar & Reset ke Mode Normal selesai — 3 Benda Harta Karun 100% tersembunyi, Benda Anomali tetap tampil.';
        feedbackTone = 'success';
        render();
      });

      dialog.querySelectorAll('[data-admin-jump-treasure]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (typeof currentGameDebug?.onJumpToTreasure !== 'function') return;
          const idx = Number.parseInt(btn.getAttribute('data-admin-jump-treasure') || '0', 10) || 0;
          dialog.close();
          currentGameDebug.onJumpToTreasure(idx);
        });
      });

      dialog.querySelector('#btn-admin-game-jump-outdoor')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onJumpByKind !== 'function') return;
        dialog.close();
        currentGameDebug.onJumpByKind('outdoor');
      });

      dialog.querySelector('#btn-admin-game-jump-interior')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onJumpByKind !== 'function') return;
        dialog.close();
        currentGameDebug.onJumpByKind('interior');
      });

      dialog.querySelector('#btn-admin-game-jump-gua')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onJumpToGuaBasementAnomaly !== 'function') return;
        dialog.close();
        currentGameDebug.onJumpToGuaBasementAnomaly();
      });

      dialog.querySelector('#btn-admin-game-open-papua')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onOpenPapuaIsland !== 'function') return;
        dialog.close();
        currentGameDebug.onOpenPapuaIsland();
      });

      dialog.querySelector('#btn-admin-game-open-monument')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterPapuaMonument !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterPapuaMonument();
      });

      dialog.querySelector('#btn-admin-void-fortress')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidFortress !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidFortress();
      });

      dialog.querySelector('#btn-admin-void-hell')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-caldera');
      });

      dialog.querySelector('#btn-admin-void-hell-caldera')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-caldera');
      });

      dialog.querySelector('#btn-admin-void-hell-tsunami')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-tsunami');
      });

      dialog.querySelector('#btn-admin-void-hell-eye')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-eye');
      });

      dialog.querySelector('#btn-admin-void-hell-shrinking')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-shrinking');
      });

      dialog.querySelector('#btn-admin-void-hell-freefall')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-freefall');
      });

      dialog.querySelector('#btn-admin-void-hell-titan')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHell !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHell('hell-titan');
      });

      dialog.querySelector('#btn-admin-void-hell-depth-plus')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onIncrementVoidHellDepth !== 'function') return;
        dialog.close();
        currentGameDebug.onIncrementVoidHellDepth();
      });

      dialog.querySelector('#btn-admin-void-hell-exit-normal')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onExitVoidHellToNormal !== 'function') return;
        dialog.close();
        currentGameDebug.onExitVoidHellToNormal();
      });

      dialog.querySelector('#btn-admin-void-heaven')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('plaza');
      });

      dialog.querySelector('#btn-admin-void-heaven-light')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('heaven-light');
      });

      dialog.querySelector('#btn-admin-void-heaven-sage')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('heaven-sage');
      });

      dialog.querySelector('#btn-admin-void-heaven-wind')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('heaven-wind');
      });

      dialog.querySelector('#btn-admin-void-heaven-exit-normal')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onExitVoidHeavenToNormal !== 'function') return;
        dialog.close();
        currentGameDebug.onExitVoidHeavenToNormal();
      });

      dialog.querySelector('#btn-admin-void-heaven-clouds')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('clouds');
      });

      dialog.querySelector('#btn-admin-void-heaven-mirror')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('mirror');
      });

      dialog.querySelector('#btn-admin-void-heaven-colonnade')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onEnterVoidHeaven !== 'function') return;
        dialog.close();
        currentGameDebug.onEnterVoidHeaven('colonnade');
      });

      dialog.querySelector('#btn-admin-void-escape-3')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onStartVoidEscapeWorldAtLives !== 'function') return;
        dialog.close();
        currentGameDebug.onStartVoidEscapeWorldAtLives(3);
      });

      dialog.querySelector('#btn-admin-void-escape-2')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onStartVoidEscapeWorldAtLives !== 'function') return;
        dialog.close();
        currentGameDebug.onStartVoidEscapeWorldAtLives(2);
      });

      dialog.querySelector('#btn-admin-void-escape-1')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onStartVoidEscapeWorldAtLives !== 'function') return;
        dialog.close();
        currentGameDebug.onStartVoidEscapeWorldAtLives(1);
      });

      dialog.querySelector('#btn-admin-void-escape')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onStartVoidEscapeWorld !== 'function') return;
        dialog.close();
        currentGameDebug.onStartVoidEscapeWorld();
      });

      dialog.querySelector('#btn-admin-void-test-yantra-interior')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onTestInteriorYantra !== 'function') return;
        dialog.close();
        currentGameDebug.onTestInteriorYantra();
      });

      dialog.querySelector('#btn-admin-void-jump-yantra')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onJumpToActiveYantra !== 'function') return;
        dialog.close();
        currentGameDebug.onJumpToActiveYantra();
      });

      dialog.querySelector('#btn-admin-void-victory')?.addEventListener('click', () => {
        if (typeof currentGameDebug?.onSimulateStage3Victory !== 'function') return;
        dialog.close();
        currentGameDebug.onSimulateStage3Victory();
      });

      const readBudgetEl = dialog.querySelector('#limits-read-budget');
      const writeBudgetEl = dialog.querySelector('#limits-write-budget');
      const tripPercentEl = dialog.querySelector('#limits-trip-percent');
      const obsReadsEl = dialog.querySelector('#limits-obs-reads');
      const obsWritesEl = dialog.querySelector('#limits-obs-writes');

      readBudgetEl?.addEventListener('input', () => {
        draftReadBudget = readBudgetEl.value;
      });
      writeBudgetEl?.addEventListener('input', () => {
        draftWriteBudget = writeBudgetEl.value;
      });
      tripPercentEl?.addEventListener('input', () => {
        draftTripPercent = tripPercentEl.value;
      });
      obsReadsEl?.addEventListener('input', () => {
        draftObsReads = obsReadsEl.value;
      });
      obsWritesEl?.addEventListener('input', () => {
        draftObsWrites = obsWritesEl.value;
      });

      dialog.querySelector('#btn-reset-observed-today')?.addEventListener('click', async () => {
        const confirmed = await confirmDeleteAction({
          title: 'Reset Angka Pemakaian Hari Ini?',
          itemLabel: 'Counter Reads & Writes Hari Ini → 0',
          message: 'Yakin ingin mereset angka pemakaian Read/Write hari ini di formulir Circuit Breaker ke 0?',
          confirmText: 'Ya, Reset ke 0',
          cancelText: 'Batal',
          tone: 'warning',
        });
        if (!confirmed || !dialog.open) return;

        draftObsReads = '0';
        draftObsWrites = '0';
        if (obsReadsEl) obsReadsEl.value = '0';
        if (obsWritesEl) obsWritesEl.value = '0';
        feedbackMsg =
          'Angka pemakaian hari ini di form telah direset ke 0. Klik "Simpan Parameter Circuit Breaker" untuk menerapkan ke Firestore.';
        feedbackTone = 'info';
        render();
      });

      dialog.querySelector('#btn-toggle-manual-emergency')?.addEventListener('click', () => {
        draftManualEmergency = !draftManualEmergency;
        render();
      });

      dialog.querySelector('#form-admin-system-limits')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSavingLimits) return;

        isSavingLimits = true;
        feedbackMsg = '';
        render();

        try {
          const updated = await updateSystemLimitsConfig(user, {
            dailyReadBudget: draftReadBudget,
            dailyWriteBudget: draftWriteBudget,
            tripThresholdPercent: draftTripPercent,
            observedReadsToday: draftObsReads,
            observedWritesToday: draftObsWrites,
            observedDayId: getCurrentUtcDayId(),
            manualEmergencyReadOnly: draftManualEmergency,
          });
          draftReadBudget = String(updated.dailyReadBudget);
          draftWriteBudget = String(updated.dailyWriteBudget);
          draftTripPercent = String(updated.tripThresholdPercent);
          draftObsReads = String(updated.observedReadsToday);
          draftObsWrites = String(updated.observedWritesToday);
          draftManualEmergency = Boolean(updated.manualEmergencyReadOnly);

          const nextStatus = getCircuitBreakerStatus(user);
          feedbackMsg = nextStatus.globalTripped
            ? '🔴 Parameter Circuit Breaker tersimpan — status saat ini AKTIF (aksi tulis non-admin ditahan).'
            : '🟢 Parameter Circuit Breaker tersimpan — status saat ini NORMAL.';
          feedbackTone = nextStatus.globalTripped ? 'error' : 'success';
          onLimitsConfigUpdated(updated);
          onToast(feedbackMsg, nextStatus.globalTripped ? 'info' : 'success');
        } catch (err) {
          feedbackMsg =
            err?.message || 'Gagal menyimpan parameter Circuit Breaker ke system_config/limits.';
          feedbackTone = 'error';
        } finally {
          isSavingLimits = false;
          render();
        }
      });

      dialog.querySelectorAll('[data-admin-board-group]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextGroup = btn.getAttribute('data-admin-board-group') || 'all';
          if (nextGroup === activePublicBoardGroup) return;
          activePublicBoardGroup = nextGroup;
          render();
        });
      });

      dialog.querySelectorAll('[data-admin-open-facility]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const boardKey = btn.getAttribute('data-admin-open-facility');
          if (!boardKey || typeof onOpenPublicFacilityBoard !== 'function') return;
          dialog.close();
          onOpenPublicFacilityBoard(boardKey);
        });
      });

      const nameInput = dialog.querySelector('#admin-house-name');
      const slugInput = dialog.querySelector('#admin-house-slug');
      const slugPreview = dialog.querySelector('#admin-slug-preview');
      const themeSelect = dialog.querySelector('#admin-house-theme');
      const themeDesc = dialog.querySelector('#admin-theme-desc');

      nameInput?.addEventListener('input', () => {
        draftName = nameInput.value;
      });

      slugInput?.addEventListener('input', () => {
        draftSlug = slugInput.value;
        if (slugPreview) {
          slugPreview.textContent = `/?rumah=${sanitizeSlug(draftSlug) || '...'}`;
        }
      });

      themeSelect?.addEventListener('change', () => {
        draftThemeId = normalizeThemeId(themeSelect.value);
        if (themeDesc) {
          themeDesc.textContent = getThemeConfig(draftThemeId).description;
        }
      });

      dialog.querySelector('#form-admin-quick-house')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isCreating) return;

        isCreating = true;
        feedbackMsg = '';
        render();

        try {
          const created = await createUserHouse(user, {
            name: draftName,
            slug: draftSlug,
            themeId: draftThemeId,
          });
          ownedHouses = [created, ...ownedHouses];
          dialog.close();
          onHouseCreated(created);
          const envCfg = getThemeConfig(created.themeId);
          onToast(`Rumah Admin "${created.name}" (${envCfg.shortLabel}) berhasil dibuat!`, 'success');
        } catch (err) {
          isCreating = false;
          feedbackMsg = err?.message || 'Gagal membuat rumah baru di Firestore.';
          feedbackTone = 'error';
          render();
        }
      });
    } else if (activeTab === 'users') {
      const searchInput = dialog.querySelector('#input-admin-user-search');
      searchInput?.addEventListener('input', () => {
        userSearchDraft = searchInput.value;
      });

      dialog.querySelector('#form-admin-user-search')?.addEventListener('submit', (e) => {
        e.preventDefault();
        feedbackMsg = '';
        loadUsersList({ search: userSearchDraft, forceRefresh: false });
      });

      dialog.querySelector('#btn-admin-refresh-users')?.addEventListener('click', () => {
        feedbackMsg = '';
        loadUsersList({ search: userSearchDraft, forceRefresh: true });
      });

      dialog.querySelectorAll('[data-user-tier-uid]').forEach((selectEl) => {
        selectEl.addEventListener('change', () => {
          const uid = selectEl.getAttribute('data-user-tier-uid');
          if (!uid) return;
          const prev = userDraftEdits.get(uid) || { tier: 'default', customMaxHouses: '' };
          const nextTier = selectEl.value;
          userDraftEdits.set(uid, { ...prev, tier: nextTier });
          const limitInput = dialog.querySelector(`[data-user-limit-uid="${CSS.escape(uid)}"]`);
          const nextCfg = USER_TIERS[nextTier] || USER_TIERS.default;
          if (limitInput) {
            limitInput.setAttribute('placeholder', `Default (${nextCfg.maxHouses})`);
          }
        });
      });

      dialog.querySelectorAll('[data-user-limit-uid]').forEach((inputEl) => {
        inputEl.addEventListener('input', () => {
          const uid = inputEl.getAttribute('data-user-limit-uid');
          if (!uid) return;
          const prev = userDraftEdits.get(uid) || { tier: 'default', customMaxHouses: '' };
          userDraftEdits.set(uid, { ...prev, customMaxHouses: inputEl.value });
        });
      });

      dialog.querySelectorAll('[data-save-user-uid]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const uid = btn.getAttribute('data-save-user-uid');
          if (!uid || savingUserUids.has(uid)) return;
          const targetUser = adminUsers.find((u) => u.uid === uid);
          if (!targetUser) return;

          const draft = getUserDraft(targetUser);
          savingUserUids.add(uid);
          feedbackMsg = '';
          render();

          try {
            const result = await updateAdminUserProfileTier(uid, {
              tier: draft.tier,
              customMaxHouses: draft.customMaxHouses,
            });
            adminUsers = adminUsers.map((u) =>
              u.uid === uid
                ? { ...u, tier: result.tier, customMaxHouses: result.customMaxHouses }
                : u
            );
            userDraftEdits.set(uid, {
              tier: result.tier,
              customMaxHouses:
                result.customMaxHouses !== null ? String(result.customMaxHouses) : '',
            });
            savingUserUids.delete(uid);

            const tierLabel = USER_TIERS[result.tier]?.label || result.tier;
            const limitLabel =
              result.customMaxHouses !== null
                ? `Custom Limit ${result.customMaxHouses} rumah`
                : 'Limit default tier';
            feedbackMsg = `Profil "${targetUser.email || targetUser.displayName}" diperbarui ke Tier ${tierLabel} (${limitLabel}).`;
            feedbackTone = 'success';
            onToast(feedbackMsg, 'success');
            onUserTierUpdated(result);
            render();
          } catch (err) {
            savingUserUids.delete(uid);
            feedbackMsg =
              err?.code === 'permission-denied'
                ? 'Akses simpan ditolak oleh Firestore Rules. Pastikan email Admin Anda terdaftar di firestore.rules.'
                : err?.message || 'Gagal menyimpan perubahan tier user.';
            feedbackTone = 'error';
            render();
          }
        });
      });
    } else if (activeTab === 'ccl') {
      const newTitleEl = dialog.querySelector('#ccl-new-title');
      const newUrlEl = dialog.querySelector('#ccl-new-url');
      const newCatEl = dialog.querySelector('#ccl-new-category');
      const newNoteEl = dialog.querySelector('#ccl-new-note');
      const filterCatEl = dialog.querySelector('#ccl-filter-category');
      const filterSearchEl = dialog.querySelector('#ccl-filter-search');
      const itemsListEl = dialog.querySelector('#ccl-admin-items-list');
      const filterCountEl = dialog.querySelector('#ccl-admin-filter-count');
      const newOriginEl = dialog.querySelector('#ccl-new-origin');

      newTitleEl?.addEventListener('input', () => {
        cclNewTitle = newTitleEl.value;
      });
      newUrlEl?.addEventListener('input', () => {
        cclNewUrl = newUrlEl.value;
      });
      newCatEl?.addEventListener('change', () => {
        cclNewCategory = newCatEl.value;
      });
      newNoteEl?.addEventListener('input', () => {
        cclNewNote = newNoteEl.value;
      });
      newOriginEl?.addEventListener('input', () => {
        cclNewOriginDraft = newOriginEl.value;
      });

      const bindCclListRowEvents = () => {
        if (!itemsListEl) return;

        itemsListEl.querySelectorAll('[data-ccl-edit-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-ccl-edit-id');
            const targetItem = draftCclItems.find((item) => item.id === targetId);
            if (!targetItem) return;
            editingCclItemId = targetItem.id;
            editingCclDraft = {
              title: targetItem.title,
              url: targetItem.url,
              category: targetItem.category,
              note: targetItem.note || '',
            };
            feedbackMsg = '';
            render();
          });
        });

        itemsListEl.querySelectorAll('[data-ccl-edit-field]').forEach((fieldEl) => {
          const eventName = fieldEl.tagName === 'SELECT' ? 'change' : 'input';
          fieldEl.addEventListener(eventName, () => {
            if (!editingCclDraft) return;
            const key = fieldEl.getAttribute('data-ccl-edit-field');
            if (key) {
              editingCclDraft[key] = fieldEl.value;
            }
          });
        });

        itemsListEl.querySelector('[data-ccl-cancel-edit]')?.addEventListener('click', () => {
          editingCclItemId = '';
          editingCclDraft = null;
          render();
        });

        itemsListEl.querySelector('[data-ccl-apply-edit]')?.addEventListener('click', () => {
          if (!editingCclItemId || !editingCclDraft) return;
          const cleanTitle = String(editingCclDraft.title || '').replace(/\s+/g, ' ').trim();
          if (!cleanTitle) {
            feedbackMsg = 'Judul tautan CCL tidak boleh kosong.';
            feedbackTone = 'error';
            render();
            return;
          }
          if (cleanTitle.length > MAX_CCL_ITEM_TITLE_LENGTH) {
            feedbackMsg = `Judul maksimal ${MAX_CCL_ITEM_TITLE_LENGTH} karakter.`;
            feedbackTone = 'error';
            render();
            return;
          }
          const urlCheck = validateHttpsUrl(editingCclDraft.url, { allowEmpty: false });
          if (!urlCheck.ok) {
            feedbackMsg = `URL tidak valid: ${urlCheck.error}`;
            feedbackTone = 'error';
            render();
            return;
          }
          const cleanNote = String(editingCclDraft.note || '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, MAX_CCL_ITEM_NOTE_LENGTH);
          const nextCategory = CCL_CATALOG_CATEGORIES.includes(editingCclDraft.category)
            ? editingCclDraft.category
            : 'Konsep Baru';

          draftCclItems = draftCclItems.map((item) =>
            item.id === editingCclItemId
              ? {
                  ...item,
                  title: cleanTitle,
                  url: urlCheck.value,
                  category: nextCategory,
                  note: cleanNote,
                }
              : item
          );
          editingCclItemId = '';
          editingCclDraft = null;
          cclCatalogDirty = true;
          feedbackMsg =
            'Perubahan item diterapkan ke draft. Klik "💾 Simpan Perubahan Katalog" untuk menyimpan ke Firestore.';
          feedbackTone = 'info';
          render();
        });

        itemsListEl.querySelectorAll('[data-ccl-delete-id]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const targetId = btn.getAttribute('data-ccl-delete-id');
            if (!targetId) return;
            const targetItem = draftCclItems.find((item) => item.id === targetId);
            const itemTitle = targetItem?.title || targetItem?.url || 'Item Katalog CCL';
            const confirmed = await confirmDeleteAction({
              title: 'Hapus Item Katalog CCL?',
              itemLabel: targetItem?.category ? `[${targetItem.category}] ${itemTitle}` : itemTitle,
              message: `Yakin ingin menghapus tautan CCL "${itemTitle}" dari draft katalog?`,
              confirmText: 'Ya, Hapus',
              cancelText: 'Batal',
            });
            if (!confirmed || !dialog.open) return;

            draftCclItems = draftCclItems.filter((item) => item.id !== targetId);
            if (editingCclItemId === targetId) {
              editingCclItemId = '';
              editingCclDraft = null;
            }
            cclCatalogDirty = true;
            feedbackMsg =
              'Tautan dihapus dari draft. Klik "💾 Simpan Perubahan Katalog" untuk menyimpan ke Firestore.';
            feedbackTone = 'info';
            render();
          });
        });
      };

      bindCclListRowEvents();

      const refreshFilteredListOnly = () => {
        if (!itemsListEl) return;
        const { filteredCount, listHtml } = buildFilteredCclItemsMarkup();
        itemsListEl.innerHTML = listHtml;
        if (filterCountEl) {
          filterCountEl.innerHTML = `Menampilkan <strong class="text-white">${filteredCount}</strong> dari ${draftCclItems.length} tautan`;
        }
        bindCclListRowEvents();
      };

      filterCatEl?.addEventListener('change', () => {
        cclFilterCategory = filterCatEl.value;
        refreshFilteredListOnly();
      });

      filterSearchEl?.addEventListener('input', () => {
        cclSearchDraft = filterSearchEl.value;
        refreshFilteredListOnly();
      });

      dialog.querySelector('#btn-ccl-load-starter')?.addEventListener('click', () => {
        if (draftCclItems.length > 0) return;
        draftCclItems = getDefaultCclStarterItems();
        cclCatalogDirty = true;
        feedbackMsg =
          '📥 Paket Awal CCL (8 item contoh) dimuat ke draft. Anda bebas mengedit/menghapusnya lalu klik "💾 Simpan Perubahan Katalog".';
        feedbackTone = 'info';
        render();
      });

      dialog.querySelector('#form-ccl-add-item')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (draftCclItems.length >= MAX_CCL_CATALOG_ITEMS) {
          feedbackMsg = `Katalog sudah penuh (maksimal ${MAX_CCL_CATALOG_ITEMS} item).`;
          feedbackTone = 'error';
          render();
          return;
        }
        const cleanTitle = String(cclNewTitle || '').replace(/\s+/g, ' ').trim();
        if (!cleanTitle) {
          feedbackMsg = 'Judul tautan CCL wajib diisi.';
          feedbackTone = 'error';
          render();
          return;
        }
        if (cleanTitle.length > MAX_CCL_ITEM_TITLE_LENGTH) {
          feedbackMsg = `Judul maksimal ${MAX_CCL_ITEM_TITLE_LENGTH} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }
        const urlCheck = validateHttpsUrl(cclNewUrl, { allowEmpty: false });
        if (!urlCheck.ok) {
          feedbackMsg = `URL CCL tidak valid: ${urlCheck.error}`;
          feedbackTone = 'error';
          render();
          return;
        }
        const cleanNote = String(cclNewNote || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, MAX_CCL_ITEM_NOTE_LENGTH);
        const category = CCL_CATALOG_CATEGORIES.includes(cclNewCategory)
          ? cclNewCategory
          : 'Konsep Baru';

        const newItem = {
          id: `ccl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          url: urlCheck.value,
          category,
          note: cleanNote,
        };
        draftCclItems = [newItem, ...draftCclItems];
        cclNewTitle = '';
        cclNewUrl = '';
        cclNewNote = '';
        cclCatalogDirty = true;
        feedbackMsg = `Tautan "${cleanTitle}" ditambahkan ke draft. Klik "💾 Simpan Perubahan Katalog" untuk menyimpan ke Firestore.`;
        feedbackTone = 'success';
        render();
      });

      dialog.querySelectorAll('[data-ccl-remove-origin]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const targetOrigin = btn.getAttribute('data-ccl-remove-origin');
          if (!targetOrigin) return;
          const confirmed = await confirmDeleteAction({
            title: 'Hapus Domain Embed CCL?',
            itemLabel: targetOrigin,
            message: `Yakin ingin menghapus domain "${targetOrigin}" dari daftar izin iframe CCL?`,
            confirmText: 'Ya, Hapus',
            cancelText: 'Batal',
          });
          if (!confirmed || !dialog.open) return;

          draftCclOrigins = draftCclOrigins.filter((origin) => origin !== targetOrigin);
          cclCatalogDirty = true;
          feedbackMsg = `Domain "${targetOrigin}" dihapus dari draft. Klik "💾 Simpan Perubahan Katalog" untuk menerapkan.`;
          feedbackTone = 'info';
          render();
        });
      });

      dialog.querySelector('#form-ccl-add-origin')?.addEventListener('submit', (e) => {
        e.preventDefault();
        if (draftCclOrigins.length >= MAX_CCL_ALLOWED_ORIGINS) {
          feedbackMsg = `Maksimal ${MAX_CCL_ALLOWED_ORIGINS} domain iframe yang diizinkan.`;
          feedbackTone = 'error';
          render();
          return;
        }
        const check = normalizeCclOrigin(cclNewOriginDraft);
        if (!check.ok) {
          feedbackMsg = `Domain tidak valid: ${check.error}`;
          feedbackTone = 'error';
          render();
          return;
        }
        if (draftCclOrigins.includes(check.value)) {
          feedbackMsg = `Domain "${check.value}" sudah ada di daftar.`;
          feedbackTone = 'info';
          render();
          return;
        }
        draftCclOrigins = [...draftCclOrigins, check.value];
        cclNewOriginDraft = '';
        cclCatalogDirty = true;
        feedbackMsg = `Domain "${check.value}" ditambahkan ke draft. Klik "💾 Simpan Perubahan Katalog" untuk menyimpan.`;
        feedbackTone = 'success';
        render();
      });

      dialog.querySelectorAll('[data-ccl-save-catalog]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (isSavingCclCatalog) return;
          isSavingCclCatalog = true;
          feedbackMsg = '';
          render();

          try {
            const saved = await updateCclCatalogConfig(user, {
              allowedEmbedOrigins: draftCclOrigins,
              items: draftCclItems,
            });
            draftCclOrigins = [...saved.allowedEmbedOrigins];
            draftCclItems = saved.items.map((item) => ({ ...item }));
            cclCatalogDirty = false;
            editingCclItemId = '';
            editingCclDraft = null;
            feedbackMsg = `💾 Katalog CCL tersimpan (${saved.items.length} item, ${saved.allowedEmbedOrigins.length} domain embed)!`;
            feedbackTone = 'success';
            onCclCatalogUpdated(saved);
            onToast(feedbackMsg, 'success');
          } catch (err) {
            feedbackMsg =
              err?.code === 'permission-denied'
                ? 'Akses simpan ditolak oleh Firestore Rules. Pastikan firestore.rules terbaru (system_config/ccl_catalog) sudah dipasang.'
                : err?.message || 'Gagal menyimpan Katalog CCL ke system_config/ccl_catalog.';
            feedbackTone = 'error';
          } finally {
            isSavingCclCatalog = false;
            render();
          }
        });
      });
    }
  }

  render();

  if (!dialog.open) {
    dialog.showModal();
  }

  // Pastikan konfigurasi `system_config/limits` tersinkronisasi (maks. 1x baca per sesi)
  loadSystemLimitsOnce()
    .then((loadedLimits) => {
      if (!isSavingLimits) {
        const utcNow = getCurrentUtcDayId();
        draftReadBudget = String(loadedLimits.dailyReadBudget);
        draftWriteBudget = String(loadedLimits.dailyWriteBudget);
        draftTripPercent = String(loadedLimits.tripThresholdPercent);
        draftObsReads = String(
          loadedLimits.observedDayId === utcNow ? loadedLimits.observedReadsToday : 0
        );
        draftObsWrites = String(
          loadedLimits.observedDayId === utcNow ? loadedLimits.observedWritesToday : 0
        );
        draftManualEmergency = Boolean(loadedLimits.manualEmergencyReadOnly);
        if (dialog.open) render();
      }
    })
    .catch(() => {
      // Abaikan diam-diam bila offline
    });

  // Pastikan konfigurasi `system_config/ccl_catalog` tersinkronisasi (maks. 1x baca per sesi)
  loadCclCatalogOnce()
    .then((loadedCatalog) => {
      if (!cclCatalogDirty && !isSavingCclCatalog) {
        draftCclOrigins = [...loadedCatalog.allowedEmbedOrigins];
        draftCclItems = loadedCatalog.items.map((item) => ({ ...item }));
        if (dialog.open) render();
      }
    })
    .catch(() => {
      // Abaikan diam-diam bila offline
    });

  // Pastikan konfigurasi `system_config/public_boards` tersinkronisasi (maks. 1x baca per sesi)
  loadPublicBoardsOnce()
    .then(() => {
      if (dialog.open && activeTab === 'overview') render();
    })
    .catch(() => {
      // Abaikan diam-diam bila offline
    });

  // Pastikan konfigurasi `system_config/featured` tersinkronisasi (maks. 1x baca per sesi)
  loadFeaturedConfigOnce()
    .then((loaded) => {
      const changed =
        loaded.demoHouseSlug !== currentFeatured.demoHouseSlug ||
        loaded.helpUrl !== currentFeatured.helpUrl ||
        JSON.stringify(loaded.winner) !== JSON.stringify(currentFeatured.winner);
      if (changed && !isSavingFeatured && !isResettingWinner) {
        currentFeatured = loaded;
        draftDemoSlug = loaded.demoHouseSlug || '';
        draftHelpUrl = loaded.helpUrl || '';
        if (dialog.open) render();
      }
    })
    .catch(() => {
      // Abaikan diam-diam bila offline; nilai cache lokal tetap ditampilkan
    });
}

export function closeModalAdmin() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalAdminOpen() {
  return Boolean(dialogEl?.open);
}
