// Lumen Harvest — every sound is synthesized live with WebAudio oscillators
// and a generated noise buffer. No audio files, no network, nothing to load.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.noiseBuffer = null;
  }

  /** Must be called from a user gesture at least once; browsers block audio before that. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    const length = this.ctx.sampleRate;
    this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, duration, type, volume, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, volume, filterFreq) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  shoot() { this.tone(720, 0.09, 'square', 0.10, 240); }
  enemyShoot() { this.tone(300, 0.14, 'sawtooth', 0.07, 140); }

  explode() {
    this.noise(0.35, 0.28, 900);
    this.tone(160, 0.3, 'sine', 0.25, 40);
  }

  pickup(chain) {
    // The pickup note climbs with the chain, so a hot streak sounds hot.
    const step = Math.min(chain, 16);
    const base = 520 * Math.pow(2, step / 12);
    this.tone(base, 0.12, 'sine', 0.16);
    this.tone(base * 1.5, 0.16, 'sine', 0.10);
  }

  nearMiss() { this.tone(1180, 0.08, 'triangle', 0.12, 1560); }

  playerHit() {
    this.noise(0.4, 0.3, 700);
    this.tone(220, 0.4, 'sawtooth', 0.2, 55);
  }

  powerup() {
    this.tone(440, 0.1, 'triangle', 0.16);
    this.tone(660, 0.1, 'triangle', 0.16);
    this.tone(880, 0.18, 'triangle', 0.16);
  }

  waveStart() {
    this.tone(392, 0.12, 'square', 0.12);
    this.tone(523, 0.12, 'square', 0.12);
    this.tone(659, 0.22, 'square', 0.14);
  }

  waveClear() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.18, 'triangle', 0.14), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'sawtooth', 0.14), i * 180);
    });
  }

  /** A quiet bass pulse loop; stepped from a timer, not from the game loop. */
  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    const bass = [55, 0, 55, 65.41, 55, 0, 49, 58.27];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const note = bass[this.musicStep % bass.length];
      this.musicStep++;
      if (note > 0) this.tone(note, 0.22, 'triangle', 0.10);
      if (this.musicStep % 8 === 4) this.tone(880, 0.1, 'sine', 0.03);
    }, 150);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
