// @ts-check
/**
 * commandCapsuleView.js — Barra de Comando Flutuante 4 Segmentos 1:1 com o Oud Visualizer
 * Sayr MicroLab v4.0.0 · 100% DOM API (zero innerHTML, zero emojis)
 */
import { createSvgIcon } from '../core/svgIcons.js';
import { getCopy } from '../core/v4I18n.js';
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';
import { MICROLAB_TEMPERAMENTS, getTemperamentMeta } from '../theory/temperamentCatalogV4.js';
import { MODALITY_SCALES, MODALITY_CHORDS, getModalityScaleById, getModalityChordById } from '../theory/modalityCatalog.js';
import { PIANO_TIMBRES } from '../audio/pianoSynthEngine.js';
import { RHYTHM_PATTERNS } from '../audio/rhythmEngine.js';
import { resolveEffectiveKeyboardModel } from '../core/qwertyMapper.js';
import { populateQwertyLayoutSelect } from './qwertyLegendView.js';
import { KEYBOARD_ARTISTIC_FORMS } from './keyboardArtisticForms.js';

const TIMBRE_LABELS = {
  grand_piano: 'Grand Piano',
  harpsichord: 'Cravo',
  organ: 'Orgao',
  electric_tine: 'Rhodes',
  spectral_sine: 'Senoidal'
};

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function mountCommandCapsule({ getState, setState, actions }) {
  const bar = document.getElementById('atelier-cmd-bar');
  const pop = document.getElementById('atelier-controls-popover');
  let searchQuery = '';
  let beatState = { active: -1, total: 4, strokes: ['D', 'T', 'T', 'T'] };

  const segments = [
    { id: 'tuning', icon: 'tuning', kickerKey: 'kTuning', valId: 'cmd-val-tuning' },
    { id: 'modality', icon: 'modality', kickerKey: 'kModality', valId: 'cmd-val-modality' },
    { id: 'keyboard', icon: 'keyboard', kickerKey: 'kKeyboard', valId: 'cmd-val-keyboard' },
    { id: 'sound', icon: 'sound', kickerKey: 'kSound', valId: 'cmd-val-sound' }
  ];

  if (bar) {
    const frag = document.createDocumentFragment();
    for (const seg of segments) {
      const btn = el('button', 'cmd-seg');
      btn.type = 'button';
      btn.dataset.cmdSeg = seg.id;
      btn.setAttribute('aria-expanded', 'false');

      const txt = el('span', 'cmd-seg-text');
      const kicker = el('span', 'cmd-kicker');
      kicker.append(createSvgIcon(seg.icon, 11, 'cmd-kicker-ico'), el('span', 'cmd-kicker-lbl', ''));
      const val = el('span', 'cmd-val', '');
      val.id = seg.valId;
      txt.append(kicker, val);

      const chev = el('span', 'cmd-chev', '▾');
      chev.setAttribute('aria-hidden', 'true');
      btn.append(txt, chev);

      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const st = getState();
        const same = st.openPopover === 'capsule' && st.activeCapsuleGroup === seg.id;
        if (same) {
          setState({ openPopover: null }, { skipSave: true });
        } else {
          setState({ openPopover: 'capsule', activeCapsuleGroup: seg.id }, { skipSave: true });
        }
      });
      frag.append(btn);
    }
    bar.replaceChildren(frag);
  }

  function renderBeatDotsInto(slot) {
    if (!slot) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < beatState.total; i += 1) {
      const s = beatState.strokes[i] || 'T';
      const dot = el('span', 'metro-dot' + (s === 'D' ? ' is-accent' : '') + (s === '-' ? ' is-rest' : '') + (i === beatState.active ? ' is-beat' : ''));
      frag.append(dot);
    }
    slot.replaceChildren(frag);
  }

  function buildPopoverBody(state) {
    if (!pop) return;
    const isPt = state.lang === 'pt';
    const grp = state.activeCapsuleGroup || 'tuning';
    pop.dataset.activeGroup = grp;

    const frag = document.createDocumentFragment();

    if (grp === 'tuning') {
      const f1 = el('label', 'cap-field');
      f1.append(el('span', 'cap-label', isPt ? 'Temperamento / Sistema' : 'Temperament / System'));
      const selT = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selT.id = 'sel-temperament';
      for (const t of MICROLAB_TEMPERAMENTS) {
        const opt = el('option', '', isPt ? t.namePt : t.nameEn);
        opt.value = t.id;
        if (t.id === state.temperamentId) opt.selected = true;
        selT.append(opt);
      }
      selT.addEventListener('change', () => setState({ temperamentId: selT.value, compareEqual12Tet: false }));
      f1.append(selT);
      frag.append(f1);

      // Quick chips
      const qRow = el('div', 'cap-chip-row');
      for (const [id, lbl] of [['equal_12tet', '12-TET'], ['meantone_quarter', 'Meantone 1/4'], ['werckmeister_iii', 'Werckmeister III'], ['just_5limit', 'Justa 5-Limit'], ['pythagorean', 'Pitagorico'], ['arabic_24tet', '24-TET'], ['edo_32tet', '32-TET']]) {
        const b = el('button', 'cap-chip' + (state.temperamentId === id && !state.compareEqual12Tet ? ' is-active' : ''), lbl);
        b.type = 'button';
        b.addEventListener('click', () => setState({ temperamentId: id, compareEqual12Tet: false }));
        qRow.append(b);
      }
      frag.append(qRow);

      // Fine-tune & A4 section
      const ftBox = el('div', 'cap-subbox');
      const ftGrid = el('div', 'cap-grid-2');

      const fa4 = el('div', 'cap-field');
      fa4.append(el('span', 'cap-label', 'Referencia A4 (' + state.a4Hz + ' Hz)'));
      const a4Row = el('div', 'cap-chip-row');
      for (const hz of [415, 432, 440, 442]) {
        const b = el('button', 'cap-chip' + (state.a4Hz === hz ? ' is-active' : ''), hz + ' Hz');
        b.type = 'button';
        b.addEventListener('click', () => setState({ a4Hz: hz }));
        a4Row.append(b);
      }
      fa4.append(a4Row);

      const fft = el('div', 'cap-field');
      const ftVal = Math.round(Number(state.fineTuneCents) || 0);
      const ftStr = ftVal === 0 ? '0c' : (ftVal > 0 ? '+' : '') + ftVal + 'c';
      fft.append(el('span', 'cap-label', isPt ? 'Ajuste Fino (Cents)' : 'Fine Tune (Cents)'));
      const ftRow = el('div', 'cap-slider-row');
      const rng = /** @type {HTMLInputElement} */ (el('input', 'cap-range'));
      rng.id = 'rng-finetune-cents';
      rng.type = 'range'; rng.min = '-50'; rng.max = '50'; rng.step = '1'; rng.value = String(ftVal);
      const badge = el('span', 'cap-badge', ftStr);
      badge.id = 'lbl-finetune-val';
      const resetBtn = el('button', 'cap-chip', '0c');
      resetBtn.id = 'btn-finetune-reset';
      resetBtn.type = 'button';
      rng.addEventListener('input', () => setState({ fineTuneCents: Number(rng.value) || 0 }));
      resetBtn.addEventListener('click', () => setState({ fineTuneCents: 0 }));
      ftRow.append(rng, badge, resetBtn);
      fft.append(ftRow);

      ftGrid.append(fa4, fft);
      ftBox.append(ftGrid);

      const railsRow = el('div', 'cap-action-row');
      const railsBtn = el('button', 'cap-chip' + (state.stretchEnabled ? ' is-active' : ''), isPt ? 'Curva Railsback (Piano Real)' : 'Railsback Stretch Curve');
      railsBtn.type = 'button';
      railsBtn.addEventListener('click', () => actions.toggleRailsback());
      railsRow.append(railsBtn);
      ftBox.append(railsRow);
      frag.append(ftBox);
    } else if (grp === 'modality') {
      const rootBox = el('div', 'cap-subbox cap-root-box');
      const rootTop = el('div', 'cap-root-head');
      rootTop.append(el('span', 'cap-label', isPt ? 'Tonica (Nota Base)' : 'Root Note (Tonic)'));
      const selR = /** @type {HTMLSelectElement} */ (el('select', 'cap-select cap-root-select'));
      selR.id = 'sel-root';
      selR.setAttribute('aria-label', isPt ? 'Tonica (Nota Base)' : 'Root Note');
      NOTE_NAMES_12.forEach((n, idx) => {
        const opt = el('option', '', n);
        opt.value = String(idx);
        if (idx === state.rootPc) opt.selected = true;
        selR.append(opt);
      });
      selR.addEventListener('change', () => setState({ rootPc: Number(selR.value) || 0, harmonicChordPcs: null, harmonicChordLabel: '' }));
      rootTop.append(selR);

      const rootPills = el('div', 'cap-root-pills');
      rootPills.id = 'modality-root-pills';
      NOTE_NAMES_12.forEach((n, idx) => {
        const b = el('button', 'cap-root-pill' + (idx === state.rootPc ? ' is-active' : ''), n);
        b.type = 'button';
        b.dataset.rootPc = String(idx);
        b.setAttribute('aria-pressed', String(idx === state.rootPc));
        b.addEventListener('click', () => setState({ rootPc: idx, harmonicChordPcs: null, harmonicChordLabel: '' }));
        rootPills.append(b);
      });
      rootBox.append(rootTop, rootPills);
      frag.append(rootBox);

      const tabBar = el('div', 'cap-tab-row');
      for (const [id, lbl] of [['scales', isPt ? 'Escalas & Maqamat' : 'Scales & Maqamat'], ['chords', isPt ? 'Dicionario de Acordes' : 'Chord Dictionary']]) {
        const b = el('button', 'cap-tab-btn' + (state.modalityTab === id ? ' is-active' : ''), lbl);
        b.type = 'button';
        b.dataset.modalityTab = id;
        b.addEventListener('click', () => setState({ modalityTab: id, scaleHighlightOn: true, harmonicChordPcs: null }));
        tabBar.append(b);
      }
      frag.append(tabBar);

      if (state.modalityTab === 'chords') {
        const ch = getModalityChordById(state.modalityChordId);
        const grid = el('div', 'cap-grid-2');
        const f1 = el('label', 'cap-field');
        f1.append(el('span', 'cap-label', isPt ? 'Acorde Ativo' : 'Active Chord'));
        const selC = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
        selC.id = 'sel-modality-chord';
        for (const item of MODALITY_CHORDS) {
          const opt = el('option', '', (item.symbol || 'maj') + ' — ' + (isPt ? item.namePt : item.nameEn));
          opt.value = item.id;
          if (item.id === state.modalityChordId) opt.selected = true;
          selC.append(opt);
        }
        selC.addEventListener('change', () => setState({ modalityChordId: selC.value, modalityTab: 'chords', scaleHighlightOn: true, harmonicChordPcs: null }));
        f1.append(selC);

        const f2 = el('div', 'cap-field');
        f2.append(el('span', 'cap-label', isPt ? 'Formula Intervalar' : 'Interval Formula'));
        const fBox = el('div', 'cap-formula', ch.formula);
        fBox.id = 'lbl-mod-chord-formula';
        f2.append(fBox);
        grid.append(f1, f2);
        frag.append(grid);

        const act = el('div', 'cap-action-row');
        const bPlay = el('button', 'cap-btn-accent', isPt ? 'Tocar Acorde' : 'Play Chord');
        bPlay.type = 'button';
        bPlay.addEventListener('click', () => actions.playActiveChord(false));
        const bArp = el('button', 'cap-chip', isPt ? 'Arpejar' : 'Arpeggiate');
        bArp.type = 'button';
        bArp.addEventListener('click', () => actions.playActiveChord(true));
        act.append(bPlay, bArp);
        frag.append(act);
      } else {
        const grid = el('div', 'cap-grid-2');
        const f1 = el('label', 'cap-field');
        f1.append(el('span', 'cap-label', isPt ? 'Escala / Maqam Ativo' : 'Active Scale / Maqam'));
        const selS = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
        selS.id = 'sel-modality-scale';
        const q = searchQuery.trim().toLowerCase();
        const groups = [
          ['western', isPt ? 'Modos Ocidentais' : 'Western Modes'],
          ['maqam', 'Maqamat (24-TET)'],
          ['pentatonic', isPt ? 'Pentatonicas' : 'Pentatonic'],
          ['symmetric', isPt ? 'Simetricas & Livre' : 'Symmetric & Free']
        ];
        for (const [fam, gLbl] of groups) {
          const list = MODALITY_SCALES.filter((s) => s.family === fam && (!q || s.namePt.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)));
          if (!list.length) continue;
          const og = el('optgroup', '');
          og.label = gLbl;
          for (const s of list) {
            const opt = el('option', '', isPt ? s.namePt : s.nameEn);
            opt.value = s.id;
            if (s.id === state.modalityScaleId) opt.selected = true;
            og.append(opt);
          }
          selS.append(og);
        }
        selS.addEventListener('change', () => setState({ modalityScaleId: selS.value, modalityTab: 'scales', scaleHighlightOn: selS.value !== 'chromatic_all' }));
        f1.append(selS);

        const f2 = el('label', 'cap-field');
        f2.append(el('span', 'cap-label', isPt ? 'Busca Rapida' : 'Quick Search'));
        const inp = /** @type {HTMLInputElement} */ (el('input', 'cap-select'));
        inp.type = 'search';
        inp.value = searchQuery;
        inp.placeholder = 'Dorico, Rast, Hijaz...';
        inp.addEventListener('input', () => { searchQuery = inp.value; buildPopoverBody(getState()); });
        f2.append(inp);
        grid.append(f1, f2);
        frag.append(grid);

        const act = el('div', 'cap-action-row');
        const bPlay = el('button', 'cap-btn-accent', isPt ? 'Ouvir Escala' : 'Play Scale');
        bPlay.type = 'button';
        bPlay.addEventListener('click', () => actions.playActiveScale());
        const bField = el('button', 'cap-chip', isPt ? 'Ver Campo Harmonico' : 'View Harmonic Field');
        bField.type = 'button';
        bField.addEventListener('click', () => setState({ activePillar: 'dossier', dockExpanded: true, openPopover: null }, { skipSave: true }));
        act.append(bPlay, bField);
        frag.append(act);
      }
    } else if (grp === 'keyboard') {
      const modelRow = el('div', 'cap-field');
      modelRow.append(el('span', 'cap-label', isPt ? 'Modelo de Teclado (TET / Microtonal)' : 'Keyboard Model (TET / Microtonal)'));
      const selM = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selM.id = 'sel-keyboard-model';
      for (const [val, lbl] of [
        ['auto', isPt ? 'Auto (Adaptativo ao Sistema)' : 'Auto (Adaptive to System)'],
        ['piano12', isPt ? '12-TET (Piano de Concerto)' : '12-TET (Concert Piano)'],
        ['tet24', isPt ? '24-TET (24 Teclas · Quartos de Tom)' : '24-TET (24 Keys · Quarter-Tones)'],
        ['tet32', isPt ? '32-TET (32 Teclas · 37.5c/passo)' : '32-TET (32 Keys · 37.5c/step)'],
        ['isomorphic', isPt ? 'Isomorfico Abstrato (32 Pads · EDO)' : 'Abstract Isomorphic (32 Pads · EDO)']
      ]) {
        const opt = el('option', '', lbl);
        opt.value = val;
        if ((state.keyboardModel || 'auto') === val) opt.selected = true;
        selM.append(opt);
      }
      selM.addEventListener('change', () => setState({ keyboardModel: selM.value }));
      modelRow.append(selM);

      const mChips = el('div', 'cap-chip-row');
      for (const [val, lbl] of [['auto', 'Auto'], ['piano12', '12-TET'], ['tet24', '24-TET'], ['tet32', '32-TET'], ['isomorphic', 'Isomorfico']]) {
        const b = el('button', 'cap-chip' + ((state.keyboardModel || 'auto') === val ? ' is-active' : ''), lbl);
        b.type = 'button';
        b.dataset.quickKbModel = val;
        b.addEventListener('click', () => setState({ keyboardModel: val }));
        mChips.append(b);
      }
      frag.append(modelRow, mChips);

      const scCopy = getCopy(state.lang);
      const sculptBox = el('div', 'cap-subbox');
      const sculptField = el('label', 'cap-field');
      sculptField.append(el('span', 'cap-label', scCopy.sculptFormLabel));
      const sculptRow = el('div', 'cap-sculpt-row');
      const selSculpt = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selSculpt.id = 'sel-sculpt-form';
      const optAuto = el('option', '', scCopy.sculptFormAuto);
      optAuto.value = 'auto';
      if ((state.sculptFormId || 'auto') === 'auto') optAuto.selected = true;
      selSculpt.append(optAuto);
      for (const fm of KEYBOARD_ARTISTIC_FORMS) {
        const opt = el('option', '', isPt ? fm.namePt : fm.nameEn);
        opt.value = fm.id;
        if (state.sculptFormId === fm.id) opt.selected = true;
        selSculpt.append(opt);
      }
      selSculpt.addEventListener('change', () => setState({ sculptFormId: selSculpt.value }));

      const bNextForm = el('button', 'cap-chip', scCopy.sculptFormNext);
      bNextForm.id = 'btn-cycle-sculpt-form';
      bNextForm.type = 'button';
      bNextForm.addEventListener('click', () => {
        const curIdx = KEYBOARD_ARTISTIC_FORMS.findIndex((x) => x.id === state.sculptFormId);
        const nextForm = KEYBOARD_ARTISTIC_FORMS[(curIdx + 1) % KEYBOARD_ARTISTIC_FORMS.length];
        setState({ sculptFormId: nextForm.id });
      });

      sculptRow.append(selSculpt, bNextForm);
      sculptField.append(sculptRow);
      sculptBox.append(sculptField);
      frag.append(sculptBox);

      const grid = el('div', 'cap-grid-2');

      const f1 = el('label', 'cap-field');
      f1.append(el('span', 'cap-label', isPt ? 'Extensao no Palco' : 'Keyboard Range'));
      const selK = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selK.id = 'sel-key-range';
      for (const [val, lbl] of [[12, isPt ? '1 Oitava' : '1 Octave'], [24, isPt ? '2 Oitavas' : '2 Octaves'], [36, isPt ? '3 Oitavas' : '3 Octaves']]) {
        const opt = el('option', '', lbl);
        opt.value = String(val);
        if (state.keyCount === val) opt.selected = true;
        selK.append(opt);
      }
      selK.addEventListener('change', () => setState({ keyCount: Number(selK.value) || 24 }));
      f1.append(selK);

      const f2 = el('label', 'cap-field');
      f2.append(el('span', 'cap-label', isPt ? 'Rotulos nas Teclas' : 'Key Labels'));
      const selL = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selL.id = 'sel-key-label-mode';
      for (const [val, lbl] of [
        ['note_cents', isPt ? 'Notas + Cents' : 'Notes + Cents'],
        ['note', isPt ? 'Apenas Notas' : 'Notes Only'],
        ['interval', isPt ? 'Intervalos (1, b3, 5)' : 'Intervals (1, b3, 5)'],
        ['hz', isPt ? 'Frequencia (Hz)' : 'Frequency (Hz)'],
        ['clean', isPt ? 'Teclado Limpo' : 'Clean Keys']
      ]) {
        const opt = el('option', '', lbl);
        opt.value = val;
        if (state.keyLabelMode === val) opt.selected = true;
        selL.append(opt);
      }
      selL.addEventListener('change', () => setState({ keyLabelMode: selL.value }));
      f2.append(selL);
      grid.append(f1, f2);
      frag.append(grid);

      const act = el('div', 'cap-action-row');
      const bDown = el('button', 'cap-chip', 'Oct -');
      bDown.type = 'button';
      bDown.addEventListener('click', () => setState({ startMidi: Math.max(24, state.startMidi - 12) }));
      const octTxt = NOTE_NAMES_12[state.startMidi % 12] + (Math.floor(state.startMidi / 12) - 1);
      const bOct = el('span', 'cap-badge', octTxt);
      const bUp = el('button', 'cap-chip', 'Oct +');
      bUp.type = 'button';
      bUp.addEventListener('click', () => setState({ startMidi: Math.min(72, state.startMidi + 12) }));
      const bHl = el('button', 'cap-chip' + (state.scaleHighlightOn ? ' is-active' : ''), (isPt ? 'Medalhoes Escala: ' : 'Scale Medallions: ') + (state.scaleHighlightOn ? 'ON' : 'OFF'));
      bHl.type = 'button';
      bHl.addEventListener('click', () => setState({ scaleHighlightOn: !state.scaleHighlightOn, harmonicChordPcs: null }));
      const bPc = el('button', 'cap-chip' + (state.pcKeyboardEnabled ? ' is-active' : ''), 'QWERTY: ' + (state.pcKeyboardEnabled ? 'ON' : 'OFF'));
      bPc.type = 'button';
      bPc.addEventListener('click', () => setState({ pcKeyboardEnabled: !state.pcKeyboardEnabled }));
      const bLeg = el('button', 'cap-chip' + (state.showQwertyLegend ? ' is-active' : ''), (isPt ? 'Legenda QWERTY: ' : 'QWERTY Legend: ') + (state.showQwertyLegend ? 'ON' : 'OFF'));
      bLeg.id = 'btn-toggle-qwerty-legend';
      bLeg.type = 'button';
      bLeg.setAttribute('aria-pressed', String(Boolean(state.showQwertyLegend)));
      bLeg.addEventListener('click', () => setState({ showQwertyLegend: !state.showQwertyLegend }));
      act.append(bDown, bOct, bUp, bHl, bPc, bLeg);
      frag.append(act);

      const qwBox = el('div', 'cap-subbox');
      const qwField = el('label', 'cap-field');
      qwField.append(el('span', 'cap-label', isPt ? 'Mapeamento do Teclado QWERTY' : 'QWERTY Keyboard Mapping'));
      const selQw = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selQw.id = 'sel-qwerty-layout';
      populateQwertyLayoutSelect(selQw, state);
      selQw.addEventListener('change', () => setState({ qwertyLayout: selQw.value }));
      qwField.append(selQw);
      const bEditProf = el('button', 'cap-chip', isPt ? 'Personalizar Layout QWERTY...' : 'Customize QWERTY Layout...');
      bEditProf.id = 'btn-cap-customize-qwerty';
      bEditProf.type = 'button';
      bEditProf.addEventListener('click', () => {
        setState({ openPopover: null, showQwertyLegend: true }, { skipSave: true });
        actions.openQwertyCustomizer();
      });
      qwBox.append(qwField, bEditProf);
      frag.append(qwBox);
    } else if (grp === 'sound') {
      const grid = el('div', 'cap-grid-2');

      const f1 = el('label', 'cap-field');
      f1.append(el('span', 'cap-label', isPt ? 'Timbre Polifonico' : 'Polyphonic Timbre'));
      const selTi = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selTi.id = 'sel-timbre';
      for (const tid of PIANO_TIMBRES) {
        const opt = el('option', '', TIMBRE_LABELS[tid] || tid);
        opt.value = tid;
        if (tid === state.timbre) opt.selected = true;
        selTi.append(opt);
      }
      selTi.addEventListener('change', () => actions.setTimbre(selTi.value));
      f1.append(selTi);

      const f2 = el('div', 'cap-field');
      f2.append(el('span', 'cap-label', isPt ? 'Volume Master' : 'Master Volume'));
      const vRow = el('div', 'cap-slider-row');
      const rngV = /** @type {HTMLInputElement} */ (el('input', 'cap-range'));
      rngV.type = 'range'; rngV.min = '0.1'; rngV.max = '1'; rngV.step = '0.02'; rngV.value = String(state.masterVolume);
      const vBadge = el('span', 'cap-badge', Math.round(state.masterVolume * 100) + '%');
      rngV.addEventListener('input', () => actions.setMasterVolume(Number(rngV.value)));
      vRow.append(rngV, vBadge);
      f2.append(vRow);

      const f3 = el('div', 'cap-field');
      f3.append(el('span', 'cap-label', isPt ? 'Andamento (BPM)' : 'Tempo (BPM)'));
      const bRow = el('div', 'cap-slider-row');
      const rngB = /** @type {HTMLInputElement} */ (el('input', 'cap-range'));
      rngB.id = 'rng-metro-bpm';
      rngB.type = 'range'; rngB.min = '40'; rngB.max = '220'; rngB.step = '1'; rngB.value = String(state.metroBpm);
      const bBadge = el('span', 'cap-badge', state.metroBpm + ' BPM');
      bBadge.id = 'lbl-metro-bpm';
      rngB.addEventListener('input', () => actions.setBpm(Number(rngB.value)));
      bRow.append(rngB, bBadge);
      f3.append(bRow);

      const f4 = el('label', 'cap-field');
      f4.append(el('span', 'cap-label', isPt ? 'Ciclo Ritmico (Iqa / Compasso)' : 'Rhythm / Meter'));
      const selP = /** @type {HTMLSelectElement} */ (el('select', 'cap-select'));
      selP.id = 'sel-metro-meter';
      for (const p of RHYTHM_PATTERNS) {
        const opt = el('option', '', isPt ? p.labelPt : p.labelEn);
        opt.value = p.id;
        if (p.id === state.metroMeter) opt.selected = true;
        selP.append(opt);
      }
      selP.addEventListener('change', () => actions.setRhythmPattern(selP.value));
      f4.append(selP);

      grid.append(f1, f2, f3, f4);
      frag.append(grid);

      const mBar = el('div', 'cap-metro-bar');
      const bStart = el('button', state.rhythmPlaying ? 'cap-btn-accent' : 'cap-chip', state.rhythmPlaying ? (isPt ? 'Parar Ritmo' : 'Stop Rhythm') : (isPt ? 'Iniciar Ritmo' : 'Start Rhythm'));
      bStart.type = 'button';
      bStart.addEventListener('click', () => actions.toggleRhythm());
      const bTap = el('button', 'cap-chip', 'Tap Tempo');
      bTap.type = 'button';
      bTap.addEventListener('click', () => actions.tapTempo());
      const dots = el('div', 'metro-dots');
      dots.id = 'metro-beat-dots';
      renderBeatDotsInto(dots);
      mBar.append(bStart, bTap, dots);
      frag.append(mBar);

      const act = el('div', 'cap-action-row');
      const bDrone = el('button', 'cap-chip' + (state.droneActive ? ' is-active' : ''), 'Drone (1+5)');
      bDrone.type = 'button';
      bDrone.addEventListener('click', () => actions.toggleDrone());
      const bAb = el('button', 'cap-chip' + (state.compareEqual12Tet ? ' is-active' : ''), state.compareEqual12Tet ? 'A/B: 12-TET' : 'A/B: Ativo');
      bAb.type = 'button';
      bAb.addEventListener('click', () => setState({ compareEqual12Tet: !state.compareEqual12Tet }));
      const bSus = el('button', 'cap-chip' + (state.sustain ? ' is-active' : ''), 'Sustain');
      bSus.type = 'button';
      bSus.addEventListener('click', () => actions.toggleSustain());
      act.append(bDrone, bAb, bSus);
      frag.append(act);
    }

    const foot = el('div', 'cap-foot');
    const closeBtn = el('button', 'cap-chip', isPt ? 'Concluir' : 'Done');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => setState({ openPopover: null }, { skipSave: true }));
    foot.append(closeBtn);
    frag.append(foot);

    pop.replaceChildren(frag);
  }

  return {
    updateBeats(active, total, strokes) {
      beatState = { active, total, strokes };
      renderBeatDotsInto(document.getElementById('metro-beat-dots'));
    },
    render(state) {
      const c = getCopy(state.lang);
      const isPt = state.lang === 'pt';
      const temp = getTemperamentMeta(state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId);
      const shortSys = (isPt ? temp.namePt : temp.nameEn).split('(')[0].replace('1/4-Coma', '1/4').trim();
      const rootName = NOTE_NAMES_12[state.rootPc] || 'C';
      const ft = Math.round(Number(state.fineTuneCents) || 0);
      const ftTxt = ft === 0 ? '' : (' · ' + (ft > 0 ? '+' : '') + ft + 'c');

      const sc = getModalityScaleById(state.modalityScaleId);
      const ch = getModalityChordById(state.modalityChordId);
      const modTxt = state.harmonicChordLabel
        ? state.harmonicChordLabel
        : state.modalityTab === 'chords'
          ? (rootName + ch.symbol + ' (' + (isPt ? ch.namePt : ch.nameEn) + ')')
          : ((isPt ? sc.namePt : sc.nameEn).split('(')[0].trim() + ' (' + rootName + ')');

      const octCount = Math.round((state.keyCount || 24) / 12);
      const effModel = resolveEffectiveKeyboardModel(state);
      const modelTag = effModel === 'isomorphic' ? 'Isomorfico' : effModel === 'tet32' ? '32-TET' : effModel === 'tet24' ? '24-TET' : '12-TET';
      const kbTxt = modelTag + ' · ' + octCount + (isPt ? (octCount === 1 ? ' Oitava' : ' Oitavas') : (octCount === 1 ? ' Octave' : ' Octaves'));
      const sndTxt = (TIMBRE_LABELS[state.timbre] || 'Grand Piano') + ' · ' + state.metroBpm + ' BPM';

      if (bar) {
        segments.forEach((seg) => {
          const btn = bar.querySelector('[data-cmd-seg="' + seg.id + '"]');
          if (!btn) return;
          const lbl = btn.querySelector('.cmd-kicker-lbl');
          if (lbl) lbl.textContent = c[seg.kickerKey];
          const expanded = state.openPopover === 'capsule' && state.activeCapsuleGroup === seg.id;
          btn.setAttribute('aria-expanded', String(expanded));
          btn.classList.toggle('is-active', expanded);
        });
      }

      const setV = (id, v) => { const n = document.getElementById(id); if (n) n.textContent = v; };
      setV('cmd-val-tuning', shortSys + ' · ' + state.a4Hz + 'Hz' + ftTxt);
      setV('cmd-val-modality', modTxt);
      setV('cmd-val-keyboard', kbTxt);
      setV('cmd-val-sound', sndTxt);

      if (pop) {
        const show = state.openPopover === 'capsule';
        pop.hidden = !show;
        if (show) buildPopoverBody(state);
      }
    }
  };
}
