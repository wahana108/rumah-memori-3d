/**
 * Helper Prosedural 3 Gerbang/Portal Navigasi Pulau Konsisten (Fase v2.6.3):
 * 1. `↩ Peta 3D Pulau [Nama Pulau]` — kembali langsung ke Peta 3D Pulau induknya.
 * 2. `◀ [Nama Spot Sebelumnya]`    — pindah melingkar (360° circular) ke spot sebelumnya di pulau sama.
 * 3. `▶ [Nama Spot Berikutnya]`    — pindah melingkar (360° circular) ke spot berikutnya di pulau sama.
 *
 * Prinsip Desain:
 * - 100% prosedural (Three.js + CanvasTexture + `drawFittedSignText`, 0 `THREE.Line`, 0 aset eksternal).
 * - Mengambil urutan spot langsung dari `src/config/islands.js` dan melewati landmark terkunci (Papua).
 * - Dipasang rapi di tepi halaman dunia luar tanpa menghalangi bangunan utama.
 * - Hitbox luas ramah klik PC maupun layar sentuh HP (portrait & landscape).
 * - Patuh penuh Smart Eco Mode (`isIdle`).
 */

import * as THREE from 'three';
import { getActiveIslandConfig } from '../config/islands.js';
import { drawAssociationBadge, getIslandSymbol, getSpotSymbol } from '../config/island-symbols.js';
import { drawFittedSignText } from './sign-text.js';

const PORTAL_LAYOUTS = Object.freeze({
  'building-standar': Object.freeze({
    scale: 0.92,
    prev: Object.freeze({ pos: [-9.6, 0, 7.4], rotY: 0.48 }),
    map: Object.freeze({ pos: [5.4, 0, 8.6], rotY: -0.22 }),
    next: Object.freeze({ pos: [9.6, 0, 7.4], rotY: -0.48 }),
  }),
  'building-theme': Object.freeze({
    scale: 0.86,
    prev: Object.freeze({ pos: [-6.8, 0, 6.2], rotY: 0.52 }),
    map: Object.freeze({ pos: [3.6, 0, 7.5], rotY: -0.28 }),
    next: Object.freeze({ pos: [6.8, 0, 6.2], rotY: -0.52 }),
  }),
  'building-gua': Object.freeze({
    scale: 0.74,
    prev: Object.freeze({ pos: [-3.1, 0, 8.2], rotY: 0.58 }),
    map: Object.freeze({ pos: [2.8, 0, 10.1], rotY: -0.42 }),
    next: Object.freeze({ pos: [3.2, 0, 7.4], rotY: -0.68 }),
  }),
  facility: Object.freeze({
    scale: 0.95,
    prev: Object.freeze({ pos: [-11.4, 0, 11.0], rotY: 0.54 }),
    map: Object.freeze({ pos: [6.2, 0, 11.6], rotY: -0.26 }),
    next: Object.freeze({ pos: [11.4, 0, 11.0], rotY: -0.54 }),
  }),
  spot: Object.freeze({
    scale: 0.72,
    prev: Object.freeze({ pos: [-4.0, 0, 1.9], rotY: 0.88 }),
    map: Object.freeze({ pos: [3.8, 0, 3.8], rotY: -1.12 }),
    next: Object.freeze({ pos: [4.0, 0, 1.5], rotY: -0.88 }),
  }),
  cosmos: Object.freeze({
    scale: 0.94,
    prev: Object.freeze({ pos: [-11.2, 0, 8.6], rotY: 0.52 }),
    map: Object.freeze({ pos: [5.8, 0, 9.6], rotY: -0.24 }),
    next: Object.freeze({ pos: [11.2, 0, 8.6], rotY: -0.52 }),
  }),
  dimension: Object.freeze({
    scale: 0.76,
    prev: Object.freeze({ pos: [-5.7, 0, 2.5], rotY: 0.8 }),
    map: Object.freeze({ pos: [-4.6, 0, 5.2], rotY: 0.46 }),
    next: Object.freeze({ pos: [5.7, 0, 2.5], rotY: -0.8 }),
  }),
});

/**
 * Mengembalikan daftar landmark terbuka pada sebuah pulau beserta tetangga melingkar 360° (`prev` & `next`)
 * berdasarkan lokasi pemain saat ini. Melewati landmark yang berstatus terkunci (seperti di Papua).
 */
