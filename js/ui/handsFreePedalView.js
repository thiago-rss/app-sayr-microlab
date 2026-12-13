// @ts-check
/**
 * handsFreePedalView.js — Visualizacao DOM pura do Mapeador de Pedal Maos-Livres
 * (CSP-safe, zero innerHTML, zero emojis — Sayr MicroLab v1.10.0).
 */

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

const ACTION_COPY_KEYS = {
  setlist_next: 'pedalActNext',
  setlist_prev: 'pedalActPrev',
  toggle_ab:    'pedalActAb',
  toggle_prog:  'pedalActProg',
  toggle_drone: 'pedalActDrone',
  panic_stop:   'pedalActPanic'
};

/**
 * @param {HTMLElement} slot
 * @param {Array<{ id: string, keyCode: string, midiType: string, midiNumber: number, isLearning: boolean }>} rows
 * @param {Record<string, string>} copy
 * @param {{ onArmLearn: (id: string) => void }} handlers
 */
export function renderHandsFreePedalView(slot, rows, copy, handlers) {
  const frag = document.createDocumentFragment();
  const grid = mkEl('div', 'pedal-grid');

  for (const r of rows) {
    const card = mkEl('div', 'pedal-row' + (r.isLearning ? ' is-learning' : ''));
    card.dataset.pedalAction = r.id;

    const actName = copy[ACTION_COPY_KEYS[r.id]] || r.id;
    const midiLbl = r.midiNumber >= 0
      ? ((r.midiType === 'pc' ? 'PC ' : 'CC ') + r.midiNumber)
      : '--';

    const info = mkEl('div', 'pedal-row-info');
    info.append(
      mkEl('strong', 'pedal-act-label', actName),
      mkEl('span', 'micro-muted pedal-bind-meta', 'Key: ' + (r.keyCode || '--') + ' · MIDI: ' + midiLbl)
    );

    const btn = mkEl(
      'button',
      'fifths-mini-btn' + (r.isLearning ? ' is-primary' : ''),
      r.isLearning ? (copy.pedalListeningBtn || 'Aguardando...') : (copy.pedalLearnBtn || 'Mapear')
    );
    btn.type = 'button';
    btn.dataset.pedalLearn = r.id;
    btn.setAttribute('aria-pressed', String(r.isLearning));
    btn.addEventListener('click', () => handlers.onArmLearn(r.id));

    card.append(info, btn);
    grid.append(card);
  }

  frag.append(grid);
  slot.replaceChildren(frag);
}
