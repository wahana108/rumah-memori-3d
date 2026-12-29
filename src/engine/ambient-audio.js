/**
 * Mesin Audio Alam & Langkah Kaki Prosedural Hemat Baterai (Fase v1.9d).
 *
 * Prinsip Desain:
 * - 100% Web Audio API murni (0 file MP3/WAV eksternal, 0 biaya jaringan/Firestore).
 * - Default MATI (`enabled = false`) saat halaman pertama dibuka; `AudioContext` baru
 *   diinisialisasi setelah user mengklik tombol `🔊` (100% patuh kebijakan autoplay browser).
 * - Suara alam ringan event-based (timer acak lembut, node otomatis berhenti & terputus),
 *   menyesuaikan fase waktu (burung Siang/Sore, jangkrik Malam) serta terisolasi rapi
 *   pada tema khusus & interior (tidak pernah memutar suara burung di luar angkasa / bawah laut).
 * - Langkah kaki murni event-driven dari `controls.js` hanya saat berjalan di Mode Jalan.
 * - Patuh penuh Smart Eco Auto-Suspend: otomatis jeda & `AudioContext.suspend()` saat
 *   pengguna diam/idle > 6 detik, tab browser tersembunyi, atau modal/YouTube/Iframe terbuka.
 */

const AUDIO_PREF_STORAGE_KEY = 'rumah_memori_audio_pref_v1';
const DEFAULT_IDLE_TIMEOUT_MS = 6000;
const TARGET_MASTER_GAIN = 0.88;
const MIN_FOOTSTEP_INTERVAL_MS = 335;

function getAudioContextCtor() {
  return window.AudioContext || window.webkitAudioContext || null;
}

function saveAudioPreferenceLocal(enabled) {
  try {
    window.localStorage?.setItem(AUDIO_PREF_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Abaikan diam-diam bila localStorage dibatasi browser
  }
}

function createNoiseBuffer(audioCtx, durationSec, soften = 0.55) {
  const sampleRate = audioCtx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = audioCtx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * soften + white * (1 - soften);
    data[i] = last;
  }
  return buffer;
}

function resolveAmbientProfile(ctx) {
  const stage = String(ctx?.stage || 'building');
  const themeId = String(ctx?.themeId || 'standar');
  const spotId = String(ctx?.spotId || '');
  const dimensionId = String(ctx?.dimensionId || '');
  const timePhase = String(ctx?.timePhase || 'siang');
  const isIndoor = Boolean(ctx?.isIndoor);
  const isTopView = Boolean(ctx?.isTopView);

  // Mode Atas, Interior tertutup, Peta Pulau 3D, Monumen Papua, Arena Void Hunter, Dunia Kosmos NTT,
  // Dimensi Peristirahatan, & Labirin Bawah Tanah tetap bebas suara burung/jangkrik Bumi
  if (
    isTopView ||
    stage === 'interior' ||
    stage === 'island' ||
    stage === 'cosmos' ||
    stage === 'papua-monument' ||
    stage === 'rest-dimension' ||
    stage === 'basement-labyrinth' ||
    stage.startsWith('void-')
  ) {
    return 'silent';
  }

  // Panca Dimensi Elemen Pulau Maluku (v2.3): 0 kicau burung / jangkrik; hening tenang atau desau elemen halus
  if (stage === 'dimension') {
    if (dimensionId === 'maluku-air') return 'underwater';
    if (dimensionId === 'maluku-angin') return 'sky-breeze';
    return 'silent';
  }

  if (stage === 'spot') {
    if (spotId === 'spot-kapal-selam') return 'underwater';
    if (spotId === 'spot-dermaga') return 'sea-breeze';
    if (spotId === 'spot-airship') return 'sky-breeze';
    return 'silent';
  }

  if (stage === 'facility') {
    return timePhase === 'malam' ? 'night-crickets' : 'day-birds';
  }

  // Stage 'building': isolasi ketat tema khusus agar tidak janggal
  if (themeId === 'luar-angkasa' || themeId === 'gua-basement') {
    return 'silent';
  }
  if (themeId === 'bawah-air') {
    return 'underwater';
  }
  if (themeId === 'perahu-laut') {
    return 'sea-breeze';
  }
  if (themeId === 'balon-angkasa') {
    return 'sky-breeze';
  }

  // Tema daratan standar: saat masuk ke dalam rumah, redam suara alam luar
  if (isIndoor) {
    return 'silent';
  }
  return timePhase === 'malam' ? 'night-crickets' : 'day-birds';
}

