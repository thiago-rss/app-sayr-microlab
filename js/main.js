import { applyRuntimeProfileToDom } from './ui/runtimeProfile.js';
import { initSayrTermPopover } from './ui/termPopover.js';
// @ts-check
/**
 * main.js — Orquestrador enxuto do Sayr MicroLab (Fase 3 · Onda 3C)
 * Conecta store reativo, stageAudioController, motores puros de teoria e views modulares.
 */
import { getState, setState, subscribe, applyThemeToDom, getWolfInfo } from './state/store.js';
import { getCopy } from './core/v4I18n.js';
import { PianoSynthEngine } from './audio/pianoSynthEngine.js';
import { createStageAudioController } from './audio/stageAudioController.js';
import { NOTE_NAMES_12 } from './theory/scalaKbm.js';
import { INTERVAL_LABELS_12, getModalityScaleById, getModalityChordById } from './theory/modalityCatalog.js';
import { decodeSessionHashV4 } from './theory/exportersV4.js';
import { midiMpeBridge } from './audio/midiMpeBridge.js';
import { BleMidiBridge, buildMtsOctaveTuning2BytePacket } from './audio/bleMidiBridge.js';
import { mountAudioCalibrationPanel } from './ui/audioCalibrationPanel.js';
import { renderConcertKeyboard, syncActiveKeyboardKeys, getQwertyPayloadForCode } from './views/concertKeyboardView.js';
import { mountHeaderAndPopovers } from './views/headerAndPopoversView.js';
import { mountCommandCapsule } from './views/commandCapsuleView.js';
import { mountBottomDock } from './views/bottomDockAndDossierView.js';
import { renderQwertyLegendDock, syncActiveQwertyKeycaps } from './views/qwertyLegendView.js';
import { renderMicrotonalStaffDock, syncLiveStaffNotes } from './views/microtonalStaffView.js';
import { renderStudioHelpModal } from './views/studioHelpModalView.js';
import { applyVelocityCurve, parseRawMidiPacket } from './audio/midiInputRouter.js';
import { createSayrSyncBridge } from './core/sayrSyncBridgeV5.js';
import { buildActiveQwertyMap, buildStepPayloadForModel, resolveEffectiveKeyboardModel } from './core/qwertyMapper.js';
import {
  VALID_PHYSICAL_CODES,
  createCustomProfile,
  deleteCustomProfile,
  exportCustomProfileJson,
  getCustomProfileIdFromLayout,
  importCustomProfileJson,
  isCustomLayoutId,
  renameCustomProfile,
  saveCustomQwertyProfiles,
  setProfileKeyBinding
} from './core/qwertyProfiles.js';

const synth = new PianoSynthEngine();
const bleBridge = new BleMidiBridge();
let applyingRemoteSync = false;
let capsuleCtrl = null;

const syncBridge = createSayrSyncBridge({
  onContextPatch: (patch) => {
    applyingRemoteSync = true;
    try { setState(patch, { skipSave: true }); } finally { applyingRemoteSync = false; }
  },
  onTransportEvent: (tr) => {
    if (!tr) return;
    applyingRemoteSync = true;
    try {
      const st = getState();
      if (Number.isFinite(tr.bpm) && tr.bpm !== st.metroBpm) {
        actions.setBpm(tr.bpm);
      }
      if (tr.action === 'start' && !st.rhythmPlaying) {
        actions.toggleRhythm();
      } else if (tr.action === 'stop' && st.rhythmPlaying) {
        actions.toggleRhythm();
      }
    } finally {
      applyingRemoteSync = false;
    }
  },
  onLiveNote: (note) => {
    if (!note || (note.src !== 'desktop-workbench' && note.src !== 'portal')) return;
    if (!Number.isFinite(note.midi)) return;
    if (note.kind === 'on') {
      audioCtrl.noteDown(note.midi, 0.78);
    } else if (note.kind === 'off') {
      audioCtrl.noteUp(note.midi);
    }
  }
});

function loadEditorialFontsAsync() {
  if (typeof document === 'undefined' || document.getElementById('sayr-v4-fonts')) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    const link = document.createElement('link');
    link.id = 'sayr-v4-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
    document.head.append(link);
  } catch {}
}

