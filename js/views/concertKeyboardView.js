// @ts-check
/**
 * concertKeyboardView.js — Teclado de Concerto em Luthieria Digital (12-TET · 24-TET · 32-TET)
 * Sayr MicroLab v4.3.0 · 100% DOM API (zero innerHTML, zero emojis, ebano 100% opaco)
 */
import { getModalityScaleById, getModalityChordById, resolveHighlightPcs, INTERVAL_LABELS_12 } from '../theory/modalityCatalog.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

const QUARTER_NAMES_24 = Object.freeze([
  'C', 'C½#', 'C#', 'D½b', 'D', 'D½#', 'Eb', 'E½b', 'E', 'E½#', 'F', 'F½#',
  'F#', 'G½b', 'G', 'G½#', 'Ab', 'A½b', 'A', 'A½#', 'Bb', 'B½b', 'B', 'B½#'
]);

const QWERTY_24_CODES = Object.freeze([
  ['KeyZ', 'Z'], ['KeyS', 'S'], ['KeyX', 'X'], ['KeyD', 'D'],
  ['KeyC', 'C'], ['KeyV', 'V'], ['KeyG', 'G'], ['KeyB', 'B'],
  ['KeyH', 'H'], ['KeyN', 'N'], ['KeyJ', 'J'], ['KeyM', 'M'],
  ['KeyQ', 'Q'], ['Digit2', '2'], ['KeyW', 'W'], ['Digit3', '3'],
  ['KeyE', 'E'], ['KeyR', 'R'], ['Digit5', '5'], ['KeyT', 'T'],
  ['Digit6', '6'], ['KeyY', 'Y'], ['Digit7', '7'], ['KeyU', 'U']
]);

export function resolveEffectiveKeyboardModel(state) {
  const pref = state?.keyboardModel || 'auto';
  if (pref === 'piano12' || pref === 'tet24' || pref === 'tet32') return pref;
  if (state?.compareEqual12Tet) return 'piano12';
  const sclDeg = Number(state?.customScl?.degreeCount || 0);
  const edoN = Number(state?.customEdoN || 0);
  if (sclDeg === 32 || edoN === 32) return 'tet32';
  if (sclDeg === 24 || edoN === 24 || state?.temperamentId === 'arabic_24tet') return 'tet24';
  const sc = getModalityScaleById(state?.modalityScaleId);
  if (sc && sc.family === 'maqam' && sc.orientalCents && Object.keys(sc.orientalCents).length > 0) return 'tet24';
  return 'piano12';
}

export function getQwertyPayloadForCode(code, state) {
  const idx = QWERTY_24_CODES.findIndex((x) => x[0] === code);
  if (idx < 0) return null;
  const startMidi = Number(state.startMidi) || 48;
  const model = resolveEffectiveKeyboardModel(state);
  if (model === 'piano12') {
    const midi = Math.max(24, Math.min(108, startMidi + idx));
    const entry = state.tuningTable?.[midi];
    if (!entry || !entry.mapped) return null;
    return {
      model: 'piano12',
      midi,
      voiceKey: midi,
      stepKey: '',
      freqHz: entry.freqHz,
      noteName: entry.noteName,
      centsFrom12Tet: entry.centsFrom12Tet
    };
  }
  const stepsPerOct = model === 'tet32' ? 32 : 24;
  return buildMicroStepPayload(idx, stepsPerOct, state);
}

