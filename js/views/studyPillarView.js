// @ts-check
/**
 * studyPillarView.js — Pilar 3: Estudo & Pratica (Sayr MicroLab v4.1.0)
 * 3 sub-abas focadas: Guia Ouvir & Ver (10 licoes), Treinador Auditivo SRS e Progressoes A/B em Loop.
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import { getCopy } from '../core/v4I18n.js';
import { getListenSeeLessons } from '../theory/listenSeeLessons.js';
import { EAR_DRILL_CATEGORIES, evaluateEarAnswer, getEarItemLabel } from '../theory/microEarTrainer.js';
import {
  clearEarSrsStore,
  createSrsEarQuestion,
  getEarSrsSummary,
  loadEarSrsStore,
  recordEarSrsOutcome
} from '../theory/earSrsEngineV4.js';
import { PROGRESSION_PRESETS, getProgressionById, getProgressionLabel } from '../theory/progressionPlayer.js';
import { ALL_CURRICULUM_LESSONS } from '../theory/theoryCurriculumAndGlossary.js';
import {
  getCurriculumDoneCount,
  renderCurriculumSubView,
  renderGlossarySubView,
  renderTeacherStudentSubView
} from './curriculumAndTeacherView.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const CAT_LABELS_PT = { thirds: 'Tercas (5/4 vs 12-TET vs Neutra)', fifths: 'Quintas (3/2 vs Meantone vs Lobo)', micro: 'Microtons (50c / 150c / 7/4)', all: 'Todos os Intervalos (11)' };
const CAT_LABELS_EN = { thirds: 'Thirds (5/4 vs 12-TET vs Neutral)', fifths: 'Fifths (3/2 vs Meantone vs Wolf)', micro: 'Microtones (50c / 150c / 7/4)', all: 'All Intervals (11)' };

let srsStore = loadEarSrsStore();
let currentQuestion = null;
let earStats = { total: 0, correctCount: 0, streak: 0, bestStreak: 0, accuracyPct: 0 };
let earFeedback = '';

export function renderStudyPillar({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const sub = state.studySubTab || 'listen_see';
  const frag = document.createDocumentFragment();

  const tabs = el('div', 'pillar-subtabs');
  const c = getCopy(state.lang);
  const doneN = getCurriculumDoneCount();
  const subDefs = [
    ['listen_see', c.subListenSee],
    ['curriculum', c.subCurriculum + ' (' + doneN + '/' + ALL_CURRICULUM_LESSONS.length + ')'],
    ['glossary', c.subGlossary],
    ['ear_trainer', c.subEarTrainer],
    ['progressions', c.subProgressions],
    ['teacher', c.subTeacher]
  ];
  for (const [id, lbl] of subDefs) {
    const b = el('button', 'pillar-subtab-btn' + (sub === id ? ' is-active' : ''), lbl);
    b.type = 'button';
    b.dataset.studySub = id;
    b.addEventListener('click', () => setState({ studySubTab: id }, { skipSave: true }));
    tabs.append(b);
  }
  frag.append(tabs);

  if (sub === 'listen_see') {
    const lessons = getListenSeeLessons(state.lang);
    const activeLesson = lessons.find((l) => l.id === state.activeLessonId) || null;

    const head = el('div', 'dossier-block-head');
    head.append(el('div', 'acoustics-card-head', isPt ? 'Experiencias Guiadas (Ouvir & Ver)' : 'Guided Experiences (Listen & See)'));
    const ctrl = el('div', 'cap-action-row');
    const bAb = el('button', 'cap-chip' + (state.compareEqual12Tet ? ' is-active' : ''), state.compareEqual12Tet ? 'A/B: 12-TET' : 'A/B: Sistema Ativo');
    bAb.type = 'button';
    bAb.addEventListener('click', () => setState({ compareEqual12Tet: !state.compareEqual12Tet }));
    const bStop = el('button', 'cap-chip', isPt ? 'Encerrar Exemplo' : 'Stop Demo');
    bStop.id = 'btn-listen-see-stop-v4';
    bStop.type = 'button';
    bStop.addEventListener('click', () => actions.stopListenSee());
    ctrl.append(bAb, bStop);
    head.append(ctrl);
    frag.append(head);

    if (activeLesson) {
      const note = el('div', 'lesson-active-note');
      note.id = 'listen-see-active-note';
      note.append(el('strong', '', activeLesson.title + ' — '), document.createTextNode(activeLesson.summary));
      frag.append(note);
    }

    const grid = el('div', 'lessons-grid-v4');
    grid.id = 'listen-see-grid-v4';
    for (const lesson of lessons) {
      const isAct = lesson.id === state.activeLessonId;
      const card = el('button', 'lesson-card-v4' + (isAct ? ' is-active' : ''));
      card.type = 'button';
      card.dataset.lessonId = lesson.id;
      card.append(
        el('span', 'lesson-badge-v4', lesson.badge),
        el('strong', 'lesson-title-v4', lesson.title)
      );
      card.addEventListener('click', () => actions.runListenSeeLesson(lesson));
      grid.append(card);
    }
    frag.append(grid);
  } else if (sub === 'ear_trainer') {
    const cat = state.earCategory || 'thirds';
    const srsOn = state.earSrsEnabled !== false;
    const sum = getEarSrsSummary(srsStore, cat);
    const rootHz = state.tuningTable?.[60 + state.rootPc]?.freqHz || 261.6256;

    const kpis = el('div', 'dossier-kpi-row');
    for (const [k, v] of [
      [isPt ? 'Pendentes SRS' : 'SRS Due', sum.dueCount + ' / ' + sum.poolSize],
      [isPt ? 'Dominados' : 'Mastered', String(sum.masteredCount)],
      [isPt ? 'Retencao SRS' : 'SRS Retention', sum.retentionPct + '%'],
      [isPt ? 'Sessao' : 'Session', earStats.correctCount + '/' + earStats.total + ' · Streak ' + earStats.streak]
    ]) {
      const c = el('div', 'dossier-kpi-card');
      c.append(el('span', 'dossier-kpi-k', k), el('strong', 'dossier-kpi-v', v));
      kpis.append(c);
    }
    frag.append(kpis);

    const bar = el('div', 'cap-action-row ear-toolbar-v4');
    const selCat = /** @type {HTMLSelectElement} */ (el('select', 'cap-select comp-ref-select'));
    selCat.id = 'sel-ear-cat-v4';
    for (const c of EAR_DRILL_CATEGORIES) {
      const opt = el('option', '', (isPt ? CAT_LABELS_PT[c.id] : CAT_LABELS_EN[c.id]) || c.id);
      opt.value = c.id;
      if (c.id === cat) opt.selected = true;
      selCat.append(opt);
    }
    selCat.addEventListener('change', () => {
      currentQuestion = null;
      earFeedback = '';
      setState({ earCategory: selCat.value }, { skipSave: true });
    });

    const startNext = () => {
      currentQuestion = createSrsEarQuestion({
        store: srsStore,
        category: state.earCategory || 'thirds',
        rootHz,
        srsEnabled: state.earSrsEnabled !== false,
        prevTargetId: currentQuestion?.target?.id || ''
      });
      earFeedback = '';
      actions.auditionFreqPair(currentQuestion.baseHz, currentQuestion.targetHz);
      setState({ earTick: Date.now() }, { skipSave: true });
    };

    const bNew = el('button', 'cap-btn-accent', isPt ? 'Nova Pergunta' : 'New Question');
    bNew.id = 'btn-ear-new-v4';
    bNew.type = 'button';
    bNew.addEventListener('click', startNext);

    const bRep = el('button', 'cap-chip', isPt ? 'Ouvir Novamente' : 'Replay');
    bRep.type = 'button';
    bRep.addEventListener('click', () => {
      if (currentQuestion) actions.auditionFreqPair(currentQuestion.baseHz, currentQuestion.targetHz);
      else startNext();
    });

    const bSrs = el('button', 'cap-chip' + (srsOn ? ' is-active' : ''), srsOn ? 'SRS: ON' : 'SRS: OFF');
    bSrs.type = 'button';
    bSrs.addEventListener('click', () => setState({ earSrsEnabled: !srsOn }, { skipSave: true }));

    const bResetSrs = el('button', 'cap-chip', isPt ? 'Resetar SRS' : 'Reset SRS');
    bResetSrs.type = 'button';
    bResetSrs.addEventListener('click', () => {
      srsStore = clearEarSrsStore();
      setState({ earTick: Date.now() }, { skipSave: true });
    });

    bar.append(selCat, bNew, bRep, bSrs, bResetSrs);
    frag.append(bar);

    const optGrid = el('div', 'ear-options-grid-v4');
    optGrid.id = 'ear-options-grid-v4';
    if (!currentQuestion) {
      optGrid.append(el('span', 'dossier-block-meta', isPt ? 'Clique em "Nova Pergunta" para iniciar o treino auditivo microtonal.' : 'Click "New Question" to start microtonal ear training.'));
    } else {
      for (const opt of currentQuestion.options) {
        const cls = ['ear-opt-btn'];
        if (currentQuestion.answered) {
          if (opt.id === currentQuestion.target.id) cls.push('is-correct');
          else if (opt.id === currentQuestion.chosenId) cls.push('is-wrong');
        }
        const btn = el('button', cls.join(' '), getEarItemLabel(opt, state.lang));
        btn.type = 'button';
        btn.dataset.earOpt = opt.id;
        btn.disabled = currentQuestion.answered;
        btn.addEventListener('click', () => {
          if (!currentQuestion || currentQuestion.answered) return;
          const res = evaluateEarAnswer(currentQuestion, opt.id, earStats);
          currentQuestion.answered = true;
          currentQuestion.chosenId = opt.id;
          earStats = res.stats;
          srsStore = recordEarSrsOutcome(srsStore, currentQuestion.target.id, res.correct);
          earFeedback = (res.correct ? (isPt ? 'Correto! ' : 'Correct! ') : (isPt ? 'Resposta: ' : 'Answer: ')) + getEarItemLabel(res.expected, state.lang);
          setState({ earTick: Date.now() }, { skipSave: true });
        });
        optGrid.append(btn);
      }
    }
    frag.append(optGrid);

    if (earFeedback) {
      const fb = el('div', 'lesson-active-note', earFeedback);
      fb.id = 'ear-feedback-v4';
      frag.append(fb);
    }
  } else if (sub === 'progressions') {
    const preset = getProgressionById(state.progPresetId || PROGRESSION_PRESETS[0].id);
    const card = el('div', 'acoustics-card');
    const bar = el('div', 'cap-action-row');

    const selP = /** @type {HTMLSelectElement} */ (el('select', 'cap-select comp-ref-select'));
    selP.id = 'sel-prog-preset-v4';
    for (const p of PROGRESSION_PRESETS) {
      const opt = el('option', '', getProgressionLabel(p.id, state.lang));
      opt.value = p.id;
      if (p.id === preset.id) opt.selected = true;
      selP.append(opt);
    }
    selP.addEventListener('change', () => setState({ progPresetId: selP.value }, { skipSave: true }));

    const bPlay = el('button', state.progPlaying ? 'cap-btn-accent' : 'cap-chip', state.progPlaying ? (isPt ? 'Parar Loop' : 'Stop Loop') : (isPt ? 'Iniciar Loop A/B' : 'Start A/B Loop'));
    bPlay.id = 'btn-prog-toggle-v4';
    bPlay.type = 'button';
    bPlay.setAttribute('aria-pressed', String(Boolean(state.progPlaying)));
    bPlay.addEventListener('click', () => actions.toggleProgression());

    const bAb = el('button', 'cap-chip' + (state.compareEqual12Tet ? ' is-active' : ''), state.compareEqual12Tet ? 'A/B: 12-TET' : 'A/B: Temperamento Ativo');
    bAb.id = 'btn-prog-ab-v4';
    bAb.type = 'button';
    bAb.addEventListener('click', () => setState({ compareEqual12Tet: !state.compareEqual12Tet }));

    const bpmVal = state.progBpm || preset.defaultBpm || 72;
    const rng = /** @type {HTMLInputElement} */ (el('input', 'cap-range prog-bpm-range'));
    rng.type = 'range'; rng.min = '44'; rng.max = '144'; rng.step = '2'; rng.value = String(bpmVal);
    rng.addEventListener('input', () => actions.setProgressionBpm(Number(rng.value)));

    const duelLabel = state.intervalDuelOn
      ? (isPt ? ('Duelo A/B: ON (' + (state.compareEqual12Tet ? '12-TET' : 'Histórico') + ')') : ('Interval Duel: ON (' + (state.compareEqual12Tet ? '12-TET' : 'Historical') + ')'))
      : (isPt ? 'Duelo de Intervalos (A/B)' : 'Interval Duel (A/B)');
    const bDuel = el('button', state.intervalDuelOn ? 'cap-btn-accent' : 'cap-chip', duelLabel);
    bDuel.id = 'btn-interval-duel-v4';
    bDuel.type = 'button';
    bDuel.setAttribute('aria-pressed', String(Boolean(state.intervalDuelOn)));
    bDuel.addEventListener('click', () => actions.toggleIntervalDuel?.());

    bar.append(selP, bPlay, bAb, bDuel, rng, el('span', 'cap-badge', bpmVal + ' BPM'));
    card.append(bar);

    const stepsRow = el('div', 'prog-steps-grid');
    stepsRow.id = 'prog-steps-grid-v4';
    preset.steps.forEach((st, idx) => {
      const active = Boolean(state.progPlaying) && state.progStepIndex === idx;
      const chip = el('div', 'prog-step-chip' + (active ? ' is-active' : ''));
      chip.append(el('span', 'dossier-kpi-k', String(idx + 1)), el('strong', '', st.label));
      stepsRow.append(chip);
    });
    card.append(stepsRow);
    frag.append(card);
  } else if (sub === 'curriculum') {
    frag.append(renderCurriculumSubView({ state, setState, actions }));
  } else if (sub === 'glossary') {
    frag.append(renderGlossarySubView({ state, setState, actions }));
  } else if (sub === 'teacher') {
    frag.append(renderTeacherStudentSubView({ state, setState, actions }));
  }

  return frag;
}
