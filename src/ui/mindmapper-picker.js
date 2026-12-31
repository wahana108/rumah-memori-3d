/**
 * Pemilih tautan opsional dari katalog publik Mindmapper.
 *
 * Judul dirender sebagai teks biasa (textContent), bukan innerHTML.
 * Jika katalog gagal diambil, pemilih menampilkan catatan tenang dan
 * formulir tautan manual tetap bisa dipakai.
 */

import { LIMITS } from '../config/limits.js';
import {
  clipMindmapperTitle,
  loadMindmapperCatalog,
  normalizeMindmapperUrl,
} from '../config/mindmapper-catalog.js';

const UNAVAILABLE_NOTE = 'Katalog Mindmapper belum tersedia. Isi tautan secara manual.';

let pickerDialog = null;
let activeRequestId = 0;
let currentItems = [];
let currentOnPick = null;
let currentMaxTitleLength = LIMITS.maxTitleLength;

function ensurePickerDialog() {
  if (pickerDialog) return pickerDialog;

  pickerDialog = document.createElement('dialog');
  pickerDialog.id = 'modal-mindmapper-picker';
  pickerDialog.setAttribute('aria-labelledby', 'modal-mindmapper-picker-title');
  pickerDialog.className =
    'm-auto w-[calc(100%-1.5rem)] max-w-md rounded-2xl border border-violet-400/40 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  pickerDialog.addEventListener('click', (event) => {
    if (event.target === pickerDialog) {
      pickerDialog.close();
    }
  });

  pickerDialog.addEventListener('close', () => {
    currentOnPick = null;
    currentItems = [];
  });

  document.body.appendChild(pickerDialog);
  return pickerDialog;
}

function setStatus(dialog, message) {
  const statusEl = dialog.querySelector('[data-mm-picker-status]');
  if (!statusEl) return;
  statusEl.textContent = message || '';
}

function renderItemList(dialog, query) {
  const listEl = dialog.querySelector('[data-mm-picker-list]');
  if (!listEl) return;

  listEl.replaceChildren();
  const q = String(query || '')
    .trim()
    .toLowerCase();
  const filtered = q
    ? currentItems.filter((item) => item.title.toLowerCase().includes(q))
    : currentItems;

  if (!filtered.length) {
    const empty = document.createElement('li');
    empty.className =
      'rounded-lg border border-dashed border-slate-700 px-2.5 py-3 text-center text-[11px] text-slate-400';
    empty.textContent = currentItems.length
      ? 'Tidak ada log yang cocok dengan pencarian.'
      : 'Belum ada log publik di katalog.';
    listEl.appendChild(empty);
    return;
  }

  filtered.forEach((item) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      'flex w-full cursor-pointer flex-col gap-0.5 rounded-lg border border-white/10 bg-slate-950/75 px-2.5 py-2 text-left transition hover:border-violet-400/50 hover:bg-violet-500/10';
    button.setAttribute('data-mm-item-id', item.id);

    const titleEl = document.createElement('span');
    titleEl.className = 'text-xs font-semibold text-white';
    titleEl.textContent = item.title;

    const urlEl = document.createElement('span');
    urlEl.className = 'truncate font-mono text-[10px] text-violet-200/80';
    urlEl.textContent = item.url;

    button.appendChild(titleEl);
    button.appendChild(urlEl);
    button.addEventListener('click', () => {
      if (typeof currentOnPick === 'function') {
        currentOnPick({
          id: item.id,
          title: clipMindmapperTitle(item.title, currentMaxTitleLength),
          url: normalizeMindmapperUrl(item.url),
        });
      }
      dialog.close();
    });

    li.appendChild(button);
    listEl.appendChild(li);
  });
}

function renderPickerShell(dialog) {
  dialog.innerHTML = `
    <div class="flex max-h-[86dvh] flex-col">
      <header class="flex items-start justify-between gap-3 border-b border-slate-800 px-4 py-3.5">
        <div class="min-w-0 space-y-1">
          <h2 id="modal-mindmapper-picker-title" class="text-sm font-bold text-white">
            Pilih dari Mindmapper
          </h2>
          <p class="text-[11px] leading-relaxed text-slate-400">
            Hanya log publik. Tautan privat tetap ditempel manual.
          </p>
        </div>
        <button
          type="button"
          data-mm-picker-close
          aria-label="Tutup pemilih Mindmapper"
          class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          ✕
        </button>
      </header>
      <div class="space-y-2 overflow-y-auto px-4 py-3">
        <input
          type="search"
          data-mm-picker-search
          placeholder="Cari judul log..."
          autocomplete="off"
          class="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30"
        />
        <p data-mm-picker-status class="text-[11px] text-slate-400" role="status" aria-live="polite"></p>
        <ul data-mm-picker-list class="max-h-64 space-y-1 overflow-y-auto pr-0.5"></ul>
      </div>
    </div>
  `;

  dialog.querySelector('[data-mm-picker-close]')?.addEventListener('click', () => {
    dialog.close();
  });

  dialog.querySelector('[data-mm-picker-search]')?.addEventListener('input', (event) => {
    renderItemList(dialog, event.target.value);
  });
}

