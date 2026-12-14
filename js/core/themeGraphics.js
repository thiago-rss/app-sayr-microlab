// @ts-check
/**
 * themeGraphics.js — 16 Motivos Geometricos Canonicos da Suite Sayr Audio Labs (100% DOM-safe / Zero innerHTML)
 */
import { getThemeById } from './themes.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function appendMotifShapes(parent, motifId) {
  const add = (tag, attrs) => parent.append(svgEl(tag, attrs));
  switch (motifId) {
    case 'cairo_shamsa':
      add('circle', { cx: 60, cy: 60, r: 46 });
      add('polygon', { points: '60,10 71,42 104,36 81,60 104,84 71,78 60,110 49,78 16,84 39,60 16,36 49,42' });
      add('circle', { cx: 60, cy: 60, r: 14 });
      break;
    case 'istanbul_tulip':
      add('ellipse', { cx: 60, cy: 60, rx: 34, ry: 48 });
      add('path', { d: 'M60 18 C78 40 78 80 60 102 C42 80 42 40 60 18 Z' });
      add('polygon', { points: '60,38 78,60 60,82 42,60' });
      break;
    case 'baghdad_astrolabe':
      add('circle', { cx: 60, cy: 60, r: 48 });
      add('circle', { cx: 60, cy: 60, r: 38, 'stroke-dasharray': '4 4' });
      add('circle', { cx: 66, cy: 54, r: 24 });
      add('line', { x1: 16, y1: 84, x2: 104, y2: 36 });
      break;
    case 'isfahan_girih':
      add('circle', { cx: 60, cy: 60, r: 48 });
      add('rect', { x: 28, y: 28, width: 64, height: 64 });
      add('rect', { x: 28, y: 28, width: 64, height: 64, transform: 'rotate(30 60 60)' });
      add('rect', { x: 28, y: 28, width: 64, height: 64, transform: 'rotate(60 60 60)' });
      break;
    case 'aleppo_hexagram':
      add('polygon', { points: '60,12 102,84 18,84' });
      add('polygon', { points: '60,108 18,36 102,36' });
      add('circle', { cx: 60, cy: 60, r: 20 });
      break;
    case 'chiaroscuro_aperture':
      add('circle', { cx: 60, cy: 60, r: 48 });
      add('circle', { cx: 60, cy: 60, r: 32, 'stroke-dasharray': '10 8' });
      add('circle', { cx: 60, cy: 60, r: 10 });
      add('line', { x1: 8, y1: 60, x2: 22, y2: 60 });
      add('line', { x1: 98, y1: 60, x2: 112, y2: 60 });
      break;
    case 'samarqand_mosaic':
      add('polygon', { points: '60,8 73,47 112,60 73,73 60,112 47,73 8,60 47,47' });
      add('circle', { cx: 60, cy: 60, r: 22 });
      add('circle', { cx: 60, cy: 60, r: 9 });
      break;
    case 'fez_zellige':
      add('circle', { cx: 60, cy: 60, r: 48 });
      add('rect', { x: 30, y: 30, width: 60, height: 60 });
      add('rect', { x: 30, y: 30, width: 60, height: 60, transform: 'rotate(45 60 60)' });
      add('circle', { cx: 60, cy: 60, r: 14 });
      break;
    case 'tezhip_shamsa':
      add('circle', { cx: 60, cy: 60, r: 44 });
      add('polygon', { points: '60,14 70,44 100,40 78,60 100,80 70,76 60,106 50,76 20,80 42,60 20,40 50,44' });
      add('circle', { cx: 60, cy: 60, r: 18, 'stroke-dasharray': '3 4' });
      break;
    case 'kufic_maze':
      add('rect', { x: 16, y: 16, width: 88, height: 88 });
      add('rect', { x: 30, y: 30, width: 60, height: 60 });
      add('rect', { x: 44, y: 44, width: 32, height: 32 });
      add('line', { x1: 60, y1: 16, x2: 60, y2: 30 });
      add('line', { x1: 60, y1: 90, x2: 60, y2: 104 });
      break;
    case 'andalus_arch':
      add('rect', { x: 20, y: 16, width: 80, height: 88, rx: 4 });
      add('path', { d: 'M36 104 V62 A24 24 0 1 1 84 62 V104' });
      add('circle', { cx: 60, cy: 54, r: 10 });
      break;
    case 'cordoba_ribs':
      add('circle', { cx: 60, cy: 60, r: 46 });
      add('line', { x1: 27, y1: 27, x2: 93, y2: 93 });
      add('line', { x1: 93, y1: 27, x2: 27, y2: 93 });
      add('line', { x1: 60, y1: 14, x2: 60, y2: 106 });
      add('line', { x1: 14, y1: 60, x2: 106, y2: 60 });
      add('circle', { cx: 60, cy: 60, r: 18 });
      break;
    case 'nile_lotus':
      add('circle', { cx: 60, cy: 60, r: 46 });
      add('path', { d: 'M60 16 Q82 60 60 104 Q38 60 60 16 Z' });
      add('path', { d: 'M16 60 Q60 38 104 60 Q60 82 16 60 Z' });
      add('circle', { cx: 60, cy: 60, r: 10 });
      break;
    case 'levant_ablaq':
      add('circle', { cx: 60, cy: 60, r: 48 });
      add('circle', { cx: 60, cy: 60, r: 36, 'stroke-width': 2.2, 'stroke-dasharray': '12 10' });
      add('polygon', { points: '60,28 92,60 60,92 28,60' });
      break;
    case 'bosphorus_compass':
      add('circle', { cx: 60, cy: 60, r: 46 });
      add('polygon', { points: '60,12 71,49 108,60 71,71 60,108 49,71 12,60 49,49' });
      add('circle', { cx: 60, cy: 60, r: 12 });
      break;
    case 'sadaf_octagram':
    default:
      add('circle', { cx: 60, cy: 60, r: 47, 'stroke-dasharray': '2.5 5.5' });
      add('rect', { x: 31, y: 31, width: 58, height: 58 });
      add('rect', { x: 31, y: 31, width: 58, height: 58, transform: 'rotate(45 60 60)' });
      add('circle', { cx: 60, cy: 60, r: 12 });
      break;
  }
}

