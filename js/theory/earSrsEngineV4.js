// @ts-check
/**
 * earSrsEngineV4.js — Revisao Espacada (SM-2 simplificado) para o Treinador Auditivo Microtonal v4.1.0
 */
import { EAR_INTERVAL_POOL, createEarQuestion } from './microEarTrainer.js';

const SRS_STORAGE_KEY = 'sayr_microlab_v4_ear_srs';
const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export function loadEarSrsStore() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveEarSrsStore(store) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

export function clearEarSrsStore() {
  if (typeof localStorage !== 'undefined') {
    try { localStorage.removeItem(SRS_STORAGE_KEY); } catch {}
  }
  return {};
}

export function recordEarSrsOutcome(store, itemId, correct, nowMs = Date.now()) {
  const next = { ...(store || {}) };
  const prev = next[itemId] || { box: 0, reps: 0, hits: 0, dueAt: 0 };
  const reps = prev.reps + 1;
  const hits = prev.hits + (correct ? 1 : 0);
  const box = correct ? Math.min(INTERVAL_DAYS.length - 1, prev.box + 1) : 0;
  const days = INTERVAL_DAYS[box];
  const dueAt = correct ? (nowMs + days * 86400000) : nowMs;
  next[itemId] = { box, reps, hits, dueAt };
  saveEarSrsStore(next);
  return next;
}

export function getEarSrsSummary(store, category = 'all', nowMs = Date.now()) {
  const pool = category === 'all' ? EAR_INTERVAL_POOL : EAR_INTERVAL_POOL.filter((x) => x.category === category);
  let dueCount = 0;
  let masteredCount = 0;
  let totalReps = 0;
  let totalHits = 0;

  for (const item of pool) {
    const rec = store?.[item.id];
    if (!rec || rec.dueAt <= nowMs) dueCount += 1;
    if (rec && rec.box >= 3) masteredCount += 1;
    if (rec) {
      totalReps += rec.reps || 0;
      totalHits += rec.hits || 0;
    }
  }
  const retentionPct = totalReps > 0 ? Math.round((totalHits / totalReps) * 100) : 0;
  return { poolSize: pool.length, dueCount, masteredCount, retentionPct };
}

export function createSrsEarQuestion({ store, category = 'thirds', rootHz = 261.6256, srsEnabled = true, prevTargetId = '', nowMs = Date.now() }) {
  if (!srsEnabled) {
    return createEarQuestion({ category, rootHz, prevTargetId });
  }
  const pool = category === 'all' ? [...EAR_INTERVAL_POOL] : EAR_INTERVAL_POOL.filter((x) => x.category === category);
  const due = pool.filter((item) => {
    const rec = store?.[item.id];
    return !rec || rec.dueAt <= nowMs;
  });
  const candidates = (due.length ? due : pool).filter((x) => x.id !== prevTargetId);
  const target = (candidates.length ? candidates : pool)[0];
  const baseQ = createEarQuestion({ category, rootHz, prevTargetId });
  if (!target) return baseQ;

  const distractors = pool.filter((x) => x.id !== target.id).slice(0, 3);
  const opts = [target, ...distractors].sort((a, b) => a.cents - b.cents);
  const targetHz = Number((Math.max(130, Math.min(523.25, Number(rootHz) || 261.6256)) * Math.pow(2, target.cents / 1200)).toFixed(3));
  return {
    category,
    baseHz: Number(Math.max(130, Math.min(523.25, Number(rootHz) || 261.6256)).toFixed(3)),
    targetHz,
    target,
    options: opts,
    answered: false,
    chosenId: ''
  };
}
