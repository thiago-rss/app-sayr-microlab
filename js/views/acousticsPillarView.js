// @ts-check
/**
 * acousticsPillarView.js — Pilar 2: Astrolabio 360 & Laboratorio Acustico (Sayr MicroLab v4.1.0)
 * 4 sub-abas focadas · 100% DOM API (zero innerHTML, zero emojis)
 */
import { HISTORICAL_TEMPERAMENTS, NOTE_NAMES_12 } from '../theory/scalaKbm.js';
import { getTemperamentMeta } from '../theory/temperamentCatalogV4.js';
import { renderHarmonicSeriesTonnetzSubView } from './harmonicSeriesSubView.js';
import { getModalityScaleById } from '../theory/modalityCatalog.js';
import {
  CIRCLE_FIFTHS_PRESETS,
  FIFTHS_CHAIN_LABELS,
  analyzeBeatingMatrix,
  analyzeEditableCircleOfFifths,
  buildComparatorCsv,
  compareTwoSystems,
  computePlompLeveltCurve,
  getCirclePresetOffsets
} from '../theory/acousticsEngineV4.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function mkSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function renderAstrolabeSvg(activeNotes, baseHz, scaleNodes) {
  const size = 260, cx = 130, cy = 130, rOuter = 104, rInner = 76;
  const svg = mkSvg('svg', { viewBox: '0 0 260 260', class: 'astro-svg', id: 'astrolabe-svg' });

  // Aneis celestes
  svg.append(
    mkSvg('circle', { cx, cy, r: rOuter, fill: 'none', stroke: 'var(--border-soft)', 'stroke-width': '1.2' }),
    mkSvg('circle', { cx, cy, r: rInner, fill: 'none', stroke: 'var(--hairline)', 'stroke-width': '1', 'stroke-dasharray': '3 4' }),
    mkSvg('circle', { cx, cy, r: 4, fill: 'var(--accent-gold)' })
  );

  // 12 marcas 12-TET
  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + Math.cos(ang) * (rOuter - 5);
    const y1 = cy + Math.sin(ang) * (rOuter - 5);
    const x2 = cx + Math.cos(ang) * (rOuter + 5);
    const y2 = cy + Math.sin(ang) * (rOuter + 5);
    const tx = cx + Math.cos(ang) * (rOuter + 17);
    const ty = cy + Math.sin(ang) * (rOuter + 17) + 3.5;
    svg.append(mkSvg('line', { x1, y1, x2, y2, stroke: 'var(--hairline)', 'stroke-width': i === 0 ? '1.8' : '1' }));
    const t = mkSvg('text', { x: tx, y: ty, class: 'astro-tick-lbl' });
    t.textContent = NOTE_NAMES_12[i];
    svg.append(t);
  }

  // Constelacao da escala ativa (pontos suaves no anel interno)
  for (const sn of scaleNodes) {
    const ang = ((sn.cents % 1200) / 1200) * Math.PI * 2 - Math.PI / 2;
    svg.append(mkSvg('circle', {
      cx: cx + Math.cos(ang) * rInner,
      cy: cy + Math.sin(ang) * rInner,
      r: 3.2,
      fill: 'var(--accent-gold)',
      opacity: '0.48'
    }));
  }

  // Nos ativos + cordas harmonicas entre pares soando
  const pts = activeNotes.map((n) => {
    const cents = ((1200 * Math.log2(n.freqHz / Math.max(1, baseHz))) % 1200 + 1200) % 1200;
    const ang = (cents / 1200) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + Math.cos(ang) * rOuter, y: cy + Math.sin(ang) * rOuter, note: n };
  });

  for (let i = 0; i < pts.length; i += 1) {
    for (let j = i + 1; j < pts.length; j += 1) {
      svg.append(mkSvg('line', {
        x1: pts[i].x, y1: pts[i].y, x2: pts[j].x, y2: pts[j].y,
        stroke: 'var(--accent-gold)', 'stroke-opacity': '0.55', 'stroke-width': '1.5'
      }));
    }
  }
  for (const p of pts) {
    svg.append(mkSvg('circle', {
      cx: p.x, cy: p.y, r: 7,
      fill: 'var(--accent-gold)', stroke: 'var(--bg-primary)', 'stroke-width': '1.8',
      class: 'astro-active-node'
    }));
  }

  return svg;
}

