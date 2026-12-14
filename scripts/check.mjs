#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const jsFiles = [
  'js/main.js',
  'js/core/themes.js',
  'js/core/microI18n.js',
  'js/core/urlState.js',
  'js/core/computerKeyboard.js',
  'js/core/sayrSyncBridge.js',
  'js/core/sisterStudioLinks.js',
  'js/core/microManualContent.js',
  'js/security/securityGuard.js',
  'js/theory/scalaKbm.js',
  'js/theory/microExporters.js',
  'js/theory/listenSeeLessons.js',
  'js/theory/dissonanceAndFifths.js',
  'js/theory/progressionPlayer.js',
  'js/theory/microEarTrainer.js',
  'js/theory/hardwarePro.js',
  'js/theory/teacherAndSheets.js',
  'js/theory/studentSessionReport.js',
  'js/theory/edoAndRatiosGenerator.js',
  'js/theory/sessionPracticeLog.js',
  'js/theory/systemComparator.js',
  'js/theory/stageSetlist.js',
  'js/theory/phraseTrailDiagnostics.js',
  'js/theory/earSpacedReview.js',
  'js/theory/handsFreePedal.js',
  'js/theory/rhythmSpeedTools.js',
  'js/audio/audioSignalChain.js',
  'js/audio/instrumentAudioRegistry.js',
  'js/audio/midiMpeBridge.js',
  'js/audio/bleMidiBridge.js',
  'js/audio/workletPitchBridge.js',
  'js/audio/worklets/yinPitchWorklet.js',
  'js/audio/pianoSynthEngine.js',
  'js/audio/micTuningCapture.js',
  'js/audio/modalDroneEngine.js',
  'js/ui/keyboardRenderer.js',
  'js/ui/opticsView.js',
  'js/ui/commandPalette.js',
  'js/ui/acousticsLabView.js',
  'js/ui/printableSheetView.js',
  'js/ui/studioDiagnosticsView.js',
  'js/ui/systemComparatorView.js',
  'js/ui/stageSetlistView.js',
  'js/ui/phraseTrailView.js',
  'js/ui/earSrsView.js',
  'js/ui/handsFreePedalView.js',
  'js/ui/atelierCompartments.js',
  'js/ui/atelierIcons.js',
  'js/ui/capsuleView.js',
  'js/ui/bottomDockView.js',
  'js/ui/systemDossierView.js',
  'js/ui/audioCalibrationPanel.js',
  'js/audio/rhythmEngine.js',
  'js/theory/modalityCatalog.js',
  'js/core/themeGraphics.js',
  'js/ui/studioHelpModalView.js',
  'sw.js'
];

console.log('=== Sayr MicroLab v3.3.0 — Integrity Check ===');
for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), 'Arquivo ausente: ' + rel);
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
}
console.log('  ✓ Sintaxe ESM válida em ' + jsFiles.length + ' módulos');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert.ok(html.includes("script-src 'self'") && html.includes("object-src 'none'"), 'CSP estrita ausente');
console.log('  ✓ CSP estrita verificada em index.html');

const emojiRe = /\p{Extended_Pictographic}/u;
for (const rel of jsFiles) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!/\b(innerHTML|outerHTML)\s*=/.test(src), 'Sink XSS detectado em ' + rel);
  assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(src), 'eval/Function detectado em ' + rel);
  assert.ok(!emojiRe.test(src), 'Emoji detectado em ' + rel);
}
console.log('  ✓ Zero innerHTML/eval e Zero Emojis na suíte');

const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
for (const rel of ['index.html', 'manifest.json', 'assets/icon.svg', 'styles/micro.css', 'styles/atelier.css', ...jsFiles.filter((f) => f !== 'sw.js')]) {
  assert.ok(swSrc.includes('./' + rel), 'Asset ausente do sw.js: ' + rel);
  assert.ok(fs.existsSync(path.join(ROOT, rel)), 'Asset listado no sw.js não existe: ' + rel);
}
console.log('  ✓ Cobertura PWA 100% offline verificada no sw.js');

// Paridade 6 idiomas
const i18n = await import('file://' + path.join(ROOT, 'js/core/microI18n.js'));
const ptKeys = Object.keys(i18n.MICRO_I18N.pt).sort();
for (const lg of ['en', 'es', 'fr', 'ar', 'tr']) {
  assert.deepEqual(Object.keys(i18n.MICRO_I18N[lg]).sort(), ptKeys, 'Chaves divergentes em ' + lg);
}
console.log('  ✓ Paridade 100% nos 6 idiomas (PT/EN/ES/FR/AR/TR)');