/**
 * Membuka kotak pencarian katalog. Katalog baru diambil saat fungsi ini dipanggil.
 * @param {object} options
 * @param {(item: { id: string, title: string, url: string }) => void} options.onPick
 * @param {number} [options.maxTitleLength]
 * @param {() => void} [options.onUnavailable]
 */
export async function openMindmapperPicker({
  onPick,
  maxTitleLength = LIMITS.maxTitleLength,
  onUnavailable = null,
} = {}) {
  const dialog = ensurePickerDialog();
  const requestId = ++activeRequestId;
  currentOnPick = typeof onPick === 'function' ? onPick : null;
  currentMaxTitleLength = maxTitleLength;
  currentItems = [];

  renderPickerShell(dialog);
  setStatus(dialog, 'Memuat katalog...');
  renderItemList(dialog, '');

  if (!dialog.open) {
    dialog.showModal();
  }

  const result = await loadMindmapperCatalog();
  if (requestId !== activeRequestId || !dialog.open) return;

  if (!result.ok) {
    setStatus(dialog, UNAVAILABLE_NOTE);
    const listEl = dialog.querySelector('[data-mm-picker-list]');
    listEl?.replaceChildren();
    if (typeof onUnavailable === 'function') onUnavailable();
    return;
  }

  currentItems = Array.isArray(result.items) ? result.items : [];
  setStatus(
    dialog,
    currentItems.length
      ? `${currentItems.length} log publik. Ketik judul untuk mencari.`
      : 'Katalog Mindmapper belum tersedia. Isi tautan secara manual.'
  );
  renderItemList(dialog, dialog.querySelector('[data-mm-picker-search]')?.value || '');
  dialog.querySelector('[data-mm-picker-search]')?.focus();
}

/**
 * Markup tombol pemilih. Tidak memuat data katalog.
 * @param {string} prefix
 * @param {{ titleSelector?: string, urlSelector: string, maxTitleLength?: number }} fields
 * @returns {string}
 */
export function mindmapperPickerTriggerMarkup(
  prefix,
  { titleSelector = '', urlSelector, maxTitleLength = LIMITS.maxTitleLength } = {}
) {
  const safePrefix = String(prefix || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  return `
    <div
      class="flex flex-wrap items-center gap-2"
      data-mm-picker="${safePrefix}"
      data-mm-title="${titleSelector}"
      data-mm-url="${urlSelector}"
      data-mm-max-title="${Number(maxTitleLength) || LIMITS.maxTitleLength}"
    >
      <button
        type="button"
        data-mm-open="${safePrefix}"
        class="cursor-pointer rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-violet-100 transition hover:bg-violet-500/25 active:scale-[0.99]"
      >
        🧠 Pilih dari Mindmapper
      </button>
      <span data-mm-note="${safePrefix}" class="hidden text-[10px] leading-snug text-slate-400"></span>
    </div>`;
}

function fillField(input, value) {
  if (!input) return;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * Mengikat tombol pemilih di dalam root (dialog rak / gerbang).
 * Dipanggil ulang setiap kali modal induk merender ulang isinya.
 * @param {ParentNode} root
 */
export function bindMindmapperPickerTriggers(root) {
  if (!root) return;

  root.querySelectorAll('[data-mm-open]').forEach((button) => {
    button.addEventListener('click', () => {
      const prefix = button.getAttribute('data-mm-open') || '';
      const wrap = root.querySelector(`[data-mm-picker="${prefix}"]`);
      if (!wrap) return;

      const titleSelector = wrap.getAttribute('data-mm-title') || '';
      const urlSelector = wrap.getAttribute('data-mm-url') || '';
      const maxTitleLength = Number(wrap.getAttribute('data-mm-max-title')) || LIMITS.maxTitleLength;
      const titleInput = titleSelector ? root.querySelector(titleSelector) : null;
      const urlInput = urlSelector ? root.querySelector(urlSelector) : null;
      const noteEl = wrap.querySelector(`[data-mm-note="${prefix}"]`);

      openMindmapperPicker({
        maxTitleLength,
        onUnavailable() {
          if (!noteEl) return;
          noteEl.textContent = UNAVAILABLE_NOTE;
          noteEl.classList.remove('hidden');
        },
        onPick(item) {
          if (titleInput) fillField(titleInput, item.title);
          if (urlInput) fillField(urlInput, item.url);
          if (noteEl) {
            noteEl.textContent = '';
            noteEl.classList.add('hidden');
          }
          urlInput?.focus();
        },
      });
    });
  });
}
