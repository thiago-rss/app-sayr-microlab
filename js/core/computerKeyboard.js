// @ts-check
/**
 * computerKeyboard.js — Controlador de Teclado do Computador Microtonal Completo
 * Suporta: Piano 12-Key, 24-TET Micro (quartos de tom), 32-TET Micro (32 passos/oitava) e Contínuo EDO/Scala.
 * Usa KeyboardEvent.code (posição física das teclas, compatível com ABNT2, US, FR, AR e TR).
 */

export const PC_KEY_MODES = Object.freeze(['auto', 'piano12', 'tet24_micro', 'tet32_micro', 'edo_linear']);

const QUARTER_TONE_NAMES = Object.freeze([
  'C', 'C#q', 'C#', 'Dbq',
  'D', 'D#q', 'D#', 'Ebq',
  'E', 'E#q', 'F', 'F#q',
  'F#', 'Gbq', 'G', 'G#q',
  'G#', 'Abq', 'A', 'A#q',
  'A#', 'Bbq', 'B', 'B#q'
]);

/** Layout Piano 12-Key (2 oitavas: fileira Z..M + fileira Q..I com sustenidos acima) */
export const PIANO_12_BINDINGS = Object.freeze([
  { code: 'KeyZ', label: 'Z', offset: 0 },
  { code: 'KeyS', label: 'S', offset: 1 },
  { code: 'KeyX', label: 'X', offset: 2 },
  { code: 'KeyD', label: 'D', offset: 3 },
  { code: 'KeyC', label: 'C', offset: 4 },
  { code: 'KeyV', label: 'V', offset: 5 },
  { code: 'KeyG', label: 'G', offset: 6 },
  { code: 'KeyB', label: 'B', offset: 7 },
  { code: 'KeyH', label: 'H', offset: 8 },
  { code: 'KeyN', label: 'N', offset: 9 },
  { code: 'KeyJ', label: 'J', offset: 10 },
  { code: 'KeyM', label: 'M', offset: 11 },
  { code: 'KeyQ', label: 'Q', offset: 12 },
  { code: 'Digit2', label: '2', offset: 13 },
  { code: 'KeyW', label: 'W', offset: 14 },
  { code: 'Digit3', label: '3', offset: 15 },
  { code: 'KeyE', label: 'E', offset: 16 },
  { code: 'KeyR', label: 'R', offset: 17 },
  { code: 'Digit5', label: '5', offset: 18 },
  { code: 'KeyT', label: 'T', offset: 19 },
  { code: 'Digit6', label: '6', offset: 20 },
  { code: 'KeyY', label: 'Y', offset: 21 },
  { code: 'Digit7', label: '7', offset: 22 },
  { code: 'KeyU', label: 'U', offset: 23 },
  { code: 'KeyI', label: 'I', offset: 24 }
]);

/** Layout 24-TET Micro (24 passos de quarto de tom: Z..M = 0..11, Q..P = 12..21, 1..= = 22..24) */
export const TET24_MICRO_BINDINGS = Object.freeze([
  { code: 'KeyZ', label: 'Z', step24: 0 },
  { code: 'KeyS', label: 'S', step24: 1 },
  { code: 'KeyX', label: 'X', step24: 2 },
  { code: 'KeyD', label: 'D', step24: 3 },
  { code: 'KeyC', label: 'C', step24: 4 },
  { code: 'KeyF', label: 'F', step24: 5 },
  { code: 'KeyV', label: 'V', step24: 6 },
  { code: 'KeyG', label: 'G', step24: 7 },
  { code: 'KeyB', label: 'B', step24: 8 },
  { code: 'KeyH', label: 'H', step24: 9 },
  { code: 'KeyN', label: 'N', step24: 10 },
  { code: 'KeyJ', label: 'J', step24: 11 },
  { code: 'KeyM', label: 'M', step24: 12 },
  { code: 'KeyQ', label: 'Q', step24: 13 },
  { code: 'Digit2', label: '2', step24: 14 },
  { code: 'KeyW', label: 'W', step24: 15 },
  { code: 'Digit3', label: '3', step24: 16 },
  { code: 'KeyE', label: 'E', step24: 17 },
  { code: 'KeyR', label: 'R', step24: 18 },
  { code: 'Digit5', label: '5', step24: 19 },
  { code: 'KeyT', label: 'T', step24: 20 },
  { code: 'Digit6', label: '6', step24: 21 },
  { code: 'KeyY', label: 'Y', step24: 22 },
  { code: 'Digit7', label: '7', step24: 23 },
  { code: 'KeyU', label: 'U', step24: 24 }
]);

