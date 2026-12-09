/**
 * Modal "🗺 Peta Nusantara" — Peta 2D SVG Interaktif Ringan Kepulauan Indonesia (Fase v1.4.7).
 *
 * Prinsip efisiensi:
 * - 100% 2D SVG inline ringan: 0 beban FPS tambahan pada WebGLRenderer, 0 biaya read/write DB.
 * - Nama pulau asli Indonesia sebagai jangkar memori spasial (Method of Loci).
 * - Pulau Bali ditetapkan sebagai Pulau Aktif #1 (Terbuka) dengan akses cepat ke
 *   Peta 3D Pulau Bali, Rumah Standar, Balon Angkasa, serta pratinjau/placeholder
 *   3 rute persinggahan laut & udara (yang akan disambungkan pada Gelombang 2).
 * - 7 gugusan pulau lainnya tetap dapat diklik namun berstatus
 *   "Wilayah Belum Dipetakan — Segera Hadir" hingga Pulau Bali penuh.
 * - Mempertahankan proteksi jeda anti click-through (350ms) untuk perangkat layar sentuh.
 */

const OPEN_CLICK_GUARD_MS = 350;

export const NUSANTARA_ISLANDS = Object.freeze([
  {
    id: 'bali',
    name: 'Pulau Bali',
    shortName: 'Bali',
    regionTag: 'Pulau Aktif #1 — Terbuka',
    emoji: '🏝️',
    status: 'active',
    description:
      'Pulau perdana Rumah Memori 3D yang telah dipetakan penuh — menampung 4 Teritori Tetap (Rumah, Sekolah, Taman, Bengkel), Rumah Standar, Balon Angkasa, serta gerbang rute laut & udara.',
    labelX: 346,
    labelY: 274,
  },
  {
    id: 'sumatra',
    name: 'Pulau Sumatra',
    shortName: 'Sumatra',
    regionTag: 'Gugusan Barat Nusantara',
    emoji: '🌋',
    status: 'locked',
    description:
      'Bentang pegunungan Bukit Barisan dan danau vulkanik yang kelak disiapkan sebagai zona memori daratan barat.',
    labelX: 108,
    labelY: 136,
  },
  {
    id: 'jawa',
    name: 'Pulau Jawa',
    shortName: 'Jawa',
    regionTag: 'Poros Selatan Nusantara',
    emoji: '🏛️',
    status: 'locked',
    description:
      'Jalur kota pustaka dan peradaban selatan yang akan dipetakan sebagai ekspansi utama berikutnya.',
    labelX: 252,
    labelY: 266,
  },
  {
    id: 'kalimantan',
    name: 'Pulau Kalimantan',
    shortName: 'Kalimantan',
    regionTag: 'Jantung Hutan & Sungai',
    emoji: '🌳',
    status: 'locked',
    description:
      'Jaringan sungai besar dan rimba tropis luas untuk jangkar memori berbasis jalur air daratan.',
    labelX: 316,
    labelY: 126,
  },
  {
    id: 'sulawesi',
    name: 'Pulau Sulawesi',
    shortName: 'Sulawesi',
    regionTag: 'Kepulauan Tengah',
    emoji: '🧭',
    status: 'locked',
    description:
      'Empat semenanjung unik di jantung Nusantara yang ideal sebagai kompas percabangan memori lintas bidang.',
    labelX: 454,
    labelY: 152,
  },
  {
    id: 'nusa-tenggara',
    name: 'Nusa Tenggara',
    shortName: 'Nusa Tenggara',
    regionTag: 'Rantai Kepulauan Tenggara',
    emoji: '⛵',
    status: 'locked',
    description:
      'Rangkaian pulau tropis dari Lombok hingga Timor di sebelah timur Bali yang terhubung lewat jalur pelayaran.',
    labelX: 452,
    labelY: 286,
  },
  {
    id: 'maluku',
    name: 'Kepulauan Maluku',
    shortName: 'Maluku',
    regionTag: 'Kepulauan Rempah Timur',
    emoji: '⚓',
    status: 'locked',
    description:
      'Gugusan kepulauan bahari bersejarah di perairan timur Nusantara untuk arsip pelayaran dan sejarah.',
    labelX: 566,
    labelY: 170,
  },
  {
    id: 'papua',
    name: 'Pulau Papua',
    shortName: 'Papua',
    regionTag: 'Cakrawala Timur Nusantara',
    emoji: '🏔️',
    status: 'locked',
    description:
      'Bentang pegunungan tinggi dan lembah purba di ujung timur Indonesia sebagai puncak ekspansi kepulauan.',
    labelX: 694,
    labelY: 186,
  },
]);

