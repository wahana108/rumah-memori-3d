/**
 * Cincin Panorama Horizon 360° Prosedural Ultra-Ringan (Fase v1.8a).
 *
 * - Hanya 1 mesh silinder terbuka poligon rendah + 1 `CanvasTexture` statis (0 beban per-frame,
 *   100% ramah Smart Eco Mode & HP lama).
 * - 3 Pilihan Tema Pemandangan Sekitar (`horizonTheme`):
 *     1. `pantai` — Pesisir laut, garis ombak, & siluet pulau tropis di kejauhan (default)
 *     2. `sawah`  — Hamparan sawah hijau bertingkat, pematang, & perbukitan sejuk
 *     3. `kota`   — Siluet perkotaan tenang, pepohonan taman, & jendela hangat
 * - Hanya tampil pada scene daratan standar (`standar`), tersembunyi bersih pada tema khusus,
 *   Spot Persinggahan, Peta Pulau, maupun Interior.
 */

import * as THREE from 'three';

export const DEFAULT_HORIZON_THEME = 'pantai';

export const HORIZON_THEMES = Object.freeze([
  Object.freeze({
    id: 'pantai',
    label: 'Pantai & Pulau',
    emoji: '🏖️',
    description: 'Pesisir laut biru tenang dengan gugusan pulau tropis di kejauhan.',
  }),
  Object.freeze({
    id: 'sawah',
    label: 'Sawah & Perbukitan',
    emoji: '🌾',
    description: 'Hamparan sawah hijau segar, pematang rapi, dan bukit pegunungan.',
  }),
  Object.freeze({
    id: 'kota',
    label: 'Perkotaan Tenang',
    emoji: '🏙️',
    description: 'Siluet gedung perkotaan rapi berpadu pepohonan taman yang asri.',
  }),
]);

export const VALID_HORIZON_THEME_IDS = Object.freeze(HORIZON_THEMES.map((t) => t.id));

const HORIZON_THEME_SET = new Set(VALID_HORIZON_THEME_IDS);

export function isValidHorizonTheme(raw) {
  return HORIZON_THEME_SET.has(String(raw || '').trim().toLowerCase());
}

export function normalizeHorizonTheme(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return HORIZON_THEME_SET.has(clean) ? clean : DEFAULT_HORIZON_THEME;
}

export function getHorizonThemeConfig(raw) {
  const id = normalizeHorizonTheme(raw);
  return HORIZON_THEMES.find((t) => t.id === id) || HORIZON_THEMES[0];
}

function normalizeHorizonPhase(phaseOrIsNight) {
  if (typeof phaseOrIsNight === 'boolean') {
    return phaseOrIsNight ? 'malam' : 'siang';
  }
  const clean = String(phaseOrIsNight || '').trim().toLowerCase();
  if (clean === 'malam' || clean === 'sore' || clean === 'siang') return clean;
  return 'siang';
}

