/**
 * Panel Personalisasi Ringan Khusus Pemilik (`Atur Tampilan`).
 *
 * Fitur:
 * - Input Nama / Topik Rumah (dibatasi `LIMITS.maxHouseNameLength` = 40 karakter)
 * - Grid pilihan cepat Emblem Emoji kurasi (tanpa upload gambar)
 * - Pilihan preset Warna Tembok dan Warna Langit yang estetik
 * - Tombol "Reset ke Otomatis" (mengembalikan tema deterministik berbasis hash ID)
 * - Menyimpan `nama` & `tema` ke dokumen Firestore `rumah_users` dan langsung
 *   memperbarui tampilan 3D + HUD secara real-time.
 */

import { LIMITS } from '../config/limits.js';
import {
  EMBLEM_PRESETS,
  SKY_PALETTE,
  WALL_PALETTE,
  generateAutoIdentity,
  resolveHouseIdentity,
} from '../engine/identity.js';

let dialogEl = null;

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
  dialogEl.id = 'modal-tema';
  dialogEl.setAttribute('aria-labelledby', 'modal-tema-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-amber-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal Atur Tampilan khusus pemilik rumah.
 * @param {object} options
 * @param {object} options.house
 * @param {(payload: { nama: string, tema: { warnaTembok: string, warnaLangit: string, emblemEmoji: string } }) => Promise<object>} options.onSaveTema
 */
export function openModalTema({ house, onSaveTema }) {
  if (!house || house.isDemo) return;

  const dialog = ensureDialog();
  const initial = resolveHouseIdentity(house);

  let selectedNama = initial.nama;
  let selectedEmblem = initial.emblemEmoji;
  let selectedWall = initial.warnaTembok;
  let selectedSky = initial.warnaLangit;
  let errorMsg = '';
  let isSaving = false;

  function render() {
    const emojiButtons = EMBLEM_PRESETS.map((emoji) => {
      const active = emoji === selectedEmblem;
      return `
        <button
          type="button"
          data-pick-emoji="${escapeHtml(emoji)}"
          aria-pressed="${active}"
          class="flex h-11 cursor-pointer items-center justify-center rounded-xl border text-xl transition active:scale-95 ${
            active
              ? 'border-amber-400 bg-amber-500/20 shadow-md ring-2 ring-amber-400/40'
              : 'border-slate-700/80 bg-slate-800/70 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          ${escapeHtml(emoji)}
        </button>`;
    }).join('');

    const wallButtons = WALL_PALETTE.map((item) => {
      const active = item.hex.toLowerCase() === selectedWall.toLowerCase();
      return `
        <button
          type="button"
          data-pick-wall="${item.hex}"
          aria-pressed="${active}"
          title="${escapeHtml(item.label)}"
          class="flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition active:scale-95 ${
            active
              ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span
            class="h-5 w-5 shrink-0 rounded-full border border-slate-950/40 shadow-inner"
            style="background-color: ${item.hex};"
          ></span>
          <span class="truncate text-[11px] font-medium">${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    const skyButtons = SKY_PALETTE.map((item) => {
      const active = item.hex.toLowerCase() === selectedSky.toLowerCase();
      return `
        <button
          type="button"
          data-pick-sky="${item.hex}"
          aria-pressed="${active}"
          title="${escapeHtml(item.label)}"
          class="flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition active:scale-95 ${
            active
              ? 'border-sky-400 bg-sky-500/15 text-white ring-2 ring-sky-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span
            class="h-5 w-5 shrink-0 rounded-full border border-slate-950/40 shadow-inner"
            style="background-color: ${item.hex};"
          ></span>
          <span class="truncate text-[11px] font-medium">${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    dialog.innerHTML = `
      <form id="form-atur-tampilan" class="flex max-h-[88dvh] flex-col" novalidate>
        <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <span class="inline-block rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
              Personalisasi Ringan • Zero-Upload
            </span>
            <h2 id="modal-tema-title" class="text-lg font-bold tracking-tight text-white">
              Atur Tampilan Rumah
            </h2>
            <p class="text-xs text-slate-400">
              Ubah nama/topik, emblem emoji, warna tembok, dan suasana langit rumah Anda.
            </p>
          </div>
          <button
            type="button"
            data-close-tema
            aria-label="Tutup panel atur tampilan"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="space-y-4 overflow-y-auto px-5 py-4">
          <!-- Pratinjau mini identitas rumah -->
          <div
            class="flex items-center gap-3.5 rounded-2xl border border-slate-700/80 p-3.5 shadow-inner"
            style="background: linear-gradient(135deg, ${selectedSky}33, #0f172a 65%);"
          >
            <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-400/60 bg-slate-900/90 text-3xl shadow-md">
              <span id="preview-tema-emoji">${escapeHtml(selectedEmblem)}</span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Pratinjau Papan Rumah
              </div>
              <div id="preview-tema-nama" class="truncate text-base font-bold text-white">
                ${escapeHtml(selectedNama || 'Rumah Memori 3D')}
              </div>
              <div class="mt-1 flex items-center gap-2 text-[11px] text-slate-300">
                <span class="inline-flex items-center gap-1">
                  <span class="h-3 w-3 rounded-full border border-white/30" style="background-color: ${selectedWall};"></span>
                  Tembok
                </span>
                <span class="inline-flex items-center gap-1">
                  <span class="h-3 w-3 rounded-full border border-white/30" style="background-color: ${selectedSky};"></span>
                  Langit
                </span>
              </div>
            </div>
          </div>

          <!-- Input Nama / Topik Rumah -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <label for="input-tema-nama" class="text-xs font-semibold text-slate-200">
                Nama / Topik Rumah
              </label>
              <span id="nama-char-count" class="text-[11px] text-slate-400">
                ${selectedNama.length} / ${LIMITS.maxHouseNameLength}
              </span>
            </div>
            <input
              id="input-tema-nama"
              name="nama"
              type="text"
              required
              maxlength="${LIMITS.maxHouseNameLength}"
              value="${escapeHtml(selectedNama)}"
              placeholder="Contoh: Rumah Riset Sains"
              class="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
          </div>

          <!-- Pilihan Emblem Emoji -->
          <div class="space-y-2">
            <div class="text-xs font-semibold text-slate-200">Emblem Emoji</div>
            <div class="grid grid-cols-6 gap-2">
              ${emojiButtons}
            </div>
          </div>

          <!-- Pilihan Warna Tembok -->
          <div class="space-y-2">
            <div class="text-xs font-semibold text-slate-200">Warna Tembok Rumah</div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              ${wallButtons}
            </div>
          </div>

          <!-- Pilihan Warna Langit -->
          <div class="space-y-2">
            <div class="text-xs font-semibold text-slate-200">Suasana Langit</div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
              ${skyButtons}
            </div>
          </div>

          ${
            errorMsg
              ? `<p class="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200" role="alert">${escapeHtml(errorMsg)}</p>`
              : ''
          }
        </div>

        <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <button
            id="btn-reset-auto-tema"
            type="button"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ↺ Tema Otomatis
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              data-close-tema
              class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              id="btn-save-tema"
              type="submit"
              ${isSaving ? 'disabled' : ''}
              class="cursor-pointer rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              ${isSaving ? 'Menyimpan...' : 'Simpan Tampilan'}
            </button>
          </div>
        </footer>
      </form>
    `;

    const namaInput = dialog.querySelector('#input-tema-nama');
    const charCount = dialog.querySelector('#nama-char-count');
    const previewNama = dialog.querySelector('#preview-tema-nama');

    namaInput?.addEventListener('input', () => {
      selectedNama = namaInput.value;
      if (charCount) {
        charCount.textContent = `${selectedNama.length} / ${LIMITS.maxHouseNameLength}`;
      }
      if (previewNama) {
        previewNama.textContent = selectedNama.trim() || 'Rumah Memori 3D';
      }
    });

    dialog.querySelectorAll('[data-pick-emoji]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedEmblem = btn.getAttribute('data-pick-emoji') || selectedEmblem;
        errorMsg = '';
        render();
      });
    });

    dialog.querySelectorAll('[data-pick-wall]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedWall = btn.getAttribute('data-pick-wall') || selectedWall;
        errorMsg = '';
        render();
      });
    });

    dialog.querySelectorAll('[data-pick-sky]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSky = btn.getAttribute('data-pick-sky') || selectedSky;
        errorMsg = '';
        render();
      });
    });

    dialog.querySelector('#btn-reset-auto-tema')?.addEventListener('click', () => {
      const auto = generateAutoIdentity(house.slug || house.ownerId || 'demo');
      selectedWall = auto.warnaTembok;
      selectedSky = auto.warnaLangit;
      selectedEmblem = auto.emblemEmoji;
      errorMsg = '';
      render();
    });

    dialog.querySelectorAll('[data-close-tema]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelector('#form-atur-tampilan')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cleanNama = String(selectedNama || '').trim();
      if (!cleanNama) {
        errorMsg = 'Nama / Topik rumah wajib diisi.';
        render();
        return;
      }
      if (cleanNama.length > LIMITS.maxHouseNameLength) {
        errorMsg = `Nama / Topik rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`;
        render();
        return;
      }

      isSaving = true;
      errorMsg = '';
      render();

      try {
        await onSaveTema({
          nama: cleanNama,
          tema: {
            warnaTembok: selectedWall,
            warnaLangit: selectedSky,
            emblemEmoji: selectedEmblem,
          },
        });
        dialog.close();
      } catch (err) {
        isSaving = false;
        errorMsg = err?.message || 'Gagal menyimpan tampilan ke Firestore.';
        render();
      }
    });
  }

  render();

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function closeModalTema() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalTemaOpen() {
  return Boolean(dialogEl?.open);
}