export function resolveIslandCircularNavigation({
  islandId = 'bali',
  activeStage = 'building',
  facilityId = '',
  spotId = '',
  cosmosId = '',
  dimensionId = '',
  themeId = 'standar',
  houseModel = '',
  territoryId = 'rumah',
} = {}) {
  const islandCfg = getActiveIslandConfig(islandId);
  const unlocked = (islandCfg?.landmarks || []).filter(
    (lm) => lm && !lm.locked && lm.action?.type !== 'papua-locked'
  );

  if (unlocked.length === 0) {
    return {
      islandCfg,
      unlocked: [],
      currentIndex: -1,
      prevSpot: null,
      nextSpot: null,
      hasCircularSpots: false,
    };
  }

  const cleanModel = String(houseModel || '').trim().toLowerCase();
  const cleanTheme = String(themeId || 'standar').trim().toLowerCase();

  let currentIndex = -1;
  if (activeStage === 'facility' && facilityId) {
    currentIndex = unlocked.findIndex((lm) => lm.action?.facilityId === facilityId);
  } else if (activeStage === 'spot' && spotId) {
    currentIndex = unlocked.findIndex((lm) => lm.action?.spotId === spotId);
  } else if (activeStage === 'cosmos' && cosmosId) {
    currentIndex = unlocked.findIndex((lm) => lm.action?.cosmosId === cosmosId);
  } else if (activeStage === 'dimension' && dimensionId) {
    currentIndex = unlocked.findIndex((lm) => lm.action?.dimensionId === dimensionId);
  } else if (activeStage === 'building') {
    currentIndex = unlocked.findIndex((lm) => {
      const act = lm.action;
      if (!act) return false;
      if (act.type === 'house-showcase') {
        return act.houseModel === cleanModel;
      }
      if (act.type === 'theme-picker') {
        return act.themeId === cleanTheme;
      }
      if (act.type === 'territory') {
        return act.territoryId === territoryId;
      }
      return false;
    });
    if (currentIndex < 0 && islandCfg.id === 'bali' && cleanTheme === 'standar') {
      currentIndex = unlocked.findIndex((lm) => lm.id === 'rumah-utama');
    }
  }

  const hasCircularSpots = unlocked.length >= 2;
  if (!hasCircularSpots) {
    return {
      islandCfg,
      unlocked,
      currentIndex,
      prevSpot: null,
      nextSpot: null,
      hasCircularSpots: false,
    };
  }

  const len = unlocked.length;
  const safeIdx = currentIndex >= 0 ? currentIndex : 0;
  const prevSpot = unlocked[(safeIdx - 1 + len) % len];
  const nextSpot = unlocked[(safeIdx + 1) % len];

  return {
    islandCfg,
    unlocked,
    currentIndex: safeIdx,
    prevSpot,
    nextSpot,
    hasCircularSpots: true,
  };
}

