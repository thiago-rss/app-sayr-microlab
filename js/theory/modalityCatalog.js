// @ts-check
/**
 * modalityCatalog.js — Catalogo de Escalas, Modos, Maqamat e Acordes para o Sayr MicroLab v3.3.0
 */
export const INTERVAL_LABELS_12 = Object.freeze([
  '1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'
]);

export const MODALITY_SCALES = Object.freeze([
  Object.freeze({ id: 'major', family: 'western', namePt: 'Maior (Jonico)', nameEn: 'Major (Ionian)', steps12: [0, 2, 4, 5, 7, 9, 11] }),
  Object.freeze({ id: 'dorian', family: 'western', namePt: 'Dorico', nameEn: 'Dorian', steps12: [0, 2, 3, 5, 7, 9, 10] }),
  Object.freeze({ id: 'phrygian', family: 'western', namePt: 'Frigio', nameEn: 'Phrygian', steps12: [0, 1, 3, 5, 7, 8, 10] }),
  Object.freeze({ id: 'lydian', family: 'western', namePt: 'Lidio', nameEn: 'Lydian', steps12: [0, 2, 4, 6, 7, 9, 11] }),
  Object.freeze({ id: 'mixolydian', family: 'western', namePt: 'Mixolidio', nameEn: 'Mixolydian', steps12: [0, 2, 4, 5, 7, 9, 10] }),
  Object.freeze({ id: 'minor_nat', family: 'western', namePt: 'Menor Natural (Eolio)', nameEn: 'Natural Minor (Aeolian)', steps12: [0, 2, 3, 5, 7, 8, 10] }),
  Object.freeze({ id: 'minor_harm', family: 'western', namePt: 'Menor Harmonica', nameEn: 'Harmonic Minor', steps12: [0, 2, 3, 5, 7, 8, 11] }),
  Object.freeze({ id: 'minor_mel', family: 'western', namePt: 'Menor Melodica', nameEn: 'Melodic Minor', steps12: [0, 2, 3, 5, 7, 9, 11] }),
  Object.freeze({ id: 'locrian', family: 'western', namePt: 'Locrio', nameEn: 'Locrian', steps12: [0, 1, 3, 5, 6, 8, 10] }),
  Object.freeze({ id: 'pent_maj', family: 'pentatonic', namePt: 'Pentatonica Maior', nameEn: 'Major Pentatonic', steps12: [0, 2, 4, 7, 9] }),
  Object.freeze({ id: 'pent_min', family: 'pentatonic', namePt: 'Pentatonica Menor', nameEn: 'Minor Pentatonic', steps12: [0, 3, 5, 7, 10] }),
  Object.freeze({ id: 'whole_tone', family: 'symmetric', namePt: 'Tons Inteiros', nameEn: 'Whole Tone', steps12: [0, 2, 4, 6, 8, 10] }),
  Object.freeze({ id: 'diminished_hw', family: 'symmetric', namePt: 'Diminuta (Semi-Tom)', nameEn: 'Half-Whole Diminished', steps12: [0, 1, 3, 4, 6, 7, 9, 10] }),
  Object.freeze({ id: 'maqam_rast', family: 'maqam', namePt: 'Maqam Rast (3a e 7a neutras)', nameEn: 'Maqam Rast (neutral 3rd/7th)', steps12: [0, 2, 4, 5, 7, 9, 11], orientalCents: { 4: -50, 11: -50 } }),
  Object.freeze({ id: 'maqam_bayati', family: 'maqam', namePt: 'Maqam Bayati (2a neutra)', nameEn: 'Maqam Bayati (neutral 2nd)', steps12: [0, 2, 3, 5, 7, 8, 10], orientalCents: { 2: -50 } }),
  Object.freeze({ id: 'maqam_hijaz', family: 'maqam', namePt: 'Maqam Hijaz (2a aum.)', nameEn: 'Maqam Hijaz (aug. 2nd)', steps12: [0, 1, 4, 5, 7, 8, 10], orientalCents: {} }),
  Object.freeze({ id: 'maqam_saba', family: 'maqam', namePt: 'Maqam Saba (4a dim.)', nameEn: 'Maqam Saba (dim. 4th)', steps12: [0, 2, 3, 4, 7, 8, 10], orientalCents: { 2: -50 } }),
  Object.freeze({ id: 'maqam_nahawand', family: 'maqam', namePt: 'Maqam Nahawand', nameEn: 'Maqam Nahawand', steps12: [0, 2, 3, 5, 7, 8, 11], orientalCents: {} }),
  Object.freeze({ id: 'maqam_kurd', family: 'maqam', namePt: 'Maqam Kurd', nameEn: 'Maqam Kurd', steps12: [0, 1, 3, 5, 7, 8, 10], orientalCents: {} }),
  Object.freeze({ id: 'maqam_sikah', family: 'maqam', namePt: 'Maqam Sikah (Tonica neutra)', nameEn: 'Maqam Sikah (neutral tonic)', steps12: [0, 2, 4, 5, 7, 9, 11], orientalCents: { 0: -50, 7: -50 } }),
  Object.freeze({ id: 'chromatic_all', family: 'symmetric', namePt: 'Cromatica (Todas as Teclas)', nameEn: 'Chromatic (All Keys)', steps12: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] })
]);

