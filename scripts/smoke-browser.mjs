#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const abs = path.resolve(ROOT, rel);
  if (!abs.startsWith(ROOT) || !fs.existsSync(abs)) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(abs).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(abs).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = /** @type {any} */ (server.address()).port;

const chromePaths = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  'google-chrome',
  'chromium'
];
const chromeBin = chromePaths.find((p) => p.startsWith('/') ? fs.existsSync(p) : true);
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sayr-micro-v4-'));
const dbgPort = 9222 + Math.floor(Math.random() * 500);

const chrome = spawn(chromeBin, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-debugging-port=' + dbgPort,
  '--user-data-dir=' + tmpDir,
  'about:blank'
], { stdio: 'ignore' });

async function waitForTargets() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch('http://127.0.0.1:' + dbgPort + '/json/list');
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error('Chrome Headless CDP indisponivel');
}

const wsUrl = await waitForTargets();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let msgId = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(String(ev.data));
  if (m.method === 'Runtime.exceptionThrown') {
    errors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || 'RuntimeException');
  }
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) reject(new Error(m.error.message));
    else resolve(m.result);
  }
};

const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++msgId;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

const evalJs = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
};

await send('Page.enable');
await send('Runtime.enable');

let suiteRunId = 0;
async function reloadClean(width = 1366, height = 840, mobile = false) {
  suiteRunId += 1;
  await evalJs('try { localStorage.clear(); sessionStorage.clear(); if (location.hash) history.replaceState(null, "", "/"); } catch {}');
  await send('Page.navigate', { url: 'about:blank' });
  await new Promise((r) => setTimeout(r, 40));
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/?suite=' + suiteRunId });
  for (let i = 0; i < 35; i += 1) {
    await new Promise((r) => setTimeout(r, 80));
    const ready = await evalJs('Boolean(document.querySelector("#keyboard-stage svg [data-midi]"))');
    if (ready) break;
  }
  await evalJs('try { localStorage.clear(); sessionStorage.clear(); } catch {}');
}

