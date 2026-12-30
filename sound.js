// Lightweight Web Audio placeholder sound effects
const SoundFX = {
  ctx: null,
  ensureCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  },
  playTone(freq = 440, duration = 0.08, type = "square") {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors when autoplay is locked
    }
  },
  deploy() {
    this.playTone(520, 0.09, "triangle");
  },
  upgrade() {
    this.playTone(740, 0.14, "sine");
  },
  error() {
    this.playTone(180, 0.12, "sawtooth");
  }
};
