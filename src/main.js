/**
 * Entry point Rumah Memori 3D (Tahap 6: Peta Pulau 3D dengan 4 Teritori Tetap,
 * Transisi Pulau <-> Bangunan, Menu Jelajah Publik Hemat Kuota, & Firebase).
 */

import './style.css';
import * as THREE from 'three';
import { ECOSYSTEM_LINKS } from './config/demo-data.js';
import {
  createHouseScene,
  getHouseRooftopProfile,
  getThemeFloor3Profile,
} from './engine/scene.js';
import { createIslandScene } from './engine/island-scene.js';
import {
  DEFAULT_ISLAND_ID,
  getActiveIslandConfig,
  getCosmosPublicBoardMeta,
  getDemoHouseBoardBySlotId,
  getDemoHouseBoardMeta,
  getDimensionPublicBoardMeta,
  getNeighborIslands,
  getNextActiveIsland,
  getPublicFacilityBoardByTerritory,
  getPublicFacilityBoardMeta,
  getSpotPublicBoardMeta,
  getSumatraPublicBoardByHouseModel,
  getSumatraPublicBoardMeta,
  hasCustomPublicBoard,
  isValidActiveIslandId,
  normalizeActiveIslandId,
  resolveCosmosBoardLinks,
  resolveDemoHouseBoardLinks,
  resolveDimensionBoardLinks,
  resolveLandmarkCollectionLinks,
  resolvePublicBoardLinks,
  resolveSpotBoardLinks,
  resolveSumatraBoardLinks,
} from './config/islands.js';
import { createSpotsScene, getSpotConfig, isValidSpotId } from './engine/spots.js';
import {
  createFacilitiesScene,
  getFacilityConfig,
  isValidFacilityId,
  resolveFacilityIdByTerritory,
} from './engine/facility-scenes.js';
import {
  createCosmosScene,
  getCosmosConfig,
  isValidCosmosId,
} from './engine/cosmos-scenes.js';
import {
  createDimensionScene,
  getDimensionConfig,
  getPlateauLayoutById,
  isValidDimensionId,
} from './engine/dimension-scenes.js';
import {
  createInteriorsScene,
  getCinemaVariantConfig,
  getInteriorTemplateForTheme,
  INTERIOR_TEMPLATES,
  isRoomInteriorTemplate,
} from './engine/interiors.js';
import { setupControls } from './engine/controls.js';
import { setupRaycaster } from './engine/raycaster.js';
import { resolveHouseIdentity } from './engine/identity.js';
import {
  getNextTimeMode,
  getTimeModeHudMeta,
  loadSavedTimeMode,
  resolveTimePhase,
  saveTimeMode,
} from './engine/time-cycle.js';
import {
  detectCalendarNorthLandmark,
  loadSavedNorthLandmarkOverride,
  resolveActiveNorthLandmark,
  saveNorthLandmarkOverride,
} from './engine/north-megastructure.js';
import {
  createWeatherAtmosphereVeil,
  getNextWeatherMode,
  getWeatherHudMeta,
  loadSavedWeatherMode,
  resolveEffectiveWeather,
  saveWeatherMode,
} from './engine/weather-system.js';
import { createProceduralAudioEngine } from './engine/ambient-audio.js';
import {
  DEFAULT_THEME_ID,
  getThemeConfig,
  isValidThemeId,
  normalizeThemeId,
} from './engine/themes.js';
import {
  DEFAULT_DEMO_MODERN_PRESET,
  DEFAULT_STANDARD_HOUSE_MODEL,
  getHouseModelConfig,
  getHouseModelsForTheme,
  resolveHouseModel,
} from './config/house-models.js';
import { getTerritoryConfig } from './config/territories.js';
import { getEffectiveRoomPrivacy, getRoomDefinition } from './config/rooms.js';
import { openModalRak, isModalRakOpen } from './ui/modal-rak.js';
import {
  clearSessionBoardMirrors,
  getSessionPrivateLinksMirror,
  getSessionUserPinsMirror,
  hasCustomLocalWingBoard,
  loadLocalWingBoardLinks,
  resetLocalWingBoardLinks,
  saveHouseSlotLinksBatch,
  saveLocalWingBoardLinks,
  savePrivateRoomLinksBatch,
  saveUserPersonalPinsBatch,
  setSessionPrivateLinksMirror,
  setSessionUserPinsMirror,
} from './config/board-batch-ops.js';
import { openModalGerbang, isModalGerbangOpen } from './ui/modal-gerbang.js';
import { openModalTema, isModalTemaOpen } from './ui/modal-tema.js';
import { openModalLangit, isModalLangitOpen } from './ui/modal-langit.js';
import {
  openModalHorizon,
  openModalSpotTheme,
  isModalHorizonOpen,
} from './ui/modal-horizon.js';
import { openModalAdmin, isModalAdminOpen } from './ui/modal-admin.js';
import { openModalNusantara, isModalNusantaraOpen } from './ui/modal-nusantara.js';
import { isModalYoutubeOpen } from './ui/modal-youtube.js';
import { isModalCclEmbedOpen } from './ui/modal-ccl-embed.js';
import { confirmDeleteAction, isModalConfirmOpen } from './ui/modal-confirm.js';
import {
  openModalTreasureJournal,
  openModalTreasureClaim,
  isModalTreasureOpen,
} from './ui/modal-treasure.js';
import {
  openModalJelajah,
  openNeighborIslandModal,
  isModalJelajahOpen,
} from './ui/modal-jelajah.js';
import { initAuthBar, isCreateHouseDialogOpen } from './ui/auth-bar.js';
import {
  addLinkToHouseSlot,
  addLinkToPrivateRoom,
  addPublicFootprint,
  addUserPersonalPin,
  buildFootprintBoardId,
  claimCycleWinner,
  clearPrivateRoomsCache,
  clearUserPinsCache,
  clearUserProfileCache,
  createDemoHouse,
  deleteLinkFromHouseSlot,
  deleteLinkFromPrivateRoom,
  deletePublicFootprintEntry,
  deleteUserPersonalPin,
  ensureLegacyHousePublic,
  fetchHouseBySlug,
  fetchPrivateRoomLinks,
  fetchPublicHouses,
  getCachedFeaturedConfig,
  getCachedPublicHouses,
  getCachedUserPins,
  loadCclCatalogOnce,
  loadFeaturedConfigOnce,
  loadPublicBoardsOnce,
  loadPublicFootprintsOnce,
  loadSystemLimitsOnce,
  loadUserPinsOnce,
  resetPublicBoardLinks,
  sanitizeSlug,
  updateHouseGerbang,
  updateHouseName,
  updateHousePortalHorizon,
  updateHousePortalLangit,
  updateHouseRoomPrivacy,
  updateHouseTheme,
  updatePublicBoardLinks,
} from './config/rumah-store.js';
import {
  CIRCUIT_BREAKER_MESSAGE,
  getCircuitBreakerStatus,
  setActiveAuthUser,
} from './config/limits.js';
import {
  getMountStyleLabel,
  loadTreasureProgress,
  matchesTreasureLocationKey,
  resetTreasureProgress,
  resolveCycleHuntPlan,
  saveTreasureProgress,
} from './config/treasure-engine.js';
import { createPapuaMonumentScene } from './game/papua-monument-scene.js';
import {
  createAnomalyHuntController,
  resolvePlayerLocationContext,
} from './game/anomaly-hunt-state.js';
import { createAnomalyHud, isModalAnomalyOpen } from './game/anomaly-hud.js';
import { createVoidChaseController } from './game/void-chase-state.js';
import {
  createVoidChaseScenes,
  HEAVEN_SUBVIEW_META,
  HELL_DIMENSION_META,
  isLazyHeavenDimension,
  isLazyHellDimension,
} from './game/void-chase-scenes.js';
import { createVoidChaseAudioEngine } from './game/void-chase-audio.js';
import {
  createVoidChaseHud,
  isModalVoidChaseOpen,
} from './game/void-chase-hud.js';
import { createEscapeAtmosphereController } from './game/escape-atmosphere.js';
import { getSecretTunnelNode } from './engine/secret-tunnels.js';
import { getSpotSymbol } from './config/island-symbols.js';

const container = document.getElementById('scene-container');
const authBarContainer = document.getElementById('auth-bar-container');
const houseEmblemEl = document.getElementById('house-emblem');
const houseTitleEl = document.getElementById('house-title');
const houseSubtitleEl = document.getElementById('house-subtitle');
const houseStatusDotEl = document.getElementById('house-status-dot');
const circuitBreakerBannerEl = document.getElementById('circuit-breaker-banner');
const toastBannerEl = document.getElementById('toast-banner');
const hoverHint = document.getElementById('hover-hint');
const controlsHintEl = document.getElementById('controls-hint');

const toggleIslandButton = document.getElementById('btn-toggle-island');
const toggleIslandIcon = document.getElementById('btn-toggle-island-icon');
const toggleIslandLabel = document.getElementById('btn-toggle-island-label');
const openNusantaraButton = document.getElementById('btn-open-nusantara');
const openJelajahButton = document.getElementById('btn-open-jelajah');
const openTreasureButton = document.getElementById('btn-open-treasure');
const treasureBadgeEl = document.getElementById('btn-treasure-badge');
const returnThemeButton = document.getElementById('btn-return-theme');
const returnThemeLabel = document.getElementById('btn-return-theme-label');

const buildingControlsBar = document.getElementById('building-controls-bar');
const islandControlsBar = document.getElementById('island-controls-bar');
const islandRingLeftButton = document.getElementById('btn-island-ring-left');
const islandRingRightButton = document.getElementById('btn-island-ring-right');
const islandNusantaraButton = document.getElementById('btn-island-nusantara');
const resetButton = document.getElementById('btn-reset-pos');
const resetPosLabelEl = document.getElementById('btn-reset-pos-label');
const resetIslandButton = document.getElementById('btn-reset-island');
const resetIslandLabelEl = document.getElementById('btn-reset-island-label');
const buildingZoomInButton = document.getElementById('btn-building-zoom-in');
const buildingZoomOutButton = document.getElementById('btn-building-zoom-out');
const islandZoomInButton = document.getElementById('btn-island-zoom-in');
const islandZoomOutButton = document.getElementById('btn-island-zoom-out');
const toggleViewButton = document.getElementById('btn-toggle-view');
const toggleViewIcon = document.getElementById('btn-toggle-view-icon');
const toggleViewLabel = document.getElementById('btn-toggle-view-label');
const floorDownButton = document.getElementById('btn-floor-down');

const toggleHudButton = document.getElementById('btn-toggle-hud');
const toggleHudIcon = document.getElementById('btn-toggle-hud-icon');
const toggleHudLabel = document.getElementById('btn-toggle-hud-label');
const toggleFullscreenButton = document.getElementById('btn-toggle-fullscreen');
const fullscreenIcon = document.getElementById('btn-fullscreen-icon');
const fullscreenLabel = document.getElementById('btn-fullscreen-label');
const cycleTimeButton = document.getElementById('btn-cycle-time');
const cycleTimeIcon = document.getElementById('btn-cycle-time-icon');
const cycleTimeLabel = document.getElementById('btn-cycle-time-label');
const cycleWeatherButton = document.getElementById('btn-cycle-weather');
const cycleWeatherIcon = document.getElementById('btn-cycle-weather-icon');
const cycleWeatherLabel = document.getElementById('btn-cycle-weather-label');
const toggleAudioButton = document.getElementById('btn-toggle-audio');
const toggleAudioIcon = document.getElementById('btn-toggle-audio-icon');
const toggleAudioLabel = document.getElementById('btn-toggle-audio-label');

// Elemen HUD Mode Game Otomatis (v2.6.1)
const reenterGameHudButton = document.getElementById('btn-reenter-game-hud');
const reenterGameHudLabel = document.getElementById('btn-reenter-game-hud-label');
const gameMapButton = document.getElementById('btn-game-map');
const gameReturnButton = document.getElementById('btn-game-return');
const gameReturnLabel = document.getElementById('btn-game-return-label');
const gameFloorDownButton = document.getElementById('btn-game-floor-down');
const gameAudioButton = document.getElementById('btn-game-audio');
const gameAudioIcon = document.getElementById('btn-game-audio-icon');
const gameStandardButton = document.getElementById('btn-game-standard');
const gameSurrenderButton = document.getElementById('btn-game-surrender');
const gameAdminButton = document.getElementById('btn-game-admin');

// Elemen HUD Minimalis Labirin Bawah Tanah & Kartu Prasasti Dimensi Peristirahatan (v2.9.4)
const labyrinthHudBarEl = document.getElementById('labyrinth-hud-bar');
const labyrinthDepthLabelEl = document.getElementById('labyrinth-depth-label');
const labyrinthSurrenderButton = document.getElementById('btn-labyrinth-surrender');
const restSteleCardEl = document.getElementById('rest-stele-card');
const restSteleEmojiEl = document.getElementById('rest-stele-emoji');
const restSteleRegionEl = document.getElementById('rest-stele-region');
const restSteleTitleEl = document.getElementById('rest-stele-title');
const restStelePoemEl = document.getElementById('rest-stele-poem');
const closeRestSteleButton = document.getElementById('btn-close-rest-stele');

const hudPanels = Array.from(document.querySelectorAll('[data-hud-panel]'));

const ICON_EYE_OPEN =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>';
const ICON_EYE_OFF =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></svg>';
const ICON_FULLSCREEN_ENTER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>';
const ICON_FULLSCREEN_EXIT =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>';

function createLockedModernDemoHouse() {
  const base = createDemoHouse(DEFAULT_DEMO_MODERN_PRESET.themeId);
  return {
    ...base,
    themeId: DEFAULT_DEMO_MODERN_PRESET.themeId,
    houseModel: DEFAULT_DEMO_MODERN_PRESET.houseModel,
    nama: DEFAULT_DEMO_MODERN_PRESET.nama,
    name: DEFAULT_DEMO_MODERN_PRESET.nama,
    wallPattern: DEFAULT_DEMO_MODERN_PRESET.wallPattern,
    fenceColor: DEFAULT_DEMO_MODERN_PRESET.fenceColor,
    tema: {
      ...(base.tema || {}),
      warnaTembok: DEFAULT_DEMO_MODERN_PRESET.warnaTembok,
      warnaLangit: DEFAULT_DEMO_MODERN_PRESET.warnaLangit,
      emblemEmoji: DEFAULT_DEMO_MODERN_PRESET.emblemEmoji,
    },
  };
}

// State aplikasi terpusat
let currentUser = null;
let currentHouse = createLockedModernDemoHouse();
let featuredConfig = getCachedFeaturedConfig();
let treasureProgress = loadTreasureProgress();
let currentHuntPlan = resolveCycleHuntPlan({ publicHouses: [], featuredConfig });
let hasPreloadedPublicCache = false;
let activeStage = 'building'; // 'building' | 'island' | 'spot' | 'interior' | 'facility' | 'cosmos' | 'dimension' | 'papua-monument' | 'void-fortress' | 'void-hell' | 'void-heaven' | 'rest-dimension' | 'basement-labyrinth'
let activeIslandId = DEFAULT_ISLAND_ID; // 'bali' | 'jawa' | 'kalimantan' | 'sulawesi' | 'nusa-tenggara' | 'maluku' | 'sumatra' | 'papua'

// State On-Demand (Lazy-Load) Dimensi Peristirahatan & Labirin Bawah Tanah (v2.9.4 — 0 Biaya DB)
const BASEMENT_LABYRINTH_COOLDOWN_VISITS = 4;
let restDimensionInstance = null;
let restDimensionControls = null;
let restDimensionRaycaster = null;
let restDimensionReturnSnapshot = null;
let restDimensionEnterSeq = 0;

let basementLabyrinthInstance = null;
let basementLabyrinthControls = null;
let basementLabyrinthRaycaster = null;
let basementLabyrinthReturnSnapshot = null;
let basementLabyrinthEnterSeq = 0;
let basementVisitStreak = 0;
let basementLabyrinthCooldown = 0;
let activeSpotId = ''; // '' | 'spot-dermaga' | 'spot-kapal-selam' | 'spot-airship'
let activeFacilityId = ''; // '' | 'bali-sekolah' | 'bali-pasar' | 'bali-balai-latihan' | 'sulawesi-bengkel'
let activeCosmosId = ''; // '' | 'ntt-roket' | 'ntt-planet-alien' | 'ntt-dataran-terbang' | 'ntt-pangkalan-orbit'
let activeDimensionId = ''; // '' | 'maluku-tanah' | 'maluku-air' | 'maluku-api' | 'maluku-angin' | 'maluku-eter'
let activeGameId = ''; // '' | 'papua-monumen'
let activeInteriorContext = null; // Konteks aktif saat berada di stage 'interior'
let activeTerritoryId = 'rumah'; // 'rumah' | 'sekolah' | 'taman' | 'bengkel'
let currentFloorLevel = 1; // 1 | 2 | 3 (Upper Deck 360° pada perahu-laut / Teras Atap 360° pada 7 rumah standar)
let demoThemeOverride = ''; // Terisi bila URL memakai ?demoTema=<themeId> atau ?tema=<themeId>
let demoModelOverride = ''; // Terisi bila URL memakai ?demoModel=<houseModel> atau ?model=<houseModel>
let lastLt2PortalDestKey = ''; // Hindari tujuan berulang berturut-turut pada Portal Jelajah Lt. 2
let returnRouteStack = [];
let isHudHidden = false;
let gameHudMode = false; // State Mode Game Otomatis Super-Lega (mengatur `body.game-hud-mode`)
let hasClosedVictoryModal = false;
let lastReenterPillSig = '';
let isGameHudReady = false;
let toastTimer = null;
let timeCycleMode = loadSavedTimeMode();
let resolvedTimePhase = resolveTimePhase(timeCycleMode);
let northLandmarkOverride = loadSavedNorthLandmarkOverride();
let weatherMode = loadSavedWeatherMode();
let activeWeatherState = resolveEffectiveWeather({ mode: weatherMode });
const weatherVeil = createWeatherAtmosphereVeil();

// State Smart Eco Render Loop (dideklarasikan di atas agar aman dipanggil kapan pun dari syncHouseVisualsAndHUD)
const ECO_IDLE_TIMEOUT_MS = 6000; // Turun ke mode hemat setelah 6 detik tanpa interaksi & kamera diam
const ECO_IDLE_INTERVAL_MS = 110; // ~9 FPS saat idle (cukup halus untuk awan/air/kilau)
const MODAL_POLL_MS = 220;
const clock = new THREE.Clock();
let rafId = 0;
let modalResumeTimer = 0;
let lastInteractionMs = performance.now();
let lastRenderMs = 0;
let forceNextFrame = true;
let wasModalPaused = false;
let lastCamSignature = '';
let isRenderLoopReady = false;

// Mesin Audio Alam & Langkah Kaki Prosedural (Default MATI, patuh Smart Eco Auto-Suspend)
const ambientAudio = createProceduralAudioEngine({
  idleTimeoutMs: ECO_IDLE_TIMEOUT_MS,
  onStateChange: (status) => syncAudioButtonUI(status),
});

function syncTimeButtonUI() {
  if (!cycleTimeButton) return;
  const meta = getTimeModeHudMeta(timeCycleMode, resolvedTimePhase);
  if (cycleTimeIcon) cycleTimeIcon.textContent = meta.icon;
  if (cycleTimeLabel) cycleTimeLabel.textContent = meta.shortLabel;
  cycleTimeButton.title = meta.tooltip;
  cycleTimeButton.setAttribute('aria-label', meta.ariaLabel);

  cycleTimeButton.classList.remove(
    'border-amber-300/35',
    'text-amber-100',
    'border-orange-300/55',
    'text-orange-100',
    'border-indigo-300/55',
    'text-indigo-100'
  );
  if (meta.phase === 'malam') {
    cycleTimeButton.classList.add('border-indigo-300/55', 'text-indigo-100');
  } else if (meta.phase === 'sore') {
    cycleTimeButton.classList.add('border-orange-300/55', 'text-orange-100');
  } else {
    cycleTimeButton.classList.add('border-amber-300/35', 'text-amber-100');
  }
}

function syncWeatherButtonUI(weatherState = activeWeatherState) {
  if (!cycleWeatherButton) return;
  const meta = getWeatherHudMeta(weatherState);
  if (cycleWeatherIcon) cycleWeatherIcon.textContent = meta.icon;
  if (cycleWeatherLabel) cycleWeatherLabel.textContent = meta.shortLabel;
  cycleWeatherButton.title = meta.tooltip;
  cycleWeatherButton.setAttribute('aria-label', meta.ariaLabel);

  cycleWeatherButton.classList.remove(
    'border-sky-300/40',
    'text-sky-100',
    'border-amber-300/45',
    'text-amber-100',
    'border-cyan-300/55',
    'text-cyan-100',
    'border-sky-200/60',
    'text-sky-50',
    'border-orange-300/55',
    'text-orange-100',
    'border-rose-300/40',
    'text-rose-100',
    'border-white/20',
    'text-slate-300'
  );
  meta.accentClass.split(' ').forEach((cls) => {
    if (cls) cycleWeatherButton.classList.add(cls);
  });
}

function syncAudioButtonUI(status = ambientAudio.getStatus()) {
  if (!toggleAudioButton) return;
  const isOn = Boolean(status?.enabled);
  const isAutoPaused = isOn && Boolean(status?.suspended);

  toggleAudioButton.setAttribute('aria-pressed', String(isOn));
  if (toggleAudioIcon) {
    toggleAudioIcon.textContent = isOn ? '🔊' : '🔇';
  }
  if (toggleAudioLabel) {
    toggleAudioLabel.textContent = isOn ? (isAutoPaused ? 'Jeda' : 'Aktif') : 'Mati';
  }
  toggleAudioButton.title = !status?.supported
    ? 'Web Audio API tidak didukung di browser ini'
    : !isOn
      ? 'Audio Prosedural: Mati (klik untuk aktifkan suara alam & langkah kaki)'
      : isAutoPaused
        ? 'Audio Prosedural: Jeda otomatis (Smart Eco Mode — aktif lagi saat bergerak / modal tutup)'
        : 'Audio Prosedural: Aktif (klik untuk matikan suara)';
  toggleAudioButton.setAttribute(
    'aria-label',
    isOn ? 'Matikan audio alam dan langkah kaki' : 'Aktifkan audio alam dan langkah kaki'
  );

  toggleAudioButton.classList.remove(
    'border-white/20',
    'text-slate-200',
    'border-emerald-300/60',
    'text-emerald-100',
    'border-amber-300/45',
    'text-amber-100'
  );
  if (!isOn) {
    toggleAudioButton.classList.add('border-white/20', 'text-slate-200');
  } else if (isAutoPaused) {
    toggleAudioButton.classList.add('border-amber-300/45', 'text-amber-100');
  } else {
    toggleAudioButton.classList.add('border-emerald-300/60', 'text-emerald-100');
  }

  // Sinkronkan juga tombol audio mungil di Bar Navigasi Mode Game
  if (gameAudioButton) {
    gameAudioButton.setAttribute('aria-pressed', String(isOn));
    gameAudioButton.title = toggleAudioButton.title;
    gameAudioButton.setAttribute('aria-label', toggleAudioButton.getAttribute('aria-label') || 'Toggle audio');
    if (gameAudioIcon) {
      gameAudioIcon.textContent = isOn ? '🔊' : '🔇';
    }
    gameAudioButton.classList.remove(
      'border-white/20',
      'text-slate-200',
      'border-emerald-300/60',
      'text-emerald-100',
      'border-amber-300/45',
      'text-amber-100'
    );
    if (!isOn) {
      gameAudioButton.classList.add('border-white/20', 'text-slate-200');
    } else if (isAutoPaused) {
      gameAudioButton.classList.add('border-amber-300/45', 'text-amber-100');
    } else {
      gameAudioButton.classList.add('border-emerald-300/60', 'text-emerald-100');
    }
  }
}

function getActiveStageViewMode() {
  if (activeStage === 'interior') return interiorControls?.getViewMode?.() || 'walk';
  if (activeStage === 'facility') return facilityControls?.getViewMode?.() || 'walk';
  if (activeStage === 'cosmos') return cosmosControls?.getViewMode?.() || 'walk';
  if (activeStage === 'dimension') return dimensionControls?.getViewMode?.() || 'walk';
  if (activeStage === 'papua-monument') return papuaMonumentControls?.getViewMode?.() || 'walk';
  if (activeStage === 'rest-dimension') return restDimensionControls?.getViewMode?.() || 'walk';
  if (activeStage === 'basement-labyrinth') return 'walk';
  if (isVoidArenaStage()) return voidChaseControls?.getViewMode?.() || 'walk';
  if (activeStage === 'spot') return spotControls?.getViewMode?.() || 'walk';
  if (activeStage === 'building') return controls?.getViewMode?.() || 'walk';
  return 'walk';
}

function syncAmbientAudioContext({ isIndoor = false, isTopView } = {}) {
  const effectiveTopView =
    typeof isTopView === 'boolean' ? isTopView : getActiveStageViewMode() === 'drone';
  ambientAudio.setContext({
    stage: activeStage,
    themeId: getActiveThemeId(),
    spotId: activeStage === 'spot' ? activeSpotId : '',
    facilityId: activeStage === 'facility' ? activeFacilityId : '',
    cosmosId: activeStage === 'cosmos' ? activeCosmosId : '',
    dimensionId: activeStage === 'dimension' ? activeDimensionId : '',
    timePhase: resolvedTimePhase,
    isIndoor: Boolean(isIndoor),
    isTopView: effectiveTopView,
  });
}

const isModalOpen = () =>
  isModalRakOpen() ||
  isModalGerbangOpen() ||
  isModalTemaOpen() ||
  isModalLangitOpen() ||
  isModalHorizonOpen() ||
  isModalJelajahOpen() ||
  isModalAdminOpen() ||
  isModalNusantaraOpen() ||
  isModalYoutubeOpen() ||
  isModalCclEmbedOpen() ||
  isModalTreasureOpen() ||
  isModalAnomalyOpen() ||
  isModalVoidChaseOpen() ||
  isModalConfirmOpen() ||
  isCreateHouseDialogOpen();

const getActiveThemeId = () => {
  if (activeStage === 'building') {
    const territoryCfg = getTerritoryConfig(activeTerritoryId);
    if (territoryCfg?.requiredTheme) {
      return normalizeThemeId(territoryCfg.requiredTheme);
    }
  }
  return demoThemeOverride && isValidThemeId(demoThemeOverride)
    ? normalizeThemeId(demoThemeOverride)
    : normalizeThemeId(currentHouse?.themeId);
};

const isCurrentUserAdmin = () => Boolean(getCircuitBreakerStatus(currentUser).isAdmin);

const isBuildingInputBlocked = () => isModalOpen() || activeStage !== 'building';
const isIslandStageActive = () => activeStage === 'island';
const isSpotInputBlocked = () => isModalOpen() || activeStage !== 'spot';
const isInteriorInputBlocked = () => isModalOpen() || activeStage !== 'interior';
const isFacilityInputBlocked = () => isModalOpen() || activeStage !== 'facility';
const isCosmosInputBlocked = () => isModalOpen() || activeStage !== 'cosmos';
const isDimensionInputBlocked = () => isModalOpen() || activeStage !== 'dimension';
const isPapuaMonumentInputBlocked = () => isModalOpen() || activeStage !== 'papua-monument';
const isVoidArenaStage = () =>
  activeStage === 'void-fortress' || activeStage === 'void-hell' || activeStage === 'void-heaven';
const isVoidArenaInputBlocked = () => isModalOpen() || !isVoidArenaStage();
const isRestDimensionStage = () => activeStage === 'rest-dimension';
const isRestDimensionInputBlocked = () => isModalOpen() || activeStage !== 'rest-dimension';
const isBasementLabyrinthStage = () => activeStage === 'basement-labyrinth';
const isBasementLabyrinthInputBlocked = () => isModalOpen() || activeStage !== 'basement-labyrinth';

function hideRestSteleCard() {
  if (!restSteleCardEl) return;
  restSteleCardEl.classList.add('hidden');
}

function showRestSteleCard(stele) {
  if (!restSteleCardEl || !stele) return;
  if (restSteleEmojiEl) restSteleEmojiEl.textContent = stele.emoji || '🪨';
  if (restSteleRegionEl) restSteleRegionEl.textContent = stele.regionTag || 'Prasasti Sunyi';
  if (restSteleTitleEl) restSteleTitleEl.textContent = stele.title || 'Jejak Dunia Memori';
  if (restStelePoemEl) restStelePoemEl.textContent = stele.poem || '';
  restSteleCardEl.classList.remove('hidden');
}

function disposeRestDimension() {
  restDimensionEnterSeq += 1;
  hideRestSteleCard();
  if (restDimensionRaycaster) {
    restDimensionRaycaster.dispose();
    restDimensionRaycaster = null;
  }
  if (restDimensionControls) {
    restDimensionControls.dispose();
    restDimensionControls = null;
  }
  if (restDimensionInstance) {
    restDimensionInstance.dispose();
    restDimensionInstance = null;
  }
  document.body.classList.remove('rest-dimension-mode');
}

function disposeBasementLabyrinth() {
  basementLabyrinthEnterSeq += 1;
  if (basementLabyrinthRaycaster) {
    basementLabyrinthRaycaster.dispose();
    basementLabyrinthRaycaster = null;
  }
  if (basementLabyrinthControls) {
    basementLabyrinthControls.dispose();
    basementLabyrinthControls = null;
  }
  if (basementLabyrinthInstance) {
    basementLabyrinthInstance.dispose();
    basementLabyrinthInstance = null;
  }
  document.body.classList.remove('labyrinth-mode');
  if (labyrinthHudBarEl) {
    labyrinthHudBarEl.classList.add('hidden');
    labyrinthHudBarEl.classList.remove('flex');
  }
}

function updateLabyrinthDepthHud(depth = 1) {
  if (labyrinthDepthLabelEl) {
    labyrinthDepthLabelEl.textContent = `🧱 Labirin Bawah Tanah — Lorong #${Math.max(1, Math.floor(depth))}`;
  }
}

function syncBasementLabyrinthAudioState({ isIdle = false } = {}) {
  if (!basementLabyrinthInstance) return;
  const paused = Boolean(
    document.hidden || isModalOpen() || isIdle || activeStage !== 'basement-labyrinth'
  );
  basementLabyrinthInstance.syncAudio({
    enabled: ambientAudio.isEnabled(),
    paused,
  });
}

function getBasementLabyrinthTriggerChance(streak) {
  const s = Math.max(0, Math.floor(Number(streak) || 0));
  if (s < 3) return 0;
  if (s === 3) return 0.25;
  if (s === 4) return 0.45;
  return 0.65;
}

function resetBasementVisitStreak() {
  basementVisitStreak = 0;
}

const isCurrentUserOwner = () =>
  Boolean(
    currentUser &&
      currentHouse &&
      !currentHouse.isDemo &&
      currentUser.uid === currentHouse.ownerId
  );

const isCurrentHouseFeaturedDemo = () =>
  Boolean(
    currentHouse?.isDemo ||
      currentHouse?.isFeaturedDemo ||
      (featuredConfig?.demoHouseSlug &&
        currentHouse?.slug &&
        sanitizeSlug(currentHouse.slug) === sanitizeSlug(featuredConfig.demoHouseSlug))
  );

const isHybridDemoSlot = (slotId) =>
  isCurrentHouseFeaturedDemo() &&
  (slotId === 'papan-taman' || slotId === 'rak-utama' || slotId === 'lantai2-publik');

function syncCircuitBreakerBanner() {
  if (!circuitBreakerBannerEl) return;
  const status = getCircuitBreakerStatus(currentUser);
  if (!status.globalTripped) {
    circuitBreakerBannerEl.classList.add('hidden');
    circuitBreakerBannerEl.classList.remove('flex');
    return;
  }

  circuitBreakerBannerEl.textContent = status.isAdmin
    ? '🛡️ Circuit Breaker Global AKTIF (Non-Admin Ditahan • Akses Admin Tetap Penuh)'
    : `🛡️ ${CIRCUIT_BREAKER_MESSAGE}`;
  circuitBreakerBannerEl.classList.remove('hidden');
  circuitBreakerBannerEl.classList.add('flex');
}

function showToast(message, tone = 'info', options = null) {
  if (!toastBannerEl || !message) return;

  window.clearTimeout(toastTimer);
  const hasAction = Boolean(options?.actionLabel && typeof options?.onAction === 'function');
  toastBannerEl.innerHTML = '';

  if (hasAction) {
    toastBannerEl.classList.remove('pointer-events-none');
    toastBannerEl.classList.add('pointer-events-auto', 'inline-flex', 'flex-wrap', 'items-center', 'justify-center', 'gap-2');
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.textContent = options.actionLabel;
    actionBtn.className =
      'cursor-pointer rounded-lg border border-sky-300/60 bg-sky-500/25 px-2.5 py-0.5 text-[11px] font-bold text-sky-100 transition hover:bg-sky-400/35 hover:text-white active:scale-95';
    actionBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toastBannerEl.classList.add('hidden');
      toastBannerEl.classList.add('pointer-events-none');
      toastBannerEl.classList.remove('pointer-events-auto');
      options.onAction();
    });
    toastBannerEl.appendChild(msgSpan);
    toastBannerEl.appendChild(actionBtn);
  } else {
    toastBannerEl.classList.add('pointer-events-none');
    toastBannerEl.classList.remove('pointer-events-auto', 'inline-flex', 'flex-wrap', 'items-center', 'justify-center', 'gap-2');
    toastBannerEl.textContent = message;
  }

  toastBannerEl.classList.remove(
    'hidden',
    'border-white/20',
    'border-emerald-400/60',
    'border-rose-400/60',
    'text-slate-100',
    'text-emerald-200',
    'text-rose-200'
  );

  if (tone === 'success') {
    toastBannerEl.classList.add('border-emerald-400/60', 'text-emerald-200');
  } else if (tone === 'error') {
    toastBannerEl.classList.add('border-rose-400/60', 'text-rose-200');
  } else {
    toastBannerEl.classList.add('border-white/20', 'text-slate-100');
  }

  const durationMs = Number(options?.durationMs) > 0 ? Number(options.durationMs) : hasAction ? 6400 : 3600;
  toastTimer = window.setTimeout(() => {
    toastBannerEl.classList.add('hidden');
    toastBannerEl.classList.add('pointer-events-none');
    toastBannerEl.classList.remove('pointer-events-auto');
  }, durationMs);
}

function setHoverHintText(text) {
  if (!hoverHint) return;
  if (text) {
    hoverHint.textContent = text;
    hoverHint.classList.remove('hidden');
  } else {
    hoverHint.classList.add('hidden');
  }
}

// 1. Inisialisasi Scene Bangunan (1 WebGLRenderer bersama)
const {
  scene: buildingScene,
  camera: buildingCamera,
  renderer,
  atmosphereHandles: buildingAtmosphereHandles,
  walkableObjects,
  obstacleObjects,
  interactiveObjects,
  tapMarker,
  setPlayerPionPosition,
  spawnStepTrail,
  clearStepTrail,
  updateCelestialLabels,
  updateHorizonLabels,
  updateRoomDoors,
  applyHouseTheme,
  resetThemeForIsland,
  setTopViewMode,
  getMuralStatus,
  getFenceImageStatus,
  setTreasureDisplay: setBuildingTreasureDisplay,
  setAnomalyDisplay: setBuildingAnomalyDisplay,
  getAnomalyWorldPosition: getBuildingAnomalyWorldPosition,
  setYantraDisplay: setBuildingYantraDisplay,
  getYantraWorldPosition: getBuildingYantraWorldPosition,
  setIslandNavPortals: setBuildingIslandNavPortals,
  setNorthLandmark: setBuildingNorthLandmark,
  setWeatherEffect: setBuildingWeatherEffect,
  setAmbientPaused: setBuildingAmbientPaused,
  toggleBalloonBurnerMode,
  updateVisuals: updateBuildingVisuals,
} = createHouseScene(container);

function openJelajahModal() {
  openModalJelajah({
    currentSlug: currentHouse.isDemo ? '' : currentHouse.slug,
    featuredConfig,
    onVisitHouse(slug) {
      navigateToHouseSlug(slug);
    },
  });
}

function buildPersonalPinsModalBindings() {
  const uid = currentUser?.uid;
  return {
    currentUser,
    initialPersonalPins: getSessionUserPinsMirror(uid) ?? getCachedUserPins(uid),
    loadPersonalPins: async () => {
      const mirrored = getSessionUserPinsMirror(uid);
      if (mirrored !== null) return mirrored;
      const loaded = await loadUserPinsOnce(currentUser);
      setSessionUserPinsMirror(uid, loaded);
      return loaded;
    },
    async onAddPersonalPin(pinPayload) {
      const updated = await addUserPersonalPin(currentUser, pinPayload);
      setSessionUserPinsMirror(uid, updated);
      return updated;
    },
    async onDeletePersonalPin(pinId) {
      const updated = await deleteUserPersonalPin(currentUser, pinId);
      setSessionUserPinsMirror(uid, updated);
      return updated;
    },
    async onSavePinsBatch(nextAllPins) {
      return saveUserPersonalPinsBatch(currentUser, nextAllPins);
    },
  };
}

function buildFacilityBoardAdapter(boardKey, labelName, landmark = null, { entityLabel = 'Fasilitas' } = {}) {
  if (!boardKey) return null;
  return {
    boardKey,
    entityLabel,
    isAdmin: isCurrentUserAdmin(),
    isCustomized: hasCustomPublicBoard(boardKey),
    resolveLinks: () =>
      getDemoHouseBoardMeta(boardKey)
        ? resolveDemoHouseBoardLinks(boardKey)
        : getSpotPublicBoardMeta(boardKey)
          ? resolveSpotBoardLinks(boardKey)
          : getCosmosPublicBoardMeta(boardKey)
            ? resolveCosmosBoardLinks(boardKey)
            : getDimensionPublicBoardMeta(boardKey)
              ? resolveDimensionBoardLinks(boardKey)
              : getSumatraPublicBoardMeta(boardKey)
                ? resolveSumatraBoardLinks(boardKey)
                : resolveLandmarkCollectionLinks(landmark, { boardKey }),
    async onSaveLinks(key, nextLinks) {
      await updatePublicBoardLinks(key, nextLinks, currentUser);
      const demoMeta = getDemoHouseBoardMeta(key);
      if (demoMeta && isCurrentHouseFeaturedDemo()) {
        currentHouse = {
          ...currentHouse,
          slots: {
            ...(currentHouse.slots || {}),
            [demoMeta.slotId]: resolveDemoHouseBoardLinks(demoMeta.boardKey),
          },
        };
      }
      const sumatraMeta = getSumatraPublicBoardMeta(key);
      if (sumatraMeta && currentHouse?.isDemo && currentHouse.houseModel === sumatraMeta.houseModel) {
        currentHouse = {
          ...currentHouse,
          slots: {
            ...(currentHouse.slots || {}),
            'papan-taman': resolveSumatraBoardLinks(sumatraMeta.boardKey),
          },
        };
      }
      showToast(`✅ Tautan ${labelName} disimpan ke system_config/public_boards.`, 'success');
    },
    async onResetLinks(key) {
      await resetPublicBoardLinks(key, currentUser);
      const demoMeta = getDemoHouseBoardMeta(key);
      if (demoMeta && isCurrentHouseFeaturedDemo()) {
        currentHouse = {
          ...currentHouse,
          slots: {
            ...(currentHouse.slots || {}),
            [demoMeta.slotId]: resolveDemoHouseBoardLinks(demoMeta.boardKey),
          },
        };
      }
      const sumatraMeta = getSumatraPublicBoardMeta(key);
      if (sumatraMeta && currentHouse?.isDemo && currentHouse.houseModel === sumatraMeta.houseModel) {
        currentHouse = {
          ...currentHouse,
          slots: {
            ...(currentHouse.slots || {}),
            'papan-taman': resolveSumatraBoardLinks(sumatraMeta.boardKey),
          },
        };
      }
      showToast(`↺ Tautan ${labelName} dikembalikan ke daftar bawaan.`, 'info');
    },
  };
}

function openDemoHouseBoardModal(demoBoard, { initialTab = 'house' } = {}) {
  if (!demoBoard) return;
  const resolvedLinks = resolveDemoHouseBoardLinks(demoBoard.boardKey);
  const footprintBoardId = demoBoard.footprintBoardId || 'house-demo';
  const virtualDemoHouse = {
    id: 'demo',
    slug: 'demo',
    nama: 'Rumah Demo (Ekosistem)',
    name: 'Rumah Demo (Ekosistem)',
    isDemo: true,
    isPublic: true,
    ownerName: 'Rumah Memori 3D',
    slots: { [demoBoard.slotId]: resolvedLinks },
  };

  openModalRak({
    slotId: demoBoard.slotId,
    house: virtualDemoHouse,
    isOwner: false,
    isSpotBoard: false,
    isCollectionBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Rumah Demo (${demoBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Rumah Demo Publik • Gunakan tab Tautan, Pin Saya & Jejak Publik',
    featuredConfig,
    isHybridDemoBoard: demoBoard.slotId === 'papan-taman',
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    facilityBoard: buildFacilityBoardAdapter(demoBoard.boardKey, demoBoard.name, null, {
      entityLabel: 'Rumah Demo',
    }),
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    slotMetaOverride: {
      name: `${demoBoard.emoji} ${demoBoard.name}`,
      location: demoBoard.location,
      accentClass: demoBoard.accentClass,
      description: demoBoard.description,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function openIslandCollectionBoardModal(landmark, islandCfg, { initialTab = 'house' } = {}) {
  if (!landmark || !islandCfg) return;
  const boardKey = landmark.boardKey || `${islandCfg.id}-${landmark.id}`;
  const links = resolveLandmarkCollectionLinks(landmark, { boardKey });
  const virtualSlug = `pulau-${islandCfg.id}`;
  const footprintBoardId = buildFootprintBoardId({ facilityKey: boardKey });
  const virtualIslandHouse = {
    id: virtualSlug,
    slug: virtualSlug,
    nama: islandCfg.name,
    name: islandCfg.name,
    isDemo: true,
    isPublic: true,
    ownerName: islandCfg.name,
    slots: { [landmark.id]: links },
  };

  openModalRak({
    slotId: landmark.id,
    house: virtualIslandHouse,
    isOwner: false,
    isSpotBoard: false,
    isCollectionBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Fasilitas Publik (${boardKey}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Fasilitas Publik Nusantara (Hemat Kuota) • Gunakan tab Pin Saya & Jejak Publik',
    featuredConfig,
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    facilityBoard: buildFacilityBoardAdapter(boardKey, landmark.name, landmark),
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    slotMetaOverride: {
      name: `${landmark.emoji} ${landmark.name}`,
      location: `${islandCfg.name} • ${landmark.direction}`,
      accentClass:
        landmark.boardAccentClass || 'bg-sky-500/15 text-sky-200 border-sky-400/35',
      description: landmark.description || landmark.subtitle,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function openCosmosBoardModal(cosmosBoard, { initialTab = 'house' } = {}) {
  if (!cosmosBoard) return;
  const resolvedLinks = resolveCosmosBoardLinks(cosmosBoard.cosmosId);
  const footprintBoardId =
    cosmosBoard.footprintBoardId || buildFootprintBoardId({ facilityKey: cosmosBoard.boardKey });
  const virtualCosmosHouse = {
    id: cosmosBoard.cosmosId,
    slug: cosmosBoard.cosmosId,
    nama: cosmosBoard.shortName || cosmosBoard.name,
    name: cosmosBoard.shortName || cosmosBoard.name,
    isDemo: true,
    isPublic: true,
    ownerName: 'Kepulauan Nusa Tenggara',
    slots: { [cosmosBoard.cosmosId]: resolvedLinks },
  };

  openModalRak({
    slotId: cosmosBoard.cosmosId,
    house: virtualCosmosHouse,
    isOwner: false,
    isSpotBoard: false,
    isCollectionBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Dunia Kosmos NTT (${cosmosBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Dunia Kosmos Publik Nusantara • Gunakan tab Tautan, Pin Saya & Jejak Publik',
    featuredConfig,
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    facilityBoard: buildFacilityBoardAdapter(cosmosBoard.boardKey, cosmosBoard.name, null, {
      entityLabel: 'Dunia Kosmos NTT',
    }),
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    slotMetaOverride: {
      name: `${cosmosBoard.emoji} ${cosmosBoard.name}`,
      location: cosmosBoard.location,
      accentClass: cosmosBoard.accentClass,
      description: cosmosBoard.description,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function openDimensionBoardModal(dimBoard, { initialTab = 'house' } = {}) {
  if (!dimBoard) return;
  const resolvedLinks = resolveDimensionBoardLinks(dimBoard.dimensionId);
  const footprintBoardId =
    dimBoard.footprintBoardId || buildFootprintBoardId({ facilityKey: dimBoard.boardKey });
  const virtualDimHouse = {
    id: dimBoard.dimensionId,
    slug: dimBoard.dimensionId,
    nama: dimBoard.shortName || dimBoard.name,
    name: dimBoard.shortName || dimBoard.name,
    isDemo: true,
    isPublic: true,
    ownerName: 'Pulau Maluku • Panca Dimensi',
    slots: { [dimBoard.dimensionId]: resolvedLinks },
  };

  openModalRak({
    slotId: dimBoard.dimensionId,
    house: virtualDimHouse,
    isOwner: false,
    isSpotBoard: false,
    isCollectionBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Panca Dimensi Maluku (${dimBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Dimensi Elemen Publik Pulau Maluku • Gunakan tab Tautan, Pin Saya & Jejak Publik',
    featuredConfig,
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    facilityBoard: buildFacilityBoardAdapter(dimBoard.boardKey, dimBoard.name, null, {
      entityLabel: 'Panca Dimensi Maluku',
    }),
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    slotMetaOverride: {
      name: `${dimBoard.emoji} ${dimBoard.name}`,
      location: dimBoard.location,
      accentClass: dimBoard.accentClass,
      description: dimBoard.description,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function openSumatraBoardModal(sumatraBoard, { initialTab = 'house' } = {}) {
  if (!sumatraBoard) return;
  const resolvedLinks = resolveSumatraBoardLinks(sumatraBoard.boardKey);
  const footprintBoardId =
    sumatraBoard.footprintBoardId || buildFootprintBoardId({ facilityKey: sumatraBoard.boardKey });
  const virtualSumatraHouse = {
    id: sumatraBoard.boardKey,
    slug: sumatraBoard.boardKey,
    nama: sumatraBoard.shortName || sumatraBoard.name,
    name: sumatraBoard.shortName || sumatraBoard.name,
    isDemo: true,
    isPublic: true,
    ownerName: 'Pulau Sumatra • Showcase Rumah Memori',
    slots: { 'papan-taman': resolvedLinks },
  };

  openModalRak({
    slotId: 'papan-taman',
    house: virtualSumatraHouse,
    isOwner: false,
    isSpotBoard: false,
    isCollectionBoard: true,
    isHybridDemoBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Showcase Sumatra (${sumatraBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Papan Publik Showcase Sumatra • Gunakan tab Tautan, Pin Saya & Jejak Publik',
    featuredConfig,
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    facilityBoard: buildFacilityBoardAdapter(sumatraBoard.boardKey, sumatraBoard.name, null, {
      entityLabel: 'Showcase Sumatra',
    }),
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    slotMetaOverride: {
      name: `${sumatraBoard.emoji} ${sumatraBoard.name}`,
      location: sumatraBoard.location,
      accentClass: sumatraBoard.accentClass,
      description: sumatraBoard.description,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function openPublicFacilityBoardByKey(boardKey, { initialTab = 'house' } = {}) {
  const demoMeta = getDemoHouseBoardMeta(boardKey);
  if (demoMeta) {
    openDemoHouseBoardModal(demoMeta, { initialTab });
    return;
  }
  const spotMeta = getSpotPublicBoardMeta(boardKey);
  if (spotMeta) {
    openSpotPinBoardModal(spotMeta.spotId, { initialTab });
    return;
  }
  const cosmosMeta = getCosmosPublicBoardMeta(boardKey);
  if (cosmosMeta) {
    openCosmosBoardModal(cosmosMeta, { initialTab });
    return;
  }
  const dimMeta = getDimensionPublicBoardMeta(boardKey);
  if (dimMeta) {
    openDimensionBoardModal(dimMeta, { initialTab });
    return;
  }
  const sumatraMeta = getSumatraPublicBoardMeta(boardKey);
  if (sumatraMeta) {
    openSumatraBoardModal(sumatraMeta, { initialTab });
    return;
  }
  const meta = getPublicFacilityBoardMeta(boardKey);
  if (!meta?.landmark || !meta?.island) {
    showToast('Fasilitas publik tidak ditemukan.', 'error');
    return;
  }
  openIslandCollectionBoardModal(meta.landmark, meta.island, { initialTab });
}

function handleSelectTransitPortal(data) {
  const target = String(data?.transitTarget || 'nusantara').trim().toLowerCase();
  if (target === 'nusantara') {
    openNusantaraModal();
    return;
  }
  if (isValidCosmosId(target)) {
    navigateToCosmos(target, { pushReturnHistory: true });
    return;
  }
  if (isValidSpotId(target)) {
    navigateToSpot(target, { pushReturnHistory: true });
    return;
  }
  openNusantaraModal();
}

function handleSelectNeighborIsland(neighbor) {
  if (!neighbor?.id) return;
  if (neighbor.status === 'active') {
    navigateToIsland(neighbor.id, { pushReturnHistory: false });
    return;
  }
  const direction = neighbor.direction === 'prev' ? 'prev' : 'next';
  const nextActiveIsland = getNextActiveIsland(neighbor.id, direction);
  openNeighborIslandModal({
    neighbor,
    nextActiveIsland,
    onEnterIsland(targetId) {
      navigateToIsland(targetId, { pushReturnHistory: false });
    },
    onOpenNusantara: openNusantaraModal,
    onOpenJelajah: openJelajahModal,
  });
}

function handleSelectIslandLandmark(landmark, islandCfg, { fromModal = false } = {}) {
  if (!landmark?.action) return;
  const resolvedIsland = islandCfg || getActiveIslandConfig(activeIslandId);
  const { action } = landmark;

  if (action.type === 'papua-monument') {
    navigateToPapuaMonument({ pushReturnHistory: true });
    return;
  }

  if (action.type === 'papua-locked') {
    const snap = anomalyHunt.getSnapshot();
    if (action.lockKind === 'void-hunter') {
      if (snap.isVoidGateUnlocked) {
        startOrEnterVoidFortress({ resetRun: !voidChase.getSnapshot().active });
      } else if (snap.isStage2Treasure) {
        showToast(
          '🗺️ 13/13 Benda Anomali terkumpul! Selesaikan Tahap 2 (klaim Peti Harta Karun) untuk membangunkan Void Hunter & membuka Gerbang Benteng.',
          'info'
        );
      } else {
        showToast(
          `🔒 Gerbang Benteng Void Hunter terkunci — kumpulkan 13 Benda Anomali (${snap.foundCount}/13) lalu klaim Peti Harta Karun di Tahap 2 untuk membukanya.`,
          'info'
        );
      }
      return;
    }
    if (action.lockKind === 'neraka') {
      showToast(
        '🔥 Dimensi Neraka — Labirin Bara terkunci & tidak dapat dikunjungi langsung; dimensi ini hanya terbuka secara tak terduga di dalam pelarian Void Hunter.',
        'info'
      );
      return;
    }
    if (action.lockKind === 'surga') {
      showToast(
        '✨ Dimensi Surga — Suaka Cahaya terkunci & tidak dapat dikunjungi langsung; dimensi ini hanya terbuka secara kebetulan sebagai jalan terang di dalam permainan Void Hunter.',
        'info'
      );
      return;
    }
    showToast('🔒 Wilayah game ini masih bersegel.', 'info');
    return;
  }

  if (action.type === 'house-showcase') {
    const targetTheme = normalizeThemeId(action.themeId || DEFAULT_THEME_ID);
    const targetModel = resolveHouseModel(targetTheme, action.houseModel || '');
    navigateToDemoModel(targetTheme, targetModel, {
      pushReturnHistory: true,
      originIslandId: resolvedIsland?.id || '',
    });
    return;
  }

  if (action.type === 'dimension' && isValidDimensionId(action.dimensionId)) {
    navigateToDimension(action.dimensionId, { pushReturnHistory: true });
    return;
  }

  if (action.type === 'cosmos' && isValidCosmosId(action.cosmosId)) {
    navigateToCosmos(action.cosmosId, { pushReturnHistory: true });
    return;
  }

  if (action.type === 'facility' && isValidFacilityId(action.facilityId)) {
    navigateToFacility(action.facilityId, { pushReturnHistory: true });
    return;
  }

  if (action.type === 'territory') {
    const targetTerritoryId = action.territoryId || 'rumah';
    const mappedFacilityId = resolveFacilityIdByTerritory(targetTerritoryId);
    if (mappedFacilityId) {
      navigateToFacility(mappedFacilityId, { pushReturnHistory: true });
      return;
    }
    if (targetTerritoryId === 'rumah') {
      if (activeStage === 'spot' || activeStage === 'facility' || activeStage === 'cosmos') {
        if (
          !currentHouse.isDemo &&
          currentHouse.slug &&
          normalizeThemeId(currentHouse.themeId) === DEFAULT_THEME_ID
        ) {
          navigateToHouseSlug(currentHouse.slug, { pushReturnHistory: true });
          return;
        }
        navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: true });
        return;
      }
      if (getActiveThemeId() !== DEFAULT_THEME_ID) {
        navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: true });
        return;
      }
      if (currentHouse.isDemo && !demoThemeOverride && featuredConfig?.demoHouseSlug) {
        navigateToHouseSlug('', { pushReturnHistory: false });
        return;
      }
    } else if (landmark.requiredTheme === 'standar') {
      // Pastikan wilayah daratan (Sekolah, Pasar) tidak pernah mewarisi tema laut/langit/gua
      if (demoThemeOverride && demoThemeOverride !== DEFAULT_THEME_ID) {
        demoThemeOverride = '';
        demoModelOverride = '';
      }
    }
    enterTerritory(targetTerritoryId);
    return;
  }

  if (action.type === 'theme-picker') {
    openModalSpotTheme({
      themeId: action.themeId || DEFAULT_THEME_ID,
      spotTitle: resolvedIsland.name,
      spotEmoji: resolvedIsland.emoji,
      originLabel: landmark.name,
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
    });
    return;
  }

  if (action.type === 'spot') {
    navigateToSpot(action.spotId, { pushReturnHistory: true });
    return;
  }

  if (landmark.interior?.templateId === 'interior-cinema') {
    enterLandmarkInterior(landmark, resolvedIsland);
    return;
  }

  if (action.type === 'collection-board') {
    openIslandCollectionBoardModal(landmark, resolvedIsland);
    return;
  }

  if (action.type === 'nusantara-port') {
    navigateToSpot(action.spotId || action.fallbackSpotId || 'spot-dermaga', {
      pushReturnHistory: true,
    });
  }
}

function openNusantaraModal() {
  const gameSnap = anomalyHunt.getSnapshot();
  openModalNusantara({
    isOnIslandStage: activeStage === 'island',
    activeIslandId,
    activeThemeId: getActiveThemeId(),
    activeHouseModel: currentHouse?.isDemo ? currentHouse.houseModel || '' : '',
    activeSpotId: activeStage === 'spot' ? activeSpotId : '',
    activeFacilityId: activeStage === 'facility' ? activeFacilityId : '',
    activeCosmosId: activeStage === 'cosmos' ? activeCosmosId : '',
    activeDimensionId: activeStage === 'dimension' ? activeDimensionId : '',
    activeGameId: activeStage === 'papua-monument' ? activeGameId : '',
    anomalyFoundCount: gameSnap.foundCount,
    gameStage: gameSnap.stage,
    onEnterIsland(islandId) {
      navigateToIsland(islandId, { pushReturnHistory: activeStage !== 'island' });
    },
    onSelectIslandLandmark(landmark, islandCfg) {
      handleSelectIslandLandmark(landmark, islandCfg, { fromModal: true });
    },
  });
}

// 2. Inisialisasi Scene Peta Pulau 3D Dinamis (4 Pulau Aktif × maks. 4 Konsep + 2 Pulau Tetangga)
const island = createIslandScene({
  domElement: renderer.domElement,
  isActive: isIslandStageActive,
  isBlockedByUI: isModalOpen,
  onSelectLandmark(landmark, islandCfg) {
    handleSelectIslandLandmark(landmark, islandCfg, { fromModal: false });
  },
  onSelectNeighborIsland(neighbor) {
    handleSelectNeighborIsland(neighbor);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik untuk jelajah: ${label}` : null);
  },
});

// 2b. Inisialisasi Scene Terisolasi untuk 3 Spot Persinggahan 3D (0 Biaya DB, berbagi renderer)
const spots = createSpotsScene();

// 2c. Inisialisasi Scene Terisolasi untuk Interior Modular 3D (Kamar Tidur & Cinema/Arcade, 0 Biaya DB)
const interiors = createInteriorsScene();

// 2d. Inisialisasi Scene Terisolasi untuk 4 Fasilitas Publik Skala Penuh (0 Biaya DB, berbagi renderer)
const facilities = createFacilitiesScene();

// 2e. Inisialisasi Scene Terisolasi untuk 4 Dunia Kosmos & Dataran Terbang NTT (0 Biaya DB, berbagi renderer)
const cosmos = createCosmosScene();

// 2f. Inisialisasi Scene Terisolasi untuk 5 Dimensi Elemen Pulau Maluku (0 Biaya DB, berbagi renderer)
const dimensions = createDimensionScene();

// 2g. Inisialisasi Scene Terisolasi untuk Plaza Monumen Papua & Mesin Portabel Game 3 Tahap (`src/game/`, 0 DB)
const papuaMonument = createPapuaMonumentScene();
const anomalyHunt = createAnomalyHuntController({
  onChange() {
    syncAnomalyHuntVisuals();
  },
});
const anomalyHud = createAnomalyHud({
  onOpenStatus() {
    const snap = anomalyHunt.getSnapshot();
    const signal = computeCurrentLocalSignal();
    anomalyHud.openStatusModal(snap, signal, {
      fromMonument: activeStage === 'papua-monument',
      treasureHint: getActiveTreasureStageTarget(),
    });
  },
  onStartHunt() {
    anomalyHunt.startHunt();
    syncTreasureState();
    showToast(
      '🔮 Permainan 3 Tahap aktif! 25 Benda Anomali tersebar di luar & dalam ruangan — kumpulkan 13 buah.',
      'success'
    );
  },
  async onResetHunt() {
    if (isGameSessionActive()) {
      const confirmed = await confirmDeleteAction({
        title: 'Reset Siklus Permainan ke 0/13?',
        itemLabel: 'Progres Permainan 3 Tahap',
        message:
          'Yakin ingin mereset permainan kembali ke awal (0/13)? Progres anomali/tahap saat ini akan dibersihkan dan tampilan kembali ke Mode Standar.',
        confirmText: '↺ Ya, Reset ke 0/13',
        cancelText: 'Lanjut Main',
        tone: 'warning',
      });
      if (!confirmed) return;
    }
    const wasInVoidArena = isVoidArenaStage();
    if (voidChase.getSnapshot().active) {
      voidChase.surrenderAndStop();
      voidChaseAudio.stopAll();
      voidChaseHud.clearAllVisuals();
      voidChaseScenes.hideAll();
      escapeAtmosphere.restoreAll();
    }
    hasClosedVictoryModal = false;
    anomalyHunt.resetHunt();
    treasureProgress = resetTreasureProgress();
    setGameHudMode(false);
    if (wasInVoidArena) {
      navigateToIsland('papua', { pushReturnHistory: false });
    }
    syncTreasureState();
    showToast(
      '↺ Siklus 3 Tahap direset bersih ke 0/13 — kembali ke Mode Standar.',
      'info'
    );
  },
  async onExitHunt() {
    if (isGameSessionActive()) {
      const confirmed = await confirmDeleteAction({
        title: 'Keluar dari Mode Permainan?',
        itemLabel: 'Siklus Eksplorasi Game Panjang',
        message:
          'Yakin ingin keluar dari Mode Game dan kembali ke mode jelajah normal? Seluruh prop & HUD 3 Benda Harta Karun dan Void Hunter akan dibersihkan (Benda Anomali tetap tersedia untuk memulai lagi).',
        confirmText: '✖ Ya, Keluar Game',
        cancelText: 'Lanjut Main',
        tone: 'warning',
      });
      if (!confirmed) return;
    }
    exitToDefaultNormalMode({
      returnToPapuaIfInArena: true,
      toastMessage:
        '✖ Keluar dari Mode Game — 3 Benda Harta Karun disembunyikan total, kembali ke Mode Normal.',
    });
  },
  onGoPapuaMonument() {
    navigateToPapuaMonument({ pushReturnHistory: true });
  },
  onGoPapuaIsland() {
    navigateToIsland('papua', { pushReturnHistory: activeStage !== 'island' });
  },
  onEnterVoidFortress() {
    startOrEnterVoidFortress({ resetRun: true });
  },
  onOpenTreasureJournal() {
    openTreasureJournalModal();
  },
});
if (anomalyHud.badgeElement && !hudPanels.includes(anomalyHud.badgeElement)) {
  hudPanels.push(anomalyHud.badgeElement);
}

// 2h. Mesin Portabel Tahap 3 Final — Void Hunter, Dimensi Neraka/Surga, 3 Suaka Yantra (v2.6, 0 DB, 0% beban saat nonaktif)
// Catatan v2.6.2: Peta 3D Pulau (`island`) & interior sengaja dikecualikan agar 100% netral di semua sisa nyawa!
const escapeAtmosphere = createEscapeAtmosphereController({
  scenes: {
    building: buildingAtmosphereHandles,
    facility: facilities.atmosphereHandles,
    spot: spots.atmosphereHandles,
    cosmos: cosmos.atmosphereHandles,
    dimension: dimensions.atmosphereHandles,
    'papua-monument': papuaMonument.atmosphereHandles,
  },
});
const voidChaseScenes = createVoidChaseScenes();
const voidChaseAudio = createVoidChaseAudioEngine();
const voidChase = createVoidChaseController({
  onChange() {
    syncVoidChaseVisuals();
  },
});
const voidChaseHud = createVoidChaseHud({
  onClaimSpotlight27h() {
    hasClosedVictoryModal = true;
    escapeAtmosphere.restoreAll();
    setGameHudMode(false);
    openSpotlight27hClaimModal();
  },
  onReplayOrExplore() {
    exitToDefaultNormalMode({
      returnToPapuaIfInArena: true,
      toastMessage:
        '✨ Kembali ke jelajah normal Mode Standar — 3 Benda Harta Karun disembunyikan total.',
    });
  },
  onVictoryModalClosed() {
    hasClosedVictoryModal = true;
    escapeAtmosphere.restoreAll();
    setGameHudMode(false);
    syncTreasureState();
  },
  onReturnSafeAfterGameOver() {
    exitToDefaultNormalMode({
      returnToPapuaIfInArena: false,
      toastMessage: '🏝️ Kembali ke Pulau Papua (Mode Normal — Benda Anomali siap memulai siklus baru).',
    });
    navigateToIsland('papua', { pushReturnHistory: false });
  },
});
if (voidChaseHud.hudElement && !hudPanels.includes(voidChaseHud.hudElement)) {
  hudPanels.push(voidChaseHud.hudElement);
}
if (voidChaseHud.introElement && !hudPanels.includes(voidChaseHud.introElement)) {
  hudPanels.push(voidChaseHud.introElement);
}

isGameHudReady = true;

function formatBriefTimerMMSS(sec) {
  const clamped = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Mengembalikan `true` saat permainan sedang aktif berjalan (Tahap 1 >= 1/13, Tahap 2,
 * Gerbang Void Hunter terbuka sebelum menang, atau Tahap 3 aktif).
 * Mengembalikan `false` saat *idle* (`0/13`), dismissed, Game Over, atau selesai menang.
 */
function isGameSessionActive() {
  if (!isGameHudReady) return false;
  const vcSnap = voidChase.getSnapshot();
  if (vcSnap.active) return true;
  const ahSnap = anomalyHunt.getSnapshot();
  if (ahSnap.dismissed) return false;
  if (vcSnap.phase === 'victory' && hasClosedVictoryModal) return false;
  return (
    ahSnap.foundCount >= 1 ||
    ahSnap.stage === 'treasure_hunt' ||
    ahSnap.stage === 'void_gate_unlocked'
  );
}

function isStage2TreasureActive() {
  if (!isGameHudReady) return false;
  const vcSnap = voidChase.getSnapshot();
  if (vcSnap.active) return false;
  const ahSnap = anomalyHunt.getSnapshot();
  return !ahSnap.dismissed && ahSnap.stage === 'treasure_hunt';
}

function getActiveTreasureStageTarget() {
  if (!currentHuntPlan) return null;
  const st = Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0));
  if (st === 0) return currentHuntPlan.stage1 || null;
  if (st === 1) return currentHuntPlan.stage2 || null;
  if (st === 2) return currentHuntPlan.stage3 || null;
  return null;
}

/**
 * Mengembalikan game ke Mode Normal (Game Mode OFF):
 * - Benda Anomali TETAP tampil di dunia normal (`stage: 'anomalies', foundCount: 0, dismissed: false`)
 *   sebagai pemicu masuk Mode Game saat diklik.
 * - Perburuan 3 Benda Harta Karun & Void Hunter dibersihkan & disembunyikan 100%.
 */
let voidArenaEnterSeq = 0;

function exitToDefaultNormalMode({ returnToPapuaIfInArena = true, toastMessage = '' } = {}) {
  voidArenaEnterSeq += 1;
  const wasInVoidArena = isVoidArenaStage();
  hasClosedVictoryModal = false;
  escapeAtmosphere.restoreAll();
  voidChase.surrenderAndStop();
  voidChaseAudio.stopAll();
  voidChaseHud.clearAllVisuals();
  voidChaseScenes.hideAll();
  anomalyHunt.resetHunt();
  treasureProgress = resetTreasureProgress();
  setGameHudMode(false);
  if (returnToPapuaIfInArena && wasInVoidArena) {
    navigateToIsland('papua', { pushReturnHistory: false });
  }
  syncTreasureState();
  syncVoidChaseVisuals();
  if (toastMessage) {
    showToast(toastMessage, 'info');
  }
  wakeRenderer({ forceRender: true });
}

function syncReenterGamePill(vcSnap = voidChase.getSnapshot(), ahSnap = anomalyHunt.getSnapshot(), localSignal = null) {
  if (!reenterGameHudButton || !reenterGameHudLabel) return;
  const active = isGameSessionActive();
  const showPill = active && !gameHudMode;
  reenterGameHudButton.classList.toggle('hidden', !showPill);
  reenterGameHudButton.classList.toggle('inline-flex', showPill);
  if (!showPill) {
    lastReenterPillSig = '';
    return;
  }

  let labelText = 'Mode Game';
  let sig = '';
  if (vcSnap.active) {
    const hearts = '❤️'.repeat(Math.max(0, vcSnap.lives)) + '🖤'.repeat(Math.max(0, 3 - vcSnap.lives));
    const timePart =
      vcSnap.phase === 'heaven'
        ? '✨ JEDA'
        : `⏱ ${formatBriefTimerMMSS(vcSnap.timerSec)}`;
    labelText = `Mode Game • ${hearts} ${timePart} • 🛡️ ${vcSnap.yantraFound}/3`;
    sig = `s3:${vcSnap.phase}:${vcSnap.lives}:${Math.ceil(vcSnap.timerSec || 0)}:${vcSnap.yantraFound}`;
  } else if (ahSnap.stage === 'void_gate_unlocked') {
    labelText = 'Mode Game • 🎭 Gerbang Void Hunter';
    sig = 'void_gate_unlocked';
  } else if (ahSnap.stage === 'treasure_hunt') {
    const tCount = Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0));
    labelText = `Mode Game • 🗺️ Tahap 2: Harta Karun (${tCount}/3)`;
    sig = `treasure_hunt:${tCount}`;
  } else {
    const emoji = localSignal?.emoji || '';
    labelText = emoji
      ? `Mode Game • 🔮 ${ahSnap.foundCount}/13 ${emoji}`
      : `Mode Game • 🔮 ${ahSnap.foundCount}/13`;
    sig = `s1:${ahSnap.foundCount}:${emoji}`;
  }

  if (sig !== lastReenterPillSig) {
    lastReenterPillSig = sig;
    reenterGameHudLabel.textContent = labelText;
  }
}

function syncFocusInertState() {
  const activeGame = isGameSessionActive();
  hudPanels.forEach((panel) => {
    const keepVisibleInSmartFocus = activeGame && panel.hasAttribute('data-game-essential');
    const shouldInert = isHudHidden && !keepVisibleInSmartFocus;
    panel.inert = shouldInert;
    panel.setAttribute('aria-hidden', String(shouldInert));
  });
}

function syncGameHudModeUI({ localSignal = null } = {}) {
  if (!isGameHudReady) return;
  const active = isGameSessionActive();
  if (!active && gameHudMode) {
    gameHudMode = false;
  }
  const effectiveGameHud = active && gameHudMode;
  document.body.classList.toggle('game-active', active);
  document.body.classList.toggle('game-hud-mode', effectiveGameHud);

  const vcSnap = voidChase.getSnapshot();
  const ahSnap = anomalyHunt.getSnapshot();
  const inVoidArena = isVoidArenaStage();

  // Sinkronkan tombol-tombol inti pada Bar Bawah Mode Game
  if (gameMapButton) {
    const showMap = !inVoidArena;
    gameMapButton.classList.toggle('hidden', !showMap);
    gameMapButton.classList.toggle('inline-flex', showMap);
  }

  if (gameReturnButton) {
    const hasPlatformReturn =
      !inVoidArena &&
      Boolean(returnThemeButton && !returnThemeButton.classList.contains('hidden'));
    gameReturnButton.classList.toggle('hidden', !hasPlatformReturn);
    gameReturnButton.classList.toggle('inline-flex', hasPlatformReturn);
    if (hasPlatformReturn && gameReturnLabel) {
      gameReturnLabel.textContent = returnThemeLabel?.textContent || 'Kembali';
    }
  }

  if (gameFloorDownButton) {
    const showFloorDown = activeStage === 'building' && (currentFloorLevel === 2 || currentFloorLevel === 3);
    gameFloorDownButton.classList.toggle('hidden', !showFloorDown);
    gameFloorDownButton.classList.toggle('inline-flex', showFloorDown);
    if (showFloorDown) {
      gameFloorDownButton.textContent =
        currentFloorLevel === 3 ? '⬇️ Lantai 2' : '⬇️ Lantai 1';
    }
  }

  if (gameSurrenderButton) {
    const showSurrender = Boolean(vcSnap.active);
    gameSurrenderButton.classList.toggle('hidden', !showSurrender);
    gameSurrenderButton.classList.toggle('inline-flex', showSurrender);
  }

  if (gameAdminButton) {
    const showAdmin = isCurrentUserAdmin();
    gameAdminButton.classList.toggle('hidden', !showAdmin);
    gameAdminButton.classList.toggle('inline-flex', showAdmin);
  }

  syncReenterGamePill(vcSnap, ahSnap, localSignal);
  syncFocusInertState();
  // Isolasi Benda Mikro Tersamar di 5 Dimensi Maluku: hanya aktif saat Mode Game utama OFF
  dimensions?.setRestShardAllowed?.(!active && !vcSnap?.active);
}

function setGameHudMode(nextActive, { toast = '' } = {}) {
  if (!isGameHudReady) return;
  const active = isGameSessionActive();
  gameHudMode = Boolean(nextActive) && active;
  syncGameHudModeUI();
  if (toast) {
    showToast(toast, 'info');
  }
}

let lastVoidHudUpdateMs = 0;

function computeVoidChaseUrgency(snap, hunterDistance = Infinity, hazardIntensity = 0) {
  if (!snap?.active || snap.phase === 'heaven') return 0;
  const timeUrgency = Math.max(0, Math.min(1, 1 - (snap.timerRatio ?? 1)));
  const proxUrgency =
    Number.isFinite(hunterDistance) && hunterDistance < 14
      ? Math.max(0, Math.min(1, 1 - hunterDistance / 14))
      : 0;
  const hazardUrgency =
    snap.phase === 'hell' ? Math.max(0, Math.min(1, Number(hazardIntensity) || 0)) : 0;
  return Math.max(timeUrgency, proxUrgency, hazardUrgency);
}

function syncVoidChaseAudioState(
  snap = voidChase.getSnapshot(),
  hunterDistance = Infinity,
  hazardIntensity = 0
) {
  const isBlocked = Boolean(document.hidden || isModalOpen());
  if (!snap?.active) {
    voidChaseAudio.stopAll();
    return;
  }
  voidChaseAudio.updateState({
    platformAudioEnabled: ambientAudio.isEnabled(),
    chaseActive: true,
    phase: snap.phase,
    blocked: isBlocked,
    introHold: Boolean(snap.isIntroActive),
    urgency: computeVoidChaseUrgency(snap, hunterDistance, hazardIntensity),
  });
}

function syncNorthLandmarkAndWeather() {
  const activeLandmarkId = resolveActiveNorthLandmark(northLandmarkOverride);
  setBuildingNorthLandmark(activeLandmarkId);
  facilities.setNorthLandmark(activeLandmarkId);
  spots.setNorthLandmark(activeLandmarkId);

  const voidSnap = voidChase.getSnapshot();
  const isEscapeWorldActive = Boolean(voidSnap?.active && voidSnap.phase === 'escape_world');
  const activeThemeId = getActiveThemeId();
  const activeHouseModel =
    activeStage === 'building'
      ? resolveHouseModel(activeThemeId, currentHouse?.houseModel || demoModelOverride || '')
      : '';

  const isIsolatedStandaloneStage =
    activeStage === 'rest-dimension' ||
    activeStage === 'basement-labyrinth' ||
    isVoidArenaStage();

  activeWeatherState = isIsolatedStandaloneStage
    ? {
        mode: weatherMode,
        allowed: false,
        pausedByEscape: false,
        reason: 'isolated_dimension',
        effectiveType: 'cerah',
      }
    : resolveEffectiveWeather({
        mode: weatherMode,
        stage: activeStage,
        themeId: activeThemeId,
        houseModel: activeHouseModel,
        spotId: activeStage === 'spot' ? activeSpotId : '',
        isEscapeWorld: isEscapeWorldActive,
      });

  const canShowWeather = Boolean(
    !isIsolatedStandaloneStage && activeWeatherState.allowed && !activeWeatherState.pausedByEscape
  );
  const weatherType = activeWeatherState.effectiveType;

  setBuildingWeatherEffect({
    active: canShowWeather && activeStage === 'building',
    type: weatherType,
    timePhase: resolvedTimePhase,
  });
  facilities.setWeatherEffect({
    active: canShowWeather && activeStage === 'facility',
    type: weatherType,
    timePhase: resolvedTimePhase,
  });
  spots.setWeatherEffect({
    active: canShowWeather && activeStage === 'spot',
    type: weatherType,
    timePhase: resolvedTimePhase,
  });

  weatherVeil.sync(activeWeatherState);
  setBuildingAmbientPaused(isEscapeWorldActive);
  ambientAudio.setWeatherRainActive(Boolean(canShowWeather && weatherType === 'hujan'));
  syncWeatherButtonUI(activeWeatherState);
  return {
    activeNorthLandmarkId: activeLandmarkId,
    weatherState: activeWeatherState,
  };
}

function getCurrentEscapeLocationKey(playerCtx) {
  if (activeStage === 'building') {
    return `building:${playerCtx?.locationId || 'house'}:${currentHouse?.slug || 'demo'}:${getActiveThemeId()}:${currentHouse?.houseModel || ''}`;
  }
  if (activeStage === 'facility') return `facility:${activeFacilityId}`;
  if (activeStage === 'spot') return `spot:${activeSpotId}`;
  if (activeStage === 'cosmos') return `cosmos:${activeCosmosId}`;
  if (activeStage === 'dimension') return `dimension:${activeDimensionId}`;
  if (activeStage === 'papua-monument') return 'papua-monument';
  return `${activeStage}:${activeIslandId}`;
}

function syncVoidChaseVisuals() {
  setBuildingYantraDisplay({ visible: false });
  interiors.setYantraDisplay({ visible: false });
  facilities.setYantraDisplay({ visible: false });
  spots.setYantraDisplay({ visible: false });
  cosmos.setYantraDisplay({ visible: false });
  dimensions.setYantraDisplay({ visible: false });

  const snap = voidChase.getSnapshot();
  if (!snap.active) {
    escapeAtmosphere.restoreAll();
    voidChaseHud.clearAllVisuals();
    voidChaseAudio.stopAll();
    voidChaseScenes.resetCameraShake();
    // Pastikan HUD anomali muncul kembali bila tidak dismissed
    const ahSnap = anomalyHunt.getSnapshot();
    const activeTreasureTarget = getActiveTreasureStageTarget();
    anomalyHud.updateHud(ahSnap, computeCurrentLocalSignal(), {
      treasureClueTitle: activeTreasureTarget?.title || '',
      treasureFoundCount: Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0)),
      hiddenByStage3: false,
    });
    syncNorthLandmarkAndWeather();
    syncGameHudModeUI();
    return;
  }

  // Sembunyikan strip anomali sementara Tahap 3 aktif agar HUD atas bersih 1 jalur
  anomalyHud.updateHud(anomalyHunt.getSnapshot(), null, {
    treasureClueTitle: getActiveTreasureStageTarget()?.title || '',
    treasureFoundCount: Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0)),
    hiddenByStage3: true,
  });

  const playerCtx = getCurrentPlayerHuntContext();

  // Terapkan / pulihkan Override Atmosfer Pelarian Dinamis (v2.6.2) khusus lokasi di dalam pulau
  // (Peta 3D Pulau & interior 100% netral; lokasi baru mulai 100% normal + jeda 4.0d + fade-in 2.5d)
  const escapeMode = escapeAtmosphere.sync({
    activeStage,
    locationKey: getCurrentEscapeLocationKey(playerCtx),
    isEscapeWorld: snap.phase === 'escape_world',
    lives: snap.lives,
    currentIslandId: playerCtx?.islandId || activeIslandId,
    targetIslandId: snap.activeYantraTarget?.islandId || '',
  });

  // Render Prop 3D Suaka Yantra (luar & ruang interior) ATAU Pilar Sinar Tembus Atap saat di halaman luar (v2.6.3)
  if (snap.phase === 'escape_world') {
    const yantraSpawn = voidChase.resolveYantraSpawnForScene(playerCtx);
    if (yantraSpawn) {
      const payload = {
        visible: true,
        mode: 'clickable',
        position: yantraSpawn.position,
        scale: yantraSpawn.scale || 1.0,
        isIndoorRoom: Boolean(yantraSpawn.isInterior),
        label: yantraSpawn.label,
      };
      if (activeStage === 'building') setBuildingYantraDisplay(payload);
      else if (activeStage === 'interior') interiors.setYantraDisplay(payload);
      else if (activeStage === 'facility') facilities.setYantraDisplay(payload);
      else if (activeStage === 'spot') spots.setYantraDisplay(payload);
      else if (activeStage === 'cosmos') cosmos.setYantraDisplay(payload);
      else if (activeStage === 'dimension') dimensions.setYantraDisplay(payload);
    } else if (playerCtx) {
      const activeHouseModel =
        activeStage === 'building'
          ? resolveHouseModel(
              getActiveThemeId(),
              currentHouse?.houseModel || demoModelOverride || ''
            )
          : '';
      const roofBeacon = voidChase.resolveYantraRoofBeaconForScene({
        ...playerCtx,
        houseModel: activeHouseModel,
      });
      if (roofBeacon) {
        const beaconPayload = {
          visible: true,
          mode: 'roof-beacon',
          position: roofBeacon.position,
        };
        if (activeStage === 'building') setBuildingYantraDisplay(beaconPayload);
        else if (activeStage === 'facility') facilities.setYantraDisplay(beaconPayload);
      }
    }
  }

  const hunterDist = isVoidArenaStage() ? voidChaseScenes.getHunterDistance() : Infinity;
  const hellMetaForHud =
    snap.phase === 'hell'
      ? HELL_DIMENSION_META[snap.hellDimension] || HELL_DIMENSION_META['hell-caldera']
      : null;
  voidChaseHud.updateHud(snap, {
    hunterDistance: hunterDist,
    escapeAtmosphereMode: escapeMode,
    hellDimShortTitle: hellMetaForHud?.shortTitle || '',
  });
  syncNorthLandmarkAndWeather();
  syncVoidChaseAudioState(snap, hunterDist);
  syncGameHudModeUI();
}

function enterVoidArenaSync(
  arenaStage,
  { toastMessage = '', heavenView = '', hellDimension = '' } = {}
) {
  setHoverHintText(null);
  voidChaseRaycaster?.clearHover?.();
  escapeAtmosphere.restoreAll();
  setBuildingWeatherEffect({ active: false });
  facilities.setWeatherEffect({ active: false });
  spots.setWeatherEffect({ active: false });
  weatherVeil.sync({ allowed: false, pausedByEscape: false, effectiveType: 'cerah' });
  ambientAudio.setWeatherRainActive(false);
  const snap = voidChase.getSnapshot();
  const resolvedHellDim = hellDimension || snap.hellDimension || 'hell-caldera';
  const hellPortalCount =
    snap.hellPortals?.length || snap.hellPortalComposition?.total || 5;
  const camCfg = voidChaseScenes.setActiveArena(arenaStage, {
    layerIndex: snap.voidLayerIndex,
    shiftCount: snap.voidShiftCount,
    heavenView: heavenView || snap.heavenView || 'plaza',
    hellDimension: resolvedHellDim,
    hellDepth: Math.max(1, snap.hellDepth || 1),
    hellPortalCount,
    isIntroStare: arenaStage === 'void-fortress' && snap.isIntroActive,
  });
  if (!camCfg) return;

  activeInteriorContext = null;
  interiors.hideAll();
  spots.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  resetThemeForIsland();

  activeStage = arenaStage;
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();
  voidChaseRaycaster.clearHover();

  voidChaseControls.setZoneConfig(camCfg);
  voidChaseControls.setDynamicWalkRadius(camCfg.walkRadius || 0);
  voidChaseControls.resetPosition();
  syncHouseVisualsAndHUD();
  syncVoidChaseVisuals();
  wakeRenderer({ forceRender: true });

  if (toastMessage) {
    showToast(toastMessage, 'info');
  }
}

function enterVoidArena(
  arenaStage,
  { toastMessage = '', heavenView = '', hellDimension = '' } = {}
) {
  const seq = ++voidArenaEnterSeq;
  const snap = voidChase.getSnapshot();
  const resolvedHeavenView = heavenView || snap.heavenView || 'plaza';
  const resolvedHellDim = hellDimension || snap.hellDimension || 'hell-caldera';

  if (arenaStage === 'void-heaven' && isLazyHeavenDimension(resolvedHeavenView)) {
    voidChaseScenes
      .ensureHeavenViewReady(resolvedHeavenView)
      .then(() => {
        if (seq !== voidArenaEnterSeq) return;
        enterVoidArenaSync(arenaStage, { toastMessage, heavenView: resolvedHeavenView });
      })
      .catch((err) => {
        console.error('Gagal memuat modul lazy Dimensi Surga:', err);
        if (seq !== voidArenaEnterSeq) return;
        voidChase.setHeavenView('plaza');
        enterVoidArenaSync('void-heaven', {
          heavenView: 'plaza',
          toastMessage: '⚠️ Gagal memuat dimensi on-demand, beralih ke Surga Utama.',
        });
      });
    return;
  }

  if (arenaStage === 'void-hell' && isLazyHellDimension(resolvedHellDim)) {
    voidChaseScenes
      .ensureHellDimensionReady(resolvedHellDim)
      .then(() => {
        if (seq !== voidArenaEnterSeq) return;
        enterVoidArenaSync(arenaStage, { toastMessage, hellDimension: resolvedHellDim });
      })
      .catch((err) => {
        console.error('Gagal memuat modul lazy Dimensi Neraka:', err);
        if (seq !== voidArenaEnterSeq) return;
        enterVoidArenaSync('void-hell', {
          hellDimension: 'hell-caldera',
          toastMessage: '⚠️ Gagal memuat dimensi Neraka on-demand, beralih ke Neraka Utama.',
        });
      });
    return;
  }

  enterVoidArenaSync(arenaStage, {
    toastMessage,
    heavenView: resolvedHeavenView,
    hellDimension: resolvedHellDim,
  });
}

function startOrEnterVoidFortress({ resetRun = true } = {}) {
  hasClosedVictoryModal = false;
  if (resetRun || !voidChase.getSnapshot().active) {
    voidChase.startChase({ phase: 'fortress', resetLives: true, resetYantra: true });
  } else {
    voidChase.enterArena('fortress', { resetTimer: true, withIntro: true });
  }
  setGameHudMode(true);
  voidChaseHud.triggerFlash('portal');
  voidChaseAudio.playPortalShift({ toHeaven: false });
  enterVoidArena('void-fortress', {
    toastMessage:
      '👁️ Void Hunter menatapmu di balik kabut… perhatikan lorong sekitar dan bersiap lari!',
  });
}

function navigateToYantraTargetLocation(target, { toastMessage = '' } = {}) {
  if (!target) return;
  // Jika Suaka Yantra berada di ruang interior, arahkan kamera ke halaman luar bangunan induknya
  // agar pilar sinar menembus atap langsung tampak sebelum masuk ke ruangan!
  if (target.isInterior) {
    if (target.parentFacilityId) {
      navigateToFacility(target.parentFacilityId, { pushReturnHistory: false, toastMessage });
      return;
    }
    const targetTheme = normalizeThemeId(target.parentThemeId || target.themeId || DEFAULT_THEME_ID);
    if (targetTheme !== DEFAULT_THEME_ID) {
      navigateToDemoTheme(targetTheme, {
        pushReturnHistory: false,
        originIslandId: target.islandId || 'bali',
      });
      if (toastMessage) showToast(toastMessage, 'info');
      return;
    }
    navigateToDemoModel(
      DEFAULT_THEME_ID,
      target.parentHouseModel || target.houseModel || 'tropis-modern',
      {
        pushReturnHistory: false,
        originIslandId: target.islandId || 'bali',
      }
    );
    if (toastMessage) showToast(toastMessage, 'info');
    return;
  }
  if (target.stage === 'facility' && target.facilityId) {
    navigateToFacility(target.facilityId, { pushReturnHistory: false, toastMessage });
  } else if (target.stage === 'spot' && target.spotId) {
    navigateToSpot(target.spotId, { pushReturnHistory: false, originIslandId: target.islandId || '' });
    if (toastMessage) showToast(toastMessage, 'info');
  } else if (target.stage === 'cosmos' && target.cosmosId) {
    navigateToCosmos(target.cosmosId, { pushReturnHistory: false, toastMessage });
  } else if (target.stage === 'dimension' && target.dimensionId) {
    navigateToDimension(target.dimensionId, { pushReturnHistory: false, toastMessage });
  } else {
    navigateToDemoModel(
      target.themeId || DEFAULT_THEME_ID,
      target.houseModel || 'tropis-modern',
      {
        pushReturnHistory: false,
        originIslandId: target.islandId || 'bali',
      }
    );
    if (toastMessage) showToast(toastMessage, 'info');
  }
}

function showFirstEscapeGuideOrToast({ shouldShowGuide, snapshot, fromHeaven = false }) {
  const hasHeavenClue = Boolean(snapshot?.heavenClueUnlocked && snapshot?.activeYantraTarget);
  const target = hasHeavenClue ? snapshot.activeYantraTarget : null;
  const timerCap = Math.round(snapshot?.maxTimerSec || 135);

  if (shouldShowGuide) {
    voidChaseHud.openFirstEscapeGuideModal(snapshot, {
      onStartRun() {
        voidChase.confirmEscapeGuideStart();
        syncVoidChaseVisuals();
        wakeRenderer({ forceRender: true });
        showToast(
          target
            ? `✨ Waktu berjalan (${timerCap}d)! Petunjuk Surga (1×): ${target.islandEmoji} ${target.islandShortName} → ${target.emoji} ${target.shortName}!`
            : `🏃 Waktu pelarian dimulai (${timerCap}d)! Cari 3 Suaka Yantra di Nusantara!`,
          'success'
        );
      },
    });
    return;
  }

  showToast(
    fromHeaven && target
      ? `✨ Keluar dari Surga (${timerCap}d)! Petunjuk Surga (1×): ${target.islandEmoji} ${target.islandShortName} → ${target.emoji} ${target.shortName}!`
      : `🏃 Lolos ke Dunia Memori (${timerCap}d)! Cari Suaka Yantra ${snapshot.yantraFound + 1}/3 sebelum waktu habis!`,
    'success'
  );
}

function handleSelectVoidPortal(doorIndex, data) {
  const curSnap = voidChase.getSnapshot();
  if (curSnap.isIntroActive) {
    showToast('👁️ Void Hunter masih menatapmu… bersiaplah sesaat lagi!', 'info');
    return;
  }

  const arenaPhase = data?.arenaPhase || (activeStage === 'void-hell' ? 'hell' : 'fortress');
  const role = voidChase.resolvePortalRole(arenaPhase, doorIndex);

  if (role === 'escape') {
    voidChaseAudio.playPortalShift({ toHeaven: false });
    voidChaseHud.triggerFlash('portal');
    const escapeRes = voidChase.escapeToNormalWorld({ resetTimer: true, triggerFirstGuide: true });
    voidChaseScenes.hideAll();
    navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: false });
    syncVoidChaseVisuals();
    showFirstEscapeGuideOrToast({
      shouldShowGuide: escapeRes.shouldShowGuide,
      snapshot: escapeRes.snapshot,
      fromHeaven: false,
    });
    return;
  }

  if (role === 'hell') {
    voidChaseAudio.playPortalShift({ toHeaven: false });
    voidChaseHud.triggerFlash('damage');
    const nextSnap = voidChase.enterArena('hell', { incrementShift: true });
    const hellMeta =
      HELL_DIMENSION_META[nextSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera'];
    const comp = nextSnap.hellPortalComposition;
    enterVoidArena('void-hell', {
      hellDimension: nextSnap.hellDimension,
      toastMessage: `${hellMeta.emoji} Nasib Sial! Terlempar ke ${hellMeta.title} (Lapisan #${nextSnap.hellDepth} • ${comp.total} Portal, peluang keluar ${comp.escapeFraction})!`,
    });
    return;
  }

  if (role === 'hell_loop' || (arenaPhase === 'hell' && (role === 'decoy' || role === 'fortress'))) {
    voidChaseAudio.playPortalShift({ toHeaven: false });
    voidChaseHud.triggerFlash('damage');
    const nextSnap = voidChase.descendHellDepth();
    const hellMeta =
      HELL_DIMENSION_META[nextSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera'];
    const comp = nextSnap.hellPortalComposition;
    enterVoidArena('void-hell', {
      hellDimension: nextSnap.hellDimension,
      toastMessage: `${hellMeta.emoji} Portal Jebakan! Terjun ke Lapisan #${nextSnap.hellDepth} — ${hellMeta.shortTitle} (${comp.total} Portal, peluang keluar ${comp.escapeFraction})!`,
    });
    return;
  }

  if (role === 'heaven') {
    const nextHeavenView = voidChase.pickNextHeavenDimension();
    const nextHeavenMeta = HEAVEN_SUBVIEW_META[nextHeavenView] || HEAVEN_SUBVIEW_META.plaza;
    voidChaseAudio.playPortalShift({ toHeaven: true });
    voidChaseHud.triggerFlash('heaven');
    voidChase.enterArena('heaven', { heavenView: nextHeavenView });
    enterVoidArena('void-heaven', {
      heavenView: nextHeavenView,
      toastMessage: `${nextHeavenMeta.emoji} Anugerah Langka! Anda masuk ${nextHeavenMeta.title} — Waktu JEDA & Void Hunter tidak dapat masuk.`,
    });
    return;
  }

  if (role === 'fortress') {
    voidChaseAudio.playPortalShift({ toHeaven: false });
    voidChaseHud.triggerFlash('portal');
    const nextSnap = voidChase.enterArena('fortress', { incrementShift: true, withIntro: false });
    enterVoidArena('void-fortress', {
      toastMessage: `🎭 Portal melempar balik ke Benteng Void Hunter (${nextSnap.voidLayerName})! Batas waktu menyusut ke ${nextSnap.currentTimerCapSec}d.`,
    });
    return;
  }

  // Lapisan 2: Geser Ruang Void (di Benteng) atau Putar Balik Neraka (di Neraka)
  // Mengacak ulang portal, memutar arah kamera untuk disorientasi, & menyusutkan batas timer (40→32→25→19→15d)
  voidChaseAudio.playPortalShift({ toHeaven: false });
  voidChaseHud.triggerFlash(arenaPhase === 'hell' ? 'damage' : 'portal');
  const nextSnap = voidChase.applyVoidShift(arenaPhase);
  const shiftPose = voidChaseScenes.applyShiftDisorientation(activeStage, {
    layerIndex: nextSnap.voidLayerIndex,
    shiftCount: nextSnap.voidShiftCount,
  });
  voidChaseControls.setPose(shiftPose);
  syncHouseVisualsAndHUD();
  syncVoidChaseVisuals();

  if (arenaPhase === 'hell') {
    showToast(
      `🔥 Labirin Bara menyesatkanmu! Arah berputar & batas waktu menyusut ke ${nextSnap.currentTimerCapSec}d.`,
      'info'
    );
  } else {
    showToast(
      `🌀 Ruang Void bergeser ke ${nextSnap.voidLayerName}! Portal diacak ulang & batas waktu menyusut ke ${nextSnap.currentTimerCapSec}d.`,
      'info'
    );
  }
  wakeRenderer({ forceRender: true });
}

function handleSelectVoidSigilPad(padIndex, data) {
  const curSnap = voidChase.getSnapshot();
  if (curSnap.isIntroActive) {
    showToast('👁️ Tunggu pengejaran dimulai untuk memakai Sigil Lantai!', 'info');
    return;
  }
  const arenaPhase = data?.arenaPhase || (activeStage === 'void-hell' ? 'hell' : 'fortress');
  const padRes = voidChaseScenes.activateFloorSigilPad(arenaPhase, padIndex);
  if (!padRes.ok) {
    showToast(`⏳ Sigil lantai sedang memulihkan daya (${padRes.cooldown}d)...`, 'info');
    return;
  }

  const bonusRes = voidChase.applySigilTimeBonus(arenaPhase);
  voidChaseAudio.playSigilBoost();
  voidChaseHud.triggerFlash('yantra');
  voidChaseControls.setPose(padRes.pose);
  syncVoidChaseVisuals();
  showToast(
    `⚡ Sigil Lantai aktif! Posisi bergeser menjauhi Void Hunter (+${bonusRes.addedSec}d napas singkat).`,
    'success'
  );
  wakeRenderer({ forceRender: true });
}

function handleSelectVoidHeavenView(targetView = 'plaza') {
  const applyView = () => {
    // Bersihkan hover raycaster terlebih dahulu sebelum scene Surga lama di-dispose()
    setHoverHintText(null);
    voidChaseRaycaster.clearHover();
    setBuildingWeatherEffect({ active: false });
    weatherVeil.sync({ allowed: false, pausedByEscape: false, effectiveType: 'cerah' });
    ambientAudio.setWeatherRainActive(false);

    const meta = voidChaseScenes.setHeavenSubView(targetView);
    voidChase.setHeavenView(meta.id);
    voidChaseAudio.playPortalShift({ toHeaven: true });
    voidChaseHud.triggerFlash('heaven');
    voidChaseControls.setZoneConfig(meta.camera);
    voidChaseControls.resetPosition();
    syncHouseVisualsAndHUD();
    syncVoidChaseVisuals();
    showToast(`${meta.emoji} Memasuki ${meta.title} — Waktu tetap dijeda.`, 'info');
    wakeRenderer({ forceRender: true });
  };
  if (isLazyHeavenDimension(targetView)) {
    const seq = ++voidArenaEnterSeq;
    voidChaseScenes
      .ensureHeavenViewReady(targetView)
      .then(() => {
        if (seq !== voidArenaEnterSeq) return;
        applyView();
      })
      .catch((err) => {
        console.error('Gagal berpindah Dimensi Surga:', err);
      });
    return;
  }
  applyView();
}

function handleSelectVoidHeavenExit() {
  voidChaseAudio.playPortalShift({ toHeaven: true });
  voidChaseHud.triggerFlash('heaven');
  const escapeRes = voidChase.escapeToNormalWorld({
    resetTimer: true,
    triggerFirstGuide: true,
    fromHeaven: true,
  });
  voidChaseScenes.hideAll();
  const target = escapeRes.snapshot.activeYantraTarget;
  // Keluar dari Dimensi Surga: arahkan langsung ke pulau lokasi Suaka Yantra agar peluang selamat lebih besar!
  if (target?.islandId) {
    navigateToIsland(target.islandId, { pushReturnHistory: false });
  } else {
    navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: false });
  }
  syncVoidChaseVisuals();
  showFirstEscapeGuideOrToast({
    shouldShowGuide: escapeRes.shouldShowGuide,
    snapshot: escapeRes.snapshot,
    fromHeaven: true,
  });
}

function handleSelectGameYantra() {
  const res = voidChase.collectActiveYantra();
  if (!res) return;

  voidChaseHud.triggerFlash('yantra');

  if (res.victory) {
    escapeAtmosphere.restoreAll();
    voidChaseAudio.stopAll();
    voidChaseAudio.playVictoryFanfare();
    voidChaseScenes.hideAll();
    voidChaseHud.clearAllVisuals();
    syncVoidChaseVisuals();
    wakeRenderer({ forceRender: true });
    showToast(
      '🏆 3/3 Suaka Yantra Terlindungi! Anda lolos dari Void Hunter — Hak Klaim Spotlight 27 Jam resmi terbuka!',
      'success'
    );
    voidChaseHud.openVictoryModal({ livesRemaining: res.snapshot.lives });
    return;
  }

  voidChaseAudio.playYantraSafe();
  syncVoidChaseVisuals();
  wakeRenderer({ forceRender: true });
  showToast(
    `🛡️ Suaka Yantra ${res.yantraFound}/3 Ditemukan! Waktu dipulihkan ke ${res.snapshot.maxTimerSec}d — cari Suaka berikutnya!`,
    'success'
  );
}

function handleVoidChaseFailure(reason = 'caught') {
  escapeAtmosphere.restoreAll();
  const res = voidChase.registerFailure(reason);
  voidChaseHud.triggerFlash('damage');
  voidChaseAudio.playLifeLost();

  if (!res.gameOver) {
    const causeMap = {
      timeout: 'Waktu Habis',
      tsunami: '🌊 Tertelan Gelombang Tsunami Merah',
      eye_beam: '👁 Terpanggang Sorot Mata Pengintai',
      stalker: '🌋 Tertangkap Bayangan Bara',
      freefall_lava: '🕳 Jatuh ke Lautan Lahar Terjun Bebas',
      wraith: '👻 Disergap Kawanan Bayangan Hitam',
      titan_minion: '🔥 Ditangkap Kawanan Pengejar Titan',
      titan_loom: '👹 Dilahap Titan Penjaga Neraka Kolosal',
      caught: 'Tertangkap Void Hunter',
    };
    const causeLabel = causeMap[reason] || causeMap.caught;
    enterVoidArena('void-fortress', {
      toastMessage: `💀 ${causeLabel}! Sisa Nyawa: ${res.remainingLives}/3 — Kembali ke Benteng Void Hunter (hellDepth direset ke 0 & pintu diacak ulang).`,
    });
    return;
  }

  // 0/3 Nyawa -> GAME OVER: bersihkan seluruh efek chase & reset siklus penuh kembali ke Tahap 1 (0/13)
  hasClosedVictoryModal = false;
  escapeAtmosphere.restoreAll();
  voidChaseAudio.stopAll();
  voidChaseHud.clearAllVisuals();
  voidChaseScenes.hideAll();
  anomalyHunt.resetHunt();
  treasureProgress = resetTreasureProgress();
  setGameHudMode(false);
  syncTreasureState();
  syncVoidChaseVisuals();
  navigateToIsland('papua', { pushReturnHistory: false });
  voidChaseHud.openGameOverModal({ reason });
}

async function handleRequestVoidSurrender() {
  const confirmed = await confirmDeleteAction({
    title: 'Menyerah & Keluar dari Tahap 3?',
    itemLabel: 'Pelarian Void Hunter (Tahap 3)',
    message:
      'Yakin ingin menyerah dan berhenti dari pengejaran Void Hunter sekarang? Seluruh efek layar, timer, dan audio pengejaran akan dibersihkan, lalu Anda kembali ke mode jelajah normal.',
    confirmText: '🏳 Ya, Keluar Game',
    cancelText: 'Lanjut Bertahan',
    tone: 'warning',
  });
  if (!confirmed) return;

  exitToDefaultNormalMode({
    returnToPapuaIfInArena: true,
    toastMessage:
      '🏳 Anda keluar dari Void Hunter. Seluruh efek pengejaran & 3 Benda Harta Karun dibersihkan — kembali ke Mode Normal.',
  });
}

async function openSpotlight27hClaimModal() {
  await ensurePublicHousesCachedOnce();
  syncTreasureState();
  openModalTreasureClaim({
    huntPlan: currentHuntPlan,
    currentUser,
    userHouses: authBar.getUserHouses(),
    loadFreshFeatured: () => loadFeaturedConfigOnce({ forceRefresh: true }),
    async onClaimWinner(chosenHouse) {
      const updated = await claimCycleWinner(currentUser, {
        cycleId: currentHuntPlan.cycleId,
        cycleEndMs: currentHuntPlan.cycleEndMs,
        house: chosenHouse,
      });
      featuredConfig = updated;
      treasureProgress = saveTreasureProgress(3);
      syncTreasureState();
      showToast(
        `🏆 Selamat! "${chosenHouse.nama || chosenHouse.name || chosenHouse.slug}" kini menjadi Juara Siklus Spotlight 27 Jam!`,
        'success'
      );
      return updated;
    },
    onCompleteWithoutWrite(fresh) {
      if (fresh) featuredConfig = fresh;
      treasureProgress = saveTreasureProgress(3);
      syncTreasureState();
    },
    onVisitWinner(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
  });
}

function jumpToActiveYantraForAdmin() {
  hasClosedVictoryModal = false;
  let snap = voidChase.getSnapshot();
  if (!snap.active || snap.phase !== 'escape_world') {
    snap = voidChase.escapeToNormalWorld({ resetTimer: true, triggerFirstGuide: false }).snapshot;
  }
  setGameHudMode(true);
  const target = snap.activeYantraTarget;
  if (!target) {
    showToast('Target Suaka Yantra aktif belum tersedia.', 'info');
    return;
  }
  voidChaseScenes.hideAll();
  const interiorHint = target.isInterior
    ? ' — lihat pilar sinar tembus atap lalu masuk ke ruangan untuk klik!'
    : '';
  navigateToYantraTargetLocation(target, {
    toastMessage: `⚡ Admin Lompat ke Suaka Yantra (${snap.yantraFound + 1}/3): ${target.emoji} ${target.name} (${target.islandName})${interiorHint}`,
  });
  syncVoidChaseVisuals();
}

function testInteriorYantraForAdmin() {
  hasClosedVictoryModal = false;
  anomalyHunt.setAdminTestPreset('void_gate_unlocked');
  const snap = voidChase.startInteriorYantraTestForAdmin({ lives: 2 });
  setGameHudMode(true);
  voidChaseScenes.hideAll();
  const target = snap.activeYantraTarget;
  if (!target) return;
  navigateToYantraTargetLocation(target, {
    toastMessage: `🚪✨ Admin Uji Suaka Yantra [Interior]: ${target.emoji} ${target.name} (${target.islandName}) — lihat pilar sinar emas-toska tembus atap lalu masuk ke ruangan untuk klik!`,
  });
  syncVoidChaseVisuals();
  wakeRenderer({ forceRender: true });
}

function jumpToGuaBasementAnomalyForAdmin() {
  hasClosedVictoryModal = false;
  if (voidChase.getSnapshot().active) {
    escapeAtmosphere.restoreAll();
    voidChase.surrenderAndStop();
    voidChaseAudio.stopAll();
    voidChaseHud.clearAllVisuals();
    voidChaseScenes.hideAll();
  }
  anomalyHunt.ensureGuaBasementSpawnForAdmin();
  setGameHudMode(true);
  navigateToDemoTheme('gua-basement', {
    pushReturnHistory: true,
    skipLabyrinthCheck: true,
    originIslandId: 'kalimantan',
  });
  syncAnomalyHuntVisuals();
  wakeRenderer({ forceRender: true });
  showToast(
    '🕳️ Di Lorong Gua/Basement! Lihat indikator 🚪 Sinyal dari Dalam Ruangan! lalu klik pintu Arsip Publik 1 untuk masuk & ambil Anomali!',
    'success'
  );
}
const anomalyTempVec = new THREE.Vector3();
let active27hTreasurePosition = null;
let lastRadarProximityCheckMs = 0;

function getCurrentPlayerHuntContext() {
  return resolvePlayerLocationContext({
    activeStage,
    activeIslandId,
    activeSpotId,
    activeFacilityId,
    activeCosmosId,
    activeDimensionId,
    activeThemeId: getActiveThemeId(),
    activeHouseModel: currentHouse?.houseModel || '',
    activeTerritoryId,
    isDemoHouse: Boolean(currentHouse?.isDemo),
    activeInteriorContext,
  });
}

function getActiveAnomalyWorldPosition() {
  if (activeStage === 'building') return getBuildingAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'interior') return interiors.getAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'facility') return facilities.getAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'spot') return spots.getAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'cosmos') return cosmos.getAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'dimension') return dimensions.getAnomalyWorldPosition(anomalyTempVec);
  if (activeStage === 'papua-monument') return papuaMonument.getAnomalyWorldPosition(anomalyTempVec);
  return null;
}

function computeCurrentLocalSignal() {
  const playerCtx = getCurrentPlayerHuntContext();
  const propPos = getActiveAnomalyWorldPosition();
  const activeCam = getActiveStageCamera();
  const camDist =
    propPos && activeCam ? activeCam.position.distanceTo(propPos) : Infinity;
  return anomalyHunt.computeLocalSignal(playerCtx, camDist);
}

function syncAnomalyHuntVisuals() {
  const snap = anomalyHunt.getSnapshot();
  papuaMonument.syncProgress(snap.foundCount, snap.stage);
  island.setPapuaVoidGateStatus({ stage: snap.stage, foundCount: snap.foundCount });

  setBuildingAnomalyDisplay({ visible: false });
  interiors.setAnomalyDisplay({ visible: false });
  spots.setAnomalyDisplay({ visible: false });
  facilities.setAnomalyDisplay({ visible: false });
  cosmos.setAnomalyDisplay({ visible: false });
  dimensions.setAnomalyDisplay({ visible: false });
  papuaMonument.setAnomalyDisplay({ visible: false });

  // HUD bersih 1 jalur permainan terpadu (v2.9.0):
  // Tombol & HUD 3 Benda Harta Karun WAJIB 100% TERSEMBUNYI kecuali saat Tahap 2 aktif!
  if (openTreasureButton) {
    const showStage2TreasureBtn = isStage2TreasureActive();
    openTreasureButton.classList.toggle('hidden', !showStage2TreasureBtn);
    openTreasureButton.classList.toggle('flex', showStage2TreasureBtn);
  }

  const playerCtx = getCurrentPlayerHuntContext();
  const spawn = anomalyHunt.resolveSpawnForScene(playerCtx, {
    avoidTreasurePosition: active27hTreasurePosition,
  });

  if (spawn) {
    const payload = {
      visible: true,
      position: spawn.position,
      anomalyNum: spawn.anomalyNum,
      colorNum: spawn.relic.colorNum,
      ringHex: spawn.relic.ringHex,
      label: spawn.label,
      scale: spawn.scale || 1.0,
    };
    if (activeStage === 'building') setBuildingAnomalyDisplay(payload);
    else if (activeStage === 'interior') interiors.setAnomalyDisplay(payload);
    else if (activeStage === 'facility') facilities.setAnomalyDisplay(payload);
    else if (activeStage === 'spot') spots.setAnomalyDisplay(payload);
    else if (activeStage === 'cosmos') cosmos.setAnomalyDisplay(payload);
    else if (activeStage === 'dimension') dimensions.setAnomalyDisplay(payload);
    else if (activeStage === 'papua-monument') papuaMonument.setAnomalyDisplay(payload);
  }

  const localSignal = computeCurrentLocalSignal();
  const isStage3Active = Boolean(voidChase.getSnapshot().active);
  const activeTreasureTarget = getActiveTreasureStageTarget();
  anomalyHud.updateHud(snap, localSignal, {
    treasureClueTitle: activeTreasureTarget?.title || '',
    treasureFoundCount: Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0)),
    hiddenByStage3: isStage3Active,
  });

  if (activeStage === 'papua-monument' && houseSubtitleEl) {
    houseSubtitleEl.textContent = snap.isVoidGateUnlocked
      ? 'Pulau Papua • 13/13 Pilar • Gerbang Void Hunter TERBUKA • 0 Biaya DB'
      : snap.isStage2Treasure
        ? 'Pulau Papua • 13/13 Pilar • Tahap 2: Buru Harta Karun • 0 Biaya DB'
        : `Pulau Papua • 13 Pilar Relik (${snap.foundCount}/13) • 0 Biaya DB`;
  }
  syncVoidChaseVisuals();
  syncGameHudModeUI({ localSignal });
}

function updateAnomalyRadarProximity(nowMs) {
  if (nowMs - lastRadarProximityCheckMs < 180) return;
  const snap = anomalyHunt.getSnapshot();
  if (snap.dismissed || !snap.isStage1Anomalies) return;
  const propPos = getActiveAnomalyWorldPosition();
  if (!propPos) return;
  lastRadarProximityCheckMs = nowMs;
  const localSignal = computeCurrentLocalSignal();
  const isStage3Active = Boolean(voidChase.getSnapshot().active);
  const activeTreasureTarget = getActiveTreasureStageTarget();
  anomalyHud.updateHud(snap, localSignal, {
    treasureClueTitle: activeTreasureTarget?.title || '',
    treasureFoundCount: Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0)),
    hiddenByStage3: isStage3Active,
  });
  if (!gameHudMode && isGameSessionActive()) {
    syncReenterGamePill(voidChase.getSnapshot(), snap, localSignal);
  }
}

function handleSelectGameAnomaly() {
  const playerCtx = getCurrentPlayerHuntContext();
  const result = anomalyHunt.collectCurrentAnomaly(playerCtx);
  if (!result) return;

  hasClosedVictoryModal = false;
  ambientAudio.playAnomalyChime({ isFinal: result.justUnlockedStage2 });

  if (result.justUnlockedStage2) {
    // Tahap 2 langsung terbuka tanpa cooldown: mulai perburuan 3 Benda Harta Karun (0/3 → 3/3) sebelum Void Hunter!
    treasureProgress = saveTreasureProgress(0);
    setGameHudMode(true);
    syncTreasureState();
    ensurePublicHousesCachedOnce();
    wakeRenderer({ forceRender: true });
    showToast(
      '🗺️ 13/13 Benda Anomali Terkumpul! Babak 2 Terbuka: Temukan 3 Benda Harta Karun (0/3 → 3/3) sebelum menghadapi Void Hunter!',
      'success'
    );
    anomalyHud.openStage2TreasureCard({
      treasureHint: currentHuntPlan?.stage1 || null,
    });
    return;
  }

  // Otomatis aktifkan Mode Game super-lega begitu pemain menemukan Benda Anomali #1!
  if (result.collectedNum === 1) {
    setGameHudMode(true);
  }

  syncAnomalyHuntVisuals();
  wakeRenderer({ forceRender: true });

  const kindTag = result.kind === 'interior' ? ' [Dalam Ruangan]' : '';
  const sisa = Math.max(0, 13 - result.collectedNum);
  showToast(
    result.collectedNum === 1
      ? `🔮 Anomali #1/13 (${result.relic.name})${kindTag} ditemukan! Mode Game aktif — klik 🏠 Standar kapan saja.`
      : `🔮 Anomali #${result.collectedNum}/13 (${result.relic.name})${kindTag} ditemukan! Sisa ${sisa} lagi untuk membuka Tahap 2.`,
    'success'
  );
}

function jumpToAnomalyByKindForAdmin(kind = 'outdoor') {
  const target = anomalyHunt.pickRemainingSpawnByKind(kind);
  if (!target?.location) {
    const labelKind = kind === 'interior' ? '[Interior]' : '[Luar]';
    showToast(
      `Tidak ada benda anomali ${labelKind} tersisa (coba klik ↺ Reset Siklus atau 🔥 Tahap 1 12/13).`,
      'info'
    );
    return;
  }

  const loc = target.location;
  const kindBadge = target.kind === 'interior' ? '[Interior]' : '[Luar]';
  const msg = `⚡ Admin Lompat ${kindBadge}: ${loc.emoji} ${loc.name} (${target.islandMeta.name})`;

  if (target.kind === 'interior') {
    if (loc.templateId === 'interior-cinema') {
      const islandCfg = getActiveIslandConfig(loc.islandId || 'kalimantan');
      const lm = islandCfg?.landmarks?.find((item) => item.id === loc.landmarkId);
      if (lm) {
        enterLandmarkInterior(lm, islandCfg);
        showToast(msg, 'success');
        return;
      }
    }

    if (loc.templateId === 'interior-kelas' && loc.parentFacilityId === 'bali-sekolah') {
      activeFacilityId = 'bali-sekolah';
      activeIslandId = 'bali';
      activeSpotId = '';
      activeCosmosId = '';
      activeDimensionId = '';
      activeGameId = '';
      enterSchoolFacilityInterior('interior-kelas');
      showToast(msg, 'success');
      return;
    }

    // Interior kamar / kabin / gua / kapsul laut / gondola / orbit pada Rumah Demo
    const targetTheme = normalizeThemeId(loc.parentThemeId || DEFAULT_THEME_ID);
    const targetModel = resolveHouseModel(targetTheme, loc.parentHouseModel || '');
    demoThemeOverride = targetTheme === DEFAULT_THEME_ID ? '' : targetTheme;
    demoModelOverride = targetModel;
    currentHouse = buildDemoHouseWithOverrides(targetTheme, targetModel);
    activeTerritoryId = 'rumah';
    activeIslandId = normalizeActiveIslandId(loc.islandId || 'bali');
    activeSpotId = '';
    activeFacilityId = '';
    activeCosmosId = '';
    activeDimensionId = '';
    activeGameId = '';
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    enterRoomInterior(loc.roomId || 'lantai2-publik');
    showToast(msg, 'success');
    return;
  }

  // Target area luar
  if (loc.stage === 'facility' && loc.facilityId) {
    navigateToFacility(loc.facilityId, { pushReturnHistory: true, toastMessage: msg });
  } else if (loc.stage === 'spot' && loc.spotId) {
    navigateToSpot(loc.spotId, { pushReturnHistory: true });
    showToast(msg, 'success');
  } else if (loc.stage === 'cosmos' && loc.cosmosId) {
    navigateToCosmos(loc.cosmosId, { pushReturnHistory: true, toastMessage: msg });
  } else if (loc.stage === 'dimension' && loc.dimensionId) {
    navigateToDimension(loc.dimensionId, { pushReturnHistory: true, toastMessage: msg });
  } else if (loc.stage === 'building') {
    navigateToDemoModel(loc.themeId || DEFAULT_THEME_ID, loc.houseModel || 'tropis-modern', {
      pushReturnHistory: true,
      originIslandId: loc.islandId,
    });
    showToast(msg, 'success');
  }
}

function navigateToTreasureTargetForAdmin(target, itemNum = 1) {
  if (!target) {
    showToast(`Lokasi Benda Harta Karun ${itemNum}/3 belum tersedia.`, 'info');
    return;
  }
  const itemEmoji = itemNum === 1 ? '🗺️' : itemNum === 2 ? '✨' : '💎';
  const msg = `${itemEmoji} Admin Lompat ke Benda Harta Karun ${itemNum}/3: ${target.emoji || ''} ${target.title}`;

  if (target.kind === 'interior') {
    if (target.templateId === 'interior-dapur' || target.templateId === 'interior-garasi') {
      demoThemeOverride = '';
      demoModelOverride = resolveHouseModel(DEFAULT_THEME_ID, currentHouse?.houseModel || '');
      currentHouse = buildDemoHouseWithOverrides(DEFAULT_THEME_ID, demoModelOverride);
      activeTerritoryId = 'rumah';
      activeIslandId = 'bali';
      spots.hideAll();
      facilities.hideAll();
      cosmos.hideAll();
      dimensions.hideAll();
      enterHouseWingInterior(target.wingType || (target.templateId === 'interior-garasi' ? 'garasi' : 'dapur'));
      showToast(msg, 'success');
      return;
    }
    if (target.templateId === 'interior-apollo-cockpit') {
      activeCosmosId = 'ntt-roket';
      activeIslandId = 'nusa-tenggara';
      spots.hideAll();
      facilities.hideAll();
      cosmos.hideAll();
      dimensions.hideAll();
      enterApolloCockpit({ silent: true });
      showToast(msg, 'success');
      return;
    }
    if (target.templateId === 'interior-cinema') {
      const islandCfg = getActiveIslandConfig(target.islandId || 'kalimantan');
      const lm = islandCfg?.landmarks?.find((item) => item.id === target.landmarkId);
      if (lm) {
        enterLandmarkInterior(lm, islandCfg);
        showToast(msg, 'success');
        return;
      }
    }
  }

  if (target.kind === 'spot' && target.spotId) {
    navigateToSpot(target.spotId, { pushReturnHistory: true });
    showToast(msg, 'success');
    return;
  }
  if (target.kind === 'facility' && target.facilityId) {
    navigateToFacility(target.facilityId, { pushReturnHistory: true, toastMessage: msg });
    return;
  }
  if (target.kind === 'cosmos' && target.cosmosId) {
    navigateToCosmos(target.cosmosId, { pushReturnHistory: true, toastMessage: msg });
    return;
  }
  if (target.kind === 'dimension' && target.dimensionId) {
    navigateToDimension(target.dimensionId, { pushReturnHistory: true, toastMessage: msg });
    return;
  }
  if (target.kind === 'showcase' && target.houseModel) {
    navigateToDemoModel(DEFAULT_THEME_ID, target.houseModel, {
      pushReturnHistory: true,
      originIslandId: target.islandId || 'sumatra',
    });
    showToast(msg, 'success');
    return;
  }
  if (target.kind === 'theme' && target.themeId) {
    navigateToDemoTheme(target.themeId, {
      pushReturnHistory: true,
      originIslandId: target.islandId || 'jawa',
    });
    if (target.themeId === 'perahu-laut' && Array.isArray(target.anchor?.position)) {
      const ay = Number(target.anchor.position[1]) || 0;
      if (ay >= 7.5) {
        controls.goToFloor(3);
      } else if (ay >= 3.8) {
        controls.goToFloor(2);
      }
    }
    showToast(msg, 'success');
    return;
  }
  if (target.slug || target.houseSlug) {
    navigateToHouseSlug(target.slug || target.houseSlug, { pushReturnHistory: true });
    showToast(msg, 'success');
    return;
  }
  navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: true });
  showToast(msg, 'success');
}

function jumpToTreasureChestForAdmin(itemIndex = null) {
  const stageNum =
    itemIndex !== null && itemIndex !== undefined
      ? Math.max(0, Math.min(2, Number(itemIndex) || 0))
      : Math.max(0, Math.min(2, Number(treasureProgress?.stage) || 0));
  const target =
    stageNum === 0
      ? currentHuntPlan?.stage1
      : stageNum === 1
        ? currentHuntPlan?.stage2
        : currentHuntPlan?.stage3;
  navigateToTreasureTargetForAdmin(target, stageNum + 1);
}

/**
 * Memastikan daftar rumah publik di cache sesi terisi maksimal 1x per sesi agar
 * penentuan target Tahap 2 & Tahap 3 tetap konsisten (0 read tambahan bila sudah ter-cache).
 */
async function ensurePublicHousesCachedOnce() {
  if (hasPreloadedPublicCache) return;
  hasPreloadedPublicCache = true;
  try {
    await fetchPublicHouses({ forceRefresh: false });
    syncTreasureState();
  } catch {
    // Tetap berjalan lancar memakai fallback Rumah Demo + 3 Spot bila offline
  }
}

function syncTreasureHUDAndProps() {
  const stage2Active = isStage2TreasureActive();
  const stage = Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0));

  if (treasureBadgeEl) {
    treasureBadgeEl.textContent = stage >= 3 ? '✓' : `${stage}/3`;
  }

  // Selalu bersihkan 100% prop 3 Benda Harta Karun di seluruh 6 scene terlebih dahulu
  setBuildingTreasureDisplay({ mode: 'none' });
  spots.setTreasureDisplay({ mode: 'none' });
  facilities.setTreasureDisplay({ mode: 'none' });
  cosmos.setTreasureDisplay({ mode: 'none' });
  dimensions.setTreasureDisplay({ mode: 'none' });
  interiors.setTreasureDisplay({ mode: 'none' });
  active27hTreasurePosition = null;

  // ATURAN KETAT v2.9.0:
  // Perburuan 3 Benda Harta Karun WAJIB 100% TERSEMBUNYI saat Game Mode OFF, Tahap 1 (13 Anomali),
  // Tahap 3 (Void Hunter), maupun setelah keluar/selesai permainan!
  if (!stage2Active || !currentHuntPlan || stage >= 3) {
    syncAnomalyHuntVisuals();
    return;
  }

  if (
    activeStage === 'island' ||
    activeStage === 'papua-monument' ||
    isVoidArenaStage()
  ) {
    syncAnomalyHuntVisuals();
    return;
  }
  if (activeStage === 'building' && activeTerritoryId !== 'rumah') {
    syncAnomalyHuntVisuals();
    return;
  }

  const locCtx = {
    activeStage,
    activeSpotId,
    activeFacilityId,
    activeCosmosId,
    activeDimensionId,
    activeThemeId: getActiveThemeId(),
    activeHouseModel: currentHouse?.houseModel || '',
    activeInteriorContext,
    currentHouse,
  };

  const targetSetter =
    activeStage === 'spot'
      ? spots.setTreasureDisplay
      : activeStage === 'facility'
        ? facilities.setTreasureDisplay
        : activeStage === 'cosmos'
          ? cosmos.setTreasureDisplay
          : activeStage === 'dimension'
            ? dimensions.setTreasureDisplay
            : activeStage === 'interior'
              ? interiors.setTreasureDisplay
              : setBuildingTreasureDisplay;
  const propScale = activeStage === 'interior' ? 0.78 : 1.0;

  // Benda 1/3: Gulungan Peta Misterius 3D
  if (
    stage === 0 &&
    currentHuntPlan.stage1?.anchor &&
    matchesTreasureLocationKey(currentHuntPlan.stage1.locationKey, locCtx)
  ) {
    const s1 = currentHuntPlan.stage1;
    active27hTreasurePosition = s1.anchor.position;
    targetSetter({
      mode: 'map',
      mountStyle: s1.anchor.mountStyle || 'ground',
      position: s1.anchor.position,
      scale: propScale,
      label: '🗺️ Gulungan Peta Misterius (Harta Karun 1/3)',
    });
    syncAnomalyHuntVisuals();
    return;
  }

  // Benda 2/3: Relik Harta Tersamar 3D
  if (
    stage === 1 &&
    currentHuntPlan.stage2?.anchor &&
    matchesTreasureLocationKey(currentHuntPlan.stage2.locationKey, locCtx)
  ) {
    const s2 = currentHuntPlan.stage2;
    active27hTreasurePosition = s2.anchor.position;
    targetSetter({
      mode: 'anomaly',
      anomalyId: s2.item.id,
      mountStyle: s2.anchor.mountStyle || 'ground',
      position: s2.anchor.position,
      scale: propScale,
      label: `${s2.item.emoji} ${s2.item.name} (Harta Karun 2/3)`,
    });
    syncAnomalyHuntVisuals();
    return;
  }

  // Benda 3/3: Peti Harta Karun Siklus → Membuka & Memasuki Babak 3 Void Hunter!
  if (
    stage === 2 &&
    currentHuntPlan.stage3?.anchor &&
    matchesTreasureLocationKey(currentHuntPlan.stage3.locationKey, locCtx)
  ) {
    const s3 = currentHuntPlan.stage3;
    active27hTreasurePosition = s3.anchor.position;
    targetSetter({
      mode: 'chest',
      mountStyle: s3.anchor.mountStyle || 'ground',
      position: s3.anchor.position,
      scale: propScale,
      label: '💎 Peti Harta Karun Siklus (3/3 — Menuju Void Hunter)',
    });
  }
  syncAnomalyHuntVisuals();
}

function syncTreasureState() {
  treasureProgress = loadTreasureProgress();
  currentHuntPlan = resolveCycleHuntPlan({
    publicHouses: getCachedPublicHouses(),
    featuredConfig,
  });
  syncTreasureHUDAndProps();
}

function buildStage1MapCardIfMatch(slotId, { spotId = '' } = {}) {
  // 100% tersembunyi di mode normal (Game OFF), Tahap 1, maupun Tahap 3
  if (!isStage2TreasureActive()) return null;
  syncTreasureState();
  if (treasureProgress.stage !== 0) return null;

  const s1 = currentHuntPlan?.stage1;
  if (!s1) return null;

  const isEligibleSpotBoard = Boolean(spotId && slotId === 'papan-spot');
  const isEligibleDemoBoard =
    !spotId &&
    isCurrentHouseFeaturedDemo() &&
    (slotId === 'papan-taman' || slotId === 'rak-utama' || slotId === 'lantai2-publik');

  if (!isEligibleSpotBoard && !isEligibleDemoBoard) return null;

  const mountStyle = s1.anchor?.mountStyle || 'ground';
  return {
    locationTitle: `${s1.emoji || '🗺️'} ${s1.locationTitle}`,
    areaLabel: s1.anchor?.areaLabel || 'area sekitar lokasi',
    mountLabel: mountStyle !== 'ground' ? getMountStyleLabel(mountStyle) : '',
    onOpenJournal() {
      openTreasureJournalModal();
    },
  };
}

async function openTreasureJournalModal() {
  await ensurePublicHousesCachedOnce();
  syncTreasureState();
  openModalTreasureJournal({
    progress: treasureProgress,
    huntPlan: currentHuntPlan,
    featuredConfig,
    onVisitWinner(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
  });
}

async function handleSelectTreasureObject(interactiveType) {
  if (!isStage2TreasureActive()) return;
  syncTreasureState();

  if (interactiveType === 'treasure-stage1' && treasureProgress.stage === 0) {
    treasureProgress = saveTreasureProgress(1);
    ambientAudio.playAnomalyChime({ isFinal: false });
    await ensurePublicHousesCachedOnce();
    syncTreasureState();
    showToast('🗺️ Benda Harta Karun 1/3 (Gulungan Peta) ditemukan! Lanjut cari Benda 2/3.', 'success');
    openModalTreasureJournal({
      progress: treasureProgress,
      huntPlan: currentHuntPlan,
      featuredConfig,
      discoveryBanner:
        '🗺️ Benda Harta Karun 1/3 ditemukan! Ikuti petunjuk spasial di bawah untuk menemukan Benda 2/3.',
      onVisitWinner(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
    });
    return;
  }

  if (interactiveType === 'treasure-stage2' && treasureProgress.stage === 1) {
    const foundItem = currentHuntPlan?.stage2?.item;
    treasureProgress = saveTreasureProgress(2);
    ambientAudio.playAnomalyChime({ isFinal: false });
    syncTreasureState();
    showToast(
      `✨ Benda Harta Karun 2/3 (${foundItem?.emoji || '✨'} ${foundItem?.name || 'Relik'}) ditemukan! Tinggal 1 Peti Harta Karun terakhir!`,
      'success'
    );
    openModalTreasureJournal({
      progress: treasureProgress,
      huntPlan: currentHuntPlan,
      featuredConfig,
      discoveryBanner: `✨ Benda Harta Karun 2/3 (${foundItem?.emoji || '✨'} ${foundItem?.name || 'Relik'}) ditemukan! Temukan Peti Harta Karun (3/3) untuk membuka babak Void Hunter!`,
      onVisitWinner(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
    });
    return;
  }

  if (interactiveType === 'treasure-stage3' && treasureProgress.stage === 2) {
    // Babak 2 selesai (3/3 Benda Harta Karun terkumpul) → bersihkan prop harta karun & otomatis masuk Babak 3 Void Hunter!
    hasClosedVictoryModal = false;
    anomalyHunt.completeTreasureHunt();
    treasureProgress = saveTreasureProgress(3);
    setGameHudMode(true);
    ambientAudio.playAnomalyChime({ isFinal: true });
    syncTreasureState();
    wakeRenderer({ forceRender: true });
    showToast(
      '💎 3/3 Benda Harta Karun Terkumpul! Void Hunter Terbangun — Memasuki Benteng Void Hunter!',
      'success'
    );
    startOrEnterVoidFortress({ resetRun: true });
  }
}

function openSpotPinBoardModal(spotId, { initialTab = 'house' } = {}) {
  const spotCfg = getSpotConfig(spotId) || getSpotConfig(activeSpotId);
  if (!spotCfg) return;

  const spotBoardMeta = getSpotPublicBoardMeta(spotCfg.id);
  const resolvedLinks = resolveSpotBoardLinks(spotCfg.id);
  const footprintBoardId = buildFootprintBoardId({ spotId: spotCfg.id });

  const virtualSpotHouse = {
    id: spotCfg.id,
    slug: spotCfg.id,
    nama: spotCfg.name,
    name: spotCfg.name,
    isDemo: true,
    isPublic: true,
    ownerName: 'Spot Persinggahan',
    slots: { 'papan-spot': resolvedLinks },
  };

  openModalRak({
    slotId: 'papan-spot',
    house: virtualSpotHouse,
    isOwner: false,
    isSpotBoard: true,
    isCollectionBoard: true,
    initialTab,
    footerNoteOverride: isCurrentUserAdmin()
      ? `Spot Persinggahan (${spotBoardMeta?.boardKey || spotCfg.id}) • Mode Admin Aktif (Edit di Tempat)`
      : 'Spot Persinggahan Publik • Gunakan tab Tautan, Pin Saya & Jejak Publik',
    featuredConfig,
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    treasureStage1Card: buildStage1MapCardIfMatch('papan-spot', { spotId: spotCfg.id }),
    footprintBoardId,
    loadFootprints: ({ forceRefresh = false } = {}) =>
      loadPublicFootprintsOnce(footprintBoardId, { forceRefresh }),
    onAddFootprint: (boardId, message) => addPublicFootprint(currentUser, boardId, message),
    onDeleteFootprint: (boardId, entryId) =>
      deletePublicFootprintEntry(currentUser, boardId, entryId),
    facilityBoard: buildFacilityBoardAdapter(
      spotBoardMeta?.boardKey || spotCfg.id,
      spotCfg.boardTitle,
      null,
      { entityLabel: 'Spot Persinggahan' }
    ),
    slotMetaOverride: {
      name: `${spotCfg.emoji} ${spotCfg.boardTitle}`,
      location: spotCfg.boardLocation,
      accentClass: spotCfg.boardAccentClass,
      description: spotBoardMeta?.description || spotCfg.boardDescription,
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function resolveActiveIslandForNavPortals() {
  if (activeStage === 'facility') {
    return getFacilityConfig(activeFacilityId)?.islandId || activeIslandId;
  }
  if (activeStage === 'cosmos') return 'nusa-tenggara';
  if (activeStage === 'dimension') return 'maluku';
  if (activeStage === 'spot') {
    if (activeSpotId === 'spot-airship') return 'kalimantan';
    if (activeSpotId === 'spot-kapal-selam') return 'jawa';
    return activeIslandId === 'sulawesi' ? 'sulawesi' : 'jawa';
  }
  if (activeStage === 'building') {
    const themeId = getActiveThemeId();
    const modelId = String(currentHouse?.houseModel || '').trim().toLowerCase();
    if (themeId === 'perahu-laut' || themeId === 'bawah-air') return 'jawa';
    if (themeId === 'balon-angkasa' || themeId === 'gua-basement') return 'kalimantan';
    if (themeId === 'luar-angkasa') return 'nusa-tenggara';
    if (
      themeId === 'standar' &&
      ['sawah-kebun', 'kota-teknologi', 'kabin-pegunungan', 'oasis-gurun'].includes(modelId)
    ) {
      return 'sumatra';
    }
    return activeIslandId || 'bali';
  }
  return activeIslandId || 'bali';
}

function syncIslandNavPortals() {
  setBuildingIslandNavPortals({ visible: false });
  facilities.setIslandNavPortals({ visible: false });
  spots.setIslandNavPortals({ visible: false });
  cosmos.setIslandNavPortals({ visible: false });
  dimensions.setIslandNavPortals({ visible: false });

  const islandId = normalizeActiveIslandId(resolveActiveIslandForNavPortals());
  const activeThemeId = getActiveThemeId();
  const basePayload = {
    visible: true,
    islandId,
    activeStage,
    facilityId: activeFacilityId,
    spotId: activeSpotId,
    cosmosId: activeCosmosId,
    dimensionId: activeDimensionId,
    themeId: activeThemeId,
    houseModel: currentHouse?.houseModel || '',
    territoryId: activeTerritoryId,
  };

  if (activeStage === 'building') {
    const layout =
      activeThemeId === 'standar'
        ? 'building-standar'
        : activeThemeId === 'gua-basement'
          ? 'building-gua'
          : 'building-theme';
    setBuildingIslandNavPortals({ ...basePayload, layout });
  } else if (activeStage === 'facility') {
    facilities.setIslandNavPortals({ ...basePayload, layout: 'facility' });
  } else if (activeStage === 'spot') {
    spots.setIslandNavPortals({ ...basePayload, layout: 'spot' });
  } else if (activeStage === 'cosmos') {
    cosmos.setIslandNavPortals({ ...basePayload, layout: 'cosmos' });
  } else if (activeStage === 'dimension') {
    dimensions.setIslandNavPortals({ ...basePayload, layout: 'dimension' });
  }
}

function handleSelectIslandNavPortal(data) {
  if (!data) return;
  const targetIslandId = normalizeActiveIslandId(data.targetIslandId || resolveActiveIslandForNavPortals());

  if (data.navAction === 'island-map') {
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
    return;
  }

  const islandCfg = getActiveIslandConfig(targetIslandId);
  const landmark = islandCfg?.landmarks?.find((lm) => lm.id === data.targetLandmarkId);
  if (!landmark || landmark.locked || landmark.action?.type === 'papua-locked') {
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
    return;
  }

  // Reset jeda atmosfer pelarian 4 detik secara eksplisit saat pindah spot melingkar 360°
  escapeAtmosphere.restoreAll();
  activeIslandId = targetIslandId;

  const act = landmark.action || {};
  if (act.type === 'facility' && act.facilityId) {
    navigateToFacility(act.facilityId, {
      pushReturnHistory: true,
      toastMessage: `🧭 Berpindah ke ${landmark.emoji} ${landmark.name} (${islandCfg.name})`,
    });
  } else if (act.type === 'spot' && act.spotId) {
    navigateToSpot(act.spotId, { pushReturnHistory: true, originIslandId: targetIslandId });
  } else if (act.type === 'cosmos' && act.cosmosId) {
    navigateToCosmos(act.cosmosId, {
      pushReturnHistory: true,
      toastMessage: `🧭 Berpindah ke ${landmark.emoji} ${landmark.name} (${islandCfg.name})`,
    });
  } else if (act.type === 'dimension' && act.dimensionId) {
    navigateToDimension(act.dimensionId, {
      pushReturnHistory: true,
      toastMessage: `🧭 Berpindah ke ${landmark.emoji} ${landmark.name} (${islandCfg.name})`,
    });
  } else if (act.type === 'house-showcase') {
    navigateToDemoModel(act.themeId || DEFAULT_THEME_ID, act.houseModel || '', {
      pushReturnHistory: true,
      originIslandId: targetIslandId,
    });
  } else if (act.type === 'theme-picker' && act.themeId) {
    navigateToDemoTheme(act.themeId, { pushReturnHistory: true, originIslandId: targetIslandId });
  } else if (act.type === 'territory') {
    navigateToDemoModel(DEFAULT_THEME_ID, 'tropis-modern', {
      pushReturnHistory: true,
      originIslandId: targetIslandId,
    });
  } else if (act.type === 'collection-board') {
    enterLandmarkInterior(landmark, islandCfg);
  } else {
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
  }
}

function syncStageUI() {
  syncIslandNavPortals();
  const isIsland = activeStage === 'island';
  const isSpot = activeStage === 'spot';
  const isInterior = activeStage === 'interior';
  const isFacility = activeStage === 'facility';
  const isCosmos = activeStage === 'cosmos';
  const isDimension = activeStage === 'dimension';
  const isPapuaMonument = activeStage === 'papua-monument';
  const isVoidArena = isVoidArenaStage();
  const isRestDim = isRestDimensionStage();
  const isLabyrinth = isBasementLabyrinthStage();
  const territory = getTerritoryConfig(activeTerritoryId);
  const spotCfg = activeSpotId ? getSpotConfig(activeSpotId) : null;
  const facCfg = activeFacilityId ? getFacilityConfig(activeFacilityId) : null;
  const cosmosCfg = activeCosmosId ? getCosmosConfig(activeCosmosId) : null;
  const dimCfg = activeDimensionId ? getDimensionConfig(activeDimensionId) : null;
  const islandCfg = getActiveIslandConfig(activeIslandId);
  const shortIslandName =
    islandCfg.id === 'nusa-tenggara' ? 'Kep. NTT' : `Pulau ${islandCfg.shortName}`;

  if (toggleIslandButton) {
    toggleIslandButton.setAttribute('aria-pressed', String(isIsland));
    toggleIslandButton.title = isIsland
      ? 'Kembali masuk ke bangunan / fasilitas / dunia kosmos / dimensi / spot aktif'
      : `Buka Peta 3D ${islandCfg.name}`;
    if (isIsland) {
      if (toggleIslandIcon) {
        toggleIslandIcon.textContent = spotCfg
          ? spotCfg.emoji
          : activeGameId === 'papua-monumen'
            ? '🧭'
            : dimCfg
              ? dimCfg.emoji
              : cosmosCfg
                ? cosmosCfg.emoji
                : facCfg
                  ? facCfg.emoji
                  : territory.emoji;
      }
      if (toggleIslandLabel) {
        toggleIslandLabel.textContent = spotCfg
          ? `Ke ${spotCfg.shortName}`
          : activeGameId === 'papua-monumen'
            ? 'Ke Monumen'
            : dimCfg
              ? `Ke ${dimCfg.shortName}`
              : cosmosCfg
                ? `Ke ${cosmosCfg.shortName}`
                : facCfg
                  ? `Ke ${facCfg.shortName}`
                  : `Masuk ${territory.name.split(' ')[0]}`;
      }
      toggleIslandButton.classList.remove(
        'hud-glass',
        'border-teal-300/40',
        'text-teal-100',
        'hover:border-teal-300/70',
        'hover:bg-slate-900/65',
        'hover:text-white'
      );
      toggleIslandButton.classList.add(
        'border-teal-300',
        'bg-teal-400/95',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
    } else {
      if (toggleIslandIcon) {
        toggleIslandIcon.textContent =
          islandCfg.id === 'papua'
            ? '🗻'
            : islandCfg.id === 'maluku'
              ? '✨'
              : islandCfg.id === 'nusa-tenggara'
                ? '🌌'
                : '🏝️';
      }
      if (toggleIslandLabel) toggleIslandLabel.textContent = shortIslandName;
      toggleIslandButton.classList.remove(
        'border-teal-300',
        'bg-teal-400/95',
        'text-slate-950',
        'hover:bg-teal-300',
        'hover:text-slate-950'
      );
      toggleIslandButton.classList.add(
        'hud-glass',
        'border-teal-300/40',
        'text-teal-100',
        'hover:border-teal-300/70',
        'hover:bg-slate-900/65',
        'hover:text-white'
      );
    }
  }

  if (resetIslandLabelEl) {
    resetIslandLabelEl.textContent = `Reset Sudut ${islandCfg.shortName}`;
  }
  if (resetIslandButton) {
    resetIslandButton.title = `Kembalikan sudut kamera ${islandCfg.name} ke posisi awal`;
  }

  const { next: leftNeighbor, prev: rightNeighbor } = getNeighborIslands(islandCfg.id);
  if (islandRingLeftButton && leftNeighbor) {
    const leftTitle = `⬅ ${leftNeighbor.name}${leftNeighbor.status !== 'active' ? ' (Belum Dipetakan)' : ''}`;
    islandRingLeftButton.title = leftTitle;
    islandRingLeftButton.setAttribute('aria-label', leftTitle);
  }
  if (islandRingRightButton && rightNeighbor) {
    const rightTitle = `${rightNeighbor.name} ➡${rightNeighbor.status !== 'active' ? ' (Belum Dipetakan)' : ''}`;
    islandRingRightButton.title = rightTitle;
    islandRingRightButton.setAttribute('aria-label', rightTitle);
  }

  buildingControlsBar?.classList.toggle('hidden', isIsland);
  buildingControlsBar?.classList.toggle('flex', !isIsland);

  islandControlsBar?.classList.toggle('hidden', !isIsland);
  islandControlsBar?.classList.toggle('flex', isIsland);

  if (resetButton) {
    resetButton.title = isRestDim
      ? 'Kembalikan sudut kamera ke pelataran awal Dimensi Peristirahatan'
      : isLabyrinth
        ? 'Kembalikan posisi ke ambang masuk lorong batu'
      : isInterior
      ? 'Kembalikan kamera ke posisi awal ruangan interior'
      : isVoidArena
        ? 'Kembalikan sudut kamera ke posisi awal arena'
      : isPapuaMonument
        ? 'Kembalikan kamera ke gerbang selatan Monumen Papua'
        : isSpot
          ? 'Kembalikan sudut pandang awal Spot Persinggahan'
          : isDimension
            ? 'Kembalikan kamera ke Dataran Utama dimensi elemen'
            : isCosmos
              ? 'Kembalikan kamera ke gerbang depan dunia kosmos'
              : isFacility
                ? 'Kembalikan kamera ke depan gerbang fasilitas'
                : 'Kembalikan kamera ke depan gerbang';
  }
  if (resetPosLabelEl) {
    resetPosLabelEl.textContent = isRestDim
      ? 'Reset Posisi'
      : isLabyrinth
        ? 'Reset Lorong'
      : isInterior
      ? 'Reset Posisi Ruangan'
      : isVoidArena
        ? 'Reset Posisi Arena'
      : isPapuaMonument
        ? 'Reset Posisi Monumen'
        : isSpot
          ? 'Reset Sudut Spot'
          : isDimension
            ? 'Reset ke Dataran Utama'
            : isCosmos
              ? 'Reset Posisi Kosmos'
              : 'Reset Posisi ke Gerbang';
  }

  if (controlsHintEl) {
    const landmarkNames = islandCfg.landmarks.map((lm) => lm.shortName).join(', ');
    const activeInteriorTpl =
      isInterior && activeInteriorContext?.templateId
        ? INTERIOR_TEMPLATES[activeInteriorContext.templateId]
        : null;
    const isRoomInterior = isInterior && isRoomInteriorTemplate(activeInteriorContext?.templateId);
    const facilityHintText =
      facCfg?.id === 'bali-sekolah'
        ? '<p><strong class="text-white">Gedung Sekolah (Mode Jalan 360°):</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Koridor Lt. 1:</strong> Klik <strong>Ruang Guru</strong> (3 Tab) • <strong>Ruang Kelas 3D</strong> • <strong>Ruang Loker Murid</strong> • <strong>Gerbang Keluar</strong></p>'
        : facCfg?.id === 'bali-pasar'
          ? '<p><strong class="text-white">Pasar Ekosistem (Plaza 360°):</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek Interaktif:</strong> Klik <strong>Kios Utama</strong> (3 Tab) • <strong>Lapak Pin</strong> • <strong>Papan Jejak</strong> • <strong>Gerbang Keluar</strong></p>'
          : facCfg?.id === 'bali-balai-latihan'
            ? '<p><strong class="text-white">Balai Latihan & Meditasi (Pendopo 360°):</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek Interaktif:</strong> Klik <strong>Meja Panduan Latihan</strong> (CCL & 3 Tab) • <strong>Sudut Catatan Pribadi</strong> • <strong>Gerbang Keluar</strong></p>'
            : '<p><strong class="text-white">Bengkel & Garasi (Halaman 360°):</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek Interaktif:</strong> Klik <strong>Meja Kerja & Referensi</strong> (3 Tab & CCL) • <strong>Lemari Perkakas Pin</strong> • <strong>Gerbang Keluar</strong></p>';
    const cosmosHintText =
      cosmosCfg?.id === 'ntt-roket'
        ? '<p><strong class="text-white">Wahana Roket &amp; Antariksa (360° + Jalur Inspeksi):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek &amp; Portal:</strong> Klik <strong>Papan Misi</strong> (3 Tab) • <strong>Loker Log Astronot</strong> • <strong>Papan Jejak Kru</strong> • Portal Transit di luar pagar</p>'
        : cosmosCfg?.id === 'ntt-planet-alien'
          ? '<p><strong class="text-white">Planet Alien (360° + Jalur Eksplorasi):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek &amp; Portal:</strong> Klik <strong>Monolit Riset Alien</strong> (3 Tab) • <strong>Kapsul Pin Ekspedisi</strong> • <strong>Papan Jejak</strong> • Portal Transit luar pagar</p>'
          : cosmosCfg?.id === 'ntt-dataran-terbang'
            ? '<p><strong class="text-white">Dataran Terbang Melayang (360° + Jembatan Energi):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek &amp; Portal:</strong> Klik <strong>Altar Puncak</strong> (3 Tab) • <strong>Pilar Pin Pribadi</strong> • <strong>Papan Jejak Langit</strong> • Jembatan Cincin Energi 360°</p>'
            : '<p><strong class="text-white">Pangkalan Orbit Nusantara (360° + Jalur EVA):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Objek &amp; Portal:</strong> Klik <strong>Konsol Komando Orbit</strong> (3 Tab) • <strong>Loker Data Orbit</strong> • <strong>Papan Jejak Orbit</strong> • Portal EVA luar pagar</p>';
    const dimensionHintText = `<p><strong class="text-white">${dimCfg?.emoji || '✨'} ${dimCfg?.name || 'Dimensi Elemen'} (Langit Murni 360°):</strong> WASD / Panah • Drag menoleh • Tap dataran • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Navigasi Astral &amp; Portal:</strong> Klik <strong>Lambang Astral</strong> (lompat antar 5 dataran) • <strong>Monumen Elemen</strong> (3 Tab) • Dongak ke <strong>5 Portal Langit Identik</strong></p>`;
    const papuaMonumentHintText =
      '<p><strong class="text-white">🧭 Monumen Perburuan Papua (Mode Jalan 360°):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Interaksi Plaza:</strong> Klik <strong>🔮 Altar Pemantau Anomali</strong> (Progres &amp; Kontrol) • <strong>Gerbang Segel Void Hunter</strong> (utara) • <strong>↩ Pulau Papua</strong> (selatan)</p>';
    const voidArenaHintText =
      activeStage === 'void-heaven'
        ? '<p><strong class="text-white">✨ Dimensi Surga — Suaka Cahaya (Waktu Jeda):</strong> WASD / Panah • Drag menoleh • Tap lantai • Void Hunter tidak dapat masuk</p><p><strong class="text-white">Jelajah Damai:</strong> Kunjungi <strong>3 Pemandangan Putih</strong> (Awan, Cermin, Serambi), baca <strong>📜 Prasasti</strong>, atau keluar lewat <strong>✨ Gerbang Cahaya</strong></p>'
        : activeStage === 'void-hell'
          ? (() => {
              const vcSnap = voidChase.getSnapshot();
              const hellMeta =
                HELL_DIMENSION_META[vcSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera'];
              const comp = vcSnap.hellPortalComposition;
              return `<p><strong class="text-white">${hellMeta.emoji} ${hellMeta.shortTitle} — Lapisan #${vcSnap.hellDepth || 1} (0 Petunjuk):</strong> WASD / Panah • Drag menoleh • Tap lantai untuk menghindar!</p><p><strong class="text-white">${comp.total} Portal Bertingkat (${comp.escapeFraction} Keluar • 1 Surga • ${comp.loopCount} Loop):</strong> ${hellMeta.subtitle}</p>`;
            })()
          : '<p><strong class="text-white">🎭 Benteng Void Hunter (Tahap 3 • 0 Petunjuk):</strong> WASD / Panah • Drag menoleh • Tap lantai untuk menghindar dari Void Hunter!</p><p><strong class="text-white">9 Portal Mistik &amp; 4 Sigil Lantai (+6d):</strong> Waspadai pergeseran ruang Void yang menyusutkan waktu (40→32→25→19→15d)</p>';
    controlsHintEl.innerHTML = isRestDim
      ? '<p><strong class="text-white">🕊️ Dimensi Peristirahatan (Ruang Jeda Sunyi):</strong> WASD / Panah • Drag menoleh • Tap lantai • Zoom −/+</p><p><strong class="text-white">Eksplorasi Hening:</strong> Klik <strong>9 Tugu Prasasti Sunyi</strong> untuk membaca pengingat, atau melangkah ke <strong>Gerbang Keluar</strong> saat sudah siap</p>'
      : isLabyrinth
        ? '<p><strong class="text-white">🧱 Labirin Bawah Tanah:</strong> WASD / Panah • Drag menoleh • Tap lantai untuk menelusuri lorong batu</p><p><strong class="text-white">Cari Jalan Keluar:</strong> Pilih salah satu <strong>Pintu Lorong Batu</strong> (hanya 1 Jalan Keluar Sejati), atau tekan <strong>🏳 Menyerah</strong> di HUD atas</p>'
      : isIsland
      ? `<p><strong class="text-white">${islandCfg.name} (${islandCfg.regionTag}):</strong> Drag untuk putar • Scroll / Cubit 2 jari / +/- untuk zoom</p><p><strong class="text-white">${islandCfg.landmarks.length} ${islandCfg.layoutMode === 'elements-5' ? 'Dimensi Elemen' : islandCfg.layoutMode === 'papua-game' ? 'Wilayah Game Papua' : 'Konsep Pulau'}:</strong> Klik landmark (${landmarkNames}) • Gunakan <strong>🗺️ Peta Nusantara</strong> untuk pindah pulau</p>`
      : isInterior
        ? isRoomInterior ||
            activeInteriorContext?.templateId === 'interior-dapur' ||
            activeInteriorContext?.templateId === 'interior-garasi'
          ? `<p><strong class="text-white">${activeInteriorTpl?.name || 'Interior Kamar 3D'}:</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Interaksi:</strong> Klik <strong>${activeInteriorTpl?.primaryHint || 'Meja Belajar'}</strong> (Tautan) • <strong>${activeInteriorTpl?.pinHint || 'Lemari Memori'}</strong> (Pin Saya) • <strong>${activeInteriorTpl?.exitHint || 'Pintu Keluar'}</strong></p>`
          : '<p><strong class="text-white">Interior Modular 3D (0 DB):</strong> WASD / Panah • Drag menoleh • Zoom −/+ (Wide FOV 84°) • Mode Atas</p><p><strong class="text-white">Interaksi:</strong> Klik <strong>Layar / Konsol Utama</strong> (Koleksi CCL) • <strong>Papan Pin Samping</strong> • <strong>Pintu Keluar</strong></p>'
        : isVoidArena
          ? voidArenaHintText
        : isPapuaMonument
          ? papuaMonumentHintText
          : isDimension
          ? dimensionHintText
          : isCosmos
            ? cosmosHintText
          : isFacility
            ? facilityHintText
            : isSpot
              ? '<p><strong class="text-white">Spot Persinggahan 3D (0 DB):</strong> WASD / Panah • Drag menoleh • Tap lantai dek • Mode Atas</p><p><strong class="text-white">Objek Interaktif:</strong> Klik lanskap 3D untuk jelajahi tema terkait • Klik Papan Info untuk <strong>📌 Pin Pribadi</strong></p>'
              : '<p><strong class="text-white">PC:</strong> WASD / Panah • Drag menoleh • Scroll / +/- untuk zoom</p><p><strong class="text-white">HP / PC:</strong> Tap lantai (jejak panah) • Cubit 2 jari zoom • Masuk rumah klik rak</p>';
  }

  syncGameHudModeUI();
}

/**
 * Menyinkronkan identitas visual 3D (Scene Bangunan, Scene Spot Persinggahan & Scene Peta Pulau)
 * serta HUD atas kiri secara terisolasi penuh tanpa kebocoran atmosfer.
 */
function syncHouseVisualsAndHUD(loadingLabel = null) {
  if (!houseTitleEl || !houseSubtitleEl || !houseStatusDotEl) return;

  if (loadingLabel) {
    houseTitleEl.textContent = loadingLabel;
    houseSubtitleEl.textContent = 'Mengambil data dari Firestore...';
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 animate-pulse rounded-full bg-sky-400';
    return;
  }

  // Pulihkan dulu override atmosfer pelarian ke scene asli sebelum scene menerapkan warna/Siklus Waktu aslinya
  escapeAtmosphere.restoreBeforeSceneSync();

  const identity = resolveHouseIdentity(currentHouse);
  const territory = getTerritoryConfig(activeTerritoryId);
  const activeThemeId = getActiveThemeId();
  const envTheme = getThemeConfig(activeThemeId);
  const ownerMode = isCurrentUserOwner();
  resolvedTimePhase = resolveTimePhase(timeCycleMode);
  syncTimeButtonUI();

  if (activeStage === 'interior' && activeInteriorContext) {
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    resetThemeForIsland();

    if (isRoomInteriorTemplate(activeInteriorContext.templateId)) {
      const isSchoolLocker = activeInteriorContext.templateId === 'interior-loker';
      const roomDef = getRoomDefinition(activeInteriorContext.roomId);
      const privacy = isSchoolLocker
        ? 'public'
        : getEffectiveRoomPrivacy(currentHouse, activeInteriorContext.roomId);
      const isPrivate = !isSchoolLocker && privacy === 'private';
      const tplCfg =
        INTERIOR_TEMPLATES[activeInteriorContext.templateId] ||
        INTERIOR_TEMPLATES['interior-kamar'];

      // Guard keamanan:
      // 1) Jika user logout saat berada di dalam Ruang Loker Murid Sekolah -> keluar tepat ke koridor Gedung Sekolah
      // 2) Jika pemilik logout saat berada di dalam Kamar Privat rumah biasa -> keluar ke Rumah
      if (isSchoolLocker && !currentUser) {
        const returnFacilityId = activeInteriorContext.returnFacilityId || 'bali-sekolah';
        const returnToFacility = activeInteriorContext.returnStage === 'facility';
        const returnFloor = activeInteriorContext.returnFloor || 2;
        activeInteriorContext = null;
        interiors.hideAll();
        if (returnToFacility) {
          returnToFacilityCorridor(returnFacilityId, {
            toastMessage: '🔐 Anda keluar dari Ruang Loker Murid karena sesi login berakhir.',
          });
          return;
        }
        activeStage = 'building';
        activeTerritoryId = 'sekolah';
        if (returnFloor === 2 && controls.getFloorLevel() !== 2) {
          controls.goToFloor(2);
        }
        showToast('🔐 Anda keluar dari Ruang Loker Murid karena sesi login berakhir.', 'info');
      } else if (isPrivate && !ownerMode) {
        activeInteriorContext = null;
        interiors.hideAll();
        activeStage = 'building';
        showToast('🔒 Anda keluar dari Kamar Privat karena sesi pemilik berakhir.', 'info');
      } else {
        const isSchoolRoom = activeInteriorContext.territoryId === 'sekolah';
        const schoolDoorLabels = isSchoolRoom ? getTerritoryConfig('sekolah')?.roomDoorLabels : null;
        const roomLabel = isSchoolLocker
          ? 'Ruang Loker Murid'
          : (schoolDoorLabels && schoolDoorLabels[activeInteriorContext.roomId]) ||
            roomDef?.name ||
            tplCfg.name;
        const originDisplayName = isSchoolRoom ? 'Sekolah' : identity.nama;

        interiors.setActiveInterior({
          templateId: tplCfg.id,
          roomLabel,
          privacy,
          houseName: originDisplayName,
          houseModel: resolveHouseModel(activeThemeId, currentHouse.houseModel),
        });

        if (houseEmblemEl) {
          houseEmblemEl.textContent = isPrivate ? '🔒' : tplCfg.emoji;
        }
        houseTitleEl.textContent = roomLabel;
        houseSubtitleEl.textContent = isSchoolLocker
          ? `${originDisplayName} • Loker Pribadi (${currentUser?.displayName || 'User Login'})`
          : `${originDisplayName} • ${tplCfg.name} • ${isPrivate ? 'Privat (Pemilik)' : 'Publik'}`;
        houseStatusDotEl.className = isSchoolLocker
          ? 'h-2 w-2 shrink-0 rounded-full bg-violet-400'
          : isPrivate
            ? 'h-2 w-2 shrink-0 rounded-full bg-amber-400'
            : 'h-2 w-2 shrink-0 rounded-full bg-emerald-400';

        if (returnThemeButton) {
          returnThemeButton.classList.remove('hidden');
          returnThemeButton.classList.add('flex');
          if (returnThemeLabel) {
            returnThemeLabel.textContent = isSchoolRoom ? 'Ke Sekolah' : 'Kembali';
          }
        }
        document.title = `${isPrivate ? '🔒' : tplCfg.emoji} ${roomLabel} — ${originDisplayName}`;

        if (floorDownButton) {
          floorDownButton.classList.add('hidden');
          floorDownButton.classList.remove('flex');
        }
        syncViewModeUI(interiorControls.getViewMode());
        syncStageUI();
        syncTreasureState();
        syncAmbientAudioContext({ isIndoor: true });
        wakeRenderer({ forceRender: true });
        return;
      }
    } else if (
      activeInteriorContext.templateId === 'interior-dapur' ||
      activeInteriorContext.templateId === 'interior-garasi'
    ) {
      const isGarageWing = activeInteriorContext.templateId === 'interior-garasi';
      const resolvedModel = resolveHouseModel(
        activeThemeId,
        currentHouse?.houseModel || demoModelOverride
      );
      const wingMetaByModel = {
        'pendopo-nusantara': {
          garageTitle: 'Paviliun Garasi & Bengkel',
          garageEmoji: '🏛️',
          kitchenTitle: 'Dapur Pawon Lantai 1',
          kitchenEmoji: '🍲',
        },
        'studio-bengkel': {
          garageTitle: 'Gudang Kereta & Garasi Kastil',
          garageEmoji: '🏰',
          kitchenTitle: 'Dapur Kastil Lantai 1',
          kitchenEmoji: '🏰',
        },
        'sawah-kebun': {
          garageTitle: 'Lumbung Alat & Garasi Sawah',
          garageEmoji: '🌾',
          kitchenTitle: 'Dapur Tungku Lantai 1',
          kitchenEmoji: '🔥',
        },
        'kota-teknologi': {
          garageTitle: 'Garasi Hover & Kapsul',
          garageEmoji: '🛸',
          kitchenTitle: 'Dapur Sintesis Lantai 1',
          kitchenEmoji: '🛸',
        },
        'kabin-pegunungan': {
          garageTitle: 'Gudang Kayu & Garasi Kabin',
          garageEmoji: '🪵',
          kitchenTitle: 'Dapur Kabin Lantai 1',
          kitchenEmoji: '🪵',
        },
        'oasis-gurun': {
          garageTitle: 'Garasi Rover Gurun',
          garageEmoji: '🏜️',
          kitchenTitle: 'Dapur Habitat Lantai 1',
          kitchenEmoji: '🏜️',
        },
      };
      const wingMeta = wingMetaByModel[resolvedModel] || null;
      const isAquaTheme = activeThemeId === 'bawah-air';
      const isSpaceTheme = activeThemeId === 'luar-angkasa';
      const wingTitle = isGarageWing
        ? isAquaTheme
          ? 'Dock Kapsul Pelontar Kapal Selam'
          : isSpaceTheme
            ? 'Hanggar Kapsul Pelontar & Pesawat Mini'
            : wingMeta?.garageTitle || 'Ruang Garasi & Bengkel Pribadi'
        : isAquaTheme
          ? 'Ruang Makan & Galley Kapal Selam'
          : isSpaceTheme
            ? 'Ruang Makan & Galley Orbital'
            : wingMeta?.kitchenTitle || 'Ruang Dapur Lantai 1';
      const wingEmoji = isAquaTheme
        ? '🫧'
        : isSpaceTheme
          ? '🚀'
          : isGarageWing
            ? wingMeta?.garageEmoji || '🚗'
            : wingMeta?.kitchenEmoji || '🍳';

      interiors.setActiveInterior({
        templateId: activeInteriorContext.templateId,
        houseName: identity.nama,
        houseModel: resolvedModel,
        themeId: activeThemeId,
      });

      if (houseEmblemEl) {
        houseEmblemEl.textContent = wingEmoji;
      }
      houseTitleEl.textContent = wingTitle;
      houseSubtitleEl.textContent = `${identity.nama} • Ruang Modular Lantai 1 (0 Biaya DB)`;
      houseStatusDotEl.className = isGarageWing
        ? 'h-2 w-2 shrink-0 rounded-full bg-sky-400'
        : 'h-2 w-2 shrink-0 rounded-full bg-orange-400';

      if (returnThemeButton) {
        returnThemeButton.classList.remove('hidden');
        returnThemeButton.classList.add('flex');
        if (returnThemeLabel) {
          returnThemeLabel.textContent = 'Kembali';
        }
      }
      document.title = `${wingEmoji} ${wingTitle} — ${identity.nama}`;

      if (floorDownButton) {
        floorDownButton.classList.add('hidden');
        floorDownButton.classList.remove('flex');
      }
      syncViewModeUI(interiorControls.getViewMode());
      syncStageUI();
      syncTreasureState();
      syncAmbientAudioContext({ isIndoor: true });
      wakeRenderer({ forceRender: true });
      return;
    } else if (activeInteriorContext.templateId === 'interior-apollo-cockpit') {
      interiors.setActiveInterior({
        templateId: 'interior-apollo-cockpit',
      });

      if (houseEmblemEl) {
        houseEmblemEl.textContent = '🚀';
      }
      houseTitleEl.textContent = 'Kabin Kokpit Wahana Apollo';
      houseSubtitleEl.textContent = 'Kepulauan Nusa Tenggara • Wahana Roket (0 Biaya DB)';
      houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-orange-400';

      if (returnThemeButton) {
        returnThemeButton.classList.remove('hidden');
        returnThemeButton.classList.add('flex');
        if (returnThemeLabel) {
          returnThemeLabel.textContent = 'Ke Landasan';
        }
      }
      document.title = '🚀 Kabin Kokpit Wahana Apollo — Rumah Memori 3D';

      if (floorDownButton) {
        floorDownButton.classList.add('hidden');
        floorDownButton.classList.remove('flex');
      }
      syncViewModeUI(interiorControls.getViewMode());
      syncStageUI();
      syncTreasureState();
      syncAmbientAudioContext({ isIndoor: true });
      wakeRenderer({ forceRender: true });
      return;
    } else {
      const variantCfg = getCinemaVariantConfig(activeInteriorContext.variant);
      const lm = activeInteriorContext.landmark;
      const isl = activeInteriorContext.islandCfg || getActiveIslandConfig(activeIslandId);

      interiors.setActiveInterior({
        templateId: 'interior-cinema',
        variant: variantCfg.id,
        landmarkName: lm?.name || variantCfg.name,
        islandName: isl.name,
      });

      if (houseEmblemEl) {
        houseEmblemEl.textContent = lm?.emoji || variantCfg.emoji;
      }
      houseTitleEl.textContent = lm?.name || variantCfg.name;
      houseSubtitleEl.textContent = `${isl.name} • Interior 3D (0 Biaya DB)`;
      houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-violet-400';

      if (returnThemeButton) {
        returnThemeButton.classList.remove('hidden');
        returnThemeButton.classList.add('flex');
        if (returnThemeLabel) {
          returnThemeLabel.textContent = `Ke ${isl.shortName}`;
        }
      }
      document.title = `${lm?.emoji || variantCfg.emoji} ${lm?.name || variantCfg.name} — Rumah Memori 3D`;

      if (floorDownButton) {
        floorDownButton.classList.add('hidden');
        floorDownButton.classList.remove('flex');
      }
      syncViewModeUI(interiorControls.getViewMode());
      syncStageUI();
      syncTreasureState();
      syncAmbientAudioContext({ isIndoor: true });
      wakeRenderer({ forceRender: true });
      return;
    }
  }

  // Pastikan seluruh grup Interior 3D tersembunyi saat berada di Rumah, Pulau, Fasilitas, Kosmos, Dimensi, Monumen Papua, Arena Void, atau Spot
  interiors.hideAll();

  if (isRestDimensionStage()) {
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    voidChaseScenes.hideAll();
    voidChaseRaycaster?.clearHover?.();
    resetThemeForIsland();

    document.body.classList.add('rest-dimension-mode');
    document.body.classList.remove('labyrinth-mode');
    if (labyrinthHudBarEl) {
      labyrinthHudBarEl.classList.add('hidden');
      labyrinthHudBarEl.classList.remove('flex');
    }

    if (houseEmblemEl) houseEmblemEl.textContent = '🕊️';
    houseTitleEl.textContent = 'Dimensi Peristirahatan';
    houseSubtitleEl.textContent = 'Ruang Jeda Sunyi • Tanpa Waktu • Tanpa Kejaran';
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-amber-200';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(restDimensionControls?.getViewMode?.() || 'walk');

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = 'Kembali';
      }
    }
    document.title = '🕊️ Dimensi Peristirahatan — Rumah Memori 3D';

    syncStageUI();
    syncNorthLandmarkAndWeather();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  if (isBasementLabyrinthStage()) {
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    voidChaseScenes.hideAll();
    voidChaseRaycaster?.clearHover?.();
    resetThemeForIsland();

    document.body.classList.remove('rest-dimension-mode');
    document.body.classList.add('labyrinth-mode');
    hideRestSteleCard();
    const labState = basementLabyrinthInstance?.getState?.() || { depth: 1 };
    updateLabyrinthDepthHud(labState.depth);

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    document.title = `🧱 Labirin Bawah Tanah — Lorong #${labState.depth} — Rumah Memori 3D`;

    syncStageUI();
    syncNorthLandmarkAndWeather();
    syncAmbientAudioContext({ isIndoor: true });
    syncBasementLabyrinthAudioState({ isIdle: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  // Isolasi penuh: bersihkan body class & instance lazy saat berada di luar Dimensi Peristirahatan / Labirin
  document.body.classList.remove('rest-dimension-mode');
  document.body.classList.remove('labyrinth-mode');
  hideRestSteleCard();
  if (restDimensionInstance) {
    disposeRestDimension();
  }
  if (basementLabyrinthInstance) {
    disposeBasementLabyrinth();
  }

  if (isVoidArenaStage()) {
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    resetThemeForIsland();

    const isHell = activeStage === 'void-hell';
    const isHeaven = activeStage === 'void-heaven';
    const vcSnap = voidChase.getSnapshot();
    const heavenMeta = isHeaven
      ? HEAVEN_SUBVIEW_META[vcSnap.heavenView] || HEAVEN_SUBVIEW_META.plaza
      : null;
    const hellMeta = isHell
      ? HELL_DIMENSION_META[vcSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera']
      : null;
    const hellComp = vcSnap.hellPortalComposition;

    if (houseEmblemEl) {
      houseEmblemEl.textContent = isHeaven
        ? heavenMeta.emoji
        : isHell
          ? hellMeta.emoji
          : '🎭';
    }
    houseTitleEl.textContent = isHeaven
      ? heavenMeta.title
      : isHell
        ? `${hellMeta.shortTitle} — Lapisan #${vcSnap.hellDepth || 1}`
        : `Benteng Void Hunter — ${vcSnap.voidLayerName}`;
    houseSubtitleEl.textContent = isHeaven
      ? heavenMeta.subtitle
      : isHell
        ? `${hellMeta.subtitle} • ${hellComp.total} Portal (${hellComp.escapeFraction}) • Batas ${Math.round(vcSnap.maxTimerSec || 40)}d`
        : `Tahap 3 • 9 Portal Mistik • 4 Sigil Lantai (+6d) • Batas ${vcSnap.currentTimerCapSec}d`;
    houseStatusDotEl.className = isHeaven
      ? 'h-2 w-2 shrink-0 rounded-full bg-amber-300'
      : isHell
        ? 'h-2 w-2 shrink-0 animate-pulse rounded-full bg-orange-400'
        : 'h-2 w-2 shrink-0 animate-pulse rounded-full bg-rose-500';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(voidChaseControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = '🏳 Menyerah';
      }
    }
    document.title = `${houseEmblemEl?.textContent || '🎭'} ${houseTitleEl.textContent} — Rumah Memori 3D`;

    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: !isHeaven });
    wakeRenderer({ forceRender: true });
    return;
  }

  // Isolasi penuh: bersihkan arena Void Hunter (fog, shake, boss, hover) saat berada di dunia normal!
  voidChaseScenes.hideAll();
  voidChaseRaycaster?.clearHover?.();

  if (activeStage === 'papua-monument') {
    activeGameId = 'papua-monumen';
    activeIslandId = 'papua';
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    resetThemeForIsland();
    papuaMonument.setTopViewMode(papuaMonumentControls.getViewMode() === 'drone');

    const huntSnap = anomalyHunt.getSnapshot();
    papuaMonument.syncProgress(huntSnap.foundCount, huntSnap.stage);

    if (houseEmblemEl) {
      houseEmblemEl.textContent = '🧭';
    }
    houseTitleEl.textContent = 'Monumen Perburuan Papua';
    houseSubtitleEl.textContent = `Pulau Papua • 13 Pilar Relik (${huntSnap.foundCount}/13) • 0 Biaya DB`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-teal-400';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(papuaMonumentControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = 'Ke Papua';
      }
    }
    document.title = '🧭 Monumen Perburuan Papua — Rumah Memori 3D';

    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  if (activeStage === 'dimension') {
    const dimCfg = getDimensionConfig(activeDimensionId) || getDimensionConfig('maluku-eter');
    activeDimensionId = dimCfg.id;
    activeIslandId = normalizeActiveIslandId(dimCfg.islandId);
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    resetThemeForIsland();
    dimensions.setTopViewMode(dimensionControls.getViewMode() === 'drone');

    const topOriginSnap = returnRouteStack[returnRouteStack.length - 1];
    const hasOutdoorOrigin = Boolean(
      topOriginSnap &&
        topOriginSnap.stage !== 'dimension' &&
        topOriginSnap.stage !== 'island'
    );
    const originShortLabel = hasOutdoorOrigin
      ? topOriginSnap.stage === 'cosmos'
        ? getCosmosConfig(topOriginSnap.kosmos)?.shortName || 'Dunia Kosmos'
        : topOriginSnap.stage === 'facility'
          ? getFacilityConfig(topOriginSnap.fasilitas)?.shortName || 'Fasilitas'
          : topOriginSnap.stage === 'spot'
            ? getSpotConfig(topOriginSnap.spot)?.shortName || 'Spot'
            : topOriginSnap.slug
              ? `Rumah ${topOriginSnap.slug}`
              : 'Rumah Asal'
      : 'Pulau Maluku';

    dimensions.setReturnLabel(
      hasOutdoorOrigin
        ? `↩ Kembali ke ${originShortLabel}`
        : '↩ Gerbang Kembali (Pulau Maluku)'
    );

    const activePlateauMeta = dimensions.getActivePlateauMeta?.();
    const plateauLabel = activePlateauMeta?.label || 'Dataran Tengah';

    if (houseEmblemEl) {
      houseEmblemEl.textContent = dimCfg.emoji;
    }
    houseTitleEl.textContent = dimCfg.name;
    houseSubtitleEl.textContent = `📍 ${plateauLabel} • ${dimCfg.subtitle}`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-indigo-400';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(dimensionControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = hasOutdoorOrigin ? `Ke ${originShortLabel}` : 'Ke Maluku';
      }
    }
    document.title = `${dimCfg.emoji} ${dimCfg.name} — Rumah Memori 3D`;

    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  dimensions.hideAll();

  if (activeStage === 'cosmos') {
    const cosmosCfg = cosmos.setActiveCosmos(activeCosmosId);
    activeCosmosId = cosmosCfg.id;
    activeIslandId = normalizeActiveIslandId(cosmosCfg.islandId);
    spots.hideAll();
    facilities.hideAll();
    resetThemeForIsland();
    cosmos.setTopViewMode(cosmosControls.getViewMode() === 'drone');

    if (houseEmblemEl) {
      houseEmblemEl.textContent = cosmosCfg.emoji;
    }
    houseTitleEl.textContent = cosmosCfg.name;
    houseSubtitleEl.textContent = cosmosCfg.subtitle;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-fuchsia-400';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(cosmosControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = 'Ke Kep. NTT';
      }
    }

    document.title = `${cosmosCfg.emoji} ${cosmosCfg.name} — Rumah Memori 3D`;
    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  // Pastikan seluruh grup Dunia Kosmos NTT tersembunyi saat berada di stage lain
  cosmos.hideAll();

  if (activeStage === 'facility') {
    const facCfg = facilities.setActiveFacility(activeFacilityId, {
      isLoggedIn: Boolean(currentUser),
      timePhase: resolvedTimePhase,
    });
    activeFacilityId = facCfg.id;
    activeIslandId = normalizeActiveIslandId(facCfg.islandId);
    // Isolasi penuh: sembunyikan seluruh grup spot & reset atmosfer scene rumah
    spots.hideAll();
    resetThemeForIsland();
    facilities.setTopViewMode(facilityControls.getViewMode() === 'drone');

    if (houseEmblemEl) {
      houseEmblemEl.textContent = facCfg.emoji;
    }
    houseTitleEl.textContent = facCfg.name;
    houseSubtitleEl.textContent = facCfg.subtitle;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-emerald-400';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(facilityControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        returnThemeLabel.textContent = `Ke Pulau ${facCfg.islandShortName}`;
      }
    }

    document.title = `${facCfg.emoji} ${facCfg.name} — Rumah Memori 3D`;
    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  // Pastikan seluruh grup Fasilitas Publik 3D tersembunyi saat berada di Rumah, Pulau, atau Spot
  facilities.hideAll();

  if (activeStage === 'spot') {
    const spotCfg = spots.setActiveSpot(activeSpotId, { timePhase: resolvedTimePhase });
    activeSpotId = spotCfg.id;
    // Isolasi penuh: pastikan scene rumah kembali ke atmosfer netral & grup tema khusus tersembunyi
    resetThemeForIsland();
    spots.setTopViewMode(spotControls.getViewMode() === 'drone');

    if (houseEmblemEl) {
      houseEmblemEl.textContent = spotCfg.emoji;
    }
    houseTitleEl.textContent = spotCfg.name;
    houseSubtitleEl.textContent = spotCfg.subtitle;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-cyan-400';

    if (floorDownButton) {
      floorDownButton.classList.add('hidden');
      floorDownButton.classList.remove('flex');
    }
    syncViewModeUI(spotControls.getViewMode());

    if (returnThemeButton) {
      returnThemeButton.classList.remove('hidden');
      returnThemeButton.classList.add('flex');
      if (returnThemeLabel) {
        const islandCfg = getActiveIslandConfig(activeIslandId);
        returnThemeLabel.textContent =
          returnRouteStack.length > 0 ? 'Kembali' : `Ke ${islandCfg.shortName}`;
      }
    }

    document.title = `${spotCfg.emoji} ${spotCfg.name} — Rumah Memori 3D`;
    syncStageUI();
    syncTreasureState();
    syncAmbientAudioContext({ isIndoor: false });
    wakeRenderer({ forceRender: true });
    return;
  }

  // Pastikan seluruh grup Spot 3D tersembunyi saat berada di Rumah atau Peta Pulau
  spots.hideAll();
  const activeResolvedHouseModel = resolveHouseModel(
    activeThemeId,
    currentHouse?.houseModel || demoModelOverride || ''
  );
  controls?.setThemeProfile(activeThemeId, activeResolvedHouseModel);
  controls?.setGarageColliderActive(
    activeStage === 'building' &&
      activeThemeId === DEFAULT_THEME_ID &&
      activeTerritoryId === 'rumah'
  );
  const islandCfg = getActiveIslandConfig(activeIslandId);

  if (activeStage === 'island') {
    // Isolasi penuh mode Peta Pulau: sembunyikan grup tema khusus & terapkan atmosfer pulau aktif
    resetThemeForIsland();
    island.setActiveIsland(activeIslandId);
    island.resetIslandAtmosphere();
    island.applyIslandTheme(identity);
  } else {
    // Kembalikan / terapkan suasana tema rumah aktif, corak dinding, horizon 360°, mural, & status pintu
    applyHouseTheme(
      identity,
      activeTerritoryId,
      currentHouse.portalLangit,
      activeThemeId,
      currentHouse.portalHorizon,
      currentHouse.roomPrivacy,
      ownerMode,
      {
        houseModel: currentHouse.houseModel,
        wallPattern: currentHouse.wallPattern,
        horizonTheme: currentHouse.horizonTheme,
        muralUrl: currentHouse.muralUrl,
        fenceColor: currentHouse.fenceColor,
        fenceImageUrl: currentHouse.fenceImageUrl,
        isLoggedIn: Boolean(currentUser),
        timePhase: resolvedTimePhase,
        onAsyncVisualReady: () => wakeRenderer({ forceRender: true }),
      }
    );
    setTopViewMode(controls.getViewMode() === 'drone');
    island.applyIslandTheme(identity);
    syncViewModeUI(controls.getViewMode());
    syncFloorUI(controls.getFloorLevel());
  }

  if (houseEmblemEl) {
    houseEmblemEl.textContent =
      activeStage === 'island'
        ? islandCfg.emoji
        : activeTerritoryId === 'rumah'
          ? activeThemeId !== DEFAULT_THEME_ID && currentHouse.isDemo
            ? envTheme.emoji
            : identity.emblemEmoji
          : territory.emoji;
  }

  const isSpecialTerritory = activeStage === 'building' && activeTerritoryId !== 'rumah';
  houseTitleEl.textContent =
    activeStage === 'island'
      ? islandCfg.name
      : isSpecialTerritory
        ? territory.name
        : identity.nama;

  const activeModelCfg =
    activeStage === 'building' && activeTerritoryId === 'rumah'
      ? getHouseModelConfig(activeThemeId, currentHouse.houseModel)
      : null;
  const activeModelsForTheme =
    activeStage === 'building' && activeTerritoryId === 'rumah'
      ? getHouseModelsForTheme(activeThemeId)
      : [];
  const modelTag =
    activeModelsForTheme.length > 1 &&
    activeModelCfg &&
    activeModelCfg.id !== activeModelsForTheme[0]?.id
      ? ` • ${activeModelCfg.emoji} ${activeModelCfg.shortLabel}`
      : '';
  const themeTag =
    activeThemeId !== DEFAULT_THEME_ID
      ? ` • ${envTheme.emoji} ${envTheme.shortLabel}${modelTag}`
      : modelTag;
  const floorTag =
    activeStage === 'building' && activeThemeId !== 'gua-basement'
      ? activeTerritoryId === 'sekolah'
        ? currentFloorLevel === 2
          ? ' • Lantai 2 (Ruang Kelas)'
          : ' • Ruang Guru (Lt. 1)'
        : currentFloorLevel === 3
          ? activeThemeId === 'perahu-laut'
            ? ' • Upper Deck 360°'
            : activeThemeId === 'bawah-air' ||
                activeThemeId === 'luar-angkasa' ||
                activeThemeId === 'balon-angkasa'
              ? ` • ${getThemeFloor3Profile(activeThemeId).emoji} ${getThemeFloor3Profile(activeThemeId).title} (Lt. 3)`
              : ` • ${getHouseRooftopProfile(activeResolvedHouseModel).title} (Lt. 3)`
          : currentFloorLevel === 2
            ? activeThemeId === 'perahu-laut'
              ? ' • Lt. 2 & Ruang Kendali Kapal'
              : activeThemeId === 'bawah-air'
                ? ' • Kabin Bertekanan Lt. 2'
                : activeThemeId === 'luar-angkasa'
                  ? ' • Kabin Orbital Lt. 2'
                  : activeThemeId === 'balon-angkasa'
                    ? ' • Galeri & Ruang Kendali Balon Lt. 2'
                    : ' • Galeri Lantai 2'
            : ''
      : '';
  const locLabel =
    activeStage === 'island'
      ? `${islandCfg.regionTag} • ${islandCfg.landmarks.length} Konsep`
      : isSpecialTerritory
        ? `${identity.nama}${floorTag}`
        : `${territory.name}${themeTag}${floorTag}`;

  if (currentHouse.isDemo) {
    houseSubtitleEl.textContent = `${locLabel} • Demo (Baca)`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-amber-400';
  } else if (ownerMode) {
    houseSubtitleEl.textContent = currentHouse.isFeaturedDemo
      ? `${locLabel} • Rumah Demo • Mode Edit`
      : `${locLabel} • Mode Edit`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-emerald-400';
  } else {
    houseSubtitleEl.textContent = currentHouse.isFeaturedDemo
      ? `${locLabel} • Rumah Demo Aktif (${currentHouse.ownerName})`
      : `${locLabel} • Publik (${currentHouse.ownerName})`;
    houseStatusDotEl.className = 'h-2 w-2 shrink-0 rounded-full bg-sky-400';
  }

  // Tampilkan tombol HUD "Kembali" saat berada di tema khusus atau memiliki riwayat portal
  if (returnThemeButton) {
    const showReturn = activeThemeId !== DEFAULT_THEME_ID || returnRouteStack.length > 0;
    returnThemeButton.classList.toggle('hidden', !showReturn);
    returnThemeButton.classList.toggle('flex', showReturn);
    if (returnThemeLabel) {
      const topReturn = returnRouteStack[returnRouteStack.length - 1];
      returnThemeLabel.textContent =
        topReturn?.stage === 'island' && topReturn?.pulau
          ? `Ke ${getActiveIslandConfig(topReturn.pulau).shortName}`
          : returnRouteStack.length > 0
            ? 'Kembali'
            : 'Ke Standar';
    }
  }

  document.title =
    activeStage === 'island'
      ? `${islandCfg.emoji} ${islandCfg.name} — Rumah Memori 3D`
      : isSpecialTerritory
        ? `${territory.emoji} ${territory.name} — Rumah Memori 3D`
        : `${identity.emblemEmoji} ${identity.nama} — Rumah Memori 3D`;
  syncStageUI();
  syncTreasureState();
  syncAmbientAudioContext({
    isIndoor: activeStage === 'building' && controls.isCameraIndoors(),
  });
  wakeRenderer({ forceRender: true });
}

function setActiveStage(nextStage) {
  if (nextStage === activeStage) return;
  if (nextStage !== 'interior') {
    activeInteriorContext = null;
    interiors.hideAll();
  }
  if (nextStage !== 'facility') {
    facilities.hideAll();
  }
  if (nextStage !== 'cosmos') {
    cosmos.hideAll();
  }
  if (nextStage !== 'void-fortress' && nextStage !== 'void-hell' && nextStage !== 'void-heaven') {
    voidChaseScenes.hideAll();
  }
  if (nextStage !== 'rest-dimension' && restDimensionInstance) {
    disposeRestDimension();
  }
  if (nextStage !== 'basement-labyrinth' && basementLabyrinthInstance) {
    disposeBasementLabyrinth();
  }
  activeStage = nextStage;
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();
  voidChaseRaycaster.clearHover();
  syncHouseVisualsAndHUD();
}

function enterTerritory(territoryId) {
  const mappedFacilityId = resolveFacilityIdByTerritory(territoryId);
  if (mappedFacilityId) {
    navigateToFacility(mappedFacilityId, { pushReturnHistory: false });
    return;
  }
  const territory = getTerritoryConfig(territoryId);
  const wasInSpecialUrl = Boolean(
    getSpotFromUrl() ||
      getPulauFromUrl() ||
      getFacilityFromUrl() ||
      getCosmosFromUrl() ||
      getDimensionFromUrl() ||
      getGameFromUrl()
  );
  if (territory.requiredTheme === DEFAULT_THEME_ID && demoThemeOverride && demoThemeOverride !== DEFAULT_THEME_ID) {
    demoThemeOverride = '';
    demoModelOverride = '';
  }
  activeTerritoryId = territory.id;
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeStage = 'building';
  if (wasInSpecialUrl) {
    const nextUrl = buildRouteUrl({
      slug: currentHouse.isDemo ? '' : currentHouse.slug,
      demoTema: demoThemeOverride,
      demoModel: demoModelOverride,
    });
    window.history.pushState(
      {
        slug: currentHouse.isDemo ? '' : currentHouse.slug,
        demoTema: demoThemeOverride,
        demoModel: demoModelOverride,
        spot: '',
        pulau: '',
        fasilitas: '',
        kosmos: '',
      },
      '',
      nextUrl
    );
  }
  setHoverHintText(null);
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  // Sinkronkan profil navigasi & kolisi tema SEBELUM resetPosition agar batas dek 360° presisi
  const enterThemeId = getActiveThemeId();
  controls.setThemeProfile(
    enterThemeId,
    resolveHouseModel(enterThemeId, currentHouse?.houseModel || demoModelOverride || '')
  );
  controls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(`Memasuki ${territory.emoji} ${territory.name} (${territory.direction})`, 'info');
}

function getSlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return sanitizeSlug(params.get('rumah') || '');
}

function getDemoTemaFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('demoTema') || params.get('tema') || '').trim().toLowerCase();
  return isValidThemeId(raw) ? normalizeThemeId(raw) : '';
}

function getDemoModelFromUrl(themeId = DEFAULT_THEME_ID) {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('demoModel') || params.get('model') || '').trim().toLowerCase();
  if (!raw) return '';
  const models = getHouseModelsForTheme(themeId);
  return models.some((m) => m.id === raw) ? raw : '';
}

function buildDemoHouseWithOverrides(themeId = DEFAULT_THEME_ID, rawModelId = '') {
  const resolvedTheme = normalizeThemeId(themeId);
  const base =
    resolvedTheme === DEFAULT_THEME_ID ? createLockedModernDemoHouse() : createDemoHouse(resolvedTheme);
  const resolvedModel = resolveHouseModel(resolvedTheme, rawModelId || base.houseModel);
  const modelCfg = getHouseModelConfig(resolvedTheme, resolvedModel);
  const sumatraBoard =
    resolvedTheme === DEFAULT_THEME_ID ? getSumatraPublicBoardByHouseModel(resolvedModel) : null;
  if (rawModelId && resolvedModel === rawModelId && modelCfg) {
    const isModernDefault =
      resolvedTheme === DEFAULT_THEME_ID && resolvedModel === DEFAULT_STANDARD_HOUSE_MODEL;
    return {
      ...base,
      houseModel: resolvedModel,
      nama: isModernDefault ? DEFAULT_DEMO_MODERN_PRESET.nama : `Demo ${modelCfg.label}`,
      name: isModernDefault ? DEFAULT_DEMO_MODERN_PRESET.nama : `Demo ${modelCfg.label}`,
      fenceColor: isModernDefault ? DEFAULT_DEMO_MODERN_PRESET.fenceColor : '',
      tema: {
        ...(base.tema || {}),
        warnaTembok: isModernDefault ? DEFAULT_DEMO_MODERN_PRESET.warnaTembok : '#f1e9da',
        emblemEmoji: modelCfg.emoji || base.tema?.emblemEmoji,
      },
      slots: sumatraBoard
        ? {
            ...(base.slots || {}),
            'papan-taman': resolveSumatraBoardLinks(sumatraBoard.boardKey),
          }
        : base.slots,
    };
  }
  return { ...base, houseModel: resolvedModel };
}

function getSpotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('spot') || '').trim().toLowerCase();
  return isValidSpotId(raw) ? raw : '';
}

function getFacilityFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawFacility = String(params.get('fasilitas') || '').trim().toLowerCase();
  if (isValidFacilityId(rawFacility)) return rawFacility;
  // Kompatibilitas tautan lama wilayah Sekolah/Pasar (?wilayah=sekolah|pasar atau ?teritori=sekolah|pasar)
  const legacyTerritory = String(
    params.get('wilayah') || params.get('teritori') || ''
  )
    .trim()
    .toLowerCase();
  return resolveFacilityIdByTerritory(legacyTerritory);
}

function getCosmosFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('kosmos') || '').trim().toLowerCase();
  return isValidCosmosId(raw) ? raw : '';
}

function getDimensionFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('dimensi') || '').trim().toLowerCase();
  return isValidDimensionId(raw) ? raw : '';
}

function getGameFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('game') || '').trim().toLowerCase();
  return raw === 'papua-monumen' ? 'papua-monumen' : '';
}

const VALID_URL_INTERIOR_IDS = new Set([
  'cinema',
  'hanggar-arcade',
  'taman-lentera',
  'apollo-kokpit',
]);

function getInteriorFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('interior') || '').trim().toLowerCase();
  return VALID_URL_INTERIOR_IDS.has(raw) ? raw : '';
}

function getPulauFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = String(params.get('pulau') || '').trim().toLowerCase();
  return isValidActiveIslandId(raw) ? raw : '';
}

function getCurrentRouteSnapshot() {
  const isSpecialStage =
    activeStage === 'spot' ||
    activeStage === 'island' ||
    activeStage === 'facility' ||
    activeStage === 'cosmos' ||
    activeStage === 'dimension' ||
    activeStage === 'papua-monument';
  const urlDemoTema = isSpecialStage ? '' : getDemoTemaFromUrl();
  return {
    stage: activeStage,
    slug: isSpecialStage ? '' : getSlugFromUrl(),
    demoTema: urlDemoTema,
    demoModel: isSpecialStage ? '' : getDemoModelFromUrl(urlDemoTema || DEFAULT_THEME_ID),
    spot: activeStage === 'spot' ? activeSpotId : '',
    pulau: activeStage === 'island' ? activeIslandId : '',
    fasilitas: activeStage === 'facility' ? activeFacilityId : '',
    kosmos: activeStage === 'cosmos' ? activeCosmosId : '',
    dimensi: activeStage === 'dimension' ? activeDimensionId : '',
    game: activeStage === 'papua-monument' ? activeGameId : '',
  };
}

function pushReturnSnapshot(snapshot) {
  const top = returnRouteStack[returnRouteStack.length - 1];
  if (
    top &&
    top.stage === snapshot.stage &&
    top.slug === snapshot.slug &&
    top.demoTema === snapshot.demoTema &&
    (top.demoModel || '') === (snapshot.demoModel || '') &&
    top.spot === snapshot.spot &&
    top.pulau === snapshot.pulau &&
    top.fasilitas === snapshot.fasilitas &&
    top.kosmos === snapshot.kosmos &&
    (top.dimensi || '') === (snapshot.dimensi || '') &&
    (top.game || '') === (snapshot.game || '')
  ) {
    return;
  }
  returnRouteStack.push(snapshot);
}

function buildRouteUrl({
  slug = '',
  demoTema = '',
  demoModel = '',
  spot = '',
  pulau = '',
  fasilitas = '',
  kosmos = '',
  dimensi = '',
  game = '',
  interior = '',
} = {}) {
  const params = new URLSearchParams();
  if (interior && VALID_URL_INTERIOR_IDS.has(String(interior).trim().toLowerCase())) {
    params.set('interior', String(interior).trim().toLowerCase());
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (game === 'papua-monumen') {
    params.set('game', 'papua-monumen');
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (dimensi && isValidDimensionId(dimensi)) {
    params.set('dimensi', String(dimensi).trim().toLowerCase());
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (kosmos && isValidCosmosId(kosmos)) {
    params.set('kosmos', String(kosmos).trim().toLowerCase());
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (fasilitas && isValidFacilityId(fasilitas)) {
    params.set('fasilitas', String(fasilitas).trim().toLowerCase());
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (spot && isValidSpotId(spot)) {
    params.set('spot', String(spot).trim().toLowerCase());
    return `${window.location.pathname}?${params.toString()}`;
  }
  if (pulau && isValidActiveIslandId(pulau)) {
    params.set('pulau', normalizeActiveIslandId(pulau));
    return `${window.location.pathname}?${params.toString()}`;
  }
  const cleanSlug = sanitizeSlug(slug);
  if (cleanSlug) params.set('rumah', cleanSlug);
  const resolvedTema = demoTema && isValidThemeId(demoTema) ? normalizeThemeId(demoTema) : '';
  if (resolvedTema) {
    params.set('demoTema', resolvedTema);
  }
  if (demoModel) {
    const cleanModel = String(demoModel).trim().toLowerCase();
    const models = getHouseModelsForTheme(resolvedTema || DEFAULT_THEME_ID);
    if (models.some((m) => m.id === cleanModel)) {
      params.set('demoModel', cleanModel);
    }
  }
  const qs = params.toString();
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
}

function navigateToIsland(islandId = activeIslandId, { pushReturnHistory = false } = {}) {
  resetBasementVisitStreak();
  const nextIslandId = normalizeActiveIslandId(islandId);
  const islandCfg = getActiveIslandConfig(nextIslandId);

  if (pushReturnHistory && activeStage !== 'island') {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ pulau: nextIslandId });
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(
      { stage: 'island', pulau: nextIslandId, slug: '', demoTema: '', spot: '', fasilitas: '', kosmos: '' },
      '',
      nextUrl
    );
  }

  // Pertahankan referensi fasilitas/kosmos terakhir hanya jika masih berada di pulau yang sama (untuk tombol cepat "Ke ...")
  if (activeFacilityId) {
    const prevFac = getFacilityConfig(activeFacilityId);
    if (!prevFac || prevFac.islandId !== nextIslandId) {
      activeFacilityId = '';
    }
  }
  if (activeCosmosId) {
    const prevCos = getCosmosConfig(activeCosmosId);
    if (!prevCos || prevCos.islandId !== nextIslandId) {
      activeCosmosId = '';
    }
  }
  if (activeDimensionId) {
    const prevDim = getDimensionConfig(activeDimensionId);
    if (!prevDim || prevDim.islandId !== nextIslandId) {
      activeDimensionId = '';
    }
  }
  if (activeGameId && nextIslandId !== 'papua') {
    activeGameId = '';
  }
  activeIslandId = nextIslandId;
  activeSpotId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeStage = 'island';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  escapeAtmosphere.restoreAll();
  island.setActiveIsland(nextIslandId);
  island.resetOrbit();
  syncHouseVisualsAndHUD();
  showToast(`${islandCfg.emoji} Menampilkan Peta 3D ${islandCfg.name} (${islandCfg.regionTag}).`, 'info');
}

async function maybeUpgradeLegacyPublicFlag() {
  if (!isCurrentUserOwner()) return;
  if (currentHouse.hasIsPublicField && currentHouse.hasNamaLowerField) return;
  try {
    currentHouse = await ensureLegacyHousePublic(currentHouse);
  } catch {
    // Abaikan diam-diam jika sementara offline; akan dicoba lagi pada sesi berikutnya
  }
}

async function loadHouseFromUrl() {
  // Muat dokumen tunggal `system_config/{featured,limits,ccl_catalog,public_boards}` maks. 1x per sesi
  const [loadedFeatured] = await Promise.all([
    loadFeaturedConfigOnce(),
    loadSystemLimitsOnce(),
    loadCclCatalogOnce(),
    loadPublicBoardsOnce(),
  ]);
  featuredConfig = loadedFeatured;
  syncCircuitBreakerBanner();

  activeInteriorContext = null;
  interiors.hideAll();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  const interiorFromUrl = getInteriorFromUrl();
  if (interiorFromUrl) {
    if (interiorFromUrl === 'apollo-kokpit') {
      enterApolloCockpit({ pushUrl: false, silent: true });
      authBar.refreshUI();
      return;
    }
    const islandLookup = interiorFromUrl === 'cinema' ? 'kalimantan' : 'sulawesi';
    const islCfg = getActiveIslandConfig(islandLookup);
    const lm = islCfg?.landmarks?.find((item) => item.id === interiorFromUrl);
    if (lm) {
      enterLandmarkInterior(lm, islCfg, { pushUrl: false, silent: true });
      authBar.refreshUI();
      return;
    }
  }

  const gameId = getGameFromUrl();
  if (gameId === 'papua-monumen') {
    activeGameId = 'papua-monumen';
    activeIslandId = 'papua';
    activeDimensionId = '';
    activeCosmosId = '';
    activeFacilityId = '';
    activeSpotId = '';
    activeStage = 'papua-monument';
    demoThemeOverride = '';
    demoModelOverride = '';
    setHoverHintText(null);
    buildingRaycaster.clearHover();
    island.clearHover();
    spotRaycaster.clearHover();
    papuaMonumentControls.setZoneConfig(papuaMonument.cameraConfig);
    papuaMonumentControls.resetPosition();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    return;
  }

  const dimensionId = getDimensionFromUrl();
  if (dimensionId) {
    const dimCfg = getDimensionConfig(dimensionId);
    if (dimCfg) {
      escapeAtmosphere.restoreAll();
      activeDimensionId = dimCfg.id;
      activeIslandId = normalizeActiveIslandId(dimCfg.islandId);
      activeCosmosId = '';
      activeFacilityId = '';
      activeSpotId = '';
      activeStage = 'dimension';
      demoThemeOverride = '';
      demoModelOverride = '';
      setHoverHintText(null);
      buildingRaycaster.clearHover();
      island.clearHover();
      spotRaycaster.clearHover();
      dimensions.setActiveDimension(dimCfg.id);
      dimensionControls.setZoneConfig(dimCfg.camera);
      dimensionControls.resetPosition();
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      return;
    }
  }

  const cosmosId = getCosmosFromUrl();
  if (cosmosId) {
    const cosmosCfg = getCosmosConfig(cosmosId);
    if (cosmosCfg) {
      escapeAtmosphere.restoreAll();
      activeCosmosId = cosmosCfg.id;
      activeIslandId = normalizeActiveIslandId(cosmosCfg.islandId);
      activeFacilityId = '';
      activeSpotId = '';
      activeDimensionId = '';
      activeStage = 'cosmos';
      demoThemeOverride = '';
      demoModelOverride = '';
      setHoverHintText(null);
      buildingRaycaster.clearHover();
      island.clearHover();
      spotRaycaster.clearHover();
      cosmos.setActiveCosmos(cosmosCfg.id);
      cosmosControls.setZoneConfig(cosmosCfg.camera);
      cosmosControls.resetPosition();
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      return;
    }
  }

  const facilityId = getFacilityFromUrl();
  if (facilityId) {
    const facCfg = getFacilityConfig(facilityId);
    if (facCfg) {
      escapeAtmosphere.restoreAll();
      activeFacilityId = facCfg.id;
      activeIslandId = normalizeActiveIslandId(facCfg.islandId);
      activeCosmosId = '';
      activeSpotId = '';
      activeDimensionId = '';
      activeStage = 'facility';
      demoThemeOverride = '';
      demoModelOverride = '';
      setHoverHintText(null);
      buildingRaycaster.clearHover();
      island.clearHover();
      spotRaycaster.clearHover();
      facilities.setActiveFacility(facCfg.id, { isLoggedIn: Boolean(currentUser) });
      facilityControls.setZoneConfig(facCfg.camera);
      facilityControls.resetPosition();
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      return;
    }
  }

  const spotId = getSpotFromUrl();
  if (spotId) {
    const spotCfg = getSpotConfig(spotId);
    if (spotCfg) {
      escapeAtmosphere.restoreAll();
      activeSpotId = spotCfg.id;
      activeFacilityId = '';
      activeCosmosId = '';
      activeDimensionId = '';
      activeStage = 'spot';
      demoThemeOverride = '';
      demoModelOverride = '';
      setHoverHintText(null);
      buildingRaycaster.clearHover();
      island.clearHover();
      spotRaycaster.clearHover();
      spots.setActiveSpot(spotCfg.id);
      spotControls.setZoneConfig(spotCfg.camera);
      spotControls.resetPosition();
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      return;
    }
  }

  const pulauId = getPulauFromUrl();
  if (pulauId) {
    escapeAtmosphere.restoreAll();
    activeIslandId = normalizeActiveIslandId(pulauId);
    activeSpotId = '';
    activeFacilityId = '';
    activeCosmosId = '';
    activeDimensionId = '';
    activeStage = 'island';
    setHoverHintText(null);
    buildingRaycaster.clearHover();
    island.clearHover();
    spotRaycaster.clearHover();
    island.setActiveIsland(activeIslandId);
    island.resetOrbit();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    return;
  }

  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  if (
    activeStage === 'spot' ||
    activeStage === 'island' ||
    activeStage === 'interior' ||
    activeStage === 'facility' ||
    activeStage === 'cosmos' ||
    activeStage === 'dimension' ||
    activeStage === 'papua-monument' ||
    activeStage === 'rest-dimension' ||
    activeStage === 'basement-labyrinth'
  ) {
    if (restDimensionInstance) disposeRestDimension();
    if (basementLabyrinthInstance) disposeBasementLabyrinth();
    activeStage = 'building';
  }

  const slug = getSlugFromUrl();
  demoThemeOverride = getDemoTemaFromUrl();
  demoModelOverride = getDemoModelFromUrl(demoThemeOverride || DEFAULT_THEME_ID);

  if (!slug) {
    // Jika berada di beranda default `/` (tanpa ?demoTema= maupun ?demoModel=) dan Admin menunjuk `demoHouseSlug`, muat rumah Admin tersebut
    if (!demoThemeOverride && !demoModelOverride && featuredConfig?.demoHouseSlug) {
      syncHouseVisualsAndHUD('Memuat Rumah Demo...');
      try {
        const featuredHouse = await fetchHouseBySlug(featuredConfig.demoHouseSlug);
        if (featuredHouse && featuredHouse.isPublic !== false) {
          currentHouse = { ...featuredHouse, isFeaturedDemo: true };
          syncHouseVisualsAndHUD();
          authBar.refreshUI();
          maybeUpgradeLegacyPublicFlag();
          return;
        }
      } catch {
        // Fallback otomatis ke Rumah Demo statis lokal bila gagal dimuat
      }
    }

    currentHouse = buildDemoHouseWithOverrides(
      demoThemeOverride || DEFAULT_THEME_ID,
      demoModelOverride
    );
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    return;
  }

  syncHouseVisualsAndHUD(`Memuat "${slug}"...`);

  try {
    const loaded = await fetchHouseBySlug(slug);
    if (loaded) {
      currentHouse =
        featuredConfig?.demoHouseSlug && loaded.slug === featuredConfig.demoHouseSlug
          ? { ...loaded, isFeaturedDemo: true }
          : loaded;
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
      maybeUpgradeLegacyPublicFlag();
      return;
    }

    currentHouse = buildDemoHouseWithOverrides(
      demoThemeOverride || DEFAULT_THEME_ID,
      demoModelOverride
    );
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(`Rumah "${slug}" tidak ditemukan. Menampilkan Rumah Demo.`, 'error');
  } catch (err) {
    currentHouse = buildDemoHouseWithOverrides(
      demoThemeOverride || DEFAULT_THEME_ID,
      demoModelOverride
    );
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
    showToast(
      err?.message || 'Gagal memuat data rumah dari Firestore. Menampilkan Rumah Demo.',
      'error'
    );
  }
}

function navigateToPapuaMonument({ pushReturnHistory = true, toastMessage = '' } = {}) {
  if (activeStage === 'papua-monument') {
    papuaMonumentControls.resetPosition();
    showToast('🧭 Anda sudah berada di Plaza Monumen Perburuan Papua.', 'info');
    return;
  }

  if (pushReturnHistory && activeStage !== 'papua-monument') {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ game: 'papua-monumen' });
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(
      {
        stage: 'papua-monument',
        game: 'papua-monumen',
        slug: '',
        demoTema: '',
        spot: '',
        pulau: '',
        fasilitas: '',
        kosmos: '',
        dimensi: '',
      },
      '',
      nextUrl
    );
  }

  activeGameId = 'papua-monumen';
  activeIslandId = 'papua';
  activeDimensionId = '';
  activeCosmosId = '';
  activeFacilityId = '';
  activeSpotId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  spots.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeStage = 'papua-monument';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  papuaMonumentControls.setZoneConfig(papuaMonument.cameraConfig);
  papuaMonumentControls.resetPosition();
  syncHouseVisualsAndHUD();
  const snap = anomalyHunt.getSnapshot();
  showToast(
    toastMessage ||
      `🧭 Memasuki Plaza Monumen Perburuan Papua (${snap.foundCount}/13 Pilar Relik menyala • 0 Biaya DB)`,
    'info'
  );
}

function navigateToDimension(
  dimensionId,
  { pushReturnHistory = true, toastMessage = '' } = {}
) {
  resetBasementVisitStreak();
  const dimCfg = getDimensionConfig(dimensionId);
  if (!dimCfg) return;

  if (activeStage === 'dimension' && activeDimensionId === dimCfg.id) {
    const centerPlat = getPlateauLayoutById('center');
    dimensions.setActivePlateau('center');
    dimensionControls.setZoneConfig({
      ...dimCfg.camera,
      walkBounds: centerPlat.walkBounds,
      colliders: centerPlat.colliders,
    });
    dimensionControls.resetPosition();
    if (houseSubtitleEl) {
      houseSubtitleEl.textContent = `📍 ${centerPlat.label} • ${dimCfg.subtitle}`;
    }
    showToast(`${dimCfg.emoji} Anda sudah berada di ${dimCfg.name}.`, 'info');
    return;
  }

  if (pushReturnHistory && activeStage !== 'dimension') {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ dimensi: dimCfg.id });
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(
      {
        stage: 'dimension',
        dimensi: dimCfg.id,
        slug: '',
        demoTema: '',
        spot: '',
        pulau: '',
        fasilitas: '',
        kosmos: '',
      },
      '',
      nextUrl
    );
  }

  activeDimensionId = dimCfg.id;
  activeIslandId = normalizeActiveIslandId(dimCfg.islandId);
  activeCosmosId = '';
  activeFacilityId = '';
  activeSpotId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  spots.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  activeStage = 'dimension';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();

  escapeAtmosphere.restoreAll();
  dimensions.setRestShardAllowed(!isGameSessionActive() && !voidChase.getSnapshot().active);
  dimensions.setActiveDimension(dimCfg.id);
  dimensionControls.setZoneConfig(dimCfg.camera);
  dimensionControls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(
    toastMessage || `Memasuki ${dimCfg.emoji} ${dimCfg.name} — 5 Portal Langit telah diacak (0 Biaya DB)`,
    'info'
  );
}

/**
 * Menuju Dunia Acak saat pengguna masuk melalui 1 dari 5 portal langit identik yang menunjuk 'random-world'.
 * Aman 100% tanpa error meski daftar rumah user publik kosong & 0 Read Firestore baru.
 */
function navigateToRandomWorldFromDimension() {
  const candidates = [
    { kind: 'facility', id: 'bali-sekolah', label: '🏫 Gedung Sekolah' },
    { kind: 'facility', id: 'bali-pasar', label: '🏪 Pasar Ekosistem' },
    { kind: 'facility', id: 'bali-balai-latihan', label: '🧘 Balai Latihan' },
    { kind: 'facility', id: 'sulawesi-bengkel', label: '🔧 Bengkel & Garasi' },
    { kind: 'cosmos', id: 'ntt-roket', label: '🚀 Wahana Roket NTT' },
    { kind: 'cosmos', id: 'ntt-planet-alien', label: '👽 Planet Alien NTT' },
    { kind: 'cosmos', id: 'ntt-dataran-terbang', label: '🏝️ Dataran Terbang NTT' },
    { kind: 'cosmos', id: 'ntt-pangkalan-orbit', label: '🛰️ Pangkalan Orbit NTT' },
    { kind: 'spot', id: 'spot-dermaga', label: '⚓ Spot Dermaga' },
    { kind: 'spot', id: 'spot-airship', label: '🛩️ Spot Airship' },
    { kind: 'island', id: 'bali', label: '🏝️ Pulau Bali' },
    { kind: 'island', id: 'nusa-tenggara', label: '🌌 Kepulauan Nusa Tenggara' },
    { kind: 'demoTheme', id: 'balon-angkasa', label: '🎈 Rumah Balon Angkasa' },
    { kind: 'demoTheme', id: 'perahu-laut', label: '⛵ Rumah Perahu Laut' },
    { kind: 'demoTheme', id: 'luar-angkasa', label: '🚀 Stasiun Luar Angkasa' },
  ];

  const cachedHouses = getCachedPublicHouses();
  if (Array.isArray(cachedHouses) && cachedHouses.length > 0) {
    const sampleHouse = cachedHouses[Math.floor(Math.random() * cachedHouses.length)];
    if (sampleHouse?.slug) {
      candidates.push({
        kind: 'house',
        id: sampleHouse.slug,
        label: `🏡 ${sampleHouse.nama || sampleHouse.name || sampleHouse.slug}`,
      });
    }
  }

  const picked = candidates[Math.floor(Math.random() * candidates.length)];
  if (!picked) {
    navigateToIsland('maluku', { pushReturnHistory: false });
    return;
  }

  if (picked.kind === 'facility') {
    navigateToFacility(picked.id, {
      pushReturnHistory: false,
      toastMessage: `🌀 Portal Misterius membawa Anda ke Dunia Acak: ${picked.label}!`,
    });
  } else if (picked.kind === 'cosmos') {
    navigateToCosmos(picked.id, {
      pushReturnHistory: false,
      toastMessage: `🌀 Portal Misterius membawa Anda ke Dunia Acak: ${picked.label}!`,
    });
  } else if (picked.kind === 'spot') {
    navigateToSpot(picked.id, { pushReturnHistory: false });
    showToast(`🌀 Portal Misterius membawa Anda ke Dunia Acak: ${picked.label}!`, 'success');
  } else if (picked.kind === 'island') {
    navigateToIsland(picked.id, { pushReturnHistory: false });
    showToast(`🌀 Portal Misterius membawa Anda ke Dunia Acak: ${picked.label}!`, 'success');
  } else if (picked.kind === 'house') {
    navigateToHouseSlug(picked.id, { pushReturnHistory: false });
    showToast(`🌀 Portal Misterius membawa Anda ke Rumah Publik: ${picked.label}!`, 'success');
  } else {
    navigateToDemoTheme(picked.id, { pushReturnHistory: false });
    showToast(`🌀 Portal Misterius membawa Anda ke Dunia Acak: ${picked.label}!`, 'success');
  }
}

function navigateToCosmos(cosmosId, { pushReturnHistory = true, toastMessage = '' } = {}) {
  resetBasementVisitStreak();
  const cosmosCfg = getCosmosConfig(cosmosId);
  if (!cosmosCfg) return;

  if (activeStage === 'cosmos' && activeCosmosId === cosmosCfg.id) {
    cosmosControls.resetPosition();
    showToast(`${cosmosCfg.emoji} Anda sudah berada di ${cosmosCfg.name}.`, 'info');
    return;
  }

  if (pushReturnHistory && activeStage !== 'cosmos') {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ kosmos: cosmosCfg.id });
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(
      { stage: 'cosmos', kosmos: cosmosCfg.id, slug: '', demoTema: '', spot: '', pulau: '', fasilitas: '' },
      '',
      nextUrl
    );
  }

  activeCosmosId = cosmosCfg.id;
  activeIslandId = normalizeActiveIslandId(cosmosCfg.islandId);
  activeFacilityId = '';
  activeSpotId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  spots.hideAll();
  facilities.hideAll();
  dimensions.hideAll();
  activeStage = 'cosmos';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  escapeAtmosphere.restoreAll();
  cosmos.setActiveCosmos(cosmosCfg.id);
  cosmosControls.setZoneConfig(cosmosCfg.camera);
  cosmosControls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(toastMessage || `Memasuki ${cosmosCfg.emoji} ${cosmosCfg.name} (0 Biaya DB)`, 'info');
}

function navigateToFacility(
  facilityId,
  { pushReturnHistory = true, useCorridorPose = false, toastMessage = '' } = {}
) {
  resetBasementVisitStreak();
  const facCfg = getFacilityConfig(facilityId);
  if (!facCfg) return;

  if (activeStage === 'facility' && activeFacilityId === facCfg.id && !useCorridorPose) {
    facilityControls.resetPosition();
    showToast(`${facCfg.emoji} Anda sudah berada di ${facCfg.name}.`, 'info');
    return;
  }

  if (pushReturnHistory && activeStage !== 'facility') {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ fasilitas: facCfg.id });
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(
      { stage: 'facility', fasilitas: facCfg.id, slug: '', demoTema: '', spot: '', pulau: '' },
      '',
      nextUrl
    );
  }

  activeFacilityId = facCfg.id;
  activeIslandId = normalizeActiveIslandId(facCfg.islandId);
  activeCosmosId = '';
  activeSpotId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  spots.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeStage = 'facility';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  escapeAtmosphere.restoreAll();
  facilities.setActiveFacility(facCfg.id, { isLoggedIn: Boolean(currentUser) });
  facilityControls.setZoneConfig(facCfg.camera);
  if (useCorridorPose && facCfg.corridorReturnPose) {
    facilityControls.setPose(facCfg.corridorReturnPose);
  } else {
    facilityControls.resetPosition();
  }
  syncHouseVisualsAndHUD();
  showToast(toastMessage || `Memasuki ${facCfg.emoji} ${facCfg.name} (0 Biaya DB)`, 'info');
}

function returnToFacilityCorridor(
  facilityId = 'bali-sekolah',
  { toastMessage = '↩️ Kembali ke koridor depan Gedung Sekolah.' } = {}
) {
  navigateToFacility(facilityId, {
    pushReturnHistory: false,
    useCorridorPose: true,
    toastMessage,
  });
}

function enterSchoolFacilityInterior(templateId) {
  const isLocker = templateId === 'interior-loker';
  if (isLocker && !currentUser) {
    showToast(
      '🔐 Ruang Loker Murid terkunci untuk pengunjung tamu. Login Google di pojok kanan atas untuk membuka loker pribadi Anda!',
      'info'
    );
    return;
  }

  const resolvedId = isLocker ? 'interior-loker' : 'interior-kelas';
  const tplCfg = INTERIOR_TEMPLATES[resolvedId];
  activeInteriorContext = {
    templateId: resolvedId,
    roomId: isLocker ? 'lantai2-privat' : 'lantai2-publik',
    territoryId: 'sekolah',
    returnStage: 'facility',
    returnFacilityId: 'bali-sekolah',
  };
  activeStage = 'interior';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  facilities.hideAll();

  interiorControls.setZoneConfig(tplCfg.camera);
  interiorControls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(
    isLocker
      ? '🗄️ Memasuki Ruang Loker Murid — klik Deretan Loker atau Meja Baca untuk membuka 📌 Pin Saya.'
      : '🏫 Memasuki Ruang Kelas 3D — klik Papan Tulis / Meja Guru atau Lemari Arsip Kelas.',
    'info'
  );
}

function navigateToSpot(spotId, { pushReturnHistory = true, originIslandId = '' } = {}) {
  resetBasementVisitStreak();
  const spotCfg = getSpotConfig(spotId);
  if (!spotCfg) return;

  if (originIslandId && isValidActiveIslandId(originIslandId)) {
    activeIslandId = normalizeActiveIslandId(originIslandId);
  } else if (spotCfg.id === 'spot-airship') {
    activeIslandId = 'kalimantan';
  } else if (spotCfg.id === 'spot-kapal-selam') {
    activeIslandId = 'jawa';
  } else if (activeIslandId !== 'sulawesi') {
    activeIslandId = 'jawa';
  }

  if (activeStage === 'spot' && activeSpotId === spotCfg.id) {
    spotControls.resetPosition();
    showToast(`${spotCfg.emoji} Anda sudah berada di ${spotCfg.name}.`, 'info');
    return;
  }

  if (pushReturnHistory) {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }

  const nextUrl = buildRouteUrl({ spot: spotCfg.id });
  window.history.pushState({ spot: spotCfg.id, slug: '', demoTema: '', fasilitas: '', kosmos: '' }, '', nextUrl);
  activeSpotId = spotCfg.id;
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeStage = 'spot';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  escapeAtmosphere.restoreAll();
  spots.setActiveSpot(spotCfg.id);
  spotControls.setZoneConfig(spotCfg.camera);
  spotControls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(`Memasuki ${spotCfg.emoji} ${spotCfg.name} (0 Biaya DB)`, 'info');
}

function navigateToHouseSlug(slug, { pushReturnHistory = false } = {}) {
  const cleanSlug = sanitizeSlug(slug);
  escapeAtmosphere.restoreAll();
  if (pushReturnHistory) {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }
  const nextUrl = buildRouteUrl({ slug: cleanSlug, demoTema: '' });
  window.history.pushState({ slug: cleanSlug, demoTema: '', spot: '', fasilitas: '', kosmos: '' }, '', nextUrl);
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();
  controls.resetPosition();
  loadHouseFromUrl();
}

function navigateToDemoTheme(
  themeId,
  { pushReturnHistory = true, originIslandId = '', silent = false, skipLabyrinthCheck = false } = {}
) {
  const cleanTheme = normalizeThemeId(themeId);
  if (cleanTheme === 'gua-basement') {
    if (
      !skipLabyrinthCheck &&
      maybeTriggerBasementLabyrinth({
        source: 'gua-basement-theme',
        returnSnapshot: getCurrentRouteSnapshot(),
      })
    ) {
      return;
    }
  } else {
    resetBasementVisitStreak();
  }
  if (originIslandId && isValidActiveIslandId(originIslandId)) {
    activeIslandId = normalizeActiveIslandId(originIslandId);
  } else if (cleanTheme === 'perahu-laut' || cleanTheme === 'bawah-air') {
    activeIslandId = 'jawa';
  } else if (cleanTheme === 'balon-angkasa' || cleanTheme === 'gua-basement') {
    activeIslandId = 'kalimantan';
  } else if (cleanTheme === 'luar-angkasa') {
    activeIslandId = 'nusa-tenggara';
  }
  escapeAtmosphere.restoreAll();
  if (pushReturnHistory) {
    pushReturnSnapshot(getCurrentRouteSnapshot());
  }
  const nextUrl = buildRouteUrl({
    slug: '',
    demoTema: cleanTheme === DEFAULT_THEME_ID ? '' : cleanTheme,
  });
  window.history.pushState({ slug: '', demoTema: cleanTheme, spot: '', fasilitas: '', kosmos: '' }, '', nextUrl);
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();
  controls.resetPosition();
  loadHouseFromUrl();

  if (!silent) {
    const cfg = getThemeConfig(cleanTheme);
    showToast(`Memasuki ${cfg.emoji} ${cfg.demoName}`, 'info');
  }
}

function navigateToDemoModel(
  themeId = DEFAULT_THEME_ID,
  houseModel = '',
  { pushReturnHistory = true, originIslandId = '', silent = false } = {}
) {
  resetBasementVisitStreak();
  const cleanTheme = normalizeThemeId(themeId);
  const resolvedModel = resolveHouseModel(cleanTheme, houseModel);
  escapeAtmosphere.restoreAll();
  if (pushReturnHistory) {
    if (originIslandId && isValidActiveIslandId(originIslandId)) {
      const normalizedOrigin = normalizeActiveIslandId(originIslandId);
      activeIslandId = normalizedOrigin;
      pushReturnSnapshot({
        stage: 'island',
        slug: '',
        demoTema: '',
        demoModel: '',
        spot: '',
        pulau: normalizedOrigin,
        fasilitas: '',
        kosmos: '',
        dimensi: '',
      });
    } else {
      pushReturnSnapshot(getCurrentRouteSnapshot());
    }
  }
  const nextUrl = buildRouteUrl({
    slug: '',
    demoTema: cleanTheme,
    demoModel: resolvedModel,
  });
  window.history.pushState(
    {
      slug: '',
      demoTema: cleanTheme,
      demoModel: resolvedModel,
      spot: '',
      fasilitas: '',
      kosmos: '',
      dimensi: '',
    },
    '',
    nextUrl
  );
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = null;
  interiors.hideAll();
  facilities.hideAll();
  cosmos.hideAll();
  dimensions.hideAll();
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();
  controls.resetPosition();
  loadHouseFromUrl();

  const modelCfg = getHouseModelConfig(cleanTheme, resolvedModel);
  if (!silent) {
    showToast(`Memasuki ${modelCfg?.emoji || '🏡'} ${modelCfg?.label || resolvedModel}`, 'info');
  }
}

/**
 * Aksi Portal Jelajah Lantai 2 (`portal-lt2-jelajah` — 0 Read Firestore baru, Fase v2.9.1):
 * - Memilih tujuan acak yang berbeda dari lokasi saat ini dari gabungan:
 *     1) Daftar Rumah Publik yang sudah ada di cache sesi (`getCachedPublicHouses()`, 0 Read DB), &
 *     2) Daftar showcase arsitektur & destinasi Nusantara (Sumatra, Jawa, Kalimantan, Sulawesi, Bali, NTT, Maluku).
 * - Menyinkronkan URL, audio, Mode Game HUD, prop game, & mereset jeda atmosfer 4.0 detik saat `escape_world` aktif.
 * - Menampilkan toast tujuan + tombol cepat `🌐 Rumah Publik` untuk membuka Jelajah Publik manual bila diinginkan.
 */
function handleSelectLt2ExplorePortal() {
  const activeSlug = currentHouse && !currentHouse.isDemo ? sanitizeSlug(currentHouse.slug) : '';
  const activeModel = resolveHouseModel(
    getActiveThemeId(),
    currentHouse?.houseModel || demoModelOverride || ''
  );

  // 1. Kumpulkan kandidat dari Rumah Publik di cache sesi (0 Read Firestore!)
  const cachedPublicCandidates = [];
  const cachedHouses = getCachedPublicHouses();
  if (Array.isArray(cachedHouses) && cachedHouses.length > 0) {
    for (const h of cachedHouses) {
      const slug = sanitizeSlug(h?.slug);
      if (!slug || slug === activeSlug) continue;
      cachedPublicCandidates.push({
        key: `house:${slug}`,
        kind: 'house',
        id: slug,
        label: `🏡 Rumah Publik: ${h.nama || h.name || slug}`,
      });
    }
  }

  // 2. Kumpulkan kandidat Showcase & Destinasi Nusantara lintas 7 pulau
  const showcaseAndNusantara = [
    { key: 'demoModel:standar:tropis-modern', kind: 'demoModel', themeId: 'standar', model: 'tropis-modern', label: '🏡 Minimalis Kaca Modern' },
    { key: 'demoModel:standar:pendopo-nusantara', kind: 'demoModel', themeId: 'standar', model: 'pendopo-nusantara', label: '🏛️ Pendopo Keraton Nusantara' },
    { key: 'demoModel:standar:studio-bengkel', kind: 'demoModel', themeId: 'standar', model: 'studio-bengkel', label: '🏰 Kastil Batu Kreatif' },
    { key: 'demoModel:standar:sawah-kebun', kind: 'demoModel', themeId: 'standar', model: 'sawah-kebun', label: '🌾 Gubuk Panggung Sumatra' },
    { key: 'demoModel:standar:kota-teknologi', kind: 'demoModel', themeId: 'standar', model: 'kota-teknologi', label: '🛸 Kapsul Kubah Sumatra' },
    { key: 'demoModel:standar:kabin-pegunungan', kind: 'demoModel', themeId: 'standar', model: 'kabin-pegunungan', label: '🏔️ Kabin A-Frame Sumatra' },
    { key: 'demoModel:standar:oasis-gurun', kind: 'demoModel', themeId: 'standar', model: 'oasis-gurun', label: '🏜️ Bio-Dome Gurun Sumatra' },
    { key: 'facility:bali-sekolah', kind: 'facility', id: 'bali-sekolah', label: '🏫 Gedung Sekolah (Pulau Bali)' },
    { key: 'facility:bali-pasar', kind: 'facility', id: 'bali-pasar', label: '🏪 Pasar Ekosistem (Pulau Bali)' },
    { key: 'facility:bali-balai-latihan', kind: 'facility', id: 'bali-balai-latihan', label: '🧘 Balai Latihan (Pulau Bali)' },
    { key: 'facility:sulawesi-bengkel', kind: 'facility', id: 'sulawesi-bengkel', label: '🔧 Bengkel & Garasi (Sulawesi)' },
    { key: 'spot:spot-dermaga', kind: 'spot', id: 'spot-dermaga', label: '⚓ Spot Dermaga & Mercusuar (Jawa)' },
    { key: 'spot:spot-kapal-selam', kind: 'spot', id: 'spot-kapal-selam', label: '🤿 Spot Kapal Selam (Jawa)' },
    { key: 'spot:spot-airship', kind: 'spot', id: 'spot-airship', label: '🛩️ Spot Airship Langit (Kalimantan)' },
    { key: 'demoTheme:perahu-laut', kind: 'demoTheme', id: 'perahu-laut', label: '⛵ Perahu Laut Upper Deck (Jawa)' },
    { key: 'demoTheme:balon-angkasa', kind: 'demoTheme', id: 'balon-angkasa', label: '🎈 Rumah Balon Angkasa (Kalimantan)' },
    { key: 'demoTheme:gua-basement', kind: 'demoTheme', id: 'gua-basement', label: '🪨 Lorong Gua & Basement (Kalimantan)' },
    { key: 'demoTheme:bawah-air', kind: 'demoTheme', id: 'bawah-air', label: '🫧 Tabung Bawah Air (Jawa)' },
    { key: 'cosmos:ntt-roket', kind: 'cosmos', id: 'ntt-roket', label: '🚀 Wahana Roket Apollo (NTT)' },
    { key: 'cosmos:ntt-planet-alien', kind: 'cosmos', id: 'ntt-planet-alien', label: '👽 Planet Alien (NTT)' },
    { key: 'cosmos:ntt-dataran-terbang', kind: 'cosmos', id: 'ntt-dataran-terbang', label: '🏝️ Dataran Terbang (NTT)' },
    { key: 'cosmos:ntt-pangkalan-orbit', kind: 'cosmos', id: 'ntt-pangkalan-orbit', label: '🛰️ Pangkalan Orbit (NTT)' },
    { key: 'dimension:maluku-tanah', kind: 'dimension', id: 'maluku-tanah', label: '🪨 Dimensi Tanah (Maluku)' },
    { key: 'dimension:maluku-air', kind: 'dimension', id: 'maluku-air', label: '💧 Dimensi Air (Maluku)' },
    { key: 'dimension:maluku-api', kind: 'dimension', id: 'maluku-api', label: '🔥 Dimensi Api (Maluku)' },
    { key: 'dimension:maluku-angin', kind: 'dimension', id: 'maluku-angin', label: '💨 Dimensi Angin (Maluku)' },
    { key: 'dimension:maluku-eter', kind: 'dimension', id: 'maluku-eter', label: '🌌 Dimensi Eter Andromeda (Maluku)' },
  ].filter((item) => {
    // Pastikan tujuan berbeda dari lokasi saat ini
    if (
      item.kind === 'demoModel' &&
      currentHouse?.isDemo &&
      getActiveThemeId() === item.themeId &&
      activeModel === item.model
    ) {
      return false;
    }
    return true;
  });

  // Beri peluang seimbang ke Rumah Publik cache (jika ada) sekaligus tetap beragam lintas Nusantara
  let pool = [];
  if (cachedPublicCandidates.length > 0 && Math.random() < 0.42) {
    pool = cachedPublicCandidates;
  } else {
    pool = [...cachedPublicCandidates, ...showcaseAndNusantara];
  }
  const filteredPool = pool.filter((c) => c.key !== lastLt2PortalDestKey);
  const finalPool = filteredPool.length > 0 ? filteredPool : pool;
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  if (!picked) {
    openJelajahModal();
    return;
  }
  lastLt2PortalDestKey = picked.key;

  // Reset mutlak atmosfer pelarian 4.0 detik saat berpindah lokasi (jika `escape_world` aktif)
  escapeAtmosphere.restoreAll();

  const toastOptions = {
    actionLabel: '🌐 Rumah Publik',
    onAction: () => openJelajahModal(),
    durationMs: 6500,
  };
  const jumpMsg = `🌀 Portal Lantai 2 → ${picked.label} (0 Read DB)`;

  if (picked.kind === 'house') {
    navigateToHouseSlug(picked.id, { pushReturnHistory: true });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'demoModel') {
    navigateToDemoModel(picked.themeId, picked.model, { pushReturnHistory: true, silent: true });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'demoTheme') {
    navigateToDemoTheme(picked.id, { pushReturnHistory: true, silent: true });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'facility') {
    navigateToFacility(picked.id, { pushReturnHistory: true, toastMessage: '' });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'spot') {
    navigateToSpot(picked.id, { pushReturnHistory: true });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'cosmos') {
    navigateToCosmos(picked.id, { pushReturnHistory: true, toastMessage: '' });
    showToast(jumpMsg, 'success', toastOptions);
  } else if (picked.kind === 'dimension') {
    navigateToDimension(picked.id, { pushReturnHistory: true, toastMessage: '' });
    showToast(jumpMsg, 'success', toastOptions);
  }
}

function openRoomRakModal(roomId, { initialTab = 'house' } = {}) {
  const ownerMode = isCurrentUserOwner();
  const privacy = getEffectiveRoomPrivacy(currentHouse, roomId);
  const effectiveTerritoryId = activeInteriorContext?.territoryId || activeTerritoryId;
  const isSchoolContext = effectiveTerritoryId === 'sekolah';
  const isSchoolClassPublic = isSchoolContext && roomId === 'lantai2-publik' && privacy !== 'private';

  // Pengunjung non-pemilik tidak boleh membuka kamar privat & 0 baca ke sub-koleksi privat
  if (privacy === 'private' && !ownerMode) {
    showToast(
      isSchoolContext
        ? '🔒 Ruang Kepala / Arsip Privat terkunci. Hanya pemilik rumah yang dapat membukanya.'
        : '🔒 Kamar ini bersifat privat dan terkunci. Hanya pemilik rumah yang dapat membukanya.',
      'info'
    );
    return;
  }

  const schoolFacility = isSchoolClassPublic ? getPublicFacilityBoardMeta('bali-sekolah') : null;
  const fromSchoolFacility = activeInteriorContext?.returnStage === 'facility';
  const useSharedSchoolBoard = Boolean(
    isSchoolClassPublic &&
      schoolFacility &&
      (fromSchoolFacility || !ownerMode || isCurrentHouseFeaturedDemo())
  );
  const demoRoomBoard =
    !useSharedSchoolBoard &&
    isCurrentHouseFeaturedDemo() &&
    effectiveTerritoryId === 'rumah' &&
    privacy !== 'private'
      ? getDemoHouseBoardBySlotId(roomId)
      : null;

  let effectiveHouse = currentHouse;
  let facilityBoardAdapter = null;
  let footprintBoardId = '';
  let slotMetaOverride = null;

  if (isSchoolClassPublic) {
    slotMetaOverride = {
      name: '🏫 Papan Tulis Ruang Kelas',
      location: fromSchoolFacility
        ? 'Gedung Sekolah • Ruang Kelas 3D (Koridor Lt. 1)'
        : 'Sekolah • Ruang Kelas 3D (Lantai 2)',
      accentClass: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/35',
      description:
        'Materi belajar, tautan kelas, serta Pin Pribadi & Jejak Publik Ruang Kelas 3D.',
    };
    footprintBoardId = buildFootprintBoardId({ facilityKey: 'bali-sekolah' });
    if (useSharedSchoolBoard && schoolFacility) {
      effectiveHouse = {
        ...currentHouse,
        slots: {
          ...(currentHouse?.slots || {}),
          [roomId]: resolvePublicBoardLinks(schoolFacility.boardKey),
        },
      };
      facilityBoardAdapter = buildFacilityBoardAdapter(
        schoolFacility.boardKey,
        'Ruang Kelas Sekolah',
        schoolFacility.landmark
      );
    }
  } else if (demoRoomBoard) {
    effectiveHouse = {
      ...currentHouse,
      slots: {
        ...(currentHouse?.slots || {}),
        [roomId]: resolveDemoHouseBoardLinks(demoRoomBoard.boardKey),
      },
    };
    footprintBoardId = demoRoomBoard.footprintBoardId;
    facilityBoardAdapter = buildFacilityBoardAdapter(
      demoRoomBoard.boardKey,
      demoRoomBoard.name,
      null,
      { entityLabel: 'Rumah Demo' }
    );
  } else if (isSchoolContext && roomId === 'lantai2-privat') {
    slotMetaOverride = {
      name: '🔒 Ruang Kepala / Arsip Privat',
      location: 'Sekolah • Lantai 2 (Arsip Pemilik)',
      accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
      description: 'Ruang arsip privat di Lantai 2 Sekolah yang hanya dapat diakses pemilik.',
    };
  }

  const usePublicBoardMode = Boolean(useSharedSchoolBoard || demoRoomBoard);

  openModalRak({
    slotId: roomId,
    house: effectiveHouse,
    isOwner: usePublicBoardMode ? false : ownerMode,
    isRoom: !usePublicBoardMode,
    isCollectionBoard: usePublicBoardMode,
    facilityBoard: facilityBoardAdapter,
    footerNoteOverride: demoRoomBoard
      ? isCurrentUserAdmin()
        ? `Rumah Demo (${demoRoomBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
        : 'Rumah Demo Publik • Gunakan tab Tautan, Pin Saya & Jejak Publik'
      : '',
    slotMetaOverride,
    roomPrivacy: privacy,
    initialTab,
    featuredConfig,
    isHybridDemoBoard: !useSharedSchoolBoard && isHybridDemoSlot(roomId),
    treasureStage1Card: buildStage1MapCardIfMatch(roomId),
    footprintBoardId,
    loadFootprints: footprintBoardId
      ? ({ forceRefresh = false } = {}) => loadPublicFootprintsOnce(footprintBoardId, { forceRefresh })
      : null,
    onAddFootprint: footprintBoardId
      ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
      : null,
    onDeleteFootprint: footprintBoardId
      ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
      : null,
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    ...buildPersonalPinsModalBindings(),
    async loadPrivateLinks(targetRoomId) {
      const mirrored = getSessionPrivateLinksMirror(currentHouse?.id, targetRoomId);
      if (mirrored !== null) return mirrored;
      const loaded = await fetchPrivateRoomLinks(currentHouse, targetRoomId, currentUser);
      setSessionPrivateLinksMirror(currentHouse?.id, targetRoomId, loaded);
      return loaded;
    },
    async onAddLink(targetSlotId, payload, { isPrivate } = {}) {
      if (isPrivate) {
        const updated = await addLinkToPrivateRoom(currentHouse, targetSlotId, payload, currentUser);
        setSessionPrivateLinksMirror(currentHouse?.id, targetSlotId, updated);
        return updated;
      }
      const updated = await addLinkToHouseSlot(currentHouse, targetSlotId, payload);
      currentHouse = updated;
      return updated;
    },
    async onDeleteLink(targetSlotId, linkKey, { isPrivate } = {}) {
      if (isPrivate) {
        const updated = await deleteLinkFromPrivateRoom(currentHouse, targetSlotId, linkKey, currentUser);
        setSessionPrivateLinksMirror(currentHouse?.id, targetSlotId, updated);
        return updated;
      }
      const updated = await deleteLinkFromHouseSlot(currentHouse, targetSlotId, linkKey);
      currentHouse = updated;
      return updated;
    },
    async onSaveLinksBatch(targetSlotId, nextLinks, { isPrivate } = {}) {
      if (isPrivate) {
        return savePrivateRoomLinksBatch(currentHouse, targetSlotId, nextLinks, currentUser);
      }
      const updated = await saveHouseSlotLinksBatch(currentHouse, targetSlotId, nextLinks, currentUser);
      currentHouse = updated;
      return updated;
    },
    async onTogglePrivacy(targetRoomId, nextPrivacy) {
      const result = await updateHouseRoomPrivacy(
        currentHouse,
        targetRoomId,
        nextPrivacy,
        currentUser
      );
      currentHouse = result.house;
      if (nextPrivacy === 'private') {
        setSessionPrivateLinksMirror(currentHouse?.id, targetRoomId, result.links || []);
      } else {
        setSessionPrivateLinksMirror(currentHouse?.id, targetRoomId, null);
      }
      updateRoomDoors(
        currentHouse.roomPrivacy,
        isCurrentUserOwner(),
        activeTerritoryId,
        Boolean(currentUser)
      );
      if (activeStage === 'interior' && isRoomInteriorTemplate(activeInteriorContext?.templateId)) {
        syncHouseVisualsAndHUD();
      }
      showToast(
        nextPrivacy === 'private'
          ? '🔒 Pintu kamar dikunci (Privat) & tautan dipindahkan ke brankas private_rooms.'
          : '🔓 Pintu kamar dibuka untuk umum (Publik).',
        'success'
      );
      return result;
    },
  });
}

function openSchoolLockerPinModal() {
  if (!currentUser) {
    showToast(
      '🔐 Silakan Login Google di pojok kanan atas untuk mengakses Loker Pribadi Murid Anda.',
      'info'
    );
    return;
  }

  const virtualLockerHouse = {
    id: 'pulau-bali',
    slug: 'pulau-bali',
    nama: 'Sekolah — Ruang Loker Murid',
    name: 'Sekolah — Ruang Loker Murid',
    isDemo: true,
    isPublic: true,
    ownerName: currentUser.displayName || 'Murid',
    slots: { 'sekolah-loker': [] },
  };

  openModalRak({
    slotId: 'sekolah-loker',
    house: virtualLockerHouse,
    isOwner: false,
    isSpotBoard: true,
    initialTab: 'pins',
    featuredConfig,
    footerNoteOverride:
      'Loker Pribadi Murid (tersimpan di user_pins milik akun Anda • 0 koleksi baru)',
    slotMetaOverride: {
      name: '🗄️ Loker Pribadi Murid',
      location: 'Gedung Sekolah • Ruang Loker Murid (Koridor Lt. 1)',
      accentClass: 'bg-violet-500/15 text-violet-200 border-violet-400/35',
      description:
        'Ruang belajar pribadi Anda di Sekolah. Simpan catatan tugas, tautan belajar, dan clue memori di tab 📌 Pin Saya.',
    },
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    ...buildPersonalPinsModalBindings(),
  });
}

function enterRoomInterior(rawRoomId) {
  const roomId = rawRoomId === 'kamar-privat' ? 'lantai2-privat' : rawRoomId;
  const ownerMode = isCurrentUserOwner();
  const isSchoolTerritory = activeTerritoryId === 'sekolah';

  // Opsi B Sekolah: pintu kedua Lantai 2 (`lantai2-privat`) adalah Ruang Loker Murid terbuka bagi SEMUA user login
  if (isSchoolTerritory && roomId === 'lantai2-privat') {
    if (!currentUser) {
      showToast(
        '🔐 Ruang Loker Murid terkunci untuk pengunjung tamu. Login Google di pojok kanan atas untuk membuka loker pribadi Anda!',
        'info'
      );
      return;
    }

    const tplCfg = INTERIOR_TEMPLATES['interior-loker'];
    activeInteriorContext = {
      templateId: 'interior-loker',
      roomId,
      territoryId: 'sekolah',
      returnStage: 'building',
      returnFloor: currentFloorLevel || 2,
    };
    activeStage = 'interior';
    setHoverHintText(null);
    buildingRaycaster.clearHover();
    island.clearHover();
    spotRaycaster.clearHover();
    interiorRaycaster.clearHover();

    interiorControls.setZoneConfig(tplCfg.camera);
    interiorControls.resetPosition();
    syncHouseVisualsAndHUD();
    showToast(
      '🗄️ Memasuki Ruang Loker Murid — klik Deretan Loker atau Meja Baca untuk membuka 📌 Pin Saya.',
      'info'
    );
    return;
  }

  const privacy = getEffectiveRoomPrivacy(currentHouse, roomId);
  if (privacy === 'private' && !ownerMode) {
    showToast(
      '🔒 Kamar ini bersifat privat dan terkunci. Hanya pemilik rumah yang dapat membukanya.',
      'info'
    );
    return;
  }

  const activeThemeId = getActiveThemeId();
  // Pemicu Kejutan Labirin Bawah Tanah (v2.9.4): kunjungan ruang basement publik berulang
  if (roomId.startsWith('basement-') && privacy !== 'private') {
    if (
      maybeTriggerBasementLabyrinth({
        source: 'basement-public-room',
        returnSnapshot: getCurrentRouteSnapshot(),
      })
    ) {
      return;
    }
  }
  // Di wilayah Sekolah, pintu publik Lantai 2 diarahkan ke Ruang Kelas 3D (`interior-kelas`)
  const resolvedTemplateId = roomId.startsWith('basement-')
    ? 'interior-gua'
    : isSchoolTerritory && roomId === 'lantai2-publik'
      ? 'interior-kelas'
      : getInteriorTemplateForTheme(activeThemeId);
  const tplCfg =
    INTERIOR_TEMPLATES[resolvedTemplateId] || INTERIOR_TEMPLATES['interior-kamar'];
  const roomDef = getRoomDefinition(roomId);
  const schoolDoorLabels = isSchoolTerritory ? getTerritoryConfig('sekolah')?.roomDoorLabels : null;
  const displayRoomName =
    (schoolDoorLabels && schoolDoorLabels[roomId]) || roomDef?.name || tplCfg.name;

  activeInteriorContext = {
    templateId: tplCfg.id,
    roomId,
    territoryId: activeTerritoryId,
    returnStage: 'building',
    returnFloor: roomId.startsWith('basement-') ? 1 : currentFloorLevel,
  };
  activeStage = 'interior';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();

  interiorControls.setZoneConfig(tplCfg.camera);
  interiorControls.resetPosition();
  syncHouseVisualsAndHUD();
  showToast(
    `Memasuki ${privacy === 'private' ? '🔒' : tplCfg.emoji} ${displayRoomName} — klik ${tplCfg.primaryHint} atau ${tplCfg.pinHint}.`,
    'info'
  );
}

function enterLandmarkInterior(landmark, islandCfg, { pushUrl = true, silent = false } = {}) {
  if (!landmark) return;
  const resolvedIsland = islandCfg || getActiveIslandConfig(activeIslandId);
  const variant = landmark.interior?.variant || 'cinema';
  const variantCfg = getCinemaVariantConfig(variant);

  escapeAtmosphere.restoreAll();

  if (pushUrl && VALID_URL_INTERIOR_IDS.has(landmark.id)) {
    const nextUrl = buildRouteUrl({ interior: landmark.id });
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({ stage: 'interior', interior: landmark.id }, '', nextUrl);
    }
  }

  activeIslandId = resolvedIsland.id;
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = {
    templateId: 'interior-cinema',
    variant: variantCfg.id,
    islandId: resolvedIsland.id,
    landmark,
    islandCfg: resolvedIsland,
    returnStage: 'island',
  };
  activeStage = 'interior';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  interiorControls.setZoneConfig(INTERIOR_TEMPLATES['interior-cinema'].camera);
  interiorControls.resetPosition();
  syncHouseVisualsAndHUD();
  if (!silent) {
    showToast(
      `Memasuki ${landmark.emoji || variantCfg.emoji} ${landmark.name} — jelajahi koridor melingkar 360° & pintu terowongan rahasia.`,
      'info'
    );
  }
}

function enterApolloCockpit({ pushUrl = true, silent = false } = {}) {
  escapeAtmosphere.restoreAll();

  if (pushUrl) {
    const nextUrl = buildRouteUrl({ interior: 'apollo-kokpit' });
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.pushState({ stage: 'interior', interior: 'apollo-kokpit' }, '', nextUrl);
    }
  }

  activeIslandId = 'nusa-tenggara';
  activeCosmosId = 'ntt-roket';
  activeSpotId = '';
  activeFacilityId = '';
  activeDimensionId = '';
  activeGameId = '';
  activeInteriorContext = {
    templateId: 'interior-apollo-cockpit',
    cosmosId: 'ntt-roket',
    islandId: 'nusa-tenggara',
    returnStage: 'cosmos',
    returnCosmosId: 'ntt-roket',
  };
  activeStage = 'interior';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  interiorControls.setZoneConfig(INTERIOR_TEMPLATES['interior-apollo-cockpit'].camera);
  interiorControls.resetPosition();
  syncHouseVisualsAndHUD();
  if (!silent) {
    showToast(
      '🚀 Memasuki Kabin Kokpit Wahana Apollo — amati ruang angkasa, klik konsol kendali, atau palka keluar.',
      'info'
    );
  }
}

function openHouseWingBoardModal(wingType = 'dapur', { initialTab = 'house' } = {}) {
  const isGarage = wingType === 'garasi';
  const slotId = isGarage ? 'garasi-pribadi' : 'dapur-lt1';
  const ownerMode = isCurrentUserOwner();
  const isDemoHouse = Boolean(!currentHouse || currentHouse.isDemo);

  const demoFallbackLinks = isGarage
    ? [
        { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-garasi-mindmapper' },
        { ...ECOSYSTEM_LINKS.cclGamingHub, id: 'demo-garasi-ccl-gaming' },
        { ...ECOSYSTEM_LINKS.inspiraBetterWorldYoutube, id: 'demo-garasi-yt' },
      ]
    : [
        { ...ECOSYSTEM_LINKS.cclEbook, id: 'demo-dapur-ebook' },
        { ...ECOSYSTEM_LINKS.cclPlaylist, id: 'demo-dapur-playlist' },
        { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-dapur-market' },
      ];

  const localWingLinks = isDemoHouse ? loadLocalWingBoardLinks(slotId, demoFallbackLinks) : null;
  const effectiveHouse = isDemoHouse
    ? {
        ...(currentHouse || { id: 'demo', slug: 'demo', nama: 'Rumah Demo' }),
        slots: {
          ...(currentHouse?.slots || {}),
          [slotId]: localWingLinks,
        },
      }
    : currentHouse;

  const activeThemeId = getActiveThemeId();
  const isAquaTheme = activeThemeId === 'bawah-air';
  const isSpaceTheme = activeThemeId === 'luar-angkasa';

  const slotMetaOverride = isGarage
    ? isAquaTheme
      ? {
          name: '🫧 Papan Kontrol Kapsul Pelontar Kapal Selam',
          location: 'Dock Kapsul Pelontar Darurat • Lantai 1 Bawah Air',
          accentClass: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/35',
          description:
            'Papan log penyelaman, prosedur pelontaran darurat, & tautan pribadi Anda (0 kunci public_boards tambahan).',
        }
      : isSpaceTheme
        ? {
            name: '🚀 Papan Log Kapsul & Pesawat Mini Orbital',
            location: 'Hanggar Kapsul Pelontar • Lantai 1 Stasiun Orbit',
            accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
            description:
              'Papan telemetri pesawat ulang-alik mini, misi antariksa, & tautan pribadi Anda (0 kunci public_boards tambahan).',
          }
        : {
            name: '🚗 Papan Tautan & Koleksi Garasi',
            location: 'Ruang Garasi & Bengkel Pribadi • Lantai 1',
            accentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
            description:
              'Papan koleksi proyek, kendaraan, bengkel hobi, serta tautan pribadi pemilik rumah (tanpa kunci public_boards tambahan).',
          }
    : isAquaTheme
      ? {
          name: '🫧 Papan Log Ruang Makan & Galley Kapal Selam',
          location: 'Ruang Makan / Galley • Lantai 1 Bawah Air',
          accentClass: 'bg-teal-500/15 text-teal-200 border-teal-400/35',
          description:
            'Papan persediaan kru kapal selam, catatan harian, serta tautan pribadi Anda (0 kunci public_boards tambahan).',
        }
      : isSpaceTheme
        ? {
            name: '🚀 Papan Log Ruang Makan & Galley Orbital',
            location: 'Ruang Makan / Galley • Lantai 1 Stasiun Orbit',
            accentClass: 'bg-sky-500/15 text-sky-200 border-sky-400/35',
            description:
              'Papan nutrisi astronot, log harian orbital, serta tautan pribadi Anda (0 kunci public_boards tambahan).',
        }
        : {
            name: '🍳 Papan Resep & Catatan Dapur',
            location: 'Ruang Dapur Lantai 1 • Modular',
            accentClass: 'bg-orange-500/15 text-orange-200 border-orange-400/35',
            description:
              'Papan resep masakan, catatan harian keluarga, serta tautan pribadi pemilik rumah (tanpa kunci public_boards tambahan).',
          };

  openModalRak({
    slotId,
    house: effectiveHouse,
    isOwner: isDemoHouse ? false : ownerMode,
    isLocalEditable: isDemoHouse,
    hasLocalCustomLinks: isDemoHouse ? hasCustomLocalWingBoard(slotId) : false,
    onResetLocalLinks: isDemoHouse
      ? (targetSlotId) => resetLocalWingBoardLinks(targetSlotId, demoFallbackLinks)
      : null,
    isCollectionBoard: false,
    initialTab,
    slotMetaOverride,
    footerNoteOverride: isDemoHouse
      ? 'Papan Lokal Browser (Dapur/Garasi • localStorage • 0 Biaya DB) — edit & urutan bertahan setelah reload'
      : ownerMode
        ? 'Pemilik rumah dapat menambah, mengedit, & menyusun urutan tautan ruang ini langsung di dokumen rumah Anda'
        : 'Tautan ruang modular rumah ini • gunakan tab 📌 Pin Saya untuk menyimpan catatan pribadi Anda',
    featuredConfig,
    onVisitFeaturedHouse(slug) {
      navigateToHouseSlug(slug, { pushReturnHistory: true });
    },
    ...buildPersonalPinsModalBindings(),
    async onAddLink(targetSlotId, payload) {
      if (isDemoHouse) {
        const prev = loadLocalWingBoardLinks(targetSlotId, demoFallbackLinks);
        const nextItem = {
          id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: payload.title,
          url: payload.url,
          imageUrl: payload.imageUrl || '',
          category: 'Lokal',
          createdAt: Date.now(),
        };
        return saveLocalWingBoardLinks(targetSlotId, [...prev, nextItem]);
      }
      const updated = await addLinkToHouseSlot(currentHouse, targetSlotId, payload);
      currentHouse = updated;
      return updated;
    },
    async onDeleteLink(targetSlotId, linkKey) {
      if (isDemoHouse) {
        const prev = loadLocalWingBoardLinks(targetSlotId, demoFallbackLinks);
        const next = prev.filter((item, idx) =>
          typeof linkKey === 'number' ? idx !== linkKey : item.id !== linkKey
        );
        return saveLocalWingBoardLinks(targetSlotId, next);
      }
      const updated = await deleteLinkFromHouseSlot(currentHouse, targetSlotId, linkKey);
      currentHouse = updated;
      return updated;
    },
    async onSaveLinksBatch(targetSlotId, nextLinks) {
      if (isDemoHouse) {
        return saveLocalWingBoardLinks(targetSlotId, nextLinks);
      }
      const updated = await saveHouseSlotLinksBatch(currentHouse, targetSlotId, nextLinks, currentUser);
      currentHouse = updated;
      return updated;
    },
  });
}

function enterHouseWingInterior(wingType = 'dapur') {
  const isGarage = wingType === 'garasi';
  const templateId = isGarage ? 'interior-garasi' : 'interior-dapur';
  const tplCfg = INTERIOR_TEMPLATES[templateId];
  if (!tplCfg) return;

  escapeAtmosphere.restoreAll();

  activeInteriorContext = {
    templateId,
    wingType: isGarage ? 'garasi' : 'dapur',
    territoryId: activeTerritoryId,
    returnStage: 'building',
    returnFloor: 1,
  };
  activeStage = 'interior';
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  interiorControls.setZoneConfig(tplCfg.camera);
  interiorControls.resetPosition();
  syncHouseVisualsAndHUD();
  const activeThemeId = getActiveThemeId();
  showToast(
    isGarage
      ? activeThemeId === 'bawah-air'
        ? '🫧 Memasuki Dock Kapsul Pelontar Kapal Selam — klik Papan Kontrol atau Pintu Keluar.'
        : activeThemeId === 'luar-angkasa'
          ? '🚀 Memasuki Hanggar Kapsul Pelontar & Pesawat Mini — klik Papan Log atau Pintu Keluar.'
          : '🚗 Memasuki Ruang Garasi & Bengkel Pribadi — klik Papan Tautan Garasi atau Pintu Keluar.'
      : activeThemeId === 'bawah-air'
        ? '🫧 Memasuki Ruang Makan & Galley Kapal Selam — klik Papan Log atau Pintu Keluar.'
        : activeThemeId === 'luar-angkasa'
          ? '🚀 Memasuki Ruang Makan & Galley Orbital — klik Papan Log atau Pintu Keluar.'
          : '🍳 Memasuki Ruang Dapur Lantai 1 — klik Papan Resep & Catatan Dapur atau Pintu Keluar.',
    'info'
  );
}

function navigateViaSecretTunnel(targetId, data = null) {
  const resolvedId = String(
    targetId || data?.secretTargetId || data?.targetId || ''
  ).trim().toLowerCase();
  const node = getSecretTunnelNode(resolvedId);
  if (!node) return;

  // Pemicu Kejutan Labirin Bawah Tanah (v2.9.4): transisi antar-cabang terowongan basement
  const isFromBasement =
    (activeStage === 'building' && getActiveThemeId() === 'gua-basement') ||
    (activeStage === 'interior' && activeInteriorContext?.templateId === 'interior-gua');
  if (resolvedId === 'gua-basement' || isFromBasement) {
    if (
      maybeTriggerBasementLabyrinth({
        source: 'secret-tunnel-basement',
        returnSnapshot: getCurrentRouteSnapshot(),
      })
    ) {
      return;
    }
  }

  const sym = getSpotSymbol(node.spotSymbolId);
  const icon = sym?.icon || '🚪';

  // Reset atmosfer pelarian (termasuk jeda 4.0 detik pada escape_world) sebelum pindah lokasi
  escapeAtmosphere.restoreAll();
  setHoverHintText(null);
  buildingRaycaster.clearHover();
  island.clearHover();
  spotRaycaster.clearHover();
  interiorRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  papuaMonumentRaycaster.clearHover();

  if (node.kind === 'theme' && node.themeId) {
    navigateToDemoTheme(node.themeId, {
      pushReturnHistory: false,
      originIslandId: node.islandId,
      silent: true,
      skipLabyrinthCheck: true,
    });
    showToast(
      `${icon} Melintasi Terowongan Rahasia → ${node.name} (${node.islandLabel}).`,
      'success'
    );
    return;
  }

  if (node.kind === 'landmark-interior' && node.landmarkId) {
    const islandCfg = getActiveIslandConfig(node.islandId);
    const landmark = islandCfg?.landmarks?.find((lm) => lm.id === node.landmarkId);
    if (landmark) {
      enterLandmarkInterior(landmark, islandCfg, { pushUrl: true, silent: true });
      showToast(
        `${icon} Melintasi Terowongan Rahasia → ${node.name} (${node.islandLabel}).`,
        'success'
      );
    }
  }
}

function exitActiveInterior() {
  const ctx = activeInteriorContext;
  activeInteriorContext = null;
  interiors.hideAll();
  escapeAtmosphere.restoreAll();
  setHoverHintText(null);
  interiorRaycaster.clearHover();

  if (ctx?.returnStage === 'cosmos') {
    navigateToCosmos(ctx.returnCosmosId || 'ntt-roket', {
      pushReturnHistory: false,
      toastMessage: '↩ Keluar dari Kabin Kokpit Apollo ke Landasan Roket.',
    });
    return;
  }

  if (ctx?.returnStage === 'facility') {
    returnToFacilityCorridor(ctx.returnFacilityId || 'bali-sekolah');
    return;
  }

  if (ctx?.returnStage === 'island') {
    navigateToIsland(ctx.islandId || activeIslandId, { pushReturnHistory: false });
    return;
  }

  const returnFloor = ctx?.returnFloor || 1;
  if (ctx?.territoryId) {
    activeTerritoryId = ctx.territoryId;
  }
  activeStage = 'building';
  syncHouseVisualsAndHUD();
  if (returnFloor === 2 && controls.getFloorLevel() !== 2) {
    controls.goToFloor(2);
  } else if (
    (ctx?.templateId === 'interior-dapur' || ctx?.templateId === 'interior-garasi') &&
    (getActiveThemeId() === 'bawah-air' || getActiveThemeId() === 'luar-angkasa')
  ) {
    // Pulangkan kamera ke posisi aman di jalur dek Lantai 1 bebas tabung airlock & dinding lambung
    if (ctx.templateId === 'interior-dapur') {
      controls.setPose({
        position: new THREE.Vector3(-8.5, 1.65, -4.9),
        yaw: -Math.PI / 2,
        pitch: -0.02,
      });
    } else {
      controls.setPose({
        position: new THREE.Vector3(8.9, 1.65, -1.95),
        yaw: Math.PI / 2,
        pitch: -0.02,
      });
    }
  }
  showToast(
    activeTerritoryId === 'sekolah'
      ? `↩️ Kembali ke Lantai ${returnFloor} Sekolah.`
      : getActiveThemeId() === 'bawah-air'
        ? '↩️ Kembali ke dek habitat bawah air.'
        : getActiveThemeId() === 'luar-angkasa'
          ? '↩️ Kembali ke dek stasiun orbital.'
          : '↩️ Kembali ke rumah asal.',
    'info'
  );
}

function navigateReturnFromTheme() {
  if (isRestDimensionStage()) {
    exitRestDimension();
    return;
  }

  if (isBasementLabyrinthStage()) {
    exitBasementLabyrinth({ surrendered: true });
    return;
  }

  if (activeStage === 'interior') {
    exitActiveInterior();
    return;
  }

  if (activeStage === 'papua-monument') {
    const topSnap = returnRouteStack[returnRouteStack.length - 1];
    if (topSnap?.stage === 'island' && topSnap?.pulau === 'papua') {
      returnRouteStack.pop();
    }
    navigateToIsland('papua', { pushReturnHistory: false });
    return;
  }

  if (activeStage === 'dimension') {
    const previousOrigin = returnRouteStack.pop();
    if (previousOrigin && previousOrigin.stage !== 'dimension') {
      if (previousOrigin.stage === 'cosmos' && isValidCosmosId(previousOrigin.kosmos)) {
        navigateToCosmos(previousOrigin.kosmos, { pushReturnHistory: false });
        return;
      }
      if (previousOrigin.stage === 'facility' && isValidFacilityId(previousOrigin.fasilitas)) {
        navigateToFacility(previousOrigin.fasilitas, { pushReturnHistory: false });
        return;
      }
      if (previousOrigin.stage === 'spot' && isValidSpotId(previousOrigin.spot)) {
        navigateToSpot(previousOrigin.spot, { pushReturnHistory: false });
        return;
      }
      if (previousOrigin.stage === 'island') {
        navigateToIsland(normalizeActiveIslandId(previousOrigin.pulau || 'maluku'), {
          pushReturnHistory: false,
        });
        return;
      }
      // Kembali tepat ke Rumah Demo / Rumah User asal (termasuk tema & modelnya)
      const nextUrl = buildRouteUrl({
        slug: previousOrigin.slug || '',
        demoTema: previousOrigin.demoTema || '',
        demoModel: previousOrigin.demoModel || '',
      });
      window.history.pushState(previousOrigin, '', nextUrl);
      activeSpotId = '';
      activeFacilityId = '';
      activeCosmosId = '';
      activeDimensionId = '';
      activeTerritoryId = 'rumah';
      activeStage = 'building';
      setHoverHintText(null);
      dimensionRaycaster.clearHover();
      dimensions.hideAll();
      controls.resetPosition();
      loadHouseFromUrl();
      showToast(
        previousOrigin.slug
          ? `↩ Kembali ke rumah "${previousOrigin.slug}".`
          : '↩ Kembali ke Rumah Asal.',
        'info'
      );
      return;
    }

    navigateToIsland('maluku', { pushReturnHistory: false });
    return;
  }

  if (activeStage === 'cosmos') {
    const cosmosCfg = getCosmosConfig(activeCosmosId);
    const targetIsland = cosmosCfg?.islandId || 'nusa-tenggara';
    const topSnap = returnRouteStack[returnRouteStack.length - 1];
    if (topSnap?.stage === 'island' && topSnap?.pulau === targetIsland) {
      returnRouteStack.pop();
    }
    navigateToIsland(targetIsland, { pushReturnHistory: false });
    return;
  }

  if (activeStage === 'facility') {
    const facCfg = getFacilityConfig(activeFacilityId);
    const targetIsland = facCfg?.islandId || activeIslandId;
    // Buang snapshot paling atas jika menunjuk pulau tujuan agar stack tetap bersih
    const topSnap = returnRouteStack[returnRouteStack.length - 1];
    if (topSnap?.stage === 'island' && topSnap?.pulau === targetIsland) {
      returnRouteStack.pop();
    }
    navigateToIsland(targetIsland, { pushReturnHistory: false });
    return;
  }

  const previous = returnRouteStack.pop();

  if (previous?.stage === 'cosmos' && isValidCosmosId(previous.kosmos)) {
    navigateToCosmos(previous.kosmos, { pushReturnHistory: false });
    return;
  }

  if (previous?.stage === 'facility' && isValidFacilityId(previous.fasilitas)) {
    navigateToFacility(previous.fasilitas, { pushReturnHistory: false });
    return;
  }

  if (previous?.stage === 'island') {
    const targetIslandId = normalizeActiveIslandId(previous.pulau || activeIslandId);
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
    return;
  }

  if (previous?.spot && isValidSpotId(previous.spot)) {
    navigateToSpot(previous.spot, { pushReturnHistory: false });
    return;
  }

  if (!previous && activeStage === 'spot') {
    navigateToIsland(activeIslandId, { pushReturnHistory: false });
    return;
  }

  const targetRoute = previous || { slug: '', demoTema: '' };
  const nextUrl = buildRouteUrl(targetRoute);
  window.history.pushState(targetRoute, '', nextUrl);
  activeSpotId = '';
  activeFacilityId = '';
  activeCosmosId = '';
  activeDimensionId = '';
  activeTerritoryId = 'rumah';
  activeStage = 'building';
  setHoverHintText(null);
  spotRaycaster.clearHover();
  facilityRaycaster.clearHover();
  cosmosRaycaster.clearHover();
  dimensionRaycaster.clearHover();
  cosmos.hideAll();
  dimensions.hideAll();
  controls.resetPosition();
  loadHouseFromUrl();
  showToast(
    previous?.slug
      ? `Kembali ke rumah "${previous.slug}".`
      : 'Kembali ke Rumah Standar.',
    'info'
  );
}

function syncViewModeUI(mode) {
  const isDrone = mode === 'drone';
  if (!toggleViewButton) return;
  toggleViewButton.setAttribute('aria-pressed', String(isDrone));

  if (isDrone) {
    if (toggleViewIcon) toggleViewIcon.textContent = '🚶';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Jalan';
    toggleViewButton.classList.remove(
      'hud-glass',
      'border-emerald-300/35',
      'text-emerald-100',
      'hover:border-emerald-300/70',
      'hover:bg-slate-900/65',
      'hover:text-white'
    );
    toggleViewButton.classList.add(
      'border-emerald-300',
      'bg-emerald-500/95',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
  } else {
    if (toggleViewIcon) toggleViewIcon.textContent = '🛰️';
    if (toggleViewLabel) toggleViewLabel.textContent = 'Mode Atas';
    toggleViewButton.classList.remove(
      'border-emerald-300',
      'bg-emerald-500/95',
      'text-slate-950',
      'hover:bg-emerald-400',
      'hover:text-slate-950'
    );
    toggleViewButton.classList.add(
      'hud-glass',
      'border-emerald-300/35',
      'text-emerald-100',
      'hover:border-emerald-300/70',
      'hover:bg-slate-900/65',
      'hover:text-white'
    );
  }
}

function syncFloorUI(floor) {
  currentFloorLevel = floor === 3 ? 3 : floor === 2 ? 2 : 1;
  if (floorDownButton) {
    const showDown = currentFloorLevel === 2 || currentFloorLevel === 3;
    floorDownButton.classList.toggle('hidden', !showDown);
    floorDownButton.classList.toggle('flex', showDown);
    if (showDown) {
      floorDownButton.textContent =
        currentFloorLevel === 3 ? '⬇️ Turun ke Lt. 2' : '⬇️ Turun ke Lt. 1';
      floorDownButton.title =
        currentFloorLevel === 3
          ? getActiveThemeId() === 'perahu-laut'
            ? 'Turun kembali ke Lantai 2 & Ruang Kendali Kapal'
            : getActiveThemeId() === 'bawah-air'
              ? 'Turun dari Kubah Observasi 360° ke Kabin Bertekanan Lt. 2'
              : getActiveThemeId() === 'luar-angkasa'
                ? 'Turun dari Kupola Antariksa 360° ke Kabin Orbital Lt. 2'
                : getActiveThemeId() === 'balon-angkasa'
                  ? 'Turun dari Dek Pembakar & Observasi Balon 360° ke Ruang Kendali Lt. 2'
                  : 'Turun kembali ke Galeri Lantai 2'
          : 'Turun kembali ke Lantai 1';
    }
  }
  syncGameHudModeUI();
}

// 3. Inisialisasi Kontrol Hybrid Bangunan (Zoom FOV, Pion 3D, Lantai 1/2, & Jejak Langkah Tap-to-Go)
const controls = setupControls({
  camera: buildingCamera,
  domElement: renderer.domElement,
  tapMarker,
  isBlockedByUI: isBuildingInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    setTopViewMode(isTop);
    if (activeStage === 'building') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onFloorChange(floor) {
    syncFloorUI(floor);
    if (activeStage === 'building') {
      syncHouseVisualsAndHUD();
      syncNorthLandmarkAndWeather();
    }
  },
  onSpawnStepTrail: spawnStepTrail,
  onClearStepTrail: clearStepTrail,
  onUpdatePlayerPosition: setPlayerPionPosition,
  onFootstep({ isIndoor }) {
    ambientAudio.setContext({ isIndoor });
    ambientAudio.playFootstep({ isIndoor });
  },
});

// 3b. Inisialisasi Kontrol Hybrid khusus Spot Persinggahan 3D (WASD, Drag, Tap-to-Go, Zoom FOV, Mode Atas)
const spotControls = setupControls({
  camera: spots.camera,
  domElement: renderer.domElement,
  tapMarker: spots.tapMarker,
  isBlockedByUI: isSpotInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    spots.setTopViewMode(isTop);
    if (activeStage === 'spot') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: spots.setPlayerPionPosition,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: false });
  },
});

// 3c. Inisialisasi Kontrol Hybrid khusus Interior Modular 3D (Wide FOV 84°, WASD, Drag, Tap-to-Go, Mode Atas)
const interiorControls = setupControls({
  camera: interiors.camera,
  domElement: renderer.domElement,
  tapMarker: interiors.tapMarker,
  isBlockedByUI: isInteriorInputBlocked,
  onModeChange(mode) {
    if (activeStage === 'interior') {
      ambientAudio.setContext({ isTopView: mode === 'drone' || mode === 'top' });
      syncViewModeUI(mode);
    }
  },
  onUpdatePlayerPosition: interiors.setPlayerPionPosition,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: true });
  },
});

// 3d. Inisialisasi Kontrol Hybrid khusus 4 Fasilitas Publik Skala Penuh (360°, Wide FOV 84°, Mode Atas + hide horizon)
const facilityControls = setupControls({
  camera: facilities.camera,
  domElement: renderer.domElement,
  tapMarker: facilities.tapMarker,
  isBlockedByUI: isFacilityInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    facilities.setTopViewMode(isTop);
    if (activeStage === 'facility') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: facilities.setPlayerPionPosition,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: false });
  },
});

// 3e. Inisialisasi Kontrol Hybrid khusus 4 Dunia Kosmos & Dataran Terbang NTT (360°, Wide FOV 84°, Mode Atas)
const cosmosControls = setupControls({
  camera: cosmos.camera,
  domElement: renderer.domElement,
  tapMarker: cosmos.tapMarker,
  isBlockedByUI: isCosmosInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    cosmos.setTopViewMode(isTop);
    if (activeStage === 'cosmos') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: cosmos.setPlayerPionPosition,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: false });
  },
});

// 3f. Inisialisasi Kontrol Hybrid khusus 5 Dimensi Elemen Pulau Maluku (5 Dataran Terbang Terpisah)
const dimensionControls = setupControls({
  camera: dimensions.camera,
  domElement: renderer.domElement,
  tapMarker: dimensions.tapMarker,
  isBlockedByUI: isDimensionInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    dimensions.setTopViewMode(isTop);
    if (activeStage === 'dimension') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: dimensions.setPlayerPionPosition,
  onSpawnStepTrail: dimensions.spawnStepTrail,
  onClearStepTrail: dimensions.clearStepTrail,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: false });
  },
});

// 3g. Inisialisasi Kontrol Hybrid khusus Plaza Monumen Papua (YXZ, 360°, Wide FOV 84°, Pion 3D, Tap-to-Go)
const papuaMonumentControls = setupControls({
  camera: papuaMonument.camera,
  domElement: renderer.domElement,
  tapMarker: papuaMonument.tapMarker,
  isBlockedByUI: isPapuaMonumentInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    papuaMonument.setTopViewMode(isTop);
    if (activeStage === 'papua-monument') {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: papuaMonument.setPlayerPionPosition,
  onSpawnStepTrail: papuaMonument.spawnStepTrail,
  onClearStepTrail: papuaMonument.clearStepTrail,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: false });
  },
});

// 3h. Inisialisasi Kontrol Hybrid khusus 3 Arena Void Hunter (Benteng, Neraka, Surga — YXZ, Pion 3D, Tap-to-Go)
const voidChaseControls = setupControls({
  camera: voidChaseScenes.camera,
  domElement: renderer.domElement,
  tapMarker: voidChaseScenes.tapMarker,
  isBlockedByUI: isVoidArenaInputBlocked,
  onModeChange(mode) {
    const isTop = mode === 'drone' || mode === 'top';
    if (isVoidArenaStage()) {
      ambientAudio.setContext({ isTopView: isTop });
      syncViewModeUI(mode);
      wakeRenderer({ forceRender: true });
    }
  },
  onUpdatePlayerPosition: voidChaseScenes.setPlayerPionPosition,
  onSpawnStepTrail: voidChaseScenes.spawnStepTrail,
  onClearStepTrail: voidChaseScenes.clearStepTrail,
  onFootstep() {
    ambientAudio.playFootstep({ isIndoor: activeStage !== 'void-heaven' });
  },
});

// 4. Inisialisasi Raycaster Bangunan (rak, gerbang, & 2 portal benda langit)
const buildingRaycaster = setupRaycaster({
  camera: buildingCamera,
  domElement: renderer.domElement,
  interactiveObjects,
  walkableObjects,
  obstacleObjects,
  isBlockedByUI: isBuildingInputBlocked,
  onSelectSlot(slotId) {
    const territoryFacility = getPublicFacilityBoardByTerritory(activeTerritoryId);
    const isTerritoryPublicBoard = Boolean(
      territoryFacility &&
        (slotId === `${activeTerritoryId}__papan-taman` ||
          slotId === `${activeTerritoryId}__rak-utama` ||
          slotId === `${activeTerritoryId}__meja-kerja`)
    );
    const ownerMode = isCurrentUserOwner();
    const useSharedFacilityBoard = Boolean(
      isTerritoryPublicBoard && (!ownerMode || isCurrentHouseFeaturedDemo())
    );

    let effectiveHouse = currentHouse;
    let effectiveFootprintBoardId = '';
    let facilityBoardAdapter = null;
    let demoHouseBoard = null;
    let sumatraShowcaseBoard = null;

    // Isolasi ketat: Papan Publik Sumatra HANYA aktif di mode Showcase/Demo (`currentHouse.isDemo === true`),
    // dan TIDAK PERNAH menimpa isi papan milik Rumah Pribadi User yang memakai model tersebut.
    if (
      currentHouse?.isDemo &&
      activeTerritoryId === 'rumah' &&
      slotId === 'papan-taman' &&
      getActiveThemeId() === DEFAULT_THEME_ID
    ) {
      sumatraShowcaseBoard = getSumatraPublicBoardByHouseModel(currentHouse.houseModel);
    }

    if (useSharedFacilityBoard && territoryFacility) {
      const resolvedLinks = resolvePublicBoardLinks(territoryFacility.boardKey);
      effectiveHouse = {
        ...currentHouse,
        slots: {
          ...(currentHouse?.slots || {}),
          [slotId]: resolvedLinks,
        },
      };
      effectiveFootprintBoardId = buildFootprintBoardId({
        facilityKey: territoryFacility.boardKey,
      });
      facilityBoardAdapter = buildFacilityBoardAdapter(
        territoryFacility.boardKey,
        territoryFacility.name,
        territoryFacility.landmark
      );
    } else if (isTerritoryPublicBoard && territoryFacility) {
      effectiveFootprintBoardId = buildFootprintBoardId({
        facilityKey: territoryFacility.boardKey,
      });
    } else if (sumatraShowcaseBoard) {
      const resolvedSumatraLinks = resolveSumatraBoardLinks(sumatraShowcaseBoard.boardKey);
      effectiveHouse = {
        ...currentHouse,
        slots: {
          ...(currentHouse?.slots || {}),
          [slotId]: resolvedSumatraLinks,
        },
      };
      effectiveFootprintBoardId = sumatraShowcaseBoard.footprintBoardId;
      facilityBoardAdapter = buildFacilityBoardAdapter(
        sumatraShowcaseBoard.boardKey,
        sumatraShowcaseBoard.name,
        null,
        { entityLabel: 'Showcase Sumatra' }
      );
    } else if (isCurrentHouseFeaturedDemo() && activeTerritoryId === 'rumah') {
      demoHouseBoard = getDemoHouseBoardBySlotId(slotId);
      if (demoHouseBoard) {
        const resolvedDemoLinks = resolveDemoHouseBoardLinks(demoHouseBoard.boardKey);
        effectiveHouse = {
          ...currentHouse,
          slots: {
            ...(currentHouse?.slots || {}),
            [slotId]: resolvedDemoLinks,
          },
        };
        effectiveFootprintBoardId = demoHouseBoard.footprintBoardId;
        facilityBoardAdapter = buildFacilityBoardAdapter(
          demoHouseBoard.boardKey,
          demoHouseBoard.name,
          null,
          { entityLabel: 'Rumah Demo' }
        );
      } else if (slotId === 'papan-taman') {
        effectiveFootprintBoardId = buildFootprintBoardId({ houseSlug: 'demo' });
      }
    } else if (slotId === 'papan-taman' && currentHouse && currentHouse.isPublic !== false) {
      effectiveFootprintBoardId = buildFootprintBoardId({
        houseSlug: currentHouse.isDemo ? 'demo' : currentHouse.slug,
      });
    } else if (slotId === 'galeri-dinding' && (!currentHouse || currentHouse.isDemo)) {
      effectiveHouse = {
        ...(currentHouse || { id: 'demo', slug: 'demo', nama: 'Rumah Demo' }),
        slots: {
          ...(currentHouse?.slots || {}),
          'galeri-dinding': [
            { ...ECOSYSTEM_LINKS.cclEbook, id: 'demo-galeri-ebook' },
            { ...ECOSYSTEM_LINKS.mindmapper, id: 'demo-galeri-mindmapper' },
            { ...ECOSYSTEM_LINKS.motherEarthMarket, id: 'demo-galeri-market' },
          ],
        },
      };
    }

    const isDemoWallGallery = Boolean(slotId === 'galeri-dinding' && (!currentHouse || currentHouse.isDemo));
    const usePublicBoardView = Boolean(
      useSharedFacilityBoard || sumatraShowcaseBoard || demoHouseBoard || isDemoWallGallery
    );

    const activeGalleryModelId = resolveHouseModel(
      getActiveThemeId(),
      currentHouse?.houseModel || demoModelOverride
    );
    const galleryModelLabelMap = {
      'pendopo-nusantara': 'Pendopo Nusantara',
      'studio-bengkel': 'Kastil Batu Kreatif',
      'sawah-kebun': 'Gubuk Panggung Sawah',
      'kabin-pegunungan': 'Kabin Segitiga A-Frame',
    };
    const gallerySlotMeta =
      slotId === 'galeri-dinding'
        ? {
            name: '🖼️ Galeri Dinding Bawah Keliling',
            location: `Keliling Dinding Badan Bawah Bangunan • ${galleryModelLabelMap[activeGalleryModelId] || 'Rumah Memori'}`,
            accentClass: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
            description:
              'Panel galeri keliling dinding bawah rumah. Pemilik dapat menambah tautan di sini serta memasang gambar mural/pagar di Panel Tema.',
          }
        : null;

    openModalRak({
      slotId,
      house: effectiveHouse,
      isOwner: usePublicBoardView ? false : ownerMode,
      isCollectionBoard: usePublicBoardView,
      facilityBoard: facilityBoardAdapter,
      slotMetaOverride: sumatraShowcaseBoard
        ? {
            name: `${sumatraShowcaseBoard.emoji} ${sumatraShowcaseBoard.name}`,
            location: sumatraShowcaseBoard.location,
            accentClass: sumatraShowcaseBoard.accentClass,
            description: sumatraShowcaseBoard.description,
          }
        : gallerySlotMeta,
      footerNoteOverride: sumatraShowcaseBoard
        ? isCurrentUserAdmin()
          ? `Showcase Sumatra (${sumatraShowcaseBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
          : 'Papan Publik Showcase Sumatra • Gunakan tab Tautan, Pin Saya & Jejak Publik'
        : demoHouseBoard
          ? isCurrentUserAdmin()
            ? `Rumah Demo (${demoHouseBoard.boardKey}) • Mode Admin Aktif (Edit di Tempat)`
            : 'Rumah Demo Publik • Gunakan tab Tautan, Pin Saya & Jejak Publik'
          : isDemoWallGallery
            ? 'Galeri Dinding Bawah (Mode Demo Lokal • 0 Biaya DB) — atur gambar kustom pada rumah pribadi Anda'
            : '',
      featuredConfig,
      isHybridDemoBoard: isHybridDemoSlot(slotId),
      treasureStage1Card: buildStage1MapCardIfMatch(slotId),
      footprintBoardId: effectiveFootprintBoardId,
      loadFootprints: effectiveFootprintBoardId
        ? ({ forceRefresh = false } = {}) =>
            loadPublicFootprintsOnce(effectiveFootprintBoardId, { forceRefresh })
        : null,
      onAddFootprint: effectiveFootprintBoardId
        ? (boardId, message) => addPublicFootprint(currentUser, boardId, message)
        : null,
      onDeleteFootprint: effectiveFootprintBoardId
        ? (boardId, entryId) => deletePublicFootprintEntry(currentUser, boardId, entryId)
        : null,
      onVisitFeaturedHouse(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      ...buildPersonalPinsModalBindings(),
      async onAddLink(targetSlotId, payload) {
        const updated = await addLinkToHouseSlot(currentHouse, targetSlotId, payload);
        currentHouse = updated;
        return updated;
      },
      async onDeleteLink(targetSlotId, linkKey) {
        const updated = await deleteLinkFromHouseSlot(currentHouse, targetSlotId, linkKey);
        currentHouse = updated;
        return updated;
      },
      async onSaveLinksBatch(targetSlotId, nextLinks) {
        const updated = await saveHouseSlotLinksBatch(currentHouse, targetSlotId, nextLinks, currentUser);
        currentHouse = updated;
        return updated;
      },
    });
  },
  onSelectGerbang() {
    openModalGerbang({
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      async onSaveGerbang(payload) {
        const updated = await updateHouseGerbang(currentHouse, payload);
        currentHouse = updated;
        return updated;
      },
    });
  },
  onSelectLangit(portalId) {
    openModalLangit({
      portalId,
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      async onSavePortal(targetPortalId, payload) {
        const updated = await updateHousePortalLangit(currentHouse, targetPortalId, payload);
        currentHouse = updated;
        updateCelestialLabels(updated.portalLangit);
        showToast('Portal benda langit berhasil diperbarui!', 'success');
        return updated;
      },
      onVisitSlug: (slug) => navigateToHouseSlug(slug, { pushReturnHistory: true }),
      onVisitDemoTheme: (themeId) => navigateToDemoTheme(themeId, { pushReturnHistory: true }),
      onOpenJelajah: openJelajahModal,
    });
  },
  onSelectHorizon(portalId) {
    openModalHorizon({
      portalId,
      house: currentHouse,
      isOwner: isCurrentUserOwner(),
      featuredConfig,
      async onSaveHorizon(targetPortalId, payload) {
        const updated = await updateHousePortalHorizon(currentHouse, targetPortalId, payload);
        currentHouse = updated;
        updateHorizonLabels(updated.portalHorizon);
        showToast('Tautan portal horizon berhasil diverifikasi & disimpan!', 'success');
        return updated;
      },
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onVisitSpot(spotId) {
        navigateToSpot(spotId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
    });
  },
  onSelectSpot(spotId) {
    navigateToSpot(spotId, { pushReturnHistory: true });
  },
  onSelectGarage() {
    enterHouseWingInterior('garasi');
  },
  onSelectKitchenDoor() {
    enterHouseWingInterior('dapur');
  },
  onSelectFacilityTransit(_id, data) {
    handleSelectTransitPortal(data);
  },
  onSelectElementHorizon(dimId) {
    navigateToDimension(dimId, { pushReturnHistory: true });
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onSelectIslandNavPortal(_id, data) {
    handleSelectIslandNavPortal(data);
  },
  onSelectSecretTunnel(targetId, data) {
    navigateViaSecretTunnel(targetId, data);
  },
  onSelectReturn() {
    navigateReturnFromTheme();
  },
  onSelectVertical(actionId) {
    if (actionId === 'naik-lantai2') {
      controls.goToFloor(2);
      const activeTheme = getActiveThemeId();
      showToast(
        activeTheme === 'perahu-laut'
          ? '⬆️ Naik ke Lantai 2 — jelajahi Lorong & Ruang Kendali Kapal (Bridge) atau Tangga ke Upper Deck!'
          : activeTheme === 'bawah-air'
            ? '🫧 Naik ke Kabin Bertekanan Lt. 2 — tersedia 2 Kamar, Portal Jelajah, & Palka ke Kubah Observasi 360°!'
            : activeTheme === 'luar-angkasa'
              ? '🚀 Naik ke Kabin Orbital Lt. 2 — tersedia 2 Kamar, Portal Jelajah, & Palka ke Kupola Antariksa 360°!'
              : activeTheme === 'balon-angkasa'
                ? '🎈 Naik ke Galeri & Ruang Kendali Balon Lt. 2 — atur Tuas Pembakar Api, Portal Jelajah, atau naik ke Dek Atas 360°!'
                : activeTheme === DEFAULT_THEME_ID && activeTerritoryId === 'rumah'
                  ? '⬆️ Naik ke Galeri Lantai 2 — tersedia 2 Kamar, Tangga Rahasia Atap 360°, & Portal Jelajah!'
                  : '⬆️ Meluncur naik ke Lantai 2 (Loteng)...',
        'info'
      );
    } else if (actionId === 'turun-lantai1') {
      controls.goToFloor(1);
      showToast('⬇️ Turun kembali ke Lantai 1.', 'info');
    } else if (actionId === 'naik-upper-deck') {
      controls.goToFloor(3);
      showToast('⛵ Naik ke Upper Deck (Geladak Atas Terbuka 360°) — nikmati cakrawala laut & Megastruktur Utara!', 'success');
    } else if (actionId === 'turun-lantai2') {
      controls.goToFloor(2);
      showToast('⬇️ Turun kembali ke Lantai 2 & Ruang Kendali Kapal (Bridge).', 'info');
    } else if (actionId === 'naik-atap-rumah') {
      const activeTheme = getActiveThemeId();
      controls.goToFloor(3);
      if (activeTheme === 'bawah-air') {
        showToast(
          '🫧 Naik ke Kubah Observasi Bawah Laut 360° (Lantai 3) — nikmati kedalaman laut, panel sonar, & 3 stasiun tetangga!',
          'success'
        );
      } else if (activeTheme === 'luar-angkasa') {
        showToast(
          '🚀 Naik ke Kupola Observasi Antariksa 360° (Lantai 3) — nikmati panorama kosmos, panel surya, & 4 satelit tetangga!',
          'success'
        );
      } else if (activeTheme === 'balon-angkasa') {
        showToast(
          '🎈 Naik ke Dek Pembakar & Observasi Balon 360° (Lantai 3) — kelilingi Tungku Api Tengah & dongak melihat mulut balon raksasa di atas!',
          'success'
        );
      } else {
        const resolvedModel = resolveHouseModel(
          activeTheme,
          currentHouse?.houseModel || demoModelOverride || ''
        );
        const rooftopMeta = getHouseRooftopProfile(resolvedModel);
        showToast(
          `${rooftopMeta.emoji} Naik ke ${rooftopMeta.title} (Teras Atap 360°) — nikmati Megastruktur Utara, tetangga 360°, & cuaca aktif!`,
          'success'
        );
      }
    } else if (actionId === 'turun-atap-rumah') {
      const activeTheme = getActiveThemeId();
      controls.goToFloor(2);
      showToast(
        activeTheme === 'bawah-air'
          ? '⬇️ Turun kembali ke Kabin Bertekanan Lantai 2.'
          : activeTheme === 'luar-angkasa'
            ? '⬇️ Turun kembali ke Kabin Orbital Lantai 2.'
            : activeTheme === 'balon-angkasa'
              ? '⬇️ Turun kembali ke Galeri & Ruang Kendali Balon Lantai 2.'
              : '⬇️ Turun kembali ke Galeri Lantai 2.',
        'info'
      );
    }
  },
  onSelectLt2ExplorePortal() {
    handleSelectLt2ExplorePortal();
  },
  onSelectBalloonBurner() {
    const burner = toggleBalloonBurnerMode();
    ambientAudio.playBalloonBurnerWhoosh(burner.isFullBoost);
    wakeRenderer({ forceRender: true });
    showToast(
      burner.isFullBoost
        ? '🚀 Pembakar Balon: Api Dorong Penuh (Naik) — suhu 195°C, semburan tungku & pendaran mulut balon meningkat!'
        : '🔥 Pembakar Balon: Api Stabil (Melayang) — suhu 115°C, nyala tungku tenang seimbang.',
      burner.isFullBoost ? 'success' : 'info'
    );
  },
  onSelectRoom(roomId) {
    // Seluruh pintu ruang publik/privat di ke-5 tema (Lantai 2 + Lorong Basement) masuk ke interior tematiknya
    enterRoomInterior(roomId);
  },
  onTapFloor(point) {
    controls.moveTo(point);
  },
  onInteriorBlocked(label) {
    showToast(`Masuk ke dalam bangunan terlebih dahulu untuk mengakses ${label}.`, 'info');
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik untuk membuka: ${label}` : null);
  },
});

// 4b. Inisialisasi Raycaster khusus 3 Spot Persinggahan 3D
const spotRaycaster = setupRaycaster({
  camera: spots.camera,
  domElement: renderer.domElement,
  interactiveObjects: spots.interactiveObjects,
  walkableObjects: spots.walkableObjects,
  obstacleObjects: spots.obstacleObjects,
  isBlockedByUI: isSpotInputBlocked,
  onSelectSpot(spotId) {
    navigateToSpot(spotId, { pushReturnHistory: true });
  },
  onSelectGarage() {
    enterHouseWingInterior('garasi');
  },
  onSelectKitchenDoor() {
    enterHouseWingInterior('dapur');
  },
  onSelectSpotTheme(_id, data) {
    const spotCfg = getSpotConfig(data?.originSpotId || activeSpotId);
    openModalSpotTheme({
      themeId: data?.targetThemeId || DEFAULT_THEME_ID,
      spotTitle: spotCfg?.shortName || 'Spot Persinggahan',
      spotEmoji: spotCfg?.emoji || '🧭',
      originLabel: data?.originLabel || '',
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
    });
  },
  onSelectSpotPin(_id, data) {
    openSpotPinBoardModal(data?.spotId || activeSpotId);
  },
  onSelectSpotReturn() {
    navigateReturnFromTheme();
  },
  onSelectElementHorizon(dimId) {
    navigateToDimension(dimId, { pushReturnHistory: true });
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onSelectIslandNavPortal(_id, data) {
    handleSelectIslandNavPortal(data);
  },
  onTapFloor(point) {
    spotControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4c. Inisialisasi Raycaster khusus Interior Modular 3D (anti click-through 350ms via modal-rak + ghost guard)
const interiorRaycaster = setupRaycaster({
  camera: interiors.camera,
  domElement: renderer.domElement,
  interactiveObjects: interiors.interactiveObjects,
  walkableObjects: interiors.walkableObjects,
  obstacleObjects: interiors.obstacleObjects,
  isBlockedByUI: isInteriorInputBlocked,
  onSelectInteriorPrimary() {
    if (!activeInteriorContext) return;
    if (activeInteriorContext.templateId === 'interior-loker') {
      openSchoolLockerPinModal();
      return;
    }
    if (activeInteriorContext.templateId === 'interior-dapur' || activeInteriorContext.templateId === 'interior-garasi') {
      openHouseWingBoardModal(activeInteriorContext.wingType, { initialTab: 'house' });
      return;
    }
    if (activeInteriorContext.templateId === 'interior-apollo-cockpit') {
      openPublicFacilityBoardByKey('ntt-roket', { initialTab: 'house' });
      return;
    }
    if (isRoomInteriorTemplate(activeInteriorContext.templateId)) {
      openRoomRakModal(activeInteriorContext.roomId, { initialTab: 'house' });
    } else if (activeInteriorContext.templateId === 'interior-cinema') {
      openIslandCollectionBoardModal(
        activeInteriorContext.landmark,
        activeInteriorContext.islandCfg,
        { initialTab: 'house' }
      );
    }
  },
  onSelectInteriorPin() {
    if (!activeInteriorContext) return;
    if (activeInteriorContext.templateId === 'interior-loker') {
      openSchoolLockerPinModal();
      return;
    }
    if (activeInteriorContext.templateId === 'interior-dapur' || activeInteriorContext.templateId === 'interior-garasi') {
      openHouseWingBoardModal(activeInteriorContext.wingType, { initialTab: 'pins' });
      return;
    }
    if (activeInteriorContext.templateId === 'interior-apollo-cockpit') {
      openPublicFacilityBoardByKey('ntt-roket', { initialTab: 'pins' });
      return;
    }
    if (isRoomInteriorTemplate(activeInteriorContext.templateId)) {
      openRoomRakModal(activeInteriorContext.roomId, { initialTab: 'pins' });
    } else if (activeInteriorContext.templateId === 'interior-cinema') {
      openIslandCollectionBoardModal(
        activeInteriorContext.landmark,
        activeInteriorContext.islandCfg,
        { initialTab: 'pins' }
      );
    }
  },
  onSelectInteriorExit() {
    exitActiveInterior();
  },
  onSelectSecretTunnel(targetId, data) {
    navigateViaSecretTunnel(targetId, data);
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onTapFloor(point) {
    interiorControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4d. Inisialisasi Raycaster khusus 4 Fasilitas Publik Skala Penuh (Sekolah, Pasar, Balai Latihan, Bengkel)
const facilityRaycaster = setupRaycaster({
  camera: facilities.camera,
  domElement: renderer.domElement,
  interactiveObjects: facilities.interactiveObjects,
  walkableObjects: facilities.walkableObjects,
  obstacleObjects: facilities.obstacleObjects,
  isBlockedByUI: isFacilityInputBlocked,
  onSelectFacilityBoard(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeFacilityId, {
      initialTab: data?.initialTab || 'house',
    });
  },
  onSelectFacilityPin(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeFacilityId, { initialTab: 'pins' });
  },
  onSelectFacilityFootprints(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeFacilityId, { initialTab: 'footprints' });
  },
  onSelectFacilitySchoolClass() {
    enterSchoolFacilityInterior('interior-kelas');
  },
  onSelectFacilitySchoolLocker() {
    enterSchoolFacilityInterior('interior-loker');
  },
  onSelectFacilityExit(_id, data) {
    const facCfg = getFacilityConfig(activeFacilityId);
    const targetIslandId = data?.targetIslandId || facCfg?.islandId || activeIslandId;
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
  },
  onSelectFacilityTransit(_id, data) {
    handleSelectTransitPortal(data);
  },
  onSelectElementHorizon(dimId) {
    navigateToDimension(dimId, { pushReturnHistory: true });
  },
  onSelectLangit(portalId) {
    openModalLangit({
      portalId,
      house: { portalLangit: {} },
      isOwner: false,
      isPublicFacilityMode: true,
      featuredConfig,
      onVisitSlug: (slug) => navigateToHouseSlug(slug, { pushReturnHistory: true }),
      onVisitDemoTheme: (themeId) => navigateToDemoTheme(themeId, { pushReturnHistory: true }),
      onOpenJelajah: openJelajahModal,
      onOpenNusantara: openNusantaraModal,
    });
  },
  onSelectHorizon(portalId) {
    const facCfg = getFacilityConfig(activeFacilityId);
    const mappedPortalId = portalId === 'jalan-portal' ? 'ujung-jalan-portal' : portalId;
    openModalHorizon({
      portalId: mappedPortalId,
      house: { portalHorizon: {} },
      isOwner: false,
      isPublicFacilityMode: true,
      featuredConfig,
      originIslandName: facCfg?.islandName || '',
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onVisitSpot(spotId) {
        navigateToSpot(spotId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
      onOpenNusantara: openNusantaraModal,
      onOpenIsland() {
        navigateToIsland(facCfg?.islandId || activeIslandId, { pushReturnHistory: false });
      },
    });
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onSelectIslandNavPortal(_id, data) {
    handleSelectIslandNavPortal(data);
  },
  onTapFloor(point) {
    facilityControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4e. Inisialisasi Raycaster khusus 4 Dunia Kosmos & Dataran Terbang Kepulauan Nusa Tenggara
const cosmosRaycaster = setupRaycaster({
  camera: cosmos.camera,
  domElement: renderer.domElement,
  interactiveObjects: cosmos.interactiveObjects,
  walkableObjects: cosmos.walkableObjects,
  obstacleObjects: cosmos.obstacleObjects,
  isBlockedByUI: isCosmosInputBlocked,
  onSelectFacilityBoard(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeCosmosId, {
      initialTab: data?.initialTab || 'house',
    });
  },
  onSelectFacilityPin(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeCosmosId, { initialTab: 'pins' });
  },
  onSelectFacilityFootprints(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeCosmosId, { initialTab: 'footprints' });
  },
  onSelectFacilityExit(_id, data) {
    const cosmosCfg = getCosmosConfig(activeCosmosId);
    const targetIslandId = data?.targetIslandId || cosmosCfg?.islandId || 'nusa-tenggara';
    navigateToIsland(targetIslandId, { pushReturnHistory: false });
  },
  onSelectFacilityTransit(_id, data) {
    handleSelectTransitPortal(data);
  },
  onSelectCosmosTransit(_id, data) {
    handleSelectTransitPortal(data);
  },
  onSelectRocketBoarding() {
    enterApolloCockpit({ pushUrl: true });
  },
  onSelectElementHorizon(dimId) {
    navigateToDimension(dimId, { pushReturnHistory: true });
  },
  onSelectLangit(portalId) {
    openModalLangit({
      portalId,
      house: { portalLangit: {} },
      isOwner: false,
      isPublicFacilityMode: true,
      featuredConfig,
      onVisitSlug: (slug) => navigateToHouseSlug(slug, { pushReturnHistory: true }),
      onVisitDemoTheme: (themeId) => navigateToDemoTheme(themeId, { pushReturnHistory: true }),
      onOpenJelajah: openJelajahModal,
      onOpenNusantara: openNusantaraModal,
    });
  },
  onSelectHorizon(portalId) {
    const cosmosCfg = getCosmosConfig(activeCosmosId);
    const mappedPortalId = portalId === 'jalan-portal' ? 'ujung-jalan-portal' : portalId;
    openModalHorizon({
      portalId: mappedPortalId,
      house: { portalHorizon: {} },
      isOwner: false,
      isPublicFacilityMode: true,
      featuredConfig,
      originIslandName: cosmosCfg?.islandName || 'Kepulauan Nusa Tenggara',
      onVisitSlug(slug) {
        navigateToHouseSlug(slug, { pushReturnHistory: true });
      },
      onVisitDemoTheme(themeId) {
        navigateToDemoTheme(themeId, { pushReturnHistory: true });
      },
      onVisitSpot(spotId) {
        navigateToSpot(spotId, { pushReturnHistory: true });
      },
      onOpenJelajah: openJelajahModal,
      onOpenNusantara: openNusantaraModal,
      onOpenIsland() {
        navigateToIsland(cosmosCfg?.islandId || 'nusa-tenggara', { pushReturnHistory: false });
      },
    });
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onSelectIslandNavPortal(_id, data) {
    handleSelectIslandNavPortal(data);
  },
  onTapFloor(point) {
    cosmosControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4f. Inisialisasi Raycaster khusus 5 Dimensi Elemen Pulau Maluku (Lambang Astral + 5 Portal Langit Acak)
const dimensionRaycaster = setupRaycaster({
  camera: dimensions.camera,
  domElement: renderer.domElement,
  interactiveObjects: dimensions.interactiveObjects,
  walkableObjects: dimensions.walkableObjects,
  obstacleObjects: dimensions.obstacleObjects,
  isBlockedByUI: isDimensionInputBlocked,
  onSelectFacilityBoard(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeDimensionId, {
      initialTab: data?.initialTab || 'house',
    });
  },
  onSelectFacilityPin(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeDimensionId, { initialTab: 'pins' });
  },
  onSelectFacilityFootprints(_id, data) {
    openPublicFacilityBoardByKey(data?.boardKey || activeDimensionId, {
      initialTab: 'footprints',
    });
  },
  onSelectDimensionPad(_id, data) {
    const dimCfg = getDimensionConfig(activeDimensionId);
    if (!dimCfg) return;
    const plat = dimensions.setActivePlateau(data?.targetPlateauId || 'center');
    dimensionControls.setZoneConfig({
      ...dimCfg.camera,
      walkBounds: plat.walkBounds,
      colliders: plat.colliders,
    });
    dimensionControls.setPose({
      position: plat.landingPos,
      yaw: plat.landingYaw,
      pitch: -0.02,
    });
    if (houseSubtitleEl) {
      houseSubtitleEl.textContent = `📍 ${plat.label} • ${dimCfg.subtitle}`;
    }
    showToast(`✨ Berpindah instan ke ${plat.label}.`, 'info');
    wakeRenderer({ forceRender: true });
  },
  onSelectDimensionSkyPortal(_id, data) {
    const dest = String(data?.targetDestination || 'random-world');
    if (dest === 'random-world') {
      navigateToRandomWorldFromDimension();
      return;
    }
    if (isValidDimensionId(dest)) {
      const nextCfg = getDimensionConfig(dest);
      navigateToDimension(dest, {
        pushReturnHistory: false,
        toastMessage: `🌀 Portal Langit membawa Anda ke ${nextCfg?.emoji || '✨'} ${nextCfg?.name || dest} (urutan portal diacak ulang)!`,
      });
      return;
    }
    navigateToRandomWorldFromDimension();
  },
  onSelectDimensionExit() {
    navigateReturnFromTheme();
  },
  onSelectDimensionRestShard() {
    // Syarat mutlak: Benda Mikro Tersamar hanya aktif saat Mode Game utama OFF
    if (isGameSessionActive() || voidChase.getSnapshot().active) return;
    enterRestDimension({
      returnSnapshot: getCurrentRouteSnapshot(),
      toastMessage: '🕊️ Serpihan sunyi membawamu sejenak ke Dimensi Peristirahatan.',
    });
  },
  onSelectTreasure(interactiveType) {
    handleSelectTreasureObject(interactiveType);
  },
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectGameYantra() {
    handleSelectGameYantra();
  },
  onSelectIslandNavPortal(_id, data) {
    handleSelectIslandNavPortal(data);
  },
  onTapFloor(point) {
    dimensionControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4g. Inisialisasi Raycaster khusus Plaza Monumen Papua (`src/game/papua-monument-scene.js`)
const papuaMonumentRaycaster = setupRaycaster({
  camera: papuaMonument.camera,
  domElement: renderer.domElement,
  interactiveObjects: papuaMonument.interactiveObjects,
  walkableObjects: papuaMonument.walkableObjects,
  obstacleObjects: papuaMonument.obstacleObjects,
  isBlockedByUI: isPapuaMonumentInputBlocked,
  onSelectGameAnomaly() {
    handleSelectGameAnomaly();
  },
  onSelectPapuaAltar() {
    const snap = anomalyHunt.getSnapshot();
    const signal = computeCurrentLocalSignal();
    anomalyHud.openStatusModal(snap, signal, {
      fromMonument: true,
      treasureHint: currentHuntPlan?.stage3 || null,
    });
  },
  onSelectPapuaVoidGate() {
    const snap = anomalyHunt.getSnapshot();
    if (snap.isVoidGateUnlocked) {
      startOrEnterVoidFortress({ resetRun: !voidChase.getSnapshot().active });
    } else if (snap.isStage2Treasure) {
      showToast(
        '🗺️ 13/13 Pilar sudah menyala! Selesaikan Tahap 2 (klaim Peti Harta Karun) untuk membuka Gerbang Void Hunter.',
        'info'
      );
      const signal = computeCurrentLocalSignal();
      anomalyHud.openStatusModal(snap, signal, {
        fromMonument: true,
        treasureHint: currentHuntPlan?.stage3 || null,
      });
    } else {
      showToast(
        `🔒 Gerbang Segel Void Hunter masih terkunci (${snap.foundCount}/13). Kumpulkan 13 Benda Anomali lalu klaim Peti Harta Karun!`,
        'info'
      );
    }
  },
  onSelectPapuaExit() {
    navigateToIsland('papua', { pushReturnHistory: false });
  },
  onTapFloor(point) {
    papuaMonumentControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

// 4h. Inisialisasi Raycaster khusus 3 Arena Void Hunter (`src/game/void-chase-scenes.js`)
const voidChaseRaycaster = setupRaycaster({
  camera: voidChaseScenes.camera,
  domElement: renderer.domElement,
  interactiveObjects: voidChaseScenes.interactiveObjects,
  walkableObjects: voidChaseScenes.walkableObjects,
  obstacleObjects: voidChaseScenes.obstacleObjects,
  isBlockedByUI: isVoidArenaInputBlocked,
  onSelectVoidPortal(doorIndex, data) {
    handleSelectVoidPortal(doorIndex, data);
  },
  onSelectVoidSigilPad(padIndex, data) {
    handleSelectVoidSigilPad(padIndex, data);
  },
  onSelectVoidHeavenExit() {
    handleSelectVoidHeavenExit();
  },
  onSelectVoidHeavenGuide(_id, data) {
    voidChaseHud.openHeavenGuideModal(voidChase.getSnapshot(), {
      guideTopic: data?.guideTopic || 'plaza-clue',
    });
  },
  onSelectVoidHeavenView(targetView) {
    handleSelectVoidHeavenView(targetView);
  },
  onTapFloor(point) {
    voidChaseControls.moveTo(point);
  },
  onHoverChange(label) {
    setHoverHintText(label ? `Klik: ${label}` : null);
  },
});

/* ============================================================================
 * Dimensi Peristirahatan & Kejutan Labirin Bawah Tanah (Lazy-Load v2.9.4)
 * - 100% terpisah dari game utama (0 timer, 0 skor, 0 kejaran, 0 cuaca/Megastruktur).
 * - Dimuat on-demand via `import()` dinamis & dibersihkan penuh lewat `dispose()`.
 * ============================================================================ */

function restoreSnapshotAfterStandaloneDimension(snapshot, { fallbackToast = '' } = {}) {
  const snap = snapshot && typeof snapshot === 'object' ? snapshot : null;
  if (snap?.stage === 'dimension' && isValidDimensionId(snap.dimensi)) {
    navigateToDimension(snap.dimensi, {
      pushReturnHistory: false,
      toastMessage: fallbackToast || '🕊️ Kembali ke Dimensi Elemen Maluku.',
    });
    return;
  }
  if (snap?.stage === 'cosmos' && isValidCosmosId(snap.kosmos)) {
    navigateToCosmos(snap.kosmos, {
      pushReturnHistory: false,
      toastMessage: fallbackToast,
    });
    return;
  }
  if (snap?.stage === 'facility' && isValidFacilityId(snap.fasilitas)) {
    navigateToFacility(snap.fasilitas, {
      pushReturnHistory: false,
      toastMessage: fallbackToast,
    });
    return;
  }
  if (snap?.stage === 'spot' && isValidSpotId(snap.spot)) {
    navigateToSpot(snap.spot, { pushReturnHistory: false });
    if (fallbackToast) showToast(fallbackToast, 'info');
    return;
  }
  if (snap?.stage === 'island') {
    navigateToIsland(normalizeActiveIslandId(snap.pulau || DEFAULT_ISLAND_ID), {
      pushReturnHistory: false,
    });
    if (fallbackToast) showToast(fallbackToast, 'info');
    return;
  }
  if (snap?.slug) {
    navigateToHouseSlug(snap.slug, { pushReturnHistory: false });
    if (fallbackToast) showToast(fallbackToast, 'info');
    return;
  }
  if (snap?.demoTema && isValidThemeId(snap.demoTema) && snap.demoTema !== 'gua-basement') {
    if (snap.demoModel) {
      navigateToDemoModel(snap.demoTema, snap.demoModel, {
        pushReturnHistory: false,
        silent: Boolean(fallbackToast),
      });
    } else {
      navigateToDemoTheme(snap.demoTema, {
        pushReturnHistory: false,
        silent: Boolean(fallbackToast),
        skipLabyrinthCheck: true,
      });
    }
    if (fallbackToast) showToast(fallbackToast, 'info');
    return;
  }

  // Fallback aman kembali ke permukaan dunia normal (Rumah Minimalis Modern)
  navigateToDemoModel(DEFAULT_THEME_ID, 'tropis-modern', {
    pushReturnHistory: false,
    silent: true,
  });
  if (fallbackToast) {
    showToast(fallbackToast, 'info');
  }
}

async function enterRestDimension({ returnSnapshot = null, toastMessage = '' } = {}) {
  if (isRestDimensionStage()) return;
  const seq = ++restDimensionEnterSeq;
  const savedOrigin = returnSnapshot || getCurrentRouteSnapshot();

  // Bersihkan instance labirin jika sebelumnya aktif
  if (basementLabyrinthInstance) {
    disposeBasementLabyrinth();
  }

  try {
    const mod = await import('./engine/rest-dimension.js');
    if (seq !== restDimensionEnterSeq) return;

    disposeRestDimension();
    restDimensionEnterSeq = seq;
    restDimensionReturnSnapshot = savedOrigin;

    const built = mod.createRestDimensionScene();
    restDimensionInstance = built;

    restDimensionControls = setupControls({
      camera: built.camera,
      domElement: renderer.domElement,
      tapMarker: built.tapMarker,
      isBlockedByUI: isRestDimensionInputBlocked,
      onModeChange(mode) {
        const isTop = mode === 'drone' || mode === 'top';
        built.setTopViewMode(isTop);
        if (isRestDimensionStage()) {
          ambientAudio.setContext({ isTopView: isTop });
          syncViewModeUI(mode);
          wakeRenderer({ forceRender: true });
        }
      },
      onUpdatePlayerPosition: built.setPlayerPionPosition,
      onSpawnStepTrail: built.spawnStepTrail,
      onClearStepTrail: built.clearStepTrail,
      onFootstep() {
        ambientAudio.playFootstep({ isIndoor: false });
      },
    });
    restDimensionControls.setZoneConfig(built.cameraConfig);
    restDimensionControls.resetPosition();

    restDimensionRaycaster = setupRaycaster({
      camera: built.camera,
      domElement: renderer.domElement,
      interactiveObjects: built.interactiveObjects,
      walkableObjects: built.walkableObjects,
      obstacleObjects: built.obstacleObjects,
      isBlockedByUI: isRestDimensionInputBlocked,
      onSelectRestStele(_id, data) {
        if (data?.steleData) {
          showRestSteleCard(data.steleData);
        }
      },
      onSelectRestExit() {
        exitRestDimension();
      },
      onTapFloor(point) {
        hideRestSteleCard();
        restDimensionControls?.moveTo(point);
      },
      onHoverChange(label) {
        setHoverHintText(label ? `Klik: ${label}` : null);
      },
    });

    activeInteriorContext = null;
    interiors.hideAll();
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    voidChaseScenes.hideAll();
    escapeAtmosphere.restoreAll();
    resetThemeForIsland();

    activeStage = 'rest-dimension';
    setHoverHintText(null);
    buildingRaycaster.clearHover();
    island.clearHover();
    spotRaycaster.clearHover();
    interiorRaycaster.clearHover();
    facilityRaycaster.clearHover();
    cosmosRaycaster.clearHover();
    dimensionRaycaster.clearHover();
    papuaMonumentRaycaster.clearHover();
    voidChaseRaycaster.clearHover();

    syncHouseVisualsAndHUD();
    wakeRenderer({ forceRender: true });

    if (toastMessage) {
      showToast(toastMessage, 'info');
    }
  } catch (err) {
    console.error('Gagal memuat modul lazy Dimensi Peristirahatan:', err);
    showToast('⚠️ Gagal memuat Dimensi Peristirahatan.', 'error');
  }
}

function exitRestDimension() {
  const savedOrigin = restDimensionReturnSnapshot;
  restDimensionReturnSnapshot = null;
  disposeRestDimension();
  // Acak ulang lokasi Benda Mikro Tersamar untuk sesi eksplorasi berikutnya (0 DB)
  dimensions.rerollRestShard({ avoidPrevious: true });
  activeStage = 'building';
  restoreSnapshotAfterStandaloneDimension(savedOrigin, {
    fallbackToast: '🕊️ Anda kembali dengan tenang ke Dunia Memori.',
  });
}

async function enterBasementLabyrinth({ returnSnapshot = null, toastMessage = '' } = {}) {
  if (isBasementLabyrinthStage()) return;
  const seq = ++basementLabyrinthEnterSeq;
  const savedOrigin = returnSnapshot || getCurrentRouteSnapshot();

  if (restDimensionInstance) {
    disposeRestDimension();
  }

  try {
    const mod = await import('./engine/basement-labyrinth.js');
    if (seq !== basementLabyrinthEnterSeq) return;

    disposeBasementLabyrinth();
    basementLabyrinthEnterSeq = seq;
    basementLabyrinthReturnSnapshot = savedOrigin;

    const built = mod.createBasementLabyrinthScene();
    basementLabyrinthInstance = built;

    basementLabyrinthControls = setupControls({
      camera: built.camera,
      domElement: renderer.domElement,
      tapMarker: built.tapMarker,
      isBlockedByUI: isBasementLabyrinthInputBlocked,
      onSpawnStepTrail: built.spawnStepTrail,
      onClearStepTrail: built.clearStepTrail,
      onFootstep() {
        ambientAudio.playFootstep({ isIndoor: true });
      },
    });
    basementLabyrinthControls.setZoneConfig(built.initialRoom.cameraConfig);
    basementLabyrinthControls.resetPosition();

    basementLabyrinthRaycaster = setupRaycaster({
      camera: built.camera,
      domElement: renderer.domElement,
      interactiveObjects: built.interactiveObjects,
      walkableObjects: built.walkableObjects,
      obstacleObjects: built.obstacleObjects,
      isBlockedByUI: isBasementLabyrinthInputBlocked,
      onSelectLabyrinthDoor(doorIndex) {
        if (!basementLabyrinthInstance) return;
        const result = basementLabyrinthInstance.evaluateDoorChoice(doorIndex);
        if (result.isTrueExit) {
          exitBasementLabyrinth({
            surrendered: false,
            toastMessage:
              '🌤️ Anda menemukan Jalan Keluar Sejati dari Labirin Bawah Tanah! Kembali lega ke permukaan.',
          });
          return;
        }
        const nextRoom = basementLabyrinthInstance.configureRoom(result.depth + 1, {
          avoidSamePreset: true,
        });
        basementLabyrinthControls?.setZoneConfig(nextRoom.cameraConfig);
        basementLabyrinthControls?.resetPosition();
        updateLabyrinthDepthHud(nextRoom.depth);
        document.title = `🧱 Labirin Bawah Tanah — Lorong #${nextRoom.depth} — Rumah Memori 3D`;
        showToast(
          `🧱 Lorong #${nextRoom.depth} — Pintu batu itu membawamu semakin dalam ke cabang lorong lain…`,
          'info'
        );
        wakeRenderer({ forceRender: true });
      },
      onTapFloor(point) {
        basementLabyrinthControls?.moveTo(point);
      },
      onHoverChange(label) {
        setHoverHintText(label ? `Klik: ${label}` : null);
      },
    });

    activeInteriorContext = null;
    interiors.hideAll();
    spots.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    voidChaseScenes.hideAll();
    escapeAtmosphere.restoreAll();
    resetThemeForIsland();

    activeStage = 'basement-labyrinth';
    setHoverHintText(null);
    buildingRaycaster.clearHover();
    island.clearHover();
    spotRaycaster.clearHover();
    interiorRaycaster.clearHover();
    facilityRaycaster.clearHover();
    cosmosRaycaster.clearHover();
    dimensionRaycaster.clearHover();
    papuaMonumentRaycaster.clearHover();
    voidChaseRaycaster.clearHover();

    syncHouseVisualsAndHUD();
    wakeRenderer({ forceRender: true });

    showToast(
      toastMessage || 'Lorong di bawah terasa semakin dalam… jalan pulang menghilang.',
      'info'
    );
  } catch (err) {
    console.error('Gagal memuat modul lazy Labirin Bawah Tanah:', err);
    showToast('⚠️ Gagal memuat Labirin Bawah Tanah.', 'error');
  }
}

function exitBasementLabyrinth({ surrendered = false, toastMessage = '' } = {}) {
  const savedOrigin = basementLabyrinthReturnSnapshot;
  basementLabyrinthReturnSnapshot = null;
  disposeBasementLabyrinth();
  // Aktifkan cooldown aman (4 kunjungan basement) & reset streak agar tidak mengganggu
  basementVisitStreak = 0;
  basementLabyrinthCooldown = BASEMENT_LABYRINTH_COOLDOWN_VISITS;
  activeStage = 'building';

  const msg =
    toastMessage ||
    (surrendered
      ? '🏳 Anda kembali aman ke permukaan dari Labirin Bawah Tanah.'
      : '🌤️ Anda berhasil keluar dari Labirin Bawah Tanah!');

  // Jika asal sebelumnya adalah gua-basement, pulangkan lega ke permukaan dunia normal (standar)
  const safeTarget =
    savedOrigin?.demoTema === 'gua-basement' ? null : savedOrigin;
  restoreSnapshotAfterStandaloneDimension(safeTarget, { fallbackToast: msg });
}

function maybeTriggerBasementLabyrinth({ returnSnapshot = null } = {}) {
  // Guardrail 1: NONAKTIF 100% jika Mode Game utama / escape_world aktif
  if (isGameSessionActive() || voidChase.getSnapshot().active) {
    return false;
  }
  // Guardrail 2: Jangan memicu saat sudah berada di dimensi tersendiri atau arena void
  if (isRestDimensionStage() || isBasementLabyrinthStage() || isVoidArenaStage()) {
    return false;
  }
  // Guardrail 3: Hormati masa cooldown aman pasca-keluar/menyerah (4 kunjungan basement)
  if (basementLabyrinthCooldown > 0) {
    basementLabyrinthCooldown = Math.max(0, basementLabyrinthCooldown - 1);
    return false;
  }

  basementVisitStreak += 1;
  const triggerChance = getBasementLabyrinthTriggerChance(basementVisitStreak);
  if (triggerChance > 0 && Math.random() < triggerChance) {
    basementVisitStreak = 0;
    enterBasementLabyrinth({
      returnSnapshot: returnSnapshot || getCurrentRouteSnapshot(),
      toastMessage: 'Lorong di bawah terasa semakin dalam… jalan pulang menghilang.',
    });
    return true;
  }
  return false;
}

async function openAdminPanelModal() {
  await ensurePublicHousesCachedOnce();
  syncTreasureState();
  openModalAdmin({
    user: currentUser,
    userHouses: authBar.getUserHouses(),
    featuredConfig,
    treasureDebug: {
      progress: treasureProgress,
      huntPlan: currentHuntPlan,
      onResetProgress() {
        treasureProgress = resetTreasureProgress();
        syncTreasureState();
        return {
          progress: treasureProgress,
          huntPlan: currentHuntPlan,
        };
      },
    },
    environmentDebug: {
      getSnapshot() {
        const calendarDetection = detectCalendarNorthLandmark();
        return {
          northLandmarkOverride,
          calendarDetection,
          activeNorthLandmarkId: resolveActiveNorthLandmark(northLandmarkOverride),
          weatherState: { ...activeWeatherState },
        };
      },
      onChangeNorthLandmark(nextOverride) {
        northLandmarkOverride = saveNorthLandmarkOverride(nextOverride);
        syncNorthLandmarkAndWeather();
        wakeRenderer({ forceRender: true });
      },
      onChangeWeatherMode(nextMode) {
        weatherMode = saveWeatherMode(nextMode);
        syncNorthLandmarkAndWeather();
        wakeRenderer({ forceRender: true });
      },
    },
    explorationDebug: {
      getSnapshot() {
        const gameActive = isGameSessionActive() || Boolean(voidChase.getSnapshot().active);
        dimensions.setRestShardAllowed(!gameActive);
        const shard = dimensions.getRestShardInfo();
        const nextStreak = basementLabyrinthCooldown > 0 ? 0 : basementVisitStreak + 1;
        return {
          gameModeActive: gameActive,
          shard,
          basementVisitStreak,
          basementLabyrinthCooldown,
          nextTriggerChancePercent: Math.round(getBasementLabyrinthTriggerChance(nextStreak) * 100),
          isInRestDimension: isRestDimensionStage(),
          isInBasementLabyrinth: isBasementLabyrinthStage(),
        };
      },
      onJumpToShardDimension() {
        const shard = dimensions.getRestShardInfo();
        if (!shard) return;
        const dimCfg = getDimensionConfig(shard.dimensionId);
        if (!dimCfg) return;
        if (isGameSessionActive() || voidChase.getSnapshot().active) {
          showToast(
            '⚠️ Mode Game sedang aktif — Benda Mikro Tersamar disembunyikan otomatis. Keluar ke Mode Normal untuk mengujinya.',
            'info'
          );
        }
        navigateToDimension(shard.dimensionId, {
          pushReturnHistory: activeStage !== 'dimension',
          toastMessage: `🔍 Melompat ke ${dimCfg.emoji} ${dimCfg.name} — cari serpihan tersamar (${shard.camouflageLabel}) di ${shard.plateauLabel}!`,
        });
        if (shard.plateauId && shard.plateauId !== 'center') {
          const plat = dimensions.setActivePlateau(shard.plateauId);
          dimensionControls.setZoneConfig({
            ...dimCfg.camera,
            walkBounds: plat.walkBounds,
            colliders: plat.colliders,
          });
          dimensionControls.setPose({
            position: plat.landingPos,
            yaw: plat.landingYaw,
            pitch: -0.04,
          });
          if (houseSubtitleEl) {
            houseSubtitleEl.textContent = `📍 ${plat.label} • ${dimCfg.subtitle}`;
          }
          wakeRenderer({ forceRender: true });
        }
      },
      onEnterRestDimension() {
        enterRestDimension({
          returnSnapshot: getCurrentRouteSnapshot(),
          toastMessage: '🕊️ Admin Uji Langsung Dimensi Peristirahatan (Lazy-Load • 0 Atribut Game).',
        });
      },
      onEnterBasementLabyrinth() {
        enterBasementLabyrinth({
          returnSnapshot: getCurrentRouteSnapshot(),
          toastMessage: '🧱 Admin Uji Langsung Labirin Bawah Tanah (Lazy-Load • Terpisah dari Game Utama).',
        });
      },
      onResetCooldownAndReroll() {
        basementVisitStreak = 0;
        basementLabyrinthCooldown = 0;
        const nextShard = dimensions.rerollRestShard({ avoidPrevious: true });
        wakeRenderer({ forceRender: true });
        showToast(
          `🔄 Cooldown & streak Labirin direset; Benda Tersamar diacak ke ${nextShard?.dimensionEmoji || '✨'} ${nextShard?.dimensionName || 'Maluku'} (${nextShard?.plateauLabel || ''}).`,
          'success'
        );
      },
    },
    gameDebug: {
      getSnapshot: () => anomalyHunt.getSnapshot(),
      getTreasureHint: () => getActiveTreasureStageTarget(),
      getTreasureStageInfo: () => ({
        stage: Math.max(0, Math.min(3, Number(treasureProgress?.stage) || 0)),
        isActive: isStage2TreasureActive(),
        plan: currentHuntPlan,
      }),
      onApplyPreset(preset) {
        hasClosedVictoryModal = false;
        if (preset === 'reset' || preset === 'exit-normal') {
          exitToDefaultNormalMode({ returnToPapuaIfInArena: true });
          return anomalyHunt.getSnapshot();
        }
        if (voidChase.getSnapshot().active) {
          escapeAtmosphere.restoreAll();
          voidChase.surrenderAndStop();
          voidChaseAudio.stopAll();
          voidChaseHud.clearAllVisuals();
          voidChaseScenes.hideAll();
        }
        if (preset === 'treasure_hunt' || preset === 'treasure_hunt_s1' || preset === 'treasure_hunt_s2') {
          const next = anomalyHunt.setAdminTestPreset('treasure_hunt');
          const targetTStage = preset === 'treasure_hunt_s1' ? 1 : preset === 'treasure_hunt_s2' ? 2 : 0;
          treasureProgress = saveTreasureProgress(targetTStage);
          setGameHudMode(true);
          syncTreasureState();
          wakeRenderer({ forceRender: true });
          return next;
        }
        const next = anomalyHunt.setAdminTestPreset(preset);
        if (preset === 'void_gate_unlocked') {
          treasureProgress = saveTreasureProgress(3);
        } else {
          treasureProgress = resetTreasureProgress();
        }
        setGameHudMode(preset !== 'reset');
        syncTreasureState();
        wakeRenderer({ forceRender: true });
        return next;
      },
      onJumpByKind(kind) {
        jumpToAnomalyByKindForAdmin(kind);
      },
      onJumpToGuaBasementAnomaly() {
        jumpToGuaBasementAnomalyForAdmin();
      },
      onJumpToTreasure(itemIndex = null) {
        if (!isStage2TreasureActive()) {
          anomalyHunt.setAdminTestPreset('treasure_hunt');
        }
        if (itemIndex !== null && itemIndex !== undefined) {
          treasureProgress = saveTreasureProgress(Math.max(0, Math.min(2, Number(itemIndex) || 0)));
          setGameHudMode(true);
          syncTreasureState();
        }
        jumpToTreasureChestForAdmin(itemIndex);
      },
      onExitAndResetToNormal() {
        exitToDefaultNormalMode({
          returnToPapuaIfInArena: true,
          toastMessage:
            '🚪 Keluar & Reset Game selesai — 3 Benda Harta Karun disembunyikan 100%, Benda Anomali tetap aktif di mode normal.',
        });
      },
      onOpenPapuaIsland() {
        navigateToIsland('papua', { pushReturnHistory: activeStage !== 'island' });
      },
      onEnterPapuaMonument() {
        navigateToPapuaMonument({ pushReturnHistory: true });
      },
      // Mode Uji Langsung Tahap 3 (Void Hunter, Surga/Neraka, 3 Suaka Yantra, & Klaim Spotlight 27 Jam — v2.6)
      getVoidSnapshot: () => voidChase.getSnapshot(),
      onEnterVoidFortress() {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        startOrEnterVoidFortress({ resetRun: true });
      },
      onEnterVoidHell(dimId = 'hell-caldera') {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        const cleanDim = HELL_DIMENSION_META[dimId] ? dimId : 'hell-caldera';
        const prevSnap = voidChase.getSnapshot();
        const preservedDepth =
          prevSnap.active && prevSnap.phase === 'hell'
            ? Math.max(1, prevSnap.hellDepth || 1)
            : 1;
        const nextSnap = voidChase.startChase({
          phase: 'hell',
          resetLives: true,
          resetYantra: true,
          hellDimension: cleanDim,
          hellDepth: preservedDepth,
          skipSeal: true,
        });
        const meta = HELL_DIMENSION_META[cleanDim];
        const comp = nextSnap.hellPortalComposition;
        setGameHudMode(true);
        voidChaseHud.triggerFlash('damage');
        voidChaseAudio.playPortalShift({ toHeaven: false });
        enterVoidArena('void-hell', {
          hellDimension: cleanDim,
          toastMessage: `${meta.emoji} Admin Uji ${meta.title} • Lapisan #${nextSnap.hellDepth} • ${comp.total} Portal (1 Keluar + 1 Surga + ${comp.loopCount} Loop • ${comp.escapeChancePct}%).`,
        });
      },
      onIncrementVoidHellDepth() {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        const nextSnap = voidChase.descendHellDepth({ skipSeal: true });
        const meta =
          HELL_DIMENSION_META[nextSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera'];
        const comp = nextSnap.hellPortalComposition;
        setGameHudMode(true);
        voidChaseHud.triggerFlash('damage');
        voidChaseAudio.playPortalShift({ toHeaven: false });
        enterVoidArena('void-hell', {
          hellDimension: nextSnap.hellDimension,
          toastMessage: `⬇ Eskalasi Kedalaman! Lapisan #${nextSnap.hellDepth} → ${meta.emoji} ${meta.shortTitle} • ${comp.total} Portal (1 Keluar + 1 Surga + ${comp.loopCount} Loop • Peluang ${comp.escapeFraction} / ${comp.escapeChancePct}%).`,
        });
      },
      onExitVoidHellToNormal() {
        voidArenaEnterSeq += 1;
        voidChase.surrenderAndStop();
        escapeAtmosphere.restoreAll();
        voidChaseAudio.stopAll();
        voidChaseScenes.hideAll();
        voidChaseHud.clearAllVisuals();
        setGameHudMode(false);
        navigateToDemoModel(DEFAULT_THEME_ID, 'tropis-modern', { pushReturnHistory: false });
        syncHouseVisualsAndHUD();
        syncVoidChaseVisuals();
        wakeRenderer({ forceRender: true });
        showToast(
          '🚪 Keluar dari Dimensi Neraka — hellDepth direset ke 0 & dimensi dibersihkan penuh (dispose).',
          'info'
        );
      },
      onEnterVoidHeaven(viewId = 'plaza') {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        const cleanView = HEAVEN_SUBVIEW_META[viewId] ? viewId : 'plaza';
        const meta = HEAVEN_SUBVIEW_META[cleanView];
        voidChase.startChase({
          phase: 'heaven',
          resetLives: true,
          resetYantra: false,
          heavenView: cleanView,
        });
        setGameHudMode(true);
        voidChaseHud.triggerFlash('heaven');
        voidChaseAudio.playPortalShift({ toHeaven: true });
        enterVoidArena('void-heaven', {
          heavenView: cleanView,
          toastMessage: `${meta.emoji} Admin Uji ${meta.title} — Timer JEDA total & Void Hunter tidak dapat masuk.`,
        });
      },
      onExitVoidHeavenToNormal() {
        voidArenaEnterSeq += 1;
        voidChase.surrenderAndStop();
        escapeAtmosphere.restoreAll();
        voidChaseAudio.stopAll();
        voidChaseScenes.hideAll();
        voidChaseHud.clearAllVisuals();
        setGameHudMode(false);
        navigateToDemoModel(DEFAULT_THEME_ID, 'tropis-modern', { pushReturnHistory: false });
        syncHouseVisualsAndHUD();
        syncVoidChaseVisuals();
        wakeRenderer({ forceRender: true });
        showToast('🚪 Keluar dari Dimensi Surga kembali ke dunia normal Rumah Memori.', 'info');
      },
      onStartVoidEscapeWorld() {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        voidChase.startChase({
          phase: 'fortress',
          resetLives: true,
          resetYantra: true,
          skipIntro: true,
        });
        const escapeRes = voidChase.escapeToNormalWorld({
          resetTimer: true,
          triggerFirstGuide: true,
        });
        setGameHudMode(true);
        voidChaseScenes.hideAll();
        navigateToDemoTheme(DEFAULT_THEME_ID, { pushReturnHistory: false });
        syncVoidChaseVisuals();
        showFirstEscapeGuideOrToast({
          shouldShowGuide: escapeRes.shouldShowGuide,
          snapshot: escapeRes.snapshot,
          fromHeaven: false,
        });
      },
      onStartVoidEscapeWorldAtLives(targetLives) {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        const escapeRes = voidChase.startEscapeWorldForAdmin({
          lives: targetLives,
          resetYantra: true,
          triggerFirstGuide: false,
        });
        setGameHudMode(true);
        voidChaseScenes.hideAll();
        if (isVoidArenaStage() || activeStage === 'interior') {
          navigateToIsland(activeIslandId || DEFAULT_ISLAND_ID, { pushReturnHistory: false });
        } else {
          syncHouseVisualsAndHUD();
        }
        syncVoidChaseVisuals();
        wakeRenderer({ forceRender: true });
        const snap = escapeRes.snapshot;
        const tierLabels = {
          3: '❤️3 Pelarian (135d • 100% Normal)',
          2: '❤️2 Pelarian (115d • Lokasi Pulau Target Cerah Halus setelah jeda 4d)',
          1: '❤️1 Pelarian (95d • Lokasi Merah Padam vs Putih Terang setelah jeda 4d)',
        };
        showToast(
          `🧪 Admin Uji ${tierLabels[snap.lives] || 'Pelarian'}${activeStage === 'island' ? ' — Peta 3D Pulau tetap 100% netral!' : ''}`,
          'info'
        );
      },
      onTestInteriorYantra() {
        testInteriorYantraForAdmin();
      },
      onJumpToActiveYantra() {
        jumpToActiveYantraForAdmin();
      },
      onSimulateStage3Victory() {
        hasClosedVictoryModal = false;
        anomalyHunt.setAdminTestPreset('void_gate_unlocked');
        const snap = voidChase.simulateVictoryForAdmin();
        escapeAtmosphere.restoreAll();
        voidChaseAudio.stopAll();
        voidChaseAudio.playVictoryFanfare();
        voidChaseScenes.hideAll();
        voidChaseHud.clearAllVisuals();
        if (isVoidArenaStage()) {
          navigateToIsland('papua', { pushReturnHistory: false });
        }
        syncVoidChaseVisuals();
        voidChaseHud.openVictoryModal({ livesRemaining: snap.lives });
      },
    },
    onFeaturedConfigUpdated(updated) {
      featuredConfig = updated;
      syncTreasureState();
      if (
        !getSlugFromUrl() &&
        !getDemoTemaFromUrl() &&
        !getDemoModelFromUrl(DEFAULT_THEME_ID) &&
        !getSpotFromUrl() &&
        !getPulauFromUrl() &&
        !getFacilityFromUrl() &&
        !getCosmosFromUrl() &&
        !getDimensionFromUrl() &&
        !getGameFromUrl() &&
        activeStage !== 'spot' &&
        activeStage !== 'island' &&
        activeStage !== 'interior' &&
        activeStage !== 'facility' &&
        activeStage !== 'cosmos' &&
        activeStage !== 'dimension' &&
        activeStage !== 'papua-monument'
      ) {
        loadHouseFromUrl();
      }
    },
    onLimitsConfigUpdated() {
      syncCircuitBreakerBanner();
    },
    onOpenPublicFacilityBoard(boardKey) {
      openPublicFacilityBoardByKey(boardKey, { initialTab: 'house' });
    },
    onHouseCreated(createdHouse) {
      authBar.addHouseToCache(createdHouse);
      currentHouse = createdHouse;
      demoThemeOverride = '';
      demoModelOverride = '';
      activeSpotId = '';
      activeFacilityId = '';
      activeCosmosId = '';
      activeDimensionId = '';
      activeGameId = '';
      activeInteriorContext = null;
      interiors.hideAll();
      facilities.hideAll();
      cosmos.hideAll();
      dimensions.hideAll();
      activeTerritoryId = 'rumah';
      activeStage = 'building';
      const nextUrl = `${window.location.pathname}?rumah=${encodeURIComponent(createdHouse.slug)}`;
      window.history.pushState({ slug: createdHouse.slug, demoTema: '', spot: '', fasilitas: '' }, '', nextUrl);
      controls.resetPosition();
      syncHouseVisualsAndHUD();
      authBar.refreshUI();
    },
    onUserTierUpdated() {
      authBar.refreshUI();
    },
    onToast: showToast,
  });
}

// 5. Inisialisasi Bar Autentikasi Opsional, Manajemen Rumah & Tombol Atur Tampilan
const authBar = initAuthBar({
  container: authBarContainer,
  getCurrentHouse: () => currentHouse,
  isCurrentUserOwner,
  onAuthStateChange(user) {
    if (!user) {
      clearUserProfileCache();
    }
    if (!user || user.uid !== currentUser?.uid) {
      clearPrivateRoomsCache();
      clearUserPinsCache();
      clearSessionBoardMirrors();
    }
    currentUser = user;
    setActiveAuthUser(user);
    syncCircuitBreakerBanner();
    if (user) {
      // Muat dokumen tunggal `user_pins/{uid}` maksimal 1x per sesi lalu simpan di cache memori
      loadUserPinsOnce(user).catch(() => {
        // Abaikan diam-diam saat awal login bila rules user_pins belum dipasang
      });
    }
    const urlSlug = getSlugFromUrl();
    if (user && urlSlug && currentHouse.isDemo) {
      loadHouseFromUrl();
      return;
    }
    syncHouseVisualsAndHUD();
    maybeUpgradeLegacyPublicFlag();
  },
  onHouseCreated(createdHouse) {
    currentHouse = createdHouse;
    demoThemeOverride = '';
    demoModelOverride = '';
    activeSpotId = '';
    activeFacilityId = '';
    activeCosmosId = '';
    activeDimensionId = '';
    activeInteriorContext = null;
    interiors.hideAll();
    facilities.hideAll();
    cosmos.hideAll();
    dimensions.hideAll();
    activeTerritoryId = 'rumah';
    activeStage = 'building';
    const nextUrl = `${window.location.pathname}?rumah=${encodeURIComponent(createdHouse.slug)}`;
    window.history.pushState({ slug: createdHouse.slug, demoTema: '', spot: '', fasilitas: '', kosmos: '' }, '', nextUrl);
    controls.resetPosition();
    syncHouseVisualsAndHUD();
    authBar.refreshUI();
  },
  onHouseRenamed(updatedHouse) {
    if (!currentHouse.isDemo && currentHouse.slug === updatedHouse.slug) {
      currentHouse = updatedHouse;
      syncHouseVisualsAndHUD();
    }
  },
  onHouseDeleted(deletedHouse, remainingHouses) {
    returnRouteStack = returnRouteStack.filter((item) => item?.slug !== deletedHouse.slug);
    const deletedIsCurrent = !currentHouse.isDemo && currentHouse.slug === deletedHouse.slug;

    if (deletedIsCurrent) {
      if (Array.isArray(remainingHouses) && remainingHouses.length > 0) {
        const nextHouse = remainingHouses[0];
        navigateToHouseSlug(nextHouse.slug);
        showToast(
          `Rumah "${deletedHouse.name}" telah dihapus. Dialihkan ke "${nextHouse.name}".`,
          'info'
        );
      } else {
        const nextUrl = buildRouteUrl({ slug: '', demoTema: '' });
        window.history.pushState({ slug: '', demoTema: '', spot: '', fasilitas: '', kosmos: '' }, '', nextUrl);
        demoThemeOverride = '';
        demoModelOverride = '';
        activeSpotId = '';
        activeFacilityId = '';
        activeCosmosId = '';
        activeDimensionId = '';
        activeInteriorContext = null;
        interiors.hideAll();
        facilities.hideAll();
        cosmos.hideAll();
        dimensions.hideAll();
        activeTerritoryId = 'rumah';
        activeStage = 'building';
        setHoverHintText(null);
        controls.resetPosition();
        loadHouseFromUrl();
        showToast(`Rumah "${deletedHouse.name}" telah dihapus. Dialihkan ke Rumah Demo.`, 'info');
      }
      return;
    }

    authBar.refreshUI();
    showToast(`Rumah "${deletedHouse.name}" berhasil dihapus.`, 'success');
  },
  onNavigateToSlug: navigateToHouseSlug,
  onOpenTema() {
    if (!isCurrentUserOwner()) return;
    openModalTema({
      house: currentHouse,
      muralStatus: getMuralStatus(),
      fenceImageStatus: getFenceImageStatus(),
      currentWeatherMode: weatherMode,
      onChangeWeatherMode(nextMode) {
        weatherMode = saveWeatherMode(nextMode);
        syncNorthLandmarkAndWeather();
        wakeRenderer({ forceRender: true });
        const meta = getWeatherHudMeta(activeWeatherState);
        showToast(meta.toastLabel, 'info');
      },
      async onUpdateName(newName) {
        const updated = await updateHouseName(currentHouse, newName);
        currentHouse = updated;
        syncHouseVisualsAndHUD();
        authBar.syncUpdatedHouse(updated);
        showToast(`Judul rumah diperbarui menjadi "${updated.name}"!`, 'success');
        return updated;
      },
      async onSaveTema(payload) {
        const updated = await updateHouseTheme(currentHouse, payload);
        currentHouse = updated;
        demoThemeOverride = '';
        demoModelOverride = '';
        syncHouseVisualsAndHUD();
        authBar.syncUpdatedHouse(updated);
        showToast('Tema lingkungan & tampilan rumah berhasil diperbarui!', 'success');
        return updated;
      },
    });
  },
  onOpenAdminPanel() {
    openAdminPanelModal();
  },
  onToast: showToast,
});

// 6. Event Tombol HUD (Peta Pulau, Jelajah Publik, Mode Atas, Reset, Fokus Cerdas, Fullscreen, Mode Game)
function setHudHidden(hidden) {
  isHudHidden = Boolean(hidden);
  document.body.classList.toggle('hud-hidden', isHudHidden);
  syncFocusInertState();

  const activeGame = isGameSessionActive();

  if (toggleHudButton) {
    toggleHudButton.setAttribute('aria-pressed', String(isHudHidden));
    toggleHudButton.setAttribute(
      'aria-label',
      isHudHidden ? 'Tampilkan kembali HUD' : 'Sembunyikan HUD (Mode Fokus)'
    );
    toggleHudButton.title = isHudHidden
      ? 'Tampilkan kembali seluruh kontrol HUD'
      : activeGame
        ? 'Mode Fokus Cerdas — Sembunyikan tombol pinggir namun pertahankan strip info game'
        : 'Mode Fokus — Sembunyikan seluruh panel HUD';
    toggleHudButton.classList.toggle('opacity-70', isHudHidden);
    toggleHudButton.classList.toggle('hover:opacity-100', isHudHidden);
    toggleHudButton.classList.toggle('min-w-10', isHudHidden);
  }

  if (toggleHudIcon) {
    toggleHudIcon.innerHTML = isHudHidden ? ICON_EYE_OFF : ICON_EYE_OPEN;
  }

  if (toggleHudLabel) {
    toggleHudLabel.classList.toggle('hidden', isHudHidden);
  }
}

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  );
}

function isFullscreenSupported() {
  const el = document.documentElement;
  const enabled =
    document.fullscreenEnabled ??
    document.webkitFullscreenEnabled ??
    document.mozFullScreenEnabled ??
    document.msFullscreenEnabled;
  if (enabled === false) return false;
  return Boolean(
    el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen
  );
}

function syncFullscreenUI() {
  if (!toggleFullscreenButton) return;
  const supported = isFullscreenSupported();
  const isFullscreen = Boolean(getFullscreenElement());

  toggleFullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  toggleFullscreenButton.setAttribute(
    'aria-label',
    isFullscreen ? 'Keluar dari Layar Penuh' : 'Aktifkan Layar Penuh'
  );
  toggleFullscreenButton.title = !supported
    ? 'Fullscreen tidak didukung browser ini (gunakan Mode Fokus)'
    : isFullscreen
      ? 'Keluar dari Layar Penuh'
      : 'Layar Penuh (Fullscreen)';
  toggleFullscreenButton.classList.toggle('opacity-65', !supported);

  if (fullscreenIcon) {
    fullscreenIcon.innerHTML = isFullscreen ? ICON_FULLSCREEN_EXIT : ICON_FULLSCREEN_ENTER;
  }

  if (fullscreenLabel) {
    fullscreenLabel.textContent = isFullscreen ? 'Keluar' : 'Layar Penuh';
  }
}

async function toggleFullscreen() {
  if (!isFullscreenSupported()) {
    showToast(
      'Browser HP ini belum mendukung Fullscreen otomatis. Gunakan tombol Fokus (ikon mata) atau "Tambahkan ke Layar Utama".',
      'info'
    );
    return;
  }

  try {
    if (getFullscreenElement()) {
      const exitFn =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (exitFn) {
        await exitFn.call(document);
      }
    } else {
      const el = document.documentElement;
      const reqFn =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;
      if (reqFn) {
        await reqFn.call(el);
      }
    }
  } catch {
    showToast(
      'Mode Fullscreen dibatasi oleh browser perangkat ini. Gunakan Mode Fokus untuk layar bersih.',
      'info'
    );
  } finally {
    syncFullscreenUI();
  }
}

toggleHudButton?.addEventListener('click', () => {
  const nextHidden = !isHudHidden;
  setHudHidden(nextHidden);
  if (nextHidden) {
    showToast(
      isGameSessionActive()
        ? 'Mode Fokus Cerdas aktif — strip info & timer game tetap tampil. Ketuk ikon mata untuk kembalikan tombol.'
        : 'Mode Fokus aktif — ketuk ikon mata di pojok kiri bawah untuk menampilkan HUD.',
      'info'
    );
  }
});

toggleFullscreenButton?.addEventListener('click', () => {
  toggleFullscreen();
});

function refreshAutoTimePhaseIfChanged() {
  if (timeCycleMode !== 'auto') return;
  const nextPhase = resolveTimePhase('auto');
  if (nextPhase !== resolvedTimePhase) {
    resolvedTimePhase = nextPhase;
    syncTimeButtonUI();
    syncHouseVisualsAndHUD();
  }
}

cycleTimeButton?.addEventListener('click', () => {
  timeCycleMode = saveTimeMode(getNextTimeMode(timeCycleMode));
  resolvedTimePhase = resolveTimePhase(timeCycleMode);
  syncTimeButtonUI();
  syncHouseVisualsAndHUD();
  const meta = getTimeModeHudMeta(timeCycleMode, resolvedTimePhase);
  showToast(`Waktu atmosfer: ${meta.toastLabel}`, 'info');
});

cycleWeatherButton?.addEventListener('click', () => {
  weatherMode = saveWeatherMode(getNextWeatherMode(weatherMode));
  syncNorthLandmarkAndWeather();
  wakeRenderer({ forceRender: true });
  const meta = getWeatherHudMeta(activeWeatherState);
  showToast(meta.toastLabel, 'info');
});

function handleToggleProceduralAudio() {
  const isNowEnabled = ambientAudio.toggle();
  syncAmbientAudioContext({
    isIndoor:
      activeStage === 'interior' ||
      (activeStage === 'building' && controls.isCameraIndoors()),
  });
  ambientAudio.setModalBlocked(isModalOpen());
  syncAudioButtonUI();
  syncVoidChaseAudioState();
  if (isNowEnabled) {
    showToast('🔊 Audio alam & langkah kaki aktif (otomatis jeda saat idle/modal/pindah tab).', 'success');
  } else {
    showToast('🔇 Audio prosedural dimatikan.', 'info');
  }
}

toggleAudioButton?.addEventListener('click', () => {
  handleToggleProceduralAudio();
  syncBasementLabyrinthAudioState({ isIdle: false });
});
gameAudioButton?.addEventListener('click', () => {
  handleToggleProceduralAudio();
  syncBasementLabyrinthAudioState({ isIdle: false });
});

// Event HUD Khusus Dimensi Peristirahatan & Labirin Bawah Tanah (v2.9.4)
closeRestSteleButton?.addEventListener('click', () => {
  hideRestSteleCard();
});

labyrinthSurrenderButton?.addEventListener('click', () => {
  if (!isBasementLabyrinthStage()) return;
  exitBasementLabyrinth({ surrendered: true });
});

// Event Bar Navigasi Inti Mode Game & Pil Balik Mode Game (v2.6.1)
gameMapButton?.addEventListener('click', () => {
  if (isVoidArenaStage()) return;
  openNusantaraModal();
});

gameReturnButton?.addEventListener('click', () => {
  if (isVoidArenaStage()) return;
  navigateReturnFromTheme();
});

gameFloorDownButton?.addEventListener('click', () => {
  if (activeStage !== 'building') return;
  if (currentFloorLevel === 3) {
    const activeTheme = getActiveThemeId();
    controls.goToFloor(2);
    showToast(
      activeTheme === 'perahu-laut'
        ? '⬇️ Turun kembali ke Lantai 2 & Ruang Kendali Kapal.'
        : activeTheme === 'bawah-air'
          ? '⬇️ Turun kembali ke Kabin Bertekanan Lantai 2.'
          : activeTheme === 'luar-angkasa'
            ? '⬇️ Turun kembali ke Kabin Orbital Lantai 2.'
            : activeTheme === 'balon-angkasa'
              ? '⬇️ Turun kembali ke Galeri & Ruang Kendali Balon Lantai 2.'
              : '⬇️ Turun kembali ke Galeri Lantai 2.',
      'info'
    );
    return;
  }
  controls.goToFloor(1);
  showToast('⬇️ Turun kembali ke Lantai 1.', 'info');
});

gameStandardButton?.addEventListener('click', () => {
  setGameHudMode(false, {
    toast: '🏠 Mode Standar aktif — progres game tetap berjalan. Klik pil 🎮 Mode Game untuk kembali lega.',
  });
});

reenterGameHudButton?.addEventListener('click', () => {
  setGameHudMode(true);
});

gameSurrenderButton?.addEventListener('click', () => {
  if (voidChase.getSnapshot().active) {
    handleRequestVoidSurrender();
  }
});

gameAdminButton?.addEventListener('click', () => {
  if (!isCurrentUserAdmin()) return;
  openAdminPanelModal();
});

syncTimeButtonUI();
syncAudioButtonUI();

// Periksa pergantian jam mode Auto tiap 60 detik (0 beban per-frame & berhenti saat tab tersembunyi)
window.setInterval(() => {
  if (!document.hidden && timeCycleMode === 'auto') {
    refreshAutoTimePhaseIfChanged();
  }
}, 60000);

const handleFullscreenChange = () => {
  syncFullscreenUI();
  window.dispatchEvent(new Event('resize'));
};

document.addEventListener('fullscreenchange', handleFullscreenChange);
document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
syncFullscreenUI();

toggleIslandButton?.addEventListener('click', () => {
  if (isVoidArenaStage()) {
    showToast(
      '🎭 Anda sedang di dalam arena Void Hunter! Temukan pintu portal keluar atau tekan 🏳 Menyerah di HUD.',
      'info'
    );
    return;
  }
  if (isRestDimensionStage()) {
    exitRestDimension();
    return;
  }
  if (isBasementLabyrinthStage()) {
    showToast(
      '🧱 Anda sedang di dalam Labirin Bawah Tanah! Cari pintu keluar atau tekan 🏳 Menyerah di HUD atas.',
      'info'
    );
    return;
  }
  if (activeStage === 'island') {
    if (activeSpotId && isValidSpotId(activeSpotId)) {
      navigateToSpot(activeSpotId, { pushReturnHistory: false });
    } else if (activeGameId === 'papua-monumen') {
      navigateToPapuaMonument({ pushReturnHistory: false });
    } else if (activeDimensionId && isValidDimensionId(activeDimensionId)) {
      navigateToDimension(activeDimensionId, { pushReturnHistory: false });
    } else if (activeCosmosId && isValidCosmosId(activeCosmosId)) {
      navigateToCosmos(activeCosmosId, { pushReturnHistory: false });
    } else if (activeFacilityId && isValidFacilityId(activeFacilityId)) {
      navigateToFacility(activeFacilityId, { pushReturnHistory: false });
    } else {
      enterTerritory(activeTerritoryId);
    }
  } else {
    navigateToIsland(activeIslandId, { pushReturnHistory: false });
  }
});

openNusantaraButton?.addEventListener('click', () => {
  if (isVoidArenaStage()) {
    showToast(
      '🎭 Anda sedang di dalam arena Void Hunter! Temukan pintu portal keluar atau tekan 🏳 Menyerah di HUD.',
      'info'
    );
    return;
  }
  if (isBasementLabyrinthStage()) {
    showToast(
      '🧱 Anda sedang di dalam Labirin Bawah Tanah! Tekan 🏳 Menyerah di HUD atas untuk kembali ke permukaan.',
      'info'
    );
    return;
  }
  openNusantaraModal();
});

islandNusantaraButton?.addEventListener('click', () => {
  openNusantaraModal();
});

openJelajahButton?.addEventListener('click', () => {
  openJelajahModal();
});

openTreasureButton?.addEventListener('click', () => {
  openTreasureJournalModal();
});

returnThemeButton?.addEventListener('click', () => {
  if (isVoidArenaStage()) {
    handleRequestVoidSurrender();
    return;
  }
  navigateReturnFromTheme();
});

toggleViewButton?.addEventListener('click', () => {
  if (isRestDimensionStage()) {
    restDimensionControls?.toggleViewMode();
  } else if (isBasementLabyrinthStage()) {
    showToast('🧱 Mode Atas tidak tersedia di dalam lorong batu Labirin Bawah Tanah.', 'info');
  } else if (activeStage === 'interior') {
    interiorControls.toggleViewMode();
  } else if (isVoidArenaStage()) {
    if (activeStage === 'void-heaven') {
      voidChaseControls.toggleViewMode();
    } else {
      showToast('🎭 Mode Atas tidak tersedia di dalam Benteng/Neraka Void Hunter — fokus berlari!', 'info');
    }
  } else if (activeStage === 'papua-monument') {
    papuaMonumentControls.toggleViewMode();
  } else if (activeStage === 'dimension') {
    dimensionControls.toggleViewMode();
  } else if (activeStage === 'cosmos') {
    cosmosControls.toggleViewMode();
  } else if (activeStage === 'facility') {
    facilityControls.toggleViewMode();
  } else if (activeStage === 'spot') {
    spotControls.toggleViewMode();
  } else {
    controls.toggleViewMode();
  }
});

floorDownButton?.addEventListener('click', () => {
  if (activeStage !== 'building') return;
  if (currentFloorLevel === 3) {
    const activeTheme = getActiveThemeId();
    controls.goToFloor(2);
    showToast(
      activeTheme === 'perahu-laut'
        ? '⬇️ Turun kembali ke Lantai 2 & Ruang Kendali Kapal.'
        : activeTheme === 'bawah-air'
          ? '⬇️ Turun kembali ke Kabin Bertekanan Lantai 2.'
          : activeTheme === 'luar-angkasa'
            ? '⬇️ Turun kembali ke Kabin Orbital Lantai 2.'
            : activeTheme === 'balon-angkasa'
              ? '⬇️ Turun kembali ke Galeri & Ruang Kendali Balon Lantai 2.'
              : '⬇️ Turun kembali ke Galeri Lantai 2.',
      'info'
    );
    return;
  }
  controls.goToFloor(1);
  showToast('⬇️ Turun kembali ke Lantai 1.', 'info');
});

buildingZoomInButton?.addEventListener('click', () => {
  const fovState =
    isRestDimensionStage()
      ? restDimensionControls?.zoomIn()
      : isBasementLabyrinthStage()
        ? basementLabyrinthControls?.zoomIn()
      : activeStage === 'interior'
      ? interiorControls.zoomIn()
      : isVoidArenaStage()
        ? voidChaseControls.zoomIn()
      : activeStage === 'papua-monument'
        ? papuaMonumentControls.zoomIn()
        : activeStage === 'dimension'
          ? dimensionControls.zoomIn()
          : activeStage === 'cosmos'
            ? cosmosControls.zoomIn()
            : activeStage === 'facility'
              ? facilityControls.zoomIn()
              : activeStage === 'spot'
                ? spotControls.zoomIn()
                : controls.zoomIn();
  if (fovState?.targetFov === fovState?.minFov) {
    showToast(`🔍 Zoom In maksimal (${fovState.targetFov}°).`, 'info');
  }
});

buildingZoomOutButton?.addEventListener('click', () => {
  const fovState =
    isRestDimensionStage()
      ? restDimensionControls?.zoomOut()
      : isBasementLabyrinthStage()
        ? basementLabyrinthControls?.zoomOut()
      : activeStage === 'interior'
      ? interiorControls.zoomOut()
      : isVoidArenaStage()
        ? voidChaseControls.zoomOut()
      : activeStage === 'papua-monument'
        ? papuaMonumentControls.zoomOut()
        : activeStage === 'dimension'
          ? dimensionControls.zoomOut()
          : activeStage === 'cosmos'
            ? cosmosControls.zoomOut()
            : activeStage === 'facility'
              ? facilityControls.zoomOut()
              : activeStage === 'spot'
                ? spotControls.zoomOut()
                : controls.zoomOut();
  if (fovState?.isMaxWide) {
    showToast(
      fovState.isIndoor
        ? `📷 Sudut Lebar Maksimal di Dalam Ruangan (Wide FOV ${fovState.targetFov}°).`
        : `📷 Sudut Pandang Lebar Maksimal (Wide FOV ${fovState.targetFov}°).`,
      'info'
    );
  }
});

resetButton?.addEventListener('click', () => {
  if (isRestDimensionStage()) {
    restDimensionControls?.resetPosition();
  } else if (isBasementLabyrinthStage()) {
    basementLabyrinthControls?.resetPosition();
  } else if (activeStage === 'interior') {
    interiorControls.resetPosition();
  } else if (isVoidArenaStage()) {
    voidChaseControls.resetPosition();
  } else if (activeStage === 'papua-monument') {
    papuaMonumentControls.resetPosition();
  } else if (activeStage === 'dimension') {
    const dimCfg = getDimensionConfig(activeDimensionId);
    if (dimCfg) {
      const centerPlat = dimensions.setActivePlateau('center');
      dimensionControls.setZoneConfig({
        ...dimCfg.camera,
        walkBounds: centerPlat.walkBounds,
        colliders: centerPlat.colliders,
      });
      if (houseSubtitleEl) {
        houseSubtitleEl.textContent = `📍 ${centerPlat.label} • ${dimCfg.subtitle}`;
      }
    }
    dimensionControls.resetPosition();
  } else if (activeStage === 'cosmos') {
    cosmosControls.resetPosition();
  } else if (activeStage === 'facility') {
    facilityControls.resetPosition();
  } else if (activeStage === 'spot') {
    spotControls.resetPosition();
  } else {
    controls.resetPosition();
  }
});

resetIslandButton?.addEventListener('click', () => {
  island.resetOrbit();
});

islandZoomInButton?.addEventListener('click', () => {
  island.zoomIn();
});

islandZoomOutButton?.addEventListener('click', () => {
  island.zoomOut();
});

islandRingLeftButton?.addEventListener('click', () => {
  const { next } = getNeighborIslands(activeIslandId);
  if (next) {
    handleSelectNeighborIsland({ ...next, direction: 'next', side: 'left' });
  }
});

islandRingRightButton?.addEventListener('click', () => {
  const { prev } = getNeighborIslands(activeIslandId);
  if (prev) {
    handleSelectNeighborIsland({ ...prev, direction: 'prev', side: 'right' });
  }
});

window.addEventListener('popstate', () => {
  loadHouseFromUrl();
});

// 7. Smart Eco Render Loop (Hemat GPU & Baterai HP tanpa mengorbankan kelancaran 60 FPS saat aktif)
function getActiveStageCamera() {
  if (activeStage === 'island') return island.camera;
  if (activeStage === 'interior') return interiors.camera;
  if (isRestDimensionStage() && restDimensionInstance) return restDimensionInstance.camera;
  if (isBasementLabyrinthStage() && basementLabyrinthInstance) return basementLabyrinthInstance.camera;
  if (isVoidArenaStage()) return voidChaseScenes.camera;
  if (activeStage === 'papua-monument') return papuaMonument.camera;
  if (activeStage === 'dimension') return dimensions.camera;
  if (activeStage === 'cosmos') return cosmos.camera;
  if (activeStage === 'facility') return facilities.camera;
  if (activeStage === 'spot') return spots.camera;
  return buildingCamera;
}

function getCameraPoseSignature(cam) {
  if (!cam) return '';
  return `${cam.position.x.toFixed(3)},${cam.position.y.toFixed(3)},${cam.position.z.toFixed(3)},${cam.quaternion.x.toFixed(4)},${cam.quaternion.y.toFixed(4)},${cam.quaternion.z.toFixed(4)},${cam.quaternion.w.toFixed(4)},${cam.fov.toFixed(2)}`;
}

function isAnyCameraMoving() {
  if (activeStage === 'building' && controls.isMoving()) return true;
  if (isRestDimensionStage() && restDimensionControls?.isMoving()) return true;
  if (isBasementLabyrinthStage() && basementLabyrinthControls?.isMoving()) return true;
  if (isVoidArenaStage() && voidChaseControls.isMoving()) return true;
  if (activeStage === 'papua-monument' && papuaMonumentControls.isMoving()) return true;
  if (activeStage === 'dimension' && dimensionControls.isMoving()) return true;
  if (activeStage === 'cosmos' && cosmosControls.isMoving()) return true;
  if (activeStage === 'facility' && facilityControls.isMoving()) return true;
  if (activeStage === 'spot' && spotControls.isMoving()) return true;
  if (activeStage === 'interior' && interiorControls.isMoving()) return true;
  const sig = getCameraPoseSignature(getActiveStageCamera());
  return sig !== lastCamSignature;
}

function renderActiveSceneOnce(delta, elapsed, { isIdle = false } = {}) {
  let voidArenaResult = null;
  if (activeStage === 'island') {
    island.update(elapsed, delta, { isIdle });
    renderer.render(island.scene, island.camera);
  } else if (activeStage === 'interior') {
    interiorControls.update(delta);
    interiors.update(elapsed, delta, {
      isIdle,
      isWalking: interiorControls.isWalking(),
    });
    renderer.render(interiors.scene, interiors.camera);
  } else if (isRestDimensionStage() && restDimensionInstance) {
    restDimensionControls?.update(delta);
    restDimensionInstance.update(elapsed, delta, {
      isIdle,
      isWalking: Boolean(restDimensionControls?.isWalking()),
    });
    renderer.render(restDimensionInstance.scene, restDimensionInstance.camera);
  } else if (isBasementLabyrinthStage() && basementLabyrinthInstance) {
    basementLabyrinthControls?.update(delta);
    basementLabyrinthInstance.update(elapsed, delta, {
      isIdle,
      isWalking: Boolean(basementLabyrinthControls?.isWalking()),
    });
    syncBasementLabyrinthAudioState({ isIdle });
    renderer.render(basementLabyrinthInstance.scene, basementLabyrinthInstance.camera);
  } else if (isVoidArenaStage()) {
    voidChaseControls.update(delta);
    const vcSnap = voidChase.getSnapshot();
    voidArenaResult = voidChaseScenes.update(elapsed, delta, {
      isIdle: activeStage === 'void-heaven' && isIdle,
      chasePaused: isModalOpen(),
      introActive: Boolean(vcSnap.isIntroActive),
      timerRatio: vcSnap.timerRatio,
      maxTimerSec: vcSnap.maxTimerSec,
      hellDepth: vcSnap.hellDepth || 1,
    });
    if (activeStage === 'void-hell' && voidArenaResult?.dynamicWalkRadius > 0) {
      voidChaseControls.setDynamicWalkRadius(voidArenaResult.dynamicWalkRadius);
    }
    renderer.render(voidChaseScenes.scene, voidChaseScenes.camera);
  } else if (activeStage === 'papua-monument') {
    papuaMonumentControls.update(delta);
    papuaMonument.update(elapsed, delta, { isIdle });
    renderer.render(papuaMonument.scene, papuaMonument.camera);
  } else if (activeStage === 'dimension') {
    dimensionControls.update(delta);
    dimensions.update(elapsed, delta, {
      isIdle,
      isWalking: dimensionControls.isWalking(),
    });
    renderer.render(dimensions.scene, dimensions.camera);
  } else if (activeStage === 'cosmos') {
    cosmosControls.update(delta);
    cosmos.update(elapsed, delta, {
      isIdle,
      isWalking: cosmosControls.isWalking(),
    });
    renderer.render(cosmos.scene, cosmos.camera);
  } else if (activeStage === 'facility') {
    facilityControls.update(delta);
    facilities.update(elapsed, delta, { isIdle });
    renderer.render(facilities.scene, facilities.camera);
  } else if (activeStage === 'spot') {
    spotControls.update(delta);
    spots.update(elapsed, delta, {
      isIdle,
      isWalking: spotControls.isWalking(),
    });
    renderer.render(spots.scene, spots.camera);
  } else {
    controls.update(delta);
    updateBuildingVisuals(elapsed, delta, { isIdle });
    renderer.render(buildingScene, buildingCamera);
  }
  lastCamSignature = getCameraPoseSignature(getActiveStageCamera());
  return voidArenaResult;
}

function scheduleModalResumeCheck() {
  if (modalResumeTimer || document.hidden) return;
  modalResumeTimer = window.setTimeout(() => {
    modalResumeTimer = 0;
    if (document.hidden) return;
    if (isModalOpen()) {
      ambientAudio.setModalBlocked(true);
      syncVoidChaseAudioState();
      scheduleModalResumeCheck();
    } else {
      ambientAudio.setModalBlocked(false);
      syncVoidChaseAudioState();
      wakeRenderer({ forceRender: true });
    }
  }, MODAL_POLL_MS);
}

function wakeRenderer({ forceRender = false } = {}) {
  lastInteractionMs = performance.now();
  ambientAudio.notifyUserActivity();
  if (forceRender) {
    forceNextFrame = true;
  }
  if (!isRenderLoopReady || document.hidden) return;
  if (isModalOpen()) {
    ambientAudio.setModalBlocked(true);
    syncVoidChaseAudioState();
    scheduleModalResumeCheck();
    return;
  }
  ambientAudio.setModalBlocked(false);
  syncVoidChaseAudioState();
  if (modalResumeTimer) {
    window.clearTimeout(modalResumeTimer);
    modalResumeTimer = 0;
  }
  if (!rafId) {
    clock.getDelta();
    rafId = requestAnimationFrame(animate);
  }
}

function animate(now = performance.now()) {
  rafId = 0;

  // 1. Auto-pause penuh saat tab tidak terlihat
  if (document.hidden) {
    ambientAudio.setDocumentHidden(true);
    syncVoidChaseAudioState();
    syncBasementLabyrinthAudioState({ isIdle: true });
    return;
  }

  // 2. Auto-pause penuh saat modal / pemutar (Rak, Nusantara, YouTube, CCL Iframe, Admin, dll.) terbuka
  if (isModalOpen()) {
    wasModalPaused = true;
    ambientAudio.setModalBlocked(true);
    anomalyHud.setEcoPaused(true);
    syncVoidChaseAudioState();
    syncBasementLabyrinthAudioState({ isIdle: true });
    scheduleModalResumeCheck();
    return;
  }

  if (wasModalPaused) {
    wasModalPaused = false;
    ambientAudio.setModalBlocked(false);
    anomalyHud.setEcoPaused(false);
    syncVoidChaseAudioState();
    forceNextFrame = true;
    clock.getDelta();
  }

  // 3. Mode Idle Otomatis (setelah 6 detik diam & kamera tidak bergerak → ~9 FPS)
  // Saat Tahap 3 sedang aktif berjalan (kecuali Dimensi Surga yg jeda), pertahankan loop mulus agar timer & pengejaran presisi.
  const chaseSnapBefore = voidChase.getSnapshot();
  const isLiveChaseTick = Boolean(chaseSnapBefore.active && chaseSnapBefore.phase !== 'heaven');

  const isIdle =
    !isLiveChaseTick &&
    !forceNextFrame &&
    now - lastInteractionMs >= ECO_IDLE_TIMEOUT_MS &&
    !isAnyCameraMoving();

  anomalyHud.setEcoPaused(isIdle);
  if (!isIdle) {
    updateAnomalyRadarProximity(now);
  }

  if (isIdle && now - lastRenderMs < ECO_IDLE_INTERVAL_MS) {
    rafId = requestAnimationFrame(animate);
    return;
  }

  forceNextFrame = false;
  lastRenderMs = now;

  const delta = Math.min(clock.getDelta(), 0.12);
  const elapsed = clock.elapsedTime;

  // Jeda 4.0d + transisi fade-in 2.5d atmosfer lokasi `escape_world` (terikat detak aktif & 0 overhead saat settled)
  if (chaseSnapBefore.active && chaseSnapBefore.phase === 'escape_world') {
    escapeAtmosphere.tick(delta, {
      paused: Boolean(chaseSnapBefore.timerPaused),
    });
  }

  const voidArenaResult = renderActiveSceneOnce(delta, elapsed, { isIdle });

  // 4. Loop Tahap 3 Terisolasi — 0% dijalankan saat `chaseSnapBefore.active === false`!
  if (chaseSnapBefore.active) {
    if (voidArenaResult?.caught || voidArenaResult?.hazardTriggered) {
      handleVoidChaseFailure(voidArenaResult.hazardReason || 'caught');
    } else {
      const tickRes = voidChase.tickTimer(delta, { externallyPaused: false });
      if (tickRes.introJustEnded) {
        voidChaseScenes.triggerEyeFlare();
        voidChaseAudio.playIntroSting();
        voidChaseHud.triggerFlash('damage');
        const postIntroSnap = voidChase.getSnapshot();
        voidChaseHud.updateHud(postIntroSnap, {
          hunterDistance: voidArenaResult?.hunterDistance ?? Infinity,
        });
        syncVoidChaseAudioState(postIntroSnap, voidArenaResult?.hunterDistance ?? Infinity);
        showToast('👁️ Mata Void Hunter menyala tajam — LARI! Cari portal dimensi!', 'error');
      } else if (tickRes.expired) {
        const expiredReason =
          chaseSnapBefore.phase === 'hell'
            ? chaseSnapBefore.hellDimension === 'hell-freefall'
              ? 'freefall_lava'
              : chaseSnapBefore.hellDimension === 'hell-titan'
                ? 'titan_loom'
                : chaseSnapBefore.hellDimension === 'hell-tsunami'
                  ? 'tsunami'
                  : 'timeout'
            : 'timeout';
        handleVoidChaseFailure(expiredReason);
      } else if (now - lastVoidHudUpdateMs >= 120) {
        lastVoidHudUpdateMs = now;
        const latestSnap = voidChase.getSnapshot();
        const hunterDist = voidArenaResult?.hunterDistance ?? Infinity;
        const hellHazardIntensity = voidArenaResult?.hazardIntensity || 0;
        const hellMetaForHud =
          latestSnap.phase === 'hell'
            ? HELL_DIMENSION_META[latestSnap.hellDimension] || HELL_DIMENSION_META['hell-caldera']
            : null;
        voidChaseHud.updateHud(latestSnap, {
          hunterDistance: hunterDist,
          escapeAtmosphereMode: escapeAtmosphere.getEffectiveMode(),
          hellHazardIntensity,
          hellHazardWarningText: voidArenaResult?.hazardWarningText || '',
          hellDimShortTitle: hellMetaForHud?.shortTitle || '',
        });
        syncVoidChaseAudioState(latestSnap, hunterDist, hellHazardIntensity);
        if (!gameHudMode) {
          syncReenterGamePill(latestSnap, anomalyHunt.getSnapshot(), null);
        }
      }
    }
  }

  rafId = requestAnimationFrame(animate);
}

// Bangunkan ke 60 FPS instan pada setiap interaksi user (touch, mouse, scroll, keyboard, tombol HUD)
['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove', 'keydown', 'click'].forEach(
  (evtName) => {
    window.addEventListener(
      evtName,
      () => {
        wakeRenderer();
      },
      { passive: true, capture: true }
    );
  }
);

// Segera render 1 frame segar saat modal <dialog> apa pun ditutup
document.addEventListener(
  'close',
  () => {
    ambientAudio.setModalBlocked(isModalOpen());
    syncVoidChaseAudioState();
    syncBasementLabyrinthAudioState({ isIdle: false });
    wakeRenderer({ forceRender: true });
  },
  true
);

// Hentikan render penuh saat tab disembunyikan & lanjutkan mulus saat kembali terlihat
document.addEventListener('visibilitychange', () => {
  ambientAudio.setDocumentHidden(document.hidden);
  syncVoidChaseAudioState();
  syncBasementLabyrinthAudioState({ isIdle: document.hidden });
  if (document.hidden) {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (modalResumeTimer) {
      window.clearTimeout(modalResumeTimer);
      modalResumeTimer = 0;
    }
  } else {
    refreshAutoTimePhaseIfChanged();
    syncNorthLandmarkAndWeather();
    clock.getDelta();
    wakeRenderer({ forceRender: true });
  }
});

window.addEventListener('resize', () => {
  wakeRenderer({ forceRender: true });
});

isRenderLoopReady = true;

// Muat rumah berdasarkan ?rumah=<slug> (tanpa mewajibkan login) & sinkronkan cache perburuan
loadHouseFromUrl().finally(() => {
  ensurePublicHousesCachedOnce();
  const savedChase = voidChase.getSnapshot();
  if (savedChase.active && savedChase.isArenaPhase) {
    const arenaMap = {
      fortress: 'void-fortress',
      hell: 'void-hell',
      heaven: 'void-heaven',
    };
    const targetArena = arenaMap[savedChase.phase];
    if (targetArena) {
      setGameHudMode(true);
      enterVoidArena(targetArena);
      return;
    }
  }
  syncVoidChaseVisuals();
  if (isGameSessionActive()) {
    setGameHudMode(true);
  } else {
    syncGameHudModeUI();
  }
});

wakeRenderer({ forceRender: true });