export function buildMicroStepPayload(stepIdx, stepsPerOct, state) {
  const startMidi = Number(state.startMidi) || 48;
  const a4Hz = Number(state.a4Hz) || 440;
  const ft = Number(state.fineTuneCents) || 0;
  const stepCents = 1200 / stepsPerOct;
  const centsFromStart = stepIdx * stepCents;
  const startHz = a4Hz * Math.pow(2, (startMidi - 69) / 12) * Math.pow(2, ft / 1200);
  const freqHz = Number((startHz * Math.pow(2, centsFromStart / 1200)).toFixed(4));
  const exactMidi = startMidi + centsFromStart / 100;
  const nearestMidi = Math.max(0, Math.min(127, Math.round(exactMidi)));
  const eqNearestHz = a4Hz * Math.pow(2, (nearestMidi - 69) / 12);
  const centsFrom12Tet = Number((1200 * Math.log2(freqHz / eqNearestHz)).toFixed(1));
  const voiceKey = Number(exactMidi.toFixed(3));
  const octNum = Math.floor(nearestMidi / 12) - 1;
  const modStep = ((stepIdx % stepsPerOct) + stepsPerOct) % stepsPerOct;
  const noteName = stepsPerOct === 24
    ? (QUARTER_NAMES_24[modStep] + octNum)
    : ('32#' + modStep);
  return {
    model: stepsPerOct === 32 ? 'tet32' : 'tet24',
    midi: nearestMidi,
    voiceKey,
    stepKey: stepsPerOct + ':' + stepIdx,
    stepIndex: stepIdx,
    modStep,
    freqHz,
    noteName,
    centsFrom12Tet
  };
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

function buildSharedDefs() {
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
    mkGrad('kbQuarterGrad', [['0%', '#62472b'], ['20%', '#49331d'], ['86%', '#322212'], ['100%', '#20150a']]),
    mkGrad('kbQuarterTop', [['0%', '#7a5937'], ['26%', '#5a4024'], ['100%', '#3c2a17']]),
    mkGrad('kbWoodRail', [['0%', '#2d2118'], ['50%', '#1b140f'], ['100%', '#110c09']]),
    mkGrad('kbCheek', [['0%', '#34251a'], ['50%', '#211811'], ['100%', '#130d09']], true),
    mkGrad('kbFelt', [['0%', '#7c1a1e'], ['55%', '#5c1115'], ['100%', '#3b090c']]),
    mkGrad('kbActive', [['0%', '#edd393'], ['60%', '#d6a954'], ['100%', '#b4822c']]),
    mkGrad('kbRuby', [['0%', '#a82b30'], ['55%', '#7a191f'], ['100%', '#4d0f13']]),
    mkGrad('kbObsidian', [['0%', '#2c241e'], ['60%', '#181411'], ['100%', '#0d0a08']])
  );
  return defs;
}

