/**
 * Jaringan Pintu Rahasia Bawah Tanah & Bawah Air — Fase v2.7.1 (5 Simpul Penuh = 20 Jalur 2 Arah).
 *
 * Menghubungkan 5 lokasi secara 2 arah dengan jalur logika bawah tanah / bawah air:
 *   🦇 Lorong Gua / Basement (`gua-basement`, Kalimantan)
 *   🪼 Tabung Bawah Air (`bawah-air`, Jawa)
 *   🦋 Gedung Cinema (`cinema`, Kalimantan)
 *   🎲 Hanggar Arcade (`hanggar-arcade`, Sulawesi)
 *   🏮 Taman Lentera (`taman-lentera`, Sulawesi)
 *
 * Prinsip Desain:
 * - 100% prosedural (Three.js + CanvasTexture + `drawAssociationBadge` dari `island-symbols.js`).
 * - 0 aset 3D/gambar/audio eksternal, 0 `THREE.Line`, 0 Read/Write Firestore tambahan.
 * - Hitbox klik DoubleSide menonjol rapi di depan kusen/papan & ramah layar sentuh HP.
 */

import * as THREE from 'three';
import { getSpotSymbol, drawAssociationBadge } from '../config/island-symbols.js';
import { drawFittedSignText } from './sign-text.js';
import { tagClarityLabel } from './label-clarity.js';

export const SECRET_TUNNEL_ORDER = Object.freeze([
  'gua-basement',
  'bawah-air',
  'cinema',
  'hanggar-arcade',
  'taman-lentera',
]);

export const SECRET_TUNNEL_NODES = Object.freeze({
  'gua-basement': Object.freeze({
    id: 'gua-basement',
    spotSymbolId: 'gua-basement',
    name: 'Lorong Gua / Basement',
    shortName: 'Gua / Basement',
    islandId: 'kalimantan',
    islandLabel: 'Kalimantan • Bawah Tanah',
    kind: 'theme',
    themeId: 'gua-basement',
  }),
  'bawah-air': Object.freeze({
    id: 'bawah-air',
    spotSymbolId: 'bawah-air',
    name: 'Tabung Bawah Air',
    shortName: 'Tabung Bawah Air',
    islandId: 'jawa',
    islandLabel: 'Jawa • Kedalaman Laut',
    kind: 'theme',
    themeId: 'bawah-air',
  }),
  cinema: Object.freeze({
    id: 'cinema',
    spotSymbolId: 'cinema',
    name: 'Gedung Cinema',
    shortName: 'Gedung Cinema',
    islandId: 'kalimantan',
    islandLabel: 'Kalimantan • Terowongan 360°',
    kind: 'landmark-interior',
    landmarkId: 'cinema',
    variant: 'cinema',
  }),
  'hanggar-arcade': Object.freeze({
    id: 'hanggar-arcade',
    spotSymbolId: 'hanggar-arcade',
    name: 'Hanggar Arcade',
    shortName: 'Hanggar Arcade',
    islandId: 'sulawesi',
    islandLabel: 'Sulawesi • Terowongan 360°',
    kind: 'landmark-interior',
    landmarkId: 'hanggar-arcade',
    variant: 'arcade',
  }),
  'taman-lentera': Object.freeze({
    id: 'taman-lentera',
    spotSymbolId: 'taman-lentera',
    name: 'Taman Lentera',
    shortName: 'Taman Lentera',
    islandId: 'sulawesi',
    islandLabel: 'Sulawesi • Koridor Lentera 360°',
    kind: 'landmark-interior',
    landmarkId: 'taman-lentera',
    variant: 'lentera',
  }),
});

export function getSecretTunnelNode(nodeId) {
  const clean = String(nodeId || '').trim().toLowerCase();
  return SECRET_TUNNEL_NODES[clean] || null;
}

export function getSecretTunnelTargetsFor(currentNodeId) {
  const clean = String(currentNodeId || '').trim().toLowerCase();
  return SECRET_TUNNEL_ORDER.filter((id) => id !== clean).map((id) => SECRET_TUNNEL_NODES[id]);
}

