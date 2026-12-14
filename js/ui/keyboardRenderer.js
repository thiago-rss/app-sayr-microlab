// @ts-check
const SVG_NS = 'http://www.w3.org/2000/svg';
const BLACK_PCS = new Set([1, 3, 6, 8, 10]);
const INTERVAL_LBLS_12 = Object.freeze(['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7']);

const QUARTER_LABELS_24 = Object.freeze([
  'C', 'C+50', 'C#', 'D-50', 'D', 'D+50', 'D#', 'E-50',
  'E', 'E+50', 'F', 'F+50', 'F#', 'G-50', 'G', 'G+50',
  'G#', 'A-50', 'A', 'A+50', 'A#', 'B-50', 'B', 'B+50'
]);

const fmtC = (c) => {
  const n = Math.round(Number(c) || 0);
  return n === 0 ? '0c' : (n > 0 ? '+' : '') + n + 'c';
};

export function resolveVisualKeyboardModel(opts = {}) {
  const pref = opts.visualModel || 'auto';
  if (pref === 'piano12' || pref === 'tet24' || pref === 'tet32' || pref === 'edo_keys' || pref === 'isomorphic' || pref === 'harmonic_table' || pref === 'janko' || pref === 'dual_manual') return pref;
  if (opts.compareEqual12Tet) return 'piano12';
  if (opts.customScl && opts.customScl.ok) {
    if (opts.customScl.degreeCount === 24) return 'tet24';
    if (opts.customScl.degreeCount === 32) return 'tet32';
    return 'edo_keys';
  }
  if (opts.temperamentId === 'arabic_24tet') return 'tet24';
  return 'piano12';
}

const octavesOf = (keyCount) => ((Number(keyCount) || 12) >= 36 ? 3 : (Number(keyCount) || 12) >= 24 ? 2 : 1);

function bindPtr(el, payload, onNoteDown, onNoteUp) {
  el.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    try { el.setPointerCapture(ev.pointerId); } catch {}
    onNoteDown(payload);
  });
  const up = (ev) => { ev.preventDefault(); onNoteUp(payload); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}

function renderTet24VisualKeyboard(container, opts) {
  const { startMidi, keyCount, a4Hz = 440, rootPc = 0, activeKeys, keyHintsById = null, onNoteDown, onNoteUp } = opts;
  const totalSteps = octavesOf(keyCount) * 24;
  const baseEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);
  const kW = 30, kH = 164;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalSteps * kW} ${kH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-tet24');

  for (let i = 0; i < totalSteps; i += 1) {
    const stepInOct = i % 24;
    const oct = Math.floor((startMidi + Math.floor(i / 2)) / 12) - 1;
    const freqHz = baseEqFreq * Math.pow(2, (i * 50) / 1200);
    const nearestMidi = Math.max(0, Math.min(127, Math.round(startMidi + i / 2)));
    const centsFrom12Tet = Number((1200 * Math.log2(freqHz / (a4Hz * Math.pow(2, (nearestMidi - 69) / 12)))).toFixed(1));
    const isQuarter = i % 2 !== 0;
    const isChrom = !isQuarter && BLACK_PCS.has((i / 2) % 12);
    const isRoot = Math.floor(stepInOct / 2) === rootPc && !isQuarter;

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(i * kW));
    rect.setAttribute('y', isQuarter ? '18' : '0');
    rect.setAttribute('width', String(kW - 1));
    rect.setAttribute('height', String(isQuarter ? kH - 18 : kH));
    rect.setAttribute('rx', '3');
    rect.dataset.midi = String(nearestMidi);
    rect.dataset.step24 = String(i);
    const cls = ['key-micro-step', isQuarter ? 'is-quarter' : isChrom ? 'is-chrom' : 'is-natural'];
    if (isRoot) cls.push('is-root');
    if (activeKeys && activeKeys.has(i)) cls.push('is-active');
    rect.setAttribute('class', cls.join(' '));
    bindPtr(rect, { midi: nearestMidi, stepIndex: i, freqHz, centsFrom12Tet, degree: stepInOct, noteName: QUARTER_LABELS_24[stepInOct] + oct }, onNoteDown, onNoteUp);
    svg.append(rect);

    const lbl = document.createElementNS(SVG_NS, 'text');
    lbl.setAttribute('x', String(i * kW + kW / 2));
    lbl.setAttribute('y', String(kH - 24));
    lbl.setAttribute('class', 'key-micro-label' + (isQuarter || isChrom ? ' is-dark-fg' : ''));
    lbl.textContent = QUARTER_LABELS_24[stepInOct];
    svg.append(lbl);

    const cLbl = document.createElementNS(SVG_NS, 'text');
    cLbl.setAttribute('x', String(i * kW + kW / 2));
    cLbl.setAttribute('y', String(kH - 9));
    cLbl.setAttribute('class', 'key-micro-cents' + (isQuarter || isChrom ? ' is-dark-fg' : ''));
    cLbl.textContent = fmtC(centsFrom12Tet);
    svg.append(cLbl);

    const hint = keyHintsById ? (keyHintsById.get(i) || '') : '';
    if (hint) {
      const hLbl = document.createElementNS(SVG_NS, 'text');
      hLbl.setAttribute('x', String(i * kW + kW / 2));
      hLbl.setAttribute('y', isQuarter ? '32' : '14');
      hLbl.setAttribute('class', 'key-pc-hint' + (isQuarter || isChrom ? ' is-black' : ''));
      hLbl.textContent = hint;
      svg.append(hLbl);
    }
  }
  container.replaceChildren(svg);
}

