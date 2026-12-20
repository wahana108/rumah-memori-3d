/**
 * Mesin Audio Ketegangan & Suasana Prosedural Tahap 3 (Fase v2.6 — `src/game/`).
 *
 * Prinsip Desain:
 * - 100% Web Audio API murni (0 file MP3/WAV eksternal, 0 biaya jaringan/DB).
 * - Hanya berbunyi bila audio platform (`🔊`) aktif DAN Tahap 3 aktif; saat Tahap 3
 *   tidak aktif, 0% timer, 0% oscillator, dan 0% beban CPU dijalankan.
 * - Mode Benteng / Neraka / Escape World:
 *   - Detak jantung rendah (*lub-dub*) yang temponya makin cepat saat *timer* menipis
 *     atau sosok Void Hunter mendekat.
 *   - Dengung ruang rendah samar khusus di Benteng & Neraka.
 * - Mode Dimensi Surga (`heaven`):
 *   - TANPA detak jantung; diganti lonceng harmonik & pad putih yang tenang.
 * - Efek singkat prosedural: portal berpindah, Suaka Yantra ditemukan, kehilangan nyawa,
 *   Game Over, dan fanfare kemenangan resmi.
 * - Pembersihan total (`stopAll()`) saat keluar/menyerah/menang/Game Over agar 0% audio bocor.
 */

function getAudioContextCtor() {
  return window.AudioContext || window.webkitAudioContext || null;
}

