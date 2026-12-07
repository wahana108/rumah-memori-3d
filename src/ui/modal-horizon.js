/**
 * Modal UI Interaktif untuk 3 Portal Horizon pada tema `standar` (Fase v1.3):
 * 1. `balon-portal`       — Portal terikat tema `balon-angkasa` (Strict Theme Matching)
 * 2. `perahu-portal`      — Portal terikat tema `perahu-laut` (Strict Theme Matching)
 * 3. `ujung-jalan-portal` — Portal fleksibel menuju rumah publik tetangga atau acak
 *
 * - Dilengkapi proteksi jeda anti click-through (350ms) agar sentuhan di HP tidak
 *   langsung menembus mengklik tombol aksi di tengah modal.
 * - Jika portal belum diisi pemilik, tetap menawarkan masuk ke Rumah Demo bertema
 *   tersebut (`?demoTema=...`) atau Rumah Publik Acak agar eksplorasi langsung hidup.
 */

import { LIMITS } from '../config/limits.js';
import {
  HORIZON_PORTAL_META,
  parseHorizonSlugInput,
  pickRandomPublicHouse,
  pickRandomPublicHouseByTheme,
} from '../config/rumah-store.js';
import { getThemeConfig } from '../engine/themes.js';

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

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const bodyWrap = dialogEl?.querySelector('[data-horizon-body]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-horizon-body]');
  if (bodyWrap) {
    bodyWrap.classList.add('pointer-events-none');
  }

  guardTimer = window.setTimeout(() => {
    clearInteractionGuard();
  }, OPEN_CLICK_GUARD_MS);
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-horizon';
  dialogEl.setAttribute('aria-labelledby', 'modal-horizon-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-sky-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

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
 * Membuka modal Portal Horizon.
 * @param {object} options
 * @param {'balon-portal' | 'perahu-portal' | 'ujung-jalan-portal'} options.portalId
 * @param {object} options.house
 * @param {boolean} options.isOwner
 * @param {(portalId: string, payload: { label: string, slug: string }) => Promise<object>} [options.onSaveHorizon]
 * @param {(slug: string) => void} options.onVisitSlug
 * @param {(themeId: string) => void} options.onVisitDemoTheme
 * @param {() => void} options.onOpenJelajah
 */
export function openModalHorizon({
  portalId,
  house,
  isOwner = false,
  onSaveHorizon = null,
  onVisitSlug = () => {},
  onVisitDemoTheme = () => {},
  onOpenJelajah = () => {},
}) {
  const meta = HORIZON_PORTAL_META[portalId] || HORIZON_PORTAL_META['balon-portal'];
  const requiredTheme = meta.requiredThemeId ? getThemeConfig(meta.requiredThemeId) : null;
  const dialog = ensureDialog();

  dialog.classList.remove(
    'border-sky-400/40',
    'border-cyan-400/40',
    'border-emerald-400/40',
    'border-amber-400/40',
    'border-teal-400/40'
  );
  dialog.classList.add(meta.borderClass);

  let activeHouse = house;
  let feedbackMsg = '';
  let feedbackTone = 'info';
  let isPickingRandom = false;

  function render() {
    const entry = activeHouse?.portalHorizon?.[portalId] || { label: '', slug: '' };
    const cleanLabel = entry.label?.trim() || '';
    const cleanSlug = entry.slug?.trim() || '';
    const hasDestination = Boolean(cleanSlug);

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 bg-slate-800/80 text-slate-200';

    let primarySection = '';

    if (hasDestination) {
      primarySection = `
        <div class="space-y-3 rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4">
          <div class="space-y-1">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Tujuan Terhubung${requiredTheme ? ` • Tema ${escapeHtml(requiredTheme.shortLabel)}` : ''}
            </div>
            <div class="text-base font-bold text-white">
              ${escapeHtml(cleanLabel || `Rumah "${cleanSlug}"`)}
            </div>
            <p class="truncate font-mono text-[11px] text-slate-400">/?rumah=${escapeHtml(cleanSlug)}</p>
          </div>

          <button
            id="btn-horizon-visit-linked"
            type="button"
            class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
          >
            <span>${meta.emoji}</span>
            <span>${escapeHtml(meta.actionVerb)}</span>
          </button>

          ${
            meta.demoThemeId
              ? `<button
                  id="btn-horizon-visit-demo"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-600/80 bg-slate-900/60 px-3 py-2 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white active:scale-[0.99]"
                >
                  <span>✨</span>
                  <span>Atau Coba ${escapeHtml(meta.demoButtonLabel)}</span>
                </button>`
              : ''
          }
        </div>`;
    } else if (meta.demoThemeId) {
      primarySection = `
        <div class="space-y-3.5 rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 text-center">
          <p class="text-xs leading-relaxed text-slate-300">
            ${escapeHtml(meta.description)}
          </p>
          <p class="text-[11px] text-slate-400">
            ${
              isOwner
                ? `Anda belum menautkan rumah khusus bertema ${escapeHtml(requiredTheme?.shortLabel || '')}. Pengunjung tetap dapat menjelajahi Rumah Demo bertema ini:`
                : 'Pemilik belum menautkan rumah khusus di portal ini. Anda tetap bisa langsung mencoba suasana temanya melalui Rumah Demo:'
            }
          </p>
          <button
            id="btn-horizon-visit-demo"
            type="button"
            class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
          >
            <span>${meta.emoji}</span>
            <span>${escapeHtml(meta.demoButtonLabel)}</span>
          </button>
          ${
            meta.allowRandomByTheme
              ? `<button
                  id="btn-horizon-random-theme"
                  type="button"
                  ${isPickingRandom ? 'disabled' : ''}
                  class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25 active:scale-95 disabled:opacity-60"
                >
                  <span>🎲</span>
                  <span>${
                    isPickingRandom
                      ? 'Mencari tujuan acak...'
                      : `Cari ${escapeHtml(requiredTheme?.shortLabel || 'Rumah')} Publik Acak`
                  }</span>
                </button>`
              : ''
          }
        </div>`;
    } else {
      primarySection = `
        <div class="space-y-3 rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 text-center">
          <p class="text-xs leading-relaxed text-slate-300">
            ${escapeHtml(meta.description)}
          </p>
          <div class="flex flex-col gap-2">
            <button
              id="btn-horizon-random-house"
              type="button"
              ${isPickingRandom ? 'disabled' : ''}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <span>🎲</span>
              <span>${isPickingRandom ? 'Mencari Rumah Acak...' : 'Kunjungi Rumah Publik Acak'}</span>
            </button>
            <button
              id="btn-horizon-open-jelajah"
              type="button"
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
            >
              <span>🌐</span>
              <span>Buka Daftar Jelajah Publik</span>
            </button>
          </div>
        </div>`;
    }

    const extraRoadShortcuts =
      portalId === 'ujung-jalan-portal'
        ? `
          <div class="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-slate-300">Eksplorasi Cepat Demo Tema Lain</span>
              ${
                hasDestination
                  ? `<button
                      id="btn-horizon-random-house"
                      type="button"
                      ${isPickingRandom ? 'disabled' : ''}
                      class="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      🎲 Rumah Acak
                    </button>`
                  : ''
              }
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-quick-demo-theme="gua-basement"
                class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <span>🪨</span>
                <span>Demo Gua</span>
              </button>
              <button
                type="button"
                data-quick-demo-theme="bawah-air"
                class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-teal-400/35 bg-teal-500/10 px-2.5 py-2 text-[11px] font-semibold text-teal-200 transition hover:bg-teal-500/20"
              >
                <span>🫧</span>
                <span>Demo Bawah Air</span>
              </button>
            </div>
          </div>`
        : '';

    const ownerFormMarkup = isOwner
      ? `
      <form id="form-portal-horizon" class="space-y-2.5 border-t border-slate-800 bg-slate-950/50 px-5 py-4" novalidate>
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-sky-300">
            Atur Tautan Portal
          </h3>
          <span class="text-[10px] text-slate-400">
            ${
              requiredTheme
                ? `Wajib tema ${escapeHtml(requiredTheme.shortLabel)}`
                : 'Fleksibel (semua tema)'
            }
          </span>
        </div>

        <div class="space-y-2">
          <input
            name="label"
            type="text"
            maxlength="${LIMITS.maxHouseNameLength}"
            value="${escapeHtml(cleanLabel)}"
            placeholder="Label portal (opsional, otomatis dari nama rumah)"
            class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          />
          <input
            name="slug"
            type="text"
            maxlength="80"
            value="${escapeHtml(cleanSlug)}"
            placeholder="Slug rumah tujuan (contoh: rumah-awan-budi)"
            class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-sky-200 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
          />
        </div>

        <div class="flex items-center justify-between gap-2 pt-1">
          <span class="text-[10px] text-slate-400">
            ${
              requiredTheme
                ? 'Validasi kecocokan tema: 1x baca Firestore.'
                : 'Kosongkan slug untuk melepas tautan.'
            }
          </span>
          <button
            id="btn-save-portal-horizon"
            type="submit"
            class="shrink-0 cursor-pointer rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95 disabled:opacity-60"
          >
            Simpan Portal
          </button>
        </div>
      </form>`
      : '';

    dialog.innerHTML = `
      <div class="flex max-h-[88dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}">
                ${meta.emoji} Portal Horizon
              </span>
              ${
                requiredTheme
                  ? `<span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                      Khusus ${escapeHtml(requiredTheme.shortLabel)}
                    </span>`
                  : '<span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">Fleksibel</span>'
              }
            </div>
            <h2 id="modal-horizon-title" class="text-lg font-bold tracking-tight text-white">
              ${escapeHtml(cleanLabel || meta.title)}
            </h2>
          </div>
          <button
            type="button"
            data-close-horizon
            aria-label="Tutup portal horizon"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-horizon-body
          class="space-y-3 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${primarySection}
          ${extraRoadShortcuts}
          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs leading-relaxed ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
        </div>

        ${ownerFormMarkup}

        <footer class="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <span class="text-[11px] text-slate-400">
            ${isOwner ? 'Mode Pemilik • Tersimpan di Firestore' : 'Eksplorasi Horizon v1.3'}
          </span>
          <button
            type="button"
            data-close-horizon
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-horizon]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelector('#btn-horizon-visit-linked')?.addEventListener('click', () => {
      if (!cleanSlug) return;
      dialog.close();
      onVisitSlug(cleanSlug);
    });

    dialog.querySelector('#btn-horizon-visit-demo')?.addEventListener('click', () => {
      if (!meta.demoThemeId) return;
      dialog.close();
      onVisitDemoTheme(meta.demoThemeId);
    });

    dialog.querySelector('#btn-horizon-open-jelajah')?.addEventListener('click', () => {
      dialog.close();
      onOpenJelajah();
    });

    dialog.querySelectorAll('[data-quick-demo-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.getAttribute('data-quick-demo-theme');
        if (!themeId) return;
        dialog.close();
        onVisitDemoTheme(themeId);
      });
    });

    dialog.querySelector('#btn-horizon-random-theme')?.addEventListener('click', async () => {
      if (!meta.requiredThemeId) return;
      isPickingRandom = true;
      feedbackMsg = '';
      render();

      try {
        const randomHouse = await pickRandomPublicHouseByTheme(
          meta.requiredThemeId,
          activeHouse?.isDemo ? '' : activeHouse?.slug
        );
        if (randomHouse?.slug) {
          dialog.close();
          onVisitSlug(randomHouse.slug);
          return;
        }
        // Fallback ramah ke demo tema terkait bila belum ada rumah publik lain bertema sama
        dialog.close();
        onVisitDemoTheme(meta.demoThemeId || meta.requiredThemeId);
      } catch {
        dialog.close();
        onVisitDemoTheme(meta.demoThemeId || meta.requiredThemeId);
      } finally {
        isPickingRandom = false;
      }
    });

    dialog.querySelector('#btn-horizon-random-house')?.addEventListener('click', async () => {
      isPickingRandom = true;
      feedbackMsg = '';
      render();

      try {
        const randomHouse = await pickRandomPublicHouse(activeHouse?.isDemo ? '' : activeHouse?.slug);
        if (randomHouse?.slug) {
          dialog.close();
          onVisitSlug(randomHouse.slug);
          return;
        }
        // Fallback ramah jika belum ada rumah publik lain: pilih acak salah satu demo tema khusus
        const demoThemes = ['balon-angkasa', 'perahu-laut', 'gua-basement', 'bawah-air'];
        const chosen = demoThemes[Math.floor(Math.random() * demoThemes.length)];
        dialog.close();
        onVisitDemoTheme(chosen);
      } catch {
        const demoThemes = ['balon-angkasa', 'perahu-laut', 'gua-basement', 'bawah-air'];
        const chosen = demoThemes[Math.floor(Math.random() * demoThemes.length)];
        dialog.close();
        onVisitDemoTheme(chosen);
      } finally {
        isPickingRandom = false;
      }
    });

    if (isOwner && onSaveHorizon) {
      const form = dialog.querySelector('#form-portal-horizon');
      const saveBtn = dialog.querySelector('#btn-save-portal-horizon');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const label = String(formData.get('label') || '').trim();
        const rawSlug = String(formData.get('slug') || '').trim();
        const parsedSlug = parseHorizonSlugInput(rawSlug);

        if (label.length > LIMITS.maxHouseNameLength) {
          feedbackMsg = `Label portal maksimal ${LIMITS.maxHouseNameLength} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = parsedSlug ? 'Memverifikasi tema...' : 'Menyimpan...';
        }

        try {
          activeHouse = await onSaveHorizon(portalId, {
            label,
            slug: rawSlug,
          });
          feedbackMsg = parsedSlug
            ? `Portal berhasil ditautkan ke /?rumah=${parsedSlug} (tema terverifikasi cocok!).`
            : 'Tautan portal horizon berhasil dikosongkan.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan tautan portal horizon.';
          feedbackTone = 'error';
          render();
        }
      });
    }
  }

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);
}

export function closeModalHorizon() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalHorizonOpen() {
  return Boolean(dialogEl?.open);
}
