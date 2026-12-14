// @ts-check
/**
 * atelierCompartments.js — Compartimentos e Sub-abas do Studio Deck (Sayr MicroLab v3.1.0)
 * Exibe 1 modulo focado por vez dentro de cada compartimento (eliminando paginas gigantescas),
 * mantendo o modo "all" para visao completa e ajustando os .micro-workspace-grid automaticamente.
 */

export const ATELIER_STORAGE_KEY = 'sayr_microlab_atelier_tab_v1';

export const ATELIER_COMPARTMENTS = Object.freeze([
  Object.freeze({
    id: 'all',
    icon: 'grid',
    headings: []
  }),
  Object.freeze({
    id: 'stage_scales',
    icon: 'keyboard',
    headings: ['oriental-heading', 'prog-heading', 'setlist-heading']
  }),
  Object.freeze({
    id: 'acoustics_compare',
    icon: 'wave',
    headings: ['beating-heading', 'acoustics-lab-heading', 'parity-tools-heading']
  }),
  Object.freeze({
    id: 'practice_srs',
    icon: 'ear',
    headings: ['ear-trainer-heading']
  }),
  Object.freeze({
    id: 'guides_teacher',
    icon: 'book',
    headings: ['listen-see-heading', 'teacher-sheet-heading']
  }),
  Object.freeze({
    id: 'live_midi',
    icon: 'midi',
    headings: ['midi-heading']
  }),
  Object.freeze({
    id: 'scala_studio',
    icon: 'code',
    headings: ['scala-heading']
  })
]);

const HEADING_TO_COMP = Object.create(null);
for (const c of ATELIER_COMPARTMENTS) {
  for (const h of c.headings) HEADING_TO_COMP[h] = c.id;
}

export function compartmentForHeading(headingId) {
  return HEADING_TO_COMP[headingId] || 'stage_scales';
}

export function normalizeCompartmentId(id) {
  const s = String(id || '').trim();
  return ATELIER_COMPARTMENTS.some((c) => c.id === s) ? s : 'stage_scales';
}

export function loadSavedCompartment() {
  if (typeof localStorage === 'undefined') return 'stage_scales';
  try {
    return normalizeCompartmentId(localStorage.getItem(ATELIER_STORAGE_KEY) || 'stage_scales');
  } catch {
    return 'stage_scales';
  }
}

export function saveCompartmentId(id) {
  const norm = normalizeCompartmentId(id);
  if (typeof localStorage === 'undefined') return norm;
  try {
    localStorage.setItem(ATELIER_STORAGE_KEY, norm);
  } catch {}
  return norm;
}

/**
 * Aplica a visibilidade do compartimento e da sub-aba ativa (1 painel focado por vez),
 * ou mostra tudo no modo 'all'.
 * @param {ParentNode} root
 * @param {string} activeId
 * @param {string} [activeHeadingId='']
 */
export function applyAtelierCompartment(root, activeId, activeHeadingId = '') {
  const norm = normalizeCompartmentId(activeId);
  const comp = ATELIER_COMPARTMENTS.find((c) => c.id === norm) || ATELIER_COMPARTMENTS[1];
  const resolvedHeading = norm === 'all'
    ? ''
    : (comp.headings.includes(activeHeadingId) ? activeHeadingId : (comp.headings[0] || ''));

  const sections = root.querySelectorAll('section[aria-labelledby]');
  for (const sec of sections) {
    const hId = sec.getAttribute('aria-labelledby') || '';
    if (!Object.prototype.hasOwnProperty.call(HEADING_TO_COMP, hId)) continue;
    const visible = norm === 'all' || hId === resolvedHeading;
    sec.classList.toggle('atelier-comp-hidden', !visible);
  }

  const grids = root.querySelectorAll('.micro-workspace-grid');
  for (const grid of grids) {
    const childSections = Array.from(grid.children).filter((el) => el.tagName === 'SECTION');
    const visibleCount = childSections.filter((el) => !el.classList.contains('atelier-comp-hidden')).length;
    grid.classList.toggle('atelier-comp-hidden', visibleCount === 0);
    grid.classList.toggle('atelier-grid-single', visibleCount === 1);
  }
  return { compId: norm, activeHeadingId: resolvedHeading };
}
