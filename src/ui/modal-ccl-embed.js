/**
 * Modal Pemutar Iframe CCL + Layar Penuh (Fase v1.5.2).
 *
 * - Memeriksa URL terhadap daftar `allowedEmbedOrigins` pada cache `system_config/ccl_catalog`
 *   (fallback default `https://ccl-gaming-v2.vercel.app`) lewat `isAllowedCclEmbedUrl(url)`.
 * - Bergaya `.hud-glass`, responsif penuh di PC & HP (portrait maupun landscape) dengan
 *   header tipis berisi judul, tombol ⛶ Layar Penuh, ↗ Tab Baru, dan ↩ Kembali ke Platform.
 * - Saat modal ditutup (tombol, backdrop, Escape, atau `closeModalCclEmbed()`),
 *   WAJIB mengosongkan `iframe.src = 'about:blank'` lalu melepas iframe agar audio/loop
 *   game CCL langsung berhenti total dan hemat baterai.
 */

import {
  DEFAULT_CCL_ALLOWED_ORIGINS,
  getCachedCclCatalog,
} from '../config/rumah-store.js';

const OPEN_CLICK_GUARD_MS = 350;

let dialogEl = null;
let guardUntil = 0;
let guardTimer = null;
let fullscreenNoticeTimer = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return parsed.toString();
    }
  } catch {
    // Abaikan URL tidak valid
  }
  return '';
}

function getEffectiveAllowedOrigins() {
  const cached = getCachedCclCatalog();
  if (Array.isArray(cached?.allowedEmbedOrigins)) {
    return cached.allowedEmbedOrigins;
  }
  return DEFAULT_CCL_ALLOWED_ORIGINS;
}

/**
 * Memeriksa apakah origin suatu URL HTTPS cocok dengan `allowedEmbedOrigins`
 * dari cache `system_config/ccl_catalog` (fallback `https://ccl-gaming-v2.vercel.app`).
 *
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isAllowedCclEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' || !parsed.origin) return false;

  const allowedOrigins = getEffectiveAllowedOrigins();
  if (!Array.isArray(allowedOrigins) || allowedOrigins.length === 0) {
    return false;
  }

  const targetOrigin = parsed.origin.toLowerCase();
  return allowedOrigins.some((origin) => String(origin || '').trim().toLowerCase() === targetOrigin);
}

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function exitFullscreenIfInsideDialog() {
  const fsEl = getFullscreenElement();
  if (!fsEl || !dialogEl || !dialogEl.contains(fsEl)) return;
  const exitFn =
    document.exitFullscreen ||
    document.webkitExitFullscreen ||
    document.mozCancelFullScreen ||
    document.msExitFullscreen;
  if (exitFn) {
    try {
      Promise.resolve(exitFn.call(document)).catch(() => {});
    } catch {
      // Abaikan bila browser menolak exit otomatis
    }
  }
}

function syncModalFullscreenButton() {
  if (!dialogEl) return;
  const btn = dialogEl.querySelector('[data-ccl-fullscreen-btn]');
  if (!btn) return;
  const fsEl = getFullscreenElement();
  const isFs = Boolean(fsEl && dialogEl.contains(fsEl));
  btn.setAttribute('aria-pressed', String(isFs));
  btn.setAttribute('aria-label', isFs ? 'Keluar dari Layar Penuh' : 'Aktifkan Layar Penuh');
  btn.innerHTML = isFs
    ? '<span aria-hidden="true">⛶</span><span class="hidden sm:inline">Keluar Penuh</span>'
    : '<span aria-hidden="true">⛶</span><span class="hidden sm:inline">Layar Penuh</span>';
}

function showInlineNotice(message) {
  if (!dialogEl) return;
  const noticeEl = dialogEl.querySelector('[data-ccl-fs-notice]');
  if (!noticeEl) return;
  window.clearTimeout(fullscreenNoticeTimer);
  if (!message) {
    noticeEl.textContent = '';
    noticeEl.classList.add('hidden');
    return;
  }
  noticeEl.textContent = message;
  noticeEl.classList.remove('hidden');
  fullscreenNoticeTimer = window.setTimeout(() => {
    noticeEl.classList.add('hidden');
  }, 3200);
}

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const bodyWrap = dialogEl?.querySelector('[data-ccl-frame-wrap]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-ccl-frame-wrap]');
  if (bodyWrap) {
    bodyWrap.classList.add('pointer-events-none');
  }

  guardTimer = window.setTimeout(() => {
    clearInteractionGuard();
  }, OPEN_CLICK_GUARD_MS);
}

/**
 * Mengosongkan `iframe.src = 'about:blank'` lalu melepas elemen iframe agar
 * audio, timer, dan game loop CCL langsung berhenti total dan hemat baterai.
 */
