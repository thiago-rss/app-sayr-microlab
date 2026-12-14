// @ts-check
/**
 * qwertyMapper.js — Motor de Mapeamento QWERTY & Modelos 12/24/32-TET + Isomorfico (Sayr MicroLab v4.8.0)
 * 100% puro (zero DOM)
 */
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';
import { getModalityScaleById } from '../theory/modalityCatalog.js';
import {
  PHYSICAL_KEY_ROWS_TOP_DOWN,
  getCustomProfileIdFromLayout,
  isCustomLayoutId
} from './qwertyProfiles.js';

export const QUARTER_NAMES_24 = Object.freeze([
  'C', 'C½#', 'C#', 'D½b', 'D', 'D½#', 'Eb', 'E½b', 'E', 'E½#', 'F', 'F½#',
  'F#', 'G½b', 'G', 'G½#', 'Ab', 'A½b', 'A', 'A½#', 'Bb', 'B½b', 'B', 'B½#'
]);

export const QWERTY_LAYOUTS = Object.freeze([
  Object.freeze({ id: 'auto', labelPt: 'Auto (Adaptativo ao Teclado)', labelEn: 'Auto (Adaptive to Keyboard)' }),
  Object.freeze({ id: 'piano_2row', labelPt: 'Piano 2 Fileiras (24 teclas)', labelEn: '2-Row Piano (24 keys)' }),
  Object.freeze({ id: 'linear_4row', labelPt: 'Continuo 4 Fileiras (36 passos)', labelEn: '4-Row Continuous (36 steps)' }),
  Object.freeze({ id: 'harmonic_isomorphic', labelPt: 'Isomorfico (Quintas x Tons)', labelEn: 'Isomorphic (Fifths x Whole-Steps)' })
]);

export const VALID_QWERTY_LAYOUTS = new Set(QWERTY_LAYOUTS.map((l) => l.id));

const PIANO_2ROW_ROWS = Object.freeze([
  Object.freeze([['Digit2', '2', 13], ['Digit3', '3', 15], ['Digit5', '5', 18], ['Digit6', '6', 20], ['Digit7', '7', 22]]),
  Object.freeze([['KeyQ', 'Q', 12], ['KeyW', 'W', 14], ['KeyE', 'E', 16], ['KeyR', 'R', 17], ['KeyT', 'T', 19], ['KeyY', 'Y', 21], ['KeyU', 'U', 23]]),
  Object.freeze([['KeyS', 'S', 1], ['KeyD', 'D', 3], ['KeyG', 'G', 6], ['KeyH', 'H', 8], ['KeyJ', 'J', 10]]),
  Object.freeze([['KeyZ', 'Z', 0], ['KeyX', 'X', 2], ['KeyC', 'C', 4], ['KeyV', 'V', 5], ['KeyB', 'B', 7], ['KeyN', 'N', 9], ['KeyM', 'M', 11]])
]);

const FOUR_ROW_CODES_BOTTOM_UP = Object.freeze([
  PHYSICAL_KEY_ROWS_TOP_DOWN[3],
  PHYSICAL_KEY_ROWS_TOP_DOWN[2],
  PHYSICAL_KEY_ROWS_TOP_DOWN[1],
  PHYSICAL_KEY_ROWS_TOP_DOWN[0]
]);

export function resolveEffectiveKeyboardModel(state) {
  const pref = state?.keyboardModel || 'auto';
  if (pref === 'piano12' || pref === 'tet24' || pref === 'tet32' || pref === 'isomorphic') return pref;
  if (state?.compareEqual12Tet) return 'piano12';
  const sclDeg = Number(state?.customScl?.degreeCount || 0);
  const edoN = Number(state?.customEdoN || 0);
  if (sclDeg === 32 || edoN === 32 || state?.temperamentId === 'edo_32tet') return 'tet32';
  if (sclDeg === 24 || edoN === 24 || state?.temperamentId === 'arabic_24tet') return 'tet24';
  if ((sclDeg >= 5 && ![12, 24, 32].includes(sclDeg)) || (edoN >= 5 && ![12, 24, 32].includes(edoN))) return 'isomorphic';
  const sc = getModalityScaleById(state?.modalityScaleId);
  if (sc && sc.family === 'maqam' && sc.orientalCents && Object.keys(sc.orientalCents).length > 0) return 'tet24';
  return 'piano12';
}

