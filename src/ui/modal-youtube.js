/**
 * Modal Pemutar YouTube Dalam Frame (Fase v1.4.7).
 *
 * - Mendeteksi URL YouTube secara ketat (HTTPS only, allowlist domain resmi YouTube):
 *     • youtube.com/watch?v=<id> (termasuk www, m, music)
 *     • youtu.be/<id>
 *     • youtube.com/shorts/<id>
 *     • youtube.com/live/<id>
 *     • youtube.com/embed/<id> & youtube-nocookie.com/embed/<id>
 * - Memutar video melalui `https://www.youtube-nocookie.com/embed/<videoId>` dalam
 *   bingkai responsif 16:9 bergaya `.hud-glass` (PC & HP).
 * - Menyediakan tombol "↩ Kembali ke Platform" serta tautan cadangan "↗ Buka di YouTube"
 *   agar pengguna HP tetap dapat beralih ke aplikasi YouTube asli yang lebih hemat baterai.
 * - Saat modal ditutup (via tombol, backdrop, maupun tombol Escape), `iframe.src` WAJIB
 *   dikosongkan seketika agar pemutaran video & audio langsung berhenti total.
 */

const OPEN_CLICK_GUARD_MS = 350;
const YOUTUBE_VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

const YOUTUBE_WATCH_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
]);

const YOUTUBE_SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be']);

const YOUTUBE_EMBED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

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

function getSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Abaikan URL tidak valid
  }
  return '';
}

/**
 * Mengekstrak `videoId` (11 karakter) dari tautan YouTube resmi yang valid.
 * Mengembalikan `null` bila bukan tautan video YouTube yang didukung.
 *
 * @param {string} rawUrl
 * @returns {string | null}
 */
export function extractYouTubeVideoId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split('/').filter(Boolean);
  let candidate = '';

  if (YOUTUBE_SHORT_HOSTS.has(host)) {
    candidate = segments[0] || '';
  } else if (YOUTUBE_WATCH_HOSTS.has(host)) {
    const first = (segments[0] || '').toLowerCase();
    if (first === 'watch') {
      candidate = parsed.searchParams.get('v') || '';
    } else if (first === 'shorts' || first === 'live' || first === 'embed') {
      candidate = segments[1] || '';
    }
  } else if (YOUTUBE_EMBED_HOSTS.has(host)) {
    const first = (segments[0] || '').toLowerCase();
    if (first === 'embed') {
      candidate = segments[1] || '';
    }
  }

  const cleanId = String(candidate || '').trim();
  return YOUTUBE_VIDEO_ID_RE.test(cleanId) ? cleanId : null;
}

/**
 * Memeriksa apakah URL merupakan tautan video YouTube yang dapat diputar dalam frame.
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isYouTubeUrl(rawUrl) {
  return Boolean(extractYouTubeVideoId(rawUrl));
}

/**
 * Memeriksa apakah URL merupakan halaman Channel / Handle / Profil YouTube
 * (`/@...`, `/channel/...`, `/c/...`, `/user/...`) yang diblokir embed iframe oleh YouTube.
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isYouTubeChannelUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  if (extractYouTubeVideoId(rawUrl)) return false;

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_WATCH_HOSTS.has(host)) return false;

  const segments = parsed.pathname.split('/').filter(Boolean);
  if (segments.length === 0) return false;
  const first = segments[0];
  const firstLower = first.toLowerCase();

  if (first.startsWith('@') && first.length > 1) return true;
  if (
    (firstLower === 'channel' || firstLower === 'c' || firstLower === 'user') &&
    Boolean(segments[1])
  ) {
    return true;
  }
  return false;
}

/**
 * Membangun URL embed ramah privasi (`youtube-nocookie.com`).
 * @param {string} videoId
 * @returns {string}
 */