function createPortalBoardTexture({
  title,
  subtitle,
  bgHex = '#0f172a',
  borderHex = '#38bdf8',
  symbol = null,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = symbol?.accentHex || borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  if (symbol) {
    drawAssociationBadge(ctx, {
      cx: 82,
      cy: canvas.height / 2,
      radius: 52,
      symbol,
      accentHex: symbol.accentHex || borderHex,
    });
    const textX = 152;
    const maxW = canvas.width - textX - 24;
    drawFittedSignText(ctx, title, {
      x: textX,
      y: 72,
      maxWidth: maxW,
      maxHeight: 82,
      baseFontSize: 36,
      minFontSize: 18,
      maxLines: 2,
      fontWeight: '800',
      align: 'left',
      color: '#f8fafc',
    });
    if (subtitle) {
      drawFittedSignText(ctx, subtitle, {
        x: textX,
        y: 146,
        maxWidth: maxW,
        maxHeight: 38,
        baseFontSize: 22,
        minFontSize: 14,
        maxLines: 1,
        fontWeight: '600',
        align: 'left',
        color: '#cbd5e1',
      });
    }
  } else {
    drawFittedSignText(ctx, title, {
      x: canvas.width / 2,
      y: 74,
      maxWidth: canvas.width - 56,
      maxHeight: 86,
      baseFontSize: 40,
      minFontSize: 20,
      maxLines: 2,
      fontWeight: '800',
      color: '#f8fafc',
    });

    if (subtitle) {
      drawFittedSignText(ctx, subtitle, {
        x: canvas.width / 2,
        y: 148,
        maxWidth: canvas.width - 56,
        maxHeight: 40,
        baseFontSize: 24,
        minFontSize: 15,
        maxLines: 1,
        fontWeight: '600',
        color: '#cbd5e1',
      });
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPortalPillTexture(text, accentHex = '#38bdf8', symbol = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 124;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 12;
  const y = 14;
  const w = canvas.width - 24;
  const h = canvas.height - 28;
  const r = 30;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = symbol?.accentHex || accentHex;
  ctx.stroke();

  if (symbol) {
    drawAssociationBadge(ctx, {
      cx: 66,
      cy: canvas.height / 2,
      radius: 36,
      symbol,
      accentHex: symbol.accentHex || accentHex,
    });
    drawFittedSignText(ctx, text, {
      x: 118,
      y: canvas.height / 2 + 1,
      maxWidth: w - 134,
      maxHeight: h - 18,
      baseFontSize: 30,
      minFontSize: 16,
      maxLines: 2,
      fontWeight: '700',
      align: 'left',
      color: '#f8fafc',
    });
  } else {
    drawFittedSignText(ctx, text, {
      x: canvas.width / 2,
      y: canvas.height / 2 + 1,
      maxWidth: w - 48,
      maxHeight: h - 20,
      baseFontSize: 32,
      minFontSize: 17,
      maxLines: 2,
      fontWeight: '700',
      color: '#f8fafc',
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSingleIslandPortal({ id, navAction, accentHex, accentNum, registerInteractive }) {
  const group = new THREE.Group();
  group.visible = false;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentNum,
    emissive: accentNum,
    emissiveIntensity: 0.85,
    roughness: 0.22,
  });

  // Alas batu melingkar
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.26, 12), stoneMat);
  plinth.position.y = 0.13;
  group.add(plinth);

  // Sepasang tiang ramping gerbang
  [-0.78, 0.78].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 8), stoneMat);
    col.position.set(px, 1.24, 0);
    group.add(col);
  });

  // Lengkung portal bercahaya
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.08, 8, 22, Math.PI), glowMat);
  arch.position.set(0, 2.28, 0);
  group.add(arch);

  // Papan teks prosedural (auto-fit) di bagian tengah atas gerbang
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 0.1), stoneMat);
  signBack.position.set(0, 2.08, 0.04);
  group.add(signBack);

  const initialBoardTex = createPortalBoardTexture({
    title: 'Navigasi Pulau',
    subtitle: 'Klik untuk pindah',
    borderHex: accentHex,
  });
  const signFaceMat = new THREE.MeshBasicMaterial({ map: initialBoardTex });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.62), signFaceMat);
  signFace.position.set(0, 2.08, 0.11);
  group.add(signFace);

  // Kristal / penunjuk arah berputar di bawah papan
  const beaconMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat);
  beaconMesh.position.set(0, 1.18, 0);
  group.add(beaconMesh);

  // Cincin lantai tipis
  const floorRingMat = new THREE.MeshBasicMaterial({
    color: accentNum,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.14, 20), floorRingMat);
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.04;
  group.add(floorRing);

  // Sprite label melayang mudah dibaca dari jarak jauh
  const initialPillTex = createPortalPillTexture('Portal Pulau', accentHex);
  const pillMat = new THREE.SpriteMaterial({
    map: initialPillTex,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const pillSprite = new THREE.Sprite(pillMat);
  pillSprite.scale.set(3.3, 0.72, 1);
  pillSprite.position.set(0, 3.42, 0);
  group.add(pillSprite);

  // Hitbox luas ramah PC & jari HP
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 3.7, 1.8),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitbox.position.set(0, 1.85, 0.1);
  group.add(hitbox);

  const interactive = registerInteractive(group, {
    id,
    type: 'island-nav-portal',
    navAction,
    label: 'Portal Navigasi Pulau',
    highlightColor: accentNum,
    isInterior: false,
  });

  let lastSig = '';

  function updateSign({
    title,
    subtitle,
    pillText,
    hoverLabel,
    targetIslandId = '',
    targetLandmarkId = '',
    symbol = null,
  }) {
    interactive.userData.label = hoverLabel || pillText;
    interactive.userData.targetIslandId = targetIslandId;
    interactive.userData.targetLandmarkId = targetLandmarkId;

    const sig = `${title}|${subtitle}|${pillText}|${symbol?.id || ''}`;
    if (sig === lastSig) return;
    lastSig = sig;

    const prevBoard = signFaceMat.map;
    signFaceMat.map = createPortalBoardTexture({
      title,
      subtitle,
      bgHex: '#0f172a',
      borderHex: accentHex,
      symbol,
    });
    signFaceMat.needsUpdate = true;
    prevBoard?.dispose();

    const prevPill = pillMat.map;
    pillMat.map = createPortalPillTexture(pillText, accentHex, symbol);
    pillMat.needsUpdate = true;
    prevPill?.dispose();
  }

  function dispose() {
    signFaceMat.map?.dispose();
    pillMat.map?.dispose();
    group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  return {
    group: interactive,
    beaconMesh,
    pillSprite,
    updateSign,
    dispose,
  };
}

/**
 * Factory manager 3 gerbang navigasi pulau (`↩ Peta 3D Pulau`, `◀ Spot Sebelumnya`, `▶ Spot Berikutnya`)
 * yang dapat dipasang ke setiap scene dunia luar (`scene.js`, `facility-scenes.js`, `spots.js`,
 * `cosmos-scenes.js`, `dimension-scenes.js`).
 */
export function createIslandNavPortals(scene, interactiveObjects, registerInteractive, { prefix = 'world' } = {}) {
  const container = new THREE.Group();
  container.name = `island-nav-portals-${prefix}`;
  container.visible = false;
  scene.add(container);

  const mapPortal = createSingleIslandPortal({
    id: `${prefix}-island-nav-map`,
    navAction: 'island-map',
    accentHex: '#2dd4bf',
    accentNum: 0x2dd4bf,
    registerInteractive,
  });
  const prevPortal = createSingleIslandPortal({
    id: `${prefix}-island-nav-prev`,
    navAction: 'prev-spot',
    accentHex: '#38bdf8',
    accentNum: 0x38bdf8,
    registerInteractive,
  });
  const nextPortal = createSingleIslandPortal({
    id: `${prefix}-island-nav-next`,
    navAction: 'next-spot',
    accentHex: '#fbbf24',
    accentNum: 0xfbbf24,
    registerInteractive,
  });

  [mapPortal, prevPortal, nextPortal].forEach((entry) => {
    container.add(entry.group);
    interactiveObjects.push(entry.group);
  });

  let isVisible = false;

  function configure({
    visible = false,
    layout = 'building-standar',
    islandId = 'bali',
    activeStage = 'building',
    facilityId = '',
    spotId = '',
    cosmosId = '',
    dimensionId = '',
    themeId = 'standar',
    houseModel = '',
    territoryId = 'rumah',
  } = {}) {
    isVisible = Boolean(visible);
    container.visible = isVisible;
    if (!isVisible) {
      mapPortal.group.visible = false;
      prevPortal.group.visible = false;
      nextPortal.group.visible = false;
      return;
    }

    const nav = resolveIslandCircularNavigation({
      islandId,
      activeStage,
      facilityId,
      spotId,
      cosmosId,
      dimensionId,
      themeId,
      houseModel,
      territoryId,
    });
    const preset = PORTAL_LAYOUTS[layout] || PORTAL_LAYOUTS['building-standar'];
    const sc = preset.scale || 0.9;
    const islandName = nav.islandCfg?.shortName || nav.islandCfg?.name || 'Pulau';
    const islandFullName = nav.islandCfg?.name || `Pulau ${islandName}`;
    const islandEmoji = nav.islandCfg?.emoji || '🏝️';

    const islandSymbol = getIslandSymbol(nav.islandCfg?.id || islandId);

    // 1. Portal Kembali ke Peta 3D Pulau (dilengkapi lencana lambang induk pulau)
    mapPortal.group.position.set(...preset.map.pos);
    mapPortal.group.rotation.y = preset.map.rotY;
    mapPortal.group.scale.setScalar(sc);
    mapPortal.group.visible = true;
    mapPortal.updateSign({
      title: `↩ Peta 3D ${islandName}`,
      subtitle: `${islandSymbol.keyword} • Kembali ke Pulau`,
      pillText: `↩ Peta 3D ${islandFullName}`,
      hoverLabel: `↩ Kembali ke Peta 3D ${islandFullName} (${islandSymbol.icon} ${islandSymbol.keyword})`,
      targetIslandId: nav.islandCfg?.id || islandId,
      symbol: islandSymbol,
    });

    // 2 & 3. Portal Pindah Spot Melingkar 360° (dilengkapi lencana lambang asosiasi spot tujuan)
    if (nav.hasCircularSpots && nav.prevSpot && nav.nextSpot) {
      const prevLabel = nav.prevSpot.shortName || nav.prevSpot.name;
      const nextLabel = nav.nextSpot.shortName || nav.nextSpot.name;
      const prevSym = getSpotSymbol(nav.prevSpot.id);
      const nextSym = getSpotSymbol(nav.nextSpot.id);

      prevPortal.group.position.set(...preset.prev.pos);
      prevPortal.group.rotation.y = preset.prev.rotY;
      prevPortal.group.scale.setScalar(sc);
      prevPortal.group.visible = true;
      prevPortal.updateSign({
        title: `◀ ${prevLabel}`,
        subtitle: prevSym ? `${prevSym.keyword} • Spot Sebelumnya` : `Spot Sebelumnya • ${islandName}`,
        pillText: `◀ ${prevLabel}${prevSym ? ` (${prevSym.keyword})` : ''}`,
        hoverLabel: `◀ Pindah ke ${nav.prevSpot.name}${prevSym ? ` — ${prevSym.icon} ${prevSym.keyword}` : ''} (${islandFullName})`,
        targetIslandId: nav.islandCfg?.id || islandId,
        targetLandmarkId: nav.prevSpot.id,
        symbol: prevSym,
      });

      nextPortal.group.position.set(...preset.next.pos);
      nextPortal.group.rotation.y = preset.next.rotY;
      nextPortal.group.scale.setScalar(sc);
      nextPortal.group.visible = true;
      nextPortal.updateSign({
        title: `▶ ${nextLabel}`,
        subtitle: nextSym ? `${nextSym.keyword} • Spot Berikutnya` : `Spot Berikutnya • ${islandName}`,
        pillText: `▶ ${nextLabel}${nextSym ? ` (${nextSym.keyword})` : ''}`,
        hoverLabel: `▶ Pindah ke ${nav.nextSpot.name}${nextSym ? ` — ${nextSym.icon} ${nextSym.keyword}` : ''} (${islandFullName})`,
        targetIslandId: nav.islandCfg?.id || islandId,
        targetLandmarkId: nav.nextSpot.id,
        symbol: nextSym,
      });
    } else {
      prevPortal.group.visible = false;
      nextPortal.group.visible = false;
    }
  }

  function update(elapsedTime, { isIdle = false } = {}) {
    if (!isVisible || isIdle) return;
    const bob = Math.sin(elapsedTime * 2.2) * 0.08;
    if (mapPortal.group.visible) {
      mapPortal.beaconMesh.rotation.y = elapsedTime * 1.4;
      mapPortal.beaconMesh.position.y = 1.18 + bob;
      mapPortal.pillSprite.position.y = 3.42 + bob * 0.6;
    }
    if (prevPortal.group.visible) {
      prevPortal.beaconMesh.rotation.y = -elapsedTime * 1.6;
      prevPortal.beaconMesh.position.y = 1.18 - bob;
      prevPortal.pillSprite.position.y = 3.42 - bob * 0.6;
    }
    if (nextPortal.group.visible) {
      nextPortal.beaconMesh.rotation.y = elapsedTime * 1.6;
      nextPortal.beaconMesh.position.y = 1.18 + bob;
      nextPortal.pillSprite.position.y = 3.42 + bob * 0.6;
    }
  }

  function dispose() {
    mapPortal.dispose();
    prevPortal.dispose();
    nextPortal.dispose();
    scene.remove(container);
  }

  return {
    container,
    configure,
    update,
    dispose,
  };
}
