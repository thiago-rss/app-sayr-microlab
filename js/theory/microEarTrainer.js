// @ts-check
/**
 * microEarTrainer.js — Treinador Auditivo Microtonal (Sayr MicroLab v0.4.0)
 * Gera desafios de discriminacao de tercas (5/4 vs 12-TET vs Pitagorica vs Neutra),
 * quintas (3/2 vs Meantone vs Lobo) e intervalos microtonais (50c, 150c, 7/4).
 */

export const EAR_DRILL_CATEGORIES = Object.freeze([
  { id: 'thirds', labelKey: 'earCatThirds' },
  { id: 'fifths', labelKey: 'earCatFifths' },
  { id: 'micro',  labelKey: 'earCatMicro' },
  { id: 'all',    labelKey: 'earCatAll' }
]);

export const EAR_INTERVAL_POOL = Object.freeze([
  {
    id: 'just_m3',
    category: 'thirds',
    cents: 386.31,
    ratio: '5/4',
    labels: {
      pt: 'Terça Maior Justa (5/4 · 386.3c)',
      en: 'Just Major Third (5/4 · 386.3c)',
      es: 'Tercera Mayor Justa (5/4 · 386.3c)',
      fr: 'Tierce Majeure Pure (5/4 · 386.3c)',
      ar: 'ثالثة كبرى نقية (5/4 · 386.3c)',
      tr: 'Saf Büyük Üçlü (5/4 · 386.3c)'
    }
  },
  {
    id: 'eq_m3',
    category: 'thirds',
    cents: 400.0,
    ratio: '12-TET',
    labels: {
      pt: 'Terça Maior 12-TET (400.0c)',
      en: '12-TET Major Third (400.0c)',
      es: 'Tercera Mayor 12-TET (400.0c)',
      fr: 'Tierce Majeure 12-TET (400.0c)',
      ar: 'ثالثة كبرى 12-TET (400.0c)',
      tr: '12-TET Büyük Üçlü (400.0c)'
    }
  },
  {
    id: 'pyth_m3',
    category: 'thirds',
    cents: 407.82,
    ratio: '81/64',
    labels: {
      pt: 'Terça Pitagórica (81/64 · 407.8c)',
      en: 'Pythagorean Third (81/64 · 407.8c)',
      es: 'Tercera Pitagórica (81/64 · 407.8c)',
      fr: 'Tierce Pythagoricienne (81/64 · 407.8c)',
      ar: 'ثالثة فيثاغورية (81/64 · 407.8c)',
      tr: 'Pisagor Üçlüsü (81/64 · 407.8c)'
    }
  },
  {
    id: 'neutral_3',
    category: 'thirds',
    cents: 350.0,
    ratio: 'Rast 3n',
    labels: {
      pt: 'Terça Neutra / Sikah (350.0c)',
      en: 'Neutral Third / Sikah (350.0c)',
      es: 'Tercera Neutra / Sikah (350.0c)',
      fr: 'Tierce Neutre / Sikah (350.0c)',
      ar: 'ثالثة محايدة / سيكاه (350.0c)',
      tr: 'Nötr Üçlü / Segâh (350.0c)'
    }
  },
  {
    id: 'pure_5th',
    category: 'fifths',
    cents: 701.96,
    ratio: '3/2',
    labels: {
      pt: 'Quinta Justa Pura (3/2 · 702.0c)',
      en: 'Pure Just Fifth (3/2 · 702.0c)',
      es: 'Quinta Justa Pura (3/2 · 702.0c)',
      fr: 'Quinte Pure (3/2 · 702.0c)',
      ar: 'خامسة نقية (3/2 · 702.0c)',
      tr: 'Saf Beşli (3/2 · 702.0c)'
    }
  },
  {
    id: 'meantone_5th',
    category: 'fifths',
    cents: 696.58,
    ratio: '1/4-Coma',
    labels: {
      pt: 'Quinta Meantone 1/4-Coma (696.6c)',
      en: '1/4-Comma Meantone Fifth (696.6c)',
      es: 'Quinta Mesotónica 1/4-Coma (696.6c)',
      fr: 'Quinte Mésotonique 1/4-Comma (696.6c)',
      ar: 'خامسة ميزوتونيك (696.6c)',
      tr: '1/4-Koma Meantone Beşlisi (696.6c)'
    }
  },
  {
    id: 'wolf_5th',
    category: 'fifths',
    cents: 737.64,
    ratio: 'Wolf',
    labels: {
      pt: 'Quinta do Lobo Meantone (737.6c)',
      en: 'Meantone Wolf Fifth (737.6c)',
      es: 'Quinta del Lobo Mesotónica (737.6c)',
      fr: 'Quinte du Loup (737.6c)',
      ar: 'خامسة الذئب (737.6c)',
      tr: 'Kurt Beşlisi (737.6c)'
    }
  },
  {
    id: 'quarter_tone',
    category: 'micro',
    cents: 50.0,
    ratio: '1/4-Tone',
    labels: {
      pt: 'Quarto de Tom (50.0c)',
      en: 'Quarter-Tone (50.0c)',
      es: 'Cuarto de Tono (50.0c)',
      fr: 'Quart de Ton (50.0c)',
      ar: 'ربع تون (50.0c)',
      tr: 'Çeyrek Ton (50.0c)'
    }
  },
  {
    id: 'semitone_12',
    category: 'micro',
    cents: 100.0,
    ratio: '12-TET 1st',
    labels: {
      pt: 'Semitom 12-TET (100.0c)',
      en: '12-TET Semitone (100.0c)',
      es: 'Semitono 12-TET (100.0c)',
      fr: 'Demi-Ton 12-TET (100.0c)',
      ar: 'نصف تون 12-TET (100.0c)',
      tr: '12-TET Yarım Ton (100.0c)'
    }
  },
  {
    id: 'three_quarter_tone',
    category: 'micro',
    cents: 150.0,
    ratio: '3/4-Tone',
    labels: {
      pt: 'Segunda Neutra / 3/4 Tom (150.0c)',
      en: 'Neutral Second / 3/4-Tone (150.0c)',
      es: 'Segunda Neutra / 3/4 Tono (150.0c)',
      fr: 'Seconde Neutre / 3/4 Ton (150.0c)',
      ar: 'ثانية محايدة / ثلاث أرباع تون (150.0c)',
      tr: 'Nötr İkili / 3/4 Ton (150.0c)'
    }
  },
  {
    id: 'harmonic_7th',
    category: 'micro',
    cents: 968.83,
    ratio: '7/4',
    labels: {
      pt: 'Sétima Harmônica Pura (7/4 · 968.8c)',
      en: 'Pure Harmonic Seventh (7/4 · 968.8c)',
      es: 'Séptima Armónica Pura (7/4 · 968.8c)',
      fr: 'Septième Harmonique Pure (7/4 · 968.8c)',
      ar: 'سابعة توافقية نقية (7/4 · 968.8c)',
      tr: 'Saf Armonik Yedili (7/4 · 968.8c)'
    }
  }
]);

