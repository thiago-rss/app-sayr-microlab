// @ts-check
/**
 * earSpacedReview.js — Motor de Revisao Espacada (SRS / SM-2) para o Treinador Auditivo Microtonal
 * (Sayr MicroLab v1.9.0).
 */
import { EAR_INTERVAL_POOL } from './microEarTrainer.js';

export const EAR_SRS_STORAGE_KEY = 'sayr_microlab_ear_srs_v1';
const DAY_MS = 86400000;

function defaultCard() {
  return {
    reps: 0,
    intervalDays: 0,
    ease: 2.3,
    dueAt: 0,
    lapses: 0,
    totalReviews: 0,
    correctReviews: 0
  };
}

function sanitizeCard(raw) {
  if (!raw || typeof raw !== 'object') return defaultCard();
  return {
    reps: Math.max(0, Math.min(50, Math.trunc(Number(raw.reps) || 0))),
    intervalDays: Math.max(0, Math.min(365, Number(raw.intervalDays) || 0)),
    ease: Math.max(1.3, Math.min(2.8, Number(raw.ease) || 2.3)),
    dueAt: Math.max(0, Number(raw.dueAt) || 0),
    lapses: Math.max(0, Math.min(500, Math.trunc(Number(raw.lapses) || 0))),
    totalReviews: Math.max(0, Math.min(10000, Math.trunc(Number(raw.totalReviews) || 0))),
    correctReviews: Math.max(0, Math.min(10000, Math.trunc(Number(raw.correctReviews) || 0)))
  };
}

export class EarSpacedReviewStore {
  constructor() {
    /** @type {Record<string, ReturnType<typeof defaultCard>>} */
    this.cards = Object.create(null);
    this.load();
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(EAR_SRS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Object.prototype.hasOwnProperty.call(parsed, '__proto__')) return;
      const validIds = new Set(EAR_INTERVAL_POOL.map((i) => i.id));
      const next = Object.create(null);
      for (const id of validIds) {
        if (parsed.cards && Object.prototype.hasOwnProperty.call(parsed.cards, id)) {
          next[id] = sanitizeCard(parsed.cards[id]);
        }
      }
      this.cards = next;
    } catch {}
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(EAR_SRS_STORAGE_KEY, JSON.stringify({
        kind: 'microlab-ear-srs',
        version: 1,
        cards: this.cards
      }));
    } catch {}
  }

  getCard(intervalId) {
    return this.cards[intervalId] || defaultCard();
  }

  /**
   * Registra uma resposta no card SRS e recalcula o proximo agendamento.
   * @param {string} intervalId
   * @param {boolean} correct
   * @param {number} [nowMs]
   */
  recordReview(intervalId, correct, nowMs = Date.now()) {
    const valid = EAR_INTERVAL_POOL.some((i) => i.id === intervalId);
    if (!valid) return null;
    const prev = this.getCard(intervalId);
    const next = { ...prev };
    next.totalReviews += 1;

    if (correct) {
      next.correctReviews += 1;
      next.reps += 1;
      if (next.reps === 1) next.intervalDays = 1;
      else if (next.reps === 2) next.intervalDays = 3;
      else next.intervalDays = Math.min(180, Math.max(4, Math.round(next.intervalDays * next.ease)));
      next.ease = Number(Math.min(2.8, next.ease + 0.1).toFixed(2));
      next.dueAt = nowMs + next.intervalDays * DAY_MS;
    } else {
      next.reps = 0;
      next.lapses += 1;
      next.intervalDays = 0;
      next.ease = Number(Math.max(1.3, next.ease - 0.2).toFixed(2));
      next.dueAt = nowMs;
    }

    this.cards[intervalId] = next;
    this.save();
    return next;
  }

  /**
   * Lista IDs elegiveis na categoria solicitada ordenados por prioridade de revisao.
   * @param {string} [category]
   * @param {number} [nowMs]
   */
  getDueIds(category = 'all', nowMs = Date.now()) {
    const pool = category === 'all'
      ? EAR_INTERVAL_POOL
      : EAR_INTERVAL_POOL.filter((i) => i.category === category);
    const items = pool.length ? pool : EAR_INTERVAL_POOL;

    return items
      .filter((item) => {
        const card = this.cards[item.id];
        return !card || card.dueAt <= nowMs;
      })
      .sort((a, b) => {
        const ca = this.cards[a.id];
        const cb = this.cards[b.id];
        const lapA = ca ? ca.lapses : 0;
        const lapB = cb ? cb.lapses : 0;
        if (lapA !== lapB) return lapB - lapA;
        const dueA = ca ? ca.dueAt : 0;
        const dueB = cb ? cb.dueAt : 0;
        return dueA - dueB;
      })
      .map((i) => i.id);
  }

  /**
   * Seleciona o proximo intervalo pendente no SRS (evitando repetir o anterior se houver outro).
   * @param {string} [category]
   * @param {string} [prevTargetId]
   * @param {number} [nowMs]
   */
  pickNextDueId(category = 'all', prevTargetId = '', nowMs = Date.now()) {
    const due = this.getDueIds(category, nowMs);
    if (!due.length) return '';
    if (due.length > 1 && prevTargetId && due[0] === prevTargetId) {
      return due[1];
    }
    return due[0];
  }

  /**
   * Gera resumo estatistico do SRS para a categoria ativa.
   * @param {string} [category]
   * @param {number} [nowMs]
   */
  getSummary(category = 'all', nowMs = Date.now()) {
    const pool = category === 'all'
      ? EAR_INTERVAL_POOL
      : EAR_INTERVAL_POOL.filter((i) => i.category === category);
    const items = pool.length ? pool : EAR_INTERVAL_POOL;

    let dueCount = 0;
    let masteredCount = 0;
    let totalReviews = 0;
    let correctReviews = 0;

    const details = items.map((item) => {
      const card = this.cards[item.id] || defaultCard();
      const isDue = !this.cards[item.id] || card.dueAt <= nowMs;
      const isMastered = card.reps >= 2 && !isDue;
      if (isDue) dueCount += 1;
      if (isMastered) masteredCount += 1;
      totalReviews += card.totalReviews;
      correctReviews += card.correctReviews;
      return {
        id: item.id,
        ratio: item.ratio,
        item,
        reps: card.reps,
        lapses: card.lapses,
        intervalDays: card.intervalDays,
        isDue,
        isMastered
      };
    });

    details.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      if (a.lapses !== b.lapses) return b.lapses - a.lapses;
      return a.reps - b.reps;
    });

    return {
      totalItems: items.length,
      dueCount,
      masteredCount,
      totalReviews,
      retentionPct: totalReviews ? Math.round((correctReviews / totalReviews) * 100) : 0,
      queuePreview: details.slice(0, 5)
    };
  }

  reset() {
    this.cards = Object.create(null);
    this.save();
  }
}
