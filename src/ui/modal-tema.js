/**
 * Panel Personalisasi Ringan Khusus Pemilik (`Atur Tampilan`).
 *
 * Fitur:
 * - Input Nama / Topik Rumah (dibatasi `LIMITS.maxHouseNameLength` = 60 karakter) + tombol simpan judul cepat
 * - Grid pilihan cepat Emblem Emoji kurasi (tanpa upload gambar)
 * - Pilihan preset Warna Tembok dan Warna Langit yang estetik
 * - Tombol "Reset ke Otomatis" (mengembalikan tema deterministik berbasis hash ID)
 * - Menyimpan `nama` & `tema` ke dokumen Firestore `rumah_users` (tanpa mengubah `slug`) dan langsung
 *   memperbarui tampilan 3D + HUD secara real-time.
 */

import { LIMITS } from '../config/limits.js';
import {
  DEFAULT_FENCE_COLOR,
  EMBLEM_PRESETS,
  FENCE_PALETTE,
  SKY_PALETTE,
  WALL_PALETTE,
  generateAutoIdentity,
  resolveHouseIdentity,
} from '../engine/identity.js';
import {
  ENVIRONMENT_THEMES,
  getThemeConfig,
  normalizeThemeId,
} from '../engine/themes.js';
import {
  getDefaultHouseModel,
  getHouseModelsForTheme,
  resolveHouseModel,
} from '../config/house-models.js';
import {
  DEFAULT_WALL_PATTERN,
  WALL_PATTERNS,
  normalizeWallPattern,
} from '../engine/wall-textures.js';
import {
  DEFAULT_HORIZON_THEME,
  HORIZON_THEMES,
  normalizeHorizonTheme,
} from '../engine/horizon-ring.js';
import {
  DEFAULT_WEATHER_MODE,
  WEATHER_MODE_OPTIONS,
  normalizeWeatherMode,
} from '../engine/weather-system.js';
import { confirmDeleteAction } from './modal-confirm.js';
import {
  MAX_FENCE_IMAGE_URL_LENGTH,
  MAX_MURAL_URL_LENGTH,
} from '../config/rumah-store.js';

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
 * @param {(payload: { nama: string, themeId: string, tema: { warnaTembok: string, warnaLangit: string, emblemEmoji: string }, portalHorizon: object }) => Promise<object>} options.onSaveTema
 * @param {(newName: string) => Promise<object>} [options.onUpdateName]
 */