function buildIdleStageReference(st) {
  const isPt = st.lang === 'pt';
  const rootName = NOTE_NAMES_12[st.rootPc] || 'C';
  if (st.harmonicChordLabel) return st.harmonicChordLabel;
  if (st.modalityTab === 'chords') {
    const ch = getModalityChordById(st.modalityChordId);
    return rootName + ch.symbol + '  ·  ' + ch.formula;
  }
  const sc = getModalityScaleById(st.modalityScaleId);
  const name = (isPt ? sc.namePt : sc.nameEn).split('(')[0].trim();
  const formula = sc.steps12.length >= 12
    ? (isPt ? '12 graus cromaticos' : '12 chromatic degrees')
    : sc.steps12.map((s) => INTERVAL_LABELS_12[s % 12] || String(s)).join(' - ');
  return rootName + ' ' + name + '  ·  ' + formula;
}

function updateReadout(txt) {
  const node = document.getElementById('stage-live-readout');
  if (!node) return;
  if (!txt) {
    node.classList.remove('is-live');
    node.textContent = buildIdleStageReference(getState());
  } else {
    node.classList.add('is-live');
    node.textContent = txt;
  }
}

function renderStageLegendBar(state, wolf) {
  const slot = document.getElementById('stage-legend-items');
  if (!slot) return;
  const c = getCopy(state.lang);
  const isChordMode = Boolean(state.harmonicChordPcs && state.harmonicChordPcs.size > 0)
    || (Boolean(state.scaleHighlightOn) && state.modalityTab === 'chords');

  const mkItem = (kind, label) => {
    const item = document.createElement('span');
    item.className = 'stage-leg-item is-' + kind;
    const sw = document.createElement('span');
    sw.className = 'stage-leg-swatch is-' + kind;
    sw.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    txt.textContent = label;
    item.append(sw, txt);
    return item;
  };

  const frag = document.createDocumentFragment();
  frag.append(
    mkItem('root', c.legRoot),
    isChordMode ? mkItem('chord', c.legChord) : mkItem('scale', c.legScale),
    mkItem('micro', c.legMicro)
  );

  if (wolf && wolf.label) {
    const wBadge = document.createElement('span');
    wBadge.id = 'stage-wolf-badge';
    wBadge.className = 'stage-leg-wolf';
    wBadge.textContent = c.wolfPrefix + ': ' + wolf.label;
    frag.append(wBadge);
  }

  slot.replaceChildren(frag);

  if (state.activeMidis.size === 0 && state.activeStepKeys.size === 0) {
    updateReadout('');
  }
}

const audioCtrl = createStageAudioController({
  synth,
  getState,
  setState,
  syncBridge,
  midiMpeBridge,
  updateReadout,
  getCapsuleCtrl: () => capsuleCtrl,
  getActions: () => actions
});

