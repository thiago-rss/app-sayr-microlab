// @ts-check
/**
 * store.js — Estado Reativo Unidirecional do Sayr MicroLab v4.0.0
 */
import { THEMES, ARCHITECTURES, applyStudioThemeToDom, getThemeById, loadSavedThemePalette, saveThemePalette } from '../core/themes.js';
import { VALID_LANGS } from '../core/v4I18n.js';
import { buildMidiTuningTable, getTemperamentById } from '../theory/scalaKbm.js';
import { MICROLAB_TEMPERAMENTS } from '../theory/temperamentCatalogV4.js';
import { isCustomLayoutId, loadCustomQwertyProfiles } from '../core/qwertyProfiles.js';
import { getModalityScaleById, buildOrientalOffsetsForScale } from '../theory/modalityCatalog.js';
import { decodeSessionHashV4 } from '../theory/exportersV4.js';

const PREFS_KEY = 'sayr_microlab_v4_prefs';

function loadPrefs() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePrefs(st) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      lang: st.lang,
      themeId: st.themeId,
      archId: st.archId,
      temperamentId: st.temperamentId,
      rootPc: st.rootPc,
      a4Hz: st.a4Hz,
      timbre: st.timbre,
      keyboardModel: st.keyboardModel,
      qwertyLayout: st.qwertyLayout,
      showQwertyLegend: st.showQwertyLegend,
      showStaff: st.showStaff,
      sculptFormId: st.sculptFormId
    }));
  } catch {}
}

const saved = loadPrefs();
const hashPatch = typeof window !== 'undefined' ? (decodeSessionHashV4(window.location.hash) || {}) : {};
const merged = { ...saved, ...hashPatch };
const initThemeId = THEMES.some((t) => t.id === merged.themeId) ? merged.themeId : (loadSavedThemePalette('dark') || 'damascus_oud');
const initArchId = ARCHITECTURES.some((a) => a.id === merged.archId) ? merged.archId : 'fluid';
const initLang = VALID_LANGS.includes(merged.lang) ? merged.lang : 'pt';
const initTemp = MICROLAB_TEMPERAMENTS.some((t) => t.id === merged.temperamentId) ? merged.temperamentId : 'meantone_quarter';
const initProfiles = loadCustomQwertyProfiles();
const validSavedQw = ['auto', 'piano_2row', 'linear_4row', 'harmonic_isomorphic'].includes(merged.qwertyLayout)
  || (isCustomLayoutId(merged.qwertyLayout) && initProfiles.some((p) => ('custom:' + p.id) === merged.qwertyLayout));

/** @type {any} */
const state = {
  lang: initLang,
  themeId: initThemeId,
  archId: initArchId,
  colorblindMode: false,

  temperamentId: initTemp,
  rootPc: typeof merged.rootPc === 'number' ? ((merged.rootPc % 12) + 12) % 12 : 0,
  a4Hz: Number(merged.a4Hz) || 440,
  fineTuneCents: 0,
  stretchEnabled: false,
  compareEqual12Tet: false,
  orientalOffsets: new Array(12).fill(0),

  modalityTab: 'scales',
  modalityScaleId: 'major',
  modalityChordId: 'maj',
  harmonicChordPcs: null,
  harmonicChordLabel: '',
  scaleHighlightOn: true,

  startMidi: 48,
  keyCount: 24,
  keyboardModel: ['auto', 'piano12', 'tet24', 'tet32', 'isomorphic'].includes(merged.keyboardModel) ? merged.keyboardModel : 'auto',
  sculptFormId: (typeof merged.sculptFormId === 'string' && /^[a-z_]{3,32}$/.test(merged.sculptFormId)) ? merged.sculptFormId : 'auto',
  isomorphicLayout: 'wicki_hayden',
  zenMode: false,
  keyLabelMode: 'note_cents',
  pcKeyboardEnabled: true,
  qwertyLayout: validSavedQw ? merged.qwertyLayout : 'auto',
  showQwertyLegend: Boolean(merged.showQwertyLegend),
  showStaff: Boolean(merged.showStaff),
  dossierSubTab: 'overview',
  chordInversion: 'root',
  customBuilderPcs: [],
  helpModalOpen: false,
  helpModalTab: 'manual',
  activeAssignment: null,
  customQwertyProfiles: initProfiles,
  qwertyEditorOpen: false,
  selectedQwertyEditCode: 'KeyZ',

  timbre: saved.timbre || 'grand_piano',
  masterVolume: 0.85,
  sustain: false,
  droneActive: false,
  rhythmPlaying: false,
  metroBpm: 120,
  metroMeter: 'meter_4_4',

  activePillar: 'dossier',
  acousticsSubTab: 'astrolabe',
  studySubTab: 'listen_see',
  toolsSubTab: 'maqam',
  customScl: null,
  customSclLabel: '',
  mpeThruEnabled: false,
  midiStatus: 'idle',
  midiVelocityCurve: 'linear',
  midiLastEvent: '',
  syncLiveEnabled: true,
  compareRefId: 'equal_12tet',
  fifthsPresetId: 'meantone_quarter',
  fifthsOffsets: null,
  customCircleOffsets: null,
  customCircleLabel: '',
  customEdoN: 0,
  activeLessonId: '',
  earCategory: 'thirds',
  earSrsEnabled: true,
  progPresetId: 'baroque_cadence',
  progBpm: 72,
  progPlaying: false,
  progStepIndex: -1,
  dockExpanded: false,
  openPopover: null,
  activeCapsuleGroup: 'tuning',

  activeMidis: new Set(),
  activeStepKeys: new Set(),
  activeMicroNotes: new Map(),
  liveReadout: '',
  tuningTable: []
};

