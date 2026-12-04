/**
 * Deteksi klik/tap dan hover objek 3D menggunakan Three.js Raycaster.
 *
 * Fitur utama:
 * - Membedakan aksi drag kamera (> 8px) dan tap/klik murni agar modal tidak
 *   terbuka secara tidak sengaja saat memutar sudut pandang.
 * - Menghormati halangan objek solid (dinding, jendela, plafon, & atap): klik
 *   dari luar rumah yang terhalang dinding/atap tidak akan menembus ke dalam.
 * - Akses rak/objek interior (`isInterior: true`) hanya diizinkan saat kamera
 *   berada di dalam ruangan rumah.
 */

import * as THREE from 'three';
import { setInteractiveHighlight, isCameraInsideHouse } from './scene.js';

const CLICK_DRAG_THRESHOLD_PX = 8;
const MAX_TAP_WALK_DISTANCE = 48;

/**
 * Menelusuri hirarki parent untuk menemukan grup objek interaktif.
 * Mendukung klik baik pada mesh objek maupun label sprite melayang di atasnya.
 */
function findInteractiveGroup(object) {
  let current = object;
  while (current) {
    if (current.userData?.interactiveId) {
      return current;
    }
    if (current.userData?.interactiveGroup) {
      return current.userData.interactiveGroup;
    }
    current = current.parent;
  }
  return null;
}

/**
 * Menginisialisasi Raycaster interaktif pada kanvas 3D.
 * @param {object} options
 * @param {THREE.PerspectiveCamera} options.camera
 * @param {HTMLElement} options.domElement
 * @param {THREE.Object3D[]} options.interactiveObjects
 * @param {THREE.Object3D[]} options.walkableObjects
 * @param {THREE.Object3D[]} [options.obstacleObjects]
 * @param {(slotId: string) => void} options.onSelectSlot
 * @param {() => void} options.onSelectGerbang
 * @param {(portalId: string) => void} [options.onSelectLangit]
 * @param {(point: THREE.Vector3) => void} options.onTapFloor
 * @param {(label: string | null) => void} [options.onHoverChange]
 * @param {(label: string) => void} [options.onInteriorBlocked]
 * @param {() => boolean} [options.isBlockedByUI]
 */
export function setupRaycaster({
  camera,
  domElement,
  interactiveObjects,
  walkableObjects,
  obstacleObjects = [],
  onSelectSlot,
  onSelectGerbang,
  onSelectLangit = () => {},
  onTapFloor,
  onHoverChange = () => {},
  onInteriorBlocked = () => {},
  isBlockedByUI = () => false,
}) {
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  // Sertakan obstacleObjects (dinding, jendela, plafon, atap) agar raycast berhenti di halangan terdepan
  const raycastTargets = [...interactiveObjects, ...obstacleObjects, ...walkableObjects];

  // Pelacakan klik murni vs drag
  const activePointers = new Set();
  let trackPointerId = null;
  let startX = 0;
  let startY = 0;
  let isDragging = false;
  let hadMultiTouch = false;

  let hoveredGroup = null;

  function setPointerFromEvent(e) {
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function canAccessInteractive(group) {
    if (!group) return false;
    if (group.userData?.isInterior && !isCameraInsideHouse(camera)) {
      return false;
    }
    return true;
  }

  function clearHover() {
    if (hoveredGroup) {
      setInteractiveHighlight(hoveredGroup, false);
      hoveredGroup = null;
      onHoverChange(null);
    }
    domElement.style.cursor = 'grab';
  }

  function updateHover(e) {
    if (e.pointerType !== 'mouse' || isBlockedByUI() || trackPointerId !== null) {
      return;
    }

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(raycastTargets, true);

    const firstHit = hits[0];
    const rawGroup = firstHit ? findInteractiveGroup(firstHit.object) : null;
    const hitGroup = canAccessInteractive(rawGroup) ? rawGroup : null;

    if (hitGroup !== hoveredGroup) {
      if (hoveredGroup) {
        setInteractiveHighlight(hoveredGroup, false);
      }
      hoveredGroup = hitGroup;
      if (hoveredGroup) {
        setInteractiveHighlight(hoveredGroup, true);
        domElement.style.cursor = 'pointer';
        onHoverChange(hoveredGroup.userData.label || null);
      } else {
        domElement.style.cursor = 'grab';
        onHoverChange(null);
      }
    }
  }

  function onPointerDown(e) {
    if (isBlockedByUI()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    activePointers.add(e.pointerId);
    if (activePointers.size > 1) {
      hadMultiTouch = true;
      isDragging = true;
      return;
    }

    trackPointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    isDragging = false;
    hadMultiTouch = false;

    if (e.pointerType === 'mouse') {
      domElement.style.cursor = 'grabbing';
    }
  }

  function onPointerMove(e) {
    if (trackPointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > CLICK_DRAG_THRESHOLD_PX) {
        isDragging = true;
      }
      return;
    }

    updateHover(e);
  }

  function onPointerUp(e) {
    activePointers.delete(e.pointerId);

    if (trackPointerId !== e.pointerId) return;

    const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
    const isPureTap = !isDragging && !hadMultiTouch && dist <= CLICK_DRAG_THRESHOLD_PX;

    trackPointerId = null;
    if (e.pointerType === 'mouse') {
      domElement.style.cursor = hoveredGroup ? 'pointer' : 'grab';
    }

    if (!isPureTap || isBlockedByUI()) return;

    setPointerFromEvent(e);
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(raycastTargets, true);

    if (hits.length === 0) return;

    // Cek objek terdekat yang terkena sinar: jika dinding/atap lebih dekat, klik terhenti di halangan
    const closest = hits[0];
    const interactiveGroup = findInteractiveGroup(closest.object);

    if (interactiveGroup) {
      if (!canAccessInteractive(interactiveGroup)) {
        onInteriorBlocked(interactiveGroup.userData.label || 'Objek di dalam rumah');
        return;
      }

      // Flash highlight singkat sebagai umpan balik tap (berguna di HP)
      setInteractiveHighlight(interactiveGroup, true);
      window.setTimeout(() => {
        if (hoveredGroup !== interactiveGroup) {
          setInteractiveHighlight(interactiveGroup, false);
        }
      }, 220);

      const { interactiveId, interactiveType } = interactiveGroup.userData;
      if (interactiveType === 'gerbang') {
        onSelectGerbang();
      } else if (interactiveType === 'langit') {
        onSelectLangit(interactiveId);
      } else if (interactiveType === 'slot') {
        onSelectSlot(interactiveId);
      }
      return;
    }

    // Jika yang diklik/tap adalah lantai/tanah yang bisa dipijak (tidak terhalang atap/dinding) -> Tap-to-Go
    if (closest.object.userData?.walkable && closest.distance <= MAX_TAP_WALK_DISTANCE) {
      onTapFloor(closest.point);
    }
  }

  function onPointerCancel(e) {
    activePointers.delete(e.pointerId);
    if (trackPointerId === e.pointerId) {
      trackPointerId = null;
      isDragging = false;
    }
  }

  domElement.style.cursor = 'grab';
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('pointerleave', clearHover);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);

  function dispose() {
    clearHover();
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('pointermove', onPointerMove);
    domElement.removeEventListener('pointerleave', clearHover);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
  }

  return {
    clearHover,
    dispose,
  };
}
