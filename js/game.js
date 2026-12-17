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
    this.renderer = new StageRenderer(this.ctx);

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
    this._lastHudKey = '';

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

    this.activeLevel = {
      id: blueprint.id,
      name: blueprint.name,
      sector: blueprint.sector,
      subtitle: blueprint.subtitle,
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

    this.renderer.render({
      gameState: this.state,
      selectedLevelIndex: this.selectedLevelIndex,
      activeLevel: this.activeLevel,
      elapsedTime: this.elapsedTime,
      transitionAlpha: this.transitionAlpha,
      beamSegments: this.beamSegments,
      beamReach: this.beamReach,
      selectedNodeIndex: this.selectedNodeIndex,
      hoveredNodeIndex: this.hoveredNodeIndex,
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
      onSplitterActivate: () => this.sound.playSplitterActivate(),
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
}

window.addEventListener('DOMContentLoaded', () => {
  window.hydraGame = new HydraSpectroscope();
});
