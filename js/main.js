// @ts-check
/**
 * main.js — Orquestrador enxuto do Sayr MicroLab v4.0.0 (Centro de Teoria Musical)
 * Conecta store reativo, motores puros de audio/teoria e views modulares.
 */
import { getState, setState, subscribe, applyThemeToDom, getWolfInfo } from './state/store.js';
import { getCopy } from './core/v4I18n.js';
import { createSvgIcon } from './core/svgIcons.js';
import { PianoSynthEngine } from './audio/pianoSynthEngine.js';
import { MicroRhythmEngine } from './audio/rhythmEngine.js';
import { NOTE_NAMES_12 } from './theory/scalaKbm.js';
import { INTERVAL_LABELS_12, buildScalePlaybackMidis, buildChordPlaybackMidis, getModalityScaleById, getModalityChordById } from './theory/modalityCatalog.js';
import { ProgressionLoopPlayer, resolveStepMidis } from './theory/progressionPlayer.js';
import { decodeSessionHashV4 } from './theory/exportersV4.js';
import { midiMpeBridge } from './audio/midiMpeBridge.js';
import { BleMidiBridge, buildMtsOctaveTuning2BytePacket } from './audio/bleMidiBridge.js';
import { mountAudioCalibrationPanel } from './ui/audioCalibrationPanel.js';
import { renderConcertKeyboard, syncActiveKeyboardKeys, getQwertyPayloadForCode, triggerKeyResonancePulse } from './views/concertKeyboardView.js';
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
const syncBridge = createSayrSyncBridge({
  onContextPatch: (patch) => {
    applyingRemoteSync = true;
    try { setState(patch, { skipSave: true }); } finally { applyingRemoteSync = false; }
  }
});

// Drone Modal leve 100% Web Audio (Tonica + Quinta justa do temperamento ativo)
const drone = {
  nodes: null,
  start(rHz, fHz) {
    this.stop();
    const ctx = synth.ensureContext();
    if (!ctx) return;
    try {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.08 * (getState().masterVolume || 0.85), ctx.currentTime + 0.35);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sawtooth'; o2.type = 'triangle';
      o1.frequency.value = rHz; o2.frequency.value = fHz;
      o1.connect(filter); o2.connect(filter); filter.connect(master); master.connect(ctx.destination);
      o1.start(); o2.start();
      this.nodes = { o1, o2, master };
    } catch {}
  },
  stop() {
    if (!this.nodes) return;
    try { this.nodes.o1.stop(); this.nodes.o2.stop(); } catch {}
    this.nodes = null;
  }
};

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
  if (st.harmonicChordLabel) {
    return st.harmonicChordLabel;
  }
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

function playPayloadDown(payload, vel = 0.8) {
  if (!payload) return;
  const st = getState();
  const freqHz = Number(payload.freqHz);
  if (!Number.isFinite(freqHz) || freqHz <= 16) return;
  const voiceKey = payload.voiceKey ?? payload.midi;
  if (payload.stepKey) {
    st.activeStepKeys.add(payload.stepKey);
    st.activeMicroNotes.set(payload.stepKey, {
      midi: payload.midi,
      noteName: payload.noteName || '',
      freqHz,
      centsFrom12Tet: payload.centsFrom12Tet || 0,
      mapped: true
    });
  } else {
    st.activeMidis.add(payload.midi);
  }
  synth.noteOn(voiceKey, freqHz, vel);
  if (st.mpeThruEnabled && midiMpeBridge?.connected && midiMpeBridge?.selectedOutputId) {
    try { midiMpeBridge.sendNoteFreq(freqHz, { durationSec: 0.9, velocity: vel, refA4Hz: st.a4Hz }); } catch {}
  }
  syncBridge.publishNoteEvent('on', { midi: payload.midi, freqHz, noteName: payload.noteName, centsFrom12Tet: payload.centsFrom12Tet });
  const kbStageEl = document.getElementById('keyboard-stage');
  syncActiveKeyboardKeys(kbStageEl, st.activeMidis, st.activeStepKeys);
  triggerKeyResonancePulse(kbStageEl, payload, st.archId);
  syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
  syncLiveStaffNotes(document.getElementById('staff-stage-dock'), st, actions);
  const c = Math.round(Number(payload.centsFrom12Tet) || 0);
  const cTxt = c === 0 ? '0c' : (c > 0 ? '+' : '') + c + 'c';
  updateReadout((payload.noteName || '') + '  ·  ' + freqHz.toFixed(2) + ' Hz  ·  ' + cTxt);
}

