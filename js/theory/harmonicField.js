// @ts-check
/**
 * harmonicField.js — Gerador de Campo Harmonico Modal e Microtonal (Sayr MicroLab v4.0.0)
 * Deriva triades e tetrades para cada grau da escala ativa com analise real de cents no temperamento.
 */
import { NOTE_NAMES_12 } from './scalaKbm.js';
import { getModalityScaleById } from './modalityCatalog.js';

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function classifyTriad(i3, i5) {
  if (i3 === 4 && i5 === 7) return { quality: 'maj', symbol: '', romanCase: 'upper', suffix: '' };
  if (i3 === 3 && i5 === 7) return { quality: 'min', symbol: 'm', romanCase: 'lower', suffix: '' };
  if (i3 === 3 && i5 === 6) return { quality: 'dim', symbol: 'dim', romanCase: 'lower', suffix: '°' };
  if (i3 === 4 && i5 === 8) return { quality: 'aug', symbol: 'aug', romanCase: 'upper', suffix: '+' };
  if (i3 === 2 && i5 === 7) return { quality: 'sus2', symbol: 'sus2', romanCase: 'upper', suffix: 'sus2' };
  if (i3 === 5 && i5 === 7) return { quality: 'sus4', symbol: 'sus4', romanCase: 'upper', suffix: 'sus4' };
  return { quality: 'modal', symbol: '(m)', romanCase: 'upper', suffix: '' };
}

function seventhTag(triadQ, i7) {
  if (triadQ === 'maj' && i7 === 11) return 'maj7';
  if (triadQ === 'maj' && i7 === 10) return '7';
  if (triadQ === 'min' && i7 === 10) return 'm7';
  if (triadQ === 'min' && i7 === 11) return 'm(maj7)';
  if (triadQ === 'dim' && i7 === 10) return 'm7b5';
  if (triadQ === 'dim' && i7 === 9) return 'dim7';
  if (triadQ === 'aug' && i7 === 11) return 'maj7#5';
  return '';
}

/**
 * Constroi o campo harmonico para a escala e temperamento ativos.
 * @param {{ rootPc: number, scaleId: string, startMidi?: number, tuningTable?: any[] }} opts
 */
export function buildHarmonicField(opts) {
  const root = ((Number(opts.rootPc) || 0) % 12 + 12) % 12;
  const baseMidi = Math.max(36, Math.min(72, (Number(opts.startMidi) || 48) + root));
  const scale = getModalityScaleById(opts.scaleId);
  const steps = Array.isArray(scale.steps12) ? scale.steps12 : [0, 2, 4, 5, 7, 9, 11];
  const n = steps.length;
  if (n < 5 || n > 8) return [];

  const chords = [];
  for (let i = 0; i < n; i += 1) {
    const s0 = steps[i];
    const s2 = steps[(i + 2) % n] + (i + 2 >= n ? 12 : 0);
    const s4 = steps[(i + 4) % n] + (i + 4 >= n ? 12 : 0);
    const s6 = steps[(i + 6) % n] + (i + 6 >= n ? 12 : 0);

    const i3 = s2 - s0;
    const i5 = s4 - s0;
    const i7 = s6 - s0;
    const tri = classifyTriad(i3, i5);
    const sev = n >= 7 ? seventhTag(tri.quality, i7) : '';

    const pc0 = (root + s0) % 12;
    const noteRoot = NOTE_NAMES_12[pc0] || 'C';
    const romanBase = ROMAN_UPPER[i] || String(i + 1);
    const roman = (tri.romanCase === 'lower' ? romanBase.toLowerCase() : romanBase) + tri.suffix;

    const triadMidis = [baseMidi + s0, baseMidi + s2, baseMidi + s4].filter((m) => m <= 120);
    const tetradMidis = n >= 7 ? [...triadMidis, baseMidi + s6].filter((m) => m <= 120) : triadMidis;
    const pcs = triadMidis.map((m) => m % 12);

    // Analise acustica real da 3a e 5a no temperamento ativo
    const e0 = opts.tuningTable?.[triadMidis[0]];
    const e3 = opts.tuningTable?.[triadMidis[1]];
    const e5 = opts.tuningTable?.[triadMidis[2]];
    let thirdCents = i3 * 100;
    let fifthCents = i5 * 100;
    if (e0?.freqHz && e3?.freqHz) thirdCents = 1200 * Math.log2(e3.freqHz / e0.freqHz);
    if (e0?.freqHz && e5?.freqHz) fifthCents = 1200 * Math.log2(e5.freqHz / e0.freqHz);

    const isNeutral3 = thirdCents >= 330 && thirdCents <= 372;
    const fifthWolf = Math.abs(fifthCents - 701.95) > 20;

    chords.push({
      degreeIndex: i,
      roman,
      rootPc: pc0,
      symbol: noteRoot + tri.symbol,
      seventhSymbol: sev ? (noteRoot + sev) : (noteRoot + tri.symbol),
      quality: tri.quality,
      triadMidis,
      tetradMidis,
      pcs,
      thirdCents: Number(thirdCents.toFixed(1)),
      fifthCents: Number(fifthCents.toFixed(1)),
      isNeutral3,
      fifthWolf
    });
  }
  return chords;
}
