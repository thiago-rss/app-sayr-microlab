// @ts-check
/**
 * pianoSynthEngine.js — Motor Polifônico Web Audio do Sayr MicroLab (5 Timbres + Sustain + Railsback + Retune Ao Vivo)
 * Conecta-se ao createMasterOutputRack do sayr-core/audioSignalChain.js.
 */
import { createMasterOutputRack, MASTER_FX_PRESETS } from './audioSignalChain.js';

export const PIANO_TIMBRES = Object.freeze([
  'grand_piano',
  'harpsichord',
  'organ',
  'electric_tine',
  'spectral_sine'
]);

/**
 * Curva de Railsback aproximada (stretch tuning em cents por nota MIDI).
 * Mantém A4=69 em 0¢, abre ligeiramente agudos e comprime ligeiramente graves.
 * @param {number} midi
 * @returns {number}
 */
export function computeRailsbackCents(midi) {
  const x = (Number(midi) - 60) / 36;
  const stretch = 11.5 * x * x * x + 1.8 * x;
  const refA4 = 11.5 * Math.pow(9 / 36, 3) + 1.8 * (9 / 36);
  return Number((stretch - refA4).toFixed(2));
}

export class PianoSynthEngine {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {ReturnType<typeof createMasterOutputRack> | null} */
    this.rack = null;
    this.timbre = 'grand_piano';
    this.masterPresetId = 'STUDIO_BALANCED';
    this.stretchEnabled = false;
    this.sustainPedal = false;
    /** @type {Map<number, { midi: number, baseFreqHz: number, oscs: OscillatorNode[], ratios: number[], gain: GainNode, sustained: boolean }>} */
    this.voices = new Map();
    this.maxVoices = 16;
    this.masterVolume = 0.85;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      try {
        const presetCfg = MASTER_FX_PRESETS[this.masterPresetId] || MASTER_FX_PRESETS.STUDIO_BALANCED;
        const rack = createMasterOutputRack(this.ctx, presetCfg);
        const inputNode = rack?.input || null;
        const outputNode = rack?.output || null;
        if (outputNode && outputNode !== this.ctx.destination) {
          try { outputNode.connect(this.ctx.destination); } catch {}
        }
        const masterGain = this.ctx.createGain();
        masterGain.gain.value = this.masterVolume;
        if (inputNode) {
          masterGain.connect(inputNode);
          this.rack = { input: masterGain, raw: rack, masterGain };
        } else {
          masterGain.connect(this.ctx.destination);
          this.rack = { input: masterGain, raw: null, masterGain };
        }
      } catch {
        const masterGain = this.ctx.createGain();
        masterGain.gain.value = this.masterVolume;
        masterGain.connect(this.ctx.destination);
        this.rack = { input: masterGain, raw: null, masterGain };
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setTimbre(id) {
    if (PIANO_TIMBRES.includes(id)) this.timbre = id;
  }

  setMasterVolume(vol) {
    const v = Math.max(0.05, Math.min(1, Number(vol) || 0.85));
    this.masterVolume = v;
    if (this.rack?.masterGain && this.ctx) {
      try { this.rack.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02); }
      catch { this.rack.masterGain.gain.value = v; }
    }
  }

  setMasterPreset(presetId) {
    const key = String(presetId || 'STUDIO_BALANCED').toUpperCase();
    this.masterPresetId = Object.prototype.hasOwnProperty.call(MASTER_FX_PRESETS, key) ? key : 'STUDIO_BALANCED';
    if (this.rack?.raw && typeof this.rack.raw.applyPreset === 'function') {
      try { this.rack.raw.applyPreset(this.masterPresetId); } catch {}
    }
    return this.masterPresetId;
  }

  getMasterPreset() {
    return this.masterPresetId;
  }