function renderTet32VisualKeyboard(container, opts) {
  const { startMidi, keyCount, a4Hz = 440, activeKeys, keyHintsById = null, onNoteDown, onNoteUp } = opts;
  const totalSteps = Math.min(2, octavesOf(keyCount)) * 32;
  const stepCents = 1200 / 32;
  const baseEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);
  const kW = 28, kH = 160;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalSteps * kW} ${kH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-tet32');

  for (let i = 0; i < totalSteps; i += 1) {
    const deg32 = i % 32;
    const freqHz = baseEqFreq * Math.pow(2, (i * stepCents) / 1200);
    const nearestMidi = Math.max(0, Math.min(127, Math.round(startMidi + (i * stepCents) / 100)));
    const centsFrom12Tet = Number((1200 * Math.log2(freqHz / (a4Hz * Math.pow(2, (nearestMidi - 69) / 12)))).toFixed(1));
    const isAnchor = deg32 % 8 === 0;
    const isAlt = deg32 % 2 === 1;

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(i * kW));
    rect.setAttribute('y', isAlt ? '14' : '0');
    rect.setAttribute('width', String(kW - 1));
    rect.setAttribute('height', String(isAlt ? kH - 14 : kH));
    rect.setAttribute('rx', '2');
    rect.dataset.midi = String(nearestMidi);
    rect.dataset.step32 = String(i);
    const cls = ['key-micro-step', isAnchor ? 'is-root' : isAlt ? 'is-quarter' : 'is-natural'];
    if (activeKeys && activeKeys.has(i)) cls.push('is-active');
    rect.setAttribute('class', cls.join(' '));
    bindPtr(rect, { midi: nearestMidi, stepIndex: i, freqHz, centsFrom12Tet, degree: deg32, noteName: '32#' + deg32 }, onNoteDown, onNoteUp);
    svg.append(rect);

    const lbl = document.createElementNS(SVG_NS, 'text');
    lbl.setAttribute('x', String(i * kW + kW / 2));
    lbl.setAttribute('y', String(kH - 22));
    lbl.setAttribute('class', 'key-micro-label' + (isAlt ? ' is-dark-fg' : ''));
    lbl.textContent = String(deg32);
    svg.append(lbl);

    const cLbl = document.createElementNS(SVG_NS, 'text');
    cLbl.setAttribute('x', String(i * kW + kW / 2));
    cLbl.setAttribute('y', String(kH - 8));
    cLbl.setAttribute('class', 'key-micro-cents' + (isAlt ? ' is-dark-fg' : ''));
    cLbl.textContent = fmtC(centsFrom12Tet);
    svg.append(cLbl);

    const hint = keyHintsById ? (keyHintsById.get(i) || '') : '';
    if (hint) {
      const hLbl = document.createElementNS(SVG_NS, 'text');
      hLbl.setAttribute('x', String(i * kW + kW / 2));
      hLbl.setAttribute('y', isAlt ? '26' : '13');
      hLbl.setAttribute('class', 'key-pc-hint' + (isAlt ? ' is-black' : ''));
      hLbl.textContent = hint;
      svg.append(hLbl);
    }
  }
  container.replaceChildren(svg);
}

