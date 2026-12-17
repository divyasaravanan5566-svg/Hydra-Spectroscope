'use strict';

/**
 * Procedural Web Audio synthesizer with stereo spatialization, dynamics limiting,
 * and smooth ambient laboratory crossfades.
 */
class SoundEngine {
  constructor() {
    this.enabled = true;
    this.volume = 0.75;
    this.ctx = null;
    this.masterGain = null;
    this.outputNode = null;
    this.ambientGain = null;
    this.ambientFilter = null;
    this.ambientStarted = false;
    this.ambientTarget = 0.016;
    this.ambientCutoff = 200;
    this.activeVoices = 0;
    this.maxVoices = 12;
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

          // Dynamics compressor prevents overlapping SFX from clipping or getting too loud
          if (typeof this.ctx.createDynamicsCompressor === 'function') {
            const compressor = this.ctx.createDynamicsCompressor();
            compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
            compressor.knee.setValueAtTime(12, this.ctx.currentTime);
            compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
            compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
            compressor.release.setValueAtTime(0.15, this.ctx.currentTime);
            compressor.connect(this.masterGain);
            this.outputNode = compressor;
          } else {
            this.outputNode = this.masterGain;
          }

          this.masterGain.connect(this.ctx.destination);
        } catch {
          this.ctx = null;
          this.masterGain = null;
          this.outputNode = null;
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

    try {
      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.setValueAtTime(this.ambientCutoff, this.ctx.currentTime);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.setValueAtTime(this.ambientTarget, this.ctx.currentTime);

      this.ambientFilter.connect(this.ambientGain);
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
        osc.connect(this.ambientFilter);
        osc.start();
      });
    } catch {
      this.ambientStarted = false;
    }
  }

  setAmbientMode(mode) {
    if (mode === 'playing') {
      this.ambientTarget = 0.036;
      this.ambientCutoff = 320;
    } else if (mode === 'paused') {
      this.ambientTarget = 0.009;
      this.ambientCutoff = 140;
    } else if (mode === 'complete') {
      this.ambientTarget = 0.022;
      this.ambientCutoff = 420;
    } else {
      this.ambientTarget = 0.016;
      this.ambientCutoff = 200;
    }

    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(this.ambientTarget, this.ctx.currentTime, 0.25);
    }
    if (this.ctx && this.ambientFilter) {
      this.ambientFilter.frequency.setTargetAtTime(this.ambientCutoff, this.ctx.currentTime, 0.28);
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

  panFromX(x) {
    if (!Number.isFinite(x)) return 0;
    const width = GAME_CONFIG.canvas.width || 1280;
    const normalized = (x / width) * 2 - 1;
    return Math.max(-0.85, Math.min(0.85, normalized));
  }

  canPlay(key, cooldownMs) {
    const now = performance.now();
    const prev = this.lastPlayed[key] || 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed[key] = now;
    return true;
  }

  playTone(freq, duration, type = 'sine', volume = 0.08, delay = 0, endFreq = null, pan = 0) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || !this.outputNode || this.activeVoices >= this.maxVoices) return;

    try {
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
      if (pan !== 0 && typeof this.ctx.createStereoPanner === 'function') {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
        gain.connect(panner);
        panner.connect(this.outputNode);
      } else {
        gain.connect(this.outputNode);
      }

      this.activeVoices++;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
      };
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on unsupported devices
    }
  }

  playMenuClick() {
    if (!this.canPlay('menu', 60)) return;
    this.playTone(480, 0.045, 'sine', 0.05, 0, 640);
  }

  playSelect() {
    if (!this.canPlay('select', 55)) return;
    this.playTone(620, 0.055, 'triangle', 0.05);
  }

  playRotate(x) {
    if (!this.canPlay('rotate', 85)) return;
    this.playTone(420, 0.03, 'triangle', 0.025, 0, 500, this.panFromX(x));
  }

  playLaserActivate(x) {
    if (!this.canPlay('laser', 180)) return;
    const pan = this.panFromX(x);
    this.playTone(220, 0.2, 'sine', 0.065, 0, 620, pan);
    this.playTone(440, 0.16, 'triangle', 0.035, 0.03, 880, pan);
  }

  playSplitterActivate(x) {
    if (!this.canPlay('splitter', 280)) return;
    const pan = this.panFromX(x);
    this.playTone(587.33, 0.12, 'triangle', 0.055, 0, null, pan);
    this.playTone(880, 0.14, 'sine', 0.045, 0.04, null, pan);
  }

  playFilterActivate(x, filterColor = 'red') {
    if (!this.canPlay(`filter_${filterColor}`, 200)) return;
    const pan = this.panFromX(x);
    const base = filterColor === 'blue' ? 760 : filterColor === 'green' ? 640 : 520;
    this.playTone(base, 0.09, 'sine', 0.04, 0, base * 1.25, pan);
  }

  playRelayActivate(x) {
    if (!this.canPlay('relay', 240)) return;
    const pan = this.panFromX(x);
    this.playTone(640, 0.08, 'triangle', 0.045, 0, 860, pan);
  }

  playAmplifierActivate(x) {
    if (!this.canPlay('amplifier', 240)) return;
    const pan = this.panFromX(x);
    this.playTone(330, 0.14, 'sine', 0.05, 0, 660, pan);
  }

  playChargeTick(charge, x) {
    if (!this.canPlay('charge', 140)) return;
    const freq = 360 + Math.min(1, Math.max(0, charge)) * 420;
    this.playTone(freq, 0.055, 'sine', 0.028, 0, null, this.panFromX(x));
  }

  playPause() {
    this.playTone(520, 0.09, 'sine', 0.055, 0);
    this.playTone(360, 0.11, 'sine', 0.05, 0.05);
  }

  playResume() {
    this.playTone(360, 0.08, 'sine', 0.05, 0);
    this.playTone(520, 0.1, 'sine', 0.055, 0.05);
  }

  playTargetLock(x) {
    if (!this.canPlay('lock', 120)) return;
    const pan = this.panFromX(x);
    this.playTone(740, 0.14, 'sine', 0.08, 0, null, pan);
    this.playTone(988, 0.18, 'sine', 0.07, 0.06, null, pan);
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