function appendConcertChassis(svg, totalW, keysW, cheekW, topGuideH, railH, feltH, wH) {
  svg.append(
    mkSvg('line', {
      x1: cheekW, y1: topGuideH - 8, x2: totalW - cheekW, y2: topGuideH - 8,
      stroke: 'var(--accent-gold, #dfb86c)', 'stroke-opacity': '0.26', 'stroke-width': '1'
    }),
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
}

function appendStar(svg, cx, cy, r, col, op = 0.9) {
  const ri = r * 0.36;
  const pts = [
    cx + ',' + (cy - r), (cx + ri) + ',' + (cy - ri),
    (cx + r) + ',' + cy, (cx + ri) + ',' + (cy + ri),
    cx + ',' + (cy + r), (cx - ri) + ',' + (cy + ri),
    (cx - r) + ',' + cy, (cx - ri) + ',' + (cy - ri)
  ].join(' ');
  svg.append(mkSvg('polygon', { points: pts, fill: col, opacity: op }));
}

function appendMedallion(svg, { cx, cy, r, isRoot, isChord, isBlack, txt }) {
  const g = mkSvg('g', {
    class: 'kb-medallion' + (isRoot ? ' is-root' : '') + (isChord ? ' is-chord' : '') + (isBlack ? ' is-black' : ''),
    'pointer-events': 'none'
  });
  const gold = 'var(--accent-gold, #dfb86c)';
  if (isRoot) {
    g.append(mkSvg('circle', { cx, cy, r: r + 3.4, fill: 'none', stroke: gold, 'stroke-opacity': '0.44', 'stroke-width': '1', 'stroke-dasharray': '2.2 2.4' }));
    const oct = [];
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI / 8) + (i * Math.PI / 4);
      oct.push((cx + Math.cos(ang) * (r + 1)).toFixed(1) + ',' + (cy + Math.sin(ang) * (r + 1)).toFixed(1));
    }
    g.append(mkSvg('polygon', { points: oct.join(' '), fill: 'url(#kbRuby)', stroke: gold, 'stroke-width': '1.6' }));
  } else if (isChord) {
    g.append(mkSvg('circle', { cx, cy, r: r + 2.4, fill: 'none', stroke: gold, 'stroke-opacity': '0.52', 'stroke-width': '1' }));
    g.append(mkSvg('circle', { cx, cy, r, fill: 'url(#kbActive)', stroke: '#fdf6e3', 'stroke-width': '1.3' }));
  } else {
    g.append(mkSvg('circle', { cx, cy, r: r + 2.4, fill: 'none', stroke: gold, 'stroke-opacity': '0.32', 'stroke-width': '0.9', 'stroke-dasharray': '2 2.4' }));
    g.append(mkSvg('circle', { cx, cy, r, fill: 'url(#kbObsidian)', stroke: gold, 'stroke-width': '1.4' }));
  }
  if (txt) {
    const t = mkSvg('text', {
      x: cx,
      y: cy + (isBlack ? 3.2 : 4),
      class: 'kb-lbl-main is-med' + (isChord ? ' is-chord-ink' : '') + (isBlack ? ' is-black' : '')
    });
    t.textContent = txt;
    g.append(t);
  }
  svg.append(g);
}

function bindPointerPayload(rect, payload, onNoteDown, onNoteUp) {
  rect.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    if (rect.setPointerCapture) { try { rect.setPointerCapture(ev.pointerId); } catch {} }
    onNoteDown(payload);
  });
  const up = () => onNoteUp(payload);
  rect.addEventListener('pointerup', up);
  rect.addEventListener('pointercancel', up);
}

function resolveScale24Steps(state) {
  const rootPc = ((Number(state.rootPc) || 0) % 12 + 12) % 12;
  const rootQ = rootPc * 2;
  const set = new Set();
  if (state.harmonicChordPcs && state.harmonicChordPcs.size > 0) {
    for (const pc of state.harmonicChordPcs) set.add((pc * 2) % 24);
    return { isChord: true, rootQ, steps24: set };
  }
  if (!state.scaleHighlightOn) return { isChord: false, rootQ, steps24: null };
  if (state.modalityTab === 'chords') {
    const ch = getModalityChordById(state.modalityChordId);
    for (const st of ch.steps12) {
      const offCents = ch.orientalCents?.[st] || 0;
      const q = ((rootQ + st * 2 + Math.round(offCents / 50)) % 24 + 24) % 24;
      set.add(q);
    }
    return { isChord: true, rootQ, steps24: set };
  }
  const sc = getModalityScaleById(state.modalityScaleId);
  if (sc.steps12.length >= 12) return { isChord: false, rootQ, steps24: null };
  for (const st of sc.steps12) {
    const offCents = sc.orientalCents?.[st] || 0;
    const q = ((rootQ + st * 2 + Math.round(offCents / 50)) % 24 + 24) % 24;
    set.add(q);
  }
  return { isChord: false, rootQ, steps24: set };
}

