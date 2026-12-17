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
    const { width, height, backgroundColor, gridSize } = GAME_CONFIG.canvas;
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
      this.renderEnvironment(env, width, height, state.elapsedTime);
    }
    this.renderGrid(width, height, gridSize, env ? env.gridColor : GAME_CONFIG.colors.grid);

    if (
      (state.gameState === GameState.PLAYING ||
        state.gameState === GameState.PAUSED ||
        state.gameState === GameState.LEVEL_COMPLETE) &&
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

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = intensity;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 22]);
      ctx.lineDashOffset = -state.elapsedTime * 150;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      if (visibleLen >= 75) {
        const spacing = 95;
        const offset = (state.elapsedTime * 125) % spacing;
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

    // 3. Emitter Node
    const emitterPulse = 24 + Math.sin(state.elapsedTime * 3.5) * 3;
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
        ctx.rotate(state.elapsedTime * 2.6);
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
          const innerScale = 0.45 + Math.sin(state.elapsedTime * 5) * 0.08;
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

    // 6. Level Onboarding Callouts
    if (!state.levelClearPending && state.gameState === GameState.PLAYING) {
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

  renderLevelCallouts(level) {
    const ctx = this.ctx;
    const { emitter, targets, nodes } = level;

    if (level.id === 1) {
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
    } else if (level.id === 2) {
      ctx.save();
      ctx.font = '600 12px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(244, 63, 142, 0.9)';
      if (nodes[0]) ctx.fillText('SPLITTER #1 (AIM 0°)', nodes[0].x, nodes[0].y + 54);
      if (nodes[1]) ctx.fillText('MIRROR #2 (TAB / 2 TO SELECT)', nodes[1].x, nodes[1].y + 54);
      if (targets[0] && targets[0].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK A', targets[0].x, targets[0].y - 36);
      }
      if (targets[1] && targets[1].charge < 1) {
        ctx.fillStyle = 'rgba(238, 244, 255, 0.78)';
        ctx.fillText('LOCK B', targets[1].x, targets[1].y - 36);
      }
      ctx.restore();
    } else if (level.id === 3) {
      ctx.save();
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
    } else if (level.id === 4) {
      ctx.save();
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
    } else if (level.id === 5) {
      ctx.save();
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
  }
}
