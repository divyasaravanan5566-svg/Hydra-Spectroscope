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
    filterTransmission: 0.92,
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
  filters: {
    red: {
      label: 'RED',
      beamColor: '#fb7185',
      fillColor: 'rgba(251, 113, 133, 0.22)',
      borderColor: '#fb7185',
    },
    green: {
      label: 'GRN',
      beamColor: '#34d399',
      fillColor: 'rgba(52, 211, 153, 0.22)',
      borderColor: '#34d399',
    },
    blue: {
      label: 'BLU',
      beamColor: '#60a5fa',
      fillColor: 'rgba(96, 165, 250, 0.22)',
      borderColor: '#60a5fa',
    },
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
    hint: 'Rotate Mirror #1 to deflect the horizontal cyan beam straight up into the upper elemental lock.',
    parMoves: 2,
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
    callouts: {
      nodeColor: 'rgba(34, 211, 238, 0.85)',
      emitterLabel: { text: 'LIGHT SOURCE', dy: 42 },
      nodeLabels: [{ text: 'DRAG OR A/D / E TO ROTATE (AIM 45°)', dy: 56 }],
      targetLabels: [{ text: 'ELEMENTAL LOCK (CHARGE 100%)', dy: -38 }],
    },
  },
  {
    id: 2,
    name: 'Dual Refraction',
    sector: 'SECTOR II • PRISM FOUNDRY',
    subtitle: 'Split the magenta beam and redirect the lower branch with the mirror to lock both cells.',
    hint: 'Aim Splitter #1 horizontally so its upper branch hits Lock A, then select Mirror #2 (Tab or 2) to bounce the lower branch into Lock B.',
    parMoves: 3,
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
    filters: [
      { x: 650, y: 215, w: 18, h: 80, color: 'red' },
      { x: 900, y: 470, w: 18, h: 80, color: 'blue' },
    ],
    callouts: {
      nodeColor: 'rgba(244, 63, 142, 0.9)',
      nodeLabels: [
        { text: 'SPLITTER #1 (AIM 0°)', dy: 54 },
        { text: 'MIRROR #2 (TAB / 2 TO SELECT)', dy: 54 },
      ],
      targetLabels: [
        { text: 'LOCK A', dy: -36 },
        { text: 'LOCK B', dy: -36 },
      ],
    },
  },
  {
    id: 3,
    name: 'Chromatic Cascade',
    sector: 'SECTOR III • SOLAR CONDUIT',
    subtitle: 'Route amber light through three mirrors and time the oscillating containment shutter.',
    hint: 'Form a U-shaped cascade across Mirrors #1, #2, and #3. Aim Mirror #3 downward so the lock charges whenever the shutter opens.',
    parMoves: 4,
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
    filters: [{ x: 940, y: 330, w: 80, h: 18, color: 'green' }],
    callouts: {
      guideColor: 'rgba(251, 191, 36, 0.16)',
      guidePaths: [
        [
          { x: 150, y: 560 },
          { x: 440, y: 560 },
          { x: 440, y: 160 },
          { x: 980, y: 160 },
          { x: 980, y: 540 },
        ],
      ],
      nodeColor: 'rgba(251, 191, 36, 0.9)',
      nodeLabels: [
        { text: 'MIRROR #1 (UP 45°)', dy: 54 },
        { text: 'MIRROR #2 (RIGHT 45°)', dy: -54 },
        { text: 'MIRROR #3 (DOWN 135°)', dy: -54 },
      ],
      targetLabels: [{ text: 'ELEMENTAL LOCK', dy: 48 }],
      labels: [{ text: 'SHUTTER', x: 752, y: 118, color: 'rgba(244, 63, 142, 0.85)' }],
    },
  },
  {
    id: 4,
    name: 'Hydra Convergence',
    sector: 'SECTOR IV • BIO-OPTIC VAULT',
    subtitle: 'Split the emerald beam across twin mirrors while clearing the upper rhythmic shutter.',
    hint: 'Level Splitter #1 so both branches reach Mirrors #2 and #3, then aim both outer mirrors horizontally toward Locks A and B.',
    parMoves: 4,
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
    filters: [
      { x: 930, y: 166, w: 18, h: 80, color: 'green' },
      { x: 930, y: 474, w: 18, h: 80, color: 'blue' },
    ],
    callouts: {
      guideColor: 'rgba(52, 211, 153, 0.16)',
      guidePaths: [
        [
          { x: 150, y: 360 },
          { x: 380, y: 360 },
          { x: 660, y: 198 },
          { x: 1060, y: 210 },
        ],
        [
          { x: 380, y: 360 },
          { x: 660, y: 522 },
          { x: 1060, y: 510 },
        ],
      ],
      nodeColor: 'rgba(52, 211, 153, 0.9)',
      nodeLabels: [
        { text: 'SPLITTER #1 (0°)', dy: 54 },
        { text: 'MIRROR #2 (75°)', dy: -54 },
        { text: 'MIRROR #3 (285°)', dy: 54 },
      ],
      targetLabels: [
        { text: 'LOCK A', dy: -36 },
        { text: 'LOCK B', dy: 46 },
      ],
      labels: [{ text: 'SHUTTER', x: 872, y: 118, color: 'rgba(244, 63, 142, 0.85)' }],
    },
  },
  {
    id: 5,
    name: 'Core Singularity',
    sector: 'SECTOR V • SINGULARITY CORE',
    subtitle: 'Align mirror, splitter, and secondary reflector to pierce synchronized dual shutters.',
    hint: 'Bounce the beam up from Mirror #1 into Splitter #2, then align Mirror #3 horizontally so both locks charge during the opposing shutter overlap.',
    parMoves: 4,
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
    filters: [
      { x: 900, y: 130, w: 18, h: 80, color: 'red' },
      { x: 960, y: 500, w: 18, h: 80, color: 'blue' },
    ],
    callouts: {
      guideColor: 'rgba(34, 211, 238, 0.16)',
      guidePaths: [
        [
          { x: 130, y: 360 },
          { x: 310, y: 360 },
          { x: 310, y: 170 },
          { x: 1100, y: 170 },
        ],
        [
          { x: 310, y: 170 },
          { x: 524, y: 540 },
          { x: 1100, y: 540 },
        ],
      ],
      nodeColor: 'rgba(34, 211, 238, 0.9)',
      nodeLabels: [
        { text: 'MIRROR #1 (45°)', dy: 54 },
        { text: 'SPLITTER #2 (30°)', dy: -54 },
        { text: 'MIRROR #3 (120°)', dy: 54 },
      ],
      targetLabels: [
        { text: 'LOCK A', dy: -36 },
        { text: 'LOCK B', dy: -36 },
      ],
      labels: [
        { text: 'SHUTTER A', x: 692, y: 118, color: 'rgba(244, 63, 142, 0.85)' },
        { text: 'SHUTTER B', x: 832, y: 682, color: 'rgba(244, 63, 142, 0.85)' },
      ],
    },
  },
];

const GameState = Object.freeze({
  LOADING: 'LOADING',
  TITLE: 'TITLE',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
});