const ISLAND_BY_ID = new Map(NUSANTARA_ISLANDS.map((island) => [island.id, island]));

// Pratinjau 3 rute persinggahan dari Pulau Bali (siap dihubungkan ke 3 Spot 3D pada Gelombang 2)
const BALI_ROUTE_PREVIEWS = Object.freeze([
  {
    id: 'spot-dermaga',
    emoji: '⚓',
    name: 'Selat Bali — Spot Dermaga',
    kind: 'Rute Laut',
    hint: 'Dermaga kayu & mercusuar menuju Rumah Perahu Laut',
    accentClass: 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:border-cyan-300/65 hover:bg-cyan-500/20',
  },
  {
    id: 'spot-kapal-selam',
    emoji: '🤿',
    name: 'Perairan Dalam — Spot Kapal Selam',
    kind: 'Rute Laut Dalam',
    hint: 'Dek observasi laut dalam menuju Tabung Bawah Air',
    accentClass: 'border-teal-400/35 bg-teal-500/10 text-teal-200 hover:border-teal-300/65 hover:bg-teal-500/20',
  },
  {
    id: 'spot-airship',
    emoji: '🛩️',
    name: 'Jalur Udara — Spot Airship',
    kind: 'Rute Udara',
    hint: 'Dek pesawat udara di atas awan menuju Balon Angkasa & Gua',
    accentClass: 'border-sky-400/35 bg-sky-500/10 text-sky-200 hover:border-sky-300/65 hover:bg-sky-500/20',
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
    'hud-glass m-auto w-[calc(100%-1.5rem)] max-w-4xl rounded-2xl border border-teal-300/35 bg-slate-950/80 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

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
 * Menghasilkan peta 2D SVG interaktif Kepulauan Indonesia dengan penanda Pulau Bali menyala.
 */
function buildNusantaraSvg(selectedId) {
  const islandClass = (id, isActive = false) => {
    const isSelected = selectedId === id;
    if (isActive) {
      return isSelected
        ? 'fill-emerald-400 stroke-emerald-100 stroke-[2.2]'
        : 'fill-emerald-400/90 stroke-teal-200 stroke-[1.6]';
    }
    return isSelected
      ? 'fill-slate-600/95 stroke-amber-300 stroke-[2]'
      : 'fill-slate-700/75 stroke-slate-400/65 stroke-[1.2] hover:fill-slate-600/85 hover:stroke-sky-300/80';
  };

  const labelClass = (id, isActive = false) => {
    const isSelected = selectedId === id;
    if (isActive) {
      return 'fill-emerald-200 font-bold';
    }
    return isSelected ? 'fill-amber-200 font-bold' : 'fill-slate-300/90 font-semibold';
  };

  return `
  <svg
    viewBox="0 0 800 320"
    role="img"
    aria-label="Peta 2D Interaktif Kepulauan Indonesia — Pulau Bali Aktif #1"
    class="h-auto w-full select-none"
  >
    <defs>
      <radialGradient id="nusantara-ocean-glow" cx="44%" cy="76%" r="58%">
        <stop offset="0%" stop-color="#0d9488" stop-opacity="0.28" />
        <stop offset="52%" stop-color="#0369a1" stop-opacity="0.16" />
        <stop offset="100%" stop-color="#020617" stop-opacity="0.08" />
      </radialGradient>
      <filter id="bali-glow" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="4" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>

    <!-- Latar Perairan Nusantara + Garis Khatulistiwa -->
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

    <!-- Garis pratinjau jalur laut & udara dari Pulau Bali (Gelombang 2) -->
    <g fill="none" stroke-linecap="round" stroke-dasharray="3 4" opacity="0.65">
      <path d="M 336 248 Q 324 265 310 274" stroke="#22d3ee" stroke-width="1.5" />
      <path d="M 346 254 Q 350 282 365 296" stroke="#2dd4bf" stroke-width="1.5" />
      <path d="M 348 238 Q 368 206 392 198" stroke="#7dd3fc" stroke-width="1.5" />
    </g>

    <!-- 1. SUMATRA -->
    <g
      data-island-select="sumatra"
      role="button"
      tabindex="0"
      aria-label="Pulau Sumatra — Belum dipetakan"
      aria-pressed="${selectedId === 'sumatra'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 46 56 L 64 52 L 86 72 L 116 96 L 144 128 L 166 154 L 182 184 L 188 204 L 172 212 L 154 196 L 136 174 L 112 152 L 86 122 L 64 94 L 46 72 Z"
        class="transition-all duration-200 ${islandClass('sumatra')}"
      />
      <circle cx="170" cy="148" r="5" class="transition-all duration-200 ${islandClass('sumatra')}" />
      <text x="98" y="156" text-anchor="middle" font-size="11.5" class="pointer-events-none ${labelClass('sumatra')}">
        Sumatra
      </text>
    </g>

    <!-- 2. JAWA -->
    <g
      data-island-select="jawa"
      role="button"
      tabindex="0"
      aria-label="Pulau Jawa — Belum dipetakan"
      aria-pressed="${selectedId === 'jawa'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 188 220 L 218 219 L 254 226 L 288 230 L 318 234 L 328 242 L 320 250 L 288 249 L 248 246 L 210 241 L 188 234 Z"
        class="transition-all duration-200 ${islandClass('jawa')}"
      />
      <path
        d="M 294 224 L 314 224 L 316 229 L 296 229 Z"
        class="transition-all duration-200 ${islandClass('jawa')}"
      />
      <text x="256" y="268" text-anchor="middle" font-size="11.5" class="pointer-events-none ${labelClass('jawa')}">
        Jawa
      </text>
    </g>

    <!-- 3. KALIMANTAN -->
    <g
      data-island-select="kalimantan"
      role="button"
      tabindex="0"
      aria-label="Pulau Kalimantan — Belum dipetakan"
      aria-pressed="${selectedId === 'kalimantan'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 262 104 L 296 84 L 336 62 L 364 60 L 386 78 L 392 104 L 380 128 L 386 154 L 368 176 L 340 182 L 306 178 L 274 174 L 256 154 L 248 128 Z"
        class="transition-all duration-200 ${islandClass('kalimantan')}"
      />
      <text x="320" y="132" text-anchor="middle" font-size="11.5" class="pointer-events-none ${labelClass('kalimantan')}">
        Kalimantan
      </text>
    </g>

    <!-- 4. SULAWESI -->
    <g
      data-island-select="sulawesi"
      role="button"
      tabindex="0"
      aria-label="Pulau Sulawesi — Belum dipetakan"
      aria-pressed="${selectedId === 'sulawesi'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 432 108 L 466 102 L 496 96 L 502 106 L 474 114 L 444 122 L 448 138 L 486 132 L 492 142 L 452 152 L 456 168 L 476 184 L 466 196 L 448 180 L 438 164 L 432 198 L 418 202 L 416 172 L 424 146 L 424 120 Z"
        class="transition-all duration-200 ${islandClass('sulawesi')}"
      />
      <text x="456" y="122" text-anchor="middle" font-size="11" class="pointer-events-none ${labelClass('sulawesi')}">
        Sulawesi
      </text>
    </g>

    <!-- 5. NUSA TENGGARA -->
    <g
      data-island-select="nusa-tenggara"
      role="button"
      tabindex="0"
      aria-label="Nusa Tenggara — Belum dipetakan"
      aria-pressed="${selectedId === 'nusa-tenggara'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <!-- Lombok, Sumbawa, Flores, Sumba, Timor -->
      <path d="M 366 244 L 378 242 L 380 253 L 368 254 Z" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 384 244 L 414 242 L 418 253 L 386 254 Z" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 424 243 L 472 242 L 474 252 L 426 253 Z" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 424 261 L 450 262 L 448 273 L 422 270 Z" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <path d="M 476 264 L 516 253 L 520 264 L 480 276 Z" class="transition-all duration-200 ${islandClass('nusa-tenggara')}" />
      <!-- Area klik transparan agar rangkaian pulau kecil mudah di-tap -->
      <rect x="364" y="236" width="160" height="45" fill="transparent" />
      <text x="456" y="294" text-anchor="middle" font-size="11" class="pointer-events-none ${labelClass('nusa-tenggara')}">
        Nusa Tenggara
      </text>
    </g>

    <!-- 6. MALUKU -->
    <g
      data-island-select="maluku"
      role="button"
      tabindex="0"
      aria-label="Kepulauan Maluku — Belum dipetakan"
      aria-pressed="${selectedId === 'maluku'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <!-- Halmahera, Buru, Seram, Kepulauan selatan -->
      <path d="M 544 104 L 560 96 L 566 112 L 578 108 L 572 126 L 560 132 L 558 148 L 548 146 L 550 124 L 540 116 Z" class="transition-all duration-200 ${islandClass('maluku')}" />
      <path d="M 534 166 L 550 165 L 552 176 L 534 176 Z" class="transition-all duration-200 ${islandClass('maluku')}" />
      <path d="M 558 164 L 598 166 L 596 178 L 558 176 Z" class="transition-all duration-200 ${islandClass('maluku')}" />
      <circle cx="586" cy="212" r="5" class="transition-all duration-200 ${islandClass('maluku')}" />
      <circle cx="566" cy="224" r="4.5" class="transition-all duration-200 ${islandClass('maluku')}" />
      <rect x="528" y="94" width="76" height="138" fill="transparent" />
      <text x="568" y="196" text-anchor="middle" font-size="11" class="pointer-events-none ${labelClass('maluku')}">
        Maluku
      </text>
    </g>

    <!-- 7. PAPUA -->
    <g
      data-island-select="papua"
      role="button"
      tabindex="0"
      aria-label="Pulau Papua — Belum dipetakan"
      aria-pressed="${selectedId === 'papua'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <path
        d="M 616 132 L 642 124 L 656 138 L 650 152 L 672 150 L 704 146 L 740 152 L 764 166 L 762 238 L 732 232 L 714 214 L 686 196 L 664 188 L 652 174 L 634 164 L 618 152 Z"
        class="transition-all duration-200 ${islandClass('papua')}"
      />
      <text x="706" y="186" text-anchor="middle" font-size="11.5" class="pointer-events-none ${labelClass('papua')}">
        Papua
      </text>
    </g>

    <!-- 8. PULAU BALI (AKTIF #1 — TERBUKA & MENYALA) -->
    <g
      data-island-select="bali"
      role="button"
      tabindex="0"
      aria-label="Pulau Bali — Pulau Aktif #1 (Terbuka)"
      aria-pressed="${selectedId === 'bali'}"
      class="nusantara-island cursor-pointer focus:outline-none"
    >
      <!-- Cincin radar aktif menyala -->
      <circle cx="346" cy="247" r="19" fill="#10b981" fill-opacity="0.16" stroke="#34d399" stroke-width="1.2" class="nusantara-bali-pulse" />
      <circle cx="346" cy="247" r="12" fill="#10b981" fill-opacity="0.26" />
      <!-- Siluet Pulau Bali (diperjelas sedikit agar nyaman di-tap di HP & PC) -->
      <path
        d="M 334 245 L 344 239 L 357 244 L 355 253 L 343 255 L 335 251 Z"
        filter="url(#bali-glow)"
        class="transition-all duration-200 ${islandClass('bali', true)}"
      />
      <!-- Pin indikator di atas Bali -->
      <circle cx="346" cy="247" r="2.6" fill="#ecfdf5" />
      <!-- Hit target luas untuk jari di HP -->
      <circle cx="346" cy="247" r="24" fill="transparent" />

      <!-- Label badge Bali -->
      <rect x="307" y="207" width="78" height="20" rx="10" fill="#064e3b" fill-opacity="0.92" stroke="#34d399" stroke-width="1.2" />
      <text x="346" y="220.5" text-anchor="middle" font-size="10.5" class="pointer-events-none ${labelClass('bali', true)}">
        ★ Bali (#1)
      </text>
    </g>

    <!-- Kompas mini pojok kiri bawah -->
    <g transform="translate(36, 282)" opacity="0.65">
      <circle cx="0" cy="0" r="16" fill="#0f172a" fill-opacity="0.5" stroke="#94a3b8" stroke-width="1" />
      <path d="M 0 -11 L 3.5 0 L 0 11 L -3.5 0 Z" fill="#38bdf8" />
      <text x="0" y="-19" text-anchor="middle" font-size="8.5" fill="#e2e8f0" font-weight="700">U</text>
    </g>

    <!-- Legenda mini pojok kanan atas -->
    <g transform="translate(612, 18)">
      <rect x="0" y="0" width="174" height="44" rx="10" fill="#0f172a" fill-opacity="0.6" stroke="#334155" stroke-width="1" />
      <circle cx="15" cy="15" r="4.5" fill="#34d399" />
      <text x="26" y="18.5" font-size="10" fill="#d1fae5" font-weight="600">Pulau Aktif (Terbuka)</text>
      <circle cx="15" cy="31" r="4.5" fill="#475569" stroke="#94a3b8" stroke-width="1" />
      <text x="26" y="34.5" font-size="10" fill="#cbd5e1">Belum Dipetakan</text>
    </g>
  </svg>`;
}

/**
 * Membuka Modal 🗺 Peta Nusantara.
 * @param {object} options
 * @param {boolean} [options.isOnIslandStage]
 * @param {string} [options.activeThemeId]
 * @param {() => void} [options.onEnterBaliIsland]
 * @param {() => void} [options.onEnterStandardHouse]
 * @param {() => void} [options.onEnterBalonAngkasa]
 * @param {(spotInfo: object) => void} [options.onSelectSpotPreview]
 */
export function openModalNusantara({
  isOnIslandStage = false,
  activeThemeId = 'standar',
  onEnterBaliIsland = () => {},
  onEnterStandardHouse = () => {},
  onEnterBalonAngkasa = () => {},
  onSelectSpotPreview = null,
} = {}) {
  const dialog = ensureDialog();
  let selectedIslandId = 'bali';
  let previewNotice = '';

  function render() {
    const selected = ISLAND_BY_ID.get(selectedIslandId) || ISLAND_BY_ID.get('bali');
    const isBali = selected.status === 'active';

    const pillsMarkup = NUSANTARA_ISLANDS.map((island) => {
      const isSelected = island.id === selected.id;
      const isActive = island.status === 'active';
      const btnClass = isActive
        ? isSelected
          ? 'border-emerald-300 bg-emerald-400/95 text-slate-950 font-bold shadow-sm'
          : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
        : isSelected
          ? 'border-amber-300/70 bg-amber-500/20 text-amber-100 font-semibold'
          : 'border-white/10 bg-slate-900/55 text-slate-300 hover:border-white/25 hover:text-white';

      return `
        <button
          type="button"
          data-island-select="${escapeHtml(island.id)}"
          aria-pressed="${isSelected}"
          class="cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] transition active:scale-95 ${btnClass}"
        >
          ${isActive ? '★ ' : ''}${escapeHtml(island.shortName)}
        </button>`;
    }).join('');

    const infoCardMarkup = isBali
      ? `
        <section class="space-y-3 rounded-2xl border border-emerald-400/35 bg-emerald-950/30 p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="rounded-full border border-emerald-300/50 bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  ✨ ${escapeHtml(selected.regionTag)}
                </span>
                ${
                  isOnIslandStage
                    ? '<span class="rounded-full border border-teal-300/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold text-teal-200">Posisi Anda Saat Ini</span>'
                    : ''
                }
              </div>
              <h3 class="text-base font-bold text-white">
                ${escapeHtml(selected.emoji)} ${escapeHtml(selected.name)}
              </h3>
              <p class="text-xs leading-relaxed text-slate-200/90">
                ${escapeHtml(selected.description)}
              </p>
            </div>
          </div>

          <!-- Tombol Akses Cepat Pulau Bali -->
          <div class="grid gap-2 sm:grid-cols-3">
            <button
              id="btn-nusantara-bali-3d"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:bg-emerald-300 active:scale-[0.98]"
            >
              <span aria-hidden="true">🏝️</span>
              <span>${isOnIslandStage ? 'Fokus Peta 3D Bali' : 'Masuk Peta 3D Pulau Bali'}</span>
            </button>

            <button
              id="btn-nusantara-rumah-standar"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-slate-900/65 px-3.5 py-2.5 text-xs font-semibold text-emerald-100 transition hover:border-emerald-300/80 hover:bg-slate-900/90 active:scale-[0.98]"
            >
              <span aria-hidden="true">🏡</span>
              <span>Rumah Standar</span>
            </button>

            <button
              id="btn-nusantara-balon"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-sky-300/40 bg-slate-900/65 px-3.5 py-2.5 text-xs font-semibold text-sky-100 transition hover:border-sky-300/80 hover:bg-slate-900/90 active:scale-[0.98]"
            >
              <span aria-hidden="true">🎈</span>
              <span>${activeThemeId === 'balon-angkasa' ? 'Balon Angkasa (Aktif)' : 'Balon Angkasa'}</span>
            </button>
          </div>

          <!-- Pratinjau Rute Laut & Udara (siap disambungkan ke 3 Spot 3D Gelombang 2) -->
          <div class="space-y-2 border-t border-emerald-400/20 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-teal-200">
                🧭 Rute Laut &amp; Udara Pulau Bali (Pratinjau Gelombang 2)
              </span>
              <span class="rounded-full border border-white/15 bg-slate-900/65 px-2 py-0.5 text-[10px] text-slate-300">
                3 Spot Persinggahan • Rp 0 DB
              </span>
            </div>

            <div class="grid gap-2 sm:grid-cols-3">
              ${BALI_ROUTE_PREVIEWS.map(
                (spot) => `
                <button
                  type="button"
                  data-spot-preview="${escapeHtml(spot.id)}"
                  class="flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition active:scale-[0.98] ${spot.accentClass}"
                >
                  <div class="flex w-full items-center justify-between gap-1.5">
                    <span class="text-xs font-bold text-white">${escapeHtml(spot.emoji)} ${escapeHtml(spot.kind)}</span>
                    <span class="rounded-md bg-slate-950/60 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200">
                      Gel. 2
                    </span>
                  </div>
                  <span class="text-[11px] font-semibold">${escapeHtml(spot.name)}</span>
                  <span class="text-[10px] leading-snug text-slate-300/90">${escapeHtml(spot.hint)}</span>
                </button>`
              ).join('')}
            </div>

            ${
              previewNotice
                ? `<p role="status" class="rounded-xl border border-teal-400/35 bg-teal-500/15 px-3 py-2 text-[11px] text-teal-100">
                    ${escapeHtml(previewNotice)}
                  </p>`
                : ''
            }
          </div>
        </section>`
      : `
        <section class="space-y-3 rounded-2xl border border-amber-400/30 bg-slate-900/70 p-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  🚧 Wilayah Belum Dipetakan — Segera Hadir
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
          </div>

          <div class="rounded-xl border border-slate-700/80 bg-slate-950/55 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
            <strong class="text-amber-200">Ekspansi Bertahap:</strong> Pemetaan 3D untuk <strong>${escapeHtml(selected.name)}</strong> belum dibuka (tanpa pratinjau 3D). Pulau baru di Peta Nusantara akan dibuka secara bertahap setelah kapasitas komunitas di <strong>Pulau Bali (Pulau Aktif #1)</strong> penuh.
          </div>

          <div class="flex justify-end">
            <button
              type="button"
              data-island-select="bali"
              class="cursor-pointer rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-95"
            >
              ↩ Kembali ke Pulau Bali (Aktif #1)
            </button>
          </div>
        </section>`;

    dialog.innerHTML = `
      <div class="flex max-h-[90dvh] flex-col bg-slate-950/45">
        <header class="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border border-teal-300/40 bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200">
                Kepulauan Indonesia • 2D SVG Ringan
              </span>
              <span class="rounded-full border border-emerald-300/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                Aktif #1: Pulau Bali
              </span>
            </div>
            <h2 id="modal-nusantara-title" class="text-lg font-bold tracking-tight text-white">
              🗺️ Peta Nusantara
            </h2>
            <p class="text-xs text-slate-300">
              Pilih pulau di peta Kepulauan Indonesia sebagai jangkar memori geografis Anda.
            </p>
          </div>
          <button
            type="button"
            data-close-nusantara
            aria-label="Tutup Peta Nusantara"
            class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-nusantara-body
          class="space-y-3.5 overflow-y-auto px-4 py-4 sm:px-5${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          <!-- Kanvas Peta 2D SVG Interaktif -->
          <div class="overflow-hidden rounded-2xl border border-teal-400/25 bg-slate-950/65 p-2 shadow-inner sm:p-3">
            ${buildNusantaraSvg(selected.id)}
          </div>

          <!-- Pintasan Nama Pulau (Memudahkan tap di layar HP kecil) -->
          <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih Pulau Nusantara">
            ${pillsMarkup}
          </div>

          <!-- Panel Info Ringkas Pulau Terpilih -->
          ${infoCardMarkup}
        </div>

        <footer class="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/55 px-5 py-3">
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
        previewNotice = '';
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

    dialog.querySelector('#btn-nusantara-bali-3d')?.addEventListener('click', () => {
      dialog.close();
      onEnterBaliIsland();
    });

    dialog.querySelector('#btn-nusantara-rumah-standar')?.addEventListener('click', () => {
      dialog.close();
      onEnterStandardHouse();
    });

    dialog.querySelector('#btn-nusantara-balon')?.addEventListener('click', () => {
      dialog.close();
      onEnterBalonAngkasa();
    });

    dialog.querySelectorAll('[data-spot-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spotId = btn.getAttribute('data-spot-preview');
        const spot = BALI_ROUTE_PREVIEWS.find((item) => item.id === spotId);
        if (!spot) return;

        if (typeof onSelectSpotPreview === 'function') {
          onSelectSpotPreview(spot);
        }
        previewNotice = `${spot.emoji} ${spot.name} (${spot.kind}) disiapkan sebagai Spot Persinggahan 3D berbiaya Rp 0 DB pada Gelombang 2!`;
        render();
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
