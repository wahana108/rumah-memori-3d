/**
 * Modal UI Pop-up Portal Eksternal saat Pintu Gerbang diklik.
 *
 * - Pengunjung / Demo (`isOwner === false`): Membuka URL portal MindMapper /
 *   Google Maps yang disetel pemilik (atau menampilkan simulasi jika belum diisi).
 * - Pemilik (`isOwner === true`): Menampilkan form singkat untuk mengatur &
 *   menyimpan URL portal eksternal (wajib `https://`) ke Firestore.
 */

import { LIMITS } from '../config/limits.js';
import { validateHttpsUrl, verifyLinkWithServer } from '../config/rumah-store.js';
import {
  bindMindmapperPickerTriggers,
  mindmapperPickerTriggerMarkup,
} from './mindmapper-picker.js';
import { normalizeMindmapperUrl } from '../config/mindmapper-catalog.js';

let dialogEl = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSafeHref(url) {
  const check = validateHttpsUrl(url, { allowEmpty: true });
  return check.ok && check.value ? normalizeMindmapperUrl(check.value) : '';
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-gerbang';
  dialogEl.setAttribute('aria-labelledby', 'modal-gerbang-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-sky-500/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal Gerbang Portal Eksternal.
 * @param {object} options
 * @param {object} options.house
 * @param {boolean} options.isOwner
 * @param {(payload: { mindmapperUrl: string, mapsUrl: string }) => Promise<object>} [options.onSaveGerbang]
 */
export function openModalGerbang({ house, isOwner = false, onSaveGerbang = null } = {}) {
  const dialog = ensureDialog();
  let activeHouse = house;
  let feedbackMsg = '';
  let feedbackTone = 'info';

  function render() {
    const mindmapperHref = getSafeHref(activeHouse?.gerbang?.mindmapperUrl);
    const mapsHref = getSafeHref(activeHouse?.gerbang?.mapsUrl);

    const mindmapperBtn = mindmapperHref
      ? `<a
          href="${escapeHtml(mindmapperHref)}"
          target="_blank"
          rel="noopener noreferrer"
          class="flex w-full items-center justify-between gap-3 rounded-xl border border-sky-500/50 bg-sky-500/15 px-4 py-3 text-left transition hover:bg-sky-500/25 active:scale-[0.99]"
        >
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white">Kembali ke MindMapper</div>
            <div class="truncate font-mono text-[11px] text-sky-200/80">${escapeHtml(mindmapperHref)}</div>
          </div>
          <span class="shrink-0 text-base text-sky-300" aria-hidden="true">↗</span>
        </a>`
      : `<button
          type="button"
          id="btn-sim-mindmapper"
          class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-3 text-left transition hover:bg-sky-500/25 active:scale-[0.99]"
        >
          <div>
            <div class="text-sm font-semibold text-white">Kembali ke MindMapper</div>
            <div class="text-xs text-sky-200/80">
              ${activeHouse?.isDemo ? 'Simulasi portal menuju papan peta pikiran utama' : 'Tautan MindMapper belum diatur pemilik'}
            </div>
          </div>
          <span class="text-base text-sky-300" aria-hidden="true">→</span>
        </button>`;

    const mapsBtn = mapsHref
      ? `<a
          href="${escapeHtml(mapsHref)}"
          target="_blank"
          rel="noopener noreferrer"
          class="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-4 py-3 text-left transition hover:bg-emerald-500/25 active:scale-[0.99]"
        >
          <div class="min-w-0">
            <div class="text-sm font-semibold text-white">Buka Lokasi di Peta</div>
            <div class="truncate font-mono text-[11px] text-emerald-200/80">${escapeHtml(mapsHref)}</div>
          </div>
          <span class="shrink-0 text-base text-emerald-300" aria-hidden="true">↗</span>
        </a>`
      : `<button
          type="button"
          id="btn-sim-peta"
          class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-left transition hover:bg-emerald-500/25 active:scale-[0.99]"
        >
          <div>
            <div class="text-sm font-semibold text-white">Buka Lokasi di Peta</div>
            <div class="text-xs text-emerald-200/80">
              ${activeHouse?.isDemo ? 'Simulasi portal menuju Google Maps / peta lokasi' : 'Tautan lokasi peta belum diatur pemilik'}
            </div>
          </div>
          <span class="text-base text-emerald-300" aria-hidden="true">↗</span>
        </button>`;

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 bg-slate-800/80 text-slate-200';

    const ownerFormMarkup = isOwner
      ? `
      <form id="form-gerbang-portal" class="space-y-2.5 border-t border-slate-800 bg-slate-950/45 px-5 py-4" novalidate>
        <div class="flex items-center justify-between">
          <h3 class="text-xs font-bold uppercase tracking-wider text-sky-300">
            Atur URL Portal Eksternal
          </h3>
          <span class="text-[11px] text-slate-400">Opsional • Wajib https://</span>
        </div>

        <div class="space-y-2">
          <div>
            <label for="input-portal-mindmapper" class="mb-1 block text-[11px] font-medium text-slate-300">
              URL MindMapper
            </label>
            ${mindmapperPickerTriggerMarkup('gerbang', {
              urlSelector: '#input-portal-mindmapper',
            })}
            <input
              id="input-portal-mindmapper"
              name="mindmapperUrl"
              type="url"
              maxlength="${LIMITS.maxUrlLength}"
              value="${escapeHtml(activeHouse?.gerbang?.mindmapperUrl || '')}"
              placeholder="https://mindmapper.contoh.com/..."
              class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>

          <div>
            <label for="input-portal-maps" class="mb-1 block text-[11px] font-medium text-slate-300">
              URL Google Maps / Peta
            </label>
            <input
              id="input-portal-maps"
              name="mapsUrl"
              type="url"
              maxlength="${LIMITS.maxUrlLength}"
              value="${escapeHtml(activeHouse?.gerbang?.mapsUrl || '')}"
              placeholder="https://maps.google.com/..."
              class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
            />
          </div>
        </div>

        <div class="flex justify-end pt-1">
          <button
            id="btn-save-gerbang"
            type="submit"
            class="cursor-pointer rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400 active:scale-95 disabled:opacity-60"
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
              <span class="inline-block rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                Portal Keluar Eksternal
              </span>
              ${
                isOwner
                  ? '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">Mode Edit</span>'
                  : ''
              }
            </div>
            <h2 id="modal-gerbang-title" class="text-lg font-bold tracking-tight text-white">
              Gerbang Portal Eksternal
            </h2>
            <p class="text-xs text-slate-400">
              Destinasi eksternal yang terhubung dengan ${escapeHtml(activeHouse?.name || 'Rumah Memori 3D')}.
            </p>
          </div>
          <button
            type="button"
            data-close-modal
            aria-label="Tutup jendela gerbang"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="space-y-3 overflow-y-auto px-5 py-4">
          ${mindmapperBtn}
          ${mapsBtn}

          ${
            feedbackMsg
              ? `<div class="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${feedbackClass}" role="status" aria-live="polite">${escapeHtml(feedbackMsg)}</div>`
              : ''
          }
        </div>

        ${ownerFormMarkup}

        <footer class="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <span class="text-[11px] text-slate-400">
            ${isOwner ? 'Mode Pemilik • Tersimpan di Firestore' : activeHouse?.isDemo ? 'Mode Simulasi Demo' : 'Mode Baca (Read-Only)'}
          </span>
          <button
            type="button"
            data-close-modal
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelector('#btn-sim-mindmapper')?.addEventListener('click', () => {
      feedbackMsg = activeHouse?.isDemo
        ? 'Mode Demo: Buat rumah Anda sendiri untuk menyetel tautan MindMapper asli pada gerbang ini.'
        : 'Pemilik rumah belum menyetel tautan MindMapper pada gerbang ini.';
      feedbackTone = 'info';
      render();
    });

    dialog.querySelector('#btn-sim-peta')?.addEventListener('click', () => {
      feedbackMsg = activeHouse?.isDemo
        ? 'Mode Demo: Buat rumah Anda sendiri untuk menyetel tautan Google Maps pada gerbang ini.'
        : 'Pemilik rumah belum menyetel tautan lokasi peta pada gerbang ini.';
      feedbackTone = 'info';
      render();
    });

    if (isOwner && onSaveGerbang) {
      const form = dialog.querySelector('#form-gerbang-portal');
      const saveBtn = dialog.querySelector('#btn-save-gerbang');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const mindmapperUrl = String(formData.get('mindmapperUrl') || '');
        const mapsUrl = String(formData.get('mapsUrl') || '');

        const mmCheck = validateHttpsUrl(mindmapperUrl, { allowEmpty: true });
        if (!mmCheck.ok) {
          feedbackMsg = `URL MindMapper: ${mmCheck.error}`;
          feedbackTone = 'error';
          render();
          return;
        }

        const mapCheck = validateHttpsUrl(mapsUrl, { allowEmpty: true });
        if (!mapCheck.ok) {
          feedbackMsg = `URL Peta: ${mapCheck.error}`;
          feedbackTone = 'error';
          render();
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Memeriksa keamanan...';
        }

        try {
          let verifiedMindmapper = mmCheck.value;
          if (verifiedMindmapper) {
            const serverMm = await verifyLinkWithServer(verifiedMindmapper);
            if (!serverMm.ok) {
              feedbackMsg = `URL MindMapper: ${serverMm.error}`;
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedMindmapper = serverMm.url || verifiedMindmapper;
          }

          let verifiedMaps = mapCheck.value;
          if (verifiedMaps) {
            const serverMaps = await verifyLinkWithServer(verifiedMaps);
            if (!serverMaps.ok) {
              feedbackMsg = `URL Peta: ${serverMaps.error}`;
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedMaps = serverMaps.url || verifiedMaps;
          }

          if (saveBtn) {
            saveBtn.textContent = 'Menyimpan...';
          }

          activeHouse = await onSaveGerbang({
            mindmapperUrl: verifiedMindmapper,
            mapsUrl: verifiedMaps,
          });
          feedbackMsg = 'URL portal gerbang lolos validasi & berhasil diperbarui.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan portal gerbang.';
          feedbackTone = 'error';
          render();
        }
      });
    }

    bindMindmapperPickerTriggers(dialog);

    dialog.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
  }

  render();

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeModalGerbang() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalGerbangOpen() {
  return Boolean(dialogEl?.open);
}