function renderEdoVisualKeyboard(container, opts) {
  const { startMidi, keyCount, a4Hz = 440, customScl, activeKeys, keyHintsById = null, onNoteDown, onNoteUp } = opts;
  const degCount = customScl && customScl.ok ? customScl.degreeCount : 19;
  const periodCents = customScl && customScl.ok ? customScl.periodCents : 1200;
  const centsList = customScl && customScl.ok ? customScl.cents : Array.from({ length: degCount + 1 }, (_, i) => (periodCents * i) / degCount);
  const totalKeys = Math.min(48, degCount * octavesOf(keyCount));
  const baseEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);
  const kW = 30, kH = 162;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalKeys * kW} ${kH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-edo');

  for (let k = 0; k < totalKeys; k += 1) {
    const cycle = Math.floor(k / degCount);
    const deg = k % degCount;
    const centsFromStart = cycle * periodCents + (centsList[deg] || 0);
    const freqHz = baseEqFreq * Math.pow(2, centsFromStart / 1200);
    const nearestMidi = Math.max(0, Math.min(127, Math.round(startMidi + centsFromStart / 100)));
    const centsFrom12Tet = Number((1200 * Math.log2(freqHz / (a4Hz * Math.pow(2, (nearestMidi - 69) / 12)))).toFixed(1));

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(k * kW));
    rect.setAttribute('y', '0');
    rect.setAttribute('width', String(kW - 1));
    rect.setAttribute('height', String(kH));
    rect.setAttribute('rx', '3');
    rect.dataset.midi = String(nearestMidi);
    rect.dataset.edoStep = String(k);
    const cls = ['key-micro-step', deg === 0 ? 'is-root' : 'is-natural'];
    if (activeKeys && activeKeys.has(k)) cls.push('is-active');
    rect.setAttribute('class', cls.join(' '));
    bindPtr(rect, { midi: nearestMidi, stepIndex: k, freqHz, centsFrom12Tet, degree: deg, noteName: 'd' + deg }, onNoteDown, onNoteUp);
    svg.append(rect);

    const lbl = document.createElementNS(SVG_NS, 'text');
    lbl.setAttribute('x', String(k * kW + kW / 2));
    lbl.setAttribute('y', String(kH - 23));
    lbl.setAttribute('class', 'key-micro-label');
    lbl.textContent = 'd' + deg;
    svg.append(lbl);

    const cLbl = document.createElementNS(SVG_NS, 'text');
    cLbl.setAttribute('x', String(k * kW + kW / 2));
    cLbl.setAttribute('y', String(kH - 9));
    cLbl.setAttribute('class', 'key-micro-cents');
    cLbl.textContent = Math.round(centsFromStart) + 'c';
    svg.append(cLbl);

    const hint = keyHintsById ? (keyHintsById.get(k) || '') : '';
    if (hint) {
      const hLbl = document.createElementNS(SVG_NS, 'text');
      hLbl.setAttribute('x', String(k * kW + kW / 2));
      hLbl.setAttribute('y', '14');
      hLbl.setAttribute('class', 'key-pc-hint');
      hLbl.textContent = hint;
      svg.append(hLbl);
    }
  }
  container.replaceChildren(svg);
}


