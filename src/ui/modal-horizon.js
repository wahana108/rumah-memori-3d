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
  fetchPublicHouses,
  getCachedPublicHousesByTheme,
  isActiveFeaturedWinner,
  parseHorizonSlugInput,
  pickRandomPublicHouse,
  pickRandomPublicHouseByTheme,
} from '../config/rumah-store.js';
import { resolveHouseIdentity } from '../engine/identity.js';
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
  isPublicFacilityMode = false,
  featuredConfig = null,
  originIslandName = '',
  onSaveHorizon = null,
  onVisitSlug = () => {},
  onVisitDemoTheme = () => {},
  onVisitSpot = null,
  onOpenJelajah = () => {},
  onOpenNusantara = null,
  onOpenIsland = null,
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
  let isOwnerFormExpanded = false;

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

    const effectiveIsOwner = Boolean(isOwner && !isPublicFacilityMode);
    const isRoadPortal = portalId === 'ujung-jalan-portal';
    const isBalonPortal = portalId === 'balon-portal';
    const roadWinner =
      isRoadPortal && isActiveFeaturedWinner(featuredConfig)
        ? featuredConfig.winner
        : null;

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
          ${
            isRoadPortal
              ? `<div class="flex flex-col gap-2 pt-1">
                  ${
                    roadWinner
                      ? `<button
                          id="btn-horizon-visit-winner"
                          type="button"
                          data-winner-slug="${escapeHtml(roadWinner.houseSlug)}"
                          class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/55 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-100 transition hover:bg-amber-500/25 active:scale-[0.99]"
                        >
                          <span>🏆</span>
                          <span class="truncate">Juara Siklus: ${escapeHtml(roadWinner.houseName || roadWinner.houseSlug)}</span>
                        </button>`
                      : ''
                  }
                  <div class="grid grid-cols-2 gap-1.5">
                    <button
                      id="btn-horizon-random-house"
                      type="button"
                      ${isPickingRandom ? 'disabled' : ''}
                      class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95 disabled:opacity-60"
                    >
                      <span>🎲</span>
                      <span>${isPickingRandom ? 'Mencari...' : 'Rumah Acak'}</span>
                    </button>
                    <button
                      id="btn-horizon-open-jelajah"
                      type="button"
                      class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
                    >
                      <span>🌐</span>
                      <span>Jelajah Publik</span>
                    </button>
                  </div>
                </div>`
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
              effectiveIsOwner
                ? `Anda belum menautkan rumah khusus bertema ${escapeHtml(requiredTheme?.shortLabel || '')}. Pengunjung tetap dapat menjelajahi Rumah Demo bertema ini:`
                : isPublicFacilityMode
                  ? `Terbang langsung dari fasilitas publik menuju Spot Udara, Rumah Demo ${escapeHtml(requiredTheme?.shortLabel || 'Balon Angkasa')}, atau Jelajah Nusantara:`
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
      primarySection = roadWinner
        ? `
        <div class="space-y-3 rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/15 via-slate-800/70 to-slate-900/80 p-4 text-center">
          <div class="space-y-1">
            <span class="inline-block rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              🏆 Sorotan Juara Siklus Ini
            </span>
            <div class="text-base font-bold text-white">
              ${escapeHtml(roadWinner.houseName || roadWinner.houseSlug)}
            </div>
            <p class="truncate text-[11px] text-amber-100/85">
              ${roadWinner.winnerName ? `Oleh ${escapeHtml(roadWinner.winnerName)} • ` : ''}<span class="font-mono">/?rumah=${escapeHtml(roadWinner.houseSlug)}</span>
            </p>
          </div>
          <div class="flex flex-col gap-2">
            <button
              id="btn-horizon-visit-winner"
              type="button"
              data-winner-slug="${escapeHtml(roadWinner.houseSlug)}"
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
            >
              <span>🏆</span>
              <span>Kunjungi Rumah Juara Siklus</span>
            </button>
            <button
              id="btn-horizon-random-house"
              type="button"
              ${isPickingRandom ? 'disabled' : ''}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95 disabled:opacity-60"
            >
              <span>🎲</span>
              <span>${isPickingRandom ? 'Mencari Rumah Acak...' : 'Atau Kunjungi Rumah Publik Acak Lainnya'}</span>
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
        </div>`
        : `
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

    const extraDiveSpotShortcut =
      portalId === 'menyelam-portal' && typeof onVisitSpot === 'function'
        ? `
          <div class="space-y-2 rounded-xl border border-teal-400/30 bg-teal-500/10 p-3">
            <div class="text-[11px] font-semibold text-teal-200">
              🤿 Jalur Transit Kapal Selam (Perspektif Bawah Laut)
            </div>
            <p class="text-[11px] leading-relaxed text-slate-300">
              Ingin melihat kubah kaca bawah air dari dek observasi kapal selam terlebih dahulu sebelum memilih rumah?
            </p>
            <button
              id="btn-horizon-via-sub-spot"
              type="button"
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-teal-300/50 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/20 active:scale-[0.99]"
            >
              <span>🤿</span>
              <span>Masuk Spot Kapal Selam (0 Biaya DB)</span>
            </button>
          </div>`
        : '';

    const extraAirSpotShortcut =
      isBalonPortal && (typeof onVisitSpot === 'function' || typeof onOpenNusantara === 'function')
        ? `
          <div class="space-y-2 rounded-xl border border-sky-400/35 bg-sky-500/10 p-3">
            <div class="text-[11px] font-semibold text-sky-200">
              🛩️ Jalur Udara &amp; Eksplorasi Nusantara
            </div>
            ${
              typeof onVisitSpot === 'function'
                ? `<button
                    id="btn-horizon-via-airship-spot"
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-sky-300/50 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/20 active:scale-[0.99]"
                  >
                    <span>🛩️</span>
                    <span>Masuk Spot Airship (Persinggahan Udara • 0 DB)</span>
                  </button>`
                : ''
            }
            <div class="grid ${typeof onOpenNusantara === 'function' ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
              ${
                typeof onOpenNusantara === 'function'
                  ? `<button
                      id="btn-horizon-open-nusantara"
                      type="button"
                      class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-2 text-[11px] font-semibold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95"
                    >
                      <span>🗺️</span>
                      <span>Peta Nusantara</span>
                    </button>`
                  : ''
              }
              <button
                id="btn-horizon-open-jelajah"
                type="button"
                class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-2.5 py-2 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
              >
                <span>🌐</span>
                <span>Jelajah Publik</span>
              </button>
            </div>
          </div>`
        : '';

    const extraRoadMapShortcuts =
      isRoadPortal && (typeof onOpenIsland === 'function' || typeof onOpenNusantara === 'function')
        ? `
          <div class="grid ${typeof onOpenIsland === 'function' && typeof onOpenNusantara === 'function' ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
            ${
              typeof onOpenIsland === 'function'
                ? `<button
                    id="btn-horizon-open-island"
                    type="button"
                    class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-teal-400/45 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/25 active:scale-95"
                  >
                    <span>🏝️</span>
                    <span class="truncate">${escapeHtml(originIslandName ? `Peta ${originIslandName}` : 'Peta Pulau')}</span>
                  </button>`
                : ''
            }
            ${
              typeof onOpenNusantara === 'function'
                ? `<button
                    id="btn-horizon-open-nusantara"
                    type="button"
                    class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95"
                  >
                    <span>🗺️</span>
                    <span>Peta Nusantara</span>
                  </button>`
                : ''
            }
          </div>`
        : '';

    const extraRoadShortcuts =
      isRoadPortal
        ? `
          <div class="space-y-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold text-slate-300">Eksplorasi Cepat Demo Tema Lain</span>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-quick-demo-theme="gua-basement"
                class="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/10 px-2 py-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <span>🪨</span>
                <span class="truncate">Demo Gua</span>
              </button>
              <button
                type="button"
                data-quick-demo-theme="bawah-air"
                class="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-teal-400/35 bg-teal-500/10 px-2 py-2 text-[11px] font-semibold text-teal-200 transition hover:bg-teal-500/20"
              >
                <span>🫧</span>
                <span class="truncate">Bawah Air</span>
              </button>
              <button
                type="button"
                data-quick-demo-theme="luar-angkasa"
                class="flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-indigo-400/40 bg-indigo-500/15 px-2 py-2 text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
              >
                <span>🚀</span>
                <span class="truncate">Luar Angkasa</span>
              </button>
            </div>
          </div>`
        : '';

    const ownerFormToggleLabel = isRoadPortal
      ? 'Atur Portal Next House'
      : 'Atur Tautan Portal';

    const ownerFormMarkup = effectiveIsOwner
      ? `
      <section class="rounded-2xl border border-slate-700/80 bg-slate-950/60 overflow-hidden">
        <button
          id="btn-toggle-owner-portal-form"
          type="button"
          aria-expanded="${isOwnerFormExpanded}"
          aria-controls="form-portal-horizon"
          class="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-slate-800/60"
        >
          <span class="flex items-center gap-2 text-xs font-bold text-sky-300">
            <span aria-hidden="true">⚙</span>
            <span>${ownerFormToggleLabel}</span>
          </span>
          <span class="flex items-center gap-2 text-[10px] text-slate-400">
            <span class="hidden sm:inline">${
              requiredTheme
                ? `Wajib ${escapeHtml(requiredTheme.shortLabel)}`
                : 'Fleksibel'
            }</span>
            <span class="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-sky-200" aria-hidden="true">${
              isOwnerFormExpanded ? '▴' : '▾'
            }</span>
          </span>
        </button>
        ${
          isOwnerFormExpanded
            ? `<form id="form-portal-horizon" class="space-y-2.5 border-t border-slate-800 px-3.5 py-3" novalidate>
                <div class="text-[10px] text-slate-400">
                  ${
                    requiredTheme
                      ? `Wajib tema ${escapeHtml(requiredTheme.shortLabel)} • Validasi kecocokan tema: 1x baca Firestore.`
                      : 'Fleksibel (semua tema) • Kosongkan slug untuk melepas tautan.'
                  }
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

                <div class="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    id="btn-save-portal-horizon"
                    type="submit"
                    class="shrink-0 cursor-pointer rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95 disabled:opacity-60"
                  >
                    Simpan Portal
                  </button>
                </div>
              </form>`
            : ''
        }
      </section>`
      : '';

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col overflow-hidden">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="min-w-0 space-y-1">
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
            <h2 id="modal-horizon-title" class="truncate text-lg font-bold tracking-tight text-white">
              ${escapeHtml(cleanLabel || meta.title)}
            </h2>
          </div>
          <button
            type="button"
            data-close-horizon
            aria-label="Tutup portal horizon"
            class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-horizon-body
          class="modal-landscape-body modal-scroll-body flex-1 min-h-0 space-y-3 overflow-y-auto overscroll-contain px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${primarySection}
          ${extraDiveSpotShortcut}
          ${extraAirSpotShortcut}
          ${extraRoadMapShortcuts}
          ${extraRoadShortcuts}
          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs leading-relaxed ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
          ${ownerFormMarkup}
        </div>

        <footer class="modal-landscape-footer flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <span class="truncate text-[11px] text-slate-400">
            ${
              effectiveIsOwner
                ? 'Mode Pemilik • Tersimpan di Firestore'
                : isPublicFacilityMode
                  ? 'Portal Fasilitas Publik • Jelajah Bebas'
                  : 'Eksplorasi Horizon'
            }
          </span>
          <button
            type="button"
            data-close-horizon
            class="shrink-0 cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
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

    dialog.querySelector('#btn-horizon-visit-winner')?.addEventListener('click', (e) => {
      const winnerSlug = e.currentTarget?.getAttribute('data-winner-slug');
      if (!winnerSlug) return;
      dialog.close();
      onVisitSlug(winnerSlug);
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

    dialog.querySelector('#btn-horizon-via-sub-spot')?.addEventListener('click', () => {
      dialog.close();
      onVisitSpot?.('spot-kapal-selam');
    });

    dialog.querySelector('#btn-horizon-via-airship-spot')?.addEventListener('click', () => {
      dialog.close();
      onVisitSpot?.('spot-airship');
    });

    dialog.querySelector('#btn-horizon-open-nusantara')?.addEventListener('click', () => {
      dialog.close();
      onOpenNusantara?.();
    });

    dialog.querySelector('#btn-horizon-open-island')?.addEventListener('click', () => {
      dialog.close();
      onOpenIsland?.();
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
        const demoThemes = ['balon-angkasa', 'perahu-laut', 'gua-basement', 'bawah-air', 'luar-angkasa'];
        const chosen = demoThemes[Math.floor(Math.random() * demoThemes.length)];
        dialog.close();
        onVisitDemoTheme(chosen);
      } catch {
        const demoThemes = ['balon-angkasa', 'perahu-laut', 'gua-basement', 'bawah-air', 'luar-angkasa'];
        const chosen = demoThemes[Math.floor(Math.random() * demoThemes.length)];
        dialog.close();
        onVisitDemoTheme(chosen);
      } finally {
        isPickingRandom = false;
      }
    });

    if (effectiveIsOwner) {
      dialog.querySelector('#btn-toggle-owner-portal-form')?.addEventListener('click', () => {
        isOwnerFormExpanded = !isOwnerFormExpanded;
        render();
        if (isOwnerFormExpanded) {
          const bodyWrap = dialog.querySelector('[data-horizon-body]');
          if (bodyWrap) {
            bodyWrap.scrollTop = bodyWrap.scrollHeight;
          }
        }
      });
    }

    if (effectiveIsOwner && onSaveHorizon && isOwnerFormExpanded) {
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

/**
 * Membuka Modal Pilihan Rumah Bertema saat pengunjung mengklik objek lanskap 3D di dalam
 * Spot Persinggahan (Gugusan Perahu Laut, Kubah Bawah Air, Siluet Lunas Kapal,
 * Mulut Gua Pegunungan, atau Balon Udara di Kejauhan).
 *
 * Prinsip hemat kuota:
 * - Membaca daftar rumah publik bertema sama dari cache sesi terlebih dahulu (0 DB read).
 * - Selalu menyediakan akses langsung ke Rumah Demo (`?demoTema=<themeId>`) tanpa biaya DB.
 * - Mempertahankan proteksi anti click-through 350ms untuk layar sentuh.
 */
export function openModalSpotTheme({
  themeId,
  spotTitle = 'Spot Persinggahan',
  spotEmoji = '🧭',
  originLabel = '',
  onVisitSlug = () => {},
  onVisitDemoTheme = () => {},
  onOpenJelajah = () => {},
}) {
  const themeCfg = getThemeConfig(themeId);
  const dialog = ensureDialog();

  dialog.classList.remove(
    'border-sky-400/40',
    'border-cyan-400/40',
    'border-emerald-400/40',
    'border-amber-400/40',
    'border-teal-400/40',
    'border-indigo-400/40'
  );
  const borderByTheme = {
    'perahu-laut': 'border-cyan-400/40',
    'bawah-air': 'border-teal-400/40',
    'gua-basement': 'border-amber-400/40',
    'balon-angkasa': 'border-sky-400/40',
    'luar-angkasa': 'border-indigo-400/40',
  };
  dialog.classList.add(borderByTheme[themeCfg.id] || 'border-sky-400/40');

  let cacheState = getCachedPublicHousesByTheme(themeCfg.id);
  let isLoadingList = false;
  let isPickingRandom = false;
  let feedbackMsg = '';
  let feedbackTone = 'info';

  function render() {
    const houses = cacheState.houses || [];
    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : 'border-slate-700 bg-slate-800/80 text-slate-200';

    let publicListSection = '';
    if (isLoadingList) {
      publicListSection = `
        <div class="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-700/70 bg-slate-800/50 py-5 text-xs text-slate-300">
          <span class="h-5 w-5 animate-spin rounded-full border-2 border-sky-400 border-t-transparent"></span>
          <span>Memuat daftar rumah publik bertema ${escapeHtml(themeCfg.shortLabel)}...</span>
        </div>`;
    } else if (!cacheState.loaded) {
      publicListSection = `
        <div class="space-y-2.5 rounded-xl border border-slate-700/75 bg-slate-800/45 p-3.5 text-center">
          <p class="text-[11px] leading-relaxed text-slate-300">
            Daftar rumah publik komunitas belum dimuat di cache sesi ini (menjaga 0 baca database saat masuk Spot).
          </p>
          <button
            id="btn-spot-load-cache"
            type="button"
            class="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
          >
            <span>📋</span>
            <span>Muat Rumah Publik ${escapeHtml(themeCfg.shortLabel)}</span>
          </button>
        </div>`;
    } else if (houses.length === 0) {
      publicListSection = `
        <div class="space-y-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-3.5 text-center">
          <p class="text-xs text-slate-300">
            Belum ada rumah publik bertema <strong>${escapeHtml(themeCfg.shortLabel)}</strong> di cache sesi saat ini.
          </p>
          <div class="flex justify-center">
            <button
              id="btn-spot-refresh-cache"
              type="button"
              class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              ↻ Segarkan Daftar
            </button>
          </div>
        </div>`;
    } else {
      const itemsMarkup = houses
        .map((h) => {
          const identity = resolveHouseIdentity(h);
          return `
            <li class="flex items-center justify-between gap-2.5 rounded-xl border border-slate-700/80 bg-slate-800/75 p-2.5 transition hover:border-sky-400/50">
              <div class="flex min-w-0 flex-1 items-center gap-2.5">
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600/80 text-lg"
                  style="background: linear-gradient(135deg, ${identity.warnaLangit}40, #0f172a 75%);"
                  aria-hidden="true"
                >
                  ${escapeHtml(identity.emblemEmoji)}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-bold text-white">${escapeHtml(identity.nama)}</div>
                  <p class="truncate text-[10px] text-slate-400">
                    ${escapeHtml(h.ownerName || 'Pemilik')} • <span class="font-mono text-sky-300/90">/?rumah=${escapeHtml(h.slug)}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-spot-visit-slug="${escapeHtml(h.slug)}"
                class="shrink-0 cursor-pointer rounded-lg bg-sky-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-sky-300 active:scale-95"
              >
                Kunjungi
              </button>
            </li>`;
        })
        .join('');

      publicListSection = `
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Rumah Publik Bertema ${escapeHtml(themeCfg.shortLabel)} (${houses.length})
            </span>
            <button
              id="btn-spot-refresh-cache"
              type="button"
              class="cursor-pointer rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
            >
              ↻ Segarkan
            </button>
          </div>
          <ul class="space-y-2 pr-0.5">${itemsMarkup}</ul>
        </div>`;
    }

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col overflow-hidden">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${themeCfg.badgeClass}">
                ${escapeHtml(themeCfg.emoji)} Tema ${escapeHtml(themeCfg.shortLabel)}
              </span>
              <span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                ${escapeHtml(spotEmoji)} ${escapeHtml(spotTitle)}
              </span>
            </div>
            <h2 id="modal-horizon-title" class="truncate text-lg font-bold tracking-tight text-white">
              ${escapeHtml(originLabel || themeCfg.label)}
            </h2>
            <p class="modal-landscape-desc text-xs leading-relaxed text-slate-400">
              ${escapeHtml(themeCfg.description)}
            </p>
          </div>
          <button
            type="button"
            data-close-horizon
            aria-label="Tutup pilihan tujuan"
            class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-horizon-body
          class="modal-landscape-body modal-scroll-body flex-1 min-h-0 space-y-3.5 overflow-y-auto overscroll-contain px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          <!-- Aksi Cepat: Demo Tema (0 DB) & Rumah Acak Bertema Sama -->
          <div class="space-y-2 rounded-2xl border border-slate-700/80 bg-slate-800/55 p-3.5">
            <button
              id="btn-spot-visit-demo"
              type="button"
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-teal-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
            >
              <span>${escapeHtml(themeCfg.emoji)}</span>
              <span>Masuk ${escapeHtml(themeCfg.demoName)} (0 Biaya DB)</span>
            </button>

            <button
              id="btn-spot-random-theme"
              type="button"
              ${isPickingRandom ? 'disabled' : ''}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/25 active:scale-95 disabled:opacity-60"
            >
              <span>🎲</span>
              <span>${
                isPickingRandom
                  ? 'Mencari rumah acak...'
                  : `Kunjungi Rumah ${escapeHtml(themeCfg.shortLabel)} Publik Acak`
              }</span>
            </button>
          </div>

          ${publicListSection}

          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs leading-relaxed ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
        </div>

        <footer class="modal-landscape-footer flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <button
            id="btn-spot-open-jelajah"
            type="button"
            class="cursor-pointer rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
          >
            🌐 Semua Jelajah Publik
          </button>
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

    dialog.querySelector('#btn-spot-visit-demo')?.addEventListener('click', () => {
      dialog.close();
      onVisitDemoTheme(themeCfg.id);
    });

    dialog.querySelector('#btn-spot-open-jelajah')?.addEventListener('click', () => {
      dialog.close();
      onOpenJelajah();
    });

    dialog.querySelectorAll('[data-spot-visit-slug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-spot-visit-slug');
        if (!slug) return;
        dialog.close();
        onVisitSlug(slug);
      });
    });

    const loadCacheHouses = async (forceRefresh = false) => {
      isLoadingList = true;
      feedbackMsg = '';
      render();
      try {
        await fetchPublicHouses({ forceRefresh });
        cacheState = getCachedPublicHousesByTheme(themeCfg.id);
      } catch (err) {
        feedbackMsg = err?.message || 'Tidak dapat memuat daftar rumah publik dari Firestore.';
        feedbackTone = 'error';
      } finally {
        isLoadingList = false;
        if (dialog.open) render();
      }
    };

    dialog.querySelector('#btn-spot-load-cache')?.addEventListener('click', () => {
      loadCacheHouses(false);
    });

    dialog.querySelector('#btn-spot-refresh-cache')?.addEventListener('click', () => {
      loadCacheHouses(true);
    });

    dialog.querySelector('#btn-spot-random-theme')?.addEventListener('click', async () => {
      isPickingRandom = true;
      feedbackMsg = '';
      render();
      try {
        const randomHouse = await pickRandomPublicHouseByTheme(themeCfg.id);
        if (randomHouse?.slug) {
          dialog.close();
          onVisitSlug(randomHouse.slug);
          return;
        }
        dialog.close();
        onVisitDemoTheme(themeCfg.id);
      } catch {
        dialog.close();
        onVisitDemoTheme(themeCfg.id);
      } finally {
        isPickingRandom = false;
      }
    });
  }

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);
}

export function isModalHorizonOpen() {
  return Boolean(dialogEl?.open);
}
