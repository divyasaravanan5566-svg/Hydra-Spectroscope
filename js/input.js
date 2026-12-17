'use strict';

/**
 * Centralized keyboard, mouse, pointer, and wheel input manager for HYDRA SPECTROSCOPE.
 */
class InputManager {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;

    this.keys = new Set();
    this.isDraggingNode = false;
    this.activePointerId = null;
    this.dragAngleOffset = 0;
    this.dragStartAngle = 0;
    this.dragMoved = false;
    this._lastWheelMoveAt = 0;
    this._lastWheelNodeIdx = -1;
    this._attached = false;

    this._onKeyDown = (event) => this.handleKeyDown(event);
    this._onKeyUp = (event) => this.keys.delete(event.code);
    this._onBlur = () => {
      this.reset();
      this.updateCursor();
    };
    this._onPointerDown = (event) => this.handlePointerDown(event);
    this._onPointerMove = (event) => this.handlePointerMove(event);
    this._onPointerUp = (event) => this.handlePointerUp(event);
    this._onWheel = (event) => this.handleWheel(event);
  }

  attach() {
    if (this._attached) return;
    this._attached = true;

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  destroy() {
    if (!this._attached) return;
    this._attached = false;

    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);

    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }

  reset() {
    this.keys.clear();
    this.isDraggingNode = false;
    this.activePointerId = null;
    this.dragMoved = false;
    this._lastWheelMoveAt = 0;
    this._lastWheelNodeIdx = -1;
  }

  isFineAim() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  getRotationDirection() {
    let dir = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dir -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dir += 1;
    return dir;
  }

  updateCursor() {
    const game = this.game;
    if (game.state === GameState.SANDBOX) {
      this.canvas.style.cursor = game.sandbox.activeTool === 'select' ? 'grab' : 'crosshair';
      return;
    }
    if (game.state !== GameState.PLAYING) {
      this.canvas.style.cursor = 'default';
      return;
    }
    if (this.isDraggingNode) {
      this.canvas.style.cursor = 'grabbing';
    } else if (game.hoveredNodeIndex !== -1) {
      this.canvas.style.cursor = 'grab';
    } else {
      this.canvas.style.cursor = 'crosshair';
    }
  }

  getCanvasCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    const logicalWidth = GAME_CONFIG.canvas.width;
    const logicalHeight = GAME_CONFIG.canvas.height;
    const scaleX = rect.width ? logicalWidth / rect.width : 1;
    const scaleY = rect.height ? logicalHeight / rect.height : 1;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  findNodeAt(x, y, hitRadius = 38) {
    const level = this.game.activeLevel;
    if (!level) return -1;
    for (let i = 0; i < level.nodes.length; i++) {
      const node = level.nodes[i];
      if (node.rotatable === false) continue;
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return i;
      }
    }
    return -1;
  }

  handleKeyDown(event) {
    const game = this.game;
    this.keys.add(event.code);

    if (event.key === 'm' || event.key === 'M') {
      if (!event.repeat) game.toggleSound();
      return;
    }

    if (event.key === 'Enter') {
      if (event.repeat) return;
      if (game.state === GameState.TITLE && !game.isResetConfirmOpen) {
        event.preventDefault();
        game.startLevel(game.selectedLevelIndex);
      } else if (game.state === GameState.LEVEL_COMPLETE) {
        event.preventDefault();
        game.nextLevelBtn.click();
      }
      return;
    }

    if (event.key === 'p' || event.key === 'P') {
      if (!event.repeat && (game.state === GameState.PLAYING || game.state === GameState.PAUSED)) {
        game.togglePause();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (event.repeat) return;
      if (game.state === GameState.TITLE && game.isResetConfirmOpen) {
        game.closeResetConfirm(true);
        return;
      }
      if (
        game.state === GameState.TITLE &&
        game.testSuiteScreen &&
        game.testSuiteScreen.classList.contains('is-active')
      ) {
        game.closeTestSuite(true);
        return;
      }
      if (
        game.state === GameState.PLAYING ||
        game.state === GameState.PAUSED ||
        game.state === GameState.LEVEL_COMPLETE
      ) {
        game.showTitleScreen();
      }
      return;
    }

    if (
      event.key === 'Escape' &&
      game.state === GameState.SANDBOX
    ) {
      if (!event.repeat) game.showTitleScreen();
      return;
    }

    if (game.state === GameState.SANDBOX) {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        if (!event.repeat) game.sandbox.deleteSelected();
      } else if (event.code === 'KeyQ' || event.code === 'KeyE') {
        const step = event.shiftKey ? Math.PI / 36 : Math.PI / 12;
        game.sandbox.rotateSelected(event.code === 'KeyE' ? step : -step);
      } else if (event.key === 'r' || event.key === 'R') {
        if (!event.repeat) game.sandbox.rotateSelected(Math.PI / 12);
      }
      return;
    }

    if (game.state !== GameState.PLAYING || !game.activeLevel) {
      return;
    }

    if ((event.ctrlKey || event.metaKey) && (event.key === 'z' || event.key === 'Z')) {
      event.preventDefault();
      if (!event.repeat) game.undoLastMove();
      return;
    }

    if (event.key === 'r' || event.key === 'R') {
      if (!event.repeat) game.startLevel(game.selectedLevelIndex);
    } else if (event.key === 'h' || event.key === 'H') {
      if (!event.repeat) game.toggleHint();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      const count = game.activeLevel.nodes.length;
      if (count > 0) {
        const dir = event.shiftKey ? -1 : 1;
        for (let step = 1; step <= count; step++) {
          const candidate = (game.selectedNodeIndex + dir * step + count) % count;
          if (game.activeLevel.nodes[candidate].rotatable !== false) {
            game.selectedNodeIndex = candidate;
            game.sound.playSelect();
            break;
          }
        }
      }
    } else if (event.code === 'KeyQ' || event.code === 'KeyE') {
      const node = game.activeLevel.nodes[game.selectedNodeIndex];
      if (node && node.rotatable !== false) {
        game.pushUndoState(game.selectedNodeIndex, node.angle);
        const step = event.shiftKey ? Math.PI / 36 : Math.PI / 12;
        node.angle += event.code === 'KeyE' ? step : -step;
        game.sound.playRotate(node.x);
        game.recordMove();
      }
    } else if (event.key >= '1' && event.key <= '9') {
      if (event.repeat) return;
      const idx = Number(event.key) - 1;
      if (idx < game.activeLevel.nodes.length && game.activeLevel.nodes[idx].rotatable !== false) {
        game.selectedNodeIndex = idx;
        game.sound.playSelect();
      }
    }
  }

  handlePointerDown(event) {
    const game = this.game;
    if (game.state === GameState.SANDBOX) {
      game.sound.unlock();
      const pos = this.getCanvasCoords(event);
      game.sandbox.handlePointerDown(pos);
      if (this.canvas.setPointerCapture) {
        try {
          this.canvas.setPointerCapture(event.pointerId);
        } catch {
          // Ignore
        }
      }
      return;
    }
    if (game.state !== GameState.PLAYING || !game.activeLevel) return;
    if (this.isDraggingNode && this.activePointerId !== null && event.pointerId !== this.activePointerId) {
      return;
    }
    game.sound.unlock();
    const pos = this.getCanvasCoords(event);
    const hitRadius = event.pointerType === 'touch' ? 56 : 38;
    const hitIdx = this.findNodeAt(pos.x, pos.y, hitRadius);
    if (hitIdx !== -1) {
      if (game.selectedNodeIndex !== hitIdx) {
        game.sound.playSelect();
      }
      game.selectedNodeIndex = hitIdx;
      this.isDraggingNode = true;
      this.activePointerId = event.pointerId;
      const node = game.activeLevel.nodes[hitIdx];
      this.dragStartAngle = node.angle;
      this.dragMoved = false;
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
      this.updateCursor();
    }
  }

  handlePointerMove(event) {
    const game = this.game;
    if (game.state === GameState.SANDBOX) {
      const pos = this.getCanvasCoords(event);
      game.sandbox.handlePointerMove(pos);
      return;
    }
    if (game.state !== GameState.PLAYING || !game.activeLevel) return;
    const pos = this.getCanvasCoords(event);
    if (event.pointerType !== 'touch') {
      game.hoveredNodeIndex = this.findNodeAt(pos.x, pos.y);
    }

    if (this.isDraggingNode && (this.activePointerId === null || event.pointerId === this.activePointerId)) {
      const node = game.activeLevel.nodes[game.selectedNodeIndex];
      if (node) {
        const dx = pos.x - node.x;
        const dy = pos.y - node.y;
        if (dx * dx + dy * dy >= 64) {
          const pointerAngle = Math.atan2(dy, dx);
          const nextAngle = pointerAngle + this.dragAngleOffset;
          if (Math.abs(nextAngle - node.angle) > 0.015) {
            game.sound.playRotate(node.x);
          }
          if (!this.dragMoved && Math.abs(nextAngle - this.dragStartAngle) > 0.002) {
            this.dragMoved = true;
            game.pushUndoState(game.selectedNodeIndex, this.dragStartAngle);
            game.recordMove();
          }
          node.angle = nextAngle;
        }
      }
    }
    this.updateCursor();
  }

  handlePointerUp(event) {
    if (this.game.state === GameState.SANDBOX) {
      this.game.sandbox.handlePointerUp();
      if (event && this.canvas.releasePointerCapture) {
        try {
          if (this.canvas.hasPointerCapture(event.pointerId)) {
            this.canvas.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore
        }
      }
      return;
    }
    if (event && event.pointerType === 'touch') {
      this.game.hoveredNodeIndex = -1;
    }
    if (this.isDraggingNode && (!event || this.activePointerId === null || event.pointerId === this.activePointerId)) {
      this.isDraggingNode = false;
      this.activePointerId = null;
      if (event && this.canvas.releasePointerCapture) {
        try {
          if (this.canvas.hasPointerCapture(event.pointerId)) {
            this.canvas.releasePointerCapture(event.pointerId);
          }
        } catch {
          // Ignore if pointer capture is unsupported
        }
      }
      this.updateCursor();
    }
  }

  handleWheel(event) {
    const game = this.game;
    if (game.state === GameState.SANDBOX) {
      event.preventDefault();
      if (!Number.isFinite(event.deltaY) || event.deltaY === 0) return;
      const step = event.shiftKey ? 0.015 : 0.06;
      game.sandbox.rotateSelected(Math.sign(event.deltaY) * step);
      return;
    }
    if (game.state !== GameState.PLAYING || !game.activeLevel) return;
    event.preventDefault();
    if (!Number.isFinite(event.deltaY) || event.deltaY === 0) return;

    const targetIdx =
      game.hoveredNodeIndex !== -1 ? game.hoveredNodeIndex : game.selectedNodeIndex;
    const node = game.activeLevel.nodes[targetIdx];
    if (!node || node.rotatable === false) return;
    const now = performance.now();
    if (now - this._lastWheelMoveAt > 300 || this._lastWheelNodeIdx !== targetIdx) {
      game.pushUndoState(targetIdx, node.angle);
      game.recordMove();
    }
    const step = event.shiftKey ? 0.015 : 0.06;
    node.angle += Math.sign(event.deltaY) * step;
    game.sound.playRotate(node.x);
    this._lastWheelMoveAt = now;
    this._lastWheelNodeIdx = targetIdx;
  }
}
