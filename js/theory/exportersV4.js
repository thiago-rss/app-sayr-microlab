// @ts-check
/**
 * exportersV4.js — Exportadores (.scl/.kbm/.mid/.sayrpack), Gerador de Razoes & Codec #s=...
 * Sayr MicroLab v4.2.0 · Zero dependencias, protecao anti-Prototype Pollution.
 */
import { NOTE_NAMES_12, parseScalaScl } from './scalaKbm.js';
import { buildMtsSingleNotePacket } from '../audio/bleMidiBridge.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafe(val, depth = 0) {
  if (depth > 8 || val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.slice(0, 256).map((x) => stripUnsafe(x, depth + 1));
  const out = Object.create(null);
  for (const k of Object.keys(val)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    out[k] = stripUnsafe(val[k], depth + 1);
  }
  return Object.assign({}, out);
}

export function safeJsonParse(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 131072 || rawText.includes('\0')) return null;
  try {
    return stripUnsafe(JSON.parse(rawText), 0);
  } catch {
    return null;
  }
}

export function generateJustRatiosScl(ratiosText, title = 'Sayr Just Ratios') {
  const tokens = String(ratiosText || '').split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
  const centsList = [];
  for (const tok of tokens) {
    let c = NaN;
    if (tok.includes('/')) {
      const [pStr, qStr] = tok.split('/');
      const p = Number(pStr), q = Number(qStr);
      if (Number.isFinite(p) && Number.isFinite(q) && p > 0 && q > 0) c = 1200 * Math.log2(p / q);
    } else if (/^[+-]?\d+(\.\d+)?$/.test(tok)) {
      c = Number(tok);
    }
    if (Number.isFinite(c) && c > 0 && c <= 2400) centsList.push(Number(c.toFixed(4)));
  }
  const uniq = Array.from(new Set(centsList)).sort((a, b) => a - b);
  if (!uniq.length || uniq[uniq.length - 1] < 1199.5) uniq.push(1200.0);
  const lines = [
    '! ' + String(title).replace(/[\r\n]/g, ' ').slice(0, 64),
    String(title).replace(/[\r\n]/g, ' ').slice(0, 64),
    ' ' + uniq.length,
    '!',
    ...uniq.map((c) => ' ' + c.toFixed(3))
  ];
  const sclText = lines.join('\n') + '\n';
  const parsed = parseScalaScl(sclText);
  return { ok: Boolean(parsed?.ok), sclText, parsed };
}

export function exportActiveToScl({ name = 'Sayr MicroLab Scale', tuningTable = [], rootPc = 0 }) {
  const baseMidi = 60 + (((Number(rootPc) || 0) % 12 + 12) % 12);
  const baseHz = Number(tuningTable?.[baseMidi]?.freqHz) || 261.6256;
  const degs = [];
  for (let i = 1; i <= 12; i += 1) {
    const f = Number(tuningTable?.[baseMidi + i]?.freqHz);
    const c = Number.isFinite(f) && f > 0 ? 1200 * Math.log2(f / baseHz) : i * 100;
    degs.push(Number(c.toFixed(3)));
  }
  const cleanName = String(name).replace(/[\r\n]/g, ' ').slice(0, 64);
  return [
    '! sayr-microlab.scl',
    '!',
    cleanName,
    ' ' + degs.length,
    '!',
    ...degs.map((c) => ' ' + c.toFixed(3))
  ].join('\n') + '\n';
}

export function exportActiveToKbm({ rootPc = 0, a4Hz = 440, degreeCount = 12 }) {
  const deg = Math.max(2, Math.min(72, Math.round(Number(degreeCount) || 12)));
  const rootMidi = 60 + (((Number(rootPc) || 0) % 12 + 12) % 12);
  const refFreq = Number(a4Hz) || 440;
  const mapping = Array.from({ length: deg }, (_, i) => String(i));
  return [
    '! sayr-microlab.kbm',
    String(deg),
    '0',
    '127',
    String(rootMidi),
    '69',
    refFreq.toFixed(3),
    String(deg),
    ...mapping
  ].join('\n') + '\n';
}

function encodeVlq(val) {
  let v = Math.max(0, Math.trunc(val));
  const out = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    out.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return out;
}

export function exportActiveToMidi({ midis = [60, 62, 64, 65, 67, 69, 71, 72], tuningTable = [] }) {
  const events = [];
  events.push(0x00, 0xff, 0x51, 0x03, 0x07, 0xa1, 0x20);
  for (const m of midis) {
    const hz = Number(tuningTable?.[m]?.freqHz);
    if (Number.isFinite(hz) && hz > 16) {
      const syx = buildMtsSingleNotePacket(m, hz);
      const body = Array.from(syx.slice(1));
      events.push(0x00, 0xf0, ...encodeVlq(body.length), ...body);
    }
  }
  for (const m of midis) {
    events.push(0x00, 0x90, m & 0x7f, 0x64);
    events.push(...encodeVlq(240), 0x80, m & 0x7f, 0x40);
  }
  events.push(0x00, 0xff, 0x2f, 0x00);

  const trackLen = events.length;
  const header = [
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, 0x00, 0x01, 0x01, 0xe0
  ];
  const trkHdr = [
    0x4d, 0x54, 0x72, 0x6b,
    (trackLen >> 24) & 0xff, (trackLen >> 16) & 0xff, (trackLen >> 8) & 0xff, trackLen & 0xff
  ];
  return new Uint8Array([...header, ...trkHdr, ...events]);
}