function renderTet24ConcertKeyboard(container, { state, onNoteDown, onNoteUp }) {
  const octaves = Math.max(1, Math.min(2, Math.round((Number(state.keyCount) || 24) / 12)));
  const totalSteps = octaves * 24;
  const labelMode = state.keyLabelMode || 'note_cents';
  const { isChord, rootQ, steps24 } = resolveScale24Steps(state);

  const cheekW = 24, topGuideH = 26, railH = 14, feltH = 6;
  const keyY = topGuideH + railH + feltH;
  const wW = 84, wH = 216, bW = 24, bH = 126, qW = 20, qH = 94;
  const totalWhites = octaves * 7;
  const keysW = totalWhites * wW;
  const totalW = keysW + cheekW * 2;
  const totalH = keyY + wH + 10;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-tet24',
    'data-kb-model': 'tet24',
    role: 'group',
    'aria-label': '24-TET Quarter-Tone Concert Keyboard'
  });
  svg.append(buildSharedDefs());
  appendConcertChassis(svg, totalW, keysW, cheekW, topGuideH, railH, feltH, wH);

  // Posicoes em relacao a oitava (em fracoes de 7 teclas brancas, wW = 84px)
  const WHITE_Q_IN_OCT = [0, 4, 8, 10, 14, 18, 22]; // C, D, E, F, G, A, B
  const BLACK_X_MAP = { 2: 1, 6: 2, 12: 4, 16: 5, 20: 6 }; // fronteira apos branca i
  const QUARTER_CX_MAP = {
    1: 60, 3: 108, 5: 144, 7: 192, 9: 252,
    11: 312, 13: 360, 15: 396, 17: 444, 19: 480, 21: 528, 23: 588
  };

  const hintByStep = new Map();
  if (state.pcKeyboardEnabled) {
    QWERTY_24_CODES.forEach(([, lbl], i) => hintByStep.set(i, lbl));
  }

  // 1. Camada inferior: Brancas em marfim (7 por oitava)
  for (let oct = 0; oct < octaves; oct += 1) {
    WHITE_Q_IN_OCT.forEach((qInOct, wIdxInOct) => {
      const stepIdx = oct * 24 + qInOct;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const x = cheekW + (oct * 7 + wIdxInOct) * wW;
      const cx = x + wW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));
      const showMed = isRoot || isIn;

      if (isRoot) appendStar(svg, cx, 12, 6.2, 'var(--accent-gold, #dfb86c)', 0.95);
      else if (qInOct === 0) appendStar(svg, cx, 12, 4.2, 'var(--accent-gold, #dfb86c)', 0.45);

      const cls = ['kb-key-white'];
      if (isRoot) cls.push('is-root');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const rect = mkSvg('rect', { x: x + 0.8, y: keyY, width: wW - 1.6, height: wH, rx: 4, class: cls.join(' ') });
      rect.dataset.midi = String(payload.midi);
      rect.dataset.stepKey = payload.stepKey;
      bindPointerPayload(rect, payload, onNoteDown, onNoteUp);
      svg.append(rect);
      svg.append(mkSvg('rect', { x: x + 1, y: keyY, width: wW - 2, height: 5, fill: 'rgba(20,10,6,0.22)', 'pointer-events': 'none' }));

      const txt = labelMode === 'clean' ? '' : (labelMode === 'interval' ? (Math.round(((qInOct - rootQ + 24) % 24) / 2 * 10) / 10 + '') : payload.noteName);
      if (showMed) appendMedallion(svg, { cx, cy: keyY + 150, r: 16.5, isRoot, isChord, isBlack: false, txt });
      else if (txt) {
        const t = mkSvg('text', { x: cx, y: keyY + 168, class: 'kb-lbl-main is-quiet' });
        t.textContent = txt;
        svg.append(t);
      }
      if (labelMode !== 'clean' && labelMode !== 'note') {
        const sub = mkSvg('text', { x: cx, y: keyY + 193, class: 'kb-lbl-sub' });
        sub.textContent = labelMode === 'hz' ? String(Math.round(payload.freqHz)) : fmtCents(payload.centsFrom12Tet);
        svg.append(sub);
      }
      const hTxt = hintByStep.get(stepIdx);
      if (hTxt) {
        const h = mkSvg('text', { x: cx, y: keyY + 209, class: 'kb-lbl-hint' });
        h.textContent = hTxt;
        svg.append(h);
      }
    });
  }

  // 2. Camada media: Pretas cromaticas em ebano biselado (5 por oitava)
  for (let oct = 0; oct < octaves; oct += 1) {
    for (const [qStr, bIdx] of Object.entries(BLACK_X_MAP)) {
      const qInOct = Number(qStr);
      const stepIdx = oct * 24 + qInOct;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const cx = cheekW + (oct * 7 + bIdx) * wW;
      const x = cx - bW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));

      svg.append(mkSvg('rect', { x: x + 2, y: keyY + 2, width: bW, height: bH + 2, rx: 3.5, fill: 'rgba(0,0,0,0.34)', 'pointer-events': 'none' }));
      const cls = ['kb-key-black'];
      if (isRoot) cls.push('is-root');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const rect = mkSvg('rect', { x, y: keyY, width: bW, height: bH, rx: 3.5, class: cls.join(' ') });
      rect.dataset.midi = String(payload.midi);
      rect.dataset.stepKey = payload.stepKey;
      bindPointerPayload(rect, payload, onNoteDown, onNoteUp);
      svg.append(rect);
      svg.append(mkSvg('rect', { x: x + 3, y: keyY + 3, width: bW - 6, height: bH - 16, rx: 2, fill: 'url(#kbEbonyTop)', stroke: 'rgba(255,245,224,0.12)', 'stroke-width': '0.7', 'pointer-events': 'none' }));

      const txt = labelMode === 'clean' ? '' : QUARTER_NAMES_24[qInOct];
      if (isRoot || isIn) appendMedallion(svg, { cx, cy: keyY + 96, r: 9.8, isRoot, isChord, isBlack: true, txt });
      else if (txt) {
        const t = mkSvg('text', { x: cx, y: keyY + 114, class: 'kb-lbl-main is-quiet is-black' });
        t.textContent = txt;
        svg.append(t);
      }
    }
  }

  // 3. Camada superior: 12 teclas de Quarto de Tom por oitava (bronze acetinado, zero sobreposicao)
  for (let oct = 0; oct < octaves; oct += 1) {
    for (const [qStr, cxRel] of Object.entries(QUARTER_CX_MAP)) {
      const qInOct = Number(qStr);
      const stepIdx = oct * 24 + qInOct;
      if (stepIdx >= totalSteps) continue;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const cx = cheekW + oct * 7 * wW + cxRel;
      const x = cx - qW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));

      svg.append(mkSvg('rect', { x: x + 1.5, y: keyY + 2, width: qW, height: qH + 2, rx: 3, fill: 'rgba(0,0,0,0.32)', 'pointer-events': 'none' }));
      const cls = ['kb-key-quarter'];
      if (isRoot) cls.push('is-root');
      if (isIn) cls.push('is-in-scale');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const rect = mkSvg('rect', { x, y: keyY, width: qW, height: qH, rx: 3, class: cls.join(' ') });
      rect.dataset.midi = String(payload.midi);
      rect.dataset.stepKey = payload.stepKey;
      bindPointerPayload(rect, payload, onNoteDown, onNoteUp);
      svg.append(rect);
      svg.append(mkSvg('rect', { x: x + 2.5, y: keyY + 2.5, width: qW - 5, height: qH - 13, rx: 1.8, fill: 'url(#kbQuarterTop)', stroke: 'rgba(223,184,108,0.28)', 'stroke-width': '0.7', 'pointer-events': 'none' }));

      if (isRoot || isIn) {
        appendMedallion(svg, { cx, cy: keyY + 56, r: 8.8, isRoot, isChord, isBlack: true, txt: '½' });
      } else if (labelMode !== 'clean') {
        const t = mkSvg('text', { x: cx, y: keyY + 72, class: 'kb-lbl-quarter' });
        t.textContent = QUARTER_NAMES_24[qInOct].replace('½', '');
        svg.append(t);
        const sub = mkSvg('text', { x: cx, y: keyY + 85, class: 'kb-lbl-quarter-sub' });
        sub.textContent = '½';
        svg.append(sub);
      }
    }
  }

  container.replaceChildren(svg);
}

