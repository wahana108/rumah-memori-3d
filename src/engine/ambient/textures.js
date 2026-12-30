import * as THREE from 'three';

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x, y) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash2(x0, y0);
  const n10 = hash2(x0 + 1, y0);
  const n01 = hash2(x0, y0 + 1);
  const n11 = hash2(x0 + 1, y0 + 1);
  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbm(x, y) {
  return (
    valueNoise(x, y) * 0.55 +
    valueNoise(x * 2.1, y * 2.1) * 0.28 +
    valueNoise(x * 4.3, y * 4.3) * 0.17
  );
}

export function createGroundAlbedoTexture(size = 256) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const data = image.data;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = fbm(x / 28, y / 28);
      const blade = hash2(x * 0.37, y * 0.51);
      const shade = 0.78 + n * 0.28 + (blade > 0.82 ? 0.08 : 0);
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, 92 * shade);
      data[i + 1] = Math.min(255, 148 * shade);
      data[i + 2] = Math.min(255, 78 * shade);
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = '#d9f99d';
  for (let i = 0; i < 180; i += 1) {
    const x = hash2(i, 2.2) * size;
    const y = hash2(i, 7.7) * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hash2(i, 3.1) - 0.5) * 6, y - 5 - hash2(i, 4.4) * 6);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

export function createWaterRippleTexture(size = 256) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  const data = image.data;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const wave =
        Math.sin((x / size) * Math.PI * 8 + Math.sin((y / size) * Math.PI * 3) * 1.4) * 0.5 +
        Math.sin((y / size) * Math.PI * 10 + x * 0.04) * 0.35 +
        fbm(x / 22, y / 22) * 0.4;
      const t = 0.42 + wave * 0.38;
      const i = (y * size + x) * 4;
      data[i] = Math.min(255, 40 + t * 70);
      data[i + 1] = Math.min(255, 130 + t * 80);
      data[i + 2] = Math.min(255, 175 + t * 70);
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.repeat.set(6, 8);
  texture.needsUpdate = true;
  return texture;
}

export function createSoftCloudTexture(size = 128) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.52;
  const gradient = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.48);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.38, 'rgba(248,250,252,0.62)');
  gradient.addColorStop(0.72, 'rgba(226,232,240,0.18)');
  gradient.addColorStop(1, 'rgba(226,232,240,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createBlobShadowTexture(size = 128) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const gradient = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.48);
  gradient.addColorStop(0, 'rgba(15, 23, 42, 0.62)');
  gradient.addColorStop(0.45, 'rgba(15, 23, 42, 0.28)');
  gradient.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createFireflyTexture(size = 64) {
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.48);
  gradient.addColorStop(0, 'rgba(255, 250, 205, 1)');
  gradient.addColorStop(0.28, 'rgba(190, 242, 100, 0.7)');
  gradient.addColorStop(1, 'rgba(190, 242, 100, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
