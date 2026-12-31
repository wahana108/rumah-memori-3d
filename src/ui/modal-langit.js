/**
 * Modal UI Ringkas untuk 2 Portal Benda Langit "Next House":
 * - `bulan-portal`  (Bulan bercahaya lembut di sisi kiri atas langit)
 * - `planet-portal` (Planet kerdil bercincin di sisi kanan atas langit)
 *
 * - Pengunjung (Read-Only): Menampilkan nama tujuan + tombol "Terbang ke Rumah Ini"
 *   jika sudah diatur pemilik, atau kutipan filosofis singkat + pintasan ke Jelajah Publik.
 * - Pemilik (Login): Menyediakan form edit ringan untuk mengatur Label & URL/Slug tujuan
 *   (validasi `https://` / `/?rumah=...` + pemeriksaan keamanan `/api/cek-link`).
 */

import { LIMITS } from '../config/limits.js';
import {
  extractLocalRumahSlug,
  isActiveFeaturedWinner,
  pickRandomPublicHouse,
  validatePortalTarget,
  verifyLinkWithServer,
} from '../config/rumah-store.js';
import { normalizeMindmapperUrl } from '../config/mindmapper-catalog.js';

const PORTAL_META = Object.freeze({
  'bulan-portal': {
    emoji: '🌙',
    defaultTitle: 'Portal Bulan',
    badgeClass: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    borderClass: 'border-amber-400/40',
    quote:
      '“Seperti bulan yang memantulkan cahaya ke pulau-pulau jauh, setiap jangkar memori selalu terhubung dengan perjalanan belajar berikutnya.”',
  },
  'planet-portal': {
    emoji: '🪐',
    defaultTitle: 'Portal Planet Bercincin',
    badgeClass: 'border-violet-400/40 bg-violet-500/15 text-violet-200',
    borderClass: 'border-violet-400/40',
    quote:
      '“Cincin planet mengingatkan bahwa pengetahuan yang tersusun rapi akan terus mengorbit dan menuntun kita menuju cakrawala baru.”',
  },
});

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
  const bodyWrap = dialogEl?.querySelector('[data-langit-body]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-langit-body]');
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
  dialogEl.id = 'modal-langit';
  dialogEl.setAttribute('aria-labelledby', 'modal-langit-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-amber-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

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
 * Membuka modal Portal Benda Langit.
 * @param {object} options
 * @param {'bulan-portal' | 'planet-portal'} options.portalId
 * @param {object} options.house
 * @param {boolean} options.isOwner
 * @param {(portalId: string, payload: { label: string, target: string }) => Promise<object>} [options.onSavePortal]
 * @param {(slug: string) => void} options.onVisitSlug
 * @param {() => void} options.onOpenJelajah
 */
export function openModalLangit({
  portalId,
  house,
  isOwner = false,
  isPublicFacilityMode = false,
  featuredConfig = null,
  onSavePortal = null,
  onVisitSlug = () => {},
  onVisitDemoTheme = null,
  onOpenJelajah = () => {},
  onOpenNusantara = null,
}) {
  const meta = PORTAL_META[portalId] || PORTAL_META['bulan-portal'];
  const dialog = ensureDialog();
  dialog.classList.remove('border-amber-400/40', 'border-violet-400/40');
  dialog.classList.add(meta.borderClass);

  let activeHouse = house;
  let feedbackMsg = '';
  let feedbackTone = 'info';
  let isOwnerFormExpanded = false;
  let isPickingRandom = false;

  function render() {
    const entry = activeHouse?.portalLangit?.[portalId] || { label: '', target: '' };
    const cleanLabel = entry.label?.trim() || '';
    const cleanTarget = normalizeMindmapperUrl(entry.target?.trim() || '');
    const localSlug = extractLocalRumahSlug(cleanTarget);
    const hasDestination = Boolean(cleanTarget);

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 bg-slate-800/80 text-slate-200';

    const effectiveIsOwner = Boolean(isOwner && !isPublicFacilityMode);
    const activeWinner = isActiveFeaturedWinner(featuredConfig) ? featuredConfig.winner : null;

    const destinationBlock = hasDestination
      ? `
      <div class="space-y-3 rounded-2xl border border-slate-700/80 bg-slate-800/60 p-4">
        <div class="space-y-1">
          <div class="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
            Tujuan Terhubung
          </div>
          <div class="text-base font-bold text-white">
            ${escapeHtml(cleanLabel || (localSlug ? `Rumah "${localSlug}"` : 'Rumah Memori Berikutnya'))}
          </div>
          <p class="truncate font-mono text-[11px] text-slate-400">${escapeHtml(cleanTarget)}</p>
        </div>

        ${
          localSlug
            ? `<button
                id="btn-fly-local-house"
                type="button"
                class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
              >
                <span>🚀</span>
                <span>Terbang ke Rumah Ini</span>
              </button>`
            : `<a
                href="${escapeHtml(cleanTarget)}"
                target="_blank"
                rel="noopener noreferrer"
                class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
              >
                <span>🚀</span>
                <span>Terbang ke Rumah Ini ↗</span>
              </a>`
        }
      </div>`
      : `
      <div class="space-y-3.5 rounded-2xl border border-slate-700/70 bg-slate-800/50 p-4 text-center">
        <p class="text-xs italic leading-relaxed text-slate-300">
          ${escapeHtml(meta.quote)}
        </p>
        <p class="text-[11px] text-slate-400">
          ${
            effectiveIsOwner
              ? 'Portal langit ini belum dihubungkan. Isi formulir di bawah untuk menautkan rumah berikutnya.'
              : isPublicFacilityMode
                ? 'Terbang langsung dari fasilitas publik menuju Juara Siklus, Rumah Publik Acak, atau Jelajah Nusantara:'
                : 'Pemilik belum menautkan rumah tujuan pada benda langit ini.'
          }
        </p>
        <div class="flex flex-col gap-2">
          ${
            activeWinner
              ? `<button
                  id="btn-langit-visit-winner"
                  type="button"
                  data-winner-slug="${escapeHtml(activeWinner.houseSlug)}"
                  class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99]"
                >
                  <span>🏆</span>
                  <span class="truncate">Juara Siklus: ${escapeHtml(activeWinner.houseName || activeWinner.houseSlug)}</span>
                </button>`
              : ''
          }
          <div class="grid ${isPublicFacilityMode || activeWinner ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
            ${
              isPublicFacilityMode || activeWinner
                ? `<button
                    id="btn-langit-random-house"
                    type="button"
                    ${isPickingRandom ? 'disabled' : ''}
                    class="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/25 active:scale-95 disabled:opacity-60"
                  >
                    <span>🎲</span>
                    <span>${isPickingRandom ? 'Mencari...' : 'Rumah Acak'}</span>
                  </button>`
                : ''
            }
            <button
              id="btn-shortcut-jelajah"
              type="button"
              class="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 active:scale-95"
            >
              <span>🌐</span>
              <span>Jelajah Publik</span>
            </button>
          </div>
          ${
            isPublicFacilityMode && typeof onOpenNusantara === 'function'
              ? `<button
                  id="btn-langit-open-nusantara"
                  type="button"
                  class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-teal-400/45 bg-teal-500/15 px-3.5 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/25 active:scale-95"
                >
                  <span>🗺️</span>
                  <span>Buka Peta Nusantara</span>
                </button>`
              : ''
          }
        </div>
      </div>`;

    const spaceDemoShortcutMarkup =
      typeof onVisitDemoTheme === 'function'
        ? `
      <div class="rounded-2xl border border-indigo-400/35 bg-indigo-950/35 p-3">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0 space-y-0.5">
            <div class="text-[11px] font-bold text-indigo-200">
              🚀 Destinasi Orbit Instan (Tanpa Login)
            </div>
            <p class="text-[11px] leading-snug text-slate-300">
              Cicipi tema baru Kubah Observatorium Bulan &amp; interior Stasiun Orbit.
            </p>
          </div>
          <button
            id="btn-langit-demo-space"
            type="button"
            class="shrink-0 cursor-pointer rounded-xl border border-indigo-400/50 bg-indigo-500/25 px-3.5 py-2 text-xs font-bold text-indigo-100 transition hover:bg-indigo-500/35 active:scale-95"
          >
            🚀 Demo Stasiun Luar Angkasa
          </button>
        </div>
      </div>`
        : '';

    const ownerFormMarkup = effectiveIsOwner
      ? `
      <section class="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/60">
        <button
          id="btn-toggle-owner-langit-form"
          type="button"
          aria-expanded="${isOwnerFormExpanded}"
          aria-controls="form-portal-langit"
          class="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-slate-800/60"
        >
          <span class="flex items-center gap-2 text-xs font-bold text-amber-300">
            <span aria-hidden="true">⚙</span>
            <span>Atur Portal Next House</span>
          </span>
          <span class="flex items-center gap-2 text-[10px] text-slate-400">
            <span class="hidden sm:inline">https:// atau /?rumah=slug</span>
            <span class="rounded-md border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] text-amber-200" aria-hidden="true">${
              isOwnerFormExpanded ? '▴' : '▾'
            }</span>
          </span>
        </button>
        ${
          isOwnerFormExpanded
            ? `<form id="form-portal-langit" class="space-y-2.5 border-t border-slate-800 px-3.5 py-3" novalidate>
                <div class="text-[10px] text-slate-400">
                  Isi URL <code class="text-sky-300">https://</code> atau <code class="text-sky-300">/?rumah=slug</code> • Kosongkan tujuan untuk melepas tautan.
                </div>

                <div class="space-y-2">
                  <input
                    name="label"
                    type="text"
                    maxlength="${LIMITS.maxHouseNameLength}"
                    value="${escapeHtml(cleanLabel)}"
                    placeholder="Label tujuan (misal: Rumah Sahabat / Perpustakaan)"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  />
                  <input
                    name="target"
                    type="text"
                    maxlength="${LIMITS.maxUrlLength}"
                    value="${escapeHtml(cleanTarget)}"
                    placeholder="/?rumah=slug-tujuan atau https://..."
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-sky-200 placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  />
                </div>

                <div class="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    id="btn-save-portal-langit"
                    type="submit"
                    class="shrink-0 cursor-pointer rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:opacity-60"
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
                ${meta.emoji} Portal Benda Langit
              </span>
              ${
                effectiveIsOwner
                  ? '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">Mode Edit</span>'
                  : isPublicFacilityMode
                    ? '<span class="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">Jelajah Publik</span>'
                    : ''
              }
            </div>
            <h2 id="modal-langit-title" class="truncate text-lg font-bold tracking-tight text-white">
              ${escapeHtml(cleanLabel || meta.defaultTitle)}
            </h2>
          </div>
          <button
            type="button"
            data-close-langit
            aria-label="Tutup portal langit"
            class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-langit-body
          class="modal-landscape-body modal-scroll-body flex-1 min-h-0 space-y-3 overflow-y-auto overscroll-contain px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${destinationBlock}
          ${spaceDemoShortcutMarkup}
          ${
            feedbackMsg
              ? `<p class="rounded-xl border px-3 py-2 text-xs ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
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
                  : 'Mode Baca (Read-Only)'
            }
          </span>
          <button
            type="button"
            data-close-langit
            class="shrink-0 cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-langit]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelector('#btn-fly-local-house')?.addEventListener('click', () => {
      if (!localSlug) return;
      dialog.close();
      onVisitSlug(localSlug);
    });

    dialog.querySelector('#btn-shortcut-jelajah')?.addEventListener('click', () => {
      dialog.close();
      onOpenJelajah();
    });

    dialog.querySelector('#btn-langit-visit-winner')?.addEventListener('click', (e) => {
      const winnerSlug = e.currentTarget?.getAttribute('data-winner-slug');
      if (!winnerSlug) return;
      dialog.close();
      onVisitSlug(winnerSlug);
    });

    dialog.querySelector('#btn-langit-open-nusantara')?.addEventListener('click', () => {
      dialog.close();
      onOpenNusantara?.();
    });

    dialog.querySelector('#btn-langit-demo-space')?.addEventListener('click', () => {
      dialog.close();
      onVisitDemoTheme?.('luar-angkasa');
    });

    dialog.querySelector('#btn-langit-random-house')?.addEventListener('click', async () => {
      if (isPickingRandom) return;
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
        dialog.close();
        onOpenJelajah();
      } catch {
        dialog.close();
        onOpenJelajah();
      } finally {
        isPickingRandom = false;
      }
    });

    if (effectiveIsOwner) {
      dialog.querySelector('#btn-toggle-owner-langit-form')?.addEventListener('click', () => {
        isOwnerFormExpanded = !isOwnerFormExpanded;
        render();
        if (isOwnerFormExpanded) {
          const bodyWrap = dialog.querySelector('[data-langit-body]');
          if (bodyWrap) {
            bodyWrap.scrollTop = bodyWrap.scrollHeight;
          }
        }
      });
    }

    if (effectiveIsOwner && onSavePortal && isOwnerFormExpanded) {
      const form = dialog.querySelector('#form-portal-langit');
      const saveBtn = dialog.querySelector('#btn-save-portal-langit');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const label = String(formData.get('label') || '').trim();
        const rawTarget = String(formData.get('target') || '').trim();

        if (label.length > LIMITS.maxHouseNameLength) {
          feedbackMsg = `Label maksimal ${LIMITS.maxHouseNameLength} karakter.`;
          feedbackTone = 'error';
          render();
          return;
        }

        const targetCheck = validatePortalTarget(rawTarget);
        if (!targetCheck.ok) {
          feedbackMsg = targetCheck.error;
          feedbackTone = 'error';
          render();
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Memeriksa...';
        }

        try {
          let verifiedTarget = targetCheck.value;
          if (targetCheck.kind === 'https') {
            const serverCheck = await verifyLinkWithServer(verifiedTarget);
            if (!serverCheck.ok) {
              feedbackMsg = serverCheck.error || 'URL tujuan ditolak pemeriksaan keamanan.';
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedTarget = serverCheck.url || verifiedTarget;
          }

          if (saveBtn) {
            saveBtn.textContent = 'Menyimpan...';
          }

          activeHouse = await onSavePortal(portalId, {
            label,
            target: verifiedTarget,
          });
          feedbackMsg = verifiedTarget
            ? 'Portal benda langit berhasil disimpan!'
            : 'Tautan portal benda langit berhasil dikosongkan.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan portal benda langit.';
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

export function closeModalLangit() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalLangitOpen() {
  return Boolean(dialogEl?.open);
}