function playPayloadUp(payload) {
  if (!payload) return;
  const st = getState();
  const voiceKey = payload.voiceKey ?? payload.midi;
  synth.noteOff(voiceKey);
  syncBridge.publishNoteEvent('off', { midi: payload.midi, freqHz: payload.freqHz || 0, noteName: payload.noteName || '' });
  if (!st.sustain) {
    if (payload.stepKey) {
      st.activeStepKeys.delete(payload.stepKey);
      st.activeMicroNotes.delete(payload.stepKey);
    } else {
      st.activeMidis.delete(payload.midi);
    }
    syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), st.activeMidis, st.activeStepKeys);
  syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
    syncLiveStaffNotes(document.getElementById('staff-stage-dock'), st, actions);
    if (st.activeMidis.size === 0 && st.activeStepKeys.size === 0) updateReadout('');
  }
}

function noteDown(midi, vel = 0.8) {
  const entry = getState().tuningTable?.[midi];
  if (!entry || !entry.mapped) return;
  playPayloadDown({ model: 'piano12', midi, voiceKey: midi, stepKey: '', freqHz: entry.freqHz, noteName: entry.noteName, centsFrom12Tet: entry.centsFrom12Tet }, vel);
}

function noteUp(midi) {
  playPayloadUp({ model: 'piano12', midi, voiceKey: midi, stepKey: '' });
}

function auditionSingleMidi(midi) {
  noteDown(midi, 0.82);
  setTimeout(() => noteUp(midi), 480);
}