const actions = {
  playActiveScale: audioCtrl.playActiveScale,
  playActiveChord: audioCtrl.playActiveChord,
  auditionSingleMidi: audioCtrl.auditionSingleMidi,
  auditionMidisChord: audioCtrl.auditionMidisChord,
  auditionFreqPair: audioCtrl.auditionFreqPair,
  auditionFreqList: audioCtrl.auditionFreqList,
  runListenSeeLesson: audioCtrl.runListenSeeLesson,
  stopListenSee: audioCtrl.stopListenSee,
  toggleProgression: audioCtrl.toggleProgression,
  toggleIntervalDuel: audioCtrl.toggleIntervalDuel,
  setProgressionBpm: audioCtrl.setProgressionBpm,
  setTimbre: audioCtrl.setTimbre,
  setMasterVolume: audioCtrl.setMasterVolume,
  toggleRailsback: audioCtrl.toggleRailsback,
  toggleSustain: audioCtrl.toggleSustain,
  toggleDrone: audioCtrl.toggleDrone,
  setBpm: audioCtrl.setBpm,
  setRhythmPattern: audioCtrl.setRhythmPattern,
  toggleRhythm: audioCtrl.toggleRhythm,
  tapTempo: audioCtrl.tapTempo,
  resumeAudio: audioCtrl.resumeAudio,
  panicStop: audioCtrl.panicStop,

  applyCircleFifths(offsetsVs12Tet, presetId) {
    setState({
      compareEqual12Tet: false,
      customEdoN: 0,
      customCircleOffsets: offsetsVs12Tet,
      customCircleLabel: 'Circle 5ths · ' + presetId
    }, { skipSave: true });
  },
  clearCustomTuning() {
    setState({ customCircleOffsets: null, customCircleLabel: '', customEdoN: 0, customScl: null, customSclLabel: '' }, { skipSave: true });
  },
  applyEdo(n) {
    const edo = Math.max(5, Math.min(72, Math.round(Number(n) || 12)));
    const st = getState();
    const patch = {
      compareEqual12Tet: false,
      customCircleOffsets: null,
      customCircleLabel: '',
      customScl: null,
      customSclLabel: '',
      customEdoN: edo
    };
    if (edo >= 5) {
      patch.keyboardModel = 'auto';
      if (!isCustomLayoutId(st.qwertyLayout)) patch.qwertyLayout = 'auto';
    }
    setState(patch, { skipSave: true });
  },
  openQwertyCustomizer() {
    const st = getState();
    if (isCustomLayoutId(st.qwertyLayout)) {
      setState({ showQwertyLegend: true, qwertyEditorOpen: true }, { skipSave: true });
    } else {
      actions.createCustomQwertyProfile();
    }
  },
  createCustomQwertyProfile() {
    const st = getState();
    const model = resolveEffectiveKeyboardModel(st);
    const curMap = buildActiveQwertyMap(st, model);
    const count = (st.customQwertyProfiles || []).length + 1;
    const isPt = st.lang === 'pt';
    const baseName = (isPt ? 'Perfil ' : 'Profile ') + count + ' (' + (model === 'tet32' ? '32-TET' : model === 'tet24' ? '24-TET' : '12-TET') + ')';
    const prof = createCustomProfile({ name: baseName, model, baseBindings: curMap.bindingsSnapshot });
    if (!prof) return;
    const nextList = saveCustomQwertyProfiles([prof, ...(st.customQwertyProfiles || [])]);
    setState({
      customQwertyProfiles: nextList,
      qwertyLayout: 'custom:' + prof.id,
      showQwertyLegend: true,
      qwertyEditorOpen: true,
      selectedQwertyEditCode: 'KeyZ'
    });
  },
  updateCustomQwertyKey(profileId, code, stepOffset) {
    const st = getState();
    const nextList = saveCustomQwertyProfiles(setProfileKeyBinding(st.customQwertyProfiles || [], profileId, code, stepOffset));
    setState({ customQwertyProfiles: nextList });
    if (stepOffset !== null && stepOffset !== undefined) {
      const model = resolveEffectiveKeyboardModel(getState());
      const p = buildStepPayloadForModel(Number(stepOffset), model, getState());
      if (p) {
        audioCtrl.playPayloadDown(p, 0.78);
        setTimeout(() => audioCtrl.playPayloadUp(p), 300);
      }
    }
  },
  renameCustomQwertyProfile(profileId, newName) {
    const st = getState();
    const nextList = saveCustomQwertyProfiles(renameCustomProfile(st.customQwertyProfiles || [], profileId, newName));
    setState({ customQwertyProfiles: nextList });
  },
  deleteCustomQwertyProfile(profileId) {
    const st = getState();
    const nextList = saveCustomQwertyProfiles(deleteCustomProfile(st.customQwertyProfiles || [], profileId));
    setState({
      customQwertyProfiles: nextList,
      qwertyLayout: 'auto',
      qwertyEditorOpen: false
    });
  },
  exportCustomQwertyProfile(profileId) {
    const prof = (getState().customQwertyProfiles || []).find((p) => p.id === profileId);
    if (!prof) return;
    const json = exportCustomProfileJson(prof);
    const slug = prof.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'qwerty-profile';
    actions.downloadText('sayr-' + slug + '.json', json, 'application/json;charset=utf-8');
  },
  applyCurriculumPreset(preset) {
    if (!preset) return;
    const patch = { compareEqual12Tet: false, harmonicChordPcs: null, harmonicChordLabel: '' };
    if (preset.temperamentId) patch.temperamentId = preset.temperamentId;
    if (preset.customEdoN) {
      patch.customEdoN = preset.customEdoN;
      patch.keyboardModel = 'auto';
    }
    if (preset.rootPc !== undefined) patch.rootPc = preset.rootPc;
    if (preset.scaleId) {
      patch.modalityScaleId = preset.scaleId;
      patch.modalityTab = 'scales';
      patch.scaleHighlightOn = true;
    }
    if (preset.showStaff !== undefined) patch.showStaff = Boolean(preset.showStaff);
    if (preset.pillar) {
      patch.activePillar = preset.pillar;
      patch.dockExpanded = true;
      if (preset.pillar === 'dossier' && preset.subTab) patch.dossierSubTab = preset.subTab;
      if (preset.pillar === 'acoustics' && preset.subTab) patch.acousticsSubTab = preset.subTab;
      if (preset.pillar === 'study' && preset.subTab) patch.studySubTab = preset.subTab;
    }
    setState(patch, { skipSave: true });
    if (Array.isArray(preset.demoMidis) && preset.demoMidis.length) {
      audioCtrl.auditionMidisChord(preset.demoMidis, preset.demoMidis.length > 3);
    }
  },
  applyModulationTarget(target) {
    if (!target) return;
    setState({
      rootPc: target.rootPc,
      modalityScaleId: target.scaleId,
      modalityTab: 'scales',
      scaleHighlightOn: true,
      harmonicChordPcs: null,
      harmonicChordLabel: '',
      customBuilderPcs: []
    });
    if (Array.isArray(target.pivotMidis) && target.pivotMidis.length) {
      audioCtrl.auditionMidisChord(target.pivotMidis, true);
    }
  },
  importCustomQwertyProfile(rawText) {
    const res = importCustomProfileJson(rawText);
    if (!res.ok || !res.profile) return;
    const st = getState();
    const nextList = saveCustomQwertyProfiles([res.profile, ...(st.customQwertyProfiles || [])]);
    setState({
      customQwertyProfiles: nextList,
      qwertyLayout: 'custom:' + res.profile.id,
      showQwertyLegend: true,
      qwertyEditorOpen: true
    });
  },
  applyCustomScl(parsedScl, label = 'Custom .scl') {
    setState({ compareEqual12Tet: false, customCircleOffsets: null, customCircleLabel: '', customEdoN: 0, customScl: parsedScl, customSclLabel: label }, { skipSave: true });
  },
  downloadBytes(filename, uint8, mime) {
    try {
      const blob = new Blob([uint8], { type: mime || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 800);
    } catch {}
  },
  downloadText(filename, data, mime) {
    try {
      const blob = new Blob([String(data)], { type: mime || 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 800);
    } catch {}
  },
  handleRawMidiBytes(data) {
    const pkt = parseRawMidiPacket(data);
    const st = getState();
    if (pkt.type === 'note_on') {
      const entry = st.tuningTable?.[pkt.midi];
      if (!entry || !entry.mapped) return;
      const vel = applyVelocityCurve(pkt.rawVelocity, st.midiVelocityCurve || 'linear');
      audioCtrl.noteDown(pkt.midi, vel);
      const evStr = 'MIDI #' + pkt.midi + ' (' + entry.noteName + ') ' + entry.freqHz.toFixed(1) + ' Hz';
      st.midiLastEvent = evStr;
      const badge = document.getElementById('midi-last-event-v5');
      if (badge) badge.textContent = evStr;
    } else if (pkt.type === 'note_off') {
      audioCtrl.noteUp(pkt.midi);
    } else if (pkt.type === 'sustain') {
      const down = Boolean(pkt.down);
      synth.setSustain(down);
      if (!down) {
        st.activeMidis.clear();
        st.activeStepKeys.clear();
        st.activeMicroNotes.clear();
        syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), st.activeMidis, st.activeStepKeys);
        syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
        syncLiveStaffNotes(document.getElementById('staff-stage-dock'), st, actions);
        updateReadout('');
      }
      setState({ sustain: down }, { skipSave: true });
    }
  },
  simulateMidiTestNote() {
    actions.handleRawMidiBytes(Uint8Array.from([0x90, 60, 108]));
    setTimeout(() => actions.handleRawMidiBytes(Uint8Array.from([0x80, 60, 0])), 420);
  },
  toggleSyncLive() {
    const next = !(getState().syncLiveEnabled !== false);
    syncBridge.setEnabled(next);
    setState({ syncLiveEnabled: next }, { skipSave: true });
  },
  async connectUsbMidi() {
    try {
      const ok = typeof midiMpeBridge?.connect === 'function' ? await midiMpeBridge.connect() : false;
      if (typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function') {
        try {
          const access = await navigator.requestMIDIAccess({ sysex: false });
          access.inputs.forEach((inp) => {
            inp.onmidimessage = (ev) => actions.handleRawMidiBytes(ev.data);
          });
        } catch {}
      }
      setState({ midiStatus: ok ? 'USB MIDI OK' : 'USB Indisponivel' }, { skipSave: true });
    } catch {
      setState({ midiStatus: 'USB Indisponivel' }, { skipSave: true });
    }
  },
  async connectBleMidi() {
    try {
      if (typeof bleBridge?.setOnMidiMessage === 'function') {
        bleBridge.setOnMidiMessage((bytes) => actions.handleRawMidiBytes(bytes));
      } else {
        bleBridge.onMidiMessage = (bytes) => actions.handleRawMidiBytes(bytes);
      }
      const ok = typeof bleBridge?.connect === 'function' ? await bleBridge.connect() : false;
      setState({ midiStatus: ok ? 'BLE MIDI OK' : 'BLE Indisponivel' }, { skipSave: true });
    } catch {
      setState({ midiStatus: 'BLE Indisponivel' }, { skipSave: true });
    }
  },
  sendMtsOctave() {
    const st = getState();
    const baseMidi = 60 + st.rootPc;
    const offsets12 = Array.from({ length: 12 }, (_, i) => Number(st.tuningTable?.[baseMidi + i]?.centsFrom12Tet || 0));
    const pkt = buildMtsOctaveTuning2BytePacket(offsets12);
    setState({ midiStatus: 'MTS SysEx (' + pkt.length + 'B)' }, { skipSave: true });
  },
  mountCanonicalCalibPanel(mountEl) {
    if (!mountEl) return;
    try {
      mountAudioCalibrationPanel(mountEl, {
        lang: getState().lang,
        getCaptureState: () => ({ presetId: 'ACOUSTIC_MIC', preGain: 1, eqLowDb: 0, eqMidDb: 0, eqHighDb: 0, compressorOn: true }),
        applyCaptureState: () => {},
        getMasterState: () => ({
          presetId: typeof synth.getMasterPreset === 'function' ? synth.getMasterPreset() : 'BALANCED',
          eqLowDb: 0, eqMidDb: 0, eqHighDb: 0
        }),
        applyMasterState: (ms) => {
          if (ms?.presetId && typeof synth.setMasterPreset === 'function') synth.setMasterPreset(ms.presetId);
        },
        isListening: () => false,
        calibrateNoiseFloor: async () => ({ status: 'CLEAN' })
      });
    } catch {}
  }
};

