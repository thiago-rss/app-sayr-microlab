// @ts-check
/**
 * sayrSyncBridgeV5.js — Ponte BroadcastChannel Live Anti-Eco da Suite Sayr Audio Labs (v5.0.0)
 * Sincroniza contexto (tema, arquitetura, idioma, A4, tonica, temperamento) e notas tocadas ao vivo.
 */
export const SAYR_SYNC_CHANNEL = 'sayr-audio-labs-sync-v1';

const VALID_ARCHS = new Set(['fluid', 'faceted', 'editorial', 'monolith']);
const VALID_LANGS = new Set(['pt', 'en', 'es', 'fr', 'ar', 'tr']);

function sanitizeIncomingContext(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const patch = {};
  if (typeof raw.themeId === 'string' && /^[a-z0-9_]{2,32}$/.test(raw.themeId)) patch.themeId = raw.themeId;
  if (typeof raw.archId === 'string' && VALID_ARCHS.has(raw.archId)) patch.archId = raw.archId;
  if (typeof raw.lang === 'string' && VALID_LANGS.has(raw.lang)) patch.lang = raw.lang;
  if (Number.isFinite(Number(raw.a4Hz))) patch.a4Hz = Math.max(415, Math.min(446, Math.round(Number(raw.a4Hz))));
  if (Number.isFinite(Number(raw.rootPc))) patch.rootPc = ((Math.trunc(Number(raw.rootPc)) % 12) + 12) % 12;
  if (typeof raw.temperamentId === 'string' && /^[a-z0-9_]{2,32}$/.test(raw.temperamentId)) patch.temperamentId = raw.temperamentId;
  return Object.keys(patch).length ? patch : null;
}

export function createSayrSyncBridge({ onContextPatch, onLiveNote } = {}) {
  const senderId = 'microlab_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 99999).toString(36);
  let enabled = true;
  let channel = null;

  const handleIncomingSyncMessage = (msg) => {
    if (!enabled || !msg || typeof msg !== 'object') return false;
    if (msg.senderId === senderId) return false; // Anti-eco estrito
    if (msg.type === 'SAYR_CONTEXT_SYNC') {
      const patch = sanitizeIncomingContext(msg.payload);
      if (patch && typeof onContextPatch === 'function') {
        onContextPatch(patch);
        return true;
      }
    } else if (msg.type === 'SAYR_NOTE_LIVE' && typeof onLiveNote === 'function') {
      onLiveNote(msg.payload || {});
      return true;
    }
    return false;
  };

  if (typeof BroadcastChannel === 'function') {
    try {
      channel = new BroadcastChannel(SAYR_SYNC_CHANNEL);
      channel.addEventListener('message', (ev) => handleIncomingSyncMessage(ev?.data));
    } catch {
      channel = null;
    }
  }

  return {
    senderId,
    setEnabled(v) { enabled = Boolean(v); },
    isEnabled() { return enabled; },
    handleIncomingSyncMessage,
    publishContext(state) {
      if (!enabled || !channel || !state) return;
      try {
        channel.postMessage({
          type: 'SAYR_CONTEXT_SYNC',
          senderId,
          src: 'microlab',
          ts: Date.now(),
          payload: {
            themeId: state.themeId,
            archId: state.archId,
            lang: state.lang,
            a4Hz: state.a4Hz,
            rootPc: state.rootPc,
            temperamentId: state.temperamentId
          }
        });
      } catch {}
    },
    publishNoteEvent(kind, note) {
      if (!enabled || !channel || !note) return;
      try {
        channel.postMessage({
          type: 'SAYR_NOTE_LIVE',
          senderId,
          src: 'microlab',
          ts: Date.now(),
          payload: {
            kind: kind === 'off' ? 'off' : 'on',
            midi: Number(note.midi) || 60,
            freqHz: Number(note.freqHz) || 0,
            noteName: String(note.noteName || '').slice(0, 12),
            centsFrom12Tet: Number(note.centsFrom12Tet) || 0
          }
        });
      } catch {}
    },
    close() {
      try { channel?.close(); } catch {}
      channel = null;
    }
  };
}
