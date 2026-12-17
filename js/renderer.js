'use strict';

/**
 * Canvas renderer for chamber environments, beams, optical nodes, elemental locks, and callouts.
 */
class StageRenderer {
  constructor(ctx) {
    this.ctx = ctx;
    this._cachedEnvGrad = null;
    this._cachedGradKey = '';
  }

  render(state) {
    const ctx = this.ctx;
    const dpr = state.dpr || 1;
    const { width, height, backgroundColor, gridSize } = GAME_CONFIG.canvas;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const levelForTheme = state.activeLevel || LEVELS[state.selectedLevelIndex];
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
      this.renderEnvironment(env, width, height, state.reducedMotion ? 0 : state.elapsedTime);
    }
    this.renderGrid(width, height, gridSize, env ? env.gridColor : GAME_CONFIG.colors.grid);

    if (
      (state.gameState === GameState.PLAYING ||
        state.gameState === GameState.PAUSED ||
        state.gameState === GameState.LEVEL_COMPLETE ||
        state.gameState === GameState.SANDBOX) &&
      state.activeLevel
    ) {
      this.renderLevelStage(state);
      if (state.transitionAlpha > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(4, 7, 14, ${state.transitionAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  renderEnvironment(env, width, height, elapsedTime) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = env.accentColor;
    ctx.lineWidth = 1.5;

    if (env.motif === 'calibration-rings') {
      const pulse = Math.sin(elapsedTime * 1.4) * 5;
      [140, 230, 320].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, r + (idx % 2 === 0 ? pulse : -pulse), 0, Math.PI * 2);
        ctx.stroke();
      });
    } else if (env.motif === 'dual-prism-field') {
      const drift = (elapsedTime * 18) % 240;
      for (let x = 160 - drift; x < width; x += 240) {
        ctx.beginPath();
        ctx.moveTo(x, 120);
        ctx.lineTo(x + 90, 360);
        ctx.lineTo(x, 600);
        ctx.stroke();
      }
    } else if (env.motif === 'cascade-chevrons') {
      const drift = (elapsedTime * 24) % 220;
      for (let x = 200 + drift; x < width - 80; x += 220) {
        ctx.beginPath();
        ctx.moveTo(x - 40, 200);
        ctx.lineTo(x + 40, 360);
        ctx.lineTo(x - 40, 520);
        ctx.stroke();
      }
    } else if (env.motif === 'convergence-hex') {
      const r = 70 + Math.sin(elapsedTime * 1.6) * 3;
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
        const rot = elapsedTime * (i % 2 === 0 ? 0.22 : -0.16) + i * 0.8;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.16)' : 'rgba(244, 63, 142, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, rot, rot + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(139, 92, 246, 0.1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 48 + Math.sin(elapsedTime * 2.5) * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderGrid(width, height, gridSize, gridColor = GAME_CONFIG.colors.grid) {
    const ctx = this.ctx;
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

  renderLevelStage(state) {
    const ctx = this.ctx;
    const level = state.activeLevel;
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

    // 1.5 Chromatic Filter Obstacles
    if (Array.isArray(level.filters)) {
      this.renderFilters(level.filters, Boolean(state.highContrast));
    }

    // 2. Raycasted Spectral Beams + Layered Additive Glow + Photon Orbs + Chevrons
    ctx.save();
    ctx.lineCap = 'round';
    state.beamSegments.forEach((seg) => {
      if (state.beamReach <= seg.startDist || seg.length <= 0.1) {
        return;
      }
      const frac = Math.min(1, (state.beamReach - seg.startDist) / seg.length);
      const ex = seg.x1 + (seg.x2 - seg.x1) * frac;
      const ey = seg.y1 + (seg.y2 - seg.y1) * frac;
      const visibleLen = seg.length * frac;
      const intensity = Math.max(0.35, seg.intensity || 1);
      const hc = Boolean(state.highContrast);
      const filterCfg = seg.channel && GAME_CONFIG.filters[seg.channel];
      const segColor = hc && filterCfg ? filterCfg.hcColor : seg.beamColor || beamColor;

      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (hc ? 0.34 : 0.24) * intensity;
      ctx.strokeStyle = segColor;
      ctx.lineWidth = (hc ? 13 : 11) * intensity;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.globalAlpha = (hc ? 0.92 : 0.72) * intensity;
      ctx.lineWidth = (hc ? 5.5 : 4.5) * intensity;
      if (hc && filterCfg && filterCfg.hcDash.length > 0) {
        ctx.setLineDash(filterCfg.hcDash);
      }
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = intensity;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = hc ? 2 : 1.5;
      if (hc && filterCfg && filterCfg.hcDash.length > 0) {
        ctx.setLineDash(filterCfg.hcDash);
      }
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!state.reducedMotion) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([10, 22]);
        ctx.lineDashOffset = -state.elapsedTime * 150;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (visibleLen >= 75) {
        const spacing = 95;
        const offset = state.reducedMotion ? 0 : (state.elapsedTime * 125) % spacing;
        const ang = Math.atan2(seg.dy, seg.dx);
        ctx.strokeStyle = hc ? '#ffffff' : 'rgba(255, 255, 255, 0.88)';
        ctx.fillStyle = hc ? segColor : '#ffffff';
        ctx.lineWidth = hc ? 2 : 1.6;
        for (let d = 28 + offset; d < visibleLen - 16; d += spacing) {
          const cx = seg.x1 + seg.dx * d;
          const cy = seg.y1 + seg.dy * d;

          if (hc && filterCfg) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(ang);
            ctx.beginPath();
            if (filterCfg.hcSymbol === 'diamond') {
              ctx.moveTo(5, 0);
              ctx.lineTo(0, -5);
              ctx.lineTo(-5, 0);
              ctx.lineTo(0, 5);
              ctx.closePath();
            } else if (filterCfg.hcSymbol === 'circle') {
              ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
            } else {
              ctx.moveTo(6, 0);
              ctx.lineTo(-4, -5);
              ctx.lineTo(-4, 5);
              ctx.closePath();
            }
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else {
            if (!state.reducedMotion) {
              ctx.beginPath();
              ctx.arc(cx, cy, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }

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
      }
    });
    ctx.restore();

    // 3. Emitter Node
    const emitterPulse = state.reducedMotion ? 24 : 24 + Math.sin(state.elapsedTime * 3.5) * 3;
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

      ctx.strokeStyle = isLocked
        ? GAME_CONFIG.colors.emerald
        : target.isLit
          ? beamColor
          : 'rgba(142, 163, 199, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
      ctx.stroke();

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

      if (target.isLit && !isLocked) {
        ctx.save();
        if (!state.reducedMotion) {
          ctx.rotate(state.elapsedTime * 2.6);
        }
        ctx.strokeStyle = beamColor;
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, target.radius + 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (target.charge > 0) {
        ctx.strokeStyle = GAME_CONFIG.colors.emerald;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, target.radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.charge);
        ctx.stroke();
      }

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
      const isSelected = idx === state.selectedNodeIndex;
      const isHovered = idx === state.hoveredNodeIndex;

      ctx.save();
      ctx.translate(node.x, node.y);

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
          const innerScale = state.reducedMotion ? 0.45 : 0.45 + Math.sin(state.elapsedTime * 5) * 0.08;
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

        const spread = GAME_CONFIG.optics.splitterSpreadRad;
        ctx.strokeStyle = node.isEnergized ? beamColor : GAME_CONFIG.colors.amber;
        ctx.lineWidth = 2;
        [-spread, spread].forEach((ang) => {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(ang) * (r + 10), Math.sin(ang) * (r + 10));
          ctx.stroke();
        });
      } else if (node.type === 'relay') {
        const r = GAME_CONFIG.optics.relayRadius;
        if (node.isEnergized) {
          ctx.strokeStyle = beamColor;
          ctx.globalAlpha = 0.36;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = node.isEnergized ? 'rgba(34, 211, 238, 0.25)' : 'rgba(17, 26, 46, 0.85)';
        ctx.strokeStyle = '#eef4ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Output emitter barrel along node.angle
        ctx.strokeStyle = node.isEnergized ? beamColor : GAME_CONFIG.colors.amber;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r + 10, 0);
        ctx.stroke();
        ctx.fillStyle = node.isEnergized ? beamColor : GAME_CONFIG.colors.amber;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (node.type === 'amplifier') {
        const r = GAME_CONFIG.optics.amplifierRadius;
        if (node.isEnergized) {
          ctx.strokeStyle = GAME_CONFIG.colors.amber;
          ctx.globalAlpha = 0.42;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        // Diamond resonator housing
        ctx.fillStyle = node.isEnergized ? 'rgba(251, 191, 36, 0.24)' : 'rgba(251, 191, 36, 0.1)';
        ctx.strokeStyle = node.isEnergized ? GAME_CONFIG.colors.amber : '#eef4ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r, 0);
        ctx.lineTo(0, -r * 0.85);
        ctx.lineTo(-r, 0);
        ctx.lineTo(0, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = node.isEnergized ? '#ffffff' : GAME_CONFIG.colors.amber;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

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

    // 6. Level Onboarding Callouts or Sandbox Selection Highlight
    if (state.gameState === GameState.SANDBOX && state.sandboxSelected) {
      this.renderSandboxSelection(level, state.sandboxSelected);
    } else if (!state.levelClearPending && state.gameState === GameState.PLAYING) {
      this.renderLevelCallouts(level);
    }

    // 7. Particles
    state.particles.render(ctx);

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

  renderSandboxSelection(level, selected) {
    const ctx = this.ctx;
    const { kind, index } = selected;
    ctx.save();
    ctx.strokeStyle = GAME_CONFIG.colors.amber;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    if (kind === 'emitter' && level.emitter) {
      ctx.beginPath();
      ctx.arc(level.emitter.x, level.emitter.y, 32, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'node' && level.nodes[index]) {
      const n = level.nodes[index];
      ctx.beginPath();
      ctx.arc(n.x, n.y, 40, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'target' && level.targets[index]) {
      const t = level.targets[index];
      ctx.beginPath();
      ctx.arc(t.x, t.y, (t.radius || 24) + 12, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'filter' && level.filters && level.filters[index]) {
      const f = level.filters[index];
      ctx.strokeRect(f.x - 5, f.y - 5, f.w + 10, f.h + 10);
    } else if (kind === 'wall' && level.walls[index]) {
      const w = level.walls[index];
      ctx.strokeRect(w.x - 5, w.y - 5, w.w + 10, w.h + 10);
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  renderFilters(filters, highContrast = false) {
    const ctx = this.ctx;
    for (let i = 0; i < filters.length; i++) {
      const f = filters[i];
      const cfg = GAME_CONFIG.filters[f.color] || GAME_CONFIG.filters.red;
      const accent = highContrast ? cfg.hcColor : cfg.borderColor;

      ctx.save();
      if (f.isEnergized) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = accent;
        ctx.globalAlpha = highContrast ? 0.5 : 0.35;
        ctx.lineWidth = highContrast ? 9 : 7;
        ctx.strokeRect(f.x - 1, f.y - 1, f.w + 2, f.h + 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = cfg.fillColor;
      ctx.strokeStyle = highContrast ? '#ffffff' : accent;
      ctx.lineWidth = highContrast ? 3 : 2;
      ctx.fillRect(f.x, f.y, f.w, f.h);
      ctx.strokeRect(f.x, f.y, f.w, f.h);

      // Distinct internal pattern per filter in High-Contrast mode (or subtle stripe in Standard)
      ctx.strokeStyle = highContrast ? accent : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = highContrast ? 1.8 : 1;
      ctx.beginPath();
      if (highContrast && f.color === 'green') {
        ctx.moveTo(f.x + 2, f.y + f.h * 0.5);
        ctx.lineTo(f.x + f.w - 2, f.y + f.h * 0.5);
      } else if (highContrast && f.color === 'blue') {
        ctx.moveTo(f.x + 3, f.y + 3);
        ctx.lineTo(f.x + f.w - 3, f.y + f.h - 3);
        ctx.moveTo(f.x + f.w - 3, f.y + 3);
        ctx.lineTo(f.x + 3, f.y + f.h - 3);
      } else {
        ctx.moveTo(f.x + 3, f.y + 3);
        ctx.lineTo(f.x + f.w - 3, f.y + f.h - 3);
      }
      ctx.stroke();

      ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      if (highContrast) {
        ctx.fillStyle = 'rgba(4, 7, 14, 0.88)';
        ctx.fillRect(f.x + f.w * 0.5 - 14, f.y - 17, 28, 13);
      }
      ctx.fillStyle = accent;
      ctx.fillText(cfg.label, f.x + f.w * 0.5, f.y - 6);
      ctx.restore();
    }
  }

  renderLevelCallouts(level) {
    if (!level || !level.callouts || typeof level.callouts !== 'object') {
      return;
    }

    const ctx = this.ctx;
    const { emitter, targets = [], nodes = [], callouts } = level;

    ctx.save();

    // 1. Optional dashed optical route guide paths
    if (Array.isArray(callouts.guidePaths) && callouts.guidePaths.length > 0) {
      ctx.strokeStyle = callouts.guideColor || 'rgba(238, 244, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      for (let p = 0; p < callouts.guidePaths.length; p++) {
        const path = callouts.guidePaths[p];
        if (!Array.isArray(path) || path.length < 2) continue;
        let started = false;
        for (let k = 0; k < path.length; k++) {
          const pt = path[k];
          if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';

    const defaultNodeColor = callouts.nodeColor || level.beamColor || GAME_CONFIG.colors.cyan;

    // 2. Emitter label
    if (
      emitter &&
      callouts.emitterLabel &&
      typeof callouts.emitterLabel.text === 'string' &&
      callouts.emitterLabel.text
    ) {
      const dx = Number.isFinite(callouts.emitterLabel.dx) ? callouts.emitterLabel.dx : 0;
      const dy = Number.isFinite(callouts.emitterLabel.dy) ? callouts.emitterLabel.dy : 42;
      ctx.fillStyle = callouts.emitterLabel.color || defaultNodeColor;
      ctx.fillText(callouts.emitterLabel.text, emitter.x + dx, emitter.y + dy);
    }

    // 3. Node labels
    if (Array.isArray(callouts.nodeLabels)) {
      for (let i = 0; i < callouts.nodeLabels.length; i++) {
        const item = callouts.nodeLabels[i];
        const node = nodes[i];
        if (!item || !node || typeof item.text !== 'string' || !item.text) continue;
        const dx = Number.isFinite(item.dx) ? item.dx : 0;
        const dy = Number.isFinite(item.dy) ? item.dy : 54;
        ctx.fillStyle = item.color || defaultNodeColor;
        ctx.fillText(item.text, node.x + dx, node.y + dy);
      }
    }

    // 4. Target lock labels (hidden once lock reaches 100%)
    if (Array.isArray(callouts.targetLabels)) {
      for (let i = 0; i < callouts.targetLabels.length; i++) {
        const item = callouts.targetLabels[i];
        const target = targets[i];
        if (!item || !target || target.charge >= 1 || typeof item.text !== 'string' || !item.text) {
          continue;
        }
        const dx = Number.isFinite(item.dx) ? item.dx : 0;
        const dy = Number.isFinite(item.dy) ? item.dy : -36;
        ctx.fillStyle = item.color || 'rgba(238, 244, 255, 0.78)';
        ctx.fillText(item.text, target.x + dx, target.y + dy);
      }
    }

    // 5. Static world labels (e.g. shutters)
    if (Array.isArray(callouts.labels)) {
      for (let i = 0; i < callouts.labels.length; i++) {
        const item = callouts.labels[i];
        if (!item || typeof item.text !== 'string' || !item.text) continue;
        if (!Number.isFinite(item.x) || !Number.isFinite(item.y)) continue;
        ctx.fillStyle = item.color || 'rgba(238, 244, 255, 0.8)';
        ctx.fillText(item.text, item.x, item.y);
      }
    }

    ctx.restore();
  }
}
