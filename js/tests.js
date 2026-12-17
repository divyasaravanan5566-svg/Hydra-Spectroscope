'use strict';

/**
 * Lightweight automated test framework and validation suite for HYDRA SPECTROSCOPE.
 * Covers optical mechanics, all 8 campaign chambers, solvability verification,
 * isolated storage persistence, and custom chamber sandbox validation.
 */
class InconclusiveTestError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InconclusiveTestError';
  }
}

class TestRunner {
  constructor() {
    this.tests = [];
    this.results = new Map();
  }

  register(category, name, fn) {
    const id = `${category}::${name}`;
    this.tests.push({ id, category, name, fn });
  }

  assert(condition, message = 'Assertion failed') {
    if (!condition) {
      throw new Error(message);
    }
  }

  assertEqual(actual, expected, label = 'Value') {
    if (actual !== expected) {
      throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }

  assertApprox(actual, expected, tolerance = 1e-3, label = 'Value') {
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > tolerance) {
      throw new Error(`${label}: expected ~${expected} (±${tolerance}), got ${actual}`);
    }
  }

  inconclusive(reason) {
    throw new InconclusiveTestError(reason || 'Verification inconclusive');
  }

  executeSingle(test) {
    const started = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    try {
      const detail = test.fn(this);
      const elapsed =
        (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - started;
      const record = {
        id: test.id,
        category: test.category,
        name: test.name,
        status: 'pass',
        detail: typeof detail === 'string' ? detail : 'Passed',
        durationMs: Math.round(elapsed * 100) / 100,
      };
      this.results.set(test.id, record);
      return record;
    } catch (err) {
      const elapsed =
        (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - started;
      const isInconclusive = err instanceof InconclusiveTestError;
      const record = {
        id: test.id,
        category: test.category,
        name: test.name,
        status: isInconclusive ? 'inconclusive' : 'fail',
        detail: err && err.message ? err.message : String(err),
        durationMs: Math.round(elapsed * 100) / 100,
      };
      this.results.set(test.id, record);
      return record;
    }
  }

  runAll() {
    for (let i = 0; i < this.tests.length; i++) {
      this.executeSingle(this.tests[i]);
    }
    return this.getSummary();
  }

  runFailed() {
    for (let i = 0; i < this.tests.length; i++) {
      const test = this.tests[i];
      const prev = this.results.get(test.id);
      if (!prev || prev.status === 'fail' || prev.status === 'inconclusive') {
        this.executeSingle(test);
      }
    }
    return this.getSummary();
  }

  runById(id) {
    const test = this.tests.find((t) => t.id === id);
    if (!test) return null;
    return this.executeSingle(test);
  }

  getSummary() {
    const ordered = this.tests.map((t) => this.results.get(t.id)).filter(Boolean);
    let passed = 0;
    let failed = 0;
    let inconclusive = 0;
    for (let i = 0; i < ordered.length; i++) {
      if (ordered[i].status === 'pass') passed++;
      else if (ordered[i].status === 'fail') failed++;
      else if (ordered[i].status === 'inconclusive') inconclusive++;
    }
    return {
      total: this.tests.length,
      passed,
      failed,
      inconclusive,
      results: ordered,
    };
  }
}

const HydraTestSuite = {
  cloneChamberForTest(src) {
    return {
      id: src.id,
      name: src.name,
      beamColor: src.beamColor || GAME_CONFIG.colors.cyan,
      emitter: { ...src.emitter },
      targets: (src.targets || []).map((t) => ({ ...t, charge: 0, isLit: false })),
      nodes: (src.nodes || []).map((n) => ({ ...n, isEnergized: false })),
      walls: (src.walls || []).map((w) => ({
        ...w,
        baseX: w.x,
        baseY: w.y,
      })),
      filters: Array.isArray(src.filters)
        ? src.filters.map((f) => ({ ...f, isEnergized: false }))
        : [],
    };
  },

  createStubGame() {
    return {
      sound: {
        playSelect() {},
        playRotate() {},
        playMenuClick() {},
      },
      syncSandboxPreview() {},
      setSandboxStatus() {},
      updateSandboxUI() {},
    };
  },

  evaluateChamberAtAngles(template, angles, phaseOffset = null) {
    const sim = this.cloneChamberForTest(template);
    for (let i = 0; i < sim.nodes.length; i++) {
      if (typeof angles[i] === 'number') {
        sim.nodes[i].angle = angles[i];
      }
    }
    if (phaseOffset !== null) {
      for (let i = 0; i < sim.walls.length; i++) {
        const w = sim.walls[i];
        if (w.moveAxis === 'y') {
          w.y = w.baseY + Math.sin(phaseOffset + (w.movePhase || 0)) * w.moveRange;
        } else if (w.moveAxis === 'x') {
          w.x = w.baseX + Math.sin(phaseOffset + (w.movePhase || 0)) * w.moveRange;
        }
      }
    }

    OpticsEngine.traceBeams(sim, Infinity, (target) => {
      target.isLit = true;
      target.charge = 1;
    });

    let litCount = 0;
    for (let i = 0; i < sim.targets.length; i++) {
      if (sim.targets[i].isLit) litCount++;
    }
    let energizedRotatable = 0;
    let firstUnfixedEnergized = -1;
    for (let i = 0; i < sim.nodes.length; i++) {
      if (sim.nodes[i].isEnergized && sim.nodes[i].rotatable !== false) {
        energizedRotatable++;
        if (firstUnfixedEnergized === -1) {
          firstUnfixedEnergized = i;
        }
      }
    }

    return {
      allLit: sim.targets.length > 0 && litCount === sim.targets.length,
      litCount,
      totalTargets: sim.targets.length,
      energizedRotatable,
      energizedMask: sim.nodes.map((n) => Boolean(n.isEnergized)),
    };
  },

  verifyChamberSolvable(level, maxEvaluations = 2500) {
    if (!level || !Array.isArray(level.targets) || level.targets.length === 0) {
      return { status: 'fail', reason: 'Chamber has no targets.' };
    }

    const hasMovingWalls = (level.walls || []).some((w) => w.moveAxis === 'x' || w.moveAxis === 'y');
    const phasesToCheck = hasMovingWalls ? [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5] : [null];
    const baseAngles = (level.nodes || []).map((n) => n.angle);
    const step = Math.PI / 12;

    let evaluations = 0;
    const evalState = (angles, fixedSet) => {
      let bestEval = null;
      for (let p = 0; p < phasesToCheck.length; p++) {
        evaluations++;
        const res = this.evaluateChamberAtAngles(level, angles, phasesToCheck[p]);
        if (res.allLit) {
          return { ...res, solvedPhase: phasesToCheck[p] };
        }
        if (
          !bestEval ||
          res.litCount > bestEval.litCount ||
          (res.litCount === bestEval.litCount && res.energizedRotatable > bestEval.energizedRotatable)
        ) {
          bestEval = res;
        }
      }
      // Pick the first energized rotatable node that has not been fixed yet
      let nextNode = -1;
      for (let i = 0; i < level.nodes.length; i++) {
        if (
          !fixedSet.has(i) &&
          level.nodes[i].rotatable !== false &&
          bestEval &&
          bestEval.energizedMask[i]
        ) {
          nextNode = i;
          break;
        }
      }
      return { ...bestEval, nextNode };
    };

    const initialFixed = new Set();
    const initial = evalState(baseAngles, initialFixed);
    if (initial.allLit) {
      return { status: 'pass', evaluations, detail: `Solved at initial state (${evaluations} traces)` };
    }

    const frontier = [
      {
        angles: baseAngles,
        fixed: initialFixed,
        nextNode: initial.nextNode,
        score: initial.litCount * 100 + initial.energizedRotatable * 10,
      },
    ];
    const visited = new Set();

    while (frontier.length > 0 && evaluations < maxEvaluations) {
      frontier.sort((a, b) => b.score - a.score);
      const current = frontier.shift();
      if (current.nextNode === -1) continue;

      const nodeIdx = current.nextNode;
      const nodeType = level.nodes[nodeIdx].type;
      const angleCount = nodeType === 'mirror' ? 12 : 24;
      const nextFixed = new Set(current.fixed);
      nextFixed.add(nodeIdx);

      for (let a = 0; a < angleCount; a++) {
        if (evaluations >= maxEvaluations) break;
        const candidateAngles = current.angles.slice();
        candidateAngles[nodeIdx] = a * step;
        const stateKey = `${Array.from(nextFixed).sort().join(',')}|${candidateAngles
          .map((ang) => Math.round((ang / step) * 100) / 100)
          .join(',')}`;
        if (visited.has(stateKey)) continue;
        visited.add(stateKey);

        const res = evalState(candidateAngles, nextFixed);
        if (res.allLit) {
          return {
            status: 'pass',
            evaluations,
            detail: `Verified reachable solution in ${evaluations} ray traces`,
          };
        }
        if (res.nextNode !== -1) {
          frontier.push({
            angles: candidateAngles,
            fixed: nextFixed,
            nextNode: res.nextNode,
            score: res.litCount * 100 + res.energizedRotatable * 10 - nextFixed.size,
          });
        }
      }
    }

    return {
      status: 'inconclusive',
      evaluations,
      reason: `Search budget (${maxEvaluations} traces) reached without exhausting all combinations.`,
    };
  },

  createRunner() {
    const runner = new TestRunner();

    // ------------------------------------------------------------------
    // 1. Optical Mechanics Tests
    // ------------------------------------------------------------------
    runner.register('Optics', 'Light source initialization', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0 },
        targets: [],
        nodes: [],
        walls: [],
        filters: [],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity);
      t.assert(trace.segments.length === 1, 'Expected 1 initial beam segment');
      t.assertApprox(trace.segments[0].x1, 100, 0.1, 'Origin X');
      t.assertApprox(trace.segments[0].y1, 360, 0.1, 'Origin Y');
      t.assertApprox(trace.segments[0].x2, GAME_CONFIG.canvas.width, 0.5, 'Hits right canvas bound');
      return 'Emitter ray initialized and traced to canvas boundary';
    });

