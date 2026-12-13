// @ts-check
/**
 * stageSetlistView.js — Renderizador DOM puro do Setlist de Palco e do HUD Zen
 * (CSP-safe, zero innerHTML, zero emojis — Sayr MicroLab v1.7.0).
 */
import { NOTE_NAMES_12 } from '../theory/scalaKbm.js';

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * @param {HTMLElement} listSlot
 * @param {HTMLElement | null} zenHudEl
 * @param {{ items: any[], activeIndex: number, currentA4Hz: number }} model
 * @param {Record<string, string>} copy
 * @param {{ onSelect: (idx: number) => void, onMove: (idx: number, delta: number) => void, onRemove: (idx: number) => void, onStep: (delta: number) => void }} handlers
 */
export function renderStageSetlistView(listSlot, zenHudEl, model, copy, handlers) {
  const frag = document.createDocumentFragment();
  const total = model.items.length;

  model.items.forEach((item, idx) => {
    const isActive = idx === model.activeIndex;
    const row = mkEl('div', 'setlist-item' + (isActive ? ' is-active' : ''));
    row.dataset.setlistIndex = String(idx);

    const btnLoad = mkEl('button', 'setlist-load-btn');
    btnLoad.type = 'button';
    btnLoad.setAttribute('aria-pressed', String(isActive));

    const num = mkEl('span', 'micro-badge', String(idx + 1) + '/' + String(total));
    const title = mkEl('strong', 'setlist-title', item.title);
    const meta = mkEl(
      'span',
      'micro-muted setlist-meta',
      item.temperamentId + ' · ' + (NOTE_NAMES_12[item.rootPc] || 'C') + ' · A4=' + item.a4Hz + 'Hz · ' + item.timbre
    );
    btnLoad.append(num, title, meta);
    btnLoad.addEventListener('click', () => handlers.onSelect(idx));

    const ctrls = mkEl('div', 'setlist-row-actions');
    const bUp = mkEl('button', 'fifths-mini-btn', 'Up');
    bUp.type = 'button';
    bUp.disabled = idx === 0;
    bUp.addEventListener('click', () => handlers.onMove(idx, -1));

    const bDown = mkEl('button', 'fifths-mini-btn', 'Dn');
    bDown.type = 'button';
    bDown.disabled = idx === total - 1;
    bDown.addEventListener('click', () => handlers.onMove(idx, 1));

    const bDel = mkEl('button', 'fifths-mini-btn', 'Del');
    bDel.type = 'button';
    bDel.disabled = total <= 1;
    bDel.addEventListener('click', () => handlers.onRemove(idx));

    ctrls.append(bUp, bDown, bDel);
    row.append(btnLoad, ctrls);
    frag.append(row);
  });

  listSlot.replaceChildren(frag);

  if (zenHudEl) {
    const active = model.items[model.activeIndex];
    const nextItem = total > 1 ? model.items[(model.activeIndex + 1) % total] : null;
    const hudFrag = document.createDocumentFragment();

    const btnPrev = mkEl('button', 'fifths-mini-btn', copy.setlistPrev || 'Prev');
    btnPrev.type = 'button';
    btnPrev.id = 'btn-zen-hud-prev';
    btnPrev.addEventListener('click', () => handlers.onStep(-1));

    const info = mkEl(
      'span',
      'zen-hud-label',
      active
        ? ('[' + (model.activeIndex + 1) + '/' + total + '] ' + active.title + ' · A4=' + active.a4Hz + 'Hz')
        : (copy.setlistHeading || 'Setlist')
    );

    const btnNext = mkEl('button', 'fifths-mini-btn', copy.setlistNext || 'Next');
    btnNext.type = 'button';
    btnNext.id = 'btn-zen-hud-next';
    btnNext.addEventListener('click', () => handlers.onStep(1));

    hudFrag.append(btnPrev, info);
    if (active && nextItem && nextItem.a4Hz !== active.a4Hz) {
      hudFrag.append(mkEl('span', 'micro-badge', (copy.setlistA4Alert || 'Next A4') + ': ' + nextItem.a4Hz + 'Hz'));
    }
    hudFrag.append(btnNext);
    zenHudEl.replaceChildren(hudFrag);
  }
}
