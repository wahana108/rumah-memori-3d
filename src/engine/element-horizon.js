/**
 * 5 Lambang Portal Elemen di Ujung Horizon Seluruh Dunia Luar (Fase v2.3).
 *
 * Fitur utama:
 * - Modul reusable super ringan (100% CanvasTexture + Sprite/Plane prosedural, `fog: false`).
 * - 4 Arah Mata Angin di ujung horizon (radius 110m < radius 132m `horizon-ring`, y = 18.5m)
 *   agar tampil kecil, jauh, berpendar lembut, tidak tertutup `horizon-ring`, dan tidak menabrak
 *   portal bulan/planet/balon/jalan:
 *   - Utara (`-Z`): 🪨 Tanah (amber hangat)
 *   - Timur (`+X`): 💧 Air (biru-toska)
 *   - Selatan (`+Z`): 🔥 Api (merah-jingga bara)
 *   - Barat (`-X`): 💨 Angin (putih-perak-cyan)
 * - 1 Puncak Langit (*Zenith*, aman jauh dari `bulan-portal` & `planet-portal`):
 *   - 🌌 Galaksi Spiral Andromeda (Dimensi Eter, ungu-biru berpendar halus & berotasi pelan).
 * - Otomatis disembunyikan rapi saat Mode Atas (`isTopView = true`) agar denah atas tetap bersih.
 */

import * as THREE from 'three';

const CARDINAL_RADIUS = 110;
const CARDINAL_Y = 18.5;

const ELEMENT_HORIZON_SPECS = Object.freeze([
  Object.freeze({
    id: 'horizon-maluku-tanah',
    dimensionId: 'maluku-tanah',
    elementKey: 'tanah',
    direction: 'Utara',
    label: '🪨 Portal Dimensi Tanah (Utara • Pulau Maluku)',
    accentHex: '#f59e0b',
    glowRgba: 'rgba(245, 158, 11, 0.72)',
    outerRgba: 'rgba(217, 119, 6, 0.22)',
    highlightColor: 0xf59e0b,
    position: [0, CARDINAL_Y, -CARDINAL_RADIUS],
  }),
  Object.freeze({
    id: 'horizon-maluku-air',
    dimensionId: 'maluku-air',
    elementKey: 'air',
    direction: 'Timur',
    label: '💧 Portal Dimensi Air (Timur • Pulau Maluku)',
    accentHex: '#22d3ee',
    glowRgba: 'rgba(34, 211, 238, 0.74)',
    outerRgba: 'rgba(6, 182, 212, 0.22)',
    highlightColor: 0x22d3ee,
    position: [CARDINAL_RADIUS, CARDINAL_Y, 0],
  }),
  Object.freeze({
    id: 'horizon-maluku-api',
    dimensionId: 'maluku-api',
    elementKey: 'api',
    direction: 'Selatan',
    label: '🔥 Portal Dimensi Api (Selatan • Pulau Maluku)',
    accentHex: '#fb7185',
    glowRgba: 'rgba(249, 115, 22, 0.78)',
    outerRgba: 'rgba(239, 68, 68, 0.24)',
    highlightColor: 0xf97316,
    position: [0, CARDINAL_Y, CARDINAL_RADIUS],
  }),
  Object.freeze({
    id: 'horizon-maluku-angin',
    dimensionId: 'maluku-angin',
    elementKey: 'angin',
    direction: 'Barat',
    label: '💨 Portal Dimensi Angin (Barat • Pulau Maluku)',
    accentHex: '#e0f2fe',
    glowRgba: 'rgba(186, 230, 253, 0.76)',
    outerRgba: 'rgba(56, 189, 248, 0.22)',
    highlightColor: 0x7dd3fc,
    position: [-CARDINAL_RADIUS, CARDINAL_Y, 0],
  }),
]);

