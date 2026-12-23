/**
 * Modal "🗺 Peta Nusantara" — Peta 2D SVG Interaktif Kepulauan Indonesia (Fase v1.6a).
 *
 * - 100% 2D SVG inline ringan: 0 beban FPS tambahan pada WebGLRenderer, 0 biaya read/write DB.
 * - Menampilkan 4 Pulau Aktif (Bali, Jawa & Perairan, Kalimantan, Sulawesi) yang menyala
 *   interaktif (masing-masing maks. 4 konsep/landmark) serta 4 Pulau Cadangan
 *   (Sumatra, Nusa Tenggara, Maluku, Papua) berstatus "Wilayah Belum Dipetakan — Cadangan Ekspansi".
 * - Klik salah satu dari 4 pulau aktif menampilkan tombol utama "🏝 Masuk Peta 3D [Nama Pulau]"
 *   dan 4 pintasan langsung ke 4 konsep di pulau tersebut.
 */

import {
  ACTIVE_ISLANDS_LIST,
  ALL_ISLANDS_LIST,
  DEFAULT_ISLAND_ID,
  getIslandConfig,
  getNextActiveIsland,
  normalizeActiveIslandId,
} from '../config/islands.js';
import {
  getIslandSymbol,
  getSpotSymbol,
  renderAssociationBadgeSvg,
} from '../config/island-symbols.js';

const OPEN_CLICK_GUARD_MS = 350;

export const NUSANTARA_ISLANDS = ALL_ISLANDS_LIST;

const ISLAND_BY_ID = new Map(ALL_ISLANDS_LIST.map((island) => [island.id, island]));

// Gaya warna SVG unik per pulau aktif agar tiap wilayah mudah dikenali secara spasial
const ACTIVE_ISLAND_SVG_STYLE = Object.freeze({
  bali: {
    selected: 'fill-emerald-400 stroke-emerald-100 stroke-[2.2]',
    idle: 'fill-emerald-400/85 stroke-teal-200 stroke-[1.6] hover:fill-emerald-300',
    label: 'fill-emerald-200 font-bold',
    ringStroke: '#34d399',
    ringFill: '#10b981',
    badgeBg: '#064e3b',
    badgeStroke: '#34d399',
    pinX: 346,
    pinY: 247,
  },
  jawa: {
    selected: 'fill-cyan-400 stroke-cyan-100 stroke-[2.2]',
    idle: 'fill-cyan-500/75 stroke-cyan-200 stroke-[1.6] hover:fill-cyan-400/90',
    label: 'fill-cyan-200 font-bold',
    ringStroke: '#22d3ee',
    ringFill: '#06b6d4',
    badgeBg: '#164e63',
    badgeStroke: '#22d3ee',
    pinX: 256,
    pinY: 236,
  },
  kalimantan: {
    selected: 'fill-violet-400 stroke-violet-100 stroke-[2.2]',
    idle: 'fill-violet-500/75 stroke-violet-200 stroke-[1.6] hover:fill-violet-400/90',
    label: 'fill-violet-200 font-bold',
    ringStroke: '#a78bfa',
    ringFill: '#8b5cf6',
    badgeBg: '#2e1065',
    badgeStroke: '#a78bfa',
    pinX: 322,
    pinY: 126,
  },
  sulawesi: {
    selected: 'fill-amber-400 stroke-amber-100 stroke-[2.2]',
    idle: 'fill-amber-500/75 stroke-amber-200 stroke-[1.6] hover:fill-amber-400/90',
    label: 'fill-amber-200 font-bold',
    ringStroke: '#fbbf24',
    ringFill: '#f59e0b',
    badgeBg: '#451a03',
    badgeStroke: '#fbbf24',
    pinX: 444,
    pinY: 146,
  },
  'nusa-tenggara': {
    selected: 'fill-fuchsia-400 stroke-fuchsia-100 stroke-[2.2]',
    idle: 'fill-fuchsia-500/80 stroke-fuchsia-200 stroke-[1.6] hover:fill-fuchsia-400/95',
    label: 'fill-fuchsia-200 font-bold',
    ringStroke: '#e879f9',
    ringFill: '#d946ef',
    badgeBg: '#4a044e',
    badgeStroke: '#e879f9',
    pinX: 446,
    pinY: 254,
  },
  maluku: {
    selected: 'fill-indigo-400 stroke-indigo-100 stroke-[2.2]',
    idle: 'fill-indigo-500/80 stroke-indigo-200 stroke-[1.6] hover:fill-indigo-400/95',
    label: 'fill-indigo-200 font-bold',
    ringStroke: '#818cf8',
    ringFill: '#6366f1',
    badgeBg: '#1e1b4b',
    badgeStroke: '#818cf8',
    pinX: 564,
    pinY: 162,
  },
  sumatra: {
    selected: 'fill-lime-400 stroke-lime-100 stroke-[2.2]',
    idle: 'fill-lime-500/80 stroke-lime-200 stroke-[1.6] hover:fill-lime-400/95',
    label: 'fill-lime-200 font-bold',
    ringStroke: '#a3e635',
    ringFill: '#84cc16',
    badgeBg: '#1a2e05',
    badgeStroke: '#a3e635',
    pinX: 118,
    pinY: 138,
  },
  papua: {
    selected: 'fill-rose-400 stroke-rose-100 stroke-[2.2]',
    idle: 'fill-rose-500/80 stroke-rose-200 stroke-[1.6] hover:fill-rose-400/95',
    label: 'fill-rose-200 font-bold',
    ringStroke: '#fb7185',
    ringFill: '#f43f5e',
    badgeBg: '#4c0519',
    badgeStroke: '#fb7185',
    pinX: 696,
    pinY: 174,
  },
});

