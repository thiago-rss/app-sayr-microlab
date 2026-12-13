// @ts-check
/**
 * sessionPracticeLog.js — Caderno de Sessao e Eventos de Estudo do MicroLab
 * (Sayr MicroLab v1.3.0).
 */

export class SessionPracticeLog {
  constructor(maxEntries = 40) {
    this.maxEntries = Math.max(5, Math.min(200, Number(maxEntries) || 40));
    /** @type {Array<{ ts: string, kind: string, detail: string }>} */
    this.entries = [];
  }

  record(kind, detail) {
    const cleanKind = String(kind || 'event').trim().slice(0, 28) || 'event';
    const cleanDetail = String(detail || '').trim().slice(0, 120);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    this.entries.unshift({
      ts: hh + ':' + mm + ':' + ss,
      kind: cleanKind,
      detail: cleanDetail
    });
    if (this.entries.length > this.maxEntries) {
      this.entries.length = this.maxEntries;
    }
    return this.entries.length;
  }

  clear() {
    this.entries = [];
  }
}
