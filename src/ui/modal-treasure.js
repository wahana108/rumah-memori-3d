/**
 * Modal Jurnal Petunjuk & Klaim Pemenang Perburuan 3 Tahap Siklus 27 Jam (Fase v1.5b).
 *
 * Prinsip Desain:
 * - TIDAK menampilkan jam hitung mundur (countdown) agar jadwal siklus tetap misterius.
 * - TIDAK menyediakan tombol instant teleport pada Jurnal Petunjuk (melatih navigasi spasial 3D).
 * - Mempertahankan proteksi anti click-through (350ms) untuk layar sentuh HP.
 * - Saat klik Harta Karun Tahap 3: melakukan 1x baca segar `system_config/featured`; jika sudah
 *   ada pemenang, belum login, belum punya rumah publik, atau sedang cooldown 1 siklus, menampilkan
 *   ucapan selamat & hiburan dengan 0 Write ke Firestore.
 */

import { isActiveFeaturedWinner } from '../config/rumah-store.js';

const OPEN_CLICK_GUARD_MS = 350;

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
    { num: 1, icon: '🗺️', label: 'Peta Misterius' },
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
            <li class="flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-center ${cls}">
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

  let clueBody = '';
  if (stage === 0) {
    clueBody = `
      <section class="space-y-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
          <span>🗺️</span>
          <span>Tahap 1 — Temukan Gulungan Peta</span>
        </div>
        <p class="text-xs leading-relaxed text-slate-200">
          Sebuah <strong>Gulungan Peta Misterius</strong> untuk siklus ini tersembunyi di salah satu <strong>papan informasi atau pintu publik</strong> pada <strong>Rumah Demo</strong> maupun salah satu dari <strong>3 Spot Persinggahan</strong> (Spot Dermaga, Spot Kapal Selam, atau Spot Airship).
        </p>
        <p class="text-[11px] leading-relaxed text-slate-300">
          Jelajahi dunia 3D, buka Papan Taman, Rak Buku Utama, Kamar Publik Lantai 2, atau Papan Info di Spot untuk menemukan gulungan petanya!
        </p>
      </section>`;
  } else if (stage === 1 && huntPlan?.stage2) {
    const s2 = huntPlan.stage2;
    clueBody = `
      <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4">
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
          <span>✨</span>
          <span>Tahap 2 — Temukan Benda Anomali Tersamar</span>
        </div>
        <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
          <div class="text-[11px] font-semibold text-amber-200">Target Benda Simbolik:</div>
          <div class="text-sm font-bold text-white">
            ${escapeHtml(s2.item.emoji)} ${escapeHtml(s2.item.name)}
          </div>
          <p class="text-xs leading-relaxed text-slate-300">
            Carilah <em>${escapeHtml(s2.item.clue)}</em>.
          </p>
        </div>
        <div class="space-y-1.5 rounded-xl border border-white/10 bg-slate-950/65 p-3">
          <div class="text-[11px] font-semibold text-sky-200">Petunjuk Lokasi Spasial:</div>
          <div class="text-sm font-bold text-white">
            ${escapeHtml(s2.emoji)} ${escapeHtml(s2.title)}
          </div>
          <p class="text-xs leading-relaxed text-slate-300">
            ${escapeHtml(s2.routeHint)}
          </p>
          <p class="text-xs leading-relaxed text-emerald-200">
            🧭 Amati baik-baik di sekitar <strong>${escapeHtml(s2.anchor.areaLabel)}</strong>.
          </p>
        </div>
        <p class="text-[11px] text-slate-400">
          Navigasikan sendiri perjalanan Anda lewat Peta Pulau Bali, Peta Nusantara, Portal 3D, atau Jelajah Publik — benda hanya tampak setelah Anda berada di lokasi target.
        </p>
      </section>`;
  } else if (stage === 2 && huntPlan?.stage3) {
    const s3 = huntPlan.stage3;
    clueBody = `
      <section class="space-y-3 rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/15 via-slate-900/75 to-slate-950/90 p-4">
        <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-200">
          <span>💎</span>
          <span>Tahap 3 — Temukan Harta Karun Siklus</span>
        </div>
        <p class="text-xs leading-relaxed text-slate-200">
          Benda anomali telah mengungkap jejak terakhir! Temukan <strong>💎 Peti Harta Karun Siklus</strong> di lokasi berikut:
        </p>
        <div class="space-y-1.5 rounded-xl border border-amber-400/30 bg-slate-950/70 p-3">
          <div class="text-[11px] font-semibold text-amber-200">Lokasi Terakhir:</div>
          <div class="text-sm font-bold text-white">
            ${escapeHtml(s3.emoji)} ${escapeHtml(s3.title)}
          </div>
          <p class="text-xs leading-relaxed text-slate-300">
            ${escapeHtml(s3.routeHint)}
          </p>
          <p class="text-xs leading-relaxed text-emerald-200">
            🧭 Periksa secara saksama di sekitar <strong>${escapeHtml(s3.anchor.areaLabel)}</strong>.
          </p>
        </div>
        <p class="text-[11px] text-slate-400">
          Klik peti harta karun 3D di sana untuk memeriksa status juara siklus dan mengklaim Spotlight jika belum ada pemenang.
        </p>
      </section>`;
  } else {
    clueBody = `
      <section class="space-y-2.5 rounded-2xl border border-emerald-400/45 bg-emerald-500/15 p-4 text-center">
        <div class="text-2xl" aria-hidden="true">🎉</div>
        <h3 class="text-sm font-bold text-white">Perburuan Siklus Ini Selesai!</h3>
        <p class="text-xs leading-relaxed text-slate-200">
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
          <div class="truncate text-sm font-bold text-white">
            ${escapeHtml(winner.houseName || winner.houseSlug)}
          </div>
          <p class="truncate text-[11px] text-amber-100/85">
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
      <section class="rounded-xl border border-white/10 bg-slate-900/55 px-3.5 py-2.5 text-[11px] text-slate-300">
        🏆 <strong>Panggung Juara Siklus:</strong> Belum ada penjelajah yang mengklaim siklus ini. Jadilah yang pertama menuntaskan 3 tahap!
      </section>`;

  dialog.innerHTML = `
    <div class="flex max-h-[88dvh] flex-col">
      <header class="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
        <div class="space-y-1">
          <span class="inline-block rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
            🧭 Jurnal Perburuan 3 Tahap
          </span>
          <h2 id="modal-treasure-title" class="text-lg font-bold tracking-tight text-white">
            Jejak Harta Karun Nusantara
          </h2>
          <p class="text-xs text-slate-300">
            Ikuti petunjuk berurutan tanpa teleportasi instan untuk menemukan Harta Karun Siklus.
          </p>
        </div>
        <button
          type="button"
          data-close-treasure
          aria-label="Tutup jurnal perburuan"
          class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
        >
          ✕
        </button>
      </header>

      <div
        data-treasure-body
        class="space-y-3.5 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
      >
        ${
          discoveryBanner
            ? `<div class="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-100" role="status">
                ${escapeHtml(discoveryBanner)}
              </div>`
            : ''
        }

        ${buildStepBar(stage)}
        ${clueBody}
        ${winnerCard}
      </div>

      <footer class="flex items-center justify-between gap-3 border-t border-white/10 bg-slate-950/60 px-5 py-3.5">
        <span class="text-[11px] text-slate-400">
          0 biaya DB saat eksplorasi • Progres tersimpan lokal
        </span>
        <button
          type="button"
          data-close-treasure
          class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
        >
          Tutup
        </button>
      </footer>
    </div>
  `;

  dialog.querySelectorAll('[data-close-treasure]').forEach((btn) => {
    btn.addEventListener('click', () => dialog.close());
  });

  dialog.querySelectorAll('[data-journal-visit-winner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slug = btn.getAttribute('data-journal-visit-winner');
      if (!slug) return;
      dialog.close();
      onVisitWinner(slug);
    });
  });

  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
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

  function render() {
    let bodyContent = '';

    if (isChecking) {
      bodyContent = `
        <div class="flex flex-col items-center justify-center gap-2.5 py-8 text-center text-xs text-amber-200">
          <span class="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
          <span>Memeriksa status Juara Siklus terbaru...</span>
        </div>`;
    } else if (claimedSuccess) {
      const claimedWinner = freshFeatured?.winner;
      bodyContent = `
        <section class="space-y-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 p-4 text-center">
          <div class="text-3xl" aria-hidden="true">🏆</div>
          <h3 class="text-base font-bold text-white">Selamat! Anda Juara Siklus Ini!</h3>
          <p class="text-xs leading-relaxed text-slate-200">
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
            <div class="text-3xl" aria-hidden="true">🎉</div>
            <h3 class="text-base font-bold text-white">Harta Karun Ditemukan!</h3>
            <p class="text-xs leading-relaxed text-slate-200">
              Luar biasa! Anda berhasil memecahkan seluruh 3 tahap perburuan siklus ini. Panggung Juara Siklus kali ini telah lebih dulu diraih oleh <strong>${escapeHtml(existingWinner.winnerName || 'Penjelajah')}</strong>.
            </p>
            <div class="rounded-xl border border-amber-300/35 bg-slate-950/65 p-3 text-left">
              <div class="text-[10px] font-bold uppercase text-amber-200">🏆 Rumah Juara Siklus Ini</div>
              <div class="mt-0.5 text-sm font-bold text-white">${escapeHtml(existingWinner.houseName || existingWinner.houseSlug)}</div>
              <button
                type="button"
                data-claim-visit-winner="${escapeHtml(existingWinner.houseSlug)}"
                class="mt-2.5 w-full cursor-pointer rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                Kunjungi Rumah Juara ↗
              </button>
            </div>
            <p class="text-[11px] text-slate-400">
              Terus bersiap untuk perburuan siklus berikutnya! (0 write ke database)
            </p>
          </section>`;
      } else if (!currentUser) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 text-center">
            <div class="text-3xl" aria-hidden="true">💎</div>
            <h3 class="text-base font-bold text-white">Harta Karun Siklus Terbuka!</h3>
            <p class="text-xs leading-relaxed text-slate-200">
              Selamat, Anda menemukan Peti Harta Karun dan siklus ini <strong>belum memiliki pemenang</strong>!
            </p>
            <p class="rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300">
              Silakan <strong>Login Google</strong> di pojok kanan atas dan miliki minimal <strong>1 rumah publik</strong> agar rumah Anda dapat ditampilkan di panggung Juara Siklus. (0 write ke database)
            </p>
          </section>`;
      } else if (publicOwnedHouses.length === 0) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-sky-400/40 bg-sky-500/10 p-4 text-center">
            <div class="text-3xl" aria-hidden="true">💎</div>
            <h3 class="text-base font-bold text-white">Harta Karun Siklus Ditemukan!</h3>
            <p class="text-xs leading-relaxed text-slate-200">
              Selamat, Anda berhasil menuntaskan 3 tahap perburuan! Untuk mengklaim panggung <strong>🏆 Juara Siklus</strong>, akun Anda perlu memiliki minimal <strong>1 rumah publik</strong> terlebih dahulu.
            </p>
            <p class="text-[11px] text-slate-400">
              Buat rumah melalui tombol <strong>+ Buat Rumah</strong> di pojok kanan atas, lalu klik kembali peti ini selama siklus belum diklaim. (0 write ke database)
            </p>
          </section>`;
      } else if (isCooldownPrevWinner) {
        bodyContent = `
          <section class="space-y-3 rounded-2xl border border-emerald-400/45 bg-emerald-500/10 p-4 text-center">
            <div class="text-3xl" aria-hidden="true">🌟</div>
            <h3 class="text-base font-bold text-white">Selamat, Penjelajah Andal!</h3>
            <p class="text-xs leading-relaxed text-slate-200">
              Anda kembali berhasil menemukan Harta Karun Siklus! Karena Anda baru saja menjadi Juara pada siklus sebelumnya, akun Anda sedang dalam jeda <strong>cooldown 1 siklus</strong> agar penjelajah lain juga berkesempatan tampil di panggung Spotlight.
            </p>
            <p class="text-[11px] text-slate-400">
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
                <div class="mt-1 text-sm font-bold text-white">
                  🏡 ${escapeHtml(publicOwnedHouses[0].nama || publicOwnedHouses[0].name || publicOwnedHouses[0].slug)}
                </div>
                <p class="font-mono text-[11px] text-sky-300">/?rumah=${escapeHtml(publicOwnedHouses[0].slug)}</p>
              </div>`
            : `<div class="space-y-1.5">
                <label for="select-claim-winner-house" class="block text-xs font-semibold text-slate-200">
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
              <div class="text-3xl" aria-hidden="true">💎</div>
              <h3 class="text-base font-bold text-white">Anda yang Pertama Menemukannya!</h3>
              <p class="text-xs leading-relaxed text-slate-200">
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
      <div class="flex max-h-[88dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div class="space-y-1">
            <span class="inline-block rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              💎 Tahap 3 • Harta Karun Siklus
            </span>
            <h2 id="modal-treasure-title" class="text-lg font-bold tracking-tight text-white">
              Peti Harta Karun Ditemukan
            </h2>
          </div>
          <button
            type="button"
            data-close-treasure
            aria-label="Tutup jendela klaim harta karun"
            class="cursor-pointer rounded-lg border border-white/15 bg-slate-900/70 px-2.5 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </header>

        <div
          data-treasure-body
          class="space-y-3 overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${bodyContent}
        </div>

        <footer class="flex items-center justify-between gap-3 border-t border-white/10 bg-slate-950/60 px-5 py-3.5">
          <span class="text-[11px] text-slate-400">
            Diverifikasi ketat oleh Firestore Security Rules
          </span>
          <button
            type="button"
            data-close-treasure
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-treasure]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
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
