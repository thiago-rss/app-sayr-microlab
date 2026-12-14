// @ts-check
/**
 * concertKeyboardView.js — Teclado de Concerto em Luthieria Digital (Sayr MicroLab v4.0.0)
 * Blocos de nogueira, fallboard com filete dourado, feltro carmesim, ebano biselado 100% opaco
 * e medalhoes lapidados rubi/obsidiana/ouro (paridade estetica 1:1 com o Oud Visualizer).
 */
import { getModalityScaleById, getModalityChordById, resolveHighlightPcs, INTERVAL_LABELS_12 } from '../theory/modalityCatalog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

const QWERTY_12 = [
  ['KeyZ', 'Z', 0], ['KeyS', 'S', 1], ['KeyX', 'X', 2], ['KeyD', 'D', 3],
  ['KeyC', 'C', 4], ['KeyV', 'V', 5], ['KeyG', 'G', 6], ['KeyB', 'B', 7],
  ['KeyH', 'H', 8], ['KeyN', 'N', 9], ['KeyJ', 'J', 10], ['KeyM', 'M', 11],
  ['KeyQ', 'Q', 12], ['Digit2', '2', 13], ['KeyW', 'W', 14], ['Digit3', '3', 15],
  ['KeyE', 'E', 16], ['KeyR', 'R', 17], ['Digit5', '5', 18], ['KeyT', 'T', 19],
  ['Digit6', '6', 20], ['KeyY', 'Y', 21], ['Digit7', '7', 22], ['KeyU', 'U', 23]
];

export function getQwertyMidiForCode(code, startMidi) {
  const hit = QWERTY_12.find((x) => x[0] === code);
  return hit ? Math.max(24, Math.min(108, startMidi + Number(hit[2]))) : null;
}

