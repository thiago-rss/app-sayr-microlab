// @ts-check
/**
 * urlState.js — Codec #s=... interoperável com Portal Sayr Audio Labs e os 3 estúdios irmãos
 */
import { guardDeepLinkHash, safeParseUntrustedJson, sanitizeTextField } from '../security/securityGuard.js';
import { VALID_LANGS } from './microI18n.js';

export const SAYR_URLS = Object.freeze({
  hub: 'https://thiago-rss.github.io/sayr-audio-labs/',
  oud: 'https://thiago-rss.github.io/app-oud-visualizer/',
  melograph: 'https://thiago-rss.github.io/app-sayr-melograph/',
  fretlab: 'https://thiago-rss.github.io/app-sayr-fretlab/'
});

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const norm = String(b64 || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeSessionHash(state) {
  const payload = {
    v: 1,
    e: sanitizeTextField(state.entityId || 'rast', 40),
    r: ((Math.trunc(Number(state.rootPc) || 0) % 12) + 12) % 12 * 2,
    t: sanitizeTextField(state.temperamentId || 'meantone_quarter', 32),
    a: Math.max(415, Math.min(446, Math.round(Number(state.a4Hz) || 440))),
    l: VALID_LANGS.includes(state.lang) ? state.lang : 'pt',
    lang: VALID_LANGS.includes(state.lang) ? state.lang : 'pt',
    th: sanitizeTextField(state.themeId || 'damascus_oud', 32),
    arch: sanitizeTextField(state.archId || 'fluid', 16)
  };
  return '#s=' + toBase64Url(JSON.stringify(payload));
}

export function decodeSessionHash(rawHash) {
  const checked = guardDeepLinkHash(rawHash);
  if (!checked.ok || !checked.hash.startsWith('#s=')) return null;
  try {
    const jsonStr = fromBase64Url(checked.hash.slice(3));
    const obj = safeParseUntrustedJson(jsonStr, { maxBytes: 4096, fallback: null });
    if (!obj || typeof obj !== 'object') return null;
    const rootQ = Number.isFinite(Number(obj.r)) ? (((Math.trunc(Number(obj.r)) % 24) + 24) % 24) : 0;
    const langRaw = sanitizeTextField(obj.lang || obj.l || '', 8).toLowerCase();
    return {
      entityId: sanitizeTextField(String(obj.e || 'rast').replace(/^maqam_/, ''), 40) || 'rast',
      rootPc: Math.floor(rootQ / 2) % 12,
      temperamentId: sanitizeTextField(obj.t || '', 32),
      a4Hz: Number.isFinite(Number(obj.a)) ? Math.max(415, Math.min(446, Math.round(Number(obj.a)))) : 440,
      lang: VALID_LANGS.includes(langRaw) ? langRaw : '',
      themeId: sanitizeTextField(obj.th || '', 32),
      archId: sanitizeTextField(obj.arch || '', 16)
    };
  } catch {
    return null;
  }
}

export function buildCrossStudioUrls(state) {
  const hash = encodeSessionHash(state);
  return {
    hub: SAYR_URLS.hub,
    oud: SAYR_URLS.oud + hash,
    melograph: SAYR_URLS.melograph + hash,
    fretlab: SAYR_URLS.fretlab + hash
  };
}
