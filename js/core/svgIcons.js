// @ts-check
/**
 * svgIcons.js — Fabrica DOM-safe de icones SVG editoriais (Sayr MicroLab v4.0.0)
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

export function createSvgIcon(name, size = 16, cls = 'sayr-ico') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', cls);
  svg.setAttribute('aria-hidden', 'true');

  const add = (tag, attrs) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    svg.append(node);
  };

  switch (name) {
    case 'play':
      add('polygon', { points: '7,5 19,12 7,19', fill: 'currentColor', stroke: 'none' });
      break;
    case 'palette':
      add('path', { d: 'M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1 0-4h4.5A4.5 4.5 0 0 0 21 7.5C21 5 17 3 12 3Z' });
      add('circle', { cx: 7.5, cy: 10.5, r: 1, fill: 'currentColor', stroke: 'none' });
      add('circle', { cx: 10.5, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' });
      add('circle', { cx: 14.5, cy: 7.5, r: 1, fill: 'currentColor', stroke: 'none' });
      break;
    case 'command':
      add('path', { d: 'M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3Z' });
      break;
    case 'menu':
      add('circle', { cx: 5, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' });
      add('circle', { cx: 12, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' });
      add('circle', { cx: 19, cy: 12, r: 1.5, fill: 'currentColor', stroke: 'none' });
      break;
    case 'tuning':
      add('path', { d: 'M9 3v7a3 3 0 0 0 6 0V3' });
      add('line', { x1: 12, y1: 13, x2: 12, y2: 21 });
      add('circle', { cx: 12, cy: 21, r: 1.4 });
      break;
    case 'modality':
      add('path', { d: 'M15 4a8 8 0 1 0 5 14.2A7 7 0 0 1 15 4Z' });
      break;
    case 'keyboard':
      add('rect', { x: 3, y: 5, width: 18, height: 14, rx: 2 });
      add('line', { x1: 9, y1: 5, x2: 9, y2: 13 });
      add('line', { x1: 15, y1: 5, x2: 15, y2: 13 });
      break;
    case 'sound':
      add('path', { d: 'M4 12h3l2-5 4 10 2-5h5' });
      break;
    case 'book':
      add('path', { d: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z' });
      add('line', { x1: 8, y1: 7, x2: 16, y2: 7 });
      break;
    case 'compass':
      add('circle', { cx: 12, cy: 12, r: 9 });
      add('polygon', { points: '15.5,8.5 13.4,13.4 8.5,15.5 10.6,10.6' });
      break;
    case 'study':
      add('polygon', { points: '12,4 22,9 12,14 2,9' });
      add('path', { d: 'M6 11v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5' });
      break;
    case 'grid':
      add('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 });
      add('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 });
      add('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 });
      add('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 });
      break;
    case 'chevronDown':
      add('polyline', { points: '6,9 12,15 18,9' });
      break;
    case 'chevronRight':
      add('polyline', { points: '9,6 15,12 9,18' });
      break;
    case 'eye':
      add('path', { d: 'M2.2 12S5.8 5.5 12 5.5 21.8 12 21.8 12 18.2 18.5 12 18.5 2.2 12 2.2 12Z' });
      add('circle', { cx: 12, cy: 12, r: 3 });
      break;
    case 'close':
      add('line', { x1: 6, y1: 6, x2: 18, y2: 18 });
      add('line', { x1: 18, y1: 6, x2: 6, y2: 18 });
      break;
    default:
      add('circle', { cx: 12, cy: 12, r: 8 });
      break;
  }
  return svg;
}