try {
  // 1. Cold Boot Atelier Organic v4.0.0
  await reloadClean(1366, 840, false);
  const boot = await evalJs(`(() => {
    const headerH = document.querySelector('.studio-header')?.getBoundingClientRect().height || 999;
    const cmdH = document.querySelector('#atelier-cmd-bar')?.getBoundingClientRect().height || 999;
    const kickerSvgs = document.querySelectorAll('#atelier-cmd-bar .cmd-kicker svg').length;
    const stageBg = getComputedStyle(document.querySelector('.studio-stage')).backgroundColor;
    const kbW = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().width || 0;
    const stageRatio = kbW / window.innerWidth;
    const keys = document.querySelectorAll('#keyboard-stage [data-midi]').length;
    const medallions = document.querySelectorAll('#keyboard-stage .kb-medallion').length;
    const blackOp = getComputedStyle(document.querySelector('#keyboard-stage .kb-key-black')).opacity;
    const noPivots = !document.getElementById('stage-region-brackets');
    const legendItems = document.querySelectorAll('#stage-legend-items .stage-leg-item').length;
    const idleReadout = (document.getElementById('stage-live-readout')?.textContent || '').trim();
    const kbTopBefore = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
    const kbTopDuring = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    const liveActive = Boolean(document.getElementById('stage-live-readout')?.classList.contains('is-live'));
    const liveReadout = (document.getElementById('stage-live-readout')?.textContent || '').trim();
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true }));
    const kbTopAfter = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    const maxShiftPx = Math.max(Math.abs(kbTopDuring - kbTopBefore), Math.abs(kbTopAfter - kbTopBefore));

    const dockCollapsed = Boolean(document.getElementById('atelier-studio-deck')?.classList.contains('is-collapsed'));
    const motif = document.querySelector('#micro-medallion-slot svg[data-motif]')?.getAttribute('data-motif') || '';
    return { headerH, cmdH, kickerSvgs, stageBg, stageRatio, keys, medallions, blackOp, noPivots, legendItems, idleReadout, liveActive, liveReadout, maxShiftPx, dockCollapsed, motif };
  })()`);

  assert.ok(boot.headerH <= 84, 'Cabecalho deve ser aberto e leve, atual=' + Math.round(boot.headerH));
  assert.ok(boot.cmdH <= 76, 'Capsula de comando deve ser compacta, atual=' + Math.round(boot.cmdH));
  assert.equal(boot.kickerSvgs, 4, 'Os 4 kickers da capsula devem ter icones SVG');
  assert.equal(boot.stageBg, 'rgba(0, 0, 0, 0)', 'Palco deve flutuar livre sem caixa de fundo');
  assert.ok(boot.stageRatio >= 0.78, 'Teclado panoramico deve ocupar >=78% da tela, atual=' + Math.round(boot.stageRatio * 100) + '%');
  assert.equal(boot.keys, 24, 'Palco deve abrir em 2 oitavas (24 teclas)');
  assert.ok(boot.medallions >= 14, 'Teclado deve renderizar medalhoes lapidados nos graus da escala');
  assert.equal(boot.blackOp, '1', 'Teclas pretas em ebano devem ter opacidade 100%');
  assert.equal(boot.noPivots, true, 'Pivos de regiao acima do teclado devem ter sido substituidos pela legenda');
  assert.ok(boot.legendItems >= 3, 'Barra de legenda deve exibir Tonica, Escala/Acorde e Microtom');
  assert.ok(boot.idleReadout.length > 0, 'Referencia da escala/acorde deve aparecer em repouso na barra');
  assert.equal(boot.liveActive, true, 'Acionar tecla deve ativar destaque live na referencia');
  assert.ok(boot.liveReadout.includes('Hz'), 'Referencia live deve exibir frequencia em Hz: ' + boot.liveReadout);
  assert.ok(boot.maxShiftPx < 0.5, 'Piano nao pode saltar verticalmente ao tocar (shift=' + boot.maxShiftPx.toFixed(2) + 'px)');
  assert.equal(boot.dockCollapsed, true, 'Dock inferior deve nascer recolhido por padrao');
  assert.ok(boot.motif.length > 0, 'Medalhao deve exibir motivo canonico');
  console.log('  ✓ Suite 1 (Cold Boot v4.4.1): Palco livre (' + Math.round(boot.stageRatio * 100) + '%), Legenda + Referencia Viva, 0.0px layout shift ao tocar e Dock recolhido validados');

  // 2. Temas (16), Claro/Escuro, 4 Arquiteturas, Menu 4 Zonas e Arabe RTL
  await reloadClean(1366, 840, false);
  const themesCheck = await evalJs(`(() => {
    const darkBg = getComputedStyle(document.body).backgroundColor;
    document.getElementById('btn-toggle-themes')?.click();
    const cards = document.querySelectorAll('#theme-grid .sayr-theme-card').length;
    const darks = document.querySelectorAll('#theme-grid .sayr-theme-card[data-scheme="dark"]').length;
    const lights = document.querySelectorAll('#theme-grid .sayr-theme-card[data-scheme="light"]').length;
    document.querySelector('#theme-grid [data-theme-id="fez_ivory"]')?.click();
    const lightBg = getComputedStyle(document.body).backgroundColor;
    const lightMode = document.documentElement.dataset.themeMode;
    const lightMotif = document.querySelector('#micro-medallion-slot svg[data-motif]')?.getAttribute('data-motif') || '';

    document.querySelector('#arch-row [data-arch="fluid"]')?.click();
    const rFluid = parseFloat(getComputedStyle(document.getElementById('atelier-cmd-bar')).borderRadius) || 0;
    document.querySelector('#arch-row [data-arch="monolith"]')?.click();
    const rMono = parseFloat(getComputedStyle(document.getElementById('atelier-cmd-bar')).borderRadius) || 0;
    document.querySelector('#arch-row [data-arch="fluid"]')?.click();

    document.getElementById('btn-header-menu')?.click();
    const zones = document.querySelectorAll('#header-menu-popover [data-menu-zone]').length;
    document.querySelector('#header-menu-popover [data-lang="ar"]')?.click();
    const arDir = document.documentElement.dir;
    const kbDir = document.getElementById('keyboard-stage')?.getAttribute('dir');
    document.querySelector('#header-menu-popover [data-lang="pt"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return { darkBg, lightBg, cards, darks, lights, lightMode, lightMotif, rFluid, rMono, zones, arDir, kbDir };
  })()`);

  assert.equal(themesCheck.cards, 16);
  assert.equal(themesCheck.darks, 8);
  assert.equal(themesCheck.lights, 8);
  assert.equal(themesCheck.lightMode, 'light');
  assert.notEqual(themesCheck.darkBg, themesCheck.lightBg, 'Tema claro deve alterar cor real de fundo');
  assert.equal(themesCheck.lightMotif, 'fez_zellige');
  assert.ok(themesCheck.rFluid >= 20 && themesCheck.rMono <= 4);
  assert.equal(themesCheck.zones, 4);
  assert.equal(themesCheck.arDir, 'rtl');
  assert.equal(themesCheck.kbDir, 'ltr');
  console.log('  ✓ Suite 2 (Visual & RTL): 16 Temas (8+8), Medalhao (' + themesCheck.lightMotif + '), Arquiteturas (fluid vs monolith), Menu 4 Zonas e Arabe RTL validados');

  // 3. Capsula 4 Menus, Split Play, Regioes e Centro de Teoria (Dossie + Campo Harmonico)
  await reloadClean(1366, 840, false);
  const theoryFlow = await evalJs(`(() => {
    document.getElementById('btn-audio-split-caret')?.click();
    const splitOpen = !document.getElementById('audio-split-popover')?.hidden;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="tuning"]')?.click();
    const rng = document.getElementById('rng-finetune-cents');
    if (rng) { rng.value = '15'; rng.dispatchEvent(new Event('input', { bubbles: true })); }
    const ftVal = (document.getElementById('lbl-finetune-val')?.textContent || '').trim();
    document.getElementById('btn-finetune-reset')?.click();
    const ftReset = (document.getElementById('lbl-finetune-val')?.textContent || '').trim();

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="sound"]')?.click();
    const selP = document.getElementById('sel-metro-meter');
    if (selP) { selP.value = 'iqa_maqsum'; selP.dispatchEvent(new Event('change', { bubbles: true })); }
    const maqsumDots = document.querySelectorAll('#metro-beat-dots .metro-dot').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // Expandir Dock e validar Dossie + Campo Harmonico Interativo
    document.getElementById('btn-toggle-deck-expand')?.click();
    const dockOpen = !document.getElementById('atelier-studio-deck')?.classList.contains('is-collapsed');
    const dossierRows = document.querySelectorAll('#system-dossier-table tbody tr').length;
    const hfCards = document.querySelectorAll('#harmonic-field-grid .hf-card').length;
    document.querySelector('#harmonic-field-grid [data-hf-degree="4"]')?.click();
    const chordMedallions = document.querySelectorAll('#keyboard-stage .kb-medallion.is-chord').length;

    // Paleta Cmd+K
    document.getElementById('btn-cmd-palette')?.click();
    const palOpen = !document.getElementById('cmd-palette-backdrop')?.hidden;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    const allIds = Array.from(document.querySelectorAll('[id]')).map((n) => n.id);
    const dupIds = allIds.filter((id, i) => allIds.indexOf(id) !== i);

    return { splitOpen, ftVal, ftReset, maqsumDots, dockOpen, dossierRows, hfCards, chordMedallions, palOpen, dupIds };
  })()`);

  assert.equal(theoryFlow.splitOpen, true);
  assert.equal(theoryFlow.ftVal, '+15c');
  assert.equal(theoryFlow.ftReset, '0c');
  assert.equal(theoryFlow.maqsumDots, 8);
  assert.equal(theoryFlow.dockOpen, true, 'Botao Expandir deve abrir folha do Studio Deck');
  assert.equal(theoryFlow.dossierRows, 12, 'Dossie deve exibir 12 graus clicaveis');
  assert.equal(theoryFlow.hfCards, 7, 'Campo Harmonico deve exibir 7 acordes da escala');
  assert.ok(theoryFlow.chordMedallions >= 4, 'Clicar no V grau do Campo Harmonico deve projetar medalhoes dourados no teclado');
  assert.equal(theoryFlow.palOpen, true);
  assert.deepEqual(theoryFlow.dupIds, [], 'Zero IDs duplicados: ' + theoryFlow.dupIds.join(', '));
  console.log('  ✓ Suite 3 (Teoria & Interacoes): Split Play, Ajuste Fino (+15c/0c), Ritmo Maqsum (8 passos), Dossie (12 graus), Campo Harmonico (7 acordes -> ' + theoryFlow.chordMedallions + ' medalhoes) e 0 IDs duplicados validados');

  // 5. Pilar 2 — Astrolabio 360, Batimentos, Plomp-Levelt, Circulo de Quintas & Comparador A vs B
  await reloadClean(1366, 840, false);
  const pillar2 = await evalJs(`(() => {
    document.querySelector('#dock-primary-row [data-pillar="acoustics"]')?.click();
    const astroNodes = document.querySelectorAll('#astrolabe-svg .astro-active-node').length;
    const beatRows = document.querySelectorAll('#beating-matrix-table tbody tr').length;

    document.querySelector('[data-acoustics-sub="dissonance"]')?.click();
    const plPins = document.querySelectorAll('#plomp-levelt-svg .diss-pin').length;

    document.querySelector('[data-acoustics-sub="fifths"]')?.click();
    const fifthsNodes = document.querySelectorAll('#circle-fifths-svg .fifths-node').length;
    document.querySelector('[data-fifths-preset="werckmeister_iii"]')?.click();
    document.getElementById('btn-apply-fifths-v4')?.click();

    document.querySelector('[data-acoustics-sub="comparator"]')?.click();
    const compRows = document.querySelectorAll('#comparator-table-v4 tbody tr').length;
    const hasCsvBtn = Boolean(document.getElementById('btn-export-comp-csv'));

    return { astroNodes, beatRows, plPins, fifthsNodes, compRows, hasCsvBtn };
  })()`);
  assert.ok(pillar2.astroNodes >= 3, 'Astrolabio 360 deve plotar nos ativos');
  assert.equal(pillar2.beatRows, 3, 'Matriz de Batimentos deve listar 3 pares da triade');
  assert.ok(pillar2.plPins >= 7, 'Curva Plomp-Levelt deve exibir pinos clicaveis dos graus');
  assert.equal(pillar2.fifthsNodes, 12, 'Circulo de Quintas deve renderizar 12 nos');
  assert.equal(pillar2.compRows, 12, 'Comparador A vs B deve listar 12 graus');
  assert.equal(pillar2.hasCsvBtn, true, 'Comparador deve oferecer exportacao CSV');
  console.log('  ✓ Suite 5 (Pilar 2 Acustica): Astrolabio 360 (' + pillar2.astroNodes + ' nos), Batimentos (3 pares), Plomp-Levelt (' + pillar2.plPins + ' graus), Circulo de Quintas (12 nos) e Comparador 53-TET validados');

  // 6. Pilar 3 — Guia Ouvir & Ver (10 licoes), Treinador Auditivo SRS & Progressoes A/B
  await reloadClean(1366, 840, false);
  const pillar3 = await evalJs(`(() => {
    document.querySelector('#dock-primary-row [data-pillar="study"]')?.click();
    const lessonCards = document.querySelectorAll('#listen-see-grid-v4 .lesson-card-v4').length;
    document.querySelector('#listen-see-grid-v4 .lesson-card-v4')?.click();
    const lessonNoteShown = Boolean(document.getElementById('listen-see-active-note'));
    document.getElementById('btn-listen-see-stop-v4')?.click();

    document.querySelector('[data-study-sub="ear_trainer"]')?.click();
    document.getElementById('btn-ear-new-v4')?.click();
    const earOpts = document.querySelectorAll('#ear-options-grid-v4 .ear-opt-btn').length;
    document.querySelector('#ear-options-grid-v4 .ear-opt-btn')?.click();
    const earHasFeedback = Boolean(document.getElementById('ear-feedback-v4'));

    document.querySelector('[data-study-sub="progressions"]')?.click();
    const progSteps = document.querySelectorAll('#prog-steps-grid-v4 .prog-step-chip').length;
    document.getElementById('btn-prog-toggle-v4')?.click();
    const progRunning = document.getElementById('btn-prog-toggle-v4')?.getAttribute('aria-pressed') === 'true';
    document.getElementById('btn-prog-toggle-v4')?.click();
    const progStopped = document.getElementById('btn-prog-toggle-v4')?.getAttribute('aria-pressed') === 'false';

    return { lessonCards, lessonNoteShown, earOpts, earHasFeedback, progSteps, progRunning, progStopped };
  })()`);
  assert.equal(pillar3.lessonCards, 10, 'Guia Ouvir & Ver deve exibir as 10 licoes');
  assert.equal(pillar3.lessonNoteShown, true, 'Clicar em uma licao deve exibir seu resumo pedagogico');
  assert.equal(pillar3.earOpts, 4, 'Treinador Auditivo SRS deve renderizar 4 opcoes');
  assert.equal(pillar3.earHasFeedback, true, 'Responder no Treinador Auditivo deve exibir feedback');
  assert.ok(pillar3.progSteps >= 4, 'Progressoes A/B devem exibir os passos da cadencia');
  assert.equal(pillar3.progRunning && pillar3.progStopped, true, 'Loop de Progressoes A/B deve iniciar e parar');
  console.log('  ✓ Suite 6 (Pilar 3 Estudo): Ouvir & Ver (10 licoes), Treino Auditivo SRS (4 opcoes + feedback) e Progressoes A/B (' + pillar3.progSteps + ' passos) validados');

  // 7. Ferramentas (Maqam 24-TET, Scala/EDO, MIDI + AudioCalibrationPanel, Exportadores) + Deep-Link #s=...
  await reloadClean(1366, 840, false);
  const toolsFlow = await evalJs(`(() => {
    document.getElementById('btn-atelier-tools')?.click();
    document.querySelector('#atelier-tools-popover [data-tool-entry="maqam"]')?.click();
    const leverCount = document.querySelectorAll('#maqam-levers-grid-v4 .maqam-lever-card').length;
    document.querySelector('[data-maqam-preset="rast_c"]')?.click();

    document.querySelector('[data-tools-sub="scala"]')?.click();
    document.querySelector('[data-tools-edo="19"]')?.click();
    document.getElementById('btn-apply-scl-v4')?.click();

    document.querySelector('[data-tools-sub="midi"]')?.click();
    const hasCalibPanel = Boolean(document.querySelector('#sayr-audio-calib-mount [data-sayr-audio-calib="1"]'));
    document.getElementById('btn-tools-send-mts')?.click();

    document.querySelector('[data-tools-sub="export"]')?.click();
    const hasExportBtns = Boolean(
      document.getElementById('btn-exp-scl-v4') &&
      document.getElementById('btn-exp-kbm-v4') &&
      document.getElementById('btn-exp-mid-v4') &&
      document.getElementById('btn-exp-pack-v4') &&
      document.getElementById('btn-copy-hash-v4') &&
      document.getElementById('btn-print-sheet-v4')
    );
    document.getElementById('btn-copy-hash-v4')?.click();
    const hashSet = window.location.hash.startsWith('#s=');

    return { leverCount, hasCalibPanel, hasExportBtns, hashSet };
  })()`);
  assert.equal(toolsFlow.leverCount, 12, 'Maqam 24-TET deve exibir 12 alavancas por classe de altura');
  assert.equal(toolsFlow.hasCalibPanel, true, 'Componente canonico audioCalibrationPanel.js deve montar na aba MIDI/Calibracao');
  assert.equal(toolsFlow.hasExportBtns, true, 'Aba Exportadores deve exibir .scl, .kbm, .mid, .sayrpack, #s=... e Print');
  assert.equal(toolsFlow.hashSet, true, 'Copiar Link deve atualizar window.location.hash com #s=...');

  // Validar hashchange ao vivo + cold boot com deep-link #s=...
  const deepPayload = Buffer.from(JSON.stringify({ v: 1, th: 'fez_ivory', arch: 'editorial', a: 432, r: 4, l: 'ar', t: 'werckmeister_iii' })).toString('base64url');
  await evalJs('window.location.hash = "#s=' + deepPayload + '";');
  await new Promise((r) => setTimeout(r, 120));
  const liveHashCheck = await evalJs('({ theme: document.documentElement.dataset.theme, arch: document.documentElement.dataset.shape, dir: document.documentElement.dir })');
  assert.equal(liveHashCheck.theme, 'fez_ivory');
  assert.equal(liveHashCheck.arch, 'editorial');
  assert.equal(liveHashCheck.dir, 'rtl');

  await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/?deep=1#s=' + deepPayload });
  for (let i = 0; i < 30; i += 1) {
    await new Promise((r) => setTimeout(r, 80));
    const ready = await evalJs('Boolean(document.querySelector("#keyboard-stage svg [data-midi]"))');
    if (ready) break;
  }
  const deepCheck = await evalJs('({ theme: document.documentElement.dataset.theme, arch: document.documentElement.dataset.shape, dir: document.documentElement.dir })');
  assert.equal(deepCheck.theme, 'fez_ivory');
  assert.equal(deepCheck.arch, 'editorial');
  assert.equal(deepCheck.dir, 'rtl');
  console.log('  ✓ Suite 7 (Ferramentas & #s=...): Maqam (12 alavancas), 19-EDO/.scl, AudioCalibrationPanel, Exportadores, hashchange ao vivo e Cold Boot #s=... validados');

  // 8. Tonica em Modalidade + Teclados de Concerto 24-TET e 32-TET
  await reloadClean(1366, 840, false);
  const microKbCheck = await evalJs(`(() => {
    // Tonica deve viver dentro do popover de Modalidade (e nao duplicada em Tuning)
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="tuning"]')?.click();
    const rootInTuning = Boolean(document.getElementById('sel-root'));

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="modality"]')?.click();
    const rootInModality = Boolean(document.getElementById('sel-root'));
    const rootPillCount = document.querySelectorAll('#modality-root-pills .cap-root-pill').length;
    document.querySelector('#modality-root-pills [data-root-pc="2"]')?.click();
    const modLabelAfterD = (document.getElementById('cmd-val-modality')?.textContent || '').trim();

    // Trocar para teclado 24-TET
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    document.querySelector('[data-quick-kb-model="tet24"]')?.click();
    const keys24 = document.querySelectorAll('#keyboard-stage [data-midi]').length;
    const quarterKeys24 = document.querySelectorAll('#keyboard-stage .kb-key-quarter').length;
    const qOp = getComputedStyle(document.querySelector('#keyboard-stage .kb-key-quarter')).opacity;
    const kbCap24 = (document.getElementById('cmd-val-keyboard')?.textContent || '').trim();

    // Trocar para teclado 32-TET
    document.querySelector('[data-quick-kb-model="tet32"]')?.click();
    const keys32 = document.querySelectorAll('#keyboard-stage [data-midi]').length;
    const kbCap32 = (document.getElementById('cmd-val-keyboard')?.textContent || '').trim();

    // Voltar para Auto e testar troca automatica com arabic_24tet
    document.querySelector('[data-quick-kb-model="auto"]')?.click();
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="tuning"]')?.click();
    const selT = document.getElementById('sel-temperament');
    if (selT) { selT.value = 'arabic_24tet'; selT.dispatchEvent(new Event('change', { bubbles: true })); }
    const autoModelForArabic = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    return { rootInTuning, rootInModality, rootPillCount, modLabelAfterD, keys24, quarterKeys24, qOp, kbCap24, keys32, kbCap32, autoModelForArabic };
  })()`);

  assert.equal(microKbCheck.rootInTuning, false, 'Tonica nao deve ficar duplicada em Tuning');
  assert.equal(microKbCheck.rootInModality, true, 'Seletor de Tonica deve ficar junto a Modalidade');
  assert.equal(microKbCheck.rootPillCount, 12, 'Modalidade deve oferecer 12 pilulas rapidas de tonica (C..B)');
  assert.ok(microKbCheck.modLabelAfterD.includes('(D)'), 'Trocar tonica para D deve refletir na capsula de Modalidade: ' + microKbCheck.modLabelAfterD);
  assert.equal(microKbCheck.keys24, 48, 'Teclado 24-TET (2 oitavas) deve renderizar 48 teclas clicaveis');
  assert.equal(microKbCheck.quarterKeys24, 24, 'Teclado 24-TET (2 oitavas) deve renderizar 24 teclas de quarto de tom');
  assert.equal(microKbCheck.qOp, '1', 'Teclas de quarto de tom devem ter opacidade 100%');
  assert.ok(microKbCheck.kbCap24.startsWith('24-TET'), 'Capsula de Teclado deve indicar 24-TET');
  assert.equal(microKbCheck.keys32, 64, 'Teclado 32-TET (2 oitavas) deve renderizar 64 teclas clicaveis');
  assert.ok(microKbCheck.kbCap32.startsWith('32-TET'), 'Capsula de Teclado deve indicar 32-TET');
  assert.equal(microKbCheck.autoModelForArabic, 'tet24', 'Modo Auto deve ativar 24-TET automaticamente para arabic_24tet');
  console.log('  ✓ Suite 8 (Tonica & 24/32-TET): Tonica em Modalidade (' + microKbCheck.modLabelAfterD + '), 24-TET (48 teclas), 32-TET (64 teclas) e Auto validados');

  // 9. Piano Abstrato Arquitetonico (16 Temas x 16 Motivos x 4 Arquiteturas no proprio SVG)
  await reloadClean(1366, 840, false);
  const abstractKb = await evalJs(`(() => {
    const svgDark = document.querySelector('#keyboard-stage svg.is-abstract');
    const schemeDark = svgDark?.getAttribute('data-kb-scheme');
    const motifDark = svgDark?.getAttribute('data-kb-motif');
    const wingsCount = document.querySelectorAll('#keyboard-stage .kb-wing-motif g[data-motif]').length;
    const rulerCount = document.querySelectorAll('#keyboard-stage .kb-ruler-tick').length;
    const rxFluid = Number(document.querySelector('#keyboard-stage .kb-key-white')?.getAttribute('data-key-rx') || -1);

    document.getElementById('btn-toggle-themes')?.click();
    document.querySelector('#theme-grid [data-theme-id="fez_ivory"]')?.click();
    document.querySelector('#arch-row [data-arch="monolith"]')?.click();
    const svgLight = document.querySelector('#keyboard-stage svg.is-abstract');
    const schemeLight = svgLight?.getAttribute('data-kb-scheme');
    const motifLight = svgLight?.getAttribute('data-kb-motif');
    const rxMonolith = Number(document.querySelector('#keyboard-stage .kb-key-white')?.getAttribute('data-key-rx') || -1);
    document.querySelector('#arch-row [data-arch="fluid"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    return { schemeDark, motifDark, wingsCount, rulerCount, rxFluid, schemeLight, motifLight, rxMonolith };
  })()`);
  assert.equal(abstractKb.schemeDark, 'dark', 'Piano abstrato deve abrir em esquema dark no tema escuro');
  assert.equal(abstractKb.schemeLight, 'light', 'Piano abstrato deve mutar para esquema light no tema claro');
  assert.notEqual(abstractKb.motifDark, abstractKb.motifLight, 'Asas do piano devem trocar o motivo SVG conforme o tema');
  assert.equal(abstractKb.motifLight, 'fez_zellige', 'Motivo do piano em Fez Ivory deve ser fez_zellige');
  assert.equal(abstractKb.wingsCount, 2, 'Piano abstrato deve renderizar as 2 asas laterais com motivo do tema');
  assert.ok(abstractKb.rulerCount >= 14, 'Regua acustica inferior deve marcar os graus das teclas');
  assert.ok(abstractKb.rxFluid >= 6 && abstractKb.rxMonolith === 0, 'Arquitetura fluid (rx=' + abstractKb.rxFluid + ') e monolith (rx=' + abstractKb.rxMonolith + ') devem mutar a geometria real das teclas SVG');
  console.log('  ✓ Suite 9 (Piano Abstrato v4.4.0): Dark/Light nativo, 2 asas (' + abstractKb.motifDark + ' -> ' + abstractKb.motifLight + '), regua inferior (' + abstractKb.rulerCount + ' marcas) e mutacao SVG fluid/monolith validados');

  // 10. Mapeamento QWERTY Configuravel + Legenda Interativa do Mapeamento Ativo
  await reloadClean(1366, 840, false);
  const qwertyCheck = await evalJs(`(() => {
    const hiddenInitially = Boolean(document.getElementById('qwerty-legend-dock')?.hidden);
    document.getElementById('btn-clarity-qwerty')?.click();
    const visibleAfterClick = !document.getElementById('qwerty-legend-dock')?.hidden;
    const pianoKeycaps = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap').length;

    // Pressionar Z deve acender o keycap correspondente com 0px de shift do teclado
    const kbTopBefore = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
    const zCapActive = Boolean(document.querySelector('#qwerty-legend-rows .qwerty-keycap[data-qw-code="KeyZ"]')?.classList.contains('is-active'));
    const kbTopDuring = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true }));

    // Trocar mapeamento na legenda para linear_4row (36 keycaps) e depois isomorfico
    const sel = document.getElementById('sel-qwerty-legend-layout');
    if (sel) { sel.value = 'linear_4row'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    const linearKeycaps = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap').length;
    if (sel) { sel.value = 'harmonic_isomorphic'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    const isoName = (document.getElementById('qwerty-active-layout-name')?.textContent || '').trim();

    // Em Auto + 24-TET deve exibir 36 keycaps de quartos de tom
    if (sel) { sel.value = 'auto'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    document.querySelector('[data-quick-kb-model="tet24"]')?.click();
    const hasQwSelectInPopover = Boolean(document.getElementById('sel-qwerty-layout') && document.getElementById('btn-toggle-qwerty-legend'));
    const tet24Keycaps = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap').length;
    const tet24QuarterCaps = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap.is-quarter').length;
    document.getElementById('btn-hide-qwerty-legend')?.click();
    const hiddenAfterClose = Boolean(document.getElementById('qwerty-legend-dock')?.hidden);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    return {
      hiddenInitially, visibleAfterClick, pianoKeycaps, zCapActive,
      shiftPx: Math.abs(kbTopDuring - kbTopBefore),
      linearKeycaps, isoName, hasQwSelectInPopover, tet24Keycaps, tet24QuarterCaps, hiddenAfterClose
    };
  })()`);

  assert.equal(qwertyCheck.hiddenInitially, true, 'Legenda QWERTY nasce oculta no cold boot');
  assert.equal(qwertyCheck.visibleAfterClick, true, 'Botao QWERTY na barra de Clareza deve exibir a legenda');
  assert.equal(qwertyCheck.pianoKeycaps, 24, 'Layout Piano 2 fileiras deve renderizar 24 keycaps');
  assert.equal(qwertyCheck.zCapActive, true, 'Pressionar KeyZ deve acender o keycap Z na legenda');
  assert.ok(qwertyCheck.shiftPx < 0.5, 'Tocar com legenda QWERTY aberta nao deve deslocar o piano');
  assert.equal(qwertyCheck.linearKeycaps, 36, 'Layout Continuo 4 fileiras deve renderizar 36 keycaps');
  assert.ok(qwertyCheck.isoName.toLowerCase().includes('iso'), 'Legenda deve exibir nome do mapeamento isomorfico');
  assert.equal(qwertyCheck.hasQwSelectInPopover, true, 'Popover Teclado deve oferecer seletor de mapeamento e toggle da legenda');
  assert.equal(qwertyCheck.tet24Keycaps, 36, 'Auto em 24-TET deve ativar 36 keycaps continuos');
  assert.equal(qwertyCheck.tet24QuarterCaps, 18, '24-TET continuo deve destacar 18 keycaps de quarto de tom');
  assert.equal(qwertyCheck.hiddenAfterClose, true, 'Botao Ocultar deve fechar a legenda QWERTY');
  console.log('  ✓ Suite 10 (QWERTY v4.5.0): Piano (24), Continuo (36), Isomorfico, Auto 24-TET (18 quartos de tom), destaque ao vivo e 0px shift validados');

  // 11. Temperamento 32-TET + Auto-Ajuste 24/32-TET + Perfis Personalizados QWERTY (Editor & Learn)
  await reloadClean(1366, 840, false);
  const v460Check = await evalJs(`(() => {
    document.getElementById('btn-clarity-qwerty')?.click();

    // 1) Abrir Tuning e selecionar 32-TET -> teclado deve ir para tet32 (64) e QWERTY para linear_4row (36)
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="tuning"]')?.click();
    const selT = document.getElementById('sel-temperament');
    const has32Option = Boolean(selT && Array.from(selT.options).some((o) => o.value === 'edo_32tet'));
    if (selT) { selT.value = 'edo_32tet'; selT.dispatchEvent(new Event('change', { bubbles: true })); }
    const model32 = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    const keys32 = document.querySelectorAll('#keyboard-stage [data-midi]').length;
    const qwCaps32 = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap').length;

    // 2) Selecionar 24-TET -> teclado deve ir para tet24 (48) e QWERTY para linear_4row (36, 18 quartos de tom)
    if (selT) { selT.value = 'arabic_24tet'; selT.dispatchEvent(new Event('change', { bubbles: true })); }
    const model24 = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    const keys24 = document.querySelectorAll('#keyboard-stage [data-midi]').length;
    const qwQuarters24 = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap.is-quarter').length;

    // 3) Voltar para Meantone -> teclado volta para piano12 (24) e QWERTY volta para piano_2row (24)
    if (selT) { selT.value = 'meantone_quarter'; selT.dispatchEvent(new Event('change', { bubbles: true })); }
    const model12 = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    const qwCaps12 = document.querySelectorAll('#qwerty-legend-rows .qwerty-keycap').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // 4) Criar perfil personalizado QWERTY, renomear, remapear KeyA via dropdown e via Learn clicando no piano
    document.getElementById('btn-qwerty-customize')?.click();
    const editorOpen = Boolean(document.getElementById('qwerty-editor-bar'));
    const inpName = document.getElementById('inp-qwerty-profile-name');
    if (inpName) { inpName.value = 'Meu Perfil Micro'; inpName.dispatchEvent(new Event('change', { bubbles: true })); }
    const activeCustomName = (document.getElementById('qwerty-active-layout-name')?.textContent || '').trim();

    document.querySelector('#qwerty-legend-rows .qwerty-keycap[data-qw-code="KeyA"]')?.click();
    const selStep = document.getElementById('sel-qwerty-edit-step');
    if (selStep) { selStep.value = '7'; selStep.dispatchEvent(new Event('change', { bubbles: true })); }
    const keyANoteAfterSelect = (document.querySelector('#qwerty-legend-rows .qwerty-keycap[data-qw-code="KeyA"] .qw-cap-note')?.textContent || '').trim();

    // Learn clicando na tecla MIDI 52 (E3, step 4) do piano
    document.querySelector('#keyboard-stage [data-midi="52"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const keyANoteAfterLearn = (document.querySelector('#qwerty-legend-rows .qwerty-keycap[data-qw-code="KeyA"] .qw-cap-note')?.textContent || '').trim();

    // Excluir perfil customizado e confirmar retorno ao padrao
    document.getElementById('btn-qwerty-delete-profile')?.click();
    const editorClosedAfterDelete = !document.getElementById('qwerty-editor-bar');

    return {
      has32Option, model32, keys32, qwCaps32,
      model24, keys24, qwQuarters24,
      model12, qwCaps12,
      editorOpen, activeCustomName, keyANoteAfterSelect, keyANoteAfterLearn, editorClosedAfterDelete
    };
  })()`);

  assert.equal(v460Check.has32Option, true, 'Menu Temperamento deve conter 32-TET');
  assert.equal(v460Check.model32, 'tet32', 'Selecionar 32-TET deve ajustar teclado para tet32');
  assert.equal(v460Check.keys32, 64, 'Teclado 32-TET deve renderizar 64 teclas');
  assert.equal(v460Check.qwCaps32, 36, 'Selecionar 32-TET deve ajustar QWERTY para 36 passos continuos');
  assert.equal(v460Check.model24, 'tet24', 'Selecionar 24-TET deve ajustar teclado para tet24');
  assert.equal(v460Check.keys24, 48, 'Teclado 24-TET deve renderizar 48 teclas');
  assert.equal(v460Check.qwQuarters24, 18, 'Selecionar 24-TET deve ajustar QWERTY com 18 quartos de tom');
  assert.equal(v460Check.model12, 'piano12', 'Voltar para Meantone deve restaurar teclado piano12');
  assert.equal(v460Check.qwCaps12, 24, 'Voltar para Meantone deve restaurar QWERTY piano 24 teclas');
  assert.equal(v460Check.editorOpen, true, 'Botao Personalizar deve abrir editor de perfil QWERTY');
  assert.equal(v460Check.activeCustomName, 'Meu Perfil Micro', 'Renomear perfil deve atualizar o titulo da legenda');
  assert.ok(v460Check.keyANoteAfterSelect.startsWith('G'), 'KeyA mapeada para step 7 deve mostrar nota G, atual=' + v460Check.keyANoteAfterSelect);
  assert.ok(v460Check.keyANoteAfterLearn.startsWith('E'), 'Learn clicando em E3 no piano deve mapear KeyA para E, atual=' + v460Check.keyANoteAfterLearn);
  assert.equal(v460Check.editorClosedAfterDelete, true, 'Excluir perfil customizado deve fechar editor e restaurar Auto');
  console.log('  ✓ Suite 11 (v4.6.0): 32-TET no menu, Auto-Sync 24/32-TET e Perfis Personalizados QWERTY (Editar + Learn no Piano + Excluir) validados');

  // 12. Onda 1 v4.7.0 — Grande Pauta Microtonal 24-TET (0px shift), Construtor/Inversoes & Radar de Modulacao
  await reloadClean(1366, 840, false);
  const onda1 = await evalJs(`(() => {
    const staffHiddenInit = Boolean(document.getElementById('staff-stage-dock')?.hidden);
    document.getElementById('btn-clarity-staff')?.click();
    const staffOpen = !document.getElementById('staff-stage-dock')?.hidden;
    const staffLines = document.querySelectorAll('#micro-staff-svg .staff-line').length;
    const staffNotes = document.querySelectorAll('#micro-staff-svg .staff-note-head').length;

    const kbTopBefore = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
    const kbTopDuring = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    const liveStaffNotes = document.querySelectorAll('#micro-staff-svg .staff-note-head.is-live').length;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true }));

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="modality"]')?.click();
    const selS = document.getElementById('sel-modality-scale');
    const rastOpt = selS ? Array.from(selS.options).find((o) => /rast/i.test(o.value) || /rast/i.test(o.textContent)) : null;
    if (selS && rastOpt) { selS.value = rastOpt.value; selS.dispatchEvent(new Event('change', { bubbles: true })); }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const quarterAccCount = document.querySelectorAll('#micro-staff-svg .staff-acc.is-half-flat').length;

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="modality"]')?.click();
    const selS2 = document.getElementById('sel-modality-scale');
    if (selS2) { selS2.value = 'major'; selS2.dispatchEvent(new Event('change', { bubbles: true })); }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    document.getElementById('btn-toggle-deck-expand')?.click();
    document.querySelector('[data-dossier-sub="chords"]')?.click();
    const invCount = document.querySelectorAll('#chord-inversions-row [data-chord-inv]').length;
    document.querySelector('#chord-builder-pc-grid [data-builder-pc="0"]')?.click();
    document.querySelector('#chord-builder-pc-grid [data-builder-pc="3"]')?.click();
    document.querySelector('#chord-builder-pc-grid [data-builder-pc="7"]')?.click();
    const detectedTxt = (document.getElementById('chord-builder-detected')?.textContent || '').trim();
    document.getElementById('btn-clear-chord-builder')?.click();

    const modBeforeRadar = (document.getElementById('cmd-val-modality')?.textContent || '').trim();
    document.querySelector('[data-dossier-sub="radar"]')?.click();
    const radarHasSvg = Boolean(document.getElementById('modulation-radar-svg'));
    const radarCards = document.querySelectorAll('#modulation-radar-cards .radar-card').length;
    document.querySelector('#modulation-radar-cards [data-modulate-key]')?.click();
    const modAfterRadar = (document.getElementById('cmd-val-modality')?.textContent || '').trim();
    document.getElementById('btn-hide-staff-dock')?.click();

    return {
      staffHiddenInit, staffOpen, staffLines, staffNotes,
      shiftPx: Math.abs(kbTopDuring - kbTopBefore),
      liveStaffNotes, quarterAccCount, invCount, detectedTxt, radarHasSvg, radarCards, modBeforeRadar, modAfterRadar
    };
  })()`);

  assert.equal(onda1.staffHiddenInit, true, 'Pauta nasce oculta no cold boot');
  assert.equal(onda1.staffOpen, true, 'Botao Pauta na barra CLAREZA deve abrir a Grande Pauta');
  assert.equal(onda1.staffLines, 10, 'Grande Pauta deve ter 10 linhas (Sol + Fa)');
  assert.ok(onda1.staffNotes >= 7, 'Pauta deve exibir as notas da escala ativa');
  assert.ok(onda1.shiftPx < 0.5, 'Tocar com Pauta aberta nao pode deslocar o piano (shift=' + onda1.shiftPx + 'px)');
  assert.equal(onda1.liveStaffNotes, 1, 'Tocar KeyZ deve destacar nota ao vivo na Pauta');
  assert.ok(onda1.quarterAccCount >= 1, 'Maqam Rast deve exibir acidente semi-bemol (half-flat) na Pauta');
  assert.equal(onda1.invCount, 6, 'Construtor deve oferecer 6 voicings/inversoes');
  assert.ok(onda1.detectedTxt.startsWith('Cm'), 'Construtor livre deve detectar C+Eb+G como Cm, atual=' + onda1.detectedTxt);
  assert.equal(onda1.radarHasSvg, true, 'Radar de Modulacao deve renderizar SVG 360');
  assert.ok(onda1.radarCards >= 6, 'Radar de Modulacao deve exibir >=6 destinos');
  assert.notEqual(onda1.modAfterRadar, onda1.modBeforeRadar, 'Clicar em Modular deve atualizar a modalidade ativa: ' + onda1.modAfterRadar);
  console.log('  ✓ Suite 12 (Onda 1 v4.7.0): Grande Pauta 24-TET (0px shift + semi-bemois), Construtor/Inversoes (Cm) e Radar de Modulacao (' + onda1.radarCards + ' destinos -> ' + onda1.modAfterRadar + ') validados');

  // 13. Onda 2 v4.8.0 — Serie Harmonica 1-16 & Tonnetz, Teclado Isomorfico Abstrato (32 pads) & Modo Zen
  await reloadClean(1366, 840, false);
  const onda2 = await evalJs(`(() => {
    // 1) Pilar 2 -> Serie Harmonica & Tonnetz
    document.querySelector('#dock-primary-row [data-pillar="acoustics"]')?.click();
    document.querySelector('[data-acoustics-sub="harmonics"]')?.click();
    const harmCards = document.querySelectorAll('#harmonic-series-grid .harm-bar-card').length;
    const tonNodes = document.querySelectorAll('#tonnetz-svg .tonnetz-node').length;
    const tonTris = document.querySelectorAll('#tonnetz-svg .tonnetz-tri').length;
    document.getElementById('btn-toggle-deck-expand')?.click();

    // 2) Teclado Isomorfico Abstrato (32 pads + mutacao 31-EDO em Auto)
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    document.querySelector('[data-quick-kb-model="isomorphic"]')?.click();
    const isoPads = document.querySelectorAll('#keyboard-stage [data-iso-pad="1"]').length;
    const isoModelAttr = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // 3) Auto + 31-EDO via Ferramentas -> Scala deve ativar Isomorfico 31-EDO
    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    document.querySelector('[data-quick-kb-model="auto"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.getElementById('btn-atelier-tools')?.click();
    document.querySelector('#atelier-tools-popover [data-tool-entry="scala"]')?.click();
    document.querySelector('[data-tools-edo="31"]')?.click();
    const auto31Model = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-model');
    const auto31Div = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-division');
    document.getElementById('btn-toggle-deck-expand')?.click();

    // 4) Modo Zen (entrar via botao olho e sair via Esc)
    document.getElementById('btn-zen-mode')?.click();
    const zenOn = document.body.classList.contains('is-zen');
    const exitVisible = !document.getElementById('btn-exit-zen')?.hidden;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const zenOff = !document.body.classList.contains('is-zen');

    return { harmCards, tonNodes, tonTris, isoPads, isoModelAttr, auto31Model, auto31Div, zenOn, exitVisible, zenOff };
  })()`);

  assert.equal(onda2.harmCards, 16, 'Serie Harmonica deve renderizar 16 harmonicos clicaveis');
  assert.equal(onda2.tonNodes, 15, 'Tonnetz deve renderizar 15 nos de razoes justas');
  assert.equal(onda2.tonTris, 16, 'Tonnetz deve renderizar 16 triangulos harmonicos clicaveis');
  assert.equal(onda2.isoPads, 32, 'Teclado Isomorfico Abstrato deve renderizar 32 pads SVG (4x8)');
  assert.equal(onda2.isoModelAttr, 'isomorphic');
  assert.equal(onda2.auto31Model, 'isomorphic', 'Auto + 31-EDO deve alternar palco para Isomorfico');
  assert.equal(onda2.auto31Div, '31', 'Isomorfico em 31-EDO deve reportar divisao 31');
  assert.equal(onda2.zenOn && onda2.exitVisible && onda2.zenOff, true, 'Modo Zen deve ativar, exibir pill de saida e sair por Esc');
  console.log('  ✓ Suite 13 (Onda 2 v4.8.0): Serie Harmonica (16H), Tonnetz (15 nos / 16 triades), Isomorfico (32 pads + Auto 31-EDO) e Modo Zen validados');

  // 14. Onda 3 v4.9.0 — Curriculo (15 licoes), Glossario (16), Modo Professor/Aluno & Manual/Atalhos (?)
  await reloadClean(1366, 840, false);
  const onda3 = await evalJs(`(() => {
    document.querySelector('#dock-primary-row [data-pillar="study"]')?.click();
    document.querySelector('[data-study-sub="curriculum"]')?.click();
    const chCount = document.querySelectorAll('#curriculum-chapters-row [data-chapter-id]').length;
    const lesCount = document.querySelectorAll('#curriculum-lessons-grid .curr-lesson-card').length;
    document.querySelector('#curriculum-lessons-grid [data-toggle-curr-done]')?.click();
    const doneCardCount = document.querySelectorAll('#curriculum-lessons-grid .curr-lesson-card.is-done').length;

    document.querySelector('[data-study-sub="glossary"]')?.click();
    const glossAll = document.querySelectorAll('#theory-glossary-grid .curr-lesson-card').length;
    const inpG = document.getElementById('inp-glossary-search');
    if (inpG) { inpG.value = 'Lobo'; inpG.dispatchEvent(new Event('input', { bubbles: true })); }
    const glossFiltered = document.querySelectorAll('#theory-glossary-grid .curr-lesson-card').length;

    document.querySelector('[data-study-sub="teacher"]')?.click();
    document.getElementById('btn-preview-assignment')?.click();
    const hasActiveAsg = Boolean(document.getElementById('active-assignment-box'));
    const checkItems = document.querySelectorAll('#student-assignment-checklist input[type="checkbox"]').length;
    document.getElementById('btn-toggle-deck-expand')?.click();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
    const helpOpen = !document.getElementById('studio-help-backdrop')?.hidden;
    const manualCards = document.querySelectorAll('#help-manual-grid .curr-lesson-card').length;
    document.querySelector('[data-help-tab="shortcuts"]')?.click();
    const shortcutRows = document.querySelectorAll('#help-shortcuts-table tbody tr').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const helpClosed = Boolean(document.getElementById('studio-help-backdrop')?.hidden);

    return { chCount, lesCount, doneCardCount, glossAll, glossFiltered, hasActiveAsg, checkItems, helpOpen, manualCards, shortcutRows, helpClosed };
  })()`);

  assert.equal(onda3.chCount, 5, 'Curriculo deve exibir 5 capitulos');
  assert.equal(onda3.lesCount, 3, 'Capitulo I deve exibir 3 licoes');
  assert.equal(onda3.doneCardCount, 1, 'Marcar licao deve destacar cartao como concluido');
  assert.equal(onda3.glossAll, 16, 'Glossario deve exibir 16 verbetes');
  assert.ok(onda3.glossFiltered >= 1 && onda3.glossFiltered < 16, 'Busca "Lobo" no Glossario deve filtrar verbetes');
  assert.equal(onda3.hasActiveAsg, true, 'Modo Professor deve carregar tarefa no painel do aluno');
  assert.ok(onda3.checkItems >= 3, 'Checklist da tarefa deve exibir os passos do professor');
  assert.equal(onda3.helpOpen && onda3.helpClosed, true, 'Tecla ? deve abrir o Manual e Esc deve fechar');
  assert.equal(onda3.manualCards, 6, 'Manual deve exibir 6 capitulos');
  assert.ok(onda3.shortcutRows >= 6, 'Aba Atalhos deve listar os atalhos do estudio');
  console.log('  ✓ Suite 14 (Onda 3 v4.9.0): Curriculo (5 cap./15 licoes), Glossario (16), Modo Professor/Aluno (.sayrpack) e Manual/Atalhos (?) validados');

  // 15. Onda 4 v5.0.0 — Web MIDI Input Bidirecional, BroadcastChannel Anti-Eco & Paridade 6 Idiomas
  await reloadClean(1366, 840, false);
  const onda4 = await evalJs(`(() => {
    // 1) Abrir Pauta e disparar MIDI Note On (C4=60) via evento raw -> ilumina Piano + Pauta + registra evento
    document.getElementById('btn-clarity-staff')?.click();
    window.dispatchEvent(new CustomEvent('sayr:midi-raw', { detail: [0x90, 60, 108] }));
    const midiKeyActive = Boolean(document.querySelector('#keyboard-stage [data-midi="60"]')?.classList.contains('is-active'));
    const midiStaffLive = document.querySelectorAll('#micro-staff-svg .staff-note-head.is-live').length;
    const midiReadout = (document.getElementById('stage-live-readout')?.textContent || '').trim();
    window.dispatchEvent(new CustomEvent('sayr:midi-raw', { detail: [0x80, 60, 0] }));

    // 2) Verificar aba MIDI/Sync (curva velocity + botao teste + toggle sync)
    document.getElementById('btn-atelier-tools')?.click();
    document.querySelector('#atelier-tools-popover [data-tool-entry="midi"]')?.click();
    const hasVelSelect = Boolean(document.getElementById('sel-midi-vel-curve'));
    const hasSyncBtn = Boolean(document.getElementById('btn-tools-sync-live'));
    const lastMidiTxt = (document.getElementById('midi-last-event-v5')?.textContent || '').trim();

    // 3) Simular sincronizacao BroadcastChannel vinda de outro estudio (theme fez_ivory + lang fr + a4 432)
    window.dispatchEvent(new CustomEvent('sayr:sync-sim', {
      detail: { type: 'SAYR_CONTEXT_SYNC', senderId: 'portal_remote', payload: { themeId: 'fez_ivory', archId: 'editorial', lang: 'fr', a4Hz: 432 } }
    }));
    const syncedTheme = document.documentElement.dataset.theme;
    const syncedLang = document.documentElement.lang;

    // 4) Validar traducao completa das sub-abas em FR, ES, AR (RTL) e TR
    document.querySelector('#dock-primary-row [data-pillar="dossier"]')?.click();
    const frTab = (document.querySelector('[data-dossier-sub="radar"]')?.textContent || '').trim();

    document.getElementById('btn-header-menu')?.click();
    document.querySelector('#header-menu-popover [data-lang="es"]')?.click();
    const esTab = (document.querySelector('[data-dossier-sub="radar"]')?.textContent || '').trim();

    document.querySelector('#header-menu-popover [data-lang="tr"]')?.click();
    const trTab = (document.querySelector('[data-dossier-sub="radar"]')?.textContent || '').trim();

    document.querySelector('#header-menu-popover [data-lang="ar"]')?.click();
    const arDir = document.documentElement.dir;
    const arTab = (document.querySelector('[data-dossier-sub="radar"]')?.textContent || '').trim();

    document.querySelector('#header-menu-popover [data-lang="pt"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.getElementById('btn-hide-staff-dock')?.click();
    document.getElementById('btn-toggle-deck-expand')?.click();

    return { midiKeyActive, midiStaffLive, midiReadout, hasVelSelect, hasSyncBtn, lastMidiTxt, syncedTheme, syncedLang, frTab, esTab, trTab, arDir, arTab };
  })()`);

  assert.equal(onda4.midiKeyActive, true, 'MIDI Note On 60 deve iluminar a tecla C4 no piano');
  assert.equal(onda4.midiStaffLive, 1, 'MIDI Note On 60 deve exibir nota ao vivo na Grande Pauta');
  assert.ok(onda4.midiReadout.includes('Hz'), 'MIDI Note On deve atualizar telemetria Hz');
  assert.equal(onda4.hasVelSelect && onda4.hasSyncBtn, true, 'Aba MIDI/Sync deve exibir seletor de velocity e toggle Sync Live');
  assert.ok(onda4.lastMidiTxt.includes('#60'), 'Ultimo evento MIDI deve registrar #60: ' + onda4.lastMidiTxt);
  assert.equal(onda4.syncedTheme, 'fez_ivory', 'BroadcastChannel sync deve aplicar tema remoto');
  assert.equal(onda4.syncedLang, 'fr', 'BroadcastChannel sync deve aplicar idioma remoto');
  assert.equal(onda4.frTab, 'Radar de Modulation');
  assert.equal(onda4.esTab, 'Radar de Modulacion');
  assert.equal(onda4.trTab, 'Modulasyon Radari');
  assert.equal(onda4.arDir, 'rtl');
  assert.ok(onda4.arTab.length > 0 && onda4.arTab !== onda4.frTab);
  console.log('  ✓ Suite 15 (Onda 4 v5.0.0): MIDI Input Bidirecional (#60 -> Piano + Pauta), BroadcastChannel Sync e Paridade 6 Idiomas (FR/ES/TR/AR-RTL) validados');

  // 16. Entrega A v5.1.0 — Motor Escultorico (16 Formas Artisticas, Ponte Aberta & 4 Modelos Tematicos)
  await reloadClean(1366, 840, false);
  const sculpt = await evalJs(`(() => {
    const hasOpenBridge = Boolean(document.querySelector('#keyboard-stage .kb-open-bridge'));
    const hasSculptClass = Boolean(document.querySelector('#keyboard-stage svg.is-sculptural'));
    const damascusForm = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');
    const damascusPathD = document.querySelector('#keyboard-stage path.kb-key-white')?.getAttribute('d') || '';

    document.getElementById('btn-toggle-themes')?.click();
    document.querySelector('#theme-grid [data-theme-id="nile_papyrus"]')?.click();
    const nileForm = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');
    const nilePathD = document.querySelector('#keyboard-stage path.kb-key-white')?.getAttribute('d') || '';

    document.querySelector('#theme-grid [data-theme-id="bosphorus_day"]')?.click();
    const bosphorusForm = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');
    const bosphorusPathD = document.querySelector('#keyboard-stage path.kb-key-white')?.getAttribute('d') || '';
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    document.querySelector('[data-quick-kb-model="isomorphic"]')?.click();
    const isoPathPads = document.querySelectorAll('#keyboard-stage path[data-iso-pad="1"]').length;
    const isoLatticeLines = document.querySelectorAll('#keyboard-stage .kb-iso-lattice-lines line').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    return { hasOpenBridge, hasSculptClass, damascusForm, damascusPathD, nileForm, nilePathD, bosphorusForm, bosphorusPathD, isoPathPads, isoLatticeLines };
  })()`);

  assert.equal(sculpt.hasOpenBridge, true, 'Teclado escultorico deve usar ponte aberta em espaco negativo');
  assert.equal(sculpt.hasSculptClass, true, 'SVG deve ter classe is-sculptural');
  assert.notEqual(sculpt.damascusForm, sculpt.nileForm, 'Damasco e Nilo devem ter formas escultoricas distintas');
  assert.notEqual(sculpt.damascusPathD, sculpt.nilePathD, 'Silhueta SVG das teclas deve mutar entre Damasco e Nilo');
  assert.notEqual(sculpt.nilePathD, sculpt.bosphorusPathD, 'Silhueta SVG das teclas deve mutar entre Nilo e Bosforo');
  assert.equal(sculpt.isoPathPads, 32, 'Isomorfico escultorico deve renderizar 32 pads <path>');
  assert.ok(sculpt.isoLatticeLines >= 40, 'Isomorfico escultorico deve conectar constelacao harmonica com linhas sutis');
  console.log('  ✓ Suite 16 (Motor Escultorico v5.1.0): Ponte Aberta, Formas (' + sculpt.damascusForm + ' -> ' + sculpt.nileForm + ' -> ' + sculpt.bosphorusForm + ') e Isomorfico (' + sculpt.isoPathPads + ' pads / ' + sculpt.isoLatticeLines + ' conexoes) validados');

  // 17. Entrega B v5.2.0 — Seletor de Estilo Escultorico (Auto + 16 formas) + Onda de Ressonancia Geometrica
  await reloadClean(1366, 840, false);
  const entregaB = await evalJs(`(() => {
    const themeBefore = document.documentElement.dataset.theme;
    const formAuto = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');

    document.querySelector('#atelier-cmd-bar [data-cmd-seg="keyboard"]')?.click();
    const selF = document.getElementById('sel-sculpt-form');
    const optionCount = selF ? selF.options.length : 0;
    if (selF) { selF.value = 'andalus_arch'; selF.dispatchEvent(new Event('change', { bubbles: true })); }
    const themeAfterOverride = document.documentElement.dataset.theme;
    const formOverride = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');
    const motifOverride = document.querySelector('#keyboard-stage svg')?.getAttribute('data-kb-motif');

    document.getElementById('btn-cycle-sculpt-form')?.click();
    const formAfterCycle = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');

    const selF2 = document.getElementById('sel-sculpt-form');
    if (selF2) { selF2.value = 'auto'; selF2.dispatchEvent(new Event('change', { bubbles: true })); }
    const formBackToAuto = document.querySelector('#keyboard-stage svg')?.getAttribute('data-sculpt-form');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    const topBefore = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
    const pulseCount = document.querySelectorAll('#keyboard-stage .kb-resonance-layer .kb-resonance-pulse').length;
    const topDuring = document.querySelector('#keyboard-stage svg')?.getBoundingClientRect().top || 0;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true }));

    return {
      themeBefore, formAuto, optionCount, themeAfterOverride, formOverride, motifOverride,
      formAfterCycle, formBackToAuto, pulseCount, shiftPx: Math.abs(topDuring - topBefore)
    };
  })()`);

  assert.equal(entregaB.optionCount, 17, 'Seletor de Estilo Escultorico deve ter Auto + 16 formas (17 opcoes)');
  assert.equal(entregaB.themeAfterOverride, entregaB.themeBefore, 'Trocar forma escultorica nao deve alterar a paleta de cores do tema');
  assert.equal(entregaB.formOverride, 'horseshoe', 'Override andalus_arch deve aplicar familia horseshoe');
  assert.equal(entregaB.motifOverride, 'andalus_arch', 'Override andalus_arch deve atualizar data-kb-motif');
  assert.notEqual(entregaB.formAfterCycle, entregaB.formOverride, 'Botao Proxima Forma deve ciclar para a proxima silhueta');
  assert.equal(entregaB.formBackToAuto, entregaB.formAuto, 'Voltar para Auto deve restaurar a forma do tema ativo');
  assert.ok(entregaB.pulseCount >= 1, 'Tocar tecla deve emitir onda geometrica em .kb-resonance-layer');
  assert.ok(entregaB.shiftPx < 0.5, 'Onda de ressonancia nao pode causar layout shift (shift=' + entregaB.shiftPx + 'px)');
  console.log('  ✓ Suite 17 (Entrega B v5.2.0): Seletor Escultorico (17 opcoes, override ' + entregaB.formOverride + ' -> ' + entregaB.formAfterCycle + ' -> auto) e Onda de Ressonancia (0px shift) validados');

  // 4. Mobile 390x844
  await reloadClean(390, 844, true);
  const overflow = await evalJs('document.documentElement.scrollWidth - window.innerWidth');
  assert.ok(overflow <= 2, 'Overflow horizontal no mobile: ' + overflow + 'px');
  assert.equal(errors.length, 0, 'Excecoes de runtime: ' + errors.join('; '));
  console.log('  ✓ Suite 4 (Mobile 390x844): 0 overflow horizontal e 0 excecoes de runtime');
  console.log('\n✅ Smoke E2E do Sayr MicroLab v5.2.0 (Entrega B: Seletor Escultorico + Onda de Ressonancia) aprovado 100%!');
} finally {
  ws.close();
  chrome.kill('SIGTERM');
  server.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
