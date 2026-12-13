// @ts-check
/**
 * teacherAndSheets.js — Modo Professor (.sayrpack Assignments) e Dados de Prancha Imprimivel
 * (Sayr MicroLab v1.0.0).
 */
import { buildActiveScaleCents } from './microExporters.js';

export const ASSIGNMENT_TEMPLATES = Object.freeze([
  {
    id: 'meantone_vs_12tet',
    earCategory: 'thirds',
    targetAccuracyPct: 75,
    promptPt: 'Compare 1/4-Coma Meantone com 12-TET: identifique as terças maiores puras (5/4) e observe a Quinta do Lobo G#-Eb.',
    promptEn: 'Compare 1/4-Comma Meantone vs. 12-TET: spot pure major thirds (5/4) and inspect the G#-Eb Wolf Fifth.'
  },
  {
    id: 'maqam_quarter_tones',
    earCategory: 'micro',
    targetAccuracyPct: 70,
    promptPt: 'Explore quartos de tom (-50c) no Oriental Scale Tuner e identifique intervalos neutros no Ear Trainer.',
    promptEn: 'Explore quarter-tones (-50c) in the Oriental Scale Tuner and identify neutral intervals in the Ear Trainer.'
  },
  {
    id: 'circle_fifths_closure',
    earCategory: 'fifths',
    targetAccuracyPct: 80,
    promptPt: 'Ajuste o Círculo de Quintas, verifique o fechamento em G#-Eb e exporte a escala .scl resultante.',
    promptEn: 'Shape the Circle of Fifths, inspect G#-Eb closure, and export the resulting .scl scale.'
  }
]);

export function getAssignmentTemplate(id) {
  return ASSIGNMENT_TEMPLATES.find((t) => t.id === id) || ASSIGNMENT_TEMPLATES[0];
}

/**
 * Monta um pacote .sayrpack de tarefa docente (schema sayrpack/v1, kind: 'teacher-assignment').
 * @param {{
 *   title: string,
 *   templateId?: string,
 *   lang: string,
 *   temperamentId: string,
 *   rootPc: number,
 *   a4Hz: number,
 *   customScl: any,
 *   tuningTable: any[]
 * }} cfg
 */
export function buildTeacherAssignmentPack(cfg) {
  const cleanTitle = String(cfg?.title || 'MicroLab Assignment').trim().slice(0, 80) || 'MicroLab Assignment';
  const tpl = getAssignmentTemplate(cfg?.templateId || 'meantone_vs_12tet');
  const scale = buildActiveScaleCents({
    label: cleanTitle,
    rootPc: cfg?.rootPc ?? 0,
    a4Hz: cfg?.a4Hz ?? 440,
    customScl: cfg?.customScl ?? null,
    tuningTable: cfg?.tuningTable ?? []
  });

  return {
    schema: 'sayrpack/v1',
    kind: 'teacher-assignment',
    appId: 'microlab',
    createdAt: new Date().toISOString().slice(0, 10),
    title: cleanTitle,
    assignment: {
      templateId: tpl.id,
      earCategory: tpl.earCategory,
      targetAccuracyPct: tpl.targetAccuracyPct,
      instructions: cfg?.lang === 'pt' ? tpl.promptPt : tpl.promptEn
    },
    studio: {
      lang: cfg?.lang || 'pt',
      temperamentId: cfg?.temperamentId || 'meantone_quarter',
      rootPc: cfg?.rootPc ?? 0,
      a4Hz: cfg?.a4Hz ?? 440,
      degreesCents: scale.degrees
    }
  };
}

/**
 * Monta os dados estruturados da prancha imprimivel a partir da escala ativa e do Circulo de Quintas.
 * @param {{
 *   title: string,
 *   systemLabel: string,
 *   rootPc: number,
 *   a4Hz: number,
 *   customScl: any,
 *   tuningTable: any[],
 *   circleAnalysis: any
 * }} cfg
 */
export function buildPrintableSheetModel(cfg) {
  const scale = buildActiveScaleCents({
    label: cfg?.systemLabel || 'Scale',
    rootPc: cfg?.rootPc ?? 0,
    a4Hz: cfg?.a4Hz ?? 440,
    customScl: cfg?.customScl ?? null,
    tuningTable: cfg?.tuningTable ?? []
  });
  const baseHz = Number(scale.baseFreqHz || 261.63);
  const rows = (scale.degrees || []).map((cents, idx) => {
    const cNum = Number(cents) || 0;
    const freqHz = Number((baseHz * Math.pow(2, cNum / 1200)).toFixed(2));
    const nearestMidi = 60 + Math.round(cNum / 100);
    const eqCents = (nearestMidi - 60) * 100;
    const diffVs12 = Number((cNum - eqCents).toFixed(1));
    return {
      step: idx + 1,
      cents: Number(cNum.toFixed(2)),
      freqHz,
      diffVs12
    };
  });

  return {
    title: String(cfg?.title || 'Sayr MicroLab Sheet').slice(0, 80),
    systemLabel: String(cfg?.systemLabel || '').slice(0, 80),
    a4Hz: Number(cfg?.a4Hz || 440),
    wolfCents: cfg?.circleAnalysis ? Number(cfg.circleAnalysis.wolfCents) : 700,
    diatonicAvgThirdErr: cfg?.circleAnalysis ? Number(cfg.circleAnalysis.diatonicAvgThirdErr) : 0,
    rows
  };
}
