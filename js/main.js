// @ts-check
/**
 * main.js — Orquestrador Principal do Sayr MicroLab (Sayr Audio Labs · Fase 1 v0.1.0)
 */
import {
  THEMES,
  ARCHITECTURES,
  applyStudioThemeToDom,
  loadSavedThemePalette,
  saveThemePalette,
  normalizeShapeId
} from './core/themes.js';
import {
  NOTE_NAMES_12,
  HISTORICAL_TEMPERAMENTS,
  getTemperamentById,
  parseScalaScl,
  parseScalaKbm,
  generateEdoScl,
  buildMidiTuningTable
} from './theory/scalaKbm.js';
import { midiMpeBridge } from './audio/midiMpeBridge.js';
import { BleMidiBridge, buildMtsOctaveTuning2BytePacket } from './audio/bleMidiBridge.js';
import { PianoSynthEngine, PIANO_TIMBRES } from './audio/pianoSynthEngine.js';
import {
  MicTuningCapturer,
  buildCapturedScaleFromSamples,
  capturedScaleToScl
} from './audio/micTuningCapture.js';
import { renderMicrotonalKeyboard, resolveVisualKeyboardModel, updateActiveKeyboardKeys } from './ui/keyboardRenderer.js';
import { renderPolyphonicAstrolabe, renderBeatingMatrix } from './ui/opticsView.js';
import { VALID_LANGS, getMicroCopy } from './core/microI18n.js';
import { encodeSessionHash, decodeSessionHash, buildCrossStudioUrls } from './core/urlState.js';
import { buildComputerKeyboardMap } from './core/computerKeyboard.js';
import { MicroCommandPalette } from './ui/commandPalette.js';
import {
  exportActiveToScl,
  exportActiveToKbm,
  exportActiveScaleToMidiBytes,
  exportSayrPackJson,
  parseSayrPackJson
} from './theory/microExporters.js';
import { getListenSeeLessons } from './theory/listenSeeLessons.js';
import { SayrBroadcastSync } from './core/sayrSyncBridge.js';
import {
  VELOCITY_CURVES,
  applyVelocityCurve,
  loadSavedOrientalBanks,
  saveOrientalBanksToStorage
} from './theory/hardwarePro.js';
import { buildMtsSingleNotePacket } from './audio/bleMidiBridge.js';
import {
  EAR_DRILL_CATEGORIES,
  createEarQuestion,
  evaluateEarAnswer,
  getEarItemLabel
} from './theory/microEarTrainer.js';
import {
  PROGRESSION_PRESETS,
  ProgressionLoopPlayer,
  getProgressionLabel,
  resolveStepMidis,
  clampProgressionBpm
} from './theory/progressionPlayer.js';
import { buildActiveScaleCents } from './theory/microExporters.js';
import {
  computeDissonanceCurve,
  getCirclePresetOffsets,
  analyzeCircleOfFifths,
  circleOfFifthsToScl,
  CIRCLE_PRESETS
} from './theory/dissonanceAndFifths.js';
import {
  renderDissonanceCurveView,
  renderCircleOfFifthsView
} from './ui/acousticsLabView.js';
import {
  ASSIGNMENT_TEMPLATES,
  buildTeacherAssignmentPack,
  buildPrintableSheetModel
} from './theory/teacherAndSheets.js';
import { renderPrintableSheetView } from './ui/printableSheetView.js';
import { buildStudentSessionReport } from './theory/studentSessionReport.js';
import { RATIO_PRESETS, buildCustomEdoSclText, buildRatiosSclText } from './theory/edoAndRatiosGenerator.js';
import { SessionPracticeLog } from './theory/sessionPracticeLog.js';
import { listCompareReferenceSystems, compareTuningSystems, exportComparisonCsv } from './theory/systemComparator.js';
import { renderSystemComparatorView } from './ui/systemComparatorView.js';
import { StageSetlistStore } from './theory/stageSetlist.js';
import { renderStageSetlistView } from './ui/stageSetlistView.js';
import { StudioHelpModalController } from './ui/studioHelpModalView.js';
import { PhraseTrailTracker } from './theory/phraseTrailDiagnostics.js';
import { renderPhraseTrailAndDiagnostics } from './ui/phraseTrailView.js';
import { EarSpacedReviewStore } from './theory/earSpacedReview.js';
import { renderEarSrsView } from './ui/earSrsView.js';
import { HandsFreePedalMapper } from './theory/handsFreePedal.js';
import { TapTempoTracker, SpeedTrainerController } from './theory/rhythmSpeedTools.js';
import { renderHandsFreePedalView } from './ui/handsFreePedalView.js';
import { ATELIER_COMPARTMENTS, loadSavedCompartment, saveCompartmentId, applyAtelierCompartment } from './ui/atelierCompartments.js';
import { createThemeBrandMedallionSvg } from './core/themeGraphics.js';
import { getModalityScaleById, getModalityChordById, resolveHighlightPcs, buildScalePlaybackMidis } from './theory/modalityCatalog.js';
import { renderSystemDossier } from './ui/systemDossierView.js';
import { renderBottomDockView } from './ui/bottomDockView.js';
import { mountStudioCapsule } from './ui/capsuleView.js';
import { mountAudioCalibrationPanel } from './ui/audioCalibrationPanel.js';
import { createAtelierIcon } from './ui/atelierIcons.js';
import { buildSisterStudioUrl } from './core/sisterStudioLinks.js';
import { ModalDroneEngine } from './audio/modalDroneEngine.js';
import { loadSavedSignalChainState, saveSignalChainState } from './audio/audioSignalChain.js';
import { isAudioWorkletCapable } from './audio/workletPitchBridge.js';
import { renderStudioDiagnosticsView } from './ui/studioDiagnosticsView.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const STORAGE_LANG = 'sayr_microlab_lang_v1';
const STORAGE_ARCH = 'sayr_arch_shape_v1';

