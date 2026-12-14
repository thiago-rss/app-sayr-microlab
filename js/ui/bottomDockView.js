// @ts-check
/**
 * bottomDockView.js — Bottom Dock padrao FretLab (3 abas primarias + popover Ferramentas)
 */
import { ATELIER_COMPARTMENTS, PRIMARY_COMPARTMENT_IDS, saveCompartmentId } from './atelierCompartments.js';
import { createAtelierIcon } from './atelierIcons.js';

export function renderBottomDockView({ state, labels, onSelectCompartment }) {
  const dock = document.getElementById('atelier-dock-bar');
  if (!dock) return;

  const isPt = state.lang === 'pt';
  const mergedLabels = { ...labels, dossier: isPt ? 'Sobre o Sistema' : 'System Dossier' };
  const existing = dock.querySelectorAll('.atelier-dock-btn[data-atelier-comp]');

  if (existing.length !== ATELIER_COMPARTMENTS.length) {
    const frag = document.createDocumentFragment();
    const mkCompBtn = (comp, fromTools) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'atelier-dock-btn' + (fromTools ? ' is-tool-item' : ' is-primary-tab');
      btn.dataset.atelierComp = comp.id;
      btn.append(createAtelierIcon(comp.icon || 'grid', 14));
      const sp = document.createElement('span');
      sp.className = 'atelier-dock-lbl';
      btn.append(sp);
      btn.addEventListener('click', () => {
        const next = saveCompartmentId(comp.id);
        const pop = document.getElementById('atelier-tools-popover');
        if (pop) pop.hidden = true;
        document.getElementById('btn-atelier-tools')?.setAttribute('aria-expanded', 'false');
        onSelectCompartment(next);
      });
      return btn;
    };

    for (const comp of ATELIER_COMPARTMENTS) {
      if (PRIMARY_COMPARTMENT_IDS.includes(comp.id)) frag.append(mkCompBtn(comp, false));
    }

    const toolsWrap = document.createElement('div');
    toolsWrap.className = 'atelier-tools-wrap';
    const toolsBtn = document.createElement('button');
    toolsBtn.type = 'button';
    toolsBtn.id = 'btn-atelier-tools';
    toolsBtn.className = 'atelier-dock-btn atelier-tools-trigger';
    toolsBtn.setAttribute('aria-haspopup', 'true');
    toolsBtn.setAttribute('aria-expanded', 'false');
    toolsBtn.append(createAtelierIcon('grid', 14));
    const toolsLbl = document.createElement('span');
    toolsLbl.className = 'atelier-dock-lbl';
    toolsLbl.textContent = isPt ? 'Ferramentas' : 'Tools';
    toolsBtn.append(toolsLbl);

    const toolsPop = document.createElement('div');
    toolsPop.id = 'atelier-tools-popover';
    toolsPop.className = 'atelier-tools-popover';
    toolsPop.hidden = true;
    for (const comp of ATELIER_COMPARTMENTS) {
      if (!PRIMARY_COMPARTMENT_IDS.includes(comp.id)) toolsPop.append(mkCompBtn(comp, true));
    }

    toolsBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = toolsPop.hidden;
      toolsPop.hidden = !willOpen;
      toolsBtn.setAttribute('aria-expanded', String(willOpen));
    });
    toolsWrap.append(toolsBtn, toolsPop);
    frag.append(toolsWrap);
    dock.replaceChildren(frag);

    if (!document.body.dataset.sayrToolsOutsideBound) {
      document.body.dataset.sayrToolsOutsideBound = '1';
      document.addEventListener('click', (ev) => {
        const pop = document.getElementById('atelier-tools-popover');
        if (pop && !pop.hidden && ev.target instanceof Node && !pop.closest('.atelier-tools-wrap')?.contains(ev.target)) {
          pop.hidden = true;
          document.getElementById('btn-atelier-tools')?.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  for (const btn of dock.querySelectorAll('.atelier-dock-btn[data-atelier-comp]')) {
    const compId = /** @type {HTMLElement} */ (btn).dataset.atelierComp || '';
    const active = state.atelierCompartment === compId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    const sp = btn.querySelector('.atelier-dock-lbl');
    if (sp) sp.textContent = mergedLabels[compId] || compId;
  }

  const toolsBtn = document.getElementById('btn-atelier-tools');
  if (toolsBtn) {
    const inTools = !PRIMARY_COMPARTMENT_IDS.includes(state.atelierCompartment);
    toolsBtn.classList.toggle('is-active', inTools);
    const lbl = toolsBtn.querySelector('.atelier-dock-lbl');
    if (lbl) lbl.textContent = inTools ? (mergedLabels[state.atelierCompartment] || 'Tools') : (isPt ? 'Ferramentas' : 'Tools');
  }
}
