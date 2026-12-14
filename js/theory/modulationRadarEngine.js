// @ts-check
/**
 * modulationRadarEngine.js — Motor Puro de Radar de Modulacao e Notas Pivo (Sayr MicroLab v4.7.0)
 * Resolve escalas/modos/maqamat diretamente pela assinatura de intervalos em MODALITY_SCALES.
 */
import { NOTE_NAMES_12 } from './scalaKbm.js';
import { MODALITY_SCALES, getModalityScaleById } from './modalityCatalog.js';

function findScaleIdBySteps(targetSteps, preferFamily = '') {
  const sig = targetSteps.join(',');
  const matches = MODALITY_SCALES.filter((s) => Array.isArray(s.steps12) && s.steps12.join(',') === sig);
  if (preferFamily) {
    const pref = matches.find((s) => s.family === preferFamily);
    if (pref) return pref.id;
  }
  return matches[0]?.id || '';
}

function findScaleIdByPattern(re, preferFamily = '') {
  const matches = MODALITY_SCALES.filter((s) => re.test(s.id) || re.test(s.nameEn || '') || re.test(s.namePt || ''));
  if (preferFamily) {
    const pref = matches.find((s) => s.family === preferFamily);
    if (pref) return pref.id;
  }
  return matches[0]?.id || '';
}

function resolveScalePcs(rootPc, scaleId) {
  const sc = getModalityScaleById(scaleId);
  const steps = sc.steps12.length >= 12 ? [0, 2, 4, 5, 7, 9, 11] : sc.steps12;
  return new Set(steps.map((s) => (((rootPc + s) % 12) + 12) % 12));
}

