/**
 * Modal Jurnal Petunjuk & Klaim Pemenang Perburuan 3 Tahap Siklus 27 Jam (Fase v1.5b & v1.5.1).
 *
 * Prinsip Desain:
 * - TIDAK menampilkan jam hitung mundur (countdown) agar jadwal siklus tetap misterius.
 * - TIDAK menyediakan tombol instant teleport pada Jurnal Petunjuk (melatih navigasi spasial 3D).
 * - Koleksi ilustrasi SVG inline ringan (0 file gambar eksternal) untuk Gulungan Peta (Tahap 1),
 *   seluruh 6 Benda Anomali (Tahap 2), dan Peti Harta Karun (Tahap 3).
 * - Kontrol ukuran teks A− / A+ (3 tingkatan: Normal, Besar, Ekstra Besar; tersimpan di localStorage)
 *   serta tata letak ramah HP landscape (`max-h-[90dvh] flex flex-col`).
 * - Mempertahankan proteksi anti click-through (350ms) untuk layar sentuh HP.
 * - Saat klik Harta Karun Tahap 3: melakukan 1x baca segar `system_config/featured`; jika sudah
 *   ada pemenang, belum login, belum punya rumah publik, atau sedang cooldown 1 siklus, menampilkan
 *   ucapan selamat & hiburan dengan 0 Write ke Firestore.
 */

import { isActiveFeaturedWinner } from '../config/rumah-store.js';
import { getMountStyleLabel } from '../config/treasure-engine.js';

const OPEN_CLICK_GUARD_MS = 350;
const FONT_SCALE_STORAGE_KEY = 'rumah_memori_journal_font_scale_v1';

const FONT_SCALE_LEVELS = Object.freeze([
  {
    id: 0,
    label: 'Normal',
    bodyClass: 'text-xs leading-relaxed',
    subClass: 'text-[11px] leading-relaxed',
    titleClass: 'text-sm font-bold',
    headingClass: 'text-xs font-bold uppercase tracking-wider',
  },
  {
    id: 1,
    label: 'Besar',
    bodyClass: 'text-sm leading-relaxed',
    subClass: 'text-xs leading-relaxed',
    titleClass: 'text-base font-bold',
    headingClass: 'text-xs font-bold uppercase tracking-wider',
  },
  {
    id: 2,
    label: 'Ekstra',
    bodyClass: 'text-base leading-relaxed',
    subClass: 'text-sm leading-relaxed',
    titleClass: 'text-lg font-bold',
    headingClass: 'text-sm font-bold uppercase tracking-wider',
  },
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

function loadFontScaleLevel() {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = Number.parseInt(window.localStorage.getItem(FONT_SCALE_STORAGE_KEY) || '0', 10);
    if (Number.isFinite(raw) && raw >= 0 && raw < FONT_SCALE_LEVELS.length) {
      return raw;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return 0;
}

function saveFontScaleLevel(level) {
  const clamped = Math.max(0, Math.min(FONT_SCALE_LEVELS.length - 1, Number(level) || 0));
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(clamped));
    } catch {
      // Abaikan
    }
  }
  return clamped;
}

/**
 * Mengembalikan ilustrasi SVG inline ringan (0 file eksternal) yang mencerminkan wujud 3D
 * Gulungan Peta (Tahap 1), 6 Benda Anomali (Tahap 2), dan Peti Harta Karun (Tahap 3).
 */