/** Layout 32-TET Micro (32 passos de 37.5c em 2 bancos de 16 teclas físicas) */
const BANK_A_16 = Object.freeze([
  ['KeyZ', 'Z'], ['KeyS', 'S'], ['KeyX', 'X'], ['KeyD', 'D'],
  ['KeyC', 'C'], ['KeyF', 'F'], ['KeyV', 'V'], ['KeyG', 'G'],
  ['KeyB', 'B'], ['KeyH', 'H'], ['KeyN', 'N'], ['KeyJ', 'J'],
  ['KeyM', 'M'], ['KeyK', 'K'], ['Comma', ','], ['KeyL', 'L']
]);

const BANK_B_16 = Object.freeze([
  ['KeyQ', 'Q'], ['Digit2', '2'], ['KeyW', 'W'], ['Digit3', '3'],
  ['KeyE', 'E'], ['Digit4', '4'], ['KeyR', 'R'], ['Digit5', '5'],
  ['KeyT', 'T'], ['Digit6', '6'], ['KeyY', 'Y'], ['Digit7', '7'],
  ['KeyU', 'U'], ['Digit8', '8'], ['KeyI', 'I'], ['Digit9', '9']
]);

export const TET32_MICRO_BINDINGS = Object.freeze([
  ...BANK_A_16.map(([code, label], idx) => Object.freeze({ code, label, step32: idx })),
  ...BANK_B_16.map(([code, label], idx) => Object.freeze({ code, label, step32: 16 + idx }))
]);

/** Layout Contínuo Microtonal / EDO (4 fileiras físicas = 36 passos contínuos de graus) */
const EDO_ROWS = Object.freeze([
  [
    ['KeyZ', 'Z'], ['KeyX', 'X'], ['KeyC', 'C'], ['KeyV', 'V'], ['KeyB', 'B'],
    ['KeyN', 'N'], ['KeyM', 'M'], ['Comma', ','], ['Period', '.']
  ],
  [
    ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D'], ['KeyF', 'F'], ['KeyG', 'G'],
    ['KeyH', 'H'], ['KeyJ', 'J'], ['KeyK', 'K'], ['KeyL', 'L']
  ],
  [
    ['KeyQ', 'Q'], ['KeyW', 'W'], ['KeyE', 'E'], ['KeyR', 'R'], ['KeyT', 'T'],
    ['KeyY', 'Y'], ['KeyU', 'U'], ['KeyI', 'I'], ['KeyO', 'O'], ['KeyP', 'P']
  ],
  [
    ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'],
    ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0']
  ]
]);

export const EDO_LINEAR_BINDINGS = Object.freeze(
  EDO_ROWS.flat().map(([code, label], idx) => Object.freeze({ code, label, offset: idx }))
);

/**
 * Resolve qual layout físico usar com base na preferência e no modelo microtonal ativo.
 * @param {{ mode: string, temperamentId?: string, isCustomScala: boolean, degreeCount?: number }} opts
 * @returns {'piano12' | 'tet24_micro' | 'tet32_micro' | 'edo_linear'}
 */
export function resolveEffectivePcKeyMode(opts) {
  if (opts.mode === 'piano12' || opts.mode === 'tet24_micro' || opts.mode === 'tet32_micro' || opts.mode === 'edo_linear') {
    return opts.mode;
  }
  const deg = Number(opts.degreeCount || 12);
  if (opts.temperamentId === 'arabic_24tet' || (opts.isCustomScala && deg === 24)) {
    return 'tet24_micro';
  }
  if (opts.isCustomScala && deg === 32) {
    return 'tet32_micro';
  }
  if (opts.isCustomScala && deg !== 12) {
    return 'edo_linear';
  }
  return 'piano12';
}