export function resolveEffectiveQwertyLayout(state, effectiveModel = resolveEffectiveKeyboardModel(state)) {
  const pref = state?.qwertyLayout || 'auto';
  if (isCustomLayoutId(pref)) {
    const pid = getCustomProfileIdFromLayout(pref);
    const hit = (state?.customQwertyProfiles || []).find((p) => p.id === pid);
    if (hit) return pref;
  }
  if (pref === 'piano_2row' || pref === 'linear_4row' || pref === 'harmonic_isomorphic') return pref;
  if (effectiveModel === 'isomorphic') return 'harmonic_isomorphic';
  return effectiveModel === 'piano12' ? 'piano_2row' : 'linear_4row';
}

export function resolveIsomorphicDivision(state) {
  const sclDeg = Number(state?.customScl?.degreeCount || 0);
  const edoN = Number(state?.customEdoN || 0);
  if (sclDeg >= 5 && sclDeg <= 72) return sclDeg;
  if (edoN >= 5 && edoN <= 72) return edoN;
  if (state?.temperamentId === 'edo_32tet') return 32;
  if (state?.temperamentId === 'arabic_24tet') return 24;
  return 12;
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
    : stepsPerOct === 12
      ? ((NOTE_NAMES_12[modStep] || 'C') + octNum)
      : (stepsPerOct + '#' + modStep);
  return {
    model: stepsPerOct === 32 ? 'tet32' : stepsPerOct === 24 ? 'tet24' : 'isomorphic',
    midi: nearestMidi,
    voiceKey,
    stepKey: stepsPerOct + ':' + stepIdx,
    stepIndex: stepIdx,
    modStep,
    stepsPerOct,
    isQuarter: stepsPerOct === 24 && (modStep % 2 === 1),
    freqHz,
    noteName,
    centsFrom12Tet
  };
}

export function buildStepPayloadForModel(stepOffset, model, state) {
  const startMidi = Number(state.startMidi) || 48;
  if (model === 'piano12') {
    const midi = Math.max(24, Math.min(108, startMidi + stepOffset));
    const entry = state.tuningTable?.[midi];
    if (!entry || !entry.mapped) return null;
    return {
      model: 'piano12',
      midi,
      voiceKey: midi,
      stepKey: '',
      stepIndex: stepOffset,
      modStep: midi % 12,
      stepsPerOct: 12,
      isQuarter: false,
      freqHz: entry.freqHz,
      noteName: entry.noteName,
      centsFrom12Tet: entry.centsFrom12Tet
    };
  }
  if (model === 'isomorphic') {
    const div = resolveIsomorphicDivision(state);
    if (div === 12 && !state.customScl?.ok && !state.customEdoN) {
      const midi = Math.max(24, Math.min(108, startMidi + stepOffset));
      const entry = state.tuningTable?.[midi];
      if (!entry || !entry.mapped) return null;
      return {
        model: 'isomorphic',
        midi,
        voiceKey: midi,
        stepKey: 'iso:' + stepOffset,
        stepIndex: stepOffset,
        modStep: midi % 12,
        stepsPerOct: 12,
        isQuarter: false,
        freqHz: entry.freqHz,
        noteName: entry.noteName,
        centsFrom12Tet: entry.centsFrom12Tet
      };
    }
    const p = buildMicroStepPayload(stepOffset, div, state);
    return { ...p, model: 'isomorphic', stepKey: 'iso:' + stepOffset };
  }
  const stepsPerOct = model === 'tet32' ? 32 : 24;
  return buildMicroStepPayload(stepOffset, stepsPerOct, state);
}

export function getIsomorphicGenerators(div, layout = 'wicki_hayden') {
  const fifth = Math.max(1, Math.round(div * Math.log2(1.5)));
  const majorSecond = Math.max(1, Math.round(div * Math.log2(9 / 8)));
  const majorThird = Math.max(1, Math.round(div * Math.log2(1.25)));
  if (layout === 'harmonic_table') {
    return { colStep: majorThird, rowStep: fifth };
  }
  return { colStep: majorSecond, rowStep: fifth };
}

