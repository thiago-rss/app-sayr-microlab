// @ts-check
/**
 * systemComparator.js — Comparador Microtonal A vs. B (Delta em Cents e Komas Holdrianos 53-TET)
 * (Sayr MicroLab v1.6.0).
 */
import {
  NOTE_NAMES_12,
  HISTORICAL_TEMPERAMENTS,
  getTemperamentById,
  buildMidiTuningTable
} from './scalaKbm.js';

export const HOLDRIAN_COMMA_CENTS = 1200 / 53;

export const COMPARE_EXTRA_SYSTEMS = Object.freeze([
  Object.freeze({
    id: 'edo_53_ottoman',
    namePt: '53-TET Otomano (Komas Holdrianos)',
    nameEn: '53-TET Ottoman (Holdrian Commas)',
    cents12: Object.freeze([0, 4, 9, 13, 18, 22, 27, 31, 35, 40, 44, 49].map((k) => Number((k * HOLDRIAN_COMMA_CENTS).toFixed(2))))
  }),
  Object.freeze({
    id: 'just_5limit_ref',
    namePt: 'Justo 5-Limit (Razões Puras)',
    nameEn: '5-Limit Just Intonation (Pure Ratios)',
    cents12: Object.freeze([
      1 / 1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3,
      45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8
    ].map((r) => Number((1200 * Math.log2(r)).toFixed(2))))
  }),
  Object.freeze({
    id: 'zalzal_arabic_24',
    namePt: '24-TET Neutro (Rast / Zalzal)',
    nameEn: '24-TET Neutral (Rast / Zalzal)',
    cents12: Object.freeze([0, 100, 200, 350, 400, 500, 600, 700, 800, 900, 1050, 1100])
  })
]);

/**
 * Converte desvio em cents para komas Holdrianos (1 H = 1200/53 ≈ 22.64c).
 * @param {number} cents
 * @returns {number}
 */
export function centsToHoldrianKomas(cents) {
  if (!Number.isFinite(cents)) return 0;
  return Number((cents / HOLDRIAN_COMMA_CENTS).toFixed(2));
}

/**
 * Lista todos os sistemas disponiveis como referencia B.
 * @param {string} [lang]
 */
export function listCompareReferenceSystems(lang = 'pt') {
  const isPt = lang === 'pt';
  const hist = HISTORICAL_TEMPERAMENTS.map((t) => ({
    id: t.id,
    label: isPt ? t.namePt : t.nameEn
  }));
  const extra = COMPARE_EXTRA_SYSTEMS.map((e) => ({
    id: e.id,
    label: isPt ? e.namePt : e.nameEn
  }));
  return [...hist, ...extra];
}

/**
 * Extrai 12 graus relativos em cents a partir da tabela MIDI ativa e da tonica rootPc.
 * @param {Array<{ freqHz: number }>} table
 * @param {number} rootPc
 * @returns {number[]}
 */
export function extractOctaveCentsFromTable(table, rootPc = 0) {
  const r = ((Math.trunc(Number(rootPc) || 0) % 12) + 12) % 12;
  const baseMidi = 60 + r;
  const baseHz = table?.[baseMidi]?.freqHz || 261.6256;
  const out = [];
  for (let step = 0; step < 12; step += 1) {
    const entry = table?.[baseMidi + step];
    const hz = entry && Number.isFinite(entry.freqHz) && entry.freqHz > 0 ? entry.freqHz : baseHz;
    const c = 1200 * Math.log2(hz / baseHz);
    out.push(Number(c.toFixed(2)));
  }
  return out;
}

/**
 * Compara o sistema ativo (A) contra um sistema de referencia (B) em 12 graus.
 * @param {{
 *   labelA: string,
 *   tableA: Array<{ freqHz: number }>,
 *   refSystemId?: string,
 *   rootPc?: number,
 *   a4Hz?: number,
 *   lang?: string
 * }} opts
 */
export function compareTuningSystems(opts) {
  const rootPc = ((Math.trunc(Number(opts.rootPc) || 0) % 12) + 12) % 12;
  const a4Hz = Number(opts.a4Hz) || 440;
  const refId = String(opts.refSystemId || 'equal_12tet');
  const lang = opts.lang || 'pt';

  const centsA = extractOctaveCentsFromTable(opts.tableA, rootPc);
  const extra = COMPARE_EXTRA_SYSTEMS.find((e) => e.id === refId);

  let centsB;
  let labelB;
  if (extra) {
    centsB = [...extra.cents12];
    labelB = lang === 'pt' ? extra.namePt : extra.nameEn;
  } else {
    const temp = getTemperamentById(refId);
    const tableB = buildMidiTuningTable({ temperamentId: temp.id, rootPc, a4Hz });
    centsB = extractOctaveCentsFromTable(tableB, rootPc);
    labelB = lang === 'pt' ? temp.namePt : temp.nameEn;
  }

  const rows = [];
  let maxAbsDeltaCents = 0;
  let sumAbsDeltaCents = 0;
  let sharedCount = 0;

  for (let step = 0; step < 12; step += 1) {
    const cA = centsA[step];
    const cB = centsB[step];
    const deltaCents = Number((cA - cB).toFixed(2));
    const absDelta = Math.abs(deltaCents);
    if (absDelta > maxAbsDeltaCents) maxAbsDeltaCents = absDelta;
    sumAbsDeltaCents += absDelta;
    const status = absDelta < 0.5 ? 'same' : (deltaCents > 0 ? 'high' : 'low');
    if (status === 'same') sharedCount += 1;

    rows.push({
      step,
      noteName: NOTE_NAMES_12[(rootPc + step) % 12],
      centsA: cA,
      centsB: cB,
      deltaCents,
      deltaKomas: centsToHoldrianKomas(deltaCents),
      status
    });
  }

  return {
    labelA: String(opts.labelA || 'System A'),
    labelB,
    refSystemId: refId,
    rows,
    maxAbsDeltaCents: Number(maxAbsDeltaCents.toFixed(2)),
    maxAbsDeltaKomas: centsToHoldrianKomas(maxAbsDeltaCents),
    avgAbsDeltaCents: Number((sumAbsDeltaCents / 12).toFixed(2)),
    sharedCount
  };
}

/**
 * Serializa o resultado comparativo A vs. B em CSV para planilhas/aulas.
 * @param {ReturnType<typeof compareTuningSystems>} comp
 */
export function exportComparisonCsv(comp) {
  const header = 'Degree,Note,SystemA_Cents,SystemB_Cents,Delta_Cents,Delta_Komas_53TET,Status';
  const lines = [header];
  for (const r of comp.rows) {
    lines.push([
      r.step + 1,
      r.noteName,
      r.centsA.toFixed(2),
      r.centsB.toFixed(2),
      r.deltaCents.toFixed(2),
      r.deltaKomas.toFixed(2),
      r.status
    ].join(','));
  }
  return lines.join('\n') + '\n';
}
