/**
 * Sistem Kejernihan Pandangan Label Berbasis Jarak & Gerak (Fase v2.7.1 — Proximity & Sightline Clarity).
 *
 * Tujuan:
 * - Menghilangkan halangan pandangan lurus ke depan oleh sprite teks yang melayang terlalu dekat (< 3.2m)
 *   atau terlalu jauh (> 18m) terutama di 5 Dimensi Maluku & spot padat.
 * - Saat jarak baca ideal (4m–14m), label tampil tajam dan jelas; saat terlalu dekat (< 3.2m) atau
 *   terlalu jauh (> 18m), opasitas diturunkan halus ke kisaran 0.12–0.22.
 * - Saat pemain sedang berjalan aktif (tombol arah / Tap-to-Go), label non-portal sedikit dilunakkan
 *   agar orientasi ruang tetap dominan, lalu pulih mulus saat pemain berhenti melihat objek.
 * - Hemat CPU: 0 alokasi memori per-frame, hanya memperbarui sprite yang tampak, dan otomatis berhenti
 *   ketika Smart Eco Mode sedang idle (`isIdle === true`).
 */

import * as THREE from 'three';

const _labelWorldPos = new THREE.Vector3();

const DEFAULTS = Object.freeze({
  isPortal: false,
  closeDist: 3.2,
  idealNear: 4.0,
  idealFar: 14.0,
  farDist: 18.0,
  nearMinOpacity: 0.15,
  farMinOpacity: 0.18,
  movingOpacityScale: 0.72,
  baseOpacity: 1.0,
});

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Menandai sebuah `THREE.Sprite` untuk dikelola oleh sistem kejernihan pandangan berbasis jarak & gerak.
 * Memastikan `transparent: true` dan `depthWrite: false` agar tidak memotong latar transparan secara kaku.
 */
export function tagClarityLabel(sprite, options = {}) {
  if (!sprite) return sprite;
  if (sprite.material) {
    sprite.material.transparent = true;
    sprite.material.depthWrite = false;
  }
  sprite.userData = {
    ...sprite.userData,
    labelClarity: {
      ...DEFAULTS,
      ...options,
    },
  };
  return sprite;
}

/**
 * Memperbarui opasitas halus seluruh sprite label dalam daftar berdasarkan jarak kamera & status gerak.
 *
 * @param {THREE.Sprite[]} sprites
 * @param {THREE.Camera} camera
 * @param {number} delta
 * @param {{ isWalking?: boolean, isIdle?: boolean, isTopView?: boolean }} [options]
 */
export function updateLabelClarity(
  sprites,
  camera,
  delta = 0.016,
  { isWalking = false, isIdle = false, isTopView = false } = {}
) {
  if (isIdle || !camera || !Array.isArray(sprites) || sprites.length === 0) return;

  const dt = Math.min(Math.max(delta || 0.016, 0.001), 0.1);
  const lerpAlpha = 1 - Math.exp(-8.5 * dt);
  const camPos = camera.position;

  for (let i = 0; i < sprites.length; i += 1) {
    const sp = sprites[i];
    if (!sp || !sp.material || !sp.visible) continue;

    const cfg = sp.userData?.labelClarity || DEFAULTS;
    sp.getWorldPosition(_labelWorldPos);
    const dist = camPos.distanceTo(_labelWorldPos);

    let targetOpacity = cfg.baseOpacity;

    if (isTopView) {
      // Di Mode Atas, jaga label tetap terbaca lembut tanpa saling menumpuk pekat
      targetOpacity = cfg.isPortal ? 0.88 : 0.72;
    } else {
      // 1. Redup otomatis saat terlalu dekat (< closeDist, tepat di depan wajah)
      let nearFactor = 1.0;
      if (dist < cfg.idealNear) {
        const t = smoothstep(cfg.closeDist * 0.55, cfg.idealNear, dist);
        const closeFloor = dist < cfg.closeDist ? cfg.nearMinOpacity : cfg.nearMinOpacity + 0.08;
        nearFactor = THREE.MathUtils.lerp(closeFloor, 1.0, t);
      }

      // 2. Redup otomatis saat terlalu jauh (> farDist)
      let farFactor = 1.0;
      if (dist > cfg.idealFar) {
        const t = smoothstep(cfg.idealFar, cfg.farDist, dist);
        farFactor = THREE.MathUtils.lerp(1.0, cfg.farMinOpacity, t);
      }

      targetOpacity = cfg.baseOpacity * Math.min(nearFactor, farFactor);

      // 3. Pelunakan ringan label non-portal saat pemain aktif berjalan/navigasi
      if (isWalking && !cfg.isPortal) {
        targetOpacity *= cfg.movingOpacityScale;
      }
    }

    targetOpacity = THREE.MathUtils.clamp(targetOpacity, 0.1, 1.0);
    const current = Number.isFinite(sp.material.opacity) ? sp.material.opacity : 1.0;
    if (Math.abs(targetOpacity - current) > 0.004) {
      sp.material.opacity = current + (targetOpacity - current) * lerpAlpha;
    } else {
      sp.material.opacity = targetOpacity;
    }
  }
}
