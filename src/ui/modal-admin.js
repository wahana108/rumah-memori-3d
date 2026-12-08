/**
 * Panel Parameter Admin (Khusus akun terdaftar pada `VITE_ADMIN_EMAILS`) — Fase v1.4.5.
 *
 * Fitur:
 * 1. Ringkasan Akun Admin (email aktif, status badge Admin, jumlah rumah & pin sesi).
 * 2. Tabel Preset Tier (default, supporter, patron, admin) langsung dari `src/config/limits.js`.
 * 3. Formulir Cepat Buat Rumah Khusus Admin (pilih tema apa saja sesuai kuota tier admin).
 * 4. Status Kuota Sesi & Sakelar Mode Darurat Read-Only (Global Circuit Breaker).
 */

import {
  LIMITS,
  USER_TIERS,
  getUserPrimaryEmail,
  isAdminEmail,
  isReadOnlyEmergencyMode,
  resolveUserTier,
  setReadOnlyEmergencyMode,
} from '../config/limits.js';
import {
  createUserHouse,
  generateSuggestedSlug,
  getCachedUserPins,
  getSessionQuotaMetrics,
  sanitizeSlug,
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
 * @param {(message: string, tone?: 'info' | 'success' | 'error') => void} [options.onToast]
 */
export function openModalAdmin({
  user,
  userHouses = [],
  onHouseCreated = () => {},
  onToast = () => {},
}) {
  const email = getUserPrimaryEmail(user);
  if (!user || !isAdminEmail(email)) {
    onToast('Akses ditolak: Panel Parameter Admin hanya untuk akun Admin terdaftar.', 'error');
    return;
  }

  const dialog = ensureDialog();
  const adminTier = resolveUserTier(user);

  let ownedHouses = Array.isArray(userHouses) ? [...userHouses] : [];
  let draftName = `Rumah Admin #${ownedHouses.length + 1}`.slice(0, LIMITS.maxHouseNameLength);
  let draftSlug = generateSuggestedSlug(`admin-${ownedHouses.length + 1}`);
  let draftThemeId = DEFAULT_THEME_ID;
  let feedbackMsg = '';
  let feedbackTone = 'info';
  let isCreating = false;

  function render() {
    const emergencyOn = isReadOnlyEmergencyMode();
    const metrics = getSessionQuotaMetrics();
    const pinsCount = getCachedUserPins(user.uid).length;
    const canCreateMore = ownedHouses.length < adminTier.maxHouses;
    const selectedThemeCfg = getThemeConfig(draftThemeId);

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

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/45 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
          : 'border-sky-500/40 bg-sky-500/15 text-sky-200';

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
              Pemantauan preset Tier, pembuatan rumah cepat, serta kontrol Circuit Breaker kuota.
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

        <div class="space-y-4 overflow-y-auto px-5 py-4">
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

          <!-- 2. Tabel Preset Tier (src/config/limits.js) -->
          <section class="space-y-2 rounded-2xl border border-white/10 bg-slate-900/45 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-sky-200">
                Preset Tier &amp; Kuota (limits.js)
              </h3>
              <span class="text-[10px] text-slate-400">Read-Only • Sinkronisasi DB di v1.5</span>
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
                        ${isCreating || emergencyOn ? 'disabled' : ''}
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

          <!-- 4. Status Kuota & Mode Darurat (Circuit Breaker) -->
          <section class="space-y-3 rounded-2xl border ${
            emergencyOn ? 'border-rose-400/45 bg-rose-950/25' : 'border-white/10 bg-slate-900/45'
          } p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-amber-200">
                  🛡️ Status Kuota &amp; Mode Darurat (Circuit Breaker)
                </h3>
                <p class="mt-0.5 text-[11px] text-slate-300/90">
                  Pantau aktivitas sesi &amp; aktifkan Mode Darurat Read-Only untuk menahan seluruh Write sementara.
                </p>
              </div>
              <button
                id="btn-toggle-circuit-breaker"
                type="button"
                role="switch"
                aria-checked="${emergencyOn}"
                class="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  emergencyOn
                    ? 'border-rose-400 bg-rose-500 text-white hover:bg-rose-400'
                    : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                }"
              >
                <span class="h-2.5 w-2.5 rounded-full ${emergencyOn ? 'bg-white' : 'bg-emerald-400'}"></span>
                <span>${emergencyOn ? 'Read-Only: AKTIF' : 'Mode Aman: NORMAL'}</span>
              </button>
            </div>

            <div class="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div class="rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2">
                <div class="text-slate-400">Read Sesi (est.)</div>
                <div class="mt-0.5 font-mono text-sm font-bold text-sky-200">${metrics.reads}</div>
              </div>
              <div class="rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2">
                <div class="text-slate-400">Write Sesi (est.)</div>
                <div class="mt-0.5 font-mono text-sm font-bold text-emerald-200">${metrics.writes}</div>
              </div>
              <div class="rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2">
                <div class="text-slate-400">Maks. Link / Slot</div>
                <div class="mt-0.5 font-mono text-sm font-bold text-white">${LIMITS.maxLinksPerSlot}</div>
              </div>
              <div class="rounded-xl border border-white/10 bg-slate-950/55 px-3 py-2">
                <div class="text-slate-400">Jelajah / Query</div>
                <div class="mt-0.5 font-mono text-sm font-bold text-white">${LIMITS.maxPublicExploreItems}</div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
              <span>• Kebijakan Zero-Upload: <strong class="text-emerald-300">Aktif</strong></span>
              <span>• Cooldown Komentar (v1.5): <strong class="text-slate-200">${LIMITS.commentCooldownSeconds}d</strong></span>
              <span>• Target Biaya Blaze Plan: <strong class="text-emerald-300">Rp 0</strong></span>
            </div>
          </section>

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

    dialog.querySelector('#btn-toggle-circuit-breaker')?.addEventListener('click', () => {
      const next = setReadOnlyEmergencyMode(!isReadOnlyEmergencyMode());
      feedbackMsg = next
        ? 'Mode Darurat Read-Only diaktifkan untuk sesi ini. Semua operasi tulis ditahan sementara.'
        : 'Mode Darurat Read-Only dimatikan. Operasi baca/tulis kembali normal.';
      feedbackTone = next ? 'error' : 'success';
      onToast(feedbackMsg, next ? 'info' : 'success');
      render();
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
  }

  render();

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeModalAdmin() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalAdminOpen() {
  return Boolean(dialogEl?.open);
}
