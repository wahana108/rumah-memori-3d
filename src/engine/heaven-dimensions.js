/**
 * 3 Dimensi Surga Baru Berbasis Lazy-Load (`import()` dinamis — Fase v2.9.3).
 *
 * Modul ini dipisahkan menjadi *lazy chunk* tersendiri saat `npm run build` dan hanya membangun
 * **1 dimensi aktif pada satu waktu** lewat `createSingleHeavenDimension(dimensionId, deps)`.
 * Saat pemain berpindah ke Dimensi Surga lain (lewat Portal Antar-Surga maupun Panel Admin),
 * dimensi sebelumnya dibersihkan tuntas lewat `dispose()` terlebih dahulu agar 0 *memory leak*.
 *
 * 3 Dimensi Surga Baru:
 * 1. `heaven-light` — ✨ Dimensi Cahaya (*Surga Cahaya*):
 *    6 pita aurora bergelombang berlapis (*additive blending*, putih-emas-sian-pastel),
 *    28 berkas pilar cahaya (*light shafts*) naik & turun, serta 3 Portal Antar-Surga.
 * 2. `heaven-sage`  — 🪷 Dimensi Pertapa (*Surga Pertapa*):
 *    Palet putih cerah & mutiara, dihuni 20 **monolit geometri sakral Yantra / Prisma kristal
 *    bersudut tajam** yang melayang tipis & berotasi pelan di atas dudukan bunga teratai
 *    dengan **lingkaran halo kuning-emas bercahaya** di atas setiap puncak prisma
 *    (4 di pelataran darat, 6 di atas teratai air jernih, & 10 di atas pulau melayang ala *Avatar*),
 *    serta 3 Portal Antar-Surga.
 * 3. `heaven-wind`  — 🌬️ Dimensi Angin Bening (*Surga Angin Murni*):
 *    Hamparan langit-awan putih-biru muda lapang tanpa batas, 18 pita hembusan angin halus transparan,
 *    pijakan lapang terang tanpa aksesoris berat, serta 3 Portal Antar-Surga bergaya cincin cahaya minimalis.
 *
 * Standar Wajib Anti-Bug:
 * - 0 aset 3D/gambar/audio eksternal (100% Three.js + Canvas prosedural).
 * - 0 `THREE.Line` kaku, hitbox `THREE.DoubleSide` ramah sentuh HP & PC.
 * - Patuh penuh *Smart Eco Mode* (`isIdle`: seluruh animasi berhenti bersih).
 * - `dispose()` membersihkan 100% geometri, material, tekstur, & node scene tanpa *memory leak*.
 */

import * as THREE from 'three';
import { createHeavenWorldFill } from './ambient/scene-fill.js';

export const INTER_HEAVEN_DESTINATIONS = Object.freeze({
  plaza: Object.freeze({
    targetView: 'plaza',
    title: '🕊 Surga Utama',
    accentHex: '#f59e0b',
    swirlColors: ['#ffffff', '#fef08a', '#38bdf8'],
  }),
  'heaven-light': Object.freeze({
    targetView: 'heaven-light',
    title: '✨ Surga Cahaya',
    accentHex: '#38bdf8',
    swirlColors: ['#ffffff', '#fef08a', '#7dd3fc'],
  }),
  'heaven-sage': Object.freeze({
    targetView: 'heaven-sage',
    title: '🪷 Surga Pertapa',
    accentHex: '#d97706',
    swirlColors: ['#ffffff', '#fef3c7', '#e2e8f0'],
  }),
  'heaven-wind': Object.freeze({
    targetView: 'heaven-wind',
    title: '🌬 Surga Angin Bening',
    accentHex: '#0284c7',
    swirlColors: ['#ffffff', '#bae6fd', '#38bdf8'],
  }),
});