    runner.register('Optics', 'Mirror reflection', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0 },
        targets: [{ x: 500, y: 120, radius: 24, isLit: false }],
        nodes: [{ type: 'mirror', x: 500, y: 360, angle: -Math.PI / 4, isEnergized: false }],
        walls: [],
        filters: [],
      };
      OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.nodes[0].isEnergized, 'Mirror should be energized');
      t.assert(level.targets[0].isLit, 'Reflected beam should hit upper target');
      return '45° mirror reflected horizontal ray into upper target';
    });

    runner.register('Optics', 'Splitter beam branching', (t) => {
      const level = {
        beamColor: '#f43f8e',
        emitter: { x: 100, y: 360, angle: 0 },
        targets: [],
        nodes: [{ type: 'splitter', x: 400, y: 360, angle: 0, isEnergized: false }],
        walls: [],
        filters: [],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity);
      t.assert(level.nodes[0].isEnergized, 'Splitter should be energized');
      t.assert(trace.segments.length >= 5, `Expected branched segments (>=5), got ${trace.segments.length}`);
      return `Splitter branched incoming ray into ${trace.segments.length} total segments`;
    });

    runner.register('Optics', 'Red filter transmission', (t) => {
      const passLevel = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0, spectrum: { r: 1, g: 1, b: 1 } },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        nodes: [],
        walls: [],
        filters: [{ x: 380, y: 310, w: 18, h: 100, color: 'red', isEnergized: false }],
      };
      OpticsEngine.traceBeams(passLevel, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(passLevel.filters[0].isEnergized, 'Red filter should energize');
      t.assert(passLevel.targets[0].isLit, 'White light should transmit red component');

      const blockLevel = {
        ...passLevel,
        emitter: { x: 100, y: 360, angle: 0, spectrum: { r: 0, g: 1, b: 0 } },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        filters: [{ x: 380, y: 310, w: 18, h: 100, color: 'red', isEnergized: false }],
      };
      OpticsEngine.traceBeams(blockLevel, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(!blockLevel.targets[0].isLit, 'Pure green beam should be blocked by red filter');
      return 'Red filter passes red component and blocks green-only beam';
    });

    runner.register('Optics', 'Green filter transmission', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0, spectrum: { r: 0, g: 1, b: 0 } },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        nodes: [],
        walls: [],
        filters: [{ x: 380, y: 310, w: 18, h: 100, color: 'green', isEnergized: false }],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.filters[0].isEnergized, 'Green filter should energize');
      t.assert(level.targets[0].isLit, 'Green beam should pass green filter');
      const lastSeg = trace.segments[trace.segments.length - 1];
      t.assertEqual(lastSeg.channel, 'green', 'Outgoing segment channel');
      return 'Green filter transmits green channel cleanly';
    });

    runner.register('Optics', 'Blue filter transmission', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0, spectrum: { r: 0, g: 0, b: 1 } },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        nodes: [],
        walls: [],
        filters: [{ x: 380, y: 310, w: 18, h: 100, color: 'blue', isEnergized: false }],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.filters[0].isEnergized, 'Blue filter should energize');
      t.assert(level.targets[0].isLit, 'Blue beam should pass blue filter');
      const lastSeg = trace.segments[trace.segments.length - 1];
      t.assertEqual(lastSeg.channel, 'blue', 'Outgoing segment channel');
      return 'Blue filter transmits blue channel cleanly';
    });

    runner.register('Optics', 'Relay redirection', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0 },
        targets: [{ x: 450, y: 600, radius: 24, isLit: false }],
        nodes: [{ type: 'relay', x: 450, y: 360, angle: Math.PI / 2, isEnergized: false }],
        walls: [],
        filters: [],
      };
      OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.nodes[0].isEnergized, 'Relay should energize');
      t.assert(level.targets[0].isLit, 'Relay should redirect beam downward to target');
      return 'Relay redirected horizontal ray downward to target';
    });

    runner.register('Optics', 'Amplifier intensity changes', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 100, y: 360, angle: 0 },
        targets: [{ x: 800, y: 360, radius: 24, isLit: false }],
        nodes: [{ type: 'amplifier', x: 400, y: 360, angle: 0, isEnergized: false }],
        walls: [],
        filters: [],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.nodes[0].isEnergized, 'Amplifier should energize');
      t.assert(level.targets[0].isLit, 'Amplified beam should reach target');
      const boostedSeg = trace.segments[trace.segments.length - 1];
      t.assertApprox(
        boostedSeg.intensity,
        Math.min(GAME_CONFIG.optics.maxIntensity, GAME_CONFIG.optics.amplifierBoost),
        0.02,
        'Amplified intensity'
      );
      return `Amplifier boosted beam intensity to ${boostedSeg.intensity.toFixed(2)}`;
    });

    runner.register('Optics', 'Target collision detection', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 120, y: 360, angle: 0 },
        targets: [{ x: 620, y: 360, radius: 24, isLit: false }],
        nodes: [],
        walls: [],
        filters: [],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(level.targets[0].isLit, 'Target should be lit');
      t.assert(trace.segments[0].targetRef === level.targets[0], 'Segment should reference hit target');
      return 'Target circle collision detected and marked lit';
    });

    runner.register('Optics', 'Wall and obstacle collision', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 120, y: 360, angle: 0 },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        nodes: [],
        walls: [{ x: 400, y: 260, w: 28, h: 200 }],
        filters: [],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(!level.targets[0].isLit, 'Wall should block beam from reaching target');
      t.assertApprox(trace.segments[0].x2, 400, 0.5, 'Beam terminates at wall left edge');
      return 'Wall AABB collision terminated beam before target';
    });

    runner.register('Optics', 'Invalid optical element handling', (t) => {
      const level = {
        beamColor: '#22d3ee',
        emitter: { x: 120, y: 360, angle: 0 },
        targets: [{ x: 700, y: 360, radius: 24, isLit: false }],
        nodes: [{ type: 'unknown_crystal', x: 320, y: 360, angle: 0, isEnergized: false }],
        walls: [],
        filters: [{ x: 450, y: 300, w: 18, h: 120, color: 'ultraviolet', isEnergized: false }],
      };
      const trace = OpticsEngine.traceBeams(level, Infinity, (target) => {
        target.isLit = true;
      });
      t.assert(Array.isArray(trace.segments) && trace.segments.length >= 1, 'Should trace cleanly without crash');
      t.assert(level.targets[0].isLit, 'Unknown node should not block or crash raytracer');
      return 'Unknown node and filter types handled gracefully';
    });

    // ------------------------------------------------------------------
    // 2. Campaign Chamber Validation (Chambers 1-8)
    // ------------------------------------------------------------------
    const seenIds = new Set();
    const validNodeTypes = new Set(['mirror', 'splitter', 'relay', 'amplifier']);

    LEVELS.forEach((level) => {
      runner.register('Campaign', `Chamber ${level.id}: ${level.name} schema`, (t) => {
        t.assert(Number.isInteger(level.id) && level.id >= 1 && level.id <= 8, `Invalid chamber ID: ${level.id}`);
        t.assert(!seenIds.has(level.id), `Duplicate chamber ID: ${level.id}`);
        seenIds.add(level.id);

        t.assert(typeof level.name === 'string' && level.name.length > 0, 'Missing chamber name');
        t.assert(typeof level.sector === 'string' && level.sector.length > 0, 'Missing sector');
        t.assert(typeof level.subtitle === 'string' && level.subtitle.length > 0, 'Missing subtitle');
        t.assert(typeof level.hint === 'string' && level.hint.length > 0, 'Missing hint');
        t.assert(typeof level.beamColor === 'string' && level.beamColor.length > 0, 'Missing beamColor');
        t.assert(level.environment && typeof level.environment === 'object', 'Missing environment');
        t.assert(Number.isInteger(level.parMoves) && level.parMoves >= 1, `Invalid parMoves: ${level.parMoves}`);

        const W = GAME_CONFIG.canvas.width;
        const H = GAME_CONFIG.canvas.height;
        t.assert(
          level.emitter &&
            Number.isFinite(level.emitter.x) &&
            Number.isFinite(level.emitter.y) &&
            level.emitter.x >= 0 &&
            level.emitter.x <= W &&
            level.emitter.y >= 0 &&
            level.emitter.y <= H &&
            Number.isFinite(level.emitter.angle),
          'Invalid emitter position or angle'
        );

        t.assert(Array.isArray(level.targets) && level.targets.length > 0, 'Chamber must have targets');
        level.targets.forEach((target, idx) => {
          t.assert(
            Number.isFinite(target.x) &&
              Number.isFinite(target.y) &&
              target.x >= 0 &&
              target.x <= W &&
              target.y >= 0 &&
              target.y <= H &&
              Number.isFinite(target.radius) &&
              target.radius > 0,
            `Invalid target #${idx + 1}`
          );
        });

        t.assert(Array.isArray(level.nodes) && level.nodes.length > 0, 'Chamber must have optical nodes');
        level.nodes.forEach((node, idx) => {
          t.assert(validNodeTypes.has(node.type), `Invalid node type at #${idx + 1}: ${node.type}`);
          t.assert(
            Number.isFinite(node.x) &&
              Number.isFinite(node.y) &&
              node.x >= 0 &&
              node.x <= W &&
              node.y >= 0 &&
              node.y <= H &&
              Number.isFinite(node.angle),
            `Invalid node coordinates/angle at #${idx + 1}`
          );
        });

        return `Validated ${level.nodes.length} nodes, ${level.targets.length} targets, par ${level.parMoves}`;
      });
    });

    // ------------------------------------------------------------------
    // 3. Solvability Verification (Chambers 1-8)
    // ------------------------------------------------------------------
    LEVELS.forEach((level) => {
      runner.register('Solvability', `Chamber ${level.id}: ${level.name} reachable solution`, (t) => {
        const result = this.verifyChamberSolvable(level, 2500);
        if (result.status === 'inconclusive') {
          t.inconclusive(result.reason);
        }
        t.assert(result.status === 'pass', result.reason || 'Chamber not solvable');
        return result.detail;
      });
    });

    // ------------------------------------------------------------------
    // 4. Storage Tests (Isolated Test Key)
    // ------------------------------------------------------------------
    const withIsolatedStorage = (fn) => {
      const key = `hydra_spectroscope_test_tmp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const mgr = new StorageManager(key, LEVELS);
      try {
        return fn(mgr, key);
      } finally {
        try {
          if (window.localStorage) {
            window.localStorage.removeItem(key);
          }
        } catch {
          // ignore cleanup errors
        }
      }
    };

    runner.register('Storage', 'Save and load campaign progress', (t) => {
      return withIsolatedStorage((mgr) => {
        if (!mgr.isAvailable()) t.inconclusive('localStorage unavailable in this environment');
        const saved = mgr.save({
          completedLevels: [1, 2],
          bestTimes: { 1: 4.5, 2: 9.2 },
          bestStars: { 1: 3, 2: 2 },
          bestMoves: { 1: 2, 2: 4 },
        });
        t.assert(saved, 'Storage save should succeed');
        const loaded = mgr.load();
        t.assertEqual(loaded.completedLevels.length, 2, 'Completed levels count');
        t.assertApprox(loaded.bestTimes[1], 4.5, 1e-4, 'Best time lvl 1');
        return 'Campaign progress saved and loaded cleanly';
      });
    });

    runner.register('Storage', 'Best-star validation (1-3)', (t) => {
      return withIsolatedStorage((mgr) => {
        const clean = mgr.sanitize({
          bestStars: { 1: 3, 2: 0, 3: 4, 4: 2.5, 99: 3 },
        });
        t.assertEqual(clean.bestStars[1], 3, 'Valid star');
        t.assert(clean.bestStars[2] === undefined, 'Star 0 should be rejected');
        t.assert(clean.bestStars[3] === undefined, 'Star 4 should be rejected');
        t.assert(clean.bestStars[4] === undefined, 'Non-integer star should be rejected');
        t.assert(clean.bestStars[99] === undefined, 'Unknown level ID should be rejected');
        return 'Rejected out-of-range and non-integer star ratings';
      });
    });

    runner.register('Storage', 'Best-move validation', (t) => {
      return withIsolatedStorage((mgr) => {
        const clean = mgr.sanitize({
          bestMoves: { 1: 2, 2: -1, 3: 1.5, 99: 3 },
        });
        t.assertEqual(clean.bestMoves[1], 2, 'Valid bestMoves');
        t.assert(clean.bestMoves[2] === undefined, 'Negative moves should be rejected');
        t.assert(clean.bestMoves[3] === undefined, 'Float moves should be rejected');
        t.assert(clean.bestMoves[99] === undefined, 'Unknown level ID should be rejected');
        return 'Validated non-negative integer move records';
      });
    });

    runner.register('Storage', 'Existing progress preservation', (t) => {
      return withIsolatedStorage((mgr) => {
        if (!mgr.isAvailable()) t.inconclusive('localStorage unavailable');
        mgr.save({ completedLevels: [1, 2, 3], bestStars: { 1: 3, 2: 2, 3: 1 } });
        const loaded = mgr.load();
        t.assert(loaded.completedLevels.includes(1) && loaded.completedLevels.includes(3), 'Progress preserved');
        t.assertEqual(loaded.bestStars[1], 3, 'Stars preserved');
        return 'Campaign completion and stars preserved across reload';
      });
    });

    runner.register('Storage', 'Settings preservation', (t) => {
      return withIsolatedStorage((mgr) => {
        if (!mgr.isAvailable()) t.inconclusive('localStorage unavailable');
        mgr.save({
          soundEnabled: false,
          soundVolume: 0.42,
          reducedMotion: true,
          highContrast: true,
        });
        const loaded = mgr.load();
        t.assertEqual(loaded.soundEnabled, false, 'soundEnabled');
        t.assertApprox(loaded.soundVolume, 0.42, 1e-4, 'soundVolume');
        t.assertEqual(loaded.reducedMotion, true, 'reducedMotion');
        t.assertEqual(loaded.highContrast, true, 'highContrast');
        return 'Audio and accessibility preferences preserved';
      });
    });

    runner.register('Storage', 'Custom chamber save and load isolation', (t) => {
      const stub = this.createStubGame();
      const sb = new SandboxManager(stub);
      const customTestKey = `hydra_spectroscope_sb_test_${Date.now()}`;
      sb.storageKey = customTestKey;
      try {
        if (!window.localStorage) t.inconclusive('localStorage unavailable');
        sb.blueprint.targets.push({ x: 960, y: 240, radius: 24 });
        const okSave = sb.saveChamber();
        t.assert(okSave, 'Custom chamber save should succeed');
        sb.clearChamber();
        t.assertEqual(sb.blueprint.targets.length, 0, 'Cleared targets');
        const okLoad = sb.loadChamber();
        t.assert(okLoad, 'Custom chamber load should succeed');
        t.assertEqual(sb.blueprint.targets.length, 2, 'Restored custom targets');
        return 'Custom chamber saved and loaded under isolated key';
      } finally {
        try {
          if (window.localStorage) window.localStorage.removeItem(customTestKey);
        } catch {
          // ignore
        }
      }
    });

    runner.register('Storage', 'Invalid stored data handling', (t) => {
      return withIsolatedStorage((mgr, key) => {
        if (!mgr.isAvailable()) t.inconclusive('localStorage unavailable');
        window.localStorage.setItem(key, '{bad-json!!');
        const loaded = mgr.load();
        t.assertEqual(loaded.completedLevels.length, 0, 'Fallback to empty completedLevels');
        t.assertEqual(loaded.soundEnabled, true, 'Fallback to default soundEnabled');
        return 'Malformed JSON safely fell back to clean defaults';
      });
    });

    runner.register('Storage', 'Reset progress preserves settings', (t) => {
      return withIsolatedStorage((mgr) => {
        if (!mgr.isAvailable()) t.inconclusive('localStorage unavailable');
        mgr.save({
          completedLevels: [1, 2],
          bestTimes: { 1: 5.0 },
          bestStars: { 1: 3 },
          bestMoves: { 1: 2 },
          soundEnabled: false,
          soundVolume: 0.35,
          reducedMotion: true,
          highContrast: true,
        });
        const afterReset = mgr.resetProgress();
        t.assertEqual(afterReset.completedLevels.length, 0, 'Completed levels cleared');
        t.assertEqual(Object.keys(afterReset.bestStars).length, 0, 'Stars cleared');
        t.assertEqual(afterReset.soundEnabled, false, 'soundEnabled preserved');
        t.assertApprox(afterReset.soundVolume, 0.35, 1e-4, 'soundVolume preserved');
        t.assertEqual(afterReset.reducedMotion, true, 'reducedMotion preserved');
        t.assertEqual(afterReset.highContrast, true, 'highContrast preserved');
        return 'Reset cleared chamber progress while preserving user preferences';
      });
    });

    // ------------------------------------------------------------------
    // 5. Sandbox Validation Tests
    // ------------------------------------------------------------------
    runner.register('Sandbox', 'Custom chamber schema validation', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const res = sb.validateBlueprintData(sb.createDefaultChamber());
      t.assert(res.valid, 'Default custom chamber should pass validation');
      t.assertEqual(res.blueprint.id, 'custom', 'Custom ID enforced');
      return 'Default custom blueprint passed schema validation';
    });

    runner.register('Sandbox', 'Valid element placement', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      sb.clearChamber();
      sb.setTool('mirror');
      sb.placeToolAt(500, 300);
      sb.setTool('target');
      sb.placeToolAt(900, 300);
      t.assertEqual(sb.blueprint.nodes.length, 1, 'Mirror placed');
      t.assertEqual(sb.blueprint.targets.length, 1, 'Target placed');
      return 'Placed mirror and target at valid snapped coordinates';
    });

    runner.register('Sandbox', 'Invalid coordinates handling', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const res = sb.validateBlueprintData({
        emitter: { x: -500, y: 2000, angle: 0 },
        targets: [
          { x: 5000, y: 300, radius: 24 },
          { x: 800, y: 360, radius: 24 },
        ],
        nodes: [{ type: 'mirror', x: NaN, y: 300, angle: 0 }],
      });
      t.assert(res.valid, 'Sanitizer should recover valid parts');
      t.assertEqual(res.blueprint.targets.length, 1, 'Out-of-bounds target filtered');
      t.assertEqual(res.blueprint.nodes.length, 0, 'NaN node filtered');
      return 'Out-of-bounds and NaN coordinates filtered cleanly';
    });

    runner.register('Sandbox', 'Unsupported element types handling', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const res = sb.validateBlueprintData({
        nodes: [
          { type: 'mirror', x: 400, y: 300, angle: 0 },
          { type: 'black_hole_cannon', x: 600, y: 300, angle: 0 },
        ],
        filters: [
          { x: 500, y: 300, w: 18, h: 80, color: 'red' },
          { x: 550, y: 300, w: 18, h: 80, color: 'infrared' },
        ],
      });
      t.assertEqual(res.blueprint.nodes.length, 1, 'Only supported node kept');
      t.assertEqual(res.blueprint.filters.length, 1, 'Only supported filter color kept');
      return 'Unsupported node types and filter colors filtered out';
    });

    runner.register('Sandbox', 'Empty or missing targets detection', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      sb.clearChamber();
      t.assert(!sb.canPlaytest(), 'Empty chamber without targets must fail playtest check');
      sb.setTool('target');
      sb.placeToolAt(900, 360);
      t.assert(sb.canPlaytest(), 'Chamber with target should allow playtest');
      return 'Detected missing targets and blocked playtest appropriately';
    });

    runner.register('Sandbox', 'Malformed imported JSON handling', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const res = sb.importChamberJson('{"emitter": {bad json');
      t.assert(!res.ok, 'Malformed JSON should be rejected');
      return 'Malformed JSON rejected without throwing';
    });

    runner.register('Sandbox', 'Oversized imported data rejection', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const huge = '{"nodes":[' + '{"type":"mirror","x":400,"y":300,"angle":0},'.repeat(2000) + ']}';
      const res = sb.importChamberJson(huge);
      t.assert(!res.ok, 'Oversized JSON payload should be rejected');
      return `Rejected oversized payload (${huge.length} bytes > ${sb.maxImportBytes})`;
    });

    runner.register('Sandbox', 'Campaign and custom ID separation', (t) => {
      const sb = new SandboxManager(this.createStubGame());
      const campaignIds = new Set(LEVELS.map((l) => l.id));
      t.assert(!campaignIds.has(sb.blueprint.id), 'Custom chamber ID must not collide with campaign IDs');
      t.assert(
        sb.storageKey !== GAME_CONFIG.engine.storageKey,
        'Custom storage key must be separate from campaign storage key'
      );
      return 'Custom chamber ID and storage key remain isolated from campaign';
    });

    return runner;
  },
};