const ACTIVE_PILL_STYLE = Object.freeze({
  bali: {
    selected: 'border-emerald-300 bg-emerald-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25',
    cta: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
    cardBorder: 'border-emerald-400/35 bg-emerald-950/30',
    badge: 'border-emerald-300/50 bg-emerald-400/20 text-emerald-200',
  },
  jawa: {
    selected: 'border-cyan-300 bg-cyan-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25',
    cta: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
    cardBorder: 'border-cyan-400/35 bg-cyan-950/30',
    badge: 'border-cyan-300/50 bg-cyan-400/20 text-cyan-200',
  },
  kalimantan: {
    selected: 'border-violet-300 bg-violet-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-violet-400/45 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25',
    cta: 'bg-violet-400 text-slate-950 hover:bg-violet-300',
    cardBorder: 'border-violet-400/35 bg-violet-950/30',
    badge: 'border-violet-300/50 bg-violet-400/20 text-violet-200',
  },
  sulawesi: {
    selected: 'border-amber-300 bg-amber-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
    cta: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    cardBorder: 'border-amber-400/35 bg-amber-950/30',
    badge: 'border-amber-300/50 bg-amber-400/20 text-amber-200',
  },
  'nusa-tenggara': {
    selected: 'border-fuchsia-300 bg-fuchsia-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-fuchsia-400/45 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25',
    cta: 'bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300',
    cardBorder: 'border-fuchsia-400/35 bg-fuchsia-950/30',
    badge: 'border-fuchsia-300/50 bg-fuchsia-400/20 text-fuchsia-200',
  },
  maluku: {
    selected: 'border-indigo-300 bg-indigo-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-indigo-400/45 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25',
    cta: 'bg-indigo-400 text-slate-950 hover:bg-indigo-300',
    cardBorder: 'border-indigo-400/35 bg-indigo-950/35',
    badge: 'border-indigo-300/50 bg-indigo-400/20 text-indigo-200',
  },
  sumatra: {
    selected: 'border-lime-300 bg-lime-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-lime-400/45 bg-lime-500/15 text-lime-200 hover:bg-lime-500/25',
    cta: 'bg-lime-400 text-slate-950 hover:bg-lime-300',
    cardBorder: 'border-lime-400/35 bg-lime-950/30',
    badge: 'border-lime-300/50 bg-lime-400/20 text-lime-200',
  },
  papua: {
    selected: 'border-rose-300 bg-rose-400/95 text-slate-950 font-bold shadow-sm',
    idle: 'border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25',
    cta: 'bg-rose-400 text-slate-950 hover:bg-rose-300',
    cardBorder: 'border-rose-400/35 bg-rose-950/30',
    badge: 'border-rose-300/50 bg-rose-400/20 text-rose-200',
  },
});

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
  const bodyWrap = dialogEl?.querySelector('[data-nusantara-body]');
  if (bodyWrap) {
    bodyWrap.classList.remove('pointer-events-none');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const bodyWrap = dialog?.querySelector('[data-nusantara-body]');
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
  dialogEl.id = 'modal-nusantara';
  dialogEl.setAttribute('aria-labelledby', 'modal-nusantara-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-1.5rem)] max-w-4xl rounded-2xl border border-teal-300/35 bg-slate-950/85 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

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
 * Menghasilkan peta 2D SVG interaktif Kepulauan Indonesia dengan 4 pulau aktif menyala
 * (Bali, Jawa, Kalimantan, Sulawesi) dan 4 pulau cadangan.
 */
function buildNusantaraSvg(selectedId) {
  const islandClass = (id) => {
    const activeStyle = ACTIVE_ISLAND_SVG_STYLE[id];
    const isSelected = selectedId === id;
    if (activeStyle) {
      return isSelected ? activeStyle.selected : activeStyle.idle;
    }
    return isSelected
      ? 'fill-slate-600/95 stroke-amber-300 stroke-[2]'
      : 'fill-slate-700/70 stroke-slate-400/60 stroke-[1.2] hover:fill-slate-600/85 hover:stroke-sky-300/80';
  };

  const labelClass = (id) => {
    const activeStyle = ACTIVE_ISLAND_SVG_STYLE[id];
    const isSelected = selectedId === id;
    if (activeStyle) {
      return activeStyle.label;
    }
    return isSelected ? 'fill-amber-200 font-bold' : 'fill-slate-300/90 font-semibold';
  };

  const renderPulseIfSelected = (id) => {
    const st = ACTIVE_ISLAND_SVG_STYLE[id];
    if (!st) return '';
    const isSel = selectedId === id;
    return `
      <circle
        cx="${st.pinX}"
        cy="${st.pinY}"
        r="${isSel ? 20 : 12}"
        fill="${st.ringFill}"
        fill-opacity="${isSel ? 0.2 : 0.12}"
        stroke="${st.ringStroke}"
        stroke-width="${isSel ? 1.4 : 0.9}"
        class="${isSel ? 'nusantara-bali-pulse' : ''}"
      />
      <circle cx="${st.pinX}" cy="${st.pinY}" r="3" fill="#f8fafc" />
    `;
  };

  return `
  <svg
    viewBox="0 0 800 320"
    role="img"
    aria-label="Peta 2D Interaktif Kepulauan Indonesia — 8/8 Pulau Nusantara Aktif (Bali, Jawa, Sumatra, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, Papua)"
    class="h-auto w-full select-none"
  >
    <defs>
      <radialGradient id="nusantara-ocean-glow" cx="42%" cy="56%" r="60%">
        <stop offset="0%" stop-color="#0d9488" stop-opacity="0.28" />
        <stop offset="52%" stop-color="#0369a1" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#020617" stop-opacity="0.08" />
      </radialGradient>
      <filter id="island-active-glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <!-- Latar Perairan Nusantara -->
    <rect x="0" y="0" width="800" height="320" rx="14" fill="url(#nusantara-ocean-glow)" />

    <!-- Garis koordinat maritim tipis -->
    <g stroke="#38bdf8" stroke-opacity="0.12" stroke-width="1">
      <line x1="0" y1="80" x2="800" y2="80" />
      <line x1="0" y1="142" x2="800" y2="142" stroke-dasharray="5 5" stroke-opacity="0.24" />
      <line x1="0" y1="215" x2="800" y2="215" />
      <line x1="200" y1="0" x2="200" y2="320" />
      <line x1="400" y1="0" x2="400" y2="320" />
      <line x1="600" y1="0" x2="600" y2="320" />
    </g>
    <text x="14" y="137" font-size="9.5" fill="#7dd3fc" fill-opacity="0.55" font-family="system-ui, sans-serif">
      0° KHATULISTIWA
    </text>

    <!-- Jalur penghubung pelayaran, kosmos, elemen, & game antar 8/8 Pulau Aktif -->
    <g fill="none" stroke-linecap="round" stroke-dasharray="4 4" opacity="0.65">
      <path d="M 164 190 Q 186 218 206 226" stroke="#a3e635" stroke-width="1.6" />
      <path d="M 278 236 Q 312 224 338 244" stroke="#22d3ee" stroke-width="1.6" />
      <path d="M 346 238 Q 336 190 326 156" stroke="#a78bfa" stroke-width="1.6" />
      <path d="M 358 242 Q 410 212 436 168" stroke="#fbbf24" stroke-width="1.6" />
      <path d="M 366 134 Q 402 126 426 140" stroke="#7dd3fc" stroke-width="1.4" />
      <path d="M 358 248 Q 398 258 438 252" stroke="#e879f9" stroke-width="1.6" />
      <path d="M 448 182 Q 454 212 448 242" stroke="#e879f9" stroke-width="1.4" />
      <path d="M 492 146 Q 524 148 548 158" stroke="#818cf8" stroke-width="1.6" />
      <path d="M 484 250 Q 532 222 558 180" stroke="#818cf8" stroke-width="1.4" />
      <path d="M 594 166 Q 628 158 656 164" stroke="#fb7185" stroke-width="1.6" />
      <path d="M 518 256 Q 596 234 654 190" stroke="#2dd4bf" stroke-width="1.4" />
    </g>

    <!-- 1. SUMATRA (AKTIF #7 — 4 Varian Rumah Memori Baru) -->
    <g
      data-island-select="sumatra"
      role="button"
      tabindex="0"
      aria-label="Pulau Sumatra — Pulau Aktif (4 Varian Rumah Memori)"
      aria-pressed="${selectedId === 'sumatra'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 46 56 L 64 52 L 86 72 L 116 96 L 144 128 L 166 154 L 182 184 L 188 204 L 172 212 L 154 196 L 136 174 L 112 152 L 86 122 L 64 94 L 46 72 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('sumatra')}"
      />
      <circle cx="170" cy="148" r="5" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('sumatra')}" />
      ${renderPulseIfSelected('sumatra')}
      <rect x="58" y="162" width="96" height="19" rx="9.5" fill="#1a2e05" fill-opacity="0.92" stroke="#a3e635" stroke-width="1" />
      <text x="106" y="175" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('sumatra')}">
        ${escapeHtml(getIslandSymbol('sumatra').icon)} Sumatra
      </text>
    </g>

    <!-- 2. JAWA & PERAIRAN (AKTIF #2) -->
    <g
      data-island-select="jawa"
      role="button"
      tabindex="0"
      aria-label="Pulau Jawa & Perairan — Pulau Aktif"
      aria-pressed="${selectedId === 'jawa'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 188 220 L 218 219 L 254 226 L 288 230 L 318 234 L 328 242 L 320 250 L 288 249 L 248 246 L 210 241 L 188 234 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('jawa')}"
      />
      <path
        d="M 294 224 L 314 224 L 316 229 L 296 229 Z"
        class="transition-all duration-200 ${islandClass('jawa')}"
      />
      ${renderPulseIfSelected('jawa')}
      <rect x="212" y="256" width="88" height="19" rx="9.5" fill="#164e63" fill-opacity="0.9" stroke="#22d3ee" stroke-width="1" />
      <text x="256" y="269" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('jawa')}">
        ${escapeHtml(getIslandSymbol('jawa').icon)} Jawa
      </text>
    </g>

    <!-- 3. KALIMANTAN (AKTIF #3) -->
    <g
      data-island-select="kalimantan"
      role="button"
      tabindex="0"
      aria-label="Pulau Kalimantan — Pulau Aktif"
      aria-pressed="${selectedId === 'kalimantan'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 262 104 L 296 84 L 336 62 L 364 60 L 386 78 L 392 104 L 380 128 L 386 154 L 368 176 L 340 182 L 306 178 L 274 174 L 256 154 L 248 128 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('kalimantan')}"
      />
      ${renderPulseIfSelected('kalimantan')}
      <rect x="270" y="138" width="104" height="19" rx="9.5" fill="#2e1065" fill-opacity="0.9" stroke="#a78bfa" stroke-width="1" />
      <text x="322" y="151" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('kalimantan')}">
        ${escapeHtml(getIslandSymbol('kalimantan').icon)} Kalimantan
      </text>
    </g>

    <!-- 4. SULAWESI (AKTIF #4) -->
    <g
      data-island-select="sulawesi"
      role="button"
      tabindex="0"
      aria-label="Pulau Sulawesi — Pulau Aktif"
      aria-pressed="${selectedId === 'sulawesi'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 432 108 L 466 102 L 496 96 L 502 106 L 474 114 L 444 122 L 448 138 L 486 132 L 492 142 L 452 152 L 456 168 L 476 184 L 466 196 L 448 180 L 438 164 L 432 198 L 418 202 L 416 172 L 424 146 L 424 120 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('sulawesi')}"
      />
      ${renderPulseIfSelected('sulawesi')}
      <rect x="409" y="72" width="96" height="19" rx="9.5" fill="#451a03" fill-opacity="0.92" stroke="#fbbf24" stroke-width="1" />
      <text x="457" y="85" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('sulawesi')}">
        ${escapeHtml(getIslandSymbol('sulawesi').icon)} Sulawesi
      </text>
    </g>

    <!-- 5. KEPULAUAN NUSA TENGGARA (AKTIF #5 — Gugusan 4 Pulau Kosmos) -->
    <g
      data-island-select="nusa-tenggara"
      role="button"
      tabindex="0"
      aria-label="Kepulauan Nusa Tenggara — Pulau Aktif (Gugusan 4 Pulau Kosmos)"
      aria-pressed="${selectedId === 'nusa-tenggara'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path d="M 366 244 L 378 242 L 380 253 L 368 254 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 384 244 L 414 242 L 418 253 L 386 254 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 424 243 L 472 242 L 474 252 L 426 253 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 424 261 L 450 262 L 448 273 L 422 270 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 476 264 L 516 253 L 520 264 L 480 276 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <rect x="364" y="236" width="160" height="45" fill="transparent" />
      ${renderPulseIfSelected('nusa-tenggara')}
      <rect x="390" y="280" width="130" height="19" rx="9.5" fill="#4a044e" fill-opacity="0.92" stroke="#e879f9" stroke-width="1" />
      <text x="455" y="293" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('nusa-tenggara')}">
        ${escapeHtml(getIslandSymbol('nusa-tenggara').icon)} Nusa Tenggara
      </text>
    </g>

    <!-- 6. PULAU MALUKU (AKTIF #6 — Panca Dimensi Elemen) -->
    <g
      data-island-select="maluku"
      role="button"
      tabindex="0"
      aria-label="Pulau Maluku — Pulau Aktif (Panca Dimensi Elemen)"
      aria-pressed="${selectedId === 'maluku'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path d="M 544 104 L 560 96 L 566 112 L 578 108 L 572 126 L 560 132 L 558 148 L 548 146 L 550 124 L 540 116 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('maluku')}" />
      <path d="M 534 166 L 550 165 L 552 176 L 534 176 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('maluku')}" />
      <path d="M 558 164 L 598 166 L 596 178 L 558 176 Z" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('maluku')}" />
      <circle cx="586" cy="212" r="5" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('maluku')}" />
      <circle cx="566" cy="224" r="4.5" filter="url(#island-active-glow)" class="transition-all duration-200 ${islandClass('maluku')}" />
      <rect x="528" y="94" width="76" height="138" fill="transparent" />
      ${renderPulseIfSelected('maluku')}
      <rect x="520" y="184" width="92" height="19" rx="9.5" fill="#1e1b4b" fill-opacity="0.92" stroke="#818cf8" stroke-width="1" />
      <text x="566" y="197" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('maluku')}">
        ${escapeHtml(getIslandSymbol('maluku').icon)} Maluku
      </text>
    </g>

    <!-- 7. PAPUA (AKTIF #8 — Pulau Khusus Game & 13 Anomali) -->
    <g
      data-island-select="papua"
      role="button"
      tabindex="0"
      aria-label="Pulau Papua — Pulau Aktif Khusus Game (Monumen 13 Anomali)"
      aria-pressed="${selectedId === 'papua'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 616 132 L 642 124 L 656 138 L 650 152 L 672 150 L 704 146 L 740 152 L 764 166 L 762 238 L 732 232 L 714 214 L 686 196 L 664 188 L 652 174 L 634 164 L 618 152 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('papua')}"
      />
      ${renderPulseIfSelected('papua')}
      <rect x="660" y="198" width="92" height="19" rx="9.5" fill="#4c0519" fill-opacity="0.92" stroke="#fb7185" stroke-width="1" />
      <text x="706" y="211" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('papua')}">
        ${escapeHtml(getIslandSymbol('papua').icon)} Papua
      </text>
    </g>

    <!-- 8. PULAU BALI (AKTIF #1) -->
    <g
      data-island-select="bali"
      role="button"
      tabindex="0"
      aria-label="Pulau Bali — Pulau Aktif"
      aria-pressed="${selectedId === 'bali'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      ${renderPulseIfSelected('bali')}
      <path
        d="M 334 245 L 344 239 L 357 244 L 355 253 L 343 255 L 335 251 Z"
        filter="url(#island-active-glow)"
        class="transition-all duration-200 ${islandClass('bali')}"
      />
      <circle cx="346" cy="247" r="22" fill="transparent" />
      <rect x="308" y="207" width="76" height="19" rx="9.5" fill="#064e3b" fill-opacity="0.92" stroke="#34d399" stroke-width="1.1" />
      <text x="346" y="220" text-anchor="middle" font-size="10" class="pointer-events-none ${labelClass('bali')}">
        ${escapeHtml(getIslandSymbol('bali').icon)} Bali
      </text>
    </g>

    <!-- Kompas mini pojok kiri bawah -->
    <g transform="translate(36, 282)" opacity="0.65">
      <circle cx="0" cy="0" r="16" fill="#0f172a" fill-opacity="0.5" stroke="#94a3b8" stroke-width="1" />
      <path d="M 0 -11 L 3.5 0 L 0 11 L -3.5 0 Z" fill="#38bdf8" />
      <text x="0" y="-19" text-anchor="middle" font-size="8.5" fill="#e2e8f0" font-weight="700">U</text>
    </g>

    <!-- Legenda mini pojok kanan atas -->
    <g transform="translate(592, 16)">
      <rect x="0" y="0" width="194" height="44" rx="10" fill="#0f172a" fill-opacity="0.72" stroke="#334155" stroke-width="1" />
      <circle cx="15" cy="15" r="4.5" fill="#34d399" />
      <text x="26" y="18.5" font-size="10" fill="#d1fae5" font-weight="700">8/8 Pulau Nusantara Aktif</text>
      <circle cx="15" cy="31" r="4.5" fill="#fb7185" />
      <text x="26" y="34.5" font-size="10" fill="#fecdd3">Papua: Pulau Khusus Game</text>
    </g>
  </svg>`;
}

/**
 * Membuka Modal 🗺 Peta Nusantara.
 * @param {object} options
 * @param {boolean} [options.isOnIslandStage]
 * @param {string} [options.activeIslandId]
 * @param {string} [options.activeThemeId]
 * @param {string} [options.activeSpotId]
 * @param {(islandId: string) => void} [options.onEnterIsland]
 * @param {(landmark: object, islandCfg: object) => void} [options.onSelectIslandLandmark]
 */
export function openModalNusantara({
  isOnIslandStage = false,
  activeIslandId = DEFAULT_ISLAND_ID,
  activeThemeId = 'standar',
  activeHouseModel = '',
  activeSpotId = '',
  activeFacilityId = '',
  activeCosmosId = '',
  activeDimensionId = '',
  activeGameId = '',
  anomalyFoundCount = 0,
  gameStage = 'anomalies',
  onEnterIsland = () => {},
  onSelectIslandLandmark = () => {},
} = {}) {
  const dialog = ensureDialog();
  const normalizedCurrentIsland = normalizeActiveIslandId(activeIslandId);
  let selectedIslandId = normalizedCurrentIsland;

  function render() {
    const selected = ISLAND_BY_ID.get(selectedIslandId) || getIslandConfig(DEFAULT_ISLAND_ID);
    const isActiveIsland = selected.status === 'active';
    const styleSet = ACTIVE_PILL_STYLE[selected.id] || ACTIVE_PILL_STYLE.bali;
    const isCurrent3DIsland = isOnIslandStage && normalizedCurrentIsland === selected.id;

    const pillsMarkup = ALL_ISLANDS_LIST.map((island) => {
      const isSelected = island.id === selected.id;
      const isActive = island.status === 'active';
      const pillStyle = ACTIVE_PILL_STYLE[island.id];
      const btnClass = isActive
        ? isSelected
          ? pillStyle.selected
          : pillStyle.idle
        : isSelected
          ? 'border-amber-300/70 bg-amber-500/20 text-amber-100 font-semibold'
          : 'border-white/10 bg-slate-900/55 text-slate-300 hover:border-white/25 hover:text-white';

      const pillSym = getIslandSymbol(island.id);
      return `
        <button
          type="button"
          data-island-select="${escapeHtml(island.id)}"
          aria-pressed="${isSelected}"
          class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] transition active:scale-95 ${btnClass}"
        >
          ${escapeHtml(pillSym?.icon || (isActive ? '★' : ''))} ${escapeHtml(island.shortName)}
        </button>`;
    }).join('');

    const selectedIslandSym = getIslandSymbol(selected.id);
    const infoCardMarkup = isActiveIsland
      ? `
        <section class="space-y-3 rounded-2xl border p-4 ${styleSet.cardBorder}">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex min-w-0 flex-1 items-start gap-3">
              ${renderAssociationBadgeSvg(selectedIslandSym, {
                size: 46,
                shape: 'shield',
                fallbackIcon: selected.emoji,
                title: `Lambang ${selected.name}: ${selectedIslandSym.keyword}`,
              })}
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${styleSet.badge}">
                    ${escapeHtml(selectedIslandSym.icon)} ${escapeHtml(selectedIslandSym.keyword)} • ${escapeHtml(selected.badge)}
                  </span>
                  ${
                    isCurrent3DIsland
                      ? '<span class="rounded-full border border-teal-300/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold text-teal-200">Posisi 3D Anda Saat Ini</span>'
                      : ''
                  }
                </div>
                <h3 class="text-base font-bold text-white">
                  ${escapeHtml(selected.name)}
                </h3>
                <p class="text-xs leading-relaxed text-slate-200/90">
                  ${escapeHtml(selected.description)}
                </p>
              </div>
            </div>

            <button
              id="btn-nusantara-enter-3d"
              type="button"
              data-enter-island-3d="${escapeHtml(selected.id)}"
              class="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-md transition active:scale-[0.98] ${styleSet.cta}"
            >
              <span aria-hidden="true">🏝️</span>
              <span>${isCurrent3DIsland ? `Fokus Peta 3D ${escapeHtml(selected.shortName)}` : `Masuk Peta 3D ${escapeHtml(selected.name)}`}</span>
            </button>
          </div>

          <!-- 4 Pintasan Langsung ke 4 Konsep di Pulau Terpilih -->
          <div class="space-y-2 border-t border-white/10 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-slate-200">
                🧭 ${selected.landmarks.length} ${
                  selected.layoutMode === 'elements-5'
                    ? 'Dimensi Elemen'
                    : selected.layoutMode === 'papua-game'
                      ? 'Landmark Khusus Game'
                      : 'Konsep &amp; Landmark'
                } di ${escapeHtml(selected.name)}
              </span>
              <span class="rounded-full border border-white/15 bg-slate-950/60 px-2 py-0.5 text-[10px] text-slate-300">
                ${
                  selected.layoutMode === 'elements-5'
                    ? 'Panca Dimensi 360° • 0 Biaya DB'
                    : selected.layoutMode === 'papua-game'
                      ? 'Murni Klien • 0 Slot Papan Publik • 0 Biaya DB'
                      : 'Maks. 4 Konsep/Pulau • 0 Biaya DB'
                }
              </span>
            </div>

            <div class="grid gap-2 sm:grid-cols-2">
              ${selected.landmarks
                .map((landmark) => {
                  const isSpotActive =
                    landmark.action?.type === 'spot' && activeSpotId === landmark.action.spotId;
                  const isFacilityActive =
                    landmark.action?.type === 'facility' &&
                    activeFacilityId === landmark.action.facilityId;
                  const isCosmosActive =
                    landmark.action?.type === 'cosmos' &&
                    activeCosmosId === landmark.action.cosmosId;
                  const isDimensionActive =
                    landmark.action?.type === 'dimension' &&
                    activeDimensionId === landmark.action.dimensionId;
                  const isPapuaMonumentActive =
                    landmark.action?.type === 'papua-monument' &&
                    activeGameId === landmark.action.gameId;
                  const isThemeActive =
                    landmark.action?.type === 'theme-picker' &&
                    !activeSpotId &&
                    !activeFacilityId &&
                    !activeCosmosId &&
                    !activeDimensionId &&
                    !activeGameId &&
                    !isOnIslandStage &&
                    activeThemeId === landmark.action.themeId;
                  const isShowcaseActive =
                    landmark.action?.type === 'house-showcase' &&
                    !activeSpotId &&
                    !activeFacilityId &&
                    !activeCosmosId &&
                    !activeDimensionId &&
                    !activeGameId &&
                    !isOnIslandStage &&
                    activeHouseModel === landmark.action.houseModel;
                  const isHighlighted =
                    isSpotActive ||
                    isFacilityActive ||
                    isCosmosActive ||
                    isDimensionActive ||
                    isPapuaMonumentActive ||
                    isThemeActive ||
                    isShowcaseActive;
                  const isVoidHunterUnlocked =
                    landmark.lockKind === 'void-hunter' && gameStage === 'void_gate_unlocked';
                  const isLockedGameLandmark =
                    Boolean(landmark.locked) && !isVoidHunterUnlocked;
                  const actionHint =
                    landmark.action?.type === 'papua-monument'
                      ? 'Masuk Monumen 3D'
                      : landmark.action?.type === 'papua-locked'
                        ? isVoidHunterUnlocked
                          ? '🎭 Masuk Benteng'
                          : landmark.lockKind === 'void-hunter' && gameStage === 'treasure_hunt'
                            ? '🗺️ Tahap 2'
                            : '🔒 Terkunci'
                        : landmark.interior?.templateId
                          ? 'Masuk Interior 3D'
                          : landmark.action?.type === 'house-showcase'
                            ? 'Masuk Rumah 3D'
                            : landmark.action?.type === 'dimension'
                              ? 'Masuk Dimensi 3D'
                              : landmark.action?.type === 'cosmos'
                                ? 'Masuk Dunia Kosmos'
                                : landmark.action?.type === 'facility'
                                  ? 'Masuk Fasilitas 3D'
                                  : landmark.action?.type === 'spot'
                                    ? landmark.id === 'pelabuhan-sulawesi'
                                      ? 'Ke Spot Dermaga'
                                      : 'Masuk Spot 3D'
                                    : landmark.action?.type === 'theme-picker'
                                      ? 'Pilih Rumah / Demo'
                                      : landmark.action?.type === 'collection-board'
                                        ? 'Buka Koleksi'
                                        : landmark.action?.type === 'nusantara-port'
                                          ? 'Ke Spot Dermaga'
                                          : 'Masuk Wilayah';

                  const spotSym = getSpotSymbol(landmark.id);
                  return `
                    <button
                      type="button"
                      data-landmark-shortcut="${escapeHtml(landmark.id)}"
                      class="flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border ${
                        isLockedGameLandmark
                          ? 'border-white/10 bg-slate-950/45 opacity-85 hover:border-rose-300/35 hover:bg-slate-900/75'
                          : 'border-white/15 bg-slate-950/60 hover:border-white/35 hover:bg-slate-900/85'
                      } px-3 py-2.5 text-left transition active:scale-[0.99]${
                        isHighlighted ? ' ring-2 ring-emerald-300/75' : ''
                      }"
                    >
                      <div class="flex min-w-0 items-center gap-2.5">
                        ${renderAssociationBadgeSvg(spotSym, {
                          size: 36,
                          shape: 'circle',
                          fallbackIcon: landmark.emoji,
                          title: spotSym ? `${spotSym.keyword} — ${landmark.name}` : landmark.name,
                        })}
                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span class="truncate text-xs font-bold text-white">${escapeHtml(landmark.name)}</span>
                            ${
                              spotSym
                                ? `<span class="shrink-0 rounded-full border border-white/15 bg-slate-900/90 px-1.5 py-0.2 text-[9.5px] font-semibold text-slate-200">${escapeHtml(spotSym.keyword)}</span>`
                                : ''
                            }
                          </div>
                          <div class="truncate text-[10px] text-slate-300/90">${escapeHtml(landmark.subtitle)}</div>
                        </div>
                      </div>
                      <span class="shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        isLockedGameLandmark
                          ? 'border-rose-400/35 bg-rose-950/60 text-rose-200'
                          : isVoidHunterUnlocked
                            ? 'border-emerald-400/45 bg-emerald-950/70 text-emerald-200'
                            : 'border-white/15 bg-slate-900/80 text-sky-200'
                      }">
                        ${isHighlighted ? 'Aktif' : actionHint}
                      </span>
                    </button>`;
                })
                .join('')}
            </div>
          </div>
        </section>`
      : `
        <section class="space-y-3 rounded-2xl border border-amber-400/30 bg-slate-900/70 p-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                🚧 Wilayah Belum Dipetakan — Cadangan Ekspansi
              </span>
              <span class="rounded-full border border-white/15 bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300">
                ${escapeHtml(selected.regionTag)}
              </span>
            </div>
            <h3 class="text-base font-bold text-white">
              ${escapeHtml(selected.emoji)} ${escapeHtml(selected.name)}
            </h3>
            <p class="text-xs leading-relaxed text-slate-300">
              ${escapeHtml(selected.description)}
            </p>
          </div>

          <div class="rounded-xl border border-slate-700/80 bg-slate-950/55 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
            <strong class="text-amber-200">Cadangan Ekspansi Nusantara:</strong> Pemetaan 3D untuk <strong>${escapeHtml(selected.name)}</strong> belum dibuka (disiapkan untuk fase v2.5). Sementara itu, jelajahi <strong>7 Pulau Aktif</strong> yang sudah terbuka penuh (<strong>Bali</strong>, <strong>Jawa &amp; Perairan</strong>, <strong>Sumatra</strong>, <strong>Kalimantan</strong>, <strong>Sulawesi</strong>, <strong>Kepulauan Nusa Tenggara</strong>, dan <strong>Pulau Maluku</strong>).
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            ${(() => {
              const nextAct = getNextActiveIsland(selected.id, 'next');
              return `<button
                type="button"
                data-enter-island-3d="${escapeHtml(nextAct.id)}"
                class="cursor-pointer rounded-xl bg-teal-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 shadow-sm transition hover:bg-teal-300 active:scale-95"
              >
                ➡ Lanjut ke ${escapeHtml(nextAct.emoji)} ${escapeHtml(nextAct.name)}
              </button>`;
            })()}
            <div class="flex flex-wrap justify-end gap-1.5">
              ${ACTIVE_ISLANDS_LIST.map(
                (isl) => `
                  <button
                    type="button"
                    data-island-select="${escapeHtml(isl.id)}"
                    class="cursor-pointer rounded-lg border border-white/15 bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 transition hover:border-teal-300/60 hover:bg-slate-800 active:scale-95"
                  >
                    ${escapeHtml(isl.emoji)} ${escapeHtml(isl.shortName)}
                  </button>`
              ).join('')}
            </div>
          </div>
        </section>`;

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-slate-950/45">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-teal-300/40 bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">
                Kepulauan Indonesia • 2D SVG Ringan
              </span>
              <span class="rounded-full border border-emerald-300/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                8/8 Pulau Nusantara Aktif • Lengkap
              </span>
            </div>
            <h2 id="modal-nusantara-title" class="text-lg font-bold tracking-tight text-white">
              🗺️ Peta Nusantara
            </h2>
            <p class="modal-landscape-desc text-xs text-slate-300">
              Seluruh 8/8 Pulau Nusantara kini terbuka (Bali, Jawa, Sumatra, Kalimantan, Sulawesi, Nusa Tenggara, Maluku, &amp; Pulau Khusus Game Papua). Klik pulau untuk masuk Peta 3D atau pintasan landmarknya.
            </p>
          </div>
          <button
            type="button"
            data-close-nusantara
            aria-label="Tutup Peta Nusantara"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-nusantara-body
          class="modal-landscape-body modal-scroll-body min-h-0 flex-1 space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          <!-- Kanvas Peta 2D SVG Interaktif -->
          <div class="overflow-hidden rounded-2xl border border-teal-400/25 bg-slate-950/65 p-2 shadow-inner sm:p-3">
            ${buildNusantaraSvg(selected.id)}
          </div>

          <!-- Pintasan Nama Pulau -->
          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih Pulau Nusantara">
            ${pillsMarkup}
          </div>

          <!-- Panel Info Ringkas Pulau Terpilih -->
          ${infoCardMarkup}
        </div>

        <footer class="modal-landscape-footer flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/55 px-5 py-3">
          <span class="text-[11px] text-slate-300/90">
            0 beban FPS 3D • 0 biaya baca/tulis database
          </span>
          <button
            type="button"
            data-close-nusantara
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-nusantara]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    dialog.querySelectorAll('[data-island-select]').forEach((el) => {
      const selectThis = () => {
        const nextId = el.getAttribute('data-island-select');
        if (!nextId || !ISLAND_BY_ID.has(nextId)) return;
        selectedIslandId = nextId;
        render();
      };

      el.addEventListener('click', selectThis);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectThis();
        }
      });
    });

    dialog.querySelector('[data-enter-island-3d]')?.addEventListener('click', (e) => {
      const targetIslandId = e.currentTarget.getAttribute('data-enter-island-3d');
      if (!targetIslandId) return;
      dialog.close();
      onEnterIsland(targetIslandId);
    });

    dialog.querySelectorAll('[data-landmark-shortcut]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const landmarkId = btn.getAttribute('data-landmark-shortcut');
        const landmark = selected.landmarks.find((lm) => lm.id === landmarkId);
        if (!landmark) return;
        dialog.close();
        onSelectIslandLandmark(landmark, selected);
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

export function closeModalNusantara() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalNusantaraOpen() {
  return Boolean(dialogEl?.open);
}
