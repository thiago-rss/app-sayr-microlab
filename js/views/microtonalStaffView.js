// @ts-check
/**
 * microtonalStaffView.js — Grande Pauta Microtonal 24-TET (Claves de Sol + Fa em SVG Puro)
 * Sayr MicroLab v4.7.0 · 100% DOM API (zero innerHTML, zero emojis, altura fixa 0px shift)
 */
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';
import { getModalityScaleById, buildScalePlaybackMidis } from '../theory/modalityCatalog.js';
import { buildChordVoicing } from '../theory/chordBuilderEngine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PC_TO_DIATONIC = Object.freeze([
  { step: 0, acc: '' },
  { step: 0, acc: 'sharp' },
  { step: 1, acc: '' },
  { step: 2, acc: 'flat' },
  { step: 2, acc: '' },
  { step: 3, acc: '' },
  { step: 3, acc: 'sharp' },
  { step: 4, acc: '' },
  { step: 5, acc: 'flat' },
  { step: 5, acc: '' },
  { step: 6, acc: 'flat' },
  { step: 6, acc: '' }
]);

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

function classifyAccidental(baseAcc, centsFrom12Tet) {
  const c = Number(centsFrom12Tet) || 0;
  if (c <= -32 && c >= -72) {
    if (baseAcc === 'sharp') return 'half-sharp';
    return 'half-flat';
  }
  if (c >= 32 && c <= 72) {
    if (baseAcc === 'flat') return 'half-flat';
    return 'half-sharp';
  }
  return baseAcc;
}

