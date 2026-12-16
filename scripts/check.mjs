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
  'js/state/store.js',
  'js/core/themes.js',
  'js/core/themeGraphics.js',
  'js/core/v4I18n.js',
  'js/core/svgIcons.js',
  'js/core/qwertyProfiles.js',
  'js/core/qwertyMapper.js',
  'js/core/sisterStudioLinks.js',
  'js/core/sayrpackCodec.js',
  'js/security/securityGuard.js',
  'js/theory/scalaKbm.js',
  'js/theory/temperamentCatalogV4.js',
  'js/theory/modalityCatalog.js',
  'js/theory/harmonicField.js',
  'js/theory/acousticsEngineV4.js',
  'js/theory/earSrsEngineV4.js',
  'js/theory/listenSeeLessons.js',
  'js/theory/microEarTrainer.js',
  'js/theory/progressionPlayer.js',
  'js/theory/exportersV4.js',
  'js/audio/audioSignalChain.js',
  'js/audio/instrumentAudioRegistry.js',
  'js/audio/pianoSynthEngine.js',
  'js/audio/stageAudioController.js',
  'js/audio/rhythmEngine.js',
  'js/audio/midiMpeBridge.js',
  'js/audio/bleMidiBridge.js',
  'js/audio/workletPitchBridge.js',
  'js/audio/worklets/yinPitchWorklet.js',
  'js/ui/audioCalibrationPanel.js',
  'js/views/keyboardArtisticForms.js',
  'js/views/concertKeyboardView.js',
  'js/views/qwertyLegendView.js',
  'js/views/headerAndPopoversView.js',
  'js/views/commandCapsuleView.js',
  'js/views/bottomDockAndDossierView.js',
  'js/views/acousticsPillarView.js',
  'js/views/studyPillarView.js',
  'js/views/toolsPillarView.js',
  'js/core/sayrSyncBridgeV5.js',
  'js/audio/midiInputRouter.js',
  'js/views/studioHelpModalView.js',
  'js/views/curriculumAndTeacherView.js',
  'js/theory/teacherStudentPack.js',
  'js/theory/theoryCurriculumAndGlossary.js',
  'js/theory/bibliographyRegistry.js',
  'js/views/harmonicSeriesSubView.js',
  'js/theory/harmonicSeriesTonnetz.js',
  'js/views/modulationRadarSubView.js',
  'js/views/chordBuilderSubView.js',
  'js/views/microtonalStaffView.js',
  'js/theory/modulationRadarEngine.js',
  'js/theory/chordBuilderEngine.js',
  'sw.js'
];

console.log('=== Sayr MicroLab v5.2.0 (Marco 3 Completo) — Integrity Check ===');

