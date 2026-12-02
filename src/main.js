import './style.css';
import * as THREE from 'three';

const container = document.getElementById('scene-container');
const testButton = document.getElementById('btn-test-tailwind');
const statusText = document.getElementById('status-text');

// Setup Scene, Camera, dan Renderer Three.js (verifikasi kerangka awal)
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f172a);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.z = 3.5;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
container.appendChild(renderer.domElement);

// Pencahayaan dasar
const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.4);
directionalLight.position.set(3, 5, 4);
scene.add(directionalLight);

// 1 Kubus berputar untuk verifikasi Three.js
const palette = [0x10b981, 0x38bdf8, 0xf59e0b, 0xa855f7];
let colorIndex = 0;

const geometry = new THREE.BoxGeometry(1.3, 1.3, 1.3);
const material = new THREE.MeshStandardMaterial({
  color: palette[colorIndex],
  roughness: 0.35,
  metalness: 0.15,
});
const cube = new THREE.Mesh(geometry, material);
scene.add(cube);

// Interaksi 1 tombol tes Tailwind CSS
let clickCount = 0;
testButton?.addEventListener('click', () => {
  clickCount += 1;
  colorIndex = (colorIndex + 1) % palette.length;
  material.color.setHex(palette[colorIndex]);
  if (statusText) {
    statusText.textContent = `Tailwind & Three.js terverifikasi (klik #${clickCount})`;
  }
});

// Responsif saat ukuran jendela berubah
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Loop animasi
function animate() {
  requestAnimationFrame(animate);
  cube.rotation.x += 0.01;
  cube.rotation.y += 0.015;
  renderer.render(scene, camera);
}

animate();
