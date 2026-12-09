/**
 * Lightweight Web Audio synthesizer for tactile 2D platformer feedback.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = "triangle", gain = 0.12 }) {
    if (this.muted || !this.ctx) return;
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
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  jump() {
    this.playTone({ freq: 240, endFreq: 510, duration: 0.14, type: "triangle", gain: 0.11 });
  }

  land() {
    this.playTone({ freq: 130, endFreq: 68, duration: 0.08, type: "sine", gain: 0.09 });
  }

  calibrate() {
    this.playTone({ freq: 523.25, endFreq: 659.25, duration: 0.11, type: "triangle", gain: 0.13 });
    setTimeout(() => {
      this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.18, type: "sine", gain: 0.13 });
    }, 75);
  }

  valve() {
    this.playTone({ freq: 330, endFreq: 495, duration: 0.15, type: "square", gain: 0.07 });
  }

  hurt() {
    this.playTone({ freq: 210, endFreq: 85, duration: 0.22, type: "sawtooth", gain: 0.11 });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone({ freq: n, duration: 0.22, type: "triangle", gain: 0.13 });
      }, idx * 95);
    });
  }

  defeat() {
    const notes = [311.13, 277.18, 220];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone({ freq: n, duration: 0.22, type: "sawtooth", gain: 0.09 });
      }, idx * 120);
    });
  }

  click() {
    this.playTone({ freq: 620, endFreq: 480, duration: 0.05, type: "sine", gain: 0.06 });
  }
}

export const audio = new SoundEngine();