// Temperamentos, .scl/.kbm, Batimentos e Railsback
const scala = await import('file://' + path.join(ROOT, 'js/theory/scalaKbm.js'));
const meantone = scala.buildMidiTuningTable({ temperamentId: 'meantone_quarter', a4Hz: 440, rootPc: 0 });
assert.ok(Math.abs(1200 * Math.log2(meantone[64].freqHz / meantone[60].freqHz) - 386.31) < 0.08);
const beatMeantone = scala.analyzeChordBeating([meantone[60].freqHz, meantone[64].freqHz, meantone[67].freqHz]);
const eq = scala.buildMidiTuningTable({ temperamentId: 'equal_12tet', a4Hz: 440, rootPc: 0 });
const beatEq = scala.analyzeChordBeating([eq[60].freqHz, eq[64].freqHz, eq[67].freqHz]);
assert.ok(beatMeantone.pairs[0].beatHz < beatEq.pairs[0].beatHz, '3ª maior Meantone deve bater menos que 12-TET');

const synthMod = await import('file://' + path.join(ROOT, 'js/audio/pianoSynthEngine.js'));
assert.equal(synthMod.PIANO_TIMBRES.length, 5);
assert.ok(Math.abs(synthMod.computeRailsbackCents(69)) < 0.05);
assert.ok(synthMod.computeRailsbackCents(108) > 10 && synthMod.computeRailsbackCents(21) < -10);

// URL #s=... round-trip + hash hostil
const urlMod = await import('file://' + path.join(ROOT, 'js/core/urlState.js'));
const hash = urlMod.encodeSessionHash({ entityId: 'bayati', rootPc: 2, temperamentId: 'werckmeister_iii', a4Hz: 432, lang: 'ar', themeId: 'fez_ivory', archId: 'editorial' });
const dec = urlMod.decodeSessionHash(hash);
assert.ok(dec && dec.temperamentId === 'werckmeister_iii' && dec.a4Hz === 432 && dec.lang === 'ar' && dec.rootPc === 2);
assert.equal(urlMod.decodeSessionHash('#s=<script>alert(1)</script>'), null);
console.log('  ✓ Motor microtonal (Meantone < 12-TET em batimentos Hz, Railsback, #s=... e anti-XSS) validado');

// Teclado do computador adaptativo (Piano 12-Key vs Contínuo EDO)
const pcKb = await import('file://' + path.join(ROOT, 'js/core/computerKeyboard.js'));
const map12 = pcKb.buildComputerKeyboardMap({ mode: 'auto', startMidi: 48, isCustomScala: false, degreeCount: 12, tuningTable: meantone });
assert.equal(map12.effectiveMode, 'piano12');
assert.equal(map12.byCode.get('KeyZ')?.midi, 48);
assert.equal(map12.byCode.get('KeyQ')?.midi, 60);
const scl19 = scala.parseScalaScl(scala.generateEdoScl(19));
const t19 = scala.buildMidiTuningTable({ scl: scl19, a4Hz: 440 });
const map19 = pcKb.buildComputerKeyboardMap({ mode: 'auto', startMidi: 48, isCustomScala: true, degreeCount: 19, tuningTable: t19 });
assert.equal(map19.effectiveMode, 'edo_linear');
assert.ok(map19.items.length >= 30, 'Modo EDO contínuo deve mapear >= 30 teclas');
const map24 = pcKb.buildComputerKeyboardMap({ mode: 'tet24_micro', startMidi: 60, a4Hz: 440, isCustomScala: false, tuningTable: meantone });
assert.equal(map24.effectiveMode, 'tet24_micro');
assert.equal(map24.byCode.get('KeyS')?.entry.degree, 1);
assert.ok(Math.abs(1200 * Math.log2(map24.byCode.get('KeyS').entry.freqHz / map24.byCode.get('KeyZ').entry.freqHz) - 50) < 0.01);
const map32 = pcKb.buildComputerKeyboardMap({ mode: 'tet32_micro', startMidi: 60, a4Hz: 440, isCustomScala: false, tuningTable: meantone });
assert.equal(map32.effectiveMode, 'tet32_micro');
assert.equal(map32.items.length, 32);
assert.ok(Math.abs(1200 * Math.log2(map32.byCode.get('KeyS').entry.freqHz / map32.byCode.get('KeyZ').entry.freqHz) - 1200 / 32) < 0.01);
console.log('  ✓ Teclado do Computador adaptativo (Piano 12-Key + Contínuo 19-EDO em 4 fileiras) validado');