function createCardinalSymbolTexture(spec) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  // Halo radial berpendar lembut
  const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, 120);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  halo.addColorStop(0.24, spec.glowRgba);
  halo.addColorStop(0.62, spec.outerRgba);
  halo.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  // Cincin sigil tipis
  ctx.strokeStyle = spec.accentHex;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Simbol geometris elemen klasik yang tajam & mudah dikenali di kejauhan
  if (spec.elementKey === 'tanah') {
    // Segitiga mengarah ke bawah + garis horizontal (Simbol Alkimia Tanah)
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 30);
    ctx.lineTo(cx + 42, cy - 30);
    ctx.lineTo(cx, cy + 44);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 12);
    ctx.lineTo(cx + 34, cy + 12);
    ctx.stroke();
  } else if (spec.elementKey === 'air') {
    // Segitiga mengarah ke bawah + lengkung riak air
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 32);
    ctx.lineTo(cx + 42, cy - 32);
    ctx.lineTo(cx, cy + 44);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (spec.elementKey === 'api') {
    // Segitiga mengarah ke atas + inti bara menyala
    ctx.beginPath();
    ctx.moveTo(cx, cy - 46);
    ctx.lineTo(cx + 44, cy + 32);
    ctx.lineTo(cx - 44, cy + 32);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 6, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
  } else {
    // Angin: Segitiga mengarah ke atas + garis arus udara melintang
    ctx.beginPath();
    ctx.moveTo(cx, cy - 46);
    ctx.lineTo(cx + 44, cy + 32);
    ctx.lineTo(cx - 44, cy + 32);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 10);
    ctx.lineTo(cx + 34, cy - 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createAndromedaHorizonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 118);
  halo.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  halo.addColorStop(0.18, 'rgba(233, 213, 255, 0.85)');
  halo.addColorStop(0.45, 'rgba(139, 92, 246, 0.42)');
  halo.addColorStop(0.75, 'rgba(56, 189, 248, 0.16)');
  halo.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.0, 0.56);
  ctx.rotate(-0.35);

  for (let arm = 0; arm < 3; arm += 1) {
    const baseA = (arm * Math.PI * 2) / 3;
    ctx.beginPath();
    for (let s = 0; s <= 48; s += 1) {
      const t = s / 48;
      const r = 8 + t * 98;
      const a = baseA + t * 3.7;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = arm % 2 === 0 ? 'rgba(216, 180, 254, 0.78)' : 'rgba(125, 211, 252, 0.7)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, 'rgba(254, 243, 199, 0.9)');
  core.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Membuat grup 5 Lambang Portal Elemen (4 arah mata angin di horizon + Galaksi Andromeda di zenith).
 * @param {THREE.Object3D[]} interactiveObjects
 * @param {object} [options]
 * @param {number} [options.radius]
 * @param {number} [options.cardinalY]
 * @param {number} [options.zenithY]
 */
export function createElementHorizonPortals(
  interactiveObjects = [],
  { radius = CARDINAL_RADIUS, cardinalY = CARDINAL_Y, zenithY = 72 } = {}
) {
  const container = new THREE.Group();
  container.name = 'element-horizon-portals';

  const cardinalGroup = new THREE.Group();
  const zenithGroup = new THREE.Group();
  container.add(cardinalGroup);
  container.add(zenithGroup);

  const disposables = [];
  const animatedSprites = [];

  ELEMENT_HORIZON_SPECS.forEach((spec, idx) => {
    const portalGroup = new THREE.Group();
    const scaleFactor = radius / CARDINAL_RADIUS;
    portalGroup.position.set(
      spec.position[0] * scaleFactor,
      cardinalY,
      spec.position[2] * scaleFactor
    );

    const tex = createCardinalSymbolTexture(spec);
    disposables.push(tex);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      })
    );
    sprite.scale.set(7.4, 7.4, 1);
    portalGroup.add(sprite);
    animatedSprites.push({ sprite, baseScale: 7.4, phase: idx * 1.4 });

    // Hitbox klik/tap nyaman di kejauhan tanpa mengganggu objek sekitar
    const hitbox = new THREE.Mesh(
      new THREE.SphereGeometry(6.8, 8, 6),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      })
    );
    portalGroup.add(hitbox);

    portalGroup.userData.interactiveId = spec.id;
    portalGroup.userData.interactiveType = 'element-horizon';
    portalGroup.userData.targetDimensionId = spec.dimensionId;
    portalGroup.userData.label = spec.label;
    portalGroup.userData.highlightColor = spec.highlightColor;
    portalGroup.userData.isInterior = false;
    portalGroup.userData.highlightMeshes = [];

    cardinalGroup.add(portalGroup);
    interactiveObjects.push(portalGroup);
  });

  // 5. Puncak Langit (Zenith): Galaksi Spiral Andromeda -> Dimensi Eter
  const andromedaGroup = new THREE.Group();
  andromedaGroup.position.set(0, zenithY, 4);

  const andromedaTex = createAndromedaHorizonTexture();
  disposables.push(andromedaTex);

  const andromedaPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 17.5),
    new THREE.MeshBasicMaterial({
      map: andromedaTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  andromedaPlane.rotation.x = Math.PI / 2;
  andromedaGroup.add(andromedaPlane);

  const andromedaHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(8.2, 8, 6),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    })
  );
  andromedaGroup.add(andromedaHitbox);

  andromedaGroup.userData.interactiveId = 'horizon-maluku-eter';
  andromedaGroup.userData.interactiveType = 'element-horizon';
  andromedaGroup.userData.targetDimensionId = 'maluku-eter';
  andromedaGroup.userData.label = '🌌 Galaksi Spiral Andromeda — Portal Dimensi Eter (Pulau Maluku)';
  andromedaGroup.userData.highlightColor = 0xc084fc;
  andromedaGroup.userData.isInterior = false;
  andromedaGroup.userData.highlightMeshes = [];

  zenithGroup.add(andromedaGroup);
  interactiveObjects.push(andromedaGroup);

  let isAllowedVisible = true;
  let isTopView = false;

  function syncVisibility() {
    container.visible = isAllowedVisible;
    // Sembunyikan rapi saat Mode Atas agar denah bird's-eye tetap bersih
    cardinalGroup.visible = isAllowedVisible && !isTopView;
    zenithGroup.visible = isAllowedVisible && !isTopView;
  }

  function setVisible(visible) {
    isAllowedVisible = Boolean(visible);
    syncVisibility();
  }

  function setTopViewMode(topView) {
    isTopView = Boolean(topView);
    syncVisibility();
  }

  function update(elapsedTime) {
    if (!container.visible || isTopView) return;
    for (const item of animatedSprites) {
      const s = item.baseScale * (1 + Math.sin(elapsedTime * 1.45 + item.phase) * 0.055);
      item.sprite.scale.set(s, s, 1);
    }
    andromedaPlane.rotation.z = elapsedTime * 0.08;
  }

  function dispose() {
    disposables.forEach((tex) => tex?.dispose?.());
  }

  return {
    container,
    setVisible,
    setTopViewMode,
    update,
    dispose,
  };
}