const ORIENTAL_PRESETS = Object.freeze([
  { id: 'reset', label: 'Reset', offsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'rast_c', label: 'Rast (C)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, -50] },
  { id: 'bayati_d', label: 'Bayati (D)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'saba_d', label: 'Saba (D)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'sikah_e', label: 'Sikah (E½b)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, -50] },
  { id: 'hijaz_d', label: 'Hijaz (D)', offsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50] }
]);

const pressedPcCodes = new Map();

const state = {
  lang: 'pt',
  themeId: 'damascus_oud',
  archId: 'fluid',
  temperamentId: 'meantone_quarter',
  entityId: 'rast',
  rootPc: 0,
  a4Hz: 440,
  fineTuneCents: 0,
  modalityTab: 'scales',
  modalityScaleId: 'major',
  modalityChordId: 'maj',
  scaleHighlightOn: true,
  keyLabelMode: 'note_cents',
  masterVolume: 0.85,
  metroBpm: 120,
  metroMeter: 'meter_4_4',
  timbre: 'grand_piano',
  stretchEnabled: false,
  compareEqual12Tet: false,
  sustain: false,
  startMidi: 48,
  keyCount: 24,
  visualKeyboardModel: 'auto',
  activeStepIndices: new Set(),
  zenMode: false,
  chordBuilderMode: false,
  activeLessonId: '',
  fifthsPresetId: 'meantone_quarter',
  fifthsOffsets: getCirclePresetOffsets('meantone_quarter'),
  micActive: false,
  micEngine: 'idle',
  micRefHz: 261.63,
  micLastHz: 0,
  micLastNote: '',
  micLastCents: 0,
  /** @type {number[]} */
  micSamplesHz: [],
  micProfileId: 'piano',
  micPresetId: 'AUTO',
  micGate: 0.008,
  masterFxPresetId: 'STUDIO_BALANCED',
  compareRefId: 'equal_12tet',
  colorblindMode: false,
  earSrsMode: true,
  atelierCompartment: loadSavedCompartment(),
  atelierSubHeading: '',
  progId: 'baroque_cadence',
  progBpm: 72,
  progPlaying: false,
  progStepText: '',
  /** @type {number[]} */
  progLastOffsets: [],
  earCategory: 'thirds',
  /** @type {ReturnType<typeof createEarQuestion> | null} */
  earQuestion: null,
  earStats: { total: 0, correctCount: 0, streak: 0, bestStreak: 0, accuracyPct: 0 },
  earFeedback: '',
  velocityCurve: 'linear',
  orientalBanks: loadSavedOrientalBanks(),
  assignmentTplId: ASSIGNMENT_TEMPLATES[0].id,
  assignmentTitle: '',
  studentName: '',
  customEdoDivs: 19,
  dronePlaying: false,
  orientalOffsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  /** @type {ReturnType<typeof parseScalaScl> | null} */
  customScl: null,
  /** @type {ReturnType<typeof parseScalaKbm> | null} */
  customKbm: null,
  scalaLabel: '',
  mpeThruEnabled: true,
  bleConnected: false,
  bleName: '',
  /** @type {Set<number>} */
  activeMidis: new Set(),
  pcKeyboardEnabled: true,
  pcKeyboardMode: 'auto',
  /** @type {ReturnType<typeof buildComputerKeyboardMap> | null} */
  pcKeyMap: null,
  /** @type {ReturnType<typeof buildMidiTuningTable>} */
  tuningTable: []
};

const synth = new PianoSynthEngine();
const bleBridge = new BleMidiBridge();
const micCapturer = new MicTuningCapturer();
const stageSetlist = new StageSetlistStore();
const phraseTrail = new PhraseTrailTracker(4, 4500);
const earSrs = new EarSpacedReviewStore();
const handsFreePedal = new HandsFreePedalMapper();
const tapTempo = new TapTempoTracker();
const speedTrainer = new SpeedTrainerController();
/** @type {StudioHelpModalController | null} */
let helpModal = null;
const progressionPlayer = new ProgressionLoopPlayer();
const modalDrone = new ModalDroneEngine();
const sessionLog = new SessionPracticeLog(30);
sessionLog.record('init', 'Sayr MicroLab v3.3.0 ready');
let syncBridge = null;

function pushStudioSyncState() {
  syncBridge?.broadcastState({
    lang: state.lang,
    themeId: state.themeId,
    archId: state.archId,
    a4Hz: state.a4Hz,
    temperamentId: state.temperamentId
  });
}

function mkEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

function safeRead(key, fb) {
  try { return localStorage.getItem(key) || fb; } catch { return fb; }
}

function safeWrite(key, val) {
  try { localStorage.setItem(key, val); } catch {}
}

function createMedallionSvg(accent) {
  const themeId = document.documentElement.dataset.theme || state.themeId || 'damascus_oud';
  return createThemeBrandMedallionSvg(themeId, accent || '');
}

function syncCssVars(themeObj) {
  const root = document.documentElement;
  const cs = getComputedStyle(root);
  const pick = (...names) => {
    for (const n of names) {
      const v = cs.getPropertyValue(n).trim();
      if (v) return v;
    }
    return '';
  };
  const isLight = themeObj?.mode === 'light' || themeObj?.isLight === true;
  const bg = pick('--bg-app', '--bg-deep', '--bg-primary') || (isLight ? '#f4efe6' : '#12100d');
  const surface = pick('--bg-panel', '--bg-card', '--bg-surface') || (isLight ? '#fcf9f2' : '#1b1713');
  const surface2 = isLight ? '#efe8dc' : '#241f1a';
  const text = pick('--text-main', '--text-primary') || (isLight ? '#1f1a14' : '#f3ebe0');
  const muted = pick('--text-secondary', '--text-muted') || (isLight ? '#574c3e' : '#b7aa97');
  const accent = pick('--accent-gold', '--accent-primary', '--accent') || (themeObj?.swatch?.[1] || '#d4a654');
  const border = pick('--border-subtle', '--border-color') || (isLight ? 'rgba(31,26,20,0.16)' : 'rgba(243,235,224,0.16)');

  root.style.setProperty('--micro-bg', bg);
  root.style.setProperty('--micro-surface', surface);
  root.style.setProperty('--micro-surface-2', surface2);
  root.style.setProperty('--micro-text', text);
  root.style.setProperty('--micro-muted', muted);
  root.style.setProperty('--micro-accent', accent);
  root.style.setProperty('--micro-accent-fg', isLight ? '#ffffff' : '#12100d');
  root.style.setProperty('--micro-border', border);
  root.dataset.microMode = isLight ? 'light' : 'dark';
}

function recomputeTuningTable() {
  if (state.compareEqual12Tet) {
    state.tuningTable = buildMidiTuningTable({
      temperamentId: 'equal_12tet',
      a4Hz: state.a4Hz,
      rootPc: state.rootPc
    });
  } else if (state.customScl && state.customScl.ok) {
    state.tuningTable = buildMidiTuningTable({
      scl: state.customScl,
      kbm: state.customKbm,
      a4Hz: state.a4Hz,
      rootPc: state.rootPc
    });
  } else {
    state.tuningTable = buildMidiTuningTable({
      temperamentId: state.temperamentId,
      a4Hz: state.a4Hz,
      rootPc: state.rootPc,
      orientalOffsetsCents: state.orientalOffsets
    });
  }
  if (Number(state.fineTuneCents) !== 0 && Array.isArray(state.tuningTable)) {
    const _ftFactor = Math.pow(2, Number(state.fineTuneCents) / 1200);
    state.tuningTable = state.tuningTable.map((entry) => entry ? {
      ...entry,
      freqHz: Number((entry.freqHz * _ftFactor).toFixed(4)),
      centsFrom12Tet: Number(((entry.centsFrom12Tet || 0) + Number(state.fineTuneCents)).toFixed(1))
    } : entry);
  }
  synth.retuneActiveVoices(state.tuningTable);
  rebuildPcKeyMap();
}

function rebuildPcKeyMap() {
  state.pcKeyMap = buildComputerKeyboardMap({
    mode: state.pcKeyboardMode,
    temperamentId: state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId,
    startMidi: state.startMidi,
    a4Hz: state.a4Hz,
    isCustomScala: Boolean(state.customScl && state.customScl.ok && !state.compareEqual12Tet),
    degreeCount: state.customScl?.degreeCount || 12,
    tuningTable: state.tuningTable
  });
}

function updateLiveReadout(labelTxt) {
  const readout = document.getElementById('stage-live-readout');
  if (readout) { const _rt = (labelTxt || '—'); readout.textContent = _rt; readout.classList.toggle('is-idle', !_rt || _rt.trim() === '—'); }
}

function formatSingleNoteReadout(noteName, freqHz, centsFrom12Tet, keyCodeLabel = '') {
  const cSign = centsFrom12Tet >= 0 ? '+' : '';
  return (keyCodeLabel ? keyCodeLabel + ' · ' : '') + noteName + ' · ' + Number(freqHz).toFixed(2) + ' Hz (' + cSign + centsFrom12Tet + 'c)';
}

function refreshOptics() {
  const c = getMicroCopy(state.lang);
  const activeNotes = Array.from(state.activeMidis)
    .map((m) => state.tuningTable[m])
    .filter((entry) => entry && entry.mapped);

  const summary = document.getElementById('beating-summary');
  if (summary) summary.textContent = activeNotes.length + ' ' + c.notesCount;

  const rootEntry = state.tuningTable[60 + state.rootPc] || state.tuningTable[60];
  const astroSlot = document.getElementById('astrolabe-slot');
  if (astroSlot) {
    renderPolyphonicAstrolabe(astroSlot, activeNotes, rootEntry ? rootEntry.freqHz : 261.63);
  }

  const beatSlot = document.getElementById('beating-table-slot');
  if (beatSlot) {
    renderBeatingMatrix(beatSlot, activeNotes, c);
  }
}

function applyVoiceOn(midi, stepIndex, freqHz, velocity, readoutTxt) {
  state.activeMidis.add(midi);
  if (typeof stepIndex === 'number') state.activeStepIndices.add(stepIndex);
  const shapedVel = applyVelocityCurve(velocity, state.velocityCurve);
  synth.noteOn(midi, freqHz, shapedVel);
  phraseTrail.pushEvent({ source: 'stage', freqHz });
  velocity = shapedVel;
  if (state.mpeThruEnabled && midiMpeBridge.connected && midiMpeBridge.selectedOutputId) {
    midiMpeBridge.sendNoteFreq(freqHz, { durationSec: 0.9, velocity, refA4Hz: state.a4Hz });
  }
  const stage = document.getElementById('keyboard-stage');
  if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
  updateActivePcKeyCaps();
  refreshOptics();
  updateLiveReadout(readoutTxt);
}

function triggerMicroPcNoteOn(item, velocity = 0.82) {
  if (!item || !item.entry) return;
  const { midi, entry } = item;
  applyVoiceOn(midi, entry.degree, entry.freqHz, velocity, formatSingleNoteReadout(entry.noteName, entry.freqHz, entry.centsFrom12Tet, item.label));
}

function triggerVisualKeyDown(payload) {
  if (!payload || !Number.isFinite(payload.freqHz) || payload.freqHz <= 16) return;
  if (state.chordBuilderMode) {
    const hasStep = typeof payload.stepIndex === 'number' && state.activeStepIndices.has(payload.stepIndex);
    const hasMidi = typeof payload.stepIndex !== 'number' && state.activeMidis.has(payload.midi);
    if (hasStep || hasMidi) {
      if (typeof payload.stepIndex === 'number') state.activeStepIndices.delete(payload.stepIndex);
      state.activeMidis.delete(payload.midi);
      synth.noteOff(payload.midi);
      const stage = document.getElementById('keyboard-stage');
      if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
      updateActivePcKeyCaps();
      refreshOptics();
      if (!state.activeMidis.size && !state.activeStepIndices.size) updateLiveReadout('—');
      return;
    }
    synth.setSustain(true);
  }
  applyVoiceOn(payload.midi, payload.stepIndex, payload.freqHz, 0.82, formatSingleNoteReadout(payload.noteName || ('#' + payload.midi), payload.freqHz, payload.centsFrom12Tet ?? 0));
}

function triggerVisualKeyUp(payload) {
  if (!payload) return;
  if (state.chordBuilderMode) return;
  if (typeof payload.stepIndex === 'number') state.activeStepIndices.delete(payload.stepIndex);
  triggerNoteOff(payload.midi);
}

function triggerNoteOn(midi, velocity = 0.8, fromExternalMidi = false) {
  if (midi < 0 || midi > 127) return;
  const entry = state.tuningTable[midi];
  if (!entry || !entry.mapped) return;
  applyVoiceOn(midi, undefined, entry.freqHz, velocity, formatSingleNoteReadout(entry.noteName, entry.freqHz, entry.centsFrom12Tet, fromExternalMidi ? 'MIDI' : ''));
}

function triggerNoteOff(midi) {
  synth.noteOff(midi);
  if (!state.sustain) {
    state.activeMidis.delete(midi);
    const stage = document.getElementById('keyboard-stage');
    if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
    updateActivePcKeyCaps();
    refreshOptics();
    if (!state.activeMidis.size && !state.activeStepIndices.size) updateLiveReadout('—');
  }
}
function executeHandsFreeAction(actionId) {
  if (!actionId) return false;
  if (actionId === 'setlist_next') {
    applyStageSnapshot(stageSetlist.step(1));
    return true;
  }
  if (actionId === 'setlist_prev') {
    applyStageSnapshot(stageSetlist.step(-1));
    return true;
  }
  if (actionId === 'toggle_ab') {
    document.getElementById('btn-prog-ab-quick')?.click();
    return true;
  }
  if (actionId === 'toggle_prog') {
    document.getElementById('btn-prog-toggle')?.click();
    return true;
  }
  if (actionId === 'toggle_drone') {
    document.getElementById('btn-modal-drone')?.click();
    return true;
  }
  if (actionId === 'panic_stop') {
    document.getElementById('btn-rearm-audio')?.click();
    return true;
  }
  return false;
}

function handleRawMidiBytes(data) {
  if (!data || data.length < 2) return;
  if (handsFreePedal.learningActionId) {
    const bound = handsFreePedal.captureLearnMidi(data);
    if (bound) {
      sessionLog.record('PedalMIDI', bound.actionId + ':' + bound.binding.midiType + bound.binding.midiNumber);
      renderHandsFreePedalPanel();
      renderSessionPracticeLog();
      return;
    }
  }
  const status = data[0] & 0xf0;
  if (status === 0xc0 || (status === 0xb0 && data[1] !== 64)) {
    const act = handsFreePedal.matchMidiBytes(data);
    if (act && executeHandsFreeAction(act)) {
      sessionLog.record('PedalRun', act);
      return;
    }
  }
  if (status === 0x90 && data[2] > 0) {
    triggerNoteOn(data[1], data[2] / 127, true);
  } else if (status === 0x80 || (status === 0x90 && data[2] === 0)) {
    triggerNoteOff(data[1]);
  } else if (status === 0xb0 && data[1] === 64) {
    const down = data[2] >= 64;
    state.sustain = down;
    synth.setSustain(down);
    if (!down) {
      state.activeMidis.clear();
      state.activeStepIndices.clear();
      const stage = document.getElementById('keyboard-stage');
      if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
      refreshOptics();
    }
    const btnSus = document.getElementById('btn-sustain');
    if (btnSus) btnSus.setAttribute('aria-pressed', String(down));
  }
}

function getWolfPcsForActiveSystem() {
  const wolf = new Set();
  if (state.compareEqual12Tet || state.customScl) return wolf;
  const temp = getTemperamentById(state.temperamentId);
  if (temp.id === 'meantone_quarter' || temp.id === 'pythagorean') {
    wolf.add((state.rootPc + 8) % 12);
    wolf.add((state.rootPc + 3) % 12);
  } else if (temp.id === 'just_5limit') {
    wolf.add((state.rootPc + 2) % 12);
    wolf.add((state.rootPc + 9) % 12);
  }
  return wolf;
}

function renderPcKeyMiniMap() {
  const slot = document.getElementById('pckey-map-slot');
  if (!slot) return;
  if (!state.pcKeyboardEnabled || !state.pcKeyMap) {
    slot.replaceChildren();
    return;
  }
  const frag = document.createDocumentFragment();
  const mode = state.pcKeyMap.effectiveMode;
  const limit = mode === 'piano12' ? 12 : (mode === 'tet32_micro' ? 32 : 24);
  for (const item of state.pcKeyMap.items.slice(0, limit)) {
    const cap = mkEl('div', 'pckey-cap');
    cap.dataset.pckeyCode = item.code;
    cap.dataset.pckeyMidi = String(item.midi);
    if (typeof item.entry?.degree === 'number') {
      cap.dataset.pckeyStep = String(item.entry.degree);
    }
    const sub = mode === 'edo_linear' || mode === 'tet32_micro'
      ? '#' + item.entry.degree
      : item.entry.noteName;
    cap.append(mkEl('strong', '', item.label), mkEl('span', '', sub));
    frag.append(cap);
  }
  slot.replaceChildren(frag);
  updateActivePcKeyCaps();
}

function updateActivePcKeyCaps() {
  const hasPcHeld = typeof pressedPcCodes !== 'undefined' && pressedPcCodes.size > 0;
  const resolvedVis = resolveVisualKeyboardModel({
    visualModel: state.visualKeyboardModel,
    temperamentId: state.temperamentId,
    customScl: state.customScl,
    compareEqual12Tet: state.compareEqual12Tet
  });
  document.querySelectorAll('#pckey-map-slot .pckey-cap').forEach((el) => {
    const code = el.getAttribute('data-pckey-code') || '';
    const stepAttr = el.getAttribute('data-pckey-step');
    const m = Number(el.getAttribute('data-pckey-midi'));
    let isActive = false;
    if (hasPcHeld) {
      isActive = pressedPcCodes.has(code);
    } else if (resolvedVis !== 'piano12' && stepAttr !== null && stepAttr !== '') {
      isActive = state.activeStepIndices.has(Number(stepAttr));
    } else {
      isActive = state.activeMidis.has(m);
    }
    el.classList.toggle('is-active', isActive);
  });
}
function renderStageKeyboard() {
  rebuildPcKeyMap();
  const stage = document.getElementById('keyboard-stage');
  if (!stage) return;
  const resolvedVis = resolveVisualKeyboardModel({
    visualModel: state.visualKeyboardModel,
    temperamentId: state.temperamentId,
    customScl: state.customScl,
    compareEqual12Tet: state.compareEqual12Tet
  });
  const hintsMap = new Map();
  if (state.pcKeyboardEnabled && state.pcKeyMap) {
    for (const item of state.pcKeyMap.items) {
      if (typeof item.entry?.degree === 'number' && !hintsMap.has(item.entry.degree)) {
        hintsMap.set(item.entry.degree, item.label);
      }
      if (typeof item.midi === 'number' && !hintsMap.has(item.midi)) {
        hintsMap.set(item.midi, item.label);
      }
    }
  }
  renderMicrotonalKeyboard(stage, {
    visualModel: state.visualKeyboardModel,
    temperamentId: state.temperamentId,
    customScl: state.customScl,
    compareEqual12Tet: state.compareEqual12Tet,
    startMidi: state.startMidi,
    keyCount: state.keyCount,
    a4Hz: state.a4Hz,
    tuningTable: state.tuningTable,
    rootPc: state.rootPc,
    activeMidis: state.activeMidis,
    activeKeys: state.activeStepIndices.size ? state.activeStepIndices : state.activeMidis,
    wolfPcs: getWolfPcsForActiveSystem(),
    highlightPcs: state.scaleHighlightOn && state.modalityTab !== 'chords'
      ? resolveHighlightPcs(state.rootPc, getModalityScaleById(state.modalityScaleId).steps12)
      : null,
    chordPcs: state.scaleHighlightOn && state.modalityTab === 'chords'
      ? resolveHighlightPcs(state.rootPc, getModalityChordById(state.modalityChordId).steps12)
      : null,
    keyLabelMode: state.keyLabelMode,
    keyHintsById: state.pcKeyboardEnabled ? hintsMap : null,
    onNoteDown: (payload) => triggerVisualKeyDown(payload),
    onNoteUp: (payload) => triggerVisualKeyUp(payload)
  });
  renderPcKeyMiniMap();

  const octLbl = document.getElementById('lbl-octave-badge');
  if (octLbl) {
    octLbl.textContent = NOTE_NAMES_12[state.startMidi % 12] + (Math.floor(state.startMidi / 12) - 1);
  }
}

function renderOrientalCustomBanks() {
  const c = getMicroCopy(state.lang);
  const slot = document.getElementById('oriental-custom-banks');
  if (!slot) return;
  const frag = document.createDocumentFragment();
  for (const b of state.orientalBanks) {
    const loadBtn = mkEl('button', 'micro-chip', b.name);
    loadBtn.type = 'button';
    loadBtn.dataset.orientalBankId = b.id;
    loadBtn.addEventListener('click', () => {
      state.orientalOffsets = [...b.offsets];
      state.customScl = null;
      state.scalaLabel = '';
      recomputeTuningTable();
      renderAll();
    });

    const delBtn = mkEl('button', 'fifths-mini-btn', 'x');
    delBtn.type = 'button';
    delBtn.title = c.btnDeleteOrientalBank;
    delBtn.setAttribute('aria-label', c.btnDeleteOrientalBank + ' ' + b.name);
    delBtn.addEventListener('click', () => {
      state.orientalBanks = saveOrientalBanksToStorage(state.orientalBanks.filter((x) => x.id !== b.id));
      renderOrientalCustomBanks();
    });

    frag.append(loadBtn, delBtn);
  }
  slot.replaceChildren(frag);
}

function renderOrientalPanel() {
  const c = getMicroCopy(state.lang);
  const presetsSlot = document.getElementById('oriental-presets');
  if (presetsSlot) {
    const frag = document.createDocumentFragment();
    ORIENTAL_PRESETS.forEach((p) => {
      const btn = mkEl('button', 'micro-chip', p.id === 'reset' ? c.presetClear : p.label);
      btn.type = 'button';
      btn.dataset.orientalPreset = p.id;
      btn.addEventListener('click', () => {
        state.orientalOffsets = [...p.offsets];
        state.customScl = null;
        state.scalaLabel = '';
        recomputeTuningTable();
        renderAll();
      });
      frag.append(btn);
    });
    presetsSlot.replaceChildren(frag);
  }
  renderOrientalCustomBanks();

  const levers = document.getElementById('oriental-levers');
  if (levers) {
    const frag = document.createDocumentFragment();
    for (let pc = 0; pc < 12; pc += 1) {
      const val = state.orientalOffsets[pc] || 0;
      const cell = mkEl('div', 'oriental-cell' + (val !== 0 ? ' is-shifted' : ''));
      cell.append(
        mkEl('span', 'oriental-note', NOTE_NAMES_12[pc]),
        mkEl('span', 'oriental-val', (val > 0 ? '+' : '') + val + 'c')
      );
      const btns = mkEl('div', 'oriental-btns');
      const bDown = mkEl('button', 'oriental-step-btn', '-25');
      bDown.type = 'button';
      bDown.dataset.orientalDown = String(pc);
      bDown.addEventListener('click', () => {
        state.orientalOffsets[pc] = Math.max(-100, (state.orientalOffsets[pc] || 0) - 25);
        state.customScl = null;
        recomputeTuningTable();
        renderAll();
      });
      const bUp = mkEl('button', 'oriental-step-btn', '+25');
      bUp.type = 'button';
      bUp.dataset.orientalUp = String(pc);
      bUp.addEventListener('click', () => {
        state.orientalOffsets[pc] = Math.min(100, (state.orientalOffsets[pc] || 0) + 25);
        state.customScl = null;
        recomputeTuningTable();
        renderAll();
      });
      btns.append(bDown, bUp);
      cell.append(btns);
      frag.append(cell);
    }
    levers.replaceChildren(frag);
  }
}

function renderMidiSelectors() {
  const c = getMicroCopy(state.lang);
  const st = midiMpeBridge.getStatus();
  const badge = document.getElementById('midi-status-badge');
  if (badge) {
    const active = st.connected || state.bleConnected;
    badge.textContent = state.bleConnected
      ? 'BLE: ' + state.bleName
      : (st.connected ? c.midiConnected + ' (' + st.inputs.length + ' In / ' + st.outputs.length + ' Out)' : c.midiDisconnected);
    badge.classList.toggle('is-good', active);
  }

  const selIn = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-midi-in'));
  if (selIn) {
    selIn.replaceChildren();
    if (!st.inputs.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = c.midiNoPorts;
      selIn.append(opt);
    } else {
      st.inputs.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        selIn.append(opt);
      });
      selIn.value = st.selectedInputId;
    }
  }

  const selOut = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-midi-out'));
  if (selOut) {
    selOut.replaceChildren();
    if (!st.outputs.length) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = c.midiNoPorts;
      selOut.append(opt);
    } else {
      st.outputs.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        selOut.append(opt);
      });
      selOut.value = st.selectedOutputId;
    }
  }
}

function applyVisuals() {
  const applied = applyStudioThemeToDom(state.themeId, state.archId);
  state.archId = normalizeShapeId(state.archId);
  const _tMode = applied?.mode || (THEMES.find((t) => t.id === state.themeId)?.mode) || 'dark';
  document.documentElement.dataset.themeMode = _tMode;
  document.documentElement.dataset.theme = _tMode;
  document.documentElement.dataset.shape = state.archId;
  document.documentElement.dataset.colorblind = state.colorblindMode ? '1' : '0';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  syncCssVars(applied);
  saveThemePalette(state.themeId);
  safeWrite(STORAGE_ARCH, state.archId);
  safeWrite(STORAGE_LANG, state.lang);
}

function updateHubLinks() {
  const urls = buildCrossStudioUrls(state);
  const map = [
    ['link-sayr-hub', urls.hub],
    ['link-oud', urls.oud],
    ['link-melograph', urls.melograph],
    ['link-fretlab', urls.fretlab]
  ];
  for (const [id, href] of map) {
    const a = document.getElementById(id);
    if (a instanceof HTMLAnchorElement) a.href = href;
  }
}


