// @ts-check
/**
 * curriculumAndTeacherView.js — Sub-abas Curriculo, Glossario e Modo Professor/Aluno (Sayr MicroLab v4.9.0)
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import { resolveBibliographyForLesson, getBibliographyHeading, formatCitationText } from '../theory/bibliographyRegistry.js';
import {
  ALL_CURRICULUM_LESSONS,
  CURRICULUM_CHAPTERS,
  THEORY_GLOSSARY,
  loadCurriculumProgress,
  toggleCurriculumLessonDone
} from '../theory/theoryCurriculumAndGlossary.js';
import {
  createStudentReportPack,
  createTeacherAssignmentPack,
  parseTeacherAssignmentPack
} from '../theory/teacherStudentPack.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

let curriculumDone = loadCurriculumProgress();
let activeChapterId = CURRICULUM_CHAPTERS[0].id;
let glossarySearch = '';
let teacherDraft = {
  title: 'Comparacao Meantone vs. 12-TET',
  teacher: '',
  instructions: 'Compare a terca C-E no Meantone 1/4-Coma com o 12-TET e registre os batimentos em Hz.',
  checklistText: [
    'Ouvir C-E-G em Meantone e alternar A/B',
    'Inspecionar o Dossie Grau-a-Grau',
    'Completar 5 questoes no Treino Auditivo SRS'
  ].join('\n')
};
let studentDraft = { name: '', notes: '' };
let teacherStatusMsg = '';

export function getCurriculumDoneCount() {
  return curriculumDone.length;
}

export function renderCurriculumSubView({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const total = ALL_CURRICULUM_LESSONS.length;
  const doneSet = new Set(curriculumDone);
  const pct = Math.round((doneSet.size / Math.max(1, total)) * 100);
  const chapter = CURRICULUM_CHAPTERS.find((c) => c.id === activeChapterId) || CURRICULUM_CHAPTERS[0];

  const frag = document.createDocumentFragment();

  const progCard = el('div', 'acoustics-card');
  const head = el('div', 'dossier-block-head');
  head.append(
    el('div', 'acoustics-card-head', (isPt ? 'Curriculo de Teoria Musical · ' : 'Music Theory Curriculum · ') + doneSet.size + '/' + total + ' (' + pct + '%)'),
    el('span', 'cap-badge', pct + '%')
  );
  const barTrack = el('div', 'curr-progress-track');
  const barFill = el('div', 'curr-progress-fill');
  barFill.style.width = pct + '%';
  barTrack.append(barFill);

  const chRow = el('div', 'cap-chip-row');
  chRow.id = 'curriculum-chapters-row';
  for (const ch of CURRICULUM_CHAPTERS) {
    const chDone = ch.lessons.filter((l) => doneSet.has(l.id)).length;
    const b = el('button', 'cap-chip' + (ch.id === chapter.id ? ' is-active' : ''), ch.num + ' · ' + (isPt ? ch.titlePt : ch.titleEn).split('&')[0].trim() + ' (' + chDone + '/' + ch.lessons.length + ')');
    b.type = 'button';
    b.dataset.chapterId = ch.id;
    b.addEventListener('click', () => {
      activeChapterId = ch.id;
      setState({ currTick: Date.now() }, { skipSave: true });
    });
    chRow.append(b);
  }
  progCard.append(head, barTrack, chRow);
  frag.append(progCard);

  const list = el('div', 'curr-lessons-grid');
  list.id = 'curriculum-lessons-grid';
  for (const lesson of chapter.lessons) {
    const isDone = doneSet.has(lesson.id);
    const card = el('div', 'curr-lesson-card' + (isDone ? ' is-done' : ''));
    card.dataset.currLesson = lesson.id;

    const top = el('div', 'radar-card-top');
    top.append(
      el('strong', '', isPt ? lesson.titlePt : lesson.titleEn),
      el('span', 'cap-badge', isDone ? (isPt ? 'Concluida' : 'Done') : (isPt ? 'Pendente' : 'Pending'))
    );
    const desc = el('p', 'pillar-preview-desc', isPt ? lesson.summaryPt : lesson.summaryEn);

    const btns = el('div', 'cap-action-row');
    const bRun = el('button', 'cap-btn-accent', isPt ? 'Praticar no Palco' : 'Practice on Stage');
    bRun.type = 'button';
    bRun.dataset.runCurrLesson = lesson.id;
    bRun.addEventListener('click', () => actions.applyCurriculumPreset(lesson.preset));

    const bDone = el('button', 'cap-chip' + (isDone ? ' is-active' : ''), isDone ? (isPt ? 'Desmarcar' : 'Uncheck') : (isPt ? 'Marcar Concluida' : 'Mark Complete'));
    bDone.type = 'button';
    bDone.dataset.toggleCurrDone = lesson.id;
    bDone.addEventListener('click', () => {
      curriculumDone = toggleCurriculumLessonDone(curriculumDone, lesson.id);
      setState({ currTick: Date.now() }, { skipSave: true });
    });

    btns.append(bRun, bDone);
    const bibDetails = document.createElement('details');
    bibDetails.className = 'curr-biblio-details';
    bibDetails.append(el('summary', 'curr-biblio-summary', getBibliographyHeading(isPt ? 'pt' : 'en')));
    const bibUl = el('ul', 'curr-biblio-list');
    const bibItems = resolveBibliographyForLesson({
      studioId: 'microlab',
      lessonId: lesson.id,
      moduleId: chapter.id,
      textHint: [lesson.titlePt, lesson.summaryPt, lesson.preset?.temperamentId || ''].join(' '),
      maxItems: 2
    });
    for (const ref of bibItems) {
      bibUl.append(el('li', 'curr-biblio-item', formatCitationText(ref)));
    }
    bibDetails.append(bibUl);
    card.append(top, desc, btns, bibDetails);
    list.append(card);
  }
  frag.append(list);
  return frag;
}

export function renderGlossarySubView({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const q = glossarySearch.trim().toLowerCase();
  const filtered = THEORY_GLOSSARY.filter((g) => !q
    || g.termPt.toLowerCase().includes(q)
    || g.termEn.toLowerCase().includes(q)
    || g.defPt.toLowerCase().includes(q)
    || g.defEn.toLowerCase().includes(q)
    || g.cat.toLowerCase().includes(q));

  const frag = document.createDocumentFragment();
  const bar = el('div', 'dossier-block-head');
  bar.append(el('div', 'acoustics-card-head', (isPt ? 'Glossario de Teoria & Microtonalidade' : 'Music Theory & Microtonal Glossary') + ' (' + filtered.length + '/' + THEORY_GLOSSARY.length + ')'));

  const inp = /** @type {HTMLInputElement} */ (el('input', 'cap-select comp-ref-select'));
  inp.id = 'inp-glossary-search';
  inp.type = 'search';
  inp.value = glossarySearch;
  inp.placeholder = isPt ? 'Filtrar (Coma, Lobo, Jins, Tonnetz...)' : 'Filter (Comma, Wolf, Jins, Tonnetz...)';
  inp.addEventListener('input', () => {
    glossarySearch = inp.value;
    setState({ glossTick: Date.now() }, { skipSave: true });
  });
  bar.append(inp);
  frag.append(bar);

  const grid = el('div', 'glossary-grid');
  grid.id = 'theory-glossary-grid';
  for (const item of filtered) {
    const card = el('div', 'curr-lesson-card');
    card.dataset.glossaryId = item.id;
    const top = el('div', 'radar-card-top');
    top.append(el('strong', '', isPt ? item.termPt : item.termEn), el('span', 'cap-badge', item.cat));
    const def = el('p', 'pillar-preview-desc', isPt ? item.defPt : item.defEn);
    card.append(top, def);
    if (item.preset) {
      const bTry = el('button', 'cap-chip', isPt ? 'Demonstrar no Palco' : 'Demonstrate on Stage');
      bTry.type = 'button';
      bTry.addEventListener('click', () => actions.applyCurriculumPreset(item.preset));
      const row = el('div', 'cap-action-row');
      row.append(bTry);
      card.append(row);
    }
    grid.append(card);
  }
  frag.append(grid);
  return frag;
}

