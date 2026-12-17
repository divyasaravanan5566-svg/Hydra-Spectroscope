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