function auditionMidisChord(midis, arp = false) {
  synth.panicStop();
  if (arp) {
    midis.forEach((m, idx) => {
      setTimeout(() => noteDown(m, 0.78), idx * 140);
      setTimeout(() => noteUp(m), idx * 140 + 440);
    });
  } else {
    synth.setSustain(true);
    midis.forEach((m) => noteDown(m, 0.78));
    setTimeout(() => {
      midis.forEach((m) => noteUp(m));
      if (!getState().sustain) synth.setSustain(false);
    }, 760);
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

let capsuleCtrl = null;
const progPlayer = new ProgressionLoopPlayer();
const rhythm = new MicroRhythmEngine({
  getContext: () => synth.ensureContext(),
  getVolume: () => getState().masterVolume,
  onBeat: (idx, total) => {
    if (capsuleCtrl) capsuleCtrl.updateBeats(idx, total, rhythm.getPattern().steps);
  }
});

const actions = {
  playActiveScale() {
    const st = getState();
    const notes = buildScalePlaybackMidis({
      startMidi: st.startMidi,
      rootPc: st.rootPc,
      scaleId: st.modalityScaleId,
      tuningTable: st.tuningTable
    });
    synth.panicStop();
    notes.forEach((m, i) => {
      setTimeout(() => noteDown(m, 0.78), i * 160);
      setTimeout(() => noteUp(m), i * 160 + 260);
    });
  },
  playActiveChord(arp = false) {
    const st = getState();
    const midis = buildChordPlaybackMidis({ startMidi: st.startMidi, rootPc: st.rootPc, chordId: st.modalityChordId });
    auditionMidisChord(midis, arp);
  },
  auditionSingleMidi,
  auditionMidisChord,
  auditionFreqPair(f1, f2) {
    synth.panicStop();
    synth.noteOn(60, f1, 0.78);
    setTimeout(() => synth.noteOn(64, f2, 0.78), 220);
    setTimeout(() => { synth.noteOff(60); synth.noteOff(64); }, 1100);
  },
  auditionFreqList(freqs, arp = false) {
    const valid = (freqs || []).filter((f) => Number.isFinite(Number(f)) && Number(f) > 20);
    if (!valid.length) return;
    synth.panicStop();
    if (arp) {
      valid.forEach((hz, idx) => {
        const key = 800 + idx;
        setTimeout(() => synth.noteOn(key, Number(hz), 0.72), idx * 145);
        setTimeout(() => synth.noteOff(key), idx * 145 + 340);
      });
    } else {
      valid.forEach((hz, idx) => synth.noteOn(820 + idx, Number(hz), 0.72));
      setTimeout(() => {
        valid.forEach((_, idx) => synth.noteOff(820 + idx));
      }, 920);
    }
  },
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
        playPayloadDown(p, 0.78);
        setTimeout(() => playPayloadUp(p), 300);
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
      auditionMidisChord(preset.demoMidis, preset.demoMidis.length > 3);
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
      auditionMidisChord(target.pivotMidis, true);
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
  handleRawMidiBytes(data) {
    const pkt = parseRawMidiPacket(data);
    const st = getState();
    if (pkt.type === 'note_on') {
      const entry = st.tuningTable?.[pkt.midi];
      if (!entry || !entry.mapped) return;
      const vel = applyVelocityCurve(pkt.rawVelocity, st.midiVelocityCurve || 'linear');
      noteDown(pkt.midi, vel);
      const evStr = 'MIDI #' + pkt.midi + ' (' + entry.noteName + ') ' + entry.freqHz.toFixed(1) + ' Hz';
      st.midiLastEvent = evStr;
      const badge = document.getElementById('midi-last-event-v5');
      if (badge) badge.textContent = evStr;
    } else if (pkt.type === 'note_off') {
      noteUp(pkt.midi);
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
  },
  runListenSeeLesson(lesson) {
    progPlayer.stop(true);
    synth.panicStop();
    const patch = {
      activeLessonId: lesson.id,
      compareEqual12Tet: false,
      rootPc: lesson.rootPc || 0,
      customCircleOffsets: null,
      customCircleLabel: '',
      customEdoN: lesson.edo || 0,
      progPlaying: false
    };
    if (lesson.temperamentId) patch.temperamentId = lesson.temperamentId;
    if (Array.isArray(lesson.orientalOffsets) && lesson.orientalOffsets.some((v) => v !== 0)) {
      patch.orientalOffsets = [...lesson.orientalOffsets];
      patch.temperamentId = 'oriental_tuner';
    }
    setState(patch, { skipSave: true });
    if (Array.isArray(lesson.demoMidis) && lesson.demoMidis.length) {
      auditionMidisChord(lesson.demoMidis, false);
    }
  },
  stopListenSee() {
    synth.panicStop();
    getState().activeMidis.clear();
    getState().activeStepKeys.clear();
    getState().activeMicroNotes.clear();
    syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), getState().activeMidis, getState().activeStepKeys);
      syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), getState().activeMidis, getState().activeStepKeys);
    updateReadout('');
    setState({ activeLessonId: '' }, { skipSave: true });
  },
  toggleProgression() {
    const st = getState();
    if (progPlayer.playing) {
      progPlayer.stop(true);
      synth.panicStop();
      setState({ progPlaying: false, progStepIndex: -1 }, { skipSave: true });
      return;
    }
    progPlayer.start({
      presetId: st.progPresetId || 'baroque_cadence',
      bpm: st.progBpm || 72,
      onStep: (info) => {
        const cur = getState();
        const midis = resolveStepMidis(info, cur.rootPc, cur.startMidi || 48);
        setState({ progPlaying: true, progStepIndex: info.stepIndex }, { skipSave: true });
        auditionMidisChord(midis, false);
      },
      onStop: () => {
        setState({ progPlaying: false, progStepIndex: -1 }, { skipSave: true });
      }
    });
  },
  toggleIntervalDuel() {
    const st = getState();
    if (st.intervalDuelOn) {
      progPlayer.stop(true);
      synth.panicStop();
      setState({ intervalDuelOn: false, progPlaying: false, progStepIndex: -1, compareEqual12Tet: false }, { skipSave: true });
      return;
    }
    const targetTemp = (!st.temperamentId || st.temperamentId === 'equal_12tet') ? 'meantone_quarter' : st.temperamentId;
    setState({
      temperamentId: targetTemp,
      customScl: null,
      compareEqual12Tet: false,
      progPresetId: 'wolf_contrast',
      intervalDuelOn: true
    }, { skipSave: true });
    let cycleFlip = 0;
    progPlayer.start({
      presetId: 'wolf_contrast',
      bpm: st.progBpm || 64,
      onStep: (info) => {
        if (info.stepIndex === 0 && cycleFlip > 0) {
          setState({ compareEqual12Tet: !getState().compareEqual12Tet }, { skipSave: true });
        }
        if (info.stepIndex === 0) cycleFlip += 1;
        const cur = getState();
        const midis = resolveStepMidis(info, cur.rootPc, cur.startMidi || 48);
        setState({ progPlaying: true, progStepIndex: info.stepIndex, intervalDuelOn: true }, { skipSave: true });
        auditionMidisChord(midis, false);
      },
      onStop: () => {
        setState({ progPlaying: false, progStepIndex: -1, intervalDuelOn: false }, { skipSave: true });
      }
    });
  },
    setProgressionBpm(bpm) {
    progPlayer.setBpm(bpm);
    setState({ progBpm: bpm }, { skipSave: true });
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
  setTimbre(id) {
    synth.setTimbre(id);
    setState({ timbre: id });
  },
  setMasterVolume(vol) {
    if (typeof synth.setMasterVolume === 'function') synth.setMasterVolume(vol);
    setState({ masterVolume: vol });
  },
  toggleRailsback() {
    const next = !getState().stretchEnabled;
    synth.setStretchEnabled(next);
    setState({ stretchEnabled: next });
  },
  toggleSustain() {
    const next = !getState().sustain;
    synth.setSustain(next);
    if (!next) {
      getState().activeMidis.clear();
      getState().activeStepKeys.clear();
      getState().activeMicroNotes.clear();
      syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), getState().activeMidis, getState().activeStepKeys);
      syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), getState().activeMidis, getState().activeStepKeys);
      updateReadout('');
    }
    setState({ sustain: next });
  },
  toggleDrone() {
    const st = getState();
    const next = !st.droneActive;
    if (next) {
      const rMidi = 36 + st.rootPc;
      const rHz = st.tuningTable?.[rMidi]?.freqHz || 130.81;
      const fHz = st.tuningTable?.[rMidi + 7]?.freqHz || (rHz * 1.5);
      drone.start(rHz, fHz);
    } else {
      drone.stop();
    }
    setState({ droneActive: next });
  },
  setBpm(bpm) {
    const clamped = rhythm.setBpm(bpm);
    setState({ metroBpm: clamped });
  },
  setRhythmPattern(id) {
    const pid = rhythm.setPattern(id);
    const pat = rhythm.getPattern();
    if (capsuleCtrl) capsuleCtrl.updateBeats(-1, pat.steps.length, pat.steps);
    setState({ metroMeter: pid });
  },
  toggleRhythm() {
    const on = rhythm.toggle();
    setState({ rhythmPlaying: on }, { skipSave: true });
  },
  tapTempo() {
    const bpm = rhythm.tap();
    setState({ metroBpm: bpm });
  },
  resumeAudio() { try { synth?.ctx?.resume?.(); synth?.ensureAudioContext?.(); } catch {} },
  panicStop() {
    synth.panicStop();
    drone.stop();
    rhythm.stop();
    progPlayer.stop(true);
    getState().activeMidis.clear();
    syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), getState().activeMidis);
    updateReadout('');
    setState({ sustain: false, droneActive: false, rhythmPlaying: false, progPlaying: false, progStepIndex: -1 }, { skipSave: true });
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
        playPayloadDown(payload, 0.82);
      },
      onNoteUp: (payload) => playPayloadUp(payload)
    });
    renderQwertyLegendDock(document.getElementById('qwerty-legend-dock'), {
      state: st,
      setState,
      actions,
      onNoteDown: (payload) => playPayloadDown(payload, 0.82),
      onNoteUp: (payload) => playPayloadUp(payload)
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
      playPayloadDown(payload, 0.82);
    }
  });
  window.addEventListener('keyup', (ev) => {
    const payload = heldPayloads.get(ev.code);
    if (!payload) return;
    heldPayloads.delete(ev.code);
    playPayloadUp(payload);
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

  window.addEventListener('hashchange', () => {
    const patch = decodeSessionHashV4(window.location.hash);
    if (patch && Object.keys(patch).length > 0) setState(patch);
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