export function createProceduralAudioEngine({
  idleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS,
  onStateChange = () => {},
} = {}) {
  let audioCtx = null;
  let masterGain = null;
  let footstepBuffer = null;
  let breezeBuffer = null;
  let rainBuffer = null;
  let rainSourceNode = null;
  let rainFilterNode = null;
  let rainGainNode = null;

  // Selalu mulai MATI saat halaman pertama dibuka (0 AudioContext sebelum klik user)
  let enabled = false;
  let isIdle = false;
  let isHidden = Boolean(document.hidden);
  let isModalBlocked = false;
  let isSuspended = true;
  let isWeatherRaining = false;

  let ambientTimer = 0;
  let idleTimer = 0;
  let suspendTimer = 0;
  let lastFootstepMs = 0;
  let stepToggle = 0;

  let contextState = {
    stage: 'building',
    themeId: 'standar',
    spotId: '',
    facilityId: '',
    cosmosId: '',
    timePhase: 'siang',
    isIndoor: false,
    isTopView: false,
  };

  function emitState() {
    onStateChange(getStatus());
  }

  function clearAmbientTimer() {
    if (ambientTimer) {
      window.clearTimeout(ambientTimer);
      ambientTimer = 0;
    }
  }

  function clearIdleTimer() {
    if (idleTimer) {
      window.clearTimeout(idleTimer);
      idleTimer = 0;
    }
  }

  function clearSuspendTimer() {
    if (suspendTimer) {
      window.clearTimeout(suspendTimer);
      suspendTimer = 0;
    }
  }

  function ensureAudioContext() {
    if (audioCtx) return true;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return false;

    try {
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);

      // Buffer noise ringan dibuat sekali saja (0 alokasi per-langkah / per-event)
      footstepBuffer = createNoiseBuffer(audioCtx, 0.075, 0.42);
      breezeBuffer = createNoiseBuffer(audioCtx, 1.35, 0.82);
      rainBuffer = createNoiseBuffer(audioCtx, 2.4, 0.68);
      return true;
    } catch {
      audioCtx = null;
      masterGain = null;
      return false;
    }
  }

  function isAudioRunning() {
    return Boolean(enabled && !isSuspended && audioCtx && masterGain && audioCtx.state === 'running');
  }

  /* ==========================================================================
   * Sintesis Suara Alam Event-Based Ringan (0 File Eksternal, Auto-Disconnect)
   * ========================================================================== */

  function playBirdChirp(isDusk = false) {
    if (!isAudioRunning()) return;
    const now = audioCtx.currentTime;
    const noteCount = Math.random() < 0.55 ? 2 : 3;
    const baseFreq = isDusk
      ? 1950 + Math.random() * 550
      : 2350 + Math.random() * 750;

    let offset = 0.02;
    for (let i = 0; i < noteCount; i += 1) {
      const dur = 0.085 + Math.random() * 0.05;
      const startTime = now + offset;
      const endTime = startTime + dur;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';

      const f0 = baseFreq * (1 + (Math.random() - 0.5) * 0.14);
      const fPeak = f0 * (1.16 + Math.random() * 0.16);
      const fEnd = f0 * (0.94 + Math.random() * 0.12);

      osc.frequency.setValueAtTime(f0, startTime);
      osc.frequency.exponentialRampToValueAtTime(fPeak, startTime + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(fEnd, endTime);

      const peakVol = (isDusk ? 0.024 : 0.03) + Math.random() * 0.012;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakVol, startTime + dur * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };

      osc.start(startTime);
      osc.stop(endTime + 0.015);

      offset += dur + 0.055 + Math.random() * 0.065;
    }
  }

  function playCricketChirp() {
    if (!isAudioRunning()) return;
    const now = audioCtx.currentTime;
    const pulseCount = Math.random() < 0.6 ? 3 : 4;
    const carrierFreq = 4050 + Math.random() * 380;
    const peakVol = 0.015 + Math.random() * 0.008;

    let offset = 0.02;
    for (let i = 0; i < pulseCount; i += 1) {
      const dur = 0.034;
      const startTime = now + offset;
      const endTime = startTime + dur;

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(carrierFreq, startTime);
      osc.frequency.linearRampToValueAtTime(carrierFreq * 0.985, endTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakVol, startTime + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };

      osc.start(startTime);
      osc.stop(endTime + 0.01);

      offset += 0.056;
    }
  }

  function playGentleBreeze(kind = 'sea') {
    if (!isAudioRunning() || !breezeBuffer) return;
    const now = audioCtx.currentTime;
    const dur = 1.25;

    const src = audioCtx.createBufferSource();
    src.buffer = breezeBuffer;

    const filter = audioCtx.createBiquadFilter();
    if (kind === 'sea') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320 + Math.random() * 90, now);
      filter.Q.setValueAtTime(0.7, now);
    } else {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(480 + Math.random() * 140, now);
      filter.Q.setValueAtTime(1.5, now);
    }

    const gain = audioCtx.createGain();
    const peak = kind === 'sea' ? 0.022 : 0.015;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function playSubtleBubble() {
    if (!isAudioRunning()) return;
    const now = audioCtx.currentTime;
    const dur = 0.11;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    const startFreq = 290 + Math.random() * 140;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 1.95, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.016, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  function stopWeatherRainLoop({ immediate = false } = {}) {
    if (!rainSourceNode) return;
    const src = rainSourceNode;
    const flt = rainFilterNode;
    const gn = rainGainNode;
    rainSourceNode = null;
    rainFilterNode = null;
    rainGainNode = null;

    if (audioCtx && gn && !immediate && audioCtx.state === 'running') {
      const now = audioCtx.currentTime;
      try {
        gn.gain.cancelScheduledValues(now);
        gn.gain.setValueAtTime(Math.max(0.0001, gn.gain.value), now);
        gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      } catch {
        // Abaikan bila node sedang ditutup
      }
      window.setTimeout(() => {
        try {
          src.stop();
        } catch {
          // Abaikan
        }
        src.disconnect();
        flt?.disconnect();
        gn.disconnect();
      }, 190);
      return;
    }

    try {
      src.stop();
    } catch {
      // Abaikan
    }
    src.disconnect();
    flt?.disconnect();
    gn?.disconnect();
  }

  function syncWeatherRainLoop() {
    const shouldPlayRain = Boolean(
      isWeatherRaining && isAudioRunning() && rainBuffer && !contextState.isIndoor
    );
    if (!shouldPlayRain) {
      stopWeatherRainLoop();
      return;
    }
    if (rainSourceNode) return;

    try {
      const now = audioCtx.currentTime;
      const src = audioCtx.createBufferSource();
      src.buffer = rainBuffer;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(760, now);
      filter.Q.setValueAtTime(0.55, now);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.022, now + 0.35);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(now);

      rainSourceNode = src;
      rainFilterNode = filter;
      rainGainNode = gain;
    } catch {
      stopWeatherRainLoop({ immediate: true });
    }
  }

  function scheduleNextAmbient(isImmediate = false) {
    clearAmbientTimer();
    if (!enabled || isSuspended) return;

    const profile = resolveAmbientProfile(contextState);
    if (profile === 'silent' || isWeatherRaining) return;

    let delayMs;
    if (isImmediate) {
      delayMs = 450 + Math.random() * 650;
    } else if (profile === 'day-birds') {
      delayMs = 3400 + Math.random() * 4000;
    } else if (profile === 'night-crickets') {
      delayMs = 2800 + Math.random() * 3000;
    } else if (profile === 'sea-breeze' || profile === 'sky-breeze') {
      delayMs = 6200 + Math.random() * 4400;
    } else {
      delayMs = 7400 + Math.random() * 5000;
    }

    ambientTimer = window.setTimeout(() => {
      ambientTimer = 0;
      if (!enabled || isSuspended) return;
      const activeProfile = resolveAmbientProfile(contextState);
      if (activeProfile === 'day-birds') {
        playBirdChirp(contextState.timePhase === 'sore');
      } else if (activeProfile === 'night-crickets') {
        playCricketChirp();
      } else if (activeProfile === 'sea-breeze') {
        playGentleBreeze('sea');
      } else if (activeProfile === 'sky-breeze') {
        playGentleBreeze('sky');
      } else if (activeProfile === 'underwater') {
        playSubtleBubble();
      }
      scheduleNextAmbient(false);
    }, delayMs);
  }

  /* ==========================================================================
   * Suara Langkah Kaki Prosedural Event-Driven (Hanya Mode Jalan saat Melangkah)
   * ========================================================================== */

  function playFootstep({ isIndoor = false } = {}) {
    if (!enabled || isHidden || isModalBlocked || contextState.isTopView) return;
    if (contextState.stage === 'island') return;
    if (!footstepBuffer) return;

    // Pastikan audio tetap terjaga selama langkah Tap-to-Go berlangsung (tetap auto-suspend saat diam > 6s)
    if (isIdle) {
      notifyUserActivity();
    } else if (!isSuspended) {
      armIdleTimer();
    }
    if (!isAudioRunning()) return;

    const nowMs = performance.now();
    const minGap = MIN_FOOTSTEP_INTERVAL_MS + (stepToggle ? 18 : 0);
    if (nowMs - lastFootstepMs < minGap) return;
    lastFootstepMs = nowMs;
    stepToggle = 1 - stepToggle;

    const now = audioCtx.currentTime;
    const isCosmosDeck =
      contextState.stage === 'cosmos' || contextState.themeId === 'luar-angkasa';
    const isWoodLike =
      !isCosmosDeck &&
      (isIndoor ||
        contextState.stage === 'interior' ||
        contextState.themeId === 'perahu-laut' ||
        contextState.themeId === 'balon-angkasa' ||
        contextState.spotId === 'spot-dermaga' ||
        contextState.spotId === 'spot-airship');

    const jitter = 0.96 + Math.random() * 0.08;
    const altPitch = (stepToggle ? 1.06 : 0.94) * jitter;

    // Lapisan 1: sentuhan tapak noise pendek, cukup jelas namun tetap halus & natural
    const noiseSrc = audioCtx.createBufferSource();
    noiseSrc.buffer = footstepBuffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseCutoff = isCosmosDeck ? 720 : isWoodLike ? 680 : 540;
    filter.frequency.setValueAtTime(baseCutoff * altPitch, now);
    filter.Q.setValueAtTime(isCosmosDeck ? 1.6 : isWoodLike ? 1.7 : 1.2, now);

    const noiseGain = audioCtx.createGain();
    const noisePeak = isCosmosDeck ? 0.105 : isWoodLike ? 0.115 : 0.105;
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.008);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    noiseSrc.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(masterGain);

    noiseSrc.onended = () => {
      noiseSrc.disconnect();
      filter.disconnect();
      noiseGain.disconnect();
    };
    noiseSrc.start(now);
    noiseSrc.stop(now + 0.075);

    // Lapisan 2: ketukan rendah lembut (thump natural ~45ms)
    const thumpOsc = audioCtx.createOscillator();
    const thumpGain = audioCtx.createGain();
    thumpOsc.type = 'sine';
    const startHz = isCosmosDeck ? 132 : isWoodLike ? 142 : 108;
    thumpOsc.frequency.setValueAtTime(startHz * altPitch, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(isCosmosDeck ? 52 : 48, now + 0.044);

    const thumpPeak = isCosmosDeck ? 0.082 : isWoodLike ? 0.088 : 0.082;
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(thumpPeak, now + 0.006);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(masterGain);

    thumpOsc.onended = () => {
      thumpOsc.disconnect();
      thumpGain.disconnect();
    };
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.055);
  }

  /**
   * Bunyi chime kristalin prosedural singkat saat Benda Anomali ditemukan (Fase v2.5).
   * Hanya berbunyi bila audio `🔊` sedang aktif (0 file eksternal, auto-disconnect).
   */
  function playAnomalyChime({ isFinal = false } = {}) {
    if (!enabled || isHidden) return;
    if (!audioCtx || !masterGain) return;
    if (isIdle) {
      notifyUserActivity();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const notes = isFinal
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [587.33, 880.0, 1174.66];

    notes.forEach((freq, idx) => {
      const startTime = now + idx * (isFinal ? 0.09 : 0.075);
      const dur = isFinal ? 0.42 : 0.28;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, startTime + dur);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(isFinal ? 0.085 : 0.068, startTime + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };

      osc.start(startTime);
      osc.stop(startTime + dur + 0.02);
    });
  }

  /* ==========================================================================
   * Smart Eco Auto-Suspend (Idle > 6s, Tab Hidden, Modal/YouTube/Iframe Open)
   * ========================================================================== */

  function armIdleTimer() {
    clearIdleTimer();
    if (!enabled || isHidden || isModalBlocked) return;

    idleTimer = window.setTimeout(() => {
      idleTimer = 0;
      isIdle = true;
      syncSuspensionState();
    }, idleTimeoutMs);
  }

  function syncSuspensionState({ immediateAmbient = false } = {}) {
    const shouldSuspend = !enabled || isHidden || isModalBlocked || isIdle;

    if (shouldSuspend) {
      const changed = !isSuspended;
      isSuspended = true;
      clearAmbientTimer();
      stopWeatherRainLoop();
      if (!enabled || isHidden || isModalBlocked) {
        clearIdleTimer();
      }

      if (audioCtx && masterGain && audioCtx.state === 'running') {
        clearSuspendTimer();
        const now = audioCtx.currentTime;
        try {
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
          masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        } catch {
          // Abaikan bila state gain berubah bersamaan
        }
        suspendTimer = window.setTimeout(() => {
          suspendTimer = 0;
          if (isSuspended && audioCtx && audioCtx.state === 'running') {
            audioCtx.suspend().catch(() => {});
          }
        }, 85);
      }

      if (changed) emitState();
      return;
    }

    // Bangun lembut kembali
    const wasSuspended = isSuspended;
    isSuspended = false;
    clearSuspendTimer();

    if (audioCtx && masterGain) {
      const rampUp = () => {
        if (isSuspended || !enabled || !audioCtx || !masterGain) return;
        const now = audioCtx.currentTime;
        try {
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
          masterGain.gain.linearRampToValueAtTime(TARGET_MASTER_GAIN, now + 0.18);
        } catch {
          // Abaikan
        }
        scheduleNextAmbient(immediateAmbient || wasSuspended);
        syncWeatherRainLoop();
      };

      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(rampUp).catch(() => {});
      } else {
        rampUp();
      }
    }

    armIdleTimer();
    if (wasSuspended) emitState();
  }

  function setEnabled(nextEnabled) {
    const target = Boolean(nextEnabled);
    if (target === enabled) return enabled;

    if (target) {
      if (!ensureAudioContext()) {
        enabled = false;
        emitState();
        return false;
      }
      enabled = true;
      isIdle = false;
      saveAudioPreferenceLocal(true);
      syncSuspensionState({ immediateAmbient: true });
      emitState();
      return true;
    }

    enabled = false;
    saveAudioPreferenceLocal(false);
    clearIdleTimer();
    clearAmbientTimer();
    syncSuspensionState();
    emitState();
    return false;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function notifyUserActivity() {
    if (!enabled) return;
    const wasIdle = isIdle;
    isIdle = false;
    if (wasIdle && !isHidden && !isModalBlocked) {
      syncSuspensionState({ immediateAmbient: true });
    } else if (!isHidden && !isModalBlocked) {
      armIdleTimer();
    }
  }

  function setDocumentHidden(hidden) {
    const nextHidden = Boolean(hidden);
    if (nextHidden === isHidden) return;
    isHidden = nextHidden;
    if (!isHidden && enabled) {
      isIdle = false;
    }
    syncSuspensionState();
  }

  function setModalBlocked(blocked) {
    const nextBlocked = Boolean(blocked);
    if (nextBlocked === isModalBlocked) return;
    isModalBlocked = nextBlocked;
    if (!isModalBlocked && enabled) {
      isIdle = false;
    }
    syncSuspensionState();
  }

  function setContext(partial = {}) {
    const prevProfile = resolveAmbientProfile(contextState);
    const prevPhase = contextState.timePhase;
    contextState = {
      ...contextState,
      ...partial,
    };
    const nextProfile = resolveAmbientProfile(contextState);

    if (enabled && !isSuspended && (nextProfile !== prevProfile || contextState.timePhase !== prevPhase)) {
      if (nextProfile === 'silent' || isWeatherRaining) {
        clearAmbientTimer();
      } else {
        scheduleNextAmbient(true);
      }
    }
    syncWeatherRainLoop();
  }

  function setWeatherRainActive(raining) {
    const nextRaining = Boolean(raining);
    if (nextRaining === isWeatherRaining) return;
    isWeatherRaining = nextRaining;
    if (isWeatherRaining) {
      clearAmbientTimer();
    } else if (enabled && !isSuspended) {
      scheduleNextAmbient(true);
    }
    syncWeatherRainLoop();
  }

  function getStatus() {
    return {
      enabled,
      suspended: isSuspended,
      idle: isIdle,
      hidden: isHidden,
      modalBlocked: isModalBlocked,
      profile: resolveAmbientProfile(contextState),
      supported: Boolean(getAudioContextCtor()),
    };
  }

  function dispose() {
    enabled = false;
    isWeatherRaining = false;
    clearAmbientTimer();
    clearIdleTimer();
    clearSuspendTimer();
    stopWeatherRainLoop({ immediate: true });
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      masterGain = null;
    }
  }

  /**
   * Efek suara semburan pembakar balon udara prosedural singkat (Web Audio API murni,
   * 0 aset eksternal, hanya bunyi saat audio aktif & tidak suspended — Fase v2.9.7).
   */
  function playBalloonBurnerWhoosh(isFullBoost = false) {
    if (!isAudioRunning() || !breezeBuffer) return;

    const now = audioCtx.currentTime;
    const duration = isFullBoost ? 0.92 : 0.56;
    const peakGain = isFullBoost ? 0.16 : 0.095;

    try {
      const noiseSrc = audioCtx.createBufferSource();
      noiseSrc.buffer = breezeBuffer;
      noiseSrc.loop = false;

      const bandFilter = audioCtx.createBiquadFilter();
      bandFilter.type = 'bandpass';
      bandFilter.frequency.setValueAtTime(isFullBoost ? 290 : 210, now);
      bandFilter.frequency.exponentialRampToValueAtTime(isFullBoost ? 640 : 420, now + duration * 0.35);
      bandFilter.frequency.exponentialRampToValueAtTime(180, now + duration);
      bandFilter.Q.setValueAtTime(1.15, now);

      const whooshGain = audioCtx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, now);
      whooshGain.gain.linearRampToValueAtTime(peakGain, now + 0.08);
      whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noiseSrc.connect(bandFilter);
      bandFilter.connect(whooshGain);
      whooshGain.connect(masterGain);

      // Sub-desis rendah propana singkat
      const rumbleOsc = audioCtx.createOscillator();
      rumbleOsc.type = 'triangle';
      rumbleOsc.frequency.setValueAtTime(isFullBoost ? 86 : 64, now);
      rumbleOsc.frequency.exponentialRampToValueAtTime(48, now + duration);

      const rumbleGain = audioCtx.createGain();
      rumbleGain.gain.setValueAtTime(0.0001, now);
      rumbleGain.gain.linearRampToValueAtTime(isFullBoost ? 0.055 : 0.032, now + 0.07);
      rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      rumbleOsc.connect(rumbleGain);
      rumbleGain.connect(masterGain);

      noiseSrc.onended = () => {
        try {
          noiseSrc.disconnect();
          bandFilter.disconnect();
          whooshGain.disconnect();
        } catch {
          // Abaikan
        }
      };
      rumbleOsc.onended = () => {
        try {
          rumbleOsc.disconnect();
          rumbleGain.disconnect();
        } catch {
          // Abaikan
        }
      };

      noiseSrc.start(now);
      noiseSrc.stop(now + duration + 0.03);
      rumbleOsc.start(now);
      rumbleOsc.stop(now + duration + 0.03);
    } catch {
      // Abaikan diam-diam bila AudioContext sedang transisi
    }
  }

  return {
    toggle,
    setEnabled,
    isEnabled: () => enabled,
    getStatus,
    setContext,
    setWeatherRainActive,
    playFootstep,
    playAnomalyChime,
    playBalloonBurnerWhoosh,
    notifyUserActivity,
    setDocumentHidden,
    setModalBlocked,
    dispose,
  };
}