function getTreasureObjectSvg(objectKey) {
  switch (objectKey) {
    case 'map-scroll':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Gulungan Peta 3D">
          <defs>
            <radialGradient id="g-scroll-aura" cx="50%" cy="55%" r="48%">
              <stop offset="0%" stop-color="#fde68a" stop-opacity="0.45" />
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0" />
            </radialGradient>
          </defs>
          <circle cx="44" cy="48" r="36" fill="url(#g-scroll-aura)" />
          <g transform="rotate(-18 44 44)">
            <rect x="14" y="39" width="60" height="10" rx="5" fill="#78350f" />
            <circle cx="13" cy="44" r="5.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.5" />
            <circle cx="75" cy="44" r="5.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.5" />
            <rect x="20" y="31" width="48" height="26" rx="9" fill="#fef3c7" stroke="#d97706" stroke-width="2" />
            <path d="M26 55 L62 55 L58 64 L22 64 Z" fill="#fde68a" stroke="#d97706" stroke-width="1.5" />
            <rect x="40" y="30" width="8" height="28" rx="2" fill="#e11d48" />
            <circle cx="44" cy="44" r="5.5" fill="#f43f5e" stroke="#ffe4e6" stroke-width="1.5" />
          </g>
          <circle cx="67" cy="21" r="2.2" fill="#fef08a" />
          <circle cx="21" cy="26" r="1.8" fill="#fde68a" />
        </svg>`;
    case 'jangkar-mini':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Jangkar Mini">
          <circle cx="44" cy="44" r="34" fill="#38bdf8" fill-opacity="0.14" />
          <circle cx="44" cy="20" r="7" fill="none" stroke="#e2e8f0" stroke-width="4" />
          <line x1="44" y1="27" x2="44" y2="66" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" />
          <line x1="27" y1="36" x2="61" y2="36" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round" />
          <path d="M22 52 C22 68 66 68 66 52" fill="none" stroke="#cbd5e1" stroke-width="6" stroke-linecap="round" />
          <polygon points="18,52 25,45 27,55" fill="#38bdf8" />
          <polygon points="70,52 63,45 61,55" fill="#38bdf8" />
        </svg>`;
    case 'kompas-emas':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Kompas Emas">
          <circle cx="44" cy="44" r="34" fill="#fbbf24" fill-opacity="0.16" />
          <circle cx="44" cy="46" r="24" fill="#fbbf24" stroke="#b45309" stroke-width="3" />
          <circle cx="44" cy="46" r="18" fill="#0f172a" stroke="#fde68a" stroke-width="1.5" />
          <circle cx="44" cy="17" r="4.5" fill="none" stroke="#fbbf24" stroke-width="3" />
          <polygon points="44,30 49,46 44,49 39,46" fill="#fef08a" />
          <polygon points="44,62 49,46 44,43 39,46" fill="#38bdf8" />
          <circle cx="44" cy="46" r="2.8" fill="#f59e0b" />
        </svg>`;
    case 'bendera-kecil':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Bendera Kecil">
          <circle cx="44" cy="44" r="34" fill="#f43f5e" fill-opacity="0.14" />
          <line x1="28" y1="20" x2="28" y2="72" stroke="#d97706" stroke-width="5" stroke-linecap="round" />
          <circle cx="28" cy="17" r="5" fill="#fef08a" stroke="#d97706" stroke-width="1.5" />
          <polygon points="31,22 72,34 31,47" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5" />
          <line x1="36" y1="34" x2="56" y2="34" stroke="#fef08a" stroke-width="2.5" stroke-linecap="round" />
          <ellipse cx="28" cy="73" rx="11" ry="3.5" fill="#fde68a" fill-opacity="0.4" />
        </svg>`;
    case 'buku-bercahaya':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Buku Bercahaya">
          <circle cx="44" cy="44" r="34" fill="#3b82f6" fill-opacity="0.18" />
          <g transform="rotate(-10 44 46)">
            <rect x="19" y="28" width="50" height="36" rx="5" fill="#1d4ed8" stroke="#60a5fa" stroke-width="2" />
            <rect x="23" y="32" width="44" height="27" rx="3" fill="#fef3c7" />
            <rect x="20" y="28" width="10" height="36" rx="3" fill="#1e3a8a" />
            <rect x="46" y="26" width="6" height="44" rx="1.5" fill="#f59e0b" />
          </g>
          <circle cx="66" cy="22" r="2.4" fill="#fde68a" />
          <circle cx="23" cy="24" r="2" fill="#93c5fd" />
        </svg>`;
    case 'kunci-tua':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Kunci Tua">
          <circle cx="44" cy="44" r="34" fill="#f59e0b" fill-opacity="0.16" />
          <g transform="rotate(-24 44 44)">
            <circle cx="25" cy="44" r="11" fill="none" stroke="#f59e0b" stroke-width="5.5" />
            <line x1="36" y1="44" x2="72" y2="44" stroke="#d97706" stroke-width="6" stroke-linecap="round" />
            <rect x="54" y="46" width="6" height="12" rx="1.5" fill="#fbbf24" />
            <rect x="64" y="46" width="6" height="9" rx="1.5" fill="#fbbf24" />
          </g>
        </svg>`;
    case 'kristal-biru':
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Kristal Biru">
          <circle cx="44" cy="46" r="34" fill="#0ea5e9" fill-opacity="0.2" />
          <polygon points="44,14 55,44 44,72 33,44" fill="#38bdf8" stroke="#bae6fd" stroke-width="1.8" />
          <polygon points="27,31 35,51 28,68 20,51" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.5" />
          <polygon points="62,34 69,52 61,68 54,52" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.5" />
          <circle cx="44" cy="25" r="2.2" fill="#ffffff" />
        </svg>`;
    case 'treasure-chest':
    default:
      return `
        <svg viewBox="0 0 88 88" class="h-16 w-16 shrink-0" role="img" aria-label="Ilustrasi Peti Harta Karun">
          <circle cx="44" cy="46" r="35" fill="#fbbf24" fill-opacity="0.18" />
          <polygon points="44,13 53,27 44,39 35,27" fill="#67e8f9" stroke="#ecfeff" stroke-width="1.8" />
          <path d="M18 42 L70 42 L67 32 L21 32 Z" fill="#92400e" stroke="#fbbf24" stroke-width="2" />
          <rect x="19" y="42" width="50" height="26" rx="4" fill="#78350f" stroke="#d97706" stroke-width="2" />
          <rect x="28" y="42" width="6" height="26" fill="#fbbf24" />
          <rect x="54" y="42" width="6" height="26" fill="#fbbf24" />
          <rect x="39" y="48" width="10" height="11" rx="2" fill="#fde047" stroke="#92400e" stroke-width="1.5" />
          <ellipse cx="44" cy="72" rx="24" ry="4" fill="#fde68a" fill-opacity="0.35" />
        </svg>`;
  }
}

function buildObjectPreviewCard({
  objectKey,
  badgeText,
  title,
  subtitle,
  mountStyle = 'ground',
  scale,
  borderClass = 'border-amber-400/35 bg-slate-950/70',
}) {
  const mountBadge =
    mountStyle && mountStyle !== 'ground'
      ? `<span class="inline-block rounded-md border border-sky-400/45 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
          ${escapeHtml(getMountStyleLabel(mountStyle))}
        </span>`
      : '';

  return `
    <div class="flex items-center gap-3 rounded-xl border p-3 ${borderClass}">
      <div class="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-900/90 shadow-inner">
        ${getTreasureObjectSvg(objectKey)}
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="rounded-md border border-amber-300/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-200">
            ${escapeHtml(badgeText)}
          </span>
          ${mountBadge}
        </div>
        <div class="${scale.titleClass} text-white">${escapeHtml(title)}</div>
        ${subtitle ? `<p class="${scale.subClass} text-slate-300">${escapeHtml(subtitle)}</p>` : ''}
      </div>
    </div>`;
}

function buildFontScaleControls(scaleIndex) {
  const activeScale = FONT_SCALE_LEVELS[scaleIndex] || FONT_SCALE_LEVELS[0];
  return `
    <div class="flex items-center gap-1" role="group" aria-label="Ukuran teks petunjuk">
      <button
        type="button"
        data-font-scale-dec
        ${scaleIndex <= 0 ? 'disabled' : ''}
        title="Perkecil ukuran huruf (${activeScale.label})"
        aria-label="Perkecil ukuran huruf"
        class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 text-xs font-bold text-slate-200 transition hover:border-amber-300/55 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
      >
        A−
      </button>
      <span class="hidden rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 sm:inline">
        ${escapeHtml(activeScale.label)}
      </span>
      <button
        type="button"
        data-font-scale-inc
        ${scaleIndex >= FONT_SCALE_LEVELS.length - 1 ? 'disabled' : ''}
        title="Perbesar ukuran huruf (${activeScale.label})"
        aria-label="Perbesar ukuran huruf"
        class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 text-xs font-bold text-slate-200 transition hover:border-amber-300/55 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
      >
        A+
      </button>
    </div>`;
}

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const bodyWrap = dialogEl?.querySelector('[data-treasure-body]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-treasure-body]');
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
  dialogEl.id = 'modal-treasure';
  dialogEl.setAttribute('aria-labelledby', 'modal-treasure-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-amber-400/45 bg-slate-950/90 p-0 text-slate-100 shadow-2xl backdrop-blur-xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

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

function buildStepBar(stage) {
  const steps = [
    { num: 1, icon: '🗺️', label: 'Peta 3D' },
    { num: 2, icon: '✨', label: 'Benda Anomali' },
    { num: 3, icon: '💎', label: 'Harta Karun' },
  ];

  return `
    <ol class="grid grid-cols-3 gap-2" aria-label="Progres perburuan 3 tahap">
      ${steps
        .map((s) => {
          const isDone = stage >= s.num;
          const isCurrent = stage === s.num - 1;
          const cls = isDone
            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
            : isCurrent
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-100 ring-1 ring-amber-400/35'
              : 'border-white/10 bg-slate-900/55 text-slate-400';
          return `
            <li class="flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2 text-center ${cls}">
              <span class="text-base leading-none" aria-hidden="true">${isDone ? '✅' : s.icon}</span>
              <span class="text-[11px] font-bold">Tahap ${s.num}</span>
              <span class="text-[10px] leading-tight opacity-90">${escapeHtml(s.label)}</span>
            </li>`;
        })
        .join('')}
    </ol>`;
}

/**
 * Membuka Jurnal Petunjuk Perburuan Harta Karun (tombol HUD 🧭 Perburuan atau pasca-temu Tahap 1/2).
 */
export function openModalTreasureJournal({
  progress,
  huntPlan,
  featuredConfig = null,
  discoveryBanner = '',
  onVisitWinner = () => {},
} = {}) {
  const dialog = ensureDialog();
  const stage = Math.max(0, Math.min(3, Number(progress?.stage) || 0));
  const winnerActive = isActiveFeaturedWinner(featuredConfig);
  const winner = winnerActive ? featuredConfig.winner : null;
  let fontScaleIndex = loadFontScaleLevel();

  function render() {
    const scale = FONT_SCALE_LEVELS[fontScaleIndex] || FONT_SCALE_LEVELS[0];

    let clueBody = '';
    if (stage === 0) {
      const s1 = huntPlan?.stage1 || null;
      clueBody = `
        <section class="space-y-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5">
          <div class="flex items-center gap-2 ${scale.headingClass} text-amber-200">
            <span>🗺️</span>
            <span>Benda 1/3 — Temukan Gulungan Peta Misterius</span>
          </div>

          ${buildObjectPreviewCard({
            objectKey: 'map-scroll',
            badgeText: 'Benda Harta Karun 1/3',
            title: '🗺️ Gulungan Peta Misterius',
            subtitle: 'Gulungan kertas perkamen berujung kayu emas dengan pita merah bercahaya tipis.',
            mountStyle: s1?.anchor?.mountStyle || 'ground',
            scale,
          })}

          ${
            s1
              ? `<div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
                  <div class="text-[11px] font-semibold text-amber-200">Petunjuk Lokasi Spasial:</div>
                  <div class="${scale.titleClass} text-white">
                    ${escapeHtml(s1.emoji || '🗺️')} ${escapeHtml(s1.title || s1.locationTitle || 'Lokasi Nusantara')}
                  </div>
                  <p class="${scale.bodyClass} text-slate-300">
                    ${escapeHtml(s1.routeHint || 'Jelajahi lewat Peta Nusantara atau portal 3D.')}
                  </p>
                  <p class="${scale.bodyClass} text-emerald-200">
                    🧭 Periksa sekitar <strong>${escapeHtml(s1.anchor?.areaLabel || 'area utama lokasi')}</strong>.
                  </p>
                </div>`
              : `<p class="${scale.bodyClass} text-slate-200">
                  Gulungan Peta 3D fisik sedang tersembunyi di salah satu lokasi Nusantara atau ruang interior.
                </p>`
          }
          <p class="${scale.subClass} text-amber-100/90">
            💡 Kumpulkan seluruh <strong>3 Benda Harta Karun (0/3 → 3/3)</strong> untuk langsung membuka dan memasuki babak <strong>Void Hunter &amp; Pelarian</strong>!
          </p>
        </section>`;
    } else if (stage === 1 && huntPlan?.stage2) {
      const s2 = huntPlan.stage2;
      clueBody = `
        <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-3.5">
          <div class="flex items-center gap-2 ${scale.headingClass} text-sky-200">
            <span>✨</span>
            <span>Tahap 2 — Temukan Benda Anomali Tersamar</span>
          </div>

          ${buildObjectPreviewCard({
            objectKey: s2.item.id,
            badgeText: 'Wujud Benda Tahap 2',
            title: `${s2.item.emoji} ${s2.item.name}`,
            subtitle: `Carilah ${s2.item.clue}.`,
            mountStyle: s2.anchor?.mountStyle || 'ground',
            scale,
            borderClass: 'border-sky-400/35 bg-slate-950/70',
          })}

          <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
            <div class="text-[11px] font-semibold text-sky-200">Petunjuk Lokasi Spasial:</div>
            <div class="${scale.titleClass} text-white">
              ${escapeHtml(s2.emoji)} ${escapeHtml(s2.title)}
            </div>
            <p class="${scale.bodyClass} text-slate-300">
              ${escapeHtml(s2.routeHint)}
            </p>
            <p class="${scale.bodyClass} text-emerald-200">
              🧭 Amati baik-baik di sekitar <strong>${escapeHtml(s2.anchor.areaLabel)}</strong>.
            </p>
          </div>
          <p class="${scale.subClass} text-slate-400">
            Navigasikan sendiri perjalanan Anda lewat Peta Pulau Bali, Peta Nusantara, Portal 3D, atau Jelajah Publik — benda hanya tampak setelah Anda berada di lokasi target.
          </p>
        </section>`;
    } else if (stage === 2 && huntPlan?.stage3) {
      const s3 = huntPlan.stage3;
      clueBody = `
        <section class="space-y-3 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-slate-900/75 to-slate-950/90 p-3.5">
          <div class="flex items-center gap-2 ${scale.headingClass} text-amber-200">
            <span>💎</span>
            <span>Tahap 3 — Temukan Harta Karun Siklus</span>
          </div>

          ${buildObjectPreviewCard({
            objectKey: 'treasure-chest',
            badgeText: 'Wujud Benda Tahap 3',
            title: '💎 Peti Harta Karun Siklus',
            subtitle: 'Peti kayu bersabuk emas dengan permata biru bercahaya yang berputar pelan di atasnya.',
            mountStyle: s3.anchor?.mountStyle || 'ground',
            scale,
            borderClass: 'border-amber-400/45 bg-slate-950/75',
          })}

          <div class="space-y-1.5 rounded-xl border border-amber-400/30 bg-slate-950/70 p-3">
            <div class="text-[11px] font-semibold text-amber-200">Lokasi Terakhir:</div>
            <div class="${scale.titleClass} text-white">
              ${escapeHtml(s3.emoji)} ${escapeHtml(s3.title)}
            </div>
            <p class="${scale.bodyClass} text-slate-300">
              ${escapeHtml(s3.routeHint)}
            </p>
            <p class="${scale.bodyClass} text-emerald-200">
              🧭 Periksa secara saksama di sekitar <strong>${escapeHtml(s3.anchor.areaLabel)}</strong>.
            </p>
          </div>
          <p class="${scale.subClass} text-slate-400">
            Klik peti harta karun 3D di sana untuk memeriksa status juara siklus dan mengklaim Spotlight jika belum ada pemenang.
          </p>
        </section>`;
    } else {
      clueBody = `
        <section class="space-y-2.5 rounded-2xl border border-emerald-400/45 bg-emerald-500/15 p-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
          <h3 class="${scale.titleClass} text-white">Perburuan Siklus Ini Selesai!</h3>
          <p class="${scale.bodyClass} text-slate-200">
            Anda telah menuntaskan seluruh 3 tahap jejak perburuan pada siklus ini. Petualangan baru akan muncul secara otomatis pada siklus berikutnya!
          </p>
        </section>`;
    }

    const winnerCard = winner
      ? `
        <section class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/45 bg-amber-500/10 p-3.5">
          <div class="min-w-0 flex-1 space-y-0.5">
            <span class="inline-block rounded-full border border-amber-300/50 bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
              🏆 Juara Siklus Aktif
            </span>
            <div class="truncate ${scale.titleClass} text-white">
              ${escapeHtml(winner.houseName || winner.houseSlug)}
            </div>
            <p class="truncate ${scale.subClass} text-amber-100/85">
              Oleh ${escapeHtml(winner.winnerName || 'Penjelajah')} • <span class="font-mono">/?rumah=${escapeHtml(winner.houseSlug)}</span>
            </p>
          </div>
          <button
            type="button"
            data-journal-visit-winner="${escapeHtml(winner.houseSlug)}"
            class="shrink-0 cursor-pointer rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-95"
          >
            Kunjungi ↗
          </button>
        </section>`
      : `
        <section class="rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-2.5 ${scale.subClass} text-slate-300">
          🏆 <strong>Panggung Juara Siklus:</strong> Belum ada penjelajah yang mengklaim siklus ini. Jadilah yang pertama menuntaskan 3 tahap!
        </section>`;

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div class="min-w-0 space-y-1">
            <span class="inline-block rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              🧭 Jurnal Perburuan 3 Tahap
            </span>
            <h2 id="modal-treasure-title" class="truncate text-lg font-bold tracking-tight text-white">
              Jejak Harta Karun Nusantara
            </h2>
            <p class="modal-landscape-desc text-xs text-slate-300">
              Ikuti petunjuk berurutan tanpa teleportasi instan untuk menemukan Harta Karun Siklus.
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            ${buildFontScaleControls(fontScaleIndex)}
            <button
              type="button"
              data-close-treasure
              aria-label="Tutup jurnal perburuan"
              class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              ✕
            </button>
          </div>
        </header>

        <div
          data-treasure-body
          class="modal-landscape-body modal-scroll-body min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${
            discoveryBanner
              ? `<div class="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2.5 ${scale.bodyClass} font-semibold text-emerald-100" role="status">
                  ${escapeHtml(discoveryBanner)}
                </div>`
              : ''
          }

          ${buildStepBar(stage)}
          ${clueBody}
          ${winnerCard}
        </div>

        <footer class="modal-landscape-footer flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-slate-950/60 px-5 py-3.5">
          <span class="truncate text-[11px] text-slate-400">
            0 biaya DB saat eksplorasi • Progres tersimpan lokal
          </span>
          <button
            type="button"
            data-close-treasure
            class="shrink-0 cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-treasure]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelector('[data-font-scale-dec]')?.addEventListener('click', () => {
      if (fontScaleIndex <= 0) return;
      fontScaleIndex = saveFontScaleLevel(fontScaleIndex - 1);
      render();
    });

    dialog.querySelector('[data-font-scale-inc]')?.addEventListener('click', () => {
      if (fontScaleIndex >= FONT_SCALE_LEVELS.length - 1) return;
      fontScaleIndex = saveFontScaleLevel(fontScaleIndex + 1);
      render();
    });

    dialog.querySelectorAll('[data-journal-visit-winner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-journal-visit-winner');
        if (!slug) return;
        dialog.close();
        onVisitWinner(slug);
      });
    });
  }

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);
}

/**
 * Membuka Modal Penemuan & Klaim Harta Karun Tahap 3.
 * Melakukan 1x baca segar ke `system_config/featured`, lalu 0 Write jika tidak memenuhi syarat,
 * atau tepat 1x Write jika user berhak mengklaim Juara Siklus!
 */
export function openModalTreasureClaim({
  huntPlan,
  currentUser = null,
  userHouses = [],
  loadFreshFeatured,
  onClaimWinner,
  onCompleteWithoutWrite = () => {},
  onVisitWinner = () => {},
} = {}) {
  const dialog = ensureDialog();
  const publicOwnedHouses = Array.isArray(userHouses)
    ? userHouses.filter((h) => h && !h.isDemo && h.slug && h.isPublic !== false)
    : [];

  let isChecking = true;
  let freshFeatured = null;
  let selectedSlug = publicOwnedHouses[0]?.slug || '';
  let isClaiming = false;
  let claimedSuccess = false;
  let errorMsg = '';
  let fontScaleIndex = loadFontScaleLevel();

  function render() {
    const scale = FONT_SCALE_LEVELS[fontScaleIndex] || FONT_SCALE_LEVELS[0];
    let bodyContent = '';

    if (isChecking) {
      bodyContent = `
        <div class="flex flex-col items-center justify-center gap-2.5 py-8 text-center ${scale.bodyClass} text-amber-200">
          <span class="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
          <span>Memeriksa status Juara Siklus terbaru...</span>
        </div>`;
    } else if (claimedSuccess) {
      const claimedWinner = freshFeatured?.winner;
      bodyContent = `
        <section class="space-y-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
          <h3 class="${scale.titleClass} text-white">Selamat! Anda Juara Siklus Ini!</h3>
          <p class="${scale.bodyClass} text-slate-200">
            Rumah <strong>${escapeHtml(claimedWinner?.houseName || selectedSlug)}</strong> kini resmi tampil di <strong>Slot #2 Papan Hybrid</strong>, posisi <strong>#1 Jelajah Publik</strong>, dan sorotan <strong>Portal Ujung Jalan</strong> selama siklus ini berlangsung!
          </p>
        </section>`;
    } else {
      const existingWinner = freshFeatured?.winner || null;
      const alreadyWonThisCycle = Boolean(
        existingWinner &&
          existingWinner.cycleId === huntPlan.cycleId &&
          Date.now() < existingWinner.expiresAt
      );
      const isCooldownPrevWinner = Boolean(
        currentUser?.uid &&
          existingWinner &&
          existingWinner.cycleId === huntPlan.cycleId - 1 &&
          existingWinner.winnerUid === currentUser.uid
      );

      if (alreadyWonThisCycle) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-amber-400/45 bg-amber-500/10 p-4 text-center">
            <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
            <h3 class="${scale.titleClass} text-white">Harta Karun Ditemukan!</h3>
            <p class="${scale.bodyClass} text-slate-200">
              Luar biasa! Anda berhasil memecahkan seluruh 3 tahap perburuan siklus ini. Panggung Juara Siklus kali ini telah lebih dulu diraih oleh <strong>${escapeHtml(existingWinner.winnerName || 'Penjelajah')}</strong>.
            </p>
            <div class="rounded-xl border border-amber-300/35 bg-slate-950/65 p-3 text-left">
              <div class="text-[10px] font-bold uppercase text-amber-200">🏆 Rumah Juara Siklus Ini</div>
              <div class="mt-0.5 ${scale.titleClass} text-white">${escapeHtml(existingWinner.houseName || existingWinner.houseSlug)}</div>
              <button
                type="button"
                data-claim-visit-winner="${escapeHtml(existingWinner.houseSlug)}"
                class="mt-2.5 w-full cursor-pointer rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Kunjungi Rumah Juara ↗
              </button>
            </div>
            <p class="${scale.subClass} text-slate-400">
              Terus bersiap untuk perburuan siklus berikutnya! (0 write ke database)
            </p>
          </section>`;
      } else if (!currentUser) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 text-center">
            <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
            <h3 class="${scale.titleClass} text-white">Harta Karun Siklus Terbuka!</h3>
            <p class="${scale.bodyClass} text-slate-200">
              Selamat, Anda menemukan Peti Harta Karun dan siklus ini <strong>belum memiliki pemenang</strong>!
            </p>
            <p class="rounded-xl border border-white/10 bg-slate-950/60 p-3 ${scale.bodyClass} text-slate-300">
              Silakan <strong>Login Google</strong> di pojok kanan atas dan miliki minimal <strong>1 rumah publik</strong> agar rumah Anda dapat ditampilkan di panggung Juara Siklus. (0 write ke database)
            </p>
          </section>`;
      } else if (publicOwnedHouses.length === 0) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 text-center">
            <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
            <h3 class="${scale.titleClass} text-white">Harta Karun Siklus Ditemukan!</h3>
            <p class="${scale.bodyClass} text-slate-200">
              Selamat, Anda berhasil menuntaskan 3 tahap perburuan! Untuk mengklaim panggung <strong>🏆 Juara Siklus</strong>, akun Anda perlu memiliki minimal <strong>1 rumah publik</strong> terlebih dahulu.
            </p>
            <p class="${scale.subClass} text-slate-400">
              Buat rumah melalui tombol <strong>+ Buat Rumah</strong> di pojok kanan atas, lalu klik kembali peti ini selama siklus belum diklaim. (0 write ke database)
            </p>
          </section>`;
      } else if (isCooldownPrevWinner) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-emerald-400/45 bg-emerald-500/10 p-4 text-center">
            <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
            <h3 class="${scale.titleClass} text-white">Selamat, Penjelajah Andal!</h3>
            <p class="${scale.bodyClass} text-slate-200">
              Anda kembali berhasil menemukan Harta Karun Siklus! Karena Anda baru saja menjadi Juara pada siklus sebelumnya, akun Anda sedang dalam jeda <strong>cooldown 1 siklus</strong> agar penjelajah lain juga berkesempatan tampil di panggung Spotlight.
            </p>
            <p class="${scale.subClass} text-slate-400">
              Progres siklus ini tetap dicatat tuntas secara lokal! (0 write ke database)
            </p>
          </section>`;
      } else {
        const houseSelector =
          publicOwnedHouses.length === 1
            ? `<div class="rounded-xl border border-emerald-400/35 bg-slate-950/70 p-3">
                <div class="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Rumah Publik yang Akan Ditampilkan
                </div>
                <div class="mt-1 ${scale.titleClass} text-white">
                  🏡 ${escapeHtml(publicOwnedHouses[0].nama || publicOwnedHouses[0].name || publicOwnedHouses[0].slug)}
                </div>
                <p class="font-mono text-[11px] text-sky-300">/?rumah=${escapeHtml(publicOwnedHouses[0].slug)}</p>
              </div>`
            : `<div class="space-y-1.5">
                <label for="select-claim-winner-house" class="block ${scale.bodyClass} font-semibold text-slate-200">
                  Pilih Rumah Publik Milik Anda untuk Panggung Juara:
                </label>
                <select
                  id="select-claim-winner-house"
                  ${isClaiming ? 'disabled' : ''}
                  class="w-full cursor-pointer rounded-xl border border-amber-400/45 bg-slate-950 px-3 py-2.5 text-xs text-white focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                >
                  ${publicOwnedHouses
                    .map(
                      (h) =>
                        `<option value="${escapeHtml(h.slug)}" ${h.slug === selectedSlug ? 'selected' : ''}>🏡 ${escapeHtml(h.nama || h.name || h.slug)} (/?rumah=${escapeHtml(h.slug)})</option>`
                    )
                    .join('')}
                </select>
              </div>`;

        bodyContent = `
          <section class="space-y-3.5 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-slate-900/75 to-slate-950/90 p-4">
            <div class="space-y-1 text-center">
              <div class="mx-auto flex h-16 w-16 items-center justify-center">${getTreasureObjectSvg('treasure-chest')}</div>
              <h3 class="${scale.titleClass} text-white">Anda yang Pertama Menemukannya!</h3>
              <p class="${scale.bodyClass} text-slate-200">
                Belum ada pemenang pada siklus ini. Klaim sekarang agar rumah publik Anda tampil di <strong>Papan Hybrid</strong>, posisi <strong>#1 Jelajah Publik</strong>, dan <strong>Portal Ujung Jalan</strong>!
              </p>
            </div>

            ${houseSelector}

            ${
              errorMsg
                ? `<p class="rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-2 text-xs text-rose-200" role="alert">${escapeHtml(errorMsg)}</p>`
                : ''
            }

            <button
              id="btn-confirm-claim-winner"
              type="button"
              ${isClaiming ? 'disabled' : ''}
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              <span>🏆</span>
              <span>${isClaiming ? 'Mengklaim Juara Siklus...' : 'Klaim Juara Siklus Sekarang (1x Write)'}</span>
            </button>
          </section>`;
      }
    }

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div class="min-w-0 space-y-1">
            <span class="inline-block rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              💎 Tahap 3 • Harta Karun Siklus
            </span>
            <h2 id="modal-treasure-title" class="truncate text-lg font-bold tracking-tight text-white">
              Peti Harta Karun Ditemukan
            </h2>
          </div>
          <div class="flex shrink-0 items-center gap-1.5">
            ${buildFontScaleControls(fontScaleIndex)}
            <button
              type="button"
              data-close-treasure
              aria-label="Tutup jendela klaim harta karun"
              class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              ✕
            </button>
          </div>
        </header>

        <div
          data-treasure-body
          class="modal-landscape-body modal-scroll-body min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${bodyContent}
        </div>

        <footer class="modal-landscape-footer flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-slate-950/60 px-5 py-3.5">
          <span class="truncate text-[11px] text-slate-400">
            Diverifikasi ketat oleh Firestore Security Rules
          </span>
          <button
            type="button"
            data-close-treasure
            class="shrink-0 cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-treasure]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelector('[data-font-scale-dec]')?.addEventListener('click', () => {
      if (fontScaleIndex <= 0) return;
      fontScaleIndex = saveFontScaleLevel(fontScaleIndex - 1);
      render();
    });

    dialog.querySelector('[data-font-scale-inc]')?.addEventListener('click', () => {
      if (fontScaleIndex >= FONT_SCALE_LEVELS.length - 1) return;
      fontScaleIndex = saveFontScaleLevel(fontScaleIndex + 1);
      render();
    });

    dialog.querySelectorAll('[data-claim-visit-winner]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-claim-visit-winner');
        if (!slug) return;
        dialog.close();
        onVisitWinner(slug);
      });
    });

    const selectEl = dialog.querySelector('#select-claim-winner-house');
    selectEl?.addEventListener('change', () => {
      selectedSlug = selectEl.value;
    });

    dialog.querySelector('#btn-confirm-claim-winner')?.addEventListener('click', async () => {
      if (isClaiming) return;
      const chosenHouse = publicOwnedHouses.find((h) => h.slug === selectedSlug) || publicOwnedHouses[0];
      if (!chosenHouse) return;

      isClaiming = true;
      errorMsg = '';
      render();

      try {
        freshFeatured = await onClaimWinner(chosenHouse);
        claimedSuccess = true;
      } catch (err) {
        errorMsg = err?.message || 'Gagal mengklaim Juara Siklus.';
      } finally {
        isClaiming = false;
        if (dialog.open) render();
      }
    });
  }

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);

  // Lakukan tepat 1x baca segar ke `system_config/featured`
  Promise.resolve(loadFreshFeatured?.())
    .then((loaded) => {
      freshFeatured = loaded || null;
      const existingWinner = freshFeatured?.winner || null;
      const alreadyWonThisCycle = Boolean(
        existingWinner &&
          existingWinner.cycleId === huntPlan.cycleId &&
          Date.now() < existingWinner.expiresAt
      );
      const isCooldownPrevWinner = Boolean(
        currentUser?.uid &&
          existingWinner &&
          existingWinner.cycleId === huntPlan.cycleId - 1 &&
          existingWinner.winnerUid === currentUser.uid
      );
      if (alreadyWonThisCycle || isCooldownPrevWinner) {
        onCompleteWithoutWrite(freshFeatured);
      }
    })
    .catch(() => {
      freshFeatured = null;
    })
    .finally(() => {
      isChecking = false;
      if (dialog.open) render();
    });
}

export function closeModalTreasure() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalTreasureOpen() {
  return Boolean(dialogEl?.open);
}
