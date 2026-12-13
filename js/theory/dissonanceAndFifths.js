// @ts-check
/**
 * dissonanceAndFifths.js — Curva de Dissonancia Sensorial (Plomp-Levelt / Sethares)
 * e Circulo de Quintas Editavel com fechamento exato da Quinta do Lobo (Sayr MicroLab v0.3.0).
 */
import { findNearestJustRatio } from './scalaKbm.js';

export const PURE_FIFTH_CENTS = 1200 * Math.log2(1.5);
export const PURE_MAJOR_THIRD_CENTS = 1200 * Math.log2(1.25);
export const SYNTONIC_COMMA_CENTS = 1200 * Math.log2(81 / 80);
export const PYTHAGOREAN_COMMA_CENTS = 12 * PURE_FIFTH_CENTS - 8400;
export const WOLF_FIFTH_INDEX = 8; // G# - Eb

export const CIRCLE_NODES = Object.freeze([
  { idx: 0, pc: 0,  label: 'C' },
  { idx: 1, pc: 7,  label: 'G' },
  { idx: 2, pc: 2,  label: 'D' },
  { idx: 3, pc: 9,  label: 'A' },
  { idx: 4, pc: 4,  label: 'E' },
  { idx: 5, pc: 11, label: 'B' },
  { idx: 6, pc: 6,  label: 'F#' },
  { idx: 7, pc: 1,  label: 'C#' },
  { idx: 8, pc: 8,  label: 'G#' },
  { idx: 9, pc: 3,  label: 'Eb' },
  { idx: 10, pc: 10, label: 'Bb' },
  { idx: 11, pc: 5,  label: 'F' }
]);

export const CIRCLE_FIFTH_LABELS = Object.freeze(
  CIRCLE_NODES.map((n, i) => n.label + '–' + CIRCLE_NODES[(i + 1) % 12].label)
);

const TIMBRE_SPECTRA = Object.freeze({
  grand_piano:    [1.0, 0.72, 0.50, 0.36, 0.26, 0.18, 0.12],
  harpsichord:    [1.0, 0.90, 0.78, 0.64, 0.50, 0.38, 0.28],
  organ_positive: [1.0, 0.84, 0.56, 0.44, 0.32, 0.22, 0.15],
  electric_piano: [1.0, 0.45, 0.22, 0.14, 0.08, 0.05, 0.03],
  pure_sine:      [1.0, 0.06]
});

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function partialRoughness(f1, f2, a1, a2) {
  const fMin = Math.min(f1, f2);
  const fMax = Math.max(f1, f2);
  const diff = fMax - fMin;
  if (diff <= 1e-6) return 0;
  const s = 0.24 / (0.0207 * fMin + 18.96);
  const x = s * diff;
  const r = Math.exp(-3.5 * x) - Math.exp(-5.75 * x);
  return Math.min(a1, a2) * Math.max(0, r);
}

/**
 * @param {number} baseHz
 * @param {number} intervalCents
 * @param {readonly number[]} amps
 */
export function computeDyadRoughness(baseHz, intervalCents, amps) {
  const ratio = Math.pow(2, intervalCents / 1200);
  const n = amps.length;
  let total = 0;
  for (let i = 0; i < n; i += 1) {
    const fi = baseHz * (i + 1);
    const ai = amps[i];
    for (let j = 0; j < n; j += 1) {
      const fj = baseHz * ratio * (j + 1);
      total += partialRoughness(fi, fj, ai, amps[j]);
    }
  }
  return total;
}

/**
 * @param {{
 *   baseHz?: number,
 *   timbre?: string,
 *   stepCents?: number,
 *   scaleDegreesCents?: number[]
 * }} [opts]
 */
export function computeDissonanceCurve(opts = {}) {
  const baseHz = clamp(Number(opts.baseHz) || 261.6256, 65, 880);
  const timbre = typeof opts.timbre === 'string' && TIMBRE_SPECTRA[opts.timbre] ? opts.timbre : 'grand_piano';
  const amps = TIMBRE_SPECTRA[timbre];
  const stepCents = clamp(Math.round(Number(opts.stepCents) || 5), 2, 20);

  /** @type {Array<{ cents: number, raw: number, norm: number }>} */
  const points = [];
  let maxRaw = 1e-6;
  for (let c = 0; c <= 1200; c += stepCents) {
    const raw = computeDyadRoughness(baseHz, c, amps);
    if (raw > maxRaw) maxRaw = raw;
    points.push({ cents: c, raw, norm: 0 });
  }
  for (const pt of points) {
    pt.norm = Number((pt.raw / maxRaw).toFixed(4));
  }

  /** @type {Array<{ cents: number, norm: number, ratioLabel: string }>} */
  const valleys = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1].norm;
    const cur = points[i].norm;
    const next = points[i + 1].norm;
    if (cur <= prev && cur <= next && cur < 0.82 && points[i].cents >= 160 && points[i].cents <= 1120) {
      const nearest = findNearestJustRatio(points[i].cents);
      valleys.push({
        cents: points[i].cents,
        norm: cur,
        ratioLabel: nearest ? nearest.label : Math.round(points[i].cents) + 'c'
      });
    }
  }
  valleys.sort((a, b) => a.norm - b.norm);
  const topValleys = valleys.slice(0, 6).sort((a, b) => a.cents - b.cents);

  const degrees = Array.isArray(opts.scaleDegreesCents)
    ? opts.scaleDegreesCents.filter((c) => Number.isFinite(c) && c > 0 && c <= 1205)
    : [];

  const degreeScores = degrees.map((c) => {
    const clampedC = clamp(c, 0, 1200);
    const raw = computeDyadRoughness(baseHz, clampedC, amps);
    return {
      cents: Number(clampedC.toFixed(1)),
      norm: Number((raw / maxRaw).toFixed(4))
    };
  });

  const meanScaleRoughness = degreeScores.length
    ? Number((degreeScores.reduce((acc, d) => acc + d.norm, 0) / degreeScores.length).toFixed(3))
    : 0;

  return {
    baseHz,
    timbre,
    stepCents,
    maxRaw: Number(maxRaw.toFixed(4)),
    points,
    valleys: topValleys,
    degreeScores,
    meanScaleRoughness
  };
}

