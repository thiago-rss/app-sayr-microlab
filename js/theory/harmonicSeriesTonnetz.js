// @ts-check
/**
 * harmonicSeriesTonnetz.js — Motor Puro da Serie Harmonica (1..16) e Rede Justa 5-Limit (Tonnetz)
 * Sayr MicroLab v4.8.0 · Zero dependencias, 100% puro.
 */
import { NOTE_NAMES_12 } from './scalaKbm.js';

function gcd(a, b) {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function highestPrimeFactor(n) {
  let v = Math.max(1, Math.trunc(n));
  let maxP = 1;
  for (let d = 2; d * d <= v; d += 1) {
    while (v % d === 0) {
      maxP = d;
      v = Math.trunc(v / d);
    }
  }
  if (v > 1) maxP = v;
  return maxP;
}

const HARMONIC_NAMES_PT = Object.freeze({
  1: 'Fundamental',
  2: 'Oitava (2/1)',
  3: 'Quinta Justa (3/2)',
  4: '2a Oitava',
  5: 'Terca Maior Pura (5/4)',
  6: 'Quinta + Oitava',
  7: '7a Harmonica (7/4)',
  8: '3a Oitava',
  9: 'Tom Maior (9/8)',
  10: 'Terca + Oitava',
  11: '4a Neutra / Zalzal (11/8)',
  12: 'Quinta + 2 Oitavas',
  13: '6a Neutra (13/8)',
  14: '7a Harmonica + 8va',
  15: '7a Maior Justa (15/8)',
  16: '4a Oitava'
});

const HARMONIC_NAMES_EN = Object.freeze({
  1: 'Fundamental',
  2: 'Octave (2/1)',
  3: 'Pure Fifth (3/2)',
  4: '2nd Octave',
  5: 'Pure Major 3rd (5/4)',
  6: 'Fifth + Octave',
  7: 'Harmonic 7th (7/4)',
  8: '3rd Octave',
  9: 'Major Whole-Tone (9/8)',
  10: 'Major 3rd + Octave',
  11: 'Alpha/Neutral 4th (11/8)',
  12: 'Fifth + 2 Octaves',
  13: 'Neutral 6th (13/8)',
  14: 'Harmonic 7th + 8ve',
  15: 'Just Major 7th (15/8)',
  16: '4th Octave'
});

/**
 * Calcula os N primeiros harmonicos a partir da frequencia fundamental.
 * @param {{ baseHz?: number, rootPc?: number, count?: number, lang?: string }} [opts]
 */
export function computeHarmonicSeries(opts = {}) {
  const baseHz = Math.max(55, Math.min(440, Number(opts.baseHz) || 130.8128));
  const rootPc = ((Math.trunc(Number(opts.rootPc) || 0) % 12) + 12) % 12;
  const count = Math.max(8, Math.min(16, Math.trunc(Number(opts.count) || 16)));
  const isPt = (opts.lang || 'pt') === 'pt';

  const items = [];
  for (let n = 1; n <= count; n += 1) {
    const freqHz = baseHz * n;
    const oct = Math.floor(Math.log2(n));
    const denom = Math.pow(2, oct);
    const g = gcd(n, denom);
    const rp = n / g;
    const rq = denom / g;
    const reducedRatio = rp + '/' + rq;
    const centsInOctave = 1200 * Math.log2(rp / rq);
    const nearestSemitone = Math.round(centsInOctave / 100);
    const centsFrom12Tet = centsInOctave - nearestSemitone * 100;
    const pc = (rootPc + nearestSemitone) % 12;
    const primeLimit = highestPrimeFactor(rp);

    items.push({
      n,
      freqHz: Number(freqHz.toFixed(2)),
      reducedRatio,
      centsInOctave: Number(centsInOctave.toFixed(2)),
      centsFrom12Tet: Number(centsFrom12Tet.toFixed(1)),
      noteName: NOTE_NAMES_12[pc] || 'C',
      primeLimit,
      amplitude: Number((1 / Math.pow(n, 0.72)).toFixed(3)),
      label: (isPt ? HARMONIC_NAMES_PT[n] : HARMONIC_NAMES_EN[n]) || ('H' + n)
    });
  }
  return { baseHz: Number(baseHz.toFixed(2)), rootPc, items };
}

function reduceOctaveFraction(num, den) {
  let p = num;
  let q = den;
  while (p / q >= 2) q *= 2;
  while (p / q < 1) p *= 2;
  const g = gcd(p, q);
  return { p: p / g, q: q / g };
}

/**
 * Constroi uma Rede Justa 5-Limit (Tonnetz):
 * - Eixo horizontal (q): quintas puras (3/2)
 * - Eixo vertical/diagonal (r): tercas maiores puras (5/4)
 * - Triangulos apontando para cima = Triades Maiores Justas (4:5:6)
 * - Triangulos apontando para baixo = Triades Menores Justas (10:12:15)
 */
export function buildJustTonnetzLattice({ baseHz = 261.6256, rootPc = 0, cols = 5, rows = 3 } = {}) {
  const f0 = Math.max(110, Math.min(523.25, Number(baseHz) || 261.6256));
  const root = ((Math.trunc(Number(rootPc) || 0) % 12) + 12) % 12;
  const colCenter = Math.floor(cols / 2);
  const rowCenter = Math.floor(rows / 2);

  const nodes = [];
  const nodeGrid = [];

  for (let r = 0; r < rows; r += 1) {
    const rowArr = [];
    // r=0 no topo (+1 terca maior), r=rowCenter no meio (0), r=2 embaixo (-1 terca maior)
    const exp5 = rowCenter - r;
    for (let c = 0; c < cols; c += 1) {
      const exp3 = c - colCenter;
      const num = Math.pow(3, Math.max(0, exp3)) * Math.pow(5, Math.max(0, exp5));
      const den = Math.pow(3, Math.max(0, -exp3)) * Math.pow(5, Math.max(0, -exp5));
      const frac = reduceOctaveFraction(num, den);
      const ratioVal = frac.p / frac.q;
      const cents = 1200 * Math.log2(ratioVal);
      const semi = Math.round(cents / 100);
      const dev = cents - semi * 100;
      const pc = ((root + semi) % 12 + 12) % 12;
      const freqHz = f0 * ratioVal;

      const node = {
        id: 't_' + r + '_' + c,
        row: r,
        col: c,
        exp3,
        exp5,
        ratioLabel: frac.p + '/' + frac.q,
        cents: Number(cents.toFixed(1)),
        centsFrom12Tet: Number(dev.toFixed(1)),
        pc,
        noteName: NOTE_NAMES_12[pc] || 'C',
        freqHz: Number(freqHz.toFixed(2)),
        isOrigin: exp3 === 0 && exp5 === 0
      };
      nodes.push(node);
      rowArr.push(node);
    }
    nodeGrid.push(rowArr);
  }

  // Triangulos harmonicos (Major 4:5:6 e Minor 10:12:15)
  const triangles = [];
  for (let r = 0; r < rows - 1; r += 1) {
    for (let c = 0; c < cols - 1; c += 1) {
      const topL = nodeGrid[r][c];
      const topR = nodeGrid[r][c + 1];
      const botL = nodeGrid[r + 1][c];
      const botR = nodeGrid[r + 1][c + 1];

      // Triade Maior Justa: botL (1) + botR (3/2) + topL (5/4)
      triangles.push({
        id: 'maj_' + r + '_' + c,
        quality: 'maj',
        symbol: botL.noteName,
        nodes: [botL, botR, topL],
        freqs: [botL.freqHz, topL.freqHz, botR.freqHz]
      });

      // Triade Menor Justa: topL (b3) + topR (5) + botR (1 -> relativo) => botR (5) + topL (1) + topR (3)
      // Na malha 3/2 (dir) e 5/4 (cima): topL -> topR (+5a = 3/2), botR -> topR (+3M = 5/4) => (botR, topL, topR) forma triade menor justa a partir de topL (6/5 abaixo de botR -> 10:12:15)
      triangles.push({
        id: 'min_' + r + '_' + c,
        quality: 'min',
        symbol: topL.noteName + 'm',
        nodes: [topL, topR, botR],
        freqs: [topL.freqHz, botR.freqHz, topR.freqHz]
      });
    }
  }

  return { baseHz: Number(f0.toFixed(2)), rows, cols, nodes, nodeGrid, triangles };
}
