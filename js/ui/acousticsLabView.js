// @ts-check
/**
 * acousticsLabView.js — Renderizador SVG (DOM API pura) da Curva de Dissonancia Plomp-Levelt
 * e do Circulo de Quintas Editavel (Sayr MicroLab v0.3.0).
 */
import {
  CIRCLE_NODES,
  CIRCLE_FIFTH_LABELS,
  CIRCLE_PRESETS,
  WOLF_FIFTH_INDEX,
  SYNTONIC_COMMA_CENTS,
  PYTHAGOREAN_COMMA_CENTS
} from '../theory/dissonanceAndFifths.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function mkSvg(tag, attrs = {}, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== undefined) el.textContent = text;
  return el;
}

export function renderDissonanceCurveView(slot, curve, copy) {
  const W = 520;
  const H = 200;
  const padL = 34;
  const padR = 14;
  const padT = 22;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (c) => padL + (Math.max(0, Math.min(1200, c)) / 1200) * plotW;
  const yOf = (n) => padT + (1 - Math.max(0, Math.min(1, n))) * plotH;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + W + ' ' + H,
    class: 'micro-dissonance-svg',
    role: 'img',
    'aria-label': copy.dissonanceTitle
  });

  for (let c = 0; c <= 1200; c += 200) {
    const x = xOf(c);
    svg.append(
      mkSvg('line', { x1: x, y1: padT, x2: x, y2: padT + plotH, class: 'diss-grid' }),
      mkSvg('text', { x, y: H - 8, class: 'diss-axis-lbl' }, c + 'c')
    );
  }

  for (const d of curve.degreeScores) {
    const x = xOf(d.cents);
    const y = yOf(d.norm);
    svg.append(
      mkSvg('line', { x1: x, y1: padT, x2: x, y2: padT + plotH, class: 'diss-degree-line' }),
      mkSvg('circle', { cx: x, cy: y, r: 3.2, class: 'diss-degree-dot', 'data-degree-cents': d.cents })
    );
  }

  if (curve.points.length >= 2) {
    const lineParts = curve.points.map((p, idx) => (idx === 0 ? 'M' : 'L') + xOf(p.cents).toFixed(1) + ',' + yOf(p.norm).toFixed(1));
    const lineD = lineParts.join(' ');
    const areaD = lineD + ' L' + xOf(1200).toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' L' + xOf(0).toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' Z';
    svg.append(
      mkSvg('path', { d: areaD, class: 'diss-area' }),
      mkSvg('path', { d: lineD, class: 'diss-curve-path' })
    );
  }

  for (const v of curve.valleys) {
    const x = xOf(v.cents);
    const y = yOf(v.norm);
    svg.append(
      mkSvg('circle', { cx: x, cy: y, r: 3.6, class: 'diss-valley-dot' }),
      mkSvg('text', { x, y: Math.max(12, y - 7), class: 'diss-valley-lbl' }, v.ratioLabel)
    );
  }

  const wrap = mkEl('div', 'diss-wrap');
  const head = mkEl('div', 'diss-meta-row');
  head.append(
    mkEl('strong', '', copy.dissonanceTitle),
    mkEl('span', 'micro-badge', copy.dissonanceMeanLbl + ': ' + Math.round(curve.meanScaleRoughness * 100) + '%')
  );
  const foot = mkEl('p', 'micro-muted diss-caption', copy.dissonanceCaption);
  wrap.append(head, svg, foot);
  slot.replaceChildren(wrap);
}

