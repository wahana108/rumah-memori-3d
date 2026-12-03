/**
 * Kontrol Navigasi Hybrid untuk PC & Mobile:
 * - Natural Game Look: drag ke atas -> lihat atas, drag ke kiri -> toleh kiri.
 * - Mode Jalan (Eye-Level): WASD/Panah + mouse/touch drag + Tap-to-Go (smooth lerp)
 *   dengan pembatasan area halaman/jalan & kolisi dinding.
 * - Mode Atas / Drone (Bird's-Eye View): sudut pandang tinggi melihat keseluruhan
 *   rumah, halaman, dan gerbang; tetap bisa digeser/diputar dan meluncur halus
 *   saat beralih kembali ke Mode Jalan.
 */

import * as THREE from 'three';
import { WORLD_CONFIG } from './scene.js';

const WALL_COLLIDERS = [
  // Pagar depan kiri & kanan (bukaan gerbang di tengah x: -1.75..1.75)
  { minX: -11.5, maxX: -1.75, minZ: 9.05, maxZ: 9.95 },
  { minX: 1.75, maxX: 11.5, minZ: 9.05, maxZ: 9.95 },
  // Dinding depan rumah kiri & kanan (bukaan pintu lebar x: -1.35..1.35)
  { minX: -6.45, maxX: -1.35, minZ: -0.55, maxZ: 0.55 },
  { minX: 1.35, maxX: 6.45, minZ: -0.55, maxZ: 0.55 },
  // Dinding samping & belakang rumah
  { minX: -6.55, maxX: -5.45, minZ: -9.8, maxZ: 0.55 },
  { minX: 5.45, maxX: 6.55, minZ: -9.8, maxZ: 0.55 },
  { minX: -6.45, maxX: 6.45, minZ: -9.95, maxZ: -8.85 },
];

function isBlocked(x, z) {
  for (const box of WALL_COLLIDERS) {
    if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) {
      return true;
    }
  }
  return false;
}

function clampToBounds(x, z, bounds) {
  return {
    x: THREE.MathUtils.clamp(x, bounds.minX, bounds.maxX),
    z: THREE.MathUtils.clamp(z, bounds.minZ, bounds.maxZ),
  };
}