export function renderTeacherStudentSubView({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const frag = document.createDocumentFragment();
  const split = el('div', 'acoustics-split teacher-split-v4');

  const left = el('div', 'acoustics-card');
  left.append(el('div', 'acoustics-card-head', isPt ? 'Modo Professor — Criar Tarefa (.sayrpack)' : 'Teacher Mode — Create Assignment (.sayrpack)'));

  const fTitle = el('label', 'cap-field');
  fTitle.append(el('span', 'cap-label', isPt ? 'Titulo da Tarefa' : 'Assignment Title'));
  const iTitle = /** @type {HTMLInputElement} */ (el('input', 'cap-select'));
  iTitle.id = 'inp-teacher-title';
  iTitle.value = teacherDraft.title;
  iTitle.addEventListener('input', () => { teacherDraft.title = iTitle.value; });
  fTitle.append(iTitle);

  const fProf = el('label', 'cap-field');
  fProf.append(el('span', 'cap-label', isPt ? 'Professor(a)' : 'Teacher'));
  const iProf = /** @type {HTMLInputElement} */ (el('input', 'cap-select'));
  iProf.id = 'inp-teacher-name';
  iProf.value = teacherDraft.teacher;
  iProf.placeholder = isPt ? 'Nome do professor...' : 'Teacher name...';
  iProf.addEventListener('input', () => { teacherDraft.teacher = iProf.value; });
  fProf.append(iProf);

  const fInstr = el('label', 'cap-field');
  fInstr.append(el('span', 'cap-label', isPt ? 'Instrucoes' : 'Instructions'));
  const tInstr = /** @type {HTMLTextAreaElement} */ (el('textarea', 'scala-textarea-v4'));
  tInstr.rows = 2;
  tInstr.value = teacherDraft.instructions;
  tInstr.addEventListener('input', () => { teacherDraft.instructions = tInstr.value; });
  fInstr.append(tInstr);

  const fCheck = el('label', 'cap-field');
  fCheck.append(el('span', 'cap-label', isPt ? 'Checklist (1 passo por linha)' : 'Checklist (1 step per line)'));
  const tCheck = /** @type {HTMLTextAreaElement} */ (el('textarea', 'scala-textarea-v4'));
  tCheck.rows = 3;
  tCheck.value = teacherDraft.checklistText;
  tCheck.addEventListener('input', () => { teacherDraft.checklistText = tCheck.value; });
  fCheck.append(tCheck);

  const tBtns = el('div', 'cap-action-row');
  const bExpAsg = el('button', 'cap-btn-accent', isPt ? 'Exportar Tarefa (.sayrpack)' : 'Export Assignment (.sayrpack)');
  bExpAsg.id = 'btn-export-teacher-assignment';
  bExpAsg.type = 'button';
  bExpAsg.addEventListener('click', () => {
    const { json } = createTeacherAssignmentPack({
      title: teacherDraft.title,
      teacher: teacherDraft.teacher,
      instructions: teacherDraft.instructions,
      checklist: teacherDraft.checklistText,
      state
    });
    actions.downloadText('sayr-microlab-assignment.sayrpack', json, 'application/json;charset=utf-8');
    teacherStatusMsg = isPt ? 'Tarefa .sayrpack exportada com o estado atual do palco.' : 'Assignment .sayrpack exported.';
    setState({ teachTick: Date.now() }, { skipSave: true });
  });

  const bPreview = el('button', 'cap-chip', isPt ? 'Carregar no Painel do Aluno' : 'Load in Student View');
  bPreview.id = 'btn-preview-assignment';
  bPreview.type = 'button';
  bPreview.addEventListener('click', () => {
    const { json } = createTeacherAssignmentPack({
      title: teacherDraft.title,
      teacher: teacherDraft.teacher,
      instructions: teacherDraft.instructions,
      checklist: teacherDraft.checklistText,
      state
    });
    const parsed = parseTeacherAssignmentPack(json);
    if (parsed.ok) {
      teacherStatusMsg = isPt ? 'Tarefa carregada para execucao.' : 'Assignment loaded.';
      setState({ activeAssignment: parsed.assignment }, { skipSave: true });
    }
  });
  tBtns.append(bExpAsg, bPreview);
  left.append(fTitle, fProf, fInstr, fCheck, tBtns);

  const right = el('div', 'acoustics-card');
  const rHead = el('div', 'dossier-block-head');
  rHead.append(el('div', 'acoustics-card-head', isPt ? 'Area do Aluno — Execucao & Relatorio' : 'Student Area — Execution & Report'));

  const impLbl = el('label', 'cap-chip');
  impLbl.textContent = isPt ? 'Importar Tarefa (.sayrpack)' : 'Import Assignment (.sayrpack)';
  const impInp = /** @type {HTMLInputElement} */ (el('input', 'sr-only-file'));
  impInp.type = 'file';
  impInp.accept = '.sayrpack,.oudpack,.json';
  impInp.addEventListener('change', async () => {
    const f = impInp.files?.[0];
    if (!f || f.size > 131072) return;
    const res = parseTeacherAssignmentPack(await f.text());
    if (res.ok && res.assignment) {
      teacherStatusMsg = (isPt ? 'Tarefa importada: ' : 'Assignment imported: ') + res.assignment.title;
      setState({
        activeAssignment: res.assignment,
        temperamentId: res.assignment.temperamentId,
        modalityScaleId: res.assignment.scaleId,
        rootPc: res.assignment.rootPc,
        a4Hz: res.assignment.a4Hz
      });
    } else {
      teacherStatusMsg = isPt ? 'Arquivo .sayrpack de tarefa invalido.' : 'Invalid assignment .sayrpack file.';
      setState({ teachTick: Date.now() }, { skipSave: true });
    }
  });
  impLbl.append(impInp);
  rHead.append(impLbl);
  right.append(rHead);

  const activeAsg = state.activeAssignment;
  if (activeAsg) {
    const asgBox = el('div', 'lesson-active-note');
    asgBox.id = 'active-assignment-box';
    asgBox.append(el('strong', '', activeAsg.title + ' · ' + activeAsg.teacher + ' — '), document.createTextNode(activeAsg.instructions));
    right.append(asgBox);

    const chkList = el('div', 'assignment-checklist');
    chkList.id = 'student-assignment-checklist';
    activeAsg.checklist.forEach((stepTxt, idx) => {
      const done = Boolean(activeAsg.checked?.[idx]);
      const row = el('label', 'assignment-check-item' + (done ? ' is-done' : ''));
      const cb = /** @type {HTMLInputElement} */ (document.createElement('input'));
      cb.type = 'checkbox';
      cb.checked = done;
      cb.addEventListener('change', () => {
        const nextChecked = [...(activeAsg.checked || activeAsg.checklist.map(() => false))];
        nextChecked[idx] = cb.checked;
        setState({ activeAssignment: { ...activeAsg, checked: nextChecked } }, { skipSave: true });
      });
      row.append(cb, el('span', '', stepTxt));
      chkList.append(row);
    });
    right.append(chkList);
  } else {
    right.append(el('p', 'pillar-preview-desc', isPt ? 'Importe uma tarefa .sayrpack ou clique em "Carregar no Painel do Aluno" ao lado para iniciar um roteiro guiado.' : 'Import a .sayrpack assignment or click "Load in Student View" to start a guided checklist.'));
  }

  const fStu = el('label', 'cap-field');
  fStu.append(el('span', 'cap-label', isPt ? 'Nome do Aluno(a)' : 'Student Name'));
  const iStu = /** @type {HTMLInputElement} */ (el('input', 'cap-select'));
  iStu.id = 'inp-student-name';
  iStu.value = studentDraft.name;
  iStu.placeholder = isPt ? 'Seu nome...' : 'Your name...';
  iStu.addEventListener('input', () => { studentDraft.name = iStu.value; });
  fStu.append(iStu);

  const fNotes = el('label', 'cap-field');
  fNotes.append(el('span', 'cap-label', isPt ? 'Observacoes do Estudo' : 'Study Notes'));
  const tNotes = /** @type {HTMLTextAreaElement} */ (el('textarea', 'scala-textarea-v4'));
  tNotes.rows = 2;
  tNotes.value = studentDraft.notes;
  tNotes.addEventListener('input', () => { studentDraft.notes = tNotes.value; });
  fNotes.append(tNotes);

  const sBtns = el('div', 'cap-action-row');
  const bRep = el('button', 'cap-btn-accent', isPt ? 'Exportar Relatorio do Aluno (.sayrpack)' : 'Export Student Report (.sayrpack)');
  bRep.id = 'btn-export-student-report';
  bRep.type = 'button';
  bRep.addEventListener('click', () => {
    const { pack, json } = createStudentReportPack({
      studentName: studentDraft.name,
      assignment: state.activeAssignment,
      notes: studentDraft.notes,
      curriculumDoneCount: curriculumDone.length,
      state
    });
    actions.downloadText('sayr-microlab-student-report.sayrpack', json, 'application/json;charset=utf-8');
    teacherStatusMsg = (isPt ? 'Relatorio exportado (' : 'Report exported (') + pack.studentReport.scorePct + '% · Curriculo ' + curriculumDone.length + '/' + ALL_CURRICULUM_LESSONS.length + ').';
    setState({ teachTick: Date.now() }, { skipSave: true });
  });
  sBtns.append(bRep);
  right.append(fStu, fNotes, sBtns);

  if (teacherStatusMsg) {
    const stNote = el('div', 'lesson-active-note', teacherStatusMsg);
    stNote.id = 'teacher-status-note';
    right.append(stNote);
  }

  split.append(left, right);
  frag.append(split);
  return frag;
}
