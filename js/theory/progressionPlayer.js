// @ts-check
/**
 * progressionPlayer.js — Reprodutor de Progressoes A/B em Loop (Sayr MicroLab v0.4.0)
 * Permite ouvir cadencias historicas e modais enquanto alterna temperamentos ou A/B ao vivo.
 */

export const PROGRESSION_PRESETS = Object.freeze([
  {
    id: 'baroque_cadence',
    defaultBpm: 72,
    names: {
      pt: 'Cadência Barroca (I - IV - V - I)',
      en: 'Baroque Cadence (I - IV - V - I)',
      es: 'Cadencia Barroca (I - IV - V - I)',
      fr: 'Cadence Baroque (I - IV - V - I)',
      ar: 'قفلة باروكية (I - IV - V - I)',
      tr: 'Barok Kadans (I - IV - V - I)'
    },
    steps: [
      { label: 'I (Tonic)', offsets: [0, 4, 7] },
      { label: 'IV (Subdom)', offsets: [5, 9, 12] },
      { label: 'V (Dom)', offsets: [-5, -1, 2, 7] },
      { label: 'I (Resolve)', offsets: [0, 4, 7, 12] }
    ]
  },
  {
    id: 'circle_fifths_walk',
    defaultBpm: 76,
    names: {
      pt: 'Passeio pelo Círculo de Quintas',
      en: 'Circle of Fifths Walk',
      es: 'Recorrido por el Círculo de Quintas',
      fr: 'Parcours du Cycle des Quintes',
      ar: 'جولة دائرة الخامسات',
      tr: 'Beşliler Çemberi Yürüyüşü'
    },
    steps: [
      { label: 'I (C)', offsets: [0, 4, 7] },
      { label: 'V (G)', offsets: [7, 11, 14] },
      { label: 'II (D)', offsets: [2, 6, 9] },
      { label: 'VI (A)', offsets: [9, 13, 16] },
      { label: 'IV (F)', offsets: [5, 9, 12] },
      { label: 'I (C)', offsets: [0, 4, 7] }
    ]
  },
  {
    id: 'wolf_contrast',
    defaultBpm: 64,
    names: {
      pt: 'Contraste: Pura vs. Quinta do Lobo',
      en: 'Contrast: Pure Triad vs. Wolf Fifth',
      es: 'Contraste: Pura vs. Quinta del Lobo',
      fr: 'Contraste : Pur vs. Quinte du Loup',
      ar: 'تباين: نقي مقابل خامسة الذئب',
      tr: 'Karşıtlık: Saf Akor vs. Kurt Beşlisi'
    },
    steps: [
      { label: 'I Pure (C-E-G)', offsets: [0, 4, 7] },
      { label: 'Wolf (G#-Eb)', offsets: [-4, 3] },
      { label: 'V (G-B-D)', offsets: [-5, -1, 2] },
      { label: 'I Pure (C-E-G)', offsets: [0, 4, 7] }
    ]
  },
  {
    id: 'maqam_rast_sayr',
    defaultBpm: 88,
    names: {
      pt: 'Sayr de Maqam Rast (Melódico)',
      en: 'Maqam Rast Sayr (Melodic)',
      es: 'Sayr de Maqam Rast (Melódico)',
      fr: 'Sayr de Maqam Rast (Mélodique)',
      ar: 'سير مقام الراست (لحني)',
      tr: 'Rast Makamı Seyri (Melodik)'
    },
    steps: [
      { label: 'Rast (1)', offsets: [0] },
      { label: 'Dukah (2)', offsets: [0, 2] },
      { label: 'Sikah (3n)', offsets: [0, 4] },
      { label: 'Jaharkah (4)', offsets: [0, 5] },
      { label: 'Nawa (5)', offsets: [0, 7] },
      { label: 'Sikah (3n)', offsets: [0, 4] },
      { label: 'Dukah (2)', offsets: [0, 2] },
      { label: 'Qafla (1)', offsets: [0, 7] }
    ]
  },
  {
    id: 'harmonic_seventh',
    defaultBpm: 68,
    names: {
      pt: 'Cadência 7ª Harmônica (4:5:6:7)',
      en: 'Harmonic Seventh Cadence (4:5:6:7)',
      es: 'Cadencia 7ª Armónica (4:5:6:7)',
      fr: 'Cadence 7e Harmonique (4:5:6:7)',
      ar: 'قفلة السابعة التوافقية (4:5:6:7)',
      tr: 'Armonik Yedili Kadansı (4:5:6:7)'
    },
    steps: [
      { label: 'I7 (4:5:6:7)', offsets: [0, 4, 7, 10] },
      { label: 'IV (F-A-C)', offsets: [5, 9, 12] },
      { label: 'V7 (G7)', offsets: [-5, -1, 2, 5] },
      { label: 'I (C-E-G)', offsets: [0, 4, 7] }
    ]
  }
]);

