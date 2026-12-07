/**
 * Modal UI Pop-up untuk menampilkan & mengelola isi slot/rak penyimpanan 3D.
 *
 * - Pemilik (`isOwner === true`): Menampilkan form "Tambah Tautan" (Judul + URL)
 *   dan tombol "Hapus" pada tiap item, dengan validasi wajib `https://`, batas
 *   karakter, dan batas kuota `LIMITS.maxLinksPerSlot` dari `src/config/limits.js`.
 * - Pengunjung / Demo (`isOwner === false`): Mode baca saja (Read-Only).
 */

import { LIMITS } from '../config/limits.js';
import { validateLinkInput, verifyLinkWithServer } from '../config/rumah-store.js';
import { getSlotMetaById } from '../config/territories.js';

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

function getSafeHref(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    // Abaikan URL tidak valid
  }
  return '#';
}

function getSafeImageUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(String(url).trim());
    if (parsed.protocol === 'https:' && parsed.hostname) {
      return parsed.toString();
    }
  } catch {
    // Abaikan URL gambar tidak valid
  }
  return '';
}

function clearInteractionGuard() {
  window.clearTimeout(guardTimer);
  guardTimer = null;
  guardUntil = 0;
  const linksWrap = dialogEl?.querySelector('[data-rak-links-wrap]');
  if (linksWrap) {
    linksWrap.classList.remove('pointer-events-none');
    linksWrap.removeAttribute('data-guard-active');
  }
}

function armInteractionGuard(dialog) {
  window.clearTimeout(guardTimer);
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;

  const linksWrap = dialog?.querySelector('[data-rak-links-wrap]');
  if (linksWrap) {
    linksWrap.classList.add('pointer-events-none');
    linksWrap.setAttribute('data-guard-active', 'true');
  }

  guardTimer = window.setTimeout(() => {
    clearInteractionGuard();
  }, OPEN_CLICK_GUARD_MS);
}

