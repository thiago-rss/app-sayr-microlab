// @ts-check
/**
 * concertKeyboardView.js — Teclado Abstrato Escultorico (12-TET · 24-TET · 32-TET · Isomorfico)
 * Sayr MicroLab v5.1.0 · 16 Formas Artisticas x 16 Temas x 4 Arquiteturas · Espaco Negativo Aberto
 * 100% DOM API (zero innerHTML, zero emojis, zero caixa-chassi fechada)
 */
import { getThemeById } from '../core/themes.js';
import { createThemeMotifGroup } from '../core/themeGraphics.js';
import { getModalityScaleById, getModalityChordById, resolveHighlightPcs, INTERVAL_LABELS_12 } from '../theory/modalityCatalog.js';
import {
  QUARTER_NAMES_24,
  buildActiveQwertyMap,
  buildMicroStepPayload,
  buildStepPayloadForModel,
  getIsomorphicGenerators,
  resolveEffectiveKeyboardModel,
  resolveIsomorphicDivision
} from '../core/qwertyMapper.js';
import {
  appendKeyFiligree,
  appendOpenSculpturalBridge,
  buildKeySilhouettePath,
  getKeyboardArtisticForm
} from './keyboardArtisticForms.js';

export { resolveEffectiveKeyboardModel, buildMicroStepPayload };

export function getQwertyPayloadForCode(code, state) {
  const map = buildActiveQwertyMap(state, resolveEffectiveKeyboardModel(state));
  return map.byCode.get(code)?.payload || null;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);

function parseHexRgb(hex) {
  const s = String(hex || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(s)) {
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  if (/^[0-9a-fA-F]{3}$/.test(s)) {
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)];
  }
  return null;
}

function mixHex(hexA, hexB, t) {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return hexA || hexB || '#1b1612';
  const k = Math.max(0, Math.min(1, Number(t) || 0));
  const ch = (i) => Math.round(a[i] + (b[i] - a[i]) * k).toString(16).padStart(2, '0');
  return '#' + ch(0) + ch(1) + ch(2);
}

function getArchitectureSpec(archId) {
  switch (archId) {
    case 'monolith':
      return { archId: 'monolith', keyRx: 0, medShape: 'square', serifMed: false, borderW: 1.35 };
    case 'faceted':
      return { archId: 'faceted', keyRx: 2, medShape: 'diamond', serifMed: false, borderW: 1.2 };
    case 'editorial':
      return { archId: 'editorial', keyRx: 4, medShape: 'octagon', serifMed: true, borderW: 1.1 };
    case 'fluid':
    default:
      return { archId: 'fluid', keyRx: 7, medShape: 'circle', serifMed: false, borderW: 1.05 };
  }
}