const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function recomputeTuningTable() {
  const activeTemp = state.compareEqual12Tet ? 'equal_12tet' : state.temperamentId;
  let tbl;
  if (!state.compareEqual12Tet && state.customScl && state.customScl.ok) {
    tbl = buildMidiTuningTable({ scl: state.customScl, a4Hz: state.a4Hz, rootPc: state.rootPc });
  } else if (!state.compareEqual12Tet && ((Number(state.customEdoN) >= 5 && Number(state.customEdoN) <= 72) || state.temperamentId === 'edo_32tet')) {
    const edo = (Number(state.customEdoN) >= 5 && Number(state.customEdoN) <= 72) ? Number(state.customEdoN) : 32;
    const baseEq = buildMidiTuningTable({ temperamentId: 'equal_12tet', a4Hz: state.a4Hz, rootPc: state.rootPc });
    const refMidi = 60 + state.rootPc;
    const refHz = baseEq[refMidi]?.freqHz || 261.6256;
    tbl = baseEq.map((entry, m) => {
      if (!entry) return entry;
      const step = m - refMidi;
      const freqHz = refHz * Math.pow(2, step / edo);
      const eqHz = entry.freqHz || 1;
      const dev = 1200 * Math.log2(freqHz / eqHz);
      return { ...entry, freqHz: Number(freqHz.toFixed(4)), centsFrom12Tet: Number(dev.toFixed(1)) };
    });
  } else if (!state.compareEqual12Tet && Array.isArray(state.customCircleOffsets) && state.customCircleOffsets.length === 12) {
    const baseEq = buildMidiTuningTable({ temperamentId: 'equal_12tet', a4Hz: state.a4Hz, rootPc: state.rootPc });
    tbl = baseEq.map((entry, m) => {
      if (!entry) return entry;
      const off = Number(state.customCircleOffsets[m % 12]) || 0;
      const freqHz = entry.freqHz * Math.pow(2, off / 1200);
      return { ...entry, freqHz: Number(freqHz.toFixed(4)), centsFrom12Tet: Number(off.toFixed(1)) };
    });
  } else {
    tbl = buildMidiTuningTable({
      temperamentId: activeTemp,
      a4Hz: state.a4Hz,
      rootPc: state.rootPc,
      orientalOffsetsCents: state.temperamentId === 'oriental_tuner' ? state.orientalOffsets : undefined
    });
  }
  if (Number(state.fineTuneCents) !== 0 && Array.isArray(tbl)) {
    const factor = Math.pow(2, Number(state.fineTuneCents) / 1200);
    tbl = tbl.map((entry) => entry ? {
      ...entry,
      freqHz: Number((entry.freqHz * factor).toFixed(4)),
      centsFrom12Tet: Number(((entry.centsFrom12Tet || 0) + Number(state.fineTuneCents)).toFixed(1))
    } : entry);
  }
  state.tuningTable = tbl;
  return tbl;
}

export function getWolfInfo() {
  if (state.compareEqual12Tet) return { pcs: new Set(), label: '' };
  const temp = getTemperamentById(state.temperamentId);
  const pcs = new Set();
  if (temp.id === 'meantone_quarter' || temp.id === 'pythagorean') {
    pcs.add((state.rootPc + 8) % 12);
    pcs.add((state.rootPc + 3) % 12);
  } else if (temp.id === 'just_5limit') {
    pcs.add((state.rootPc + 2) % 12);
    pcs.add((state.rootPc + 9) % 12);
  }
  return { pcs, label: temp.wolfInterval || '' };
}

