// @ts-check
/**
 * atelierCompartments.js — Navegacao Inferior padrao FretLab (Sayr MicroLab v3.3.0)
 */
export const ATELIER_STORAGE_KEY = 'sayr_microlab_atelier_tab_v3';
export const PRIMARY_COMPARTMENT_IDS = Object.freeze(['dossier', 'acoustics_compare', 'stage_scales']);

export const ATELIER_COMPARTMENTS = Object.freeze([
  Object.freeze({ id: 'dossier', icon: 'book', primary: true, headings: ['dossier-heading'] }),
  Object.freeze({ id: 'acoustics_compare', icon: 'wave', primary: true, headings: ['beating-heading', 'acoustics-lab-heading', 'parity-tools-heading'] }),
  Object.freeze({ id: 'stage_scales', icon: 'keyboard', primary: true, headings: ['oriental-heading', 'prog-heading', 'setlist-heading'] }),
  Object.freeze({ id: 'scala_studio', icon: 'code', primary: false, headings: ['scala-heading'] }),
  Object.freeze({ id: 'practice_srs', icon: 'ear', primary: false, headings: ['ear-trainer-heading'] }),
  Object.freeze({ id: 'live_midi', icon: 'midi', primary: false, headings: ['midi-heading'] }),
  Object.freeze({ id: 'guides_teacher', icon: 'book', primary: false, headings: ['listen-see-heading', 'teacher-sheet-heading'] }),
  Object.freeze({ id: 'all', icon: 'grid', primary: false, headings: [] })
]);

const HEADING_TO_COMP = Object.create(null);
for (const c of ATELIER_COMPARTMENTS) {
  for (const h of c.headings) HEADING_TO_COMP[h] = c.id;
}

export function compartmentForHeading(headingId) {
  return HEADING_TO_COMP[headingId] || 'dossier';
}

export function normalizeCompartmentId(id) {
  const s = String(id || '').trim();
  return ATELIER_COMPARTMENTS.some((c) => c.id === s) ? s : 'dossier';
}

export function loadSavedCompartment() {
  if (typeof localStorage === 'undefined') return 'dossier';
  try {
    return normalizeCompartmentId(localStorage.getItem(ATELIER_STORAGE_KEY) || 'dossier');
  } catch {
    return 'dossier';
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

export function applyAtelierCompartment(root, activeId, activeHeadingId = '') {
  const norm = normalizeCompartmentId(activeId);
  const comp = ATELIER_COMPARTMENTS.find((c) => c.id === norm) || ATELIER_COMPARTMENTS[0];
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
