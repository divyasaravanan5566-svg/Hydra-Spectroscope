'use strict';

/**
 * Core configuration for HYDRA SPECTROSCOPE.
 */
const GAME_CONFIG = Object.freeze({
  title: 'HYDRA SPECTROSCOPE',
  canvas: {
    width: 1280,
    height: 720,
    backgroundColor: '#04070e',
    gridSize: 40,
  },
  engine: {
    fixedDt: 1 / 60,
    maxFrameDt: 0.05,
    maxParticles: 140,
    storageKey: 'hydra_spectroscope_save_v1',
  },
  totalLevels: 5,
  loadingDurationMs: 1400,
  optics: {
    maxBounces: 12,
    maxRays: 32,
    mirrorHalfLength: 30,
    splitterRadius: 24,
    splitterSpreadRad: Math.PI / 6,
    propagationSpeed: 2600,
    mirrorReflectance: 0.94,
    splitterTransmission: 0.78,
    targetChargeRate: 2.2,
    targetDecayRate: 1.4,
    rotateSpeedRad: 1.9,
    fineRotateMultiplier: 0.28,
  },
  colors: {
    cyan: '#22d3ee',
    magenta: '#f43f8e',
    amber: '#fbbf24',
    emerald: '#34d399',
    grid: 'rgba(56, 189, 248, 0.08)',
    text: '#eef4ff',
    muted: '#8ea3c7',
    wall: '#1e293b',
    wallBorder: '#475569',
  },
});

/**
 * Five playable level blueprints.
 */
const LEVELS = [
  {
    id: 1,
    name: 'Prism Calibration',
    sector: 'SECTOR I • CRYO OPTICS',
    subtitle: 'Rotate the deflector mirror to bounce the cyan beam into the upper elemental lock.',
    beamColor: GAME_CONFIG.colors.cyan,
    environment: {
      bgInner: '#09182c',
      bgOuter: '#030710',
      gridColor: 'rgba(34, 211, 238, 0.08)',
      accentColor: 'rgba(34, 211, 238, 0.14)',
      motif: 'calibration-rings',
    },
    emitter: { x: 160, y: 360, angle: 0 },
    targets: [{ x: 640, y: 130, radius: 24 }],
    nodes: [{ type: 'mirror', x: 640, y: 360, angle: -Math.PI / 12 }],
    walls: [{ x: 840, y: 240, w: 28, h: 240 }],
  },
  {
    id: 2,
    name: 'Dual Refraction',
    sector: 'SECTOR II • PRISM FOUNDRY',
    subtitle: 'Split the magenta beam and redirect the lower branch with the mirror to lock both cells.',
    beamColor: GAME_CONFIG.colors.magenta,
    environment: {
      bgInner: '#210a22',
      bgOuter: '#06040d',
      gridColor: 'rgba(244, 63, 142, 0.08)',
      accentColor: 'rgba(244, 63, 142, 0.14)',
      motif: 'dual-prism-field',
    },
    emitter: { x: 160, y: 360, angle: 0 },
    targets: [
      { x: 844, y: 150, radius: 24 },
      { x: 1060, y: 510, radius: 24 },
    ],
    nodes: [
      { type: 'splitter', x: 480, y: 360, angle: Math.PI / 4 },
      { type: 'mirror', x: 740, y: 510, angle: Math.PI / 4 },
    ],
    walls: [
      { x: 640, y: 280, w: 28, h: 160 },
      { x: 860, y: 390, w: 28, h: 90 },
    ],
  },
  {
    id: 3,
    name: 'Chromatic Cascade',
    sector: 'SECTOR III • SOLAR CONDUIT',
    subtitle: 'Route amber light through three mirrors and time the oscillating containment shutter.',
    beamColor: GAME_CONFIG.colors.amber,
    environment: {
      bgInner: '#211607',
      bgOuter: '#070503',
      gridColor: 'rgba(251, 191, 36, 0.08)',
      accentColor: 'rgba(251, 191, 36, 0.14)',
      motif: 'cascade-chevrons',
    },
    emitter: { x: 150, y: 560, angle: 0 },
    targets: [{ x: 980, y: 540, radius: 24 }],
    nodes: [
      { type: 'mirror', x: 440, y: 560, angle: 0 },
      { type: 'mirror', x: 440, y: 160, angle: 0 },
      { type: 'mirror', x: 980, y: 160, angle: Math.PI / 2 },
    ],
    walls: [
      { x: 620, y: 390, w: 28, h: 250 },
      {
        x: 740,
        y: 160,
        w: 24,
        h: 110,
        moveAxis: 'y',
        moveRange: 130,
        moveSpeed: 1.6,
        movePhase: 0,
      },
    ],
  },
  {
    id: 4,
    name: 'Hydra Convergence',
    sector: 'SECTOR IV • BIO-OPTIC VAULT',
    subtitle: 'Split the emerald beam across twin mirrors while clearing the upper rhythmic shutter.',
    beamColor: GAME_CONFIG.colors.emerald,
    environment: {
      bgInner: '#062119',
      bgOuter: '#030a08',
      gridColor: 'rgba(52, 211, 153, 0.08)',
      accentColor: 'rgba(52, 211, 153, 0.14)',
      motif: 'convergence-hex',
    },
    emitter: { x: 150, y: 360, angle: 0 },
    targets: [
      { x: 1060, y: 210, radius: 24 },
      { x: 1060, y: 510, radius: 24 },
    ],
    nodes: [
      { type: 'splitter', x: 380, y: 360, angle: -Math.PI / 4 },
      { type: 'mirror', x: 660, y: 198, angle: Math.PI / 4 },
      { type: 'mirror', x: 660, y: 522, angle: -Math.PI / 4 },
    ],
    walls: [
      { x: 820, y: 290, w: 28, h: 140 },
      {
        x: 860,
        y: 150,
        w: 24,
        h: 90,
        moveAxis: 'y',
        moveRange: 110,
        moveSpeed: 1.4,
        movePhase: 0,
      },
    ],
  },
  {
    id: 5,
    name: 'Core Singularity',
    sector: 'SECTOR V • SINGULARITY CORE',
    subtitle: 'Align mirror, splitter, and secondary reflector to pierce synchronized dual shutters.',
    beamColor: GAME_CONFIG.colors.cyan,
    environment: {
      bgInner: '#130c2a',
      bgOuter: '#03040c',
      gridColor: 'rgba(139, 92, 246, 0.1)',
      accentColor: 'rgba(34, 211, 238, 0.14)',
      motif: 'singularity-vortex',
    },
    emitter: { x: 130, y: 360, angle: 0 },
    targets: [
      { x: 1100, y: 170, radius: 24 },
      { x: 1100, y: 540, radius: 24 },
    ],
    nodes: [
      { type: 'mirror', x: 310, y: 360, angle: 0 },
      { type: 'splitter', x: 310, y: 170, angle: Math.PI / 2 },
      { type: 'mirror', x: 524, y: 540, angle: Math.PI / 2 },
    ],
    walls: [
      { x: 510, y: 290, w: 26, h: 150 },
      { x: 680, y: 320, w: 24, h: 110 },
      {
        x: 680,
        y: 170,
        w: 24,
        h: 95,
        moveAxis: 'y',
        moveRange: 125,
        moveSpeed: 1.75,
        movePhase: 0,
      },
      {
        x: 820,
        y: 540,
        w: 24,
        h: 95,
        moveAxis: 'y',
        moveRange: 125,
        moveSpeed: 1.75,
        movePhase: Math.PI,
      },
    ],
  },
];