function renderIsomorphicVisualKeyboard(container, opts) {
  const { startMidi, a4Hz = 440, rootPc = 0, tuningTable, customScl, temperamentId, compareEqual12Tet, activeKeys, activeMidis, onNoteDown, onNoteUp } = opts;
  const rows = 4;
  const cols = 8;
  const padW = 74;
  const padH = 44;
  const gap = 6;
  const rowShift = 24;
  const svgW = cols * (padW + gap) + rowShift * (rows - 1) + 12;
  const svgH = rows * (padH + gap) + 12;

  const isEdo = !compareEqual12Tet && customScl && customScl.ok;
  const is24 = !compareEqual12Tet && !isEdo && temperamentId === 'arabic_24tet';
  const degCount = isEdo ? customScl.degreeCount : (is24 ? 24 : 12);
  const periodCents = isEdo ? customScl.periodCents : 1200;
  const centsList = isEdo
    ? customScl.cents
    : Array.from({ length: degCount + 1 }, (_, i) => (periodCents * i) / degCount);

  // Passos isomorficos (Wicki-Hayden): +2 deg horizontal, +7 deg (quinta) diagonal cima-dir
  const stepX = isEdo ? Math.max(1, Math.round(degCount / 6)) : (is24 ? 2 : 2);
  const stepUp = isEdo ? Math.max(2, Math.round((degCount * 7) / 12)) : (is24 ? 14 : 7);
  const baseEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-isomorphic');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Isomorphic Microtonal Grid');

  let idx = 0;
  for (let r = rows - 1; r >= 0; r -= 1) {
    const rowFromBottom = (rows - 1) - r;
    const offsetX = 6 + rowFromBottom * rowShift;
    const y = 6 + r * (padH + gap);

    for (let c = 0; c < cols; c += 1) {
      const x = offsetX + c * (padW + gap);
      const totalStep = c * stepX + rowFromBottom * stepUp;
      let midi;
      let freqHz;
      let centsFrom12Tet;
      let noteName;
      let isRoot;

      if (!isEdo && !is24 && tuningTable) {
        midi = Math.max(0, Math.min(127, startMidi + totalStep));
        const info = tuningTable[midi];
        freqHz = info ? info.freqHz : baseEqFreq * Math.pow(2, totalStep / 12);
        centsFrom12Tet = info ? info.centsFrom12Tet : 0;
        noteName = info ? info.noteName : ('#' + midi);
        isRoot = (midi % 12) === rootPc;
      } else {
        const cycle = Math.floor(totalStep / degCount);
        const deg = ((totalStep % degCount) + degCount) % degCount;
        const centsFromStart = cycle * periodCents + (centsList[deg] || 0);
        freqHz = baseEqFreq * Math.pow(2, centsFromStart / 1200);
        midi = Math.max(0, Math.min(127, Math.round(startMidi + centsFromStart / 100)));
        centsFrom12Tet = Number((1200 * Math.log2(freqHz / (a4Hz * Math.pow(2, (midi - 69) / 12)))).toFixed(1));
        noteName = is24 ? (QUARTER_LABELS_24[deg] + (Math.floor(midi / 12) - 1)) : ('d' + deg + '+' + cycle);
        isRoot = deg === 0;
      }

      const padStepId = idx;
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(padW));
      rect.setAttribute('height', String(padH));
      rect.setAttribute('rx', '7');
      rect.dataset.midi = String(midi);
      rect.dataset.isoStep = String(padStepId);

      const cls = ['key-iso'];
      if (isRoot) cls.push('is-root');
      else if (c % 2 === 1) cls.push('is-alt');
      if ((activeKeys && activeKeys.has(padStepId)) || (!isEdo && !is24 && activeMidis && activeMidis.has(midi))) {
        cls.push('is-active');
      }
      rect.setAttribute('class', cls.join(' '));
      bindPtr(rect, { midi, stepIndex: padStepId, freqHz, centsFrom12Tet, degree: totalStep, noteName }, onNoteDown, onNoteUp);
      svg.append(rect);

      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', String(x + padW / 2));
      lbl.setAttribute('y', String(y + 19));
      lbl.setAttribute('class', 'key-iso-label');
      lbl.textContent = noteName;
      svg.append(lbl);

      const cLbl = document.createElementNS(SVG_NS, 'text');
      cLbl.setAttribute('x', String(x + padW / 2));
      cLbl.setAttribute('y', String(y + 34));
      cLbl.setAttribute('class', 'key-iso-cents');
      cLbl.textContent = fmtC(centsFrom12Tet);
      svg.append(cLbl);

      idx += 1;
    }
  }

  container.replaceChildren(svg);
}