function triggerFileDownload(filename, data, mime) {
  const blob = data instanceof Uint8Array ? new Blob([data], { type: mime }) : new Blob([String(data)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getActiveExportOpts() {
  const activeFreqs = Array.from(state.activeMidis)
    .map((m) => state.tuningTable[m]?.freqHz)
    .filter((f) => Number.isFinite(f) && f > 20);
  return {
    label: state.scalaLabel || state.temperamentId,
    rootPc: state.rootPc,
    a4Hz: state.a4Hz,
    startMidi: state.startMidi,
    customScl: state.customScl,
    tuningTable: state.tuningTable,
    activeFreqs
  };
}

function runListenSeeLesson(lesson) {
  if (!lesson) return;
  state.activeLessonId = lesson.id;
  state.compareEqual12Tet = false;
  state.temperamentId = lesson.temperamentId;
  state.rootPc = lesson.rootPc;
  state.orientalOffsets = [...lesson.orientalOffsets];
  state.visualKeyboardModel = lesson.visualModel;

  if (lesson.edo) {
    const parsed = parseScalaScl(generateEdoScl(lesson.edo));
    if (parsed.ok) {
      state.customScl = parsed;
      state.scalaLabel = lesson.edo + '-EDO';
    }
  } else {
    state.customScl = null;
    state.scalaLabel = '';
  }

  recomputeTuningTable();
  state.sustain = true;
  state.chordBuilderMode = true;
  state.activeMidis.clear();
  state.activeStepIndices.clear();
  synth.panicStop();
  synth.setSustain(true);

  for (const m of lesson.demoMidis) {
    triggerNoteOn(m, 0.78, false);
  }
  renderAll();
}

function renderListenSeePanel() {
  const grid = document.getElementById('listen-see-grid');
  const noteEl = document.getElementById('listen-see-note');
  if (!grid) return;

  const lessons = getListenSeeLessons(state.lang);
  const frag = document.createDocumentFragment();
  let activeLesson = null;

  for (const lesson of lessons) {
    const isAct = state.activeLessonId === lesson.id;
    if (isAct) activeLesson = lesson;
    const btn = mkEl('button', 'micro-lesson-card' + (isAct ? ' is-active' : ''));
    btn.type = 'button';
    btn.dataset.lessonId = lesson.id;
    btn.append(
      mkEl('span', 'micro-lesson-badge', lesson.badge),
      mkEl('strong', 'micro-lesson-title', lesson.title)
    );
    btn.addEventListener('click', () => runListenSeeLesson(lesson));
    frag.append(btn);
  }
  grid.replaceChildren(frag);

  if (noteEl) {
    if (activeLesson) {
      noteEl.hidden = false;
      noteEl.textContent = activeLesson.title + ' — ' + activeLesson.summary;
    } else {
      noteEl.hidden = true;
      noteEl.textContent = '';
    }
  }
}


function applyCircleOfFifthsToStage() {
  const c = getMicroCopy(state.lang);
  const analysis = analyzeCircleOfFifths(state.fifthsOffsets);
  const label = 'Circle 5ths · ' + state.fifthsPresetId;
  const sclTxt = circleOfFifthsToScl(analysis, label);
  const parsed = parseScalaScl(sclTxt);
  if (!parsed.ok) return;
  state.customScl = parsed;
  state.scalaLabel = 'Circle 5ths (' + analysis.wolfCents.toFixed(1) + 'c)';
  state.compareEqual12Tet = false;
  state.visualKeyboardModel = 'piano12';
  recomputeTuningTable();
  renderAll();
  const note = document.getElementById('scala-status-note');
  if (note) note.textContent = c.fifthsAppliedMsg;
}



function playProgressionChord(offsets) {
  const midis = resolveStepMidis({ label: '', offsets }, state.rootPc, 60);
  state.activeMidis.clear();
  state.activeStepIndices.clear();
  synth.panicStop();
  synth.setSustain(true);
  for (const m of midis) {
    triggerNoteOn(m, 0.74, false);
  }
  const stage = document.getElementById('keyboard-stage');
  if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
  refreshOptics();
}

function stopProgressionLoop(keepSound = false) {
  progressionPlayer.stop(true);
  state.progPlaying = false;
  state.progStepText = '';
  state.progLastOffsets = [];
  if (!keepSound) {
    state.activeMidis.clear();
    state.activeStepIndices.clear();
    synth.setSustain(state.sustain || state.chordBuilderMode);
    synth.panicStop();
    updateLiveReadout('—');
  }
  renderAll();
}

function toggleProgressionLoop() {
  if (state.progPlaying) {
    stopProgressionLoop(false);
    return;
  }
  state.progPlaying = true;
  progressionPlayer.start({
    presetId: state.progId,
    bpm: state.progBpm,
    onStep: (info) => {
      state.progLastOffsets = [...info.offsets];
      state.progStepText = (info.stepIndex + 1) + '/' + info.stepCount + ' · ' + info.label;
      const badge = document.getElementById('prog-step-badge');
      if (badge) badge.textContent = state.progStepText;
      playProgressionChord(info.offsets);
    }
  });
  renderAll();
}


function playEarQuestionSound(q) {
  if (!q) return;
  if (state.progPlaying) stopProgressionLoop(true);
  synth.panicStop();
  synth.setSustain(true);
  synth.noteOn(60, q.baseHz, 0.72);
  synth.noteOn(64, q.targetHz, 0.72);
}

function startNewEarQuestion() {
  const rootEntry = state.tuningTable[60 + state.rootPc] || state.tuningTable[60];
  state.earQuestion = createEarQuestion({
    forcedTargetId: state.earSrsMode ? (earSrs.pickNextDueId(state.earCategory, state.earQuestion?.target?.id || '') || undefined) : undefined,
    category: state.earCategory,
    rootHz: rootEntry ? rootEntry.freqHz : 261.6256,
    prevTargetId: state.earQuestion?.target?.id || ''
  });
  state.earFeedback = '';
  playEarQuestionSound(state.earQuestion);
  renderEarTrainerPanel();
}

function renderEarTrainerPanel() {
  const c = getMicroCopy(state.lang);
  const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-ear-category'));
  if (sel) {
    const frag = document.createDocumentFragment();
    for (const cat of EAR_DRILL_CATEGORIES) {
      const opt = document.createElement('option');
      opt.value = cat.id;
      opt.textContent = c[cat.labelKey] || cat.id;
      frag.append(opt);
    }
    sel.replaceChildren(frag);
    sel.value = state.earCategory;
  }

  const badge = document.getElementById('ear-score-badge');
  if (badge) {
    const s = state.earStats;
    badge.textContent = s.correctCount + '/' + s.total + ' · ' + s.accuracyPct + '% · Streak ' + s.streak;
  }

  const grid = document.getElementById('ear-options-grid');
  if (grid) {
    if (!state.earQuestion) {
      grid.replaceChildren(mkEl('span', 'micro-muted', c.earPromptIdle));
    } else {
      const q = state.earQuestion;
      const frag = document.createDocumentFragment();
      for (const opt of q.options) {
        const cls = ['micro-ear-opt'];
        if (q.answered) {
          if (opt.id === q.target.id) cls.push('is-correct');
          else if (opt.id === q.chosenId) cls.push('is-wrong');
        }
        const btn = mkEl('button', cls.join(' '), getEarItemLabel(opt, state.lang));
        btn.type = 'button';
        btn.dataset.earOptId = opt.id;
        btn.disabled = q.answered;
        btn.addEventListener('click', () => {
          if (!state.earQuestion || state.earQuestion.answered) return;
          const res = evaluateEarAnswer(state.earQuestion, opt.id, state.earStats);
          state.earQuestion.answered = true;
          state.earQuestion.chosenId = opt.id;
          state.earStats = res.stats;
          earSrs.recordReview(res.expected.id, res.correct);
          sessionLog.record('EarSRS', res.expected.id + ':' + (res.correct ? 'ok' : 'miss'));
          state.earFeedback = res.correct
            ? (c.earCorrectMsg + ' ' + getEarItemLabel(res.expected, state.lang))
            : (c.earWrongMsg + ' ' + getEarItemLabel(res.expected, state.lang));
          renderEarTrainerPanel();
        });
        frag.append(btn);
      }
      grid.replaceChildren(frag);
    }
  }

  const btnSrs = document.getElementById('btn-ear-srs-mode');
  if (btnSrs) {
    btnSrs.textContent = state.earSrsMode ? c.btnEarSrsOn : c.btnEarSrsOff;
    btnSrs.setAttribute('aria-pressed', String(state.earSrsMode));
    btnSrs.classList.toggle('is-primary', state.earSrsMode);
  }
  const btnSrsReset = document.getElementById('btn-ear-srs-reset');
  if (btnSrsReset) btnSrsReset.textContent = c.btnEarSrsReset;
  const srsSlot = document.getElementById('ear-srs-slot');
  if (srsSlot) {
    renderEarSrsView(srsSlot, earSrs.getSummary(state.earCategory), state.lang, c);
  }

  const fb = document.getElementById('ear-feedback-note');
  if (fb) fb.textContent = state.earFeedback;
}

function renderProgressionControls() {
  const c = getMicroCopy(state.lang);
  const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-progression'));
  if (sel) {
    const frag = document.createDocumentFragment();
    for (const p of PROGRESSION_PRESETS) {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = getProgressionLabel(p.id, state.lang);
      frag.append(opt);
    }
    sel.replaceChildren(frag);
    sel.value = state.progId;
  }
  const bpmInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-prog-bpm'));
  if (bpmInp && document.activeElement !== bpmInp) {
    bpmInp.value = String(state.progBpm);
  }
  const btn = document.getElementById('btn-prog-toggle');
  if (btn) {
    btn.textContent = state.progPlaying ? c.progStopBtn : c.progPlayBtn;
    btn.setAttribute('aria-pressed', String(state.progPlaying));
  }
  const badge = document.getElementById('prog-step-badge');
  if (badge) {
    badge.textContent = state.progPlaying && state.progStepText ? state.progStepText : c.progIdleBadge;
  }
  const btnTap = document.getElementById('btn-prog-tap');
  if (btnTap) btnTap.textContent = c.btnTapTempo;
  const btnSt = document.getElementById('btn-speed-trainer');
  if (btnSt) {
    btnSt.textContent = speedTrainer.enabled ? c.btnSpeedTrainerOn : c.btnSpeedTrainerOff;
    btnSt.setAttribute('aria-pressed', String(speedTrainer.enabled));
    btnSt.classList.toggle('is-primary', speedTrainer.enabled);
  }
  const lblStStep = document.getElementById('lbl-speed-step');
  if (lblStStep) lblStStep.textContent = c.lblSpeedStep;
  const lblStTarget = document.getElementById('lbl-speed-target');
  if (lblStTarget) lblStTarget.textContent = c.lblSpeedTarget;
  const inpStStep = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-speed-step'));
  if (inpStStep && document.activeElement !== inpStStep) inpStStep.value = String(speedTrainer.stepBpm);
  const inpStTarget = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-speed-target'));
  if (inpStTarget && document.activeElement !== inpStTarget) inpStTarget.value = String(speedTrainer.targetBpm);
  const stBadge = document.getElementById('speed-trainer-badge');
  if (stBadge) {
    stBadge.textContent = speedTrainer.enabled
      ? (state.progBpm + ' -> ' + speedTrainer.targetBpm + ' BPM (+' + speedTrainer.stepBpm + ')')
      : (state.progBpm + ' BPM');
  }

  const btnAb = document.getElementById('btn-prog-ab-quick');
  if (btnAb) {
    btnAb.textContent = state.compareEqual12Tet ? c.abEqual : c.abActive;
    btnAb.setAttribute('aria-pressed', String(state.compareEqual12Tet));
  }
}

function renderMicCapturePanel() {
  const c = getMicroCopy(state.lang);
  const lblProf = document.getElementById('lbl-mic-profile');
  if (lblProf) lblProf.textContent = c.lblMicProfile;
  const lblPres = document.getElementById('lbl-mic-preset');
  if (lblPres) lblPres.textContent = c.lblMicPreset;
  const btnCal = document.getElementById('btn-mic-calibrate');
  if (btnCal) btnCal.textContent = c.btnMicCalibrate;
  const selProf = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-mic-profile'));
  if (selProf && selProf.value !== state.micProfileId) selProf.value = state.micProfileId;
  const selPres = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-mic-preset'));
  if (selPres && selPres.value !== state.micPresetId) selPres.value = state.micPresetId;

  const trailHead = document.getElementById('trail-heading');
  if (trailHead) trailHead.textContent = c.trailHeading;
  const btnTrClear = document.getElementById('btn-trail-clear');
  if (btnTrClear) btnTrClear.textContent = c.btnTrailClear;
  const btnTrJson = document.getElementById('btn-trail-export-json');
  if (btnTrJson) btnTrJson.textContent = c.btnTrailExportJson;
  const btnTrCsv = document.getElementById('btn-trail-export-csv');
  if (btnTrCsv) btnTrCsv.textContent = c.btnTrailExportCsv;

  const trailSlot = document.getElementById('phrase-trail-slot');
  const diagSlot = document.getElementById('phrase-diag-slot');
  if (trailSlot && diagSlot) {
    phraseTrail.prune();
    renderPhraseTrailAndDiagnostics(
      trailSlot,
      diagSlot,
      { nodes: phraseTrail.nodes, summary: phraseTrail.summarizeByDegree() },
      c
    );
  }
  const btnToggle = document.getElementById('btn-mic-toggle');
  if (btnToggle) {
    btnToggle.textContent = state.micActive ? c.micBtnStop : c.micBtnStart;
    btnToggle.setAttribute('aria-pressed', String(state.micActive));
  }
  const badge = document.getElementById('mic-engine-badge');
  if (badge) {
    badge.textContent = state.micActive
      ? (state.micEngine + ' · Ref ' + state.micRefHz.toFixed(1) + ' Hz')
      : ('idle · Ref ' + state.micRefHz.toFixed(1) + ' Hz');
  }
  const readout = document.getElementById('mic-live-readout');
  if (readout) {
    if (!state.micActive) {
      readout.textContent = c.micIdle;
    } else if (state.micLastHz > 20) {
      const sign = state.micLastCents >= 0 ? '+' : '';
      readout.textContent = state.micLastNote + ' · ' + state.micLastHz.toFixed(2) + ' Hz (' + sign + state.micLastCents.toFixed(1) + 'c)';
    } else {
      readout.textContent = c.micWaiting;
    }
  }

  const list = document.getElementById('mic-captured-list');
  if (list) {
    if (!state.micSamplesHz.length) {
      list.replaceChildren(mkEl('span', 'micro-muted', c.micEmptySamples));
    } else {
      const built = buildCapturedScaleFromSamples(state.micSamplesHz, state.micRefHz, 14);
      const frag = document.createDocumentFragment();
      built.clusters.forEach((cl, idx) => {
        const chip = mkEl('button', 'micro-chip', '#' + idx + ' · ' + cl.cents.toFixed(1) + 'c (' + cl.medianHz.toFixed(1) + ' Hz)');
        chip.type = 'button';
        chip.dataset.micClusterIdx = String(idx);
        chip.title = 'Click to remove';
        chip.addEventListener('click', () => {
          state.micSamplesHz = state.micSamplesHz.filter((hz) => {
            const rawC = ((1200 * Math.log2(hz / state.micRefHz)) % 1200 + 1200) % 1200;
            const normC = rawC > 1186 ? 0 : rawC;
            return Math.abs(normC - cl.cents) > 14;
          });
          renderMicCapturePanel();
        });
        frag.append(chip);
      });
      list.replaceChildren(frag);
    }
  }
}

async function toggleMicCapture() {
  const c = getMicroCopy(state.lang);
  const note = document.getElementById('mic-status-note');
  if (state.micActive) {
    micCapturer.stop();
    state.micActive = false;
    state.micEngine = 'idle';
    const bar = document.getElementById('mic-vu-bar');
    if (bar) bar.style.width = '0%';
    renderMicCapturePanel();
    return;
  }
  try {
    const res = await micCapturer.start({
      a4Hz: state.a4Hz,
      instrumentProfileId: state.micProfileId,
      capturePresetId: state.micPresetId,
      rmsGate: state.micGate,
      onStatus: (eng) => {
        state.micEngine = eng;
        renderMicCapturePanel();
      },
      onLevel: (rms) => {
        const bar = document.getElementById('mic-vu-bar');
        if (bar) bar.style.width = Math.min(100, Math.round(rms * 420)) + '%';
      },
      onReading: (r) => {
        state.micLastHz = r.freqHz;
        state.micLastNote = r.noteName;
        state.micLastCents = r.centsFrom12Tet;
        state.micEngine = r.engine;
        phraseTrail.pushEvent({
          source: 'mic',
          noteName: r.noteName,
          freqHz: r.freqHz,
          centsOffset: r.centsFrom12Tet
        });
        renderMicCapturePanel();
      }
    });
    if (!res.ok) {
      if (note) note.textContent = c.micErrorMsg;
      return;
    }
    state.micActive = true;
    state.micEngine = res.engine || 'analyser';
    if (note) note.textContent = '';
    renderMicCapturePanel();
  } catch {
    state.micActive = false;
    if (note) note.textContent = c.micErrorMsg;
    renderMicCapturePanel();
  }
}



function getDroneTargetHz() {
  const rootEntry = state.tuningTable[60 + state.rootPc] || state.tuningTable[60];
  const rHz = rootEntry ? rootEntry.freqHz : 261.63;
  const fifthEntry = state.tuningTable[67 + state.rootPc] || state.tuningTable[67];
  const fHz = fifthEntry ? fifthEntry.freqHz : (rHz * 1.5);
  return { rHz, fHz };
}



function updateSisterStudioBridges() {
  const c = getMicroCopy(state.lang);
  const headingEl = document.getElementById('sister-hub-heading');
  if (headingEl) headingEl.textContent = c.sisterHubHeading;
  const exportBtn = document.getElementById('btn-export-session-log');
  if (exportBtn) exportBtn.textContent = c.btnExportSessionLog;

  const setHref = (id, studioKey, label) => {
    const el = /** @type {HTMLAnchorElement | null} */ (document.getElementById(id));
    if (!el) return;
    el.textContent = label;
    el.href = buildSisterStudioUrl(studioKey, state);
  };
  setHref('lnk-bridge-oud', 'oud', c.btnOpenOudBridge);
  setHref('lnk-bridge-melo', 'melograph', c.btnOpenMeloBridge);
  setHref('lnk-bridge-fret', 'fretlab', c.btnOpenFretBridge);
}

function renderSessionPracticeLog() {
  const c = getMicroCopy(state.lang);
  const slot = document.getElementById('session-log-slot');
  if (!slot) return;
  if (!sessionLog.entries.length) {
    slot.replaceChildren(mkEl('span', 'micro-muted', c.sessionLogEmpty));
    return;
  }
  const frag = document.createDocumentFragment();
  for (const item of sessionLog.entries.slice(0, 8)) {
    frag.append(mkEl('span', 'micro-badge', item.ts + ' · ' + item.kind + ': ' + item.detail));
  }
  slot.replaceChildren(frag);
}

function renderParityAndDiagnostics() {
  const c = getMicroCopy(state.lang);
  const lblFx = document.getElementById('lbl-master-fx');
  if (lblFx) lblFx.textContent = c.lblMasterFx;
  const btnRearm = document.getElementById('btn-rearm-audio');
  if (btnRearm) btnRearm.textContent = c.btnRearmAudio;
  const selFx = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-master-fx'));
  if (selFx && selFx.value !== state.masterFxPresetId) selFx.value = state.masterFxPresetId;
  const btnDrone = document.getElementById('btn-toggle-drone');
  if (btnDrone) {
    btnDrone.textContent = state.dronePlaying ? c.btnDroneStop : c.btnToggleDrone;
    btnDrone.setAttribute('aria-pressed', String(state.dronePlaying));
  }
  const diagSlot = document.getElementById('studio-diagnostics-slot');
  if (diagSlot) {
    const temp = getTemperamentById(state.temperamentId);
    const sysLabel = state.compareEqual12Tet
      ? '12-TET (A/B)'
      : state.customScl
        ? state.customScl.description
        : (state.lang === 'pt' ? temp.namePt : temp.nameEn);
    renderStudioDiagnosticsView(diagSlot, {
      moduleCount: 49,
      masterPresetId: state.masterFxPresetId,
      micProfileId: state.micProfileId,
      systemLabel: sysLabel,
      a4Hz: state.a4Hz,
      workletCapable: isAudioWorkletCapable(),
      broadcastCapable: typeof BroadcastChannel === 'function',
      savedBanksCount: state.orientalBanks.length,
      earTotal: state.earStats.total
    }, c);
  }
}

function renderTeacherAndSheetSection() {
  const c = getMicroCopy(state.lang);
  const slot = document.getElementById('printable-sheet-slot');
  if (!slot) return;
  const temp = getTemperamentById(state.temperamentId);
  const sysLabel = state.compareEqual12Tet
    ? '12-TET (A/B)'
    : state.customScl
      ? state.customScl.description
      : (state.lang === 'pt' ? temp.namePt : temp.nameEn);
  const circleAnalysis = analyzeCircleOfFifths(state.fifthsOffsets);
  const model = buildPrintableSheetModel({
    title: state.assignmentTitle || 'MicroLab Sheet',
    systemLabel: sysLabel,
    rootPc: state.rootPc,
    a4Hz: state.a4Hz,
    customScl: state.customScl,
    tuningTable: state.tuningTable,
    circleAnalysis
  });
  renderPrintableSheetView(slot, model, c);
}


function getActiveSystemLabelA() {
  const temp = getTemperamentById(state.temperamentId);
  if (state.compareEqual12Tet) return '12-TET (A/B)';
  if (state.customScl) return state.customScl.description || state.scalaLabel || 'Custom .scl';
  return state.lang === 'pt' ? temp.namePt : temp.nameEn;
}


function applyStageSnapshot(snap) {
  if (!snap) return;
  state.customScl = null;
  state.customKbm = null;
  state.compareEqual12Tet = false;
  state.temperamentId = snap.temperamentId || 'meantone_quarter';
  state.rootPc = ((Math.trunc(Number(snap.rootPc) || 0) % 12) + 12) % 12;
  state.a4Hz = Math.max(380, Math.min(480, Number(snap.a4Hz) || 440));
  state.timbre = snap.timbre || 'grand_piano';
  state.visualKeyboardModel = snap.visualKeyboardModel || 'auto';
  state.compareRefId = snap.compareRefId || 'equal_12tet';
  state.masterFxPresetId = synth.setMasterPreset(snap.masterFxPresetId || 'STUDIO_BALANCED');
  synth.setTimbre(state.timbre);
  recomputeTuningTable();
  sessionLog.record('Setlist', snap.title);
  renderAll();
}



function renderAtelierDock() {
  const c = getMicroCopy(state.lang);
  const labels = {
    all: c.compAll,
    stage_scales: c.compStageScales,
    acoustics_compare: c.compAcoustics,
    practice_srs: c.compPracticeSrs,
    guides_teacher: c.compGuidesTeacher,
    live_midi: c.compLiveMidi,
    scala_studio: c.compScalaStudio
  };
  renderBottomDockView({
    state,
    labels,
    onSelectCompartment: (nextComp) => {
      state.atelierCompartment = nextComp;
      state.atelierSubHeading = '';
      renderAtelierDock();
    }
  });
  const applied = applyAtelierCompartment(document, state.atelierCompartment, state.atelierSubHeading);
  state.atelierSubHeading = applied.activeHeadingId;

  const subBar = document.getElementById('atelier-subtabs-bar');
  const activeComp = ATELIER_COMPARTMENTS.find((x) => x.id === state.atelierCompartment);
  if (subBar) {
    if (!activeComp || activeComp.id === 'all' || activeComp.headings.length <= 1) {
      subBar.hidden = true;
      subBar.replaceChildren();
    } else {
      subBar.hidden = false;
      const frag = document.createDocumentFragment();
      for (const hId of activeComp.headings) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isAct = hId === state.atelierSubHeading;
        btn.className = 'atelier-subtab-btn' + (isAct ? ' is-active' : '');
        btn.dataset.atelierSub = hId;
        btn.setAttribute('aria-pressed', String(isAct));
        const rawTitle = (document.getElementById(hId)?.textContent || hId).replace(/\s*\([^)]*\)/g, '').trim();
        btn.textContent = rawTitle;
        btn.addEventListener('click', () => {
          state.atelierSubHeading = hId;
          renderAtelierDock();
        });
        frag.append(btn);
      }
      subBar.replaceChildren(frag);
    }
  }
  updateAtelierChrome();
}

function updateAtelierChrome() {
  const c = getMicroCopy(state.lang);
  const temp = HISTORICAL_TEMPERAMENTS.find((t) => t.id === state.temperamentId) || HISTORICAL_TEMPERAMENTS[0];
  const rootNames = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const rootName = rootNames[((state.rootPc % 12) + 12) % 12] || 'C';
  const sysName = state.customScl
    ? (state.scalaLabel || state.customScl.description || 'Scala')
    : (state.lang === 'pt' ? temp.namePt : temp.nameEn);
  const shortSys = sysName.replace(/\s*\([^)]*\)/g, '').trim();

  const selTimbre = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-timbre'));
  const timbreLabel = selTimbre?.selectedOptions?.[0]?.textContent?.trim() || state.timbre;

  const selVis = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-visual-kb'));
  const visLabel = (selVis?.selectedOptions?.[0]?.textContent || 'Auto').replace(/\s*\([^)]*\)/g, '').trim();

  const selRange = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-key-range'));
  const rangeLabel = selRange?.selectedOptions?.[0]?.textContent?.trim() || (state.keyCount >= 36 ? '3 Oct' : state.keyCount >= 24 ? '2 Oct' : '1 Oct');

  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const ft = Math.round(Number(state.fineTuneCents) || 0);
  const ftStr = ft === 0 ? '0c' : (ft > 0 ? '+' : '') + ft + 'c';
  const activeScale = getModalityScaleById(state.modalityScaleId);
  const activeChord = getModalityChordById(state.modalityChordId);
  const modDisplay = state.modalityTab === 'chords'
    ? (rootName + activeChord.symbol + ' · ' + (state.lang === 'pt' ? activeChord.namePt : activeChord.nameEn))
    : (state.lang === 'pt' ? activeScale.namePt : activeScale.nameEn);

  setTxt('cmd-val-tuning', shortSys + ' · ' + rootName + ' · ' + ftStr);
  setTxt('cmd-val-modality', modDisplay);
  setTxt('cmd-val-keyboard', visLabel + ' · ' + rangeLabel);
  setTxt('cmd-val-sound-rhythm', timbreLabel + ' · ' + state.metroBpm + ' BPM');
  setTxt('stage-active-modality', state.modalityTab === 'chords' ? (rootName + activeChord.symbol) : (rootName + ' ' + modDisplay));
  setTxt('atelier-deck-status', shortSys + ' · ' + rootName + ' · ' + state.a4Hz + ' Hz');
  setTxt('lbl-finetune-val', ftStr);
  setTxt('lbl-finetune-summary', state.a4Hz + ' Hz · ' + ftStr);
  setTxt('lbl-cap-oct', document.getElementById('lbl-octave-badge')?.textContent || 'C3');
  setTxt('lbl-master-vol', Math.round((Number(state.masterVolume) || 0.85) * 100) + '%');
  setTxt('lbl-metro-bpm', state.metroBpm + ' BPM');
  setTxt('lbl-mod-chord-formula', activeChord.formula);
  setTxt('btn-cap-ab', state.compareEqual12Tet ? c.abEqual : c.abActive);
  document.getElementById('btn-cap-ab')?.setAttribute('aria-pressed', String(Boolean(state.compareEqual12Tet)));
  document.getElementById('btn-cap-sustain')?.setAttribute('aria-pressed', String(Boolean(state.sustain)));
  document.getElementById('btn-cap-pckey-toggle')?.setAttribute('aria-pressed', String(Boolean(state.pcKeyboardEnabled)));
  setTxt('btn-cap-pckey-toggle', state.pcKeyboardEnabled ? 'Teclado PC: ON' : 'Teclado PC: OFF');
  const rngFt = /** @type {HTMLInputElement | null} */ (document.getElementById('rng-finetune-cents'));
  if (rngFt && Number(rngFt.value) !== ft) rngFt.value = String(ft);

  const wolfText = document.getElementById('stage-wolf-badge')?.hidden ? '' : (document.getElementById('stage-wolf-badge')?.textContent || '');
  renderSystemDossier(document.getElementById('system-dossier-slot'), {
    lang: state.lang,
    systemName: shortSys,
    rootPc: state.rootPc,
    startMidi: state.startMidi,
    a4Hz: state.a4Hz,
    fineTuneCents: state.fineTuneCents,
    modalityTab: state.modalityTab,
    modalityScaleId: state.modalityScaleId,
    modalityChordId: state.modalityChordId,
    tuningTable: state.tuningTable,
    wolfLabel: wolfText,
    onAuditionMidi: (midi) => {
      triggerNoteOn(midi, 0.8, false);
      setTimeout(() => triggerNoteOff(midi), 480);
    }
  });

  const readout = document.getElementById('stage-live-readout');
  if (readout) {
    const t = (readout.textContent || '').trim();
    readout.classList.toggle('is-idle', !t || t === '—');
  }
}

