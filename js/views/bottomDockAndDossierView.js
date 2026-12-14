// @ts-check
/**
 * bottomDockAndDossierView.js — Dock Flutuante de 2 Niveis (1:1 Oud) + Pilares 1, 2, 3 & Ferramentas
 * Sayr MicroLab v4.7.0 · 100% DOM API (zero innerHTML, zero emojis)
 */
import { createSvgIcon } from '../core/svgIcons.js';
import { getCopy } from '../core/v4I18n.js';
import { NOTE_NAMES_12, findNearestJustRatio } from '../theory/scalaKbm.js';
import { getTemperamentMeta } from '../theory/temperamentCatalogV4.js';
import { INTERVAL_LABELS_12, getModalityScaleById, getModalityChordById, resolveHighlightPcs } from '../theory/modalityCatalog.js';
import { buildHarmonicField } from '../theory/harmonicField.js';
import { getWolfInfo } from '../state/store.js';
import { renderAcousticsPillar } from './acousticsPillarView.js';
import { renderStudyPillar } from './studyPillarView.js';
import { renderToolsPillar } from './toolsPillarView.js';
import { renderChordBuilderSubView } from './chordBuilderSubView.js';
import { renderModulationRadarSubView } from './modulationRadarSubView.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const fmtCents = (c) => {
  const n = Math.round((Number(c) || 0) * 10) / 10;
  return n === 0 ? '0.0c' : (n > 0 ? '+' : '') + n.toFixed(1) + 'c';
};