function renderExtraIsomorphicKeyboard(container, opts, variant) {
  const { startMidi, a4Hz = 440, rootPc = 0, tuningTable, customScl, temperamentId, compareEqual12Tet, activeKeys, activeMidis, onNoteDown, onNoteUp } = opts;
  const isJanko = variant === 'janko';
  const rows = 4;
  const cols = isJanko ? 9 : 8;
  const padW = isJanko ? 66 : 74;
  const padH = 44;
  const gap = 6;
  const rowShift = isJanko ? 34 : 26;
  const svgW = cols * (padW + gap) + rowShift * (isJanko ? 1 : (rows - 1)) + 16;
  const svgH = rows * (padH + gap) + 12;

  const isEdo = !compareEqual12Tet && customScl && customScl.ok;
  const is24 = !compareEqual12Tet && !isEdo && temperamentId === 'arabic_24tet';
  const degCount = isEdo ? customScl.degreeCount : (is24 ? 24 : 12);
  const periodCents = isEdo ? customScl.periodCents : 1200;
  const centsList = isEdo
    ? customScl.cents
    : Array.from({ length: degCount + 1 }, (_, i) => (periodCents * i) / degCount);

  const stepX = isJanko
    ? (isEdo ? Math.max(1, Math.round(degCount / 6)) : (is24 ? 4 : 2))
    : (isEdo ? Math.max(1, Math.round((degCount * 4) / 12)) : (is24 ? 8 : 4));
  const stepUp = isJanko
    ? (isEdo ? Math.max(1, Math.round(degCount / 12)) : (is24 ? 2 : 1))
    : (isEdo ? Math.max(2, Math.round((degCount * 7) / 12)) : (is24 ? 14 : 7));
  const baseEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-isomorphic is-' + variant);
  svg.setAttribute('data-iso-layout', variant);
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', isJanko ? 'Janko Isomorphic Keyboard' : 'Harmonic Table Isomorphic Grid');

  let idx = 0;
  for (let r = rows - 1; r >= 0; r -= 1) {
    const rowFromBottom = (rows - 1) - r;
    const offsetX = isJanko
      ? (6 + (rowFromBottom % 2 === 1 ? rowShift : 0))
      : (6 + rowFromBottom * rowShift);
    const y = 6 + r * (padH + gap);

    for (let c = 0; c < cols; c += 1) {
      const x = offsetX + c * (padW + gap);
      const totalStep = isJanko
        ? (c * stepX + (rowFromBottom % 2) * stepUp + Math.floor(rowFromBottom / 2) * degCount)
        : (c * stepX + rowFromBottom * stepUp);

      let midi;
      let freqHz;
      let centsFrom12Tet;
      let noteName;
      let isRoot;

      if (!isEdo && !is24 && tuningTable) {
        midi = Math.max(0, Math.min(127, startMidi + totalStep));
        const info = tuningTable[midi];
        freqHz = info ? info.freqHz : baseEqFreq * Math.pow(2, totalStep / 12);
        centsFrom12Tet = info ? info.centsFrom12Tet : 0;
        noteName = info ? info.noteName : ('#' + midi);
        isRoot = (midi % 12) === rootPc;
      } else {
        const cycle = Math.floor(totalStep / degCount);
        const deg = ((totalStep % degCount) + degCount) % degCount;
        const centsFromStart = cycle * periodCents + (centsList[deg] || 0);
        freqHz = baseEqFreq * Math.pow(2, centsFromStart / 1200);
        midi = Math.max(0, Math.min(127, Math.round(startMidi + centsFromStart / 100)));
        centsFrom12Tet = Number((1200 * Math.log2(freqHz / (a4Hz * Math.pow(2, (midi - 69) / 12)))).toFixed(1));
        noteName = is24 ? (QUARTER_LABELS_24[deg] + (Math.floor(midi / 12) - 1)) : ('d' + deg + '+' + cycle);
        isRoot = deg === 0;
      }

      const padStepId = idx;
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', String(padW));
      rect.setAttribute('height', String(padH));
      rect.setAttribute('rx', isJanko ? '5' : '11');
      rect.dataset.midi = String(midi);
      rect.dataset.isoStep = String(padStepId);

      const cls = ['key-iso'];
      if (isRoot) cls.push('is-root');
      else if ((isJanko && rowFromBottom % 2 === 1) || (!isJanko && (r + c) % 2 === 1)) cls.push('is-alt');
      if ((activeKeys && activeKeys.has(padStepId)) || (!isEdo && !is24 && activeMidis && activeMidis.has(midi))) {
        cls.push('is-active');
      }
      rect.setAttribute('class', cls.join(' '));
      bindPtr(rect, { midi, stepIndex: padStepId, freqHz, centsFrom12Tet, degree: totalStep, noteName }, onNoteDown, onNoteUp);
      svg.append(rect);

      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', String(x + padW / 2));
      lbl.setAttribute('y', String(y + 19));
      lbl.setAttribute('class', 'key-iso-label');
      lbl.textContent = noteName;
      svg.append(lbl);

      const cLbl = document.createElementNS(SVG_NS, 'text');
      cLbl.setAttribute('x', String(x + padW / 2));
      cLbl.setAttribute('y', String(y + 34));
      cLbl.setAttribute('class', 'key-iso-cents');
      cLbl.textContent = fmtC(centsFrom12Tet);
      svg.append(cLbl);

      idx += 1;
    }
  }

  container.replaceChildren(svg);
}


