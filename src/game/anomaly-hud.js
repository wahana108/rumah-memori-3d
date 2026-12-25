/**
 * HUD Mikro Detektor Sinyal Eksplorasi Lokal & Modal Alur 3 Tahap (Fase v2.5 + v2.6.1 — `src/game/`).
 *
 * - Terisolasi penuh di `src/game/` (0 biaya DB, 0 aset eksternal).
 * - Dipasang langsung ke wadah vertikal terpadu `#hud-top-game-slot` (anti-tabrakan 100% di HP & PC).
 * - Memiliki atribut `data-game-essential` agar TETAP tampil di Mode Game (`body.game-hud-mode`)
 *   maupun Smart Focus Mode saat permainan sedang aktif (`body.hud-hidden.game-active`).
 * - Ringkas: 1 strip utama + maksimal 1 baris arahan singkat bila relevan.
 * - Patuh penuh Smart Eco Mode (`setEcoPaused(true)` menjeda animasi denyut CSS).
 */

import { ANOMALY_RELICS, LOCAL_SIGNAL_META, TOTAL_ANOMALIES } from './anomaly-hunt-state.js';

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
  dialogEl.id = 'modal-anomaly-hunt';
  dialogEl.setAttribute('aria-labelledby', 'modal-anomaly-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-teal-300/45 bg-slate-950/90 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl) {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

export function isModalAnomalyOpen() {
  return Boolean(dialogEl?.open);
}

export function closeModalAnomaly() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

/**
 * Menginisialisasi HUD Mikro & modal 3 Tahap Eksplorasi Terpadu.
 */
export function createAnomalyHud({
  onOpenStatus = () => {},
  onStartHunt = () => {},
  onResetHunt = () => {},
  onExitHunt = () => {},
  onGoPapuaMonument = () => {},
  onGoPapuaIsland = () => {},
  onEnterVoidFortress = () => {},
  onOpenTreasureJournal = () => {},
} = {}) {
  const slotContainer =
    document.getElementById('hud-top-game-slot') ||
    document.querySelector('#hud-top-bar > header') ||
    document.body;

  const wrapEl = document.createElement('div');
  wrapEl.id = 'anomaly-hud-wrap';
  wrapEl.setAttribute('data-hud-panel', '');
  wrapEl.setAttribute('data-game-essential', '');
  wrapEl.className =
    'anomaly-hud-wrap pointer-events-none hidden max-w-[96vw] flex-col items-center gap-1';

  const rowEl = document.createElement('div');
  rowEl.className = 'flex max-w-full items-center justify-center gap-1.5';

  const badgeBtn = document.createElement('button');
  badgeBtn.id = 'btn-anomaly-radar-hud';
  badgeBtn.type = 'button';
  badgeBtn.title = 'Status Eksplorasi 3 Tahap & Detektor Sinyal — Klik untuk rincian / Reset';
  badgeBtn.className =
    'hud-glass pointer-events-auto inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-xl border border-teal-300/50 px-2.5 py-1 text-left text-[11px] font-semibold text-teal-100 shadow-md shadow-slate-950/25 transition hover:border-teal-200 hover:bg-slate-900/75 active:scale-95 focus:outline-none focus:ring-2 focus:ring-teal-400 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs';

  badgeBtn.addEventListener('click', () => {
    onOpenStatus();
  });

  const quickActionBtn = document.createElement('button');
  quickActionBtn.id = 'btn-anomaly-quick-action';
  quickActionBtn.type = 'button';
  quickActionBtn.className =
    'hud-glass pointer-events-auto hidden shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-amber-300/65 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-100 shadow-md shadow-slate-950/25 transition hover:bg-amber-500/35 active:scale-95 focus:outline-none focus:ring-2 focus:ring-amber-400 sm:px-3 sm:py-1.5 sm:text-xs';

  let currentQuickActionMode = '';
  quickActionBtn.addEventListener('click', () => {
    if (currentQuickActionMode === 'treasure') {
      onOpenTreasureJournal();
    } else if (currentQuickActionMode === 'papua') {
      onGoPapuaIsland();
    }
  });

  const hintLineEl = document.createElement('div');
  hintLineEl.id = 'anomaly-hud-hint-line';
  hintLineEl.className =
    'hud-glass pointer-events-none hidden max-w-[92vw] truncate rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-0.5 text-center text-[10px] font-semibold text-slate-100 shadow-sm sm:text-[11px]';

  rowEl.appendChild(badgeBtn);
  rowEl.appendChild(quickActionBtn);
  wrapEl.appendChild(rowEl);
  wrapEl.appendChild(hintLineEl);
  slotContainer.appendChild(wrapEl);

  let lastSignature = '';
  let isEcoPaused = false;

  function setEcoPaused(paused) {
    const next = Boolean(paused);
    if (next === isEcoPaused) return;
    isEcoPaused = next;
    wrapEl.classList.toggle('anomaly-eco-paused', isEcoPaused);
  }

  /**
   * Memperbarui strip HUD mikro tunggal (1 strip utama + maksimal 1 baris arahan bila relevan).
   */
  function updateHud(
    snapshot,
    localSignal = null,
    { treasureClueTitle = '', treasureFoundCount = 0, hiddenByStage3 = false } = {}
  ) {
    if (!snapshot) return;

    if (snapshot.dismissed || hiddenByStage3) {
      if (lastSignature !== 'hidden') {
        wrapEl.classList.add('hidden');
        wrapEl.classList.remove('flex');
        lastSignature = 'hidden';
      }
      return;
    }

    let badgeToneClass = 'border-teal-300/55 bg-slate-950/65 text-teal-100';
    let detailHtml = '';
    let quickMode = '';
    let quickLabel = '';
    let quickTitle = '';
    let hintText = '';
    let hintToneClass = 'border-white/15 bg-slate-950/75 text-slate-100';
    let sig = '';

    if (snapshot.stage === 'void_gate_unlocked') {
      badgeToneClass =
        'border-rose-400/80 bg-gradient-to-r from-rose-950/88 to-emerald-950/88 text-amber-100';
      detailHtml = `
        <span class="truncate font-bold text-rose-200">🎭 Gerbang Void Hunter Terbuka</span>
      `;
      quickMode = 'papua';
      quickLabel = '🗻 Ke Papua';
      quickTitle = 'Buka Pulau Papua untuk memasuki Benteng Void Hunter (Tahap 3)';
      hintText = '🎯 Masuk Benteng di Pulau Papua → Lolos 3 Suaka Yantra → Klaim 27 Jam';
      hintToneClass = 'border-rose-400/45 bg-rose-950/78 text-amber-100';
      sig = 'void_gate_unlocked';
    } else if (snapshot.stage === 'treasure_hunt') {
      const clampedTreasure = Math.max(0, Math.min(3, Number(treasureFoundCount) || 0));
      const nextStepEmoji = clampedTreasure === 0 ? '🗺️' : clampedTreasure === 1 ? '✨' : '💎';
      badgeToneClass = 'border-amber-300/80 bg-amber-950/82 text-amber-100';
      detailHtml = `
        <span class="shrink-0 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">${clampedTreasure}/3</span>
        <span class="truncate font-bold text-amber-100">🗺️ Tahap 2: 3 Benda Harta Karun</span>
      `;
      quickMode = 'treasure';
      quickLabel = '📜 Petunjuk';
      quickTitle = 'Buka Jurnal Petunjuk 3 Benda Harta Karun';
      hintText = treasureClueTitle ? `${nextStepEmoji} Benda ${clampedTreasure + 1}/3: ${treasureClueTitle}` : '';
      hintToneClass = 'border-amber-300/50 bg-amber-950/78 text-amber-100';
      sig = `treasure_hunt:${clampedTreasure}:${treasureClueTitle}`;
    } else {
      // Tahap 1: Sebaran Serentak 25 Benda -> Kumpulkan 13 + Detektor Sinyal Lokal 5 Tingkat
      const r = localSignal || LOCAL_SIGNAL_META.cold;
      badgeToneClass = r.badgeClass;
      const hint = snapshot.starterHint;
      detailHtml = `
        <span class="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">🔮 ${snapshot.foundCount}/${TOTAL_ANOMALIES}</span>
        <span class="inline-flex min-w-0 items-center gap-1 text-[10.5px] font-bold sm:text-[11px]">
          <span class="h-2 w-2 shrink-0 rounded-full ${r.dotClass} ${r.pulseClass}"></span>
          <span class="truncate">${r.emoji} ${escapeHtml(r.label)}</span>
        </span>
      `;

      if (r.id === 'indoor-signal') {
        hintText = '🚪 Sinyal dari dalam ruangan — masuk lewat pintu kamar/interior!';
        hintToneClass = 'border-fuchsia-300/60 bg-purple-950/82 text-fuchsia-100';
      } else if (hint) {
        hintText = `💡 Petunjuk (${snapshot.foundCount + 1}/3): ${hint.kind === 'interior' ? '🚪' : '📍'} ${hint.islandMeta.shortName} → ${hint.location.shortName}`;
        hintToneClass = 'border-teal-300/45 bg-slate-950/78 text-teal-100';
      }
      sig = `anomalies:${snapshot.foundCount}:${r.id}:${hint?.locationId || ''}`;
    }

    if (sig === lastSignature) return;
    lastSignature = sig;

    wrapEl.classList.remove('hidden');
    wrapEl.classList.add('flex');

    badgeBtn.className = `hud-glass pointer-events-auto inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-left text-[11px] font-semibold shadow-md shadow-slate-950/25 transition hover:brightness-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-teal-400 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs ${badgeToneClass}`;
    badgeBtn.innerHTML = detailHtml;

    currentQuickActionMode = quickMode;
    if (quickMode) {
      quickActionBtn.textContent = quickLabel;
      quickActionBtn.title = quickTitle;
      quickActionBtn.classList.remove('hidden');
      quickActionBtn.classList.add('inline-flex');
    } else {
      quickActionBtn.classList.add('hidden');
      quickActionBtn.classList.remove('inline-flex');
    }

    if (hintText) {
      hintLineEl.textContent = hintText;
      hintLineEl.className = `hud-glass anomaly-hud-hint-line pointer-events-none max-w-[92vw] truncate rounded-full border px-2.5 py-0.5 text-center text-[10px] font-semibold shadow-sm sm:text-[11px] ${hintToneClass}`;
    } else {
      hintLineEl.className = 'hidden';
      hintLineEl.textContent = '';
    }
  }

  /**
   * Modal Status 3 Tahap, Legenda Detektor Sinyal Lokal 5 Tingkat, Koleksi 13 Relik, & Kontrol Siklus.
   */
  function openStatusModal(
    snapshot,
    localSignal = null,
    { fromMonument = false, treasureHint = null } = {}
  ) {
    const dialog = ensureDialog();
    const count = snapshot?.foundCount || 0;
    const stage = snapshot?.stage || 'anomalies';
    const isDismissed = Boolean(snapshot?.dismissed);
    const discoveredMap = new Map((snapshot?.discovered || []).map((d) => [d.num, d]));
    const pct = Math.round((count / TOTAL_ANOMALIES) * 100);

    const relicGridHtml = ANOMALY_RELICS.map((relic) => {
      const found = discoveredMap.get(relic.num);
      const isLit = relic.num <= count;
      return `
        <div
          title="#${relic.num} ${escapeHtml(relic.name)}${found ? ` (${escapeHtml(found.locationName)})` : ' (Belum ditemukan)'}"
          class="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] ${
            isLit
              ? 'border-white/25 bg-slate-900/90 text-white'
              : 'border-white/5 bg-slate-950/50 text-slate-500'
          }"
        >
          <span
            class="h-2.5 w-2.5 shrink-0 rounded-full"
            style="background:${isLit ? relic.colorHex : '#334155'}; box-shadow:${isLit ? `0 0 8px ${relic.colorHex}` : 'none'};"
          ></span>
          <span class="truncate font-semibold">#${relic.num} ${isLit ? escapeHtml(relic.name) : '???'}</span>
        </div>`;
    }).join('');

    let stageCardHtml = '';
    if (isDismissed) {
      stageCardHtml = `
        <div class="rounded-xl border border-white/15 bg-slate-900/70 p-3 text-xs text-slate-300">
          Siklus permainan 3 tahap sedang <strong>nonaktif</strong> (0 beban animasi). Klik <strong>▶ Mulai Permainan</strong> kapan saja untuk melanjutkan.
        </div>`;
    } else if (stage === 'void_gate_unlocked') {
      stageCardHtml = `
        <div class="space-y-2.5 rounded-xl border border-rose-400/60 bg-gradient-to-br from-rose-950/60 via-slate-900/80 to-emerald-950/60 p-3.5 text-xs">
          <div class="font-extrabold text-amber-200">⚠️ Harta Karun Diambil — Void Hunter Terbangun!</div>
          <p class="text-[11px] leading-relaxed text-slate-200">
            <strong>Gerbang Benteng Void Hunter di Pulau Papua kini terbuka penuh.</strong> Loloslah dari Benteng Void Hunter &amp; temukan <strong>3/3 Suaka Yantra</strong> untuk secara resmi membuka hak <strong>🌟 Klaim Spotlight 27 Jam</strong>!
          </p>
          <button
            type="button"
            data-anomaly-enter-fortress
            class="w-full cursor-pointer rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm transition hover:brightness-110 active:scale-95"
          >
            🎭 Masuk Benteng Void Hunter (Tahap 3)
          </button>
        </div>`;
    } else if (stage === 'treasure_hunt') {
      const targetTitle = treasureHint?.title || 'Lihat Jurnal Petunjuk 3 Benda Harta Karun';
      const targetArea = treasureHint?.anchor?.areaLabel || treasureHint?.areaLabel || '';
      const areaSuffix = targetArea ? ` (${targetArea})` : '';
      stageCardHtml = `
        <div class="space-y-2.5 rounded-xl border border-amber-300/65 bg-amber-950/45 p-3.5 text-xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              🗺️ Tahap 2 Aktif • Perburuan 3 Benda Harta Karun
            </span>
            <span class="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
              13/13 Pilar ✓
            </span>
          </div>
          <div class="text-sm font-bold text-white">
            🗺️ Target Aktif: ${escapeHtml(targetTitle)}${escapeHtml(areaSuffix)}
          </div>
          <p class="text-[11px] leading-relaxed text-slate-200">
            Kumpulkan <strong>3 Benda Harta Karun (0/3 → 3/3)</strong> lintas dunia &amp; ruang interior untuk membangunkan <strong>Void Hunter</strong> dan masuk ke babak pelarian!
          </p>
          <button
            type="button"
            data-anomaly-open-treasure
            class="w-full cursor-pointer rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 active:scale-95"
          >
            🗺️ Buka Jurnal Petunjuk 3 Benda Harta Karun
          </button>
        </div>`;
    } else {
      const r = localSignal || LOCAL_SIGNAL_META.cold;
      const hint = snapshot?.starterHint;
      stageCardHtml = `
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-3 rounded-xl border p-3 ${r.badgeClass}">
            <div class="min-w-0">
              <div class="text-[10px] font-bold uppercase tracking-wider opacity-80">
                Tahap 1 • Detektor Sinyal Lokal (${snapshot.remainingCount} dari ${snapshot.totalSpawned} benda tersebar di dunia)
              </div>
              <div class="mt-0.5 text-sm font-bold">${r.emoji} ${escapeHtml(r.label)}</div>
              <div class="text-[11px] opacity-90">${escapeHtml(r.shortHint)}</div>
            </div>
            <span class="h-3.5 w-3.5 shrink-0 rounded-full ${r.dotClass} ${r.pulseClass}"></span>
          </div>
          ${
            hint
              ? `<div class="rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/35 px-3 py-2 text-[11px] text-fuchsia-100">
                  <strong>💡 Petunjuk Awal (${count + 1}/3):</strong> Terdeteksi anomali
                  <span class="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">${hint.kind === 'interior' ? '🚪 Interior' : '📍 Luar'}</span>
                  di <strong>${escapeHtml(hint.islandMeta.emoji)} ${escapeHtml(hint.islandMeta.shortName)} → ${escapeHtml(hint.location.emoji)} ${escapeHtml(hint.location.name)}</strong>.
                </div>`
              : ''
          }
        </div>`;
    }

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-slate-950/45">
        <header class="modal-landscape-header flex shrink-0 items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-5">
          <div class="space-y-0.5">
            <span class="rounded-full border border-teal-300/40 bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-200">
              Pulau Papua • Eksplorasi 3 Tahap Terpadu (0 DB)
            </span>
            <h2 id="modal-anomaly-title" class="text-base font-bold text-white sm:text-lg">
              ${
                stage === 'void_gate_unlocked'
                  ? '🎭 Gerbang Void Hunter Terbuka!'
                  : stage === 'treasure_hunt'
                    ? '🗺️ Tahap 2: Perburuan Harta Karun'
                    : `🔮 Tahap 1: Kumpulkan 13 Anomali (${count}/${TOTAL_ANOMALIES})`
              }
            </h2>
          </div>
          <button
            type="button"
            data-close-anomaly
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-landscape-body modal-scroll-body min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5 sm:px-5">
          <!-- Stepper 3 Tahap Ringkas -->
          <div class="grid grid-cols-3 gap-1.5 text-center text-[10px]">
            <div class="rounded-lg border px-2 py-1.5 ${
              stage === 'anomalies'
                ? 'border-teal-300/70 bg-teal-500/20 font-bold text-teal-100'
                : 'border-emerald-400/45 bg-emerald-950/45 text-emerald-200'
            }">
              1. 13 Anomali (${count}/13)
            </div>
            <div class="rounded-lg border px-2 py-1.5 ${
              stage === 'treasure_hunt'
                ? 'border-amber-300/80 bg-amber-500/25 font-bold text-amber-100'
                : stage === 'void_gate_unlocked'
                  ? 'border-emerald-400/45 bg-emerald-950/45 text-emerald-200'
                  : 'border-white/10 bg-slate-900/50 text-slate-400'
            }">
              2. Harta Karun ${stage === 'void_gate_unlocked' ? '✓' : stage === 'treasure_hunt' ? '• Aktif' : '🔒'}
            </div>
            <div class="rounded-lg border px-2 py-1.5 ${
              stage === 'void_gate_unlocked'
                ? 'border-rose-300/80 bg-rose-500/25 font-bold text-rose-100'
                : 'border-white/10 bg-slate-900/50 text-slate-400'
            }">
              3. Void Hunter ${stage === 'void_gate_unlocked' ? '🔓' : '🔒'}
            </div>
          </div>

          <!-- Bar Progres 13 Pilar -->
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[11px] text-slate-300">
              <span>Progres 13 Pilar Relik Papua (dari ${snapshot?.totalSpawned || 25} tersebar)</span>
              <strong class="font-mono text-teal-200">${count} / ${TOTAL_ANOMALIES} (${pct}%)</strong>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-slate-800">
              <div class="h-full rounded-full bg-gradient-to-r from-teal-400 via-sky-400 to-amber-300 transition-all" style="width:${pct}%"></div>
            </div>
          </div>

          ${stageCardHtml}

          <!-- Legenda Detektor Sinyal Eksplorasi Lokal 5 Tingkat -->
          <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            <div class="rounded-lg border border-amber-300/65 bg-rose-950/60 px-1.5 py-1.5 text-center text-[9.5px] text-amber-100">
              <div class="font-bold">⚡ Sangat Panas</div>
              <div class="opacity-80">&lt; 10 meter</div>
            </div>
            <div class="rounded-lg border border-orange-400/50 bg-orange-950/55 px-1.5 py-1.5 text-center text-[9.5px] text-orange-100">
              <div class="font-bold">🔥 Area Ini</div>
              <div class="opacity-80">Ada di sini</div>
            </div>
            <div class="rounded-lg border border-fuchsia-400/55 bg-purple-950/60 px-1.5 py-1.5 text-center text-[9.5px] text-fuchsia-100">
              <div class="font-bold">🚪 Dalam Ruang</div>
              <div class="opacity-80">Masuk pintu!</div>
            </div>
            <div class="rounded-lg border border-cyan-300/45 bg-teal-950/50 px-1.5 py-1.5 text-center text-[9.5px] text-amber-200">
              <div class="font-bold">🌊 Pulau Ini</div>
              <div class="opacity-80">Tempat lain</div>
            </div>
            <div class="col-span-2 rounded-lg border border-sky-400/35 bg-sky-950/45 px-1.5 py-1.5 text-center text-[9.5px] text-sky-200 sm:col-span-1">
              <div class="font-bold">❄️ Bersih</div>
              <div class="opacity-80">Pindah pulau</div>
            </div>
          </div>

          <!-- Koleksi 13 Relik -->
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Koleksi 13 Pilar Relik Anomali
            </div>
            <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              ${relicGridHtml}
            </div>
          </div>
        </div>

        <footer class="modal-landscape-footer flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/60 px-4 py-3 sm:px-5">
          <div class="flex flex-wrap items-center gap-1.5">
            ${
              !fromMonument
                ? `<button
                    type="button"
                    data-anomaly-go-monument
                    class="cursor-pointer rounded-xl bg-teal-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-teal-300 active:scale-95"
                  >
                    🧭 Monumen Papua
                  </button>`
                : ''
            }
            ${
              isDismissed
                ? `<button
                    type="button"
                    data-anomaly-start
                    class="cursor-pointer rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-300 active:scale-95"
                  >
                    ▶ Mulai Permainan
                  </button>`
                : `<button
                    type="button"
                    data-anomaly-reset
                    class="cursor-pointer rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-100 transition hover:bg-amber-500/25 active:scale-95"
                  >
                    ↺ Reset Siklus
                  </button>`
            }
            ${
              !isDismissed
                ? `<button
                    type="button"
                    data-anomaly-exit
                    class="cursor-pointer rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 active:scale-95"
                  >
                    ✖ Keluar
                  </button>`
                : ''
            }
          </div>
          <button
            type="button"
            data-close-anomaly
            class="cursor-pointer rounded-lg bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-white"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-anomaly]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.querySelector('[data-anomaly-go-monument]')?.addEventListener('click', () => {
      dialog.close();
      onGoPapuaMonument();
    });
    dialog.querySelector('[data-anomaly-open-treasure]')?.addEventListener('click', () => {
      dialog.close();
      onOpenTreasureJournal();
    });
    dialog.querySelector('[data-anomaly-enter-fortress]')?.addEventListener('click', () => {
      dialog.close();
      onEnterVoidFortress();
    });
    dialog.querySelector('[data-anomaly-start]')?.addEventListener('click', () => {
      dialog.close();
      onStartHunt();
    });
    dialog.querySelector('[data-anomaly-reset]')?.addEventListener('click', () => {
      dialog.close();
      onResetHunt();
    });
    dialog.querySelector('[data-anomaly-exit]')?.addEventListener('click', () => {
      dialog.close();
      onExitHunt();
    });

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  /**
   * Kartu Notifikasi Transisi Tahap 2 saat Benda ke-13 diklik: membuka perburuan 3 Benda Harta Karun (0/3 → 3/3)!
   */
  function openStage2TreasureCard({ treasureHint = null } = {}) {
    const dialog = ensureDialog();
    const locTitle = treasureHint?.title || 'Lokasi Benda 1/3 Harta Karun';
    const locArea = treasureHint?.anchor?.areaLabel || treasureHint?.areaLabel || 'area tersembunyi sesuai petunjuk jurnal';
    const routeHint = treasureHint?.routeHint || 'Buka Jurnal Petunjuk untuk detail lokasi 3 Benda Harta Karun.';

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-amber-950/85 via-slate-950/92 to-slate-950/95">
        <header class="flex items-start justify-between gap-3 border-b border-amber-300/35 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              13/13 Benda Anomali Terkumpul • Babak 2 Terbuka
            </span>
            <h2 id="modal-anomaly-title" class="text-lg font-extrabold tracking-tight text-amber-200">
              🗺️ Perburuan 3 Benda Harta Karun Dimulai!
            </h2>
          </div>
          <button
            type="button"
            data-close-anomaly
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3.5 overflow-y-auto px-5 py-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/60 bg-amber-400/20 text-4xl shadow-lg">
            🗺️
          </div>
          <p class="text-sm font-bold leading-snug text-white">
            Temukan 3 Benda Harta Karun (0/3 → 3/3) sebelum menghadapi Void Hunter!
          </p>
          <div class="rounded-xl border border-amber-300/40 bg-slate-950/75 p-3 text-left text-xs text-slate-200">
            <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              🗺️ Benda 1/3 — Gulungan Peta Misterius
            </div>
            <div class="mt-1 text-sm font-bold text-white">${escapeHtml(locTitle)}</div>
            <p class="mt-0.5 text-[11px] text-amber-100/90">Titik area: ${escapeHtml(locArea)}</p>
            <p class="mt-1 text-[11px] text-slate-300">${escapeHtml(routeHint)}</p>
          </div>
          <p class="text-[11px] leading-relaxed text-slate-300">
            Kumpulkan <strong>Gulungan Peta (1/3)</strong> → <strong>Relik Harta (2/3)</strong> → <strong>Peti Harta Karun (3/3)</strong> untuk langsung membuka dan memasuki babak <strong>Void Hunter &amp; Pelarian</strong>!
          </p>

          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              data-stage2-open-journal
              class="cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95"
            >
              🗺️ Buka Jurnal Harta Karun
            </button>
            <button
              type="button"
              data-stage2-monument
              class="cursor-pointer rounded-xl border border-teal-300/50 bg-teal-500/15 px-4 py-2.5 text-xs font-bold text-teal-100 transition hover:bg-teal-500/25 active:scale-95"
            >
              🧭 Lihat 13 Pilar Papua
            </button>
          </div>
        </div>
      </div>
    `;

    dialog.querySelectorAll('[data-close-anomaly]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.querySelector('[data-stage2-open-journal]')?.addEventListener('click', () => {
      dialog.close();
      onOpenTreasureJournal();
    });
    dialog.querySelector('[data-stage2-monument]')?.addEventListener('click', () => {
      dialog.close();
      onGoPapuaMonument();
    });

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  /**
   * Kartu Peralihan Dramatis saat Peti Harta Karun diambil di akhir Tahap 2 (Opsi A — v2.6):
   * TIDAK langsung membuka Klaim Spotlight 27 Jam — memicu masuk ke Benteng Void Hunter!
   */
  function openVoidGateUnlockedModal() {
    const dialog = ensureDialog();
    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-rose-950/90 via-slate-950/92 to-emerald-950/85">
        <header class="flex items-start justify-between gap-3 border-b border-rose-400/40 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-rose-400/65 bg-rose-500/25 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
              Tahap 2 Selesai • Gerbang Tahap 3 Terbuka
            </span>
            <h2 id="modal-anomaly-title" class="text-base font-extrabold tracking-tight text-amber-200 sm:text-lg">
              ⚠️ Harta Karun Diambil — Void Hunter Terbangun!
            </h2>
          </div>
          <button
            type="button"
            data-close-anomaly
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3.5 overflow-y-auto px-5 py-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/60 bg-rose-500/20 text-4xl shadow-lg">
            🎭
          </div>
          <p class="text-sm font-extrabold leading-snug text-white">
            Loloslah dari Benteng Void Hunter di Pulau Papua untuk Mengklaim Spotlight 27 Jam!
          </p>
          <p class="text-xs leading-relaxed text-slate-200">
            Segel kuno telah pecah saat Peti Harta Karun disentuh. Masuki <strong>Benteng Void Hunter</strong> dengan <strong>3 Nyawa</strong>, tembus portal keluar ke dunia memori, lalu amankan <strong>3/3 Suaka Yantra</strong> agar hak eksklusif <strong>🌟 Klaim Spotlight 27 Jam</strong> resmi terbuka!
          </p>

          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              data-void-enter-fortress
              class="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-110 active:scale-95"
            >
              🎭 Masuk Benteng Void Hunter
            </button>
            <button
              type="button"
              data-void-go-island
              class="cursor-pointer rounded-xl border border-rose-400/55 bg-rose-500/15 px-3.5 py-2.5 text-xs font-bold text-rose-100 transition hover:bg-rose-500/25 active:scale-95"
            >
              🗺 Ke Pulau Papua
            </button>
            <button
              type="button"
              data-void-go-monument
              class="cursor-pointer rounded-xl border border-teal-400/45 bg-teal-500/15 px-3.5 py-2.5 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/25 active:scale-95"
            >
              🧭 Monumen Papua
            </button>
            <button
              type="button"
              data-void-replay
              class="cursor-pointer rounded-xl border border-white/15 bg-slate-900/75 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 active:scale-95"
            >
              ↺ Main Ulang Siklus
            </button>
          </div>
        </div>
      </div>
    `;

    dialog.querySelectorAll('[data-close-anomaly]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.querySelector('[data-void-enter-fortress]')?.addEventListener('click', () => {
      dialog.close();
      onEnterVoidFortress();
    });
    dialog.querySelector('[data-void-go-monument]')?.addEventListener('click', () => {
      dialog.close();
      onGoPapuaMonument();
    });
    dialog.querySelector('[data-void-go-island]')?.addEventListener('click', () => {
      dialog.close();
      onGoPapuaIsland();
    });
    dialog.querySelector('[data-void-replay]')?.addEventListener('click', () => {
      dialog.close();
      onResetHunt();
    });

    if (!dialog.open) {
      dialog.showModal();
    }
  }

  return {
    badgeElement: wrapEl,
    updateHud,
    setEcoPaused,
    openStatusModal,
    openStage2TreasureCard,
    openVoidGateUnlockedModal,
    closeModal: closeModalAnomaly,
  };
}