function focusAtelierCompartment(compId, headingId = '') {
  if (state.zenMode) {
    state.zenMode = false;
    document.body.classList.remove('is-zen');
  }
  if (compId) {
    state.atelierCompartment = saveCompartmentId(compId);
    state.atelierSubHeading = headingId || '';
    renderAtelierDock();
  }
  if (headingId && typeof document !== 'undefined') {
    const target = document.getElementById(headingId)?.closest('section') || document.getElementById(headingId);
    if (target && typeof target.scrollIntoView === 'function') {
      try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch {}
    }
  }
}

function renderHandsFreePedalPanel() {
  const c = getMicroCopy(state.lang);
  const head = document.getElementById('pedal-mapper-heading');
  if (head) head.textContent = c.pedalHeading;
  const btnReset = document.getElementById('btn-pedal-reset');
  if (btnReset) btnReset.textContent = c.btnPedalReset;
  const badge = document.getElementById('pedal-learn-badge');
  if (badge) {
    badge.textContent = handsFreePedal.learningActionId ? c.pedalLearnBadge : c.pedalIdleBadge;
  }
  const slot = document.getElementById('pedal-mapper-slot');
  if (!slot) return;
  renderHandsFreePedalView(slot, handsFreePedal.listRows(), c, {
    onArmLearn: (actionId) => {
      handsFreePedal.armLearn(actionId);
      renderHandsFreePedalPanel();
    }
  });
}

function renderStageSetlistPanel() {
  const c = getMicroCopy(state.lang);
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  setTxt('setlist-heading', c.setlistHeading);
  setTxt('setlist-hint', c.setlistHint);
  setTxt('btn-setlist-capture', c.btnSetlistCapture);
  setTxt('btn-setlist-prev', c.setlistPrev);
  setTxt('btn-setlist-next', c.setlistNext);
  setTxt('btn-setlist-export', c.btnSetlistExport);
  setTxt('btn-setlist-import', c.btnSetlistImport);
  const nameInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-setlist-name'));
  if (nameInp) nameInp.placeholder = c.setlistNamePlaceholder;

  const listSlot = document.getElementById('stage-setlist-slot');
  if (!listSlot) return;
  renderStageSetlistView(
    listSlot,
    document.getElementById('zen-stage-hud'),
    { items: stageSetlist.items, activeIndex: stageSetlist.activeIndex, currentA4Hz: state.a4Hz },
    c,
    {
      onSelect: (idx) => {
        const snap = stageSetlist.select(idx);
        applyStageSnapshot(snap);
      },
      onMove: (idx, delta) => {
        if (stageSetlist.move(idx, delta)) renderStageSetlistPanel();
      },
      onRemove: (idx) => {
        if (stageSetlist.remove(idx)) renderStageSetlistPanel();
      },
      onStep: (delta) => {
        const snap = stageSetlist.step(delta);
        applyStageSnapshot(snap);
      }
    }
  );
  if (helpModal && helpModal.isOpen) helpModal.render();
}

function renderSystemComparatorPanel() {
  const c = getMicroCopy(state.lang);
  const headEl = document.getElementById('comp-heading');
  if (headEl) headEl.textContent = c.compHeading;
  const lblRef = document.getElementById('lbl-compare-ref');
  if (lblRef) lblRef.textContent = c.lblCompareRef;
  const btnCsv = document.getElementById('btn-export-compare-csv');
  if (btnCsv) btnCsv.textContent = c.btnExportCompareCsv;

  const sel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-compare-ref'));
  if (sel) {
    const systems = listCompareReferenceSystems(state.lang);
    const frag = document.createDocumentFragment();
    for (const s of systems) {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.label;
      if (s.id === state.compareRefId) opt.selected = true;
      frag.append(opt);
    }
    sel.replaceChildren(frag);
    sel.value = state.compareRefId;
  }

  const slot = document.getElementById('system-comparator-slot');
  if (!slot) return;
  const comp = compareTuningSystems({
    labelA: getActiveSystemLabelA(),
    tableA: state.tuningTable,
    refSystemId: state.compareRefId,
    rootPc: state.rootPc,
    a4Hz: state.a4Hz,
    lang: state.lang
  });
  renderSystemComparatorView(slot, comp, c);
}

function renderAcousticsLab() {
  const c = getMicroCopy(state.lang);
  const dissSlot = document.getElementById('dissonance-curve-slot');
  if (dissSlot) {
    const scaleInfo = buildActiveScaleCents({
      label: state.scalaLabel || state.temperamentId,
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      customScl: state.customScl,
      tuningTable: state.tuningTable
    });
    const rootEntry = state.tuningTable[60 + state.rootPc] || state.tuningTable[60];
    const curve = computeDissonanceCurve({
      baseHz: rootEntry ? rootEntry.freqHz : 261.6256,
      timbre: state.timbre,
      stepCents: 5,
      scaleDegreesCents: scaleInfo.degrees
    });
    renderDissonanceCurveView(dissSlot, curve, c);
  }

  const fifthsSlot = document.getElementById('circle-fifths-slot');
  if (fifthsSlot) {
    const analysis = analyzeCircleOfFifths(state.fifthsOffsets);
    renderCircleOfFifthsView(
      fifthsSlot,
      { presetId: state.fifthsPresetId, analysis },
      c,
      {
        onSelectPreset: (pid) => {
          state.fifthsPresetId = pid;
          state.fifthsOffsets = getCirclePresetOffsets(pid);
          renderAcousticsLab();
  renderSystemComparatorPanel();
  renderStageSetlistPanel();
  renderHandsFreePedalPanel();
        },
        onAdjustFifth: (idx, delta) => {
          state.fifthsPresetId = 'custom';
          state.fifthsOffsets = [...state.fifthsOffsets];
          state.fifthsOffsets[idx] = Number(((Number(state.fifthsOffsets[idx]) || 0) + delta).toFixed(3));
          renderAcousticsLab();
        },
        onSetFifthOffset: (idx, val) => {
          state.fifthsPresetId = 'custom';
          state.fifthsOffsets = [...state.fifthsOffsets];
          state.fifthsOffsets[idx] = Number(val);
          renderAcousticsLab();
        },
        onApplyToStage: () => applyCircleOfFifthsToStage()
      }
    );
  }
}