export function getEarItemLabel(item, lang) {
  return item?.labels?.[lang] || item?.labels?.en || item?.id || '';
}

function shuffleWithRng(arr, rng) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Gera uma pergunta auditiva microtonal com 3 ou 4 opcoes.
 * @param {{ category?: string, rootHz?: number, rng?: () => number, prevTargetId?: string, forcedTargetId?: string }} [opts]
 */
export function createEarQuestion(opts = {}) {
  const category = opts.category || 'thirds';
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const baseHz = Math.max(130, Math.min(523.25, Number(opts.rootHz) || 261.6256));

  const pool = category === 'all'
    ? [...EAR_INTERVAL_POOL]
    : EAR_INTERVAL_POOL.filter((item) => item.category === category);

  const effectivePool = pool.length >= 2 ? pool : [...EAR_INTERVAL_POOL];
  const candidates = effectivePool.length > 1 && opts.prevTargetId
    ? effectivePool.filter((i) => i.id !== opts.prevTargetId)
    : effectivePool;

  const forced = opts.forcedTargetId ? effectivePool.find((i) => i.id === opts.forcedTargetId) : null;
  const target = forced || candidates[Math.floor(rng() * candidates.length)] || effectivePool[0];
  const distractors = shuffleWithRng(effectivePool.filter((i) => i.id !== target.id), rng).slice(0, 3);
  const options = shuffleWithRng([target, ...distractors], rng);
  const targetHz = Number((baseHz * Math.pow(2, target.cents / 1200)).toFixed(3));

  return {
    category,
    baseHz: Number(baseHz.toFixed(3)),
    targetHz,
    target,
    options,
    answered: false,
    chosenId: ''
  };
}

/**
 * Avalia a resposta do usuario e atualiza o placar acumulado.
 * @param {ReturnType<typeof createEarQuestion>} question
 * @param {string} chosenId
 * @param {{ total: number, correctCount: number, streak: number, bestStreak: number }} stats
 */
export function evaluateEarAnswer(question, chosenId, stats) {
  const prev = stats || { total: 0, correctCount: 0, streak: 0, bestStreak: 0 };
  const correct = Boolean(question && chosenId === question.target.id);
  const total = prev.total + 1;
  const correctCount = prev.correctCount + (correct ? 1 : 0);
  const streak = correct ? prev.streak + 1 : 0;
  const bestStreak = Math.max(prev.bestStreak || 0, streak);
  const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return {
    correct,
    expected: question.target,
    chosen: question.options.find((o) => o.id === chosenId) || null,
    stats: { total, correctCount, streak, bestStreak, accuracyPct }
  };
}