export function clampProgressionBpm(bpm) {
  const n = Math.round(Number(bpm) || 76);
  return Math.max(44, Math.min(160, n));
}

export function bpmToStepMs(bpm) {
  const safeBpm = clampProgressionBpm(bpm);
  return Math.round((60000 / safeBpm) * 2);
}

export function getProgressionById(id) {
  return PROGRESSION_PRESETS.find((p) => p.id === id) || PROGRESSION_PRESETS[0];
}

export function getProgressionLabel(id, lang) {
  const p = getProgressionById(id);
  return p.names[lang] || p.names.en;
}

export function resolveStepMidis(step, rootPc, baseMidi = 60) {
  const root = baseMidi + (((Math.round(Number(rootPc) || 0) % 12) + 12) % 12);
  return (step?.offsets || []).map((off) => Math.max(24, Math.min(108, root + off)));
}

export class ProgressionLoopPlayer {
  constructor() {
    this.playing = false;
    this.presetId = PROGRESSION_PRESETS[0].id;
    this.bpm = PROGRESSION_PRESETS[0].defaultBpm;
    this.stepIndex = 0;
    /** @type {ReturnType<typeof setInterval> | null} */
    this.timer = null;
    /** @type {((info: { presetId: string, stepIndex: number, stepCount: number, label: string, offsets: number[] }) => void) | null} */
    this.onStep = null;
    /** @type {(() => void) | null} */
    this.onStop = null;
  }

  start(cfg) {
    this.stop(true);
    const preset = getProgressionById(cfg.presetId || this.presetId);
    this.presetId = preset.id;
    this.bpm = clampProgressionBpm(cfg.bpm ?? this.bpm);
    this.onStep = cfg.onStep;
    this.onStop = cfg.onStop || null;
    this.stepIndex = 0;
    this.playing = true;

    const emitCurrent = () => {
      if (!this.playing) return;
      const curPreset = getProgressionById(this.presetId);
      const idx = this.stepIndex % curPreset.steps.length;
      const st = curPreset.steps[idx];
      this.onStep?.({
        presetId: curPreset.id,
        stepIndex: idx,
        stepCount: curPreset.steps.length,
        label: st.label,
        offsets: st.offsets
      });
      this.stepIndex = (idx + 1) % curPreset.steps.length;
    };

    emitCurrent();
    this.timer = setInterval(emitCurrent, bpmToStepMs(this.bpm));
  }

  setBpm(bpm) {
    this.bpm = clampProgressionBpm(bpm);
    if (this.playing && this.onStep) {
      if (this.timer) clearInterval(this.timer);
      const emitNext = () => {
        if (!this.playing) return;
        const curPreset = getProgressionById(this.presetId);
        const idx = this.stepIndex % curPreset.steps.length;
        const st = curPreset.steps[idx];
        this.onStep?.({
          presetId: curPreset.id,
          stepIndex: idx,
          stepCount: curPreset.steps.length,
          label: st.label,
          offsets: st.offsets
        });
        this.stepIndex = (idx + 1) % curPreset.steps.length;
      };
      this.timer = setInterval(emitNext, bpmToStepMs(this.bpm));
    }
  }

  stop(silent = false) {
    const wasPlaying = this.playing;
    this.playing = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (wasPlaying && !silent) {
      this.onStop?.();
    }
  }
}
