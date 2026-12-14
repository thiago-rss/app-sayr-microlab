// @ts-check
/**
 * modulationRadarSubView.js — Radar de Modulacao 360 & Parentesco Modal/Maqam (Sayr MicroLab v4.7.0)
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import { computeModulationTargets } from '../theory/modulationRadarEngine.js';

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

function buildRadarSvg(radar, onSelectTarget) {
  const cx = 140, cy = 140, rMax = 104;
  const svg = mkSvg('svg', { viewBox: '0 0 280 280', class: 'mod-radar-svg', id: 'modulation-radar-svg' });

  for (const r of [38, 70, rMax]) {
    svg.append(mkSvg('circle', { cx, cy, r, fill: 'none', stroke: 'var(--hairline)', 'stroke-dasharray': r === rMax ? '' : '3 4' }));
  }

  for (const t of radar.targets) {
    const rad = (t.angleDeg - 90) * (Math.PI / 180);
    const dist = 46 + ((100 - t.sharedPct) / 100) * 56;
    const x = cx + Math.cos(rad) * dist;
    const y = cy + Math.sin(rad) * dist;

    svg.append(mkSvg('line', {
      x1: cx, y1: cy, x2: x, y2: y,
      stroke: 'var(--accent-gold)', 'stroke-opacity': (0.2 + (t.sharedPct / 100) * 0.5).toFixed(2),
      'stroke-width': t.sharedPct >= 80 ? '1.8' : '1.1'
    }));

    const g = mkSvg('g', { class: 'radar-target-node', tabindex: '0' });
    const col = t.category === 'relative' ? 'var(--accent-gold)' : t.category === 'maqam' ? 'var(--accent-micro)' : 'var(--text-primary)';
    g.append(mkSvg('circle', { cx: x, cy: y, r: 9.5, fill: 'var(--bg-elevated)', stroke: col, 'stroke-width': '1.6' }));
    const lbl = mkSvg('text', { x, y: y + 3, class: 'radar-node-pct' });
    lbl.textContent = t.sharedPct + '%';
    const nameLbl = mkSvg('text', { x, y: y + 19, class: 'radar-node-name' });
    nameLbl.textContent = t.title.slice(0, 14);
    g.append(lbl, nameLbl);
    g.addEventListener('click', () => onSelectTarget(t));
    svg.append(g);
  }

  svg.append(
    mkSvg('circle', { cx, cy, r: 22, fill: 'var(--bg-elevated)', stroke: 'var(--accent-gold)', 'stroke-width': '2' }),
    (() => {
      const t = mkSvg('text', { x: cx, y: cy + 3.5, class: 'radar-center-lbl' });
      t.textContent = radar.sourceTitle.split(' ')[0] || 'C';
      return t;
    })()
  );
  return svg;
}

export function renderModulationRadarSubView({ state, actions }) {
  const isPt = state.lang === 'pt';
  const radar = computeModulationTargets({
    rootPc: state.rootPc,
    scaleId: state.modalityScaleId,
    startMidi: state.startMidi,
    lang: state.lang
  });

  const frag = document.createDocumentFragment();
  const split = el('div', 'acoustics-split');

  const left = el('div', 'acoustics-card');
  left.append(
    el('div', 'acoustics-card-head', (isPt ? 'Radar de Afinidade: ' : 'Affinity Radar: ') + radar.sourceTitle),
    buildRadarSvg(radar, (t) => actions.applyModulationTarget(t))
  );

  const right = el('div', 'acoustics-card');
  right.append(el('div', 'acoustics-card-head', isPt ? 'Destinos & Notas Pivo (clique para modular)' : 'Modulation Targets & Pivot Notes'));

  const grid = el('div', 'radar-cards-grid');
  grid.id = 'modulation-radar-cards';
  for (const t of radar.targets) {
    const card = el('div', 'radar-card');
    card.dataset.radarTarget = t.key;

    const top = el('div', 'radar-card-top');
    top.append(el('strong', '', t.title), el('span', 'cap-badge', t.sharedPct + '%'));
    const rel = el('span', 'dossier-block-meta', t.relation);
    const piv = el('span', 'radar-pivot-line', (isPt ? 'Pivos: ' : 'Pivots: ') + (t.commonNames.join(' · ') || '—'));

    const btns = el('div', 'cap-action-row');
    const bAud = el('button', 'cap-chip', isPt ? 'Ouvir Pivos' : 'Play Pivots');
    bAud.type = 'button';
    bAud.addEventListener('click', () => {
      if (t.pivotMidis.length) actions.auditionMidisChord(t.pivotMidis, true);
    });
    const bMod = el('button', 'cap-btn-accent', isPt ? 'Modular' : 'Modulate');
    bMod.type = 'button';
    bMod.dataset.modulateKey = t.key;
    bMod.addEventListener('click', () => actions.applyModulationTarget(t));

    btns.append(bAud, bMod);
    card.append(top, rel, piv, btns);
    grid.append(card);
  }
  right.append(grid);

  split.append(left, right);
  frag.append(split);
  return frag;
}