function renderDualManualKeyboard(container, opts) {
  const { startMidi, keyCount, tuningTable, equal12Table, rootPc, activeMidis, wolfPcs = new Set(), onNoteDown, onNoteUp } = opts;
  const endMidi = Math.min(127, startMidi + octavesOf(keyCount) * 12 - 1);
  const whites = [];
  const blacks = [];
  let whiteIdx = 0;
  for (let m = startMidi; m <= endMidi; m += 1) {
    if (BLACK_PCS.has(m % 12)) blacks.push({ midi: m, afterWhiteIdx: whiteIdx });
    else { whites.push({ midi: m, whiteIdx }); whiteIdx += 1; }
  }

  const wW = 48;
  const wH = 128;
  const bW = 30;
  const bH = 76;
  const gapY = 14;
  const totalW = Math.max(1, whites.length) * wW;
  const totalH = wH * 2 + gapY;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalW} ${totalH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-dual-manual');
  svg.setAttribute('data-manual-mode', 'dual');
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Dual Manual Comparison Keyboard (Upper Active / Lower 12-TET)');

  const drawManual = (yTop, tableRef, manualTag) => {
    for (const w of whites) {
      const info = tableRef?.[w.midi];
      const freqHz = info ? info.freqHz : 261.63;
      const cents = info ? info.centsFrom12Tet : 0;
      const noteName = info ? info.noteName : ('#' + w.midi);
      const isRoot = (w.midi % 12) === rootPc;
      const isActive = Boolean(activeMidis && activeMidis.has(w.midi));

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(w.whiteIdx * wW + 1));
      rect.setAttribute('y', String(yTop));
      rect.setAttribute('width', String(wW - 2));
      rect.setAttribute('height', String(wH));
      rect.setAttribute('rx', '5');
      rect.dataset.midi = String(w.midi);
      rect.dataset.manual = manualTag;
      rect.setAttribute('class', ['key-white', isRoot ? 'is-root' : '', isActive ? 'is-active' : ''].filter(Boolean).join(' '));
      bindPtr(rect, { midi: w.midi, freqHz, centsFrom12Tet: cents, noteName }, onNoteDown, onNoteUp);
      svg.append(rect);

      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', String(w.whiteIdx * wW + wW / 2));
      lbl.setAttribute('y', String(yTop + wH - 22));
      lbl.setAttribute('class', 'key-label-white');
      lbl.textContent = noteName;
      svg.append(lbl);

      const cLbl = document.createElementNS(SVG_NS, 'text');
      cLbl.setAttribute('x', String(w.whiteIdx * wW + wW / 2));
      cLbl.setAttribute('y', String(yTop + wH - 8));
      cLbl.setAttribute('class', 'key-cents-white');
      cLbl.textContent = fmtC(cents);
      svg.append(cLbl);
    }

    for (const b of blacks) {
      const info = tableRef?.[b.midi];
      const freqHz = info ? info.freqHz : 277.18;
      const cents = info ? info.centsFrom12Tet : 0;
      const noteName = info ? info.noteName : ('#' + b.midi);
      const isRoot = (b.midi % 12) === rootPc;
      const isWolf = manualTag === 'upper' && wolfPcs.has(b.midi % 12);
      const isActive = Boolean(activeMidis && activeMidis.has(b.midi));
      const x = b.afterWhiteIdx * wW - bW / 2;

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(yTop));
      rect.setAttribute('width', String(bW));
      rect.setAttribute('height', String(bH));
      rect.setAttribute('rx', '4');
      rect.dataset.midi = String(b.midi);
      rect.dataset.manual = manualTag;
      rect.setAttribute('class', ['key-black', isRoot ? 'is-root' : '', isWolf ? 'is-wolf' : '', isActive ? 'is-active' : ''].filter(Boolean).join(' '));
      bindPtr(rect, { midi: b.midi, freqHz, centsFrom12Tet: cents, noteName }, onNoteDown, onNoteUp);
      svg.append(rect);
    }
  };

  drawManual(0, tuningTable, 'upper');
  drawManual(wH + gapY, equal12Table || tuningTable, 'lower');
  container.replaceChildren(svg);
}