export function buildYouTubeEmbedUrl(videoId) {
  const cleanId = String(videoId || '').trim();
  if (!YOUTUBE_VIDEO_ID_RE.test(cleanId)) return '';
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(cleanId)}?rel=0&modestbranding=1`;
}

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const bodyWrap = dialogEl?.querySelector('[data-yt-body]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-yt-body]');
  if (bodyWrap) {
    bodyWrap.classList.add('pointer-events-none');
  }

  guardTimer = window.setTimeout(() => {
    clearInteractionGuard();
  }, OPEN_CLICK_GUARD_MS);
}

/**
 * Mengosongkan `iframe.src` dan melepas elemen pemutar agar audio & video berhenti total.
 */
function stopAndUnloadIframe() {
  if (!dialogEl) return;
  const iframe = dialogEl.querySelector('iframe[data-yt-iframe]');
  if (iframe) {
    iframe.src = '';
    iframe.removeAttribute('src');
    iframe.remove();
  }
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-youtube';
  dialogEl.setAttribute('aria-labelledby', 'modal-youtube-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-1.5rem)] max-w-3xl rounded-2xl border border-rose-400/35 bg-slate-950/85 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-xs';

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

  // Tangkap seluruh jalur penutupan (tombol, backdrop, tombol Escape, atau closeModalYoutube)
  dialogEl.addEventListener('close', () => {
    stopAndUnloadIframe();
    clearInteractionGuard();
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

/**
 * Membuka modal pemutar video YouTube dalam frame.
 * @param {object} options
 * @param {string} options.videoId
 * @param {string} [options.title]
 * @param {string} [options.url]
 * @param {string} [options.sourceLabel]
 */
export function openModalYoutube({
  videoId,
  title = 'Video YouTube',
  url = '',
  sourceLabel = 'Tautan Video',
}) {
  const cleanId = YOUTUBE_VIDEO_ID_RE.test(String(videoId || '').trim())
    ? String(videoId).trim()
    : extractYouTubeVideoId(url);

  if (!cleanId) return;

  const embedUrl = buildYouTubeEmbedUrl(cleanId);
  const originalUrl = getSafeHttpsUrl(url) || `https://www.youtube.com/watch?v=${encodeURIComponent(cleanId)}`;
  const safeTitle = String(title || 'Video YouTube').trim() || 'Video YouTube';

  const dialog = ensureDialog();
  stopAndUnloadIframe();

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  dialog.innerHTML = `
    <div class="flex max-h-[90dvh] flex-col bg-slate-950/45">
      <header class="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5">
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="rounded-full border border-rose-400/45 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold text-rose-200">
              ▶ YouTube Player
            </span>
            <span class="rounded-full border border-white/15 bg-slate-900/65 px-2 py-0.5 text-[10px] font-medium text-slate-300">
              ${escapeHtml(sourceLabel)}
            </span>
          </div>
          <h2 id="modal-youtube-title" class="truncate text-sm font-bold tracking-tight text-white sm:text-base">
            ${escapeHtml(safeTitle)}
          </h2>
        </div>

        <button
          type="button"
          data-close-youtube
          aria-label="Tutup pemutar YouTube"
          class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
        >
          ✕
        </button>
      </header>

      <div
        data-yt-body
        class="space-y-3 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
      >
        <!-- Bingkai Responsif 16:9 (PC & HP) menggunakan youtube-nocookie.com -->
        <div class="aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-black shadow-lg">
          <iframe
            data-yt-iframe
            src="${escapeHtml(embedUrl)}"
            title="${escapeHtml(safeTitle)}"
            loading="eager"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            class="h-full w-full border-0"
          ></iframe>
        </div>

        <p class="text-[11px] leading-relaxed text-slate-300/90">
          Diputar menggunakan mode privasi <code class="text-sky-300">youtube-nocookie.com</code>. Menutup jendela ini akan langsung menghentikan video &amp; audio.
        </p>
      </div>

      <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-4 py-3 sm:px-5">
        <a
          href="${escapeHtml(originalUrl)}"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-100 transition hover:border-rose-300/70 hover:bg-rose-500/25 active:scale-95"
        >
          <span aria-hidden="true">↗</span>
          <span>Buka di YouTube</span>
        </a>

        <button
          type="button"
          data-close-youtube
          class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-white active:scale-95"
        >
          <span aria-hidden="true">↩</span>
          <span>Kembali ke Platform</span>
        </button>
      </footer>
    </div>
  `;

  dialog.querySelectorAll('[data-close-youtube]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAndUnloadIframe();
      dialog.close();
    });
  });

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);
}

export function closeModalYoutube() {
  if (dialogEl?.open) {
    stopAndUnloadIframe();
    dialogEl.close();
  }
}

export function isModalYoutubeOpen() {
  return Boolean(dialogEl?.open);
}
