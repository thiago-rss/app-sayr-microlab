// @ts-check
/**
 * printableSheetView.js — Renderizador DOM puro e CSP-safe de Pranchas Imprimiveis
 * (Sayr MicroLab v1.0.0).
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
 *   title: string,
 *   systemLabel: string,
 *   a4Hz: number,
 *   wolfCents: number,
 *   diatonicAvgThirdErr: number,
 *   rows: Array<{ step: number, cents: number, freqHz: number, diffVs12: number }>
 * }} model
 * @param {any} copy
 */
export function renderPrintableSheetView(slot, model, copy) {
  const box = mkEl('div', 'sheet-card');

  const top = mkEl('div', 'diss-meta-row');
  top.append(
    mkEl('strong', 'sheet-title', model.title + ' · ' + model.systemLabel),
    mkEl('span', 'micro-badge', 'A4 = ' + model.a4Hz + ' Hz · Wolf ' + model.wolfCents.toFixed(1) + 'c · M3 Err ' + model.diatonicAvgThirdErr.toFixed(1) + 'c')
  );

  const table = mkEl('table', 'sheet-table');
  const thead = mkEl('thead');
  const hRow = mkEl('tr');
  for (const col of [copy.sheetColStep, copy.sheetColCents, copy.sheetColHz, copy.sheetColDiff12]) {
    hRow.append(mkEl('th', '', col));
  }
  thead.append(hRow);

  const tbody = mkEl('tbody');
  for (const r of model.rows) {
    const tr = mkEl('tr');
    const sign = r.diffVs12 >= 0 ? '+' : '';
    tr.append(
      mkEl('td', '', String(r.step)),
      mkEl('td', '', r.cents.toFixed(2) + 'c'),
      mkEl('td', '', r.freqHz.toFixed(2) + ' Hz'),
      mkEl('td', '', sign + r.diffVs12.toFixed(1) + 'c')
    );
    tbody.append(tr);
  }

  table.append(thead, tbody);
  box.append(top, table);
  slot.replaceChildren(box);
}