function renderAll() {
  applyVisuals();
  renderAtelierDock();
  const c = getMicroCopy(state.lang);

  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (!el) return;
    const icoName = el.getAttribute('data-ico');
    if (icoName && el.classList.contains('atelier-icon-btn')) {
      el.setAttribute('aria-label', txt);
      el.setAttribute('title', txt);
      if (!el.querySelector('svg')) el.replaceChildren(createAtelierIcon(icoName, 17));
      return;
    }
    if (icoName && el.classList.contains('atelier-primary-btn')) {
      const sp = document.createElement('span');
      sp.textContent = txt;
      el.replaceChildren(createAtelierIcon(icoName, 14), sp);
      return;
    }
    el.textContent = txt;
  };
  const menuBtnIco = document.getElementById('btn-header-menu');
  if (menuBtnIco && !menuBtnIco.querySelector('svg')) {
    menuBtnIco.replaceChildren(createAtelierIcon('menu', 17));
  }

  const medSlot = document.getElementById('micro-medallion-slot');
  if (medSlot) {
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--micro-accent').trim();
    medSlot.replaceChildren(createMedallionSvg(accent));
  }

  setText('lbl-kicker', c.kicker);
  setText('lbl-title', c.title);
  setText('btn-toggle-themes', c.themesBtn);
  setText('btn-studio-guide', c.btnStudioGuide);
  const btnCb = document.getElementById('btn-colorblind-mode');
  if (btnCb) {
    btnCb.textContent = state.colorblindMode ? c.btnColorblindOn : c.btnColorblindOff;
    btnCb.setAttribute('aria-pressed', String(state.colorblindMode));
  }
  setText('lbl-arch', c.lblArch);
  setText('lbl-themes', c.lblThemes);
  setText('lbl-temp', c.lblTemp);
  setText('lbl-root', c.lblRoot);
  setText('lbl-timbre', c.lblTimbre);
  setText('lbl-a4', c.lblA4);
  setText('lbl-visual-kb', c.lblVisualKb);
  setText('lbl-range', c.lblRange);
  const selVis = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-visual-kb'));
  if (selVis && selVis.options.length >= 9) {
    selVis.options[0].textContent = c.visAuto;
    selVis.options[1].textContent = c.vis12;
    selVis.options[2].textContent = c.vis24;
    selVis.options[3].textContent = c.vis32;
    selVis.options[4].textContent = c.visEdo;
    selVis.options[5].textContent = c.visIso;
    selVis.options[6].textContent = c.visHarmonic;
    selVis.options[7].textContent = c.visJanko;
    selVis.options[8].textContent = c.visDual;
    selVis.value = state.visualKeyboardModel;
  }
  document.body.classList.toggle('is-zen', state.zenMode);
  setText('btn-cmd-palette', c.cmdPaletteBtn);
  setText('cmd-palette-title', c.cmdPaletteTitle);
  const cmdInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-cmd-search'));
  if (cmdInp) cmdInp.placeholder = c.cmdPalettePlaceholder;
  setText('btn-zen-mode', state.zenMode ? c.zenBtnOn : c.zenBtnOff);
  const btnZen = document.getElementById('btn-zen-mode');
  if (btnZen) btnZen.setAttribute('aria-pressed', String(state.zenMode));
  setText('btn-chord-builder', state.chordBuilderMode ? c.chordBuilderOn : c.chordBuilderOff);
  const btnChord = document.getElementById('btn-chord-builder');
  if (btnChord) btnChord.setAttribute('aria-pressed', String(state.chordBuilderMode));
  setText('btn-ab-compare', state.compareEqual12Tet ? c.abEqual : c.abActive);
  setText('btn-sustain', c.sustainBtn);
  setText('btn-stretch', c.stretchBtn);
  setText('btn-play-triad', (c.playTriadBtn && !/tríade|triad/i.test(c.playTriadBtn)) ? c.playTriadBtn : (state.lang === 'pt' ? 'Ouvir Escala' : 'Play Scale'));
  setText('btn-panic', c.panicBtn);
  setText('stage-hint', c.stageHint);
  setText('oriental-heading', c.orientalHeading);
  setText('beating-heading', c.beatingHeading);
  setText('midi-heading', c.midiHeading);
  setText('scala-heading', c.scalaHeading);
  setText('btn-connect-usb-midi', c.btnUsbMidi);
  setText('btn-connect-ble-midi', c.btnBleMidi);
  setText('btn-midi-mpe-thru', state.mpeThruEnabled ? c.btnMpeThruOn : c.btnMpeThruOff);
  setText('btn-send-mts', c.btnSendMts);
  setText('btn-send-mts-ref', c.btnSendMtsRef);
  setText('lbl-vel-curve', c.lblVelCurve);
  setText('btn-save-oriental-bank', c.btnSaveOrientalBank);
  setText('sync-live-badge', c.syncLiveBadge);
  setText('teacher-sheet-heading', c.teacherSheetHeading);
  setText('teacher-sheet-hint', c.teacherSheetHint);
  setText('lbl-assignment-tpl', c.lblAssignmentTpl);
  setText('btn-export-assignment', c.btnExportAssignment);
  setText('btn-print-sheet', c.btnPrintSheet);
  setText('btn-export-student-report', c.btnExportStudentReport);
  setText('parity-tools-heading', c.parityToolsHeading);
  setText('lbl-custom-edo', c.lblCustomEdo);
  setText('btn-apply-custom-edo', c.btnApplyCustomEdo);
  setText('lbl-ratios-input', c.lblRatiosInput);
  setText('btn-apply-ratios', c.btnApplyRatios);
  setText('diag-heading', c.diagHeading);
  setText('btn-ratio-just5', c.ratioPresetJust5);
  setText('btn-ratio-harm8', c.ratioPresetHarm8);
  setText('btn-ratio-pyth', c.ratioPresetPyth);
  setText('session-log-heading', c.sessionLogHeading);
  setText('btn-clear-session-log', c.btnClearSessionLog);
  const asgInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-assignment-title'));
  if (asgInp) asgInp.placeholder = c.inpAssignmentPlaceholder;
  const stuInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-student-name'));
  if (stuInp) stuInp.placeholder = c.inpStudentPlaceholder;
  const bankInp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-oriental-bank-name'));
  if (bankInp) bankInp.placeholder = c.orientalBankPlaceholder;
  const selVel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-velocity-curve'));
  if (selVel && selVel.options.length >= 4) {
    selVel.options[0].textContent = c.velLinear;
    selVel.options[1].textContent = c.velSoft;
    selVel.options[2].textContent = c.velHard;
    selVel.options[3].textContent = c.velFixed;
    selVel.value = state.velocityCurve;
  }
  setText('lbl-midi-in', c.lblMidiIn);
  setText('lbl-midi-out', c.lblMidiOut);
  setText('btn-clear-scala', c.btnClearScala);
  setText('lbl-load-scl', c.lblLoadScl);
  setText('lbl-load-kbm', c.lblLoadKbm);
  setText('btn-share-session', c.btnShare);
  setText('btn-export-scl', c.btnExportScl);
  setText('btn-export-kbm', c.btnExportKbm);
  setText('btn-export-mid', c.btnExportMid);
  setText('btn-export-pack', c.btnExportPack);
  setText('lbl-load-pack', c.lblLoadPack);
  setText('listen-see-heading', c.listenSeeHeading);
  setText('listen-see-hint', c.listenSeeHint);
  setText('btn-listen-see-stop', c.listenSeeStopBtn);
  setText('acoustics-lab-heading', c.acousticsLabHeading);
  setText('acoustics-lab-hint', c.acousticsLabHint);
  setText('mic-capture-heading', c.micCaptureHeading);
  setText('btn-mic-set-ref', c.micBtnSetRef);
  setText('btn-mic-capture-note', c.micBtnCaptureNote);
  setText('btn-mic-apply-scl', c.micBtnApplyScl);
  setText('btn-mic-clear', c.micBtnClear);
  setText('prog-heading', c.progHeading);
  setText('prog-hint', c.progHint);
  setText('lbl-prog-select', c.lblProgSelect);
  setText('lbl-prog-bpm', c.lblProgBpm);
  setText('ear-trainer-heading', c.earHeading);
  setText('ear-trainer-hint', c.earHint);
  setText('lbl-ear-cat', c.lblEarCat);
  setText('btn-ear-new', c.earNewBtn);
  setText('btn-ear-replay', c.earReplayBtn);
  setText('btn-ear-stop', c.earStopBtn);
  setText('lbl-footer', c.footer);
  setText('btn-pckey-toggle', state.pcKeyboardEnabled ? c.pcKeyOn : c.pcKeyOff);
  const btnPc = document.getElementById('btn-pckey-toggle');
  if (btnPc) btnPc.setAttribute('aria-pressed', String(state.pcKeyboardEnabled));
  const badgePc = document.getElementById('pckey-mode-badge');
  if (badgePc && state.pcKeyMap) {
    const em = state.pcKeyMap.effectiveMode;
    badgePc.textContent = em === 'tet24_micro'
      ? c.pcKeyBadge24
      : em === 'tet32_micro'
        ? c.pcKeyBadge32
        : em === 'edo_linear'
          ? c.pcKeyBadgeEdo
          : c.pcKeyBadgePiano;
  }
  const selPcMode = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-pckey-mode'));
  if (selPcMode && selPcMode.options.length >= 5) {
    selPcMode.options[0].textContent = c.pcKeyModeAuto;
    selPcMode.options[1].textContent = c.pcKeyModePiano;
    selPcMode.options[2].textContent = c.pcKeyMode24;
    selPcMode.options[3].textContent = c.pcKeyMode32;
    selPcMode.options[4].textContent = c.pcKeyModeEdo;
    selPcMode.value = state.pcKeyboardMode;
  }

  const btnAb = document.getElementById('btn-ab-compare');
  if (btnAb) btnAb.setAttribute('aria-pressed', String(state.compareEqual12Tet));
  const btnSus = document.getElementById('btn-sustain');
  if (btnSus) btnSus.setAttribute('aria-pressed', String(state.sustain));
  const btnStretch = document.getElementById('btn-stretch');
  if (btnStretch) btnStretch.setAttribute('aria-pressed', String(state.stretchEnabled));
  const btnThru = document.getElementById('btn-midi-mpe-thru');
  if (btnThru) btnThru.setAttribute('aria-pressed', String(state.mpeThruEnabled));

  // Sistema ativo & Quinta do Lobo
  const temp = getTemperamentById(state.temperamentId);
  const sysName = state.compareEqual12Tet
    ? '12-TET (A/B)'
    : state.customScl
      ? state.customScl.description + (state.customKbm ? ' + .kbm' : '')
      : (state.lang === 'pt' ? temp.namePt : temp.nameEn);
  setText('stage-active-system', sysName);

  const wolfBadge = document.getElementById('stage-wolf-badge');
  if (wolfBadge) {
    if (!state.compareEqual12Tet && !state.customScl && temp.wolfInterval) {
      wolfBadge.hidden = false;
      wolfBadge.textContent = c.wolfLabel + ': ' + temp.wolfInterval;
    } else {
      wolfBadge.hidden = true;
    }
  }

  const scalaBadge = document.getElementById('scala-active-badge');
  if (scalaBadge) {
    scalaBadge.textContent = state.customScl
      ? state.customScl.degreeCount + ' deg / ' + Math.round(state.customScl.periodCents) + 'c'
      : '12-Key';
  }

  // Idiomas
  const langRow = document.getElementById('lang-row');
  if (langRow) {
    const frag = document.createDocumentFragment();
    VALID_LANGS.forEach((lg) => {
      const btn = mkEl('button', 'micro-chip' + (lg === state.lang ? ' is-active' : ''), lg.toUpperCase());
      btn.type = 'button';
      btn.dataset.lang = lg;
      btn.setAttribute('aria-pressed', String(lg === state.lang));
      btn.addEventListener('click', () => {
        state.lang = lg;
        hydrateDynamicSelects();
        renderAll();
      });
      frag.append(btn);
    });
    langRow.replaceChildren(frag);
  }

  // Arquiteturas
  const archRow = document.getElementById('arch-row');
  if (archRow) {
    const frag = document.createDocumentFragment();
    ARCHITECTURES.forEach((a) => {
      const btn = mkEl('button', 'micro-chip' + (a.id === state.archId ? ' is-active' : ''), state.lang === 'pt' ? a.labelPt : a.labelEn);
      btn.type = 'button';
      btn.dataset.arch = a.id;
      btn.setAttribute('aria-pressed', String(a.id === state.archId));
      btn.addEventListener('click', () => {
        state.archId = a.id;
        renderAll();
      });
      frag.append(btn);
    });
    archRow.replaceChildren(frag);
  }

  // 16 Temas
  const themeGrid = document.getElementById('theme-grid');
  if (themeGrid) {
    const frag = document.createDocumentFragment();
    THEMES.forEach((t) => {
      const btn = mkEl('button', 'micro-swatch' + (t.id === state.themeId ? ' is-active' : ''));
      btn.type = 'button';
      btn.dataset.themeId = t.id;
      btn.setAttribute('aria-pressed', String(t.id === state.themeId));
      const dot = mkEl('span', 'micro-swatch-dot');
      if (Array.isArray(t.swatch)) {
        if (t.swatch[0]) dot.style.background = t.swatch[0];
        if (t.swatch[1]) dot.style.borderColor = t.swatch[1];
      }
      btn.append(dot, mkEl('span', '', t.labelPt || t.name || t.id));
      btn.addEventListener('click', () => {
        state.themeId = t.id;
        renderAll();
      });
      frag.append(btn);
    });
    themeGrid.replaceChildren(frag);
  }

renderStageKeyboard();
  updateAtelierChrome();
  renderOrientalPanel();
  renderMidiSelectors();
  renderProgressionControls();
  renderEarTrainerPanel();
  renderAcousticsLab();
  renderTeacherAndSheetSection();
  renderParityAndDiagnostics();
  renderSessionPracticeLog();
  updateSisterStudioBridges();
  renderMicCapturePanel();
  if (state.dronePlaying) { const df = getDroneTargetHz(); modalDrone.updateFrequencies(df.rHz, df.fHz); }
  renderListenSeePanel();
  refreshOptics();
  updateHubLinks();
}

function hydrateDynamicSelects() {
  const c = getMicroCopy(state.lang);

  const selTemp = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-temperament'));
  if (selTemp) {
    selTemp.replaceChildren();
    HISTORICAL_TEMPERAMENTS.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = state.lang === 'pt' ? t.namePt : t.nameEn;
      selTemp.append(opt);
    });
    selTemp.value = state.temperamentId;
  }

  const selTimbre = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-timbre'));
  if (selTimbre) {
    const names = {
      grand_piano: c.timbreGrand,
      harpsichord: c.timbreHarpsi,
      organ: c.timbreOrgan,
      electric_tine: c.timbreElectric,
      spectral_sine: c.timbreSine
    };
    selTimbre.replaceChildren();
    PIANO_TIMBRES.forEach((id) => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = names[id] || id;
      selTimbre.append(opt);
    });
    selTimbre.value = state.timbre;
  }
}


