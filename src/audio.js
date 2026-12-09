/**
 * Web Audio API synthesizer for GRANARY ANEMOMETER:
 * Separate Music/Ambience and SFX buses, menu music, industrial ambience,
 * footsteps, rotor clicks, calibration feedback, hazard warnings, and fanfare.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;

    this.muted = false;
    this.musicVolume = 0.55;
    this.sfxVolume = 0.75;

    this.musicMode = "none"; // "none" | "menu" | "game"
    this.musicTimer = null;
    this.stepIndex = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._applyVolumes();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.03);
  }

  setMuted(muted) {
    this.muted = muted;
    this._applyVolumes();
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this._applyVolumes();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this._applyVolumes();
  }

  startMusic(mode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (mode === "none") return;

    this.stepIndex = 0;
    const intervalMs = mode === "menu" ? 420 : 520;
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.muted || this.musicVolume <= 0.01) {
        return;
      }
      if (this.musicMode === "menu") {
        // Warm pastoral-industrial arpeggio
        const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
        const freq = notes[this.stepIndex % notes.length];
        this._playBusTone(this.musicGain, {
          freq,
          duration: 0.36,
          type: "sine",
          gain: 0.09,
        });
      } else if (this.musicMode === "game") {
        // Subtle industrial-farm pulse & wind drone
        const bass = [130.81, 130.81, 146.83, 164.81][Math.floor(this.stepIndex / 4) % 4];
        if (this.stepIndex % 2 === 0) {
          this._playBusTone(this.musicGain, {
            freq: bass,
            duration: 0.44,
            type: "triangle",
            gain: 0.06,
          });
        } else {
          this._playBusTone(this.musicGain, {
            freq: bass * 2,
            duration: 0.2,
            type: "sine",
            gain: 0.035,
          });
        }
      }
      this.stepIndex++;
    }, intervalMs);
  }

  _playBusTone(bus, { freq = 440, endFreq = null, duration = 0.12, type = "triangle", gain = 0.12 }) {
    if (!this.ctx || !bus || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(bus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTone(opts) {
    this._playBusTone(this.sfxGain, opts);
  }

  footstep() {
    this.playTone({ freq: 115, endFreq: 70, duration: 0.045, type: "triangle", gain: 0.05 });
  }

  jump() {
    this.playTone({ freq: 240, endFreq: 520, duration: 0.14, type: "triangle", gain: 0.12 });
  }

  land() {
    this.playTone({ freq: 135, endFreq: 64, duration: 0.08, type: "sine", gain: 0.1 });
  }

  rotorTurn() {
    this.playTone({ freq: 380, endFreq: 460, duration: 0.06, type: "square", gain: 0.07 });
  }

  calibrate() {
    this.playTone({ freq: 523.25, endFreq: 659.25, duration: 0.11, type: "triangle", gain: 0.14 });
    setTimeout(() => {
      this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.18, type: "sine", gain: 0.14 });
    }, 75);
  }

  calibrateMiss() {
    this.playTone({ freq: 220, endFreq: 175, duration: 0.11, type: "sawtooth", gain: 0.06 });
  }

  hazardWarn() {
    this.playTone({ freq: 680, endFreq: 540, duration: 0.08, type: "sine", gain: 0.06 });
  }

  valve() {
    this.playTone({ freq: 330, endFreq: 495, duration: 0.15, type: "square", gain: 0.08 });
  }

  hurt() {
    this.playTone({ freq: 210, endFreq: 85, duration: 0.22, type: "sawtooth", gain: 0.12 });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone({ freq: n, duration: 0.22, type: "triangle", gain: 0.14 });
      }, idx * 95);
    });
  }

  defeat() {
    const notes = [311.13, 277.18, 220];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone({ freq: n, duration: 0.22, type: "sawtooth", gain: 0.1 });
      }, idx * 120);
    });
  }

  click() {
    this.playTone({ freq: 620, endFreq: 480, duration: 0.05, type: "sine", gain: 0.07 });
  }
}

export const audio = new SoundEngine();
