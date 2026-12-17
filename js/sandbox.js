'use strict';

/**
 * Custom Chamber Sandbox / Editor manager for HYDRA SPECTROSCOPE.
 * Allows creating, moving, rotating, deleting, saving, loading, and playtesting custom chambers
 * without modifying the 8 campaign levels.
 */
class SandboxManager {
  constructor(game) {
    this.game = game;
    this.storageKey = `${GAME_CONFIG.engine.storageKey}_custom`;
    this.activeTool = 'select';
    this.selectedItem = null; // { kind: 'emitter'|'node'|'target'|'filter'|'wall', index: number }
    this.isDragging = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.blueprint = this.createDefaultChamber();
    this.maxImportBytes = 65536;
  }

  createDefaultChamber() {
    return {
      id: 'custom',
      name: 'Custom Chamber',
      sector: 'SANDBOX • CUSTOM LAB',
      subtitle: 'Custom optical chamber created in the Hydra Sandbox.',
      hint: 'Edit or playtest your custom optical chamber.',
      parMoves: 5,
      beamColor: GAME_CONFIG.colors.cyan,
      environment: {
        bgInner: '#0c1a2e',
        bgOuter: '#030710',
        gridColor: 'rgba(34, 211, 238, 0.09)',
        accentColor: 'rgba(34, 211, 238, 0.14)',
        motif: 'calibration-rings',
      },
      emitter: { x: 160, y: 360, angle: 0 },
      targets: [{ x: 1080, y: 360, radius: 24 }],
      nodes: [{ type: 'mirror', x: 600, y: 360, angle: 0 }],
      walls: [],
      filters: [],
      callouts: null,
    };
  }

  createEmptyChamber() {
    const empty = this.createDefaultChamber();
    empty.targets = [];
    empty.nodes = [];
    empty.walls = [];
    empty.filters = [];
    empty.emitter = { x: 160, y: 360, angle: 0 };
    return empty;
  }

  cloneBlueprint(src) {
    return {
      ...src,
      environment: { ...src.environment },
      emitter: { ...src.emitter },
      targets: src.targets.map((t) => ({ ...t, charge: 0, isLit: false })),
      nodes: src.nodes.map((n) => ({ ...n, isEnergized: false })),
      walls: src.walls.map((w) => ({ ...w, baseX: w.x, baseY: w.y })),
      filters: (src.filters || []).map((f) => ({ ...f, isEnergized: false })),
    };
  }

  snap(val) {
    return Math.round(val / 20) * 20;
  }

  clampCoord(x, y) {
    return {
      x: Math.max(60, Math.min(GAME_CONFIG.canvas.width - 60, this.snap(x))),
      y: Math.max(60, Math.min(GAME_CONFIG.canvas.height - 60, this.snap(y))),
    };
  }

  setTool(tool) {
    this.activeTool = tool;
    this.game.sound.playSelect();
    this.game.updateSandboxUI();
  }

  newChamber() {
    this.blueprint = this.createDefaultChamber();
    this.selectedItem = null;
    this.game.syncSandboxPreview();
    this.game.setSandboxStatus('Created new starter chamber.');
  }

  clearChamber() {
    this.blueprint = this.createEmptyChamber();
    this.selectedItem = null;
    this.game.syncSandboxPreview();
    this.game.setSandboxStatus('Cleared chamber (Light Source kept at left).');
  }

  saveChamber() {
    try {
      if (!window.localStorage) {
        this.game.setSandboxStatus('Storage unavailable in this browser.');
        return false;
      }
      const payload = {
        emitter: this.blueprint.emitter,
        targets: this.blueprint.targets.map(({ x, y, radius }) => ({ x, y, radius })),
        nodes: this.blueprint.nodes.map(({ type, x, y, angle, rotatable }) => ({
          type,
          x,
          y,
          angle,
          ...(rotatable === false ? { rotatable: false } : {}),
        })),
        walls: this.blueprint.walls.map(({ x, y, w, h }) => ({ x, y, w, h })),
        filters: this.blueprint.filters.map(({ x, y, w, h, color }) => ({ x, y, w, h, color })),
      };
      window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      this.game.setSandboxStatus('Custom chamber saved.');
      return true;
    } catch {
      this.game.setSandboxStatus('Failed to save custom chamber.');
      return false;
    }
  }