function resolveAbstractPalette(state) {
  const th = getThemeById(state?.themeId || 'damascus_oud');
  const isLight = (th.scheme || th.mode) === 'light';
  const bg = th.bgPrimary || (isLight ? '#f2ede4' : '#110d0a');
  const panel = th.bgPanel || (isLight ? '#f9f6f0' : '#1b1612');
  const elev = th.bgElevated || (isLight ? '#ffffff' : '#241e19');
  const text = th.textPrimary || (isLight ? '#1f1a14' : '#f4ece0');
  const gold = th.accentGold || (isLight ? '#7c4d0e' : '#dfb86c');
  const micro = th.accentMicro || '#7bb8de';
  const themeMotifId = th.motifId || (isLight ? 'fez_zellige' : 'sadaf_octagram');
  const overrideId = (state?.sculptFormId && state.sculptFormId !== 'auto') ? state.sculptFormId : '';
  const form = getKeyboardArtisticForm(overrideId || themeMotifId);
  const motifId = form.id;

  if (isLight) {
    return {
      th, isLight: true, scheme: 'light', motifId, form, gold, micro,
      natStops: [['0%', mixHex(elev, '#ffffff', 0.42)], ['66%', elev], ['94%', panel], ['100%', mixHex(panel, text, 0.08)]],
      natRootStops: [['0%', mixHex(elev, gold, 0.12)], ['72%', mixHex(panel, gold, 0.16)], ['100%', mixHex(panel, gold, 0.24)]],
      natStroke: mixHex(text, bg, 0.72),
      blkStops: [['0%', mixHex(text, bg, 0.10)], ['22%', mixHex(text, '#080605', 0.22)], ['88%', mixHex(text, '#040302', 0.44)], ['100%', '#090706']],
      blkStroke: mixHex(gold, text, 0.52),
      qStops: [['0%', mixHex(micro, text, 0.16)], ['28%', mixHex(micro, '#0d0d10', 0.36)], ['88%', mixHex(micro, '#07080a', 0.54)], ['100%', '#060709']],
      rubyStops: [['0%', '#a82c34'], ['55%', '#7e1c24'], ['100%', '#521016']],
      obsStops: [['0%', mixHex(text, bg, 0.10)], ['65%', mixHex(text, '#0b0806', 0.28)], ['100%', '#120e0b']],
      actStops: [['0%', mixHex(gold, '#ffffff', 0.28)], ['55%', gold], ['100%', mixHex(gold, '#3d2405', 0.28)]]
    };
  }

  return {
    th, isLight: false, scheme: 'dark', motifId, form, gold, micro,
    natStops: [['0%', mixHex(elev, text, 0.10)], ['64%', mixHex(elev, panel, 0.44)], ['94%', mixHex(panel, bg, 0.32)], ['100%', mixHex(bg, '#040302', 0.35)]],
    natRootStops: [['0%', mixHex(elev, gold, 0.20)], ['68%', mixHex(panel, gold, 0.14)], ['100%', mixHex(bg, gold, 0.10)]],
    natStroke: mixHex(gold, bg, 0.66),
    blkStops: [['0%', mixHex(bg, text, 0.08)], ['20%', mixHex(bg, '#030202', 0.55)], ['88%', '#070605'], ['100%', '#020202']],
    blkStroke: mixHex(gold, '#000000', 0.54),
    qStops: [['0%', mixHex(micro, bg, 0.38)], ['26%', mixHex(micro, bg, 0.60)], ['88%', mixHex(micro, '#050608', 0.76)], ['100%', '#060709']],
    rubyStops: [['0%', '#b23036'], ['55%', '#801a21'], ['100%', '#4c0d12']],
    obsStops: [['0%', mixHex(elev, text, 0.06)], ['60%', mixHex(bg, '#050403', 0.38)], ['100%', '#080605']],
    actStops: [['0%', mixHex(gold, '#ffffff', 0.24)], ['55%', gold], ['100%', mixHex(gold, '#4e2e06', 0.32)]]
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

function buildAbstractDefs(pal) {
  const defs = mkSvg('defs');
  const mkGrad = (id, stops, horiz = false) => {
    const g = mkSvg('linearGradient', { id, x1: 0, y1: 0, x2: horiz ? 1 : 0, y2: horiz ? 0 : 1 });
    for (const [off, col, op] of stops) {
      const st = mkSvg('stop', { offset: off, 'stop-color': col });
      if (op !== undefined) st.setAttribute('stop-opacity', String(op));
      g.append(st);
    }
    return g;
  };
  defs.append(
    mkGrad('kbNatGrad', pal.natStops),
    mkGrad('kbNatRootGrad', pal.natRootStops),
    mkGrad('kbBlkGrad', pal.blkStops),
    mkGrad('kbQuarterGrad', pal.qStops),
    mkGrad('kbActive', pal.actStops),
    mkGrad('kbRuby', pal.rubyStops),
    mkGrad('kbObsidian', pal.obsStops),
    mkGrad('kbWingFadeL', [['0%', pal.gold, 0.0], ['65%', pal.gold, 0.16], ['100%', pal.gold, 0.32]], true),
    mkGrad('kbWingFadeR', [['0%', pal.gold, 0.32], ['35%', pal.gold, 0.16], ['100%', pal.gold, 0.0]], true),
    mkGrad('kbAccentLine', [['0%', pal.gold, 0.14], ['50%', pal.gold, 0.78], ['100%', pal.gold, 0.14]], true)
  );
  return defs;
}

function appendOpenSculpturalFrame(svg, { keysW, wingW, topGuideH, keyY, bodyH, pal }) {
  const leftX = wingW;
  const rightX = wingW + keysW;
  const midY = keyY + bodyH / 2;

  const wingG = mkSvg('g', { class: 'kb-wing-motif', 'pointer-events': 'none' });
  wingG.append(
    mkSvg('path', {
      d: 'M ' + (leftX - 4) + ' ' + (keyY + 10) + ' C ' + (leftX - 38) + ' ' + (keyY + 28) + ', ' + (leftX - 54) + ' ' + (midY - 36) + ', ' + (leftX - 56) + ' ' + midY + ' C ' + (leftX - 54) + ' ' + (midY + 36) + ', ' + (leftX - 38) + ' ' + (keyY + bodyH - 28) + ', ' + (leftX - 4) + ' ' + (keyY + bodyH - 10),
      fill: 'none', stroke: 'url(#kbWingFadeL)', 'stroke-width': '1.2'
    }),
    mkSvg('path', {
      d: 'M ' + (rightX + 4) + ' ' + (keyY + 10) + ' C ' + (rightX + 38) + ' ' + (keyY + 28) + ', ' + (rightX + 54) + ' ' + (midY - 36) + ', ' + (rightX + 56) + ' ' + midY + ' C ' + (rightX + 54) + ' ' + (midY + 36) + ', ' + (rightX + 38) + ' ' + (keyY + bodyH - 28) + ', ' + (rightX + 4) + ' ' + (keyY + bodyH - 10),
      fill: 'none', stroke: 'url(#kbWingFadeR)', 'stroke-width': '1.2'
    })
  );

  const motifScale = 0.64;
  const mOffY = midY - 60 * motifScale;
  wingG.append(
    createThemeMotifGroup(pal.motifId, {
      transform: 'translate(' + (rightX + 6).toFixed(1) + ' ' + mOffY.toFixed(1) + ') scale(' + motifScale + ')',
      stroke: pal.gold, 'stroke-opacity': pal.isLight ? '0.34' : '0.28', 'stroke-width': '1.9'
    }),
    createThemeMotifGroup(pal.motifId, {
      transform: 'translate(' + (leftX - 6 - 120 * motifScale).toFixed(1) + ' ' + mOffY.toFixed(1) + ') scale(' + motifScale + ')',
      stroke: pal.micro, 'stroke-opacity': pal.isLight ? '0.26' : '0.22', 'stroke-width': '1.6'
    })
  );
  svg.append(wingG);

  appendOpenSculpturalBridge(svg, { leftX, rightX, bridgeY: topGuideH + 2, pal, formId: pal.motifId });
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

function appendAbstractMedallion(svg, { cx, cy, r, isRoot, isChord, isMicro, isBlack, txt, pal, arch }) {
  const g = mkSvg('g', {
    class: 'kb-medallion' + (isRoot ? ' is-root' : '') + (isChord ? ' is-chord' : '') + (isMicro ? ' is-micro' : '') + (isBlack ? ' is-black' : ''),
    'pointer-events': 'none'
  });

  const strokeCol = isMicro ? pal.micro : pal.gold;
  const fillUrl = isRoot ? 'url(#kbRuby)' : isChord ? 'url(#kbActive)' : 'url(#kbObsidian)';

  const addShape = (radius, attrs) => {
    if (arch.medShape === 'square') {
      g.append(mkSvg('rect', { x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2, ...attrs }));
    } else if (arch.medShape === 'diamond') {
      const pts = [
        cx + ',' + (cy - radius * 1.16),
        (cx + radius * 1.16) + ',' + cy,
        cx + ',' + (cy + radius * 1.16),
        (cx - radius * 1.16) + ',' + cy
      ].join(' ');
      g.append(mkSvg('polygon', { points: pts, ...attrs }));
    } else if (isRoot || arch.medShape === 'octagon') {
      const oct = [];
      for (let i = 0; i < 8; i += 1) {
        const ang = (Math.PI / 8) + (i * Math.PI / 4);
        oct.push((cx + Math.cos(ang) * (radius + 0.8)).toFixed(1) + ',' + (cy + Math.sin(ang) * (radius + 0.8)).toFixed(1));
      }
      g.append(mkSvg('polygon', { points: oct.join(' '), ...attrs }));
    } else {
      g.append(mkSvg('circle', { cx, cy, r: radius, ...attrs }));
    }
  };

  addShape(r + 3.2, {
    fill: 'none', stroke: strokeCol,
    'stroke-opacity': isRoot ? '0.54' : '0.34', 'stroke-width': '0.95',
    'stroke-dasharray': isChord ? '' : '2.2 2.4'
  });
  addShape(r, {
    fill: fillUrl, stroke: isChord ? '#fdf6e3' : strokeCol,
    'stroke-width': isRoot ? '1.6' : '1.35'
  });

  if (txt) {
    const t = mkSvg('text', {
      x: cx, y: cy + (isBlack ? 3.2 : 4),
      class: 'kb-lbl-main is-med' + (isChord ? ' is-chord-ink' : '') + (isBlack ? ' is-black' : '') + (arch.serifMed ? ' is-serif' : '')
    });
    t.textContent = txt;
    g.append(t);
  }
  svg.append(g);
}

function bindPointerPayload(node, payload, onNoteDown, onNoteUp) {
  node.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    if (node.setPointerCapture) { try { node.setPointerCapture(ev.pointerId); } catch {} }
    onNoteDown(payload);
  });
  const up = () => onNoteUp(payload);
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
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

function renderTet24AbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp }) {
  const octaves = Math.max(1, Math.min(2, Math.round((Number(state.keyCount) || 24) / 12)));
  const totalSteps = octaves * 24;
  const labelMode = state.keyLabelMode || 'note_cents';
  const { isChord, rootQ, steps24 } = resolveScale24Steps(state);

  const wingW = 78, topGuideH = 22, keyY = 38, rulerH = 24;
  const wW = 86, wGap = 4.5, wH = 212, bW = 24, bH = 122, qW = 21, qH = 92;
  const totalWhites = octaves * 7;
  const keysW = totalWhites * wW;
  const totalW = keysW + wingW * 2;
  const totalH = keyY + wH + 10 + rulerH;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-abstract is-sculptural is-tet24',
    'data-kb-model': 'tet24',
    'data-kb-scheme': pal.scheme,
    'data-kb-shape': arch.archId,
    'data-kb-motif': pal.motifId,
    'data-sculpt-form': pal.form.family,
    role: 'group',
    'aria-label': '24-TET Sculptural Abstract Keyboard'
  });
  svg.append(buildAbstractDefs(pal));
  appendOpenSculpturalFrame(svg, { keysW, wingW, topGuideH, keyY, bodyH: wH, pal });

  const WHITE_Q_IN_OCT = [0, 4, 8, 10, 14, 18, 22];
  const BLACK_X_MAP = { 2: 1, 6: 2, 12: 4, 16: 5, 20: 6 };
  const QUARTER_CX_MAP = {
    1: 61, 3: 111, 5: 147, 7: 197, 9: 258,
    11: 319, 13: 369, 15: 405, 17: 455, 19: 491, 21: 541, 23: 602
  };

  const qMap = state.pcKeyboardEnabled ? buildActiveQwertyMap(state, 'tet24') : null;
  const hintFor24 = (sk) => (qMap ? (qMap.labelByStepKey.get(sk) || '') : '');

  for (let oct = 0; oct < octaves; oct += 1) {
    WHITE_Q_IN_OCT.forEach((qInOct, wIdxInOct) => {
      const stepIdx = oct * 24 + qInOct;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const x = wingW + (oct * 7 + wIdxInOct) * wW + wGap / 2;
      const pieceW = wW - wGap;
      const cx = x + pieceW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));
      const showMed = isRoot || isIn;

      if (isRoot) appendStar(svg, cx, 11, 6, pal.gold, 0.96);
      else if (qInOct === 0) appendStar(svg, cx, 11, 4, pal.gold, 0.48);

      const d = buildKeySilhouettePath({ x, y: keyY, w: pieceW, h: wH, formId: pal.motifId, role: 'natural', archId: arch.archId });
      const cls = ['kb-key-white'];
      if (isRoot) cls.push('is-root');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: pal.natStroke, 'stroke-width': arch.borderW, 'data-key-rx': String(arch.keyRx) });
      keyEl.dataset.midi = String(payload.midi);
      keyEl.dataset.stepKey = payload.stepKey;
      keyEl.dataset.cx = cx.toFixed(1);
      keyEl.dataset.cy = (keyY + 148).toFixed(1);
      bindPointerPayload(keyEl, payload, onNoteDown, onNoteUp);
      svg.append(keyEl);
      appendKeyFiligree(svg, { x, y: keyY, w: pieceW, h: wH, formId: pal.motifId, role: 'natural', pal });

      const txt = labelMode === 'clean' ? '' : (labelMode === 'interval' ? (Math.round(((qInOct - rootQ + 24) % 24) / 2 * 10) / 10 + '') : payload.noteName);
      if (showMed) appendAbstractMedallion(svg, { cx, cy: keyY + 148, r: 16, isRoot, isChord, isMicro: false, isBlack: false, txt, pal, arch });
      else if (txt) {
        const t = mkSvg('text', { x: cx, y: keyY + 166, class: 'kb-lbl-main is-quiet' });
        t.textContent = txt;
        svg.append(t);
      }
      if (labelMode !== 'clean' && labelMode !== 'note') {
        const sub = mkSvg('text', { x: cx, y: keyY + 190, class: 'kb-lbl-sub' });
        sub.textContent = labelMode === 'hz' ? String(Math.round(payload.freqHz)) : fmtCents(payload.centsFrom12Tet);
        svg.append(sub);
      }
      const hTxt = hintFor24(payload.stepKey);
      if (hTxt) {
        const h = mkSvg('text', { x: cx, y: keyY + 205, class: 'kb-lbl-hint' });
        h.textContent = hTxt;
        svg.append(h);
      }
      const rTick = mkSvg('text', { x: cx, y: totalH - 6, class: 'kb-ruler-tick' + (isRoot ? ' is-root' : '') });
      rTick.textContent = qInOct + 'q';
      svg.append(rTick);
    });
  }

  for (let oct = 0; oct < octaves; oct += 1) {
    for (const [qStr, bIdx] of Object.entries(BLACK_X_MAP)) {
      const qInOct = Number(qStr);
      const stepIdx = oct * 24 + qInOct;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const cx = wingW + (oct * 7 + bIdx) * wW;
      const x = cx - bW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));

      const d = buildKeySilhouettePath({ x, y: keyY - 3, w: bW, h: bH, formId: pal.motifId, role: 'chromatic', archId: arch.archId });
      const cls = ['kb-key-black'];
      if (isRoot) cls.push('is-root');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: pal.blkStroke, 'stroke-width': arch.borderW });
      keyEl.dataset.midi = String(payload.midi);
      keyEl.dataset.stepKey = payload.stepKey;
      keyEl.dataset.cx = cx.toFixed(1);
      keyEl.dataset.cy = (keyY + 86).toFixed(1);
      bindPointerPayload(keyEl, payload, onNoteDown, onNoteUp);
      svg.append(keyEl);

      const txt = labelMode === 'clean' ? '' : QUARTER_NAMES_24[qInOct];
      if (isRoot || isIn) appendAbstractMedallion(svg, { cx, cy: keyY + 90, r: 9.6, isRoot, isChord, isMicro: false, isBlack: true, txt, pal, arch });
      else if (txt) {
        const t = mkSvg('text', { x: cx, y: keyY + 106, class: 'kb-lbl-main is-quiet is-black' });
        t.textContent = txt;
        svg.append(t);
      }
    }
  }

  for (let oct = 0; oct < octaves; oct += 1) {
    for (const [qStr, cxRel] of Object.entries(QUARTER_CX_MAP)) {
      const qInOct = Number(qStr);
      const stepIdx = oct * 24 + qInOct;
      if (stepIdx >= totalSteps) continue;
      const payload = buildMicroStepPayload(stepIdx, 24, state);
      const cx = wingW + oct * 7 * wW + cxRel;
      const x = cx - qW / 2;
      const isRoot = qInOct === rootQ;
      const isIn = Boolean(steps24 && steps24.has(qInOct));

      const d = buildKeySilhouettePath({ x, y: keyY - 1, w: qW, h: qH, formId: pal.motifId, role: 'quarter', archId: arch.archId });
      const cls = ['kb-key-quarter'];
      if (isRoot) cls.push('is-root');
      if (isIn) cls.push('is-in-scale');
      if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
      const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: pal.micro, 'stroke-opacity': '0.72', 'stroke-width': '1' });
      keyEl.dataset.midi = String(payload.midi);
      keyEl.dataset.stepKey = payload.stepKey;
      keyEl.dataset.cx = cx.toFixed(1);
      keyEl.dataset.cy = (keyY + 52).toFixed(1);
      bindPointerPayload(keyEl, payload, onNoteDown, onNoteUp);
      svg.append(keyEl);

      const qHint = hintFor24(payload.stepKey);
      if (qHint) {
        const qh = mkSvg('text', { x: cx, y: keyY + 18, class: 'kb-lbl-hint is-black' });
        qh.textContent = qHint;
        svg.append(qh);
      }
      if (isRoot || isIn) {
        appendAbstractMedallion(svg, { cx, cy: keyY + 52, r: 8.6, isRoot, isChord, isMicro: true, isBlack: true, txt: '½', pal, arch });
      } else if (labelMode !== 'clean') {
        const t = mkSvg('text', { x: cx, y: keyY + 66, class: 'kb-lbl-quarter' });
        t.textContent = QUARTER_NAMES_24[qInOct].replace('½', '');
        svg.append(t);
        const sub = mkSvg('text', { x: cx, y: keyY + 78, class: 'kb-lbl-quarter-sub' });
        sub.textContent = '½';
        svg.append(sub);
      }
    }
  }

  svg.append(mkSvg('g', { class: 'kb-resonance-layer', 'pointer-events': 'none' }));
  container.replaceChildren(svg);
}