// 8. Exportadores (.scl, .kbm, .mid, .sayrpack) e Guia Ouvir & Ver (Onda 2B)
const expMod = await import(new URL('../js/theory/microExporters.js', import.meta.url).href);
const lsMod = await import(new URL('../js/theory/listenSeeLessons.js', import.meta.url).href);
const scalaCheckMod = await import(new URL('../js/theory/scalaKbm.js', import.meta.url).href);
const demoTable = scalaCheckMod.buildMidiTuningTable({ temperamentId: 'meantone_quarter', rootPc: 0, a4Hz: 440 });
const sclOut = expMod.exportActiveToScl({ label: 'meantone_quarter', rootPc: 0, a4Hz: 440, tuningTable: demoTable });
assert.ok(sclOut.filename.endsWith('.scl') && sclOut.content.includes('1200.0000'), 'Exportacao .scl deve gerar escala valida');
const reparsedScl = scalaCheckMod.parseScalaScl(sclOut.content);
assert.equal(reparsedScl.ok, true, 'Arquivo .scl exportado deve ser re-parseavel');
const kbmOut = expMod.exportActiveToKbm({ label: 'meantone_quarter', rootPc: 0, a4Hz: 440, tuningTable: demoTable });
assert.ok(kbmOut.filename.endsWith('.kbm') && kbmOut.content.includes('440.0000'), 'Exportacao .kbm deve gerar mapeamento valido');
const midOut = expMod.exportActiveScaleToMidiBytes({ label: 'meantone_quarter', a4Hz: 440, activeFreqs: [261.63, 327.03, 391.99] });
assert.equal(String.fromCharCode(...midOut.bytes.slice(0, 4)), 'MThd', 'Arquivo .mid deve iniciar com cabecalho MThd');
const packOut = expMod.exportSayrPackJson({
  lang: 'pt', themeId: 'damascus_oud', archId: 'fluid', temperamentId: 'meantone_quarter',
  rootPc: 0, a4Hz: 440, timbre: 'grand_piano', stretchEnabled: false, visualKeyboardModel: 'piano12',
  keyCount: 12, orientalOffsets: [0,0,0,0,-50,0,0,0,0,0,0,-50], scalaLabel: '', customScl: null, tuningTable: demoTable
});
const packIn = expMod.parseSayrPackJson(packOut.content);
assert.equal(packIn.ok, true, 'Pacote .sayrpack exportado deve passar no parser sanitizado');
assert.equal(packIn.session.orientalOffsets[4], -50, 'Offsets orientais devem sobreviver ao round-trip .sayrpack');
const poisonIn = expMod.parseSayrPackJson('{"schema":"sayrpack/v1","session":{"__proto__":{"polluted":true},"rootPc":2}}');
assert.equal(poisonIn.ok, true);
assert.equal(({}).polluted, undefined, 'Parser .sayrpack deve bloquear prototype pollution');
assert.equal(lsMod.getListenSeeLessons('pt').length, 10, 'Guia Ouvir & Ver deve possuir 10 experiencias');
assert.equal(lsMod.getListenSeeLessons('ar').length, 10, 'Guia Ouvir & Ver deve suportar arabe');
console.log('  ✓ Exportadores (.scl/.kbm/.mid/.sayrpack anti-pollution) e Guia Ouvir & Ver (10 lições × 6 idiomas) validados');


// 9. Curva Plomp-Levelt / Sethares e Circulo de Quintas Editavel (v0.3.0 Onda 3A)
{
  const acMod = await import(new URL('../js/theory/dissonanceAndFifths.js', import.meta.url).href);
  const curve = acMod.computeDissonanceCurve({ baseHz: 261.63, timbre: 'grand_piano', stepCents: 5, scaleDegreesCents: [200, 386.3, 498, 702, 1200] });
  assert.ok(curve.points.length >= 240, 'Curva Plomp-Levelt deve amostrar 0..1200c');
  const rough5th = acMod.computeDyadRoughness(261.63, 701.955, [1, 0.72, 0.5, 0.36, 0.26]);
  const roughTritone = acMod.computeDyadRoughness(261.63, 600, [1, 0.72, 0.5, 0.36, 0.26]);
  assert.ok(rough5th < roughTritone, 'Quinta justa (702c) deve ter menor dissonancia Plomp-Levelt que tritono (600c)');

  const mtCircle = acMod.analyzeCircleOfFifths(acMod.getCirclePresetOffsets('meantone_quarter'));
  assert.ok(Math.abs(mtCircle.wolfCents - 737.64) < 0.08, 'Meantone 1/4-coma deve fechar Quinta do Lobo em 737.64c');
  assert.ok(Math.abs(mtCircle.cMajorThirdCents - 386.31) < 0.08, 'Meantone 1/4-coma deve produzir 3a maior C-E pura (386.31c)');

  const pyCircle = acMod.analyzeCircleOfFifths(acMod.getCirclePresetOffsets('pythagorean'));
  assert.ok(Math.abs(pyCircle.wolfCents - 678.50) < 0.08, 'Pitagorico deve fechar Quinta do Lobo em 678.49c');

  const wkCircle = acMod.analyzeCircleOfFifths(acMod.getCirclePresetOffsets('werckmeister_iii'));
  assert.ok(Math.abs(wkCircle.wolfCents - 701.96) < 0.08, 'Werckmeister III deve eliminar a Quinta do Lobo (701.96c)');

  const eqCircle = acMod.analyzeCircleOfFifths(acMod.getCirclePresetOffsets('equal_12tet'));
  assert.ok(Math.abs(eqCircle.wolfCents - 700.00) < 0.05, '12-TET deve fechar todas as quintas em 700.00c');

  const circleScl = scalaCheckMod.parseScalaScl(acMod.circleOfFifthsToScl(mtCircle, 'Circle 5ths · meantone'));
  assert.equal(circleScl.ok, true, 'Exportacao .scl do Circulo de Quintas deve ser parseavel');
  assert.equal(circleScl.degreeCount, 12, 'Circulo de Quintas deve exportar 12 graus');
  console.log('  ✓ Acústica v0.3.0 (Curva Plomp–Levelt + Círculo de Quintas: Meantone 737.64c / Pitagórico 678.49c / Werckmeister III) validada');
}


