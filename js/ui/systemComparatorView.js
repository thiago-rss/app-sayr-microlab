// @ts-check
/**
 * systemComparatorView.js — Visualizacao Tabular & Barras de Desvio do Comparador A vs. B
 * (DOM API pura, CSP-safe, acessível para daltonismo — Sayr MicroLab v1.6.0).
 */

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * @param {HTMLElement} slot
 * @param {{
 *   labelA: string,
 *   labelB: string,
 *   rows: Array<{ step: number, noteName: string, centsA: number, centsB: number, deltaCents: number, deltaKomas: number, status: string }>,
 *   maxAbsDeltaCents: number,
 *   maxAbsDeltaKomas: number,
 *   avgAbsDeltaCents: number,
 *   sharedCount: number
 * }} comp
 * @param {Record<string, string>} copy
 */
export function renderSystemComparatorView(slot, comp, copy) {
  const frag = document.createDocumentFragment();

  const summary = mkEl('div', 'comp-summary-row');
  summary.append(
    mkEl('span', 'micro-badge', 'A: ' + comp.labelA),
    mkEl('span', 'micro-badge', 'B: ' + comp.labelB),
    mkEl('span', 'micro-badge', (copy.compMaxLbl || 'Max') + ': ' + comp.maxAbsDeltaCents.toFixed(1) + 'c (' + comp.maxAbsDeltaKomas.toFixed(2) + ' H)'),
    mkEl('span', 'micro-badge', (copy.compAvgLbl || 'Avg') + ': ' + comp.avgAbsDeltaCents.toFixed(1) + 'c'),
    mkEl('span', 'micro-badge', (copy.compSharedLbl || 'Shared') + ': ' + comp.sharedCount + '/12')
  );
  frag.append(summary);

  const tableWrap = mkEl('div', 'comp-table-wrap');
  const table = mkEl('table', 'comp-table');
  const thead = document.createElement('thead');
  const htr = document.createElement('tr');
  const headers = [
    copy.compColNote || 'Note',
    'A (c)',
    'B (c)',
    'Delta (c)',
    '53-TET (H)',
    copy.compColDiff || 'Diff'
  ];
  for (const h of headers) {
    htr.append(mkEl('th', '', h));
  }
  thead.append(htr);
  table.append(thead);

  const tbody = document.createElement('tbody');
  const scaleSpan = Math.max(25, comp.maxAbsDeltaCents);

  for (const row of comp.rows) {
    const tr = mkEl('tr', 'comp-row is-' + row.status);
    tr.dataset.compDegree = String(row.step);

    const sign = row.deltaCents > 0 ? '+' : '';
    const kSign = row.deltaKomas > 0 ? '+' : '';
    const tagTxt = row.status === 'same' ? '=' : (row.status === 'high' ? 'HI +' : 'LO -');

    tr.append(
      mkEl('td', 'comp-note', row.noteName),
      mkEl('td', 'comp-num', row.centsA.toFixed(1)),
      mkEl('td', 'comp-num', row.centsB.toFixed(1)),
      mkEl('td', 'comp-num comp-delta is-' + row.status, sign + row.deltaCents.toFixed(1) + 'c'),
      mkEl('td', 'comp-num comp-koma', kSign + row.deltaKomas.toFixed(2) + ' H')
    );

    const barTd = mkEl('td', 'comp-bar-cell');
    const track = mkEl('div', 'comp-bar-track');
    const fill = mkEl('div', 'comp-bar-fill is-' + row.status);
    const pct = Math.min(100, Math.round((Math.abs(row.deltaCents) / scaleSpan) * 100));
    fill.style.width = (row.status === 'same' ? 8 : Math.max(10, pct)) + '%';
    track.append(fill);
    barTd.append(mkEl('span', 'comp-shape-tag is-' + row.status, tagTxt), track);
    tr.append(barTd);

    tbody.append(tr);
  }

  table.append(tbody);
  tableWrap.append(table);
  frag.append(tableWrap);
  slot.replaceChildren(frag);
}
