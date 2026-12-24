/**
 * ELYSIUM — Lightweight Zero-Asset Web Audio Engine
 * Provides subtle celestial chimes, UI ticks, sword swoosh, jump lift & soft ambient drone.
 * Respects browser autoplay unlock rules and Pause Menu audio settings.
 */
export function createAudio(initialSettings = {}) {
  let ctx = null;
  let masterGain = null;
  let ambientOsc = null;
  let ambientGain = null;

  let masterVolume = typeof initialSettings.masterVolume === 'number' ? initialSettings.masterVolume : 0.7;
  let sfxEnabled = initialSettings.sfxEnabled !== false;
  let musicEnabled = initialSettings.musicEnabled !== false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = masterVolume;
      masterGain.connect(ctx.destination);
      startAmbient();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function startAmbient() {
    if (!ctx || ambientOsc) return;
    try {
      ambientOsc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      ambientGain = ctx.createGain();

      ambientOsc.type = 'sine';
      ambientOsc.frequency.value = 196.0; // soft G3 celestial pad
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 1.6;
      lfo.connect(lfoGain);
      lfoGain.connect(ambientOsc.frequency);

      ambientGain.gain.value = musicEnabled ? 0.025 : 0;
      ambientOsc.connect(ambientGain);
      ambientGain.connect(masterGain);

      ambientOsc.start();
      lfo.start();
    } catch {}
  }

  function syncSettings(s) {
    if (typeof s.masterVolume === 'number') masterVolume = Math.max(0, Math.min(1, s.masterVolume));
    if (typeof s.sfxEnabled === 'boolean') sfxEnabled = s.sfxEnabled;
    if (typeof s.musicEnabled === 'boolean') musicEnabled = s.musicEnabled;
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(masterVolume, ctx.currentTime, 0.04);
    if (ambientGain && ctx) ambientGain.gain.setTargetAtTime(musicEnabled ? 0.025 : 0, ctx.currentTime, 0.08);
  }

  function tone(freq, dur = 0.16, type = 'triangle', vol = 0.12, slideTo = null) {
    if (!sfxEnabled) return;
    const c = ensureContext();
    if (!c || !masterGain) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  let voiceAudio = null;
  function stopVoice() {
    if (voiceAudio) {
      try { voiceAudio.pause(); voiceAudio.currentTime = 0; } catch {}
      voiceAudio = null;
    }
  }

  function playVoiceClip(url, onEnd) {
    stopVoice();
    if (!url) { onEnd?.(); return null; }
    try {
      const a = new Audio(url);
      a.volume = Math.max(0, Math.min(1, masterVolume * 0.95));
      a.onended = () => { if (voiceAudio === a) voiceAudio = null; onEnd?.(); };
      a.onerror = () => { if (voiceAudio === a) voiceAudio = null; onEnd?.(); };
      voiceAudio = a;
      const p = a.play();
      if (p && p.catch) p.catch(() => { /* autoplay blocked */ });
      return a;
    } catch {
      onEnd?.();
      return null;
    }
  }

  function playIllusionShatter() {
    if (!sfxEnabled) return;
    const c = ensureContext();
    if (!c || !masterGain) return;
    const t = c.currentTime;
    // Layered glass crack noise burst (real shattering illusion!)
    try {
      const len = Math.floor(c.sampleRate * 0.95);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 1.9);
        const crackle = i % 620 < 40 ? 1.8 : 0.7;
        data[i] = (Math.random() * 2 - 1) * env * crackle * 0.35;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1600, t);
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.45, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      src.connect(hp); hp.connect(ng); ng.connect(masterGain);
      src.start(t);
    } catch {}
    // Crystalline shard pings cascading down
    [2640, 2110, 1780, 1420, 1180, 880].forEach((f, idx) => {
      setTimeout(() => tone(f, 0.32, 'triangle', 0.085, f * 0.86), idx * 48);
    });
    // Sub-bass sky-tear boom
    tone(110, 1.15, 'sawtooth', 0.16, 36);
    setTimeout(() => tone(78, 1.25, 'sine', 0.18, 28), 90);
  }

  return {
    unlock: () => ensureContext(),
    syncSettings,
    playVoiceClip,
    stopVoice,
    playIllusionShatter,
    playTap: () => tone(520, 0.07, 'sine', 0.06, 620),
    playJump: () => tone(210, 0.19, 'sine', 0.09, 440),
    playAttack: () => tone(420, 0.14, 'sawtooth', 0.055, 130),
    playTalk: () => {
      tone(587.3, 0.12, 'triangle', 0.08, 659.2);
      setTimeout(() => tone(880, 0.18, 'sine', 0.07), 75);
    },
    playPickup: () => {
      tone(659.2, 0.14, 'sine', 0.09);
      setTimeout(() => tone(880, 0.16, 'sine', 0.09), 70);
      setTimeout(() => tone(1174.6, 0.24, 'triangle', 0.08), 140);
    },
    playHit: () => tone(190, 0.09, 'square', 0.06, 95),
    playHurt: () => tone(140, 0.18, 'sawtooth', 0.08, 72),
    playSkill: () => {
      tone(523.2, 0.14, 'triangle', 0.09, 784);
      setTimeout(() => tone(1046.5, 0.26, 'sine', 0.08, 523), 70);
    },
    playPortal: () => {
      tone(330, 0.22, 'sine', 0.08, 660);
      setTimeout(() => tone(660, 0.28, 'triangle', 0.07, 990), 100);
    },
    playLevelUp: () => {
      [523.2, 659.2, 784, 1046.5].forEach((f, idx) => {
        setTimeout(() => tone(f, 0.22, 'triangle', 0.09), idx * 90);
      });
    },
    playFall: () => {
      tone(165, 0.55, 'sawtooth', 0.11, 55);
      setTimeout(() => tone(123, 0.7, 'sawtooth', 0.09, 44), 160);
    },
    playCrystal: () => {
      [587.3, 880, 1174.6, 1568].forEach((f, idx) => {
        setTimeout(() => tone(f, 0.28, 'sine', 0.09), idx * 80);
      });
    },
    playVictory: () => {
      [523.2, 659.2, 784, 1046.5, 1318.5, 1568].forEach((f, idx) => {
        setTimeout(() => tone(f, 0.42, 'triangle', 0.1), idx * 110);
      });
    },
    setAmbientTone: (hz = 196.0) => {
      if (ambientOsc && ctx) {
        ambientOsc.frequency.setTargetAtTime(hz, ctx.currentTime, 0.4);
      }
    }
  };
}
