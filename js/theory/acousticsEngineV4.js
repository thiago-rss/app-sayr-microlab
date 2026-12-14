// @ts-check
/**
 * acousticsEngineV4.js — Motor Acustico Puro do Sayr MicroLab v4.1.0
 * - Matriz de Batimentos Acusticos (Hz) entre parciais harmonicos
 * - Curva de Dissonancia Sensorial Plomp-Levelt / Sethares (0..1200c)
 * - Circulo de Quintas Editavel (12 quintas em fracoes de coma sintonica)
 * - Comparador Microtonal A vs. B (Delta cents, Komas 53-TET Holdrianos e CSV seguro)
 */
import { NOTE_NAMES_12, buildMidiTuningTable, findNearestJustRatio, getTemperamentById } from './scalaKbm.js';

export const PURE_FIFTH_CENTS = 1200 * Math.log2(1.5); // 701.955c
export const SYNTONIC_COMMA = 1200 * Math.log2(81 / 80); // 21.506c
export const HOLDRIAN_KOMA_CENTS = 1200 / 53; // 22.6415c

export const FIFTHS_CHAIN_LABELS = Object.freeze([
  'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'
]);
export const FIFTHS_CHAIN_PCS = Object.freeze([0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]);

const TIMBRE_PARTIALS = Object.freeze({
  grand_piano: [[1, 1.0], [2, 0.52], [3, 0.34], [4, 0.22], [5, 0.14], [6, 0.09]],
  harpsichord: [[1, 1.0], [2, 0.78], [3, 0.62], [4, 0.48], [5, 0.36], [6, 0.28]],
  organ: [[1, 1.0], [2, 0.72], [3, 0.45], [4, 0.55], [6, 0.30], [8, 0.22]],
  electric_tine: [[1, 1.0], [2, 0.35], [3, 0.12], [4, 0.06]],
  spectral_sine: [[1, 1.0], [2, 0.18], [3, 0.08]]
});

const JUST_RATIOS_SMALL = Object.freeze([
  { p: 1, q: 1, label: '1/1' },
  { p: 16, q: 15, label: '16/15' },
  { p: 12, q: 11, label: '12/11' },
  { p: 9, q: 8, label: '9/8' },
  { p: 7, q: 6, label: '7/6' },
  { p: 6, q: 5, label: '6/5' },
  { p: 11, q: 9, label: '11/9' },
  { p: 5, q: 4, label: '5/4' },
  { p: 4, q: 3, label: '4/3' },
  { p: 7, q: 5, label: '7/5' },
  { p: 3, q: 2, label: '3/2' },
  { p: 8, q: 5, label: '8/5' },
  { p: 5, q: 3, label: '5/3' },
  { p: 7, q: 4, label: '7/4' },
  { p: 15, q: 8, label: '15/8' },
  { p: 2, q: 1, label: '2/1' }
]);

export function analyzeNotePairBeating(noteA, noteB) {
  const fLow = Math.min(noteA.freqHz, noteB.freqHz);
  const fHigh = Math.max(noteA.freqHz, noteB.freqHz);
  const ratio = fHigh / Math.max(1, fLow);
  const cents = 1200 * Math.log2(ratio);
  const octReduced = ((cents % 1200) + 1200) % 1200;
  let best = JUST_RATIOS_SMALL[0];
  let bestErr = 9999;
  for (const r of JUST_RATIOS_SMALL) {
    const rCents = 1200 * Math.log2(r.p / r.q);
    const err = octReduced - rCents;
    if (Math.abs(err) < Math.abs(bestErr)) {
      bestErr = err;
      best = r;
    }
  }
  const octMult = Math.pow(2, Math.floor(cents / 1200));
  const beatHz = Math.abs(best.p * octMult * fLow - best.q * fHigh);
  const consonance = beatHz < 0.8 ? 'PURE' : beatHz < 3.5 ? 'GENTLE' : 'ROUGH';
  return {
    pairLabel: (noteA.noteName || '?') + ' - ' + (noteB.noteName || '?'),
    cents: Number(cents.toFixed(1)),
    ratioLabel: best.label,
    errorCents: Number(bestErr.toFixed(1)),
    beatHz: Number(beatHz.toFixed(2)),
    consonance
  };
}

