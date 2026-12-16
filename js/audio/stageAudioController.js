// @ts-check
/**
 * stageAudioController.js — Controlador dedicado de Áudio, Ritmo, Progressões & Duelo A/B do Sayr MicroLab (Fase 3 · Onda 3C)
 * Extraído de js/main.js para desacoplar síntese, drone modal, loop de progressões e duelo de intervalos da orquestração de UI.
 */
import { MicroRhythmEngine } from './rhythmEngine.js';
import { buildScalePlaybackMidis, buildChordPlaybackMidis } from '../theory/modalityCatalog.js';
import { ProgressionLoopPlayer, resolveStepMidis } from '../theory/progressionPlayer.js';
import { syncActiveKeyboardKeys, triggerKeyResonancePulse } from '../views/concertKeyboardView.js';
import { syncActiveQwertyKeycaps } from '../views/qwertyLegendView.js';
import { syncLiveStaffNotes } from '../views/microtonalStaffView.js';

/**
 * @param {{
 *   synth: any,
 *   getState: () => any,
 *   setState: (patch: Record<string, any>, opts?: any) => void,
 *   syncBridge: any,
 *   midiMpeBridge: any,
 *   updateReadout: (txt: string) => void,
 *   getCapsuleCtrl: () => any,
 *   getActions: () => any
 * }} deps
 */