export function mountBottomDock({ getState, setState, actions }) {
  const deck = document.getElementById('atelier-studio-deck');
  const head = document.getElementById('dock-primary-row');
  const clarity = document.getElementById('atelier-clarity-bar');
  const body = document.getElementById('dock-sheet-body');
  let toolsOpen = false;

  document.addEventListener('click', (ev) => {
    if (!toolsOpen) return;
    if (ev.target instanceof Node && !document.getElementById('dock-tools-wrap')?.contains(ev.target)) {
      toolsOpen = false;
      const pop = document.getElementById('atelier-tools-popover');
      if (pop) pop.hidden = true;
    }
  });

  function renderDossierOverview(state) {
    const c = getCopy(state.lang);
    const isPt = state.lang === 'pt';
    const root = state.rootPc;
    const rootName = NOTE_NAMES_12[root] || 'C';
    const baseMidi = Math.max(36, Math.min(72, state.startMidi + root));
    const scale = getModalityScaleById(state.modalityScaleId);
    const chord = getModalityChordById(state.modalityChordId);
    const temp = getTemperamentMeta(state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId);
    const wolf = getWolfInfo();

    const isChord = state.modalityTab === 'chords';
    const activeSteps = isChord ? chord.steps12 : scale.steps12;
    const hlPcs = resolveHighlightPcs(root, activeSteps);

    const frag = document.createDocumentFragment();

    const kpiRow = el('div', 'dossier-kpi-row');
    const ft = Math.round(Number(state.fineTuneCents) || 0);
    const ftStr = ft === 0 ? '0c' : (ft > 0 ? '+' : '') + ft + 'c';
    const kpis = [
      [isPt ? 'Sistema' : 'System', isPt ? temp.namePt : temp.nameEn],
      [isChord ? (isPt ? 'Acorde' : 'Chord') : (isPt ? 'Modalidade' : 'Modality'), isChord ? (rootName + chord.symbol) : (rootName + ' ' + (isPt ? scale.namePt : scale.nameEn))],
      [isPt ? 'Referencia' : 'Reference', 'A4 = ' + state.a4Hz + ' Hz (' + ftStr + ')'],
      [c.wolfPrefix, wolf.label || c.wolfNone]
    ];
    for (const [k, v] of kpis) {
      const card = el('div', 'dossier-kpi-card');
      card.append(el('span', 'dossier-kpi-k', k), el('strong', 'dossier-kpi-v', v));
      kpiRow.append(card);
    }
    frag.append(kpiRow);

    const field = buildHarmonicField({
      rootPc: root,
      scaleId: state.modalityScaleId,
      startMidi: state.startMidi,
      tuningTable: state.tuningTable
    });
    if (field.length > 0) {
      const hfSec = el('div', 'dossier-block');
      const hfHead = el('div', 'dossier-block-head');
      hfHead.append(
        el('h3', 'dossier-block-title', c.harmonicFieldTitle),
        state.harmonicChordLabel
          ? (() => {
            const clr = el('button', 'cap-chip', isPt ? 'Limpar Acorde' : 'Clear Chord');
            clr.type = 'button';
            clr.addEventListener('click', () => setState({ harmonicChordPcs: null, harmonicChordLabel: '' }, { skipSave: true }));
            return clr;
          })()
          : el('span', 'dossier-block-meta', isPt ? 'Clique para ouvir e projetar no teclado' : 'Click to audition & project on keyboard')
      );
      const hfGrid = el('div', 'harmonic-field-grid');
      hfGrid.id = 'harmonic-field-grid';
      for (const chItem of field) {
        const isSel = state.harmonicChordLabel === (chItem.roman + ' · ' + chItem.symbol);
        const card = el('button', 'hf-card' + (isSel ? ' is-active' : '') + (chItem.fifthWolf ? ' is-wolf' : ''));
        card.type = 'button';
        card.dataset.hfDegree = String(chItem.degreeIndex);
        card.append(
          el('span', 'hf-roman', chItem.roman),
          el('strong', 'hf-symbol', chItem.symbol),
          el('span', 'hf-sev', chItem.seventhSymbol),
          el('span', 'hf-cents', '3a ' + chItem.thirdCents + 'c · 5a ' + chItem.fifthCents + 'c')
        );
        card.addEventListener('click', () => {
          setState({
            harmonicChordPcs: new Set(chItem.pcs),
            harmonicChordLabel: chItem.roman + ' · ' + chItem.symbol,
            scaleHighlightOn: true
          }, { skipSave: true });
          actions.auditionMidisChord(chItem.triadMidis);
        });
        hfGrid.append(card);
      }
      hfSec.append(hfHead, hfGrid);
      frag.append(hfSec);
    }

    const tblSec = el('div', 'dossier-block');
    tblSec.append(el('h3', 'dossier-block-title', c.degreeTableTitle));
    const wrap = el('div', 'dossier-table-wrap');
    const table = el('table', 'dossier-table');
    table.id = 'system-dossier-table';
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    const headers = isPt
      ? ['Grau', 'Nota', 'Cents', 'Desvio vs. 12-TET', 'Hz', 'Razao Justa']
      : ['Degree', 'Note', 'Cents', 'Offset vs. 12-TET', 'Hz', 'Just Ratio'];
    for (const h of headers) htr.append(el('th', '', h));
    thead.append(htr);
    table.append(thead);

    const tbody = document.createElement('tbody');
    const refFreq = Number(state.tuningTable?.[baseMidi]?.freqHz) || 261.63;
    for (let st = 0; st < 12; st += 1) {
      const midi = baseMidi + st;
      const entry = state.tuningTable?.[midi];
      if (!entry) continue;
      const pc = midi % 12;
      const inScale = hlPcs.has(pc);
      const tr = el('tr', 'dossier-row' + (st === 0 ? ' is-root' : '') + (inScale ? ' is-in-scale' : ' is-out-scale'));
      tr.tabIndex = 0;
      tr.addEventListener('click', () => actions.auditionSingleMidi(midi));

      const ivCents = 1200 * Math.log2((Number(entry.freqHz) || refFreq) / refFreq);
      const ratio = findNearestJustRatio(((ivCents % 1200) + 1200) % 1200);
      const dev = Number(entry.centsFrom12Tet) || 0;
      const pct = Math.min(50, (Math.abs(dev) / 50) * 50);

      const barTd = document.createElement('td');
      const barWrap = el('div', 'dossier-dev-cell');
      const track = el('div', 'dossier-dev-track');
      const fill = el('div', 'dossier-dev-fill' + (dev < 0 ? ' is-flat' : dev > 0 ? ' is-sharp' : ''));
      fill.style.width = pct.toFixed(1) + '%';
      fill.style.left = dev < 0 ? ((50 - pct).toFixed(1) + '%') : '50%';
      track.append(fill);
      barWrap.append(track, el('span', 'dossier-dev-txt', fmtCents(dev)));
      barTd.append(barWrap);

      tr.append(
        el('td', 'dossier-col-deg', INTERVAL_LABELS_12[st]),
        el('td', 'dossier-col-note', entry.noteName || NOTE_NAMES_12[pc]),
        el('td', 'dossier-col-num', Math.round(ivCents) + 'c'),
        barTd,
        el('td', 'dossier-col-num', Number(entry.freqHz).toFixed(2) + ' Hz'),
        el('td', 'dossier-col-ratio', ratio ? ratio.ratio : '1/1')
      );
      tbody.append(tr);
    }
    table.append(tbody);
    wrap.append(table);
    tblSec.append(wrap);
    frag.append(tblSec);
    return frag;
  }

  function renderDossierPillar(state) {
    const isPt = state.lang === 'pt';
    const sub = state.dossierSubTab || 'overview';
    const frag = document.createDocumentFragment();

    const tabs = el('div', 'pillar-subtabs');
    for (const [id, lbl] of [
      ['overview', isPt ? 'Dossie & Campo Harmonico' : 'Dossier & Harmonic Field'],
      ['chords', isPt ? 'Construtor & Inversoes' : 'Chord Builder & Inversions'],
      ['radar', isPt ? 'Radar de Modulacao' : 'Modulation Radar']
    ]) {
      const b = el('button', 'pillar-subtab-btn' + (sub === id ? ' is-active' : ''), lbl);
      b.type = 'button';
      b.dataset.dossierSub = id;
      b.addEventListener('click', () => setState({ dossierSubTab: id }, { skipSave: true }));
      tabs.append(b);
    }
    frag.append(tabs);

    if (sub === 'chords') {
      frag.append(renderChordBuilderSubView({ state, setState, actions }));
    } else if (sub === 'radar') {
      frag.append(renderModulationRadarSubView({ state, actions }));
    } else {
      frag.append(renderDossierOverview(state));
    }
    return frag;
  }

  return function renderBottomDock(state) {
    if (!deck || !head || !clarity || !body) return;
    const c = getCopy(state.lang);
    const isPt = state.lang === 'pt';

    deck.classList.toggle('is-collapsed', !state.dockExpanded);

    const hFrag = document.createDocumentFragment();
    const tabsWrap = el('div', 'dock-tabs-row');
    const pillars = [
      { id: 'dossier', icon: 'book', label: c.pillarDossier },
      { id: 'acoustics', icon: 'compass', label: c.pillarAcoustics },
      { id: 'study', icon: 'study', label: c.pillarStudy }
    ];
    for (const p of pillars) {
      const active = state.activePillar === p.id;
      const b = el('button', 'dock-tab-btn' + (active ? ' is-active' : ''));
      b.type = 'button';
      b.dataset.pillar = p.id;
      b.setAttribute('aria-pressed', String(active));
      b.append(createSvgIcon(p.icon, 14, 'sayr-ico'), el('span', '', p.label));
      b.addEventListener('click', () => {
        if (state.activePillar === p.id && state.dockExpanded) {
          setState({ dockExpanded: false }, { skipSave: true });
        } else {
          setState({ activePillar: p.id, dockExpanded: true }, { skipSave: true });
        }
      });
      tabsWrap.append(b);
    }

    const temp = getTemperamentMeta(state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId);
    const sc = getModalityScaleById(state.modalityScaleId);
    const rootName = NOTE_NAMES_12[state.rootPc] || 'C';
    const summaryText = (isPt ? temp.namePt : temp.nameEn).split('(')[0].replace('1/4-Coma', '1/4').trim()
      + ' · ' + rootName + ' ' + (isPt ? sc.namePt : sc.nameEn).split('(')[0].trim();
    const summary = el('span', 'dock-serif-summary', summaryText);

    const expBtn = el('button', 'dock-expand-btn');
    expBtn.id = 'btn-toggle-deck-expand';
    expBtn.type = 'button';
    expBtn.setAttribute('aria-expanded', String(Boolean(state.dockExpanded)));
    expBtn.append(
      createSvgIcon(state.dockExpanded ? 'chevronDown' : 'chevronRight', 12, 'sayr-ico'),
      el('span', '', state.dockExpanded ? c.collapse : c.expand)
    );
    expBtn.addEventListener('click', () => setState({ dockExpanded: !state.dockExpanded }, { skipSave: true }));

    hFrag.append(tabsWrap, summary, expBtn);
    head.replaceChildren(hFrag);

    const cFrag = document.createDocumentFragment();
    cFrag.append(el('span', 'clarity-kicker', c.clarity));

    const cItems = [
      { id: 'free', label: c.cFree, active: !state.scaleHighlightOn && !state.harmonicChordPcs, fn: () => setState({ scaleHighlightOn: false, harmonicChordPcs: null, harmonicChordLabel: '' }) },
      { id: 'scale', label: c.cScale, active: state.scaleHighlightOn && state.modalityTab !== 'chords' && !state.harmonicChordPcs, fn: () => setState({ scaleHighlightOn: true, modalityTab: 'scales', harmonicChordPcs: null, harmonicChordLabel: '' }) },
      { id: 'chord', label: c.cChord, active: (state.scaleHighlightOn && state.modalityTab === 'chords') || Boolean(state.harmonicChordPcs), fn: () => setState({ scaleHighlightOn: true, modalityTab: 'chords', harmonicChordPcs: null, harmonicChordLabel: '' }) },
      { id: 'interval', label: c.cInterval, active: state.keyLabelMode === 'interval', fn: () => setState({ keyLabelMode: 'interval' }) },
      { id: 'cents', label: c.cCents, active: state.keyLabelMode === 'note_cents', fn: () => setState({ keyLabelMode: 'note_cents' }) },
      { id: 'hz', label: c.cHz, active: state.keyLabelMode === 'hz', fn: () => setState({ keyLabelMode: 'hz' }) }
    ];
    for (const it of cItems) {
      const b = el('button', 'clarity-pill' + (it.active ? ' is-active' : ''), it.label);
      b.type = 'button';
      b.dataset.clarity = it.id;
      b.addEventListener('click', it.fn);
      cFrag.append(b);
    }

    cFrag.append(el('span', 'clarity-sep'));

    const abBtn = el('button', 'clarity-pill' + (state.compareEqual12Tet ? ' is-active' : ''), 'A/B');
    abBtn.type = 'button';
    abBtn.addEventListener('click', () => setState({ compareEqual12Tet: !state.compareEqual12Tet }));

    const susBtn = el('button', 'clarity-pill' + (state.sustain ? ' is-active' : ''), 'Sustain');
    susBtn.type = 'button';
    susBtn.addEventListener('click', () => actions.toggleSustain());

    const staffBtn = el('button', 'clarity-pill' + (state.showStaff ? ' is-active' : ''), c.cStaff);
    staffBtn.id = 'btn-clarity-staff';
    staffBtn.type = 'button';
    staffBtn.setAttribute('aria-pressed', String(Boolean(state.showStaff)));
    staffBtn.addEventListener('click', () => setState({ showStaff: !state.showStaff }));

    const qwLegBtn = el('button', 'clarity-pill' + (state.showQwertyLegend ? ' is-active' : ''), 'QWERTY');
    qwLegBtn.id = 'btn-clarity-qwerty';
    qwLegBtn.type = 'button';
    qwLegBtn.setAttribute('aria-pressed', String(Boolean(state.showQwertyLegend)));
    qwLegBtn.addEventListener('click', () => setState({ showQwertyLegend: !state.showQwertyLegend }));

    const toolsWrap = el('div', 'dock-tools-wrap');
    toolsWrap.id = 'dock-tools-wrap';
    const toolsBtn = el('button', 'clarity-pill' + (state.activePillar === 'tools' ? ' is-active' : ''), '');
    toolsBtn.id = 'btn-atelier-tools';
    toolsBtn.type = 'button';
    toolsBtn.setAttribute('aria-haspopup', 'true');
    toolsBtn.setAttribute('aria-expanded', String(toolsOpen));
    toolsBtn.append(createSvgIcon('grid', 12, 'sayr-ico'), el('span', '', c.tools + ' ▾'));
    toolsBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      toolsOpen = !toolsOpen;
      const pop = document.getElementById('atelier-tools-popover');
      if (pop) pop.hidden = !toolsOpen;
      toolsBtn.setAttribute('aria-expanded', String(toolsOpen));
    });

    const toolsPop = el('div', 'dock-tools-popover');
    toolsPop.id = 'atelier-tools-popover';
    toolsPop.hidden = !toolsOpen;
    for (const [subId, lbl] of [
      ['maqam', isPt ? 'Maqam 24-TET (Alavancas)' : 'Maqam 24-TET Levers'],
      ['scala', isPt ? 'Scala .scl / .kbm & EDO' : 'Scala .scl / .kbm & EDO'],
      ['midi', isPt ? 'MIDI / MPE & Calibracao' : 'MIDI / MPE & Calibration'],
      ['export', isPt ? 'Exportadores & #s=...' : 'Exporters & #s=...']
    ]) {
      const tb = el('button', 'pop-action-btn', lbl);
      tb.type = 'button';
      tb.dataset.toolEntry = subId;
      tb.addEventListener('click', () => {
        toolsOpen = false;
        setState({ activePillar: 'tools', toolsSubTab: subId, dockExpanded: true }, { skipSave: true });
      });
      toolsPop.append(tb);
    }
    toolsWrap.append(toolsBtn, toolsPop);

    const cmdBtn = el('button', 'clarity-pill', 'Cmd+K');
    cmdBtn.type = 'button';
    cmdBtn.addEventListener('click', (ev) => { ev.stopPropagation(); setState({ openPopover: 'palette' }, { skipSave: true }); });

    cFrag.append(abBtn, susBtn, staffBtn, qwLegBtn, toolsWrap, cmdBtn);
    clarity.replaceChildren(cFrag);

    if (!state.dockExpanded) return;
    if (state.activePillar === 'dossier') {
      body.replaceChildren(renderDossierPillar(state));
    } else if (state.activePillar === 'acoustics') {
      body.replaceChildren(renderAcousticsPillar({ state, setState, actions }));
    } else if (state.activePillar === 'study') {
      body.replaceChildren(renderStudyPillar({ state, setState, actions }));
    } else {
      body.replaceChildren(renderToolsPillar({ state, setState, actions }));
    }
  };
}