function ensureDialog() {
  if (dialogEl) return dialogEl;

  dialogEl = document.createElement('dialog');
  dialogEl.id = 'modal-rak';
  dialogEl.setAttribute('aria-labelledby', 'modal-rak-title');
  dialogEl.className =
    'm-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900/95 p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/70 backdrop:backdrop-blur-xs';

  // Cegah ghost click / click-through pada seluruh isi modal & backdrop selama jeda buka awal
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
 * Membuka modal daftar tautan untuk ID slot tertentu.
 * @param {object} options
 * @param {string} options.slotId - 'rak-utama' | 'meja-kerja' | 'papan-taman'
 * @param {object} options.house - Data rumah yang sedang aktif
 * @param {boolean} options.isOwner - Apakah user login adalah pemilik rumah
 * @param {(slotId: string, payload: { title: string, url: string }) => Promise<object>} [options.onAddLink]
 * @param {(slotId: string, linkIdOrIndex: string | number) => Promise<object>} [options.onDeleteLink]
 */
export function openModalRak({
  slotId,
  house,
  isOwner = false,
  isRoom = false,
  roomPrivacy = 'public',
  loadPrivateLinks = null,
  onAddLink = null,
  onDeleteLink = null,
  onTogglePrivacy = null,
}) {
  const dialog = ensureDialog();
  let activeHouse = house;
  let activePrivacy = isRoom ? (roomPrivacy === 'private' ? 'private' : 'public') : 'public';
  let privateLinks = [];
  let isLoadingPrivate = Boolean(isRoom && activePrivacy === 'private' && isOwner && loadPrivateLinks);
  let isTogglingPrivacy = false;
  let feedbackMsg = '';
  let feedbackTone = 'info';

  function getActiveLinks() {
    if (isRoom && activePrivacy === 'private') {
      return Array.isArray(privateLinks) ? privateLinks : [];
    }
    return Array.isArray(activeHouse?.slots?.[slotId]) ? activeHouse.slots[slotId] : [];
  }

  function render() {
    const meta = getSlotMetaById(slotId);
    const isPrivateMode = isRoom && activePrivacy === 'private';

    const rawLinks = getActiveLinks();
    const visibleLinks = rawLinks.slice(0, LIMITS.maxLinksPerSlot);
    const isQuotaFull = visibleLinks.length >= LIMITS.maxLinksPerSlot;

    const linksMarkup = visibleLinks
      .map((item, idx) => {
        const safeHref = getSafeHref(item.url);
        const safeThumb = getSafeImageUrl(item.imageUrl);
        const categoryBadge = item.category
          ? `<span class="inline-block rounded-md border border-slate-600/80 bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-emerald-300">${escapeHtml(item.category)}</span>`
          : '';
        const descMarkup = item.description
          ? `<p class="text-xs leading-relaxed text-slate-300">${escapeHtml(item.description)}</p>`
          : `<p class="truncate font-mono text-[11px] text-slate-400">${escapeHtml(item.url)}</p>`;
        const thumbMarkup = safeThumb
          ? `<div class="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-700/80 bg-slate-900/90" data-thumb-wrap>
              <img
                src="${escapeHtml(safeThumb)}"
                alt=""
                loading="lazy"
                referrerpolicy="no-referrer"
                data-thumb-img
                class="h-full w-full object-cover"
              />
            </div>`
          : '';

        return `
        <li class="flex items-stretch gap-2">
          <a
            href="${escapeHtml(safeHref)}"
            target="_blank"
            rel="noopener noreferrer"
            class="group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-slate-700/70 bg-slate-800/70 p-3 transition hover:border-emerald-400/60 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            ${thumbMarkup}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                ${categoryBadge}
                <span class="truncate text-sm font-semibold text-white group-hover:text-emerald-300">
                  ${escapeHtml(item.title)}
                </span>
              </div>
              ${descMarkup}
            </div>
            <span
              aria-hidden="true"
              class="shrink-0 rounded-lg bg-slate-900/70 px-2 py-1 text-xs font-semibold text-slate-300 transition group-hover:bg-emerald-500 group-hover:text-slate-950"
            >
              Buka ↗
            </span>
          </a>
          ${
            isOwner
              ? `<button
                  type="button"
                  data-delete-link="${escapeHtml(item.id || String(idx))}"
                  data-delete-index="${idx}"
                  title="Hapus tautan ini"
                  class="shrink-0 cursor-pointer rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-100 disabled:opacity-50"
                >
                  Hapus
                </button>`
              : ''
          }
        </li>`;
      })
      .join('');

    const feedbackClass =
      feedbackTone === 'error'
        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
        : feedbackTone === 'success'
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
          : 'border-slate-700 bg-slate-800/80 text-slate-200';

    const ownerFormMarkup = isOwner
      ? `
      <section class="border-t border-slate-800 bg-slate-950/45 px-5 py-4">
        <div class="mb-2.5 flex items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Tambah Tautan Baru
          </h3>
          <span class="text-[11px] text-slate-400">
            Wajib <code class="text-sky-300">https://</code>
          </span>
        </div>

        ${
          isQuotaFull
            ? `<p class="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                Kuota rak ini sudah mencapai batas maksimal (${LIMITS.maxLinksPerSlot} tautan). Hapus tautan lama untuk menambah yang baru.
              </p>`
            : `<form id="form-add-link" class="space-y-2.5" novalidate>
                <div class="grid gap-2 sm:grid-cols-2">
                  <input
                    id="input-link-title"
                    name="title"
                    type="text"
                    required
                    maxlength="${LIMITS.maxTitleLength}"
                    placeholder="Judul tautan (maks. ${LIMITS.maxTitleLength} karakter)"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                  <input
                    id="input-link-url"
                    name="url"
                    type="url"
                    required
                    maxlength="${LIMITS.maxUrlLength}"
                    placeholder="https://contoh.com/materi"
                    class="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                  />
                </div>
                <div>
                  <input
                    id="input-link-image-url"
                    name="imageUrl"
                    type="url"
                    maxlength="${LIMITS.maxImageUrlLength}"
                    placeholder="Link Gambar / Thumbnail (Opsional — https://..., Zero-Upload)"
                    class="w-full rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/30"
                  />
                </div>
                <div class="flex items-center justify-end">
                  <button
                    id="btn-submit-link"
                    type="submit"
                    class="cursor-pointer rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    + Tambah Tautan
                  </button>
                </div>
              </form>`
        }
      </section>`
      : '';

    const footerNote = activeHouse?.isDemo
      ? 'Rumah Demo (Read-Only) • Login & Buat Rumah untuk mengedit'
      : isOwner
        ? isPrivateMode
          ? 'Mode Pemilik • Disimpan terpisah di sub-koleksi private_rooms'
          : 'Mode Pemilik • Perubahan tersimpan ke Firestore'
        : `Rumah Publik milik ${escapeHtml(activeHouse?.ownerName || 'Pemilik')} (Read-Only)`;

    const privacyBadge = isRoom
      ? isPrivateMode
        ? '<span class="rounded-full border border-amber-400/45 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">🔒 Kamar Privat</span>'
        : '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">🔓 Kamar Publik</span>'
      : '';

    const privacyControlBar =
      isRoom && isOwner && onTogglePrivacy
        ? `
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/45 px-5 py-2.5">
          <div class="text-[11px] text-slate-300">
            ${
              isPrivateMode
                ? 'Terkunci bagi pengunjung • Tautan disimpan di <code class="text-amber-300">private_rooms</code>'
                : 'Terbuka bagi semua pengunjung • Tautan tampil di dokumen rumah publik'
            }
          </div>
          <button
            id="btn-toggle-room-privacy"
            type="button"
            ${isTogglingPrivacy || isLoadingPrivate ? 'disabled' : ''}
            class="shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 disabled:opacity-60 ${
              isPrivateMode
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }"
          >
            ${
              isTogglingPrivacy
                ? 'Memindahkan...'
                : isPrivateMode
                  ? 'Ubah ke 🔓 Publik'
                  : 'Ubah ke 🔒 Privat'
            }
          </button>
        </div>`
        : '';

    dialog.innerHTML = `
      <div class="flex max-h-[88dvh] flex-col">
        <header class="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.accentClass}">
                ${escapeHtml(meta.location)}
              </span>
              <span class="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] text-slate-300">
                ${visibleLinks.length} / ${LIMITS.maxLinksPerSlot} tautan
              </span>
              ${privacyBadge}
              ${
                isOwner
                  ? '<span class="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">Mode Edit</span>'
                  : ''
              }
            </div>
            <h2 id="modal-rak-title" class="text-lg font-bold tracking-tight text-white">
              ${escapeHtml(meta.name)}
            </h2>
            <p class="text-xs text-slate-400">${escapeHtml(meta.description)}</p>
          </div>
          <button
            type="button"
            data-close-modal
            aria-label="Tutup jendela rak"
            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕
          </button>
        </header>

        ${privacyControlBar}

        <div
          data-rak-links-wrap
          class="overflow-y-auto px-5 py-4${performance.now() < guardUntil ? ' pointer-events-none' : ''}"
        >
          ${
            feedbackMsg
              ? `<p class="mb-3 rounded-xl border px-3 py-2 text-xs ${feedbackClass}" role="status">${escapeHtml(feedbackMsg)}</p>`
              : ''
          }
          ${
            isLoadingPrivate
              ? `<div class="flex flex-col items-center justify-center gap-2 py-8 text-center text-xs text-amber-200">
                  <span class="h-5 w-5 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"></span>
                  <span>Memuat brankas tautan privat khusus pemilik...</span>
                </div>`
              : `<ul class="space-y-2.5">
                  ${
                    linksMarkup ||
                    `<li class="rounded-xl border border-dashed border-slate-700 p-4 text-center text-xs text-slate-400">
                      ${
                        isOwner
                          ? isPrivateMode
                            ? 'Kamar privat ini masih kosong. Tautan yang ditambahkan akan tersimpan terpisah khusus untuk Anda.'
                            : 'Rak/kamar ini masih kosong. Tambahkan tautan pertama Anda lewat formulir di bawah.'
                          : 'Belum ada tautan yang disimpan di ruang ini.'
                      }
                    </li>`
                  }
                </ul>`
          }
        </div>

        ${ownerFormMarkup}

        <footer class="flex items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/70 px-5 py-3.5">
          <span class="text-[11px] text-slate-400">${footerNote}</span>
          <button
            type="button"
            data-close-modal
            class="cursor-pointer rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-white active:scale-95"
          >
            Tutup
          </button>
        </footer>
      </div>
    `;

    dialog.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });

    if (isRoom && isOwner && onTogglePrivacy) {
      dialog.querySelector('#btn-toggle-room-privacy')?.addEventListener('click', async () => {
        const nextPrivacy = activePrivacy === 'private' ? 'public' : 'private';
        isTogglingPrivacy = true;
        feedbackMsg = '';
        render();

        try {
          const result = await onTogglePrivacy(slotId, nextPrivacy);
          if (result?.house) activeHouse = result.house;
          activePrivacy = nextPrivacy;
          if (nextPrivacy === 'private') {
            privateLinks = Array.isArray(result?.links) ? result.links : [];
          }
          feedbackMsg =
            nextPrivacy === 'private'
              ? 'Kamar kini bersifat Privat & terkunci untuk pengunjung (tautan dipindahkan ke sub-koleksi private_rooms).'
              : 'Kamar kini bersifat Publik & pintu terbuka bagi pengunjung.';
          feedbackTone = 'success';
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal mengubah status privasi kamar.';
          feedbackTone = 'error';
        } finally {
          isTogglingPrivacy = false;
          render();
        }
      });
    }

    // Fallback rapi bila URL gambar eksternal gagal dimuat (404 / non-gambar / hotlink ditolak)
    dialog.querySelectorAll('img[data-thumb-img]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          const wrap = img.closest('[data-thumb-wrap]');
          if (!wrap) return;
          wrap.innerHTML =
            '<div class="flex h-full w-full items-center justify-center bg-slate-800/90 text-lg text-slate-400" title="Gambar gagal dimuat" aria-hidden="true">🖼️</div>';
        },
        { once: true }
      );
    });

    if (isOwner && onAddLink) {
      const form = dialog.querySelector('#form-add-link');
      const submitBtn = dialog.querySelector('#btn-submit-link');

      form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(form);
        const title = String(formData.get('title') || '');
        const url = String(formData.get('url') || '');
        const imageUrl = String(formData.get('imageUrl') || '');

        const check = validateLinkInput({
          title,
          url,
          imageUrl,
          currentCount: visibleLinks.length,
        });

        if (!check.ok) {
          feedbackMsg = check.error;
          feedbackTone = 'error';
          render();
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Memeriksa keamanan...';
        }

        try {
          const serverCheck = await verifyLinkWithServer(check.value.url);
          if (!serverCheck.ok) {
            feedbackMsg = serverCheck.error || 'Tautan ditolak oleh validasi keamanan.';
            feedbackTone = 'error';
            render();
            return;
          }

          let verifiedImageUrl = check.value.imageUrl;
          if (verifiedImageUrl) {
            const imgServerCheck = await verifyLinkWithServer(verifiedImageUrl);
            if (!imgServerCheck.ok) {
              feedbackMsg = `Link Gambar / Thumbnail: ${imgServerCheck.error || 'Ditolak oleh validasi keamanan.'}`;
              feedbackTone = 'error';
              render();
              return;
            }
            verifiedImageUrl = imgServerCheck.url || verifiedImageUrl;
          }

          if (submitBtn) {
            submitBtn.textContent = 'Menyimpan...';
          }

          const saveResult = await onAddLink(
            slotId,
            {
              title: check.value.title,
              url: serverCheck.url || check.value.url,
              imageUrl: verifiedImageUrl,
            },
            { isPrivate: isRoom && activePrivacy === 'private' }
          );
          if (isRoom && activePrivacy === 'private') {
            privateLinks = Array.isArray(saveResult) ? saveResult : privateLinks;
          } else if (saveResult) {
            activeHouse = saveResult;
          }
          feedbackMsg =
            isRoom && activePrivacy === 'private'
              ? 'Tautan privat lolos validasi & tersimpan aman di sub-koleksi private_rooms.'
              : 'Tautan lolos validasi & berhasil disimpan ke rak.';
          feedbackTone = 'success';
          render();
        } catch (err) {
          feedbackMsg = err?.message || 'Gagal menyimpan tautan ke Firestore.';
          feedbackTone = 'error';
          render();
        }
      });
    }

    if (isOwner && onDeleteLink) {
      dialog.querySelectorAll('[data-delete-link]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const linkId = btn.getAttribute('data-delete-link');
          const idx = Number(btn.getAttribute('data-delete-index'));
          btn.disabled = true;
          btn.textContent = '...';

          try {
            const key = linkId && linkId !== String(idx) ? linkId : idx;
            const deleteResult = await onDeleteLink(slotId, key, {
              isPrivate: isRoom && activePrivacy === 'private',
            });
            if (isRoom && activePrivacy === 'private') {
              privateLinks = Array.isArray(deleteResult) ? deleteResult : privateLinks;
            } else if (deleteResult) {
              activeHouse = deleteResult;
            }
            feedbackMsg = 'Tautan berhasil dihapus.';
            feedbackTone = 'info';
            render();
          } catch (err) {
            feedbackMsg = err?.message || 'Gagal menghapus tautan.';
            feedbackTone = 'error';
            render();
          }
        });
      });
    }
  }

  // Aktifkan jeda proteksi sentuh sebelum modal ditampilkan agar daftar tautan tidak langsung terklik tembus
  guardUntil = performance.now() + OPEN_CLICK_GUARD_MS;
  render();

  if (!dialog.open) {
    dialog.showModal();
  }
  armInteractionGuard(dialog);

  // Lazy-load tautan privat dari sub-koleksi hanya bila kamar privat dibuka oleh pemiliknya
  if (isLoadingPrivate && loadPrivateLinks) {
    loadPrivateLinks(slotId)
      .then((links) => {
        privateLinks = Array.isArray(links) ? links : [];
      })
      .catch((err) => {
        feedbackMsg =
          err?.message ||
          'Gagal memuat sub-koleksi private_rooms (pastikan Firestore Security Rules sudah dipasang).';
        feedbackTone = 'error';
      })
      .finally(() => {
        isLoadingPrivate = false;
        if (dialog.open) {
          render();
        }
      });
  }
}

export function closeModalRak() {
  if (dialogEl?.open) {
    dialogEl.close();
  }
}

export function isModalRakOpen() {
  return Boolean(dialogEl?.open);
}