export function analyzeBeatingMatrix(notes) {
  const sorted = [...(notes || [])].filter((n) => n && n.freqHz > 16).sort((a, b) => a.freqHz - b.freqHz).slice(0, 6);
  const pairs = [];
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      pairs.push(analyzeNotePairBeating(sorted[i], sorted[j]));
    }
  }
  const maxBeatHz = pairs.reduce((m, p) => Math.max(m, p.beatHz), 0);
  return { pairs, maxBeatHz: Number(maxBeatHz.toFixed(2)) };
}

function plompLeveltPair(f1, f2, a1, a2) {
  const fMin = Math.min(f1, f2);
  const fMax = Math.max(f1, f2);
  const s = 0.24 / (0.021 * fMin + 19);
  const x = s * (fMax - fMin);
  return a1 * a2 * (Math.exp(-3.5 * x) - Math.exp(-5.75 * x));
}

export function computePlompLeveltCurve({ baseHz = 261.6256, timbre = 'grand_piano', stepCents = 10, scaleDegreesCents = [] }) {
  const partials = TIMBRE_PARTIALS[timbre] || TIMBRE_PARTIALS.grand_piano;
  const points = [];
  let maxRough = 0.0001;
  for (let c = 0; c <= 1200; c += stepCents) {
    const f2Base = baseHz * Math.pow(2, c / 1200);
    let rough = 0;
    for (const [m1, a1] of partials) {
      for (const [m2, a2] of partials) {
        rough += plompLeveltPair(baseHz * m1, f2Base * m2, a1, a2);
      }
    }
    if (rough > maxRough) maxRough = rough;
    points.push({ cents: c, rough });
  }
  const normPoints = points.map((p) => ({ cents: p.cents, norm: Number((p.rough / maxRough).toFixed(4)) }));
  const degrees = (scaleDegreesCents || []).map((deg) => {
    const c = Math.max(0, Math.min(1200, Number(deg.cents) || 0));
    const nearest = normPoints[Math.min(normPoints.length - 1, Math.round(c / stepCents))];
    return { ...deg, cents: Number(c.toFixed(1)), norm: nearest ? nearest.norm : 0 };
  });
  return { points: normPoints, degrees, maxRough };
}

export const CIRCLE_FIFTHS_PRESETS = Object.freeze({
  meantone_quarter: Object.freeze({
    id: 'meantone_quarter',
    labelPt: 'Meantone 1/4-Coma',
    labelEn: '1/4-Comma Meantone',
    // 11 quintas em -1/4 coma sintonica (-5.377c cada)
    offsets: Object.freeze(new Array(11).fill(-0.25))
  }),
  pythagorean: Object.freeze({
    id: 'pythagorean',
    labelPt: 'Pitagorico (Quintas 3/2)',
    labelEn: 'Pythagorean (Pure 3/2)',
    offsets: Object.freeze(new Array(11).fill(0))
  }),
  werckmeister_iii: Object.freeze({
    id: 'werckmeister_iii',
    labelPt: 'Werckmeister III (Barroco)',
    labelEn: 'Werckmeister III (Baroque)',
    offsets: Object.freeze([-0.25, -0.25, -0.25, 0, 0, -0.25, 0, 0, 0, 0, 0])
  }),
  equal_12tet: Object.freeze({
    id: 'equal_12tet',
    labelPt: '12-TET (Igual)',
    labelEn: '12-TET (Equal)',
    offsets: Object.freeze(new Array(11).fill(-1.955 / SYNTONIC_COMMA))
  })
});

export function getCirclePresetOffsets(presetId) {
  const p = CIRCLE_FIFTHS_PRESETS[presetId] || CIRCLE_FIFTHS_PRESETS.meantone_quarter;
  return [...p.offsets];
}

/**
 * Analisa 11 quintas ajustadas em fracoes de coma sintonica e retorna:
 * - desvio em cents por classe de altura (0..11) vs 12-TET
 * - tamanho da 12a quinta (Quinta do Lobo) em cents
 * - tamanho das tercas maiores C-E, G-B, D-F#
 */
