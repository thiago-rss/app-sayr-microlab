// @ts-check
/**
 * toolsPillarView.js — Gaveta de Ferramentas sob Demanda (Sayr MicroLab v4.2.0)
 * 4 sub-abas focadas: Maqam 24-TET · Scala & EDO · MIDI/MPE & Calibracao · Exportadores & #s=...
 * 100% DOM API (zero innerHTML, zero emojis).
 */
import { getCopy } from '../core/v4I18n.js';
import { VELOCITY_CURVES } from '../audio/midiInputRouter.js';
import { NOTE_NAMES_12, generateEdoScl, parseScalaScl } from '../theory/scalaKbm.js';
import {
  encodeSessionHashV4,
  exportActiveToKbm,
  exportActiveToMidi,
  exportActiveToScl,
  exportSessionSayrpack,
  generateJustRatiosScl,
  importSessionSayrpack
} from '../theory/exportersV4.js';
import { buildScalePlaybackMidis } from '../theory/modalityCatalog.js';

const MAQAM_BANKS_KEY = 'sayr_microlab_v4_maqam_banks';

const MAQAM_LEVER_PRESETS = Object.freeze([
  { id: 'reset', label: 'Reset (0c)', offsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'rast_c', label: 'Rast (C · E-50 B-50)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, -50] },
  { id: 'bayati_d', label: 'Bayati (D · E-50)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'saba_d', label: 'Saba (D · E-50)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'sikah_e', label: 'Sikah (E-50 B-50)', offsets: [0, 0, 0, 0, -50, 0, 0, 0, 0, 0, 0, -50] },
  { id: 'hijaz_d', label: 'Hijaz (D · B-50)', offsets: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -50] }
]);

