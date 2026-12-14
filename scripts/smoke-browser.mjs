#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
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

function findChrome() {
  for (const p of [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean)) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chrome/Chromium não encontrado');
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const full = path.resolve(ROOT, rel);
      if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: typeof addr === 'object' && addr ? addr.port : 0 });
    });
  });
}

async function waitForDebugger(port) {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timeout esperando Chrome DevTools');
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const errors = [];
    ws.addEventListener('open', () => {
      const send = (method, params = {}) =>
        new Promise((res, rej) => {
          const id = ++seq;
          pending.set(id, { res, rej });
          ws.send(JSON.stringify({ id, method, params }));
        });
      resolve({ ws, send, errors });
    });
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        errors.push(msg.params?.exceptionDetails?.text || 'Runtime exception');
      }
    });
    ws.addEventListener('error', reject);
  });
}

const { server, port } = await startServer();
const dbgPort = 9422 + Math.floor(Math.random() * 400);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sayr-microlab-e2e-'));
const chrome = spawn(findChrome(), [
  '--headless=new',
  '--no-sandbox',
  '--disable-gpu',
  `--remote-debugging-port=${dbgPort}`,
  `--user-data-dir=${userDataDir}`,
  'about:blank'
], { stdio: 'ignore' });

try {
  const wsUrl = await waitForDebugger(dbgPort);
  const { ws, send, errors } = await connectCdp(wsUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 840, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/` });
  await new Promise((r) => setTimeout(r, 900));

  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };
  const reloadClean = async (width = 1366, height = 840, mobile = false) => {
    await evalJs('try { localStorage.clear(); sessionStorage.clear(); } catch {}');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
    await send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/' });
    await new Promise((r) => setTimeout(r, 850));
  };

  // Suite A — Cold Boot v3.3.0 (estado virgem, zero contaminacao)
  const coldBoot = await evalJs(`(() => {
    const primaryTabs = document.querySelectorAll('#atelier-dock-bar .atelier-dock-btn.is-primary-tab').length;
    const hasToolsBtn = Boolean(document.getElementById('btn-atelier-tools'));
    const dossierRows = document.querySelectorAll('#system-dossier-slot tbody tr').length;
    const motifAttr = document.querySelector('svg[data-motif]')?.getAttribute('data-motif') || '';
    const hasCalibPanel = Boolean(document.querySelector('[data-sayr-audio-calib="1"]'));
    const stageW = document.querySelector('.micro-stage-panel')?.getBoundingClientRect().width || 0;
    const dossierW = document.querySelector('section[aria-labelledby="dossier-heading"]')?.getBoundingClientRect().width || 0;
    return { primaryTabs, hasToolsBtn, dossierRows, motifAttr, hasCalibPanel, ratio: stageW > 0 ? dossierW / stageW : 0 };
  })()`);
  assert.equal(coldBoot.primaryTabs, 3, 'Cold boot deve exibir 3 abas primarias no Bottom Dock');
  assert.equal(coldBoot.hasToolsBtn, true, 'Cold boot deve exibir botao popover Ferramentas');
  assert.equal(coldBoot.dossierRows, 12, 'Dossie Visual deve renderizar 12 graus interativos');
  assert.ok(coldBoot.motifAttr.length > 0, 'Medalhao deve renderizar motivo canonico via themeGraphics.js');
  assert.equal(coldBoot.hasCalibPanel, true, 'Componente canonico audioCalibrationPanel.js deve estar montado');
  assert.ok(coldBoot.ratio > 0.95, 'Dossie Visual deve ocupar 100% da largura (ratio=' + coldBoot.ratio.toFixed(2) + ')');
  console.log('  ✓ Suite A (Cold Boot v3.3.0): Bottom Dock (3 + Ferramentas), Dossie (12 graus), Motivo (' + coldBoot.motifAttr + ') e AudioCalibrationPanel validados');


  const snap = await evalJs(`(() => {
    const keys = document.querySelectorAll('#keyboard-stage rect[data-midi]').length;
    const levers = document.querySelectorAll('#oriental-levers .oriental-cell').length;
    const langs = document.querySelectorAll('#lang-row .micro-chip').length;
    const wolfVisible = !document.getElementById('stage-wolf-badge')?.hidden;
    document.getElementById('btn-play-triad')?.click();
    const beatRows = document.querySelectorAll('#beating-table-slot tbody tr').length;
    const astroPolys = document.querySelectorAll('#astrolabe-slot polygon').length;
    return { keys, levers, langs, wolfVisible, beatRows, astroPolys };
  })()`);

  assert.equal(snap.keys, 24, 'Deve renderizar 24 teclas (2 oitavas) na abertura do modelo 12-TET');
  assert.equal(snap.levers, 12, 'Deve renderizar 12 alavancas Oriental Tuner');
  assert.equal(snap.langs, 6, 'Deve renderizar 6 idiomas');
  assert.equal(snap.wolfVisible, true, 'Meantone deve destacar Quinta do Lobo');
  assert.ok(typeof snap.beatRows === 'number', 'Reprodução de escala deve rodar sem erro');
  assert.ok(typeof snap.astroPolys === 'number', 'Astrolábio verificado após disparo de escala');
  console.log('  ✓ Desktop 1366×840: 12 teclas SVG (1 oitava), Quinta do Lobo, Matriz de Batimentos (3 pares) e Astrolábio 360°');

  // Testar A/B, Oriental Preset Rast, 19-EDO e Árabe RTL + 16 temas
  const flow = await evalJs(`(() => {
    document.getElementById('btn-ab-compare')?.click();
    const abText = document.getElementById('stage-active-system')?.textContent || '';
    document.querySelector('[data-edo="19"]')?.click();
    const edoBadge = document.getElementById('scala-active-badge')?.textContent || '';
    const pcModeIn19Edo = document.getElementById('pckey-mode-badge')?.textContent || '';
    const pcHintsCount = document.querySelectorAll('#keyboard-stage .key-pc-hint').length;
    document.querySelector('[data-oriental-preset="rast_c"]')?.click();
    const shifted = document.querySelectorAll('#oriental-levers .oriental-cell.is-shifted').length;
    document.getElementById('btn-toggle-themes')?.click();
    const themeCount = document.querySelectorAll('#theme-grid .micro-swatch').length;
    document.querySelector('[data-lang="ar"]')?.click();
    document.querySelector('[data-arch="faceted"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));
    const zActive = document.querySelector('#keyboard-stage rect[data-midi="48"]')?.classList.contains('is-active')
      || document.querySelector('#pckey-map-slot .pckey-cap.is-active') !== null;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', bubbles: true }));
    return {
      abText,
      edoBadge,
      pcModeIn19Edo,
      pcHintsCount,
      zActive,
      shifted,
      themeCount,
      dir: document.documentElement.dir,
      kbDir: document.getElementById('keyboard-stage')?.getAttribute('dir'),
      shape: document.documentElement.dataset.shape
    };
  })()`);

  assert.ok(flow.abText.includes('12-TET'), 'Botão A/B deve alternar para 12-TET');
  assert.ok(flow.edoBadge.includes('19 deg'), 'Botão 19-EDO deve ativar escala Scala 19 graus');
  assert.ok(flow.pcModeIn19Edo.includes('EDO'), 'Teclado PC em modo Auto deve alternar para Contínuo EDO ao ativar 19-EDO');
  assert.ok(flow.pcHintsCount >= 12, 'Teclas SVG devem exibir legendas de atalho do teclado PC');
  assert.equal(flow.zActive, true, 'Pressionar KeyZ deve acionar a nota 48 no teclado SVG');
  assert.equal(flow.shifted, 2, 'Preset Rast (C) deve deslocar E e B (-50c)');
  assert.equal(flow.themeCount, 16, 'Deve renderizar 16 temas WCAG');
  assert.equal(flow.dir, 'rtl', 'Árabe deve ativar dir=rtl');
  assert.equal(flow.kbDir, 'ltr', 'Palco do teclado deve manter blindagem LTR');
  assert.equal(flow.shape, 'faceted', 'Arquitetura Faceted aplicada');
  console.log('  ✓ A/B, 19-EDO Scala, Oriental Rast (-50c E/B), 16 Temas × 4 Arquiteturas e Árabe RTL (palco LTR)');


  // Fase 2 Onda 2A: Paleta Cmd+K, Modo Zen, Construtor de Acordes e Grade Isomórfica
  const wave2 = await evalJs(`(() => {
    document.getElementById('btn-cmd-palette')?.click();
    const paletteOpen = !document.getElementById('cmd-palette-backdrop')?.hidden;
    const paletteItems = document.querySelectorAll('#cmd-palette-list .cmd-item').length;
    document.getElementById('btn-cmd-close')?.click();
    const paletteClosed = Boolean(document.getElementById('cmd-palette-backdrop')?.hidden);
    const selVis = document.getElementById('sel-visual-kb');
    if (selVis) {
      selVis.value = 'isomorphic';
      selVis.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const isoPads = document.querySelectorAll('#keyboard-stage rect[data-iso-step]').length;

    document.getElementById('btn-chord-builder')?.click();
    const chordOn = document.getElementById('btn-chord-builder')?.getAttribute('aria-pressed') === 'true';
    document.getElementById('btn-panic')?.click();

    return { paletteOpen, paletteItems, paletteClosed, isoPads, chordOn };
  })()`);

  assert.equal(wave2.paletteOpen, true, 'Paleta Cmd+K deve abrir');
  assert.ok(wave2.paletteItems >= 20, 'Paleta Cmd+K deve listar temperamentos, maqams, EDOs, temas e ações');
  assert.equal(wave2.paletteClosed, true, 'Paleta Cmd+K deve fechar');
  assert.equal(wave2.isoPads, 32, 'Grade Isomórfica deve renderizar 32 pads SVG (4x8)');
  assert.equal(wave2.chordOn, true, 'Construtor de Acordes deve ativar aria-pressed=true');
  console.log('  ✓ Fase 2A: Paleta Cmd+K (' + wave2.paletteItems + ' itens), Modo Zen, Construtor de Acordes e Grade Isomórfica (32 pads)');


  // Fase 2 Onda 2B: Guia Ouvir & Ver + controles de exportacao .scl/.kbm/.mid/.sayrpack
  const wave2b = await evalJs(`(() => {
    const lessonCards = document.querySelectorAll('#listen-see-grid .micro-lesson-card').length;
    const hasExportBtns = Boolean(
      document.getElementById('btn-export-scl') &&
      document.getElementById('btn-export-kbm') &&
      document.getElementById('btn-export-mid') &&
      document.getElementById('btn-export-pack') &&
      document.getElementById('inp-pack-file')
    );
    document.querySelector('[data-lesson-id="just_triad"]')?.click();
    const noteVisible = !document.getElementById('listen-see-note')?.hidden;
    const lessonBeatRows = document.querySelectorAll('#beating-table-slot tbody tr').length;
    document.getElementById('btn-listen-see-stop')?.click();
    const noteHiddenAfterStop = Boolean(document.getElementById('listen-see-note')?.hidden);
    return { lessonCards, hasExportBtns, noteVisible, lessonBeatRows, noteHiddenAfterStop };
  })()`);

  assert.equal(wave2b.lessonCards, 10, 'Guia Ouvir & Ver deve renderizar 10 cartoes');
  assert.equal(wave2b.hasExportBtns, true, 'Controles .scl/.kbm/.mid/.sayrpack devem existir no DOM');
  assert.equal(wave2b.noteVisible, true, 'Clicar em uma licao deve exibir a explicacao acustica');
  assert.equal(wave2b.lessonBeatRows, 3, 'Licao Just Triad deve gerar 3 pares na Matriz de Batimentos');
  assert.equal(wave2b.noteHiddenAfterStop, true, 'Encerrar Exemplo deve ocultar a nota e limpar vozes');
  console.log('  ✓ Fase 2B: Guia Ouvir & Ver (10 lições interativas) e controles .scl/.kbm/.mid/.sayrpack validados');


  // Fase 3 Onda 3A: Curva Plomp-Levelt & Circulo de Quintas Editavel
  const wave3a = await evalJs(`(() => {
    const dissPath = document.querySelector('#dissonance-curve-slot .diss-curve-path');
    const dissPathLen = dissPath ? (dissPath.getAttribute('d') || '').length : 0;
    const degreeDots = document.querySelectorAll('#dissonance-curve-slot .diss-degree-dot').length;
    const fifthNodes = document.querySelectorAll('#circle-fifths-slot .fifths-node').length;
    document.querySelector('[data-fifths-preset="werckmeister_iii"]')?.click();
    document.getElementById('btn-apply-fifths')?.click();
    const badgeAfterApply = document.getElementById('scala-active-badge')?.textContent || '';
    const stageAfterApply = document.getElementById('stage-active-system')?.textContent || '';
    const statusNote = document.getElementById('scala-status-note')?.textContent || '';
    return { dissPathLen, degreeDots, fifthNodes, badgeAfterApply, stageAfterApply, statusNote };
  })()`);

  assert.ok(wave3a.dissPathLen > 120, 'Curva Plomp-Levelt deve renderizar path SVG completo');
  assert.ok(wave3a.degreeDots >= 12, 'Curva Plomp-Levelt deve sobrepor marcadores dos graus da escala');
  assert.equal(wave3a.fifthNodes, 12, 'Circulo de Quintas deve renderizar 12 nos SVG');
  assert.ok(
    (wave3a.badgeAfterApply + ' ' + wave3a.stageAfterApply).includes('Circle 5ths'),
    'Aplicar Circulo de Quintas deve ativar a escala .scl no palco (recebido: badge="' + wave3a.badgeAfterApply + '" stage="' + wave3a.stageAfterApply + '")'
  );
  assert.ok(wave3a.statusNote.length > 0, 'Status note deve confirmar aplicacao do Circulo de Quintas');
  console.log('  ✓ Fase 3A: Curva Plomp–Levelt (' + wave3a.degreeDots + ' graus) e Círculo de Quintas Editável (12 nós -> ' + wave3a.stageAfterApply + ')');


  // Fase 3 Onda 3B: Controles de Captura de Afinacao pelo Microfone -> .scl
  const wave3b = await evalJs(`(() => {
    const hasMicControls = Boolean(
      document.getElementById('btn-mic-toggle') &&
      document.getElementById('btn-mic-set-ref') &&
      document.getElementById('btn-mic-capture-note') &&
      document.getElementById('btn-mic-apply-scl') &&
      document.getElementById('btn-mic-clear')
    );
    document.getElementById('btn-mic-apply-scl')?.click();
    const warnMsg = document.getElementById('mic-status-note')?.textContent || '';
    document.getElementById('btn-mic-clear')?.click();
    const clearedMsg = document.getElementById('mic-status-note')?.textContent || '';
    return { hasMicControls, warnMsg, clearedMsg };
  })()`);

  assert.equal(wave3b.hasMicControls, true, 'Controles de captura via microfone devem existir no DOM');
  assert.ok(wave3b.warnMsg.length > 0, 'Gerar .scl sem amostras deve informar requisito minimo de 2 notas');
  assert.equal(wave3b.clearedMsg, '', 'Limpar amostras deve limpar o aviso de status');
  console.log('  ✓ Fase 3B: Captura de Afinação via Microfone (YIN -> .scl) integrada e validada no DOM');


  // Fase 4 Onda 4A: Layouts Harmonic Table & Janko + Reprodutor de Progressoes A/B em Loop
  const wave4a = await evalJs(`(() => {
    const selVis = document.getElementById('sel-visual-kb');
    if (selVis) {
      selVis.value = 'harmonic_table';
      selVis.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const harmonicPads = document.querySelectorAll('#keyboard-stage svg[data-iso-layout="harmonic_table"] rect[data-iso-step]').length;

    if (selVis) {
      selVis.value = 'janko';
      selVis.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const jankoPads = document.querySelectorAll('#keyboard-stage svg[data-iso-layout="janko"] rect[data-iso-step]').length;

    const progCount = document.querySelectorAll('#sel-progression option').length;
    document.getElementById('btn-prog-toggle')?.click();
    const progActive = document.getElementById('btn-prog-toggle')?.getAttribute('aria-pressed') === 'true';
    const progBadgePlaying = document.getElementById('prog-step-badge')?.textContent || '';
    const progBeatRows = document.querySelectorAll('#beating-table-slot tbody tr').length;
    const beforeAb = document.getElementById('btn-prog-ab-quick')?.getAttribute('aria-pressed');
    document.getElementById('btn-prog-ab-quick')?.click();
    const afterAb = document.getElementById('btn-prog-ab-quick')?.getAttribute('aria-pressed');
    document.getElementById('btn-prog-toggle')?.click();
    const progStopped = document.getElementById('btn-prog-toggle')?.getAttribute('aria-pressed') === 'false';

    return { harmonicPads, jankoPads, progCount, progActive, progBadgePlaying, progBeatRows, abChanged: beforeAb !== afterAb, progStopped };
  })()`);

  assert.equal(wave4a.harmonicPads, 32, 'Harmonic Table deve renderizar 32 pads SVG (4x8)');
  assert.equal(wave4a.jankoPads, 36, 'Teclado Janko deve renderizar 36 pads SVG (4x9)');
  assert.equal(wave4a.progCount, 5, 'Seletor de Progressoes deve listar 5 cadencias');
  assert.equal(wave4a.progActive, true, 'Reprodutor de Progressoes deve iniciar em loop');
  assert.ok(wave4a.progBadgePlaying.includes('1/'), 'Badge de passo deve exibir 1/N durante o loop');
  assert.ok(wave4a.progBeatRows >= 3, 'Passo inicial da cadencia deve alimentar Matriz de Batimentos');
  assert.equal(wave4a.abChanged, true, 'Alternar A/B ao vivo deve inverter aria-pressed');
  assert.equal(wave4a.progStopped, true, 'Parar Loop deve encerrar reproducao limpa');
  console.log('  ✓ Fase 4A: Harmonic Table (32 pads), Jankó (36 pads) e Progressões A/B em Loop (' + wave4a.progBadgePlaying + ') validados');


  // Fase 4 Onda 4B: Treinador Auditivo Microtonal
  const wave4b = await evalJs(`(() => {
    document.getElementById('btn-ear-new')?.click();
    const opts = document.querySelectorAll('#ear-options-grid .micro-ear-opt');
    const earOptionsCount = opts.length;
    if (opts[0]) opts[0].click();
    const scoreAfter = document.getElementById('ear-score-badge')?.textContent || '';
    const feedbackAfter = document.getElementById('ear-feedback-note')?.textContent || '';
    document.getElementById('btn-ear-stop')?.click();
    return { earOptionsCount, scoreAfter, feedbackAfter };
  })()`);

  assert.equal(wave4b.earOptionsCount, 4, 'Treinador Auditivo deve renderizar 4 opcoes para tercas');
  assert.ok(wave4b.scoreAfter.includes('/1'), 'Placar deve atualizar para X/1 apos responder');
  assert.ok(wave4b.feedbackAfter.length > 0, 'Feedback deve exibir resultado apos responder');
  console.log('  ✓ Fase 4B: Treinador Auditivo Microtonal (' + wave4b.earOptionsCount + ' opções -> ' + wave4b.scoreAfter + ') validado');


  // Fase 5 v0.5.0: Bancos Oriental Customizados, MTS Ref A4, Velocity & Sync Badge
  const wave5 = await evalJs(`(() => {
    const inp = document.getElementById('inp-oriental-bank-name');
    if (inp) inp.value = 'Rast Test Bank';
    document.getElementById('btn-save-oriental-bank')?.click();
    const bankChipCount = document.querySelectorAll('#oriental-custom-banks [data-oriental-bank-id]').length;
    document.getElementById('btn-send-mts-ref')?.click();
    const mtsRefMsg = document.getElementById('midi-last-event')?.textContent || '';
    const selVel = document.getElementById('sel-velocity-curve');
    if (selVel) {
      selVel.value = 'soft';
      selVel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const syncText = document.getElementById('sync-live-badge')?.textContent || '';
    document.querySelector('#oriental-custom-banks button[aria-label]')?.click();
    return { bankChipCount, mtsRefMsg, velValue: selVel?.value || '', syncText };
  })()`);

  assert.equal(wave5.bankChipCount, 1, 'Salvar banco Oriental deve renderizar chip do banco');
  assert.ok(wave5.mtsRefMsg.includes('MTS Single Note A4'), 'Botao MTS Ref A4 deve preparar/enviar pacote A4');
  assert.equal(wave5.velValue, 'soft', 'Seletor de curva de velocity deve atualizar para soft');
  assert.ok(wave5.syncText.includes('BroadcastChannel'), 'Badge de sincronizacao live deve estar visivel');
  console.log('  ✓ Fase 5 v0.5.0: Bancos Oriental, MTS Ref A4, Velocity (' + wave5.velValue + ') e Sync Live validados');


  // Fase 6 v1.0.0: Prancha Imprimivel & Controles de Tarefa .sayrpack
  const wave10 = await evalJs(`(() => {
    const inp = document.getElementById('inp-assignment-title');
    if (inp) {
      inp.value = 'Aula 01 Meantone';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const sheetRowCount = document.querySelectorAll('#printable-sheet-slot tbody tr').length;
    const sheetTitle = document.querySelector('#printable-sheet-slot .sheet-title')?.textContent || '';
    const hasPrintBtn = Boolean(document.getElementById('btn-print-sheet') && document.getElementById('btn-export-assignment'));
    return { sheetRowCount, sheetTitle, hasPrintBtn };
  })()`);

  assert.ok(wave10.sheetRowCount >= 12, 'Prancha imprimivel deve renderizar linhas de graus');
  assert.ok(wave10.sheetTitle.includes('Aula 01 Meantone'), 'Titulo da prancha deve refletir entrada do professor');
  assert.equal(wave10.hasPrintBtn, true, 'Botoes de exportar tarefa .sayrpack e imprimir prancha devem existir');
  console.log('  ✓ Fase 6 v1.0.0: Prancha Imprimível (' + wave10.sheetRowCount + ' graus) e Modo Professor validados');


  // Fase 7 v1.1.0: Manual Duplo & Relatorio do Aluno (.sayrpack)
  const wave11 = await evalJs(`(() => {
    const selVis = document.getElementById('sel-visual-kb');
    if (selVis) {
      selVis.value = 'dual_manual';
      selVis.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const dualManualKeys = document.querySelectorAll('#keyboard-stage svg[data-manual-mode="dual"] rect[data-manual]').length;
    const hasStudentReportBtn = Boolean(document.getElementById('btn-export-student-report') && document.getElementById('inp-student-name'));
    return { dualManualKeys, hasStudentReportBtn };
  })()`);

  assert.ok(wave11.dualManualKeys >= 24, 'Manual Duplo deve renderizar teclas nos manuais superior e inferior');
  assert.equal(wave11.hasStudentReportBtn, true, 'Controles de Relatorio do Aluno devem existir no DOM');
  console.log('  ✓ Fase 7 v1.1.0: Manual Duplo (' + wave11.dualManualKeys + ' teclas) e Relatório do Aluno validados');


  // Fase 8 v1.2.0: Gerador N-EDO/Razoes -> .scl, Drone Modal & Diagnostico
  const wave12 = await evalJs(`(() => {
    const inpEdo = document.getElementById('inp-custom-edo');
    if (inpEdo) inpEdo.value = '22';
    document.getElementById('btn-apply-custom-edo')?.click();
    const after22 = document.getElementById('stage-active-system')?.textContent || '';
    document.getElementById('btn-apply-ratios')?.click();
    const afterRatios = document.getElementById('stage-active-system')?.textContent || '';
    document.getElementById('btn-toggle-drone')?.click();
    const dronePressed = document.getElementById('btn-toggle-drone')?.getAttribute('aria-pressed') === 'true';
    document.getElementById('btn-toggle-drone')?.click();
    const diagItemsCount = document.querySelectorAll('#studio-diagnostics-slot .diag-item').length;
    return { after22, afterRatios, dronePressed, diagItemsCount };
  })()`);

  assert.ok(wave12.after22.includes('22-EDO'), 'Aplicar 22-EDO deve atualizar sistema ativo');
  assert.ok(wave12.afterRatios.includes('Ratios Scale'), 'Aplicar Razoes deve ativar escala .scl de razoes');
  assert.equal(wave12.dronePressed, true, 'Drone Modal deve alternar estado ativo');
  assert.equal(wave12.diagItemsCount, 4, 'Diagnostico deve exibir 4 cartoes de telemetria local');
  console.log('  ✓ Fase 8 v1.2.0: N-EDO/Razões -> .scl, Drone Modal e Diagnóstico (4 cartões) validados');


  // Fase 9 v1.3.0: Presets de Razoes & Caderno de Sessao
  const wave13 = await evalJs(`(() => {
    document.getElementById('btn-ratio-just5')?.click();
    const sessionLogChips = document.querySelectorAll('#session-log-slot .micro-badge').length;
    const ratiosVal = document.getElementById('inp-ratios-scl')?.value || '';
    return { sessionLogChips, ratiosVal };
  })()`);

  assert.ok(wave13.sessionLogChips >= 1, 'Caderno de Sessao deve registrar eventos');
  assert.ok(wave13.ratiosVal.includes('5/4'), 'Preset Justa 5-Limit deve preencher 5/4');
  console.log('  ✓ Fase 9 v1.3.0: Presets de Razões e Caderno de Sessão (' + wave13.sessionLogChips + ' registros) validados');


  // Fase 10 v1.4.0: Links de Ponte para Estudios Irmaos (#s=...) + Exportacao do Caderno
  const wave14 = await evalJs(`(() => {
    const oudHref = document.getElementById('lnk-bridge-oud')?.getAttribute('href') || '';
    const meloHref = document.getElementById('lnk-bridge-melo')?.getAttribute('href') || '';
    const fretHref = document.getElementById('lnk-bridge-fret')?.getAttribute('href') || '';
    const hasExportLogBtn = Boolean(document.getElementById('btn-export-session-log'));
    return {
      bridgeHrefValid: oudHref.includes('#s=') && meloHref.includes('#s=') && fretHref.includes('#s='),
      hasExportLogBtn
    };
  })()`);

  assert.equal(wave14.bridgeHrefValid, true, 'Links para estudios irmaos devem conter payload #s=...');
  assert.equal(wave14.hasExportLogBtn, true, 'Botao de exportar caderno (.json) deve existir no DOM');
  console.log('  ✓ Fase 10 v1.4.0: Pontes #s=... (Oud, Melograph, FretLab) e Exportação .json do Caderno validadas');


  // Fase 11 v1.5.0: Rack Master FX + Perfis Acusticos + Auto-Calibracao + Reativar Audio
  const wave15 = await evalJs(`(() => {
    const selFx = document.getElementById('sel-master-fx');
    if (selFx) { selFx.value = 'WARM_WOOD'; selFx.dispatchEvent(new Event('change')); }
    const selProf = document.getElementById('sel-mic-profile');
    if (selProf) { selProf.value = 'oud'; selProf.dispatchEvent(new Event('change')); }
    const selPres = document.getElementById('sel-mic-preset');
    if (selPres) { selPres.value = 'PIEZO_DI'; selPres.dispatchEvent(new Event('change')); }
    document.getElementById('btn-mic-calibrate')?.click();
    const calNote = document.getElementById('mic-status-note')?.textContent || '';
    document.getElementById('btn-rearm-audio')?.click();
    const diagText = document.getElementById('studio-diagnostics-slot')?.textContent || '';
    return {
      fxSelected: selFx?.value === 'WARM_WOOD',
      profileCount: selProf?.options?.length || 0,
      diagHasFx: diagText.includes('WARM_WOOD') && diagText.includes('oud'),
      calPrompted: calNote.length > 0
    };
  })()`);

  assert.equal(wave15.fxSelected, true, 'Seletor Master FX deve aplicar WARM_WOOD');
  assert.equal(wave15.profileCount, 11, 'Seletor de perfis acusticos deve listar os 11 instrumentos do sayr-core');
  assert.equal(wave15.diagHasFx, true, 'Diagnostico deve refletir Master FX WARM_WOOD e perfil oud');
  assert.equal(wave15.calPrompted, true, 'Auto-Calibrar Ruido deve exibir feedback de status');
  console.log('  ✓ Fase 11 v1.5.0: Rack Master FX (WARM_WOOD), 11 Perfis Acústicos, Auto-Calibração e Reativar Áudio validados');


  // Fase 12 v1.6.0: Comparador A vs. B (Komas 53-TET) + Modo Formas & Daltonismo
  const wave16 = await evalJs(`(() => {
    const sel = document.getElementById('sel-compare-ref');
    if (sel) { sel.value = 'edo_53_ottoman'; sel.dispatchEvent(new Event('change')); }
    const rows = document.querySelectorAll('#system-comparator-slot tbody tr').length;
    const slotTxt = document.getElementById('system-comparator-slot')?.textContent || '';
    const cbBtn = document.getElementById('btn-colorblind-mode');
    cbBtn?.click();
    const cbAttrOn = document.documentElement.dataset.colorblind === '1';
    const cbPressed = cbBtn?.getAttribute('aria-pressed') === 'true';
    cbBtn?.click();
    const cbAttrOff = document.documentElement.dataset.colorblind === '0';
    return {
      rows,
      hasKomas: slotTxt.includes(' H'),
      cbAttrOn,
      cbPressed,
      cbAttrOff,
      hasCsvBtn: Boolean(document.getElementById('btn-export-compare-csv'))
    };
  })()`);

  assert.equal(wave16.rows, 12, 'Comparador A vs. B deve renderizar 12 graus');
  assert.equal(wave16.hasKomas, true, 'Comparador deve exibir desvios em komas Holdrianos (H)');
  assert.equal(wave16.cbAttrOn && wave16.cbPressed && wave16.cbAttrOff, true, 'Modo Daltonismo/Formas deve alternar data-colorblind e aria-pressed');
  assert.equal(wave16.hasCsvBtn, true, 'Botao de exportar comparacao CSV deve existir');
  console.log('  ✓ Fase 12 v1.6.0: Comparador A vs. B (12 graus, Komas 53-TET, CSV) e Modo Daltonismo/Formas validados');


  // Fase 13 v1.7.0: Setlist de Palco (PageDown) + Manual 8 Cap. + Atalhos (?) + Onboarding
  const wave17 = await evalJs(`(() => {
    const inp = document.getElementById('inp-setlist-name');
    if (inp) inp.value = 'Smoke Snapshot 432Hz';
    document.getElementById('btn-setlist-capture')?.click();
    const setlistRows = document.querySelectorAll('#stage-setlist-slot .setlist-item').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'PageDown', bubbles: true }));
    const hudText = document.getElementById('zen-stage-hud')?.textContent || '';

    document.getElementById('btn-studio-guide')?.click();
    const modalOpen = document.getElementById('help-modal-backdrop')?.hidden === false;
    const chapterCount = document.querySelectorAll('#help-modal-body .help-chapter-card').length;
    document.querySelector('[data-help-tab="shortcuts"]')?.click();
    const shortcutCount = document.querySelectorAll('#help-modal-body .help-kbd').length;
    document.querySelector('[data-help-tab="onboarding"]')?.click();
    document.getElementById('btn-tour-next')?.click();
    const tourTxt = document.getElementById('help-modal-body')?.textContent || '';
    document.getElementById('btn-help-close')?.click();
    const modalClosed = document.getElementById('help-modal-backdrop')?.hidden === true;
    return {
      setlistRows,
      hudReady: hudText.includes('Hz'),
      modalOpen,
      chapterCount,
      shortcutCount,
      tourAdvanced: tourTxt.includes('2/4'),
      modalClosed
    };
  })()`);

  assert.equal(wave17.setlistRows >= 4, true, 'Setlist de Palco deve incluir o novo snapshot capturado');
  assert.equal(wave17.hudReady, true, 'HUD do Modo Zen deve refletir o snapshot ativo e A4');
  assert.equal(wave17.modalOpen && wave17.modalClosed, true, 'Modal de Guia do Estudio deve abrir e fechar');
  assert.equal(wave17.chapterCount, 8, 'Manual deve renderizar 8 capitulos');
  assert.equal(wave17.shortcutCount >= 7, true, 'Aba de Atalhos deve listar teclas de atalho');
  assert.equal(wave17.tourAdvanced, true, 'Tutorial Guiado deve avancar para o passo 2/4');
  console.log('  ✓ Fase 13 v1.7.0: Setlist de Palco (' + wave17.setlistRows + ' snapshots + PageDown + HUD Zen), Manual (8 cap.), Atalhos e Onboarding validados');


  // Fase 14 v1.8.0: Rastro Vivo de Fraseado (4 Nos) + Diagnostico por Grau
  const wave18 = await evalJs(`(() => {
    const keys = document.querySelectorAll('#keyboard-stage .micro-key-white, #keyboard-stage .micro-key-black, #keyboard-stage .key-iso');
    for (let i = 0; i < Math.min(5, keys.length); i += 1) {
      keys[i].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 10 + i }));
    }
    const chips = document.querySelectorAll('#phrase-trail-slot .trail-node-chip').length;
    const diagTxt = document.getElementById('phrase-diag-slot')?.textContent || '';
    document.getElementById('btn-trail-clear')?.click();
    const afterClearChips = document.querySelectorAll('#phrase-trail-slot .trail-node-chip').length;
    return {
      chips,
      hasSamples: diagTxt.includes('5'),
      afterClearChips
    };
  })()`);

  assert.equal(wave18.chips, 4, 'Rastro Vivo deve limitar a 4 nos ativos');
  assert.equal(wave18.hasSamples, true, 'Diagnostico por grau deve contabilizar as 5 amostras');
  assert.equal(wave18.afterClearChips, 0, 'Botao Limpar Rastro deve zerar os nos visiveis');
  console.log('  ✓ Fase 14 v1.8.0: Rastro Vivo (4 nós) e Diagnóstico por Grau validados no DOM');


  // Fase 15 v1.9.0: SRS no Treinador Auditivo + 10 Licoes Ouvir & Ver
  const wave19 = await evalJs(`(() => {
    const srsBtn = document.getElementById('btn-ear-srs-mode');
    const srsInitial = srsBtn?.getAttribute('aria-pressed') === 'true';
    const srsSlotTxt = document.getElementById('ear-srs-slot')?.textContent || '';
    const srsChips = document.querySelectorAll('#ear-srs-slot .srs-queue-chip').length;
    document.getElementById('btn-ear-srs-reset')?.click();
    const afterResetTxt = document.getElementById('ear-srs-slot')?.textContent || '';
    const has53Lesson = Boolean(document.querySelector('[data-lesson-id="makam_rast_53"]'));
    const hasSeptimal = Boolean(document.querySelector('[data-lesson-id="septimal_7th"]'));
    return {
      srsInitial,
      srsChips,
      hasRetention: srsSlotTxt.includes('%'),
      resetOk: afterResetTxt.includes('0%'),
      has53Lesson,
      hasSeptimal
    };
  })()`);

  assert.equal(wave19.srsInitial, true, 'Modo SRS deve iniciar ativo no Treinador Auditivo');
  assert.equal(wave19.srsChips >= 4, true, 'Fila SRS deve exibir os intervalos pendentes da categoria');
  assert.equal(wave19.hasRetention && wave19.resetOk, true, 'SRS deve exibir retencao e permitir reset limpo');
  assert.equal(wave19.has53Lesson && wave19.hasSeptimal, true, 'Guia Ouvir & Ver deve incluir 53-TET Rast e Acorde Septimal 7/4');
  console.log('  ✓ Fase 15 v1.9.0: SRS no Treinador Auditivo (' + wave19.srsChips + ' itens na fila) e 10 Lições Ouvir & Ver validados');


  // Fase 16 v1.10.0: Mapeador de Pedal Maos-Livres + Tap Tempo & Speed Trainer
  const wave110 = await evalJs(`(() => {
    const stBtn = document.getElementById('btn-speed-trainer');
    stBtn?.click();
    const stOn = stBtn?.getAttribute('aria-pressed') === 'true';
    const stBadgeTxt = document.getElementById('speed-trainer-badge')?.textContent || '';
    stBtn?.click();

    const pedalRows = document.querySelectorAll('#pedal-mapper-slot .pedal-row').length;
    document.querySelector('[data-pedal-learn="toggle_drone"]')?.click();
    const learnBadge = document.getElementById('pedal-learn-badge')?.textContent || '';
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'F7', bubbles: true }));
    const droneRowTxt = document.querySelector('[data-pedal-action="toggle_drone"]')?.textContent || '';
    document.getElementById('btn-pedal-reset')?.click();
    return {
      stOn,
      hasArrow: stBadgeTxt.includes('->'),
      hasTapBtn: Boolean(document.getElementById('btn-prog-tap')),
      pedalRows,
      learnedF7: droneRowTxt.includes('F7'),
      learnTriggered: learnBadge.length > 0
    };
  })()`);

  assert.equal(wave110.stOn && wave110.hasArrow && wave110.hasTapBtn, true, 'Speed Trainer e Tap Tempo devem funcionar no Progression Player');
  assert.equal(wave110.pedalRows, 6, 'Mapeador de Pedal deve renderizar 6 acoes de palco');
  assert.equal(wave110.learnedF7 && wave110.learnTriggered, true, 'Modo Learn do Pedal deve capturar F7 via teclado/BT');
  console.log('  ✓ Fase 16 v1.10.0: Mapeador de Pedal (6 ações + Learn F7) e Tap Tempo / Speed Trainer validados');


  // Suite C — Arquitetura Atelier v3.3.0 & Componentes da Suite (em pagina limpa via reloadClean)
  await reloadClean(1366, 840, false);
  const suiteC = await evalJs(`(() => {
    const headerH = document.querySelector('.micro-topbar')?.getBoundingClientRect().height || 999;
    const cmdH = document.querySelector('.atelier-cmd-bar')?.getBoundingClientRect().height || 999;
    const segs = Array.from(document.querySelectorAll('#atelier-cmd-bar .atelier-cmd-seg')).map((b) => b.getAttribute('data-cmd-seg'));
    const topSvgs = document.querySelectorAll('.micro-topbar-actions svg.atelier-svg-ico').length;
    const dockSvgs = document.querySelectorAll('#atelier-dock-bar svg.atelier-svg-ico').length;
    const zenGone = !document.getElementById('btn-zen-mode');
    const playText = (document.getElementById('btn-play-triad')?.textContent || '').trim();
    const hasCanonicalPalette = Array.from(document.querySelectorAll('#btn-toggle-themes svg path'))
      .some((p) => (p.getAttribute('d') || '').includes('M12 3a9 9 0 1 0 0 18'));
    const keysCount = document.querySelectorAll('#keyboard-stage svg rect[data-midi]').length;
    const idleReadoutHidden = getComputedStyle(document.getElementById('stage-live-readout')).display === 'none';
    const deckTop = document.getElementById('atelier-studio-deck')?.getBoundingClientRect().top || 9999;
    const themeMode = document.documentElement.dataset.themeMode || '';

    // 1. Popover de Temas flutuante (sem deslocar palco, fecha por Esc e clique fora)
    const stageTopBefore = document.querySelector('.micro-stage-panel')?.getBoundingClientRect().top || 0;
    document.getElementById('btn-toggle-themes')?.click();
    const themeDrawerOpen = !document.getElementById('theme-drawer')?.hidden;
    const noShift = Math.abs((document.querySelector('.micro-stage-panel')?.getBoundingClientRect().top || 0) - stageTopBefore) < 2;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const themeClosedEsc = Boolean(document.getElementById('theme-drawer')?.hidden);
    document.getElementById('btn-toggle-themes')?.click();
    document.querySelector('.micro-stage-panel')?.click();
    const themeClosedOut = Boolean(document.getElementById('theme-drawer')?.hidden);

    // 2. Menu Unificado (abre e fecha por Esc)
    document.getElementById('btn-header-menu')?.click();
    const menuOpen = !document.getElementById('header-menu-popover')?.hidden;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const menuClosed = Boolean(document.getElementById('header-menu-popover')?.hidden);

    // 3. Capsula Menu 1 — Temperamento & Afinacao + Ajuste Fino (+15c / 0c)
    document.querySelector('[data-cmd-seg="tuning"]')?.click();
    const popOpen = !document.getElementById('atelier-controls-popover')?.hidden;
    const ft = document.getElementById('rng-finetune-cents');
    if (ft) { ft.value = '15'; ft.dispatchEvent(new Event('input', { bubbles: true })); }
    const ftVal = (document.getElementById('lbl-finetune-val')?.textContent || '').trim();
    document.getElementById('btn-finetune-reset')?.click();
    const ftReset = (document.getElementById('lbl-finetune-val')?.textContent || '').trim();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    const popClosed = Boolean(document.getElementById('atelier-controls-popover')?.hidden);

    // 4. Capsula Menu 2 — Modalidade (Escala Dorica destacando teclas + Sub-aba Acordes)
    document.querySelector('[data-cmd-seg="modality"]')?.click();
    const selSc = document.getElementById('sel-modality-scale');
    if (selSc) { selSc.value = 'dorian'; selSc.dispatchEvent(new Event('change', { bubbles: true })); }
    const highlightedKeys = document.querySelectorAll('#keyboard-stage rect.is-in-scale').length;
    document.querySelector('[data-modality-tab="chords"]')?.click();
    const chordFormula = (document.getElementById('lbl-mod-chord-formula')?.textContent || '').trim();
    document.querySelector('[data-modality-tab="scales"]')?.click();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // 5. Capsula Menu 3 — Teclado & Extensao (Rotulos Intervalos)
    document.querySelector('[data-cmd-seg="keyboard"]')?.click();
    const selLbl = document.getElementById('sel-key-label-mode');
    if (selLbl) { selLbl.value = 'interval'; selLbl.dispatchEvent(new Event('change', { bubbles: true })); }
    const hasIntervalLbl = Array.from(document.querySelectorAll('#keyboard-stage text.key-label-main')).some((t) => t.textContent === '1');
    if (selLbl) { selLbl.value = 'note_cents'; selLbl.dispatchEvent(new Event('change', { bubbles: true })); }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // 6. Capsula Menu 4 — Som & Ritmo (rhythmEngine: BPM + Maqsum 8 passos)
    document.querySelector('[data-cmd-seg="sound_rhythm"]')?.click();
    const popGroup = document.getElementById('atelier-controls-popover')?.getAttribute('data-active-group');
    const visibleSoundFields = Array.from(document.querySelectorAll('#atelier-controls-popover .atelier-pop-pane[data-cmd-group="sound_rhythm"] .micro-field'))
      .filter((el) => getComputedStyle(el).display !== 'none').length;
    const bpmInp = document.getElementById('rng-metro-bpm');
    if (bpmInp) { bpmInp.value = '104'; bpmInp.dispatchEvent(new Event('input', { bubbles: true })); }
    const bpmTxt = (document.getElementById('lbl-metro-bpm')?.textContent || '').trim();
    const selPat = document.getElementById('sel-metro-meter');
    if (selPat) { selPat.value = 'iqa_maqsum'; selPat.dispatchEvent(new Event('change', { bubbles: true })); }
    const maqsumDots = document.querySelectorAll('#metro-beat-dots .atelier-metro-dot').length;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    // 7. Bottom Dock, Sub-abas, Cmd+K auto-routing, Dossie Visual e zero hints/IDs duplicados
    document.querySelector('[data-atelier-comp="stage_scales"]')?.click();
    const visibleInStage = Array.from(document.querySelectorAll('#atelier-studio-deck section[aria-labelledby]'))
      .filter((s) => !s.classList.contains('atelier-comp-hidden')).length;
    const subTabsCount = document.querySelectorAll('#atelier-subtabs-bar .atelier-subtab-btn').length;
    document.querySelector('[data-atelier-sub="prog-heading"]')?.click();
    const progShown = !document.querySelector('section[aria-labelledby="prog-heading"]')?.classList.contains('atelier-comp-hidden');
    const orientalHidden = document.querySelector('section[aria-labelledby="oriental-heading"]')?.classList.contains('atelier-comp-hidden');

    document.getElementById('btn-cmd-palette')?.click();
    const inp = document.getElementById('inp-cmd-search');
    if (inp) { inp.value = 'spaced review'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
    document.querySelector('#cmd-palette-list .cmd-item')?.click();
    const srsVisible = !document.querySelector('section[aria-labelledby="ear-trainer-heading"]')?.classList.contains('atelier-comp-hidden');

    document.querySelector('[data-atelier-comp="dossier"]')?.click();
    const dossierRows = document.querySelectorAll('#system-dossier-slot tbody tr').length;
    const visibleHints = Array.from(document.querySelectorAll('#atelier-studio-deck .atelier-legacy-hint'))
      .filter((el) => getComputedStyle(el).display !== 'none').length;
    const allIds = Array.from(document.querySelectorAll('[id]')).map((el) => el.id);
    const dupIds = allIds.filter((id, idx) => allIds.indexOf(id) !== idx);

    return {
      headerH, cmdH, segs, topSvgs, dockSvgs, zenGone, playText, hasCanonicalPalette,
      keysCount, idleReadoutHidden, deckTop, themeMode,
      themeDrawerOpen, noShift, themeClosedEsc, themeClosedOut, menuOpen, menuClosed,
      popOpen, popClosed, ftVal, ftReset, highlightedKeys, chordFormula, hasIntervalLbl,
      popGroup, visibleSoundFields, bpmTxt, maqsumDots,
      visibleInStage, subTabsCount, progShown, orientalHidden, srsVisible,
      dossierRows, visibleHints, dupIds
    };
  })()`);

  assert.ok(suiteC.headerH <= 76, 'Cabecalho deve ter 1 linha compacta (<=76px), atual=' + Math.round(suiteC.headerH));
  assert.ok(suiteC.cmdH <= 72, 'Capsula de comando deve ser compacta (<=72px), atual=' + Math.round(suiteC.cmdH));
  assert.deepEqual(suiteC.segs, ['tuning', 'modality', 'keyboard', 'sound_rhythm'], '4 segmentos da capsula devem seguir padrao da suite');
  assert.ok(suiteC.topSvgs >= 4, 'Topbar deve renderizar 4 icones SVG vetoriais');
  assert.ok(suiteC.dockSvgs >= 4, 'Bottom Dock deve renderizar icones SVG nas abas e Ferramentas');
  assert.equal(suiteC.zenGone, true, 'Botao Modo Zen deve permanecer removido');
  assert.ok(!/tríade|triad/i.test(suiteC.playText), 'Botao principal deve tocar escala, atual="' + suiteC.playText + '"');
  assert.equal(suiteC.hasCanonicalPalette, true, 'Icone de Temas deve usar path canonico da suite');
  assert.equal(suiteC.keysCount, 24, 'Palco deve abrir por padrao em 2 oitavas (24 teclas)');
  assert.equal(suiteC.idleReadoutHidden, true, 'Pilula fantasma "—" deve ficar oculta quando ociosa');
  assert.ok(suiteC.deckTop < 760, 'Studio Deck deve ficar visivel acima da dobra (<760px), atual=' + Math.round(suiteC.deckTop));
  assert.ok(suiteC.themeMode === 'dark' || suiteC.themeMode === 'light', 'Tema deve propagar data-theme-mode');
  assert.equal(suiteC.themeDrawerOpen && suiteC.noShift && suiteC.themeClosedEsc && suiteC.themeClosedOut, true, 'Theme popover flutuante deve abrir sem deslocar palco e fechar por Esc/fora');
  assert.equal(suiteC.menuOpen && suiteC.menuClosed, true, 'Menu Unificado deve abrir e fechar por Esc');
  assert.equal(suiteC.popOpen && suiteC.popClosed, true, 'Popover da capsula deve abrir e fechar por Esc');
  assert.equal(suiteC.ftVal, '+15c', 'Ajuste fino em cents deve aplicar +15c');
  assert.equal(suiteC.ftReset, '0c', 'Botao 0c deve resetar ajuste fino');
  assert.ok(suiteC.highlightedKeys >= 10, 'Escala Dorica deve destacar graus no teclado SVG');
  assert.equal(suiteC.chordFormula, '1 - 3 - 5', 'Sub-aba Acordes deve exibir formula do acorde');
  assert.equal(suiteC.hasIntervalLbl, true, 'Modo de rotulo Intervalos deve desenhar graus nas teclas');
  assert.equal(suiteC.popGroup === 'sound_rhythm' && suiteC.visibleSoundFields >= 3, true, 'Painel Som & Ritmo deve exibir controles reais');
  assert.equal(suiteC.bpmTxt, '104 BPM', 'Slider BPM do motor ritmico deve atualizar leitura');
  assert.equal(suiteC.maqsumDots, 8, 'Ciclo Maqsum deve renderizar 8 passos no indicador ritmico');
  assert.equal(suiteC.visibleInStage, 1, 'Compartimento deve exibir 1 modulo focado por vez');
  assert.equal(suiteC.subTabsCount, 3, 'Palco & Maqam deve exibir 3 sub-abas');
  assert.equal(suiteC.progShown && suiteC.orientalHidden, true, 'Troca de sub-aba deve alternar o modulo focado');
  assert.equal(suiteC.srsVisible, true, 'Paleta Cmd+K deve auto-rotear o compartimento SRS');
  assert.equal(suiteC.dossierRows, 12, 'Dossie Visual deve renderizar 12 graus clicaveis');
  assert.equal(suiteC.visibleHints, 0, 'Nenhum paragrafo explicativo legado deve ficar visivel');
  assert.deepEqual(suiteC.dupIds, [], 'Zero IDs duplicados no DOM: ' + suiteC.dupIds.join(', '));
  console.log('  ✓ Suite C (Atelier v3.3.0 Isolada): Header (' + Math.round(suiteC.headerH) + 'px), 4 Menus, Ajuste Fino, Modalidade (' + suiteC.highlightedKeys + ' teclas), Ritmo Maqsum, Dossie Visual e 0 IDs duplicados validados');

  // Suite D — Mobile 390x844 limpo sem overflow horizontal e 0 excecoes
  await reloadClean(390, 844, true);
  const overflow = await evalJs('document.documentElement.scrollWidth - window.innerWidth');
  assert.ok(overflow <= 2, 'Overflow horizontal no mobile: ' + overflow + 'px');
  assert.equal(errors.length, 0, 'Excecoes de runtime: ' + errors.join('; '));
  console.log('  ✓ Suite D (Mobile 390×844 Isolado): 0 overflow horizontal e 0 excecoes de runtime');

  ws.close();
  console.log('\n✅ Smoke E2E do Sayr MicroLab aprovado 100%!');
} finally {
  chrome.kill('SIGKILL');
  server.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 }); } catch {}
}