function renderPlompLeveltSvg(curve, onAuditionCents) {
  const W = 640, H = 200, padL = 36, padR = 16, padT = 18, padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const svg = mkSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'diss-svg', id: 'plomp-levelt-svg' });

  // Grade horizontal
  for (const frac of [0, 0.5, 1]) {
    const y = padT + plotH * (1 - frac);
    svg.append(mkSvg('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: 'var(--hairline)', 'stroke-dasharray': frac === 0 ? '' : '3 4' }));
  }

  // Caminho da curva
  const d = curve.points.map((p, idx) => {
    const x = padL + (p.cents / 1200) * plotW;
    const y = padT + (1 - p.norm) * plotH;
    return (idx === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
  }).join(' ');
  const fillD = d + ' L' + (padL + plotW).toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' L' + padL + ',' + (padT + plotH).toFixed(1) + ' Z';

  svg.append(
    mkSvg('path', { d: fillD, fill: 'var(--accent-gold)', 'fill-opacity': '0.12' }),
    mkSvg('path', { d, fill: 'none', stroke: 'var(--accent-gold)', 'stroke-width': '2' })
  );

  // Pinos clicaveis para cada grau da escala
  for (const deg of curve.degrees) {
    const x = padL + (deg.cents / 1200) * plotW;
    const y = padT + (1 - deg.norm) * plotH;
    const g = mkSvg('g', { class: 'diss-pin', tabindex: '0' });
    g.append(
      mkSvg('line', { x1: x, y1: y, x2: x, y2: padT + plotH, stroke: 'var(--accent-micro)', 'stroke-opacity': '0.5', 'stroke-dasharray': '2 2' }),
      mkSvg('circle', { cx: x, cy: y, r: 5.2, fill: 'var(--accent-gold)', stroke: 'var(--bg-primary)', 'stroke-width': '1.4' })
    );
    const lbl = mkSvg('text', { x, y: H - 10, class: 'diss-tick-lbl' });
    lbl.textContent = deg.label;
    g.append(lbl);
    g.addEventListener('click', () => onAuditionCents(deg.cents));
    svg.append(g);
  }
  return svg;
}

function renderCircleOfFifthsSvg(analysis) {
  const cx = 130, cy = 130, r = 94;
  const svg = mkSvg('svg', { viewBox: '0 0 260 260', class: 'fifths-svg', id: 'circle-fifths-svg' });
  svg.append(mkSvg('circle', { cx, cy, r, fill: 'none', stroke: 'var(--border-soft)', 'stroke-width': '1.2' }));

  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const angNext = ((i + 1) / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + Math.cos(ang) * r, y1 = cy + Math.sin(ang) * r;
    const x2 = cx + Math.cos(angNext) * r, y2 = cy + Math.sin(angNext) * r;
    const isWolfArc = i === 11;
    svg.append(mkSvg('line', {
      x1, y1, x2, y2,
      stroke: isWolfArc ? 'var(--status-warn)' : 'var(--accent-gold)',
      'stroke-width': isWolfArc ? '2.4' : '1.3',
      'stroke-opacity': isWolfArc ? '0.95' : '0.45'
    }));
  }

  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const nx = cx + Math.cos(ang) * r;
    const ny = cy + Math.sin(ang) * r;
    svg.append(mkSvg('circle', {
      cx: nx, cy: ny, r: 14,
      fill: i === 0 ? 'var(--accent-gold)' : 'var(--bg-elevated)',
      stroke: 'var(--accent-gold)', 'stroke-width': '1.3',
      class: 'fifths-node'
    }));
    const txt = mkSvg('text', { x: nx, y: ny + 4, class: 'fifths-node-lbl' + (i === 0 ? ' is-root' : '') });
    txt.textContent = FIFTHS_CHAIN_LABELS[i];
    svg.append(txt);
  }

  const centerT = mkSvg('text', { x: cx, y: cy - 4, class: 'fifths-center-k' });
  centerT.textContent = 'Wolf 12th';
  const centerV = mkSvg('text', { x: cx, y: cy + 14, class: 'fifths-center-v' });
  centerV.textContent = analysis.wolfCents + 'c';
  svg.append(centerT, centerV);
  return svg;
}

export function renderAcousticsPillar({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const sub = state.acousticsSubTab || 'astrolabe';
  const frag = document.createDocumentFragment();

  // Sub-tabs bar (1 modulo focado por vez)
  const tabs = el('div', 'pillar-subtabs');
  const subDefs = [
    ['astrolabe', isPt ? 'Astrolabio 360° & Batimentos' : '360° Astrolabe & Beating'],
    ['dissonance', isPt ? 'Curva Plomp–Levelt' : 'Plomp–Levelt Curve'],
    ['fifths', isPt ? 'Circulo de Quintas Editavel' : 'Editable Circle of 5ths'],
    ['comparator', isPt ? 'Comparador A vs. B (53-TET)' : 'A vs. B Comparator (53-TET)'],
    ['harmonics', isPt ? 'Serie Harmonica & Tonnetz' : 'Harmonic Series & Tonnetz']
  ];
  for (const [id, lbl] of subDefs) {
    const b = el('button', 'pillar-subtab-btn' + (sub === id ? ' is-active' : ''), lbl);
    b.type = 'button';
    b.dataset.acousticsSub = id;
    b.addEventListener('click', () => setState({ acousticsSubTab: id }, { skipSave: true }));
    tabs.append(b);
  }
  frag.append(tabs);

  const rootMidi = 60 + state.rootPc;
  const baseHz = state.tuningTable?.[rootMidi]?.freqHz || 261.6256;
  const activeScale = getModalityScaleById(state.modalityScaleId);
  const scaleDegrees = activeScale.steps12.map((st) => {
    const e = state.tuningTable?.[rootMidi + st];
    const c = e ? 1200 * Math.log2(e.freqHz / baseHz) : st * 100;
    return { label: e?.noteName?.replace(/\d+$/, '') || NOTE_NAMES_12[(state.rootPc + st) % 12], cents: Number(c.toFixed(1)) };
  });

  if (sub === 'astrolabe') {
    const sounding = Array.from(state.activeMidis)
      .map((m) => state.tuningTable?.[m])
      .filter((n) => n && n.mapped);
    // Se nenhuma nota estiver pressionada, mostra a triade tonica como referencia viva
    const displayNotes = sounding.length >= 2
      ? sounding
      : [state.tuningTable?.[rootMidi], state.tuningTable?.[rootMidi + 4], state.tuningTable?.[rootMidi + 7]].filter(Boolean);
    const beatRes = analyzeBeatingMatrix(displayNotes);

    const layout = el('div', 'acoustics-split');
    const left = el('div', 'acoustics-card');
    left.append(
      el('div', 'acoustics-card-head', isPt ? 'Constelacao 360°' : '360° Constellation'),
      renderAstrolabeSvg(displayNotes, baseHz, scaleDegrees)
    );
    const demoBtns = el('div', 'cap-action-row');
    const bTri = el('button', 'cap-btn-accent', isPt ? 'Ouvir Triade I' : 'Audition Triad I');
    bTri.type = 'button';
    bTri.addEventListener('click', () => actions.auditionMidisChord([rootMidi, rootMidi + 4, rootMidi + 7], false));
    const bWolf = el('button', 'cap-chip', isPt ? 'Ouvir Quinta do Lobo' : 'Audition Wolf 5th');
    bWolf.type = 'button';
    bWolf.addEventListener('click', () => actions.auditionMidisChord([rootMidi - 4, rootMidi + 3], false));
    demoBtns.append(bTri, bWolf);
    left.append(demoBtns);

    const right = el('div', 'acoustics-card');
    right.append(el('div', 'acoustics-card-head', (isPt ? 'Matriz de Batimentos (Hz)' : 'Beating Matrix (Hz)') + ' · Max ' + beatRes.maxBeatHz + ' Hz'));
    const tbl = el('table', 'dossier-table');
    tbl.id = 'beating-matrix-table';
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of [isPt ? 'Par' : 'Pair', isPt ? 'Razao' : 'Ratio', isPt ? 'Erro' : 'Error', isPt ? 'Batimento' : 'Beating']) htr.append(el('th', '', h));
    thead.append(htr);
    tbl.append(thead);
    const tbody = document.createElement('tbody');
    for (const p of beatRes.pairs) {
      const tr = document.createElement('tr');
      const cls = p.consonance === 'PURE' ? 'beat-pure' : p.consonance === 'GENTLE' ? 'beat-gentle' : 'beat-rough';
      tr.append(
        el('td', '', p.pairLabel),
        el('td', 'dossier-col-ratio', p.ratioLabel),
        el('td', 'dossier-col-num', (p.errorCents >= 0 ? '+' : '') + p.errorCents + 'c'),
        el('td', 'dossier-col-num ' + cls, p.beatHz + ' Hz')
      );
      tbody.append(tr);
    }
    tbl.append(tbody);
    right.append(tbl);

    layout.append(left, right);
    frag.append(layout);
  } else if (sub === 'dissonance') {
    const curve = computePlompLeveltCurve({
      baseHz,
      timbre: state.timbre,
      stepCents: 10,
      scaleDegreesCents: [...scaleDegrees, { label: '8va', cents: 1200 }]
    });
    const card = el('div', 'acoustics-card');
    card.append(
      el('div', 'acoustics-card-head', isPt ? 'Curva de Dissonancia Sensorial Plomp–Levelt (clique nos graus para ouvir)' : 'Plomp–Levelt Sensory Roughness Curve (click degrees to audition)'),
      renderPlompLeveltSvg(curve, (cents) => {
        const targetHz = baseHz * Math.pow(2, cents / 1200);
        actions.auditionFreqPair(baseHz, targetHz);
      })
    );
    frag.append(card);
  } else if (sub === 'fifths') {
    const fracs = state.fifthsOffsets || getCirclePresetOffsets('meantone_quarter');
    const analysis = analyzeEditableCircleOfFifths(fracs);

    const layout = el('div', 'acoustics-split');
    const left = el('div', 'acoustics-card');
    left.append(
      el('div', 'acoustics-card-head', (isPt ? 'Circulo de Quintas' : 'Circle of Fifths') + ' · 3a C-E = ' + analysis.majorThirdCE + 'c'),
      renderCircleOfFifthsSvg(analysis)
    );

    const right = el('div', 'acoustics-card');
    const presetsRow = el('div', 'cap-chip-row');
    for (const p of Object.values(CIRCLE_FIFTHS_PRESETS)) {
      const b = el('button', 'cap-chip' + (state.fifthsPresetId === p.id ? ' is-active' : ''), isPt ? p.labelPt : p.labelEn);
      b.type = 'button';
      b.dataset.fifthsPreset = p.id;
      b.addEventListener('click', () => {
        setState({ fifthsPresetId: p.id, fifthsOffsets: getCirclePresetOffsets(p.id) }, { skipSave: true });
      });
      presetsRow.append(b);
    }

    const sliders = el('div', 'fifths-controls-grid');
    for (let i = 0; i < 11; i += 1) {
      const pairLbl = FIFTHS_CHAIN_LABELS[i] + '-' + FIFTHS_CHAIN_LABELS[i + 1];
      const row = el('div', 'fifths-step-item');
      row.append(
        el('span', 'fifths-step-name', pairLbl),
        el('span', 'fifths-step-val', analysis.fifthSizes[i] + 'c')
      );
      const bMinus = el('button', 'fifths-mini-btn', '-');
      bMinus.type = 'button';
      bMinus.addEventListener('click', () => {
        const next = [...fracs];
        next[i] = Number(Math.max(-0.5, next[i] - 0.125).toFixed(3));
        setState({ fifthsPresetId: 'custom', fifthsOffsets: next }, { skipSave: true });
      });
      const bPlus = el('button', 'fifths-mini-btn', '+');
      bPlus.type = 'button';
      bPlus.addEventListener('click', () => {
        const next = [...fracs];
        next[i] = Number(Math.min(0.25, next[i] + 0.125).toFixed(3));
        setState({ fifthsPresetId: 'custom', fifthsOffsets: next }, { skipSave: true });
      });
      row.append(bMinus, bPlus);
      sliders.append(row);
    }

    const applyRow = el('div', 'cap-action-row');
    const btnApply = el('button', 'cap-btn-accent', isPt ? 'Aplicar Circulo ao Teclado' : 'Apply Circle to Keyboard');
    btnApply.id = 'btn-apply-fifths-v4';
    btnApply.type = 'button';
    btnApply.addEventListener('click', () => {
      actions.applyCircleFifths(analysis.offsetsVs12Tet, state.fifthsPresetId || 'custom');
    });
    const btnReset = el('button', 'cap-chip', isPt ? 'Restaurar Sistema' : 'Clear Custom Circle');
    btnReset.type = 'button';
    btnReset.addEventListener('click', () => actions.clearCustomTuning());
    applyRow.append(btnApply, btnReset);

    right.append(el('div', 'acoustics-card-head', isPt ? 'Ajuste em Fracoes de Coma Sintonica' : 'Syntonic Comma Tuning'), presetsRow, sliders, applyRow);
    layout.append(left, right);
    frag.append(layout);
  } else if (sub === 'comparator') {
    const tempA = getTemperamentMeta(state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId);
    const labelA = state.customCircleLabel || (isPt ? tempA.namePt : tempA.nameEn);
    const comp = compareTwoSystems({
      labelA,
      tableA: state.tuningTable,
      refSystemId: state.compareRefId || 'equal_12tet',
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      lang: state.lang
    });

    const card = el('div', 'acoustics-card');
    const topBar = el('div', 'dossier-block-head');
    const selRef = /** @type {HTMLSelectElement} */ (el('select', 'cap-select comp-ref-select'));
    selRef.id = 'sel-compare-ref-v4';
    for (const t of HISTORICAL_TEMPERAMENTS) {
      const opt = el('option', '', (isPt ? 'Ref B: ' : 'Ref B: ') + (isPt ? t.namePt : t.nameEn));
      opt.value = t.id;
      if (t.id === comp.refSystemId) opt.selected = true;
      selRef.append(opt);
    }
    selRef.addEventListener('change', () => setState({ compareRefId: selRef.value }, { skipSave: true }));

    const btnCsv = el('button', 'cap-chip', 'Exportar CSV');
    btnCsv.id = 'btn-export-comp-csv';
    btnCsv.type = 'button';
    btnCsv.addEventListener('click', () => {
      actions.downloadText('microlab-comparator.csv', buildComparatorCsv(comp), 'text/csv;charset=utf-8');
    });
    topBar.append(
      el('div', 'acoustics-card-head', labelA + '  vs.  ' + comp.labelB + ' (Max Δ ' + comp.maxAbsDelta + 'c)'),
      selRef,
      btnCsv
    );

    const wrap = el('div', 'dossier-table-wrap');
    const tbl = el('table', 'dossier-table');
    tbl.id = 'comparator-table-v4';
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const h of [isPt ? 'Nota' : 'Note', 'Hz A', 'Hz B', 'Δ Cents', 'Δ Komas (53-TET)', isPt ? 'Razao' : 'Just']) htr.append(el('th', '', h));
    thead.append(htr);
    tbl.append(thead);

    const tbody = document.createElement('tbody');
    for (const r of comp.rows) {
      const tr = el('tr', 'dossier-row');
      tr.addEventListener('click', () => actions.auditionSingleMidi(r.midi));
      tr.append(
        el('td', 'dossier-col-note', r.noteName),
        el('td', 'dossier-col-num', r.freqA.toFixed(2)),
        el('td', 'dossier-col-num', r.freqB.toFixed(2)),
        el('td', 'dossier-col-num', (r.deltaCents >= 0 ? '+' : '') + r.deltaCents + 'c'),
        el('td', 'dossier-col-num', (r.deltaKomas53 >= 0 ? '+' : '') + r.deltaKomas53 + ' K'),
        el('td', 'dossier-col-ratio', r.justRatio)
      );
      tbody.append(tr);
    }
    tbl.append(tbody);
    wrap.append(tbl);
    card.append(topBar, wrap);
    frag.append(card);
  } else if (sub === 'harmonics') {
    frag.append(renderHarmonicSeriesTonnetzSubView({ state, actions }));
  }

  return frag;
}
