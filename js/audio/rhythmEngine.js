// @ts-check
/**
 * rhythmEngine.js — Motor Ritmico Lookahead Web Audio da Suite Sayr (Sayr MicroLab v3.3.0)
 */
import { createSampleAccurateClock } from './workletClockBridge.js';

export const RHYTHM_PATTERNS = Object.freeze([
  Object.freeze({ id: 'meter_4_4', labelPt: '4/4 (Pulso Padrao)', labelEn: '4/4 (Standard Pulse)', steps: ['D', 'T', 'T', 'T'], subDiv: 1 }),
  Object.freeze({ id: 'meter_3_4', labelPt: '3/4 (Valsa / Ternario)', labelEn: '3/4 (Triple)', steps: ['D', 'T', 'T'], subDiv: 1 }),
  Object.freeze({ id: 'meter_2_4', labelPt: '2/4 (Binario)', labelEn: '2/4 (Duple)', steps: ['D', 'T'], subDiv: 1 }),
  Object.freeze({ id: 'meter_6_8', labelPt: '6/8 (Composto)', labelEn: '6/8 (Compound)', steps: ['D', 'K', 'K', 'T', 'K', 'K'], subDiv: 2 }),
  Object.freeze({ id: 'iqa_maqsum', labelPt: 'Maqsum (4/4 Arabe)', labelEn: 'Maqsum (4/4 Arabic)', steps: ['D', 'T', '-', 'T', 'D', '-', 'T', '-'], subDiv: 2 }),
  Object.freeze({ id: 'iqa_baladi', labelPt: 'Baladi (4/4)', labelEn: 'Baladi (4/4)', steps: ['D', 'D', '-', 'T', 'D', '-', 'T', '-'], subDiv: 2 }),
  Object.freeze({ id: 'iqa_samai', labelPt: 'Samai Thaqil (10/8)', labelEn: 'Samai Thaqil (10/8)', steps: ['D', '-', '-', 'T', '-', 'D', 'D', 'T', '-', '-'], subDiv: 2 })
]);

export function getRhythmPatternById(id) {
  return RHYTHM_PATTERNS.find((p) => p.id === id) || RHYTHM_PATTERNS[0];
}

export class MicroRhythmEngine {
  constructor(opts) {
    this.getContext = opts.getContext;
    this.getVolume = opts.getVolume || (() => 0.85);
    this.onBeat = opts.onBeat || (() => {});
    this.bpm = 120;
    this.patternId = 'meter_4_4';
    this.isPlaying = false;
    this.stepIdx = 0;
    this._clock = null;
    this._noiseBuf = null;
    this._tapTimes = [];
  }

  getPattern() {
    return getRhythmPatternById(this.patternId);
  }

  setBpm(bpm) {
    this.bpm = Math.max(40, Math.min(220, Math.round(Number(bpm) || 120)));
    if (this._clock) this._clock.setBpm(this.bpm);
    return this.bpm;
  }

  setPattern(id) {
    this.patternId = getRhythmPatternById(id).id;
    this.stepIdx = 0;
    if (this._clock) this._clock.setSubdivision(this.getPattern().subDiv || 1);
    return this.patternId;
  }

  tap(nowMs = Date.now()) {
    const last = this._tapTimes[this._tapTimes.length - 1] || 0;
    if (nowMs - last > 2400) this._tapTimes = [];
    this._tapTimes.push(nowMs);
    if (this._tapTimes.length > 6) this._tapTimes.shift();
    if (this._tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < this._tapTimes.length; i += 1) sum += this._tapTimes[i] - this._tapTimes[i - 1];
      const avg = sum / (this._tapTimes.length - 1);
      if (avg > 150) this.setBpm(60000 / avg);
    }
    return this.bpm;
  }

  _ensureNoise(ctx) {
    if (this._noiseBuf && this._noiseBuf.sampleRate === ctx.sampleRate) return this._noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.08);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  _scheduleStroke(ctx, stroke, time) {
    if (stroke === '-') return;
    const vol = Math.max(0.05, Math.min(1, Number(this.getVolume()) || 0.85));
    try {
      if (stroke === 'D') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(148, time);
        osc.frequency.exponentialRampToValueAtTime(62, time + 0.14);
        gain.gain.setValueAtTime(vol * 0.42, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.17);
      } else {
        const src = ctx.createBufferSource();
        src.buffer = this._ensureNoise(ctx);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(stroke === 'T' ? 1650 : 2600, time);
        filter.Q.setValueAtTime(stroke === 'T' ? 2.4 : 3.5, time);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(vol * (stroke === 'T' ? 0.28 : 0.14), time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + (stroke === 'T' ? 0.07 : 0.045));
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(time);
        src.stop(time + 0.08);
      }
    } catch {}
  }

  _onClockTick(ctx, audioTime) {
    if (!this.isPlaying || !ctx || ctx.state !== 'running') return;
    const pat = this.getPattern();
    const t = Math.max(ctx.currentTime, Number.isFinite(audioTime) ? audioTime : ctx.currentTime);
    const idx = this.stepIdx % pat.steps.length;
    const stroke = pat.steps[idx];
    this._scheduleStroke(ctx, stroke, t);
    const delayMs = Math.max(0, Math.round((t - ctx.currentTime) * 1000));
    setTimeout(() => {
      if (this.isPlaying) this.onBeat(idx, pat.steps.length, stroke);
    }, delayMs);
    this.stepIdx = (idx + 1) % pat.steps.length;
  }

  start() {
    this.stop();
    const ctx = this.getContext();
    this.isPlaying = true;
    this.stepIdx = 0;
    const pat = this.getPattern();
    this._clock = createSampleAccurateClock(ctx, {
      bpm: this.bpm,
      subdivision: pat.subDiv || 1,
      onTick: ({ audioTime }) => this._onClockTick(ctx, audioTime)
    });
    this._clock.start();
  }

  stop() {
    this.isPlaying = false;
    if (this._clock) {
      this._clock.dispose();
      this._clock = null;
    }
    this.stepIdx = 0;
    const pat = this.getPattern();
    this.onBeat(-1, pat.steps.length, '-');
  }

  toggle() {
    if (this.isPlaying) this.stop();
    else this.start();
    return this.isPlaying;
  }
}