// 10. Captura de Afinacao via Microfone (YIN puro + agrupamento robusto + .scl) (v0.3.0 Onda 3B)
{
  const micMod = await import(new URL('../js/audio/micTuningCapture.js', import.meta.url).href);
  const sr = 48000;
  const makeSine = (hz, len = 4096) => {
    const buf = new Float32Array(len);
    for (let i = 0; i < len; i += 1) {
      buf[i] = 0.5 * Math.sin((2 * Math.PI * hz * i) / sr);
    }
    return buf;
  };
  const r440 = micMod.detectPitchYin(makeSine(440), sr);
  assert.ok(r440 && Math.abs(r440.freqHz - 440) < 0.4, 'YIN deve detectar senoide 440 Hz com precisao (<0.4 Hz)');
  const rJustThird = micMod.detectPitchYin(makeSine(261.6256 * 1.25), sr);
  assert.ok(rJustThird && Math.abs(rJustThird.freqHz - 327.032) < 0.4, 'YIN deve detectar 3a justa 5/4 (327.03 Hz)');
  assert.equal(micMod.detectPitchYin(new Float32Array(4096), sr), null, 'Silencio deve ser rejeitado pelo gate RMS');

  const built = micMod.buildCapturedScaleFromSamples(
    [261.63, 261.7, 327.03, 327.15, 392.44, 523.25],
    261.63,
    14
  );
  assert.equal(built.degreesCents.length, 3, 'Deve gerar 3 graus (5/4, 3/2, 2/1) fundindo duplicatas e oitavas');
  assert.ok(Math.abs(built.degreesCents[0] - 386.31) < 1.2, 'Primeiro grau deve aproximar 386.31c (5/4)');
  assert.ok(Math.abs(built.degreesCents[1] - 701.96) < 1.2, 'Segundo grau deve aproximar 701.96c (3/2)');

  const micScl = scalaCheckMod.parseScalaScl(micMod.capturedScaleToScl(built, 'Captured Piano'));
  assert.equal(micScl.ok, true, 'Scala .scl gerado pelo microfone deve ser valido');
  assert.equal(micScl.degreeCount, 3);
  console.log('  ✓ Captura Microfone v0.3.0 (YIN 440Hz/327.03Hz, gate RMS, agrupamento por mediana e .scl) validada');
}


// 11. Reprodutor de Progressoes A/B e Layouts Harmonic Table / Janko (v0.4.0 Onda 4A)
{
  const progMod = await import(new URL('../js/theory/progressionPlayer.js', import.meta.url).href);
  const kbMod = await import(new URL('../js/ui/keyboardRenderer.js', import.meta.url).href);
  assert.equal(progMod.PROGRESSION_PRESETS.length, 5, 'Deve possuir 5 progresoes prontas');
  assert.equal(progMod.clampProgressionBpm(20), 44);
  assert.equal(progMod.clampProgressionBpm(300), 160);
  assert.equal(progMod.bpmToStepMs(60), 2000);
  const midis = progMod.resolveStepMidis({ label: 'I', offsets: [0, 4, 7] }, 2, 60);
  assert.deepEqual(midis, [62, 66, 69], 'Transposicao por rootPc=2 deve gerar D-F#-A');
  assert.equal(kbMod.resolveVisualKeyboardModel({ visualModel: 'harmonic_table' }), 'harmonic_table');
  assert.equal(kbMod.resolveVisualKeyboardModel({ visualModel: 'janko' }), 'janko');
  console.log('  ✓ Fase 4A v0.4.0 (5 progressões A/B, BPM, transposição e modelos Harmonic Table / Jankó) validada');
}


