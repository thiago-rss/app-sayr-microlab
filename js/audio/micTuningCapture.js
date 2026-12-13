// @ts-check
/**
 * micTuningCapture.js — Captura de Afinacao Acustica via Microfone (AudioWorklet + YIN) -> Scala .scl
 * Reutiliza workletPitchBridge.js e audioSignalChain.js do sayr-core (Sayr MicroLab v0.3.0).
 */
import { attachLowLatencyWorklet } from './workletPitchBridge.js';
import { createCaptureConditioner, CAPTURE_PRESETS, runLiveNoiseFloorCalibration } from './audioSignalChain.js';
import { resolveInstrumentCaptureSettings } from './instrumentAudioRegistry.js';
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Detector de pitch YIN (CMNDF + interpolacao parabolica) puro sobre buffer Float32.
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @param {{ minHz?: number, maxHz?: number, threshold?: number, rmsGate?: number }} [opts]
 * @returns {{ freqHz: number, clarity: number, rms: number } | null}
 */
export function detectPitchYin(samples, sampleRate, opts = {}) {
  if (!samples || samples.length < 512 || !Number.isFinite(sampleRate) || sampleRate < 8000) return null;
  const minHz = clamp(Number(opts.minHz) || 55, 27.5, 400);
  const maxHz = clamp(Number(opts.maxHz) || 1800, 200, 4200);
  const threshold = clamp(Number(opts.threshold) || 0.14, 0.04, 0.35);
  const rmsGate = clamp(Number(opts.rmsGate) || 0.008, 0.0005, 0.2);

  let sumSq = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  if (rms < rmsGate) return null;

  const half = Math.floor(samples.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxHz));
  const maxTau = Math.min(half - 2, Math.ceil(sampleRate / minHz));
  if (maxTau <= minTau + 2) return null;

  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau += 1) {
    let acc = 0;
    for (let i = 0; i < half; i += 1) {
      const d = samples[i] - samples[i + tau];
      acc += d * d;
    }
    diff[tau] = acc;
  }

  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau += 1) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 1e-12 ? (diff[tau] * tau) / runningSum : 1;
  }

  let tauEst = -1;
  for (let tau = minTau; tau <= maxTau; tau += 1) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau += 1;
      }
      tauEst = tau;
      break;
    }
  }

  if (tauEst === -1) {
    let bestVal = 1;
    let bestTau = -1;
    for (let tau = minTau; tau <= maxTau; tau += 1) {
      if (cmndf[tau] < bestVal) {
        bestVal = cmndf[tau];
        bestTau = tau;
      }
    }
    if (bestTau === -1 || bestVal > 0.25) return null;
    tauEst = bestTau;
  }

  // Interpolacao parabolica ao redor do minimo
  let betterTau = tauEst;
  if (tauEst > 1 && tauEst < maxTau) {
    const s0 = cmndf[tauEst - 1];
    const s1 = cmndf[tauEst];
    const s2 = cmndf[tauEst + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-9) {
      betterTau = tauEst + (s2 - s0) / denom;
    }
  }

  const freqHz = sampleRate / betterTau;
  if (!Number.isFinite(freqHz) || freqHz < minHz || freqHz > maxHz) return null;
  const clarity = clamp(1 - cmndf[tauEst], 0, 1);

  return {
    freqHz: Number(freqHz.toFixed(3)),
    clarity: Number(clarity.toFixed(3)),
    rms: Number(rms.toFixed(4))
  };
}

/**
 * Converte frequencia Hz em nome de nota 12-TET mais proxima + desvio em cents.
 * @param {number} freqHz
 * @param {number} [a4Hz]
 */
export function freqToNearestNoteInfo(freqHz, a4Hz = 440) {
  const midiFloat = 69 + 12 * Math.log2(freqHz / a4Hz);
  const nearestMidi = Math.round(midiFloat);
  const centsFrom12Tet = Number(((midiFloat - nearestMidi) * 100).toFixed(1));
  const pc = ((nearestMidi % 12) + 12) % 12;
  const oct = Math.floor(nearestMidi / 12) - 1;
  return {
    midi: nearestMidi,
    noteName: NOTE_NAMES_12[pc] + oct,
    centsFrom12Tet
  };
}

/**
 * Agrupa amostras de frequencia (Hz) em uma escala de oitava [0, 1200) relativa a refHz,
 * fundindo graus dentro de mergeThresholdCents pela mediana robusta.
 * @param {number[]} samplesHz
 * @param {number} refHz
 * @param {number} [mergeThresholdCents]
 */