export function renderCircleOfFifthsView(slot, vm, copy, handlers) {
  const { presetId, analysis } = vm;
  const wrap = mkEl('div', 'fifths-wrap');

  const head = mkEl('div', 'diss-meta-row');
  head.append(
    mkEl('strong', '', copy.fifthsTitle),
    mkEl('span', 'micro-badge' + (analysis.hasWolfWarning ? ' is-warn' : ''), copy.wolfLabel + ': ' + analysis.wolfCents.toFixed(1) + 'c')
  );

  const presetBar = mkEl('div', 'micro-action-strip');
  for (const p of CIRCLE_PRESETS) {
    const b = mkEl('button', 'micro-chip' + (presetId === p.id ? ' is-active' : ''), p.label);
    b.type = 'button';
    b.dataset.fifthsPreset = p.id;
    b.addEventListener('click', () => handlers.onSelectPreset(p.id));
    presetBar.append(b);
  }
  const btnApply = mkEl('button', 'micro-btn is-primary', copy.btnApplyFifths);
  btnApply.type = 'button';
  btnApply.id = 'btn-apply-fifths';
  btnApply.addEventListener('click', () => handlers.onApplyToStage());
  presetBar.append(btnApply);

  const body = mkEl('div', 'fifths-body');

  const size = 216;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 82;
  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + size + ' ' + size,
    class: 'micro-fifths-svg',
    role: 'img',
    'aria-label': copy.fifthsTitle
  });

  for (let i = 0; i < 12; i += 1) {
    const a1 = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const a2 = (((i + 1) % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + Math.cos(a1) * rOuter;
    const y1 = cy + Math.sin(a1) * rOuter;
    const x2 = cx + Math.cos(a2) * rOuter;
    const y2 = cy + Math.sin(a2) * rOuter;
    const isWolf = i === WOLF_FIFTH_INDEX;
    const off = analysis.offsets[i];
    let cls = 'fifths-arc';
    if (isWolf && analysis.hasWolfWarning) cls += ' is-wolf';
    else if (Math.abs(off) < 0.15) cls += ' is-pure';
    else cls += ' is-tempered';
    svg.append(mkSvg('line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1), class: cls }));
  }

  for (let i = 0; i < 12; i += 1) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(ang) * rOuter;
    const y = cy + Math.sin(ang) * rOuter;
    const isRoot = i === 0;
    svg.append(
      mkSvg('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 14, class: 'fifths-node' + (isRoot ? ' is-root' : '') }),
      mkSvg('text', { x: x.toFixed(1), y: (y + 4).toFixed(1), class: 'fifths-node-lbl' }, CIRCLE_NODES[i].label)
    );
  }

  svg.append(
    mkSvg('text', { x: cx, y: cy - 8, class: 'fifths-center-top' }, 'C–E ' + analysis.cMajorThirdCents.toFixed(1) + 'c'),
    mkSvg('text', { x: cx, y: cy + 8, class: 'fifths-center-sub' }, copy.fifthsThirdErrLbl + ': ' + analysis.diatonicAvgThirdErr.toFixed(1) + 'c'),
    mkSvg('text', { x: cx, y: cy + 23, class: 'fifths-center-sub' }, 'G#–Eb ' + analysis.wolfCents.toFixed(1) + 'c')
  );

  const list = mkEl('div', 'fifths-list');
  const qSynt = Number((-SYNTONIC_COMMA_CENTS / 4).toFixed(4));
  const sPyth = Number((-PYTHAGOREAN_COMMA_CENTS / 6).toFixed(4));

  for (let i = 0; i < 12; i += 1) {
    const isWolf = i === WOLF_FIFTH_INDEX;
    const row = mkEl('div', 'fifths-row' + (isWolf ? ' is-wolf-row' : ''));
    const off = analysis.offsets[i];
    const sign = off >= 0 ? '+' : '';
    row.append(
      mkEl('span', 'fifths-pair', CIRCLE_FIFTH_LABELS[i]),
      mkEl('span', 'fifths-val', analysis.fifthSizes[i].toFixed(1) + 'c (' + sign + off.toFixed(1) + ')')
    );

    if (isWolf) {
      row.append(mkEl('span', 'fifths-wolf-tag', copy.fifthsAutoClose));
    } else {
      const ctrls = mkEl('div', 'fifths-ctrls');
      const mkStep = (lbl, fn, title) => {
        const b = mkEl('button', 'fifths-mini-btn', lbl);
        b.type = 'button';
        if (title) b.title = title;
        b.addEventListener('click', fn);
        return b;
      };
      ctrls.append(
        mkStep('-1/4', () => handlers.onSetFifthOffset(i, qSynt), '-1/4 Syntonic Comma'),
        mkStep('-1/6', () => handlers.onSetFifthOffset(i, sPyth), '-1/6 Pythagorean Comma'),
        mkStep('0', () => handlers.onSetFifthOffset(i, 0), 'Pure 3/2 (701.96c)'),
        mkStep('-', () => handlers.onAdjustFifth(i, -0.5), '-0.5c'),
        mkStep('+', () => handlers.onAdjustFifth(i, 0.5), '+0.5c')
      );
      row.append(ctrls);
    }
    list.append(row);
  }

  body.append(svg, list);
  wrap.append(head, presetBar, body);
  slot.replaceChildren(wrap);
}