const commandPalette = new MicroCommandPalette({
  backdropId: 'cmd-palette-backdrop',
  inputId: 'inp-cmd-search',
  listId: 'cmd-palette-list',
  titleId: 'cmd-palette-title',
  closeBtnId: 'btn-cmd-close',
  getEmptyText: () => getMicroCopy(state.lang).cmdPaletteEmpty,
  getItems: () => {
    const c = getMicroCopy(state.lang);
    const items = [];

    const dockLabels = {
      all: c.compAll,
      stage_scales: c.compStageScales,
      acoustics_compare: c.compAcoustics,
      practice_srs: c.compPracticeSrs,
      guides_teacher: c.compGuidesTeacher,
      live_midi: c.compLiveMidi,
      scala_studio: c.compScalaStudio
    };
    ATELIER_COMPARTMENTS.forEach((comp, idx) => {
      items.push({
        id: 'comp-' + comp.id,
        group: 'Atelier',
        label: dockLabels[comp.id] || comp.id,
        keywords: 'atelier tab compartment dock ' + comp.id + ' alt+' + idx,
        hint: 'Alt+' + idx,
        run: () => { focusAtelierCompartment(comp.id, comp.headings[0] || ''); }
      });
    });

    items.push({
      id: 'act-speed-trainer',
      group: 'Study',
      label: c.cmdToggleSpeedTrainer,
      keywords: 'speed trainer tap tempo bpm progression ramp',
      hint: 'BPM',
      run: () => {
        focusAtelierCompartment('stage_scales', 'prog-heading');
        document.getElementById('btn-speed-trainer')?.click();
      }
    });
    items.push({
      id: 'act-ear-srs',
      group: 'Study',
      label: c.cmdEarSrsReview,
      keywords: 'srs spaced review ear trainer intervals drill',
      hint: 'SRS',
      run: () => {
        focusAtelierCompartment('practice_srs', 'ear-trainer-heading');
        state.earSrsMode = true;
        startNewEarQuestion();
      }
    });
    items.push({
      id: 'act-help-manual',
      group: 'Help',
      label: c.cmdOpenManual,
      keywords: 'manual guide help docs documentation',
      hint: 'Manual',
      run: () => { helpModal?.open('manual'); }
    });
    items.push({
      id: 'act-help-shortcuts',
      group: 'Help',
      label: c.cmdOpenShortcuts,
      keywords: 'shortcuts hotkeys keyboard pedal pagedown',
      hint: '?',
      run: () => { helpModal?.open('shortcuts'); }
    });
    items.push({
      id: 'act-help-tour',
      group: 'Help',
      label: c.cmdOpenTour,
      keywords: 'tour onboarding tutorial walkthrough',
      hint: 'Tour',
      run: () => { helpModal?.open('onboarding'); }
    });
    items.push({
      id: 'act-colorblind',
      group: 'View',
      label: state.colorblindMode ? c.btnColorblindOn : c.btnColorblindOff,
      keywords: 'colorblind daltonismo accessibility shapes contrast',
      hint: 'A11y',
      run: () => {
        state.colorblindMode = !state.colorblindMode;
        try { localStorage.setItem('sayr_microlab_colorblind_v1', state.colorblindMode ? '1' : '0'); } catch {}
        sessionLog.record('A11y', state.colorblindMode ? 'colorblind-on' : 'colorblind-off');
        renderAll();
      }
    });
    items.push({
      id: 'act-compare-53',
      group: 'Acoustics',
      label: c.cmdCompare53,
      keywords: 'compare 53-tet koma ottoman delta cents',
      hint: '53-TET',
      run: () => {
        state.compareRefId = 'edo_53_ottoman';
        sessionLog.record('Compare', 'edo_53_ottoman');
        focusAtelierCompartment('acoustics_compare', 'acoustics-lab-heading');
        renderAll();
      }
    });
    items.push({
      id: 'act-rearm-audio',
      group: 'Audio',
      label: c.btnRearmAudio,
      keywords: 'rearm panic stop reset audio sound',
      hint: 'Audio',
      run: () => {
        focusAtelierCompartment('acoustics_compare', 'parity-tools-heading');
        document.getElementById('btn-rearm-audio')?.click();
      }
    });
    items.push({
      id: 'act-chord',
      group: 'Stage',
      label: state.chordBuilderMode ? c.chordBuilderOn : c.chordBuilderOff,
      keywords: 'chord hold stack polyphony',
      hint: 'Hold',
      run: () => {
        state.chordBuilderMode = !state.chordBuilderMode;
        synth.setSustain(state.chordBuilderMode || state.sustain);
        renderAll();
      }
    });
    items.push({
      id: 'act-ab',
      group: 'Stage',
      label: state.compareEqual12Tet ? c.abEqual : c.abActive,
      keywords: 'compare 12-tet ab',
      hint: 'A/B',
      run: () => { state.compareEqual12Tet = !state.compareEqual12Tet; recomputeTuningTable(); renderAll(); }
    });
    items.push({
      id: 'act-triad',
      group: 'Stage',
      label: c.playTriadBtn,
      keywords: 'triad chord listen beat',
      hint: 'C-E-G',
      run: () => { document.getElementById('btn-play-triad')?.click(); }
    });
    items.push({
      id: 'act-panic',
      group: 'Stage',
      label: c.panicBtn,
      keywords: 'stop silence panic',
      hint: 'Esc',
      run: () => { document.getElementById('btn-panic')?.click(); }
    });

    const visModels = [
      ['auto', c.visAuto],
      ['piano12', c.vis12],
      ['tet24', c.vis24],
      ['tet32', c.vis32],
      ['edo_keys', c.visEdo],
      ['isomorphic', c.visIso],
      ['harmonic_table', c.visHarmonic],
      ['janko', c.visJanko],
      ['dual_manual', c.visDual]
    ];
    for (const [id, label] of visModels) {
      items.push({
        id: 'vis-' + id,
        group: c.lblVisualKb,
        label,
        keywords: 'keyboard layout visual ' + id,
        hint: id,
        run: () => { state.visualKeyboardModel = id; renderAll(); }
      });
    }

    for (const t of HISTORICAL_TEMPERAMENTS) {
      items.push({
        id: 'temp-' + t.id,
        group: c.lblTemp,
        label: state.lang === 'pt' ? t.namePt : t.nameEn,
        keywords: t.id + ' temperament tuning',
        hint: '12-Key',
        run: () => {
          state.temperamentId = t.id;
          state.customScl = null;
          state.compareEqual12Tet = false;
          recomputeTuningTable();
          renderAll();
        }
      });
    }

    for (const p of ORIENTAL_PRESETS) {
      items.push({
        id: 'orient-' + p.id,
        group: 'Oriental / Maqam',
        label: p.id === 'reset' ? c.presetClear : p.label,
        keywords: 'maqam oriental quarter tone ' + p.id,
        hint: 'Maqam',
        run: () => {
          state.orientalOffsets = [...p.offsets];
          state.customScl = null;
          state.scalaLabel = '';
          recomputeTuningTable();
          focusAtelierCompartment('stage_scales', 'oriental-heading');
          renderAll();
        }
      });
    }

    for (const edo of [17, 19, 22, 24, 31, 53]) {
      items.push({
        id: 'edo-' + edo,
        group: 'EDO / Scala',
        label: edo + '-EDO',
        keywords: 'edo scala microtonal ' + edo,
        hint: edo + ' steps',
        run: () => {
          const parsed = parseScalaScl(generateEdoScl(edo));
          if (parsed.ok) {
            state.customScl = parsed;
            state.scalaLabel = edo + '-EDO';
            state.compareEqual12Tet = false;
            recomputeTuningTable();
            renderAll();
          }
        }
      });
    }

    for (const th of THEMES) {
      items.push({
        id: 'theme-' + th.id,
        group: c.themesBtn,
        label: th.name || th.id,
        keywords: 'theme palette color ' + th.id,
        hint: th.mode || '',
        run: () => { state.themeId = th.id; saveThemePalette(th.id); renderAll(); }
      });
    }

    for (const lang of VALID_LANGS) {
      items.push({
        id: 'lang-' + lang,
        group: 'Language',
        label: lang.toUpperCase(),
        keywords: 'language idioma ' + lang,
        hint: lang === 'ar' ? 'RTL' : 'LTR',
        run: () => {
          state.lang = lang;
          safeWrite(STORAGE_LANG, lang);
          hydrateDynamicSelects();
          renderAll();
        }
      });
    }

    items.push({
      id: 'exp-scl',
      group: 'Export',
      label: c.btnExportScl,
      keywords: 'export scala scl file',
      hint: '.scl',
      run: () => {
        focusAtelierCompartment('scala_studio', 'scala-heading');
        document.getElementById('btn-export-scl')?.click();
      }
    });
    items.push({
      id: 'exp-kbm',
      group: 'Export',
      label: c.btnExportKbm,
      keywords: 'export scala kbm mapping',
      hint: '.kbm',
      run: () => {
        focusAtelierCompartment('scala_studio', 'scala-heading');
        document.getElementById('btn-export-kbm')?.click();
      }
    });
    items.push({
      id: 'exp-mid',
      group: 'Export',
      label: c.btnExportMid,
      keywords: 'export midi microtonal smf',
      hint: '.mid',
      run: () => { document.getElementById('btn-export-mid')?.click(); }
    });
    items.push({
      id: 'exp-pack',
      group: 'Export',
      label: c.btnExportPack,
      keywords: 'export sayrpack session backup',
      hint: '.sayrpack',
      run: () => { document.getElementById('btn-export-pack')?.click(); }
    });

    for (const lesson of getListenSeeLessons(state.lang)) {
      items.push({
        id: 'lesson-' + lesson.id,
        group: c.listenSeeHeading,
        label: lesson.title,
        keywords: 'lesson guide listen see ' + lesson.id + ' ' + lesson.badge,
        hint: lesson.badge,
        run: () => runListenSeeLesson(lesson)
      });
    }

    for (const cp of CIRCLE_PRESETS) {
      items.push({
        id: 'fifths-' + cp.id,
        group: c.fifthsTitle,
        label: cp.label + ' -> ' + c.btnApplyFifths,
        keywords: 'circle fifths wolf plomp levelt ' + cp.id,
        hint: '5ths',
        run: () => {
          state.fifthsPresetId = cp.id;
          state.fifthsOffsets = getCirclePresetOffsets(cp.id);
          applyCircleOfFifthsToStage();
        }
      });
    }

    items.push({
      id: 'act-mic-capture',
      group: c.micCaptureHeading,
      label: state.micActive ? c.micBtnStop : c.micBtnStart,
      keywords: 'microphone pitch yin capture scl tuning',
      hint: 'Mic',
      run: () => { toggleMicCapture(); }
    });

    items.push({
      id: 'act-prog-toggle',
      group: c.progHeading,
      label: state.progPlaying ? c.progStopBtn : c.progPlayBtn,
      keywords: 'progression cadence loop ab play',
      hint: 'Loop',
      run: () => { toggleProgressionLoop(); }
    });

    items.push({
      id: 'act-ear-new',
      group: c.earHeading,
      label: c.earNewBtn,
      keywords: 'ear trainer quiz interval third fifth wolf',
      hint: 'Ear',
      run: () => { startNewEarQuestion(); }
    });

    items.push({
      id: 'act-sync-push',
      group: c.syncLiveBadge,
      label: c.syncLiveBadge,
      keywords: 'broadcastchannel sync state theme temperament',
      hint: 'Sync',
      run: () => { pushStudioSyncState(); }
    });

    items.push({
      id: 'act-print-sheet',
      group: c.teacherSheetHeading,
      label: c.btnPrintSheet,
      keywords: 'print sheet cents table teacher assignment sayrpack',
      hint: 'Print',
      run: () => { window.print(); }
    });

    return items;
  }
});