function renderTet32ConcertKeyboard(container, { state, onNoteDown, onNoteUp }) {
  const octaves = Math.max(1, Math.min(2, Math.round((Number(state.keyCount) || 24) / 12)));
  const totalCols = octaves * 16; // 16 teclas inferiores (passos pares) + 16 superiores escalonadas (passos impares) por oitava
  const labelMode = state.keyLabelMode || 'note_cents';
  const rootStep32 = Math.round(((Number(state.rootPc) || 0) % 12) * (32 / 12)) % 32;

  const cheekW = 24, topGuideH = 26, railH = 14, feltH = 6;
  const keyY = topGuideH + railH + feltH;
  const colW = octaves === 1 ? 74 : 38;
  const wH = 216;
  const upW = Math.round(colW * 0.64);
  const upH = 120;
  const keysW = totalCols * colW;
  const totalW = keysW + cheekW * 2;
  const totalH = keyY + wH + 10;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-tet32',
    'data-kb-model': 'tet32',
    role: 'group',
    'aria-label': '32-TET Microtonal Concert Keyboard'
  });
  svg.append(buildSharedDefs());
  appendConcertChassis(svg, totalW, keysW, cheekW, topGuideH, railH, feltH, wH);

  // Fileira inferior: passos pares (0, 2, 4, ..., 30) em marfim
  for (let col = 0; col < totalCols; col += 1) {
    const stepIdx = col * 2;
    const mod32 = stepIdx % 32;
    const payload = buildMicroStepPayload(stepIdx, 32, state);
    const x = cheekW + col * colW;
    const cx = x + colW / 2;
    const isRoot = mod32 === rootStep32;
    const isLandmark = mod32 % 8 === 0;

    if (isRoot) appendStar(svg, cx, 12, 6, 'var(--accent-gold, #dfb86c)', 0.95);
    else if (isLandmark) appendStar(svg, cx, 12, 4, 'var(--accent-gold, #dfb86c)', 0.55);

    const cls = ['kb-key-white', 'kb-key-32-lower'];
    if (isRoot) cls.push('is-root');
    if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
    const rect = mkSvg('rect', { x: x + 0.7, y: keyY, width: colW - 1.4, height: wH, rx: 3.5, class: cls.join(' ') });
    rect.dataset.midi = String(payload.midi);
    rect.dataset.stepKey = payload.stepKey;
    bindPointerPayload(rect, payload, onNoteDown, onNoteUp);
    svg.append(rect);
    svg.append(mkSvg('rect', { x: x + 1, y: keyY, width: colW - 2, height: 5, fill: 'rgba(20,10,6,0.22)', 'pointer-events': 'none' }));

    if (isRoot || isLandmark) {
      appendMedallion(svg, { cx, cy: keyY + 154, r: octaves === 1 ? 15 : 11.5, isRoot, isChord: false, isBlack: false, txt: String(mod32) });
    } else if (labelMode !== 'clean') {
      const t = mkSvg('text', { x: cx, y: keyY + 168, class: 'kb-lbl-main is-quiet' });
      t.textContent = String(mod32);
      svg.append(t);
    }
    if (labelMode !== 'clean' && labelMode !== 'note') {
      const sub = mkSvg('text', { x: cx, y: keyY + 195, class: 'kb-lbl-sub' });
      sub.textContent = labelMode === 'hz' ? String(Math.round(payload.freqHz)) : (Math.round(mod32 * 37.5) + 'c');
      svg.append(sub);
    }
  }

  // Fileira superior escalonada: passos impares (1, 3, 5, ..., 31) em ebano/bronze (37.5c)
  for (let col = 0; col < totalCols; col += 1) {
    const stepIdx = col * 2 + 1;
    const mod32 = stepIdx % 32;
    const payload = buildMicroStepPayload(stepIdx, 32, state);
    const cx = cheekW + (col + 1) * colW - (col === totalCols - 1 ? colW * 0.28 : 0);
    const x = cx - upW / 2;
    const isRoot = mod32 === rootStep32;

    svg.append(mkSvg('rect', { x: x + 2, y: keyY + 2, width: upW, height: upH + 2, rx: 3, fill: 'rgba(0,0,0,0.34)', 'pointer-events': 'none' }));
    const cls = ['kb-key-black', 'kb-key-32-upper'];
    if (isRoot) cls.push('is-root');
    if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
    const rect = mkSvg('rect', { x, y: keyY, width: upW, height: upH, rx: 3, class: cls.join(' ') });
    rect.dataset.midi = String(payload.midi);
    rect.dataset.stepKey = payload.stepKey;
    bindPointerPayload(rect, payload, onNoteDown, onNoteUp);
    svg.append(rect);
    svg.append(mkSvg('rect', { x: x + 3, y: keyY + 3, width: upW - 6, height: upH - 16, rx: 2, fill: 'url(#kbEbonyTop)', stroke: 'rgba(223,184,108,0.18)', 'stroke-width': '0.7', 'pointer-events': 'none' }));

    if (isRoot) {
      appendMedallion(svg, { cx, cy: keyY + 72, r: octaves === 1 ? 12 : 9, isRoot: true, isChord: false, isBlack: true, txt: String(mod32) });
    } else if (labelMode !== 'clean') {
      const t = mkSvg('text', { x: cx, y: keyY + 92, class: 'kb-lbl-main is-quiet is-black' });
      t.textContent = String(mod32);
      svg.append(t);
    }
  }

  container.replaceChildren(svg);
}

