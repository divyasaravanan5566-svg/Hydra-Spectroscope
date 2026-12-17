'use strict';

/**
 * Persistence and settings manager for HYDRA SPECTROSCOPE.
 * Handles safe localStorage access, JSON parsing, and schema validation.
 */
class StorageManager {
  constructor(storageKey = GAME_CONFIG.engine.storageKey, levels = LEVELS) {
    this.storageKey = storageKey;
    this.validLevelIds = new Set(levels.map((l) => l.id));
  }

  getDefaults() {
    return {
      completedLevels: [],
      bestTimes: {},
      bestStars: {},
      bestMoves: {},
      soundEnabled: true,
      soundVolume: 0.75,
      reducedMotion: null,
      highContrast: false,
    };
  }

  isAvailable() {
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return false;
      }
      const probeKey = `${this.storageKey}__probe`;
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return true;
    } catch {
      return false;
    }
  }

  sanitize(data) {
    const clean = this.getDefaults();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return clean;
    }

    if (Array.isArray(data.completedLevels)) {
      const uniqueIds = new Set();
      for (let i = 0; i < data.completedLevels.length; i++) {
        const id = Number(data.completedLevels[i]);
        if (this.validLevelIds.has(id)) {
          uniqueIds.add(id);
        }
      }
      clean.completedLevels = Array.from(uniqueIds);
    }

    if (data.bestTimes && typeof data.bestTimes === 'object' && !Array.isArray(data.bestTimes)) {
      Object.entries(data.bestTimes).forEach(([key, time]) => {
        const numericId = Number(key);
        if (
          this.validLevelIds.has(numericId) &&
          typeof time === 'number' &&
          Number.isFinite(time) &&
          time >= 0
        ) {
          clean.bestTimes[numericId] = time;
        }
      });
    }

    if (data.bestStars && typeof data.bestStars === 'object' && !Array.isArray(data.bestStars)) {
      Object.entries(data.bestStars).forEach(([key, stars]) => {
        const numericId = Number(key);
        if (
          this.validLevelIds.has(numericId) &&
          typeof stars === 'number' &&
          Number.isInteger(stars) &&
          stars >= 1 &&
          stars <= 3
        ) {
          clean.bestStars[numericId] = stars;
        }
      });
    }

    if (data.bestMoves && typeof data.bestMoves === 'object' && !Array.isArray(data.bestMoves)) {
      Object.entries(data.bestMoves).forEach(([key, moves]) => {
        const numericId = Number(key);
        if (
          this.validLevelIds.has(numericId) &&
          typeof moves === 'number' &&
          Number.isInteger(moves) &&
          moves >= 0
        ) {
          clean.bestMoves[numericId] = moves;
        }
      });
    }

    if (typeof data.soundEnabled === 'boolean') {
      clean.soundEnabled = data.soundEnabled;
    }

    if (typeof data.soundVolume === 'number' && Number.isFinite(data.soundVolume)) {
      clean.soundVolume = Math.max(0, Math.min(1, data.soundVolume));
    }

    if (typeof data.reducedMotion === 'boolean') {
      clean.reducedMotion = data.reducedMotion;
    }

    if (typeof data.highContrast === 'boolean') {
      clean.highContrast = data.highContrast;
    }

    return clean;
  }

  load() {
    try {
      if (!window.localStorage) return this.getDefaults();
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return this.getDefaults();
      const parsed = JSON.parse(raw);
      return this.sanitize(parsed);
    } catch {
      return this.getDefaults();
    }
  }

  save(state) {
    try {
      if (!window.localStorage) return false;
      const payload = this.sanitize(state);
      window.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  resetProgress() {
    const current = this.load();
    const nextState = {
      ...current,
      completedLevels: [],
      bestTimes: {},
      bestStars: {},
      bestMoves: {},
    };
    this.save(nextState);
    return nextState;
  }
}