// 12. Treinador Auditivo Microtonal (v0.4.0 Onda 4B)
{
  const earMod = await import(new URL('../js/theory/microEarTrainer.js', import.meta.url).href);
  assert.equal(earMod.EAR_DRILL_CATEGORIES.length, 4);
  assert.equal(earMod.EAR_INTERVAL_POOL.length, 11);
  const q = earMod.createEarQuestion({ category: 'thirds', rootHz: 261.6256, rng: () => 0.1 });
  assert.equal(q.options.length, 4, 'Categoria thirds deve gerar 4 opcoes');
  assert.ok(q.targetHz > q.baseHz, 'targetHz deve estar acima da tonica');
  const okRes = earMod.evaluateEarAnswer(q, q.target.id, { total: 0, correctCount: 0, streak: 0, bestStreak: 0 });
  assert.equal(okRes.correct, true);
  assert.equal(okRes.stats.accuracyPct, 100);
  assert.equal(okRes.stats.streak, 1);
  const wrongOpt = q.options.find((o) => o.id !== q.target.id);
  const badRes = earMod.evaluateEarAnswer(q, wrongOpt.id, okRes.stats);
  assert.equal(badRes.correct, false);
  assert.equal(badRes.stats.accuracyPct, 50);
  assert.equal(badRes.stats.streak, 0);
  console.log('  ✓ Fase 4B v0.4.0 (Treinador Auditivo Microtonal: 11 intervalos, 4 categorias, placar e streak) validada');
}


// 13. Sincronizacao BroadcastChannel, Curvas de Velocity e Bancos Oriental (v0.5.0)
{
  const syncMod = await import(new URL('../js/core/sayrSyncBridge.js', import.meta.url).href);
  const hwMod = await import(new URL('../js/theory/hardwarePro.js', import.meta.url).href);

  assert.equal(syncMod.sanitizeSyncMessage({ type: 'SAYR_SYNC_STATE', src: 'microlab', lang: 'en' }), null, 'Deve ignorar propria origem');
  const validPatch = syncMod.sanitizeSyncMessage({ type: 'SAYR_SYNC_STATE', src: 'melograph', lang: 'es', a4Hz: 432, archId: 'editorial' });
  assert.equal(validPatch?.lang, 'es');
  assert.equal(validPatch?.a4Hz, 432);
  assert.equal(validPatch?.archId, 'editorial');

  assert.ok(hwMod.applyVelocityCurve(0.5, 'soft') > 0.5);
  assert.ok(hwMod.applyVelocityCurve(0.5, 'hard') < 0.5);
  assert.equal(hwMod.applyVelocityCurve(0.2, 'fixed'), 0.78);

  const banks = hwMod.sanitizeOrientalBanks([
    { id: 'b1', name: 'Saba Custom', offsets: [0, -25, -50, 0, -25, -50, 0, 0, -25, -50, 0, 0] },
    { name: 'Second Bank', offsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: 'Invalid No Offsets' }
  ]);
  assert.equal(banks.length, 2);
  assert.equal(banks[0].offsets.length, 12);
  assert.equal(banks[0].offsets[2], -50);
  assert.equal(({}).polluted, undefined);
  console.log('  ✓ Fase 5 v0.5.0 (BroadcastChannel anti-eco, curvas de velocity e bancos Oriental) validada');
}


// 14. Modo Professor (.sayrpack Assignments) e Prancha Imprimivel (v1.0.0)
{
  const tMod = await import(new URL('../js/theory/teacherAndSheets.js', import.meta.url).href);
  const pack = tMod.buildTeacherAssignmentPack({
    title: 'Meantone Drill 01',
    templateId: 'meantone_vs_12tet',
    lang: 'pt',
    temperamentId: 'meantone_quarter',
    rootPc: 0,
    a4Hz: 440,
    customScl: null,
    tuningTable: []
  });
  assert.equal(pack.schema, 'sayrpack/v1');
  assert.equal(pack.kind, 'teacher-assignment');
  assert.equal(pack.assignment.targetAccuracyPct, 75);

  const sheet = tMod.buildPrintableSheetModel({
    title: 'Sheet Test',
    systemLabel: '12-TET',
    rootPc: 0,
    a4Hz: 440,
    customScl: null,
    tuningTable: [],
    circleAnalysis: { wolfCents: 700, diatonicAvgThirdErr: 13.7 }
  });
  assert.equal(sheet.rows.length, 12);
  assert.equal(sheet.rows[0].cents, 100);
  console.log('  ✓ Fase 6 v1.0.0 (Modo Professor .sayrpack teacher-assignment e Prancha Imprimível) validada');
}


