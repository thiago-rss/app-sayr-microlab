// @ts-check
/**
 * earSrsView.js — Visualizacao DOM pura da Fila de Revisao Espacada (SRS)
 * (CSP-safe, zero innerHTML, zero emojis — Sayr MicroLab v1.9.0).
 */
import { getEarItemLabel } from '../theory/microEarTrainer.js';

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * @param {HTMLElement} slot
 * @param {{
 *   totalItems: number,
 *   dueCount: number,
 *   masteredCount: number,
 *   totalReviews: number,
 *   retentionPct: number,
 *   queuePreview: Array<{ id: string, ratio: string, item: any, reps: number, lapses: number, intervalDays: number, isDue: boolean, isMastered: boolean }>
 * }} summary
 * @param {string} lang
 * @param {Record<string, string>} copy
 */
export function renderEarSrsView(slot, summary, lang, copy) {
  const frag = document.createDocumentFragment();

  const statsRow = mkEl('div', 'comp-summary-row');
  statsRow.append(
    mkEl('span', 'micro-badge', (copy.srsDueLbl || 'Due') + ': ' + summary.dueCount + '/' + summary.totalItems),
    mkEl('span', 'micro-badge', (copy.srsMasteredLbl || 'Mastered') + ': ' + summary.masteredCount),
    mkEl('span', 'micro-badge', (copy.srsRetentionLbl || 'Retention') + ': ' + summary.retentionPct + '% (' + summary.totalReviews + ')')
  );
  frag.append(statsRow);

  const qRow = mkEl('div', 'micro-chip-row');
  for (const entry of summary.queuePreview) {
    const statusTxt = entry.isMastered
      ? (copy.srsTagMastered || 'OK ' + entry.intervalDays + 'd')
      : (entry.isDue ? (copy.srsTagDue || 'Due') : (entry.intervalDays + 'd'));
    const cls = 'micro-badge srs-queue-chip' + (entry.isMastered ? ' is-mastered' : (entry.isDue ? ' is-due' : ''));
    const fullLbl = getEarItemLabel(entry.item, lang);
    const shortLbl = fullLbl.split('(')[0].trim() || entry.ratio;
    qRow.append(mkEl('span', cls, shortLbl + ' · ' + statusTxt));
  }
  frag.append(qRow);

  slot.replaceChildren(frag);
}
