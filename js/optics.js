'use strict';

/**
 * 2D raycasting, mirror reflection, prism splitting, and geometric intersection engine.
 */
const OpticsEngine = {
  traceBeams(level, beamReach, options = {}) {
    const {
      emitSparks = false,
      onSpark = null,
      onSplitterActivate = null,
      onFilterActivate = null,
      onRelayActivate = null,
      onAmplifierActivate = null,
    } = options;

    level.targets.forEach((t) => {
      t.isLit = false;
    });
    level.nodes.forEach((n) => {
      n.wasEnergized = n.isEnergized;
      n.isEnergized = false;
    });
    if (Array.isArray(level.filters)) {
      level.filters.forEach((f) => {
        f.wasEnergized = f.isEnergized;
        f.isEnergized = false;
      });
    }

    const segments = [];
    let maxDist = 0;

    const initialSpectrum = level.emitter.spectrum
      ? { ...level.emitter.spectrum }
      : { r: 1, g: 1, b: 1 };

    const queue = [
      {
        x: level.emitter.x,
        y: level.emitter.y,
        dx: Math.cos(level.emitter.angle),
        dy: Math.sin(level.emitter.angle),
        depth: 0,
        distFromSource: 0,
        intensity: 1,
        spectrum: initialSpectrum,
        color: null,
        channel: 'base',
      },
    ];

    let processed = 0;
    while (queue.length > 0 && processed < GAME_CONFIG.optics.maxRays) {
      processed++;
      const ray = queue.shift();
      const hit = this.castRay(level, ray.x, ray.y, ray.dx, ray.dy);
      const segLen = Math.hypot(hit.x - ray.x, hit.y - ray.y);
      const endDist = ray.distFromSource + segLen;
      if (endDist > maxDist) {
        maxDist = endDist;
      }

      segments.push({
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
        beamColor: ray.color || level.beamColor,
        channel: ray.channel || 'base',
        targetRef: hit.type === 'target' ? hit.target : null,
      });

      if (emitSparks && hit.type !== 'bounds' && beamReach >= endDist && onSpark) {
        const sparkColor =
          hit.type === 'target'
            ? GAME_CONFIG.colors.emerald
            : hit.type === 'filter' && GAME_CONFIG.filters[hit.filter.color]
              ? GAME_CONFIG.filters[hit.filter.color].beamColor
              : ray.color || level.beamColor;
        const count =
          hit.type === 'mirror' ||
          hit.type === 'splitter' ||
          hit.type === 'filter' ||
          hit.type === 'relay' ||
          hit.type === 'amplifier'
            ? 2
            : 1;
        onSpark(hit.x, hit.y, sparkColor, count);
      }

      if (ray.depth >= GAME_CONFIG.optics.maxBounces) {
        continue;
      }

      if (hit.type === 'mirror') {
        if (beamReach >= endDist) {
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
            spectrum: ray.spectrum,
            color: ray.color,
            channel: ray.channel,
          });
        }
      } else if (hit.type === 'filter') {
        if (beamReach >= endDist) {
          if (!hit.filter.wasEnergized && onFilterActivate) {
            onFilterActivate(hit.x, hit.filter.color);
          }
          hit.filter.isEnergized = true;
        }
        const filterCfg = GAME_CONFIG.filters[hit.filter.color];
        const nextSpectrum = this.applyChromaticFilter(ray.spectrum, hit.filter.color);
        if (nextSpectrum.r > 0 || nextSpectrum.g > 0 || nextSpectrum.b > 0) {
          queue.push({
            x: hit.x + ray.dx * 1.5,
            y: hit.y + ray.dy * 1.5,
            dx: ray.dx,
            dy: ray.dy,
            depth: ray.depth,
            distFromSource: endDist,
            intensity: ray.intensity * GAME_CONFIG.optics.filterTransmission,
            spectrum: nextSpectrum,
            color: filterCfg ? filterCfg.beamColor : ray.color,
            channel: hit.filter.color,
          });
        }
      } else if (hit.type === 'splitter') {
        if (beamReach >= endDist) {
          if (!hit.node.wasEnergized && onSplitterActivate) {
            onSplitterActivate(hit.node.x);
          }
          hit.node.isEnergized = true;
        }
        const toCenterLen = Math.hypot(hit.node.x - hit.x, hit.node.y - hit.y);
        if (toCenterLen > 0.5) {
          segments.push({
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
            beamColor: ray.color || level.beamColor,
            channel: ray.channel || 'base',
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

          segments.push({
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
            beamColor: ray.color || level.beamColor,
            channel: ray.channel || 'base',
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
            spectrum: ray.spectrum,
            color: ray.color,
            channel: ray.channel,
          });
        });
      } else if (hit.type === 'relay') {
        if (beamReach >= endDist) {
          if (!hit.node.wasEnergized && onRelayActivate) {
            onRelayActivate(hit.node.x);
          }
          hit.node.isEnergized = true;
        }
        const toCenterLen = Math.hypot(hit.node.x - hit.x, hit.node.y - hit.y);
        if (toCenterLen > 0.5) {
          segments.push({
            x1: hit.x,
            y1: hit.y,
            x2: hit.node.x,
            y2: hit.node.y,
            dx: (hit.node.x - hit.x) / toCenterLen,
            dy: (hit.node.y - hit.y) / toCenterLen,
            length: toCenterLen,
            startDist: endDist,
            endDist: endDist + toCenterLen,
            intensity: ray.intensity * 0.95,
            beamColor: ray.color || level.beamColor,
            targetRef: null,
          });
        }
        const centerDist = endDist + toCenterLen;
        const rdx = Math.cos(hit.node.angle);
        const rdy = Math.sin(hit.node.angle);
        const startDist = GAME_CONFIG.optics.relayRadius + 2;
        const exitX = hit.node.x + rdx * startDist;
        const exitY = hit.node.y + rdy * startDist;

        segments.push({
          x1: hit.node.x,
          y1: hit.node.y,
          x2: exitX,
          y2: exitY,
          dx: rdx,
          dy: rdy,
          length: startDist,
          startDist: centerDist,
          endDist: centerDist + startDist,
          intensity: ray.intensity,
          beamColor: ray.color || level.beamColor,
          channel: ray.channel || 'base',
          targetRef: null,
        });

        queue.push({
          x: exitX,
          y: exitY,
          dx: rdx,
          dy: rdy,
          depth: ray.depth + 1,
          distFromSource: centerDist + startDist,
          intensity: ray.intensity,
          spectrum: ray.spectrum,
          color: ray.color,
          channel: ray.channel,
        });
      } else if (hit.type === 'amplifier') {
        if (beamReach >= endDist) {
          if (!hit.node.wasEnergized && onAmplifierActivate) {
            onAmplifierActivate(hit.node.x);
          }
          hit.node.isEnergized = true;
        }
        const boost = hit.node.boost || GAME_CONFIG.optics.amplifierBoost;
        const nextIntensity = Math.min(GAME_CONFIG.optics.maxIntensity, ray.intensity * boost);
        const startDist = GAME_CONFIG.optics.amplifierRadius + 2;
        const exitX = hit.node.x + ray.dx * startDist;
        const exitY = hit.node.y + ray.dy * startDist;

        const passLen = Math.hypot(exitX - hit.x, exitY - hit.y);
        if (passLen > 0.5) {
          segments.push({
            x1: hit.x,
            y1: hit.y,
            x2: exitX,
            y2: exitY,
            dx: ray.dx,
            dy: ray.dy,
            length: passLen,
            startDist: endDist,
            endDist: endDist + passLen,
            intensity: nextIntensity,
            beamColor: ray.color || level.beamColor,
            channel: ray.channel || 'base',
            targetRef: null,
          });
        }

        queue.push({
          x: exitX,
          y: exitY,
          dx: ray.dx,
          dy: ray.dy,
          depth: ray.depth + 1,
          distFromSource: endDist + passLen,
          intensity: nextIntensity,
          spectrum: ray.spectrum,
          color: ray.color,
          channel: ray.channel,
        });
      }
    }

    return { segments, maxDist };
  },

  castRay(level, ox, oy, dx, dy) {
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
    const walls = level.walls;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const t = this.intersectRayAABB(ox, oy, dx, dy, w.x, w.y, w.w, w.h);
      if (t !== null && t > EPS && t < closest.t) {
        closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'wall' };
      }
    }

    // 2.5 Chromatic Filters (AABB)
    if (Array.isArray(level.filters)) {
      const filters = level.filters;
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i];
        const t = this.intersectRayAABB(ox, oy, dx, dy, f.x, f.y, f.w, f.h);
        if (t !== null && t > EPS && t < closest.t) {
          closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'filter', filter: f };
        }
      }
    }

    // 3. Targets (Circles)
    const targets = level.targets;
    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      const t = this.intersectRayCircle(ox, oy, dx, dy, target.x, target.y, target.radius);
      if (t !== null && t > EPS && t < closest.t) {
        closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'target', target };
      }
    }

    // 4. Optical Nodes (Mirrors, Splitters, Relays & Amplifiers)
    const nodes = level.nodes;
    const half = GAME_CONFIG.optics.mirrorHalfLength;
    const splitterR = GAME_CONFIG.optics.splitterRadius;
    const relayR = GAME_CONFIG.optics.relayRadius;
    const ampR = GAME_CONFIG.optics.amplifierRadius;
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
      } else if (node.type === 'relay') {
        const t = this.intersectRayCircle(ox, oy, dx, dy, node.x, node.y, relayR);
        if (t !== null && t > EPS && t < closest.t) {
          closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'relay', node };
        }
      } else if (node.type === 'amplifier') {
        const t = this.intersectRayCircle(ox, oy, dx, dy, node.x, node.y, ampR);
        if (t !== null && t > EPS && t < closest.t) {
          closest = { t, x: ox + dx * t, y: oy + dy * t, type: 'amplifier', node };
        }
      }
    }

    return closest;
  },

  applyChromaticFilter(spectrum, filterColor) {
    const s = spectrum || { r: 1, g: 1, b: 1 };
    if (filterColor === 'red') return { r: s.r, g: 0, b: 0 };
    if (filterColor === 'green') return { r: 0, g: s.g, b: 0 };
    if (filterColor === 'blue') return { r: 0, g: 0, b: s.b };
    return { ...s };
  },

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
  },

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
  },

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
  },
};