export const CIRCLE_PRESETS = Object.freeze([
  { id: 'meantone_quarter', label: 'Meantone 1/4' },
  { id: 'equal_12tet', label: '12-TET' },
  { id: 'pythagorean', label: 'Pythagorean' },
  { id: 'werckmeister_iii', label: 'Werckmeister III' },
  { id: 'vallotti', label: 'Vallotti' }
]);

/**
 * @param {string} presetId
 */
export function getCirclePresetOffsets(presetId) {
  const out = new Array(12).fill(0);
  if (presetId === 'meantone_quarter') {
    const q = -SYNTONIC_COMMA_CENTS / 4;
    for (let i = 0; i < 12; i += 1) if (i !== WOLF_FIFTH_INDEX) out[i] = Number(q.toFixed(4));
  } else if (presetId === 'equal_12tet') {
    const tw = -PYTHAGOREAN_COMMA_CENTS / 12;
    for (let i = 0; i < 12; i += 1) if (i !== WOLF_FIFTH_INDEX) out[i] = Number(tw.toFixed(4));
  } else if (presetId === 'werckmeister_iii') {
    const q = -PYTHAGOREAN_COMMA_CENTS / 4;
    for (const idx of [0, 1, 2, 5]) out[idx] = Number(q.toFixed(4));
  } else if (presetId === 'vallotti') {
    const s = -PYTHAGOREAN_COMMA_CENTS / 6;
    for (const idx of [11, 0, 1, 2, 3, 4]) out[idx] = Number(s.toFixed(4));
  }
  return out;
}

/**
 * @param {number[]} rawOffsets12
 */
export function analyzeCircleOfFifths(rawOffsets12) {
  const offsets = new Array(12).fill(0);
  let sumEditable = 0;
  for (let i = 0; i < 12; i += 1) {
    if (i === WOLF_FIFTH_INDEX) continue;
    const val = clamp(Number(rawOffsets12?.[i]) || 0, -14, 8);
    offsets[i] = Number(val.toFixed(4));
    sumEditable += PURE_FIFTH_CENTS + offsets[i];
  }

  const wolfCents = 8400 - sumEditable;
  offsets[WOLF_FIFTH_INDEX] = Number((wolfCents - PURE_FIFTH_CENTS).toFixed(4));

  const fifthSizes = offsets.map((off) => Number((PURE_FIFTH_CENTS + off).toFixed(3)));

  const pcCents = new Array(12).fill(0);
  let cur = 0;
  for (let k = 0; k < WOLF_FIFTH_INDEX; k += 1) {
    cur = (cur + PURE_FIFTH_CENTS + offsets[k]) % 1200;
    const targetPc = CIRCLE_NODES[k + 1].pc;
    pcCents[targetPc] = cur;
  }
  cur = 0;
  for (let k = 11; k > WOLF_FIFTH_INDEX; k -= 1) {
    cur = ((cur - (PURE_FIFTH_CENTS + offsets[k])) % 1200 + 1200) % 1200;
    const targetPc = CIRCLE_NODES[k].pc;
    pcCents[targetPc] = cur;
  }

  const normalizedPcCents = pcCents.map((c) => Number(c.toFixed(3)));
  const diatonicRoots = [0, 7, 2, 5, 10, 9];
  const majorThirds = [];
  for (let pc = 0; pc < 12; pc += 1) {
    const m3 = ((normalizedPcCents[(pc + 4) % 12] - normalizedPcCents[pc]) % 1200 + 1200) % 1200;
    majorThirds.push({
      pc,
      cents: Number(m3.toFixed(2)),
      errorVsPure: Number((m3 - PURE_MAJOR_THIRD_CENTS).toFixed(2))
    });
  }
  const diatonicAvgThirdErr = Number((
    diatonicRoots.reduce((acc, pc) => acc + Math.abs(majorThirds[pc].errorVsPure), 0) / diatonicRoots.length
  ).toFixed(2));

  const wolfErrorVsPure = Number((wolfCents - PURE_FIFTH_CENTS).toFixed(2));
  const hasWolfWarning = Math.abs(wolfErrorVsPure) >= 10;

  return {
    offsets,
    fifthSizes,
    pcCents: normalizedPcCents,
    wolfCents: Number(wolfCents.toFixed(2)),
    wolfErrorVsPure,
    hasWolfWarning,
    majorThirds,
    diatonicAvgThirdErr,
    cMajorThirdCents: majorThirds[0].cents
  };
}

/**
 * @param {ReturnType<typeof analyzeCircleOfFifths>} analysis
 * @param {string} [label]
 */
export function circleOfFifthsToScl(analysis, label = 'Circle 5ths') {
  const cleanTitle = String(label || 'Circle 5ths').replace(/[\r\n]+/g, ' ').slice(0, 80);
  const lines = [
    '! custom-circle-fifths.scl',
    cleanTitle + ' (Wolf G#-Eb ' + analysis.wolfCents.toFixed(2) + 'c)',
    ' 12',
    '!'
  ];
  for (let pc = 1; pc <= 11; pc += 1) {
    lines.push(' ' + Number(analysis.pcCents[pc]).toFixed(4));
  }
  lines.push(' 1200.0000');
  return lines.join('\n') + '\n';
}