export function buildActiveQwertyMap(state, effectiveModel = resolveEffectiveKeyboardModel(state)) {
  const layoutPref = String(state?.qwertyLayout || 'auto');
  const effectiveLayout = resolveEffectiveQwertyLayout(state, effectiveModel);
  const byCode = new Map();
  const bindingsSnapshot = Object.create(null);
  const labelByMidi = new Map();
  const labelByStepKey = new Map();
  const rows = [];

  const registerItem = (code, keyLabel, stepOffset) => {
    const payload = buildStepPayloadForModel(stepOffset, effectiveModel, state);
    if (!payload) return null;
    const item = { code, keyLabel, stepOffset, payload };
    byCode.set(code, item);
    bindingsSnapshot[code] = stepOffset;
    if (payload.stepKey) {
      if (!labelByStepKey.has(payload.stepKey)) labelByStepKey.set(payload.stepKey, keyLabel);
    } else if (!labelByMidi.has(payload.midi)) {
      labelByMidi.set(payload.midi, keyLabel);
    }
    return item;
  };

  let customProfile = null;
  if (isCustomLayoutId(effectiveLayout)) {
    const pid = getCustomProfileIdFromLayout(effectiveLayout);
    customProfile = (state?.customQwertyProfiles || []).find((p) => p.id === pid) || null;
  }

  if (customProfile) {
    PHYSICAL_KEY_ROWS_TOP_DOWN.forEach((rawRow, rIdx) => {
      const items = [];
      for (const [code, lbl] of rawRow) {
        const hasBind = Object.prototype.hasOwnProperty.call(customProfile.bindings || {}, code);
        if (hasBind) {
          const stepOff = Number(customProfile.bindings[code]);
          const it = registerItem(code, lbl, stepOff);
          if (it) items.push(it);
        } else {
          items.push({ code, keyLabel: lbl, stepOffset: null, payload: null });
        }
      }
      rows.push({ rowId: 'cust-' + rIdx, kind: 'custom-row', items });
    });
  } else if (effectiveLayout === 'piano_2row') {
    const rowKinds = ['upper-black', 'upper-white', 'lower-black', 'lower-white'];
    PIANO_2ROW_ROWS.forEach((rawRow, rIdx) => {
      const items = [];
      for (const [code, lbl, off] of rawRow) {
        const it = registerItem(code, lbl, Number(off));
        if (it) items.push(it);
      }
      rows.push({ rowId: 'p2-' + rIdx, kind: rowKinds[rIdx], items });
    });
  } else if (effectiveLayout === 'linear_4row') {
    const builtBottomUp = [];
    let stepCursor = 0;
    for (let r = 0; r < FOUR_ROW_CODES_BOTTOM_UP.length; r += 1) {
      const items = [];
      for (const [code, lbl] of FOUR_ROW_CODES_BOTTOM_UP[r]) {
        const it = registerItem(code, lbl, stepCursor);
        if (it) items.push(it);
        stepCursor += 1;
      }
      builtBottomUp.push({ rowId: 'lin-' + r, kind: 'linear-row', items });
    }
    for (let i = builtBottomUp.length - 1; i >= 0; i -= 1) rows.push(builtBottomUp[i]);
  } else {
    const div = effectiveModel === 'isomorphic' ? resolveIsomorphicDivision(state) : (effectiveModel === 'tet32' ? 32 : effectiveModel === 'tet24' ? 24 : 12);
    const { colStep, rowStep } = getIsomorphicGenerators(div, state?.isomorphicLayout || 'wicki_hayden');
    const builtBottomUp = [];
    for (let r = 0; r < FOUR_ROW_CODES_BOTTOM_UP.length; r += 1) {
      const items = [];
      FOUR_ROW_CODES_BOTTOM_UP[r].forEach(([code, lbl], c) => {
        const off = r * rowStep + c * colStep;
        const it = registerItem(code, lbl, off);
        if (it) items.push(it);
      });
      builtBottomUp.push({ rowId: 'iso-' + r, kind: 'iso-row', items });
    }
    for (let i = builtBottomUp.length - 1; i >= 0; i -= 1) rows.push(builtBottomUp[i]);
  }

  return {
    layoutPref,
    effectiveLayout,
    customProfile,
    model: effectiveModel,
    rows,
    byCode,
    bindingsSnapshot: Object.assign({}, bindingsSnapshot),
    labelByMidi,
    labelByStepKey
  };
}