// 15. Dual Manual e Relatorio do Aluno .sayrpack (v1.1.0)
{
  const repMod = await import(new URL('../js/theory/studentSessionReport.js', import.meta.url).href);
  const kbMod = await import(new URL('../js/ui/keyboardRenderer.js', import.meta.url).href);
  assert.equal(kbMod.resolveVisualKeyboardModel({ visualModel: 'dual_manual' }), 'dual_manual');
  const rep = repMod.buildStudentSessionReport({
    studentName: 'Ana',
    systemLabel: 'Meantone 1/4-Coma',
    temperamentId: 'meantone_quarter',
    rootPc: 0,
    a4Hz: 440,
    timbre: 'grand_piano',
    earStats: { total: 4, correctCount: 3, streak: 2, bestStreak: 2, accuracyPct: 75 },
    micCapturedCount: 6,
    customBanksCount: 1
  });
  assert.equal(rep.schema, 'sayrpack/v1');
  assert.equal(rep.kind, 'student-report');
  assert.equal(rep.summary.earTrainer.accuracyPct, 75);
  console.log('  ✓ Fase 7 v1.1.0 (Dual Manual e Relatório do Aluno .sayrpack student-report) validada');
}


// 16. Gerador N-EDO / Razoes -> .scl e Drone Modal (v1.2.0)
{
  const genMod = await import(new URL('../js/theory/edoAndRatiosGenerator.js', import.meta.url).href);
  const drnMod = await import(new URL('../js/audio/modalDroneEngine.js', import.meta.url).href);
  const edoParsed = scalaCheckMod.parseScalaScl(genMod.buildCustomEdoSclText(22));
  assert.equal(edoParsed.ok, true);
  assert.equal(edoParsed.degreeCount, 22);

  const ratioParsed = scalaCheckMod.parseScalaScl(genMod.buildRatiosSclText('9/8, 5/4, 4/3, 3/2, 2/1', 'Just Pent'));
  assert.equal(ratioParsed.ok, true);
  assert.equal(ratioParsed.degreeCount, 5);
  assert.ok(Math.abs(ratioParsed.cents[2] - 386.3137) < 0.05);

  const drone = new drnMod.ModalDroneEngine();
  assert.equal(drone.start({ rootHz: 261.63, fifthHz: 392.0 }), true);
  assert.equal(drone.playing, true);
  drone.stop();
  assert.equal(drone.playing, false);
  console.log('  ✓ Fase 8 v1.2.0 (Gerador N-EDO/Razões -> .scl e Drone Modal) validada');
}


// 17. Caderno de Sessao e Presets de Razoes (v1.3.0)
{
  const logMod = await import(new URL('../js/theory/sessionPracticeLog.js', import.meta.url).href);
  const sLog = new logMod.SessionPracticeLog(5);
  sLog.record('a', 'one');
  sLog.record('b', 'two');
  sLog.record('c', 'three');
  assert.equal(sLog.entries.length, 3);
  assert.equal(sLog.entries[0].kind, 'c');
  sLog.clear();
  assert.equal(sLog.entries.length, 0);
  console.log('  ✓ Fase 9 v1.3.0 (Caderno de Sessão e presets de razões) validada');
}


// 18. Links de Ponte para Estudios Irmaos #s=... (v1.4.0)
{
  const brMod = await import(new URL('../js/core/sisterStudioLinks.js', import.meta.url).href);
  const url = brMod.buildSisterStudioUrl('melograph', {
    temperamentId: 'werckmeister_iii',
    rootPc: 2,
    a4Hz: 432,
    themeId: 'damascus_oud',
    archId: 'editorial',
    lang: 'pt'
  });
  assert.ok(url.startsWith('https://thiago-rss.github.io/app-sayr-melograph/#s='));
  console.log('  ✓ Fase 10 v1.4.0 (Pontes #s=... para estúdios irmãos) validada');
}