export function createStageAudioController(deps) {
  const {
    synth,
    getState,
    setState,
    syncBridge,
    midiMpeBridge,
    updateReadout,
    getCapsuleCtrl,
    getActions
  } = deps;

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
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        o1.frequency.value = rHz;
        o2.frequency.value = fHz;
        o1.connect(filter);
        o2.connect(filter);
        filter.connect(master);
        master.connect(ctx.destination);
        o1.start();
        o2.start();
        this.nodes = { o1, o2, master };
      } catch {}
    },
    stop() {
      if (!this.nodes) return;
      try {
        this.nodes.o1.stop();
        this.nodes.o2.stop();
      } catch {}
      this.nodes = null;
    }
  };

  const progPlayer = new ProgressionLoopPlayer();
  const rhythm = new MicroRhythmEngine({
    getContext: () => synth.ensureContext(),
    getVolume: () => getState().masterVolume,
    onBeat: (idx, total) => {
      const cap = getCapsuleCtrl();
      if (cap) cap.updateBeats(idx, total, rhythm.getPattern().steps);
    }
  });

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
      try {
        midiMpeBridge.sendNoteFreq(freqHz, { durationSec: 0.9, velocity: vel, refA4Hz: st.a4Hz });
      } catch {}
    }
    syncBridge.publishNoteEvent('on', {
      midi: payload.midi,
      freqHz,
      noteName: payload.noteName,
      centsFrom12Tet: payload.centsFrom12Tet
    });
    const kbStageEl = document.getElementById('keyboard-stage');
    syncActiveKeyboardKeys(kbStageEl, st.activeMidis, st.activeStepKeys);
    triggerKeyResonancePulse(kbStageEl, payload, st.archId);
    syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
    syncLiveStaffNotes(document.getElementById('staff-stage-dock'), st, getActions());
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
      syncLiveStaffNotes(document.getElementById('staff-stage-dock'), st, getActions());
      if (st.activeMidis.size === 0 && st.activeStepKeys.size === 0) updateReadout('');
    }
  }

  function noteDown(midi, vel = 0.8) {
    const entry = getState().tuningTable?.[midi];
    if (!entry || !entry.mapped) return;
    playPayloadDown({
      model: 'piano12',
      midi,
      voiceKey: midi,
      stepKey: '',
      freqHz: entry.freqHz,
      noteName: entry.noteName,
      centsFrom12Tet: entry.centsFrom12Tet
    }, vel);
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

  function playActiveScale() {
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
  }

  function playActiveChord(arp = false) {
    const st = getState();
    const midis = buildChordPlaybackMidis({
      startMidi: st.startMidi,
      rootPc: st.rootPc,
      chordId: st.modalityChordId
    });
    auditionMidisChord(midis, arp);
  }

  function auditionFreqPair(f1, f2) {
    synth.panicStop();
    synth.noteOn(60, f1, 0.78);
    setTimeout(() => synth.noteOn(64, f2, 0.78), 220);
    setTimeout(() => {
      synth.noteOff(60);
      synth.noteOff(64);
    }, 1100);
  }

  function auditionFreqList(freqs, arp = false) {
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
  }

  function runListenSeeLesson(lesson) {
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
  }

  function stopListenSee() {
    synth.panicStop();
    const st = getState();
    st.activeMidis.clear();
    st.activeStepKeys.clear();
    st.activeMicroNotes.clear();
    syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), st.activeMidis, st.activeStepKeys);
    syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
    updateReadout('');
    setState({ activeLessonId: '' }, { skipSave: true });
  }

  function toggleProgression() {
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
  }

  function toggleIntervalDuel() {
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
  }

  function setProgressionBpm(bpm) {
    progPlayer.setBpm(bpm);
    setState({ progBpm: bpm }, { skipSave: true });
  }

  function setTimbre(id) {
    synth.setTimbre(id);
    setState({ timbre: id });
  }

  function setMasterVolume(vol) {
    if (typeof synth.setMasterVolume === 'function') synth.setMasterVolume(vol);
    setState({ masterVolume: vol });
  }

  function toggleRailsback() {
    const next = !getState().stretchEnabled;
    synth.setStretchEnabled(next);
    setState({ stretchEnabled: next });
  }

  function toggleSustain() {
    const next = !getState().sustain;
    synth.setSustain(next);
    if (!next) {
      const st = getState();
      st.activeMidis.clear();
      st.activeStepKeys.clear();
      st.activeMicroNotes.clear();
      syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), st.activeMidis, st.activeStepKeys);
      syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
      updateReadout('');
    }
    setState({ sustain: next });
  }

  function toggleDrone() {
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
  }

  function setBpm(bpm) {
    const clamped = rhythm.setBpm(bpm);
    setState({ metroBpm: clamped });
  }

  function setRhythmPattern(id) {
    const pid = rhythm.setPattern(id);
    const pat = rhythm.getPattern();
    const cap = getCapsuleCtrl();
    if (cap) cap.updateBeats(-1, pat.steps.length, pat.steps);
    setState({ metroMeter: pid });
  }

  function toggleRhythm() {
    const on = rhythm.toggle();
    setState({ rhythmPlaying: on }, { skipSave: true });
  }

  function tapTempo() {
    const bpm = rhythm.tap();
    setState({ metroBpm: bpm });
  }

  function resumeAudio() {
    try {
      synth?.ctx?.resume?.();
      synth?.ensureAudioContext?.();
    } catch {}
  }

  function panicStop() {
    synth.panicStop();
    drone.stop();
    rhythm.stop();
    progPlayer.stop(true);
    const st = getState();
    st.activeMidis.clear();
    st.activeStepKeys.clear();
    st.activeMicroNotes.clear();
    syncActiveKeyboardKeys(document.getElementById('keyboard-stage'), st.activeMidis, st.activeStepKeys);
    syncActiveQwertyKeycaps(document.getElementById('qwerty-legend-dock'), st.activeMidis, st.activeStepKeys);
    updateReadout('');
    setState({
      sustain: false,
      droneActive: false,
      rhythmPlaying: false,
      progPlaying: false,
      progStepIndex: -1,
      intervalDuelOn: false
    }, { skipSave: true });
  }

  return {
    playPayloadDown,
    playPayloadUp,
    noteDown,
    noteUp,
    auditionSingleMidi,
    auditionMidisChord,
    playActiveScale,
    playActiveChord,
    auditionFreqPair,
    auditionFreqList,
    runListenSeeLesson,
    stopListenSee,
    toggleProgression,
    toggleIntervalDuel,
    setProgressionBpm,
    setTimbre,
    setMasterVolume,
    toggleRailsback,
    toggleSustain,
    toggleDrone,
    setBpm,
    setRhythmPattern,
    toggleRhythm,
    tapTempo,
    resumeAudio,
    panicStop
  };
}
