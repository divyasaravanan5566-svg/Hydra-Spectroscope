'use strict';

/**
 * Main game controller for HYDRA SPECTROSCOPE: manages state, DOM/input bindings, loop, and persistence.
 */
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
    this.motionBtn = document.getElementById('btn-motion');
    this.contrastBtn = document.getElementById('btn-contrast');
    this.hintBtn = document.getElementById('btn-hint');
    this.undoBtn = document.getElementById('btn-undo');
    this.hintPanel = document.getElementById('hint-panel');
    this.hintCloseBtn = document.getElementById('btn-hint-close');
    this.hintTextEl = document.getElementById('hint-text');
    this.pauseBtn = document.getElementById('btn-pause');
    this.menuBtn = document.getElementById('btn-menu');
    this.resetBtn = document.getElementById('btn-reset');

    this.completeScreen = document.getElementById('level-complete-screen');
    this.completeEyebrow = document.getElementById('complete-eyebrow');
    this.completeTitle = document.getElementById('complete-title');
    this.completeSubtitle = document.getElementById('complete-subtitle');
    this.completeStars = document.getElementById('complete-stars');
    this.completeTime = document.getElementById('complete-time');
    this.completeBest = document.getElementById('complete-best');
    this.completeMoves = document.getElementById('complete-moves');
    this.completeChamber = document.getElementById('complete-chamber');
    this.replayBtn = document.getElementById('btn-replay');
    this.nextLevelBtn = document.getElementById('btn-next-level');

    this.pauseScreen = document.getElementById('pause-screen');
    this.resumeBtn = document.getElementById('btn-resume');
    this.pauseRestartBtn = document.getElementById('btn-pause-restart');
    this.pauseMenuBtn = document.getElementById('btn-pause-menu');

    this.touchCcwBtn = document.getElementById('btn-touch-ccw');
    this.touchNextBtn = document.getElementById('btn-touch-next');
    this.touchCwBtn = document.getElementById('btn-touch-cw');

    this.hudLevel = document.getElementById('hud-level');
    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudTargets = document.getElementById('hud-targets');
    this.hudMoves = document.getElementById('hud-moves');
    this.levelPreviewDesc = document.getElementById('level-preview-desc');

    this.summaryChambers = document.getElementById('summary-chambers');
    this.summaryStars = document.getElementById('summary-stars');
    this.summaryPercent = document.getElementById('summary-percent');
    this.summaryProgressBar = document.getElementById('summary-progress-bar');
    this.resetProgressBtn = document.getElementById('btn-reset-progress');
    this.resetConfirmScreen = document.getElementById('reset-confirm-screen');
    this.resetCancelBtn = document.getElementById('btn-reset-cancel');
    this.resetConfirmBtn = document.getElementById('btn-reset-confirm');

    this.sandboxBtn = document.getElementById('btn-sandbox');
    this.sandboxToolbar = document.getElementById('sandbox-toolbar');
    this.sandboxStatusEl = document.getElementById('sandbox-status');
    this.sbRotateBtn = document.getElementById('btn-sb-rotate');
    this.sbDeleteBtn = document.getElementById('btn-sb-delete');
    this.sbNewBtn = document.getElementById('btn-sb-new');
    this.sbLoadBtn = document.getElementById('btn-sb-load');
    this.sbSaveBtn = document.getElementById('btn-sb-save');
    this.sbClearBtn = document.getElementById('btn-sb-clear');
    this.sbPlaytestBtn = document.getElementById('btn-sb-playtest');
    this.sbExitBtn = document.getElementById('btn-sb-exit');

    this.testSuiteBtn = document.getElementById('btn-test-suite');
    this.testSuiteScreen = document.getElementById('test-suite-screen');
    this.tsTotalEl = document.getElementById('ts-total');
    this.tsPassedEl = document.getElementById('ts-passed');
    this.tsFailedEl = document.getElementById('ts-failed');
    this.tsInconclusiveEl = document.getElementById('ts-inconclusive');
    this.tsRunAllBtn = document.getElementById('btn-ts-run-all');
    this.tsRerunFailedBtn = document.getElementById('btn-ts-rerun-failed');
    this.tsCloseBtn = document.getElementById('btn-ts-close');
    this.tsResultsEl = document.getElementById('ts-results');

    this.sound = new SoundEngine();
    this.particles = new ParticleSystem(GAME_CONFIG.engine.maxParticles);
    this.renderer = new StageRenderer(this.ctx);
    this.input = new InputManager(this.canvas, this);
    this.storage = new StorageManager(GAME_CONFIG.engine.storageKey, LEVELS);
    this.sandbox = new SandboxManager(this);
    this.testRunner = typeof HydraTestSuite !== 'undefined' ? HydraTestSuite.createRunner() : null;
    this.isPlaytestingCustom = false;

    this.state = GameState.LOADING;
    this.selectedLevelIndex = 0;
    this.completedLevels = new Set();
    this.bestTimes = {};
    this.bestStars = {};
    this.bestMoves = {};
    this._isResettingProgress = false;
    this.isResetConfirmOpen = false;

    this.elapsedTime = 0;
    this.levelTime = 0;
    this.lastTimestamp = 0;
    this.accumulator = 0;
    this.sparkCooldown = 0;

    // Active runtime level state
    this.activeLevel = null;
    this.selectedNodeIndex = 0;
    this.hoveredNodeIndex = -1;
    this.beamSegments = [];
    this.beamReach = 0;
    this.transitionAlpha = 0;
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.moves = 0;
    this.undoStack = [];
    this.hintVisible = false;
    this._isKeyRotating = false;
    this._lastHudKey = '';
    this.dpr = 1;
    this._resizeRaf = 0;
    this.highContrast = false;
    this.reducedMotionPref = null;
    this._motionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    this.loadProgress();
    this.initCanvas();
    this.buildLevelSelector();
    this.bindEvents();
    this.startLoadingSequence();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  loadProgress() {
    const data = this.storage.load();
    this.completedLevels = new Set(data.completedLevels);
    this.bestTimes = { ...data.bestTimes };
    this.bestStars = { ...data.bestStars };
    this.bestMoves = { ...data.bestMoves };

    const nextUnfinished = LEVELS.findIndex((l) => !this.completedLevels.has(l.id));
    if (nextUnfinished !== -1) {
      this.selectedLevelIndex = nextUnfinished;
    }

    this.sound.enabled = data.soundEnabled;
    if (this.soundBtn) {
      this.soundBtn.textContent = data.soundEnabled ? 'SFX: ON' : 'SFX: OFF';
      this.soundBtn.classList.toggle('is-muted', !data.soundEnabled);
    }

    this.sound.volume = data.soundVolume;
    if (this.volumeSlider) {
      this.volumeSlider.value = String(Math.round(this.sound.volume * 100));
    }

    this.reducedMotionPref = data.reducedMotion;
    this.applyReducedMotion();
    this.highContrast = Boolean(data.highContrast);
    this.applyHighContrast();
  }

  saveProgress() {
    this.storage.save({
      completedLevels: Array.from(this.completedLevels),
      bestTimes: this.bestTimes,
      bestStars: this.bestStars,
      bestMoves: this.bestMoves,
      soundEnabled: this.sound.enabled,
      soundVolume: this.sound.volume,
      reducedMotion: this.reducedMotionPref,
      highContrast: this.highContrast,
    });
  }

  applyHighContrast() {
    document.body.classList.toggle('high-contrast', this.highContrast);
    if (this.contrastBtn) {
      this.contrastBtn.textContent = this.highContrast ? 'COLOR: HC' : 'COLOR: STD';
      this.contrastBtn.classList.toggle('is-active', this.highContrast);
      this.contrastBtn.setAttribute('aria-pressed', String(this.highContrast));
    }
  }

  toggleHighContrast() {
    this.highContrast = !this.highContrast;
    this.applyHighContrast();
    this.sound.playMenuClick();
    this.saveProgress();
  }

  isReducedMotion() {
    if (typeof this.reducedMotionPref === 'boolean') {
      return this.reducedMotionPref;
    }
    return Boolean(this._motionQuery && this._motionQuery.matches);
  }

  applyReducedMotion() {
    const active = this.isReducedMotion();
    document.body.classList.toggle('reduced-motion', active);
    this.particles.setReducedMotion(active);
    if (this.motionBtn) {
      this.motionBtn.textContent = active ? 'MOTION: REDUCED' : 'MOTION: FULL';
      this.motionBtn.classList.toggle('is-active', active);
      this.motionBtn.setAttribute('aria-pressed', String(active));
    }
  }

  toggleReducedMotion() {
    this.reducedMotionPref = !this.isReducedMotion();
    this.applyReducedMotion();
    this.sound.playMenuClick();
    this.saveProgress();
  }

  calculateStars(moves, parMoves) {
    const par = Number.isFinite(parMoves) && parMoves > 0 ? parMoves : 1;
    if (moves <= par) return 3;
    if (moves <= par + 2) return 2;
    return 1;
  }

  renderStarsHtml(stars) {
    let html = '';
    for (let i = 1; i <= 3; i++) {
      html += `<span class="star${i <= stars ? ' is-earned' : ''}" aria-hidden="true">&#9733;</span>`;
    }
    return html;
  }

  initCanvas() {
    this.resizeCanvas();
  }

  resizeCanvas() {
    const maxDpr = GAME_CONFIG.canvas.maxDpr || 2;
    const dpr = Math.min(maxDpr, Math.max(1, window.devicePixelRatio || 1));
    const targetWidth = Math.round(GAME_CONFIG.canvas.width * dpr);
    const targetHeight = Math.round(GAME_CONFIG.canvas.height * dpr);

    if (this.canvas.width !== targetWidth || this.canvas.height !== targetHeight) {
      this.canvas.width = targetWidth;
      this.canvas.height = targetHeight;
    }
    this.dpr = dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  scheduleResize() {
    if (this._resizeRaf) return;
    this._resizeRaf = requestAnimationFrame(() => {
      this._resizeRaf = 0;
      this.resizeCanvas();
    });
  }

  buildLevelSelector() {
    this.levelSelectEl.innerHTML = '';

    LEVELS.forEach((level, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = index === this.selectedLevelIndex;
      const isCompleted = this.completedLevels.has(level.id);
      const isUnlocked =
        index === 0 || isCompleted || this.completedLevels.has(LEVELS[index - 1].id);
      const statusText = isCompleted ? 'COMPLETED' : isUnlocked ? 'UNLOCKED' : 'LOCKED';
      const statusClass = isCompleted ? 'is-completed' : isUnlocked ? 'is-unlocked' : 'is-locked';
      const best = this.bestTimes[level.id];
      const bestStar = this.bestStars[level.id] || 0;
      const bestMove = this.bestMoves[level.id];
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
        <span class="level-status ${statusClass}">${statusText}</span>
        ${bestStar > 0 ? `<span class="level-stars" aria-label="${bestStar} of 3 stars">${this.renderStarsHtml(bestStar)}</span>` : ''}
        ${typeof bestMove === 'number' && Number.isInteger(bestMove) ? `<span class="level-best-moves">BEST ${bestMove} MOVES</span>` : ''}
        ${typeof best === 'number' && Number.isFinite(best) ? `<span class="level-best">${best.toFixed(1)}s</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        this.sound.playSelect();
        this.selectLevel(index);
      });
      this.levelSelectEl.appendChild(btn);
    });

    this.updateProgressSummary();
    this.updateHud();
  }

  updateProgressSummary() {
    const totalChambers = LEVELS.length;
    const completedCount = this.completedLevels.size;
    const maxStars = totalChambers * 3;
    let totalStars = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      totalStars += this.bestStars[LEVELS[i].id] || 0;
    }
    const percent = totalChambers > 0 ? Math.round((completedCount / totalChambers) * 100) : 0;

    if (this.summaryChambers) {
      this.summaryChambers.textContent = `${completedCount} / ${totalChambers}`;
    }
    if (this.summaryStars) {
      this.summaryStars.innerHTML = `${totalStars} / ${maxStars} &#9733;`;
    }
    if (this.summaryPercent) {
      this.summaryPercent.textContent = `${percent}%`;
    }
    if (this.summaryProgressBar) {
      this.summaryProgressBar.style.width = `${percent}%`;
    }
    if (this.resetProgressBtn) {
      const hasProgress =
        completedCount > 0 ||
        Object.keys(this.bestTimes).length > 0 ||
        Object.keys(this.bestStars).length > 0 ||
        Object.keys(this.bestMoves).length > 0;
      this.resetProgressBtn.disabled = !hasProgress;
    }
  }

  openResetConfirm() {
    if (this.state !== GameState.TITLE || this.isResetConfirmOpen || this._isResettingProgress) {
      return;
    }
    if (this.resetProgressBtn && this.resetProgressBtn.disabled) {
      return;
    }
    this.isResetConfirmOpen = true;
    this.sound.playMenuClick();
    if (this.resetConfirmScreen) {
      this.resetConfirmScreen.classList.add('is-active');
      this.resetConfirmScreen.setAttribute('aria-hidden', 'false');
    }
    if (this.resetCancelBtn) {
      this.resetCancelBtn.focus();
    }
  }

  closeResetConfirm(playSound = true) {
    if (!this.isResetConfirmOpen) return;
    this.isResetConfirmOpen = false;
    if (playSound) {
      this.sound.playMenuClick();
    }
    if (this.resetConfirmScreen) {
      this.resetConfirmScreen.classList.remove('is-active');
      this.resetConfirmScreen.setAttribute('aria-hidden', 'true');
    }
    if (this.resetProgressBtn) {
      this.resetProgressBtn.focus();
    }
  }

  confirmResetProgress() {
    if (this._isResettingProgress || !this.isResetConfirmOpen) return;
    this._isResettingProgress = true;
    try {
      const nextState = this.storage.resetProgress();
      this.completedLevels = new Set(nextState.completedLevels);
      this.bestTimes = { ...nextState.bestTimes };
      this.bestStars = { ...nextState.bestStars };
      this.bestMoves = { ...nextState.bestMoves };
      this.selectedLevelIndex = 0;
      this.sound.playMenuClick();
      this.closeResetConfirm(false);
      this.buildLevelSelector();
    } finally {
      this._isResettingProgress = false;
    }
  }

  bindEvents() {
    this.startBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      this.startLevel(this.selectedLevelIndex);
    });
    if (this.sandboxBtn) {
      this.sandboxBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.openSandbox();
      });
    }
    if (this.testSuiteBtn) {
      this.testSuiteBtn.addEventListener('click', () => this.openTestSuite());
    }
    if (this.tsRunAllBtn) {
      this.tsRunAllBtn.addEventListener('click', () => this.runAllTests());
    }
    if (this.tsRerunFailedBtn) {
      this.tsRerunFailedBtn.addEventListener('click', () => this.runFailedTests());
    }
    if (this.tsCloseBtn) {
      this.tsCloseBtn.addEventListener('click', () => this.closeTestSuite(true));
    }
    if (this.sandboxToolbar) {
      const toolBtns = this.sandboxToolbar.querySelectorAll('[data-tool]');
      toolBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playSelect();
          this.sandbox.setTool(btn.dataset.tool);
        });
      });
    }
    if (this.sbRotateBtn) {
      this.sbRotateBtn.addEventListener('click', () => this.sandbox.rotateSelected(Math.PI / 12));
    }
    if (this.sbDeleteBtn) {
      this.sbDeleteBtn.addEventListener('click', () => this.sandbox.deleteSelected());
    }
    if (this.sbNewBtn) {
      this.sbNewBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.sandbox.newChamber();
      });
    }
    if (this.sbLoadBtn) {
      this.sbLoadBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.sandbox.loadChamber();
      });
    }
    if (this.sbSaveBtn) {
      this.sbSaveBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.sandbox.saveChamber();
      });
    }
    if (this.sbClearBtn) {
      this.sbClearBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.sandbox.clearChamber();
      });
    }
    if (this.sbPlaytestBtn) {
      this.sbPlaytestBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.playtestCustomChamber();
      });
    }
    if (this.sbExitBtn) {
      this.sbExitBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.showTitleScreen();
      });
    }
    if (this.resetProgressBtn) {
      this.resetProgressBtn.addEventListener('click', () => this.openResetConfirm());
    }
    if (this.resetCancelBtn) {
      this.resetCancelBtn.addEventListener('click', () => this.closeResetConfirm(true));
    }
    if (this.resetConfirmBtn) {
      this.resetConfirmBtn.addEventListener('click', () => this.confirmResetProgress());
    }
    this.soundBtn.addEventListener('click', () => this.toggleSound());
    if (this.volumeSlider) {
      this.volumeSlider.addEventListener('input', (event) => {
        const vol = Number(event.target.value) / 100;
        this.sound.setVolume(vol);
        this.saveProgress();
      });
    }
    if (this.motionBtn) {
      this.motionBtn.addEventListener('click', () => this.toggleReducedMotion());
    }
    if (this.contrastBtn) {
      this.contrastBtn.addEventListener('click', () => this.toggleHighContrast());
    }
    if (this._motionQuery && this._motionQuery.addEventListener) {
      this._motionQuery.addEventListener('change', () => {
        if (this.reducedMotionPref === null) {
          this.applyReducedMotion();
        }
      });
    }
    this.pauseBtn.addEventListener('click', () => this.togglePause());
    if (this.hintBtn) {
      this.hintBtn.addEventListener('click', () => this.toggleHint());
    }
    if (this.undoBtn) {
      this.undoBtn.addEventListener('click', () => this.undoLastMove());
    }
    if (this.hintCloseBtn) {
      this.hintCloseBtn.addEventListener('click', () => {
        this.sound.playMenuClick();
        this.setHintVisible(false);
      });
    }
    this.resumeBtn.addEventListener('click', () => this.resumeGame());
    this.pauseRestartBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      if (this.isPlaytestingCustom) {
        this.playtestCustomChamber();
      } else {
        this.startLevel(this.selectedLevelIndex);
      }
    });
    this.pauseMenuBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      if (this.isPlaytestingCustom) {
        this.openSandbox();
      } else {
        this.showTitleScreen();
      }
    });

    this.menuBtn.addEventListener('click', () => {
      if (
        this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE ||
        this.state === GameState.SANDBOX
      ) {
        this.sound.playMenuClick();
        if (this.isPlaytestingCustom && this.state !== GameState.SANDBOX) {
          this.openSandbox();
        } else {
          this.showTitleScreen();
        }
      }
    });
    this.resetBtn.addEventListener('click', () => {
      if (
        this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE
      ) {
        this.sound.playMenuClick();
        if (this.isPlaytestingCustom) {
          this.playtestCustomChamber();
        } else {
          this.startLevel(this.selectedLevelIndex);
        }
      }
    });
    this.replayBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      if (this.isPlaytestingCustom) {
        this.playtestCustomChamber();
      } else {
        this.startLevel(this.selectedLevelIndex);
      }
    });
    this.nextLevelBtn.addEventListener('click', () => {
      this.sound.playMenuClick();
      if (this.isPlaytestingCustom) {
        this.openSandbox();
      } else if (this.selectedLevelIndex < LEVELS.length - 1) {
        this.startLevel(this.selectedLevelIndex + 1);
      } else {
        this.showTitleScreen();
      }
    });

    if (this.touchCcwBtn) {
      this.touchCcwBtn.addEventListener('click', () => this.stepSelectedNode(-Math.PI / 12));
    }
    if (this.touchCwBtn) {
      this.touchCwBtn.addEventListener('click', () => this.stepSelectedNode(Math.PI / 12));
    }
    if (this.touchNextBtn) {
      this.touchNextBtn.addEventListener('click', () => this.selectNextNode(1));
    }

    window.addEventListener('resize', () => this.scheduleResize());
    window.addEventListener('orientationchange', () => this.scheduleResize());

    this.input.attach();
  }

  toggleSound() {
    const enabled = this.sound.toggle();
    this.soundBtn.textContent = enabled ? 'SFX: ON' : 'SFX: OFF';
    this.soundBtn.classList.toggle('is-muted', !enabled);
    this.saveProgress();
  }

  toggleHint() {
    if (this.state !== GameState.PLAYING || !this.activeLevel) return;
    this.sound.playMenuClick();
    this.setHintVisible(!this.hintVisible);
  }

  setHintVisible(visible) {
    this.hintVisible = Boolean(visible && this.activeLevel && this.state === GameState.PLAYING);
    if (this.hintPanel) {
      this.hintPanel.classList.toggle('is-active', this.hintVisible);
      this.hintPanel.setAttribute('aria-hidden', String(!this.hintVisible));
    }
    if (this.hintTextEl && this.activeLevel) {
      this.hintTextEl.textContent = this.activeLevel.hint || this.activeLevel.subtitle || '';
    }
    if (this.hintBtn) {
      this.hintBtn.classList.toggle('is-active', this.hintVisible);
      this.hintBtn.setAttribute('aria-expanded', String(this.hintVisible));
    }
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
    this.input.reset();
    this.pauseBtn.textContent = 'RESUME';
    this.pauseScreen.classList.add('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'false');
    this.sound.setAmbientMode('paused');
    this.sound.playPause();
    this.updateUndoButton();
    this.input.updateCursor();
  }

  resumeGame() {
    if (this.state !== GameState.PAUSED) return;
    this.state = GameState.PLAYING;
    this.pauseBtn.textContent = 'PAUSE';
    this.setHintVisible(false);
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.sound.setAmbientMode('playing');
    this.sound.playResume();
    this.updateUndoButton();
    this.input.updateCursor();
  }

  recordMove() {
    if (this.state !== GameState.PLAYING || !this.activeLevel || this.levelClearPending) {
      return;
    }
    this.moves++;
    this.updateHud();
  }

  stepSelectedNode(deltaAngle) {
    if (this.state !== GameState.PLAYING || !this.activeLevel || this.levelClearPending) {
      return;
    }
    const node = this.activeLevel.nodes[this.selectedNodeIndex];
    if (!node || node.rotatable === false) return;
    this.pushUndoState(this.selectedNodeIndex, node.angle);
    node.angle += deltaAngle;
    this.sound.playRotate(node.x);
    this.recordMove();
  }

  selectNextNode(dir = 1) {
    if (this.state !== GameState.PLAYING || !this.activeLevel) return;
    const count = this.activeLevel.nodes.length;
    for (let step = 1; step <= count; step++) {
      const candidate = (this.selectedNodeIndex + dir * step + count) % count;
      if (this.activeLevel.nodes[candidate].rotatable !== false) {
        this.selectedNodeIndex = candidate;
        this.sound.playSelect();
        break;
      }
    }
  }

  pushUndoState(nodeIndex, prevAngle) {
    if (this.state !== GameState.PLAYING || !this.activeLevel || this.levelClearPending) {
      return;
    }
    if (this.undoStack.length >= 100) {
      this.undoStack.shift();
    }
    this.undoStack.push({ nodeIndex, prevAngle });
    this.updateUndoButton();
  }

  undoLastMove() {
    if (
      this.state !== GameState.PLAYING ||
      !this.activeLevel ||
      this.levelClearPending ||
      this.undoStack.length === 0
    ) {
      return;
    }
    const entry = this.undoStack.pop();
    const node = this.activeLevel.nodes[entry.nodeIndex];
    if (node) {
      node.angle = entry.prevAngle;
      this.selectedNodeIndex = entry.nodeIndex;
      this._isKeyRotating = false;
      this.input.isDraggingNode = false;
      this.sound.playSelect();
      this.updateUndoButton();
    }
  }

  updateUndoButton() {
    if (!this.undoBtn) return;
    const canUndo =
      this.state === GameState.PLAYING &&
      Boolean(this.activeLevel) &&
      !this.levelClearPending &&
      this.undoStack.length > 0;
    this.undoBtn.disabled = !canUndo;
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
    const inSandbox = this.state === GameState.SANDBOX && this.activeLevel;
    const inChamber =
      this.activeLevel &&
      (this.state === GameState.PLAYING ||
        this.state === GameState.PAUSED ||
        this.state === GameState.LEVEL_COMPLETE);
    const level = (inChamber && this.isPlaytestingCustom) || inSandbox
      ? this.activeLevel
      : LEVELS[this.selectedLevelIndex];

    let litCount = 0;
    const totalTargets = inChamber || inSandbox ? this.activeLevel.targets.length : level.targets.length;
    if (inChamber || inSandbox) {
      const targets = this.activeLevel.targets;
      for (let i = 0; i < targets.length; i++) {
        if (targets[i].charge >= 1) litCount++;
      }
    }

    const parMoves = (inChamber ? this.activeLevel.parMoves : level.parMoves) || 1;
    const moves = inChamber ? this.moves : 0;

    const hudKey = `${level.id}|${litCount}/${totalTargets}|${moves}/${parMoves}|${inChamber ? 1 : 0}|${inSandbox ? 1 : 0}`;
    if (this._lastHudKey === hudKey) {
      return;
    }
    this._lastHudKey = hudKey;

    this.hudLevel.textContent =
      this.isPlaytestingCustom || inSandbox ? 'CUSTOM' : `${level.id} / ${GAME_CONFIG.totalLevels}`;
    this.hudLevelName.textContent = level.name;
    if (this.levelPreviewDesc) {
      this.levelPreviewDesc.textContent = `${level.sector} — ${level.subtitle}`;
    }
    this.hudTargets.innerHTML = `TARGETS <strong>${litCount} / ${totalTargets}</strong>`;
    if (this.hudMoves) {
      this.hudMoves.innerHTML = `MOVES <strong>${moves} / ${parMoves}</strong>`;
    }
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
    this.isPlaytestingCustom = false;
    this.input.reset();
    this.particles.clear();
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.undoStack = [];
    this.pauseBtn.textContent = 'PAUSE';
    this.updateUndoButton();
    this.setHintVisible(false);
    if (this.sandboxToolbar) {
      this.sandboxToolbar.classList.remove('is-active');
      this.sandboxToolbar.setAttribute('aria-hidden', 'true');
    }
    this.loadingScreen.classList.remove('is-active');
    this.loadingScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.titleScreen.classList.add('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'false');
    this.closeResetConfirm(false);
    this.closeTestSuite(false);
    this.sound.setAmbientMode('menu');
    this.buildLevelSelector();
    this.input.updateCursor();
  }

  startLevel(index) {
    this.isPlaytestingCustom = false;
    this.closeTestSuite(false);
    if (this.sandboxToolbar) {
      this.sandboxToolbar.classList.remove('is-active');
      this.sandboxToolbar.setAttribute('aria-hidden', 'true');
    }
    this.selectLevel(index);
    const blueprint = LEVELS[this.selectedLevelIndex];

    this.activeLevel = {
      id: blueprint.id,
      name: blueprint.name,
      sector: blueprint.sector,
      subtitle: blueprint.subtitle,
      hint: blueprint.hint || blueprint.subtitle || '',
      parMoves: blueprint.parMoves || 1,
      beamColor: blueprint.beamColor,
      environment: { ...blueprint.environment },
      callouts: blueprint.callouts || null,
      emitter: { ...blueprint.emitter },
      nodes: blueprint.nodes.map((n) => ({ ...n, isEnergized: false })),
      targets: blueprint.targets.map((t) => ({ ...t, charge: 0, isLit: false })),
      walls: blueprint.walls.map((w) => ({
        ...w,
        baseX: w.x,
        baseY: w.y,
      })),
      filters: Array.isArray(blueprint.filters)
        ? blueprint.filters.map((f) => ({ ...f, isEnergized: false }))
        : [],
    };

    this.selectedNodeIndex = 0;
    this.hoveredNodeIndex = -1;
    this.input.isDraggingNode = false;
    this.levelTime = 0;
    this.accumulator = 0;
    this.sparkCooldown = 0;
    this.beamSegments = [];
    this.beamReach = 0;
    this.transitionAlpha = this.isReducedMotion() ? 0 : 0.65;
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.moves = 0;
    this.undoStack = [];
    this.hintVisible = false;
    this._isKeyRotating = false;
    this.input.reset();
    this.particles.clear();
    this.state = GameState.PLAYING;
    this.pauseBtn.textContent = 'PAUSE';
    this.updateUndoButton();
    this.setHintVisible(false);

    this.titleScreen.classList.remove('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.sound.setAmbientMode('playing');
    this.sound.playLaserActivate(this.activeLevel.emitter.x);
    this.updateHud();
    this.input.updateCursor();
  }

  openSandbox() {
    this.isPlaytestingCustom = false;
    this.closeTestSuite(false);
    this.state = GameState.SANDBOX;
    this.input.reset();
    this.particles.clear();
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.undoStack = [];
    this.setHintVisible(false);
    this.updateUndoButton();

    this.titleScreen.classList.remove('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    if (this.sandboxToolbar) {
      this.sandboxToolbar.classList.add('is-active');
      this.sandboxToolbar.setAttribute('aria-hidden', 'false');
    }

    this.syncSandboxPreview();
    this.updateSandboxUI();
    this.sound.setAmbientMode('menu');
    this.updateHud();
    this.input.updateCursor();
  }

  setSandboxStatus(message) {
    if (this.sandboxStatusEl) {
      this.sandboxStatusEl.textContent = message;
    }
  }

  updateSandboxUI() {
    if (this.sandboxToolbar) {
      const toolBtns = this.sandboxToolbar.querySelectorAll('[data-tool]');
      toolBtns.forEach((btn) => {
        const active = btn.dataset.tool === this.sandbox.activeTool;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }
    const sel = this.sandbox.getSelectedObject();
    const canRotate = Boolean(
      sel &&
        (this.sandbox.selectedItem.kind === 'emitter' ||
          this.sandbox.selectedItem.kind === 'node')
    );
    const canDelete = Boolean(sel && this.sandbox.selectedItem.kind !== 'emitter');
    if (this.sbRotateBtn) {
      this.sbRotateBtn.disabled = !canRotate;
    }
    if (this.sbDeleteBtn) {
      this.sbDeleteBtn.disabled = !canDelete;
    }
  }

  syncSandboxPreview() {
    const bp = this.sandbox.blueprint;
    this.activeLevel = this.sandbox.cloneBlueprint(bp);
    this.beamSegments = [];
    if (this.activeLevel) {
      const trace = OpticsEngine.traceBeams(this.activeLevel, Infinity, (target) => {
        target.isLit = true;
        target.charge = 1;
      });
      this.beamSegments = trace.segments;
      this.beamReach = trace.maxDist;
    }
    this.updateHud();
  }

  playtestCustomChamber() {
    const bp = this.sandbox.blueprint;
    if (!bp.targets || bp.targets.length === 0) {
      this.setSandboxStatus('Add at least one Target aperture before playtesting.');
      return;
    }

    this.isPlaytestingCustom = true;
    if (this.sandboxToolbar) {
      this.sandboxToolbar.classList.remove('is-active');
      this.sandboxToolbar.setAttribute('aria-hidden', 'true');
    }

    this.activeLevel = this.sandbox.cloneBlueprint(bp);
    this.selectedNodeIndex = 0;
    this.hoveredNodeIndex = -1;
    this.input.isDraggingNode = false;
    this.levelTime = 0;
    this.accumulator = 0;
    this.sparkCooldown = 0;
    this.beamSegments = [];
    this.beamReach = 0;
    this.transitionAlpha = this.isReducedMotion() ? 0 : 0.65;
    this.levelClearPending = false;
    this.levelClearTimer = 0;
    this.moves = 0;
    this.undoStack = [];
    this.hintVisible = false;
    this._isKeyRotating = false;
    this.input.reset();
    this.particles.clear();
    this.state = GameState.PLAYING;
    this.pauseBtn.textContent = 'PAUSE';
    this.updateUndoButton();
    this.setHintVisible(false);

    this.titleScreen.classList.remove('is-active');
    this.titleScreen.setAttribute('aria-hidden', 'true');
    this.completeScreen.classList.remove('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'true');
    this.pauseScreen.classList.remove('is-active');
    this.pauseScreen.setAttribute('aria-hidden', 'true');
    this.sound.setAmbientMode('playing');
    this.sound.playLaserActivate(this.activeLevel.emitter.x);
    this.updateHud();
    this.input.updateCursor();
  }

  completeCurrentLevel() {
    this.state = GameState.LEVEL_COMPLETE;
    this.setHintVisible(false);
    this.input.isDraggingNode = false;

    const earnedStars = this.calculateStars(this.moves, this.activeLevel.parMoves);

    if (this.isPlaytestingCustom) {
      this.sound.setAmbientMode('complete');
      this.sound.playLevelComplete();
      this.completeEyebrow.textContent = 'CUSTOM CHAMBER STABILIZED';
      this.completeTitle.textContent = 'PLAYTEST CLEAR';
      this.completeSubtitle.textContent =
        'Your custom optical chamber reached full resonance. Return to the editor or replay.';
      if (this.completeStars) {
        this.completeStars.innerHTML = this.renderStarsHtml(earnedStars);
        this.completeStars.setAttribute('aria-label', `${earnedStars} of 3 stars earned`);
      }
      this.completeTime.textContent = `${this.levelTime.toFixed(1)}s`;
      if (this.completeBest) {
        this.completeBest.textContent = '--';
      }
      if (this.completeMoves) {
        this.completeMoves.textContent = `${this.moves} / ${this.activeLevel.parMoves}`;
      }
      this.completeChamber.textContent = 'CUSTOM';
      this.nextLevelBtn.textContent = 'BACK TO EDITOR';

      this.completeScreen.classList.add('is-active');
      this.completeScreen.setAttribute('aria-hidden', 'false');
      this.updateHud();
      this.input.updateCursor();
      return;
    }

    this.completedLevels.add(this.activeLevel.id);

    const prevBest = this.bestTimes[this.activeLevel.id];
    if (typeof prevBest !== 'number' || this.levelTime < prevBest) {
      this.bestTimes[this.activeLevel.id] = this.levelTime;
    }

    const prevStars = this.bestStars[this.activeLevel.id] || 0;
    if (earnedStars > prevStars) {
      this.bestStars[this.activeLevel.id] = earnedStars;
    }

    const prevMoves = this.bestMoves[this.activeLevel.id];
    if (typeof prevMoves !== 'number' || this.moves < prevMoves) {
      this.bestMoves[this.activeLevel.id] = this.moves;
    }
    this.saveProgress();
    this.sound.setAmbientMode('complete');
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
      ? 'Full spectral resonance achieved across all eight containment chambers.'
      : `Chamber "${this.activeLevel.name}" stabilized. Proceed to the next optical array.`;
    if (this.completeStars) {
      this.completeStars.innerHTML = this.renderStarsHtml(earnedStars);
      this.completeStars.setAttribute('aria-label', `${earnedStars} of 3 stars earned`);
    }
    this.completeTime.textContent = `${this.levelTime.toFixed(1)}s`;
    if (this.completeBest) {
      this.completeBest.textContent = `${this.bestTimes[this.activeLevel.id].toFixed(1)}s`;
    }
    if (this.completeMoves) {
      this.completeMoves.textContent = `${this.moves} / ${this.activeLevel.parMoves}`;
    }
    this.completeChamber.textContent = `${this.activeLevel.id} / ${GAME_CONFIG.totalLevels}`;
    this.nextLevelBtn.textContent = isFinal ? 'RETURN TO MENU' : 'NEXT CHAMBER';

    this.completeScreen.classList.add('is-active');
    this.completeScreen.setAttribute('aria-hidden', 'false');
    this.updateHud();
    this.input.updateCursor();
  }

  openTestSuite() {
    if (this.state !== GameState.TITLE || !this.testSuiteScreen) return;
    this.sound.playMenuClick();
    this.testSuiteScreen.classList.add('is-active');
    this.testSuiteScreen.setAttribute('aria-hidden', 'false');
    if (this.tsRunAllBtn) {
      this.tsRunAllBtn.focus();
    }
  }

  closeTestSuite(playSound = true) {
    if (!this.testSuiteScreen) return;
    const wasOpen = this.testSuiteScreen.classList.contains('is-active');
    if (!wasOpen) return;
    if (playSound) {
      this.sound.playMenuClick();
    }
    this.testSuiteScreen.classList.remove('is-active');
    this.testSuiteScreen.setAttribute('aria-hidden', 'true');
    if (playSound && this.testSuiteBtn) {
      this.testSuiteBtn.focus();
    }
  }

  runAllTests() {
    if (!this.testRunner) return;
    this.sound.playMenuClick();
    const summary = this.testRunner.runAll();
    this.renderTestSummary(summary);
  }

  runFailedTests() {
    if (!this.testRunner) return;
    this.sound.playMenuClick();
    const summary = this.testRunner.runFailed();
    this.renderTestSummary(summary);
  }

  renderTestSummary(summary) {
    if (this.tsTotalEl) this.tsTotalEl.textContent = String(summary.total);
    if (this.tsPassedEl) this.tsPassedEl.textContent = String(summary.passed);
    if (this.tsFailedEl) this.tsFailedEl.textContent = String(summary.failed);
    if (this.tsInconclusiveEl) this.tsInconclusiveEl.textContent = String(summary.inconclusive);
    if (this.tsRerunFailedBtn) {
      this.tsRerunFailedBtn.disabled = summary.failed === 0 && summary.inconclusive === 0;
    }
    if (!this.tsResultsEl) return;

    const escapeHtml = (str) =>
      String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    this.tsResultsEl.innerHTML = summary.results
      .map((item) => {
        const badgeClass =
          item.status === 'pass'
            ? 'is-pass'
            : item.status === 'inconclusive'
              ? 'is-inconclusive'
              : 'is-fail';
        const statusLabel =
          item.status === 'pass'
            ? 'PASS'
            : item.status === 'inconclusive'
              ? 'INCONCLUSIVE'
              : 'FAIL';
        return `
          <div class="ts-item">
            <span class="ts-cat">${escapeHtml(item.category)}</span>
            <span class="ts-badge ${badgeClass}">${statusLabel}</span>
            <span class="ts-name">${escapeHtml(item.name)}</span>
            <span class="ts-time">${item.durationMs.toFixed(1)}ms</span>
            <span class="ts-detail ${badgeClass}">${escapeHtml(item.detail)}</span>
          </div>
        `;
      })
      .join('');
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

    this.renderer.render({
      dpr: this.dpr,
      reducedMotion: this.isReducedMotion(),
      highContrast: this.highContrast,
      gameState: this.state,
      selectedLevelIndex: this.selectedLevelIndex,
      activeLevel: this.activeLevel,
      elapsedTime: this.elapsedTime,
      transitionAlpha: this.transitionAlpha,
      beamSegments: this.beamSegments,
      beamReach: this.beamReach,
      selectedNodeIndex: this.selectedNodeIndex,
      hoveredNodeIndex: this.hoveredNodeIndex,
      sandboxSelected: this.sandbox ? this.sandbox.selectedItem : null,
      levelClearPending: this.levelClearPending,
      particles: this.particles,
    });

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

    const node = this.activeLevel.nodes[this.selectedNodeIndex];
    if (node && node.rotatable !== false) {
      const rotDir = this.input.getRotationDirection();
      if (rotDir !== 0) {
        if (!this._isKeyRotating) {
          this._isKeyRotating = true;
          this.pushUndoState(this.selectedNodeIndex, node.angle);
          this.recordMove();
        }
        const fine = this.input.isFineAim() ? GAME_CONFIG.optics.fineRotateMultiplier : 1;
        const speed = GAME_CONFIG.optics.rotateSpeedRad * fine;
        node.angle += rotDir * speed * dt;
        this.sound.playRotate(node.x);
      } else {
        this._isKeyRotating = false;
      }
    } else {
      this._isKeyRotating = false;
    }

    this.activeLevel.walls.forEach((wall) => {
      if (wall.moveAxis === 'y') {
        wall.y =
          wall.baseY + Math.sin(this.levelTime * wall.moveSpeed + (wall.movePhase || 0)) * wall.moveRange;
      } else if (wall.moveAxis === 'x') {
        wall.x =
          wall.baseX + Math.sin(this.levelTime * wall.moveSpeed + (wall.movePhase || 0)) * wall.moveRange;
      }
    });

    const emitSparks = this.sparkCooldown <= 0;
    if (emitSparks) {
      this.sparkCooldown = 0.08;
    }

    const { segments, maxDist } = OpticsEngine.traceBeams(this.activeLevel, this.beamReach, {
      emitSparks,
      onSpark: (x, y, color, count) => this.particles.spawn(x, y, color, count, 65, 0.28),
      onSplitterActivate: (x) => this.sound.playSplitterActivate(x),
      onFilterActivate: (x, color) => this.sound.playFilterActivate(x, color),
      onRelayActivate: (x) => this.sound.playRelayActivate(x),
      onAmplifierActivate: (x) => this.sound.playAmplifierActivate(x),
    });
    this.beamSegments = segments;

    if (this.beamReach < maxDist) {
      this.beamReach = Math.min(maxDist, this.beamReach + GAME_CONFIG.optics.propagationSpeed * dt);
    } else {
      this.beamReach = maxDist;
    }

    this.beamSegments.forEach((seg) => {
      if (seg.targetRef && this.beamReach >= seg.endDist) {
        seg.targetRef.isLit = true;
      }
    });

    let allCharged = true;
    this.activeLevel.targets.forEach((target) => {
      const wasLocked = target.charge >= 1;
      if (target.isLit) {
        target.charge = Math.min(1, target.charge + GAME_CONFIG.optics.targetChargeRate * dt);
        if (target.charge < 1) {
          this.sound.playChargeTick(target.charge, target.x);
        }
      } else {
        target.charge = Math.max(0, target.charge - GAME_CONFIG.optics.targetDecayRate * dt);
      }
      if (!wasLocked && target.charge >= 1) {
        this.sound.playTargetLock(target.x);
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
}

window.addEventListener('DOMContentLoaded', () => {
  window.hydraGame = new HydraSpectroscope();
});