function drawTrebleClefVector(g, x, yTop) {
  const clef = mkSvg('g', { transform: 'translate(' + x + ' ' + yTop + ')', stroke: 'var(--accent-gold)', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  clef.append(
    mkSvg('path', { d: 'M12 40 C4 38 2 29 7 24 C12 19 20 22 20 29 C20 35 13 38 9 34 C6 30 8 24 12 18 C16 11 17 4 13 -5 C10 -9 7 -5 8 3 L13 44 C13 49 9 52 5 49', 'stroke-width': '1.9' }),
    mkSvg('circle', { cx: 6, cy: 49, r: 1.8, fill: 'var(--accent-gold)', stroke: 'none' })
  );
  g.append(clef);
}

function drawBassClefVector(g, x, yTop) {
  const clef = mkSvg('g', { transform: 'translate(' + x + ' ' + yTop + ')', stroke: 'var(--accent-gold)', fill: 'none', 'stroke-linecap': 'round' });
  clef.append(
    mkSvg('path', { d: 'M5 10 C5 3 15 2 18 9 C21 17 14 27 4 33', 'stroke-width': '2.1' }),
    mkSvg('circle', { cx: 6.5, cy: 10, r: 2.3, fill: 'var(--accent-gold)', stroke: 'none' }),
    mkSvg('circle', { cx: 23.5, cy: 6.5, r: 1.5, fill: 'var(--accent-gold)', stroke: 'none' }),
    mkSvg('circle', { cx: 23.5, cy: 14.5, r: 1.5, fill: 'var(--accent-gold)', stroke: 'none' })
  );
  g.append(clef);
}

function drawAccidentalVector(svg, kind, x, y, col) {
  if (!kind) return;
  const g = mkSvg('g', { stroke: col, fill: 'none', 'stroke-width': '1.35', 'stroke-linecap': 'round', class: 'staff-acc is-' + kind });
  if (kind === 'sharp') {
    g.append(
      mkSvg('line', { x1: x - 2.2, y1: y - 7, x2: x - 2.2, y2: y + 7 }),
      mkSvg('line', { x1: x + 2.2, y1: y - 8, x2: x + 2.2, y2: y + 6 }),
      mkSvg('line', { x1: x - 5, y1: y - 2, x2: x + 5, y2: y - 4 }),
      mkSvg('line', { x1: x - 5, y1: y + 4, x2: x + 5, y2: y + 2 })
    );
  } else if (kind === 'flat') {
    g.append(
      mkSvg('line', { x1: x - 2.5, y1: y - 11, x2: x - 2.5, y2: y + 4 }),
      mkSvg('path', { d: 'M ' + (x - 2.5) + ' ' + (y - 1) + ' C ' + (x + 4.5) + ' ' + (y - 4) + ' ' + (x + 4.5) + ' ' + (y + 3) + ' ' + (x - 2.5) + ' ' + (y + 4) })
    );
  } else if (kind === 'half-flat') {
    g.append(
      mkSvg('line', { x1: x + 2.5, y1: y - 11, x2: x + 2.5, y2: y + 4 }),
      mkSvg('path', { d: 'M ' + (x + 2.5) + ' ' + (y - 1) + ' C ' + (x - 4.5) + ' ' + (y - 4) + ' ' + (x - 4.5) + ' ' + (y + 3) + ' ' + (x + 2.5) + ' ' + (y + 4) }),
      mkSvg('line', { x1: x - 3.5, y1: y - 6, x2: x + 4.5, y2: y - 9, 'stroke-width': '1.1' })
    );
  } else if (kind === 'half-sharp') {
    g.append(
      mkSvg('line', { x1: x, y1: y - 8, x2: x, y2: y + 8 }),
      mkSvg('line', { x1: x - 4.5, y1: y - 2, x2: x + 4.5, y2: y - 4 }),
      mkSvg('line', { x1: x - 4.5, y1: y + 4, x2: x + 4.5, y2: y + 2 })
    );
  }
  svg.append(g);
}

function collectStaffNotes(state) {
  const liveMidis = Array.from(state.activeMidis || []).sort((a, b) => a - b);
  const liveMicro = Array.from((state.activeMicroNotes || new Map()).values()).sort((a, b) => a.freqHz - b.freqHz);
  const a4 = Number(state.a4Hz) || 440;

  if (liveMicro.length > 0) {
    return {
      isLive: true,
      mode: 'live',
      items: liveMicro.slice(0, 10).map((n) => ({
        midi: Number.isFinite(n.midi) ? n.midi : Math.round(69 + 12 * Math.log2(Math.max(20, Number(n.freqHz) || 261.63) / a4)),
        noteName: n.noteName || '',
        centsFrom12Tet: n.centsFrom12Tet || 0,
        freqHz: n.freqHz,
        isRoot: false,
        isLive: true
      }))
    };
  }
  if (liveMidis.length > 0) {
    return {
      isLive: true,
      mode: 'live',
      items: liveMidis.slice(0, 10).map((m) => {
        const e = state.tuningTable?.[m];
        return {
          midi: m,
          noteName: e?.noteName || (NOTE_NAMES_12[m % 12] + (Math.floor(m / 12) - 1)),
          centsFrom12Tet: e?.centsFrom12Tet || 0,
          freqHz: e?.freqHz || 0,
          isRoot: (m % 12) === state.rootPc,
          isLive: true
        };
      })
    };
  }

  if (state.modalityTab === 'chords' || (state.harmonicChordPcs && state.harmonicChordPcs.size > 0) || (state.customBuilderPcs && state.customBuilderPcs.length >= 2)) {
    const customPcs = state.customBuilderPcs && state.customBuilderPcs.length >= 2
      ? state.customBuilderPcs
      : (state.harmonicChordPcs && state.harmonicChordPcs.size > 0 ? Array.from(state.harmonicChordPcs) : null);
    const v = buildChordVoicing({
      rootPc: state.rootPc,
      chordId: state.modalityChordId,
      customPcs,
      inversion: state.chordInversion || 'root',
      baseMidi: Math.max(48, state.startMidi || 48),
      tuningTable: state.tuningTable
    });
    return {
      isLive: false,
      mode: 'chord',
      items: v.notes.map((n, idx) => ({
        midi: n.midi,
        noteName: n.noteName,
        centsFrom12Tet: n.centsFrom12Tet || 0,
        freqHz: n.freqHz,
        isRoot: idx === 0 || (n.midi % 12) === state.rootPc,
        isLive: false
      }))
    };
  }

  const sc = getModalityScaleById(state.modalityScaleId);
  const midis = buildScalePlaybackMidis({
    startMidi: Math.max(48, Math.min(60, state.startMidi || 48)),
    rootPc: state.rootPc,
    scaleId: sc.id,
    tuningTable: state.tuningTable
  });
  return {
    isLive: false,
    mode: 'scale',
    items: midis.slice(0, 13).map((m) => {
      const e = state.tuningTable?.[m];
      return {
        midi: m,
        noteName: e?.noteName || (NOTE_NAMES_12[m % 12] + (Math.floor(m / 12) - 1)),
        centsFrom12Tet: e?.centsFrom12Tet || 0,
        freqHz: e?.freqHz || 0,
        isRoot: (m % 12) === state.rootPc,
        isLive: false
      };
    })
  };
}

function buildStaffSvg(state, payload, onAuditionMidi) {
  const W = 980, H = 152;
  const trebleTop = 28;
  const bassTop = 92;
  const lineGap = 8;
  const halfStep = 4;
  const leftX = 34;
  const rightX = W - 26;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + W + ' ' + H,
    class: 'micro-staff-svg',
    id: 'micro-staff-svg',
    role: 'img',
    'aria-label': 'Microtonal 24-TET Grand Staff'
  });

  svg.append(
    mkSvg('line', { x1: leftX, y1: trebleTop, x2: leftX, y2: bassTop + lineGap * 4, stroke: 'var(--accent-gold)', 'stroke-width': '1.6', 'stroke-opacity': '0.62' }),
    mkSvg('path', {
      d: 'M ' + (leftX - 5) + ' ' + trebleTop + ' C ' + (leftX - 14) + ' ' + (trebleTop + 26) + ', ' + (leftX - 10) + ' ' + (trebleTop + 42) + ', ' + (leftX - 16) + ' ' + ((trebleTop + bassTop + 32) / 2) + ' C ' + (leftX - 10) + ' ' + (bassTop - 10) + ', ' + (leftX - 14) + ' ' + (bassTop + 14) + ', ' + (leftX - 5) + ' ' + (bassTop + lineGap * 4),
      fill: 'none', stroke: 'var(--accent-gold)', 'stroke-width': '1.5', 'stroke-opacity': '0.72'
    })
  );

  for (let i = 0; i < 5; i += 1) {
    svg.append(
      mkSvg('line', { x1: leftX, y1: trebleTop + i * lineGap, x2: rightX, y2: trebleTop + i * lineGap, stroke: 'var(--hairline)', 'stroke-width': '1', class: 'staff-line' }),
      mkSvg('line', { x1: leftX, y1: bassTop + i * lineGap, x2: rightX, y2: bassTop + i * lineGap, stroke: 'var(--hairline)', 'stroke-width': '1', class: 'staff-line' })
    );
  }
  svg.append(
    mkSvg('line', { x1: rightX - 5, y1: trebleTop, x2: rightX - 5, y2: bassTop + lineGap * 4, stroke: 'var(--hairline)', 'stroke-width': '1' }),
    mkSvg('line', { x1: rightX, y1: trebleTop, x2: rightX, y2: bassTop + lineGap * 4, stroke: 'var(--accent-gold)', 'stroke-width': '2', 'stroke-opacity': '0.55' })
  );

  drawTrebleClefVector(svg, leftX + 8, trebleTop - 2);
  drawBassClefVector(svg, leftX + 10, bassTop + 1);

  const items = payload.items || [];
  const startX = leftX + 76;
  const usableW = rightX - startX - 36;
  const count = Math.max(1, items.length);
  const stepX = count > 1 ? Math.min(68, usableW / (count - 1)) : 0;
  const offsetX = count > 1 ? (usableW - stepX * (count - 1)) / 2 : usableW / 2;

  items.forEach((it, idx) => {
    const midi = Math.max(28, Math.min(96, Math.round(Number(it.midi) || 60)));
    const oct = Math.floor(midi / 12) - 1;
    const pc = ((midi % 12) + 12) % 12;
    const map = PC_TO_DIATONIC[pc];
    const absDia = oct * 7 + map.step;

    const isTreble = midi >= 60;
    const y = isTreble
      ? (trebleTop + 32 - (absDia - 30) * halfStep)
      : (bassTop + 32 - (absDia - 18) * halfStep);
    const x = startX + offsetX + idx * stepX;

    if (isTreble) {
      if (y >= trebleTop + 40) {
        for (let ly = trebleTop + 40; ly <= y + 1; ly += lineGap) {
          svg.append(mkSvg('line', { x1: x - 11, y1: ly, x2: x + 11, y2: ly, stroke: 'var(--text-muted)', 'stroke-width': '1' }));
        }
      } else if (y <= trebleTop - 8) {
        for (let ly = trebleTop - 8; ly >= y - 1; ly -= lineGap) {
          svg.append(mkSvg('line', { x1: x - 11, y1: ly, x2: x + 11, y2: ly, stroke: 'var(--text-muted)', 'stroke-width': '1' }));
        }
      }
    } else {
      if (y <= bassTop - 8) {
        for (let ly = bassTop - 8; ly >= y - 1; ly -= lineGap) {
          svg.append(mkSvg('line', { x1: x - 11, y1: ly, x2: x + 11, y2: ly, stroke: 'var(--text-muted)', 'stroke-width': '1' }));
        }
      } else if (y >= bassTop + 40) {
        for (let ly = bassTop + 40; ly <= y + 1; ly += lineGap) {
          svg.append(mkSvg('line', { x1: x - 11, y1: ly, x2: x + 11, y2: ly, stroke: 'var(--text-muted)', 'stroke-width': '1' }));
        }
      }
    }

    const acc = classifyAccidental(map.acc, it.centsFrom12Tet);
    const isMicroAcc = acc === 'half-flat' || acc === 'half-sharp';
    const noteCol = it.isLive
      ? 'var(--accent-gold)'
      : it.isRoot
        ? '#c93b42'
        : isMicroAcc
          ? 'var(--accent-micro)'
          : 'var(--text-primary)';

    if (acc) drawAccidentalVector(svg, acc, x - 13, y, isMicroAcc ? 'var(--accent-micro)' : noteCol);

    const gNote = mkSvg('g', { class: 'staff-note-head' + (it.isLive ? ' is-live' : '') + (it.isRoot ? ' is-root' : '') });
    gNote.append(
      mkSvg('ellipse', { cx: x, cy: y, rx: 5.8, ry: 4.1, transform: 'rotate(-18 ' + x + ' ' + y + ')', fill: noteCol, stroke: 'var(--bg-primary)', 'stroke-width': '0.9' })
    );
    const stemUp = isTreble ? y >= trebleTop + 16 : y >= bassTop + 16;
    const stemX = stemUp ? x + 5 : x - 5;
    const stemY2 = stemUp ? y - 24 : y + 24;
    gNote.append(mkSvg('line', { x1: stemX, y1: y, x2: stemX, y2: stemY2, stroke: noteCol, 'stroke-width': '1.25' }));

    const lbl = mkSvg('text', { x, y: isTreble ? 14 : H - 5, class: 'staff-note-lbl' + (isMicroAcc ? ' is-micro' : '') });
    const cRound = Math.round(Number(it.centsFrom12Tet) || 0);
    const cStr = cRound === 0 ? '' : (' ' + (cRound > 0 ? '+' : '') + cRound + 'c');
    lbl.textContent = (it.noteName || '') + cStr;
    gNote.append(lbl);

    if (typeof onAuditionMidi === 'function') {
      gNote.addEventListener('click', () => onAuditionMidi(midi));
    }
    svg.append(gNote);
  });

  return svg;
}