// 19. Fase 11 v1.5.0: Master FX Rack + Perfis Acusticos Universais + Auto-Calibracao
{
  const synthMod = await import(new URL('../js/audio/pianoSynthEngine.js', import.meta.url).href);
  const micMod = await import(new URL('../js/audio/micTuningCapture.js', import.meta.url).href);
  const regMod = await import(new URL('../js/audio/instrumentAudioRegistry.js', import.meta.url).href);
  const scMod = await import(new URL('../js/audio/audioSignalChain.js', import.meta.url).href);

  const eng = new synthMod.PianoSynthEngine();
  assert.equal(eng.setMasterPreset('WARM_WOOD'), 'WARM_WOOD');
  assert.equal(eng.getMasterPreset(), 'WARM_WOOD');
  assert.equal(eng.setMasterPreset('INVALID_PRESET'), 'STUDIO_BALANCED');

  const cap = new micMod.MicTuningCapturer();
  const tel = cap.getCaptureTelemetry();
  assert.equal(tel.profileId, 'piano');
  assert.equal(tel.capturePresetId, 'AUTO');

  const oudCfg = regMod.resolveInstrumentCaptureSettings('oud', 48000);
  assert.equal(oudCfg.profileId, 'oud');
  assert.ok(oudCfg.minHz >= 40 && oudCfg.maxHz <= 1200);

  const nf = scMod.analyzeNoiseFloorSamples([0.002, 0.003, 0.0025, 0.004]);
  assert.ok(nf.suggestedGate >= 0.003);
  console.log('  ✓ Fase 11 v1.5.0 (Rack Master FX, 11 Perfis Acústicos e Auto-Calibração) validada');
}


// 20. Fase 12 v1.6.0: Comparador A vs. B (Delta Cents & Komas 53-TET) + Exportacao CSV
{
  const scalaMod = await import(new URL('../js/theory/scalaKbm.js', import.meta.url).href);
  const compMod = await import(new URL('../js/theory/systemComparator.js', import.meta.url).href);

  const tblMeantone = scalaMod.buildMidiTuningTable({ temperamentId: 'meantone_quarter', rootPc: 0, a4Hz: 440 });
  const cmp53 = compMod.compareTuningSystems({
    labelA: 'Meantone 1/4',
    tableA: tblMeantone,
    refSystemId: 'edo_53_ottoman',
    rootPc: 0,
    a4Hz: 440,
    lang: 'pt'
  });
  assert.equal(cmp53.rows.length, 12);
  assert.equal(cmp53.rows[0].deltaCents, 0);
  assert.ok(cmp53.maxAbsDeltaCents > 5);
  assert.ok(Math.abs(compMod.centsToHoldrianKomas(22.6415) - 1) < 0.02);

  const csv = compMod.exportComparisonCsv(cmp53);
  assert.ok(csv.startsWith('Degree,Note,SystemA_Cents,SystemB_Cents,Delta_Cents,Delta_Komas_53TET,Status'));
  assert.equal(csv.trim().split('\n').length, 13);
  console.log('  ✓ Fase 12 v1.6.0 (Comparador A vs. B com Komas 53-TET e CSV) validada');
}


// 21. Fase 13 v1.7.0: Setlist de Palco + Manual 8 Capitulos + Atalhos + Onboarding (6 idiomas)
{
  const slMod = await import(new URL('../js/theory/stageSetlist.js', import.meta.url).href);
  const manMod = await import(new URL('../js/core/microManualContent.js', import.meta.url).href);

  const store = new slMod.StageSetlistStore();
  assert.equal(store.items.length, 3);
  store.addSnapshot({ title: 'Recital Rast', temperamentId: 'werckmeister_iii', rootPc: 2, a4Hz: 432, timbre: 'organ' });
  assert.equal(store.items.length, 4);
  const nextSnap = store.step(1);
  assert.ok(nextSnap && nextSnap.title.length > 0);
  const json = store.exportJson();
  const reimp = store.importJson(json);
  assert.equal(reimp.ok, true);
  assert.equal(reimp.count, 4);

  for (const lang of ['pt', 'en', 'es', 'fr', 'ar', 'tr']) {
    const doc = manMod.getMicroManualContent(lang);
    assert.equal(doc.chapters.length, 8, 'Manual deve ter 8 capitulos em ' + lang);
    assert.ok(doc.shortcuts.length >= 7, 'Atalhos devem listar comandos em ' + lang);
    assert.equal(doc.tour.length, 4, 'Onboarding deve ter 4 passos em ' + lang);
  }
  console.log('  ✓ Fase 13 v1.7.0 (Setlist de Palco + Manual 8 Cap. + Atalhos + Onboarding nos 6 idiomas) validada');
}