export function analyzeEditableCircleOfFifths(commaFractions11) {
  const fracs = Array.isArray(commaFractions11) && commaFractions11.length === 11
    ? commaFractions11.map((v) => Math.max(-0.5, Math.min(0.25, Number(v) || 0)))
    : getCirclePresetOffsets('meantone_quarter');

  const fifthSizes = fracs.map((f) => PURE_FIFTH_CENTS + f * SYNTONIC_COMMA);
  const sum11 = fifthSizes.reduce((acc, v) => acc + v, 0);
  const wolfCents = 8400 - sum11; // 7 oitavas (8400c) - 11 quintas

  // Construir cents cumulativos a partir de C = 0 seguindo o circulo
  const pcCents = new Array(12).fill(0);
  let cur = 0;
  pcCents[0] = 0;
  for (let i = 0; i < 11; i += 1) {
    cur = (cur + fifthSizes[i]) % 1200;
    const targetPc = FIFTHS_CHAIN_PCS[i + 1];
    pcCents[targetPc] = cur;
  }

  // Calcular desvio vs 12-TET normalizado (-60..+60c)
  const offsetsVs12Tet = pcCents.map((c, pc) => {
    let diff = c - pc * 100;
    while (diff > 600) diff -= 1200;
    while (diff < -600) diff += 1200;
    return Number(diff.toFixed(2));
  });

  const majorThirdCE = Number(((pcCents[4] - pcCents[0] + 1200) % 1200).toFixed(2));
  return {
    commaFractions: fracs,
    fifthSizes: fifthSizes.map((v) => Number(v.toFixed(2))),
    wolfCents: Number(wolfCents.toFixed(2)),
    wolfDeltaFromPure: Number((wolfCents - PURE_FIFTH_CENTS).toFixed(2)),
    majorThirdCE,
    offsetsVs12Tet
  };
}

export function compareTwoSystems({ labelA, tableA, refSystemId = 'equal_12tet', rootPc = 0, a4Hz = 440, lang = 'pt' }) {
  const refTemp = getTemperamentById(refSystemId);
  const labelB = lang === 'pt' ? refTemp.namePt : refTemp.nameEn;
  const tableB = buildMidiTuningTable({ temperamentId: refTemp.id, a4Hz, rootPc });
  const baseMidi = 60 + (((Number(rootPc) || 0) % 12 + 12) % 12);
  const rows = [];
  let maxAbsDelta = 0;

  for (let st = 0; st < 12; st += 1) {
    const midi = baseMidi + st;
    const a = tableA?.[midi];
    const b = tableB?.[midi];
    if (!a || !b) continue;
    const deltaCents = 1200 * Math.log2(a.freqHz / b.freqHz);
    const deltaKomas53 = deltaCents / HOLDRIAN_KOMA_CENTS;
    if (Math.abs(deltaCents) > maxAbsDelta) maxAbsDelta = Math.abs(deltaCents);
    const ivA = 1200 * Math.log2(a.freqHz / (tableA?.[baseMidi]?.freqHz || a.freqHz));
    const ratio = findNearestJustRatio(((ivA % 1200) + 1200) % 1200);
    rows.push({
      step: st,
      midi,
      noteName: a.noteName || NOTE_NAMES_12[midi % 12],
      freqA: Number(a.freqHz.toFixed(2)),
      freqB: Number(b.freqHz.toFixed(2)),
      deltaCents: Number(deltaCents.toFixed(2)),
      deltaKomas53: Number(deltaKomas53.toFixed(2)),
      justRatio: ratio ? ratio.ratio : '1/1'
    });
  }

  return { labelA, labelB, refSystemId: refTemp.id, maxAbsDelta: Number(maxAbsDelta.toFixed(2)), rows };
}

function safeCsvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

export function buildComparatorCsv(comp) {
  const header = ['Degree', 'Note', 'Hz_A', 'Hz_B', 'Delta_Cents', 'Delta_Komas_53TET', 'Nearest_Just'];
  const lines = [header.map(safeCsvCell).join(',')];
  for (const r of comp.rows || []) {
    lines.push([r.step, r.noteName, r.freqA, r.freqB, r.deltaCents, r.deltaKomas53, r.justRatio].map(safeCsvCell).join(','));
  }
  return lines.join('\n');
}