function normalizeAngleDiff(target, current) {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Menginisialisasi kontrol navigasi hybrid pada kamera & elemen kanvas.
 * @param {object} options
 * @param {THREE.PerspectiveCamera} options.camera
 * @param {HTMLElement} options.domElement
 * @param {THREE.Object3D} [options.tapMarker]
 * @param {() => boolean} [options.isBlockedByUI]
 * @param {(mode: 'walk' | 'drone') => void} [options.onModeChange]
 */
export function setupControls({
  camera,
  domElement,
  tapMarker = null,
  isBlockedByUI = () => false,
  onModeChange = () => {},
}) {
  const keys = new Set();
  let viewMode = 'walk'; // 'walk' | 'drone'
  let yaw = WORLD_CONFIG.startYaw;
  let pitch = WORLD_CONFIG.startPitch;

  // Simpan posisi terakhir Mode Jalan agar transisi kembali dari Mode Atas terasa mulus
  const savedWalkPose = {
    position: WORLD_CONFIG.startPosition.clone(),
    yaw: WORLD_CONFIG.startYaw,
    pitch: WORLD_CONFIG.startPitch,
  };

  // State transisi halus antar Mode Jalan <-> Mode Atas (Drone)
  let transitionTarget = null;

  // State drag pointer (mendukung mouse & sentuhan tunggal)
  let activePointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;

  // State Tap-to-Go (smooth lerp)
  let moveTarget = null;

  const walkSpeed = 5.4;
  const droneSpeed = 9.5;
  const lerpStrength = 4.6;
  const transitionStrength = 6.2;
  const lookSensitivityMouse = 0.0032;
  const lookSensitivityTouch = 0.0045;

  const forwardVec = new THREE.Vector3();
  const rightVec = new THREE.Vector3();

  function getPitchLimits() {
    if (viewMode === 'drone') {
      return { min: -Math.PI / 2.15, max: 0.15 };
    }
    return { min: -Math.PI / 3, max: Math.PI / 3 };
  }

  function applyCameraRotation() {
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
    camera.rotation.z = 0;
  }

  function clearMoveTarget() {
    moveTarget = null;
    if (tapMarker) {
      tapMarker.visible = false;
    }
  }

  function trySetWalkPosition(nextX, nextZ) {
    const clamped = clampToBounds(nextX, nextZ, WORLD_CONFIG.bounds);
    const prevX = camera.position.x;
    const prevZ = camera.position.z;

    // Resolusi kolisi per sumbu agar kamera bisa meluncur mulus di tepi dinding
    if (!isBlocked(clamped.x, prevZ)) {
      camera.position.x = clamped.x;
    }
    if (!isBlocked(camera.position.x, clamped.z)) {
      camera.position.z = clamped.z;
    }
    camera.position.y = WORLD_CONFIG.eyeHeight;

    return Math.hypot(camera.position.x - prevX, camera.position.z - prevZ);
  }

  function setDronePosition(nextX, nextZ) {
    const clamped = clampToBounds(nextX, nextZ, WORLD_CONFIG.droneBounds);
    camera.position.x = clamped.x;
    camera.position.z = clamped.z;
    camera.position.y = WORLD_CONFIG.dronePosition.y;
  }

  function onKeyDown(e) {
    if (isBlockedByUI()) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    if (
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      keys.add(code);
      clearMoveTarget();
      transitionTarget = null;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onWindowBlur() {
    keys.clear();
    activePointerId = null;
  }

  function onPointerDown(e) {
    if (isBlockedByUI()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId !== null) return;

    activePointerId = e.pointerId;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  }

  function onPointerMove(e) {
    if (activePointerId !== e.pointerId) return;
    if (isBlockedByUI()) {
      activePointerId = null;
      return;
    }

    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    if (Math.hypot(dx, dy) > 1 && transitionTarget) {
      transitionTarget = null;
    }

    // Natural Game Look:
    // - Geser kiri (dx < 0) -> yaw bertambah -> menoleh ke kiri
    // - Geser atas (dy < 0) -> pitch bertambah -> melihat ke atas
    const sensitivity = e.pointerType === 'touch' ? lookSensitivityTouch : lookSensitivityMouse;
    const { min, max } = getPitchLimits();

    yaw -= dx * sensitivity;
    pitch = THREE.MathUtils.clamp(pitch - dy * sensitivity, min, max);
    applyCameraRotation();
  }

  function onPointerEnd(e) {
    if (activePointerId === e.pointerId) {
      activePointerId = null;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);

  applyCameraRotation();

  /**
   * Menggerakkan kamera secara halus menuju titik lantai yang diklik/tap.
   * @param {THREE.Vector3} point
   */
  function moveTo(point) {
    transitionTarget = null;

    if (viewMode === 'drone') {
      // Di Mode Atas, tap lantai menggeser posisi drone agar titik tersebut nyaman terlihat
      const clamped = clampToBounds(point.x, point.z + 8, WORLD_CONFIG.droneBounds);
      moveTarget = new THREE.Vector3(clamped.x, WORLD_CONFIG.dronePosition.y, clamped.z);
      if (tapMarker) {
        tapMarker.position.set(point.x, 0.08, point.z);
        tapMarker.visible = true;
      }
      return;
    }

    const clamped = clampToBounds(point.x, point.z, WORLD_CONFIG.bounds);
    if (isBlocked(clamped.x, clamped.z)) return;

    moveTarget = new THREE.Vector3(clamped.x, WORLD_CONFIG.eyeHeight, clamped.z);
    if (tapMarker) {
      tapMarker.position.set(clamped.x, 0.08, clamped.z);
      tapMarker.visible = true;
    }
  }

  /**
   * Beralih antara Mode Jalan ('walk') dan Mode Pandangan Atas ('drone') secara halus.
   * @param {'walk' | 'drone'} nextMode
   */
  function setViewMode(nextMode) {
    if (nextMode === viewMode) return;

    clearMoveTarget();
    keys.clear();

    if (nextMode === 'drone') {
      // Simpan posisi berjalan terakhir sebelum naik ke Mode Atas
      savedWalkPose.position.set(camera.position.x, WORLD_CONFIG.eyeHeight, camera.position.z);
      savedWalkPose.yaw = yaw;
      savedWalkPose.pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 3, Math.PI / 3);

      viewMode = 'drone';
      transitionTarget = {
        position: WORLD_CONFIG.dronePosition.clone(),
        yaw: WORLD_CONFIG.droneYaw,
        pitch: WORLD_CONFIG.dronePitch,
      };
    } else {
      viewMode = 'walk';
      transitionTarget = {
        position: savedWalkPose.position.clone(),
        yaw: savedWalkPose.yaw,
        pitch: savedWalkPose.pitch,
      };
    }

    onModeChange(viewMode);
  }

  function toggleViewMode() {
    setViewMode(viewMode === 'walk' ? 'drone' : 'walk');
    return viewMode;
  }

  function getViewMode() {
    return viewMode;
  }

  /**
   * Mengembalikan kamera ke posisi awal di depan gerbang menghadap rumah (Mode Jalan).
   */
  function resetPosition() {
    clearMoveTarget();
    transitionTarget = null;
    keys.clear();

    savedWalkPose.position.copy(WORLD_CONFIG.startPosition);
    savedWalkPose.yaw = WORLD_CONFIG.startYaw;
    savedWalkPose.pitch = WORLD_CONFIG.startPitch;

    if (viewMode !== 'walk') {
      viewMode = 'walk';
      onModeChange('walk');
    }

    camera.position.copy(WORLD_CONFIG.startPosition);
    yaw = WORLD_CONFIG.startYaw;
    pitch = WORLD_CONFIG.startPitch;
    applyCameraRotation();
  }

  /**
   * Memperbarui posisi & transisi kamera setiap frame.
   * @param {number} delta Detik sejak frame terakhir
   */
  function update(delta) {
    if (isBlockedByUI()) {
      keys.clear();
      return;
    }

    const dt = Math.min(delta, 0.1);

    // 1. Transisi halus Mode Jalan <-> Mode Atas (Drone)
    if (transitionTarget) {
      const alpha = 1 - Math.exp(-transitionStrength * dt);
      camera.position.lerp(transitionTarget.position, alpha);

      const yawDiff = normalizeAngleDiff(transitionTarget.yaw, yaw);
      yaw += yawDiff * alpha;
      pitch += (transitionTarget.pitch - pitch) * alpha;
      applyCameraRotation();

      const posDist = camera.position.distanceTo(transitionTarget.position);
      const rotDist = Math.abs(yawDiff) + Math.abs(transitionTarget.pitch - pitch);
      if (posDist < 0.05 && rotDist < 0.015) {
        camera.position.copy(transitionTarget.position);
        yaw = transitionTarget.yaw;
        pitch = transitionTarget.pitch;
        applyCameraRotation();
        transitionTarget = null;
      }
      return;
    }

    // 2. Navigasi Keyboard (WASD / Panah)
    let moveForward = 0;
    let moveRight = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;

    if (moveForward !== 0 || moveRight !== 0) {
      forwardVec.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rightVec.set(Math.cos(yaw), 0, -Math.sin(yaw));

      const stepX = forwardVec.x * moveForward + rightVec.x * moveRight;
      const stepZ = forwardVec.z * moveForward + rightVec.z * moveRight;
      const len = Math.hypot(stepX, stepZ) || 1;
      const speed = viewMode === 'drone' ? droneSpeed : walkSpeed;

      const nextX = camera.position.x + (stepX / len) * speed * dt;
      const nextZ = camera.position.z + (stepZ / len) * speed * dt;

      if (viewMode === 'drone') {
        setDronePosition(nextX, nextZ);
      } else {
        trySetWalkPosition(nextX, nextZ);
      }
      return;
    }

    // 3. Navigasi Tap-to-Go (Smooth Lerp)
    if (moveTarget) {
      const dx = moveTarget.x - camera.position.x;
      const dz = moveTarget.z - camera.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        if (viewMode === 'drone') {
          setDronePosition(moveTarget.x, moveTarget.z);
        } else {
          trySetWalkPosition(moveTarget.x, moveTarget.z);
        }
        clearMoveTarget();
      } else {
        const alpha = 1 - Math.exp(-lerpStrength * dt);
        const nextX = camera.position.x + dx * alpha;
        const nextZ = camera.position.z + dz * alpha;

        if (viewMode === 'drone') {
          setDronePosition(nextX, nextZ);
        } else {
          const moved = trySetWalkPosition(nextX, nextZ);
          if (moved < 0.002) {
            clearMoveTarget();
          }
        }
      }
    }
  }

  function dispose() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onWindowBlur);
    domElement.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerEnd);
    window.removeEventListener('pointercancel', onPointerEnd);
  }

  return {
    moveTo,
    setViewMode,
    toggleViewMode,
    getViewMode,
    resetPosition,
    update,
    dispose,
  };
}
