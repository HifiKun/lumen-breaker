// All sound is synthesized with WebAudio oscillators — no audio files,
// so the game loads nothing over the network. Every effect is one short
// function; the music is a quiet two-bar bass + sparkle loop that duckes
// under the action. Audio starts only after the first user gesture.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.12;
    this.musicGain.connect(this.master);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // One oscillator blip: frequency slides from `from` to `to` over `dur`.
  blip({ from = 440, to = null, dur = 0.08, type = 'square', vol = 0.25, when = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  paddle() { this.blip({ from: 220, to: 330, dur: 0.06, type: 'triangle', vol: 0.3 }); }

  wall() { this.blip({ from: 180, to: 140, dur: 0.05, type: 'triangle', vol: 0.15 }); }

  // Brick pitch climbs with the combo so a hot streak sounds hot.
  brick(combo = 1) {
    const base = 420 + Math.min(combo, 8) * 45;
    this.blip({ from: base, to: base * 1.6, dur: 0.07, type: 'square', vol: 0.22 });
  }

  coreBreak() {
    this.blip({ from: 160, to: 40, dur: 0.35, type: 'sawtooth', vol: 0.3 });
    this.blip({ from: 880, to: 1760, dur: 0.18, type: 'sine', vol: 0.2, when: 0.02 });
  }

  powerup() {
    [523, 659, 784, 1047].forEach((f, i) =>
      this.blip({ from: f, dur: 0.09, type: 'sine', vol: 0.22, when: i * 0.05 }));
  }

  laser() { this.blip({ from: 1400, to: 220, dur: 0.12, type: 'sawtooth', vol: 0.18 }); }

  loseLife() {
    [392, 311, 233].forEach((f, i) =>
      this.blip({ from: f, dur: 0.16, type: 'triangle', vol: 0.28, when: i * 0.11 }));
  }

  waveClear() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      this.blip({ from: f, dur: 0.14, type: 'triangle', vol: 0.25, when: i * 0.07 }));
  }

  gameOver() {
    [440, 415, 392, 370, 349].forEach((f, i) =>
      this.blip({ from: f, dur: 0.22, type: 'triangle', vol: 0.25, when: i * 0.14 }));
  }

  launch() { this.blip({ from: 300, to: 620, dur: 0.1, type: 'sine', vol: 0.25 }); }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // Two-bar loop: a low bass walk with a sparkle on top. 8th notes at 132 bpm.
    const bass = [110, 0, 110, 0, 130.8, 0, 98, 0, 110, 0, 110, 0, 146.8, 0, 164.8, 0];
    const sparkle = [880, 0, 0, 1108, 0, 0, 1318, 0, 880, 0, 0, 988, 0, 1318, 0, 0];
    const stepMs = (60 / 132 / 2) * 1000;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const i = this.musicStep % 16;
      const b = bass[i];
      if (b) this.musicNote(b, 'triangle', 0.5, stepMs / 1000 * 0.9);
      const s = sparkle[i];
      if (s) this.musicNote(s, 'sine', 0.12, stepMs / 1000 * 0.5);
      this.musicStep++;
    }, stepMs);
  }

  musicNote(freq, type, vol, dur) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
