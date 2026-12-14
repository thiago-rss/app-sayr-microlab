// @ts-check
/**
 * atelierIcons.js — Biblioteca de icones SVG vetoriais (CSP-safe, zero innerHTML, zero emojis)
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = Object.freeze({
  play: ['M6 4l13 8-13 8V4z'],
  command: [
    'M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z'
  ],
  zen: [
    'M8 3H5a2 2 0 0 0-2 2v3',
    'M21 8V5a2 2 0 0 0-2-2h-3',
    'M3 16v3a2 2 0 0 0 2 2h3',
    'M16 21h3a2 2 0 0 0 2-2v-3'
  ],
  palette: [
    'M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 12 3Z',
    'M7.5 10.5h.01',
    'M10.5 7.5h.01',
    'M15 8.5h.01'
  ],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
  keyboard: ['M2 6h20v12H2z', 'M6 6v7', 'M10 6v7', 'M14 6v7', 'M18 6v7'],
  wave: ['M2 12h3l2.5-6 4 12 3-8 2 2H22'],
  ear: ['M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0', 'M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20', 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z'],
  midi: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M8 10h.01', 'M16 10h.01', 'M9 15h.01', 'M15 15h.01', 'M12 7h.01'],
  code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6']
});

/**
 * @param {keyof typeof ICON_PATHS | string} name
 * @param {number} [size=16]
 * @returns {SVGSVGElement}
 */
export function createAtelierIcon(name, size = 16) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', name === 'play' ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.85');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'atelier-svg-ico');

  const paths = ICON_PATHS[name] || ICON_PATHS.grid;
  for (const d of paths) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}