function bindEvents() {
  commandPalette.bind();
  const selRoot = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-root'));
  if (selRoot) {
    NOTE_NAMES_12.forEach((n, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = n;
      selRoot.append(opt);
    });
    selRoot.value = String(state.rootPc);
    selRoot.addEventListener('change', () => {
      state.rootPc = Number(selRoot.value) || 0;
      recomputeTuningTable();
      renderAll();
    });
  }

  const selA4 = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-a4'));
  if (selA4) {
    [415, 430, 432, 440, 442].forEach((hz) => {
      const opt = document.createElement('option');
      opt.value = String(hz);
      opt.textContent = hz + ' Hz';
      selA4.append(opt);
    });
    selA4.value = String(state.a4Hz);
    selA4.addEventListener('change', () => {
      state.a4Hz = Number(selA4.value) || 440;
      midiMpeBridge.setConfig({ refA4Hz: state.a4Hz });
      recomputeTuningTable();
      renderAll();
    });
  }

  const selTemp = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-temperament'));
  selTemp?.addEventListener('change', () => {
    state.temperamentId = selTemp.value;
    state.customScl = null;
    state.compareEqual12Tet = false;
    recomputeTuningTable();
    renderAll();
  });

  const selTimbre = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-timbre'));
  selTimbre?.addEventListener('change', () => {
    state.timbre = selTimbre.value;
    synth.setTimbre(state.timbre);
  });

  const selVisInput = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-visual-kb'));
  selVisInput?.addEventListener('change', () => {
    state.visualKeyboardModel = selVisInput.value || 'auto';
    renderStageKeyboard();
  });

  const selVisListener = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-visual-kb'));
  selVisListener?.addEventListener('change', () => {
    state.visualKeyboardModel = selVisListener.value || 'auto';
    renderStageKeyboard();
  });

  const selRange = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-key-range'));
  selRange?.addEventListener('change', () => {
    state.keyCount = Number(selRange.value) || 37;
    renderStageKeyboard();
  });

  const btnThemes = document.getElementById('btn-toggle-themes');
  const drawer = document.getElementById('theme-drawer');
  const closeThemePopover = () => {
    if (!drawer || drawer.hidden) return false;
    drawer.hidden = true;
    btnThemes?.setAttribute('aria-expanded', 'false');
    return true;
  };
  btnThemes?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!drawer) return;
    drawer.hidden = !drawer.hidden;
    btnThemes.setAttribute('aria-expanded', String(!drawer.hidden));
  });
  document.addEventListener('click', (ev) => {
    if (!drawer || drawer.hidden) return;
    const t = /** @type {Node | null} */ (ev.target);
    if (t && !drawer.contains(t) && t !== btnThemes && !btnThemes?.contains(t)) {
      closeThemePopover();
    }
  });
  const btnHeaderMenu = document.getElementById('btn-header-menu');
  const menuPopover = document.getElementById('header-menu-popover');
  const cmdPopover = document.getElementById('atelier-controls-popover');
  const cmdSegBtns = Array.from(document.querySelectorAll('#atelier-cmd-bar [data-cmd-seg]'));

  const closeMenuPopover = () => {
    if (!menuPopover || menuPopover.hidden) return false;
    menuPopover.hidden = true;
    btnHeaderMenu?.setAttribute('aria-expanded', 'false');
    return true;
  };
  const closeCmdPopover = () => {
    if (!cmdPopover || cmdPopover.hidden) return false;
    cmdPopover.hidden = true;
    cmdSegBtns.forEach((b) => {
      if (b.getAttribute('data-cmd-seg') !== 'ab') b.setAttribute('aria-expanded', 'false');
    });
    return true;
  };

  btnHeaderMenu?.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (!menuPopover) return;
    const willOpen = menuPopover.hidden;
    closeThemePopover();
    closeCmdPopover();
    menuPopover.hidden = !willOpen;
    btnHeaderMenu.setAttribute('aria-expanded', String(willOpen));
  });

  mountStudioCapsule({
    state,
    synth,
    cmdPopover,
    cmdSegBtns,
    closeCmdPopover,
    closeThemePopover,
    closeMenuPopover,
    recomputeTuningTable,
    renderAll,
    renderStageKeyboard,
    updateAtelierChrome,
    focusAtelierCompartment,
    triggerNoteOn,
    triggerNoteOff
  });

  const calibMount = document.getElementById('sayr-audio-calib-mount');
  if (calibMount) {
    try {
      mountAudioCalibrationPanel(calibMount, {
        lang: state.lang,
        getCaptureState: () => ({ presetId: 'ACOUSTIC_MIC', preGain: 1, eqLowDb: 0, eqMidDb: 0, eqHighDb: 0, compressorOn: true }),
        applyCaptureState: () => {},
        getMasterState: () => ({ presetId: synth.getMasterPreset(), eqLowDb: 0, eqMidDb: 0, eqHighDb: 0 }),
        applyMasterState: (st) => { if (st?.presetId) synth.setMasterPreset(st.presetId); },
        isListening: () => Boolean(state.micActive),
        calibrateNoiseFloor: async () => ({ status: 'CLEAN' })
      });
    } catch {}
  }

  document.getElementById('btn-pckey-map-toggle')?.addEventListener('click', () => {
    const slot = document.getElementById('pckey-map-slot');
    const btn = document.getElementById('btn-pckey-map-toggle');
    if (!slot || !btn) return;
    const collapsed = slot.classList.toggle('is-collapsed');
    btn.setAttribute('aria-expanded', String(!collapsed));
  });

  document.querySelectorAll('#micro-mobile-dock [data-mob-act]').forEach((mBtn) => {
    mBtn.addEventListener('click', () => {
      const act = mBtn.getAttribute('data-mob-act');
      if (act === 'triad') document.getElementById('btn-play-triad')?.click();
      else if (act === 'sustain') document.getElementById('btn-sustain')?.click();
      else if (act === 'ab') document.getElementById('btn-ab-compare')?.click();
      else if (act === 'themes') document.getElementById('btn-toggle-themes')?.click();
      else if (act === 'deck') {
        document.getElementById('atelier-studio-deck')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  document.addEventListener('click', (ev) => {
    const t = /** @type {Node | null} */ (ev.target);
    if (menuPopover && !menuPopover.hidden && t && !menuPopover.contains(t) && t !== btnHeaderMenu && !btnHeaderMenu?.contains(t)) {
      closeMenuPopover();
    }
    if (cmdPopover && !cmdPopover.hidden && t && !cmdPopover.contains(t) && !document.getElementById('atelier-cmd-bar')?.contains(t)) {
      closeCmdPopover();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      if (closeThemePopover()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        btnThemes?.focus();
      } else if (closeMenuPopover()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        btnHeaderMenu?.focus();
      } else if (closeCmdPopover()) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    }
  }, true);

  document.getElementById('btn-ab-compare')?.addEventListener('click', () => {
    state.compareEqual12Tet = !state.compareEqual12Tet;
    recomputeTuningTable();
    renderAll();
  });

  document.getElementById('btn-sustain')?.addEventListener('click', () => {
    state.sustain = !state.sustain;
    synth.setSustain(state.sustain);
    if (!state.sustain) state.activeMidis.clear();
    renderAll();
  });

  document.getElementById('btn-stretch')?.addEventListener('click', () => {
    state.stretchEnabled = !state.stretchEnabled;
    synth.setStretchEnabled(state.stretchEnabled);
    synth.retuneActiveVoices(state.tuningTable);
    renderAll();
  });

  document.getElementById('btn-octave-down')?.addEventListener('click', () => {
    state.startMidi = Math.max(24, state.startMidi - 12);
    renderStageKeyboard();
  });

  document.getElementById('btn-octave-up')?.addEventListener('click', () => {
    state.startMidi = Math.min(72, state.startMidi + 12);
    renderStageKeyboard();
  });

  let scalePlayTimers = [];
  const stopScalePlayback = () => {
    for (const tid of scalePlayTimers) clearTimeout(tid);
    scalePlayTimers = [];
  };
  document.getElementById('btn-play-triad')?.addEventListener('click', () => {
    if (scalePlayTimers.length > 0) {
      stopScalePlayback();
      synth.panicStop();
      return;
    }
    const notes = buildScalePlaybackMidis({
      startMidi: state.startMidi,
      rootPc: state.rootPc,
      scaleId: state.modalityScaleId,
      customScl: state.compareEqual12Tet ? null : state.customScl,
      tuningTable: state.tuningTable
    });
    synth.panicStop();
    const stepMs = 210;
    notes.forEach((m, idx) => {
      const tOn = setTimeout(() => {
        triggerNoteOn(m, 0.78, false);
      }, idx * stepMs);
      const tOff = setTimeout(() => {
        triggerNoteOff(m);
        if (idx === notes.length - 1) stopScalePlayback();
      }, idx * stepMs + stepMs - 30);
      scalePlayTimers.push(tOn, tOff);
    });
  });

  document.getElementById('btn-cmd-palette')?.addEventListener('click', () => {
    commandPalette.toggle();
  });

  document.getElementById('btn-zen-mode')?.addEventListener('click', () => {
    state.zenMode = !state.zenMode;
    renderAll();
  });

  document.getElementById('btn-chord-builder')?.addEventListener('click', () => {
    state.chordBuilderMode = !state.chordBuilderMode;
    synth.setSustain(state.chordBuilderMode || state.sustain);
    if (!state.chordBuilderMode && !state.sustain) {
      state.activeMidis.clear();
      state.activeStepIndices.clear();
      synth.panicStop();
      updateLiveReadout('—');
    }
    renderAll();
  });

  document.getElementById('btn-panic')?.addEventListener('click', () => {
    progressionPlayer.stop(true);
    modalDrone.stop();
    state.dronePlaying = false;
    state.progPlaying = false;
    state.progStepText = '';
    state.progLastOffsets = [];
    state.sustain = false;
    state.chordBuilderMode = false;
    state.activeMidis.clear();
    state.activeStepIndices.clear();
    updateLiveReadout('—');
    synth.panicStop();
    renderAll();
  });

  // Botões EDO rápidos
  document.querySelectorAll('[data-edo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = Number(btn.getAttribute('data-edo')) || 19;
      const parsed = parseScalaScl(generateEdoScl(n));
      if (parsed.ok) {
        state.customScl = parsed;
        state.compareEqual12Tet = false;
        recomputeTuningTable();
        const noteEl = document.getElementById('scala-status-note');
        if (noteEl) noteEl.textContent = parsed.description + ' (' + parsed.degreeCount + ' steps)';
        renderAll();
      }
    });
  });

  document.getElementById('btn-clear-scala')?.addEventListener('click', () => {
    state.customScl = null;
    state.customKbm = null;
    recomputeTuningTable();
    const noteEl = document.getElementById('scala-status-note');
    if (noteEl) noteEl.textContent = '';
    renderAll();
  });

  const inpScl = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-scl-file'));
  inpScl?.addEventListener('change', async () => {
    const file = inpScl.files?.[0];
    inpScl.value = '';
    if (!file) return;
    const parsed = parseScalaScl(await file.text());
    const noteEl = document.getElementById('scala-status-note');
    if (!parsed.ok) {
      if (noteEl) noteEl.textContent = 'Scala .scl error: ' + parsed.error;
      return;
    }
    state.customScl = parsed;
    state.compareEqual12Tet = false;
    recomputeTuningTable();
    if (noteEl) noteEl.textContent = 'Loaded .scl: ' + parsed.description;
    renderAll();
  });

  const inpKbm = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-kbm-file'));
  inpKbm?.addEventListener('change', async () => {
    const file = inpKbm.files?.[0];
    inpKbm.value = '';
    if (!file) return;
    const parsed = parseScalaKbm(await file.text());
    const noteEl = document.getElementById('scala-status-note');
    if (!parsed.ok) {
      if (noteEl) noteEl.textContent = 'Scala .kbm error: ' + parsed.error;
      return;
    }
    state.customKbm = parsed;
    recomputeTuningTable();
    if (noteEl) noteEl.textContent = 'Loaded .kbm (mapSize=' + parsed.mapSize + ', ref=' + parsed.refFreqHz + 'Hz)';
    renderAll();
  });

  // USB MIDI (Web MIDI API)
  document.getElementById('btn-connect-usb-midi')?.addEventListener('click', async () => {
    await midiMpeBridge.connect();
    attachRawUsbInputListener();
    renderMidiSelectors();
  });

  document.getElementById('sel-midi-in')?.addEventListener('change', (ev) => {
    const target = /** @type {HTMLSelectElement} */ (ev.target);
    midiMpeBridge.setInputPort(target.value);
    attachRawUsbInputListener();
  });

  document.getElementById('sel-midi-out')?.addEventListener('change', (ev) => {
    const target = /** @type {HTMLSelectElement} */ (ev.target);
    midiMpeBridge.setOutputPort(target.value);
  });

  document.getElementById('btn-midi-mpe-thru')?.addEventListener('click', () => {
    state.mpeThruEnabled = !state.mpeThruEnabled;
    renderAll();
  });

  const selAsg = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-assignment-tpl'));
  selAsg?.addEventListener('change', () => {
    state.assignmentTplId = selAsg.value;
    renderTeacherAndSheetSection();
  });

  const inpAsg = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-assignment-title'));
  inpAsg?.addEventListener('input', () => {
    state.assignmentTitle = inpAsg.value;
    renderTeacherAndSheetSection();
  });

  document.getElementById('btn-export-assignment')?.addEventListener('click', () => {
    const c = getMicroCopy(state.lang);
    const title = (inpAsg?.value || state.assignmentTitle || 'MicroLab Assignment').trim();
    const pack = buildTeacherAssignmentPack({
      title,
      templateId: state.assignmentTplId,
      lang: state.lang,
      temperamentId: state.temperamentId,
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      customScl: state.customScl,
      tuningTable: state.tuningTable
    });
    downloadTextFile(
      title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.sayrpack',
      JSON.stringify(pack, null, 2),
      'application/json'
    );
    const note = document.getElementById('assignment-status-note');
    if (note) note.textContent = c.assignmentExportedMsg + ' (' + pack.title + ')';
  });

  document.getElementById('btn-toggle-drone')?.addEventListener('click', () => {
    if (state.dronePlaying) {
      modalDrone.stop();
      state.dronePlaying = false;
    } else {
      const df = getDroneTargetHz();
      modalDrone.start({ rootHz: df.rHz, fifthHz: df.fHz, gainLevel: 0.14 });
      state.dronePlaying = true;
    }
    renderParityAndDiagnostics();
  });

  document.getElementById('btn-apply-custom-edo')?.addEventListener('click', () => {
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-custom-edo'));
    const n = Math.max(2, Math.min(72, Math.round(Number(inp?.value) || state.customEdoDivs)));
    state.customEdoDivs = n;
    const parsed = parseScalaScl(buildCustomEdoSclText(n));
    if (parsed.ok) {
      state.customScl = parsed;
      state.scalaLabel = n + '-EDO';
      state.compareEqual12Tet = false;
      recomputeTuningTable();
      renderAll();
    }
  });

  const applyRatioPreset = (presetKey) => {
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-ratios-scl'));
    const txt = RATIO_PRESETS[presetKey] || RATIO_PRESETS.just_major_5limit;
    if (inp) inp.value = txt;
    const parsed = parseScalaScl(buildRatiosSclText(txt, presetKey));
    if (parsed.ok) {
      state.customScl = parsed;
      state.scalaLabel = presetKey;
      state.compareEqual12Tet = false;
      sessionLog.record('ratios', presetKey);
      recomputeTuningTable();
      renderAll();
    }
  };

  document.getElementById('btn-ratio-just5')?.addEventListener('click', () => applyRatioPreset('just_major_5limit'));
  document.getElementById('btn-ratio-harm8')?.addEventListener('click', () => applyRatioPreset('harmonic_series_8'));
  document.getElementById('btn-ratio-pyth')?.addEventListener('click', () => applyRatioPreset('pythagorean_diatonic'));

  // Restaurar preset salvo da cadeia de sinal do sayr-core (v1.5.0)
  try {
    const savedChain = loadSavedSignalChainState();
    if (savedChain?.master?.presetId) {
      state.masterFxPresetId = synth.setMasterPreset(savedChain.master.presetId);
    }
  } catch {}

  document.getElementById('sel-mic-profile')?.addEventListener('change', (ev) => {
    const val = /** @type {HTMLSelectElement} */ (ev.target).value || 'piano';
    state.micProfileId = val;
    sessionLog.record('MicProfile', val);
    renderAll();
  });

  document.getElementById('sel-mic-preset')?.addEventListener('change', (ev) => {
    const val = /** @type {HTMLSelectElement} */ (ev.target).value || 'AUTO';
    state.micPresetId = val;
    sessionLog.record('MicPreset', val);
    renderAll();
  });

  document.getElementById('btn-mic-calibrate')?.addEventListener('click', async () => {
    const c = getMicroCopy(state.lang);
    const note = document.getElementById('mic-status-note');
    if (!state.micActive) {
      if (note) note.textContent = c.micCalibrateNeedActive;
      return;
    }
    if (note) note.textContent = c.micCalibratingMsg;
    const res = await micCapturer.calibrateNoiseFloor();
    if (res.ok) {
      state.micGate = res.suggestedGate;
      if (note) note.textContent = c.micCalibratedMsg + ' (gate ' + res.suggestedGate + ')';
      sessionLog.record('NoiseCal', 'gate ' + res.suggestedGate);
      renderSessionPracticeLog();
    }
  });

  document.getElementById('sel-master-fx')?.addEventListener('change', (ev) => {
    const val = /** @type {HTMLSelectElement} */ (ev.target).value || 'STUDIO_BALANCED';
    state.masterFxPresetId = synth.setMasterPreset(val);
    try {
      const prev = loadSavedSignalChainState();
      saveSignalChainState({
        capture: prev.capture,
        master: { ...prev.master, presetId: state.masterFxPresetId }
      });
    } catch {}
    sessionLog.record('MasterFX', state.masterFxPresetId);
    renderAll();
  });

  document.getElementById('btn-rearm-audio')?.addEventListener('click', async () => {
    const c = getMicroCopy(state.lang);
    if (state.dronePlaying) {
      modalDrone.stop();
      state.dronePlaying = false;
    }
    await synth.rearmAudio();
    state.activeMidis.clear();
    state.activeStepIndices.clear();
    sessionLog.record('Audio', 'Rearm/Panic');
    const note = document.getElementById('mic-status-note');
    if (note) note.textContent = c.audioRearmedMsg;
    renderAll();
  });

  try {
    state.colorblindMode = localStorage.getItem('sayr_microlab_colorblind_v1') === '1';
  } catch {}

  helpModal = new StudioHelpModalController({
    backdropEl: document.getElementById('help-modal-backdrop'),
    titleEl: document.getElementById('help-modal-title'),
    tabsEl: document.getElementById('help-modal-tabs'),
    bodyEl: document.getElementById('help-modal-body'),
    closeBtnEl: document.getElementById('btn-help-close'),
    getLang: () => state.lang
  });

  document.getElementById('btn-studio-guide')?.addEventListener('click', () => {
    helpModal?.open('manual');
  });

  document.getElementById('btn-trail-clear')?.addEventListener('click', () => {
    phraseTrail.clear();
    renderMicCapturePanel();
  });

  document.getElementById('btn-trail-export-json')?.addEventListener('click', () => {
    triggerFileDownload('microlab-phrase-diagnostics.json', phraseTrail.exportJson(), 'application/json');
  });

  document.getElementById('btn-trail-export-csv')?.addEventListener('click', () => {
    triggerFileDownload('microlab-phrase-diagnostics.csv', phraseTrail.exportCsv(), 'text/csv');
  });

  document.getElementById('btn-setlist-capture')?.addEventListener('click', () => {
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-setlist-name'));
    const rawTitle = inp?.value?.trim() || (getActiveSystemLabelA() + ' · A4=' + state.a4Hz + 'Hz');
    stageSetlist.addSnapshot({
      title: rawTitle,
      temperamentId: state.temperamentId,
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      timbre: state.timbre,
      visualKeyboardModel: state.visualKeyboardModel,
      masterFxPresetId: state.masterFxPresetId,
      compareRefId: state.compareRefId
    });
    if (inp) inp.value = '';
    sessionLog.record('SetlistAdd', rawTitle);
    renderStageSetlistPanel();
    renderSessionPracticeLog();
  });

  document.getElementById('btn-setlist-prev')?.addEventListener('click', () => {
    applyStageSnapshot(stageSetlist.step(-1));
  });

  document.getElementById('btn-setlist-next')?.addEventListener('click', () => {
    applyStageSnapshot(stageSetlist.step(1));
  });

  document.getElementById('btn-setlist-export')?.addEventListener('click', () => {
    triggerFileDownload('microlab-stage-setlist.json', stageSetlist.exportJson(), 'application/json');
  });

  document.getElementById('btn-setlist-import')?.addEventListener('click', () => {
    document.getElementById('inp-setlist-import')?.click();
  });

  document.getElementById('inp-setlist-import')?.addEventListener('change', async (ev) => {
    const inp = /** @type {HTMLInputElement} */ (ev.target);
    const file = inp.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = stageSetlist.importJson(text);
    if (res.ok) {
      applyStageSnapshot(stageSetlist.getActive());
    }
    inp.value = '';
  });

  document.getElementById('btn-colorblind-mode')?.addEventListener('click', () => {
    state.colorblindMode = !state.colorblindMode;
    try { localStorage.setItem('sayr_microlab_colorblind_v1', state.colorblindMode ? '1' : '0'); } catch {}
    sessionLog.record('A11y', state.colorblindMode ? 'colorblind-on' : 'colorblind-off');
    renderAll();
  });

  document.getElementById('sel-compare-ref')?.addEventListener('change', (ev) => {
    state.compareRefId = /** @type {HTMLSelectElement} */ (ev.target).value || 'equal_12tet';
    sessionLog.record('Compare', state.compareRefId);
    renderSystemComparatorPanel();
    renderSessionPracticeLog();
  });

  document.getElementById('btn-export-compare-csv')?.addEventListener('click', () => {
    const comp = compareTuningSystems({
      labelA: getActiveSystemLabelA(),
      tableA: state.tuningTable,
      refSystemId: state.compareRefId,
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      lang: state.lang
    });
    triggerFileDownload('microlab-compare-' + state.compareRefId + '.csv', exportComparisonCsv(comp), 'text/csv');
    sessionLog.record('ExportCSV', state.compareRefId);
    renderSessionPracticeLog();
  });

  document.getElementById('btn-export-session-log')?.addEventListener('click', () => {
    triggerFileDownload(
      'microlab-session-log.json',
      JSON.stringify({ appId: 'microlab', entries: sessionLog.entries }, null, 2),
      'application/json'
    );
  });

  document.getElementById('btn-clear-session-log')?.addEventListener('click', () => {
    sessionLog.clear();
    renderSessionPracticeLog();
  });

  document.getElementById('btn-apply-ratios')?.addEventListener('click', () => {
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-ratios-scl'));
    const parsed = parseScalaScl(buildRatiosSclText(inp?.value || '', 'Ratios Scale'));
    if (parsed.ok) {
      state.customScl = parsed;
      state.scalaLabel = 'Ratios (' + parsed.degreeCount + ')';
      state.compareEqual12Tet = false;
      recomputeTuningTable();
      renderAll();
    }
  });

  document.getElementById('btn-print-sheet')?.addEventListener('click', () => {
    renderTeacherAndSheetSection();
    window.print();
  });

  const inpStu = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-student-name'));
  inpStu?.addEventListener('input', () => {
    state.studentName = inpStu.value;
  });

  document.getElementById('btn-export-student-report')?.addEventListener('click', () => {
    const c = getMicroCopy(state.lang);
    const temp = getTemperamentById(state.temperamentId);
    const sysLabel = state.compareEqual12Tet
      ? '12-TET (A/B)'
      : state.customScl
        ? state.customScl.description
        : (state.lang === 'pt' ? temp.namePt : temp.nameEn);
    const stu = (inpStu?.value || state.studentName || 'Student').trim();
    const report = buildStudentSessionReport({
      studentName: stu,
      systemLabel: sysLabel,
      temperamentId: state.temperamentId,
      rootPc: state.rootPc,
      a4Hz: state.a4Hz,
      timbre: state.timbre,
      earStats: state.earStats,
      micCapturedCount: state.micSamplesHz.length,
      customBanksCount: state.orientalBanks.length
    });
    downloadTextFile(
      'report-' + stu.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.sayrpack',
      JSON.stringify(report, null, 2),
      'application/json'
    );
    const note = document.getElementById('assignment-status-note');
    if (note) note.textContent = c.studentReportExportedMsg + ' (' + report.student + ')';
  });

  document.getElementById('btn-save-oriental-bank')?.addEventListener('click', () => {
    const c = getMicroCopy(state.lang);
    const inp = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-oriental-bank-name'));
    const rawName = (inp?.value || '').trim();
    if (!rawName) return;
    const id = 'bank_' + Date.now().toString(36) + '_' + rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 14);
    const next = [
      { id, name: rawName, offsets: [...state.orientalOffsets] },
      ...state.orientalBanks.filter((b) => b.name !== rawName)
    ];
    state.orientalBanks = saveOrientalBanksToStorage(next);
    if (inp) inp.value = '';
    renderOrientalCustomBanks();
    const evEl = document.getElementById('midi-last-event');
    if (evEl) evEl.textContent = c.orientalBankSavedMsg + ' (' + rawName + ')';
  });

  document.getElementById('btn-send-mts-ref')?.addEventListener('click', () => {
    const evEl = document.getElementById('midi-last-event');
    const pkt = buildMtsSingleNotePacket(69, state.a4Hz);
    const out = midiMpeBridge.access?.outputs?.get(midiMpeBridge.selectedOutputId);
    if (out) {
      try {
        out.send(pkt);
        if (evEl) evEl.textContent = 'MTS Single Note A4 (' + state.a4Hz + ' Hz) sent (' + pkt.length + ' bytes).';
      } catch {
        if (evEl) evEl.textContent = 'MTS SysEx requires SysEx permission on browser MIDI output.';
      }
    } else if (evEl) {
      evEl.textContent = 'MTS Single Note A4 (' + state.a4Hz + ' Hz) ready (' + pkt.length + ' bytes).';
    }
  });

  const selVel = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-velocity-curve'));
  selVel?.addEventListener('change', () => {
    if (VELOCITY_CURVES.includes(selVel.value)) {
      state.velocityCurve = selVel.value;
    }
  });

  document.getElementById('btn-send-mts')?.addEventListener('click', () => {
    const evEl = document.getElementById('midi-last-event');
    const offsets12 = [];
    for (let pc = 0; pc < 12; pc += 1) {
      offsets12.push(state.tuningTable[60 + pc]?.centsFrom12Tet || 0);
    }
    const pkt = buildMtsOctaveTuning2BytePacket(offsets12);
    const out = midiMpeBridge.access?.outputs?.get(midiMpeBridge.selectedOutputId);
    if (out) {
      try {
        out.send(pkt);
        if (evEl) evEl.textContent = 'MTS Octave Tuning SysEx sent (' + pkt.length + ' bytes).';
      } catch {
        if (evEl) evEl.textContent = 'MTS SysEx requires SysEx permission on browser MIDI output.';
      }
    } else if (evEl) {
      evEl.textContent = 'MTS Octave packet ready (' + pkt.length + ' bytes) — connect a MIDI Output port.';
    }
  });

  // BLE MIDI (Web Bluetooth)
  bleBridge.onMidiMessage = (bytes) => handleRawMidiBytes(bytes);
  bleBridge.onStateChange = (connected, name) => {
    state.bleConnected = connected;
    state.bleName = name;
    renderMidiSelectors();
  };

  document.getElementById('btn-connect-ble-midi')?.addEventListener('click', async () => {
    const evEl = document.getElementById('midi-last-event');
    try {
      await bleBridge.connect();
    } catch (err) {
      if (evEl) evEl.textContent = 'BLE MIDI: ' + (err instanceof Error ? err.message : 'unavailable');
    }
  });

  // Copiar Link #s=...
  document.getElementById('btn-export-scl')?.addEventListener('click', () => {
    const res = exportActiveToScl(getActiveExportOpts());
    triggerFileDownload(res.filename, res.content, res.mime);
    const note = document.getElementById('scala-status-note');
    if (note) note.textContent = res.filename;
  });

  document.getElementById('btn-export-kbm')?.addEventListener('click', () => {
    const res = exportActiveToKbm(getActiveExportOpts());
    triggerFileDownload(res.filename, res.content, res.mime);
    const note = document.getElementById('scala-status-note');
    if (note) note.textContent = res.filename;
  });

  document.getElementById('btn-export-mid')?.addEventListener('click', () => {
    const res = exportActiveScaleToMidiBytes(getActiveExportOpts());
    triggerFileDownload(res.filename, res.bytes, res.mime);
    const note = document.getElementById('scala-status-note');
    if (note) note.textContent = res.filename + ' (' + res.bytes.length + ' B)';
  });

  document.getElementById('btn-export-pack')?.addEventListener('click', () => {
    const res = exportSayrPackJson(state);
    triggerFileDownload(res.filename, res.content, res.mime);
    const note = document.getElementById('scala-status-note');
    if (note) note.textContent = res.filename;
  });

  const inpPack = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-pack-file'));
  inpPack?.addEventListener('change', async () => {
    const f = inpPack.files?.[0];
    if (!f) return;
    const c = getMicroCopy(state.lang);
    const note = document.getElementById('scala-status-note');
    const txt = await f.text();
    const parsed = parseSayrPackJson(txt);
    if (!parsed.ok || !parsed.session) {
      if (note) note.textContent = c.packErrorMsg;
      inpPack.value = '';
      return;
    }
    const s = parsed.session;
    if (VALID_LANGS.includes(s.lang)) { state.lang = s.lang; safeWrite(STORAGE_LANG, s.lang); }
    if (THEMES.some((t) => t.id === s.themeId)) { state.themeId = s.themeId; saveThemePalette(s.themeId); }
    if (s.archId) { state.archId = normalizeShapeId(s.archId); safeWrite(STORAGE_ARCH, state.archId); }
    if (HISTORICAL_TEMPERAMENTS.some((t) => t.id === s.temperamentId)) state.temperamentId = s.temperamentId;
    state.rootPc = s.rootPc;
    state.a4Hz = s.a4Hz;
    if (PIANO_TIMBRES.some((t) => t.id === s.timbre)) { state.timbre = s.timbre; synth.setTimbre(s.timbre); }
    state.stretchEnabled = s.stretchEnabled;
    synth.setStretchEnabled(s.stretchEnabled);
    state.visualKeyboardModel = s.visualKeyboardModel;
    state.keyCount = s.keyCount;
    state.orientalOffsets = [...s.orientalOffsets];
    if (s.hasCustomScl && s.sclText) {
      const scl = parseScalaScl(s.sclText);
      state.customScl = scl.ok ? scl : null;
      state.scalaLabel = scl.ok ? (s.scalaLabel || 'Scala') : '';
    } else {
      state.customScl = null;
      state.scalaLabel = '';
    }
    state.compareEqual12Tet = false;
    recomputeTuningTable();
    hydrateDynamicSelects();
    renderAll();
    if (note) note.textContent = c.packLoadedMsg;
    inpPack.value = '';
  });

  document.getElementById('btn-listen-see-stop')?.addEventListener('click', () => {
    state.activeLessonId = '';
    state.sustain = false;
    state.chordBuilderMode = false;
    state.activeMidis.clear();
    state.activeStepIndices.clear();
    synth.panicStop();
    updateLiveReadout('—');
    renderAll();
  });

  const selProg = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-progression'));
  selProg?.addEventListener('change', () => {
    state.progId = selProg.value;
    const preset = PROGRESSION_PRESETS.find((p) => p.id === state.progId);
    if (preset) state.progBpm = preset.defaultBpm;
    if (state.progPlaying) {
      progressionPlayer.presetId = state.progId;
      progressionPlayer.setBpm(state.progBpm);
    }
    renderProgressionControls();
  });

  const inpBpm = /** @type {HTMLInputElement | null} */ (document.getElementById('inp-prog-bpm'));
  inpBpm?.addEventListener('change', () => {
    state.progBpm = clampProgressionBpm(inpBpm.value);
    progressionPlayer.setBpm(state.progBpm);
    renderProgressionControls();
  });

  document.getElementById('btn-prog-toggle')?.addEventListener('click', () => {
    toggleProgressionLoop();
  });

  document.getElementById('btn-prog-ab-quick')?.addEventListener('click', () => {
    state.compareEqual12Tet = !state.compareEqual12Tet;
    recomputeTuningTable();
    if (state.progPlaying && state.progLastOffsets.length) {
      playProgressionChord(state.progLastOffsets);
    }
    renderAll();
  });

  const selEar = /** @type {HTMLSelectElement | null} */ (document.getElementById('sel-ear-category'));
  selEar?.addEventListener('change', () => {
    state.earCategory = selEar.value;
    state.earQuestion = null;
    state.earFeedback = '';
    renderEarTrainerPanel();
  });

  document.getElementById('btn-ear-new')?.addEventListener('click', () => {
    startNewEarQuestion();
  });

  document.getElementById('btn-ear-replay')?.addEventListener('click', () => {
    if (state.earQuestion) playEarQuestionSound(state.earQuestion);
    else startNewEarQuestion();
  });

  document.getElementById('btn-ear-stop')?.addEventListener('click', () => {
    synth.panicStop();
  });

  document.getElementById('btn-ear-srs-mode')?.addEventListener('click', () => {
    state.earSrsMode = !state.earSrsMode;
    renderEarTrainerPanel();
  });

  progressionPlayer.onCycleComplete = () => {
    if (!speedTrainer.enabled) return;
    const nextBpm = speedTrainer.advanceCycle(state.progBpm);
    if (nextBpm !== state.progBpm) {
      state.progBpm = nextBpm;
      progressionPlayer.setBpm(nextBpm);
      renderProgressionControls();
    }
  };

  document.getElementById('btn-prog-tap')?.addEventListener('click', () => {
    const bpm = tapTempo.tap();
    if (bpm) {
      state.progBpm = bpm;
      progressionPlayer.setBpm(bpm);
      sessionLog.record('TapTempo', bpm + ' BPM');
      renderProgressionControls();
      renderSessionPracticeLog();
    }
  });

  document.getElementById('btn-speed-trainer')?.addEventListener('click', () => {
    speedTrainer.configure({ enabled: !speedTrainer.enabled });
    sessionLog.record('SpeedTrainer', speedTrainer.enabled ? ('on->' + speedTrainer.targetBpm) : 'off');
    renderProgressionControls();
    renderSessionPracticeLog();
  });

  document.getElementById('inp-speed-step')?.addEventListener('change', (ev) => {
    speedTrainer.configure({ stepBpm: Number(/** @type {HTMLInputElement} */ (ev.target).value) });
    renderProgressionControls();
  });

  document.getElementById('inp-speed-target')?.addEventListener('change', (ev) => {
    speedTrainer.configure({ targetBpm: Number(/** @type {HTMLInputElement} */ (ev.target).value) });
    renderProgressionControls();
  });

  document.getElementById('btn-pedal-reset')?.addEventListener('click', () => {
    handsFreePedal.resetDefaults(true);
    sessionLog.record('Pedal', 'reset');
    renderHandsFreePedalPanel();
    renderSessionPracticeLog();
  });

  document.getElementById('btn-ear-srs-reset')?.addEventListener('click', () => {
    earSrs.reset();
    sessionLog.record('EarSRS', 'reset');
    renderEarTrainerPanel();
    renderSessionPracticeLog();
  });

  document.getElementById('btn-mic-toggle')?.addEventListener('click', () => {
    toggleMicCapture();
  });

  document.getElementById('btn-mic-set-ref')?.addEventListener('click', () => {
    const candidate = state.micLastHz > 20
      ? state.micLastHz
      : (state.tuningTable[60 + state.rootPc]?.freqHz || 261.63);
    state.micRefHz = Number(candidate.toFixed(2));
    renderMicCapturePanel();
  });

  document.getElementById('btn-mic-capture-note')?.addEventListener('click', () => {
    const hz = state.micLastHz > 20 ? state.micLastHz : 0;
    if (hz > 20) {
      state.micSamplesHz = [...state.micSamplesHz, hz];
      renderMicCapturePanel();
    }
  });

  document.getElementById('btn-mic-apply-scl')?.addEventListener('click', () => {
    const c = getMicroCopy(state.lang);
    const note = document.getElementById('mic-status-note');
    const built = buildCapturedScaleFromSamples(state.micSamplesHz, state.micRefHz, 14);
    if (built.degreesCents.length < 2) {
      if (note) note.textContent = c.micNeedTwoMsg;
      return;
    }
    const sclTxt = capturedScaleToScl(built, 'Mic Scale (' + built.degreesCents.length + '-deg)');
    const parsed = parseScalaScl(sclTxt);
    if (!parsed.ok) return;
    state.customScl = parsed;
    state.scalaLabel = 'Mic Scale (' + parsed.degreeCount + ')';
    state.compareEqual12Tet = false;
    recomputeTuningTable();
    renderAll();
    if (note) note.textContent = c.micAppliedMsg;
  });

  document.getElementById('btn-mic-clear')?.addEventListener('click', () => {
    state.micSamplesHz = [];
    const note = document.getElementById('mic-status-note');
    if (note) note.textContent = '';
    renderMicCapturePanel();
  });

  const btnShare = document.getElementById('btn-share-session');
  btnShare?.addEventListener('click', async () => {
    const url = window.location.origin + window.location.pathname + encodeSessionHash(state);
    try { await navigator.clipboard.writeText(url); } catch {}
    btnShare.textContent = getMicroCopy(state.lang).btnCopied;
    setTimeout(() => { btnShare.textContent = getMicroCopy(state.lang).btnShare; }, 2000);
  });

  // Controles do Modo Teclado do Computador
  document.getElementById('btn-pckey-toggle')?.addEventListener('click', () => {
    state.pcKeyboardEnabled = !state.pcKeyboardEnabled;
    if (!state.pcKeyboardEnabled) {
      pressedPcCodes.forEach((m) => triggerNoteOff(m));
      pressedPcCodes.clear();
    }
    renderAll();
  });

  document.getElementById('sel-pckey-mode')?.addEventListener('change', (ev) => {
    const target = /** @type {HTMLSelectElement} */ (ev.target);
    state.pcKeyboardMode = target.value || 'auto';
    rebuildPcKeyMap();
    renderAll();
  });

  // Teclado do Computador Adaptativo (event.code + Space Sustain + [ / ] Oct + \ A/B + Esc Panic)
  window.addEventListener('keydown', (ev) => {
    if ((ev.metaKey || ev.ctrlKey) && ev.code === 'KeyK') {
      ev.preventDefault();
      commandPalette.toggle();
      return;
    }
    if (commandPalette.isOpen) return;
    const inField = ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement || ev.target instanceof HTMLTextAreaElement;
    if (ev.code === 'Escape' && helpModal?.isOpen) {
      ev.preventDefault();
      helpModal.close();
      return;
    }
    if (!inField && !ev.repeat && !ev.metaKey && !ev.ctrlKey) {
      if (ev.key === '?' && !ev.altKey) {
        ev.preventDefault();
        helpModal?.open('shortcuts');
        return;
      }
      if (handsFreePedal.learningActionId) {
        if (ev.code === 'Escape') {
          ev.preventDefault();
          handsFreePedal.cancelLearn();
          renderHandsFreePedalPanel();
          return;
        }
        const bound = handsFreePedal.captureLearnKey(ev.code);
        if (bound) {
          ev.preventDefault();
          sessionLog.record('PedalKey', bound.actionId + ':' + bound.binding.keyCode);
          renderHandsFreePedalPanel();
          renderSessionPracticeLog();
          return;
        }
      }
      if (ev.altKey && !ev.ctrlKey && !ev.metaKey && /^Digit[0-6]$/.test(ev.code)) {
        const idx = Number(ev.code.replace('Digit', ''));
        const targetComp = ATELIER_COMPARTMENTS[idx];
        if (targetComp) {
          ev.preventDefault();
          state.atelierCompartment = saveCompartmentId(targetComp.id);
          renderAtelierDock();
          return;
        }
      }
      if (ev.altKey && ev.code === 'ArrowRight') {
        ev.preventDefault();
        applyStageSnapshot(stageSetlist.step(1));
        return;
      }
      if (ev.altKey && ev.code === 'ArrowLeft') {
        ev.preventDefault();
        applyStageSnapshot(stageSetlist.step(-1));
        return;
      }
      if (!ev.altKey) {
        const mappedAct = handsFreePedal.matchKeyCode(ev.code);
        if (mappedAct && executeHandsFreeAction(mappedAct)) {
          ev.preventDefault();
          return;
        }
      }
    }
    if (helpModal?.isOpen) return;
    if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (inField) return;

    if (ev.code === 'Escape') {
      state.sustain = false;
      state.activeMidis.clear();
      pressedPcCodes.clear();
      synth.panicStop();
      renderAll();
      return;
    }
    if (!state.pcKeyboardEnabled) return;

    if (ev.code === 'Space') {
      ev.preventDefault();
      state.sustain = true;
      synth.setSustain(true);
      const btnSus = document.getElementById('btn-sustain');
      if (btnSus) btnSus.setAttribute('aria-pressed', 'true');
      return;
    }
    if (ev.code === 'BracketLeft') {
      state.startMidi = Math.max(24, state.startMidi - 12);
      renderStageKeyboard();
      return;
    }
    if (ev.code === 'BracketRight') {
      state.startMidi = Math.min(72, state.startMidi + 12);
      renderStageKeyboard();
      return;
    }
    if (ev.code === 'Backslash') {
      state.compareEqual12Tet = !state.compareEqual12Tet;
      recomputeTuningTable();
      renderAll();
      return;
    }

    const mapped = state.pcKeyMap?.byCode.get(ev.code);
    if (mapped) {
      ev.preventDefault();
      pressedPcCodes.set(ev.code, { midi: mapped.midi, stepIndex: typeof mapped.entry?.degree === 'number' ? mapped.entry.degree : undefined });
      const mode = state.pcKeyMap?.effectiveMode;
      if (mode === 'tet24_micro' || mode === 'tet32_micro') {
        triggerMicroPcNoteOn(mapped, 0.82);
      } else if (mapped.entry) {
        triggerVisualKeyDown({
          midi: mapped.midi,
          stepIndex: typeof mapped.entry.degree === 'number' ? mapped.entry.degree : undefined,
          freqHz: mapped.entry.freqHz,
          centsFrom12Tet: mapped.entry.centsFrom12Tet,
          degree: mapped.entry.degree,
          noteName: mapped.entry.noteName
        });
      } else {
        triggerNoteOn(mapped.midi, 0.82, false);
      }
    }
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space' && state.pcKeyboardEnabled) {
      state.sustain = false;
      synth.setSustain(false);
      state.activeMidis.clear();
      state.activeStepIndices.clear();
      const stage = document.getElementById('keyboard-stage');
      if (stage) updateActiveKeyboardKeys(stage, state.activeMidis, state.activeStepIndices);
      updateActivePcKeyCaps();
      refreshOptics();
      const btnSus = document.getElementById('btn-sustain');
      if (btnSus) btnSus.setAttribute('aria-pressed', 'false');
      return;
    }
    const held = pressedPcCodes.get(ev.code);
    if (held !== undefined) {
      pressedPcCodes.delete(ev.code);
      if (typeof held === 'object' && held !== null) {
        if (typeof held.stepIndex === 'number') state.activeStepIndices.delete(held.stepIndex);
        triggerNoteOff(held.midi);
      } else {
        triggerNoteOff(held);
      }
    }
  });

  syncBridge = new SayrBroadcastSync({
    src: 'microlab',
    onRemoteSync: (patch) => {
      let changed = false;
      if (patch.lang && patch.lang !== state.lang) { state.lang = patch.lang; changed = true; }
      if (patch.themeId && patch.themeId !== state.themeId) { state.themeId = patch.themeId; changed = true; }
      if (patch.archId && patch.archId !== state.archId) { state.archId = patch.archId; changed = true; }
      if (typeof patch.a4Hz === 'number' && patch.a4Hz !== state.a4Hz) { state.a4Hz = patch.a4Hz; changed = true; }
      if (patch.temperamentId && patch.temperamentId !== state.temperamentId && !state.customScl) {
        state.temperamentId = patch.temperamentId;
        changed = true;
      }
      if (changed) {
        recomputeTuningTable();
        renderAll();
      }
    }
  });

  window.addEventListener('pagehide', () => {
    progressionPlayer.stop(true);
    modalDrone.stop();
    synth.panicStop();
    micCapturer.stop();
    syncBridge?.close();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) synth.panicStop();
  });
}

