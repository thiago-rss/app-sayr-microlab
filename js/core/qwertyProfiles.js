// @ts-check
/**
 * qwertyProfiles.js — Perfis Personalizados de Layout QWERTY (Sayr MicroLab v4.6.0)
 * Persistencia local, clonagem, remapeamento por tecla fisica e import/export JSON anti-Prototype Pollution.
 */
export const QWERTY_PROFILES_STORAGE_KEY = 'sayr_microlab_v4_qwerty_profiles';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const PHYSICAL_KEY_ROWS_TOP_DOWN = Object.freeze([
  Object.freeze([['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9']]),
  Object.freeze([['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'], ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O']]),
  Object.freeze([['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'], ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L']]),
  Object.freeze([['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'], ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.']])
]);

export const VALID_PHYSICAL_CODES = new Set(
  PHYSICAL_KEY_ROWS_TOP_DOWN.flat().map(([code]) => code)
);

function sanitizeProfile(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const idRaw = String(raw.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  if (!idRaw) return null;
  const name = String(raw.name || 'Perfil QWERTY').replace(/[\r\n<>]/g, '').trim().slice(0, 36) || 'Perfil QWERTY';
  const model = ['any', 'piano12', 'tet24', 'tet32'].includes(raw.model) ? raw.model : 'any';
  const bindings = Object.create(null);
  if (raw.bindings && typeof raw.bindings === 'object' && !Array.isArray(raw.bindings)) {
    for (const k of Object.keys(raw.bindings)) {
      if (FORBIDDEN_KEYS.has(k) || !VALID_PHYSICAL_CODES.has(k)) continue;
      const v = Number(raw.bindings[k]);
      if (Number.isFinite(v) && v >= 0 && v <= 71) {
        bindings[k] = Math.trunc(v);
      }
    }
  }
  return { id: idRaw, name, model, bindings: Object.assign({}, bindings) };
}

export function loadCustomQwertyProfiles() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QWERTY_PROFILES_STORAGE_KEY);
    if (!raw || raw.length > 65536) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeProfile).filter(Boolean).slice(0, 16);
  } catch {
    return [];
  }
}

export function saveCustomQwertyProfiles(profiles) {
  const clean = (Array.isArray(profiles) ? profiles : []).map(sanitizeProfile).filter(Boolean).slice(0, 16);
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(QWERTY_PROFILES_STORAGE_KEY, JSON.stringify(clean)); } catch {}
  }
  return clean;
}

export function createCustomProfile({ name, model = 'any', baseBindings = {} }) {
  const id = 'prof_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 9999).toString(36);
  return sanitizeProfile({ id, name: name || 'Meu Layout', model, bindings: baseBindings });
}

export function getCustomProfileIdFromLayout(layoutId) {
  const s = String(layoutId || '');
  return s.startsWith('custom:') ? s.slice(7) : '';
}

export function isCustomLayoutId(layoutId) {
  return String(layoutId || '').startsWith('custom:');
}

export function setProfileKeyBinding(profiles, profileId, code, stepOffset) {
  if (!VALID_PHYSICAL_CODES.has(code)) return profiles;
  return (profiles || []).map((p) => {
    if (p.id !== profileId) return p;
    const nextBindings = { ...(p.bindings || {}) };
    if (stepOffset === null || stepOffset === undefined || stepOffset === '') {
      delete nextBindings[code];
    } else {
      const n = Math.max(0, Math.min(71, Math.trunc(Number(stepOffset) || 0)));
      nextBindings[code] = n;
    }
    return { ...p, bindings: nextBindings };
  });
}

export function renameCustomProfile(profiles, profileId, newName) {
  const cleanName = String(newName || '').replace(/[\r\n<>]/g, '').trim().slice(0, 36);
  if (!cleanName) return profiles;
  return (profiles || []).map((p) => (p.id === profileId ? { ...p, name: cleanName } : p));
}

export function deleteCustomProfile(profiles, profileId) {
  return (profiles || []).filter((p) => p.id !== profileId);
}

export function exportCustomProfileJson(profile) {
  const clean = sanitizeProfile(profile);
  if (!clean) return '';
  return JSON.stringify({
    schema: 'sayr-qwerty-profile/v1',
    app: 'sayr-microlab',
    profile: clean
  }, null, 2);
}

export function importCustomProfileJson(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 24576 || rawText.includes('\0')) {
    return { ok: false, error: 'INVALID_SIZE' };
  }
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, error: 'INVALID_JSON' };
    const candidate = parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : parsed;
    const base = sanitizeProfile({
      ...candidate,
      id: 'prof_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 9999).toString(36)
    });
    if (!base) return { ok: false, error: 'INVALID_PROFILE' };
    return { ok: true, profile: base };
  } catch {
    return { ok: false, error: 'PARSE_ERROR' };
  }
}