  isInBounds(x, y) {
    return (
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      x >= 0 &&
      x <= GAME_CONFIG.canvas.width &&
      y >= 0 &&
      y <= GAME_CONFIG.canvas.height
    );
  }

  canPlaytest(bp = this.blueprint) {
    return Boolean(bp && Array.isArray(bp.targets) && bp.targets.length > 0);
  }

  validateBlueprintData(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, reason: 'Saved chamber data is invalid.', blueprint: null };
    }

    const next = this.createEmptyChamber();
    const warnings = [];

    if (parsed.emitter && this.isInBounds(parsed.emitter.x, parsed.emitter.y)) {
      next.emitter = {
        x: parsed.emitter.x,
        y: parsed.emitter.y,
        angle: Number.isFinite(parsed.emitter.angle) ? parsed.emitter.angle : 0,
      };
    } else if (parsed.emitter) {
      warnings.push('Emitter coordinates out of bounds; reset to default.');
    }

    if (Array.isArray(parsed.targets)) {
      next.targets = parsed.targets
        .filter((t) => t && this.isInBounds(t.x, t.y))
        .map((t) => ({
          x: t.x,
          y: t.y,
          radius: Number.isFinite(t.radius) && t.radius > 0 ? Math.min(80, t.radius) : 24,
        }));
      if (next.targets.length !== parsed.targets.length) {
        warnings.push('Filtered invalid or out-of-bounds target(s).');
      }
    }

    if (Array.isArray(parsed.nodes)) {
      const validTypes = new Set(['mirror', 'splitter', 'relay', 'amplifier']);
      next.nodes = parsed.nodes
        .filter((n) => n && validTypes.has(n.type) && this.isInBounds(n.x, n.y))
        .map((n) => ({
          type: n.type,
          x: n.x,
          y: n.y,
          angle: Number.isFinite(n.angle) ? n.angle : 0,
          ...(n.rotatable === false ? { rotatable: false } : {}),
        }));
      if (next.nodes.length !== parsed.nodes.length) {
        warnings.push('Filtered unsupported or out-of-bounds optical node(s).');
      }
    }

    if (Array.isArray(parsed.walls)) {
      next.walls = parsed.walls
        .filter((w) => w && this.isInBounds(w.x, w.y))
        .map((w) => ({
          x: w.x,
          y: w.y,
          w: Number.isFinite(w.w) && w.w > 0 ? w.w : 26,
          h: Number.isFinite(w.h) && w.h > 0 ? w.h : 120,
        }));
      if (next.walls.length !== parsed.walls.length) {
        warnings.push('Filtered invalid or out-of-bounds wall(s).');
      }
    }

    if (Array.isArray(parsed.filters)) {
      next.filters = parsed.filters
        .filter((f) => f && this.isInBounds(f.x, f.y) && Boolean(GAME_CONFIG.filters[f.color]))
        .map((f) => ({
          x: f.x,
          y: f.y,
          w: Number.isFinite(f.w) && f.w > 0 ? f.w : 18,
          h: Number.isFinite(f.h) && f.h > 0 ? f.h : 80,
          color: f.color,
        }));
      if (next.filters.length !== parsed.filters.length) {
        warnings.push('Filtered invalid or out-of-bounds chromatic filter(s).');
      }
    }

    next.id = 'custom';
    return { valid: true, reason: '', warnings, blueprint: next };
  }

  importChamberJson(raw) {
    if (typeof raw !== 'string' || raw.length === 0) {
      return { ok: false, reason: 'No saved custom chamber found.', blueprint: null };
    }
    if (raw.length > this.maxImportBytes) {
      return { ok: false, reason: 'Chamber data exceeds maximum allowed size.', blueprint: null };
    }
    try {
      const parsed = JSON.parse(raw);
      const checked = this.validateBlueprintData(parsed);
      if (!checked.valid) {
        return { ok: false, reason: checked.reason, blueprint: null };
      }
      return { ok: true, warnings: checked.warnings, blueprint: checked.blueprint };
    } catch {
      return { ok: false, reason: 'Could not parse saved chamber.', blueprint: null };
    }
  }

  loadChamber() {
    try {
      if (!window.localStorage) {
        this.game.setSandboxStatus('Storage unavailable.');
        return false;
      }
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) {
        this.game.setSandboxStatus('No saved custom chamber found.');
        return false;
      }
      const result = this.importChamberJson(raw);
      if (!result.ok) {
        this.game.setSandboxStatus(result.reason);
        return false;
      }
      this.blueprint = result.blueprint;
      this.selectedItem = null;
      this.game.syncSandboxPreview();
      this.game.setSandboxStatus('Loaded saved custom chamber.');
      return true;
    } catch {
      this.game.setSandboxStatus('Could not parse saved chamber.');
      return false;
    }
  }

  hitTest(x, y) {
    const bp = this.blueprint;
    const hitR2 = 34 * 34;

    for (let i = bp.nodes.length - 1; i >= 0; i--) {
      const n = bp.nodes[i];
      if ((x - n.x) ** 2 + (y - n.y) ** 2 <= hitR2) {
        return { kind: 'node', index: i };
      }
    }
    for (let i = bp.targets.length - 1; i >= 0; i--) {
      const t = bp.targets[i];
      if ((x - t.x) ** 2 + (y - t.y) ** 2 <= hitR2) {
        return { kind: 'target', index: i };
      }
    }
    for (let i = bp.filters.length - 1; i >= 0; i--) {
      const f = bp.filters[i];
      if (x >= f.x - 8 && x <= f.x + f.w + 8 && y >= f.y - 8 && y <= f.y + f.h + 8) {
        return { kind: 'filter', index: i };
      }
    }
    for (let i = bp.walls.length - 1; i >= 0; i--) {
      const w = bp.walls[i];
      if (x >= w.x - 6 && x <= w.x + w.w + 6 && y >= w.y - 6 && y <= w.y + w.h + 6) {
        return { kind: 'wall', index: i };
      }
    }
    if ((x - bp.emitter.x) ** 2 + (y - bp.emitter.y) ** 2 <= hitR2) {
      return { kind: 'emitter', index: 0 };
    }
    return null;
  }

  placeToolAt(rawX, rawY) {
    const { x, y } = this.clampCoord(rawX, rawY);
    const bp = this.blueprint;
    const tool = this.activeTool;

    if (tool === 'emitter') {
      bp.emitter.x = x;
      bp.emitter.y = y;
      this.selectedItem = { kind: 'emitter', index: 0 };
    } else if (tool === 'mirror' || tool === 'splitter' || tool === 'relay' || tool === 'amplifier') {
      bp.nodes.push({
        type: tool,
        x,
        y,
        angle: 0,
        ...(tool === 'amplifier' ? { rotatable: false } : {}),
      });
      this.selectedItem = { kind: 'node', index: bp.nodes.length - 1 };
    } else if (tool === 'filter-red' || tool === 'filter-green' || tool === 'filter-blue') {
      const color = tool.split('-')[1];
      bp.filters.push({ x: x - 9, y: y - 40, w: 18, h: 80, color });
      this.selectedItem = { kind: 'filter', index: bp.filters.length - 1 };
    } else if (tool === 'target') {
      bp.targets.push({ x, y, radius: 24 });
      this.selectedItem = { kind: 'target', index: bp.targets.length - 1 };
    } else if (tool === 'wall') {
      bp.walls.push({ x: x - 13, y: y - 60, w: 26, h: 120 });
      this.selectedItem = { kind: 'wall', index: bp.walls.length - 1 };
    }

    this.game.sound.playSelect();
    this.game.syncSandboxPreview();
    this.game.setSandboxStatus(`Placed ${tool.toUpperCase()} at (${x}, ${y}).`);
  }

  getSelectedObject() {
    if (!this.selectedItem) return null;
    const { kind, index } = this.selectedItem;
    const bp = this.blueprint;
    if (kind === 'emitter') return bp.emitter;
    if (kind === 'node') return bp.nodes[index] || null;
    if (kind === 'target') return bp.targets[index] || null;
    if (kind === 'filter') return bp.filters[index] || null;
    if (kind === 'wall') return bp.walls[index] || null;
    return null;
  }

  rotateSelected(deltaRad) {
    const obj = this.getSelectedObject();
    if (!obj) return;
    if (this.selectedItem.kind === 'emitter' || this.selectedItem.kind === 'node') {
      obj.angle = (obj.angle || 0) + deltaRad;
      this.game.sound.playRotate(obj.x);
      this.game.syncSandboxPreview();
    } else if (this.selectedItem.kind === 'filter' || this.selectedItem.kind === 'wall') {
      // Swap width/height to toggle vertical/horizontal orientation
      const cx = obj.x + obj.w * 0.5;
      const cy = obj.y + obj.h * 0.5;
      const oldW = obj.w;
      obj.w = obj.h;
      obj.h = oldW;
      obj.x = Math.round(cx - obj.w * 0.5);
      obj.y = Math.round(cy - obj.h * 0.5);
      this.game.sound.playRotate(cx);
      this.game.syncSandboxPreview();
    }
  }

  deleteSelected() {
    if (!this.selectedItem) return;
    const { kind, index } = this.selectedItem;
    const bp = this.blueprint;
    if (kind === 'emitter') {
      this.game.setSandboxStatus('Light Source cannot be deleted (drag to move).');
      return;
    }
    if (kind === 'node') bp.nodes.splice(index, 1);
    else if (kind === 'target') bp.targets.splice(index, 1);
    else if (kind === 'filter') bp.filters.splice(index, 1);
    else if (kind === 'wall') bp.walls.splice(index, 1);

    this.selectedItem = null;
    this.isDragging = false;
    this.game.sound.playMenuClick();
    this.game.syncSandboxPreview();
    this.game.setSandboxStatus('Removed selected element.');
  }

  handlePointerDown(pos) {
    const hit = this.hitTest(pos.x, pos.y);
    if (hit) {
      this.selectedItem = hit;
      this.isDragging = true;
      const obj = this.getSelectedObject();
      this.dragOffsetX = obj ? pos.x - obj.x : 0;
      this.dragOffsetY = obj ? pos.y - obj.y : 0;
      this.game.sound.playSelect();
      this.game.updateSandboxUI();
      return;
    }
    if (this.activeTool !== 'select') {
      this.placeToolAt(pos.x, pos.y);
    } else {
      this.selectedItem = null;
      this.game.updateSandboxUI();
    }
  }

  handlePointerMove(pos) {
    if (!this.isDragging || !this.selectedItem) return;
    const obj = this.getSelectedObject();
    if (!obj) return;

    const rawX = pos.x - this.dragOffsetX;
    const rawY = pos.y - this.dragOffsetY;
    if (this.selectedItem.kind === 'wall' || this.selectedItem.kind === 'filter') {
      obj.x = Math.max(20, Math.min(GAME_CONFIG.canvas.width - obj.w - 20, this.snap(rawX)));
      obj.y = Math.max(20, Math.min(GAME_CONFIG.canvas.height - obj.h - 20, this.snap(rawY)));
    } else {
      const clamped = this.clampCoord(rawX, rawY);
      obj.x = clamped.x;
      obj.y = clamped.y;
    }
    this.game.syncSandboxPreview();
  }

  handlePointerUp() {
    this.isDragging = false;
  }
}
