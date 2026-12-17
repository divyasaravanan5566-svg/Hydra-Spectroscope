'use strict';

/**
 * Procedural Web Audio synthesizer for UI, ambient laboratory drone, and optical feedback.
 */
class SoundEngine {
  constructor() {
    this.enabled = true;
    this.volume = 0.75;
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.ambientStarted = false;
    this.ambientTarget = 0.015;
    this.lastPlayed = {};
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this.enabled ? this.volume : 0, this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        } catch {
          this.ctx = null;
          return;
        }
      }
    }
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.enabled && !this.ambientStarted) {
      this.startAmbient();
    }
  }

  startAmbient() {
    if (!this.ctx || !this.masterGain || this.ambientStarted) return;
    this.ambientStarted = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, this.ctx.currentTime);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.ambientTarget, this.ctx.currentTime);

    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);

    // Subtle procedural laboratory drone (A1 + E2 fifth)
    [
      { freq: 55, type: 'sine', detune: -3 },
      { freq: 82.41, type: 'triangle', detune: 3 },
    ].forEach(({ freq, type, detune }) => {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.detune.setValueAtTime(detune, this.ctx.currentTime);
      osc.connect(filter);
      osc.start();
    });
  }

  setAmbientMode(mode) {
    this.ambientTarget = mode === 'playing' ? 0.035 : mode === 'paused' ? 0.01 : 0.016;
    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(this.ambientTarget, this.ctx.currentTime, 0.18);
    }
  }

  setVolume(normVolume) {
    this.volume = Math.max(0, Math.min(1, normVolume));
    this.unlock();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    this.unlock();
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? this.volume : 0,
        this.ctx.currentTime,
        0.03
      );
    }
    if (this.enabled) {
      this.playTone(520, 0.06, 'sine', 0.06);
    }
    return this.enabled;
  }

  canPlay(key, cooldownMs) {
    const now = performance.now();
    const prev = this.lastPlayed[key] || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0, endFreq = null) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMenuClick() {
    if (!this.canPlay('menu', 60)) return;
    this.playTone(480, 0.045, 'sine', 0.05, 0, 640);
  }

  playSelect() {
    if (!this.canPlay('select', 55)) return;
    this.playTone(620, 0.055, 'triangle', 0.05);
  }

  playRotate() {
    if (!this.canPlay('rotate', 85)) return;
    this.playTone(420, 0.03, 'triangle', 0.025, 0, 500);
  }

  playLaserActivate() {
    if (!this.canPlay('laser', 180)) return;
    this.playTone(220, 0.2, 'sine', 0.065, 0, 620);
    this.playTone(440, 0.16, 'triangle', 0.035, 0.03, 880);
  }

  playSplitterActivate() {
    if (!this.canPlay('splitter', 320)) return;
    this.playTone(587.33, 0.12, 'triangle', 0.055, 0);
    this.playTone(880, 0.14, 'sine', 0.045, 0.04);
  }

  playChargeTick(charge) {
    if (!this.canPlay('charge', 140)) return;
    const freq = 360 + Math.min(1, Math.max(0, charge)) * 420;
    this.playTone(freq, 0.055, 'sine', 0.028);
  }

  playPause() {
    this.playTone(520, 0.09, 'sine', 0.055, 0);
    this.playTone(360, 0.11, 'sine', 0.05, 0.05);
  }

  playResume() {
    this.playTone(360, 0.08, 'sine', 0.05, 0);
    this.playTone(520, 0.1, 'sine', 0.055, 0.05);
  }

  playTargetLock() {
    if (!this.canPlay('lock', 120)) return;
    this.playTone(740, 0.14, 'sine', 0.08, 0);
    this.playTone(988, 0.18, 'sine', 0.07, 0.06);
  }

  playLevelComplete() {
    this.playTone(523.25, 0.18, 'sine', 0.08, 0);
    this.playTone(659.25, 0.18, 'sine', 0.08, 0.08);
    this.playTone(783.99, 0.28, 'triangle', 0.09, 0.16);
  }

  playMissionComplete() {
    this.playTone(523.25, 0.22, 'sine', 0.08, 0);
    this.playTone(659.25, 0.22, 'sine', 0.08, 0.09);
    this.playTone(783.99, 0.24, 'triangle', 0.09, 0.18);
    this.playTone(1046.5, 0.42, 'sine', 0.1, 0.28);
  }
}