function stepFreqAndCents(startMidi, a4Hz, totalCentsFromStart) {
  const startEqFreq = a4Hz * Math.pow(2, (startMidi - 69) / 12);
  const freqHz = startEqFreq * Math.pow(2, totalCentsFromStart / 1200);
  const nearestMidi = Math.max(0, Math.min(127, Math.round(startMidi + totalCentsFromStart / 100)));
  const nearestEqFreq = a4Hz * Math.pow(2, (nearestMidi - 69) / 12);
  const centsFrom12Tet = Number((1200 * Math.log2(freqHz / nearestEqFreq)).toFixed(2));
  return { freqHz, nearestMidi, centsFrom12Tet };
}

/**
 * Constrói o mapa bidirecional code <-> nota microtonal para o modelo microtonal atual.
 * @param {{
 *   mode: string,
 *   temperamentId?: string,
 *   startMidi: number,
 *   a4Hz?: number,
 *   isCustomScala: boolean,
 *   degreeCount?: number,
 *   tuningTable: Array<{ midi: number, mapped: boolean, freqHz: number, centsFrom12Tet: number, degree: number, noteName: string }>
 * }} opts
 */
export function buildComputerKeyboardMap(opts) {
  const effectiveMode = resolveEffectivePcKeyMode(opts);
  const a4Hz = Math.max(380, Math.min(480, Number(opts.a4Hz) || 440));
  const startMidi = Math.max(0, Math.min(127, Number(opts.startMidi) || 48));

  /** @type {Map<string, { code: string, label: string, midi: number, entry: any }>} */
  const byCode = new Map();
  /** @type {Map<number, string>} */
  const labelByMidi = new Map();
  /** @type {Array<{ code: string, label: string, midi: number, entry: any }>} */
  const items = [];

  if (effectiveMode === 'tet24_micro') {
    for (const b of TET24_MICRO_BINDINGS) {
      const centsFromStart = b.step24 * 50;
      const { freqHz, nearestMidi, centsFrom12Tet } = stepFreqAndCents(startMidi, a4Hz, centsFromStart);
      const qIdx = ((b.step24 % 24) + 24) % 24;
      const oct = Math.floor(nearestMidi / 12) - 1;
      const entry = {
        midi: nearestMidi,
        mapped: true,
        freqHz,
        centsFrom12Tet,
        degree: b.step24,
        noteName: QUARTER_TONE_NAMES[qIdx] + oct
      };
      const item = { code: b.code, label: b.label, midi: nearestMidi, entry };
      byCode.set(b.code, item);
      if (!labelByMidi.has(nearestMidi)) labelByMidi.set(nearestMidi, b.label);
      items.push(item);
    }
    return { effectiveMode, byCode, labelByMidi, items };
  }

  if (effectiveMode === 'tet32_micro') {
    const stepCents = 1200 / 32;
    for (const b of TET32_MICRO_BINDINGS) {
      const centsFromStart = b.step32 * stepCents;
      const { freqHz, nearestMidi, centsFrom12Tet } = stepFreqAndCents(startMidi, a4Hz, centsFromStart);
      const entry = {
        midi: nearestMidi,
        mapped: true,
        freqHz,
        centsFrom12Tet,
        degree: b.step32,
        noteName: '32#' + b.step32
      };
      const item = { code: b.code, label: b.label, midi: nearestMidi, entry };
      byCode.set(b.code, item);
      if (!labelByMidi.has(nearestMidi)) labelByMidi.set(nearestMidi, b.label);
      items.push(item);
    }
    return { effectiveMode, byCode, labelByMidi, items };
  }

  const bindings = effectiveMode === 'edo_linear' ? EDO_LINEAR_BINDINGS : PIANO_12_BINDINGS;
  for (const b of bindings) {
    const midi = Math.max(0, Math.min(127, startMidi + b.offset));
    const entry = opts.tuningTable?.[midi] || null;
    if (!entry || !entry.mapped) continue;
    const item = { code: b.code, label: b.label, midi, entry };
    byCode.set(b.code, item);
    if (!labelByMidi.has(midi)) {
      labelByMidi.set(midi, b.label);
    }
    items.push(item);
  }

  return {
    effectiveMode,
    byCode,
    labelByMidi,
    items
  };
}