function mkSvg(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function fmtCents(c) {
  const r = Math.round(Number(c) || 0);
  return r === 0 ? '0c' : (r > 0 ? '+' : '') + r + 'c';
}

export function renderConcertKeyboard(container, { state, wolfPcs, onNoteDown, onNoteUp }) {
  if (!container) return;
  const startMidi = Number(state.startMidi) || 48;
  const octaves = Math.max(1, Math.min(3, Math.round((Number(state.keyCount) || 24) / 12)));
  const endMidi = Math.min(127, startMidi + octaves * 12 - 1);
  const rootPc = ((Number(state.rootPc) || 0) % 12 + 12) % 12;
  const table = state.tuningTable || [];
  const labelMode = state.keyLabelMode || 'note_cents';

  let chordPcs = null;
  let scalePcs = null;
  if (state.harmonicChordPcs && state.harmonicChordPcs.size > 0) {
    chordPcs = state.harmonicChordPcs;
  } else if (state.scaleHighlightOn && state.modalityTab === 'chords') {
    chordPcs = resolveHighlightPcs(rootPc, getModalityChordById(state.modalityChordId).steps12);
  } else if (state.scaleHighlightOn) {
    const sc = getModalityScaleById(state.modalityScaleId);
    if (sc.steps12.length < 12) scalePcs = resolveHighlightPcs(rootPc, sc.steps12);
  }

  const hintByMidi = new Map();
  if (state.pcKeyboardEnabled) {
    for (const [, lbl, off] of QWERTY_12) hintByMidi.set(startMidi + Number(off), lbl);
  }

  const whites = [];
  const blacks = [];
  let whiteIdx = 0;
  for (let m = startMidi; m <= endMidi; m += 1) {
    if (BLACK_PCS.has(m % 12)) blacks.push({ midi: m, afterWhiteIdx: whiteIdx });
    else { whites.push({ midi: m, whiteIdx }); whiteIdx += 1; }
  }

  const cheekW = 24;
  const topGuideH = 26;
  const railH = 14;
  const feltH = 6;
  const keyY = topGuideH + railH + feltH;
  const wW = 68, wH = 216, bW = 40, bH = 128;
  const keysW = Math.max(1, whites.length) * wW;
  const totalW = keysW + cheekW * 2;
  const totalH = keyY + wH + 10;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg',
    role: 'group',
    'aria-label': 'Microtonal Concert Keyboard'
  });

  const defs = mkSvg('defs');
  const mkGrad = (id, stops, horiz = false) => {
    const g = mkSvg('linearGradient', { id, x1: 0, y1: 0, x2: horiz ? 1 : 0, y2: horiz ? 0 : 1 });
    for (const [off, col] of stops) g.append(mkSvg('stop', { offset: off, 'stop-color': col }));
    return g;
  };
  defs.append(
    mkGrad('kbIvory', [['0%', '#fcf8ef'], ['72%', '#f3ead9'], ['94%', '#e6d8bf'], ['100%', '#d5c2a1']]),
    mkGrad('kbRootIvory', [['0%', '#fdf6e7'], ['74%', '#f4e6c7'], ['95%', '#e6ce9c'], ['100%', '#d3b374']]),
    mkGrad('kbEbony', [['0%', '#2d2621'], ['14%', '#191512'], ['86%', '#100d0b'], ['100%', '#070605']]),
    mkGrad('kbEbonyTop', [['0%', '#3d342d'], ['24%', '#241e1a'], ['100%', '#15120f']]),
    mkGrad('kbWoodRail', [['0%', '#2d2118'], ['50%', '#1b140f'], ['100%', '#110c09']]),
    mkGrad('kbCheek', [['0%', '#34251a'], ['50%', '#211811'], ['100%', '#130d09']], true),
    mkGrad('kbFelt', [['0%', '#7c1a1e'], ['55%', '#5c1115'], ['100%', '#3b090c']]),
    mkGrad('kbActive', [['0%', '#edd393'], ['60%', '#d6a954'], ['100%', '#b4822c']]),
    mkGrad('kbRuby', [['0%', '#a82b30'], ['55%', '#7a191f'], ['100%', '#4d0f13']]),
    mkGrad('kbObsidian', [['0%', '#2c241e'], ['60%', '#181411'], ['100%', '#0d0a08']])
  );
  svg.append(defs);

  // Linha superior e estrelas-guia
  svg.append(mkSvg('line', {
    x1: cheekW, y1: topGuideH - 8, x2: totalW - cheekW, y2: topGuideH - 8,
    stroke: 'var(--accent-gold, #dfb86c)', 'stroke-opacity': '0.26', 'stroke-width': '1'
  }));
  const addStar = (cx, cy, r, col, op = 0.9) => {
    const ri = r * 0.36;
    const pts = [
      cx + ',' + (cy - r), (cx + ri) + ',' + (cy - ri),
      (cx + r) + ',' + cy, (cx + ri) + ',' + (cy + ri),
      cx + ',' + (cy + r), (cx - ri) + ',' + (cy + ri),
      (cx - r) + ',' + cy, (cx - ri) + ',' + (cy - ri)
    ].join(' ');
    svg.append(mkSvg('polygon', { points: pts, fill: col, opacity: op }));
  };

  // Chassi artesanal: fallboard + cheekblocks + filete em latao + feltro carmesim
  svg.append(
    mkSvg('rect', {
      x: 0, y: topGuideH, width: totalW, height: railH + feltH + wH + 8, rx: 10,
      fill: 'url(#kbWoodRail)', stroke: 'var(--accent-gold, #dfb86c)', 'stroke-opacity': '0.28', 'stroke-width': '1.2'
    }),
    mkSvg('rect', { x: 2, y: topGuideH + 2, width: cheekW - 4, height: railH + feltH + wH + 4, rx: 7, fill: 'url(#kbCheek)' }),
    mkSvg('rect', { x: totalW - cheekW + 2, y: topGuideH + 2, width: cheekW - 4, height: railH + feltH + wH + 4, rx: 7, fill: 'url(#kbCheek)' }),
    mkSvg('line', {
      x1: cheekW - 2, y1: topGuideH + railH - 2, x2: totalW - cheekW + 2, y2: topGuideH + railH - 2,
      stroke: 'var(--accent-gold, #dfb86c)', 'stroke-opacity': '0.52', 'stroke-width': '1.2'
    }),
    mkSvg('rect', { x: cheekW, y: topGuideH + railH, width: keysW, height: feltH, fill: 'url(#kbFelt)' })
  );

  const mainLabel = (info, pc, isBlack) => {
    if (labelMode === 'clean') return '';
    if (labelMode === 'interval') return INTERVAL_LABELS_12[((pc - rootPc) % 12 + 12) % 12] || '';
    const raw = info ? info.noteName : '';
    return isBlack ? raw.replace(/\d+$/, '') : raw;
  };
  const subLabel = (info) => {
    if (labelMode === 'clean' || labelMode === 'note') return '';
    if (labelMode === 'hz') return info?.freqHz ? Math.round(info.freqHz) + '' : '';
    return info?.mapped ? fmtCents(info.centsFrom12Tet) : 'x';
  };

  const bindKey = (rect, midi) => {
    rect.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (rect.setPointerCapture) { try { rect.setPointerCapture(ev.pointerId); } catch {} }
      onNoteDown(midi);
    });
    const up = () => onNoteUp(midi);
    rect.addEventListener('pointerup', up);
    rect.addEventListener('pointercancel', up);
  };

  const addMedallion = ({ cx, cy, r, isRoot, isChord, isBlack, txt }) => {
    const g = mkSvg('g', {
      class: 'kb-medallion' + (isRoot ? ' is-root' : '') + (isChord ? ' is-chord' : '') + (isBlack ? ' is-black' : ''),
      'pointer-events': 'none'
    });
    const gold = 'var(--accent-gold, #dfb86c)';
    if (isRoot) {
      g.append(mkSvg('circle', { cx, cy, r: r + 3.6, fill: 'none', stroke: gold, 'stroke-opacity': '0.44', 'stroke-width': '1', 'stroke-dasharray': '2.2 2.4' }));
      const oct = [];
      for (let i = 0; i < 8; i += 1) {
        const ang = (Math.PI / 8) + (i * Math.PI / 4);
        oct.push((cx + Math.cos(ang) * (r + 1)).toFixed(1) + ',' + (cy + Math.sin(ang) * (r + 1)).toFixed(1));
      }
      g.append(mkSvg('polygon', { points: oct.join(' '), fill: 'url(#kbRuby)', stroke: gold, 'stroke-width': '1.6' }));
    } else if (isChord) {
      g.append(mkSvg('circle', { cx, cy, r: r + 2.6, fill: 'none', stroke: gold, 'stroke-opacity': '0.52', 'stroke-width': '1' }));
      g.append(mkSvg('circle', { cx, cy, r, fill: 'url(#kbActive)', stroke: '#fdf6e3', 'stroke-width': '1.3' }));
    } else {
      g.append(mkSvg('circle', { cx, cy, r: r + 2.6, fill: 'none', stroke: gold, 'stroke-opacity': '0.32', 'stroke-width': '0.9', 'stroke-dasharray': '2 2.4' }));
      g.append(mkSvg('circle', { cx, cy, r, fill: 'url(#kbObsidian)', stroke: gold, 'stroke-width': '1.4' }));
    }
    if (txt) {
      const t = mkSvg('text', {
        x: cx,
        y: cy + (isBlack ? 3.5 : 4.2),
        class: 'kb-lbl-main is-med' + (isChord ? ' is-chord-ink' : '') + (isBlack ? ' is-black' : '')
      });
      t.textContent = txt;
      g.append(t);
    }
    svg.append(g);
  };

  for (const w of whites) {
    const info = table[w.midi];
    const pc = w.midi % 12;
    const x = cheekW + w.whiteIdx * wW;
    const cx = x + wW / 2;
    const isRoot = pc === rootPc;
    const isChord = Boolean(chordPcs && chordPcs.has(pc));
    const isScale = Boolean(!chordPcs && scalePcs && scalePcs.has(pc));
    const showMed = isRoot || isChord || isScale;

    if (isRoot) addStar(cx, 12, 6.2, 'var(--accent-gold, #dfb86c)', 0.95);
    else if (pc === 0) addStar(cx, 12, 4.2, 'var(--accent-gold, #dfb86c)', 0.45);
    else if (wolfPcs && wolfPcs.has(pc)) addStar(cx, 12, 5.2, '#e07a5f', 0.9);

    const cls = ['kb-key-white'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(w.midi)) cls.push('is-active');
    const rect = mkSvg('rect', { x: x + 0.8, y: keyY, width: wW - 1.6, height: wH, rx: 4, class: cls.join(' ') });
    rect.dataset.midi = String(w.midi);
    bindKey(rect, w.midi);
    svg.append(rect);

    svg.append(mkSvg('rect', { x: x + 1, y: keyY, width: wW - 2, height: 5, fill: 'rgba(20,10,6,0.22)', 'pointer-events': 'none' }));

    const txt = mainLabel(info, pc, false);
    if (showMed) {
      addMedallion({ cx, cy: keyY + 150, r: 16.5, isRoot, isChord, isBlack: false, txt });
    } else if (txt) {
      const t = mkSvg('text', { x: cx, y: keyY + 168, class: 'kb-lbl-main is-quiet' });
      t.textContent = txt;
      svg.append(t);
    }

    const sub = subLabel(info);
    if (sub) {
      const cVal = info ? info.centsFrom12Tet : 0;
      const t = mkSvg('text', {
        x: cx,
        y: keyY + 193,
        class: 'kb-lbl-sub' + (Math.abs(cVal) >= 12 ? ' is-inflected' : '')
      });
      t.textContent = sub;
      svg.append(t);
    }

    const hint = hintByMidi.get(w.midi);
    if (hint) {
      const h = mkSvg('text', { x: cx, y: keyY + 209, class: 'kb-lbl-hint' });
      h.textContent = hint;
      svg.append(h);
    }
  }

  for (const b of blacks) {
    const info = table[b.midi];
    const pc = b.midi % 12;
    const cx = cheekW + b.afterWhiteIdx * wW;
    const x = cx - bW / 2;
    const isRoot = pc === rootPc;
    const isChord = Boolean(chordPcs && chordPcs.has(pc));
    const isScale = Boolean(!chordPcs && scalePcs && scalePcs.has(pc));
    const showMed = isRoot || isChord || isScale;

    if (isRoot) addStar(cx, 12, 6.2, 'var(--accent-gold, #dfb86c)', 0.95);
    else if (wolfPcs && wolfPcs.has(pc)) addStar(cx, 12, 5.2, '#e07a5f', 0.9);

    svg.append(mkSvg('rect', { x: x + 3, y: keyY + 2, width: bW, height: bH + 3, rx: 4, fill: 'rgba(0,0,0,0.34)', 'pointer-events': 'none' }));

    const cls = ['kb-key-black'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(b.midi)) cls.push('is-active');
    const rect = mkSvg('rect', { x, y: keyY, width: bW, height: bH, rx: 4, class: cls.join(' ') });
    rect.dataset.midi = String(b.midi);
    bindKey(rect, b.midi);
    svg.append(rect);

    svg.append(mkSvg('rect', {
      x: x + 4.5, y: keyY + 3, width: bW - 9, height: bH - 18, rx: 2.5,
      fill: 'url(#kbEbonyTop)', stroke: 'rgba(255,245,224,0.12)', 'stroke-width': '0.8', 'pointer-events': 'none'
    }));

    const txtB = mainLabel(info, pc, true);
    if (showMed) {
      addMedallion({ cx, cy: keyY + 70, r: 12.8, isRoot, isChord, isBlack: true, txt: txtB });
    } else if (txtB) {
      const t = mkSvg('text', { x: cx, y: keyY + 90, class: 'kb-lbl-main is-quiet is-black' });
      t.textContent = txtB;
      svg.append(t);
    }

    const subB = subLabel(info);
    if (subB) {
      const t = mkSvg('text', { x: cx, y: keyY + 109, class: 'kb-lbl-sub is-black' });
      t.textContent = subB;
      svg.append(t);
    }

    const hintB = hintByMidi.get(b.midi);
    if (hintB) {
      const h = mkSvg('text', { x: cx, y: keyY + 18, class: 'kb-lbl-hint is-black' });
      h.textContent = hintB;
      svg.append(h);
    }
  }

  container.replaceChildren(svg);
}

export function syncActiveKeyboardKeys(container, activeMidis) {
  if (!container) return;
  container.querySelectorAll('rect[data-midi]').forEach((r) => {
    const m = Number(r.getAttribute('data-midi'));
    r.classList.toggle('is-active', activeMidis.has(m));
  });
}
