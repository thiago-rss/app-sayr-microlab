// @ts-check
/**
 * chordBuilderEngine.js — Motor Puro de Voicings, Inversoes e Reconhecimento de Acordes (Sayr MicroLab v4.7.0)
 */
import { NOTE_NAMES_12 } from './scalaKbm.js';
import { MODALITY_CHORDS, INTERVAL_LABELS_12, getModalityChordById } from './modalityCatalog.js';
import { analyzeBeatingMatrix } from './acousticsEngineV4.js';

export const CHORD_INVERSIONS = Object.freeze([
  Object.freeze({ id: 'root', labelPt: 'Fundamental', labelEn: 'Root Position' }),
  Object.freeze({ id: 'inv1', labelPt: '1a Inversao', labelEn: '1st Inversion' }),
  Object.freeze({ id: 'inv2', labelPt: '2a Inversao', labelEn: '2nd Inversion' }),
  Object.freeze({ id: 'inv3', labelPt: '3a Inversao', labelEn: '3rd Inversion' }),
  Object.freeze({ id: 'drop2', labelPt: 'Drop-2 (Aberto)', labelEn: 'Drop-2 Voicing' }),
  Object.freeze({ id: 'open', labelPt: 'Spread / Quartal', labelEn: 'Open Spread' })
]);

export function buildChordVoicing({ rootPc = 0, chordId = 'maj', customPcs = null, inversion = 'root', baseMidi = 48, tuningTable = [] }) {
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  const anchor = Math.max(36, Math.min(72, Math.round(Number(baseMidi) || 48)));

  let baseMidis = [];
  let label = '';
  let formula = '';

  if (Array.isArray(customPcs) && customPcs.length >= 2) {
    const uniq = Array.from(new Set(customPcs.map((p) => ((Number(p) || 0) % 12 + 12) % 12)));
    const first = uniq[0];
    baseMidis = uniq.map((pc) => {
      const off = ((pc - first) + 12) % 12;
      return anchor + first + off;
    }).sort((a, b) => a - b);
    const idRes = identifyChordFromPcs(uniq);
    label = idRes.symbol;
    formula = idRes.formula;
  } else {
    const ch = getModalityChordById(chordId);
    const rootMidi = anchor + root;
    baseMidis = ch.steps12.map((st) => rootMidi + st);
    label = (NOTE_NAMES_12[root] || 'C') + ch.symbol;
    formula = ch.formula;
  }

  let voiced = [...baseMidis];
  const n = voiced.length;

  if (inversion === 'inv1' && n >= 2) {
    voiced = [...voiced.slice(1), voiced[0] + 12];
  } else if (inversion === 'inv2' && n >= 3) {
    voiced = [...voiced.slice(2), voiced[0] + 12, voiced[1] + 12];
  } else if (inversion === 'inv3' && n >= 4) {
    voiced = [...voiced.slice(3), voiced[0] + 12, voiced[1] + 12, voiced[2] + 12];
  } else if (inversion === 'drop2' && n >= 3) {
    const sorted = [...voiced].sort((a, b) => a - b);
    const idx = sorted.length - 2;
    sorted[idx] -= 12;
    voiced = sorted.sort((a, b) => a - b);
  } else if (inversion === 'open' && n >= 3) {
    const sorted = [...voiced].sort((a, b) => a - b);
    sorted[1] += 12;
    voiced = sorted.sort((a, b) => a - b);
  }

  voiced = voiced.map((m) => Math.max(28, Math.min(104, m))).sort((a, b) => a - b);

  const notes = voiced.map((m) => {
    const entry = tuningTable?.[m];
    return entry && entry.mapped
      ? entry
      : { midi: m, mapped: true, noteName: (NOTE_NAMES_12[m % 12] || 'C') + (Math.floor(m / 12) - 1), freqHz: 440 * Math.pow(2, (m - 69) / 12), centsFrom12Tet: 0 };
  });

  const beating = analyzeBeatingMatrix(notes);
  const bassPc = voiced.length ? voiced[0] % 12 : root;
  const bassName = NOTE_NAMES_12[bassPc] || 'C';
  const slashLabel = (bassPc !== root && (!customPcs || !customPcs.length)) ? (label + '/' + bassName) : label;

  return {
    inversion,
    label: slashLabel,
    formula,
    midis: voiced,
    pcs: new Set(voiced.map((m) => m % 12)),
    notes,
    beating
  };
}

export function identifyChordFromPcs(pcsList) {
  const uniq = Array.from(new Set((pcsList || []).map((p) => ((Number(p) || 0) % 12 + 12) % 12)));
  if (uniq.length === 0) {
    return { exact: false, rootPc: 0, symbol: '—', namePt: 'Selecione notas', nameEn: 'Select notes', formula: '—', intervals: [] };
  }
  if (uniq.length === 1) {
    const n = NOTE_NAMES_12[uniq[0]] || 'C';
    return { exact: false, rootPc: uniq[0], symbol: n, namePt: 'Nota Unica', nameEn: 'Single Note', formula: '1', intervals: ['1'] };
  }

  const targetKey = (root) => uniq.map((p) => ((p - root) + 12) % 12).sort((a, b) => a - b);

  for (const candRoot of uniq) {
    const rel = targetKey(candRoot);
    const relStr = rel.join(',');
    for (const ch of MODALITY_CHORDS) {
      const chNorm = Array.from(new Set(ch.steps12.map((s) => ((s % 12) + 12) % 12))).sort((a, b) => a - b);
      if (chNorm.join(',') === relStr) {
        const bass = uniq[0];
        const baseSym = (NOTE_NAMES_12[candRoot] || 'C') + ch.symbol;
        const sym = bass !== candRoot ? (baseSym + '/' + (NOTE_NAMES_12[bass] || 'C')) : baseSym;
        return {
          exact: true,
          rootPc: candRoot,
          symbol: sym,
          namePt: ch.namePt,
          nameEn: ch.nameEn,
          formula: ch.formula,
          intervals: rel.map((s) => INTERVAL_LABELS_12[s] || String(s))
        };
      }
    }
  }

  const root = uniq[0];
  const rel = targetKey(root);
  const intervals = rel.map((s) => INTERVAL_LABELS_12[s] || String(s));
  const rootName = NOTE_NAMES_12[root] || 'C';
  if (uniq.length === 2) {
    const iv = intervals[1] || '';
    const dyadSym = iv === '5' ? (rootName + '5') : (rootName + ' + ' + (NOTE_NAMES_12[uniq[1]] || ''));
    return {
      exact: false,
      rootPc: root,
      symbol: dyadSym,
      namePt: 'Intervalo (' + iv + ')',
      nameEn: 'Interval (' + iv + ')',
      formula: intervals.join(' - '),
      intervals
    };
  }

  return {
    exact: false,
    rootPc: root,
    symbol: rootName + ' (' + intervals.join('-') + ')',
    namePt: 'Acorde Personalizado',
    nameEn: 'Custom Chord',
    formula: intervals.join(' - '),
    intervals
  };
}