export function createThemeBrandMedallionSvg(themeId, accentOverride = '') {
  const th = getThemeById(themeId);
  const strokeCol = accentOverride || 'var(--micro-accent, currentColor)';
  const svg = svgEl('svg', {
    viewBox: '0 0 120 120',
    width: 38,
    height: 38,
    fill: 'none',
    stroke: strokeCol,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    'data-motif': th.motifId
  });
  svg.append(
    svgEl('circle', { cx: 60, cy: 60, r: 56, fill: 'var(--micro-surface, transparent)', stroke: strokeCol, 'stroke-opacity': '0.58', 'stroke-width': '2.4' }),
    svgEl('circle', { cx: 60, cy: 60, r: 49, fill: 'none', stroke: strokeCol, 'stroke-opacity': '0.24', 'stroke-width': '1.2', 'stroke-dasharray': '2.5 5' })
  );
  const g = svgEl('g', { transform: 'translate(14 14) scale(0.7667)', stroke: strokeCol, 'stroke-width': '2.4' });
  appendMotifShapes(g, th.motifId);
  svg.append(g);
  return svg;
}

export function createThemeMotifBadgeSvg(motifId) {
  const svg = svgEl('svg', {
    viewBox: '0 0 120 120',
    width: 22,
    height: 22,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.8',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    'data-motif': motifId || 'sadaf_octagram'
  });
  appendMotifShapes(svg, motifId || 'sadaf_octagram');
  return svg;
}

export function createThemeMotifGroup(motifId, attrs = {}) {
  const g = svgEl('g', {
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'data-motif': motifId || 'sadaf_octagram',
    ...attrs
  });
  appendMotifShapes(g, motifId || 'sadaf_octagram');
  return g;
}
