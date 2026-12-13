// @ts-check
/**
 * modalDroneEngine.js — Gerador de Drone Modal Continuo (Tonica + Quinta)
 * para pratica de escala, Maqam e batimentos em Hz (Sayr MicroLab v1.2.0).
 */

export class ModalDroneEngine {
  constructor() {
    this.playing = false;
    this.rootHz = 261.63;
    this.fifthHz = 392.0;
    this.gainLevel = 0.14;
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {GainNode | null} */
    this.masterGain = null;
    /** @type {OscillatorNode[]} */
    this.oscs = [];
  }

  start(cfg) {
    this.stop();
    const Ctx = typeof window !== 'undefined'
      ? (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)
      : null;
    if (!Ctx) {
      this.playing = true;
      return true;
    }

    try {
      const ctx = new Ctx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const master = ctx.createGain();
      const vol = Math.max(0.01, Math.min(0.45, Number(cfg?.gainLevel ?? this.gainLevel)));
      this.gainLevel = vol;
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.08);
      master.connect(ctx.destination);

      const rHz = Math.max(40, Math.min(1800, Number(cfg?.rootHz) || 261.63));
      const fHz = Math.max(40, Math.min(2400, Number(cfg?.fifthHz) || (rHz * 1.5)));
      this.rootHz = rHz;
      this.fifthHz = fHz;

      const makeVoice = (hz, type) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(hz, ctx.currentTime);
        osc.connect(master);
        osc.start();
        return osc;
      };

      this.ctx = ctx;
      this.masterGain = master;
      this.oscs = [
        makeVoice(rHz, 'triangle'),
        makeVoice(rHz * 0.5, 'sine'),
        makeVoice(fHz, 'sine')
      ];
      this.playing = true;
      return true;
    } catch {
      this.playing = false;
      return false;
    }
  }

  updateFrequencies(rootHz, fifthHz) {
    if (!this.playing || !this.ctx || !this.oscs.length) return;
    const now = this.ctx.currentTime;
    const rHz = Math.max(40, Math.min(1800, Number(rootHz) || this.rootHz));
    const fHz = Math.max(40, Math.min(2400, Number(fifthHz) || this.fifthHz));
    this.rootHz = rHz;
    this.fifthHz = fHz;
    if (this.oscs[0]) this.oscs[0].frequency.setTargetAtTime(rHz, now, 0.04);
    if (this.oscs[1]) this.oscs[1].frequency.setTargetAtTime(rHz * 0.5, now, 0.04);
    if (this.oscs[2]) this.oscs[2].frequency.setTargetAtTime(fHz, now, 0.04);
  }

  stop() {
    this.playing = false;
    for (const osc of this.oscs) {
      try { osc.stop(); } catch {}
      try { osc.disconnect(); } catch {}
    }
    this.oscs = [];
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch {}
      this.masterGain = null;
    }
    if (this.ctx) {
      try { this.ctx.close(); } catch {}
      this.ctx = null;
    }
  }
}