for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), 'Arquivo ausente: ' + rel);
  execFileSync(process.execPath, ['--check', full], { stdio: 'inherit' });
}
console.log('  ✓ Sintaxe ESM valida em ' + jsFiles.length + ' modulos ativos');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert.ok(html.includes("script-src 'self'") && html.includes("object-src 'none'"), 'CSP estrita ausente');
assert.ok(!/\sstyle\s*=\s*["']/.test(html), 'index.html nao pode conter atributos style inline');
console.log('  ✓ CSP estrita e zero inline style verificados em index.html');

const emojiRe = /\p{Extended_Pictographic}/u;
for (const rel of jsFiles) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  assert.ok(!/\b(innerHTML|outerHTML)\s*=/.test(src), 'Sink XSS detectado em ' + rel);
  assert.ok(!/\beval\s*\(|new\s+Function\s*\(/.test(src), 'eval/Function detectado em ' + rel);
  assert.ok(!emojiRe.test(src), 'Emoji detectado em ' + rel);
}
console.log('  ✓ Zero innerHTML/eval e Zero Emojis em todos os modulos');

const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
for (const rel of ['index.html', 'manifest.json', 'assets/icon.svg', 'styles/atelier-v4.css', ...jsFiles.filter((f) => f !== 'sw.js')]) {
  assert.ok(swSrc.includes('./' + rel), 'Asset ausente do sw.js: ' + rel);
  assert.ok(fs.existsSync(path.join(ROOT, rel)), 'Asset nao existe no disco: ' + rel);
}
console.log('  ✓ Cobertura PWA 100% offline verificada no sw.js');

const i18n = await import('file://' + path.join(ROOT, 'js/core/v4I18n.js'));
const ptKeys = Object.keys(i18n.V4_I18N.pt).sort();
for (const lg of ['en', 'es', 'fr', 'ar', 'tr']) {
  assert.deepEqual(Object.keys(i18n.V4_I18N[lg]).sort(), ptKeys, 'Chaves divergentes em ' + lg);
}
console.log('  ✓ Paridade 100% nos 6 idiomas (PT/EN/ES/FR/AR/TR)');

const scala = await import('file://' + path.join(ROOT, 'js/theory/scalaKbm.js'));
const hf = await import('file://' + path.join(ROOT, 'js/theory/harmonicField.js'));
const ac = await import('file://' + path.join(ROOT, 'js/theory/acousticsEngineV4.js'));
const srs = await import('file://' + path.join(ROOT, 'js/theory/earSrsEngineV4.js'));
const ls = await import('file://' + path.join(ROOT, 'js/theory/listenSeeLessons.js'));
const prg = await import('file://' + path.join(ROOT, 'js/theory/progressionPlayer.js'));
const exp = await import('file://' + path.join(ROOT, 'js/theory/exportersV4.js'));

const tblMeantone = scala.buildMidiTuningTable({ temperamentId: 'meantone_quarter', a4Hz: 440, rootPc: 0 });
const fieldC = hf.buildHarmonicField({ rootPc: 0, scaleId: 'major', startMidi: 48, tuningTable: tblMeantone });
assert.equal(fieldC.length, 7);
assert.ok(Math.abs(fieldC[0].thirdCents - 386.3) < 0.8);

const fifthsM = ac.analyzeEditableCircleOfFifths(ac.getCirclePresetOffsets('meantone_quarter'));
assert.ok(fifthsM.wolfCents > 736 && fifthsM.wolfCents < 739);
const plCurve = ac.computePlompLeveltCurve({ baseHz: 261.63, timbre: 'grand_piano', stepCents: 10, scaleDegreesCents: [{ label: 'C', cents: 0 }, { label: 'G', cents: 702 }] });
assert.ok(plCurve.points.length >= 120);
const cmp = ac.compareTwoSystems({ labelA: 'Meantone', tableA: tblMeantone, refSystemId: 'equal_12tet', rootPc: 0, a4Hz: 440, lang: 'pt' });
assert.equal(cmp.rows.length, 12);
assert.equal(ls.getListenSeeLessons('pt').length, 10);
assert.equal(prg.PROGRESSION_PRESETS.length, 5);
assert.equal(srs.createSrsEarQuestion({ store: {}, category: 'thirds', rootHz: 261.63, srsEnabled: true }).options.length, 4);

const sclOut = exp.exportActiveToScl({ name: 'Meantone', tuningTable: tblMeantone, rootPc: 0 });
assert.equal(scala.parseScalaScl(sclOut).ok, true, 'Export .scl deve ser parseavel');
const kbmOut = exp.exportActiveToKbm({ rootPc: 0, a4Hz: 440, degreeCount: 12 });
assert.equal(scala.parseScalaKbm(kbmOut).ok, true, 'Export .kbm deve ser parseavel');
const midOut = exp.exportActiveToMidi({ midis: [60, 64, 67], tuningTable: tblMeantone });
assert.equal(String.fromCharCode(...midOut.slice(0, 4)), 'MThd', 'Export .mid deve ter cabecalho SMF MThd');
const packTxt = exp.exportSessionSayrpack({ lang: 'pt', themeId: 'fez_ivory', archId: 'editorial', temperamentId: 'werckmeister_iii', rootPc: 2, a4Hz: 432, modalityScaleId: 'dorian' });
const packIn = exp.importSessionSayrpack(packTxt);
assert.equal(packIn.ok, true);
assert.equal(packIn.patch.themeId, 'fez_ivory');
exp.importSessionSayrpack('{"schema":"sayrpack/v1","__proto__":{"polluted":true},"session":{}}');
assert.equal(({}).polluted, undefined, 'Parser .sayrpack deve bloquear prototype pollution');
const hashStr = exp.encodeSessionHashV4({ lang: 'ar', themeId: 'fez_ivory', archId: 'editorial', temperamentId: 'werckmeister_iii', rootPc: 2, a4Hz: 432, modalityScaleId: 'dorian' });
const dec = exp.decodeSessionHashV4(hashStr);
assert.equal(dec.lang, 'ar');
assert.equal(dec.themeId, 'fez_ivory');
assert.equal(dec.rootPc, 2);
assert.equal(dec.a4Hz, 432);
console.log('  ✓ Motores Marco 1–3 (Teoria, Acustica, Estudo SRS, Exporters .scl/.kbm/.mid/.sayrpack anti-XSS & #s=...) validados');

const qw = await import('file://' + path.join(ROOT, 'js/core/qwertyMapper.js'));
assert.equal(qw.QWERTY_LAYOUTS.length, 4, 'Devem existir 4 modos de mapeamento QWERTY');
const mPiano = qw.buildActiveQwertyMap({ qwertyLayout: 'piano_2row', startMidi: 48, a4Hz: 440, tuningTable: tblMeantone }, 'piano12');
assert.equal(mPiano.byCode.size, 24, 'Piano 2 fileiras deve mapear 24 teclas');
const mLin24 = qw.buildActiveQwertyMap({ qwertyLayout: 'auto', startMidi: 48, a4Hz: 440, tuningTable: tblMeantone }, 'tet24');
assert.equal(mLin24.effectiveLayout, 'linear_4row', 'Auto em 24-TET deve resolver para linear_4row');
assert.equal(mLin24.byCode.size, 36, 'Continuo 4 fileiras deve mapear 36 passos microtonais');
const mIso = qw.buildActiveQwertyMap({ qwertyLayout: 'harmonic_isomorphic', startMidi: 48, a4Hz: 440, tuningTable: tblMeantone }, 'piano12');
assert.equal(mIso.byCode.size, 36, 'Isomorfico deve mapear 36 teclas');
console.log('  ✓ Motor QWERTY v5.2.0 (Auto, Piano 24t, Continuo 36p e Isomorfico em 12/24/32-TET) validado');

const tCat = await import('file://' + path.join(ROOT, 'js/theory/temperamentCatalogV4.js'));
const qp = await import('file://' + path.join(ROOT, 'js/core/qwertyProfiles.js'));
assert.ok(tCat.MICROLAB_TEMPERAMENTS.some((t) => t.id === 'edo_32tet'), 'Catalogo deve oferecer temperamento 32-TET');
assert.equal(qw.resolveEffectiveKeyboardModel({ keyboardModel: 'auto', temperamentId: 'edo_32tet' }), 'tet32', 'Auto + 32-TET deve resolver teclado para tet32');
assert.equal(qw.resolveEffectiveQwertyLayout({ qwertyLayout: 'auto', keyboardModel: 'auto', temperamentId: 'edo_32tet' }), 'linear_4row', 'Auto + 32-TET deve resolver QWERTY para linear_4row');
const customP = qp.createCustomProfile({ name: 'Meu Perfil', model: 'tet24', baseBindings: { KeyA: 7, KeyS: 14 } });
const customMap = qw.buildActiveQwertyMap({ qwertyLayout: 'custom:' + customP.id, customQwertyProfiles: [customP], startMidi: 48, a4Hz: 440, tuningTable: tblMeantone }, 'tet24');
assert.equal(customMap.byCode.get('KeyA')?.payload?.stepIndex, 7, 'Perfil customizado deve mapear KeyA -> step 7 em 24-TET');
assert.equal(customMap.labelByStepKey.get('24:14'), 'S', 'Perfil customizado deve projetar dica S na tecla 24:14');
const impBad = qp.importCustomProfileJson('{"__proto__":{"polluted":true},"name":"X","bindings":{"KeyZ":0}}');
assert.equal(impBad.ok, true);
assert.equal(({}).polluted, undefined, 'Importacao de perfil QWERTY deve bloquear prototype pollution');
console.log('  ✓ v5.2.0 (Temperamento 32-TET, Auto-Sync 24/32-TET & Perfis Customizados QWERTY anti-XSS) validado');

const cb = await import('file://' + path.join(ROOT, 'js/theory/chordBuilderEngine.js'));
const mr = await import('file://' + path.join(ROOT, 'js/theory/modulationRadarEngine.js'));
const vDrop2 = cb.buildChordVoicing({ rootPc: 0, chordId: 'maj7', inversion: 'drop2', baseMidi: 48, tuningTable: tblMeantone });
assert.equal(vDrop2.midis.length, 4, 'Drop-2 maj7 deve ter 4 notas');
const detCm = cb.identifyChordFromPcs([0, 3, 7]);
assert.equal(detCm.symbol, 'Cm', 'Construtor deve identificar [0,3,7] como Cm');
const radC = mr.computeModulationTargets({ rootPc: 0, scaleId: 'major', startMidi: 48, lang: 'pt' });
assert.ok(radC.targets.length >= 6, 'Radar de Modulacao deve calcular >=6 destinos');
assert.ok(radC.targets.some((t) => t.rootPc === 9 && t.sharedPct === 100), 'Relativo Menor (A) de C Maior deve ter 100% de afinidade');
console.log('  ✓ Onda 1 v5.2.0 (Voicings/Inversoes, Detector Cm & Radar de Modulacao ' + radC.targets.length + ' destinos) validada');

const hs = await import('file://' + path.join(ROOT, 'js/theory/harmonicSeriesTonnetz.js'));
const ser = hs.computeHarmonicSeries({ baseHz: 130.8128, rootPc: 0, count: 16, lang: 'pt' });
assert.equal(ser.items.length, 16, 'Serie Harmonica deve gerar 16 harmonicos');
assert.equal(ser.items[6].reducedRatio, '7/4', '7o harmonico deve reduzir para 7/4');
assert.ok(Math.abs(ser.items[6].centsInOctave - 968.83) < 0.1, '7/4 deve valer ~968.83c');
const ton = hs.buildJustTonnetzLattice({ baseHz: 261.6256, rootPc: 0, cols: 5, rows: 3 });
assert.equal(ton.nodes.length, 15, 'Tonnetz 5x3 deve gerar 15 nos');
assert.equal(ton.triangles.length, 16, 'Tonnetz 5x3 deve gerar 16 triades justas (8M + 8m)');
assert.equal(qw.resolveEffectiveKeyboardModel({ keyboardModel: 'auto', customEdoN: 31 }), 'isomorphic', 'Auto + 31-EDO deve ativar teclado isomorfico');
console.log('  ✓ Onda 2 v5.2.0 (Serie Harmonica 16H, Tonnetz 15 nos/16 triades & Auto 31-EDO Isomorfico) validada');

const cur = await import('file://' + path.join(ROOT, 'js/theory/theoryCurriculumAndGlossary.js'));
const tsp = await import('file://' + path.join(ROOT, 'js/theory/teacherStudentPack.js'));
assert.equal(cur.CURRICULUM_CHAPTERS.length, 5, 'Curriculo deve ter 5 capitulos');
assert.equal(cur.ALL_CURRICULUM_LESSONS.length, 15, 'Curriculo deve ter 15 licoes');
assert.equal(cur.THEORY_GLOSSARY.length, 16, 'Glossario deve ter 16 verbetes');
const asgOut = tsp.createTeacherAssignmentPack({ title: 'Lab 1', teacher: 'Prof', instructions: 'Testar 5/4', checklist: 'Passo 1\nPasso 2', state: { temperamentId: 'meantone_quarter', modalityScaleId: 'major', rootPc: 0, a4Hz: 440 } });
const asgIn = tsp.parseTeacherAssignmentPack(asgOut.json);
assert.equal(asgIn.ok, true);
assert.equal(asgIn.assignment.checklist.length, 2);
tsp.parseTeacherAssignmentPack('{"schema":"sayrpack/v1","__proto__":{"polluted":true},"assignment":{"title":"X"}}');
assert.equal(({}).polluted, undefined, 'Parser teacher-assignment deve bloquear prototype pollution');
const repOut = tsp.createStudentReportPack({ studentName: 'Ana', assignment: { ...asgIn.assignment, checked: [true, false] }, notes: 'OK', curriculumDoneCount: 4, state: { temperamentId: 'meantone_quarter', modalityScaleId: 'major', rootPc: 0, a4Hz: 440 } });
assert.equal(repOut.pack.studentReport.scorePct, 50);
console.log('  ✓ Onda 3 v5.2.0 (Curriculo 15 licoes, Glossario 16 verbetes & .sayrpack Professor/Aluno anti-XSS) validada');

const mir = await import('file://' + path.join(ROOT, 'js/audio/midiInputRouter.js'));
const ssb = await import('file://' + path.join(ROOT, 'js/core/sayrSyncBridgeV5.js'));
assert.equal(mir.VELOCITY_CURVES.length, 4);
assert.ok(mir.applyVelocityCurve(64, 'soft') > mir.applyVelocityCurve(64, 'hard'), 'Curva soft deve produzir velocity maior que hard no meio');
assert.equal(mir.applyVelocityCurve(12, 'fixed'), 0.82);
assert.equal(mir.parseRawMidiPacket([0x90, 60, 100]).type, 'note_on');
assert.equal(mir.parseRawMidiPacket([0x90, 60, 0]).type, 'note_off');
assert.equal(mir.parseRawMidiPacket([0xb0, 64, 127]).down, true);

let receivedSync = null;
const br = ssb.createSayrSyncBridge({ onContextPatch: (p) => { receivedSync = p; } });
// Anti-eco: mesmo senderId deve ser ignorado
assert.equal(br.handleIncomingSyncMessage({ type: 'SAYR_CONTEXT_SYNC', senderId: br.senderId, payload: { a4Hz: 432 } }), false);
// Mensagem de outro estudio deve ser aplicada
assert.equal(br.handleIncomingSyncMessage({ type: 'SAYR_CONTEXT_SYNC', senderId: 'melograph_other', payload: { a4Hz: 432, lang: 'fr', themeId: 'fez_ivory' } }), true);
assert.equal(receivedSync.a4Hz, 432);
assert.equal(receivedSync.lang, 'fr');
br.close();
console.log('  ✓ Onda 4 v5.2.0 (MIDI Input/Velocity, BroadcastChannel anti-eco & Paridade 6 Idiomas ' + ptKeys.length + ' chaves) validada');

const kaf = await import('file://' + path.join(ROOT, 'js/views/keyboardArtisticForms.js'));
const thMod = await import('file://' + path.join(ROOT, 'js/core/themes.js'));
assert.equal(kaf.KEYBOARD_ARTISTIC_FORMS.length, 16, 'Devem existir 16 Formas Escultoricas de Teclado');
const formIds = new Set(kaf.KEYBOARD_ARTISTIC_FORMS.map((x) => x.id));
assert.equal(formIds.size, 16, 'Todos os 16 IDs de forma escultorica devem ser unicos');
for (const th of thMod.THEMES) {
  assert.ok(formIds.has(th.motifId), 'Tema ' + th.id + ' (' + th.motifId + ') deve ter forma escultorica correspondente');
}
const pTulip = kaf.buildKeySilhouettePath({ x: 0, y: 0, w: 66, h: 212, formId: 'istanbul_tulip', role: 'natural', archId: 'fluid' });
const pAndalus = kaf.buildKeySilhouettePath({ x: 0, y: 0, w: 66, h: 212, formId: 'andalus_arch', role: 'natural', archId: 'fluid' });
const pKufic = kaf.buildKeySilhouettePath({ x: 0, y: 0, w: 66, h: 212, formId: 'kufic_maze', role: 'natural', archId: 'fluid' });
const pMono = kaf.buildKeySilhouettePath({ x: 0, y: 0, w: 66, h: 212, formId: 'istanbul_tulip', role: 'natural', archId: 'monolith' });
assert.notEqual(pTulip, pAndalus, 'Istambul e Andalus devem produzir silhuetas SVG distintas');
assert.notEqual(pAndalus, pKufic, 'Andalus e Kufic devem produzir silhuetas SVG distintas');
assert.notEqual(pTulip, pMono, 'Arquitetura monolith deve mutar a silhueta da tecla');
console.log('  ✓ Motor Escultorico v5.2.0 (16 Formas Artisticas unicas x 16 Temas x 4 Arquiteturas) validado');

console.log('\n✅ Todos os testes de integridade do Sayr MicroLab v5.2.0 passaram!');
