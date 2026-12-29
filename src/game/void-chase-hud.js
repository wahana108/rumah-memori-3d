/**
 * HUD Pelarian, Efek Layar Merayap CSS Ringan, & Kartu Kemenangan / Game Over Tahap 3
 * (Fase v2.6 + v2.6.1 — Portabel di `src/game/`).
 *
 * Prinsip Desain:
 * - Saat Tahap 3 tidak aktif, overlay CSS & HUD disembunyikan total (`display: none`) → 0% beban!
 * - Dipasang ke wadah tumpuk vertikal terpadu `#hud-top-game-slot` (0 `position: fixed`,
 *   0 koordinat mati → matematis anti-tabrakan dengan HUD atas/toast/banner di HP & PC).
 * - Strip utama ringkas 1 baris (`❤️❤️❤️ • ⏱ MM:SS • 🛡️ X/3`) + maks. 1 baris tujuan Suaka
 *   saat `escape_world` / Surga, plus banner intimidasi di bawahnya tanpa tumpang tindih.
 * - Beratribut `data-game-essential` agar TETAP terlihat saat Smart Focus Mode diaktifkan di Tahap 3.
 * - Kartu Kemenangan (`3/3` Suaka Yantra) membuka hak eksklusif **🌟 Klaim Spotlight 27 Jam Sekarang**.
 */

import { VOID_MAX_LIVES, VOID_TARGET_YANTRA } from './void-chase-state.js';

