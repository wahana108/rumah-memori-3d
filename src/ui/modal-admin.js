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
  createUserHouse,
  fetchAdminUserProfiles,
  generateSuggestedSlug,
  getCachedFeaturedConfig,
  getCachedUserPins,
  getSessionQuotaMetrics,
  isActiveFeaturedWinner,
  loadFeaturedConfigOnce,
  loadSystemLimitsOnce,
  resetFeaturedWinner,
  sanitizeSlug,
  updateAdminUserProfileTier,
  updateFeaturedConfig,
  updateSystemLimitsConfig,
} from '../config/rumah-store.js';
import {
  DEFAULT_THEME_ID,
  ENVIRONMENT_THEMES,
  getThemeConfig,
  normalizeThemeId,
} from '../engine/themes.js';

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
  onHouseCreated = () => {},
  onUserTierUpdated = () => {},
  onFeaturedConfigUpdated = () => {},
  onLimitsConfigUpdated = () => {},
  onToast = () => {},
}) {
  const email = getUserPrimaryEmail(user);
  if (!user || !isAdminEmail(email)) {
    onToast('Akses ditolak: Panel Parameter Admin hanya untuk akun Admin terdaftar.', 'error');
    return;
  }

  const dialog = ensureDialog();

  let activeTab = 'overview'; // 'overview' | 'users'
  let ownedHouses = Array.isArray(userHouses) ? [...userHouses] : [];
  let currentFeatured = featuredConfig || getCachedFeaturedConfig();
  let currentTreasureDebug = treasureDebug;
  let draftDemoSlug = currentFeatured.demoHouseSlug || '';
  let draftHelpUrl = currentFeatured.helpUrl || '';
  let isSavingFeatured = false;
  let isResettingWinner = false;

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
                  placeholder="https://... (kosongkan untuk ringkasan panduan bawaan)"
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

    dialog.innerHTML = `
      <div class="flex max-h-[90dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-white/10 bg-slate-950/45 px-5 py-4">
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
            <p class="text-xs text-slate-300/90">
              Pemantauan preset Tier, kelola Tier &amp; limit user live, pembuatan rumah cepat, serta kontrol Circuit Breaker.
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
        <div role="tablist" aria-label="Bagian Panel Admin" class="flex gap-1.5 border-b border-white/10 bg-slate-950/35 px-5 py-2.5">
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
        </div>

        <div id="panel-admin-content" role="tabpanel" class="space-y-4 overflow-y-auto px-5 py-4">
          ${activeTab === 'overview' ? overviewTabContent : usersTabContent}

          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
        </div>

        <footer class="flex items-center justify-between gap-3 border-t border-white/10 bg-slate-950/55 px-5 py-3.5">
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

      dialog.querySelector('#btn-admin-reset-local-hunt')?.addEventListener('click', () => {
        if (typeof currentTreasureDebug?.onResetProgress === 'function') {
          const next = currentTreasureDebug.onResetProgress();
          if (next) {
            currentTreasureDebug = { ...currentTreasureDebug, ...next };
          }
          feedbackMsg = '🧭 Progres perburuan lokal Anda berhasil direset ke Tahap 0/3.';
          feedbackTone = 'success';
          onToast(feedbackMsg, 'info');
          render();
        }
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

      dialog.querySelector('#btn-reset-observed-today')?.addEventListener('click', () => {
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
    } else {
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
