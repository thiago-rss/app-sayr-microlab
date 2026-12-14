// @ts-check
/**
 * teacherStudentPack.js — Codec .sayrpack (teacher-assignment & student-report) 100% compativel com o Portal Sayr Audio Labs
 * Sayr MicroLab v4.9.0 · Protecao anti-Prototype Pollution e limites seguros.
 */
import { safeJsonParse } from './exportersV4.js';

function cleanStr(val, max = 140) {
  return String(val ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, max);
}

export function createTeacherAssignmentPack({ title, teacher, instructions, checklist, state }) {
  const cleanChecklist = (Array.isArray(checklist) ? checklist : String(checklist || '').split('\n'))
    .map((s) => cleanStr(s, 140))
    .filter(Boolean)
    .slice(0, 12);
  const steps = cleanChecklist.length ? cleanChecklist : [
    'Ouvir a triade tonica no temperamento selecionado e comparar em A/B com 12-TET',
    'Identificar o desvio da terca maior no Dossie Grau-a-Grau',
    'Completar 1 rodada no Treinador Auditivo Microtonal (SRS)'
  ];

  const rootPc = ((Math.trunc(Number(state?.rootPc) || 0) % 12) + 12) % 12;
  const a4Hz = Math.max(415, Math.min(446, Math.round(Number(state?.a4Hz) || 440)));
  const temperamentId = cleanStr(state?.temperamentId || 'meantone_quarter', 32) || 'meantone_quarter';
  const scaleId = cleanStr(state?.modalityScaleId || 'major', 32) || 'major';
  const cleanTitle = cleanStr(title || 'Tarefa de Teoria Microtonal', 80) || 'Tarefa de Teoria Microtonal';
  const cleanTeacher = cleanStr(teacher || 'Professor(a)', 60) || 'Professor(a)';
  const cleanInstr = cleanStr(instructions || 'Explore o temperamento no teclado abstrato e registre suas observacoes.', 320);

  const pack = {
    schema: 'sayrpack/v1',
    app: 'sayr-microlab',
    version: '4.9.0',
    kind: 'teacher-assignment',
    exportedAt: new Date().toISOString(),
    meta: { title: cleanTitle, author: cleanTeacher, description: cleanInstr },
    session: {
      temperamentId,
      scaleId,
      entityId: scaleId,
      rootPc,
      rootQ: rootPc * 2,
      a4Hz,
      lang: cleanStr(state?.lang || 'pt', 4) || 'pt',
      themeId: cleanStr(state?.themeId || 'damascus_oud', 32),
      archId: cleanStr(state?.archId || 'fluid', 16)
    },
    assignment: {
      title: cleanTitle,
      teacher: cleanTeacher,
      instructions: cleanInstr,
      temperamentId,
      scaleId,
      entityId: scaleId,
      rootPc,
      rootQ: rootPc * 2,
      a4Hz,
      checklist: steps
    }
  };
  return { pack, json: JSON.stringify(pack, null, 2) };
}

export function parseTeacherAssignmentPack(rawText) {
  const parsed = safeJsonParse(rawText);
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'INVALID_JSON' };
  if (parsed.schema !== 'sayrpack/v1' && parsed.schema !== 'oudpack/v1') return { ok: false, error: 'INVALID_SCHEMA' };
  const asg = parsed.assignment && typeof parsed.assignment === 'object' ? parsed.assignment : null;
  if (!asg) return { ok: false, error: 'NOT_ASSIGNMENT' };
  const sess = parsed.session && typeof parsed.session === 'object' ? parsed.session : {};
  const checklist = Array.isArray(asg.checklist)
    ? asg.checklist.map((x) => cleanStr(x, 140)).filter(Boolean).slice(0, 12)
    : [];
  const rootPc = Number.isFinite(Number(asg.rootPc ?? sess.rootPc))
    ? (((Math.trunc(Number(asg.rootPc ?? sess.rootPc)) % 12) + 12) % 12)
    : Number.isFinite(Number(asg.rootQ ?? sess.rootQ))
      ? (((Math.floor(Number(asg.rootQ ?? sess.rootQ) / 2) % 12) + 12) % 12)
      : 0;

  return {
    ok: true,
    assignment: {
      title: cleanStr(asg.title || parsed.meta?.title || 'Tarefa Sayr', 80),
      teacher: cleanStr(asg.teacher || parsed.meta?.author || 'Professor', 60),
      instructions: cleanStr(asg.instructions || parsed.meta?.description || '', 320),
      temperamentId: cleanStr(asg.temperamentId || sess.temperamentId || 'meantone_quarter', 32),
      scaleId: cleanStr(asg.scaleId || asg.entityId || sess.scaleId || 'major', 32),
      rootPc,
      a4Hz: Math.max(415, Math.min(446, Math.round(Number(asg.a4Hz || sess.a4Hz) || 440))),
      checklist: checklist.length ? checklist : ['Concluir pratica guiada'],
      checked: checklist.length ? checklist.map(() => false) : [false]
    }
  };
}

export function createStudentReportPack({ studentName, assignment, notes, curriculumDoneCount = 0, state }) {
  const totalSteps = Math.max(1, assignment?.checklist?.length || 1);
  const completedSteps = (assignment?.checked || []).filter(Boolean).length;
  const scorePct = Math.round((completedSteps / totalSteps) * 100);
  const cleanStudent = cleanStr(studentName || 'Aluno(a)', 60) || 'Aluno(a)';
  const cleanTitle = cleanStr(assignment?.title || 'Estudo Livre Sayr MicroLab', 80);
  const cleanNotes = cleanStr(notes || '', 320);
  const rootPc = ((Math.trunc(Number(state?.rootPc) || 0) % 12) + 12) % 12;

  const pack = {
    schema: 'sayrpack/v1',
    app: 'sayr-microlab',
    version: '4.9.0',
    kind: 'student-report',
    exportedAt: new Date().toISOString(),
    meta: { title: cleanTitle, author: cleanStudent },
    session: {
      temperamentId: cleanStr(state?.temperamentId || 'meantone_quarter', 32),
      scaleId: cleanStr(state?.modalityScaleId || 'major', 32),
      rootPc,
      rootQ: rootPc * 2,
      a4Hz: Math.max(415, Math.min(446, Math.round(Number(state?.a4Hz) || 440)))
    },
    studentReport: {
      studentName: cleanStudent,
      assignmentTitle: cleanTitle,
      completedSteps,
      totalSteps,
      scorePct,
      curriculumCompleted: Math.max(0, Math.trunc(Number(curriculumDoneCount) || 0)),
      notes: cleanNotes
    }
  };
  return { pack, json: JSON.stringify(pack, null, 2) };
}
