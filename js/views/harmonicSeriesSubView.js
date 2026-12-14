// @ts-check
/**
 * harmonicSeriesSubView.js — Sub-aba Serie Harmonica (1..16) & Rede Justa 5-Limit (Tonnetz)
 * Sayr MicroLab v4.8.0 · 100% DOM API (zero innerHTML, zero emojis).
 */
import { computeHarmonicSeries, buildJustTonnetzLattice } from '../theory/harmonicSeriesTonnetz.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function mkSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function renderTonnetzSvg(lattice, actions) {
  const W = 560, H = 228;
  const dx = 94, dy = 68, slant = 42;
  const startX = 72, startY = 42;
  const pos = (r, c) => ({
    x: startX + c * dx + (lattice.rows - 1 - r) * slant,
    y: startY + r * dy
  });

  const svg = mkSvg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tonnetz-svg', id: 'tonnetz-svg', role: 'group', 'aria-label': '5-Limit Just Intonation Tonnetz' });

  // 1. Triangulos clicaveis (Maiores 4:5:6 e Menores 10:12:15)
  for (const tri of lattice.triangles) {
    const pts = tri.nodes.map((n) => {
      const p = pos(n.row, n.col);
      return p.x.toFixed(1) + ',' + p.y.toFixed(1);
    }).join(' ');
    const cx = tri.nodes.reduce((s, n) => s + pos(n.row, n.col).x, 0) / 3;
    const cy = tri.nodes.reduce((s, n) => s + pos(n.row, n.col).y, 0) / 3;

    const g = mkSvg('g', { class: 'tonnetz-tri is-' + tri.quality, tabindex: '0' });
    g.append(mkSvg('polygon', { points: pts, class: 'tonnetz-tri-poly' }));
    const t = mkSvg('text', { x: cx.toFixed(1), y: (cy + 3).toFixed(1), class: 'tonnetz-tri-lbl' });
    t.textContent = tri.symbol;
    g.append(t);
    g.addEventListener('click', () => actions.auditionFreqList(tri.freqs, false));
    svg.append(g);
  }

  // 2. Nos da rede (razoes justas exatas em Hz)
  for (const n of lattice.nodes) {
    const p = pos(n.row, n.col);
    const g = mkSvg('g', { class: 'tonnetz-node' + (n.isOrigin ? ' is-origin' : ''), tabindex: '0' });
    g.append(mkSvg('circle', {
      cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: n.isOrigin ? 19 : 16,
      class: 'tonnetz-node-circle'
    }));
    const lbl = mkSvg('text', { x: p.x.toFixed(1), y: (p.y - 1).toFixed(1), class: 'tonnetz-node-note' });
    lbl.textContent = n.noteName;
    const rat = mkSvg('text', { x: p.x.toFixed(1), y: (p.y + 9.5).toFixed(1), class: 'tonnetz-node-ratio' });
    rat.textContent = n.ratioLabel;
    g.append(lbl, rat);
    g.addEventListener('click', () => actions.auditionFreqList([n.freqHz], false));
    svg.append(g);
  }

  return svg;
}

export function renderHarmonicSeriesTonnetzSubView({ state, actions }) {
  const isPt = state.lang === 'pt';
  const baseMidiLow = 48 + state.rootPc; // C3..B3 (~130..246 Hz) ideal para ouvir 16 harmonicos
  const baseHzLow = state.tuningTable?.[baseMidiLow]?.freqHz || 130.8128;
  const baseHzMid = state.tuningTable?.[60 + state.rootPc]?.freqHz || 261.6256;

  const series = computeHarmonicSeries({ baseHz: baseHzLow, rootPc: state.rootPc, count: 16, lang: state.lang });
  const lattice = buildJustTonnetzLattice({ baseHz: baseHzMid, rootPc: state.rootPc, cols: 5, rows: 3 });

  const frag = document.createDocumentFragment();

  // Bloco 1: Serie Harmonica 1..16
  const cardH = el('div', 'acoustics-card');
  const headH = el('div', 'dossier-block-head');
  headH.append(el('div', 'acoustics-card-head', (isPt ? 'Serie Harmonica (1o ao 16o) · f1 = ' : 'Harmonic Series (1st to 16th) · f1 = ') + series.baseHz + ' Hz'));

  const hActions = el('div', 'cap-action-row');
  const bArp = el('button', 'cap-btn-accent', isPt ? 'Arpejar Serie (1-16)' : 'Arpeggiate (1-16)');
  bArp.id = 'btn-play-harmonic-series';
  bArp.type = 'button';
  bArp.addEventListener('click', () => {
    actions.auditionFreqList(series.items.slice(0, 12).map((x) => x.freqHz), true);
  });
  const b74 = el('button', 'cap-chip', isPt ? 'Ouvir 4:5:6:7 (Septimal)' : 'Play 4:5:6:7 (Septimal)');
  b74.type = 'button';
  b74.addEventListener('click', () => {
    actions.auditionFreqList([baseHzMid, baseHzMid * 1.25, baseHzMid * 1.5, baseHzMid * 1.75], false);
  });
  hActions.append(bArp, b74);
  headH.append(hActions);
  cardH.append(headH);

  const gridH = el('div', 'harm-series-grid');
  gridH.id = 'harmonic-series-grid';
  for (const h of series.items) {
    const devStr = h.centsFrom12Tet === 0 ? '0c' : ((h.centsFrom12Tet > 0 ? '+' : '') + h.centsFrom12Tet + 'c');
    const isMicroPrime = h.primeLimit >= 7;
    const btn = el('button', 'harm-bar-card' + (isMicroPrime ? ' is-micro-prime' : '') + (h.n === 1 ? ' is-root' : ''));
    btn.type = 'button';
    btn.dataset.harmonicN = String(h.n);
    btn.title = h.label + ' · ' + h.freqHz + ' Hz';

    const barTrack = el('span', 'harm-bar-track');
    const barFill = el('span', 'harm-bar-fill');
    barFill.style.height = Math.max(18, Math.round(h.amplitude * 100)) + '%';
    barTrack.append(barFill);

    btn.append(
      el('span', 'harm-n', 'H' + h.n),
      barTrack,
      el('strong', 'harm-note', h.noteName),
      el('span', 'harm-ratio', h.reducedRatio),
      el('span', 'harm-dev', devStr)
    );
    btn.addEventListener('click', () => {
      const freqs = h.n === 1 ? [h.freqHz] : [series.baseHz, h.freqHz];
      actions.auditionFreqList(freqs, false);
    });
    gridH.append(btn);
  }
  cardH.append(gridH);
  frag.append(cardH);

  // Bloco 2: Rede Justa 5-Limit (Tonnetz)
  const cardT = el('div', 'acoustics-card');
  const headT = el('div', 'dossier-block-head');
  headT.append(
    el('div', 'acoustics-card-head', isPt ? 'Rede Justa 5-Limit (Tonnetz) — Quintas 3/2 × Tercas 5/4' : '5-Limit Just Intonation Tonnetz — 3/2 Fifths × 5/4 Thirds'),
    el('span', 'dossier-block-meta', isPt ? 'Clique nos triangulos para ouvir triades puras (0 Hz batimento)' : 'Click triangles for zero-beat pure triads')
  );
  cardT.append(headT, renderTonnetzSvg(lattice, actions));
  frag.append(cardT);

  return frag;
}
