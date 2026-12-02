// Tiny WebAudio synth: every sound is generated, no audio files. All calls are
// guarded so a missing AudioContext (headless, muted tab) never breaks the game.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.rainGain = null;
    this.muted = false;
  }
  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch { return false; }
    return true;
  }
  resume() { if (this.ensure() && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  tone(freq, dur, type = 'sine', vol = 0.2, when = 0, slideTo = 0) {
    if (!this.ensure() || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch { /* sound is decoration, never fatal */ }
  }
  noise(dur, vol = 0.15, freq = 1200, when = 0) {
    if (!this.ensure() || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = freq;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch { /* ignore */ }
  }
  plant() { this.tone(420, 0.12, 'triangle', 0.18); this.tone(640, 0.14, 'triangle', 0.12, 0.06); }
  water() { this.noise(0.5, 0.16, 900); this.tone(300, 0.3, 'sine', 0.08, 0, 180); }
  harvest() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.18, i * 0.07)); }
  coin() { this.tone(988, 0.1, 'square', 0.1); this.tone(1319, 0.22, 'square', 0.1, 0.08); }
  error() { this.tone(160, 0.15, 'sawtooth', 0.1, 0, 110); }
  quest() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.16, i * 0.09)); }
  dayJingle() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.14, i * 0.11)); }
  click() { this.tone(700, 0.05, 'square', 0.07); }
  // Looping rain bed: start/stop with the weather. Built once, gain-driven.
  setRain(on) {
    if (!this.ensure()) return;
    try {
      if (on && !this.rainGain) {
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buf; src.loop = true;
        const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
        this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = this.muted ? 0 : 0.05;
        src.connect(f); f.connect(this.rainGain); this.rainGain.connect(this.master);
        src.start();
        this._rainSrc = src;
      } else if (!on && this.rainGain) {
        this.rainGain.gain.value = 0;
        try { this._rainSrc.stop(); } catch { /* already stopped */ }
        this.rainGain = null; this._rainSrc = null;
      }
    } catch { /* ignore */ }
  }
}