export function renderConcertKeyboard(container, { state, wolfPcs, onNoteDown, onNoteUp }) {
  if (!container) return 'piano12';
  const model = resolveEffectiveKeyboardModel(state);
  if (model === 'tet24') {
    renderTet24ConcertKeyboard(container, { state, onNoteDown, onNoteUp });
    return 'tet24';
  }
  if (model === 'tet32') {
    renderTet32ConcertKeyboard(container, { state, onNoteDown, onNoteUp });
    return 'tet32';
  }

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
    QWERTY_24_CODES.forEach(([, lbl], off) => hintByMidi.set(startMidi + off, lbl));
  }

  const whites = [], blacks = [];
  let whiteIdx = 0;
  for (let m = startMidi; m <= endMidi; m += 1) {
    if (BLACK_PCS.has(m % 12)) blacks.push({ midi: m, afterWhiteIdx: whiteIdx });
    else { whites.push({ midi: m, whiteIdx }); whiteIdx += 1; }
  }

  const cheekW = 24, topGuideH = 26, railH = 14, feltH = 6;
  const keyY = topGuideH + railH + feltH;
  const wW = 68, wH = 216, bW = 40, bH = 128;
  const keysW = Math.max(1, whites.length) * wW;
  const totalW = keysW + cheekW * 2;
  const totalH = keyY + wH + 10;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-piano12',
    'data-kb-model': 'piano12',
    role: 'group',
    'aria-label': 'Microtonal Concert Keyboard'
  });
  svg.append(buildSharedDefs());
  appendConcertChassis(svg, totalW, keysW, cheekW, topGuideH, railH, feltH, wH);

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

  for (const w of whites) {
    const info = table[w.midi];
    const pc = w.midi % 12;
    const x = cheekW + w.whiteIdx * wW;
    const cx = x + wW / 2;
    const isRoot = pc === rootPc;
    const isChord = Boolean(chordPcs && chordPcs.has(pc));
    const isScale = Boolean(!chordPcs && scalePcs && scalePcs.has(pc));
    const showMed = isRoot || isChord || isScale;

    if (isRoot) appendStar(svg, cx, 12, 6.2, 'var(--accent-gold, #dfb86c)', 0.95);
    else if (pc === 0) appendStar(svg, cx, 12, 4.2, 'var(--accent-gold, #dfb86c)', 0.45);
    else if (wolfPcs && wolfPcs.has(pc)) appendStar(svg, cx, 12, 5.2, '#e07a5f', 0.9);

    const cls = ['kb-key-white'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(w.midi)) cls.push('is-active');
    const rect = mkSvg('rect', { x: x + 0.8, y: keyY, width: wW - 1.6, height: wH, rx: 4, class: cls.join(' ') });
    rect.dataset.midi = String(w.midi);
    bindPointerPayload(rect, { model: 'piano12', midi: w.midi, voiceKey: w.midi, stepKey: '', freqHz: info?.freqHz, noteName: info?.noteName, centsFrom12Tet: info?.centsFrom12Tet }, onNoteDown, onNoteUp);
    svg.append(rect);
    svg.append(mkSvg('rect', { x: x + 1, y: keyY, width: wW - 2, height: 5, fill: 'rgba(20,10,6,0.22)', 'pointer-events': 'none' }));

    const txt = mainLabel(info, pc, false);
    if (showMed) appendMedallion(svg, { cx, cy: keyY + 150, r: 16.5, isRoot, isChord, isBlack: false, txt });
    else if (txt) {
      const t = mkSvg('text', { x: cx, y: keyY + 168, class: 'kb-lbl-main is-quiet' });
      t.textContent = txt;
      svg.append(t);
    }

    const sub = subLabel(info);
    if (sub) {
      const cVal = info ? info.centsFrom12Tet : 0;
      const t = mkSvg('text', { x: cx, y: keyY + 193, class: 'kb-lbl-sub' + (Math.abs(cVal) >= 12 ? ' is-inflected' : '') });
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

    if (isRoot) appendStar(svg, cx, 12, 6.2, 'var(--accent-gold, #dfb86c)', 0.95);
    else if (wolfPcs && wolfPcs.has(pc)) appendStar(svg, cx, 12, 5.2, '#e07a5f', 0.9);

    svg.append(mkSvg('rect', { x: x + 3, y: keyY + 2, width: bW, height: bH + 3, rx: 4, fill: 'rgba(0,0,0,0.34)', 'pointer-events': 'none' }));

    const cls = ['kb-key-black'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(b.midi)) cls.push('is-active');
    const rect = mkSvg('rect', { x, y: keyY, width: bW, height: bH, rx: 4, class: cls.join(' ') });
    rect.dataset.midi = String(b.midi);
    bindPointerPayload(rect, { model: 'piano12', midi: b.midi, voiceKey: b.midi, stepKey: '', freqHz: info?.freqHz, noteName: info?.noteName, centsFrom12Tet: info?.centsFrom12Tet }, onNoteDown, onNoteUp);
    svg.append(rect);

    svg.append(mkSvg('rect', {
      x: x + 4.5, y: keyY + 3, width: bW - 9, height: bH - 18, rx: 2.5,
      fill: 'url(#kbEbonyTop)', stroke: 'rgba(255,245,224,0.12)', 'stroke-width': '0.8', 'pointer-events': 'none'
    }));

    const txtB = mainLabel(info, pc, true);
    if (showMed) appendMedallion(svg, { cx, cy: keyY + 70, r: 12.8, isRoot, isChord, isBlack: true, txt: txtB });
    else if (txtB) {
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
  return 'piano12';
}

export function syncActiveKeyboardKeys(container, activeMidis, activeStepKeys = new Set()) {
  if (!container) return;
  container.querySelectorAll('rect[data-midi]').forEach((r) => {
    const sk = r.getAttribute('data-step-key');
    if (sk) {
      r.classList.toggle('is-active', activeStepKeys.has(sk));
    } else {
      r.classList.toggle('is-active', activeMidis.has(Number(r.getAttribute('data-midi'))));
    }
  });
}
