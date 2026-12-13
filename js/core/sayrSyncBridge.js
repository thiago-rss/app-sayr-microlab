// @ts-check
/**
 * sayrSyncBridge.js — Ponte BroadcastChannel ("sayr-audio-labs-sync") para sincronizacao
 * live entre Sayr MicroLab, Melograph, Oud Visualizer, FretLab e Portal (v0.5.0).
 */

export const SAYR_SYNC_CHANNEL = 'sayr-audio-labs-sync';
const VALID_LANGS = new Set(['pt', 'en', 'es', 'fr', 'ar', 'tr']);
const VALID_ARCHS = new Set(['fluid', 'faceted', 'editorial', 'monolith']);

function isPlainRecord(val) {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val) && Object.getPrototypeOf(val) !== null;
}

export function sanitizeSyncMessage(msg, selfSrc = 'microlab') {
  if (!isPlainRecord(msg)) return null;
  if (msg.type !== 'SAYR_SYNC_STATE') return null;
  const src = typeof msg.src === 'string' ? msg.src.trim().slice(0, 24) : '';
  if (!src || src === selfSrc) return null;

  const out = { type: 'SAYR_SYNC_STATE', src };
  if (typeof msg.lang === 'string' && VALID_LANGS.has(msg.lang)) {
    out.lang = msg.lang;
  }
  if (typeof msg.themeId === 'string' && /^[a-z0-9_]{2,32}$/i.test(msg.themeId.trim())) {
    out.themeId = msg.themeId.trim();
  }
  if (typeof msg.archId === 'string' && VALID_ARCHS.has(msg.archId.trim())) {
    out.archId = msg.archId.trim();
  }
  const rawA4 = Number(msg.a4Hz ?? msg.a);
  if (Number.isFinite(rawA4) && rawA4 >= 415 && rawA4 <= 446) {
    out.a4Hz = Math.round(rawA4);
  }
  if (typeof msg.temperamentId === 'string' && /^[a-z0-9_]{2,32}$/i.test(msg.temperamentId.trim())) {
    out.temperamentId = msg.temperamentId.trim();
  }
  return out;
}

export class SayrBroadcastSync {
  constructor(opts = {}) {
    this.src = opts.src || 'microlab';
    this.onRemoteSync = opts.onRemoteSync || null;
    this._suppressUntil = 0;
    /** @type {BroadcastChannel | null} */
    this._channel = null;

    if (typeof BroadcastChannel === 'function') {
      try {
        this._channel = new BroadcastChannel(SAYR_SYNC_CHANNEL);
        this._channel.addEventListener('message', (ev) => {
          if (Date.now() < this._suppressUntil) return;
          const clean = sanitizeSyncMessage(ev.data, this.src);
          if (clean && this.onRemoteSync) {
            this.onRemoteSync(clean);
          }
        });
      } catch {
        this._channel = null;
      }
    }
  }

  broadcastState(payload) {
    if (!this._channel) return;
    this._suppressUntil = Date.now() + 120;
    try {
      this._channel.postMessage({
        type: 'SAYR_SYNC_STATE',
        src: this.src,
        lang: payload.lang,
        themeId: payload.themeId,
        archId: payload.archId,
        a4Hz: payload.a4Hz,
        temperamentId: payload.temperamentId
      });
    } catch {}
  }

  close() {
    if (this._channel) {
      try { this._channel.close(); } catch {}
      this._channel = null;
    }
  }
}