  async rearmAudio() {
    this.panicStop();
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch {}
    }
    return Boolean(ctx && ctx.state === 'running');
  }

  setStretchEnabled(enabled) {
    this.stretchEnabled = Boolean(enabled);
  }

  effectiveFreq(midi, baseFreqHz) {
    if (!this.stretchEnabled) return baseFreqHz;
    return baseFreqHz * Math.pow(2, computeRailsbackCents(midi) / 1200);
  }

  noteOn(midi, freqHz, velocity = 0.78) {
    const ctx = this.ensureContext();
    if (!ctx || !this.rack || !Number.isFinite(freqHz) || freqHz <= 16) return;

    this._stopVoiceImmediate(midi);
    if (this.voices.size >= this.maxVoices) {
      const oldestKey = this.voices.keys().next().value;
      if (oldestKey !== undefined) this._stopVoiceImmediate(oldestKey);
    }

    const now = ctx.currentTime;
    const vel = Math.max(0.1, Math.min(1, Number(velocity) || 0.75));
    const f0 = this.effectiveFreq(midi, freqHz);

    const voiceGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    voiceGain.connect(filter);
    filter.connect(this.rack.input);

    /** @type {OscillatorNode[]} */
    const oscs = [];
    /** @type {number[]} */
    const ratios = [];

    const addPartial = (type, ratio, amp) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0 * ratio, now);
      g.gain.setValueAtTime(amp, now);
      osc.connect(g);
      g.connect(voiceGain);
      osc.start(now);
      oscs.push(osc);
      ratios.push(ratio);
    };

    if (this.timbre === 'grand_piano') {
      filter.frequency.setValueAtTime(Math.min(9500, f0 * (4.5 + vel * 5)), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, f0 * 2.2), now + 1.8);
      addPartial('triangle', 1, 0.56);
      addPartial('sine', 2, 0.24);
      addPartial('sine', 3.004, 0.11);
      addPartial('sine', 4.01, 0.05);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(0.28 * vel, now + 0.008);
      voiceGain.gain.exponentialRampToValueAtTime(0.09 * vel, now + 0.45);
      voiceGain.gain.exponentialRampToValueAtTime(0.002, now + 4.2);
    } else if (this.timbre === 'harpsichord') {
      filter.frequency.setValueAtTime(Math.min(11000, f0 * 11), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(900, f0 * 3.8), now + 1.1);
      addPartial('sawtooth', 1, 0.34);
      addPartial('sawtooth', 2, 0.18);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(0.22 * vel, now + 0.004);
      voiceGain.gain.exponentialRampToValueAtTime(0.002, now + 2.3);
    } else if (this.timbre === 'organ') {
      filter.frequency.setValueAtTime(4800, now);
      addPartial('sine', 1, 0.46);
      addPartial('sine', 2, 0.24);
      addPartial('triangle', 3, 0.09);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(0.22 * vel, now + 0.025);
    } else if (this.timbre === 'electric_tine') {
      filter.frequency.setValueAtTime(Math.min(6200, f0 * 6), now);
      addPartial('sine', 1, 0.58);
      addPartial('triangle', 2, 0.16);
      addPartial('sine', 7, 0.05);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(0.26 * vel, now + 0.006);
      voiceGain.gain.exponentialRampToValueAtTime(0.06 * vel, now + 0.9);
      voiceGain.gain.exponentialRampToValueAtTime(0.002, now + 3.6);
    } else {
      filter.frequency.setValueAtTime(10000, now);
      addPartial('sine', 1, 0.65);
      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.linearRampToValueAtTime(0.24 * vel, now + 0.018);
    }

    this.voices.set(midi, { midi, baseFreqHz: freqHz, oscs, ratios, gain: voiceGain, sustained: false });
  }

  noteOff(midi) {
    const v = this.voices.get(midi);
    if (!v) return;
    if (this.sustainPedal) {
      v.sustained = true;
      return;
    }
    this._releaseVoice(midi);
  }

  setSustain(active) {
    this.sustainPedal = Boolean(active);
    if (!this.sustainPedal) {
      for (const [midi, v] of Array.from(this.voices.entries())) {
        if (v.sustained) this._releaseVoice(midi);
      }
    }
  }

  /**
   * Retune suave em tempo real de todas as vozes ativas (ex.: alternância A/B ou alavanca Maqam).
   * @param {Array<{ freqHz: number }>} tuningTable
   */
  retuneActiveVoices(tuningTable) {
    if (!this.ctx || !Array.isArray(tuningTable)) return;
    const now = this.ctx.currentTime;
    for (const [midi, v] of this.voices.entries()) {
      const entry = tuningTable[midi];
      if (!entry || !Number.isFinite(entry.freqHz)) continue;
      v.baseFreqHz = entry.freqHz;
      const f0 = this.effectiveFreq(midi, entry.freqHz);
      for (let i = 0; i < v.oscs.length; i += 1) {
        try {
          v.oscs[i].frequency.setTargetAtTime(f0 * v.ratios[i], now, 0.015);
        } catch {}
      }
    }
  }

  _releaseVoice(midi) {
    const v = this.voices.get(midi);
    if (!v || !this.ctx) return;
    this.voices.delete(midi);
    const now = this.ctx.currentTime;
    try {
      v.gain.gain.cancelScheduledValues(now);
      v.gain.gain.setTargetAtTime(0.0001, now, 0.05);
    } catch {}
    setTimeout(() => {
      for (const osc of v.oscs) {
        try { osc.stop(); osc.disconnect(); } catch {}
      }
      try { v.gain.disconnect(); } catch {}
    }, 240);
  }

  _stopVoiceImmediate(midi) {
    const v = this.voices.get(midi);
    if (!v) return;
    this.voices.delete(midi);
    for (const osc of v.oscs) {
      try { osc.stop(); osc.disconnect(); } catch {}
    }
    try { v.gain.disconnect(); } catch {}
  }

  panicStop() {
    this.sustainPedal = false;
    for (const midi of Array.from(this.voices.keys())) {
      this._stopVoiceImmediate(midi);
    }
  }
}