const RATIO_PRESETS = Object.freeze([
  { id: 'just5', label: 'Justa 5-Limit', ratios: '1/1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8, 2/1' },
  { id: 'just7', label: 'Septimal 7-Limit', ratios: '1/1, 8/7, 5/4, 4/3, 3/2, 7/4, 2/1' },
  { id: 'zalzal', label: 'Zalzal Maqam (11/9)', ratios: '1/1, 9/8, 11/9, 4/3, 3/2, 5/3, 11/6, 2/1' }
]);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function loadMaqamBanks() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(MAQAM_BANKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function saveMaqamBank(name, offsets) {
  const list = loadMaqamBanks().filter((b) => b.name !== name);
  list.unshift({ name: String(name).slice(0, 28), offsets: offsets.slice(0, 12) });
  try { localStorage.setItem(MAQAM_BANKS_KEY, JSON.stringify(list.slice(0, 8))); } catch {}
}

let sclDraft = '';
let ratiosDraft = RATIO_PRESETS[0].ratios;
let toolsStatusNote = '';

export function renderToolsPillar({ state, setState, actions }) {
  const isPt = state.lang === 'pt';
  const sub = state.toolsSubTab || 'maqam';
  const frag = document.createDocumentFragment();

  const tabs = el('div', 'pillar-subtabs');
  const c = getCopy(state.lang);
  const subDefs = [
    ['maqam', c.subMaqam],
    ['scala', c.subScala],
    ['midi', c.subMidi],
    ['export', c.subExport]
  ];
  for (const [id, lbl] of subDefs) {
    const b = el('button', 'pillar-subtab-btn' + (sub === id ? ' is-active' : ''), lbl);
    b.type = 'button';
    b.dataset.toolsSub = id;
    b.addEventListener('click', () => {
      toolsStatusNote = '';
      setState({ toolsSubTab: id }, { skipSave: true });
    });
    tabs.append(b);
  }
  frag.append(tabs);

  if (sub === 'maqam') {
    const card = el('div', 'acoustics-card');
    const head = el('div', 'dossier-block-head');
    head.append(el('div', 'acoustics-card-head', isPt ? 'Alavancas Microtonais (Oriental Scale Tuner)' : 'Microtonal Levers (Oriental Scale Tuner)'));
    const pRow = el('div', 'cap-chip-row');
    for (const pr of MAQAM_LEVER_PRESETS) {
      const b = el('button', 'cap-chip', pr.label);
      b.type = 'button';
      b.dataset.maqamPreset = pr.id;
      b.addEventListener('click', () => {
        setState({
          temperamentId: pr.id === 'reset' ? state.temperamentId : 'oriental_tuner',
          compareEqual12Tet: false,
          orientalOffsets: [...pr.offsets]
        });
      });
      pRow.append(b);
    }
    head.append(pRow);
    card.append(head);

    const offsets = Array.isArray(state.orientalOffsets) && state.orientalOffsets.length === 12
      ? state.orientalOffsets
      : new Array(12).fill(0);

    const grid = el('div', 'maqam-levers-grid');
    grid.id = 'maqam-levers-grid-v4';
    NOTE_NAMES_12.forEach((nName, pc) => {
      const val = Math.round(Number(offsets[pc]) || 0);
      const cell = el('div', 'maqam-lever-card' + (val !== 0 ? ' is-active' : ''));
      const top = el('div', 'maqam-lever-top');
      top.append(el('strong', '', nName), el('span', 'cap-badge', (val > 0 ? '+' : '') + val + 'c'));

      const btns = el('div', 'maqam-lever-btns');
      for (const v of [-50, 0, 50]) {
        const lb = el('button', 'fifths-mini-btn' + (val === v ? ' is-active' : ''), v === 0 ? '0' : (v > 0 ? '+50' : '-50'));
        lb.type = 'button';
        lb.addEventListener('click', () => {
          const next = [...offsets];
          next[pc] = v;
          setState({ temperamentId: 'oriental_tuner', compareEqual12Tet: false, orientalOffsets: next });
        });
        btns.append(lb);
      }

      const rng = /** @type {HTMLInputElement} */ (el('input', 'cap-range'));
      rng.type = 'range'; rng.min = '-50'; rng.max = '50'; rng.step = '5'; rng.value = String(val);
      rng.addEventListener('input', () => {
        const next = [...offsets];
        next[pc] = Number(rng.value) || 0;
        setState({ temperamentId: 'oriental_tuner', compareEqual12Tet: false, orientalOffsets: next });
      });

      cell.append(top, btns, rng);
      grid.append(cell);
    });
    card.append(grid);

    const bankBar = el('div', 'cap-action-row');
    const inpBank = /** @type {HTMLInputElement} */ (el('input', 'cap-select comp-ref-select'));
    inpBank.type = 'text';
    inpBank.placeholder = isPt ? 'Nome do banco (ex.: Meu Rast)...' : 'Bank name (e.g. My Rast)...';
    const bSave = el('button', 'cap-chip', isPt ? 'Salvar Banco' : 'Save Bank');
    bSave.type = 'button';
    bSave.addEventListener('click', () => {
      const nm = inpBank.value.trim() || ('Maqam ' + new Date().toLocaleTimeString());
      saveMaqamBank(nm, offsets);
      setState({ toolsTick: Date.now() }, { skipSave: true });
    });
    bankBar.append(inpBank, bSave);
    for (const bk of loadMaqamBanks()) {
      const bb = el('button', 'cap-chip', bk.name);
      bb.type = 'button';
      bb.addEventListener('click', () => setState({ temperamentId: 'oriental_tuner', compareEqual12Tet: false, orientalOffsets: [...bk.offsets] }));
      bankBar.append(bb);
    }
    card.append(bankBar);
    frag.append(card);
  } else if (sub === 'scala') {
    const card = el('div', 'acoustics-card');
    card.append(el('div', 'acoustics-card-head', isPt ? 'Gerador N-EDO, Razoes Justas & Editor Scala (.scl)' : 'N-EDO Generator, Just Ratios & Scala (.scl) Editor'));

    const edoRow = el('div', 'cap-chip-row');
    for (const n of [12, 17, 19, 22, 24, 31, 41, 53]) {
      const b = el('button', 'cap-chip' + (state.customEdoN === n ? ' is-active' : ''), n + '-EDO');
      b.type = 'button';
      b.dataset.toolsEdo = String(n);
      b.addEventListener('click', () => {
        sclDraft = generateEdoScl(n);
        actions.applyEdo(n);
      });
      edoRow.append(b);
    }
    const bClear = el('button', 'cap-chip', isPt ? 'Limpar Scala/EDO' : 'Clear Scala/EDO');
    bClear.id = 'btn-tools-clear-scala';
    bClear.type = 'button';
    bClear.addEventListener('click', () => {
      sclDraft = '';
      toolsStatusNote = isPt ? 'Retornado ao temperamento selecionado.' : 'Restored active temperament.';
      actions.clearCustomTuning();
    });
    edoRow.append(bClear);
    card.append(edoRow);

    const ratRow = el('div', 'cap-action-row');
    for (const rp of RATIO_PRESETS) {
      const rb = el('button', 'cap-chip', rp.label);
      rb.type = 'button';
      rb.addEventListener('click', () => {
        ratiosDraft = rp.ratios;
        const res = generateJustRatiosScl(ratiosDraft, rp.label);
        if (res.ok) {
          sclDraft = res.sclText;
          toolsStatusNote = rp.label + ' (' + res.parsed.degreeCount + ' graus)';
          actions.applyCustomScl(res.parsed, rp.label);
        }
      });
      ratRow.append(rb);
    }
    const inpRat = /** @type {HTMLInputElement} */ (el('input', 'cap-select'));
    inpRat.id = 'inp-tools-ratios';
    inpRat.type = 'text';
    inpRat.value = ratiosDraft;
    inpRat.addEventListener('input', () => { ratiosDraft = inpRat.value; });
    const bApplyRat = el('button', 'cap-btn-accent', isPt ? 'Aplicar Razoes' : 'Apply Ratios');
    bApplyRat.type = 'button';
    bApplyRat.addEventListener('click', () => {
      const res = generateJustRatiosScl(ratiosDraft, 'Custom Ratios');
      if (res.ok) {
        sclDraft = res.sclText;
        toolsStatusNote = 'Razoes aplicadas (' + res.parsed.degreeCount + ' graus)';
        actions.applyCustomScl(res.parsed, 'Just Ratios');
      } else {
        toolsStatusNote = isPt ? 'Lista de razoes invalida.' : 'Invalid ratios list.';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }
    });
    const ratInputRow = el('div', 'cap-action-row');
    ratInputRow.append(inpRat, bApplyRat);
    card.append(ratRow, ratInputRow);

    const ta = /** @type {HTMLTextAreaElement} */ (el('textarea', 'scala-textarea-v4'));
    ta.id = 'ta-scala-scl-v4';
    ta.rows = 5;
    ta.value = sclDraft || exportActiveToScl({ name: 'Active Scale', tuningTable: state.tuningTable, rootPc: state.rootPc });
    ta.addEventListener('input', () => { sclDraft = ta.value; });

    const sclBtns = el('div', 'cap-action-row');
    const bParseScl = el('button', 'cap-btn-accent', isPt ? 'Aplicar .scl ao Teclado' : 'Apply .scl to Keyboard');
    bParseScl.id = 'btn-apply-scl-v4';
    bParseScl.type = 'button';
    bParseScl.addEventListener('click', () => {
      const parsed = parseScalaScl(ta.value);
      if (parsed && parsed.ok) {
        toolsStatusNote = 'Scala .scl aplicado (' + parsed.degreeCount + ' graus)';
        actions.applyCustomScl(parsed, parsed.description || 'Custom .scl');
      } else {
        toolsStatusNote = isPt ? 'Formato .scl invalido.' : 'Invalid .scl syntax.';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }
    });
    const fileLbl = el('label', 'cap-chip');
    fileLbl.textContent = isPt ? 'Importar arquivo .scl' : 'Load .scl file';
    const fileInp = /** @type {HTMLInputElement} */ (el('input', 'sr-only-file'));
    fileInp.type = 'file';
    fileInp.accept = '.scl,text/plain';
    fileInp.addEventListener('change', async () => {
      const f = fileInp.files?.[0];
      if (!f || f.size > 65536) return;
      const txt = await f.text();
      sclDraft = txt;
      const parsed = parseScalaScl(txt);
      if (parsed && parsed.ok) {
        toolsStatusNote = f.name + ' (' + parsed.degreeCount + ' graus)';
        actions.applyCustomScl(parsed, f.name);
      }
    });
    fileLbl.append(fileInp);
    sclBtns.append(bParseScl, fileLbl);
    card.append(ta, sclBtns);
    if (toolsStatusNote) card.append(el('div', 'lesson-active-note', toolsStatusNote));
    frag.append(card);
  } else if (sub === 'midi') {
    const card = el('div', 'acoustics-card');
    card.append(el('div', 'acoustics-card-head', isPt ? 'Hardware MIDI / MPE / MTS & Calibracao de Audio' : 'Hardware MIDI / MPE / MTS & Audio Calibration'));

    const row = el('div', 'cap-action-row');
    const bUsb = el('button', 'cap-btn-accent', c.midiConnectUsb);
    bUsb.id = 'btn-tools-usb-midi';
    bUsb.type = 'button';
    bUsb.addEventListener('click', () => actions.connectUsbMidi());

    const bBle = el('button', 'cap-chip', c.midiConnectBle);
    bBle.id = 'btn-tools-ble-midi';
    bBle.type = 'button';
    bBle.addEventListener('click', () => actions.connectBleMidi());

    const bMpe = el('button', 'cap-chip' + (state.mpeThruEnabled ? ' is-active' : ''), 'MPE Thru: ' + (state.mpeThruEnabled ? 'ON' : 'OFF'));
    bMpe.id = 'btn-tools-mpe-thru';
    bMpe.type = 'button';
    bMpe.addEventListener('click', () => setState({ mpeThruEnabled: !state.mpeThruEnabled }, { skipSave: true }));

    const bMts = el('button', 'cap-chip', c.midiSendMts);
    bMts.id = 'btn-tools-send-mts';
    bMts.type = 'button';
    bMts.addEventListener('click', () => actions.sendMtsOctave());

    const bSim = el('button', 'cap-chip', c.midiSimNote);
    bSim.id = 'btn-tools-sim-midi';
    bSim.type = 'button';
    bSim.addEventListener('click', () => actions.simulateMidiTestNote());

    row.append(bUsb, bBle, bMpe, bMts, bSim, el('span', 'cap-badge', state.midiStatus || 'idle'));

    const row2 = el('div', 'cap-action-row');
    const velLbl = el('span', 'cap-label', c.midiVelCurve + ':');
    const selVel = /** @type {HTMLSelectElement} */ (el('select', 'cap-select cap-root-select'));
    selVel.id = 'sel-midi-vel-curve';
    for (const vc of VELOCITY_CURVES) {
      const opt = el('option', '', vc.toUpperCase());
      opt.value = vc;
      if ((state.midiVelocityCurve || 'linear') === vc) opt.selected = true;
      selVel.append(opt);
    }
    selVel.addEventListener('change', () => setState({ midiVelocityCurve: selVel.value }, { skipSave: true }));

    const bSync = el('button', 'cap-chip' + (state.syncLiveEnabled !== false ? ' is-active' : ''), c.syncLiveLabel + ': ' + (state.syncLiveEnabled !== false ? 'ON' : 'OFF'));
    bSync.id = 'btn-tools-sync-live';
    bSync.type = 'button';
    bSync.addEventListener('click', () => actions.toggleSyncLive());

    const evBadge = el('span', 'cap-badge', state.midiLastEvent || 'MIDI IN: —');
    evBadge.id = 'midi-last-event-v5';
    row2.append(velLbl, selVel, bSync, evBadge);

    card.append(row, row2);

    const calibMount = el('div', 'sayr-calib-mount-v4');
    calibMount.id = 'sayr-audio-calib-mount';
    actions.mountCanonicalCalibPanel(calibMount);
    card.append(calibMount);
    frag.append(card);
  } else if (sub === 'export') {
    const card = el('div', 'acoustics-card');
    card.append(el('div', 'acoustics-card-head', isPt ? 'Exportadores Microtonais, Sessao #s=... & Prancha Imprimivel' : 'Microtonal Exporters, #s=... Session & Printable Sheet'));

    const grid = el('div', 'export-grid-v4');
    const mkExpBtn = (id, title, subLbl, fn) => {
      const b = el('button', 'lesson-card-v4');
      b.type = 'button';
      b.id = id;
      b.append(el('span', 'lesson-badge-v4', subLbl), el('strong', 'lesson-title-v4', title));
      b.addEventListener('click', fn);
      return b;
    };

    grid.append(
      mkExpBtn('btn-exp-scl-v4', isPt ? 'Exportar Scala (.scl)' : 'Export Scala (.scl)', '.SCL', () => {
        const txt = exportActiveToScl({ name: state.temperamentId, tuningTable: state.tuningTable, rootPc: state.rootPc });
        actions.downloadText('sayr-microlab.scl', txt, 'text/plain;charset=utf-8');
        toolsStatusNote = 'sayr-microlab.scl gerado.';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }),
      mkExpBtn('btn-exp-kbm-v4', isPt ? 'Exportar Mapa (.kbm)' : 'Export Mapping (.kbm)', '.KBM', () => {
        const txt = exportActiveToKbm({ rootPc: state.rootPc, a4Hz: state.a4Hz, degreeCount: state.customScl?.degreeCount || state.customEdoN || 12 });
        actions.downloadText('sayr-microlab.kbm', txt, 'text/plain;charset=utf-8');
        toolsStatusNote = 'sayr-microlab.kbm gerado.';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }),
      mkExpBtn('btn-exp-mid-v4', isPt ? 'Exportar MIDI Microtonal (.mid)' : 'Export Microtonal MIDI (.mid)', '.MID + MTS', () => {
        const midis = buildScalePlaybackMidis({ startMidi: state.startMidi, rootPc: state.rootPc, scaleId: state.modalityScaleId, tuningTable: state.tuningTable });
        const bytes = exportActiveToMidi({ midis, tuningTable: state.tuningTable });
        actions.downloadBytes('sayr-microlab.mid', bytes, 'audio/midi');
        toolsStatusNote = 'sayr-microlab.mid gerado (' + bytes.length + ' bytes).';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }),
      mkExpBtn('btn-exp-pack-v4', isPt ? 'Exportar Sessao (.sayrpack)' : 'Export Session (.sayrpack)', 'SAYRPACK/V1', () => {
        const txt = exportSessionSayrpack(state);
        actions.downloadText('sayr-microlab-session.sayrpack', txt, 'application/json;charset=utf-8');
        toolsStatusNote = 'sayr-microlab-session.sayrpack exportado.';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }),
      mkExpBtn('btn-copy-hash-v4', isPt ? 'Copiar Link da Sessao (#s=...)' : 'Copy Session Link (#s=...)', '#S=...', () => {
        const hash = encodeSessionHashV4(state);
        const fullUrl = window.location.origin + window.location.pathname + hash;
        try { window.history.replaceState(null, '', hash); } catch {}
        try { navigator.clipboard?.writeText(fullUrl).catch(() => {}); } catch {}
        toolsStatusNote = 'Link atualizado: ' + hash.slice(0, 42) + '...';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }),
      mkExpBtn('btn-print-sheet-v4', isPt ? 'Imprimir Prancha do Dossie' : 'Print Dossier Sheet', 'PDF / PRINT', () => {
        setState({ activePillar: 'dossier', dockExpanded: true }, { skipSave: true });
        setTimeout(() => { try { window.print(); } catch {} }, 120);
      })
    );
    card.append(grid);

    const impRow = el('div', 'cap-action-row');
    const impLbl = el('label', 'cap-chip');
    impLbl.textContent = isPt ? 'Importar .sayrpack' : 'Import .sayrpack';
    const impFile = /** @type {HTMLInputElement} */ (el('input', 'sr-only-file'));
    impFile.type = 'file';
    impFile.accept = '.sayrpack,.oudpack,.json';
    impFile.addEventListener('change', async () => {
      const f = impFile.files?.[0];
      if (!f || f.size > 131072) return;
      const res = importSessionSayrpack(await f.text());
      if (res.ok) {
        toolsStatusNote = 'Sessao importada: ' + res.title;
        setState(res.patch);
      } else {
        toolsStatusNote = 'Arquivo .sayrpack invalido (' + res.error + ')';
        setState({ toolsTick: Date.now() }, { skipSave: true });
      }
    });
    impLbl.append(impFile);
    impRow.append(impLbl);
    card.append(impRow);

    if (toolsStatusNote) {
      const note = el('div', 'lesson-active-note', toolsStatusNote);
      note.id = 'tools-export-status';
      card.append(note);
    }
    frag.append(card);
  }

  return frag;
}