function createSkyGradientTexture(stops) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createAuroraRibbonTexture(palette = ['#ffffff', '#fef08a', '#67e8f9', '#e9d5ff']) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  for (let i = 0; i < 42; i += 1) {
    const t = i / 41;
    const x = 24 + t * 464;
    const col = palette[i % palette.length];
    const barW = 14 + (i % 4) * 7;
    const topY = 18 + Math.sin(t * Math.PI * 3.5) * 14;
    const botY = 236 - Math.cos(t * Math.PI * 2.5) * 10;

    const vGrad = ctx.createLinearGradient(x, topY, x, botY);
    vGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    vGrad.addColorStop(0.28, col);
    vGrad.addColorStop(0.62, palette[(i + 1) % palette.length]);
    vGrad.addColorStop(1.0, 'rgba(255,255,255,0)');

    ctx.globalAlpha = 0.22 + Math.sin(t * Math.PI) * 0.24;
    ctx.fillStyle = vGrad;
    ctx.fillRect(x - barW / 2, topY, barW, botY - topY);
  }

  ctx.globalCompositeOperation = 'destination-in';
  ctx.globalAlpha = 1;
  const hMask = ctx.createLinearGradient(0, 0, 512, 0);
  hMask.addColorStop(0.0, 'rgba(255,255,255,0)');
  hMask.addColorStop(0.14, 'rgba(255,255,255,1)');
  hMask.addColorStop(0.86, 'rgba(255,255,255,1)');
  hMask.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = hMask;
  ctx.fillRect(0, 0, 512, 256);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLightShaftTexture(coreRgba = 'rgba(255, 253, 232, 0.78)', midRgba = 'rgba(186, 230, 253, 0.32)') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 256);

  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
  vGrad.addColorStop(0.22, midRgba);
  vGrad.addColorStop(0.55, coreRgba);
  vGrad.addColorStop(0.85, midRgba);
  vGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWindStreamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  const bands = [
    { y: 38, h: 24, a: 0.52, col: 'rgba(255,255,255,0.92)' },
    { y: 64, h: 32, a: 0.68, col: 'rgba(224,242,254,0.95)' },
    { y: 92, h: 18, a: 0.42, col: 'rgba(255,255,255,0.85)' },
  ];
  bands.forEach((b) => {
    const grad = ctx.createLinearGradient(0, b.y, 512, b.y);
    grad.addColorStop(0.0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.2, b.col);
    grad.addColorStop(0.55, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.85, b.col);
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.globalAlpha = b.a;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(256, b.y, 248, b.h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCurvedRibbonGeometry(arcRadius, arcSpanRad, height, segX = 36, waveAmp = 2.6, waveFreq = 2.0) {
  const geo = new THREE.PlaneGeometry(1, height, segX, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const u = pos.getX(i) + 0.5;
    const v = pos.getY(i);
    const angle = (u - 0.5) * arcSpanRad;
    const radialRipple = Math.sin(u * Math.PI * waveFreq) * waveAmp;
    const r = arcRadius + radialRipple;
    const yWave = Math.cos(u * Math.PI * (waveFreq * 0.75)) * (waveAmp * 0.55);
    pos.setXYZ(i, Math.sin(angle) * r, v + yWave, -Math.cos(angle) * r);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Membangun 1 Dimensi Surga lazy (`'heaven-light' | 'heaven-sage' | 'heaven-wind'`) secara on-demand
 * beserta 3 Portal Antar-Surga, Gerbang Cahaya Keluar, Prasasti Petunjuk, & `dispose()` penuh.
 */
export function createSingleHeavenDimension(
  dimensionId,
  {
    decorRoot,
    raycastRoot,
    registerInteractive,
    createFloatingSignSprite,
    createPortalSwirlTexture,
    createSoftParticleTexture,
  }
) {
  const trackedDisposables = new Set();
  const track = (resource) => {
    if (resource && typeof resource.dispose === 'function') {
      trackedDisposables.add(resource);
    }
    return resource;
  };
  const trackTreeResources = (rootObj) => {
    rootObj.traverse((child) => {
      if (child.geometry) track(child.geometry);
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          track(m);
          if (m.map) track(m.map);
        });
      }
    });
  };

  const decorGroup = new THREE.Group();
  decorGroup.name = `lazy-${dimensionId}-decor`;
  decorRoot.add(decorGroup);
  const heavenFill = createHeavenWorldFill(dimensionId);
  decorGroup.add(heavenFill.group);

  const raycastGroup = new THREE.Group();
  raycastGroup.name = `lazy-${dimensionId}-raycast`;
  raycastRoot.add(raycastGroup);

  // Helper Portal Antar-Surga (mendukung mode standar & mode ekstra minimalis untuk `heaven-wind`)
  const animatedInterPortals = [];
  function buildInterHeavenPortal({
    id,
    targetView,
    pos,
    rotY = 0,
    minimalist = false,
  }) {
    const dest = INTER_HEAVEN_DESTINATIONS[targetView];
    if (!dest) return null;
    const accentNum = new THREE.Color(dest.accentHex).getHex();
    const portalTex = track(createPortalSwirlTexture(...dest.swirlColors));
    const group = new THREE.Group();
    group.position.set(pos[0], pos[1], pos[2]);
    group.rotation.y = rotY;

    const ringMat = track(
      new THREE.MeshStandardMaterial({
        color: minimalist ? 0xf8fcff : 0xffffff,
        emissive: accentNum,
        emissiveIntensity: minimalist ? 0.52 : 0.45,
        roughness: 0.2,
        metalness: 0.28,
      })
    );
    const accentRingMat = track(
      new THREE.MeshStandardMaterial({
        color: accentNum,
        emissive: accentNum,
        emissiveIntensity: 0.72,
        roughness: 0.18,
        metalness: 0.42,
      })
    );

    if (minimalist) {
      // Desain ekstra ringan & lapang khusus `heaven-wind`: cincin cahaya tipis melayang tanpa plinth berat
      const outerHalo = new THREE.Mesh(track(new THREE.TorusGeometry(1.56, 0.055, 8, 32)), ringMat);
      outerHalo.position.y = 2.15;
      group.add(outerHalo);

      const innerHalo = new THREE.Mesh(track(new THREE.TorusGeometry(1.38, 0.028, 6, 28)), accentRingMat);
      innerHalo.position.y = 2.15;
      group.add(innerHalo);

      const veil = new THREE.Mesh(
        track(new THREE.CircleGeometry(1.34, 24)),
        track(
          new THREE.MeshBasicMaterial({
            map: portalTex,
            transparent: true,
            opacity: 0.56,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      veil.position.set(0, 2.15, 0.02);
      group.add(veil);

      const floorGlow = new THREE.Mesh(
        track(new THREE.RingGeometry(1.05, 1.45, 28)),
        track(
          new THREE.MeshBasicMaterial({
            color: accentNum,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.y = 0.036;
      group.add(floorGlow);

      animatedInterPortals.push({ spinRing: innerHalo, baseY: 2.15, phase: pos[0] * 0.3 + pos[2] * 0.2 });
    } else {
      // Desain gerbang cincin putih-cahaya elegan untuk `heaven-light` & `heaven-sage`
      const plinth = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.48, 1.68, 0.28, 18)),
        track(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfef9c3,
            emissiveIntensity: 0.22,
            roughness: 0.26,
          })
        )
      );
      plinth.position.y = 0.14;
      group.add(plinth);

      const archRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.64, 0.12, 10, 28)), ringMat);
      archRing.position.y = 2.12;
      group.add(archRing);

      const innerRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.45, 0.045, 8, 28)), accentRingMat);
      innerRing.position.y = 2.12;
      group.add(innerRing);

      const curtain = new THREE.Mesh(
        track(new THREE.CircleGeometry(1.42, 24)),
        track(
          new THREE.MeshBasicMaterial({
            map: portalTex,
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide,
          })
        )
      );
      curtain.position.set(0, 2.12, 0.03);
      group.add(curtain);

      animatedInterPortals.push({ spinRing: innerRing, baseY: 2.12, phase: pos[0] * 0.25 + pos[2] * 0.2 });
    }

    const labelBg = minimalist ? 'rgba(240, 249, 255, 0.94)' : 'rgba(255, 251, 235, 0.95)';
    const labelColor = minimalist ? '#0c4a6e' : '#334155';
    const labelSprite = createFloatingSignSprite(
      dest.title,
      dest.accentHex,
      labelBg,
      labelColor,
      4.7,
      1.04
    );
    labelSprite.position.set(0, 4.45, 0.1);
    group.add(labelSprite);

    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.9, 4.6, 2.4)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    hitbox.position.set(0, 2.3, 0.2);
    group.add(hitbox);

    return registerInteractive(group, {
      id,
      type: 'void-heaven-view',
      targetView: dest.targetView,
      label: `${dest.title} — Klik untuk Melompat ke Dimensi Surga Ini`,
      highlightColor: accentNum,
    });
  }

  // Helper Gerbang Cahaya Keluar konsisten di seluruh 3 Dimensi Surga baru (DoubleSide touch-friendly hitbox)
  function buildDimensionExitGate({
    id,
    zPos = -14.2,
    pillarMat,
    accentMat,
    portalTex,
    beamColor = 0xfef08a,
    accentHex = '#f59e0b',
    labelBg = 'rgba(255, 251, 235, 0.95)',
    labelColor = '#78350f',
    titleText = '✨ Gerbang Cahaya Keluar → Dunia Memori',
    minimalist = false,
  }) {
    const group = new THREE.Group();
    group.position.set(0, 0, zPos);

    if (minimalist) {
      const outerArc = new THREE.Mesh(track(new THREE.TorusGeometry(2.6, 0.11, 10, 36, Math.PI)), pillarMat);
      outerArc.position.set(0, 2.85, 0);
      group.add(outerArc);
      [-2.6, 2.6].forEach((gx) => {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.14, 2.9, 10)), pillarMat);
        post.position.set(gx, 1.45, 0);
        group.add(post);
      });
    } else {
      [-2.6, 2.6].forEach((gx) => {
        const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.48, 0.62, 6.0, 12)), pillarMat);
        col.position.set(gx, 3.0, 0);
        group.add(col);
        const finial = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.52, 0)), accentMat);
        finial.position.set(gx, 6.55, 0);
        group.add(finial);
      });
      const arch = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.64, 0.92)), accentMat);
      arch.position.set(0, 6.05, 0);
      group.add(arch);
    }

    const curtain = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.2, 5.1)),
      track(
        new THREE.MeshBasicMaterial({
          map: portalTex,
          transparent: true,
          opacity: minimalist ? 0.72 : 0.9,
          side: THREE.DoubleSide,
        })
      )
    );
    curtain.position.set(0, 2.7, 0);
    group.add(curtain);

    const beam = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.0, 2.35, 20, 14, 1, true)),
      track(
        new THREE.MeshBasicMaterial({
          color: beamColor,
          transparent: true,
          opacity: 0.15,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    beam.position.set(0, 10, 0);
    group.add(beam);

    const label = createFloatingSignSprite(titleText, accentHex, labelBg, labelColor, 6.0, 1.24);
    label.position.set(0, minimalist ? 6.6 : 7.65, 0.2);
    group.add(label);

    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.8, 6.5, 2.8)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    hitbox.position.set(0, 3.25, 0.35);
    group.add(hitbox);

    return registerInteractive(group, {
      id,
      type: 'void-heaven-exit',
      label: '✨ Gerbang Cahaya Keluar — Lanjutkan Pelarian ke Dunia Memori',
      highlightColor: new THREE.Color(accentHex).getHex(),
    });
  }

  // Helper Prasasti Petunjuk Suaka (konsisten dengan Surga Utama, hitbox DoubleSide)
  function buildDimensionGuideStele({
    id,
    pos = [4.2, 0, 4.8],
    pedestalMat,
    crystalMat,
    accentHex = '#f59e0b',
    labelBg = 'rgba(255, 251, 235, 0.94)',
    labelColor = '#78350f',
  }) {
    const group = new THREE.Group();
    group.position.set(pos[0], pos[1], pos[2]);

    const pedestal = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.88, 1.28, 10)), pedestalMat);
    pedestal.position.y = 0.64;
    group.add(pedestal);

    const crystal = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.44, 0)), crystalMat);
    crystal.position.y = 1.92;
    group.add(crystal);

    const label = createFloatingSignSprite(
      '📜 Petunjuk Suaka Berikutnya',
      accentHex,
      labelBg,
      labelColor,
      4.4,
      1.02
    );
    label.position.set(0, 3.05, 0);
    group.add(label);

    const hitbox = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.3, 3.6, 2.3)),
      track(
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      )
    );
    hitbox.position.y = 1.8;
    group.add(hitbox);

    const interactive = registerInteractive(group, {
      id,
      type: 'void-heaven-guide',
      guideTopic: 'plaza-clue',
      label: '📜 Prasasti Petunjuk Suaka (Petunjuk Eksklusif Surga)',
      highlightColor: new THREE.Color(accentHex).getHex(),
    });
    return { group: interactive, crystal };
  }

  let updateImpl = () => {};

  /* =========================================================================
   * DIMENSI 1: `heaven-light` — ✨ DIMENSI CAHAYA (*Surga Cahaya*)
   * ========================================================================= */
  if (dimensionId === 'heaven-light') {
    const lightSkyTex = track(
      createSkyGradientTexture([
        [0.0, '#f0f9ff'],
        [0.24, '#e0f2fe'],
        [0.52, '#fefce8'],
        [0.78, '#ffffff'],
        [1.0, '#fef3c7'],
      ])
    );
    const lightSkyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(128, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: lightSkyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(lightSkyDome);

    const lightPearlMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfef9c3,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.12,
      })
    );
    const lightGoldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.72,
        roughness: 0.2,
        metalness: 0.45,
      })
    );
    const lightCyanMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.18,
      })
    );

    const lightFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(18.8, 20.2, 0.46, 36)),
      lightPearlMat
    );
    lightFloor.position.y = -0.23;
    lightFloor.userData.walkable = true;
    raycastGroup.add(lightFloor);

    const lightOuterPlain = new THREE.Mesh(
      track(new THREE.CircleGeometry(118, 36)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xf8fcff,
          transparent: true,
          opacity: 0.92,
        })
      )
    );
    lightOuterPlain.rotation.x = -Math.PI / 2;
    lightOuterPlain.position.y = -0.58;
    decorGroup.add(lightOuterPlain);

    [
      { inner: 6.2, outer: 6.55, col: 0xfef08a, op: 0.42 },
      { inner: 12.6, outer: 12.95, col: 0xbae6fd, op: 0.42 },
      { inner: 17.8, outer: 18.4, col: 0xfef08a, op: 0.55 },
    ].forEach((r) => {
      const ring = new THREE.Mesh(
        track(new THREE.RingGeometry(r.inner, r.outer, 48)),
        track(
          new THREE.MeshBasicMaterial({
            color: r.col,
            transparent: true,
            opacity: r.op,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.032;
      decorGroup.add(ring);
    });

    const auroraTexA = track(createAuroraRibbonTexture(['#ffffff', '#fef08a', '#7dd3fc', '#f5d0fe']));
    const auroraTexB = track(createAuroraRibbonTexture(['#fffbeb', '#a5f3fc', '#fde68a', '#e0e7ff']));
    const auroraRibbons = [];
    const auroraSpecs = [
      { radius: 46, span: Math.PI * 1.18, h: 19, y: 17.5, rotY: 0.15, tex: auroraTexA, op: 0.44, speed: 0.032, bob: 1.3 },
      { radius: 56, span: Math.PI * 1.24, h: 24, y: 21.0, rotY: 2.25, tex: auroraTexB, op: 0.4, speed: -0.025, bob: 1.6 },
      { radius: 66, span: Math.PI * 1.32, h: 28, y: 24.5, rotY: 4.15, tex: auroraTexA, op: 0.36, speed: 0.02, bob: 1.8 },
      { radius: 74, span: Math.PI * 1.15, h: 26, y: 15.0, rotY: 1.15, tex: auroraTexB, op: 0.34, speed: -0.018, bob: 1.2 },
      { radius: 82, span: Math.PI * 1.38, h: 32, y: 28.0, rotY: 3.35, tex: auroraTexA, op: 0.32, speed: 0.015, bob: 2.0 },
      { radius: 52, span: Math.PI * 0.95, h: 16, y: 11.5, rotY: 5.2, tex: auroraTexB, op: 0.38, speed: 0.028, bob: 1.0 },
    ];
    auroraSpecs.forEach((spec, idx) => {
      const geo = track(createCurvedRibbonGeometry(spec.radius, spec.span, spec.h, 36, 3.2, 2.2 + (idx % 2) * 0.6));
      const mat = track(
        new THREE.MeshBasicMaterial({
          map: spec.tex,
          transparent: true,
          opacity: spec.op,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
          fog: false,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = spec.y;
      mesh.rotation.y = spec.rotY;
      decorGroup.add(mesh);
      auroraRibbons.push({
        mesh,
        mat,
        baseY: spec.y,
        baseRotY: spec.rotY,
        baseOp: spec.op,
        speed: spec.speed,
        bob: spec.bob,
        phase: idx * 1.15,
      });
    });

    const shaftUpTex = track(createLightShaftTexture('rgba(255, 251, 220, 0.85)', 'rgba(186, 230, 253, 0.38)'));
    const shaftDownTex = track(createLightShaftTexture('rgba(255, 255, 255, 0.78)', 'rgba(254, 240, 138, 0.32)'));
    const shaftUpGeo = track(new THREE.CylinderGeometry(1.4, 0.62, 28, 10, 1, true));
    const shaftDownGeo = track(new THREE.CylinderGeometry(0.85, 2.35, 34, 10, 1, true));
    const fissurePadGeo = track(new THREE.CircleGeometry(1.55, 16));
    const lightShafts = [];

    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2 + 0.14;
      const rad = 20.5 + (i % 3) * 11.5;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad;
      const tint = i % 3 === 0 ? 0xfef9c3 : i % 3 === 1 ? 0xe0f2fe : 0xf5d0fe;
      const baseOp = 0.22 + (i % 3) * 0.05;
      const mat = track(
        new THREE.MeshBasicMaterial({
          map: shaftUpTex,
          color: tint,
          transparent: true,
          opacity: baseOp,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const shaft = new THREE.Mesh(shaftUpGeo, mat);
      shaft.position.set(x, 13.4, z);
      shaft.scale.set(0.8 + (i % 3) * 0.35, 0.85 + (i % 2) * 0.3, 0.8 + (i % 3) * 0.35);
      decorGroup.add(shaft);
      lightShafts.push({ mat, baseOp, phase: i * 0.7, speed: 1.15 + (i % 3) * 0.25 });

      const fissure = new THREE.Mesh(
        fissurePadGeo,
        track(
          new THREE.MeshBasicMaterial({
            color: tint,
            transparent: true,
            opacity: 0.45,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
      );
      fissure.rotation.x = -Math.PI / 2;
      fissure.position.set(x, -0.52, z);
      decorGroup.add(fissure);
    }

    for (let i = 0; i < 14; i += 1) {
      const angle = (i / 14) * Math.PI * 2 + 0.38;
      const rad = 26.0 + (i % 4) * 12.0;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad;
      const tint = i % 2 === 0 ? 0xffffff : 0xfef08a;
      const baseOp = 0.18 + (i % 3) * 0.04;
      const mat = track(
        new THREE.MeshBasicMaterial({
          map: shaftDownTex,
          color: tint,
          transparent: true,
          opacity: baseOp,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const shaft = new THREE.Mesh(shaftDownGeo, mat);
      shaft.position.set(x, 17.5, z);
      shaft.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      shaft.rotation.x = i % 3 === 0 ? 0.08 : -0.06;
      decorGroup.add(shaft);
      lightShafts.push({ mat, baseOp, phase: i * 0.9 + 2.1, speed: 0.95 + (i % 3) * 0.2 });
    }

    const LIGHT_MOTE_COUNT = 130;
    const lightMotePos = new Float32Array(LIGHT_MOTE_COUNT * 3);
    const lightMoteSpeeds = new Float32Array(LIGHT_MOTE_COUNT);
    for (let i = 0; i < LIGHT_MOTE_COUNT; i += 1) {
      lightMotePos[i * 3] = (Math.random() - 0.5) * 44;
      lightMotePos[i * 3 + 1] = 0.3 + Math.random() * 14;
      lightMotePos[i * 3 + 2] = (Math.random() - 0.5) * 44;
      lightMoteSpeeds[i] = 0.35 + Math.random() * 0.65;
    }
    const lightMoteGeo = track(new THREE.BufferGeometry());
    lightMoteGeo.setAttribute('position', new THREE.BufferAttribute(lightMotePos, 3));
    const lightMoteTex = track(createSoftParticleTexture('rgba(255,255,255,1)', 'rgba(186,230,253,0.75)'));
    const lightMotePoints = new THREE.Points(
      lightMoteGeo,
      track(
        new THREE.PointsMaterial({
          map: lightMoteTex,
          size: 0.48,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    decorGroup.add(lightMotePoints);

    const lightPortalTex = track(createPortalSwirlTexture('#ffffff', '#fef08a', '#38bdf8'));
    raycastGroup.add(
      buildDimensionExitGate({
        id: 'heaven-light-exit-gate',
        zPos: -14.2,
        pillarMat: lightPearlMat,
        accentMat: lightGoldMat,
        portalTex: lightPortalTex,
        beamColor: 0xfef08a,
        accentHex: '#f59e0b',
      })
    );

    const lightStele = buildDimensionGuideStele({
      id: 'heaven-light-guide-stele',
      pos: [4.2, 0, 4.8],
      pedestalMat: lightPearlMat,
      crystalMat: lightCyanMat,
      accentHex: '#0284c7',
      labelBg: 'rgba(240, 249, 255, 0.95)',
      labelColor: '#0c4a6e',
    });
    raycastGroup.add(lightStele.group);

    // 3 Portal Antar-Surga di Surga Cahaya (simetris di sisi kiri, kanan, & kiri-depan)
    [
      { id: 'light-to-plaza', targetView: 'plaza', pos: [-12.6, 0, -3.5], rotY: Math.PI * 0.42 },
      { id: 'light-to-heaven-sage', targetView: 'heaven-sage', pos: [12.6, 0, -3.5], rotY: -Math.PI * 0.42 },
      { id: 'light-to-heaven-wind', targetView: 'heaven-wind', pos: [-11.2, 0, 7.6], rotY: Math.PI * 0.28 },
    ].forEach((spec) => {
      const p = buildInterHeavenPortal(spec);
      if (p) raycastGroup.add(p);
    });

    updateImpl = (elapsed, dt) => {
      for (const a of auroraRibbons) {
        a.mesh.rotation.y = a.baseRotY + elapsed * a.speed;
        a.mesh.position.y = a.baseY + Math.sin(elapsed * 0.45 + a.phase) * a.bob;
        a.mat.opacity = a.baseOp * (0.82 + Math.sin(elapsed * 0.72 + a.phase) * 0.18);
      }
      for (const s of lightShafts) {
        s.mat.opacity = s.baseOp * (0.76 + Math.sin(elapsed * s.speed + s.phase) * 0.24);
      }
      const posAttr = lightMoteGeo.getAttribute('position');
      for (let i = 0; i < LIGHT_MOTE_COUNT; i += 1) {
        let y = posAttr.getY(i) + lightMoteSpeeds[i] * dt;
        if (y > 14.5) y = 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      lightStele.crystal.rotation.y = elapsed * 1.05;
      lightStele.crystal.position.y = 1.92 + Math.sin(elapsed * 2.0) * 0.09;
    };
  }

  /* =========================================================================
   * DIMENSI 2: `heaven-sage` — 🪷 DIMENSI PERTAPA (*Surga Pertapa*)
   * Geometri Sakral Yantra / Prisma Kristal Bersudut Tajam + Lingkaran Halo Kuning-Emas
   * ========================================================================= */
  if (dimensionId === 'heaven-sage') {
    const sageSkyTex = track(
      createSkyGradientTexture([
        [0.0, '#f8fafc'],
        [0.32, '#f1f5f9'],
        [0.62, '#ffffff'],
        [0.86, '#fefce8'],
        [1.0, '#f8fafc'],
      ])
    );
    const sageSkyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(128, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: sageSkyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(sageSkyDome);

    const sagePearlMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf8fafc,
        emissiveIntensity: 0.32,
        roughness: 0.2,
        metalness: 0.14,
      })
    );
    const sageIvoryMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xfef9c3,
        emissiveIntensity: 0.2,
        roughness: 0.28,
        metalness: 0.1,
      })
    );
    const sageLotusMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfefce8,
        emissiveIntensity: 0.36,
        roughness: 0.22,
      })
    );
    // Warna kuning-emas hangat bercahaya untuk lingkaran halo & aksen yantra
    const sageGoldHaloMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.42,
      })
    );
    const sageRockMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0xf1f5f9,
        emissiveIntensity: 0.14,
        roughness: 0.78,
      })
    );
    const sageMossTopMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0xe2e8f0,
        emissiveIntensity: 0.22,
        roughness: 0.62,
      })
    );
    const sageRootMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.8,
      })
    );
    const sageMistMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );

    const sageTerrace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(17.2, 18.6, 0.46, 36)),
      sagePearlMat
    );
    sageTerrace.position.y = -0.23;
    sageTerrace.userData.walkable = true;
    raycastGroup.add(sageTerrace);

    const sageCenterRing = new THREE.Mesh(
      track(new THREE.RingGeometry(4.8, 5.2, 36)),
      track(
        new THREE.MeshBasicMaterial({
          color: 0xfde68a,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    sageCenterRing.rotation.x = -Math.PI / 2;
    sageCenterRing.position.y = 0.03;
    decorGroup.add(sageCenterRing);

    const sageWater = new THREE.Mesh(
      track(new THREE.CircleGeometry(120, 40)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0xf8fcff,
          emissive: 0xe0f2fe,
          emissiveIntensity: 0.26,
          roughness: 0.06,
          metalness: 0.46,
          transparent: true,
          opacity: 0.92,
        })
      )
    );
    sageWater.rotation.x = -Math.PI / 2;
    sageWater.position.y = -0.34;
    decorGroup.add(sageWater);

    // Geometri berbagi 100% sakral Yantra / Prisma Kristal + Dudukan Teratai Putih (0 figur manusia)
    const sageSharedGeos = {
      lotusBase: track(new THREE.CylinderGeometry(1.15, 1.38, 0.34, 14)),
      lotusHeartDisc: track(new THREE.CylinderGeometry(0.56, 0.64, 0.08, 12)),
      lotusPetalOuter: track(new THREE.ConeGeometry(0.42, 0.92, 5)),
      lotusPetalInner: track(new THREE.ConeGeometry(0.32, 0.72, 5)),
      prismCore: track(new THREE.OctahedronGeometry(0.54, 0)),
      yantraTriPrism: track(new THREE.ConeGeometry(0.74, 1.06, 3)),
      yantraHexRing: track(new THREE.TorusGeometry(0.76, 0.034, 6, 6)),
      satCrystal: track(new THREE.OctahedronGeometry(0.11, 0)),
      crownDiamond: track(new THREE.OctahedronGeometry(0.18, 0)),
      goldenHalo: track(new THREE.TorusGeometry(0.62, 0.044, 10, 28)),
      islandTop: track(new THREE.CylinderGeometry(3.4, 3.1, 0.85, 10)),
      islandSpire: track(new THREE.ConeGeometry(3.05, 6.2, 8)),
      islandRockChunk: track(new THREE.DodecahedronGeometry(0.85, 0)),
      rootStrand: track(new THREE.CylinderGeometry(0.055, 0.015, 2.8, 5)),
      mistPuff: track(new THREE.SphereGeometry(2.1, 9, 7)),
    };

    const animatedYantraPrisms = [];

    function createSacredYantraMonolith(scale = 1, phase = 0, spinDir = 1) {
      const root = new THREE.Group();

      // Dudukan bunga teratai putih bertingkat
      const plinth = new THREE.Mesh(sageSharedGeos.lotusBase, sageIvoryMat);
      plinth.position.y = 0.17;
      root.add(plinth);

      const heartDisc = new THREE.Mesh(sageSharedGeos.lotusHeartDisc, sageGoldHaloMat);
      heartDisc.position.y = 0.36;
      root.add(heartDisc);

      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(sageSharedGeos.lotusPetalOuter, sageLotusMat);
        p.position.set(Math.cos(a) * 1.02, 0.36, Math.sin(a) * 1.02);
        p.rotation.y = -a + Math.PI / 2;
        p.rotation.x = 0.88;
        root.add(p);
      }
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const p = new THREE.Mesh(sageSharedGeos.lotusPetalInner, sagePearlMat);
        p.position.set(Math.cos(a) * 0.72, 0.44, Math.sin(a) * 0.72);
        p.rotation.y = -a + Math.PI / 2;
        p.rotation.x = 0.48;
        root.add(p);
      }

      // Monolit Geometri Sakral Yantra / Prisma Kristal melayang tipis di atas bunga teratai
      const prismPivot = new THREE.Group();
      const prismBaseY = 1.62;
      prismPivot.position.y = prismBaseY;

      // 1) Inti prisma berlian menjulang bersudut tajam
      const corePrism = new THREE.Mesh(sageSharedGeos.prismCore, sagePearlMat);
      corePrism.scale.set(0.84, 1.85, 0.84);
      prismPivot.add(corePrism);

      // 2) Irisan segitiga Yantra konsentris (piramida atas & bawah saling bersilang — Merkaba Yantra)
      const triUp = new THREE.Mesh(sageSharedGeos.yantraTriPrism, sageLotusMat);
      triUp.position.y = 0.16;
      prismPivot.add(triUp);

      const triDown = new THREE.Mesh(sageSharedGeos.yantraTriPrism, sageIvoryMat);
      triDown.rotation.x = Math.PI;
      triDown.rotation.y = Math.PI / 3;
      triDown.position.y = -0.16;
      prismPivot.add(triDown);

      // 3) Cincin heksagonal Yantra tipis di ekuator + 4 kristal satelit mikro
      const hexRing = new THREE.Mesh(sageSharedGeos.yantraHexRing, sageGoldHaloMat);
      hexRing.rotation.x = Math.PI / 2;
      prismPivot.add(hexRing);

      [
        [0.92, 0],
        [-0.92, 0],
        [0, 0.92],
        [0, -0.92],
      ].forEach(([sx, sz]) => {
        const sat = new THREE.Mesh(sageSharedGeos.satCrystal, sagePearlMat);
        sat.position.set(sx, 0, sz);
        prismPivot.add(sat);
      });

      // 4) Berlian puncak kecil
      const crown = new THREE.Mesh(sageSharedGeos.crownDiamond, sagePearlMat);
      crown.scale.set(0.85, 1.35, 0.85);
      crown.position.y = 1.2;
      prismPivot.add(crown);

      root.add(prismPivot);

      // 5) Lingkaran Halo Kuning-Emas Bercahaya melingkar rapi di atas puncak Yantra/Prisma
      const goldenHalo = new THREE.Mesh(sageSharedGeos.goldenHalo, sageGoldHaloMat);
      goldenHalo.rotation.x = Math.PI / 2;
      const haloBaseY = 3.2;
      goldenHalo.position.set(0, haloBaseY, 0);
      root.add(goldenHalo);

      root.scale.setScalar(scale);
      animatedYantraPrisms.push({
        prismPivot,
        goldenHalo,
        prismBaseY,
        haloBaseY,
        phase,
        spinDir,
      });
      return root;
    }

    // 1) 4 Monolit Yantra/Prisma di pelataran darat (tetap memiliki 4 AABB collider aman di void-chase-scenes.js)
    [
      { pos: [-11.8, 0, -6.8], rotY: 0.65, scale: 1.32 },
      { pos: [11.8, 0, -6.8], rotY: -0.65, scale: 1.32 },
      { pos: [-11.8, 0, 5.8], rotY: 2.35, scale: 1.32 },
      { pos: [11.8, 0, 5.8], rotY: -2.35, scale: 1.32 },
    ].forEach((sp, idx) => {
      const monolith = createSacredYantraMonolith(sp.scale, idx * 0.95, idx % 2 === 0 ? 1 : -1);
      monolith.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      monolith.rotation.y = sp.rotY;
      decorGroup.add(monolith);
    });

    // 2) 6 Monolit Yantra/Prisma di atas dudukan bunga teratai lebar di permukaan air jernih
    const waterSageFloaters = [];
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2 + 0.42;
      const rad = 24.5 + (i % 2) * 7.5;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad;
      const holder = new THREE.Group();
      holder.position.set(x, -0.32, z);
      holder.rotation.y = Math.atan2(-x, -z);

      const waterPad = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.3, 2.5, 0.12, 16)),
        sageIvoryMat
      );
      waterPad.position.y = 0.04;
      holder.add(waterPad);

      const monolith = createSacredYantraMonolith(1.52, i * 1.1 + 0.4, i % 2 === 0 ? 1 : -1);
      monolith.position.y = 0.08;
      holder.add(monolith);
      decorGroup.add(holder);
      waterSageFloaters.push({ group: holder, baseY: -0.32, phase: i * 1.1 });
    }

    // Tambahan 12 bunga teratai putih kecil mengapung tenang di air jernih
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + 0.16;
      const rad = 20.5 + (i % 3) * 8.2;
      const lotus = new THREE.Group();
      lotus.position.set(Math.cos(angle) * rad, -0.31, Math.sin(angle) * rad);
      for (let p = 0; p < 6; p += 1) {
        const pa = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(sageSharedGeos.lotusPetalInner, sageLotusMat);
        pet.position.set(Math.cos(pa) * 0.45, 0.18, Math.sin(pa) * 0.45);
        pet.rotation.y = -pa + Math.PI / 2;
        pet.rotation.x = 0.85;
        pet.scale.setScalar(0.85);
        lotus.add(pet);
      }
      const heart = new THREE.Mesh(sageSharedGeos.satCrystal, sageGoldHaloMat);
      heart.position.y = 0.2;
      lotus.add(heart);
      decorGroup.add(lotus);
      waterSageFloaters.push({ group: lotus, baseY: -0.31, phase: i * 0.72 + 0.5 });
    }

    // 3) 10 Pulau Tanah Melayang ala Avatar melingkari horizon 360° + Monolit Yantra/Prisma di puncaknya
    const floatingSageIslands = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2 + 0.25;
      const rad = 40 + (i % 3) * 14;
      const baseY = 8.5 + (i % 4) * 5.2 + (i % 2 === 0 ? 2.5 : 0);
      const islandScale = 0.92 + (i % 3) * 0.26;

      const islandGroup = new THREE.Group();
      const ix = Math.cos(angle) * rad;
      const iz = Math.sin(angle) * rad;
      islandGroup.position.set(ix, baseY, iz);
      islandGroup.rotation.y = Math.atan2(-ix, -iz);

      const topDisc = new THREE.Mesh(sageSharedGeos.islandTop, sageMossTopMat);
      topDisc.scale.set(islandScale, islandScale * 0.9, islandScale);
      islandGroup.add(topDisc);

      const spire = new THREE.Mesh(sageSharedGeos.islandSpire, sageRockMat);
      spire.rotation.x = Math.PI;
      spire.position.y = -3.2 * islandScale;
      spire.scale.set(islandScale, islandScale, islandScale);
      islandGroup.add(spire);

      for (let r = 0; r < 3; r += 1) {
        const ra = (r / 3) * Math.PI * 2 + i * 0.7;
        const root = new THREE.Mesh(sageSharedGeos.rootStrand, sageRootMat);
        root.position.set(
          Math.cos(ra) * 1.45 * islandScale,
          -(2.2 + r * 0.85) * islandScale,
          Math.sin(ra) * 1.45 * islandScale
        );
        root.scale.setScalar(islandScale);
        islandGroup.add(root);

        const satRock = new THREE.Mesh(sageSharedGeos.islandRockChunk, sageRockMat);
        satRock.position.set(
          Math.cos(ra + 0.6) * (2.6 + r * 0.6) * islandScale,
          -(1.6 + r * 1.4) * islandScale,
          Math.sin(ra + 0.6) * (2.6 + r * 0.6) * islandScale
        );
        satRock.scale.setScalar((0.42 + (r % 2) * 0.22) * islandScale);
        islandGroup.add(satRock);
      }

      const mistA = new THREE.Mesh(sageSharedGeos.mistPuff, sageMistMat);
      mistA.position.set(0, -4.6 * islandScale, 0);
      mistA.scale.set(1.9 * islandScale, 0.45 * islandScale, 1.7 * islandScale);
      islandGroup.add(mistA);

      const skyMonolith = createSacredYantraMonolith(1.38 * islandScale, i * 0.82 + 1.4, i % 2 === 0 ? 1 : -1);
      skyMonolith.position.y = 0.36 * islandScale;
      islandGroup.add(skyMonolith);

      decorGroup.add(islandGroup);
      floatingSageIslands.push({
        group: islandGroup,
        baseY,
        amp: 0.48 + (i % 3) * 0.22,
        speed: 0.42 + (i % 4) * 0.1,
        phase: i * 0.85,
      });
    }

    const sagePortalTex = track(createPortalSwirlTexture('#ffffff', '#fef9c3', '#e2e8f0'));
    raycastGroup.add(
      buildDimensionExitGate({
        id: 'heaven-sage-exit-gate',
        zPos: -14.2,
        pillarMat: sagePearlMat,
        accentMat: sageGoldHaloMat,
        portalTex: sagePortalTex,
        beamColor: 0xffffff,
        accentHex: '#d97706',
        labelBg: 'rgba(255, 255, 255, 0.96)',
        labelColor: '#334155',
      })
    );

    const sageStele = buildDimensionGuideStele({
      id: 'heaven-sage-guide-stele',
      pos: [4.2, 0, 4.8],
      pedestalMat: sagePearlMat,
      crystalMat: sageGoldHaloMat,
      accentHex: '#d97706',
      labelBg: 'rgba(255, 255, 255, 0.96)',
      labelColor: '#334155',
    });
    raycastGroup.add(sageStele.group);

    // 3 Portal Antar-Surga di Surga Pertapa (di celah lapang Barat, Timur, & Selatan-Barat bebas collider)
    [
      { id: 'sage-to-plaza', targetView: 'plaza', pos: [-12.8, 0, -0.5], rotY: Math.PI / 2 },
      { id: 'sage-to-heaven-light', targetView: 'heaven-light', pos: [12.8, 0, -0.5], rotY: -Math.PI / 2 },
      { id: 'sage-to-heaven-wind', targetView: 'heaven-wind', pos: [-7.8, 0, 11.4], rotY: Math.PI * 0.18 },
    ].forEach((spec) => {
      const p = buildInterHeavenPortal(spec);
      if (p) raycastGroup.add(p);
    });

    updateImpl = (elapsed) => {
      for (const yp of animatedYantraPrisms) {
        const hover = Math.sin(elapsed * 0.95 + yp.phase) * 0.09;
        yp.prismPivot.position.y = yp.prismBaseY + hover;
        yp.prismPivot.rotation.y = elapsed * 0.28 * yp.spinDir + yp.phase;
        yp.goldenHalo.position.y = yp.haloBaseY + hover * 0.7;
        yp.goldenHalo.rotation.z = elapsed * 0.2 * yp.spinDir;
      }
      for (const f of waterSageFloaters) {
        f.group.position.y = f.baseY + Math.sin(elapsed * 0.9 + f.phase) * 0.045;
      }
      for (const isl of floatingSageIslands) {
        isl.group.position.y = isl.baseY + Math.sin(elapsed * isl.speed + isl.phase) * isl.amp;
      }
      sageStele.crystal.rotation.y = elapsed * 0.95;
      sageStele.crystal.position.y = 1.92 + Math.sin(elapsed * 1.9) * 0.08;
    };
  }

  /* =========================================================================
   * DIMENSI 3: `heaven-wind` — 🌬️ DIMENSI ANGIN BENING (*Surga Angin Murni*)
   * ========================================================================= */
  if (dimensionId === 'heaven-wind') {
    const windSkyTex = track(
      createSkyGradientTexture([
        [0.0, '#7dd3fc'],
        [0.28, '#bae6fd'],
        [0.54, '#e0f2fe'],
        [0.76, '#f8fcff'],
        [1.0, '#ffffff'],
      ])
    );
    const windSkyDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(132, 20, 14)),
      track(
        new THREE.MeshBasicMaterial({
          map: windSkyTex,
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
        })
      )
    );
    decorGroup.add(windSkyDome);

    const windDeckMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fcff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.3,
        roughness: 0.24,
        metalness: 0.08,
      })
    );
    const windAccentMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.52,
        roughness: 0.2,
      })
    );

    const windFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(20.4, 21.4, 0.42, 40)),
      windDeckMat
    );
    windFloor.position.y = -0.21;
    windFloor.userData.walkable = true;
    raycastGroup.add(windFloor);

    [
      { inner: 9.6, outer: 9.88, op: 0.34 },
      { inner: 19.6, outer: 20.1, op: 0.5 },
    ].forEach((ringSpec) => {
      const ring = new THREE.Mesh(
        track(new THREE.RingGeometry(ringSpec.inner, ringSpec.outer, 48)),
        track(
          new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: ringSpec.op,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.028;
      decorGroup.add(ring);
    });

    const windCloudGeo = track(new THREE.SphereGeometry(5.5, 10, 8));
    const windCloudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe0f2fe,
        emissiveIntensity: 0.38,
        roughness: 0.88,
        transparent: true,
        opacity: 0.9,
      })
    );
    const windCloudBanks = [];
    for (let i = 0; i < 30; i += 1) {
      const angle = (i / 30) * Math.PI * 2;
      const tier = i % 3;
      const rad = 28 + tier * 24 + (i % 2) * 8;
      const baseY = -4.2 - tier * 1.4 + (i % 4) * 0.9;
      const puff = new THREE.Mesh(windCloudGeo, windCloudMat);
      puff.scale.set(2.4 + tier * 0.85, 0.48 + (i % 2) * 0.14, 1.7 + tier * 0.55);
      puff.position.set(Math.cos(angle) * rad, baseY, Math.sin(angle) * rad);
      puff.rotation.y = -angle;
      decorGroup.add(puff);
      windCloudBanks.push({
        mesh: puff,
        angle,
        rad,
        baseY,
        speed: 0.008 + tier * 0.003,
      });
    }

    const windStreamTex = track(createWindStreamTexture());
    const windRibbons = [];
    for (let i = 0; i < 18; i += 1) {
      const rad = 24 + (i % 4) * 14.5;
      const span = 0.55 + (i % 3) * 0.24;
      const h = 1.4 + (i % 3) * 0.85;
      const baseY = 2.4 + (i % 6) * 3.8;
      const baseOp = 0.26 + (i % 3) * 0.08;
      const geo = track(createCurvedRibbonGeometry(rad, span, h, 24, 1.35, 1.8));
      const mat = track(
        new THREE.MeshBasicMaterial({
          map: windStreamTex,
          color: i % 2 === 0 ? 0xffffff : 0xe0f2fe,
          transparent: true,
          opacity: baseOp,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = baseY;
      mesh.rotation.y = (i / 18) * Math.PI * 2;
      decorGroup.add(mesh);
      windRibbons.push({
        mesh,
        baseY,
        baseRotY: mesh.rotation.y,
        speed: 0.055 + (i % 4) * 0.018,
        bobAmp: 0.55 + (i % 3) * 0.25,
        phase: i * 0.8,
      });
    }

    const WIND_MOTE_COUNT = 95;
    const windMotePos = new Float32Array(WIND_MOTE_COUNT * 3);
    const windMoteSpeeds = new Float32Array(WIND_MOTE_COUNT);
    for (let i = 0; i < WIND_MOTE_COUNT; i += 1) {
      windMotePos[i * 3] = (Math.random() - 0.5) * 60;
      windMotePos[i * 3 + 1] = 0.8 + Math.random() * 14;
      windMotePos[i * 3 + 2] = (Math.random() - 0.5) * 60;
      windMoteSpeeds[i] = 1.2 + Math.random() * 1.9;
    }
    const windMoteGeo = track(new THREE.BufferGeometry());
    windMoteGeo.setAttribute('position', new THREE.BufferAttribute(windMotePos, 3));
    const windMoteTex = track(createSoftParticleTexture('rgba(255,255,255,0.95)', 'rgba(186,230,253,0.55)'));
    const windMotePoints = new THREE.Points(
      windMoteGeo,
      track(
        new THREE.PointsMaterial({
          map: windMoteTex,
          size: 0.36,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        })
      )
    );
    decorGroup.add(windMotePoints);

    const windPortalTex = track(createPortalSwirlTexture('#ffffff', '#bae6fd', '#38bdf8'));
    raycastGroup.add(
      buildDimensionExitGate({
        id: 'heaven-wind-exit-gate',
        zPos: -15.4,
        pillarMat: windDeckMat,
        accentMat: windAccentMat,
        portalTex: windPortalTex,
        beamColor: 0xe0f2fe,
        accentHex: '#0284c7',
        labelBg: 'rgba(240, 249, 255, 0.96)',
        labelColor: '#0c4a6e',
        minimalist: true,
      })
    );

    const windStele = buildDimensionGuideStele({
      id: 'heaven-wind-guide-stele',
      pos: [4.5, 0, 5.2],
      pedestalMat: windDeckMat,
      crystalMat: windAccentMat,
      accentHex: '#0284c7',
      labelBg: 'rgba(240, 249, 255, 0.96)',
      labelColor: '#0c4a6e',
    });
    raycastGroup.add(windStele.group);

    // 3 Portal Antar-Surga ekstra minimalis (cincin cahaya tipis melayang tanpa aksesoris berat)
    [
      { id: 'wind-to-plaza', targetView: 'plaza', pos: [-13.8, 0, -4.0], rotY: Math.PI * 0.42, minimalist: true },
      { id: 'wind-to-heaven-light', targetView: 'heaven-light', pos: [13.8, 0, -4.0], rotY: -Math.PI * 0.42, minimalist: true },
      { id: 'wind-to-heaven-sage', targetView: 'heaven-sage', pos: [-12.2, 0, 8.2], rotY: Math.PI * 0.28, minimalist: true },
    ].forEach((spec) => {
      const p = buildInterHeavenPortal(spec);
      if (p) raycastGroup.add(p);
    });

    updateImpl = (elapsed, dt) => {
      for (const c of windCloudBanks) {
        const a = c.angle + elapsed * c.speed;
        c.mesh.position.x = Math.cos(a) * c.rad;
        c.mesh.position.z = Math.sin(a) * c.rad;
      }
      for (const wr of windRibbons) {
        wr.mesh.rotation.y = wr.baseRotY + elapsed * wr.speed;
        wr.mesh.position.y = wr.baseY + Math.sin(elapsed * 0.75 + wr.phase) * wr.bobAmp;
      }
      const posAttr = windMoteGeo.getAttribute('position');
      for (let i = 0; i < WIND_MOTE_COUNT; i += 1) {
        let x = posAttr.getX(i) + windMoteSpeeds[i] * dt;
        if (x > 30) x = -30;
        posAttr.setX(i, x);
      }
      posAttr.needsUpdate = true;
      windStele.crystal.rotation.y = elapsed * 1.05;
      windStele.crystal.position.y = 1.92 + Math.sin(elapsed * 2.0) * 0.08;
    };
  }

  trackTreeResources(decorGroup);
  trackTreeResources(raycastGroup);

  function update(elapsed, delta, { isIdle = false } = {}) {
    heavenFill.update(elapsed, delta, { isIdle });
    if (isIdle) return;
    const dt = Math.min(delta, 0.12);
    updateImpl(elapsed, dt);
    for (const ip of animatedInterPortals) {
      ip.spinRing.rotation.z = elapsed * 0.65 + ip.phase;
    }
  }

  function dispose() {
    heavenFill.dispose();
    decorRoot.remove(decorGroup);
    raycastRoot.remove(raycastGroup);
    for (const res of trackedDisposables) {
      try {
        res.dispose();
      } catch {
        // Abaikan jika sudah di-dispose
      }
    }
    trackedDisposables.clear();
  }

  return {
    id: dimensionId,
    update,
    dispose,
  };
}