export function openModalTema({
  house,
  muralStatus = null,
  fenceImageStatus = null,
  currentWeatherMode = DEFAULT_WEATHER_MODE,
  onChangeWeatherMode = null,
  onSaveTema,
  onUpdateName = null,
}) {
  if (!house || house.isDemo) return;

  const dialog = ensureDialog();
  const initial = resolveHouseIdentity(house);

  let selectedNama = initial.nama;
  let savedNama = initial.nama;
  let selectedEmblem = initial.emblemEmoji;
  let selectedWall = initial.warnaTembok;
  let selectedSky = initial.warnaLangit;
  let selectedThemeId = normalizeThemeId(house.themeId);
  let selectedHouseModel = resolveHouseModel(selectedThemeId, house.houseModel);
  let selectedWallPattern = normalizeWallPattern(house.wallPattern);
  let selectedHorizonTheme = normalizeHorizonTheme(house.horizonTheme);
  let selectedWeatherMode = normalizeWeatherMode(currentWeatherMode);
  let draftMuralUrl = String(house.muralUrl || '').trim();
  let selectedFenceColor = String(house.fenceColor || '').trim() || DEFAULT_FENCE_COLOR;
  let draftFenceImageUrl = String(house.fenceImageUrl || '').trim();
  let portalBalonSlug = house?.portalHorizon?.['balon-portal']?.slug || '';
  let portalPerahuSlug = house?.portalHorizon?.['perahu-portal']?.slug || '';
  let portalJalanSlug = house?.portalHorizon?.['ujung-jalan-portal']?.slug || '';
  let portalBasementSlug = house?.portalHorizon?.['basement-portal']?.slug || '';
  let errorMsg = '';
  let successMsg = '';
  let isSaving = false;
  let isSavingName = false;

  function render() {
    const activeEnvTheme = getThemeConfig(selectedThemeId);
    const availableModels = getHouseModelsForTheme(selectedThemeId);
    selectedHouseModel = resolveHouseModel(selectedThemeId, selectedHouseModel);
    const activeModelCfg =
      availableModels.find((m) => m.id === selectedHouseModel) || availableModels[0];
    const themeOptions = ENVIRONMENT_THEMES.map(
      (item) =>
        `<option value="${item.id}" ${item.id === selectedThemeId ? 'selected' : ''}>${escapeHtml(item.emoji)} ${escapeHtml(item.label)}</option>`
    ).join('');
    const houseModelCards = availableModels
      .map((model) => {
        const active = model.id === selectedHouseModel;
        return `
          <button
            type="button"
            data-pick-house-model="${escapeHtml(model.id)}"
            aria-pressed="${active}"
            class="flex cursor-pointer flex-col gap-1 rounded-xl border p-2.5 text-left transition active:scale-[0.98] ${
              active
                ? 'border-emerald-400 bg-emerald-500/15 text-white ring-2 ring-emerald-400/35'
                : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
            }"
          >
            <div class="flex items-center gap-1.5 text-xs font-bold">
              <span aria-hidden="true">${escapeHtml(model.emoji)}</span>
              <span class="truncate">${escapeHtml(model.shortLabel)}</span>
            </div>
            <p class="line-clamp-2 text-[10px] leading-snug text-slate-400">
              ${escapeHtml(model.description)}
            </p>
          </button>`;
      })
      .join('');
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

    const wallPatternButtons = WALL_PATTERNS.map((item) => {
      const active = item.id === selectedWallPattern;
      return `
        <button
          type="button"
          data-pick-wall-pattern="${item.id}"
          aria-pressed="${active}"
          title="${escapeHtml(item.description)}"
          class="flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition active:scale-95 ${
            active
              ? 'border-amber-400 bg-amber-500/15 text-white ring-2 ring-amber-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span class="shrink-0 text-sm" aria-hidden="true">${escapeHtml(item.emoji)}</span>
          <span class="truncate text-[11px] font-medium">${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    const horizonThemeButtons = HORIZON_THEMES.map((item) => {
      const active = item.id === selectedHorizonTheme;
      return `
        <button
          type="button"
          data-pick-horizon-theme="${item.id}"
          aria-pressed="${active}"
          title="${escapeHtml(item.description)}"
          class="flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition active:scale-95 ${
            active
              ? 'border-emerald-400 bg-emerald-500/15 text-white ring-2 ring-emerald-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span class="shrink-0 text-sm" aria-hidden="true">${escapeHtml(item.emoji)}</span>
          <span class="truncate text-[11px] font-medium">${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    const weatherButtons = WEATHER_MODE_OPTIONS.map((item) => {
      const active = item.id === selectedWeatherMode;
      return `
        <button
          type="button"
          data-pick-weather="${item.id}"
          aria-pressed="${active}"
          class="flex cursor-pointer items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition active:scale-95 ${
            active
              ? 'border-sky-400 bg-sky-500/20 text-white ring-2 ring-sky-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span aria-hidden="true">${escapeHtml(item.emoji)}</span>
          <span>${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    const fenceColorButtons = FENCE_PALETTE.map((item) => {
      const active = item.hex.toLowerCase() === selectedFenceColor.toLowerCase();
      return `
        <button
          type="button"
          data-pick-fence-color="${item.hex}"
          aria-pressed="${active}"
          title="${escapeHtml(item.label)}"
          class="flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition active:scale-95 ${
            active
              ? 'border-emerald-400 bg-emerald-500/15 text-white ring-2 ring-emerald-400/35'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:bg-slate-800'
          }"
        >
          <span
            class="h-4 w-4 shrink-0 rounded-full border border-slate-950/40 shadow-inner"
            style="background-color: ${item.hex};"
          ></span>
          <span class="truncate text-[11px] font-medium">${escapeHtml(item.label)}</span>
        </button>`;
    }).join('');

    const showMuralFallbackNote = Boolean(
      muralStatus?.status === 'fallback' &&
        draftMuralUrl &&
        draftMuralUrl === String(muralStatus.url || '')
    );

    const showFenceFallbackNote = Boolean(
      fenceImageStatus?.status === 'fallback' &&
        draftFenceImageUrl &&
        draftFenceImageUrl === String(fenceImageStatus.url || '')
    );

    dialog.innerHTML = `
      <form id="form-atur-tampilan" class="flex max-h-[90dvh] flex-col overflow-hidden" novalidate>
        <header class="flex shrink-0 items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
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

        <div class="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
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
              <div class="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
                <span class="rounded-full border px-2 py-0.5 text-[10px] font-semibold ${activeEnvTheme.badgeClass}">
                  ${escapeHtml(activeEnvTheme.emoji)} ${escapeHtml(activeEnvTheme.shortLabel)}
                </span>
                ${
                  availableModels.length > 1 && activeModelCfg
                    ? `<span class="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                        ${escapeHtml(activeModelCfg.emoji)} ${escapeHtml(activeModelCfg.shortLabel)}
                      </span>`
                    : ''
                }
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

          <!-- Dropdown Pilihan Tema Lingkungan Modular (Lapis 1) -->
          <div class="space-y-1.5">
            <label for="select-tema-lingkungan" class="block text-xs font-semibold text-slate-200">
              Tema Lingkungan 3D
            </label>
            <select
              id="select-tema-lingkungan"
              name="themeId"
              class="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            >
              ${themeOptions}
            </select>
            <p class="text-[11px] leading-snug text-slate-400">
              ${escapeHtml(activeEnvTheme.description)}
            </p>
          </div>

          <!-- Pilihan Bentuk / Sub-Model Bangunan Dinamis (Lapis 2 — v1.8b) -->
          <div class="space-y-2 rounded-2xl border border-slate-700/80 bg-slate-950/50 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-emerald-200">🏗️ Bentuk / Model Bangunan</div>
              <span class="text-[10px] text-slate-400">${availableModels.length > 1 ? `${availableModels.length} Pilihan Arsitektur` : 'Model Bawaan Tema'}</span>
            </div>
            ${
              availableModels.length > 1
                ? `<div class="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-3">
                    ${houseModelCards}
                  </div>`
                : `<div class="rounded-xl border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-[11px] text-slate-300">
                    <span class="font-semibold text-white">${escapeHtml(activeModelCfg?.emoji || '🏡')} ${escapeHtml(activeModelCfg?.label || 'Model Standar')}</span>
                    — ${escapeHtml(activeModelCfg?.description || '')}
                  </div>`
            }
          </div>

          <!-- Input Nama / Topik Rumah (maks 60 karakter, slug tetap utuh) -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <label for="input-tema-nama" class="text-xs font-semibold text-slate-200">
                Nama / Judul Tampilan Rumah
              </label>
              <span id="nama-char-count" class="text-[11px] text-slate-400">
                ${selectedNama.length} / ${LIMITS.maxHouseNameLength}
              </span>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row">
              <input
                id="input-tema-nama"
                name="nama"
                type="text"
                required
                maxlength="${LIMITS.maxHouseNameLength}"
                value="${escapeHtml(selectedNama)}"
                placeholder="Contoh: Rumah Riset Sains"
                class="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
              ${
                onUpdateName
                  ? `<button
                      id="btn-quick-save-nama"
                      type="button"
                      ${isSaving || isSavingName ? 'disabled' : ''}
                      class="shrink-0 cursor-pointer rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 active:scale-95 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      ${isSavingName ? 'Menyimpan...' : '💾 Simpan Judul'}
                    </button>`
                  : ''
              }
            </div>
            <p class="text-[11px] text-slate-400">
              Slug tautan tetap utuh: <code class="font-mono text-sky-300">/?rumah=${escapeHtml(house.slug)}</code>
              ${savedNama && savedNama !== selectedNama.trim() ? ' • <span class="text-amber-300">Belum disimpan</span>' : ''}
            </p>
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

          <!-- Pilihan 6 Corak Dinding Prosedural (0 CORS, Rumah Standar) -->
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-slate-200">Corak Dinding (Tema Standar)</div>
              <span class="text-[10px] text-slate-400">6 Corak Prosedural</span>
            </div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
              ${wallPatternButtons}
            </div>
          </div>

          <!-- Pilihan 3 Panorama Horizon 360° (Tema Standar) -->
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-slate-200">Pemandangan Sekitar (Horizon 360°)</div>
              <span class="text-[10px] text-slate-400">Tema Standar</span>
            </div>
            <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
              ${horizonThemeButtons}
            </div>
          </div>

          <!-- URL Gambar Mural Dinding Opsional dengan Proteksi Fallback Anti-Error -->
          <div class="space-y-1.5 rounded-2xl border border-slate-700/80 bg-slate-950/50 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <label for="input-tema-mural-url" class="text-xs font-semibold text-slate-200">
                🖼️ URL Gambar Mural Dinding <span class="font-normal text-slate-400">(Opsional)</span>
              </label>
              <span class="text-[10px] text-slate-400">HTTPS • Zero-Upload</span>
            </div>
            <input
              id="input-tema-mural-url"
              name="muralUrl"
              type="url"
              maxlength="${MAX_MURAL_URL_LENGTH}"
              value="${escapeHtml(draftMuralUrl)}"
              placeholder="https://contoh-situs-gambar.com/mural.jpg (kosongkan = tanpa mural)"
              class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
            <p class="text-[11px] leading-snug text-slate-400">
              Jika situs sumber memblokir CORS atau tautan gambar rusak, panel mural otomatis kembali rapi ke corak dinding bawaan tanpa error.
            </p>
            ${
              showMuralFallbackNote
                ? `<p class="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                    ℹ️ Status mural saat ini: ${escapeHtml(muralStatus.message || 'Otomatis kembali ke corak dinding bawaan karena CORS/gagal muat.')}
                  </p>`
                : ''
            }
          </div>

          <!-- Personalisasi Warna & Gambar Pagar Keliling Anti-CORS (Tema Standar) -->
          <div class="space-y-2.5 rounded-2xl border border-slate-700/80 bg-slate-950/50 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-emerald-200">🧱 Personalisasi Pagar Keliling (Tema Standar)</div>
              <span class="text-[10px] text-slate-400">Anti-CORS • Fallback Aman</span>
            </div>
            <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              ${fenceColorButtons}
            </div>
            <div class="space-y-1">
              <label for="input-tema-fence-image-url" class="block text-[11px] font-semibold text-slate-200">
                🖼️ URL Gambar Pagar <span class="font-normal text-slate-400">(Opsional, HTTPS)</span>
              </label>
              <input
                id="input-tema-fence-image-url"
                name="fenceImageUrl"
                type="url"
                maxlength="${MAX_FENCE_IMAGE_URL_LENGTH}"
                value="${escapeHtml(draftFenceImageUrl)}"
                placeholder="https://contoh-situs-gambar.com/tekstur-pagar.jpg (kosong = warna pagar)"
                class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
              />
              <p class="text-[11px] leading-snug text-slate-400">
                Jika tautan gambar diblokir CORS atau rusak, pagar otomatis kembali rapi ke warna pagar pilihan Anda tanpa error.
              </p>
              ${
                showFenceFallbackNote
                  ? `<p class="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      ℹ️ Status gambar pagar: ${escapeHtml(fenceImageStatus.message || 'Otomatis kembali ke warna pagar karena CORS/gagal muat.')}
                    </p>`
                  : ''
              }
            </div>
          </div>

          <!-- Pilihan Warna Langit -->
          <div class="space-y-2">
            <div class="text-xs font-semibold text-slate-200">Suasana Langit (Tema Standar)</div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
              ${skyButtons}
            </div>
          </div>

          <!-- Pilihan Cuaca / Musim Prosedural (Preferensi Lokal Perangkat, 0 Biaya DB — v2.8.0) -->
          <div class="space-y-2 rounded-2xl border border-sky-400/25 bg-slate-950/50 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-sky-200">🌦️ Cuaca / Musim (Lokasi Luar)</div>
              <span class="text-[10px] text-slate-400">Lokal • 0 Biaya DB</span>
            </div>
            <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              ${weatherButtons}
            </div>
            <p class="text-[11px] leading-snug text-slate-400">
              Berlaku instan di seluruh lokasi luar beratmosfer Bumi &amp; otomatis jeda saat mode pelarian game aktif.
            </p>
          </div>

          <!-- Tautan Portal Horizon (Khusus Tema Standar) -->
          <div class="space-y-2.5 rounded-2xl border border-slate-700/80 bg-slate-950/50 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-semibold text-sky-200">🧭 Tautan Portal Horizon (Tema Standar)</div>
              <span class="text-[10px] text-slate-400">Opsional • Slug rumah</span>
            </div>
            <p class="text-[11px] leading-snug text-slate-400">
              Portal Balon &amp; Perahu diverifikasi kecocokan temanya (1x baca Firestore) saat disimpan. Kosongkan agar pengunjung otomatis ditawari Rumah Demo bertema.
            </p>
            <div class="space-y-2">
              <div class="space-y-1">
                <label for="input-portal-balon-slug" class="block text-[11px] font-medium text-sky-200">
                  🎈 Portal Balon <span class="text-slate-400">(Wajib rumah tema Balon Angkasa)</span>
                </label>
                <input
                  id="input-portal-balon-slug"
                  name="portalBalonSlug"
                  type="text"
                  maxlength="80"
                  value="${escapeHtml(portalBalonSlug)}"
                  placeholder="slug rumah balon-angkasa (kosong = Demo)"
                  class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-sky-200 placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                />
              </div>
              <div class="space-y-1">
                <label for="input-portal-perahu-slug" class="block text-[11px] font-medium text-cyan-200">
                  ⛵ Portal Perahu <span class="text-slate-400">(Wajib rumah tema Perahu Laut)</span>
                </label>
                <input
                  id="input-portal-perahu-slug"
                  name="portalPerahuSlug"
                  type="text"
                  maxlength="80"
                  value="${escapeHtml(portalPerahuSlug)}"
                  placeholder="slug rumah perahu-laut (kosong = Demo)"
                  class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-cyan-200 placeholder-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
                />
              </div>
              <div class="space-y-1">
                <label for="input-portal-jalan-slug" class="block text-[11px] font-medium text-emerald-200">
                  🛣️ Portal Ujung Jalan <span class="text-slate-400">(Fleksibel • semua tema)</span>
                </label>
                <input
                  id="input-portal-jalan-slug"
                  name="portalJalanSlug"
                  type="text"
                  maxlength="80"
                  value="${escapeHtml(portalJalanSlug)}"
                  placeholder="slug rumah tetangga (kosong = Acak / Jelajah)"
                  class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-emerald-200 placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                />
              </div>
              <div class="space-y-1">
                <label for="input-portal-basement-slug" class="block text-[11px] font-medium text-amber-200">
                  ⬇️ Portal Basement <span class="text-slate-400">(Wajib rumah tema Lorong Basement)</span>
                </label>
                <input
                  id="input-portal-basement-slug"
                  name="portalBasementSlug"
                  type="text"
                  maxlength="80"
                  value="${escapeHtml(portalBasementSlug)}"
                  placeholder="slug lorong gua-basement (kosong = Demo / Acak)"
                  class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-xs text-amber-200 placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>
            </div>
          </div>

          ${
            successMsg
              ? `<p class="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200" role="status">${escapeHtml(successMsg)}</p>`
              : ''
          }

          ${
            errorMsg
              ? `<p class="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200" role="alert">${escapeHtml(errorMsg)}</p>`
              : ''
          }
        </div>

        <footer class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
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

    const themeSelect = dialog.querySelector('#select-tema-lingkungan');
    themeSelect?.addEventListener('change', () => {
      selectedThemeId = normalizeThemeId(themeSelect.value);
      selectedHouseModel = getDefaultHouseModel(selectedThemeId);
      errorMsg = '';
      render();
    });

    dialog.querySelectorAll('[data-pick-house-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedHouseModel = resolveHouseModel(
          selectedThemeId,
          btn.getAttribute('data-pick-house-model')
        );
        errorMsg = '';
        render();
      });
    });

    dialog.querySelectorAll('[data-pick-fence-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedFenceColor = btn.getAttribute('data-pick-fence-color') || DEFAULT_FENCE_COLOR;
        errorMsg = '';
        render();
      });
    });

    dialog.querySelector('#input-tema-fence-image-url')?.addEventListener('input', (e) => {
      draftFenceImageUrl = e.target.value;
      errorMsg = '';
    });

    dialog.querySelector('#input-portal-balon-slug')?.addEventListener('input', (e) => {
      portalBalonSlug = e.target.value;
    });
    dialog.querySelector('#input-portal-perahu-slug')?.addEventListener('input', (e) => {
      portalPerahuSlug = e.target.value;
    });
    dialog.querySelector('#input-portal-jalan-slug')?.addEventListener('input', (e) => {
      portalJalanSlug = e.target.value;
    });
    dialog.querySelector('#input-portal-basement-slug')?.addEventListener('input', (e) => {
      portalBasementSlug = e.target.value;
    });

    const namaInput = dialog.querySelector('#input-tema-nama');
    const charCount = dialog.querySelector('#nama-char-count');
    const previewNama = dialog.querySelector('#preview-tema-nama');

    namaInput?.addEventListener('input', () => {
      selectedNama = namaInput.value;
      successMsg = '';
      if (charCount) {
        charCount.textContent = `${selectedNama.length} / ${LIMITS.maxHouseNameLength}`;
      }
      if (previewNama) {
        previewNama.textContent = selectedNama.trim() || 'Rumah Memori 3D';
      }
    });

    dialog.querySelector('#btn-quick-save-nama')?.addEventListener('click', async () => {
      if (!onUpdateName || isSavingName || isSaving) return;
      const cleanNama = String(selectedNama || '').trim();
      if (!cleanNama) {
        errorMsg = 'Nama / Judul rumah wajib diisi.';
        successMsg = '';
        render();
        return;
      }
      if (cleanNama.length > LIMITS.maxHouseNameLength) {
        errorMsg = `Nama / Judul rumah maksimal ${LIMITS.maxHouseNameLength} karakter.`;
        successMsg = '';
        render();
        return;
      }

      isSavingName = true;
      errorMsg = '';
      successMsg = '';
      render();

      try {
        await onUpdateName(cleanNama);
        savedNama = cleanNama;
        selectedNama = cleanNama;
        isSavingName = false;
        successMsg = `Judul rumah diperbarui menjadi "${cleanNama}" (slug tetap utuh).`;
        render();
      } catch (err) {
        isSavingName = false;
        errorMsg = err?.message || 'Gagal memperbarui judul rumah.';
        render();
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

    dialog.querySelectorAll('[data-pick-wall-pattern]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedWallPattern = normalizeWallPattern(btn.getAttribute('data-pick-wall-pattern'));
        errorMsg = '';
        render();
      });
    });

    dialog.querySelectorAll('[data-pick-horizon-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedHorizonTheme = normalizeHorizonTheme(btn.getAttribute('data-pick-horizon-theme'));
        errorMsg = '';
        render();
      });
    });

    dialog.querySelector('#input-tema-mural-url')?.addEventListener('input', (e) => {
      draftMuralUrl = e.target.value;
      errorMsg = '';
    });

    dialog.querySelectorAll('[data-pick-sky]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedSky = btn.getAttribute('data-pick-sky') || selectedSky;
        errorMsg = '';
        render();
      });
    });

    dialog.querySelectorAll('[data-pick-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedWeatherMode = normalizeWeatherMode(btn.getAttribute('data-pick-weather'));
        if (typeof onChangeWeatherMode === 'function') {
          onChangeWeatherMode(selectedWeatherMode);
        }
        render();
      });
    });

    dialog.querySelector('#btn-reset-auto-tema')?.addEventListener('click', async () => {
      const confirmed = await confirmDeleteAction({
        title: 'Reset Tampilan ke Otomatis?',
        itemLabel: house.nama || house.name || house.slug || 'Rumah Saya',
        message:
          'Yakin ingin mereset warna tembok, langit, corak dinding, horizon, mural URL, dan pagar ke pengaturan otomatis?',
        confirmText: 'Ya, Reset',
        cancelText: 'Batal',
        tone: 'warning',
      });
      if (!confirmed || !dialog.open) return;

      const auto = generateAutoIdentity(house.slug || house.ownerId || 'demo');
      selectedWall = auto.warnaTembok;
      selectedSky = auto.warnaLangit;
      selectedEmblem = auto.emblemEmoji;
      selectedHouseModel = getDefaultHouseModel(selectedThemeId);
      selectedWallPattern = DEFAULT_WALL_PATTERN;
      selectedHorizonTheme = DEFAULT_HORIZON_THEME;
      draftMuralUrl = '';
      selectedFenceColor = DEFAULT_FENCE_COLOR;
      draftFenceImageUrl = '';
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
          themeId: normalizeThemeId(selectedThemeId),
          houseModel: resolveHouseModel(selectedThemeId, selectedHouseModel),
          wallPattern: normalizeWallPattern(selectedWallPattern),
          horizonTheme: normalizeHorizonTheme(selectedHorizonTheme),
          muralUrl: String(draftMuralUrl || '').trim(),
          fenceColor: String(selectedFenceColor || '').trim(),
          fenceImageUrl: String(draftFenceImageUrl || '').trim(),
          tema: {
            warnaTembok: String(selectedWall || '').trim(),
            warnaLangit: String(selectedSky || '').trim(),
            emblemEmoji: String(selectedEmblem || '').trim(),
          },
          portalHorizon: {
            'balon-portal': { slug: String(portalBalonSlug || '').trim() },
            'perahu-portal': { slug: String(portalPerahuSlug || '').trim() },
            'ujung-jalan-portal': { slug: String(portalJalanSlug || '').trim() },
            'basement-portal': { slug: String(portalBasementSlug || '').trim() },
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
