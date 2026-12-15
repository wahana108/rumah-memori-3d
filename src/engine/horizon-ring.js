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

function buildHorizonPanoramaTexture(themeId = DEFAULT_HORIZON_THEME, isNight = false) {
  const theme = normalizeHorizonTheme(themeId);
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  // Horizon line berada di y = 166 agar menyatu lembut dengan tanah & Sky Dome
  const horizonY = 166;

  if (theme === 'pantai') {
    // Pita laut tenang di bawah garis horizon
    const seaGrad = ctx.createLinearGradient(0, horizonY - 4, 0, h);
    if (isNight) {
      seaGrad.addColorStop(0, 'rgba(14, 116, 144, 0.72)');
      seaGrad.addColorStop(0.55, 'rgba(12, 74, 110, 0.92)');
      seaGrad.addColorStop(1, 'rgba(15, 23, 42, 0.96)');
    } else {
      seaGrad.addColorStop(0, 'rgba(56, 189, 248, 0.78)');
      seaGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.92)');
      seaGrad.addColorStop(1, 'rgba(3, 105, 161, 0.96)');
    }
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Garis pantai / kilau ombak lembut
    ctx.fillStyle = isNight ? 'rgba(186, 230, 253, 0.22)' : 'rgba(240, 249, 255, 0.55)';
    for (let x = 0; x < w; x += 64) {
      ctx.fillRect(x + 8, horizonY + 18 + (x % 3) * 4, 34, 2.5);
      ctx.fillRect(x + 26, horizonY + 42, 24, 2);
    }

    // Siluet 5 gugusan pulau tropis & bukit melingkar 360°
    const islands = [
      { cx: 110, rw: 120, rh: 36, c: isNight ? '#1e3a5f' : '#2d6a4f' },
      { cx: 310, rw: 155, rh: 52, c: isNight ? '#172554' : '#1b4332' },
      { cx: 560, rw: 140, rh: 44, c: isNight ? '#1e3a5f' : '#2d6a4f' },
      { cx: 790, rw: 165, rh: 58, c: isNight ? '#172554' : '#245842' },
      { cx: 965, rw: 95, rh: 30, c: isNight ? '#1e3a5f' : '#357a5b' },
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
      ctx.fillStyle = isNight ? 'rgba(203, 213, 225, 0.28)' : 'rgba(253, 230, 138, 0.72)';
      ctx.fillRect(isl.cx - isl.rw * 0.88, horizonY - 2, isl.rw * 1.76, 4);
    });
  } else if (theme === 'sawah') {
    // Lapisan bukit pegunungan sejuk jauh di belakang
    const farHillGrad = ctx.createLinearGradient(0, horizonY - 78, 0, horizonY + 8);
    farHillGrad.addColorStop(0, isNight ? '#1e293b' : '#4d7c6f');
    farHillGrad.addColorStop(1, isNight ? '#1e3a34' : '#3f6212');
    ctx.fillStyle = farHillGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let x = 0; x <= w; x += 64) {
      const peak = 26 + Math.sin((x / w) * Math.PI * 6) * 20 + Math.cos((x / w) * Math.PI * 10) * 12;
      ctx.lineTo(x, horizonY - peak);
    }
    ctx.lineTo(w, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Hamparan terasering sawah hijau berlapis di bawah garis horizon
    const terraceColors = isNight
      ? ['#14532d', '#166534', '#15803d', '#1e3a28']
      : ['#65a30d', '#84cc16', '#4d7c0f', '#6b9e49'];
    terraceColors.forEach((col, i) => {
      const ty = horizonY + i * 22;
      ctx.fillStyle = col;
      ctx.fillRect(0, ty, w, 24);
      // Pematang sawah tipis
      ctx.fillStyle = isNight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(254, 243, 199, 0.35)';
      ctx.fillRect(0, ty, w, 2);
    });

    // Garis petak sawah vertikal lembut & siluet pohon kelapa/sawah
    ctx.strokeStyle = isNight ? 'rgba(15, 23, 42, 0.25)' : 'rgba(254, 249, 195, 0.28)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, horizonY);
      ctx.lineTo(x + 28, h);
      ctx.stroke();
    }

    // Siluet rumpun pepohonan desa di tepi sawah
    ctx.fillStyle = isNight ? '#0f291e' : '#166534';
    for (let x = 40; x < w; x += 128) {
      ctx.beginPath();
      ctx.arc(x, horizonY - 4, 16, Math.PI, 0);
      ctx.arc(x + 18, horizonY - 2, 13, Math.PI, 0);
      ctx.fill();
    }
  } else {
    // Tema `kota`: Siluet perkotaan tenang + taman hijau di bawah + jendela hangat
    const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    groundGrad.addColorStop(0, isNight ? '#1e293b' : '#475569');
    groundGrad.addColorStop(1, isNight ? '#0f172a' : '#334155');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Lapisan gedung belakang (siluet lebih lembut)
    let bx = 0;
    let idx = 0;
    while (bx < w) {
      const bw = 28 + ((idx * 19) % 34);
      const bh = 28 + ((idx * 37) % 68);
      ctx.fillStyle = isNight ? '#1e293b' : '#64748b';
      ctx.fillRect(bx, horizonY - bh, bw - 3, bh + 4);
      bx += bw;
      idx += 1;
    }

    // Lapisan gedung depan + jendela hangat lembut
    bx = 12;
    idx = 0;
    while (bx < w) {
      const bw = 26 + ((idx * 23) % 30);
      const bh = 22 + ((idx * 29) % 52);
      ctx.fillStyle = isNight ? '#0f172a' : '#475569';
      ctx.fillRect(bx, horizonY - bh + 4, bw - 4, bh + 2);

      // Titik jendela gedung
      ctx.fillStyle = isNight ? 'rgba(253, 224, 71, 0.72)' : 'rgba(224, 242, 254, 0.45)';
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

    // Jalur pepohonan taman kota di kaki gedung
    ctx.fillStyle = isNight ? '#14532d' : '#15803d';
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.arc(x + 12, horizonY + 4, 12 + (x % 5), Math.PI, 0);
      ctx.fill();
    }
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
  const geometry = new THREE.CylinderGeometry(132, 132, 32, 44, 1, true);
  const initialTex = buildHorizonPanoramaTexture(DEFAULT_HORIZON_THEME, false);
  const material = new THREE.MeshBasicMaterial({
    map: initialTex,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: true,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'standard-horizon-ring-360';
  mesh.position.set(0, 9.2, -2);

  let lastKey = `${DEFAULT_HORIZON_THEME}:false`;

  function setTheme(themeId = DEFAULT_HORIZON_THEME, isNight = false) {
    const cleanTheme = normalizeHorizonTheme(themeId);
    const key = `${cleanTheme}:${Boolean(isNight)}`;
    if (key === lastKey) return;
    lastKey = key;

    const prevMap = material.map;
    material.map = buildHorizonPanoramaTexture(cleanTheme, Boolean(isNight));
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
