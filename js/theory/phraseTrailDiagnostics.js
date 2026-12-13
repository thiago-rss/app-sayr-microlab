// @ts-check
/**
 * phraseTrailDiagnostics.js — Rastro Vivo de Fraseado (4 nos com TTL) & Diagnostico por Grau
 * (Sayr MicroLab v1.8.0).
 */
import { NOTE_NAMES_12 } from './scalaKbm.js';

export const PHRASE_MAX_NODES = 4;
export const PHRASE_DEFAULT_TTL_MS = 4500;

/**
 * Calcula o desvio em cents ([-100, +100]) de uma frequencia para a nota 12-TET mais proxima.
 * @param {number} freqHz
 * @param {number} [a4Hz]
 */
export function computeNearest12TetOffset(freqHz, a4Hz = 440) {
  const f = Number(freqHz);
  const a4 = Number(a4Hz) || 440;
  if (!Number.isFinite(f) || f <= 16) return { noteName: 'C', centsOffset: 0, midiNearest: 60 };
  const midiFloat = 69 + 12 * Math.log2(f / a4);
  const midiNearest = Math.round(midiFloat);
  const centsOffset = Number(((midiFloat - midiNearest) * 100).toFixed(1));
  const pc = ((midiNearest % 12) + 12) % 12;
  return { noteName: NOTE_NAMES_12[pc], centsOffset, midiNearest };
}

export class PhraseTrailTracker {
  constructor(maxNodes = PHRASE_MAX_NODES, ttlMs = PHRASE_DEFAULT_TTL_MS) {
    this.maxNodes = Math.max(1, Math.min(8, Math.trunc(Number(maxNodes) || PHRASE_MAX_NODES)));
    this.ttlMs = Math.max(500, Math.trunc(Number(ttlMs) || PHRASE_DEFAULT_TTL_MS));
    /** @type {Array<{ id: string, source: 'stage' | 'mic', noteName: string, freqHz: number, centsOffset: number, ts: number }>} */
    this.nodes = [];
    /** @type {Array<{ noteName: string, source: 'stage' | 'mic', absCents: number, signedCents: number, ts: number }>} */
    this.history = [];
    this._seq = 0;
  }

  /**
   * Registra evento de fraseado (palco ou microfone) e expira nos antigos.
   * @param {{ source: 'stage' | 'mic', noteName?: string, freqHz: number, centsOffset?: number, nowMs?: number }} ev
   */
  pushEvent(ev) {
    const now = typeof ev.nowMs === 'number' ? ev.nowMs : Date.now();
    this.prune(now);
    const f = Number(ev.freqHz);
    if (!Number.isFinite(f) || f <= 16) return null;

    const nearest = computeNearest12TetOffset(f, 440);
    const noteName = String(ev.noteName || nearest.noteName);
    const centsOffset = typeof ev.centsOffset === 'number' && Number.isFinite(ev.centsOffset)
      ? Number(ev.centsOffset.toFixed(1))
      : nearest.centsOffset;

    this._seq += 1;
    const item = {
      id: 'pt_' + this._seq,
      source: ev.source === 'mic' ? 'mic' : 'stage',
      noteName,
      freqHz: Number(f.toFixed(2)),
      centsOffset,
      ts: now
    };
    this.nodes.push(item);
    if (this.nodes.length > this.maxNodes) {
      this.nodes.splice(0, this.nodes.length - this.maxNodes);
    }

    this.history.push({
      noteName,
      source: item.source,
      absCents: Number(Math.abs(centsOffset).toFixed(1)),
      signedCents: centsOffset,
      ts: now
    });
    if (this.history.length > 160) {
      this.history.shift();
    }
    return item;
  }

  /**
   * Remove nos expirados pelo TTL.
   * @param {number} [nowMs]
   */
  prune(nowMs = Date.now()) {
    this.nodes = this.nodes.filter((n) => (nowMs - n.ts) <= this.ttlMs);
    return this.nodes;
  }

  clear() {
    this.nodes = [];
    this.history = [];
  }

  /**
   * Resume precisao media em |cents| e tendencia ('locked' | 'sharp' | 'flat') por nota.
   */
  summarizeByDegree() {
    /** @type {Map<string, { noteName: string, count: number, sumAbs: number, sumSigned: number }>} */
    const map = new Map();
    for (const h of this.history) {
      let cur = map.get(h.noteName);
      if (!cur) {
        cur = { noteName: h.noteName, count: 0, sumAbs: 0, sumSigned: 0 };
        map.set(h.noteName, cur);
      }
      cur.count += 1;
      cur.sumAbs += h.absCents;
      cur.sumSigned += h.signedCents;
    }

    const degrees = [];
    let totalAbs = 0;
    let totalCount = 0;

    for (const d of map.values()) {
      const avgAbsCents = Number((d.sumAbs / d.count).toFixed(1));
      const avgSigned = d.sumSigned / d.count;
      const tendency = avgAbsCents <= 6 ? 'locked' : (avgSigned > 0 ? 'sharp' : 'flat');
      totalAbs += d.sumAbs;
      totalCount += d.count;
      degrees.push({
        noteName: d.noteName,
        count: d.count,
        avgAbsCents,
        tendency
      });
    }

    degrees.sort((a, b) => b.count - a.count);
    return {
      totalSamples: totalCount,
      overallAbsCents: totalCount ? Number((totalAbs / totalCount).toFixed(1)) : 0,
      degrees: degrees.slice(0, 8)
    };
  }

  exportJson() {
    const summary = this.summarizeByDegree();
    return JSON.stringify({
      kind: 'microlab-phrase-diagnostics',
      version: 1,
      activeNodes: this.nodes,
      summary,
      history: this.history
    }, null, 2);
  }

  exportCsv() {
    const summary = this.summarizeByDegree();
    const lines = ['Note,Samples,AvgAbsCents,Tendency'];
    for (const d of summary.degrees) {
      lines.push([d.noteName, d.count, d.avgAbsCents.toFixed(1), d.tendency].join(','));
    }
    return lines.join('\n') + '\n';
  }
}