export function exportSessionSayrpack(state) {
  const payload = {
    schema: 'sayrpack/v1',
    app: 'sayr-microlab',
    version: '4.2.0',
    kind: 'session',
    exportedAt: new Date().toISOString(),
    meta: {
      title: 'Sayr MicroLab · ' + (NOTE_NAMES_12[state.rootPc] || 'C') + ' ' + (state.modalityScaleId || 'major'),
      temperament: state.temperamentId
    },
    session: {
      lang: state.lang,
      themeId: state.themeId,
      archId: state.archId,
      temperamentId: state.temperamentId,
      rootPc: state.rootPc,
      rootQ: ((Number(state.rootPc) || 0) % 12) * 2,
      a4Hz: state.a4Hz,
      fineTuneCents: state.fineTuneCents || 0,
      modalityScaleId: state.modalityScaleId,
      orientalOffsets: Array.isArray(state.orientalOffsets) ? state.orientalOffsets.slice(0, 12) : new Array(12).fill(0),
      customEdoN: Number(state.customEdoN) || 0
    }
  };
  return JSON.stringify(payload, null, 2);
}

export function importSessionSayrpack(rawText) {
  const parsed = safeJsonParse(rawText);
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'INVALID_JSON' };
  if (parsed.schema !== 'sayrpack/v1' && parsed.schema !== 'oudpack/v1') return { ok: false, error: 'INVALID_SCHEMA' };
  const s = parsed.session && typeof parsed.session === 'object' ? parsed.session : {};
  const patch = {};
  if (typeof s.lang === 'string') patch.lang = s.lang.slice(0, 4);
  if (typeof s.themeId === 'string') patch.themeId = s.themeId.slice(0, 32);
  if (typeof s.archId === 'string') patch.archId = s.archId.slice(0, 16);
  if (typeof s.temperamentId === 'string') patch.temperamentId = s.temperamentId.slice(0, 32);
  if (Number.isFinite(Number(s.rootPc))) patch.rootPc = ((Math.trunc(Number(s.rootPc)) % 12) + 12) % 12;
  else if (Number.isFinite(Number(s.rootQ))) patch.rootPc = ((Math.floor(Number(s.rootQ) / 2) % 12) + 12) % 12;
  if (Number.isFinite(Number(s.a4Hz))) patch.a4Hz = Math.max(415, Math.min(446, Math.round(Number(s.a4Hz))));
  if (Number.isFinite(Number(s.fineTuneCents))) patch.fineTuneCents = Math.max(-50, Math.min(50, Math.round(Number(s.fineTuneCents))));
  if (typeof s.modalityScaleId === 'string') patch.modalityScaleId = s.modalityScaleId.slice(0, 32);
  if (Array.isArray(s.orientalOffsets) && s.orientalOffsets.length === 12) {
    patch.orientalOffsets = s.orientalOffsets.map((v) => Math.max(-50, Math.min(50, Math.round(Number(v) || 0))));
  }
  if (Number.isFinite(Number(s.customEdoN)) && Number(s.customEdoN) >= 5 && Number(s.customEdoN) <= 72) {
    patch.customEdoN = Math.round(Number(s.customEdoN));
  }
  return { ok: true, patch, title: String(parsed.meta?.title || 'SayrPack') };
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(norm);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeSessionHashV4(state) {
  const payload = {
    v: 1,
    src: 'microlab',
    t: String(state.temperamentId || 'meantone_quarter').slice(0, 32),
    e: String(state.modalityScaleId || 'major').slice(0, 32),
    r: (((Number(state.rootPc) || 0) % 12) + 12) % 12 * 2,
    a: Math.max(415, Math.min(446, Math.round(Number(state.a4Hz) || 440))),
    th: String(state.themeId || 'damascus_oud').slice(0, 32),
    arch: String(state.archId || 'fluid').slice(0, 16),
    l: String(state.lang || 'pt').slice(0, 4)
  };
  return '#s=' + toBase64Url(JSON.stringify(payload));
}

export function decodeSessionHashV4(hashStr) {
  const raw = String(hashStr || '').trim();
  const match = raw.match(/#?s=([A-Za-z0-9_-]{4,1800})/);
  if (!match) return null;
  try {
    const parsed = safeJsonParse(fromBase64Url(match[1]));
    if (!parsed || typeof parsed !== 'object') return null;
    const patch = {};
    const langRaw = parsed.l || parsed.lang;
    if (typeof langRaw === 'string' && /^(pt|en|es|fr|ar|tr)$/.test(langRaw)) patch.lang = langRaw;
    if (typeof parsed.th === 'string') patch.themeId = parsed.th.slice(0, 32);
    if (typeof parsed.arch === 'string' && /^(fluid|faceted|editorial|monolith)$/.test(parsed.arch)) patch.archId = parsed.arch;
    if (Number.isFinite(Number(parsed.a))) patch.a4Hz = Math.max(415, Math.min(446, Math.round(Number(parsed.a))));
    if (Number.isFinite(Number(parsed.r))) patch.rootPc = ((Math.floor(Number(parsed.r) / 2) % 12) + 12) % 12;
    if (typeof parsed.t === 'string') patch.temperamentId = parsed.t.slice(0, 32);
    return patch;
  } catch {
    return null;
  }
}