function createSecretDoorSignTexture(node) {
  const sym = getSpotSymbol(node.spotSymbolId);
  const accentHex = sym?.accentHex || '#38bdf8';
  const icon = sym?.icon || '🚪';
  const keyword = sym?.keyword || '';

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, sym?.bgHex || '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Lencana lambang asosiasi di sisi kiri papan
  drawAssociationBadge(ctx, {
    cx: 96,
    cy: 120,
    radius: 62,
    symbol: sym,
    fallbackIcon: icon,
    accentHex,
    shape: 'circle',
  });

  // Tag kecil terowongan rahasia
  ctx.fillStyle = accentHex;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🚪 PINTU TEROWONGAN RAHASIA', 180, 48);

  // Nama tujuan
  drawFittedSignText(ctx, `${icon} ${node.name}`, {
    x: 180,
    y: 112,
    maxWidth: 432,
    maxHeight: 74,
    baseFontSize: 38,
    minFontSize: 22,
    maxLines: 2,
    fontWeight: '800',
    align: 'left',
    color: '#f8fafc',
    lineHeightRatio: 1.12,
  });

  // Subjudul pulau + kata kunci asosiasi
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    keyword ? `${node.islandLabel} • ${keyword}` : node.islandLabel,
    180,
    188
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSecretPillTexture(node) {
  const sym = getSpotSymbol(node.spotSymbolId);
  const accentHex = sym?.accentHex || '#38bdf8';
  const icon = sym?.icon || '🚪';

  const canvas = document.createElement('canvas');
  canvas.width = 576;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const x = 14;
  const y = 14;
  const w = canvas.width - 28;
  const h = canvas.height - 28;
  const r = 42;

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

  ctx.fillStyle = 'rgba(10, 15, 32, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  drawFittedSignText(ctx, `${icon} Terowongan → ${node.shortName}`, {
    x: canvas.width / 2,
    y: canvas.height / 2 + 1,
    maxWidth: canvas.width - 70,
    maxHeight: 68,
    baseFontSize: 33,
    minFontSize: 19,
    maxLines: 2,
    fontWeight: '700',
    align: 'center',
    color: '#f8fafc',
    lineHeightRatio: 1.1,
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Membangun properti 3D Pintu / Palka Terowongan Rahasia yang menyatu dengan arsitektur ruang.
 *
 * @param {object} options
 * @param {string} options.id - ID interaktif unik
 * @param {string} options.targetId - Salah satu dari `SECRET_TUNNEL_ORDER`
 * @param {'corridor-hatch'|'cave-branch'|'airlock-hatch'} [options.style]
 * @param {(group: THREE.Group, meta: object) => THREE.Group} options.registerInteractive
 */
export function createSecretTunnelDoorProp({
  id,
  targetId,
  style = 'corridor-hatch',
  registerInteractive,
} = {}) {
  const initialNode = getSecretTunnelNode(targetId) || SECRET_TUNNEL_NODES['gua-basement'];
  const initialSym = getSpotSymbol(initialNode.spotSymbolId);
  const initialAccentHex = initialSym?.accentHex || '#38bdf8';
  const initialAccentColor = new THREE.Color(initialAccentHex);

  const group = new THREE.Group();
  group.name = `secret-tunnel-${id}`;

  const frameColor =
    style === 'cave-branch' ? 0x57534e : style === 'airlock-hatch' ? 0x1e3a5f : 0x1e293b;
  const leafColor =
    style === 'cave-branch' ? 0x3b2618 : style === 'airlock-hatch' ? 0x0f2744 : 0x162033;

  const frameMat = new THREE.MeshStandardMaterial({
    color: frameColor,
    roughness: style === 'cave-branch' ? 0.85 : 0.45,
    metalness: style === 'cave-branch' ? 0.1 : 0.42,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafColor,
    roughness: 0.55,
    metalness: style === 'cave-branch' ? 0.15 : 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: initialAccentColor.clone(),
    emissive: initialAccentColor.clone(),
    emissiveIntensity: 0.78,
    roughness: 0.22,
  });
  const portalCoreMat = new THREE.MeshBasicMaterial({
    color: initialAccentColor.clone(),
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. Struktur kusen / bulkhead sesuai tema ruang
  if (style === 'airlock-hatch') {
    // Bulkhead bundar kedap air ala kapal selam / tabung bawah air
    const backing = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.75, 0.34), frameMat);
    backing.position.set(0, 1.38, -0.06);
    group.add(backing);

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.16, 10, 26), frameMat);
    outerRing.position.set(0, 1.38, 0.14);
    group.add(outerRing);

    const innerGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 8, 26), glowMat);
    innerGlowRing.position.set(0, 1.38, 0.22);
    group.add(innerGlowRing);

    const hatchDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.14, 22), leafMat);
    hatchDisc.rotation.x = Math.PI / 2;
    hatchDisc.position.set(0, 1.38, 0.12);
    group.add(hatchDisc);

    // Roda pengunci palka kedap air
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 18), glowMat);
    wheel.position.set(0, 1.38, 0.24);
    group.add(wheel);

    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.04), glowMat);
    spokeA.position.set(0, 1.38, 0.24);
    group.add(spokeA);

    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.04), glowMat);
    spokeB.position.set(0, 1.38, 0.24);
    group.add(spokeB);

    const haloDisc = new THREE.Mesh(new THREE.CircleGeometry(0.86, 20), portalCoreMat);
    haloDisc.position.set(0, 1.38, 0.2);
    group.add(haloDisc);
  } else if (style === 'cave-branch') {
    // Gerbang terowongan batu cabang dengan ambang datar rapi (v2.8.1: bebas busur setengah lingkaran agar 0% memotong papan teks di y=2.67..3.57)
    [-1.02, 1.02].forEach((px) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.5, 0.52), frameMat);
      jamb.position.set(px, 1.25, 0);
      group.add(jamb);
    });
    const lintelStone = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.26, 0.54), frameMat);
    lintelStone.position.set(0, 2.5, 0);
    group.add(lintelStone);

    // Pita pendar datar di bawah ambang batu & sepanjang sisi dalam kusen (100% di bawah y = 2.40)
    const topGlowBar = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.065, 0.06), glowMat);
    topGlowBar.position.set(0, 2.36, 0.14);
    group.add(topGlowBar);

    [-0.84, 0.84].forEach((gx) => {
      const jambGlow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.32, 0.055), glowMat);
      jambGlow.position.set(gx, 1.2, 0.14);
      group.add(jambGlow);
    });

    const tunnelDoor = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.38, 0.2), leafMat);
    tunnelDoor.position.set(0, 1.19, -0.02);
    group.add(tunnelDoor);

    // Pita besi kuno & pendar celah portal rahasia
    [0.65, 1.55].forEach((sy) => {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(1.64, 0.08, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6 })
      );
      band.position.set(0, sy, 0.1);
      group.add(band);
    });

    const coreGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 2.15), portalCoreMat);
    coreGlow.position.set(0, 1.2, 0.12);
    group.add(coreGlow);

    const ringHandle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 6, 14), glowMat);
    ringHandle.position.set(0.5, 1.16, 0.15);
    group.add(ringHandle);
  } else {
    // 'corridor-hatch' — Pintu palka terowongan melengkung futuristik-hangat di koridor Cinema & Arcade
    [-0.98, 0.98].forEach((px) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.36), frameMat);
      jamb.position.set(px, 1.3, 0);
      group.add(jamb);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.24, 0.4), frameMat);
    lintel.position.set(0, 2.62, 0);
    group.add(lintel);

    // Bingkai cahaya lengkung lembut di dalam kusen
    const archGlow = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 8, 22, Math.PI), glowMat);
    archGlow.position.set(0, 1.72, 0.15);
    group.add(archGlow);

    [-0.84, 0.84].forEach((gx) => {
      const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.7, 0.055), glowMat);
      sideGlow.position.set(gx, 0.88, 0.15);
      group.add(sideGlow);
    });

    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.66, 2.48, 0.16), leafMat);
    doorLeaf.position.set(0, 1.24, 0.02);
    group.add(doorLeaf);

    // Palka bulat pusat berpendar halus
    const hatchRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 18), glowMat);
    hatchRing.position.set(0, 1.35, 0.14);
    group.add(hatchRing);

    const coreGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3), portalCoreMat);
    coreGlow.position.set(0, 1.25, 0.12);
    group.add(coreGlow);
  }

  // 2. Papan tanda ber-lambang asosiasi di atas pintu (terhindar dari z-fighting: z = +0.24)
  const signMat = new THREE.MeshStandardMaterial({
    map: createSecretDoorSignTexture(initialNode),
    emissive: initialAccentColor.clone(),
    emissiveIntensity: 0.24,
    roughness: 0.35,
  });
  const signBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.9, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
  );
  signBack.position.set(0, 3.12, 0.14);
  group.add(signBack);

  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 0.84), signMat);
  signFace.position.set(0, 3.12, 0.21);
  group.add(signFace);

  // 3. Label sprite melayang di atas papan (jauh dari garis mata y = 1.65 + clarity fade)
  const pillMat = new THREE.SpriteMaterial({
    map: createSecretPillTexture(initialNode),
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const labelSprite = new THREE.Sprite(pillMat);
  labelSprite.scale.set(3.25, 0.72, 1);
  labelSprite.position.set(0, 3.92, 0.22);
  labelSprite.userData = { baseY: 3.92, phase: id.length * 0.7 };
  tagClarityLabel(labelSprite, {
    isPortal: true,
    closeDist: 3.0,
    idealNear: 4.0,
    idealFar: 14.5,
    farDist: 19.0,
    nearMinOpacity: 0.18,
    farMinOpacity: 0.2,
  });
  group.add(labelSprite);

  // 4. Hitbox luas ramah sentuh HP & bebas backface-culling (DoubleSide, menonjol rapi di depan kusen/papan)
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 3.85, 0.64),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  hitbox.name = `secret-tunnel-hitbox-${id}`;
  hitbox.position.set(0, 1.92, 0.28);
  group.add(hitbox);

  const symIcon = initialSym?.icon || '🚪';
  const registered = registerInteractive(group, {
    id,
    type: 'secret-tunnel',
    secretTargetId: initialNode.id,
    targetId: initialNode.id,
    label: `${symIcon} Terowongan Rahasia → ${initialNode.name}`,
    highlightColor: initialAccentColor.getHex(),
    isInterior: false,
  });

  // Defense-in-depth: pastikan targetId & secretTargetId selalu terikat pada group.userData
  // serta seluruh mesh anak menunjuk balik ke interactiveGroup
  registered.userData.secretTargetId = initialNode.id;
  registered.userData.targetId = initialNode.id;
  registered.userData.interactiveType = 'secret-tunnel';
  hitbox.userData.interactiveGroup = registered;
  labelSprite.userData.interactiveGroup = registered;

  function setTarget(nextTargetId) {
    const node = getSecretTunnelNode(nextTargetId);
    if (!node) return;
    const sym = getSpotSymbol(node.spotSymbolId);
    const accentHex = sym?.accentHex || '#38bdf8';
    const nextColor = new THREE.Color(accentHex);

    glowMat.color.copy(nextColor);
    glowMat.emissive.copy(nextColor);
    portalCoreMat.color.copy(nextColor);
    signMat.emissive.copy(nextColor);

    const prevSignMap = signMat.map;
    signMat.map = createSecretDoorSignTexture(node);
    signMat.needsUpdate = true;
    prevSignMap?.dispose();

    const prevPillMap = pillMat.map;
    pillMat.map = createSecretPillTexture(node);
    pillMat.needsUpdate = true;
    prevPillMap?.dispose();

    // Sinkronkan baseEmissive pada highlightMeshes agar warna hover selalu kembali ke warna target terbaru
    if (Array.isArray(registered.userData.highlightMeshes)) {
      for (const hm of registered.userData.highlightMeshes) {
        if (hm.material === glowMat || hm.material === signMat) {
          hm.userData.baseEmissive = nextColor.clone();
        }
      }
    }

    registered.userData.secretTargetId = node.id;
    registered.userData.targetId = node.id;
    registered.userData.label = `${sym?.icon || '🚪'} Terowongan Rahasia → ${node.name}`;
    registered.userData.highlightColor = nextColor.getHex();
  }

  function update(elapsedTime, phaseOffset = 0) {
    const pulse = 0.72 + Math.sin(elapsedTime * 2.2 + phaseOffset) * 0.18;
    glowMat.emissiveIntensity = pulse;
    portalCoreMat.opacity = 0.2 + Math.sin(elapsedTime * 2.2 + phaseOffset) * 0.06;
    labelSprite.position.y =
      labelSprite.userData.baseY + Math.sin(elapsedTime * 2.0 + phaseOffset) * 0.05;
  }

  function dispose() {
    signMat.map?.dispose();
    pillMat.map?.dispose();
  }

  return {
    group: registered,
    labelSprite,
    setTarget,
    update,
    dispose,
  };
}
