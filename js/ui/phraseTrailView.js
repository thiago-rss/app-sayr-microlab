// @ts-check
/**
 * phraseTrailView.js — Renderizador DOM puro do Rastro Vivo (4 nos) e Diagnostico por Grau
 * (CSP-safe, zero innerHTML, zero emojis — Sayr MicroLab v1.8.0).
 */

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * @param {HTMLElement} trailSlot
 * @param {HTMLElement} diagSlot
 * @param {{
 *   nodes: Array<{ id: string, source: string, noteName: string, freqHz: number, centsOffset: number }>,
 *   summary: { totalSamples: number, overallAbsCents: number, degrees: Array<{ noteName: string, count: number, avgAbsCents: number, tendency: string }> }
 * }} model
 * @param {Record<string, string>} copy
 */
export function renderPhraseTrailAndDiagnostics(trailSlot, diagSlot, model, copy) {
  const tFrag = document.createDocumentFragment();
  if (!model.nodes.length) {
    tFrag.append(mkEl('span', 'micro-muted', copy.trailEmpty || 'Aguardando notas do palco ou microfone...'));
  } else {
    const len = model.nodes.length;
    model.nodes.forEach((n, idx) => {
      const ageRatio = (idx + 1) / len;
      const chip = mkEl('div', 'trail-node-chip is-' + n.source);
      chip.style.opacity = String(Math.max(0.45, Number(ageRatio.toFixed(2))));
      const sign = n.centsOffset > 0 ? '+' : '';
      const tag = n.source === 'mic' ? 'MIC' : 'STAGE';
      chip.append(
        mkEl('strong', '', '#' + (idx + 1) + ' ' + n.noteName),
        mkEl('span', 'micro-muted', tag + ' · ' + n.freqHz.toFixed(1) + 'Hz (' + sign + n.centsOffset.toFixed(1) + 'c)')
      );
      tFrag.append(chip);
    });
  }
  trailSlot.replaceChildren(tFrag);

  const dFrag = document.createDocumentFragment();
  const headRow = mkEl('div', 'comp-summary-row');
  headRow.append(
    mkEl('span', 'micro-badge', (copy.trailSamplesLbl || 'Samples') + ': ' + model.summary.totalSamples),
    mkEl('span', 'micro-badge', (copy.trailAvgErrLbl || 'Mean |c|') + ': ' + model.summary.overallAbsCents.toFixed(1) + 'c')
  );
  dFrag.append(headRow);

  if (!model.summary.degrees.length) {
    dFrag.append(mkEl('span', 'micro-muted', copy.trailNoStats || 'Sem histórico por grau ainda.'));
  } else {
    const chips = mkEl('div', 'micro-chip-row');
    for (const deg of model.summary.degrees) {
      const tendLbl = deg.tendency === 'locked'
        ? (copy.tendLocked || 'Cravada')
        : (deg.tendency === 'sharp' ? (copy.tendSharp || 'Alta +') : (copy.tendFlat || 'Baixa -'));
      const cEl = mkEl('span', 'micro-badge trail-deg-badge is-' + deg.tendency);
      cEl.textContent = deg.noteName + ': ' + deg.avgAbsCents.toFixed(1) + 'c (' + tendLbl + ' · ' + deg.count + 'x)';
      chips.append(cEl);
    }
    dFrag.append(chips);
  }
  diagSlot.replaceChildren(dFrag);
}