function renderTet32AbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp }) {
  const octaves = Math.max(1, Math.min(2, Math.round((Number(state.keyCount) || 24) / 12)));
  const totalCols = octaves * 16;
  const qMap32 = state.pcKeyboardEnabled ? buildActiveQwertyMap(state, 'tet32') : null;
  const hintFor32 = (sk) => (qMap32 ? (qMap32.labelByStepKey.get(sk) || '') : '');
  const labelMode = state.keyLabelMode || 'note_cents';
  const rootStep32 = Math.round(((Number(state.rootPc) || 0) % 12) * (32 / 12)) % 32;

  const wingW = 78, topGuideH = 22, keyY = 38, rulerH = 24;
  const colW = octaves === 1 ? 74 : 38;
  const gap = octaves === 1 ? 4 : 2.5;
  const wH = 212;
  const upW = Math.round(colW * 0.64);
  const upH = 116;
  const keysW = totalCols * colW;
  const totalW = keysW + wingW * 2;
  const totalH = keyY + wH + 10 + rulerH;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-abstract is-sculptural is-tet32',
    'data-kb-model': 'tet32',
    'data-kb-scheme': pal.scheme,
    'data-kb-shape': arch.archId,
    'data-kb-motif': pal.motifId,
    'data-sculpt-form': pal.form.family,
    role: 'group',
    'aria-label': '32-TET Sculptural Abstract Keyboard'
  });
  svg.append(buildAbstractDefs(pal));
  appendOpenSculpturalFrame(svg, { keysW, wingW, topGuideH, keyY, bodyH: wH, pal });

  for (let col = 0; col < totalCols; col += 1) {
    const stepIdx = col * 2;
    const mod32 = stepIdx % 32;
    const payload = buildMicroStepPayload(stepIdx, 32, state);
    const x = wingW + col * colW + gap / 2;
    const pieceW = colW - gap;
    const cx = x + pieceW / 2;
    const isRoot = mod32 === rootStep32;
    const isLandmark = mod32 % 8 === 0;

    if (isRoot) appendStar(svg, cx, 11, 6, pal.gold, 0.95);
    else if (isLandmark) appendStar(svg, cx, 11, 4, pal.micro, 0.72);

    const d = buildKeySilhouettePath({ x, y: keyY, w: pieceW, h: wH, formId: pal.motifId, role: 'natural', archId: arch.archId });
    const cls = ['kb-key-white', 'kb-key-32-lower'];
    if (isRoot) cls.push('is-root');
    if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
    const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: pal.natStroke, 'stroke-width': arch.borderW, 'data-key-rx': String(arch.keyRx) });
    keyEl.dataset.midi = String(payload.midi);
    keyEl.dataset.stepKey = payload.stepKey;
    keyEl.dataset.cx = cx.toFixed(1);
    keyEl.dataset.cy = (keyY + 150).toFixed(1);
    bindPointerPayload(keyEl, payload, onNoteDown, onNoteUp);
    svg.append(keyEl);

    if (isRoot || isLandmark) {
      appendAbstractMedallion(svg, { cx, cy: keyY + 150, r: octaves === 1 ? 14.5 : 11, isRoot, isChord: false, isMicro: !isRoot, isBlack: false, txt: String(mod32), pal, arch });
    } else if (labelMode !== 'clean') {
      const t = mkSvg('text', { x: cx, y: keyY + 166, class: 'kb-lbl-main is-quiet' });
      t.textContent = String(mod32);
      svg.append(t);
    }
    if (labelMode !== 'clean' && labelMode !== 'note') {
      const sub = mkSvg('text', { x: cx, y: keyY + 193, class: 'kb-lbl-sub' });
      sub.textContent = labelMode === 'hz' ? String(Math.round(payload.freqHz)) : (Math.round(mod32 * 37.5) + 'c');
      svg.append(sub);
    }
    const h32L = hintFor32(payload.stepKey);
    if (h32L) {
      const hh = mkSvg('text', { x: cx, y: keyY + 206, class: 'kb-lbl-hint' });
      hh.textContent = h32L;
      svg.append(hh);
    }
    if (col % 2 === 0) {
      const rTick = mkSvg('text', { x: cx, y: totalH - 6, class: 'kb-ruler-tick' + (isRoot ? ' is-root' : '') });
      rTick.textContent = '#' + mod32;
      svg.append(rTick);
    }
  }

  for (let col = 0; col < totalCols; col += 1) {
    const stepIdx = col * 2 + 1;
    const mod32 = stepIdx % 32;
    const payload = buildMicroStepPayload(stepIdx, 32, state);
    const cx = wingW + (col + 1) * colW - (col === totalCols - 1 ? colW * 0.28 : 0);
    const x = cx - upW / 2;
    const isRoot = mod32 === rootStep32;

    const d = buildKeySilhouettePath({ x, y: keyY - 3, w: upW, h: upH, formId: pal.motifId, role: 'chromatic', archId: arch.archId });
    const cls = ['kb-key-black', 'kb-key-32-upper'];
    if (isRoot) cls.push('is-root');
    if (state.activeStepKeys.has(payload.stepKey)) cls.push('is-active');
    const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: pal.blkStroke, 'stroke-width': arch.borderW });
    keyEl.dataset.midi = String(payload.midi);
    keyEl.dataset.stepKey = payload.stepKey;
    keyEl.dataset.cx = cx.toFixed(1);
    keyEl.dataset.cy = (keyY + 68).toFixed(1);
    bindPointerPayload(keyEl, payload, onNoteDown, onNoteUp);
    svg.append(keyEl);

    const h32U = hintFor32(payload.stepKey);
    if (h32U) {
      const hu = mkSvg('text', { x: cx, y: keyY + 16, class: 'kb-lbl-hint is-black' });
      hu.textContent = h32U;
      svg.append(hu);
    }
    if (isRoot) {
      appendAbstractMedallion(svg, { cx, cy: keyY + 68, r: octaves === 1 ? 12 : 9, isRoot: true, isChord: false, isMicro: false, isBlack: true, txt: String(mod32), pal, arch });
    } else if (labelMode !== 'clean') {
      const t = mkSvg('text', { x: cx, y: keyY + 88, class: 'kb-lbl-main is-quiet is-black' });
      t.textContent = String(mod32);
      svg.append(t);
    }
  }

  svg.append(mkSvg('g', { class: 'kb-resonance-layer', 'pointer-events': 'none' }));
  container.replaceChildren(svg);
}

function renderIsomorphicAbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp }) {
  const div = resolveIsomorphicDivision(state);
  const isoLayout = state.isomorphicLayout || 'wicki_hayden';
  const { colStep, rowStep } = getIsomorphicGenerators(div, isoLayout);
  const labelMode = state.keyLabelMode || 'note_cents';
  const rootPc = ((Number(state.rootPc) || 0) % 12 + 12) % 12;
  const rootStep = Math.round(rootPc * (div / 12)) % div;

  let chordPcs = null;
  let scalePcs = null;
  if (div === 12) {
    if (state.harmonicChordPcs && state.harmonicChordPcs.size > 0) chordPcs = state.harmonicChordPcs;
    else if (state.scaleHighlightOn && state.modalityTab === 'chords') chordPcs = resolveHighlightPcs(rootPc, getModalityChordById(state.modalityChordId).steps12);
    else if (state.scaleHighlightOn) {
      const sc = getModalityScaleById(state.modalityScaleId);
      if (sc.steps12.length < 12) scalePcs = resolveHighlightPcs(rootPc, sc.steps12);
    }
  }

  const rows = 4, cols = 8;
  const padW = 104, padH = 48, gapX = 12, gapY = 10, staggerX = 24;
  const gridW = cols * padW + (cols - 1) * gapX + (rows - 1) * staggerX + 20;
  const gridH = rows * padH + (rows - 1) * gapY + 14;
  const wingW = 78, topGuideH = 22, keyY = 38, rulerH = 24;
  const totalW = gridW + wingW * 2;
  const totalH = keyY + gridH + 10 + rulerH;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-abstract is-sculptural is-isomorphic',
    'data-kb-model': 'isomorphic',
    'data-kb-division': String(div),
    'data-kb-scheme': pal.scheme,
    'data-kb-shape': arch.archId,
    'data-kb-motif': pal.motifId,
    'data-sculpt-form': pal.form.family,
    role: 'group',
    'aria-label': 'Isomorphic Sculptural Mosaic Keyboard'
  });
  svg.append(buildAbstractDefs(pal));
  appendOpenSculpturalFrame(svg, { keysW: gridW, wingW, topGuideH, keyY, bodyH: gridH, pal });

  const netG = mkSvg('g', { class: 'kb-iso-lattice-lines', stroke: pal.gold, 'stroke-opacity': pal.isLight ? '0.20' : '0.14', 'stroke-width': '1', 'pointer-events': 'none' });
  const padCenter = (r, c) => ({
    cx: wingW + 10 + r * staggerX + c * (padW + gapX) + padW / 2,
    cy: keyY + 7 + (rows - 1 - r) * (padH + gapY) + padH / 2
  });
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const p1 = padCenter(r, c);
      if (c + 1 < cols) {
        const p2 = padCenter(r, c + 1);
        netG.append(mkSvg('line', { x1: p1.cx, y1: p1.cy, x2: p2.cx, y2: p2.cy }));
      }
      if (r + 1 < rows) {
        const p3 = padCenter(r + 1, c);
        netG.append(mkSvg('line', { x1: p1.cx, y1: p1.cy, x2: p3.cx, y2: p3.cy, 'stroke-dasharray': '2 4' }));
      }
    }
  }
  svg.append(netG);

  const qMap = state.pcKeyboardEnabled ? buildActiveQwertyMap(state, 'isomorphic') : null;
  const hintForIso = (sk) => (qMap ? (qMap.labelByStepKey.get(sk) || '') : '');

  for (let r = 0; r < rows; r += 1) {
    const visualRow = rows - 1 - r;
    const rowOffX = wingW + 10 + r * staggerX;
    const y = keyY + 7 + visualRow * (padH + gapY);

    for (let c = 0; c < cols; c += 1) {
      const stepOffset = r * rowStep + c * colStep;
      const payload = buildStepPayloadForModel(stepOffset, 'isomorphic', state);
      if (!payload) continue;
      const x = rowOffX + c * (padW + gapX);
      const cx = x + padW / 2;
      const cy = y + padH / 2;
      const mod = ((stepOffset % div) + div) % div;
      const pc = payload.midi % 12;
      const isRoot = div === 12 ? (pc === rootPc) : (mod === rootStep);
      const isChord = Boolean(div === 12 && chordPcs && chordPcs.has(pc));
      const isScale = Boolean(div === 12 && !chordPcs && scalePcs && scalePcs.has(pc));
      const isInflected = Math.abs(Number(payload.centsFrom12Tet) || 0) >= 18;
      const isActive = state.activeStepKeys.has(payload.stepKey);

      if (visualRow === 0 && isRoot) appendStar(svg, cx, 11, 5.5, pal.gold, 0.94);

      const d = buildKeySilhouettePath({ x, y, w: padW, h: padH, formId: pal.motifId, role: 'iso', archId: arch.archId });
      const cls = ['kb-iso-pad'];
      if (isRoot) cls.push('is-root');
      else if (isChord) cls.push('is-chord-tone');
      else if (isScale) cls.push('is-in-scale');
      if (isInflected && !isRoot) cls.push('is-micro');
      if (isActive) cls.push('is-active');

      const padEl = mkSvg('path', {
        d, class: cls.join(' '),
        stroke: isRoot || isChord ? pal.gold : isInflected ? pal.micro : pal.natStroke,
        'stroke-width': isRoot ? 1.8 : arch.borderW
      });
      padEl.dataset.midi = String(payload.midi);
      padEl.dataset.stepKey = payload.stepKey;
      padEl.dataset.isoPad = '1';
      padEl.dataset.cx = cx.toFixed(1);
      padEl.dataset.cy = cy.toFixed(1);
      bindPointerPayload(padEl, payload, onNoteDown, onNoteUp);
      svg.append(padEl);
      appendKeyFiligree(svg, { x, y, w: padW, h: padH, formId: pal.motifId, role: 'iso', pal });

      if (labelMode !== 'clean') {
        const mainT = mkSvg('text', { x: cx, y: cy + 1, class: 'kb-iso-note' + (isRoot ? ' is-root' : '') + (isChord ? ' is-chord-ink' : '') });
        mainT.textContent = labelMode === 'interval' ? ('+' + mod) : payload.noteName;
        svg.append(mainT);

        if (labelMode !== 'note') {
          const subT = mkSvg('text', { x: cx, y: cy + 15, class: 'kb-iso-sub' + (isInflected ? ' is-inflected' : '') });
          subT.textContent = labelMode === 'hz' ? (Math.round(payload.freqHz) + 'Hz') : fmtCents(payload.centsFrom12Tet);
          svg.append(subT);
        }
      }

      const hTxt = hintForIso(payload.stepKey);
      if (hTxt) {
        const h = mkSvg('text', { x: x + 14, y: y + 14, class: 'kb-iso-hint' });
        h.textContent = hTxt;
        svg.append(h);
      }

      if (r === 0) {
        const rTick = mkSvg('text', { x: cx, y: totalH - 6, class: 'kb-ruler-tick' + (isRoot ? ' is-root' : '') });
        rTick.textContent = div + '-EDO · +' + stepOffset;
        svg.append(rTick);
      }
    }
  }

  svg.append(mkSvg('g', { class: 'kb-resonance-layer', 'pointer-events': 'none' }));
  container.replaceChildren(svg);
}

