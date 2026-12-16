// @ts-check
/**
 * theoryCurriculumAndGlossary.js — Curriculo de Teoria & Microtonalidade (15 Licoes) + Glossario (16 Verbetes)
 * Sayr MicroLab v4.9.0 · Zero dependencias, persistencia local segura.
 */
export const CURRICULUM_PROGRESS_KEY = 'sayr_microlab_v4_curriculum_done';

export const CURRICULUM_CHAPTERS = Object.freeze([
  Object.freeze({
    id: 'ch_acoustics',
    num: 'I',
    titlePt: 'Acustica, Serie Harmonica & Batimentos',
    titleEn: 'Acoustics, Harmonic Series & Beating',
    lessons: Object.freeze([
      Object.freeze({
        id: 'cur_h_series',
        titlePt: '1.1 A Serie Harmonica (1o ao 16o)',
        titleEn: '1.1 The Harmonic Series (1st to 16th)',
        summaryPt: 'Ouca como oitava (2/1), quinta (3/2), terca (5/4) e setima harmonica (7/4) nascem da fisica de uma unica corda vibrante.',
        summaryEn: 'Hear how octave (2/1), fifth (3/2), major third (5/4) and harmonic seventh (7/4) emerge from a single vibrating string.',
        preset: { temperamentId: 'just_5limit', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'harmonics', demoMidis: [48, 55, 60, 64] }
      }),
      Object.freeze({
        id: 'cur_beating',
        titlePt: '1.2 Batimentos Acusticos (Hz) na Triade',
        titleEn: '1.2 Acoustic Beating (Hz) in the Triad',
        summaryPt: 'Compare uma triade pura 4:5:6 (batimento proximo de 0 Hz) com o 12-TET usando a Matriz de Batimentos e o botao A/B.',
        summaryEn: 'Compare a pure 4:5:6 triad (~0 Hz beating) against 12-TET using the Beating Matrix and the A/B switch.',
        preset: { temperamentId: 'just_5limit', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'astrolabe', demoMidis: [60, 64, 67] }
      }),
      Object.freeze({
        id: 'cur_plomp',
        titlePt: '1.3 Curva de Consonancia Plomp–Levelt',
        titleEn: '1.3 Plomp–Levelt Consonance Curve',
        summaryPt: 'Explore os vales de consonancia sensorial no grafico e perceba como o timbre altera a rugosidade entre parciais.',
        summaryEn: 'Explore sensory consonance valleys on the roughness curve and hear how timbre shapes partial interaction.',
        preset: { temperamentId: 'meantone_quarter', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'dissonance', demoMidis: [60, 67] }
      })
    ])
  }),
  Object.freeze({
    id: 'ch_temperaments',
    num: 'II',
    titlePt: 'Temperamentos Historicos & Comas',
    titleEn: 'Historical Temperaments & Commas',
    lessons: Object.freeze([
      Object.freeze({
        id: 'cur_pyth',
        titlePt: '2.1 Pitagorico & a Coma Pitagorica',
        titleEn: '2.1 Pythagorean & the Pythagorean Comma',
        summaryPt: 'Empilhe quintas puras 3/2 e observe as tercas maiores brilhantes (407.8c) e o fechamento imperfeito do circulo.',
        summaryEn: 'Stack pure 3/2 fifths and inspect bright 407.8c major thirds alongside the circle closure gap.',
        preset: { temperamentId: 'pythagorean', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'fifths', demoMidis: [60, 67, 74] }
      }),
      Object.freeze({
        id: 'cur_meantone',
        titlePt: '2.2 Meantone 1/4-Coma & Quinta do Lobo',
        titleEn: '2.2 1/4-Comma Meantone & Wolf Fifth',
        summaryPt: 'O temperamento da Renascenca sacrifica 1/4 de coma por quinta para obter tercas 5/4 puras, concentrando o desvio na Quinta do Lobo.',
        summaryEn: 'Renaissance tuning narrows fifths by 1/4 comma for pure 5/4 thirds, concentrating error in the Wolf Fifth.',
        preset: { temperamentId: 'meantone_quarter', rootPc: 0, scaleId: 'major', pillar: 'dossier', subTab: 'overview', demoMidis: [56, 63] }
      }),
      Object.freeze({
        id: 'cur_werck',
        titlePt: '2.3 Werckmeister III — Cor das Tonalidades',
        titleEn: '2.3 Werckmeister III — Key Color',
        summaryPt: 'Descubra como os temperamentos bem-temperados do Barroco eliminaram o Lobo mantendo cores distintas entre C Maior e F# Maior.',
        summaryEn: 'Discover how Baroque well-temperaments tamed the Wolf while preserving distinct colors between C Major and F# Major.',
        preset: { temperamentId: 'werckmeister_iii', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'comparator', demoMidis: [60, 64, 67, 72] }
      })
    ])
  }),
  Object.freeze({
    id: 'ch_harmony',
    num: 'III',
    titlePt: 'Harmonia Modal, Voicings & Modulacao',
    titleEn: 'Modal Harmony, Voicings & Modulation',
    lessons: Object.freeze([
      Object.freeze({
        id: 'cur_field',
        titlePt: '3.1 Campo Harmonico & Qualidade das Tercas',
        titleEn: '3.1 Harmonic Field & Third Quality',
        summaryPt: 'Audite os 7 acordes gerados pelo modo ativo e observe na tabela a afinacao real de cada terca e quinta.',
        summaryEn: 'Audition all 7 diatonic chords of the active mode and inspect the real cents of each 3rd and 5th.',
        preset: { temperamentId: 'meantone_quarter', rootPc: 0, scaleId: 'major', pillar: 'dossier', subTab: 'overview', demoMidis: [48, 52, 55] }
      }),
      Object.freeze({
        id: 'cur_voicings',
        titlePt: '3.2 Inversoes, Drop-2 & Rugosidade Acustica',
        titleEn: '3.2 Inversions, Drop-2 & Acoustic Roughness',
        summaryPt: 'Compare Posicao Fundamental, 1a/2a Inversoes e Drop-2 no Construtor de Acordes medindo a queda de batimentos em registros abertos.',
        summaryEn: 'Compare Root, 1st/2nd inversions and Drop-2 voicings in the Chord Builder watching beating drop in open registers.',
        preset: { temperamentId: 'just_5limit', rootPc: 0, scaleId: 'major', pillar: 'dossier', subTab: 'chords', demoMidis: [48, 55, 64, 71] }
      }),
      Object.freeze({
        id: 'cur_radar',
        titlePt: '3.3 Radar de Modulacao & Notas Pivo',
        titleEn: '3.3 Modulation Radar & Pivot Notes',
        summaryPt: 'Visualize destinos de alta afinidade (relativos, quintas e emprestimo modal) e module usando notas pivo comuns.',
        summaryEn: 'Visualize high-affinity destinations (relatives, fifths, modal interchange) and modulate via shared pivot tones.',
        preset: { temperamentId: 'equal_12tet', rootPc: 2, scaleId: 'dorian', pillar: 'dossier', subTab: 'radar', demoMidis: [50, 53, 57, 60] }
      })
    ])
  }),
  Object.freeze({
    id: 'ch_maqam',
    num: 'IV',
    titlePt: 'Maqam Arabe 24-TET & Microtonalidade',
    titleEn: 'Arabic Maqam 24-TET & Microtonality',
    lessons: Object.freeze([
      Object.freeze({
        id: 'cur_rast',
        titlePt: '4.1 Maqam Rast & a Terca Neutra (Sikah)',
        titleEn: '4.1 Maqam Rast & the Neutral Third (Sikah)',
        summaryPt: 'Ative o teclado 24-TET e a Grande Pauta com semi-bemois para explorar o Jins Rast (pentacorde: 1 - 2 - 3n - 4 - 5).',
        summaryEn: 'Activate the 24-TET keyboard and Grand Staff half-flats to explore Jins Rast (pentachord: 1 - 2 - 3n - 4 - 5).',
        preset: { temperamentId: 'arabic_24tet', rootPc: 0, scaleId: 'maqam_rast', showStaff: true, demoMidis: [60, 62, 64, 65, 67] }
      }),
      Object.freeze({
        id: 'cur_bayati',
        titlePt: '4.2 Maqam Bayati & a Segunda Neutra (3/4 Tom)',
        titleEn: '4.2 Maqam Bayati & the Neutral Second (3/4 Tone)',
        summaryPt: 'Experimente o intervalo de 150 cents entre D e E½b no teclado de quartos de tom e nas alavancas do Oriental Tuner.',
        summaryEn: 'Experience the 150-cent interval between D and E-half-flat on the quarter-tone keyboard and Oriental levers.',
        preset: { temperamentId: 'arabic_24tet', rootPc: 2, scaleId: 'maqam_bayati', showStaff: true, demoMidis: [62, 64, 65, 67, 69] }
      }),
      Object.freeze({
        id: 'cur_komas',
        titlePt: '4.3 24-TET vs. 53-TET (Komas Holdrianos)',
        titleEn: '4.3 24-TET vs. 53-TET (Holdrian Commas)',
        summaryPt: 'Use o Comparador A vs. B para traduzir desvios em cents para Komas Holdrianos da teoria otomana (22.64c/koma).',
        summaryEn: 'Use the A vs. B Comparator to translate cent offsets into Ottoman Holdrian Commas (22.64c/comma).',
        preset: { temperamentId: 'turkish_53tet', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'comparator', demoMidis: [60, 64, 67] }
      })
    ])
  }),
  Object.freeze({
    id: 'ch_xenharmonic',
    num: 'V',
    titlePt: 'Xenharmonia, EDOs & Teclado Isomorfico',
    titleEn: 'Xenharmony, EDOs & Isomorphic Keyboard',
    lessons: Object.freeze([
      Object.freeze({
        id: 'cur_32tet',
        titlePt: '5.1 Sistema 32-TET (37.5c por passo)',
        titleEn: '5.1 32-TET System (37.5c per step)',
        summaryPt: 'Explore o manual duplo de 32 notas/oitava e a adaptacao automatica do mapeamento continuo QWERTY.',
        summaryEn: 'Explore the 32-note/octave dual-row keyboard and automatic 4-row continuous QWERTY mapping.',
        preset: { temperamentId: 'edo_32tet', rootPc: 0, scaleId: 'major', demoMidis: [48, 55, 60] }
      }),
      Object.freeze({
        id: 'cur_31edo',
        titlePt: '5.2 31-EDO na Grade Isomorfica (Huygens)',
        titleEn: '5.2 31-EDO on Isomorphic Grid (Huygens)',
        summaryPt: '31-EDO aproxima Meantone 1/4-Coma e a setima septimal 7/4 fechando o circulo sem nenhuma Quinta do Lobo.',
        summaryEn: '31-EDO approximates 1/4-Comma Meantone and the septimal 7/4 seventh while closing the circle with zero Wolf Fifth.',
        preset: { customEdoN: 31, rootPc: 0, scaleId: 'major', demoMidis: [48, 52, 55] }
      }),
      Object.freeze({
        id: 'cur_tonnetz',
        titlePt: '5.3 Rede Justa 5-Limit (Tonnetz) & Scala .scl',
        titleEn: '5.3 5-Limit Just Tonnetz & Scala .scl',
        summaryPt: 'Navegue por triades justas 4:5:6 e 10:12:15 no Tonnetz e exporte sua propria afinacao em .scl/.kbm/.mid.',
        summaryEn: 'Navigate pure 4:5:6 and 10:12:15 triads on the Tonnetz and export your tuning as .scl/.kbm/.mid.',
        preset: { temperamentId: 'just_5limit', rootPc: 0, scaleId: 'major', pillar: 'acoustics', subTab: 'harmonics', demoMidis: [60, 64, 67] }
      })
    ])
  })
]);