export function buildCapturedScaleFromSamples(samplesHz, refHz, mergeThresholdCents = 14) {
  const baseHz = Number.isFinite(refHz) && refHz > 20 ? refHz : 261.6256;
  const clean = (Array.isArray(samplesHz) ? samplesHz : [])
    .map((f) => Number(f))
    .filter((f) => Number.isFinite(f) && f >= 27.5 && f <= 4200);

  if (!clean.length) {
    return { refHz: baseHz, degreesCents: [], clusters: [] };
  }

  const folded = clean.map((hz) => {
    const rawCents = 1200 * Math.log2(hz / baseHz);
    let mod = ((rawCents % 1200) + 1200) % 1200;
    if (mod > 1200 - mergeThresholdCents) mod = 0;
    return { hz, cents: mod };
  }).sort((a, b) => a.cents - b.cents);

  /** @type {Array<{ centsList: number[], hzList: number[] }>} */
  const groups = [];
  for (const item of folded) {
    const last = groups[groups.length - 1];
    if (!last || Math.abs(item.cents - median(last.centsList)) > mergeThresholdCents) {
      groups.push({ centsList: [item.cents], hzList: [item.hz] });
    } else {
      last.centsList.push(item.cents);
      last.hzList.push(item.hz);
    }
  }

  const clusters = groups.map((g) => ({
    cents: Number(median(g.centsList).toFixed(2)),
    medianHz: Number(median(g.hzList).toFixed(2)),
    count: g.centsList.length
  }));

  // Graus estritamente positivos (> mergeThresholdCents) + fechamento 1200.0000
  const degreesCents = clusters
    .filter((cl) => cl.cents >= mergeThresholdCents && cl.cents < 1200 - mergeThresholdCents / 2)
    .map((cl) => cl.cents);
  degreesCents.push(1200);

  return {
    refHz: Number(baseHz.toFixed(2)),
    degreesCents,
    clusters
  };
}

/**
 * Converte os graus capturados (em cents, terminando em 1200) em texto Scala .scl valido.
 * @param {{ refHz: number, degreesCents: number[] }} captured
 * @param {string} [label]
 */
export function capturedScaleToScl(captured, label = 'Mic Captured Scale') {
  const degrees = Array.isArray(captured?.degreesCents) && captured.degreesCents.length >= 2
    ? captured.degreesCents
    : [1200];
  const cleanLabel = String(label || 'Mic Captured Scale').replace(/[\r\n]+/g, ' ').slice(0, 80);
  const lines = [
    '! mic-captured-sayr.scl',
    cleanLabel + ' (Ref ' + Number(captured?.refHz || 261.63).toFixed(2) + ' Hz)',
    ' ' + degrees.length,
    '!'
  ];
  for (const c of degrees) {
    lines.push(' ' + Number(c).toFixed(4));
  }
  return lines.join('\n') + '\n';
}

export class MicTuningCapturer {
  constructor() {
    this.active = false;
    this.engine = 'idle';
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {MediaStream | null} */
    this.stream = null;
    /** @type {{ dispose: () => void } | null} */
    this.workletHandle = null;
    /** @type {AnalyserNode | null} */
    this.analyser = null;
    this.rafId = 0;
    /** @type {number[]} */
    this.recentHz = [];
    this.lastStableHz = 0;
    this.lastRms = 0;
    /** @type {AudioNode | null} */
    this.analysisSource = null;
    this.profileId = 'piano';
    this.capturePresetId = 'AUTO';
    this.minHz = 55;
    this.maxHz = 1800;
    this.rmsGate = 0.008;
  }

  getCaptureTelemetry() {
    return {
      engine: this.engine,
      profileId: this.profileId,
      capturePresetId: this.capturePresetId,
      minHz: this.minHz,
      maxHz: this.maxHz,
      rmsGate: Number(this.rmsGate.toFixed(4))
    };
  }

  /**
   * Executa auto-calibracao de piso de ruido sobre a cadeia ativa de captura.
   */
  async calibrateNoiseFloor() {
    if (!this.active || !this.ctx || !this.analysisSource) {
      return { ok: false, error: 'Microphone inactive', suggestedGate: this.rmsGate };
    }
    let tapAnalyser = this.analyser;
    let ownsTap = false;
    if (!tapAnalyser) {
      tapAnalyser = this.ctx.createAnalyser();
      tapAnalyser.fftSize = 2048;
      this.analysisSource.connect(tapAnalyser);
      ownsTap = true;
    }
    try {
      const result = await runLiveNoiseFloorCalibration(tapAnalyser, { durationMs: 900, sampleIntervalMs: 45 });
      const gate = clamp(Number(result?.suggestedGate) || this.rmsGate, 0.003, 0.12);
      this.rmsGate = gate;
      return {
        ok: true,
        suggestedGate: Number(gate.toFixed(4)),
        noiseFloorRms: Number((result?.noiseFloorRms || 0).toFixed(5))
      };
    } finally {
      if (ownsTap && tapAnalyser) {
        try { this.analysisSource.disconnect(tapAnalyser); } catch {}
        try { tapAnalyser.disconnect(); } catch {}
      }
    }
  }

