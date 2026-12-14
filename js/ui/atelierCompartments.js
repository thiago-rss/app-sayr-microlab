// @ts-check
/**
 * atelierCompartments.js — Compartimentos do Dock Atelier (Sayr MicroLab v2.0.0)
 * Organiza os paineis secundarios em abas navegaveis sem perder nenhum ID de DOM,
 * adaptando automaticamente containers .micro-workspace-grid (0 visiveis -> oculto, 1 visivel -> 100%).
 */

export const ATELIER_STORAGE_KEY = 'sayr_microlab_atelier_tab_v1';

export const ATELIER_COMPARTMENTS = Object.freeze([
  Object.freeze({
    id: 'all',
    headings: []
  }),
  Object.freeze({
    id: 'stage_scales',
    headings: ['oriental-heading', 'prog-heading', 'setlist-heading']
  }),
  Object.freeze({
    id: 'acoustics_compare',
    headings: ['beating-heading', 'acoustics-lab-heading', 'parity-tools-heading']
  }),
  Object.freeze({
    id: 'practice_srs',
    headings: ['ear-trainer-heading']
  }),
  Object.freeze({
    id: 'guides_teacher',
    headings: ['listen-see-heading', 'teacher-sheet-heading']
  }),
  Object.freeze({
    id: 'live_midi',
    headings: ['midi-heading']
  }),
  Object.freeze({
    id: 'scala_studio',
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
 * Aplica a visibilidade do compartimento ativo sobre as <section[aria-labelledby]>
 * e ajusta os containers .micro-workspace-grid para nao deixarem colunas vazias nem buracos.
 * @param {ParentNode} root
 * @param {string} activeId
 */
export function applyAtelierCompartment(root, activeId) {
  const norm = normalizeCompartmentId(activeId);
  const comp = ATELIER_COMPARTMENTS.find((c) => c.id === norm) || ATELIER_COMPARTMENTS[1];
  const allowed = new Set(comp.headings);
  const sections = root.querySelectorAll('section[aria-labelledby]');
  for (const sec of sections) {
    const hId = sec.getAttribute('aria-labelledby') || '';
    if (!Object.prototype.hasOwnProperty.call(HEADING_TO_COMP, hId)) continue;
    const visible = norm === 'all' || allowed.has(hId);
    sec.classList.toggle('atelier-comp-hidden', !visible);
  }
  const grids = root.querySelectorAll('.micro-workspace-grid');
  for (const grid of grids) {
    const childSections = Array.from(grid.children).filter((el) => el.tagName === 'SECTION');
    const visibleCount = childSections.filter((el) => !el.classList.contains('atelier-comp-hidden')).length;
    grid.classList.toggle('atelier-comp-hidden', visibleCount === 0);
    grid.classList.toggle('atelier-grid-single', visibleCount === 1);
  }
  return norm;
}