export function renderMicrotonalKeyboard(container, opts) {
  const model = resolveVisualKeyboardModel(opts);
  const activeKeys = opts.activeKeys || new Set();
  const keyHintsById = opts.keyHintsById || null;
  if (model === 'tet24') { renderTet24VisualKeyboard(container, { ...opts, activeKeys, keyHintsById }); return model; }
  if (model === 'tet32') { renderTet32VisualKeyboard(container, { ...opts, activeKeys, keyHintsById }); return model; }
  if (model === 'edo_keys') { renderEdoVisualKeyboard(container, { ...opts, activeKeys, keyHintsById }); return model; }
  if (model === 'isomorphic') { renderIsomorphicVisualKeyboard(container, { ...opts, activeKeys }); return model; }
  if (model === 'harmonic_table') { renderExtraIsomorphicKeyboard(container, { ...opts, activeKeys }, 'harmonic_table'); return model; }
  if (model === 'janko') { renderExtraIsomorphicKeyboard(container, { ...opts, activeKeys }, 'janko'); return model; }
  if (model === 'dual_manual') { renderDualManualKeyboard(container, opts); return model; }

  const {
    startMidi, keyCount, tuningTable, rootPc, activeMidis, wolfPcs = new Set(),
    highlightPcs = null, chordPcs = null, keyLabelMode = 'note_cents',
    onNoteDown, onNoteUp
  } = opts;
  const hasScaleHighlight = Boolean(highlightPcs && highlightPcs.size > 0 && highlightPcs.size < 12);
  const hasChordHighlight = Boolean(chordPcs && chordPcs.size > 0);
  const formatMainLbl = (info, pc, isBlack) => {
    if (keyLabelMode === 'clean') return '';
    if (keyLabelMode === 'interval') return INTERVAL_LBLS_12[((pc - (rootPc || 0)) % 12 + 12) % 12] || '';
    const raw = info ? info.noteName : '';
    return isBlack ? raw.replace(/\d+$/, '') : raw;
  };
  const formatSubLbl = (info) => {
    if (keyLabelMode === 'clean' || keyLabelMode === 'note') return '';
    if (keyLabelMode === 'hz') return info && info.freqHz ? Math.round(info.freqHz) + '' : '';
    const cVal = info ? info.centsFrom12Tet : 0;
    return info && info.mapped ? fmtC(cVal) : 'x';
  };
  const endMidi = Math.min(127, startMidi + octavesOf(keyCount) * 12 - 1);
  const whites = [], blacks = [];
  let whiteIdx = 0;
  for (let m = startMidi; m <= endMidi; m += 1) {
    if (BLACK_PCS.has(m % 12)) blacks.push({ midi: m, afterWhiteIdx: whiteIdx });
    else { whites.push({ midi: m, whiteIdx }); whiteIdx += 1; }
  }
  const wW = 46, wH = 158, bW = 28, bH = 95, feltH = 5;
  const totalW = Math.max(1, whites.length) * wW;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${totalW} ${wH}`);
  svg.setAttribute('class', 'micro-keyboard-svg is-piano12');

  const defs = document.createElementNS(SVG_NS, 'defs');
  const mkGrad = (id, stops) => {
    const g = document.createElementNS(SVG_NS, 'linearGradient');
    g.setAttribute('id', id);
    g.setAttribute('x1', '0'); g.setAttribute('y1', '0'); g.setAttribute('x2', '0'); g.setAttribute('y2', '1');
    for (const [off, col] of stops) {
      const s = document.createElementNS(SVG_NS, 'stop');
      s.setAttribute('offset', off); s.setAttribute('stop-color', col);
      g.append(s);
    }
    return g;
  };
  defs.append(
    mkGrad('microIvoryGrad', [['0%', '#fcf9f2'], ['78%', '#f4ede0'], ['100%', '#e6dcc8']]),
    mkGrad('microRootIvoryGrad', [['0%', '#faecc8'], ['75%', '#eed7a4'], ['100%', '#dfc080']]),
    mkGrad('microEbonyGrad', [['0%', '#352f29'], ['16%', '#1f1b17'], ['88%', '#14110f'], ['100%', '#0a0908']]),
    mkGrad('microActiveKeyGrad', [['0%', '#e7bc6c'], ['100%', '#c28b32']])
  );
  svg.append(defs);

  const felt = document.createElementNS(SVG_NS, 'rect');
  felt.setAttribute('x', '0'); felt.setAttribute('y', '0');
  felt.setAttribute('width', String(totalW)); felt.setAttribute('height', String(feltH));
  felt.setAttribute('fill', '#6d1f1d');
  svg.append(felt);

  for (const w of whites) {
    const info = tuningTable[w.midi];
    const pc = w.midi % 12;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(w.whiteIdx * wW));
    rect.setAttribute('y', String(feltH));
    rect.setAttribute('width', String(wW));
    rect.setAttribute('height', String(wH - feltH));
    rect.setAttribute('rx', '4');
    rect.dataset.midi = String(w.midi);
    const cls = ['key-white'];
    if (pc === rootPc) cls.push('is-root');
    if (hasChordHighlight) {
      cls.push(chordPcs.has(pc) ? 'is-chord-tone' : 'is-out-scale');
    } else if (hasScaleHighlight) {
      cls.push(highlightPcs.has(pc) ? 'is-in-scale' : 'is-out-scale');
    }
    if (wolfPcs.has(pc)) cls.push('is-wolf');
    if (activeMidis && activeMidis.has(w.midi)) cls.push('is-active');
    rect.setAttribute('class', cls.join(' '));
    bindPtr(rect, info || { midi: w.midi, freqHz: info?.freqHz, noteName: info?.noteName || '', centsFrom12Tet: info?.centsFrom12Tet || 0 }, onNoteDown, onNoteUp);
    svg.append(rect);

    const mainTxt = formatMainLbl(info, pc, false);
    if (mainTxt) {
      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', String(w.whiteIdx * wW + wW / 2));
      lbl.setAttribute('y', String(wH - 26));
      lbl.setAttribute('class', 'key-label-main');
      lbl.textContent = mainTxt;
      svg.append(lbl);
    }

    const subTxt = formatSubLbl(info);
    if (subTxt) {
      const cLbl = document.createElementNS(SVG_NS, 'text');
      cLbl.setAttribute('x', String(w.whiteIdx * wW + wW / 2));
      cLbl.setAttribute('y', String(wH - 10));
      const cVal = info ? info.centsFrom12Tet : 0;
      cLbl.setAttribute('class', 'key-cents-badge' + (Math.round(cVal) === 0 && keyLabelMode === 'note_cents' ? ' is-zero' : ''));
      cLbl.textContent = subTxt;
      svg.append(cLbl);
    }

    const hintW = keyHintsById ? keyHintsById.get(w.midi) : '';
    if (hintW) {
      const hLbl = document.createElementNS(SVG_NS, 'text');
      hLbl.setAttribute('x', String(w.whiteIdx * wW + wW / 2));
      hLbl.setAttribute('y', String(wH - 42));
      hLbl.setAttribute('class', 'key-pc-hint');
      hLbl.textContent = hintW;
      svg.append(hLbl);
    }
  }

  for (const b of blacks) {
    const info = tuningTable[b.midi];
    const pc = b.midi % 12;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(b.afterWhiteIdx * wW - bW / 2));
    rect.setAttribute('y', String(feltH));
    rect.setAttribute('width', String(bW));
    rect.setAttribute('height', String(bH - feltH));
    rect.setAttribute('rx', '3');
    rect.dataset.midi = String(b.midi);
    const cls = ['key-black'];
    if (pc === rootPc) cls.push('is-root');
    if (hasChordHighlight) {
      cls.push(chordPcs.has(pc) ? 'is-chord-tone' : 'is-out-scale');
    } else if (hasScaleHighlight) {
      cls.push(highlightPcs.has(pc) ? 'is-in-scale' : 'is-out-scale');
    }
    if (wolfPcs.has(pc)) cls.push('is-wolf');
    if (activeMidis && activeMidis.has(b.midi)) cls.push('is-active');
    rect.setAttribute('class', cls.join(' '));
    bindPtr(rect, info || { midi: b.midi, freqHz: info?.freqHz, noteName: info?.noteName || '', centsFrom12Tet: info?.centsFrom12Tet || 0 }, onNoteDown, onNoteUp);
    svg.append(rect);

    const mainTxtB = formatMainLbl(info, pc, true);
    if (mainTxtB) {
      const lbl = document.createElementNS(SVG_NS, 'text');
      lbl.setAttribute('x', String(b.afterWhiteIdx * wW));
      lbl.setAttribute('y', String(bH - 24));
      lbl.setAttribute('class', 'key-label-black');
      lbl.textContent = mainTxtB;
      svg.append(lbl);
    }

    const subTxtB = formatSubLbl(info);
    if (subTxtB) {
      const cLbl = document.createElementNS(SVG_NS, 'text');
      cLbl.setAttribute('x', String(b.afterWhiteIdx * wW));
      cLbl.setAttribute('y', String(bH - 9));
      const cVal = info ? info.centsFrom12Tet : 0;
      cLbl.setAttribute('class', 'key-cents-badge is-black' + (Math.round(cVal) === 0 && keyLabelMode === 'note_cents' ? ' is-zero' : ''));
      cLbl.textContent = subTxtB;
      svg.append(cLbl);
    }

    const hintB = keyHintsById ? keyHintsById.get(b.midi) : '';
    if (hintB) {
      const hLbl = document.createElementNS(SVG_NS, 'text');
      hLbl.setAttribute('x', String(b.afterWhiteIdx * wW));
      hLbl.setAttribute('y', '16');
      hLbl.setAttribute('class', 'key-pc-hint is-black');
      hLbl.textContent = hintB;
      svg.append(hLbl);
    }
  }
  container.replaceChildren(svg);
  return model;
}

export function updateActiveKeyboardKeys(container, activeMidis, activeStepIndices = new Set()) {
  container.querySelectorAll('rect[data-midi]').forEach((r) => {
    const stepAttr = r.getAttribute('data-step24') ?? r.getAttribute('data-step32') ?? r.getAttribute('data-edo-step') ?? r.getAttribute('data-iso-step');
    if (stepAttr !== null) {
      r.classList.toggle('is-active', Boolean(activeStepIndices && activeStepIndices.has(Number(stepAttr))));
    } else {
      r.classList.toggle('is-active', Boolean(activeMidis && activeMidis.has(Number(r.getAttribute('data-midi')))));
    }
  });
}
