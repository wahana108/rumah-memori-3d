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
const GHOST_CLICK_GUARD_MS = 400;
const GHOST_CLICK_RADIUS_PX = 44;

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
 * Mengecek apakah sebuah objek 3D beserta seluruh parent-nya sedang tampak (`visible !== false`).
 * Penting agar portal horizon atau lantai tema yang sedang disembunyikan tidak ikut terkena raycast.
 */
function isObjectVisible(object) {
  let current = object;
  while (current) {
    if (current.visible === false) return false;
    current = current.parent;
  }
  return true;
}

function getClosestVisibleHit(hits) {
  for (const hit of hits) {
    if (isObjectVisible(hit.object)) {
      return hit;
    }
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
 * @param {(portalId: string) => void} [options.onSelectHorizon]
 * @param {() => void} [options.onSelectReturn]
 * @param {(roomId: string) => void} [options.onSelectRoom]
 * @param {(actionId: string) => void} [options.onSelectVertical]
 * @param {(spotId: string, data?: object) => void} [options.onSelectSpot]
 * @param {(id: string, data?: object) => void} [options.onSelectSpotTheme]
 * @param {(id: string, data?: object) => void} [options.onSelectSpotPin]
 * @param {(id: string, data?: object) => void} [options.onSelectSpotReturn]
 * @param {(id: string, data?: object) => void} [options.onSelectInteriorPrimary]
 * @param {(id: string, data?: object) => void} [options.onSelectInteriorPin]
 * @param {(id: string, data?: object) => void} [options.onSelectInteriorExit]
 * @param {(id: string, data?: object) => void} [options.onSelectTreasure]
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
  onSelectHorizon = () => {},
  onSelectGarage = () => {},
  onSelectKitchenDoor = () => {},
  onSelectReturn = () => {},
  onSelectRoom = () => {},
  onSelectVertical = () => {},
  onSelectLt2ExplorePortal = () => {},
  onSelectBalloonBurner = () => {},
  onSelectSpot = () => {},
  onSelectSpotTheme = () => {},
  onSelectSpotPin = () => {},
  onSelectSpotReturn = () => {},
  onSelectInteriorPrimary = () => {},
  onSelectInteriorPin = () => {},
  onSelectInteriorExit = () => {},
  onSelectFacilityBoard = () => {},
  onSelectFacilityPin = () => {},
  onSelectFacilityFootprints = () => {},
  onSelectFacilitySchoolClass = () => {},
  onSelectFacilitySchoolLocker = () => {},
  onSelectFacilityExit = () => {},
  onSelectFacilityTransit = () => {},
  onSelectCosmosTransit = () => {},
  onSelectElementHorizon = () => {},
  onSelectDimensionPad = () => {},
  onSelectDimensionSkyPortal = () => {},
  onSelectDimensionExit = () => {},
  onSelectDimensionRestShard = () => {},
  onSelectRestStele = () => {},
  onSelectRestExit = () => {},
  onSelectLabyrinthDoor = () => {},
  onSelectTreasure = () => {},
  onSelectGameAnomaly = () => {},
  onSelectGameYantra = () => {},
  onSelectPapuaAltar = () => {},
  onSelectPapuaVoidGate = () => {},
  onSelectPapuaExit = () => {},
  onSelectVoidPortal = () => {},
  onSelectVoidSigilPad = () => {},
  onSelectVoidHeavenExit = () => {},
  onSelectVoidHeavenGuide = () => {},
  onSelectVoidHeavenView = () => {},
  onSelectIslandNavPortal = () => {},
  onSelectSecretTunnel = () => {},
  onSelectRocketBoarding = () => {},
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

  // Proteksi ghost click pasca-tap sentuh pada objek 3D interaktif (mencegah click-through di HP)
  let ghostClickGuard = null;
  let suppressNextTouchEnd = false;
  let touchEndResetTimer = null;

  let hoveredGroup = null;

  function armGhostClickGuard(clientX, clientY) {
    ghostClickGuard = {
      until: performance.now() + GHOST_CLICK_GUARD_MS,
      x: clientX,
      y: clientY,
    };
    suppressNextTouchEnd = true;
    window.clearTimeout(touchEndResetTimer);
    touchEndResetTimer = window.setTimeout(() => {
      suppressNextTouchEnd = false;
    }, 120);
  }

  function onTouchEnd(e) {
    if (!suppressNextTouchEnd) return;
    suppressNextTouchEnd = false;
    window.clearTimeout(touchEndResetTimer);
    if (e.cancelable) {
      e.preventDefault();
    }
  }

  function onCaptureGhostClick(e) {
    if (!ghostClickGuard) return;

    const now = performance.now();
    if (now > ghostClickGuard.until) {
      ghostClickGuard = null;
      return;
    }

    // Abaikan aktivasi keyboard (detail === 0 & koordinat 0,0)
    if (e.detail === 0 && e.clientX === 0 && e.clientY === 0) {
      return;
    }

    const dist = Math.hypot(e.clientX - ghostClickGuard.x, e.clientY - ghostClickGuard.y);
    if (dist <= GHOST_CLICK_RADIUS_PX) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      ghostClickGuard = null;
    }
  }

  function setPointerFromEvent(e) {
    const rect = domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  function canAccessInteractive(group) {
    if (!group || !isObjectVisible(group)) return false;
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

    const firstHit = getClosestVisibleHit(hits);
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

    // Cek objek terdekat yang tampak & terkena sinar: jika dinding/atap lebih dekat, klik terhenti di halangan
    const closest = getClosestVisibleHit(hits);
    if (!closest) return;
    const interactiveGroup = findInteractiveGroup(closest.object);

    if (interactiveGroup) {
      if (!canAccessInteractive(interactiveGroup)) {
        onInteriorBlocked(interactiveGroup.userData.label || 'Objek di dalam rumah');
        return;
      }

      // Cegah ghost click sentuh agar modal yang baru terbuka tidak langsung terklik tembus di HP
      if (e.pointerType !== 'mouse') {
        armGhostClickGuard(e.clientX, e.clientY);
        if (e.cancelable) {
          e.preventDefault();
        }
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
      } else if (interactiveType === 'horizon') {
        onSelectHorizon(interactiveId);
      } else if (interactiveType === 'garage') {
        onSelectGarage(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'kitchen-door') {
        onSelectKitchenDoor(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'return') {
        onSelectReturn();
      } else if (interactiveType === 'room') {
        onSelectRoom(interactiveId);
      } else if (interactiveType === 'vertical') {
        onSelectVertical(interactiveId);
      } else if (interactiveType === 'lt2-explore-portal') {
        onSelectLt2ExplorePortal(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'balloon-burner-lever') {
        onSelectBalloonBurner(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'spot') {
        onSelectSpot(interactiveGroup.userData.targetSpotId || interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'spot-theme') {
        onSelectSpotTheme(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'spot-pin') {
        onSelectSpotPin(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'spot-return') {
        onSelectSpotReturn(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'interior-primary') {
        onSelectInteriorPrimary(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'interior-pin') {
        onSelectInteriorPin(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'interior-exit') {
        onSelectInteriorExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-board') {
        onSelectFacilityBoard(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-pin') {
        onSelectFacilityPin(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-footprints') {
        onSelectFacilityFootprints(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-school-class') {
        onSelectFacilitySchoolClass(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-school-locker') {
        onSelectFacilitySchoolLocker(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-exit') {
        onSelectFacilityExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'facility-transit') {
        onSelectFacilityTransit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'cosmos-transit') {
        onSelectCosmosTransit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'element-horizon') {
        onSelectElementHorizon(
          interactiveGroup.userData.targetDimensionId || interactiveId,
          interactiveGroup.userData
        );
      } else if (interactiveType === 'dimension-pad') {
        onSelectDimensionPad(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'dimension-sky-portal') {
        onSelectDimensionSkyPortal(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'dimension-exit') {
        onSelectDimensionExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'dimension-rest-shard') {
        onSelectDimensionRestShard(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'rest-stele') {
        onSelectRestStele(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'rest-exit') {
        onSelectRestExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'labyrinth-door') {
        onSelectLabyrinthDoor(interactiveGroup.userData.doorIndex, interactiveGroup.userData);
      } else if (
        interactiveType === 'treasure-stage1' ||
        interactiveType === 'treasure-stage2' ||
        interactiveType === 'treasure-stage3'
      ) {
        onSelectTreasure(interactiveType, interactiveGroup.userData);
      } else if (interactiveType === 'game-anomaly') {
        onSelectGameAnomaly(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'game-yantra') {
        onSelectGameYantra(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'game-papua-altar') {
        onSelectPapuaAltar(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'game-papua-void-gate') {
        onSelectPapuaVoidGate(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'game-papua-exit') {
        onSelectPapuaExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'void-portal') {
        onSelectVoidPortal(interactiveGroup.userData.doorIndex, interactiveGroup.userData);
      } else if (interactiveType === 'void-sigil-pad') {
        onSelectVoidSigilPad(interactiveGroup.userData.padIndex, interactiveGroup.userData);
      } else if (interactiveType === 'void-heaven-exit') {
        onSelectVoidHeavenExit(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'void-heaven-guide') {
        onSelectVoidHeavenGuide(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'void-heaven-view') {
        onSelectVoidHeavenView(interactiveGroup.userData.targetView, interactiveGroup.userData);
      } else if (interactiveType === 'island-nav-portal') {
        onSelectIslandNavPortal(interactiveId, interactiveGroup.userData);
      } else if (interactiveType === 'secret-tunnel') {
        const resolvedSecretTarget =
          interactiveGroup.userData.secretTargetId ||
          interactiveGroup.userData.targetId ||
          interactiveId;
        onSelectSecretTunnel(resolvedSecretTarget, interactiveGroup.userData);
      } else if (interactiveType === 'cosmos-rocket-boarding') {
        onSelectRocketBoarding(interactiveId, interactiveGroup.userData);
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
  domElement.addEventListener('touchend', onTouchEnd, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('click', onCaptureGhostClick, true);

  function dispose() {
    clearHover();
    ghostClickGuard = null;
    suppressNextTouchEnd = false;
    window.clearTimeout(touchEndResetTimer);
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('pointermove', onPointerMove);
    domElement.removeEventListener('pointerleave', clearHover);
    domElement.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('click', onCaptureGhostClick, true);
  }

  return {
    clearHover,
    dispose,
  };
}