let dialogEl = null;

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatTimerMMSS(sec) {
  const clamped = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ensureDialog() {
  if (dialogEl) return dialogEl;
  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-void-chase';
  dialogEl.setAttribute('aria-labelledby', 'modal-void-chase-title');
  dialogEl.className =
    'hud-glass m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-amber-300/50 bg-slate-950/92 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/80 backdrop:backdrop-blur-xs';

  dialogEl.addEventListener('click', (e) => {
    if (e.target === dialogEl && dialogEl.dataset.allowBackdropClose !== 'false') {
      dialogEl.close();
    }
  });

  document.body.appendChild(dialogEl);
  return dialogEl;
}

export function isModalVoidChaseOpen() {
  return Boolean(dialogEl?.open);
}

export function closeModalVoidChase() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function createVoidChaseHud({
  onClaimSpotlight27h = () => {},
  onReplayOrExplore = () => {},
  onVictoryModalClosed = () => {},
  onReturnSafeAfterGameOver = () => {},
} = {}) {
  const topGameSlot = document.getElementById('hud-top-game-slot') || document.body;

  // 1. Overlay CSS Layar Merayap (pointer-events: none, display: none saat nonaktif)
  const vignetteEl = document.createElement('div');
  vignetteEl.id = 'void-chase-vignette';
  vignetteEl.setAttribute('aria-hidden', 'true');
  vignetteEl.style.display = 'none';
  document.body.appendChild(vignetteEl);

  // 2. Overlay Flash Transisi Singkat (portal / kena tangkap / suaka ditemukan)
  const flashEl = document.createElement('div');
  flashEl.id = 'void-chase-flash';
  flashEl.setAttribute('aria-hidden', 'true');
  flashEl.style.display = 'none';
  document.body.appendChild(flashEl);

  // 3. HUD Pelarian Ringkas (dalam alur tumpuk vertikal #hud-top-game-slot — 0 tabrakan!)
  const hudWrap = document.createElement('div');
  hudWrap.id = 'void-chase-hud';
  hudWrap.setAttribute('data-hud-panel', '');
  hudWrap.setAttribute('data-game-essential', '');
  hudWrap.style.display = 'none';
  hudWrap.className =
    'void-chase-hud pointer-events-none flex max-w-[96vw] flex-col items-center gap-1';

  const hudCard = document.createElement('div');
  hudCard.className =
    'void-chase-hud-card hud-glass pointer-events-auto inline-flex max-w-full flex-nowrap items-center justify-center gap-1.5 rounded-2xl border border-rose-400/55 bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-slate-100 shadow-xl shadow-slate-950/45 sm:gap-2.5 sm:px-3.5 sm:py-1.5 sm:text-xs';

  hudCard.innerHTML = `
    <span data-vc-lives class="inline-flex shrink-0 items-center gap-0.5 tracking-tight" title="Sisa Nyawa">❤️❤️❤️</span>
    <span data-vc-timer class="shrink-0 whitespace-nowrap rounded-lg border border-white/15 bg-slate-900/85 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-200 sm:text-xs">⏱ 01:15</span>
    <span data-vc-yantra class="shrink-0 whitespace-nowrap rounded-lg border border-teal-300/45 bg-teal-950/75 px-2 py-0.5 text-[11px] font-bold text-teal-100 sm:text-xs" title="Progres Suaka Yantra">🛡️ 0/3</span>
  `;

  const targetLineEl = document.createElement('div');
  targetLineEl.setAttribute('data-vc-target', '');
  targetLineEl.className =
    'hud-glass void-chase-target-line pointer-events-none hidden max-w-[92vw] truncate rounded-full border border-amber-300/55 bg-amber-950/80 px-2.5 py-0.5 text-center text-[10.5px] font-bold text-amber-100 shadow-sm sm:text-[11px]';

  hudWrap.appendChild(hudCard);
  hudWrap.appendChild(targetLineEl);
  topGameSlot.appendChild(hudWrap);

  // 4. Banner Atmosfer Fase Intimidasi Pembuka 3.5 detik (dalam alur tumpuk vertikal tepat di bawah HUD chase!)
  const introBannerEl = document.createElement('div');
  introBannerEl.id = 'void-chase-intro-banner';
  introBannerEl.setAttribute('data-hud-panel', '');
  introBannerEl.setAttribute('data-game-essential', '');
  introBannerEl.setAttribute('aria-live', 'polite');
  introBannerEl.style.display = 'none';
  introBannerEl.className =
    'void-chase-intro-banner pointer-events-none flex w-full justify-center px-2';
  introBannerEl.innerHTML = `
    <div class="void-chase-intro-card max-w-md rounded-2xl border border-rose-400/65 bg-slate-950/88 px-3.5 py-2 text-center shadow-2xl shadow-rose-950/70 backdrop-blur-md sm:px-5 sm:py-3">
      <div class="text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-rose-300 sm:text-[10px]">
        👁️ VOID HUNTER MENATAPMU
      </div>
      <p class="mt-0.5 text-[11px] font-bold leading-snug text-slate-100 sm:mt-1 sm:text-xs">
        Void Hunter telah menemukanmu… perhatikan sekeliling dan bersiap lari!
      </p>
    </div>
  `;
  topGameSlot.appendChild(introBannerEl);

  const livesEl = hudCard.querySelector('[data-vc-lives]');
  const timerEl = hudCard.querySelector('[data-vc-timer]');
  const yantraEl = hudCard.querySelector('[data-vc-yantra]');
  const targetEl = targetLineEl;

  let flashTimer = 0;
  let lastHudSig = '';

  function triggerFlash(kind = 'portal') {
    window.clearTimeout(flashTimer);
    flashEl.className = `void-flash-${kind}`;
    flashEl.style.display = 'block';
    // Force reflow agar animasi selalu mulai ulang mulus
    void flashEl.offsetWidth;
    flashTimer = window.setTimeout(() => {
      flashEl.style.display = 'none';
      flashEl.className = '';
    }, kind === 'damage' ? 560 : 380);
  }

  /**
   * Memperbarui HUD pelarian + efek layar merayap.
   * Saat `snapshot.active === false`, keduanya disembunyikan total (`display: none`).
   * Fase v2.6.2: Tidak lagi membocorkan nama pulau/lokasi Suaka Yantra saat `escape_world`
   * kecuali `snapshot.heavenClueUnlocked === true` (berlaku 1× dari Dimensi Surga).
   */
  function updateHud(
    snapshot,
    {
      hunterDistance = Infinity,
      escapeAtmosphereMode = 'normal',
      hellHazardIntensity = 0,
      hellHazardWarningText = '',
      hellDimShortTitle = '',
    } = {}
  ) {
    if (!snapshot || !snapshot.active) {
      clearAllVisuals();
      return;
    }

    hudWrap.style.display = 'flex';
    introBannerEl.style.display = snapshot.isIntroActive ? 'flex' : 'none';

    // 1. Efek Layar Merayap (HILANG TOTAL di Dimensi Surga; intensif di bahaya Neraka v2.9.5)
    if (snapshot.phase === 'heaven') {
      vignetteEl.style.display = 'none';
    } else if (snapshot.isIntroActive) {
      vignetteEl.style.display = 'block';
      vignetteEl.style.setProperty('--void-vignette-alpha', '0.52');
      vignetteEl.style.setProperty('--void-vignette-inner', '46%');
      vignetteEl.style.setProperty('--void-vignette-rgb', '6, 40, 34');
    } else {
      const timeUrgency = Math.max(0, Math.min(1, 1 - snapshot.timerRatio));
      const proxUrgency =
        Number.isFinite(hunterDistance) && hunterDistance < 14
          ? Math.max(0, Math.min(1, 1 - hunterDistance / 14))
          : 0;
      const hazardUrgency =
        snapshot.phase === 'hell'
          ? Math.max(0, Math.min(1, Number(hellHazardIntensity) || 0))
          : 0;
      const creep = Math.min(
        1,
        Math.max(timeUrgency * 0.72 + proxUrgency * 0.68, hazardUrgency * 0.92)
      );
      const isWhiteSanctuary =
        snapshot.phase === 'escape_world' && escapeAtmosphereMode === 'sanctuary_white';
      const alpha = isWhiteSanctuary
        ? (0.08 + timeUrgency * 0.28).toFixed(3)
        : (0.14 + creep * 0.72).toFixed(3);
      const innerStop = isWhiteSanctuary
        ? Math.round(66 - timeUrgency * 18)
        : Math.round(62 - creep * 34); // merayap menutup dari 62% menuju 28%
      const edgeRgb = isWhiteSanctuary
        ? '254, 249, 195'
        : snapshot.phase === 'hell' || escapeAtmosphereMode === 'dread_hell'
          ? hazardUrgency > 0.6
            ? '220, 38, 38'
            : '153, 27, 27'
          : proxUrgency > 0.35 || timeUrgency > 0.72
            ? '127, 29, 29'
            : '6, 52, 42';

      vignetteEl.style.display = 'block';
      vignetteEl.style.setProperty('--void-vignette-alpha', alpha);
      vignetteEl.style.setProperty('--void-vignette-inner', `${innerStop}%`);
      vignetteEl.style.setProperty('--void-vignette-rgb', edgeRgb);
    }

    // 2. Render isi HUD (hanya ubah DOM saat angka/teks berubah)
    const secCeil = Math.ceil(snapshot.timerSec || 0);
    const targetLoc = snapshot.activeYantraTarget;
    const isHeavenClueUnlocked = Boolean(snapshot.heavenClueUnlocked && targetLoc);
    const showHeavenClueLine =
      isHeavenClueUnlocked &&
      (snapshot.phase === 'heaven' || snapshot.phase === 'escape_world');
    const showAtmospherePromptLine = snapshot.phase === 'escape_world' && !showHeavenClueLine;
    const showHellStatusLine = snapshot.phase === 'hell';
    const hellComp = snapshot.hellPortalComposition;
    const sig = `${snapshot.phase}:${snapshot.lives}:${snapshot.yantraFound}:${secCeil}:${snapshot.timerPaused}:${snapshot.isIntroActive}:${showHeavenClueLine ? targetLoc?.locationId || '' : 'hidden'}:${escapeAtmosphereMode}:${snapshot.hellDepth || 0}:${snapshot.hellDimension || ''}:${hellHazardWarningText || ''}`;
    if (sig === lastHudSig) return;
    lastHudSig = sig;

    const hearts = [];
    for (let i = 0; i < VOID_MAX_LIVES; i += 1) {
      hearts.push(i < snapshot.lives ? '❤️' : '🖤');
    }
    if (livesEl) livesEl.textContent = hearts.join('');

    if (timerEl) {
      if (snapshot.phase === 'heaven') {
        timerEl.textContent = '✨ WAKTU JEDA — SURGA';
        timerEl.className =
          'shrink-0 whitespace-nowrap rounded-lg border border-amber-300/80 bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-100 sm:px-2.5 sm:text-[11px]';
      } else if (snapshot.isIntroActive) {
        timerEl.textContent = `👁 BERSIAP (${formatTimerMMSS(secCeil)})`;
        timerEl.className =
          'animate-pulse shrink-0 whitespace-nowrap rounded-lg border border-rose-400/75 bg-rose-950/85 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-rose-200 sm:text-[11px]';
      } else {
        const isDanger = secCeil <= 15;
        const isWarn = secCeil <= 30;
        timerEl.textContent = `⏱ ${formatTimerMMSS(secCeil)}`;
        timerEl.className = isDanger
          ? 'animate-pulse shrink-0 whitespace-nowrap rounded-lg border border-rose-400 bg-rose-950/90 px-2 py-0.5 font-mono text-[11px] font-extrabold text-rose-200 sm:text-xs'
          : isWarn
            ? 'shrink-0 whitespace-nowrap rounded-lg border border-amber-400/75 bg-amber-950/85 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-200 sm:text-xs'
            : 'shrink-0 whitespace-nowrap rounded-lg border border-white/15 bg-slate-900/85 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-200 sm:text-xs';
      }
    }

    if (yantraEl) {
      yantraEl.textContent = `🛡️ ${snapshot.yantraFound}/${VOID_TARGET_YANTRA}`;
    }

    if (targetEl) {
      const baseLineClass =
        'hud-glass void-chase-target-line pointer-events-none max-w-[92vw] truncate rounded-full border px-2.5 py-0.5 text-center text-[10.5px] font-bold shadow-sm sm:text-[11px]';

      if (showHellStatusLine) {
        const depthNum = Math.max(1, Number(snapshot.hellDepth) || 1);
        const portalTotal = hellComp?.total || snapshot.hellPortals?.length || 5;
        const defaultHellLine = `🔥 Lapisan #${depthNum}${hellDimShortTitle ? ` • ${hellDimShortTitle}` : ''} • ${portalTotal} Portal`;
        targetEl.textContent = hellHazardWarningText || defaultHellLine;
        targetEl.title = hellHazardWarningText || defaultHellLine;
        targetEl.className = hellHazardWarningText
          ? `${baseLineClass} block animate-pulse border-red-400/90 bg-red-950/92 text-amber-100`
          : `${baseLineClass} block border-orange-400/70 bg-red-950/82 text-orange-100`;
      } else if (showHeavenClueLine) {
        targetEl.textContent = `✨ Petunjuk Surga (1×): ${targetLoc.islandEmoji} ${targetLoc.islandShortName} → ${targetLoc.emoji} ${targetLoc.shortName}`;
        targetEl.title = `Anugerah Dimensi Surga (berlaku 1× untuk Suaka ini): ${targetLoc.islandName} → ${targetLoc.name}`;
        targetEl.className = `${baseLineClass} block border-amber-300/70 bg-amber-950/85 text-amber-100`;
      } else if (showAtmospherePromptLine) {
        if (snapshot.lives >= 3) {
          targetEl.textContent = '🔍 Jelajahi dunia memori & cari 3 Suaka Yantra — andalkan instingmu';
          targetEl.title = targetEl.textContent;
          targetEl.className = `${baseLineClass} block border-teal-300/45 bg-slate-950/80 text-teal-100`;
        } else if (snapshot.lives === 2) {
          targetEl.textContent = '✨ Amati baik-baik saat menjelajah — lokasi di pulau aman terasa sedikit lebih cerah';
          targetEl.title = targetEl.textContent;
          targetEl.className = `${baseLineClass} block border-amber-300/50 bg-slate-950/82 text-amber-100`;
        } else {
          targetEl.textContent = '🔥 Waktu menipis! Masuk & jelajahi lokasi — pulau aman perlahan berubah terang putih';
          targetEl.title = targetEl.textContent;
          targetEl.className = `${baseLineClass} block border-orange-400/75 bg-red-950/88 text-amber-100`;
        }
      } else {
        targetEl.textContent = '';
        targetEl.title = '';
        targetEl.className = `${baseLineClass} hidden border-amber-300/55 bg-amber-950/80 text-amber-100`;
      }
    }

    // Gaya tepi kartu HUD sesuai arena
    hudCard.classList.remove(
      'border-rose-400/55',
      'border-orange-400/70',
      'border-amber-300/80',
      'border-teal-300/65'
    );
    if (snapshot.phase === 'heaven') {
      hudCard.classList.add('border-amber-300/80');
    } else if (snapshot.phase === 'hell') {
      hudCard.classList.add('border-orange-400/70');
    } else if (snapshot.phase === 'escape_world') {
      hudCard.classList.add('border-teal-300/65');
    } else {
      hudCard.classList.add('border-rose-400/55');
    }
  }

  function clearAllVisuals() {
    lastHudSig = '';
    hudWrap.style.display = 'none';
    introBannerEl.style.display = 'none';
    vignetteEl.style.display = 'none';
    vignetteEl.style.removeProperty('--void-vignette-alpha');
    vignetteEl.style.removeProperty('--void-vignette-inner');
    vignetteEl.style.removeProperty('--void-vignette-rgb');
  }

  /**
   * Kartu Resmi Kemenangan Tahap 3 (3/3 Suaka Yantra) — membuka hak eksklusif Klaim Spotlight 27 Jam!
   */
  function openVictoryModal({ livesRemaining = 3 } = {}) {
    clearAllVisuals();
    const dialog = ensureDialog();
    dialog.dataset.allowBackdropClose = 'true';
    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-amber-950/90 via-slate-950/94 to-emerald-950/88">
        <header class="flex items-start justify-between gap-3 border-b border-amber-300/45 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-emerald-300/60 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              Tahap 3 Tuntas • 3/3 Suaka Yantra Terlindungi
            </span>
            <h2 id="modal-void-chase-title" class="text-base font-extrabold tracking-tight text-amber-200 sm:text-lg">
              🏆 Berhasil Lolos dari Void Hunter! Harta Karun Milikmu!
            </h2>
          </div>
          <button
            type="button"
            data-vc-close
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3.5 overflow-y-auto px-5 py-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-300/70 bg-amber-400/20 text-4xl shadow-lg">
            🏆
          </div>
          <p class="text-sm font-extrabold leading-snug text-white">
            Selamat! Anda berhasil menuntaskan seluruh 3 Tahap &amp; lolos dengan sisa ${escapeHtml(String(livesRemaining))}/${VOID_MAX_LIVES} Nyawa!
          </p>
          <p class="text-xs leading-relaxed text-slate-200">
            Ketiga <strong>Suaka Yantra</strong> telah menyegel kembali Void Hunter. Hak eksklusif <strong>🌟 Klaim Spotlight 27 Jam</strong> kini resmi terbuka — pamerkan Rumah Memori pilihan Anda di seluruh Papan Hybrid &amp; Jelajah Publik Nusantara!
          </p>

          <div class="flex flex-col items-stretch justify-center gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
            <button
              type="button"
              data-vc-claim-spotlight
              class="cursor-pointer rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-emerald-300 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95"
            >
              🌟 Klaim Spotlight 27 Jam Sekarang
            </button>
            <button
              type="button"
              data-vc-replay
              class="cursor-pointer rounded-xl border border-white/20 bg-slate-900/80 px-4 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-slate-800 active:scale-95"
            >
              ↺ Main Lagi / Kembali Jelajah
            </button>
          </div>
        </div>
      </div>
    `;

    let handledVictoryExit = false;
    const notifyVictoryClosed = (reason = 'close') => {
      if (handledVictoryExit) return;
      handledVictoryExit = true;
      onVictoryModalClosed(reason);
    };

    dialog.querySelectorAll('[data-vc-close]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    dialog.querySelector('[data-vc-claim-spotlight]')?.addEventListener('click', () => {
      dialog.close();
      notifyVictoryClosed('claim');
      onClaimSpotlight27h();
    });
    dialog.querySelector('[data-vc-replay]')?.addEventListener('click', () => {
      dialog.close();
      notifyVictoryClosed('replay');
      onReplayOrExplore();
    });
    dialog.addEventListener(
      'close',
      () => {
        notifyVictoryClosed('dismiss');
      },
      { once: true }
    );

    if (!dialog.open) dialog.showModal();
  }

  /**
   * Layar GAME OVER ketika sisa nyawa mencapai 0/3.
   */
  function openGameOverModal({ reason = 'caught' } = {}) {
    clearAllVisuals();
    const dialog = ensureDialog();
    dialog.dataset.allowBackdropClose = 'true';
    const causeMap = {
      timeout: 'Waktu pelarian habis sebelum mencapai portal keluar atau Suaka Yantra.',
      tsunami: 'Gelombang Tsunami Merah menggulung seluruh dataran karang Neraka.',
      eye_beam: 'Anda terlalu lama terkunci di dalam sorot Mata Kolosal Pengintai.',
      stalker: 'Bayangan Bara menangkap Anda di atas dataran lahar yang menyusut.',
      freefall_lava: 'Anda menghantam lautan lahar mendidih di dasar jurang Terjun Bebas.',
      wraith: 'Kawanan Bayangan Hitam menyergap Anda di tengah jurang Terjun Bebas.',
      titan_minion: 'Kawanan entitas pengejar dari tubuh Titan Penjaga Neraka menangkap Anda.',
      titan_loom: 'Titan Penjaga Neraka mencapai ukuran penuh dan melahap seluruh pelataran obsidian.',
      caught: 'Sosok Void Hunter berhasil menyergap Anda.',
    };
    const causeText = causeMap[reason] || causeMap.caught;

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-rose-950/94 via-slate-950/96 to-slate-950">
        <header class="flex items-start justify-between gap-3 border-b border-rose-500/45 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-rose-400/65 bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-200">
              0/3 Nyawa Tersisa
            </span>
            <h2 id="modal-void-chase-title" class="text-lg font-extrabold tracking-tight text-rose-300">
              💀 GAME OVER
            </h2>
          </div>
          <button
            type="button"
            data-vc-close
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3.5 overflow-y-auto px-5 py-4 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-500/60 bg-rose-500/20 text-4xl shadow-lg">
            💀
          </div>
          <p class="text-sm font-extrabold leading-snug text-white">
            Void Hunter Merebut Kembali Harta Karun — Siklus Dimulai dari Awal
          </p>
          <p class="text-xs leading-relaxed text-slate-300">
            ${escapeHtml(causeText)} Seluruh siklus permainan telah direset bersih ke <strong>Tahap 1 (0/13 Benda Anomali)</strong> dengan 25 titik acak baru.
          </p>

          <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              data-vc-gameover-safe
              class="cursor-pointer rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-teal-300 active:scale-95"
            >
              🗻 Kembali ke Lokasi Aman (Pulau Papua)
            </button>
          </div>
        </div>
      </div>
    `;

    dialog.querySelectorAll('[data-vc-close], [data-vc-gameover-safe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dialog.close();
        onReturnSafeAfterGameOver();
      });
    });

    if (!dialog.open) dialog.showModal();
  }

  /**
   * Modal informasi damai saat pemain mengklik Prasasti Petunjuk di Pelataran Utama Surga
   * ATAU salah satu dari 3 Tugu Panduan di 3 Pemandangan Putih Dimensi Surga (Fase v2.6.3).
   * Pengecualian tunggal (v2.6.2): hanya di Pelataran Utama Surga (`heavenClueUnlocked === true`)
   * petunjuk pulau/lokasi tertulis untuk 1 Suaka Yantra aktif ini diungkap.
   */
  function openHeavenGuideModal(snapshot, { guideTopic = 'plaza-clue' } = {}) {
    const dialog = ensureDialog();
    dialog.dataset.allowBackdropClose = 'true';

    const vistaTopics = {
      'stage-flow': {
        badge: '☁️ Tugu 1 • Taman Awan Putih (Waktu Jeda)',
        title: '📜 Rahasia 3 Tahap & Eksplorasi Nusantara',
        sections: [
          {
            heading: '1. Tahap 1 — Kumpulkan 13 dari 25 Benda Anomali',
            body: 'Setiap sesi baru menyebarkan <strong>25 Benda Anomali</strong> serentak di seluruh Nusantara (~17 area luar &amp; ~8 ruang interior publik — termasuk kamar Lantai 2, Ruang Kelas 3D, Cinema, dan <strong>Gua / Basement</strong>). Anda bebas memilih rute sendiri dan cukup mengambil <strong>13 benda</strong>.',
          },
          {
            heading: '2. Gunakan Detektor Sinyal 5 Tingkat',
            body: 'Perhatikan lencana sinyal: <strong>⚡ Sangat Panas</strong> (&lt;10m), <strong>🔥 Ada Anomali di Area Ini</strong>, <strong>🚪 Sinyal dari Dalam Ruangan!</strong> (wajib masuk lewat pintu kamar/gua!), <strong>🌊 Sinyal di Pulau Ini</strong>, dan <strong>❄️ Area Ini Sudah Bersih</strong>.',
          },
          {
            heading: '3. Tahap 2 → Tahap 3 → Hadiah Spotlight 27 Jam',
            body: 'Benda ke-13 langsung menganugerahkan <strong>🗺️ Peta Harta Karun</strong> tanpa cooldown. Mengklaim <strong>Peti Harta Karun</strong> akan membangunkan Void Hunter &amp; membuka gerbang di Pulau Papua. Hanya pemenang yang menuntaskan <strong>3/3 Suaka Yantra</strong> di Tahap 3 yang memperoleh hak eksklusif <strong>🌟 Klaim Spotlight 27 Jam</strong>!',
          },
        ],
      },
      'void-hell-tricks': {
        badge: '🪞 Tugu 2 • Cermin Langit Sunyi (Waktu Jeda)',
        title: '📜 Trik Bertahan di Benteng Void & Dimensi Neraka',
        sections: [
          {
            heading: '1. Fase Intimidasi 3,5 Detik & Segel Awal 14 Detik',
            body: 'Saat memasuki Benteng Void Hunter, pengejaran ditahan <strong>3,5 detik</strong> — manfaatkan momen tenang ini untuk memetakan posisi lorong &amp; Pad Sigil. Selama <strong>14 detik pertama</strong>, portal keluar masih tersegel sehingga klik portal hanya menggeser ruangan Void atau melempar ke Neraka/Surga.',
          },
          {
            heading: '2. Fungsi Pad Sigil Lantai (+6d / +4d) & Timer Menyusut',
            body: 'Injak / klik <strong>⚡ Pad Sigil Lantai</strong> untuk berteleportasi cepat menjauhi Void Hunter sekaligus mendapat napas waktu (<strong>+6 detik</strong> di Benteng, <strong>+4 detik</strong> di Neraka). Setiap kali Anda bergeser lewat portal jebakan, batas waktu maksimum akan terus menyusut (<strong>40d → 32d → 25d → 19d → 15d</strong>) dan Void Hunter sedikit lebih cepat.',
          },
          {
            heading: '3. Membedakan Dimensi Neraka vs Dimensi Surga',
            body: '<strong>🔥 Dimensi Neraka</strong> berwujud jaringan jembatan batu obsidian di atas jurang kawah lava membara dengan <strong>11 portal jebakan</strong> &amp; hanya 2 Pad Sigil — segera cari portal keluar asli! Sebaliknya, <strong>✨ Dimensi Surga</strong> serba putih terang, <strong>Void Hunter tidak dapat masuk</strong>, dan <strong>timer berhenti total</strong> sampai Anda melangkah keluar lewat Gerbang Cahaya.',
          },
        ],
      },
      'lives-atmosphere': {
        badge: '🏛️ Tugu 3 • Serambi Cahaya Abadi (Waktu Jeda)',
        title: '📜 Rahasia 3 Nyawa, Tanda Alam, & Suaka Interior',
        sections: [
          {
            heading: '1. Kurva Waktu Terbalik & Netralitas Peta Pulau',
            body: 'Di pelarian dunia memori, sisa nyawa menentukan batas waktu &amp; petunjuk alam: <strong>❤️3 = 135 detik</strong> (100% normal, murni insting), <strong>❤️2 = 115 detik</strong> (lokasi di pulau target perlahan terasa sedikit lebih cerah), dan <strong>❤️1 = 95 detik</strong> (pulau salah membara merah padam, pulau aman berubah terang putih). <strong>Peta 2D Nusantara &amp; Peta 3D Pulau selalu 100% netral</strong> — Anda wajib masuk ke dalam lokasi &amp; menunggu <strong>jeda ±4 detik</strong> agar tanda alam mulai muncul perlahan.',
          },
          {
            heading: '2. Sisir Cepat Memakai Portal Melingkar 360° (◀ / ▶)',
            body: 'Di tepi halaman setiap lokasi dunia luar kini tersedia <strong>3 gerbang navigasi pulau</strong>: <strong>↩ Peta 3D Pulau</strong> serta <strong>◀ Spot Sebelumnya</strong> &amp; <strong>▶ Spot Berikutnya</strong>. Gunakan portal melingkar ini untuk menyisir seluruh 4–5 tempat di satu pulau dengan sangat cepat tanpa bolak-balik membuka menu peta!',
          },
          {
            heading: '3. Mengenali Pilar Sinar Suaka Yantra Menembus Atap',
            body: 'Suaka Yantra juga dapat tersembunyi di dalam <strong>kamar / ruang interior publik</strong> (seperti Kamar Lt. 2, Ruang Kelas 3D, atau Gua/Basement). Bila demikian, dari halaman luar bangunannya Anda akan melihat <strong>pilar sinar vertikal emas-toska menembus ke atas atap</strong> — segera masuk ke ruangan dan klik lambang Suaka Yantra di dalam!',
          },
        ],
      },
    };

    const topicData = vistaTopics[guideTopic];
    if (topicData) {
      dialog.innerHTML = `
        <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-amber-950/85 via-slate-950/94 to-sky-950/88">
          <header class="flex items-start justify-between gap-3 border-b border-amber-300/45 px-5 py-4">
            <div class="space-y-1">
              <span class="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                ${escapeHtml(topicData.badge)}
              </span>
              <h2 id="modal-void-chase-title" class="text-base font-extrabold text-amber-100">
                ${escapeHtml(topicData.title)}
              </h2>
            </div>
            <button
              type="button"
              data-vc-close
              aria-label="Tutup"
              class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              ✕
            </button>
          </header>

          <div class="modal-scroll-body space-y-3 overflow-y-auto px-5 py-4 text-xs text-slate-200">
            ${topicData.sections
              .map(
                (sec) => `
              <div class="rounded-xl border border-white/12 bg-slate-900/65 p-3">
                <div class="text-[11px] font-extrabold text-amber-200">${escapeHtml(sec.heading)}</div>
                <p class="mt-1 leading-relaxed text-slate-200">${sec.body}</p>
              </div>`
              )
              .join('')}
            <div class="flex justify-end pt-1">
              <button
                type="button"
                data-vc-close
                class="cursor-pointer rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-200"
              >
                Paham — Lanjut Beristirahat
              </button>
            </div>
          </div>
        </div>
      `;
      dialog.querySelectorAll('[data-vc-close]').forEach((btn) => {
        btn.addEventListener('click', () => dialog.close());
      });
      if (!dialog.open) dialog.showModal();
      return;
    }

    const target = snapshot?.heavenClueUnlocked ? snapshot?.activeYantraTarget : null;
    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-amber-950/80 via-slate-950/92 to-sky-950/85">
        <header class="flex items-start justify-between gap-3 border-b border-amber-300/45 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-amber-300/60 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-200">
              ✨ Dimensi Surga • Suaka Cahaya (Waktu Jeda)
            </span>
            <h2 id="modal-void-chase-title" class="text-base font-extrabold text-amber-100">
              📜 Petunjuk Eksklusif Surga (1× Suaka Ini)
            </h2>
          </div>
          <button
            type="button"
            data-vc-close
            aria-label="Tutup"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3 overflow-y-auto px-5 py-4 text-xs text-slate-200">
          <p class="leading-relaxed">
            Anda berada di <strong>Suaka Cahaya</strong>. Sosok Void Hunter <strong>tidak dapat memasuki tempat ini</strong>, dan penghitung waktu berhenti sementara sampai Anda sendiri melangkah masuk ke <strong>✨ Gerbang Cahaya Keluar</strong> di ujung utara. Anda juga dapat mengunjungi 3 pemandangan putih di sekeliling pelataran untuk membaca <strong>3 Tugu Rahasia Permainan</strong>.
          </p>
          ${
            target
              ? `<div class="rounded-xl border border-amber-300/50 bg-amber-500/15 p-3">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    ✨ Anugerah Dimensi Surga — Berlaku 1× untuk Suaka #${(snapshot.yantraFound || 0) + 1}/${VOID_TARGET_YANTRA}${target.isInterior ? ' [Dalam Ruangan]' : ''}
                  </div>
                  <div class="mt-1 text-sm font-extrabold text-white">
                    ${escapeHtml(target.islandEmoji)} ${escapeHtml(target.islandName)} → ${escapeHtml(target.emoji)} ${escapeHtml(target.name)}
                  </div>
                  <div class="mt-0.5 text-[11px] text-amber-100/90">
                    Titik sekitar: ${escapeHtml(target.anchorAreaLabel)}
                  </div>
                  <p class="mt-1.5 text-[11px] text-slate-200">
                    Petunjuk tertulis ini hanya berlaku <strong>1× untuk Suaka aktif ini</strong> (setelah diklik, Suaka berikutnya kembali tanpa petunjuk tertulis). Begitu Anda melewati <strong>Gerbang Cahaya Keluar</strong>, kamera membawa Anda ke <strong>${escapeHtml(target.islandName)}</strong> dan waktu kembali berjalan!
                  </p>
                </div>`
              : ''
          }
          <div class="flex justify-end pt-1">
            <button
              type="button"
              data-vc-close
              class="cursor-pointer rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-200"
            >
              Lanjut Beristirahat
            </button>
          </div>
        </div>
      </div>
    `;

    dialog.querySelectorAll('[data-vc-close]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
    if (!dialog.open) dialog.showModal();
  }

  /**
   * Popup Panduan Pertama Kali Keluar ke Dunia Memori (`escape_world`):
   * Timer otomatis jeda sampai pemain mengklik "🏃 Mulai Lari!".
   * Fase v2.6.2: TIDAK membocorkan nama pulau/lokasi Suaka Yantra kecuali `heavenClueUnlocked === true`.
   */
  function openFirstEscapeGuideModal(snapshot, { onStartRun = () => {} } = {}) {
    const dialog = ensureDialog();
    dialog.dataset.allowBackdropClose = 'false';
    const hasHeavenClue = Boolean(snapshot?.heavenClueUnlocked && snapshot?.activeYantraTarget);
    const target = hasHeavenClue ? snapshot.activeYantraTarget : null;
    const lives = Math.max(1, Number(snapshot?.lives) || VOID_MAX_LIVES);
    const timerCap = Math.max(95, Math.round(Number(snapshot?.maxTimerSec) || 135));
    const atmosphereHintText =
      lives >= 3
        ? 'Pada 3 Nyawa penuh (135 detik), seluruh dunia tampak normal tanpa petunjuk tertulis — jelajahi tiap lokasi dan andalkan instingmu!'
        : lives === 2
          ? 'Pada 2 Nyawa (115 detik), Peta Pulau tetap netral — masuk & amati lokasi di dalam pulau; lokasi di pulau aman perlahan terasa sedikit lebih cerah!'
          : 'Pada 1 Nyawa terakhir (95 detik), Peta Pulau tetap netral — masuk & jelajahi lokasi di dalam pulau; pulau salah perlahan membara merah padam sementara pulau aman perlahan berubah terang putih!';
    let started = false;
    const finishAndStart = () => {
      if (started) return;
      started = true;
      if (dialog.open) dialog.close();
      onStartRun();
    };

    dialog.innerHTML = `
      <div class="modal-landscape-shell flex max-h-[90dvh] flex-col bg-gradient-to-b from-teal-950/92 via-slate-950/95 to-amber-950/88">
        <header class="flex items-start justify-between gap-3 border-b border-amber-300/45 px-5 py-4">
          <div class="space-y-1">
            <span class="rounded-full border border-teal-300/60 bg-teal-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-200">
              ⏸ Waktu Dijeda Sementara • Batas ${escapeHtml(String(timerCap))} Detik (❤️${escapeHtml(String(lives))})
            </span>
            <h2 id="modal-void-chase-title" class="text-base font-extrabold tracking-tight text-amber-200 sm:text-lg">
              🛡️ Cari 3 Lambang Suaka Yantra!
            </h2>
          </div>
          <button
            type="button"
            data-vc-start-run
            aria-label="Mulai Lari"
            class="shrink-0 cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div class="modal-scroll-body space-y-3.5 overflow-y-auto px-5 py-4 text-center">
          <!-- Ilustrasi SVG Lambang Suaka Yantra (emas-toska) -->
          <div class="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border border-amber-300/65 bg-slate-900/90 shadow-lg shadow-teal-950/60">
            <svg viewBox="0 0 120 120" class="h-20 w-20" role="img" aria-label="Ilustrasi Lambang Suaka Yantra Emas Toska">
              <defs>
                <radialGradient id="yantra-guide-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#fef08a" stop-opacity="0.95" />
                  <stop offset="48%" stop-color="#2dd4bf" stop-opacity="0.65" />
                  <stop offset="100%" stop-color="#0f172a" stop-opacity="0" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="60" r="56" fill="url(#yantra-guide-glow)" />
              <circle cx="60" cy="60" r="46" fill="none" stroke="#fde047" stroke-width="3.2" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#5eead4" stroke-width="1.8" />
              <polygon points="60,20 94,80 26,80" fill="none" stroke="#fef08a" stroke-width="3" />
              <polygon points="60,100 94,40 26,40" fill="none" stroke="#5eead4" stroke-width="3" />
              <polygon points="60,34 82,72 38,72" fill="none" stroke="#ffffff" stroke-width="2.2" />
              <polygon points="60,86 82,48 38,48" fill="none" stroke="#fde047" stroke-width="2.2" />
              <circle cx="60" cy="60" r="5.5" fill="#ffffff" stroke="#f59e0b" stroke-width="2" />
            </svg>
          </div>

          <p class="text-xs leading-relaxed text-slate-100 sm:text-sm">
            Kamu berhasil keluar dari dimensi Void Hunter! Namun ia masih melacakmu di dunia memori — segera cari dan klik <strong>3 tempat persembunyian berlambang Suaka Yantra</strong> bercahaya emas-toska sebelum waktu habis. Setiap lambang yang ditemukan akan mereset waktumu!
          </p>

          ${
            target
              ? `<div class="rounded-xl border border-amber-300/55 bg-amber-500/15 px-3.5 py-2.5 text-left text-xs text-amber-100">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    ✨ Petunjuk Eksklusif Dimensi Surga (Berlaku 1× Suaka Ini)
                  </div>
                  <div class="mt-0.5 text-sm font-extrabold text-white">
                    ${escapeHtml(target.islandEmoji)} ${escapeHtml(target.islandName)} → ${escapeHtml(target.emoji)} ${escapeHtml(target.name)}
                  </div>
                  <div class="mt-0.5 text-[11px] text-amber-100/90">
                    Setelah Suaka ini ditemukan, Suaka berikutnya kembali tanpa petunjuk tertulis — amati langit 3D pulau Nusantara!
                  </div>
                </div>`
              : `<div class="rounded-xl border border-teal-300/45 bg-teal-500/15 px-3.5 py-2.5 text-left text-xs text-teal-100">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-teal-200">
                    🧭 Panduan Jelajah Tanpa Petunjuk Tertulis
                  </div>
                  <div class="mt-1 text-[11px] leading-relaxed text-slate-100">
                    ${escapeHtml(atmosphereHintText)}
                  </div>
                  <div class="mt-1 text-[11px] text-teal-100/90">
                    Gunakan tombol <strong>🗺 Peta</strong> di bar bawah untuk berpindah ke Peta 3D Pulau Nusantara dan sisir area terbuka sampai menemukan pilar cahaya emas-toska!
                  </div>
                </div>`
          }

          <div class="pt-1">
            <button
              type="button"
              data-vc-start-run
              class="w-full cursor-pointer rounded-xl bg-gradient-to-r from-amber-300 via-yellow-300 to-teal-300 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 active:scale-95 sm:w-auto sm:px-7"
            >
              🏃 Mulai Lari!
            </button>
          </div>
        </div>
      </div>
    `;

    dialog.querySelectorAll('[data-vc-start-run]').forEach((btn) => {
      btn.addEventListener('click', finishAndStart);
    });
    dialog.addEventListener(
      'close',
      () => {
        if (!started) {
          started = true;
          onStartRun();
        }
      },
      { once: true }
    );

    if (!dialog.open) dialog.showModal();
  }

  return {
    hudElement: hudWrap,
    introElement: introBannerEl,
    updateHud,
    triggerFlash,
    clearAllVisuals,
    openVictoryModal,
    openGameOverModal,
    openHeavenGuideModal,
    openFirstEscapeGuideModal,
    closeModal: closeModalVoidChase,
  };
}