export function renderConcertKeyboard(container, { state, wolfPcs, onNoteDown, onNoteUp }) {
  if (!container) return 'piano12';
  const pal = resolveAbstractPalette(state);
  const arch = getArchitectureSpec(state?.archId || 'fluid');
  const model = resolveEffectiveKeyboardModel(state);

  if (model === 'tet24') {
    renderTet24AbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp });
    return 'tet24';
  }
  if (model === 'tet32') {
    renderTet32AbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp });
    return 'tet32';
  }
  if (model === 'isomorphic') {
    renderIsomorphicAbstractKeyboard(container, { state, pal, arch, onNoteDown, onNoteUp });
    return 'isomorphic';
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

  const qMap12 = state.pcKeyboardEnabled ? buildActiveQwertyMap(state, 'piano12') : null;
  const hintByMidi = qMap12 ? qMap12.labelByMidi : new Map();

  const whites = [], blacks = [];
  let whiteIdx = 0;
  for (let m = startMidi; m <= endMidi; m += 1) {
    if (BLACK_PCS.has(m % 12)) blacks.push({ midi: m, afterWhiteIdx: whiteIdx });
    else { whites.push({ midi: m, whiteIdx }); whiteIdx += 1; }
  }

  const wingW = 78, topGuideH = 22, keyY = 38, rulerH = 24;
  const wW = 72, wGap = 5.5, wH = 212, bW = 40, bH = 122;
  const keysW = Math.max(1, whites.length) * wW;
  const totalW = keysW + wingW * 2;
  const totalH = keyY + wH + 10 + rulerH;

  const svg = mkSvg('svg', {
    viewBox: '0 0 ' + totalW + ' ' + totalH,
    class: 'concert-kb-svg is-abstract is-sculptural is-piano12',
    'data-kb-model': 'piano12',
    'data-kb-scheme': pal.scheme,
    'data-kb-shape': arch.archId,
    'data-kb-motif': pal.motifId,
    'data-sculpt-form': pal.form.family,
    role: 'group',
    'aria-label': '12-TET Sculptural Abstract Keyboard'
  });
  svg.append(buildAbstractDefs(pal));
  appendOpenSculpturalFrame(svg, { keysW, wingW, topGuideH, keyY, bodyH: wH, pal });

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
    const x = wingW + w.whiteIdx * wW + wGap / 2;
    const pieceW = wW - wGap;
    const cx = x + pieceW / 2;
    const isRoot = pc === rootPc;
    const isChord = Boolean(chordPcs && chordPcs.has(pc));
    const isScale = Boolean(!chordPcs && scalePcs && scalePcs.has(pc));
    const isInflected = Math.abs(Number(info?.centsFrom12Tet) || 0) >= 24;
    const showMed = isRoot || isChord || isScale;

    if (isRoot) appendStar(svg, cx, 11, 6.2, pal.gold, 0.96);
    else if (pc === 0) appendStar(svg, cx, 11, 4.2, pal.gold, 0.45);
    else if (wolfPcs && wolfPcs.has(pc)) appendStar(svg, cx, 11, 5.2, '#e07a5f', 0.92);

    const d = buildKeySilhouettePath({ x, y: keyY, w: pieceW, h: wH, formId: pal.motifId, role: 'natural', archId: arch.archId });
    const cls = ['kb-key-white'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(w.midi)) cls.push('is-active');
    const keyEl = mkSvg('path', {
      d, class: cls.join(' '),
      stroke: isRoot ? pal.gold : pal.natStroke,
      'stroke-width': isRoot ? 1.45 : arch.borderW,
      'data-key-rx': String(arch.keyRx)
    });
    keyEl.dataset.midi = String(w.midi);
    keyEl.dataset.cx = cx.toFixed(1);
    keyEl.dataset.cy = (keyY + 148).toFixed(1);
    bindPointerPayload(keyEl, { model: 'piano12', midi: w.midi, voiceKey: w.midi, stepKey: '', freqHz: info?.freqHz, noteName: info?.noteName, centsFrom12Tet: info?.centsFrom12Tet }, onNoteDown, onNoteUp);
    svg.append(keyEl);
    appendKeyFiligree(svg, { x, y: keyY, w: pieceW, h: wH, formId: pal.motifId, role: 'natural', pal });

    const txt = mainLabel(info, pc, false);
    if (showMed) appendAbstractMedallion(svg, { cx, cy: keyY + 148, r: 16.2, isRoot, isChord, isMicro: isInflected && !isRoot && !isChord, isBlack: false, txt, pal, arch });
    else if (txt) {
      const t = mkSvg('text', { x: cx, y: keyY + 166, class: 'kb-lbl-main is-quiet' });
      t.textContent = txt;
      svg.append(t);
    }

    const sub = subLabel(info);
    if (sub) {
      const cVal = info ? info.centsFrom12Tet : 0;
      const t = mkSvg('text', { x: cx, y: keyY + 190, class: 'kb-lbl-sub' + (Math.abs(cVal) >= 12 ? ' is-inflected' : '') });
      t.textContent = sub;
      svg.append(t);
    }

    const hint = hintByMidi.get(w.midi);
    if (hint) {
      const h = mkSvg('text', { x: cx, y: keyY + 205, class: 'kb-lbl-hint' });
      h.textContent = hint;
      svg.append(h);
    }

    const intLbl = INTERVAL_LABELS_12[((pc - rootPc) % 12 + 12) % 12] || '';
    const rTick = mkSvg('text', { x: cx, y: totalH - 6, class: 'kb-ruler-tick' + (isRoot ? ' is-root' : isScale || isChord ? ' is-in' : '') });
    rTick.textContent = intLbl;
    svg.append(rTick);
  }

  for (const b of blacks) {
    const info = table[b.midi];
    const pc = b.midi % 12;
    const cx = wingW + b.afterWhiteIdx * wW;
    const x = cx - bW / 2;
    const isRoot = pc === rootPc;
    const isChord = Boolean(chordPcs && chordPcs.has(pc));
    const isScale = Boolean(!chordPcs && scalePcs && scalePcs.has(pc));
    const isInflected = Math.abs(Number(info?.centsFrom12Tet) || 0) >= 24;
    const showMed = isRoot || isChord || isScale;

    if (isRoot) appendStar(svg, cx, 11, 6.2, pal.gold, 0.96);
    else if (wolfPcs && wolfPcs.has(pc)) appendStar(svg, cx, 11, 5.2, '#e07a5f', 0.92);

    const dShadow = buildKeySilhouettePath({ x: x + 2.5, y: keyY, w: bW, h: bH + 2, formId: pal.motifId, role: 'chromatic', archId: arch.archId });
    svg.append(mkSvg('path', { d: dShadow, fill: 'rgba(0,0,0,0.34)', 'pointer-events': 'none' }));

    const d = buildKeySilhouettePath({ x, y: keyY - 3, w: bW, h: bH, formId: pal.motifId, role: 'chromatic', archId: arch.archId });
    const cls = ['kb-key-black'];
    if (isRoot) cls.push('is-root');
    if (isScale) cls.push('is-in-scale');
    if (isChord) cls.push('is-chord-tone');
    if (state.activeMidis.has(b.midi)) cls.push('is-active');
    const keyEl = mkSvg('path', { d, class: cls.join(' '), stroke: isRoot ? pal.gold : pal.blkStroke, 'stroke-width': isRoot ? 1.5 : arch.borderW });
    keyEl.dataset.midi = String(b.midi);
    keyEl.dataset.cx = cx.toFixed(1);
    keyEl.dataset.cy = (keyY + 64).toFixed(1);
    bindPointerPayload(keyEl, { model: 'piano12', midi: b.midi, voiceKey: b.midi, stepKey: '', freqHz: info?.freqHz, noteName: info?.noteName, centsFrom12Tet: info?.centsFrom12Tet }, onNoteDown, onNoteUp);
    svg.append(keyEl);
    appendKeyFiligree(svg, { x, y: keyY - 3, w: bW, h: bH, formId: pal.motifId, role: 'chromatic', pal });

    const txtB = mainLabel(info, pc, true);
    if (showMed) appendAbstractMedallion(svg, { cx, cy: keyY + 64, r: 12.6, isRoot, isChord, isMicro: isInflected && !isRoot && !isChord, isBlack: true, txt: txtB, pal, arch });
    else if (txtB) {
      const t = mkSvg('text', { x: cx, y: keyY + 84, class: 'kb-lbl-main is-quiet is-black' });
      t.textContent = txtB;
      svg.append(t);
    }

    const subB = subLabel(info);
    if (subB) {
      const t = mkSvg('text', { x: cx, y: keyY + 102, class: 'kb-lbl-sub is-black' });
      t.textContent = subB;
      svg.append(t);
    }

    const hintB = hintByMidi.get(b.midi);
    if (hintB) {
      const h = mkSvg('text', { x: cx, y: keyY + 16, class: 'kb-lbl-hint is-black' });
      h.textContent = hintB;
      svg.append(h);
    }
  }

  svg.append(mkSvg('g', { class: 'kb-resonance-layer', 'pointer-events': 'none' }));
  container.replaceChildren(svg);
  return 'piano12';
}

