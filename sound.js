// sound.js — Procedural Web Audio API SFX with Volume Control + Music/Vibration Placeholders
const Sound = (() => {
  let ctx = null;
  let muted = false;
  let sfxVolume = 0.85;
  let musicVolume = 0.5;
  let vibrationEnabled = true;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function effGain(g) {
    if (muted || sfxVolume <= 0) return 0;
    return g * sfxVolume;
  }

  function noiseBurst(dur, freq, q, gainVal) {
    const gv = effGain(gainVal);
    if (gv <= 0) return;
    const c = ensure(); if (!c) return;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = freq;
    filt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gv, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filt); filt.connect(g); g.connect(c.destination);
    src.start();
  }

  function tone(freq, endFreq, dur, type, gainVal) {
    const gv = effGain(gainVal || 0.08);
    if (gv <= 0) return;
    const c = ensure(); if (!c) return;
    const osc = c.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gv, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g); g.connect(c.destination);
    osc.start(); osc.stop(c.currentTime + dur);
  }

  return {
    isMuted: () => muted,
    toggleMute() { muted = !muted; return muted; },
    setSfxVolume(v) { sfxVolume = Math.max(0, Math.min(1, v)); },
    getSfxVolume: () => sfxVolume,
    setMusicVolume(v) { musicVolume = Math.max(0, Math.min(1, v)); },
    getMusicVolume: () => musicVolume,
    setVibration(v) { vibrationEnabled = !!v; },
    getVibration: () => vibrationEnabled,
    click() { tone(520, 320, 0.05, 'triangle', 0.05); },
    deploy() { tone(180, 290, 0.12, 'sawtooth', 0.07); },
    shot(weaponType) {
      if (muted || sfxVolume <= 0) return;
      if (weaponType === 'Sniper Rifle' || weaponType === 'DMR') {
        noiseBurst(0.14, 1800, 1.2, 0.12);
        tone(320, 70, 0.16, 'sawtooth', 0.08);
      } else if (weaponType === 'Shotgun') {
        noiseBurst(0.18, 900, 0.8, 0.14);
        tone(140, 45, 0.18, 'square', 0.07);
      } else if (weaponType === 'Explosive' || weaponType === 'Cannon' || weaponType === 'Bomb') {
        noiseBurst(0.32, 300, 0.6, 0.18);
        tone(110, 32, 0.32, 'sawtooth', 0.12);
      } else if (weaponType === 'Machine Gun' || weaponType === 'LMG') {
        noiseBurst(0.05, 1400, 1.5, 0.07);
      } else {
        noiseBurst(0.06, 2000, 1.5, 0.06);
      }
    },
    tear() {
      noiseBurst(0.28, 2800, 0.7, 0.16);
      tone(220, 620, 0.22, 'triangle', 0.06);
    },
    flip(rarity) {
      if (rarity === 'legendary') { tone(523, 1046, 0.3, 'triangle', 0.1); tone(659, 1318, 0.35, 'sine', 0.08); }
      else if (rarity === 'epic') { tone(440, 880, 0.22, 'triangle', 0.08); }
      else if (rarity === 'rare') { tone(392, 587, 0.15, 'triangle', 0.06); }
      else { tone(330, 440, 0.1, 'sine', 0.05); }
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 'triangle', 0.09), i * 110));
    },
    defeat() {
      [330, 294, 247, 196].forEach((f, i) => setTimeout(() => tone(f, f * 0.9, 0.26, 'sawtooth', 0.07), i * 130));
    }
  };
})();
