// @ts-check
/**
 * systemDossierView.js — Dossie Visual Interativo do Sistema e Modalidade (Sayr MicroLab v3.3.0)
 */
import { NOTE_NAMES_12, findNearestJustRatio } from '../theory/scalaKbm.js';
import { INTERVAL_LABELS_12, getModalityScaleById, getModalityChordById, resolveHighlightPcs } from '../theory/modalityCatalog.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

const fmtCents = (c) => {
  const n = Math.round((Number(c) || 0) * 10) / 10;
  return n === 0 ? '0.0c' : (n > 0 ? '+' : '') + n.toFixed(1) + 'c';
};

export function renderSystemDossier(container, opts) {
  if (!container) return;
  const isPt = opts.lang === 'pt';
  const root = ((Number(opts.rootPc) || 0) % 12 + 12) % 12;
  const rootName = NOTE_NAMES_12[root] || 'C';
  const baseMidi = Math.max(36, Math.min(84, (Number(opts.startMidi) || 48) + root));
  const scale = getModalityScaleById(opts.modalityScaleId);
  const chord = getModalityChordById(opts.modalityChordId);
  const isChordMode = opts.modalityTab === 'chords';
  const activeSteps = isChordMode ? chord.steps12 : scale.steps12;
  const highlightPcs = resolveHighlightPcs(root, activeSteps);

  const frag = document.createDocumentFragment();
  const kpiRow = el('div', 'dossier-kpi-row');
  const ft = Math.round(Number(opts.fineTuneCents) || 0);
  const ftTxt = ft === 0 ? '0c' : (ft > 0 ? '+' : '') + ft + 'c';
  const kpis = [
    { k: isPt ? 'Sistema' : 'System', v: opts.systemName },
    {
      k: isChordMode ? (isPt ? 'Acorde' : 'Chord') : (isPt ? 'Modalidade' : 'Modality'),
      v: isChordMode
        ? (rootName + chord.symbol + ' (' + (isPt ? chord.namePt : chord.nameEn) + ')')
        : (rootName + ' ' + (isPt ? scale.namePt : scale.nameEn))
    },
    { k: isPt ? 'Referencia' : 'Reference', v: 'A4 = ' + opts.a4Hz + ' Hz (' + ftTxt + ')' },
    { k: isPt ? 'Quinta do Lobo' : 'Wolf Fifth', v: opts.wolfLabel || (isPt ? 'Ausente' : 'None') }
  ];
  for (const item of kpis) {
    const card = el('div', 'dossier-kpi-card');
    card.append(el('span', 'dossier-kpi-k', item.k), el('strong', 'dossier-kpi-v', item.v));
    kpiRow.append(card);
  }
  frag.append(kpiRow);

  const chipStrip = el('div', 'dossier-scale-chips');
  for (const st of activeSteps) {
    const midi = baseMidi + st;
    const entry = opts.tuningTable?.[midi];
    const pc = midi % 12;
    const btn = el('button', 'dossier-degree-chip' + (st === 0 ? ' is-root' : ''));
    btn.type = 'button';
    btn.dataset.dossierMidi = String(midi);
    btn.append(
      el('span', 'dossier-chip-int', INTERVAL_LABELS_12[st % 12] || String(st)),
      el('strong', 'dossier-chip-note', entry?.noteName || NOTE_NAMES_12[pc] || ''),
      el('span', 'dossier-chip-cents', fmtCents(entry?.centsFrom12Tet || 0))
    );
    btn.addEventListener('click', () => opts.onAuditionMidi(midi));
    chipStrip.append(btn);
  }
  frag.append(chipStrip);

  const wrap = el('div', 'dossier-table-wrap');
  const table = el('table', 'dossier-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const headers = isPt
    ? ['Grau', 'Nota', 'Cents', 'Desvio vs. 12-TET', 'Hz', 'Razao Justa']
    : ['Degree', 'Note', 'Cents', 'Offset vs. 12-TET', 'Hz', 'Nearest Just'];
  for (const h of headers) headRow.append(el('th', '', h));
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  const refEntry = opts.tuningTable?.[baseMidi];
  const refFreq = Number(refEntry?.freqHz) || 261.63;

  for (let st = 0; st < 12; st += 1) {
    const midi = baseMidi + st;
    const entry = opts.tuningTable?.[midi];
    if (!entry) continue;
    const pc = midi % 12;
    const inScale = highlightPcs.has(pc);
    const tr = el('tr', 'dossier-row' + (st === 0 ? ' is-root' : '') + (inScale ? ' is-in-scale' : ' is-out-scale'));
    tr.dataset.dossierRowMidi = String(midi);
    tr.tabIndex = 0;
    tr.addEventListener('click', () => opts.onAuditionMidi(midi));
    tr.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        opts.onAuditionMidi(midi);
      }
    });

    const intervalCents = 1200 * Math.log2((Number(entry.freqHz) || refFreq) / refFreq);
    const ratio = findNearestJustRatio(((intervalCents % 1200) + 1200) % 1200);
    const dev = Number(entry.centsFrom12Tet) || 0;
    const pct = Math.min(50, Math.abs(dev) / 50 * 50);

    const barTd = document.createElement('td');
    const barWrap = el('div', 'dossier-dev-cell');
    const barTrack = el('div', 'dossier-dev-track');
    const barFill = el('div', 'dossier-dev-fill' + (dev < 0 ? ' is-flat' : dev > 0 ? ' is-sharp' : ''));
    barFill.style.width = pct.toFixed(1) + '%';
    barFill.style.left = dev < 0 ? ((50 - pct).toFixed(1) + '%') : '50%';
    barTrack.append(barFill);
    barWrap.append(barTrack, el('span', 'dossier-dev-txt', fmtCents(dev)));
    barTd.append(barWrap);

    tr.append(
      el('td', 'dossier-col-deg', INTERVAL_LABELS_12[st]),
      el('td', 'dossier-col-note', entry.noteName || NOTE_NAMES_12[pc]),
      el('td', 'dossier-col-num', Math.round(intervalCents) + 'c'),
      barTd,
      el('td', 'dossier-col-num', Number(entry.freqHz).toFixed(2) + ' Hz'),
      el('td', 'dossier-col-ratio', ratio ? ratio.ratio : '1/1')
    );
    tbody.append(tr);
  }
  table.append(tbody);
  wrap.append(table);
  frag.append(wrap);
  container.replaceChildren(frag);
}