// 22. Fase 14 v1.8.0: Rastro Vivo de Fraseado (4 Nos com TTL) + Diagnostico por Grau
{
  const ptMod = await import(new URL('../js/theory/phraseTrailDiagnostics.js', import.meta.url).href);
  const tracker = new ptMod.PhraseTrailTracker(4, 2000);
  tracker.pushEvent({ source: 'stage', freqHz: 440, centsOffset: 0, nowMs: 1000 });
  tracker.pushEvent({ source: 'mic', noteName: 'A', freqHz: 443, centsOffset: 11.8, nowMs: 1200 });
  tracker.pushEvent({ source: 'stage', freqHz: 261.63, centsOffset: 0, nowMs: 1400 });
  tracker.pushEvent({ source: 'stage', freqHz: 329.63, centsOffset: -13.7, nowMs: 1600 });
  tracker.pushEvent({ source: 'stage', freqHz: 392.0, centsOffset: 2.0, nowMs: 1800 });
  assert.equal(tracker.nodes.length, 4, 'Deve manter no maximo 4 nos ativos');
  tracker.prune(3500);
  assert.ok(tracker.nodes.length < 4, 'Deve expirar nos antigos apos TTL');
  const sum = tracker.summarizeByDegree();
  assert.ok(sum.totalSamples === 5 && sum.degrees.length >= 2);
  assert.ok(tracker.exportCsv().startsWith('Note,Samples,AvgAbsCents,Tendency'));
  console.log('  ✓ Fase 14 v1.8.0 (Rastro Vivo 4 nós com TTL e Diagnóstico por Grau) validada');
}


// 23. Fase 15 v1.9.0: Revisao Espacada (SRS) no Treinador Auditivo + 10 Licoes Ouvir & Ver
{
  const srsMod = await import(new URL('../js/theory/earSpacedReview.js', import.meta.url).href);
  const earMod = await import(new URL('../js/theory/microEarTrainer.js', import.meta.url).href);
  const lsMod = await import(new URL('../js/theory/listenSeeLessons.js', import.meta.url).href);

  const srs = new srsMod.EarSpacedReviewStore();
  srs.reset();
  const sum0 = srs.getSummary('thirds', 1000);
  assert.equal(sum0.totalItems, 4);
  assert.equal(sum0.dueCount, 4);

  const dueId = srs.pickNextDueId('thirds', '', 1000);
  const qForced = earMod.createEarQuestion({ category: 'thirds', forcedTargetId: dueId });
  assert.equal(qForced.target.id, dueId);

  srs.recordReview(dueId, true, 1000);
  srs.recordReview(dueId, true, 1000 + 86400000);
  const sum1 = srs.getSummary('thirds', 1000 + 86400000);
  assert.equal(sum1.masteredCount, 1);
  assert.equal(sum1.dueCount, 3);

  srs.recordReview(dueId, false, 1000 + 86400000);
  const sum2 = srs.getSummary('thirds', 1000 + 86400000);
  assert.equal(sum2.dueCount, 4, 'Erro deve re-enfileirar o intervalo como pendente');

  for (const lang of ['pt', 'en', 'es', 'fr', 'ar', 'tr']) {
    assert.equal(lsMod.getListenSeeLessons(lang).length, 10);
  }
  console.log('  ✓ Fase 15 v1.9.0 (SRS no Treinador Auditivo + 10 Lições Ouvir & Ver × 6 idiomas) validada');
}


// 24. Fase 16 v3.3.0: Mapeador de Pedal Maos-Livres (MIDI CC/PC + BT/Teclado) + Tap Tempo & Speed Trainer
{
  const pedalMod = await import(new URL('../js/theory/handsFreePedal.js', import.meta.url).href);
  const spdMod = await import(new URL('../js/theory/rhythmSpeedTools.js', import.meta.url).href);

  const mapper = new pedalMod.HandsFreePedalMapper();
  assert.equal(mapper.matchKeyCode('PageDown'), 'setlist_next');
  assert.equal(mapper.matchMidiBytes([0xb0, 67, 127]), 'setlist_next');
  mapper.armLearn('toggle_ab');
  const learnedMidi = mapper.captureLearnMidi([0xc0, 12]);
  assert.equal(learnedMidi?.binding.midiType, 'pc');
  assert.equal(mapper.matchMidiBytes([0xc0, 12]), 'toggle_ab');
  mapper.armLearn('toggle_drone');
  mapper.captureLearnKey('F7');
  assert.equal(mapper.matchKeyCode('F7'), 'toggle_drone');

  const tap = new spdMod.TapTempoTracker();
  assert.equal(tap.tap(1000), null);
  assert.equal(tap.tap(1500), 120);
  assert.equal(tap.tap(2000), 120);

  const st = new spdMod.SpeedTrainerController();
  st.configure({ enabled: true, stepBpm: 6, targetBpm: 90, everyCycles: 1 });
  assert.equal(st.advanceCycle(80), 86);
  assert.equal(st.advanceCycle(86), 90);
  assert.equal(st.advanceCycle(90), 90);
  console.log('  ✓ Fase 16 v3.3.0 (Pedal MIDI CC/PC + BT/Teclado + Tap Tempo & Speed Trainer) validada');
}

console.log('\n✅ Todos os testes de integridade do Sayr MicroLab passaram!');