function attachRawUsbInputListener() {
  if (!midiMpeBridge.access || !midiMpeBridge.selectedInputId) return;
  const port = midiMpeBridge.access.inputs.get(midiMpeBridge.selectedInputId);
  if (port) {
    port.onmidimessage = (ev) => handleRawMidiBytes(ev.data);
  }
}

function initMicroLab() {
  state.themeId = loadSavedThemePalette('dark') || 'damascus_oud';
  const savedLang = safeRead(STORAGE_LANG, 'pt');
  state.lang = VALID_LANGS.includes(savedLang) ? savedLang : 'pt';
  state.archId = normalizeShapeId(safeRead(STORAGE_ARCH, 'fluid'));

  // Restaura sessão via #s=... vindo do Portal ou de outro estúdio
  if (window.location.hash && window.location.hash.startsWith('#s=')) {
    const decoded = decodeSessionHash(window.location.hash);
    if (decoded) {
      if (decoded.lang) state.lang = decoded.lang;
      if (decoded.themeId) state.themeId = decoded.themeId;
      if (decoded.archId) state.archId = normalizeShapeId(decoded.archId);
      if (decoded.temperamentId && HISTORICAL_TEMPERAMENTS.some((t) => t.id === decoded.temperamentId)) {
        state.temperamentId = decoded.temperamentId;
      }
      state.rootPc = decoded.rootPc;
      state.a4Hz = decoded.a4Hz;
      state.entityId = decoded.entityId;
    }
    try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
  }

  

  midiMpeBridge.subscribe(() => renderMidiSelectors());
  recomputeTuningTable();
  hydrateDynamicSelects();
  bindEvents();
  renderAll();

  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

if (typeof document !== 'undefined') {
  initMicroLab();
}