const GameState = Object.freeze({
  LOADING: 'LOADING',
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
});

/**
 * Procedural Web Audio synthesizer for UI and optical feedback.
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

/**
 * Lightweight pooled particle system for beam impact sparks and receptor bursts.
 */
class ParticleSystem {
  constructor(maxParticles) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.rings = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
  }

  spawn(x, y, color, count = 4, speed = 75, life = 0.38) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        color,
        life,
        maxLife: life,
        size: 1.5 + Math.random() * 2,
      });
    }
  }

  spawnRing(x, y, color, maxRadius = 70, life = 0.45) {
    if (this.rings.length >= 24) {
      this.rings.shift();
    }
    this.rings.push({
      x,
      y,
      color,
      maxRadius,
      life,
      maxLife: life,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        const last = this.rings.length - 1;
        if (i !== last) this.rings[i] = this.rings[last];
        this.rings.pop();
      }
    }
  }

  render(ctx) {
    if (this.particles.length === 0 && this.rings.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const progress = 1 - Math.max(0, r.life / r.maxLife);
      const eased = 1 - Math.pow(1 - progress, 3);
      ctx.globalAlpha = Math.max(0, (1 - progress) * 0.8);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + (r.maxRadius - 8) * eased, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

class HydraSpectroscope {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.loadingScreen = document.getElementById('loading-screen');
    this.loadingStatus = document.getElementById('loading-status');
    this.loadingProgress = document.getElementById('loading-progress');
    this.loadingPercent = document.getElementById('loading-percent');

    this.titleScreen = document.getElementById('title-screen');
    this.levelSelectEl = document.getElementById('level-select');
    this.startBtn = document.getElementById('btn-start');
    this.soundBtn = document.getElementById('btn-sound');
    this.volumeSlider = document.getElementById('volume-slider');
    this.pauseBtn = document.getElementById('btn-pause');
    this.menuBtn = document.getElementById('btn-menu');
    this.resetBtn = document.getElementById('btn-reset');

    this.completeScreen = document.getElementById('level-complete-screen');
    this.completeEyebrow = document.getElementById('complete-eyebrow');
    this.completeTitle = document.getElementById('complete-title');
    this.completeSubtitle = document.getElementById('complete-subtitle');
    this.completeTime = document.getElementById('complete-time');
    this.completeBest = document.getElementById('complete-best');
    this.completeChamber = document.getElementById('complete-chamber');
    this.replayBtn = document.getElementById('btn-replay');
    this.nextLevelBtn = document.getElementById('btn-next-level');

    this.pauseScreen = document.getElementById('pause-screen');
    this.resumeBtn = document.getElementById('btn-resume');
    this.pauseRestartBtn = document.getElementById('btn-pause-restart');
    this.pauseMenuBtn = document.getElementById('btn-pause-menu');

    this.hudLevel = document.getElementById('hud-level');
    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudTargets = document.getElementById('hud-targets');
    this.levelPreviewDesc = document.getElementById('level-preview-desc');

    this.sound = new SoundEngine();
    this.particles = new ParticleSystem(GAME_CONFIG.engine.maxParticles);

    this.state = GameState.LOADING;
    this.selectedLevelIndex = 0;
    this.completedLevels = new Set();
    this.bestTimes = {};

    this.elapsedTime = 0;
    this.levelTime = 0;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.sparkCooldown = 0;

    // Active runtime level state
    this.activeLevel = null;
    this.selectedNodeIndex = 0;
    this.hoveredNodeIndex = -1;
    this.isDraggingNode = false;
    this.dragAngleOffset = 0;
    this.beamSegments = [];
    this.beamReach = 0;
    this.transitionAlpha = 0;
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.keys = new Set();

    this.loadProgress();
    this.initCanvas();
    this.buildLevelSelector();
    this.bindEvents();
    this.startLoadingSequence();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  loadProgress() {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.engine.storageKey);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data.completedLevels)) {
        const validIds = new Set(LEVELS.map((l) => l.id));
        this.completedLevels = new Set(data.completedLevels.filter((id) => validIds.has(id)));
      }
      if (data.bestTimes && typeof data.bestTimes === 'object') {
        Object.entries(data.bestTimes).forEach(([id, time]) => {
          if (typeof time === 'number' && Number.isFinite(time) && time >= 0) {
            this.bestTimes[id] = time;
          }
        });
      }
      const nextUnfinished = LEVELS.findIndex((l) => !this.completedLevels.has(l.id));
      if (nextUnfinished !== -1) {
        this.selectedLevelIndex = nextUnfinished;
      }
      if (typeof data.soundEnabled === 'boolean') {
        this.sound.enabled = data.soundEnabled;
        if (this.soundBtn) {
          this.soundBtn.textContent = data.soundEnabled ? 'SFX: ON' : 'SFX: OFF';
          this.soundBtn.classList.toggle('is-muted', !data.soundEnabled);
        }
      }
      if (typeof data.soundVolume === 'number' && Number.isFinite(data.soundVolume)) {
        this.sound.volume = Math.max(0, Math.min(1, data.soundVolume));
        if (this.volumeSlider) {
          this.volumeSlider.value = String(Math.round(this.sound.volume * 100));
        }
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  saveProgress() {
    try {
      const payload = {
        completedLevels: Array.from(this.completedLevels),
        bestTimes: this.bestTimes,
        soundEnabled: this.sound.enabled,
        soundVolume: this.sound.volume,
      };
      window.localStorage.setItem(GAME_CONFIG.engine.storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  initCanvas() {
    this.canvas.width = GAME_CONFIG.canvas.width;
    this.canvas.height = GAME_CONFIG.canvas.height;
  }

  buildLevelSelector() {
    this.levelSelectEl.innerHTML = '';

    LEVELS.forEach((level, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = index === this.selectedLevelIndex;
      const isCompleted = this.completedLevels.has(level.id);
      const best = this.bestTimes[level.id];
      btn.className =
        'level-card' +
        (isSelected ? ' is-selected' : '') +
        (isCompleted ? ' is-completed' : '');
      btn.dataset.levelIndex = String(index);
      btn.style.setProperty('--card-accent', level.beamColor);
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.innerHTML = `
        <span class="level-num">LVL 0${level.id}</span>
        <span class="level-label">${level.name}</span>
        ${typeof best === 'number' && Number.isFinite(best) ? `<span class="level-best">${best.toFixed(1)}s</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        this.sound.playSelect();
        this.selectLevel(index);
      });
      this.levelSelectEl.appendChild(btn);
    });

    this.updateHud();
  }

  bindEvents() {
    this.startBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      this.startLevel(this.selectedLevelIndex);
    });
    this.soundBtn.addEventListener('click', () => this.toggleSound());
    if (this.volumeSlider) {
      this.volumeSlider.addEventListener('input', (event) => {
        const vol = Number(event.target.value) / 100;
        this.sound.setVolume(vol);
        this.saveProgress();
      });
    }
    this.pauseBtn.addEventListener('click', () => this.togglePause());
    this.resumeBtn.addEventListener('click', () => this.resumeGame());
    this.pauseRestartBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      this.startLevel(this.selectedLevelIndex);
    });
    this.pauseMenuBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      this.showTitleScreen();
    });

    this.menuBtn.addEventListener('click', () => {
      if (
        this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE
      ) {
        this.sound.playMenuClick();
        this.showTitleScreen();
      }
    });
    this.resetBtn.addEventListener('click', () => {
      if (
        this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE
      ) {
        this.sound.playMenuClick();
        this.startLevel(this.selectedLevelIndex);
      }
    });
    this.replayBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      this.startLevel(this.selectedLevelIndex);
    });
    this.nextLevelBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      if (this.selectedLevelIndex < LEVELS.length - 1) {
        this.startLevel(this.selectedLevelIndex + 1);
      } else {
        this.showTitleScreen();
      }
    });

    window.addEventListener('keydown', (event) => {
      this.keys.add(event.code);

      if (event.key === 'm' || event.key === 'M') {
        if (!event.repeat) this.toggleSound();
        return;
      }

      if (event.key === 'Enter') {
        if (event.repeat) return;
        if (this.state === GameState.TITLE) {
          event.preventDefault();
          this.startLevel(this.selectedLevelIndex);
        } else if (this.state === GameState.LEVEL_COMPLETE) {
          event.preventDefault();
          this.nextLevelBtn.click();
        }
        return;
      }

      if (event.key === 'p' || event.key === 'P') {
        if (!event.repeat && (this.state === GameState.PLAYING || this.state === GameState.PAUSED)) {
          this.togglePause();
        }
        return;
      }

      if (
        event.key === 'Escape' &&
        (this.state === GameState.PLAYING ||
          this.state === GameState.PAUSED ||
          this.state === GameState.LEVEL_COMPLETE)
      ) {
        if (!event.repeat) this.showTitleScreen();
        return;
      }

      if (this.state !== GameState.PLAYING || !this.activeLevel) {
        return;
      }

      if (event.key === 'r' || event.key === 'R') {
        if (!event.repeat) this.startLevel(this.selectedLevelIndex);
      } else if (event.key === 'Tab') {
        event.preventDefault();
        const count = this.activeLevel.nodes.length;
        if (count > 0) {
          const dir = event.shiftKey ? -1 : 1;
          this.selectedNodeIndex = (this.selectedNodeIndex + dir + count) % count;
          this.sound.playSelect();
        }
      } else if (event.code === 'KeyQ' || event.code === 'KeyE') {
        const node = this.activeLevel.nodes[this.selectedNodeIndex];
        if (node) {
          const step = event.shiftKey ? Math.PI / 36 : Math.PI / 12;
          node.angle += event.code === 'KeyE' ? step : -step;
          this.sound.playRotate();
        }
      } else if (event.key >= '1' && event.key <= '9') {
        if (event.repeat) return;
        const idx = Number(event.key) - 1;
        if (idx < this.activeLevel.nodes.length) {
          this.selectedNodeIndex = idx;
          this.sound.playSelect();
        }
      }
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDraggingNode = false;
      this.updateCanvasCursor();
    });

    this.canvas.addEventListener('pointerdown', (event) => this.handlePointerDown(event));
    window.addEventListener('pointermove', (event) => this.handlePointerMove(event));
    window.addEventListener('pointerup', (event) => this.handlePointerUp(event));
    window.addEventListener('pointercancel', (event) => this.handlePointerUp(event));
    this.canvas.addEventListener(
      'wheel',
      (event) => {
        if (this.state !== GameState.PLAYING || !this.activeLevel) return;
        event.preventDefault();
        const targetIdx =
          this.hoveredNodeIndex !== -1 ? this.hoveredNodeIndex : this.selectedNodeIndex;
        const node = this.activeLevel.nodes[targetIdx];
        if (!node) return;
        const step = event.shiftKey ? 0.015 : 0.06;
        node.angle += Math.sign(event.deltaY) * step;
        this.sound.playRotate();
      },
      { passive: false }
    );
  }

  toggleSound() {
    const enabled = this.sound.toggle();
    this.soundBtn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
    this.soundBtn.classList.toggle('is-muted', !enabled);
    this.saveProgress();
  }

  togglePause() {
    if (this.state === GameState.PLAYING) {
      this.pauseGame();
    } else if (this.state === GameState.PAUSED) {
      this.resumeGame();
    }
  }

  pauseGame() {
    if (this.state !== GameState.PLAYING) return;
    this.state = GameState.PAUSED;
    this.isDraggingNode = false;
    this.keys.clear();
    this.pauseBtn.textContent = 'RESUME';
    this.pauseScreen.classList.add('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'false');
    this.sound.setAmbientMode('paused');
    this.sound.playPause();
    this.updateCanvasCursor();
  }

  resumeGame() {
    if (this.state !== GameState.PAUSED) return;
    this.state = GameState.PLAYING;
    this.pauseBtn.textContent = 'PAUSE';
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.sound.setAmbientMode('playing');
    this.sound.playResume();
    this.updateCanvasCursor();
  }

  getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width ? this.canvas.width / rect.width : 1;
    const scaleY = rect.height ? this.canvas.height / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  findNodeAt(x, y) {
    if (!this.activeLevel) return -1;
    const hitRadius = 38;
    for (let i = 0; i < this.activeLevel.nodes.length; i++) {
      const node = this.activeLevel.nodes[i];
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return i;
      }
    }
    return -1;
  }

  updateCanvasCursor() {
    if (this.state !== GameState.PLAYING) {
      this.canvas.style.cursor = 'default';
      return;
    }
    if (this.isDraggingNode) {
      this.canvas.style.cursor = 'grabbing';
    } else if (this.hoveredNodeIndex !== -1) {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  handlePointerDown(event) {
    if (this.state !== GameState.PLAYING || !this.activeLevel) return;
    this.sound.unlock();
    const pos = this.getCanvasCoords(event);
    const hitIdx = this.findNodeAt(pos.x, pos.y);
    if (hitIdx !== -1) {
      if (this.selectedNodeIndex !== hitIdx) {
        this.sound.playSelect();
      }
      this.selectedNodeIndex = hitIdx;
      this.isDraggingNode = true;
      const node = this.activeLevel.nodes[hitIdx];
      const dx = pos.x - node.x;
      const dy = pos.y - node.y;
      const pointerAngle = dx * dx + dy * dy >= 64 ? Math.atan2(dy, dx) : 0;
      this.dragAngleOffset = node.angle - pointerAngle;
      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if pointer capture is unsupported
        }
      }
      this.updateCanvasCursor();
    }
  }

  handlePointerMove(event) {
    if (this.state !== GameState.PLAYING || !this.activeLevel) return;
    const pos = this.getCanvasCoords(event);
    this.hoveredNodeIndex = this.findNodeAt(pos.x, pos.y);

    if (this.isDraggingNode) {
      const node = this.activeLevel.nodes[this.selectedNodeIndex];
      if (node) {
        const dx = pos.x - node.x;
        const dy = pos.y - node.y;
        // Guard against unstable atan2 jitter right on the node center
        if (dx * dx + dy * dy >= 64) {
          const pointerAngle = Math.atan2(dy, dx);
          const nextAngle = pointerAngle + this.dragAngleOffset;
          if (Math.abs(nextAngle - node.angle) > 0.015) {
            this.sound.playRotate();
          }
          node.angle = nextAngle;
        }
      }
    }
    this.updateCanvasCursor();
  }

  handlePointerUp(event) {
    if (this.isDraggingNode) {
      this.isDraggingNode = false;
      if (event && this.canvas.releasePointerCapture) {
        try {
          if (this.canvas.hasPointerCapture(event.pointerId)) {
            this.canvas.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore if pointer capture is unsupported
        }
      }
      this.updateCanvasCursor();
    }
  }

  selectLevel(index) {
    this.selectedLevelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    const cards = this.levelSelectEl.querySelectorAll('.level-card');
    cards.forEach((card, i) => {
      const active = i === this.selectedLevelIndex;
      card.classList.toggle('is-selected', active);
      card.setAttribute('aria-pressed', String(active));
    });
    this.updateHud();
  }

  updateHud() {
    const level = LEVELS[this.selectedLevelIndex];
    const inChamber =
      this.activeLevel &&
      (this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE);

    let litCount = 0;
    const totalTargets = inChamber ? this.activeLevel.targets.length : level.targets.length;
    if (inChamber) {
      const targets = this.activeLevel.targets;
      for (let i = 0; i < targets.length; i++) {
        if (targets[i].charge >= 1) litCount++;
      }
    }

    const hudKey = `${level.id}|${litCount}/${totalTargets}|${inChamber ? 1 : 0}`;
    if (this._lastHudKey === hudKey) {
      return;
    }
    this._lastHudKey = hudKey;

    this.hudLevel.textContent = `${level.id} / ${GAME_CONFIG.totalLevels}`;
    this.hudLevelName.textContent = level.name;
    if (this.levelPreviewDesc) {
      this.levelPreviewDesc.textContent = `${level.sector} — ${level.subtitle}`;
    }
    this.hudTargets.innerHTML = `TARGETS <strong>${litCount} / ${totalTargets}</strong>`;
  }

  startLoadingSequence() {
    const stages = [
      { threshold: 0, text: 'Calibrating optical array...' },
      { threshold: 35, text: 'Aligning 5 spectral chambers...' },
      { threshold: 75, text: 'Initializing HTML5 Canvas...' },
      { threshold: 100, text: 'Spectroscope ready.' },
    ];

    const startTime = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / GAME_CONFIG.loadingDurationMs);
      const percent = Math.round(progress * 100);

      this.loadingProgress.style.width = `${percent}%`;
      this.loadingPercent.textContent = `${percent}%`;

      const currentStage = [...stages].reverse().find((s) => percent >= s.threshold);
      if (currentStage) {
        this.loadingStatus.textContent = currentStage.text;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(() => this.showTitleScreen(), 220);
      }
    };

    requestAnimationFrame(step);
  }

  showTitleScreen() {
    this.state = GameState.TITLE;
    this.activeLevel = null;
    this.isDraggingNode = false;
    this.keys.clear();
    this.particles.clear();
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.pauseBtn.textContent = 'PAUSE';
    this.loadingScreen.classList.remove('is-active');
    this.loadingScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.titleScreen.classList.add('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'false');
    this.sound.setAmbientMode('menu');
    this.buildLevelSelector();
    this.updateCanvasCursor();
  }

  startLevel(index) {
    this.selectLevel(index);
    const blueprint = LEVELS[this.selectedLevelIndex];

    // Deep-copy runtime level state so resets are clean
    this.activeLevel = {
      id: blueprint.id,
      name: blueprint.name,
      sector: blueprint.sector,
      subtitle: blueprint.subtitle,
      beamColor: blueprint.beamColor,
      environment: { ...blueprint.environment },
      emitter: { ...blueprint.emitter },
      nodes: blueprint.nodes.map((n) => ({ ...n, isEnergized: false })),
      targets: blueprint.targets.map((t) => ({ ...t, charge: 0, isLit: false })),
      walls: blueprint.walls.map((w) => ({
        ...w,
        baseX: w.x,
        baseY: w.y,
      })),
    };

    this.selectedNodeIndex = 0;
    this.hoveredNodeIndex = -1;
    this.isDraggingNode = false;
    this.levelTime = 0;
    this.accumulator = 0;
    this.sparkCooldown = 0;
    this.beamSegments = [];
    this.beamReach = 0;
    this.transitionAlpha = 0.65;
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.particles.clear();
    this.state = GameState.PLAYING;
    this.pauseBtn.textContent = 'PAUSE';

    this.titleScreen.classList.remove('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.sound.setAmbientMode('playing');
    this.sound.playLaserActivate();
    this.updateHud();
    this.updateCanvasCursor();
  }

  completeCurrentLevel() {
    this.state = GameState.LEVEL_COMPLETE;
    this.isDraggingNode = false;
    this.completedLevels.add(this.activeLevel.id);

    const prevBest = this.bestTimes[this.activeLevel.id];
    if (typeof prevBest !== 'number' || this.levelTime < prevBest) {
      this.bestTimes[this.activeLevel.id] = this.levelTime;
    }
    this.saveProgress();
    if (this.selectedLevelIndex === LEVELS.length - 1) {
      this.sound.playMissionComplete();
    } else {
      this.sound.playLevelComplete();
    }

    const isFinal = this.selectedLevelIndex === LEVELS.length - 1;
    this.completeEyebrow.textContent = isFinal ? 'ALL CHAMBERS STABILIZED' : 'CHAMBER STABILIZED';
    this.completeTitle.textContent = isFinal
      ? 'MISSION COMPLETE'
      : `LEVEL 0${this.activeLevel.id} CLEAR`;
    this.completeSubtitle.textContent = isFinal
      ? 'Full spectral resonance achieved across all five containment chambers.'
      : `Chamber "${this.activeLevel.name}" stabilized. Proceed to the next optical array.`;
    this.completeTime.textContent = `${this.levelTime.toFixed(1)}s`;
    if (this.completeBest) {
      this.completeBest.textContent = `${this.bestTimes[this.activeLevel.id].toFixed(1)}s`;
    }
    this.completeChamber.textContent = `${this.activeLevel.id} / ${GAME_CONFIG.totalLevels}`;
    this.nextLevelBtn.textContent = isFinal ? 'RETURN TO MENU' : 'NEXT CHAMBER';

    this.completeScreen.classList.add('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'false');
    this.updateHud();
    this.updateCanvasCursor();
  }

  loop(timestamp) {
    const frameDt = this.lastTimestamp
      ? Math.min(GAME_CONFIG.engine.maxFrameDt, (timestamp - this.lastTimestamp) / 1000)
      : 0;
    this.lastTimestamp = timestamp;

    this.elapsedTime += frameDt;
    this.accumulator += frameDt;

    const fixedDt = GAME_CONFIG.engine.fixedDt;
    while (this.accumulator >= fixedDt) {
      this.fixedUpdate(fixedDt);
      this.accumulator -= fixedDt;
    }

    this.render();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  fixedUpdate(dt) {
    if (this.state !== GameState.PLAYING || !this.activeLevel) {
      this.particles.update(dt);
      return;
    }

    if (this.levelClearPending) {
      this.levelClearTimer -= dt;
      this.particles.update(dt);
      if (this.levelClearTimer <= 0) {
        this.levelClearPending = false;
        this.completeCurrentLevel();
      }
      return;
    }

    this.levelTime += dt;
    this.sparkCooldown = Math.max(0, this.sparkCooldown - dt);
    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.8);
    }

    // Keyboard rotation for selected optical node
    const node = this.activeLevel.nodes[this.selectedNodeIndex];
    if (node) {
      const fine =
        this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
          ? GAME_CONFIG.optics.fineRotateMultiplier
          : 1;
      const speed = GAME_CONFIG.optics.rotateSpeedRad * fine;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) {
        node.angle -= speed * dt;
        this.sound.playRotate();
      }
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) {
        node.angle += speed * dt;
        this.sound.playRotate();
      }
    }

    // Update moving walls / shutters
    this.activeLevel.walls.forEach((wall) => {
      if (wall.moveAxis === 'y') {
        wall.y =
          wall.baseY + Math.sin(this.levelTime * wall.moveSpeed + (wall.movePhase || 0)) * wall.moveRange;
      } else if (wall.moveAxis === 'x') {
        wall.x =
          wall.baseX + Math.sin(this.levelTime * wall.moveSpeed + (wall.movePhase || 0)) * wall.moveRange;
      }
    });

    // Trace all optical beams & advance wavefront propagation
    const maxBeamDist = this.traceBeams();
    if (this.beamReach < maxBeamDist) {
      this.beamReach = Math.min(maxBeamDist, this.beamReach + GAME_CONFIG.optics.propagationSpeed * dt);
    } else {
      this.beamReach = maxBeamDist;
    }

    // Energize targets whose wavefront has arrived
    this.beamSegments.forEach((seg) => {
      if (seg.targetRef && this.beamReach >= seg.endDist) {
        seg.targetRef.isLit = true;
      }
    });

    // Update target charge levels
    let allCharged = true;
    this.activeLevel.targets.forEach((target) => {
      const wasLocked = target.charge >= 1;
      if (target.isLit) {
        target.charge = Math.min(1, target.charge + GAME_CONFIG.optics.targetChargeRate * dt);
        if (target.charge < 1) {
          this.sound.playChargeTick(target.charge);
        }
      } else {
        target.charge = Math.max(0, target.charge - GAME_CONFIG.optics.targetDecayRate * dt);
      }
      if (!wasLocked && target.charge >= 1) {
        this.sound.playTargetLock();
        this.particles.spawn(target.x, target.y, GAME_CONFIG.colors.emerald, 24, 145, 0.58);
        this.particles.spawnRing(target.x, target.y, GAME_CONFIG.colors.emerald, 78, 0.48);
        this.particles.spawnRing(target.x, target.y, this.activeLevel.beamColor, 50, 0.36);
      }
      if (target.charge < 1) {
        allCharged = false;
      }
    });

    this.particles.update(dt);
    this.updateHud();

    if (allCharged && this.activeLevel.targets.length > 0 && !this.levelClearPending) {
      this.levelClearPending = true;
      const isFinal = this.selectedLevelIndex === LEVELS.length - 1;
      this.levelClearTimer = isFinal ? 0.75 : 0.45;
      const cx = GAME_CONFIG.canvas.width * 0.5;
      const cy = GAME_CONFIG.canvas.height * 0.5;
      this.particles.spawnRing(cx, cy, this.activeLevel.beamColor, isFinal ? 260 : 150, 0.55);
      if (isFinal) {
        this.particles.spawn(cx, cy, GAME_CONFIG.colors.cyan, 24, 210, 0.78);
        this.particles.spawn(cx, cy, GAME_CONFIG.colors.magenta, 24, 190, 0.78);
        this.particles.spawn(cx, cy, GAME_CONFIG.colors.amber, 18, 170, 0.72);
        this.particles.spawnRing(cx, cy, GAME_CONFIG.colors.magenta, 340, 0.72);
      }
    }
  }

  traceBeams() {
    const level = this.activeLevel;
    level.targets.forEach((t) => {
      t.isLit = false;
    });
    level.nodes.forEach((n) => {
      n.wasEnergized = n.isEnergized;
      n.isEnergized = false;
    });

    this.beamSegments = [];
    let maxDist = 0;

    const queue = [
      {
        x: level.emitter.x,
        y: level.emitter.y,
        dx: Math.cos(level.emitter.angle),
        dy: Math.sin(level.emitter.angle),
        depth: 0,
        distFromSource: 0,
        intensity: 1,
      },
    ];

    const emitSparks = this.sparkCooldown <= 0;
    if (emitSparks) {
      this.sparkCooldown = 0.08;
    }

    let processed = 0;
    while (queue.length > 0 && processed < GAME_CONFIG.optics.maxRays) {
      processed++;
      const ray = queue.shift();
      const hit = this.castRay(ray.x, ray.y, ray.dx, ray.dy);
      const segLen = Math.hypot(hit.x - ray.x, hit.y - ray.y);
      const endDist = ray.distFromSource + segLen;
      if (endDist > maxDist) {
        maxDist = endDist;
      }

      this.beamSegments.push({
        x1: ray.x,
        y1: ray.y,
        x2: hit.x,
        y2: hit.y,
        dx: ray.dx,
        dy: ray.dy,
        length: segLen,
        startDist: ray.distFromSource,
        endDist,
        intensity: ray.intensity,
        targetRef: hit.type === 'target' ? hit.target : null,
      });

      if (emitSparks && hit.type !== 'bounds' && this.beamReach >= endDist) {
        const sparkColor = hit.type === 'target' ? GAME_CONFIG.colors.emerald : level.beamColor;
        const count = hit.type === 'mirror' || hit.type === 'splitter' ? 2 : 1;
        this.particles.spawn(hit.x, hit.y, sparkColor, count, 65, 0.28);
      }

      if (ray.depth >= GAME_CONFIG.optics.maxBounces) {
        continue;
      }

      if (hit.type === 'mirror') {
        if (this.beamReach >= endDist) {
          hit.node.isEnergized = true;
        }
        const nx = Math.cos(hit.node.angle);
        const ny = Math.sin(hit.node.angle);
        const dot = ray.dx * nx + ray.dy * ny;
        if (Math.abs(dot) > 1e-4) {
          const rdx = ray.dx - 2 * dot * nx;
          const rdy = ray.dy - 2 * dot * ny;
          queue.push({
            x: hit.x + rdx * 1.5,
            y: hit.y + rdy * 1.5,
            dx: rdx,
            dy: rdy,
            depth: ray.depth + 1,
            distFromSource: endDist,
            intensity: ray.intensity * GAME_CONFIG.optics.mirrorReflectance,
          });
        }
      } else if (hit.type === 'splitter') {
        if (this.beamReach >= endDist) {
          if (!hit.node.wasEnergized) {
            this.sound.playSplitterActivate();
          }
          hit.node.isEnergized = true;
        }
        // Internal connector from hit point to prism center for seamless connected paths
        const toCenterLen = Math.hypot(hit.node.x - hit.x, hit.node.y - hit.y);
        if (toCenterLen > 0.5) {
          this.beamSegments.push({
            x1: hit.x,
            y1: hit.y,
            x2: hit.node.x,
            y2: hit.node.y,
            dx: (hit.node.x - hit.x) / toCenterLen,
            dy: (hit.node.y - hit.y) / toCenterLen,
            length: toCenterLen,
            startDist: endDist,
            endDist: endDist + toCenterLen,
            intensity: ray.intensity * 0.9,
            targetRef: null,
          });
        }

        const centerDist = endDist + toCenterLen;
        const spread = GAME_CONFIG.optics.splitterSpreadRad;
        const angles = [hit.node.angle - spread, hit.node.angle + spread];
        angles.forEach((ang) => {
          const sdx = Math.cos(ang);
          const sdy = Math.sin(ang);
          const startDist = GAME_CONFIG.optics.splitterRadius + 2;
          const exitX = hit.node.x + sdx * startDist;
          const exitY = hit.node.y + sdy * startDist;

          // Internal prism exit connector
          this.beamSegments.push({
            x1: hit.node.x,
            y1: hit.node.y,
            x2: exitX,
            y2: exitY,
            dx: sdx,
            dy: sdy,
            length: startDist,
            startDist: centerDist,
            endDist: centerDist + startDist,
            intensity: ray.intensity * GAME_CONFIG.optics.splitterTransmission,
            targetRef: null,
          });

          queue.push({
            x: exitX,
            y: exitY,
            dx: sdx,
            dy: sdy,
            depth: ray.depth + 1,
            distFromSource: centerDist + startDist,
            intensity: ray.intensity * GAME_CONFIG.optics.splitterTransmission,
          });
        });
      }
    }

    return maxDist;
  }

  castRay(ox, oy, dx, dy) {
    const { width, height } = GAME_CONFIG.canvas;
    const EPS = 0.5;
    let closest = {
      t: Infinity,
      x: ox + dx * 2000,
      y: oy + dy * 2000,
      type: 'bounds',
    };

    // 1. Canvas bounds
    if (dx > 1e-6) {
      const t = (width - ox) / dx;
      if (t > EPS && t < closest.t) closest = { t, x: width, y: oy + dy * t, type: 'bounds' };
    } else if (dx < -1e-6) {
      const t = (0 - ox) / dx;
      if (t > EPS && t < closest.t) closest = { t, x: 0, y: oy + dy * t, type: 'bounds' };
    }
    if (dy > 1e-6) {
      const t = (height - oy) / dy;
      if (t > EPS && t < closest.t) closest = { t, x: ox + dx * t, y: height, type: 'bounds' };
    } else if (dy < -1e-6) {
      const t = (0 - oy) / dy;
      if (t > EPS && t < closest.t) closest = { t, x: ox + dx * t, y: 0, type: 'bounds' };
    }

    // 2. Walls (AABB)
    const walls = this.activeLevel.walls;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const t = this.intersectRayAABB(ox, oy, dx, dy, w.x, w.y, w.w, w.h);
      if (t !== null && t > EPS && t < closest.t) {
        closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'wall' };
      }
    }

    // 3. Targets (Circles)
    const targets = this.activeLevel.targets;
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      const t = this.intersectRayCircle(ox, oy, dx, dy, target.x, target.y, target.radius);
      if (t !== null && t > EPS && t < closest.t) {
        closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'target', target };
      }
    }

    // 4. Optical Nodes (Mirrors & Splitters)
    const nodes = this.activeLevel.nodes;
    const half = GAME_CONFIG.optics.mirrorHalfLength;
    const splitterR = GAME_CONFIG.optics.splitterRadius;
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.type === 'mirror') {
        const tx = -Math.sin(node.angle);
        const ty = Math.cos(node.angle);
        const x1 = node.x - tx * half;
        const y1 = node.y - ty * half;
        const x2 = node.x + tx * half;
        const y2 = node.y + ty * half;
        const t = this.intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2);
        if (t !== null && t > EPS && t < closest.t) {
          closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'mirror', node };
        }
      } else if (node.type === 'splitter') {
        const t = this.intersectRayCircle(ox, oy, dx, dy, node.x, node.y, splitterR);
        if (t !== null && t > EPS && t < closest.t) {
          closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'splitter', node };
        }
      }
    }

    return closest;
  }

  intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-6) return null;

    const qpx = x1 - ox;
    const qpy = y1 - oy;
    const t = (qpx * sy - qpy * sx) / denom;
    const u = (qpx * dy - qpy * dx) / denom;
    if (t > 0 && u >= 0 && u <= 1) {
      return t;
    }
    return null;
  }

  intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtDisc = Math.sqrt(disc);
    const t1 = (-b - sqrtDisc) / 2;
    const t2 = (-b + sqrtDisc) / 2;
    if (t1 > 0) return t1;
    if (t2 > 0) return t2;
    return null;
  }

  intersectRayAABB(ox, oy, dx, dy, rx, ry, rw, rh) {
    let tmin = -Infinity;
    let tmax = Infinity;

    if (Math.abs(dx) > 1e-6) {
      const tx1 = (rx - ox) / dx;
      const tx2 = (rx + rw - ox) / dx;
      tmin = Math.max(tmin, Math.min(tx1, tx2));
      tmax = Math.min(tmax, Math.max(tx1, tx2));
    } else if (ox < rx || ox > rx + rw) {
      return null;
    }

    if (Math.abs(dy) > 1e-6) {
      const ty1 = (ry - oy) / dy;
      const ty2 = (ry + rh - oy) / dy;
      tmin = Math.max(tmin, Math.min(ty1, ty2));
      tmax = Math.min(tmax, Math.max(ty1, ty2));
    } else if (oy < ry || oy > ry + rh) {
      return null;
    }

    if (tmax >= Math.max(0, tmin)) {
      return tmin > 0 ? tmin : tmax > 0 ? tmax : null;
    }
    return null;
  }

  render() {
    const ctx = this.ctx;
    const { width, height, backgroundColor, gridSize } = GAME_CONFIG.canvas;
    const levelForTheme = this.activeLevel || LEVELS[this.selectedLevelIndex];
    const env = levelForTheme && levelForTheme.environment;

    if (env) {
      const gradKey = `${env.bgInner}|${env.bgOuter}`;
      if (this._cachedGradKey !== gradKey) {
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.45,
          40,
          width * 0.5,
          height * 0.5,
          width * 0.65
        );
        grad.addColorStop(0, env.bgInner);
        grad.addColorStop(1, env.bgOuter);
        this._cachedEnvGrad = grad;
        this._cachedGradKey = gradKey;
      }
      ctx.fillStyle = this._cachedEnvGrad;
    } else {
      ctx.fillStyle = backgroundColor;
    }
    ctx.fillRect(0, 0, width, height);

    if (env) {
      this.renderEnvironment(ctx, env, width, height);
    }
    this.renderGrid(ctx, width, height, gridSize, env ? env.gridColor : GAME_CONFIG.colors.grid);

    if (
      (this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE) &&
      this.activeLevel
    ) {
      this.renderLevelStage(ctx, this.activeLevel);
      if (this.transitionAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(4, 7, 14, ${this.transitionAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  renderEnvironment(ctx, env, width, height) {
    ctx.save();
    ctx.strokeStyle = env.accentColor;
    ctx.lineWidth = 1.5;

    if (env.motif === 'calibration-rings') {
      const pulse = Math.sin(this.elapsedTime * 1.4) * 5;
      [140, 230, 320].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, r + (idx % 2 === 0 ? pulse : -pulse), 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (env.motif === 'dual-prism-field') {
      const drift = (this.elapsedTime * 18) % 240;
      for (let x = 160 - drift; x < width; x += 240) {
        ctx.beginPath();
        ctx.moveTo(x, 120);
        ctx.lineTo(x + 90, 360);
        ctx.lineTo(x, 600);
        ctx.stroke();
      }
    } else if (env.motif === 'cascade-chevrons') {
      const drift = (this.elapsedTime * 24) % 220;
      for (let x = 200 + drift; x < width - 80; x += 220) {
        ctx.beginPath();
        ctx.moveTo(x - 40, 200);
        ctx.lineTo(x + 40, 360);
        ctx.lineTo(x - 40, 520);
        ctx.stroke();
      }
    } else if (env.motif === 'convergence-hex') {
      const r = 70 + Math.sin(this.elapsedTime * 1.6) * 3;
      for (let gx = 200; gx <= width - 200; gx += 220) {
        for (let gy = 180; gy <= height - 180; gy += 180) {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const px = gx + Math.cos(a) * r;
            const py = gy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
      }
    } else if (env.motif === 'singularity-vortex') {
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < 5; i++) {
        const r = 90 + i * 68;
        const rot = this.elapsedTime * (i % 2 === 0 ? 0.22 : -0.16) + i * 0.8;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.16)' : 'rgba(244, 63, 142, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, rot, rot + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(139, 92, 246, 0.1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 48 + Math.sin(this.elapsedTime * 2.5) * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderGrid(ctx, width, height, gridSize, gridColor = GAME_CONFIG.colors.grid) {
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= width; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  renderLevelStage(ctx, level) {
    const { emitter, targets, nodes, walls, beamColor } = level;

    // 1. Walls & Moving Shutters (with travel track rails)
    walls.forEach((wall) => {
      ctx.save();
      if (wall.moveAxis === 'y') {
        ctx.strokeStyle = 'rgba(244, 63, 142, 0.22)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(wall.x + wall.w * 0.5, wall.baseY - wall.moveRange);
        ctx.lineTo(wall.x + wall.w * 0.5, wall.baseY + wall.moveRange + wall.h);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (wall.moveAxis === 'x') {
        ctx.strokeStyle = 'rgba(244, 63, 142, 0.22)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(wall.baseX - wall.moveRange, wall.y + wall.h * 0.5);
        ctx.lineTo(wall.baseX + wall.moveRange + wall.w, wall.y + wall.h * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = wall.moveAxis ? 'rgba(244, 63, 142, 0.2)' : GAME_CONFIG.colors.wall;
      ctx.strokeStyle = wall.moveAxis ? GAME_CONFIG.colors.magenta : GAME_CONFIG.colors.wallBorder;
      ctx.lineWidth = 2;
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
      ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
      ctx.restore();
    });

    // 2. Raycasted Spectral Beams + Layered Additive Glow + Photon Orbs + Chevrons
    ctx.save();
    ctx.lineCap = 'round';
    this.beamSegments.forEach((seg) => {
      if (this.beamReach <= seg.startDist || seg.length <= 0.1) {
        return;
      }
      const frac = Math.min(1, (this.beamReach - seg.startDist) / seg.length);
      const ex = seg.x1 + (seg.x2 - seg.x1) * frac;
      const ey = seg.y1 + (seg.y2 - seg.y1) * frac;
      const visibleLen = seg.length * frac;
      const intensity = Math.max(0.35, seg.intensity || 1);

      // Fast additive multi-pass glow (avoids costly per-segment shadowBlur)
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.24 * intensity;
      ctx.strokeStyle = beamColor;
      ctx.lineWidth = 11 * intensity;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = 0.72 * intensity;
      ctx.lineWidth = 4.5 * intensity;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Inner bright core
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = intensity;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Traveling energy pulse dash
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 22]);
      ctx.lineDashOffset = -this.elapsedTime * 150;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      // Smooth photon orbs + directional chevrons along longer beam segments
      if (visibleLen >= 75) {
        const spacing = 95;
        const offset = (this.elapsedTime * 125) % spacing;
        const ang = Math.atan2(seg.dy, seg.dx);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        for (let d = 28 + offset; d < visibleLen - 16; d += spacing) {
          const cx = seg.x1 + seg.dx * d;
          const cy = seg.y1 + seg.dy * d;

          ctx.beginPath();
          ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(-6, -4);
          ctx.lineTo(1, 0);
          ctx.lineTo(-6, 4);
          ctx.stroke();
          ctx.restore();
        }
      }
    });
    ctx.restore();

    // 3. Emitter Node (with subtle pulsing source halo)
    const emitterPulse = 24 + Math.sin(this.elapsedTime * 3.5) * 3;
    ctx.save();
    ctx.translate(emitter.x, emitter.y);
    ctx.strokeStyle = beamColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, emitterPulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.rotate(emitter.angle);
    ctx.fillStyle = '#0b1120';
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = beamColor;
    ctx.beginPath();
    ctx.moveTo(10, -7);
    ctx.lineTo(24, 0);
    ctx.lineTo(10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Elemental Locks (Receptors)
    targets.forEach((target) => {
      const isLocked = target.charge >= 1;
      ctx.save();
      ctx.translate(target.x, target.y);

      // Outer containment ring
      ctx.strokeStyle = isLocked
        ? GAME_CONFIG.colors.emerald
        : target.isLit
          ? beamColor
          : 'rgba(142, 163, 199, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Four elemental lock clamps that close inward as charge increases
      const clampDist = target.radius + 7 - target.charge * 5;
      ctx.strokeStyle = isLocked ? GAME_CONFIG.colors.emerald : beamColor;
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(clampDist, -4);
        ctx.lineTo(clampDist - 4, 0);
        ctx.lineTo(clampDist, 4);
        ctx.stroke();
        ctx.restore();
      }

      // Rotating intake ring while charging
      if (target.isLit && !isLocked) {
        ctx.save();
        ctx.rotate(this.elapsedTime * 2.6);
        ctx.strokeStyle = beamColor;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, target.radius + 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Charge arc
      if (target.charge > 0) {
        ctx.strokeStyle = GAME_CONFIG.colors.emerald;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, target.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.charge);
        ctx.stroke();
      }

      // Core dot
      ctx.shadowBlur = 0;
      ctx.fillStyle = isLocked ? GAME_CONFIG.colors.emerald : beamColor;
      ctx.globalAlpha = target.isLit || isLocked ? 0.95 : 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      if (isLocked) {
        ctx.globalAlpha = 1;
        ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = GAME_CONFIG.colors.emerald;
        ctx.fillText('LOCKED', 0, target.radius + 20);
      } else if (target.charge > 0) {
        ctx.globalAlpha = 0.95;
        ctx.font = '600 10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = beamColor;
        ctx.fillText(`${Math.round(target.charge * 100)}%`, 0, target.radius + 20);
      }
      ctx.restore();
    });

    // 5. Interactive Optical Nodes (Mirrors & Splitters)
    nodes.forEach((node, idx) => {
      const isSelected = idx === this.selectedNodeIndex;
      const isHovered = idx === this.hoveredNodeIndex;

      ctx.save();
      ctx.translate(node.x, node.y);

      // Selection / Hover ring
      if (isSelected || isHovered) {
        ctx.strokeStyle = isSelected ? GAME_CONFIG.colors.cyan : 'rgba(238, 244, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.rotate(node.angle);

      if (node.type === 'mirror') {
        const half = GAME_CONFIG.optics.mirrorHalfLength;
        if (node.isEnergized) {
          ctx.strokeStyle = beamColor;
          ctx.globalAlpha = 0.38;
          ctx.lineWidth = 12;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -half);
          ctx.lineTo(0, half);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = node.isEnergized ? '#ffffff' : '#eef4ff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -half);
        ctx.lineTo(0, half);
        ctx.stroke();

        // Normal indicator tick
        ctx.strokeStyle = node.isEnergized ? beamColor : GAME_CONFIG.colors.cyan;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
      } else if (node.type === 'splitter') {
        const r = GAME_CONFIG.optics.splitterRadius;
        if (node.isEnergized) {
          ctx.strokeStyle = beamColor;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.lineTo(-r * 0.7, -r * 0.85);
          ctx.lineTo(-r * 0.7, r * 0.85);
          ctx.closePath();
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = node.isEnergized ? 'rgba(34, 211, 238, 0.28)' : 'rgba(34, 211, 238, 0.14)';
        ctx.strokeStyle = '#eef4ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(-r * 0.7, -r * 0.85);
        ctx.lineTo(-r * 0.7, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (node.isEnergized) {
          const innerScale = 0.45 + Math.sin(this.elapsedTime * 5) * 0.08;
          ctx.fillStyle = beamColor;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(r * innerScale, 0);
          ctx.lineTo(-r * 0.7 * innerScale, -r * 0.85 * innerScale);
          ctx.lineTo(-r * 0.7 * innerScale, r * 0.85 * innerScale);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Output direction prongs
        const spread = GAME_CONFIG.optics.splitterSpreadRad;
        ctx.strokeStyle = node.isEnergized ? beamColor : GAME_CONFIG.colors.amber;
        ctx.lineWidth = 2;
        [-spread, spread].forEach((ang) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10));
          ctx.stroke();
        });
      }

      ctx.restore();

      // Selected / Hovered node index & degree readout
      if (isSelected || isHovered) {
        ctx.save();
        ctx.translate(node.x, node.y);
        const deg = (((node.angle * 180) / Math.PI) % 360 + 360) % 360;
        const label = isSelected ? `#${idx + 1} • ${deg.toFixed(0)}°` : `#${idx + 1}`;
        ctx.font = '600 11px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? GAME_CONFIG.colors.cyan : GAME_CONFIG.colors.text;
        ctx.fillText(label, 0, -46);
        ctx.restore();
      }
    });

    // 6. Level 1 & Level 2 Onboarding Callouts
    if (level.id === 1 && !this.levelClearPending && this.state === GameState.PLAYING) {
      ctx.save();
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.fillText('LIGHT SOURCE', emitter.x, emitter.y + 42);
      if (nodes[0]) {
        ctx.fillText('DRAG OR A/D / E TO ROTATE (AIM 45°)', nodes[0].x, nodes[0].y + 56);
      }
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.8)';
        ctx.fillText('ELEMENTAL LOCK (CHARGE 100%)', targets[0].x, targets[0].y - 38);
      }
      ctx.restore();
    } else if (level.id === 2 && !this.levelClearPending && this.state === GameState.PLAYING) {
      ctx.save();
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244, 63, 142, 0.9)';
      if (nodes[0]) {
        ctx.fillText('SPLITTER #1 (AIM 0°)', nodes[0].x, nodes[0].y + 54);
      }
      if (nodes[1]) {
        ctx.fillText('MIRROR #2 (TAB / 2 TO SELECT)', nodes[1].x, nodes[1].y + 54);
      }
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK A', targets[0].x, targets[0].y - 36);
      }
      if (targets[1] && targets[1].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK B', targets[1].x, targets[1].y - 36);
      }
      ctx.restore();
    } else if (level.id === 3 && !this.levelClearPending && this.state === GameState.PLAYING) {
      ctx.save();
      // Subtle cascade path guide
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(emitter.x, emitter.y);
      ctx.lineTo(440, 560);
      ctx.lineTo(440, 160);
      ctx.lineTo(980, 160);
      ctx.lineTo(980, 540);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
      if (nodes[0]) ctx.fillText('MIRROR #1 (UP 45°)', nodes[0].x, nodes[0].y + 54);
      if (nodes[1]) ctx.fillText('MIRROR #2 (RIGHT 45°)', nodes[1].x, nodes[1].y - 54);
      if (nodes[2]) ctx.fillText('MIRROR #3 (DOWN 135°)', nodes[2].x, nodes[2].y - 54);
      ctx.fillStyle = 'rgba(244, 63, 142, 0.85)';
      ctx.fillText('SHUTTER', 752, 118);
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.8)';
        ctx.fillText('ELEMENTAL LOCK', targets[0].x, targets[0].y + 48);
      }
      ctx.restore();
    } else if (level.id === 4 && !this.levelClearPending && this.state === GameState.PLAYING) {
      ctx.save();
      // Subtle dual-branch convergence path guide
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(emitter.x, emitter.y);
      ctx.lineTo(380, 360);
      ctx.lineTo(660, 198);
      ctx.lineTo(1060, 210);
      ctx.moveTo(380, 360);
      ctx.lineTo(660, 522);
      ctx.lineTo(1060, 510);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(52, 211, 153, 0.9)';
      if (nodes[0]) ctx.fillText('SPLITTER #1 (0°)', nodes[0].x, nodes[0].y + 54);
      if (nodes[1]) ctx.fillText('MIRROR #2 (75°)', nodes[1].x, nodes[1].y - 54);
      if (nodes[2]) ctx.fillText('MIRROR #3 (285°)', nodes[2].x, nodes[2].y + 54);
      ctx.fillStyle = 'rgba(244, 63, 142, 0.85)';
      ctx.fillText('SHUTTER', 872, 118);
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK A', targets[0].x, targets[0].y - 36);
      }
      if (targets[1] && targets[1].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK B', targets[1].x, targets[1].y + 46);
      }
      ctx.restore();
    } else if (level.id === 5 && !this.levelClearPending && this.state === GameState.PLAYING) {
      ctx.save();
      // Subtle singularity optical route guide
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(emitter.x, emitter.y);
      ctx.lineTo(310, 360);
      ctx.lineTo(310, 170);
      ctx.lineTo(1100, 170);
      ctx.moveTo(310, 170);
      ctx.lineTo(524, 540);
      ctx.lineTo(1100, 540);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(34, 211, 238, 0.9)';
      if (nodes[0]) ctx.fillText('MIRROR #1 (45°)', nodes[0].x, nodes[0].y + 54);
      if (nodes[1]) ctx.fillText('SPLITTER #2 (30°)', nodes[1].x, nodes[1].y - 54);
      if (nodes[2]) ctx.fillText('MIRROR #3 (120°)', nodes[2].x, nodes[2].y + 54);
      ctx.fillStyle = 'rgba(244, 63, 142, 0.85)';
      ctx.fillText('SHUTTER A', 692, 118);
      ctx.fillText('SHUTTER B', 832, 682);
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK A', targets[0].x, targets[0].y - 36);
      }
      if (targets[1] && targets[1].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK B', targets[1].x, targets[1].y - 36);
      }
      ctx.restore();
    }

    // 7. Particles
    this.particles.render(ctx);

    // 8. Stage Header & Controls Legend
    ctx.save();
    ctx.fillStyle = GAME_CONFIG.colors.text;
    ctx.font = '700 22px "Segoe UI", sans-serif';
    ctx.fillText(`CHAMBER 0${level.id}: ${level.name.toUpperCase()}`, 48, 54);
    ctx.fillStyle = GAME_CONFIG.colors.muted;
    ctx.font = '15px "Segoe UI", sans-serif';
    ctx.fillText(level.subtitle, 48, 80);

    ctx.fillStyle = 'rgba(142, 163, 199, 0.75)';
    ctx.font = '13px "Cascadia Code", Consolas, monospace';
    ctx.fillText(
      'Drag / A-D / Wheel: rotate  •  Q/E: 15° step  •  Shift: fine  •  1-9 / Tab: select  •  P: pause  •  R: reset',
      48,
      GAME_CONFIG.canvas.height - 26
    );
    ctx.restore();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.hydraGame = new HydraSpectroscope();
});