export function computeModulationTargets({ rootPc = 0, scaleId = 'major', startMidi = 48, lang = 'pt' }) {
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  const activeScale = getModalityScaleById(scaleId);
  const activePcs = resolveScalePcs(root, activeScale.id);
  const isPt = lang === 'pt';
  const baseOct = Math.max(48, Math.min(60, Math.round(Number(startMidi) || 48)));

  const ID_MAJOR = findScaleIdBySteps([0, 2, 4, 5, 7, 9, 11], 'western') || 'major';
  const ID_MINOR = findScaleIdBySteps([0, 2, 3, 5, 7, 8, 10], 'western') || findScaleIdByPattern(/aeolian|minor|menor/i, 'western');
  const ID_DORIAN = findScaleIdBySteps([0, 2, 3, 5, 7, 9, 10], 'western') || findScaleIdByPattern(/dorian/i);
  const ID_MIXOLYDIAN = findScaleIdBySteps([0, 2, 4, 5, 7, 9, 10], 'western') || findScaleIdByPattern(/mixolyd/i);
  const ID_LYDIAN = findScaleIdBySteps([0, 2, 4, 6, 7, 9, 11], 'western') || findScaleIdByPattern(/lydian/i);
  const ID_PHRYGIAN = findScaleIdBySteps([0, 1, 3, 5, 7, 8, 10], 'western') || findScaleIdByPattern(/phryg/i);

  const ID_RAST = findScaleIdByPattern(/rast/i, 'maqam');
  const ID_BAYATI = findScaleIdByPattern(/bayati/i, 'maqam');
  const ID_HIJAZ = findScaleIdByPattern(/hijaz/i, 'maqam');
  const ID_NAHAWAND = findScaleIdByPattern(/nahawand/i, 'maqam');
  const ID_KURD = findScaleIdByPattern(/kurd/i, 'maqam');
  const ID_SIKAH = findScaleIdByPattern(/sikah/i, 'maqam');
  const ID_SABA = findScaleIdByPattern(/saba/i, 'maqam');

  const isMaqam = activeScale.family === 'maqam';
  const isMinorLike = Array.isArray(activeScale.steps12) && activeScale.steps12.includes(3) && !activeScale.steps12.includes(4);
  const sameOrMajor = activeScale.steps12.length >= 12 ? ID_MAJOR : activeScale.id;

  const candidates = [];

  if (isMaqam) {
    candidates.push(
      { rootPc: root, scaleId: ID_RAST, relationPt: 'Mesmo Qarar (Rast)', relationEn: 'Same Qarar (Rast)', category: 'maqam', angleDeg: 0 },
      { rootPc: (root + 7) % 12, scaleId: ID_BAYATI, relationPt: 'Ghammaz V (Bayati)', relationEn: 'Ghammaz V (Bayati)', category: 'fifth', angleDeg: 50 },
      { rootPc: (root + 7) % 12, scaleId: ID_HIJAZ, relationPt: 'Ghammaz V (Hijaz)', relationEn: 'Ghammaz V (Hijaz)', category: 'fifth', angleDeg: 100 },
      { rootPc: root, scaleId: ID_NAHAWAND, relationPt: 'Paralelo (Nahawand)', relationEn: 'Parallel (Nahawand)', category: 'relative', angleDeg: 155 },
      { rootPc: root, scaleId: ID_HIJAZ, relationPt: 'Contraste (Hijaz)', relationEn: 'Contrast (Hijaz)', category: 'maqam', angleDeg: 205 },
      { rootPc: (root + 5) % 12, scaleId: ID_KURD, relationPt: 'Subdominante IV (Kurd)', relationEn: 'Subdominant IV (Kurd)', category: 'fifth', angleDeg: 255 },
      { rootPc: (root + 4) % 12, scaleId: ID_SIKAH, relationPt: 'Grau III (Sikah)', relationEn: '3rd Degree (Sikah)', category: 'maqam', angleDeg: 305 },
      { rootPc: root, scaleId: ID_SABA, relationPt: 'Expressivo (Saba)', relationEn: 'Expressive (Saba)', category: 'maqam', angleDeg: 335 }
    );
  } else {
    candidates.push(
      {
        rootPc: isMinorLike ? (root + 3) % 12 : (root + 9) % 12,
        scaleId: isMinorLike ? ID_MAJOR : ID_MINOR,
        relationPt: isMinorLike ? 'Relativo Maior' : 'Relativo Menor',
        relationEn: isMinorLike ? 'Relative Major' : 'Relative Minor',
        category: 'relative',
        angleDeg: 15
      },
      {
        rootPc: (root + 7) % 12,
        scaleId: sameOrMajor,
        relationPt: 'Dominante (V · +7)',
        relationEn: 'Dominant (V · +7)',
        category: 'fifth',
        angleDeg: 65
      },
      {
        rootPc: (root + 5) % 12,
        scaleId: sameOrMajor,
        relationPt: 'Subdominante (IV · +5)',
        relationEn: 'Subdominant (IV · +5)',
        category: 'fifth',
        angleDeg: 115
      },
      {
        rootPc: root,
        scaleId: isMinorLike ? ID_MAJOR : ID_MINOR,
        relationPt: isMinorLike ? 'Paralelo Maior' : 'Paralelo Menor',
        relationEn: isMinorLike ? 'Parallel Major' : 'Parallel Minor',
        category: 'relative',
        angleDeg: 165
      },
      {
        rootPc: root,
        scaleId: ID_DORIAN,
        relationPt: 'Emprestimo Dorico',
        relationEn: 'Dorian Interchange',
        category: 'modal',
        angleDeg: 215
      },
      {
        rootPc: root,
        scaleId: ID_MIXOLYDIAN,
        relationPt: 'Emprestimo Mixolidio',
        relationEn: 'Mixolydian Interchange',
        category: 'modal',
        angleDeg: 255
      },
      {
        rootPc: root,
        scaleId: ID_LYDIAN || ID_PHRYGIAN,
        relationPt: 'Brilho Lidio (#4)',
        relationEn: 'Lydian Lift (#4)',
        category: 'modal',
        angleDeg: 300
      },
      {
        rootPc: root,
        scaleId: ID_HIJAZ || ID_RAST,
        relationPt: 'Ponte Oriental (Hijaz)',
        relationEn: 'Oriental Bridge (Hijaz)',
        category: 'maqam',
        angleDeg: 340
      }
    );
  }

  const seen = new Set([root + ':' + activeScale.id]);
  const validIds = new Set(MODALITY_SCALES.map((s) => s.id));
  const targets = [];

  for (const cand of candidates) {
    if (!cand.scaleId || !validIds.has(cand.scaleId)) continue;
    const key = cand.rootPc + ':' + cand.scaleId;
    if (seen.has(key)) continue;
    seen.add(key);

    const tScale = getModalityScaleById(cand.scaleId);
    const tPcs = resolveScalePcs(cand.rootPc, tScale.id);
    const commonPcs = [];
    const newPcs = [];
    for (const p of tPcs) {
      if (activePcs.has(p)) commonPcs.push(p);
      else newPcs.push(p);
    }
    const denom = Math.max(1, Math.max(activePcs.size, tPcs.size));
    const sharedPct = Math.round((commonPcs.length / denom) * 100);
    const pivotMidis = commonPcs.slice(0, 4).map((pc) => baseOct + pc).sort((a, b) => a - b);

    const rootName = NOTE_NAMES_12[cand.rootPc] || 'C';
    const scaleName = (isPt ? tScale.namePt : tScale.nameEn).split('(')[0].trim();

    targets.push({
      key,
      rootPc: cand.rootPc,
      scaleId: tScale.id,
      title: rootName + ' ' + scaleName,
      relation: isPt ? cand.relationPt : cand.relationEn,
      category: cand.category,
      angleDeg: cand.angleDeg,
      sharedPct,
      commonPcs,
      commonNames: commonPcs.map((p) => NOTE_NAMES_12[p] || ''),
      newNames: newPcs.map((p) => NOTE_NAMES_12[p] || ''),
      pivotMidis
    });
  }

  return {
    sourceTitle: (NOTE_NAMES_12[root] || 'C') + ' ' + (isPt ? activeScale.namePt : activeScale.nameEn).split('(')[0].trim(),
    targets
  };
}