function stopAndUnloadIframe() {
  window.clearTimeout(fullscreenNoticeTimer);
  fullscreenNoticeTimer = null;
  exitFullscreenIfInsideDialog();

  if (!dialogEl) return;
  const iframe = dialogEl.querySelector('iframe[data-ccl-iframe]');
  if (iframe) {
    try {
      iframe.src = 'about:blank';
    } catch {
      // Abaikan bila iframe sedang dilepas
    }
    iframe.remove();
  }
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-ccl-embed';
  dialogEl.setAttribute('aria-labelledby', 'modal-ccl-embed-title');
  dialogEl.className =
    'hud-glass m-auto h-[92dvh] w-[calc(100%-1rem)] max-w-6xl rounded-2xl border border-sky-400/40 bg-slate-950/90 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/85 backdrop:backdrop-blur-xs sm:h-[90dvh] sm:w-[calc(100%-2rem)]';

  dialogEl.addEventListener(
    'click',
    (e) => {
      if (performance.now() < guardUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target === dialogEl) {
        stopAndUnloadIframe();
        dialogEl.close();
      }
    },
    true
  );

  // Tangkap seluruh jalur penutupan (tombol, backdrop, Escape, atau closeModalCclEmbed)
  dialogEl.addEventListener('close', () => {
    stopAndUnloadIframe();
    clearInteractionGuard();
  });

  const onFsChange = () => {
    if (dialogEl?.open) {
      syncModalFullscreenButton();
    }
  };
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal pemutar Iframe CCL responsif dengan dukungan Layar Penuh.
 * @param {object} options
 * @param {string} options.url
 * @param {string} [options.title]
 * @param {string} [options.sourceLabel]
 */
export function openModalCclEmbed({
  url,
  title = 'Aplikasi CCL',
  sourceLabel = 'Katalog CCL',
}) {
  const safeUrl = getSafeHttpsUrl(url);
  if (!safeUrl || !isAllowedCclEmbedUrl(safeUrl)) return false;

  const safeTitle = String(title || 'Aplikasi CCL').trim() || 'Aplikasi CCL';
  const dialog = ensureDialog();
  stopAndUnloadIframe();

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  dialog.innerHTML = `
    <div
      data-ccl-frame-shell
      class="ccl-embed-shell flex h-full w-full flex-col overflow-hidden bg-slate-950/70"
    >
      <header class="ccl-embed-header flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-slate-950/80 px-3 py-2 sm:px-4 sm:py-2.5">
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <span class="hidden shrink-0 rounded-full border border-sky-400/45 bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-200 sm:inline-flex">
            🎮 CCL
          </span>
          <div class="min-w-0">
            <h2
              id="modal-ccl-embed-title"
              class="truncate text-xs font-bold tracking-tight text-white sm:text-sm"
              title="${escapeHtml(safeTitle)}"
            >
              ${escapeHtml(safeTitle)}
            </h2>
            <p class="ccl-embed-source hidden truncate text-[10px] text-slate-400 sm:block">
              ${escapeHtml(sourceLabel)}
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-ccl-fullscreen-btn
            aria-pressed="false"
            aria-label="Aktifkan Layar Penuh"
            title="Layar Penuh (Fullscreen)"
            class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-sky-100 transition hover:border-sky-300/75 hover:bg-sky-500/25 active:scale-95"
          >
            <span aria-hidden="true">⛶</span>
            <span class="hidden sm:inline">Layar Penuh</span>
          </button>

          <a
            href="${escapeHtml(safeUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            title="Buka di Tab Baru"
            class="inline-flex min-h-8 items-center gap-1 rounded-lg border border-white/15 bg-slate-900/75 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-sky-300/60 hover:bg-slate-800 hover:text-white active:scale-95"
          >
            <span aria-hidden="true">↗</span>
            <span class="hidden sm:inline">Tab Baru</span>
          </a>

          <button
            type="button"
            data-close-ccl-embed
            class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 shadow-sm transition hover:bg-white active:scale-95 sm:px-3"
          >
            <span aria-hidden="true">↩</span>
            <span>Kembali<span class="hidden md:inline"> ke Platform</span></span>
          </button>
        </div>
      </header>

      <div
        data-ccl-fs-notice
        role="status"
        class="hidden shrink-0 border-b border-amber-400/30 bg-amber-950/75 px-3 py-1 text-center text-[11px] text-amber-200"
      ></div>

      <div
        data-ccl-frame-wrap
        class="relative min-h-0 flex-1 bg-slate-950${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
      >
        <iframe
          data-ccl-iframe
          src="${escapeHtml(safeUrl)}"
          title="${escapeHtml(safeTitle)}"
          loading="eager"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="fullscreen; autoplay; clipboard-write; encrypted-media; accelerometer; gyroscope; gamepad"
          allowfullscreen
          class="h-full w-full border-0 bg-slate-950"
        ></iframe>
      </div>
    </div>
  `;

  dialog.querySelectorAll('[data-close-ccl-embed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAndUnloadIframe();
      dialog.close();
    });
  });

  const fsBtn = dialog.querySelector('[data-ccl-fullscreen-btn]');
  fsBtn?.addEventListener('click', async () => {
    const shell = dialog.querySelector('[data-ccl-frame-shell]');
    const iframe = dialog.querySelector('iframe[data-ccl-iframe]');
    const fsEl = getFullscreenElement();

    try {
      if (fsEl && dialog.contains(fsEl)) {
        const exitFn =
          document.exitFullscreen ||
          document.webkitExitFullscreen ||
          document.mozCancelFullScreen ||
          document.msExitFullscreen;
        if (exitFn) {
          await exitFn.call(document);
        }
        return;
      }

      const target = shell || iframe;
      const reqFn =
        target?.requestFullscreen ||
        target?.webkitRequestFullscreen ||
        target?.mozRequestFullScreen ||
        target?.msRequestFullscreen;

      if (reqFn) {
        await reqFn.call(target);
      } else if (iframe?.requestFullscreen || iframe?.webkitRequestFullscreen) {
        const iframeReq = iframe.requestFullscreen || iframe.webkitRequestFullscreen;
        await iframeReq.call(iframe);
      } else {
        showInlineNotice(
          'Browser perangkat ini belum mendukung Layar Penuh otomatis. Gunakan tombol ↗ Tab Baru untuk layar maksimal.'
        );
      }
    } catch {
      showInlineNotice(
        'Layar Penuh dibatasi oleh browser ini. Gunakan tombol ↗ Tab Baru jika ingin layar penuh.'
      );
    } finally {
      syncModalFullscreenButton();
    }
  });

  if (!dialog.open) {
    dialog.showModal();
  }
  syncModalFullscreenButton();
  armInteractionGuard(dialog);
  return true;
}

export function closeModalCclEmbed() {
  if (dialogEl?.open) {
    stopAndUnloadIframe();
    dialogEl.close();
  }
}

export function isModalCclEmbedOpen() {
  return Boolean(dialogEl?.open);
}