export function renderMicrotonalStaffDock(container, { state, setState, actions }) {
  if (!container) return;
  const visible = Boolean(state.showStaff);
  container.hidden = !visible;
  if (!visible) return;

  const isPt = state.lang === 'pt';
  const payload = collectStaffNotes(state);

  const frag = document.createDocumentFragment();
  const head = el('div', 'staff-dock-head');
  const badge = el('span', 'qwerty-leg-badge', payload.isLive ? (isPt ? 'PAUTA AO VIVO' : 'LIVE STAFF') : (isPt ? 'PAUTA 24-TET' : '24-TET STAFF'));
  const sub = el('span', 'staff-dock-sub', payload.mode === 'live'
    ? (isPt ? 'Notas tocadas em tempo real' : 'Live played notes')
    : payload.mode === 'chord'
      ? (isPt ? 'Voicing / Acorde ativo (clique nas notas para ouvir)' : 'Active voicing / chord (click notes to audition)')
      : (isPt ? 'Escala / Maqam ativo (acidentes de quarto de tom automaticos)' : 'Active scale / Maqam (automatic quarter-tone accidentals)'));
  const closeBtn = el('button', 'qwerty-leg-close', isPt ? 'Ocultar' : 'Hide');
  closeBtn.id = 'btn-hide-staff-dock';
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => setState({ showStaff: false }));

  const left = el('div', 'qwerty-leg-title-wrap');
  left.append(badge, sub);
  head.append(left, closeBtn);

  const svgWrap = el('div', 'staff-svg-wrap');
  svgWrap.id = 'staff-svg-wrap';
  svgWrap.append(buildStaffSvg(state, payload, (m) => actions?.auditionSingleMidi?.(m)));

  frag.append(head, svgWrap);
  container.replaceChildren(frag);
}

export function syncLiveStaffNotes(container, state, actions) {
  if (!container || container.hidden) return;
  const svgWrap = container.querySelector('#staff-svg-wrap');
  if (!svgWrap) return;
  const payload = collectStaffNotes(state);
  svgWrap.replaceChildren(buildStaffSvg(state, payload, (m) => actions?.auditionSingleMidi?.(m)));
}
