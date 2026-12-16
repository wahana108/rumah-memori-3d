/**
 * Komponen Dialog Konfirmasi Hapus Universal (Anti Salah Tekan) — Rumah Memori 3D (Fase v1.8c).
 *
 * Prinsip Desain:
 * - Menggunakan elemen `<dialog>` top-layer native + Tailwind (TIDAK menggunakan `window.confirm()`,
 *   sehingga tidak membatalkan mode Fullscreen di browser PC maupun HP).
 * - Selalu tampil di atas modal lain yang sedang terbuka (karena dipanggil `.showModal()` terakhir).
 * - Ramah layar HP portrait & landscape, mendukung `Escape` dan klik backdrop untuk batal.
 * - Terdeteksi oleh `isModalOpen()` via `isModalConfirmOpen()` agar WebGL Smart Eco otomatis jeda.
 * - Mengembalikan `Promise<boolean>` yang aman bahkan bila dipanggil beruntun.
 */

let dialogEl = null;
let activeResolve = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveCurrent(result) {
  const resolver = activeResolve;
  activeResolve = null;
  if (dialogEl?.open) {
    dialogEl.close();
  }
  if (typeof resolver === 'function') {
    resolver(Boolean(result));
  }
}

function ensureConfirmDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-confirm-delete';
  dialogEl.setAttribute('aria-labelledby', 'modal-confirm-title');
  dialogEl.setAttribute('aria-describedby', 'modal-confirm-message');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-rose-500/45 bg-slate-900/98 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      resolveCurrent(false);
    }
  });

  dialogEl.addEventListener('cancel', (e) => {
    e.preventDefault();
    resolveCurrent(false);
  });

  dialogEl.addEventListener('close', () => {
    if (activeResolve) {
      const resolver = activeResolve;
      activeResolve = null;
      resolver(false);
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Menampilkan dialog konfirmasi hapus universal dan mengembalikan `Promise<boolean>`.
 *
 * @param {object} options
 * @param {string} [options.title='Konfirmasi Hapus']
 * @param {string} [options.message]
 * @param {string} [options.itemLabel] Nama/judul item yang akan dihapus (ditampilkan tegas di pesan)
 * @param {string} [options.confirmText='Ya, Hapus']
 * @param {string} [options.cancelText='Batal']
 * @param {'danger' | 'warning'} [options.tone='danger']
 * @returns {Promise<boolean>}
 */
export function confirmDeleteAction({
  title = 'Konfirmasi Hapus',
  message = '',
  itemLabel = '',
  confirmText = 'Ya, Hapus',
  cancelText = 'Batal',
  tone = 'danger',
} = {}) {
  // Jika masih ada konfirmasi sebelumnya yang terbuka, batalkan yang lama secara aman
  if (activeResolve) {
    resolveCurrent(false);
  }

  const dialog = ensureConfirmDialog();
  const isWarning = tone === 'warning';
  const cleanLabel = String(itemLabel || '').replace(/\s+/g, ' ').trim();
  const displayMessage =
    String(message || '').trim() ||
    (cleanLabel
      ? `Yakin ingin menghapus "${cleanLabel}"? Tindakan ini tidak dapat dibatalkan.`
      : 'Yakin ingin menghapus item ini? Tindakan ini tidak dapat dibatalkan.');

  dialog.classList.remove('border-rose-500/45', 'border-amber-400/50');
  dialog.classList.add(isWarning ? 'border-amber-400/50' : 'border-rose-500/45');

  const iconBgClass = isWarning
    ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
    : 'border-rose-500/40 bg-rose-500/15 text-rose-300';
  const confirmBtnClass = isWarning
    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 focus:ring-amber-300'
    : 'bg-rose-500 text-white hover:bg-rose-400 focus:ring-rose-400';

  dialog.innerHTML = `
    <div class="modal-landscape-shell flex max-h-[88dvh] flex-col overflow-hidden">
      <header class="flex shrink-0 items-start gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4">
        <span
          class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-base ${iconBgClass}"
          aria-hidden="true"
        >
          ${isWarning ? '⚠️' : '🗑️'}
        </span>
        <div class="min-w-0 flex-1">
          <h2 id="modal-confirm-title" class="text-sm font-bold tracking-tight text-white sm:text-base">
            ${escapeHtml(title)}
          </h2>
          ${
            cleanLabel
              ? `<p class="mt-1 truncate rounded-lg border border-slate-700/80 bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-amber-200" title="${escapeHtml(cleanLabel)}">
                  ${escapeHtml(cleanLabel)}
                </p>`
              : ''
          }
        </div>
        <button
          type="button"
          data-confirm-cancel
          aria-label="Batal"
          class="shrink-0 cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          ✕
        </button>
      </header>

      <div class="modal-scroll-body flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4">
        <p id="modal-confirm-message" class="text-xs leading-relaxed text-slate-200 sm:text-[13px]">
          ${escapeHtml(displayMessage)}
        </p>
      </div>

      <footer class="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/65 px-4 py-3 sm:px-5">
        <button
          id="btn-confirm-cancel"
          type="button"
          data-confirm-cancel
          class="min-h-10 cursor-pointer rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white active:scale-95 focus:outline-none focus:ring-2 focus:ring-slate-400"
        >
          ${escapeHtml(cancelText)}
        </button>
        <button
          id="btn-confirm-ok"
          type="button"
          class="min-h-10 cursor-pointer rounded-xl px-4 py-2 text-xs font-bold shadow-md transition active:scale-95 focus:outline-none focus:ring-2 ${confirmBtnClass}"
        >
          ${escapeHtml(confirmText)}
        </button>
      </footer>
    </div>
  `;

  return new Promise((resolve) => {
    activeResolve = resolve;

    dialog.querySelectorAll('[data-confirm-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => resolveCurrent(false), { once: true });
    });

    dialog.querySelector('#btn-confirm-ok')?.addEventListener(
      'click',
      () => resolveCurrent(true),
      { once: true }
    );

    if (!dialog.open) {
      dialog.showModal();
    }

    // Fokus default ke tombol Batal agar aman terhadap tekanan Enter tidak sengaja
    dialog.querySelector('#btn-confirm-cancel')?.focus();
  });
}

export function isModalConfirmOpen() {
  return Boolean(dialogEl?.open);
}