export function createVoidChaseAudioEngine() {
  let audioCtx = null;
  let masterGain = null;

  // Drone ruang rendah khusus Benteng / Neraka
  let droneOsc = null;
  let droneGain = null;
  let droneFilter = null;

  let isPlatformAudioEnabled = false;
  let isChaseActive = false;
  let isBlocked = false; // tab hidden / modal open / idle
  let isIntroHold = false; // 3.5 detik fase intimidasi pembuka (dengung rendah tanpa detak jantung cepat)
  let currentPhase = 'idle'; // 'idle' | 'fortress' | 'hell' | 'heaven' | 'escape_world'
  let urgencyLevel = 0; // 0.0 .. 1.0 (dari rasio timer + kedekatan Void Hunter)

  let pulseTimer = 0;

  function ensureContext() {
    if (audioCtx) return true;
    const Ctor = getAudioContextCtor();
    if (!Ctor) return false;
    try {
      audioCtx = new Ctor();
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
      masterGain.connect(audioCtx.destination);
      return true;
    } catch {
      audioCtx = null;
      masterGain = null;
      return false;
    }
  }

  function clearPulseTimer() {
    if (pulseTimer) {
      window.clearTimeout(pulseTimer);
      pulseTimer = 0;
    }
  }

  function stopDrone() {
    if (!droneOsc) return;
    try {
      if (droneGain && audioCtx) {
        const now = audioCtx.currentTime;
        droneGain.gain.cancelScheduledValues(now);
        droneGain.gain.setValueAtTime(Math.max(0.0001, droneGain.gain.value), now);
        droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      }
      droneOsc.stop(audioCtx ? audioCtx.currentTime + 0.09 : 0);
    } catch {
      // Abaikan
    }
    const oldOsc = droneOsc;
    const oldGain = droneGain;
    const oldFilter = droneFilter;
    droneOsc = null;
    droneGain = null;
    droneFilter = null;
    window.setTimeout(() => {
      try {
        oldOsc?.disconnect();
        oldFilter?.disconnect();
        oldGain?.disconnect();
      } catch {
        // Abaikan
      }
    }, 120);
  }

  function startOrUpdateDrone() {
    const wantsDrone =
      isPlatformAudioEnabled &&
      isChaseActive &&
      !isBlocked &&
      (currentPhase === 'fortress' || currentPhase === 'hell');

    if (!wantsDrone) {
      stopDrone();
      return;
    }

    if (!ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const targetHz = currentPhase === 'hell' ? 58 : 48;
    const targetGain = 0.036 + urgencyLevel * 0.022;

    if (!droneOsc) {
      const now = audioCtx.currentTime;
      droneOsc = audioCtx.createOscillator();
      droneOsc.type = 'sawtooth';
      droneOsc.frequency.setValueAtTime(targetHz, now);

      droneFilter = audioCtx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(currentPhase === 'hell' ? 145 : 115, now);
      droneFilter.Q.setValueAtTime(1.4, now);

      droneGain = audioCtx.createGain();
      droneGain.gain.setValueAtTime(0.0001, now);
      droneGain.gain.linearRampToValueAtTime(targetGain, now + 0.35);

      droneOsc.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);
      droneOsc.start(now);
    } else if (droneGain && droneFilter) {
      const now = audioCtx.currentTime;
      droneOsc.frequency.setTargetAtTime(targetHz, now, 0.25);
      droneGain.gain.setTargetAtTime(targetGain, now, 0.25);
    }
  }

  function canEmitSound() {
    if (!isPlatformAudioEnabled || isBlocked) return false;
    if (!ensureContext() || !audioCtx || !masterGain) return false;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx.state === 'running';
  }

  /**
   * Detak jantung rendah (*lub-dub*) prosedural.
   */
  function playHeartbeatOnce() {
    if (!canEmitSound()) return;
    const now = audioCtx.currentTime;
    const vol = 0.11 + urgencyLevel * 0.14;

    const triggerBeat = (offset, startHz, endHz, gainPeak) => {
      const t0 = now + offset;
      const dur = 0.14;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startHz, t0);
      osc.frequency.exponentialRampToValueAtTime(endHz, t0 + dur);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    // Lub
    triggerBeat(0.0, 72 + urgencyLevel * 14, 38, vol);
    // Dub
    const dubGap = Math.max(0.14, 0.22 - urgencyLevel * 0.07);
    triggerBeat(dubGap, 58 + urgencyLevel * 10, 32, vol * 0.78);
  }

  /**
   * Lonceng harmonik putih yang tenang khusus Dimensi Surga (0 detak jantung).
   */
  function playHeavenHarmonicBell() {
    if (!canEmitSound()) return;
    const now = audioCtx.currentTime;
    const chordPool = [
      [523.25, 659.25, 783.99],
      [587.33, 880.0, 1046.5],
      [659.25, 783.99, 1174.66],
    ];
    const chord = chordPool[Math.floor(Math.random() * chordPool.length)];
    chord.forEach((freq, idx) => {
      const t0 = now + idx * 0.16;
      const dur = 1.35;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.032, t0 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    });
  }

  function scheduleNextPulse() {
    clearPulseTimer();
    if (!isPlatformAudioEnabled || !isChaseActive || isBlocked) return;

    if (currentPhase === 'heaven') {
      pulseTimer = window.setTimeout(() => {
        pulseTimer = 0;
        if (!isPlatformAudioEnabled || !isChaseActive || isBlocked || currentPhase !== 'heaven') {
          return;
        }
        playHeavenHarmonicBell();
        scheduleNextPulse();
      }, 2800 + Math.random() * 1400);
      return;
    }

    if (
      currentPhase === 'fortress' ||
      currentPhase === 'hell' ||
      currentPhase === 'escape_world'
    ) {
      // Saat 3.5 detik intimidasi pembuka, tahan detak jantung cepat (hanya dengung ruang rendah yang menyala)
      if (isIntroHold) return;
      // BPM meningkat dari ~64 BPM (930ms) menjadi ~152 BPM (395ms) mengikuti urgensi
      const intervalMs = Math.round(930 - urgencyLevel * 535);
      pulseTimer = window.setTimeout(() => {
        pulseTimer = 0;
        if (!isPlatformAudioEnabled || !isChaseActive || isBlocked) return;
        if (currentPhase === 'heaven') {
          scheduleNextPulse();
          return;
        }
        playHeartbeatOnce();
        scheduleNextPulse();
      }, Math.max(360, intervalMs));
    }
  }

  function syncLoopState({ immediateHeavenChime = false } = {}) {
    if (!isPlatformAudioEnabled || !isChaseActive || isBlocked) {
      clearPulseTimer();
      stopDrone();
      return;
    }

    startOrUpdateDrone();
    if (immediateHeavenChime && currentPhase === 'heaven') {
      playHeavenHarmonicBell();
    }
    if (!pulseTimer) {
      scheduleNextPulse();
    }
  }

  /**
   * Memperbarui state audio Tahap 3 secara real-time tanpa memicu alokasi berlebih.
   */
  function updateState({
    platformAudioEnabled,
    chaseActive,
    phase,
    blocked,
    introHold,
    urgency,
  } = {}) {
    const prevPhase = currentPhase;
    const prevIntro = isIntroHold;
    const prevRunning = isPlatformAudioEnabled && isChaseActive && !isBlocked;

    if (typeof platformAudioEnabled === 'boolean') {
      isPlatformAudioEnabled = platformAudioEnabled;
    }
    if (typeof chaseActive === 'boolean') {
      isChaseActive = chaseActive;
    }
    if (typeof phase === 'string') {
      currentPhase = phase;
    }
    if (typeof blocked === 'boolean') {
      isBlocked = blocked;
    }
    if (typeof introHold === 'boolean') {
      isIntroHold = introHold;
    }
    if (typeof urgency === 'number' && Number.isFinite(urgency)) {
      urgencyLevel = Math.max(0, Math.min(1, urgency));
    }

    const nextRunning = isPlatformAudioEnabled && isChaseActive && !isBlocked;
    if (!nextRunning) {
      clearPulseTimer();
      stopDrone();
      return;
    }

    if (prevPhase !== currentPhase || prevIntro !== isIntroHold) {
      clearPulseTimer();
      startOrUpdateDrone();
      syncLoopState({ immediateHeavenChime: currentPhase === 'heaven' });
      return;
    }

    if (!prevRunning) {
      syncLoopState({ immediateHeavenChime: currentPhase === 'heaven' });
    } else if (droneOsc) {
      startOrUpdateDrone();
    }
  }

  /* =========================================================================
   * Efek Suara Singkat (SFX Prosedural One-Shot)
   * ========================================================================= */

  function playPortalShift({ toHeaven = false } = {}) {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = toHeaven ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(toHeaven ? 360 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(toHeaven ? 920 : 540, now + 0.24);
    osc.frequency.exponentialRampToValueAtTime(toHeaven ? 740 : 120, now + 0.44);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.47);
  }

  function playYantraSafe() {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t0 = now + idx * 0.075;
      const dur = 0.36;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  function playLifeLost() {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    [196, 146.8, 98].forEach((freq, idx) => {
      const t0 = now + idx * 0.11;
      const dur = 0.3;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t0);

      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t0 + dur);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  function playVictoryFanfare() {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.085;
      const dur = idx === notes.length - 1 ? 0.72 : 0.34;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx >= 4 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    });
  }

  function playIntroSting() {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.55);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.6);
  }

  function playSigilBoost() {
    if (!isPlatformAudioEnabled || !ensureContext() || !audioCtx || !masterGain) return;
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    if (audioCtx.state !== 'running') return;

    const now = audioCtx.currentTime;
    [440, 659.25, 880].forEach((freq, idx) => {
      const t0 = now + idx * 0.055;
      const dur = 0.24;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.08, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  function stopAll() {
    isChaseActive = false;
    isIntroHold = false;
    currentPhase = 'idle';
    urgencyLevel = 0;
    clearPulseTimer();
    stopDrone();
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
  }

  function dispose() {
    stopAll();
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      masterGain = null;
    }
  }

  return {
    updateState,
    playIntroSting,
    playSigilBoost,
    playPortalShift,
    playYantraSafe,
    playLifeLost,
    playVictoryFanfare,
    stopAll,
    dispose,
  };
}
