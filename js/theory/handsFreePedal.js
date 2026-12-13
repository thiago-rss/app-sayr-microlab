// @ts-check
/**
 * handsFreePedal.js — Mapeador de Pedal Maos-Livres (MIDI CC/PC + Bluetooth/Teclado)
 * (Sayr MicroLab v1.10.0).
 */

export const PEDAL_STORAGE_KEY = 'sayr_microlab_handsfree_pedal_v1';

export const PEDAL_ACTION_IDS = Object.freeze([
  'setlist_next',
  'setlist_prev',
  'toggle_ab',
  'toggle_prog',
  'toggle_drone',
  'panic_stop'
]);

export const DEFAULT_PEDAL_MAPPINGS = Object.freeze({
  setlist_next: Object.freeze({ keyCode: 'PageDown', midiType: 'cc', midiNumber: 67 }),
  setlist_prev: Object.freeze({ keyCode: 'PageUp',   midiType: 'cc', midiNumber: 66 }),
  toggle_ab:    Object.freeze({ keyCode: 'F8',       midiType: 'cc', midiNumber: 80 }),
  toggle_prog:  Object.freeze({ keyCode: 'F9',       midiType: 'cc', midiNumber: 81 }),
  toggle_drone: Object.freeze({ keyCode: 'F10',      midiType: 'cc', midiNumber: 82 }),
  panic_stop:   Object.freeze({ keyCode: 'F12',      midiType: 'cc', midiNumber: 123 })
});

function sanitizeBinding(raw, fallback) {
  const fb = fallback || { keyCode: '', midiType: 'cc', midiNumber: -1 };
  if (!raw || typeof raw !== 'object') return { ...fb };
  const keyCode = typeof raw.keyCode === 'string'
    ? raw.keyCode.replace(/[^a-zA-Z0-9]/g, '').slice(0, 24)
    : fb.keyCode;
  const midiType = raw.midiType === 'pc' ? 'pc' : 'cc';
  const n = Math.trunc(Number(raw.midiNumber));
  const midiNumber = Number.isFinite(n) && n >= 0 && n <= 127 ? n : fb.midiNumber;
  return { keyCode, midiType, midiNumber };
}

export class HandsFreePedalMapper {
  constructor() {
    /** @type {Record<string, { keyCode: string, midiType: 'cc' | 'pc', midiNumber: number }>} */
    this.bindings = Object.create(null);
    /** @type {string} */
    this.learningActionId = '';
    this.resetDefaults(false);
    this.load();
  }

  resetDefaults(persist = true) {
    const next = Object.create(null);
    for (const id of PEDAL_ACTION_IDS) {
      next[id] = { ...DEFAULT_PEDAL_MAPPINGS[id] };
    }
    this.bindings = next;
    this.learningActionId = '';
    if (persist) this.save();
  }

  load() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(PEDAL_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Object.prototype.hasOwnProperty.call(parsed, '__proto__')) return;
      const src = parsed.bindings && typeof parsed.bindings === 'object' ? parsed.bindings : null;
      if (!src) return;
      for (const id of PEDAL_ACTION_IDS) {
        if (Object.prototype.hasOwnProperty.call(src, id)) {
          this.bindings[id] = sanitizeBinding(src[id], DEFAULT_PEDAL_MAPPINGS[id]);
        }
      }
    } catch {}
  }

  save() {
    if (typeof localStorage === 'undefined') return;
    try {
      const plain = {};
      for (const id of PEDAL_ACTION_IDS) plain[id] = this.bindings[id];
      localStorage.setItem(PEDAL_STORAGE_KEY, JSON.stringify({
        kind: 'microlab-handsfree-pedal',
        version: 1,
        bindings: plain
      }));
    } catch {}
  }

  armLearn(actionId) {
    if (!PEDAL_ACTION_IDS.includes(actionId)) return false;
    this.learningActionId = this.learningActionId === actionId ? '' : actionId;
    return Boolean(this.learningActionId);
  }

  cancelLearn() {
    this.learningActionId = '';
  }

  /**
   * Vincula a tecla/pedal BT capturado durante o modo Learn.
   * @param {string} keyCode
   */
  captureLearnKey(keyCode) {
    if (!this.learningActionId || !keyCode) return null;
    const clean = String(keyCode).replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
    if (!clean || clean === 'Escape') return null;
    const target = this.learningActionId;
    this.bindings[target] = {
      ...this.bindings[target],
      keyCode: clean
    };
    this.learningActionId = '';
    this.save();
    return { actionId: target, binding: this.bindings[target] };
  }

  /**
   * Vincula um evento MIDI CC (valor >= 64) ou Program Change durante o modo Learn.
   * @param {ArrayLike<number>} bytes
   */
  captureLearnMidi(bytes) {
    if (!this.learningActionId || !bytes || bytes.length < 2) return null;
    const status = bytes[0] & 0xf0;
    let midiType = null;
    let midiNumber = -1;
    if (status === 0xb0 && (bytes[2] ?? 0) >= 64) {
      midiType = 'cc';
      midiNumber = bytes[1] & 0x7f;
    } else if (status === 0xc0) {
      midiType = 'pc';
      midiNumber = bytes[1] & 0x7f;
    }
    if (!midiType || midiNumber < 0) return null;
    const target = this.learningActionId;
    this.bindings[target] = {
      ...this.bindings[target],
      midiType,
      midiNumber
    };
    this.learningActionId = '';
    this.save();
    return { actionId: target, binding: this.bindings[target] };
  }

  /**
   * Resolve qual acao corresponde a um keyCode de teclado/pedal BT.
   * @param {string} keyCode
   * @returns {string}
   */
  matchKeyCode(keyCode) {
    if (!keyCode) return '';
    for (const id of PEDAL_ACTION_IDS) {
      if (this.bindings[id]?.keyCode === keyCode) return id;
    }
    return '';
  }

  /**
   * Resolve qual acao corresponde a bytes MIDI CC (>=64) ou PC.
   * @param {ArrayLike<number>} bytes
   * @returns {string}
   */
  matchMidiBytes(bytes) {
    if (!bytes || bytes.length < 2) return '';
    const status = bytes[0] & 0xf0;
    if (status === 0xb0) {
      const cc = bytes[1] & 0x7f;
      const val = bytes[2] ?? 0;
      if (val < 64 && cc !== 123) return '';
      for (const id of PEDAL_ACTION_IDS) {
        const b = this.bindings[id];
        if (b && b.midiType === 'cc' && b.midiNumber === cc) return id;
      }
    } else if (status === 0xc0) {
      const pc = bytes[1] & 0x7f;
      for (const id of PEDAL_ACTION_IDS) {
        const b = this.bindings[id];
        if (b && b.midiType === 'pc' && b.midiNumber === pc) return id;
      }
    }
    return '';
  }

  listRows() {
    return PEDAL_ACTION_IDS.map((id) => ({
      id,
      keyCode: this.bindings[id].keyCode,
      midiType: this.bindings[id].midiType,
      midiNumber: this.bindings[id].midiNumber,
      isLearning: this.learningActionId === id
    }));
  }
}
