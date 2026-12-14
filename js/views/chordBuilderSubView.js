// @ts-check
/**
 * chordBuilderSubView.js — Construtor de Acordes, Inversoes & Voicings (Sayr MicroLab v4.7.0)
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';
import { MODALITY_CHORDS } from '../theory/modalityCatalog.js';
import { CHORD_INVERSIONS, buildChordVoicing, identifyChordFromPcs } from '../theory/chordBuilderEngine.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function renderChordBuilderSubView({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const customPcs = Array.isArray(state.customBuilderPcs) ? state.customBuilderPcs : [];
  const isCustomMode = customPcs.length >= 2;
  const voicing = buildChordVoicing({
    rootPc: state.rootPc,
    chordId: state.modalityChordId,
    customPcs: isCustomMode ? customPcs : null,
    inversion: state.chordInversion || 'root',
    baseMidi: Math.max(48, Math.min(60, state.startMidi || 48)),
    tuningTable: state.tuningTable
  });
  const detected = identifyChordFromPcs(isCustomMode ? customPcs : Array.from(voicing.pcs));

  const frag = document.createDocumentFragment();

  const kpiRow = el('div', 'dossier-kpi-row');
  for (const [k, v] of [
    [isPt ? 'Acorde / Voicing' : 'Chord / Voicing', voicing.label],
    [isPt ? 'Formula' : 'Formula', voicing.formula || detected.formula],
    [isPt ? 'Notas no Teclado' : 'Voiced Notes', voicing.notes.map((n) => n.noteName).join(' · ')],
    [isPt ? 'Batimento Max (Hz)' : 'Max Beating (Hz)', voicing.beating.maxBeatHz.toFixed(2) + ' Hz']
  ]) {
    const c = el('div', 'dossier-kpi-card');
    c.append(el('span', 'dossier-kpi-k', k), el('strong', 'dossier-kpi-v', v));
    kpiRow.append(c);
  }
  frag.append(kpiRow);

  const split = el('div', 'acoustics-split');

  const left = el('div', 'acoustics-card');
  left.append(el('div', 'acoustics-card-head', isPt ? 'Inversoes & Voicings' : 'Inversions & Voicings'));

  const selChord = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
  selChord.id = 'sel-builder-chord';
  for (const ch of MODALITY_CHORDS) {
    const opt = el('option', '', (NOTE_NAMES_12[state.rootPc] || 'C') + ch.symbol + ' — ' + (isPt ? ch.namePt : ch.nameEn));
    opt.value = ch.id;
    if (ch.id === state.modalityChordId) opt.selected = true;
    selChord.append(opt);
  }
  selChord.addEventListener('change', () => {
    setState({ modalityChordId: selChord.value, modalityTab: 'chords', scaleHighlightOn: true, customBuilderPcs: [], harmonicChordPcs: null, harmonicChordLabel: '' });
  });
  left.append(selChord);

  const invGrid = el('div', 'cap-chip-row');
  invGrid.id = 'chord-inversions-row';
  for (const inv of CHORD_INVERSIONS) {
    const active = (state.chordInversion || 'root') === inv.id;
    const b = el('button', 'cap-chip' + (active ? ' is-active' : ''), isPt ? inv.labelPt : inv.labelEn);
    b.type = 'button';
    b.dataset.chordInv = inv.id;
    b.addEventListener('click', () => {
      setState({ chordInversion: inv.id, scaleHighlightOn: true, modalityTab: isCustomMode ? state.modalityTab : 'chords' }, { skipSave: true });
      const nextV = buildChordVoicing({
        rootPc: state.rootPc,
        chordId: state.modalityChordId,
        customPcs: isCustomMode ? customPcs : null,
        inversion: inv.id,
        baseMidi: Math.max(48, Math.min(60, state.startMidi || 48)),
        tuningTable: state.tuningTable
      });
      actions.auditionMidisChord(nextV.midis, false);
    });
    invGrid.append(b);
  }
  left.append(invGrid);

  const playRow = el('div', 'cap-action-row');
  const bBlock = el('button', 'cap-btn-accent', isPt ? 'Ouvir Voicing' : 'Play Voicing');
  bBlock.type = 'button';
  bBlock.addEventListener('click', () => actions.auditionMidisChord(voicing.midis, false));
  const bArp = el('button', 'cap-chip', isPt ? 'Arpejar' : 'Arpeggiate');
  bArp.type = 'button';
  bArp.addEventListener('click', () => actions.auditionMidisChord(voicing.midis, true));
  const bProj = el('button', 'cap-chip', isPt ? 'Projetar no Piano' : 'Project on Piano');
  bProj.type = 'button';
  bProj.addEventListener('click', () => {
    setState({ harmonicChordPcs: new Set(voicing.pcs), harmonicChordLabel: voicing.label, scaleHighlightOn: true }, { skipSave: true });
  });
  playRow.append(bBlock, bArp, bProj);
  left.append(playRow);

  const right = el('div', 'acoustics-card');
  const rHead = el('div', 'dossier-block-head');
  rHead.append(
    el('div', 'acoustics-card-head', isPt ? 'Construtor Livre (Detector de Cifra)' : 'Free Chord Builder (Identifier)'),
    el('span', 'cap-badge', isCustomMode ? detected.symbol : (isPt ? 'Clique 2+ notas' : 'Click 2+ notes'))
  );
  right.append(rHead);

  const pcGrid = el('div', 'builder-pc-grid');
  pcGrid.id = 'chord-builder-pc-grid';
  NOTE_NAMES_12.forEach((n, pc) => {
    const active = customPcs.includes(pc);
    const b = el('button', 'builder-pc-btn' + (active ? ' is-active' : ''), n);
    b.type = 'button';
    b.dataset.builderPc = String(pc);
    b.setAttribute('aria-pressed', String(active));
    b.addEventListener('click', () => {
      const next = active ? customPcs.filter((x) => x !== pc) : [...customPcs, pc];
      const nextId = identifyChordFromPcs(next);
      setState({
        customBuilderPcs: next,
        harmonicChordPcs: next.length >= 2 ? new Set(next) : null,
        harmonicChordLabel: next.length >= 2 ? nextId.symbol : '',
        scaleHighlightOn: true
      }, { skipSave: true });
      if (!active) actions.auditionSingleMidi(Math.max(48, state.startMidi || 48) + pc);
    });
    pcGrid.append(b);
  });
  right.append(pcGrid);

  const detBox = el('div', 'lesson-active-note');
  detBox.id = 'chord-builder-detected';
  detBox.textContent = isCustomMode
    ? (detected.symbol + ' — ' + (isPt ? detected.namePt : detected.nameEn) + ' (' + detected.formula + ') · Max ' + voicing.beating.maxBeatHz.toFixed(2) + ' Hz')
    : (isPt ? 'Toque 2 ou mais notas acima para montar e identificar qualquer acorde no temperamento ativo.' : 'Toggle 2 or more notes above to build and identify any chord in the active temperament.');
  right.append(detBox);

  const clrRow = el('div', 'cap-action-row');
  const bClr = el('button', 'cap-chip', isPt ? 'Limpar Construtor' : 'Clear Builder');
  bClr.id = 'btn-clear-chord-builder';
  bClr.type = 'button';
  bClr.addEventListener('click', () => {
    setState({ customBuilderPcs: [], harmonicChordPcs: null, harmonicChordLabel: '' }, { skipSave: true });
  });
  clrRow.append(bClr);
  right.append(clrRow);

  split.append(left, right);
  frag.append(split);
  return frag;
}