export const ALL_CURRICULUM_LESSONS = Object.freeze(
  CURRICULUM_CHAPTERS.flatMap((ch) => ch.lessons.map((l) => Object.freeze({ ...l, chapterId: ch.id, chapterNum: ch.num })))
);

export const THEORY_GLOSSARY = Object.freeze([
  Object.freeze({ id: 'syntonic_comma', termPt: 'Coma Sintonica (81/80)', termEn: 'Syntonic Comma (81/80)', cat: 'Acustica', defPt: 'Diferenca de 21.51 cents entre a terca maior pitagorica (81/64) e a terca maior justa (5/4). Base do temperamento Meantone.', defEn: '21.51-cent gap between a Pythagorean major third (81/64) and a pure just third (5/4). Foundation of Meantone tuning.', preset: { temperamentId: 'meantone_quarter', demoMidis: [60, 64] } }),
  Object.freeze({ id: 'pyth_comma', termPt: 'Coma Pitagorica', termEn: 'Pythagorean Comma', cat: 'Acustica', defPt: 'Excesso de 23.46 cents ao empilhar 12 quintas puras (3/2)^12 em comparacao a 7 oitavas puras (2^7).', defEn: '23.46-cent excess when stacking twelve pure 3/2 fifths versus seven pure octaves.', preset: { temperamentId: 'pythagorean', demoMidis: [60, 67] } }),
  Object.freeze({ id: 'wolf_fifth', termPt: 'Quinta do Lobo (Wolf Fifth)', termEn: 'Wolf Fifth', cat: 'Temperamento', defPt: 'Quinta severamente desafinada (ex.: G#-Eb = 737.6c no Meantone 1/4) que absorve o erro acumulado para fechar a oitava.', defEn: 'Severely mistuned fifth (e.g. G#-Eb = 737.6c in 1/4-Comma Meantone) absorbing closure error.', preset: { temperamentId: 'meantone_quarter', demoMidis: [56, 63] } }),
  Object.freeze({ id: 'acoustic_beating', termPt: 'Batimento Acustico (Hz)', termEn: 'Acoustic Beating (Hz)', cat: 'Acustica', defPt: 'Oscilacao periodica de amplitude causada pela interferencia de duas frequencias proximas ou parciais ligeiramente desafinados.', defEn: 'Periodic amplitude pulsation caused by interference between slightly mistuned frequencies or harmonics.', preset: { temperamentId: 'equal_12tet', pillar: 'acoustics', subTab: 'astrolabe', demoMidis: [60, 64, 67] } }),
  Object.freeze({ id: 'plomp_levelt', termPt: 'Curva Plomp–Levelt', termEn: 'Plomp–Levelt Curve', cat: 'Acustica', defPt: 'Modelo psicoacustico de rugosidade sensorial entre parciais dentro da banda critica do ouvido humano (Sethares).', defEn: 'Psychoacoustic model of sensory roughness between partials within the human critical bandwidth.', preset: { temperamentId: 'just_5limit', pillar: 'acoustics', subTab: 'dissonance', demoMidis: [60, 67] } }),
  Object.freeze({ id: 'just_intonation', termPt: 'Entonacao Justa (JI)', termEn: 'Just Intonation (JI)', cat: 'Temperamento', defPt: 'Afinacao baseada em razoes de numeros inteiros pequenos (3/2, 5/4, 7/4) produzindo harmonicos alinhados e batimento nulo.', defEn: 'Tuning built from small whole-number frequency ratios (3/2, 5/4, 7/4) yielding aligned partials and zero beating.', preset: { temperamentId: 'just_5limit', demoMidis: [60, 64, 67] } }),
  Object.freeze({ id: 'meantone', termPt: 'Meantone 1/4-Coma', termEn: '1/4-Comma Meantone', cat: 'Temperamento', defPt: 'Temperamento renascentista com tercas maiores puras (5/4 = 386.3c) obtidas estreitando cada quinta em 5.38 cents.', defEn: 'Renaissance tuning yielding pure 5/4 major thirds (386.3c) by narrowing fifths by 5.38 cents.', preset: { temperamentId: 'meantone_quarter', demoMidis: [60, 64, 67] } }),
  Object.freeze({ id: 'well_temp', termPt: 'Bem-Temperado (Werckmeister)', termEn: 'Well-Temperament (Werckmeister)', cat: 'Temperamento', defPt: 'Sistema irregular barroco que permite tocar nas 24 tonalidades sem Quinta do Lobo, preservando nuances proprias de cada tom.', defEn: 'Irregular Baroque system allowing play in all 24 keys without a Wolf Fifth while preserving key color.', preset: { temperamentId: 'werckmeister_iii', demoMidis: [60, 64, 67] } }),
  Object.freeze({ id: 'holdrian_comma', termPt: 'Koma Holdriano (53-TET)', termEn: 'Holdrian Comma (53-TET)', cat: 'Maqam', defPt: 'Unidade da teoria otomana-turca igual a 1/53 da oitava (~22.64c): um tom maior equivale a 9 komas.', defEn: 'Ottoman-Turkish theory unit equal to 1/53 octave (~22.64c): a major whole tone equals 9 komas.', preset: { temperamentId: 'just_5limit', pillar: 'acoustics', subTab: 'comparator' } }),
  Object.freeze({ id: 'jins', termPt: 'Jins (Ajnas)', termEn: 'Jins (Ajnas)', cat: 'Maqam', defPt: 'Celula melodica de 3, 4 ou 5 notas (ex.: Jins Rast, Bayati, Hijaz) que forma os blocos construtivos dos Maqamat.', defEn: '3-, 4-, or 5-note melodic building block (e.g. Jins Rast, Bayati, Hijaz) forming Arabic Maqamat.', preset: { temperamentId: 'arabic_24tet', scaleId: 'maqam_rast', demoMidis: [60, 62, 64, 65] } }),
  Object.freeze({ id: 'maqam', termPt: 'Maqam', termEn: 'Maqam', cat: 'Maqam', defPt: 'Sistema modal melodico do Oriente Medio combinando escalas microtonais, ajnas, notas de enfase e percurso (Sayr).', defEn: 'Middle Eastern melodic modal system combining microtonal scales, ajnas, pivot tones and melodic path (Sayr).', preset: { temperamentId: 'arabic_24tet', scaleId: 'maqam_bayati', rootPc: 2, demoMidis: [62, 64, 65, 67] } }),
  Object.freeze({ id: 'sayr', termPt: 'Sayr (Percurso Melodico)', termEn: 'Sayr (Melodic Path)', cat: 'Maqam', defPt: 'Narrativa tradicional de desenvolvimento de um Maqam: abertura, modulacoes no Ghammaz e resolucao (Qafla) no Qarar.', defEn: 'Traditional melodic journey of a Maqam: opening, upper modulations at the Ghammaz and cadence (Qafla) to Qarar.', preset: { temperamentId: 'arabic_24tet', scaleId: 'maqam_rast', pillar: 'study', subTab: 'progressions' } }),
  Object.freeze({ id: 'qarar_ghammaz', termPt: 'Qarar & Ghammaz', termEn: 'Qarar & Ghammaz', cat: 'Maqam', defPt: 'Qarar e a tonica de repouso do Maqam; Ghammaz e o grau pivo (geralmente 4a ou 5a) onde se conectam novos Ajnas.', defEn: 'Qarar is the resting tonic of a Maqam; Ghammaz is the pivot degree (often 4th or 5th) bridging upper Ajnas.', preset: { temperamentId: 'arabic_24tet', scaleId: 'maqam_rast', pillar: 'dossier', subTab: 'radar' } }),
  Object.freeze({ id: 'edo_tet', termPt: 'N-EDO / N-TET', termEn: 'N-EDO / N-TET', cat: 'Xenharmonia', defPt: 'Divisao igual da oitava em N passos logaritmicos (ex.: 19-EDO, 24-TET, 31-EDO, 32-TET).', defEn: 'Equal Division of the Octave into N logarithmic steps (e.g. 19-EDO, 24-TET, 31-EDO, 32-TET).', preset: { temperamentId: 'edo_32tet' } }),
  Object.freeze({ id: 'isomorphic', termPt: 'Teclado Isomorfico', termEn: 'Isomorphic Keyboard', cat: 'Xenharmonia', defPt: 'Grade bidimensional (Wicki-Hayden / Harmonic Table) onde qualquer acorde ou escala mantem sempre o mesmo formato geometrico.', defEn: 'Two-dimensional grid (Wicki-Hayden / Harmonic Table) where every chord or scale keeps an invariant geometric shape.', preset: { customEdoN: 31 } }),
  Object.freeze({ id: 'tonnetz', termPt: 'Tonnetz (Rede Harmonica)', termEn: 'Tonnetz (Harmonic Lattice)', cat: 'Harmonia', defPt: 'Mapa geometrico de quintas puras (3/2) e tercas maiores (5/4) cujos triangulos representam triades maiores e menores justas.', defEn: 'Geometric lattice of pure fifths (3/2) and major thirds (5/4) whose triangles map pure major and minor triads.', preset: { temperamentId: 'just_5limit', pillar: 'acoustics', subTab: 'harmonics' } })
]);

export function loadCurriculumProgress() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CURRICULUM_PROGRESS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const valid = new Set(ALL_CURRICULUM_LESSONS.map((l) => l.id));
    return Array.isArray(parsed) ? Array.from(new Set(parsed.filter((id) => valid.has(id)))) : [];
  } catch {
    return [];
  }
}

export function saveCurriculumProgress(doneIds) {
  const valid = new Set(ALL_CURRICULUM_LESSONS.map((l) => l.id));
  const clean = Array.from(new Set((doneIds || []).filter((id) => valid.has(id))));
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(CURRICULUM_PROGRESS_KEY, JSON.stringify(clean)); } catch {}
  }
  return clean;
}

export function toggleCurriculumLessonDone(doneIds, lessonId) {
  const set = new Set(doneIds || []);
  if (set.has(lessonId)) set.delete(lessonId);
  else set.add(lessonId);
  return saveCurriculumProgress(Array.from(set));
}