  /**
   * Inicia captura de microfone usando AudioWorklet do sayr-core (com fallback AnalyserNode).
   * @param {{
   *   a4Hz?: number,
   *   onReading: (r: { freqHz: number, rms: number, clarity: number, noteName: string, centsFrom12Tet: number, engine: string }) => void,
   *   onLevel?: (rms: number) => void,
   *   onStatus?: (status: string) => void
   * }} cfg
   */
  async start(cfg) {
    if (this.active) return { ok: true, engine: this.engine };
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return { ok: false, error: 'Microphone API unavailable' };
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });

    const Ctx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    const ctx = new Ctx();
    if (ctx.state === 'suspended') await ctx.resume();

    const profId = String(cfg.instrumentProfileId || 'piano');
    const resolved = resolveInstrumentCaptureSettings(profId, ctx.sampleRate);
    this.profileId = resolved.profileId || profId;
    this.minHz = clamp(Number(resolved.minHz) || 55, 27.5, 400);
    this.maxHz = clamp(Number(resolved.maxHz) || 1800, 400, 4200);
    this.rmsGate = clamp(Number(cfg.rmsGate || resolved.suggestedGate) || 0.008, 0.003, 0.12);
    const reqPreset = String(cfg.capturePresetId || 'AUTO').toUpperCase();
    const resolvedPresetKey = (reqPreset !== 'AUTO' && Object.prototype.hasOwnProperty.call(CAPTURE_PRESETS, reqPreset))
      ? reqPreset
      : (resolved.presetId && Object.prototype.hasOwnProperty.call(CAPTURE_PRESETS, resolved.presetId) ? resolved.presetId : 'ACOUSTIC_MIC');
    this.capturePresetId = reqPreset;

    const source = ctx.createMediaStreamSource(stream);
    const conditioner = createCaptureConditioner(ctx, CAPTURE_PRESETS[resolvedPresetKey] || CAPTURE_PRESETS.ACOUSTIC_MIC);
    let analysisSource = /** @type {AudioNode} */ (source);
    if (conditioner && conditioner.input && conditioner.output) {
      source.connect(conditioner.input);
      analysisSource = conditioner.output;
    }

    this.ctx = ctx;
    this.stream = stream;
    this.analysisSource = analysisSource;
    this.active = true;
    this.recentHz = [];
    this.lastStableHz = 0;

    const processFrame = (samples, rmsOverride) => {
      if (!this.active || !this.ctx) return;
      const res = detectPitchYin(samples, this.ctx.sampleRate, { minHz: this.minHz, maxHz: this.maxHz, rmsGate: this.rmsGate });
      const rms = typeof rmsOverride === 'number' ? rmsOverride : (res ? res.rms : 0);
      this.lastRms = rms;
      cfg.onLevel?.(rms);
      if (!res || res.clarity < 0.82) return;

      this.recentHz.push(res.freqHz);
      if (this.recentHz.length > 5) this.recentHz.shift();
      const smoothHz = Number(median(this.recentHz).toFixed(2));
      this.lastStableHz = smoothHz;
      const info = freqToNearestNoteInfo(smoothHz, cfg.a4Hz || 440);
      cfg.onReading({
        freqHz: smoothHz,
        rms: res.rms,
        clarity: res.clarity,
        noteName: info.noteName,
        centsFrom12Tet: info.centsFrom12Tet,
        engine: this.engine
      });
    };

    const wl = await attachLowLatencyWorklet(ctx, {
      sourceNode: analysisSource,
      bufferSize: 4096,
      hopSize: 1024,
      onFrame: ({ samples, rms }) => processFrame(samples, rms)
    });

    this.workletHandle = wl;
    this.engine = wl.engine || 'analyser';
    cfg.onStatus?.(this.engine);

    if (this.engine !== 'audioworklet') {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analysisSource.connect(analyser);
      this.analyser = analyser;
      const buf = new Float32Array(analyser.fftSize);
      const tick = () => {
        if (!this.active) return;
        analyser.getFloatTimeDomainData(buf);
        processFrame(buf);
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    return { ok: true, engine: this.engine };
  }

  stop() {
    this.active = false;
    this.engine = 'idle';
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    try { this.workletHandle?.dispose?.(); } catch {}
    this.workletHandle = null;
    try { this.analyser?.disconnect?.(); } catch {}
    this.analyser = null;
    this.analysisSource = null;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      this.stream = null;
    }
    if (this.ctx) {
      try { this.ctx.close(); } catch {}
      this.ctx = null;
    }
    this.recentHz = [];
  }
}