export const MODALITY_CHORDS = Object.freeze([
  Object.freeze({ id: 'maj', family: 'triad', symbol: '', namePt: 'Maior', nameEn: 'Major', steps12: [0, 4, 7], formula: '1 - 3 - 5' }),
  Object.freeze({ id: 'min', family: 'triad', symbol: 'm', namePt: 'Menor', nameEn: 'Minor', steps12: [0, 3, 7], formula: '1 - b3 - 5' }),
  Object.freeze({ id: 'dim', family: 'triad', symbol: 'dim', namePt: 'Diminuto', nameEn: 'Diminished', steps12: [0, 3, 6], formula: '1 - b3 - b5' }),
  Object.freeze({ id: 'aug', family: 'triad', symbol: 'aug', namePt: 'Aumentado', nameEn: 'Augmented', steps12: [0, 4, 8], formula: '1 - 3 - #5' }),
  Object.freeze({ id: 'sus2', family: 'sus', symbol: 'sus2', namePt: 'Suspenso 2', nameEn: 'Suspended 2', steps12: [0, 2, 7], formula: '1 - 2 - 5' }),
  Object.freeze({ id: 'sus4', family: 'sus', symbol: 'sus4', namePt: 'Suspenso 4', nameEn: 'Suspended 4', steps12: [0, 5, 7], formula: '1 - 4 - 5' }),
  Object.freeze({ id: 'maj7', family: 'seventh', symbol: 'maj7', namePt: 'Setima Maior', nameEn: 'Major 7th', steps12: [0, 4, 7, 11], formula: '1 - 3 - 5 - 7' }),
  Object.freeze({ id: 'dom7', family: 'seventh', symbol: '7', namePt: 'Dominante 7', nameEn: 'Dominant 7th', steps12: [0, 4, 7, 10], formula: '1 - 3 - 5 - b7' }),
  Object.freeze({ id: 'min7', family: 'seventh', symbol: 'm7', namePt: 'Menor 7', nameEn: 'Minor 7th', steps12: [0, 3, 7, 10], formula: '1 - b3 - 5 - b7' }),
  Object.freeze({ id: 'm7b5', family: 'seventh', symbol: 'm7b5', namePt: 'Meio-Diminuto', nameEn: 'Half-Diminished', steps12: [0, 3, 6, 10], formula: '1 - b3 - b5 - b7' }),
  Object.freeze({ id: 'neutral_triad', family: 'micro', symbol: 'n', namePt: 'Triade Neutra (3a -50c)', nameEn: 'Neutral Triad (3rd -50c)', steps12: [0, 4, 7], formula: '1 - 3n (-50c) - 5', orientalCents: { 4: -50 } }),
  Object.freeze({ id: 'harmonic_7', family: 'micro', symbol: '7h', namePt: 'Acorde Harmonico (4:5:6:7)', nameEn: 'Harmonic 7th (4:5:6:7)', steps12: [0, 4, 7, 10], formula: '1 - 3 (-14c) - 5 (+2c) - 7h (-31c)' })
]);

export function getModalityScaleById(id) {
  return MODALITY_SCALES.find((s) => s.id === id) || MODALITY_SCALES[0];
}

export function getModalityChordById(id) {
  return MODALITY_CHORDS.find((c) => c.id === id) || MODALITY_CHORDS[0];
}

export function resolveHighlightPcs(rootPc, steps12) {
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  const set = new Set();
  for (const s of steps12 || [0]) set.add((root + ((Number(s) || 0) % 12 + 12) % 12) % 12);
  return set;
}

export function buildScalePlaybackMidis({ startMidi = 48, rootPc = 0, scaleId = 'major', customScl = null, tuningTable = null }) {
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  const baseMidi = Math.max(24, Math.min(108, (Number(startMidi) || 48) + root));
  if (customScl && customScl.ok) {
    const count = Math.min(24, Math.max(2, Number(customScl.degreeCount) || 12));
    const midis = [];
    for (let i = 0; i <= count; i += 1) {
      const m = baseMidi + i;
      if (m <= 127 && (!tuningTable || tuningTable[m]?.mapped !== false)) midis.push(m);
    }
    if (midis.length >= 2) return midis;
  }
  const sc = getModalityScaleById(scaleId);
  return [...sc.steps12, 12].map((st) => baseMidi + st).filter((m) => m <= 127);
}

export function buildChordPlaybackMidis({ startMidi = 48, rootPc = 0, chordId = 'maj' }) {
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  const baseMidi = Math.max(24, Math.min(96, (Number(startMidi) || 48) + root));
  const ch = getModalityChordById(chordId);
  return ch.steps12.map((st) => baseMidi + st).filter((m) => m <= 127);
}

export function buildOrientalOffsetsForScale(scale, rootPc) {
  const out = new Array(12).fill(0);
  if (!scale || !scale.orientalCents) return out;
  const root = ((Number(rootPc) || 0) % 12 + 12) % 12;
  for (const [degStr, cents] of Object.entries(scale.orientalCents)) {
    const deg = ((Number(degStr) || 0) % 12 + 12) % 12;
    out[(root + deg) % 12] = Number(cents) || 0;
  }
  return out;
}