function buildHorizonPanoramaTexture(themeId = DEFAULT_HORIZON_THEME, phaseOrIsNight = 'siang') {
  const theme = normalizeHorizonTheme(themeId);
  const phase = normalizeHorizonPhase(phaseOrIsNight);
  const isNight = phase === 'malam';
  const isDusk = phase === 'sore';
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Horizon line berada di y = 176 agar siluet bukit/kota/sawah tampil jelas di atas pagar & menyatu dengan Sky Dome
  const horizonY = 176;

  if (theme === 'pantai') {
    // Pita laut tenang di bawah garis horizon
    const seaGrad = ctx.createLinearGradient(0, horizonY - 4, 0, h);
    if (isNight) {
      seaGrad.addColorStop(0, 'rgba(14, 116, 144, 0.84)');
      seaGrad.addColorStop(0.55, 'rgba(12, 74, 110, 0.95)');
      seaGrad.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
    } else if (isDusk) {
      seaGrad.addColorStop(0, 'rgba(245, 158, 11, 0.72)');
      seaGrad.addColorStop(0.42, 'rgba(42, 112, 142, 0.92)');
      seaGrad.addColorStop(1, 'rgba(23, 62, 92, 0.98)');
    } else {
      seaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.88)');
      seaGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.95)');
      seaGrad.addColorStop(1, 'rgba(3, 105, 161, 0.98)');
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Garis pantai / kilau ombak lembut
    ctx.fillStyle = isNight
      ? 'rgba(186, 230, 253, 0.25)'
      : isDusk
        ? 'rgba(254, 215, 170, 0.52)'
        : 'rgba(240, 249, 255, 0.65)';
    for (let x = 0; x < w; x += 64) {
      ctx.fillRect(x + 8, horizonY + 14 + (x % 3) * 4, 34, 2.5);
      ctx.fillRect(x + 26, horizonY + 34, 24, 2);
    }

    // Siluet 5 gugusan pulau tropis & bukit melingkar 360° (tegas & jelas)
    const islands = [
      { cx: 110, rw: 125, rh: 54, c: isNight ? '#1e3a5f' : isDusk ? '#4a5548' : '#2d6a4f' },
      { cx: 310, rw: 160, rh: 74, c: isNight ? '#172554' : isDusk ? '#3b4244' : '#1b4332' },
      { cx: 560, rw: 148, rh: 64, c: isNight ? '#1e3a5f' : isDusk ? '#4a5548' : '#2d6a4f' },
      { cx: 790, rw: 170, rh: 82, c: isNight ? '#172554' : isDusk ? '#3f4946' : '#245842' },
      { cx: 965, rw: 105, rh: 48, c: isNight ? '#1e3a5f' : isDusk ? '#52594a' : '#357a5b' },
    ];
    islands.forEach((isl) => {
      ctx.fillStyle = isl.c;
      ctx.beginPath();
      ctx.moveTo(isl.cx - isl.rw, horizonY + 2);
      ctx.quadraticCurveTo(isl.cx - isl.rw * 0.35, horizonY - isl.rh, isl.cx, horizonY - isl.rh * 0.92);
      ctx.quadraticCurveTo(isl.cx + isl.rw * 0.45, horizonY - isl.rh * 0.78, isl.cx + isl.rw, horizonY + 2);
      ctx.closePath();
      ctx.fill();

      // Garis pasir pantai tipis di kaki pulau
      ctx.fillStyle = isNight
        ? 'rgba(203, 213, 225, 0.32)'
        : isDusk
          ? 'rgba(253, 186, 116, 0.72)'
          : 'rgba(253, 230, 138, 0.8)';
      ctx.fillRect(isl.cx - isl.rw * 0.88, horizonY - 2, isl.rw * 1.76, 4.5);
    });
  } else if (theme === 'sawah') {
    // Lapisan puncak pegunungan biru-hijau di latar paling jauh (memberi kedalaman dramatis)
    const peakGrad = ctx.createLinearGradient(0, horizonY - 128, 0, horizonY);
    peakGrad.addColorStop(0, isNight ? '#1e293b' : isDusk ? '#7c5d63' : '#4f8a7b');
    peakGrad.addColorStop(1, isNight ? '#1e3a34' : isDusk ? '#5e564a' : '#3f7356');
    ctx.fillStyle = peakGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 2);
    for (let x = 0; x <= w; x += 32) {
      const m = 56 + Math.sin((x / w) * Math.PI * 6 + 0.5) * 34 + Math.cos((x / w) * Math.PI * 10) * 18;
      ctx.lineTo(x, horizonY - m);
    }
    ctx.lineTo(w, horizonY + 2);
    ctx.closePath();
    ctx.fill();

    // Lapisan perbukitan hijau menengah di depan pegunungan
    const midHillGrad = ctx.createLinearGradient(0, horizonY - 74, 0, horizonY + 4);
    midHillGrad.addColorStop(0, isNight ? '#14532d' : isDusk ? '#556b3a' : '#3f7d40');
    midHillGrad.addColorStop(1, isNight ? '#166534' : isDusk ? '#3f572e' : '#2f6832');
    ctx.fillStyle = midHillGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let x = 0; x <= w; x += 32) {
      const peak = 28 + Math.sin((x / w) * Math.PI * 8 + 1.8) * 18 + Math.cos((x / w) * Math.PI * 14) * 10;
      ctx.lineTo(x, horizonY - peak);
    }
    ctx.lineTo(w, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Hamparan terasering sawah hijau segar berlapis di bawah garis horizon
    const terraceColors = isNight
      ? ['#14532d', '#166534', '#15803d', '#1e3a28']
      : isDusk
        ? ['#7c8628', '#968f2c', '#5c6b22', '#4c6632']
        : ['#65a30d', '#84cc16', '#4d7c0f', '#5ea352'];
    terraceColors.forEach((col, i) => {
      const ty = horizonY + i * 20;
      ctx.fillStyle = col;
      ctx.fillRect(0, ty, w, 22);
      // Pematang sawah hangat
      ctx.fillStyle = isNight
        ? 'rgba(15, 23, 42, 0.35)'
        : isDusk
          ? 'rgba(253, 186, 116, 0.45)'
          : 'rgba(254, 243, 199, 0.48)';
      ctx.fillRect(0, ty, w, 2.5);
    });

    // Garis petak sawah miring perspektif
    ctx.strokeStyle = isNight
      ? 'rgba(15, 23, 42, 0.25)'
      : isDusk
        ? 'rgba(253, 211, 146, 0.32)'
        : 'rgba(254, 249, 195, 0.36)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 84) {
      ctx.beginPath();
      ctx.moveTo(x, horizonY);
      ctx.lineTo(x + 28, h);
      ctx.stroke();
    }

    // Siluet rumpun pepohonan desa & kelapa di tepi sawah
    ctx.fillStyle = isNight ? '#0f291e' : isDusk ? '#2d4b24' : '#166534';
    for (let x = 32; x < w; x += 96) {
      ctx.beginPath();
      ctx.arc(x, horizonY - 4, 18, Math.PI, 0);
      ctx.arc(x + 20, horizonY - 2, 14, Math.PI, 0);
      ctx.fill();
    }
  } else {
    // Tema `kota`: Perbukitan hijau di belakang + siluet perkotaan tenang + taman hijau di kaki gedung
    const hillBackGrad = ctx.createLinearGradient(0, horizonY - 118, 0, horizonY + 4);
    hillBackGrad.addColorStop(0, isNight ? '#1e293b' : isDusk ? '#755961' : '#4b836b');
    hillBackGrad.addColorStop(1, isNight ? '#1e3a34' : isDusk ? '#524b47' : '#3d6f56');
    ctx.fillStyle = hillBackGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let x = 0; x <= w; x += 32) {
      const mh = 52 + Math.sin((x / w) * Math.PI * 6 + 0.9) * 32 + Math.cos((x / w) * Math.PI * 10) * 16;
      ctx.lineTo(x, horizonY - mh);
    }
    ctx.lineTo(w, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Dasar daratan taman/kota di bawah garis horizon
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, isNight ? '#1e293b' : isDusk ? '#556540' : '#4b7c48');
    groundGrad.addColorStop(0.55, isNight ? '#172536' : isDusk ? '#4a5a3a' : '#588c50');
    groundGrad.addColorStop(1, isNight ? '#0f172a' : isDusk ? '#3d4c32' : '#4a7a44');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Lapisan gedung belakang (siluet biru-abu perkotaan lembut)
    let bx = 0;
    let idx = 0;
    while (bx < w) {
      const bw = 28 + ((idx * 19) % 34);
      const bh = 38 + ((idx * 37) % 72);
      ctx.fillStyle = isNight ? '#1e293b' : isDusk ? '#6b5b67' : '#64748b';
      ctx.fillRect(bx, horizonY - bh, bw - 3, bh + 4);
      bx += bw;
      idx += 1;
    }

    // Lapisan gedung depan + jendela hangat
    bx = 12;
    idx = 0;
    while (bx < w) {
      const bw = 26 + ((idx * 23) % 30);
      const bh = 28 + ((idx * 29) % 56);
      ctx.fillStyle = isNight ? '#0f172a' : isDusk ? '#3d3646' : '#334155';
      ctx.fillRect(bx, horizonY - bh + 4, bw - 4, bh + 2);

      // Titik jendela gedung
      ctx.fillStyle = isNight
        ? 'rgba(253, 224, 71, 0.82)'
        : isDusk
          ? 'rgba(253, 211, 128, 0.72)'
          : 'rgba(224, 242, 254, 0.62)';
      for (let wy = horizonY - bh + 10; wy < horizonY - 8; wy += 9) {
        for (let wx = bx + 4; wx < bx + bw - 9; wx += 7) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 3.5, 4.5);
          }
        }
      }
      bx += bw + 10;
      idx += 1;
    }

    // Jalur pepohonan taman kota rindang di kaki gedung
    ctx.fillStyle = isNight ? '#14532d' : isDusk ? '#2f4e2a' : '#166534';
    for (let x = 0; x < w; x += 34) {
      ctx.beginPath();
      ctx.arc(x + 12, horizonY + 4, 14 + (x % 6), Math.PI, 0);
      ctx.fill();
    }
  }

  // Tint senja keemasan-jingga super halus di garis horizon saat fase Sore
  if (isDusk) {
    const duskWash = ctx.createLinearGradient(0, horizonY - 96, 0, horizonY + 42);
    duskWash.addColorStop(0, 'rgba(251, 146, 60, 0.0)');
    duskWash.addColorStop(0.65, 'rgba(251, 146, 60, 0.22)');
    duskWash.addColorStop(1, 'rgba(249, 115, 22, 0.06)');
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = duskWash;
    ctx.fillRect(0, horizonY - 96, w, 140);
    ctx.globalCompositeOperation = 'source-over';
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Membuat cincin panorama horizon 360° (1 mesh silinder poligon rendah).
 * Radius diperbesar (132m, berada di dalam Sky Dome 148m) agar jauh di luar seluruh
 * halaman, jalur luar pagar, & dermaga/tower Spot Laut sehingga tidak memotong objek/label.
 */
export function createHorizonRing() {
  const geometry = new THREE.CylinderGeometry(132, 132, 46, 48, 1, true);
  const initialTex = buildHorizonPanoramaTexture(DEFAULT_HORIZON_THEME, 'siang');
  const material = new THREE.MeshBasicMaterial({
    map: initialTex,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'standard-horizon-ring-360';
  mesh.position.set(0, 12.5, -2);

  let lastKey = `${DEFAULT_HORIZON_THEME}:siang`;

  function setTheme(themeId = DEFAULT_HORIZON_THEME, phaseOrIsNight = 'siang') {
    const cleanTheme = normalizeHorizonTheme(themeId);
    const phase = normalizeHorizonPhase(phaseOrIsNight);
    const key = `${cleanTheme}:${phase}`;
    if (key === lastKey) return;
    lastKey = key;

    const prevMap = material.map;
    material.map = buildHorizonPanoramaTexture(cleanTheme, phase);
    material.needsUpdate = true;
    prevMap?.dispose();
  }

  function dispose() {
    material.map?.dispose();
    material.dispose();
    geometry.dispose();
  }

  return {
    mesh,
    setTheme,
    dispose,
  };
}