function init() {
  applyThemeToDom();
  const renderHeader = mountHeaderAndPopovers({ getState, setState, actions });
  capsuleCtrl = mountCommandCapsule({ getState, setState, actions });
  const renderDock = mountBottomDock({ getState, setState, actions });

  const renderAll = (st) => {
    const c = getCopy(st.lang);
    const wolf = getWolfInfo();
    document.body.classList.toggle('is-zen', Boolean(st.zenMode));
    const zenBtn = document.getElementById('btn-zen-mode');
    if (zenBtn) {
      zenBtn.setAttribute('aria-pressed', String(Boolean(st.zenMode)));
      zenBtn.setAttribute('title', c.zenEnter);
    }
    const exitZen = document.getElementById('btn-exit-zen');
    if (exitZen) {
      exitZen.hidden = !st.zenMode;
      exitZen.textContent = c.zenExit;
    }
    const foot = document.getElementById('lbl-footer');
    if (foot) foot.textContent = c.footer;

    renderHeader(st);
    capsuleCtrl.render(st);
    renderStageLegendBar(st, wolf);
    renderMicrotonalStaffDock(document.getElementById('staff-stage-dock'), { state: st, setState, actions });
    renderConcertKeyboard(document.getElementById('keyboard-stage'), {
      state: st,
      wolfPcs: wolf.pcs,
      onNoteDown: (payload) => {
        const cur = getState();
        if (cur.qwertyEditorOpen && cur.selectedQwertyEditCode && isCustomLayoutId(cur.qwertyLayout)) {
          const pid = getCustomProfileIdFromLayout(cur.qwertyLayout);
          const stepOff = payload.model === 'piano12'
            ? Math.max(0, Number(payload.midi) - Number(cur.startMidi || 48))
            : Number(payload.stepIndex || 0);
          actions.updateCustomQwertyKey(pid, cur.selectedQwertyEditCode, stepOff);
          return;
        }
        audioCtrl.playPayloadDown(payload, 0.82);
      },
      onNoteUp: (payload) => audioCtrl.playPayloadUp(payload)
    });
    renderQwertyLegendDock(document.getElementById('qwerty-legend-dock'), {
      state: st,
      setState,
      actions,
      onNoteDown: (payload) => audioCtrl.playPayloadDown(payload, 0.82),
      onNoteUp: (payload) => audioCtrl.playPayloadUp(payload)
    });
    renderDock(st);
    renderStudioHelpModal(document.getElementById('studio-help-backdrop'), { state: st, setState, actions });
    synth.retuneActiveVoices(st.tuningTable);
  };

  subscribe((st, patch) => {
    renderAll(st);
    if (!applyingRemoteSync && patch && (patch.themeId || patch.archId || patch.lang || patch.a4Hz !== undefined || patch.rootPc !== undefined || patch.temperamentId)) {
      syncBridge.publishContext(st);
    }
  });
  renderAll(getState());

  // QWERTY play (12-TET, 24-TET & 32-TET)
  const heldPayloads = new Map();
  window.addEventListener('keydown', (ev) => {
    const st = getState();
    if (!st.pcKeyboardEnabled || ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.target instanceof HTMLInputElement || ev.target instanceof HTMLSelectElement || ev.target instanceof HTMLTextAreaElement) return;
    if (ev.code === 'BracketLeft') { setState({ startMidi: Math.max(24, st.startMidi - 12) }); return; }
    if (ev.code === 'BracketRight') { setState({ startMidi: Math.min(72, st.startMidi + 12) }); return; }
    if (ev.code === 'Backslash') { setState({ compareEqual12Tet: !st.compareEqual12Tet }); return; }
    if (st.qwertyEditorOpen && VALID_PHYSICAL_CODES.has(ev.code)) {
      setState({ selectedQwertyEditCode: ev.code }, { skipSave: true });
    }
    if (heldPayloads.has(ev.code)) return;
    const payload = getQwertyPayloadForCode(ev.code, st);
    if (payload) {
      heldPayloads.set(ev.code, payload);
      audioCtrl.playPayloadDown(payload, 0.82);
    }
  });
  window.addEventListener('keyup', (ev) => {
    const payload = heldPayloads.get(ev.code);
    if (!payload) return;
    heldPayloads.delete(ev.code);
    audioCtrl.playPayloadUp(payload);
  });

  // Eventos seguros para integracao local MIDI/Sync (CSP-safe)
  window.addEventListener('sayr:midi-raw', (ev) => {
    const bytes = /** @type {CustomEvent} */ (ev).detail;
    if (bytes) actions.handleRawMidiBytes(bytes);
  });
  window.addEventListener('sayr:sync-sim', (ev) => {
    const msg = /** @type {CustomEvent} */ (ev).detail;
    if (msg) syncBridge.handleIncomingSyncMessage(msg);
  });

  if (typeof window !== 'undefined' && window.location.hash) {
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
  }

  window.addEventListener('hashchange', () => {
    const patch = decodeSessionHashV4(window.location.hash);
    if (patch && Object.keys(patch).length > 0) setState(patch);
    if (window.location.hash) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch {}
    }
  });

  loadEditorialFontsAsync();

  if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}

// Onda 4+5 (v2.14.0): Foco no Teclado Microtonal com persistência local
if (typeof document !== 'undefined') {
  const microFocusKey = 'sayr_micro_stage_focus_v1';
  const microFocusBtn = document.getElementById('btn-micro-stage-focus');
  const applyMicroFocus = (on) => {
    document.body.classList.toggle('micro-stage-focus', Boolean(on));
    if (microFocusBtn) microFocusBtn.setAttribute('aria-pressed', String(Boolean(on)));
    try { window.localStorage?.setItem(microFocusKey, on ? '1' : '0'); } catch {}
  };
  try { if (window.localStorage?.getItem(microFocusKey) === '1') applyMicroFocus(true); } catch {}
  microFocusBtn?.addEventListener('click', () => applyMicroFocus(!document.body.classList.contains('micro-stage-focus')));
}

initSayrTermPopover();

applyRuntimeProfileToDom();