export function syncActiveKeyboardKeys(container, activeMidis, activeStepKeys = new Set()) {
  if (!container) return;
  container.querySelectorAll('[data-midi]').forEach((el) => {
    const sk = el.getAttribute('data-step-key');
    if (sk) {
      el.classList.toggle('is-active', activeStepKeys.has(sk));
    } else {
      el.classList.toggle('is-active', activeMidis.has(Number(el.getAttribute('data-midi'))));
    }
  });
}

/**
 * Emite um anel/halo geometrico de ressonancia centrado na peca acionada (respeita a arquitetura ativa).
 * @param {HTMLElement | null} container
 * @param {{ midi?: number, stepKey?: string, isQuarter?: boolean }} payload
 * @param {string} [archId='fluid']
 */
export function triggerKeyResonancePulse(container, payload, archId = 'fluid') {
  if (!container || !payload) return;
  const layer = container.querySelector('.kb-resonance-layer');
  if (!layer) return;

  const esc = (s) => (typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(s) : s.replace(/[^a-zA-Z0-9:_-]/g, ''));
  const target = payload.stepKey
    ? container.querySelector('[data-step-key="' + esc(String(payload.stepKey)) + '"]')
    : container.querySelector('[data-midi="' + Number(payload.midi) + '"]');
  if (!target) return;

  const cx = Number(target.getAttribute('data-cx'));
  const cy = Number(target.getAttribute('data-cy'));
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return;

  while (layer.childElementCount >= 12) {
    layer.firstElementChild?.remove();
  }

  const r = 18;
  const g = mkSvg('g', {
    class: 'kb-resonance-pulse' + (payload.isQuarter ? ' is-micro' : ''),
    transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')'
  });

  let shape;
  if (archId === 'monolith') {
    shape = mkSvg('rect', { x: -r, y: -r, width: r * 2, height: r * 2, class: 'kb-res-ring' });
  } else if (archId === 'faceted') {
    const pts = '0,' + (-r * 1.2) + ' ' + (r * 1.2) + ',0 0,' + (r * 1.2) + ' ' + (-r * 1.2) + ',0';
    shape = mkSvg('polygon', { points: pts, class: 'kb-res-ring' });
  } else if (archId === 'editorial') {
    const oct = [];
    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI / 8) + (i * Math.PI / 4);
      oct.push((Math.cos(ang) * r).toFixed(1) + ',' + (Math.sin(ang) * r).toFixed(1));
    }
    shape = mkSvg('polygon', { points: oct.join(' '), class: 'kb-res-ring' });
  } else {
    shape = mkSvg('circle', { cx: 0, cy: 0, r, class: 'kb-res-ring' });
  }

  g.append(shape);
  layer.append(g);
  setTimeout(() => { try { g.remove(); } catch {} }, 540);
}