export function applyThemeToDom() {
  if (typeof document === 'undefined') return;
  const th = getThemeById(state.themeId);
  state.themeId = th.id;
  applyStudioThemeToDom(th.id, state.archId);

  const scheme = (th.scheme || th.mode) === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  root.dataset.theme = th.id;
  root.dataset.sayrTheme = th.id;
  root.dataset.themeMode = scheme;
  root.dataset.colorScheme = scheme;
  root.dataset.motif = th.motifId || 'sadaf_octagram';
  root.dataset.shape = state.archId;
  root.dataset.colorblind = state.colorblindMode ? '1' : '0';
  root.lang = state.lang;
  root.dir = state.lang === 'ar' ? 'rtl' : 'ltr';

  const isLight = scheme === 'light';
  const sw = Array.isArray(th.swatches) ? th.swatches : [];
  const bg = th.bgPrimary || sw[0] || (isLight ? '#f2ede4' : '#110d0a');
  const panel = th.bgPanel || sw[1] || (isLight ? '#f9f6f0' : '#1b1612');
  const elevated = th.bgElevated || (isLight ? '#ffffff' : '#241e19');
  const control = th.bgControl || elevated;
  const text = th.textPrimary || (isLight ? '#1f1a14' : '#f4ece0');
  const muted = th.textMuted || (isLight ? '#5c5042' : '#b7a995');
  const accent = th.accentGold || sw[2] || (isLight ? '#7c4d0e' : '#dfb86c');
  const accent2 = th.accentMicro || sw[3] || accent;
  const ambientA = th.ambientA || accent;
  const ambientB = th.ambientB || accent2;
  const border = th.borderSubtle || (isLight ? 'rgba(74, 48, 20, 0.16)' : 'rgba(244, 236, 224, 0.14)');
  const borderStrong = th.borderStrong || border;

  root.style.setProperty('--bg-primary', bg);
  root.style.setProperty('--bg-panel', panel);
  root.style.setProperty('--bg-elevated', elevated);
  root.style.setProperty('--bg-control', control);
  root.style.setProperty('--text-primary', text);
  root.style.setProperty('--text-muted', muted);
  root.style.setProperty('--accent-gold', accent);
  root.style.setProperty('--accent-micro', accent2);
  root.style.setProperty('--accent-fg', isLight ? '#ffffff' : '#140f0a');
  root.style.setProperty('--border-subtle', border);
  root.style.setProperty('--border-strong', borderStrong);
  root.style.setProperty('--ambient-a', ambientA);
  root.style.setProperty('--ambient-b', ambientB);
  root.style.setProperty('--status-warn', th.statusWarn || '#d97706');
  root.style.setProperty('--status-danger', th.statusDanger || '#dc2626');

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', th.themeColor || bg);
  saveThemePalette(th.id);
}

export function setState(patch, opts = {}) {
  const prevScale = state.modalityScaleId;
  Object.assign(state, patch);
  if (patch.modalityScaleId && patch.modalityScaleId !== prevScale) {
    state.harmonicChordPcs = null;
    state.harmonicChordLabel = '';
    const sc = getModalityScaleById(state.modalityScaleId);
    if (sc.family === 'maqam') {
      state.orientalOffsets = buildOrientalOffsetsForScale(sc, state.rootPc);
      state.temperamentId = 'oriental_tuner';
    }
  }
  if (patch.temperamentId) {
    state.customCircleOffsets = null;
    state.customCircleLabel = '';
    state.customEdoN = 0;
    state.customScl = null;
    state.customSclLabel = '';
    // Auto-ajuste imediato do teclado e do padrao QWERTY para 24-TET, 32-TET ou retorno a 12-TET
    if (!patch.keyboardModel) {
      state.keyboardModel = 'auto';
    }
    if (!patch.qwertyLayout && !isCustomLayoutId(state.qwertyLayout)) {
      state.qwertyLayout = 'auto';
    }
  }
  if (patch.temperamentId || patch.rootPc !== undefined || patch.a4Hz !== undefined || patch.fineTuneCents !== undefined || patch.compareEqual12Tet !== undefined || patch.modalityScaleId || patch.customCircleOffsets !== undefined || patch.customEdoN !== undefined || patch.customScl !== undefined || patch.orientalOffsets) {
    recomputeTuningTable();
  }
  if (patch.themeId || patch.archId || patch.lang || patch.colorblindMode !== undefined) {
    applyThemeToDom();
  }
  if (!opts.skipSave) savePrefs(state);
  for (const fn of listeners) fn(state, patch);
}

recomputeTuningTable();
