// @ts-check
/**
 * stageSetlist.js — Gerenciador de Setlist / Snapshots de Palco (Sayr MicroLab v1.7.0)
 * Suporta troca rapida via pedal Bluetooth (PageDown / PageUp / Alt+Setas),
 * persistencia local e exportacao/importacao JSON sanitizada.
 */

export const SETLIST_STORAGE_KEY = 'sayr_microlab_setlist_v1';

export const DEFAULT_STAGE_SNAPSHOTS = Object.freeze([
  Object.freeze({
    id: 'snap_renaissance_meantone',
    title: 'Renaissance Meantone 1/4',
    temperamentId: 'meantone_quarter',
    rootPc: 0,
    a4Hz: 440,
    timbre: 'harpsichord',
    visualKeyboardModel: 'auto',
    masterFxPresetId: 'WARM_WOOD',
    compareRefId: 'equal_12tet'
  }),
  Object.freeze({
    id: 'snap_baroque_werckmeister',
    title: 'Baroque Werckmeister III (A415)',
    temperamentId: 'werckmeister_iii',
    rootPc: 0,
    a4Hz: 415,
    timbre: 'organ',
    visualKeyboardModel: 'auto',
    masterFxPresetId: 'STUDIO_BALANCED',
    compareRefId: 'pythagorean'
  }),
  Object.freeze({
    id: 'snap_ottoman_pythagorean',
    title: 'Modal Pythagorean vs 53-TET',
    temperamentId: 'pythagorean',
    rootPc: 2,
    a4Hz: 440,
    timbre: 'grand_piano',
    visualKeyboardModel: 'auto',
    masterFxPresetId: 'STAGE_CLARITY',
    compareRefId: 'edo_53_ottoman'
  })
]);

/**
 * Sanitiza um snapshot evitando prototype pollution e campos fora da faixa.
 * @param {any} raw
 * @param {number} [idx]
 */
export function sanitizeStageSnapshot(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || ('Snapshot ' + (idx + 1))).trim().slice(0, 64) || ('Snapshot ' + (idx + 1));
  const id = String(raw.id || ('snap_' + Date.now() + '_' + idx)).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || ('snap_' + idx);
  const rootPc = ((Math.trunc(Number(raw.rootPc) || 0) % 12) + 12) % 12;
  const a4Hz = Math.max(380, Math.min(480, Math.round(Number(raw.a4Hz) || 440)));
  const temperamentId = String(raw.temperamentId || 'meantone_quarter').slice(0, 40);
  const timbre = String(raw.timbre || 'grand_piano').slice(0, 32);
  const visualKeyboardModel = String(raw.visualKeyboardModel || 'auto').slice(0, 24);
  const masterFxPresetId = String(raw.masterFxPresetId || 'STUDIO_BALANCED').toUpperCase().slice(0, 32);
  const compareRefId = String(raw.compareRefId || 'equal_12tet').slice(0, 40);
  return {
    id,
    title,
    temperamentId,
    rootPc,
    a4Hz,
    timbre,
    visualKeyboardModel,
    masterFxPresetId,
    compareRefId
  };
}

export class StageSetlistStore {
  constructor() {
    /** @type {Array<NonNullable<ReturnType<typeof sanitizeStageSnapshot>>>} */
    this.items = DEFAULT_STAGE_SNAPSHOTS.map((s) => ({ ...s }));
    this.activeIndex = 0;
    this.load();
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(SETLIST_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items) && parsed.items.length) {
        const clean = parsed.items.map((x, i) => sanitizeStageSnapshot(x, i)).filter(Boolean);
        if (clean.length) {
          this.items = /** @type {any} */ (clean);
          const idx = Math.trunc(Number(parsed.activeIndex) || 0);
          this.activeIndex = Math.max(0, Math.min(this.items.length - 1, idx));
        }
      }
    } catch {}
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(SETLIST_STORAGE_KEY, JSON.stringify({
        kind: 'microlab-setlist',
        version: 1,
        activeIndex: this.activeIndex,
        items: this.items
      }));
    } catch {}
  }

  getActive() {
    return this.items[this.activeIndex] || null;
  }

  addSnapshot(raw) {
    const snap = sanitizeStageSnapshot(raw, this.items.length);
    if (!snap) return null;
    this.items.push(snap);
    this.activeIndex = this.items.length - 1;
    this.save();
    return snap;
  }

  select(index) {
    if (!this.items.length) return null;
    const clamped = Math.max(0, Math.min(this.items.length - 1, Math.trunc(Number(index) || 0)));
    this.activeIndex = clamped;
    this.save();
    return this.items[this.activeIndex];
  }

  step(delta) {
    if (!this.items.length) return null;
    const n = this.items.length;
    this.activeIndex = ((this.activeIndex + delta) % n + n) % n;
    this.save();
    return this.items[this.activeIndex];
  }

  move(index, delta) {
    const target = index + delta;
    if (index < 0 || index >= this.items.length || target < 0 || target >= this.items.length) return false;
    const [moved] = this.items.splice(index, 1);
    this.items.splice(target, 0, moved);
    if (this.activeIndex === index) this.activeIndex = target;
    else if (this.activeIndex === target) this.activeIndex = index;
    this.save();
    return true;
  }

  remove(index) {
    if (this.items.length <= 1 || index < 0 || index >= this.items.length) return false;
    this.items.splice(index, 1);
    if (this.activeIndex >= this.items.length) this.activeIndex = this.items.length - 1;
    this.save();
    return true;
  }

  exportJson() {
    return JSON.stringify({
      kind: 'microlab-setlist',
      version: 1,
      items: this.items
    }, null, 2);
  }

  importJson(rawText) {
    try {
      const parsed = JSON.parse(String(rawText || ''));
      if (!parsed || typeof parsed !== 'object' || Object.prototype.hasOwnProperty.call(parsed, '__proto__')) {
        return { ok: false, count: 0 };
      }
      const list = Array.isArray(parsed.items) ? parsed.items : (Array.isArray(parsed) ? parsed : null);
      if (!list || !list.length) return { ok: false, count: 0 };
      const clean = list.slice(0, 48).map((x, i) => sanitizeStageSnapshot(x, i)).filter(Boolean);
      if (!clean.length) return { ok: false, count: 0 };
      this.items = /** @type {any} */ (clean);
      this.activeIndex = 0;
      this.save();
      return { ok: true, count: clean.length };
    } catch {
      return { ok: false, count: 0 };
    }
  }
}
