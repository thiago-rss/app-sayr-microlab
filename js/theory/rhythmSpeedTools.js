// @ts-check
/**
 * rhythmSpeedTools.js — Tap Tempo & Speed Trainer para o Progression Player
 * (Sayr MicroLab v1.10.0).
 */
import { clampProgressionBpm } from './progressionPlayer.js';

export class TapTempoTracker {
  constructor(maxTaps = 6, resetGapMs = 2500) {
    this.maxTaps = Math.max(2, maxTaps);
    this.resetGapMs = Math.max(800, resetGapMs);
    /** @type {number[]} */
    this.taps = [];
    this.lastBpm = null;
  }

  /**
   * Registra um toque e retorna o BPM calculado (ou null no primeiro toque).
   * @param {number} [nowMs]
   * @returns {number | null}
   */
  tap(nowMs = Date.now()) {
    const t = Number(nowMs);
    if (!Number.isFinite(t)) return null;
    if (this.taps.length && (t - this.taps[this.taps.length - 1]) > this.resetGapMs) {
      this.taps = [];
    }
    this.taps.push(t);
    if (this.taps.length > this.maxTaps) {
      this.taps.shift();
    }
    if (this.taps.length < 2) return null;

    const diffs = [];
    for (let i = 1; i < this.taps.length; i += 1) {
      const d = this.taps[i] - this.taps[i - 1];
      if (d > 150 && d <= this.resetGapMs) diffs.push(d);
    }
    if (!diffs.length) return null;
    const avgMs = diffs.reduce((acc, v) => acc + v, 0) / diffs.length;
    const bpm = clampProgressionBpm(Math.round(60000 / avgMs));
    this.lastBpm = bpm;
    return bpm;
  }

  reset() {
    this.taps = [];
    this.lastBpm = null;
  }
}

export class SpeedTrainerController {
  constructor() {
    this.enabled = false;
    this.stepBpm = 4;
    this.targetBpm = 120;
    this.everyCycles = 1;
    this.cyclesCompleted = 0;
  }

  configure(opts = {}) {
    if (typeof opts.enabled === 'boolean') this.enabled = opts.enabled;
    if (opts.stepBpm !== undefined) {
      this.stepBpm = Math.max(1, Math.min(20, Math.round(Number(opts.stepBpm) || 4)));
    }
    if (opts.targetBpm !== undefined) {
      this.targetBpm = clampProgressionBpm(opts.targetBpm);
    }
    if (opts.everyCycles !== undefined) {
      this.everyCycles = Math.max(1, Math.min(8, Math.round(Number(opts.everyCycles) || 1)));
    }
    if (!this.enabled) this.cyclesCompleted = 0;
  }

  resetCycles() {
    this.cyclesCompleted = 0;
  }

  /**
   * Chamado ao concluir um ciclo completo da progressao. Retorna o proximo BPM.
   * @param {number} currentBpm
   * @returns {number}
   */
  advanceCycle(currentBpm) {
    const cur = clampProgressionBpm(currentBpm);
    if (!this.enabled) return cur;
    this.cyclesCompleted += 1;
    if (this.cyclesCompleted % this.everyCycles !== 0) return cur;
    if (cur >= this.targetBpm) return cur;
    return clampProgressionBpm(Math.min(this.targetBpm, cur + this.stepBpm));
  }
}
