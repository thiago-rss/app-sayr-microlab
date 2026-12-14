// @ts-check
/**
 * keyboardArtisticForms.js — Motor Escultorico de 16 Formas Artisticas para Teclados Abstratos
 * Sayr MicroLab v5.1.0 · 100% SVG puro via DOM API (zero innerHTML, zero emojis, CSP-safe)
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

export const KEYBOARD_ARTISTIC_FORMS = Object.freeze([
  Object.freeze({ id: 'sadaf_octagram', family: 'octagram', namePt: 'Madreperola Octagonal (Damasco)', nameEn: 'Octagram Mother-of-Pearl (Damascus)', bridge: 'orbital_dots', filigree: 'octagram' }),
  Object.freeze({ id: 'cairo_shamsa', family: 'solar', namePt: 'Lamina Solar Shamsa (Cairo)', nameEn: 'Solar Shamsa Blade (Cairo)', bridge: 'sun_rays', filigree: 'shamsa' }),
  Object.freeze({ id: 'istanbul_tulip', family: 'tulip', namePt: 'Petala de Tulipa & Saz (Istambul)', nameEn: 'Tulip Petal & Saz Leaf (Istanbul)', bridge: 'lyre_arc', filigree: 'tulip' }),
  Object.freeze({ id: 'baghdad_astrolabe', family: 'astrolabe', namePt: 'Placa de Astrolabio (Bagda)', nameEn: 'Astrolabe Brass Plate (Baghdad)', bridge: 'meridian', filigree: 'astrolabe' }),
  Object.freeze({ id: 'isfahan_girih', family: 'girih', namePt: 'Poligono Girih (Isfahan)', nameEn: 'Faceted Girih Polygon (Isfahan)', bridge: 'girih_beam', filigree: 'girih' }),
  Object.freeze({ id: 'aleppo_hexagram', family: 'shield', namePt: 'Escudo Hexagrama (Alepo)', nameEn: 'Hexagram Stone Shield (Aleppo)', bridge: 'twin_chevron', filigree: 'hexagram' }),
  Object.freeze({ id: 'chiaroscuro_aperture', family: 'aperture', namePt: 'Monolito Optico (Chiaroscuro)', nameEn: 'Optical Aperture Blade (Chiaroscuro)', bridge: 'slit_rail', filigree: 'aperture' }),
  Object.freeze({ id: 'samarqand_mosaic', family: 'chevron', namePt: 'Chevron Mosaico (Samarqand)', nameEn: 'Mosaic Chevron Tile (Samarqand)', bridge: 'diamond_chain', filigree: 'diamond' }),
  Object.freeze({ id: 'fez_zellige', family: 'zellige', namePt: 'Azulejo Zellige (Fez)', nameEn: 'Glazed Zellige Tile (Fez)', bridge: 'zellige_trim', filigree: 'zellige' }),
  Object.freeze({ id: 'tezhip_shamsa', family: 'cartouche', namePt: 'Cartucho Iluminado (Tezhip)', nameEn: 'Illuminated Cartouche (Tezhip)', bridge: 'manuscript_rule', filigree: 'cartouche' }),
  Object.freeze({ id: 'kufic_maze', family: 'kufic', namePt: 'Bloco Caligrafico Kufic', nameEn: 'Square Kufic Block', bridge: 'kufic_steps', filigree: 'kufic' }),
  Object.freeze({ id: 'andalus_arch', family: 'horseshoe', namePt: 'Arco de Ferradura (Andalus)', nameEn: 'Alhambra Horseshoe Arch (Andalus)', bridge: 'arcade', filigree: 'arch' }),
  Object.freeze({ id: 'cordoba_ribs', family: 'vault', namePt: 'Abobada de Nervuras (Cordoba)', nameEn: 'Ribbed Vault Blade (Cordoba)', bridge: 'rib_truss', filigree: 'ribs' }),
  Object.freeze({ id: 'nile_lotus', family: 'lotus', namePt: 'Calice de Lotus (Nilo)', nameEn: 'Solar Lotus Chalice (Nile)', bridge: 'usekh_collar', filigree: 'lotus' }),
  Object.freeze({ id: 'levant_ablaq', family: 'ablaq', namePt: 'Pedra Ablaq (Levante)', nameEn: 'Ablaq Banded Stone (Levant)', bridge: 'ablaq_bar', filigree: 'ablaq' }),
  Object.freeze({ id: 'bosphorus_compass', family: 'compass', namePt: 'Rosa dos Ventos (Bosforo)', nameEn: 'Compass Rose Needle (Bosphorus)', bridge: 'compass_beam', filigree: 'compass' })
]);

export function getKeyboardArtisticForm(motifId) {
  return KEYBOARD_ARTISTIC_FORMS.find((f) => f.id === motifId) || KEYBOARD_ARTISTIC_FORMS[0];
}

function f(n) {
  return Number(n).toFixed(1);
}

function mkSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

/**
 * Gera o atributo 'd' de uma silhueta escultorica para qualquer tecla ou pad.
 * @param {{ x: number, y: number, w: number, h: number, formId: string, role?: 'natural' | 'chromatic' | 'quarter' | 'iso', archId?: string }} opts
 */
export function buildKeySilhouettePath({ x, y, w, h, formId, role = 'natural', archId = 'fluid' }) {
  const form = getKeyboardArtisticForm(formId);
  const x2 = x + w;
  const y2 = y + h;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const fam = form.family;

  if (archId === 'monolith') {
    if (role === 'quarter') {
      const cut = Math.min(w * 0.24, 5);
      return 'M ' + f(x + cut) + ' ' + f(y) + ' L ' + f(x2 - cut) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y + cut) + ' L ' + f(x2) + ' ' + f(y2 - cut)
        + ' L ' + f(x2 - cut) + ' ' + f(y2) + ' L ' + f(x + cut) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y2 - cut) + ' L ' + f(x) + ' ' + f(y + cut) + ' Z';
    }
    if (fam === 'kufic') {
      const st = Math.min(w * 0.14, 6);
      return 'M ' + f(x + st) + ' ' + f(y) + ' L ' + f(x2 - st) + ' ' + f(y)
        + ' L ' + f(x2 - st) + ' ' + f(y + st) + ' L ' + f(x2) + ' ' + f(y + st)
        + ' L ' + f(x2) + ' ' + f(y2) + ' L ' + f(x) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y + st) + ' L ' + f(x + st) + ' ' + f(y + st) + ' Z';
    }
    return 'M ' + f(x) + ' ' + f(y) + ' L ' + f(x2) + ' ' + f(y) + ' L ' + f(x2) + ' ' + f(y2) + ' L ' + f(x) + ' ' + f(y2) + ' Z';
  }

  const isFacet = archId === 'faceted';
  const k = isFacet ? 1.25 : (archId === 'editorial' ? 0.85 : 1.0);

  if (role === 'iso') {
    const ch = Math.min(w * 0.16, h * 0.32) * k;
    if (fam === 'girih' || fam === 'shield' || fam === 'chevron' || fam === 'compass') {
      const tip = Math.min(w * 0.13, 14);
      return 'M ' + f(x + tip) + ' ' + f(y) + ' L ' + f(x2 - tip) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(cy) + ' L ' + f(x2 - tip) + ' ' + f(y2)
        + ' L ' + f(x + tip) + ' ' + f(y2) + ' L ' + f(x) + ' ' + f(cy) + ' Z';
    }
    if (fam === 'tulip' || fam === 'lotus' || fam === 'solar' || fam === 'horseshoe') {
      const r = Math.min(h * 0.44, 18);
      return 'M ' + f(x + r) + ' ' + f(y) + ' Q ' + f(cx) + ' ' + f(y - 3) + ' ' + f(x2 - r) + ' ' + f(y)
        + ' Q ' + f(x2 + 2) + ' ' + f(cy) + ' ' + f(x2 - r) + ' ' + f(y2)
        + ' Q ' + f(cx) + ' ' + f(y2 + 3) + ' ' + f(x + r) + ' ' + f(y2)
        + ' Q ' + f(x - 2) + ' ' + f(cy) + ' ' + f(x + r) + ' ' + f(y) + ' Z';
    }
    if (fam === 'kufic') {
      const st = Math.min(w * 0.08, h * 0.22, 8);
      return 'M ' + f(x + st) + ' ' + f(y) + ' L ' + f(x2 - st) + ' ' + f(y)
        + ' L ' + f(x2 - st) + ' ' + f(y + st) + ' L ' + f(x2) + ' ' + f(y + st)
        + ' L ' + f(x2) + ' ' + f(y2 - st) + ' L ' + f(x2 - st) + ' ' + f(y2 - st)
        + ' L ' + f(x2 - st) + ' ' + f(y2) + ' L ' + f(x + st) + ' ' + f(y2)
        + ' L ' + f(x + st) + ' ' + f(y2 - st) + ' L ' + f(x) + ' ' + f(y2 - st)
        + ' L ' + f(x) + ' ' + f(y + st) + ' L ' + f(x + st) + ' ' + f(y + st) + ' Z';
    }
    return 'M ' + f(x + ch) + ' ' + f(y) + ' L ' + f(x2 - ch) + ' ' + f(y)
      + ' L ' + f(x2) + ' ' + f(y + ch) + ' L ' + f(x2) + ' ' + f(y2 - ch)
      + ' L ' + f(x2 - ch) + ' ' + f(y2) + ' L ' + f(x + ch) + ' ' + f(y2)
      + ' L ' + f(x) + ' ' + f(y2 - ch) + ' L ' + f(x) + ' ' + f(y + ch) + ' Z';
  }

  if (role === 'quarter') {
    const tip = Math.min(w * 0.42, 10);
    if (fam === 'tulip' || fam === 'lotus' || fam === 'horseshoe' || fam === 'solar') {
      return 'M ' + f(cx) + ' ' + f(y)
        + ' Q ' + f(x2) + ' ' + f(y + tip * 1.4) + ' ' + f(x2) + ' ' + f(y + h * 0.42)
        + ' L ' + f(x2) + ' ' + f(y2 - tip * 1.2)
        + ' Q ' + f(cx) + ' ' + f(y2 + 2) + ' ' + f(x) + ' ' + f(y2 - tip * 1.2)
        + ' L ' + f(x) + ' ' + f(y + h * 0.42)
        + ' Q ' + f(x) + ' ' + f(y + tip * 1.4) + ' ' + f(cx) + ' ' + f(y) + ' Z';
    }
    return 'M ' + f(cx) + ' ' + f(y)
      + ' L ' + f(x2) + ' ' + f(y + tip)
      + ' L ' + f(x2) + ' ' + f(y2 - tip)
      + ' L ' + f(cx) + ' ' + f(y2)
      + ' L ' + f(x) + ' ' + f(y2 - tip)
      + ' L ' + f(x) + ' ' + f(y + tip) + ' Z';
  }

  const chTop = Math.min(w * 0.22, 13) * k;
  const chBot = Math.min(w * 0.18, 11) * k;

  switch (fam) {
    case 'tulip': {
      const pinch = Math.min(w * 0.06, 3.2);
      const crown = Math.min(w * 0.24, 14);
      return 'M ' + f(x + crown) + ' ' + f(y)
        + ' Q ' + f(cx) + ' ' + f(y - 2) + ' ' + f(x2 - crown) + ' ' + f(y)
        + ' Q ' + f(x2) + ' ' + f(y + crown * 0.9) + ' ' + f(x2 - pinch) + ' ' + f(cy)
        + ' Q ' + f(x2) + ' ' + f(y2 - crown) + ' ' + f(x2 - crown) + ' ' + f(y2)
        + ' Q ' + f(cx) + ' ' + f(y2 + 2.5) + ' ' + f(x + crown) + ' ' + f(y2)
        + ' Q ' + f(x) + ' ' + f(y2 - crown) + ' ' + f(x + pinch) + ' ' + f(cy)
        + ' Q ' + f(x) + ' ' + f(y + crown * 0.9) + ' ' + f(x + crown) + ' ' + f(y) + ' Z';
    }
    case 'horseshoe': {
      const archH = Math.min(w * 0.34, h * 0.18, 18);
      const rB = Math.min(w * 0.16, 9);
      return 'M ' + f(x + 2) + ' ' + f(y + archH)
        + ' C ' + f(x - 1) + ' ' + f(y + archH * 0.22) + ', ' + f(cx - w * 0.28) + ' ' + f(y) + ', ' + f(cx) + ' ' + f(y)
        + ' C ' + f(cx + w * 0.28) + ' ' + f(y) + ', ' + f(x2 + 1) + ' ' + f(y + archH * 0.22) + ', ' + f(x2 - 2) + ' ' + f(y + archH)
        + ' L ' + f(x2) + ' ' + f(y2 - rB)
        + ' Q ' + f(x2) + ' ' + f(y2) + ' ' + f(x2 - rB) + ' ' + f(y2)
        + ' L ' + f(x + rB) + ' ' + f(y2)
        + ' Q ' + f(x) + ' ' + f(y2) + ' ' + f(x) + ' ' + f(y2 - rB) + ' Z';
    }
    case 'lotus': {
      const tip = Math.min(w * 0.24, 14);
      const rT = Math.min(w * 0.16, 9);
      return 'M ' + f(x + rT) + ' ' + f(y) + ' L ' + f(x2 - rT) + ' ' + f(y)
        + ' Q ' + f(x2) + ' ' + f(y) + ' ' + f(x2) + ' ' + f(y + rT)
        + ' L ' + f(x2) + ' ' + f(y2 - tip)
        + ' Q ' + f(x2 - w * 0.18) + ' ' + f(y2 - tip * 0.18) + ' ' + f(cx) + ' ' + f(y2 + 2)
        + ' Q ' + f(x + w * 0.18) + ' ' + f(y2 - tip * 0.18) + ' ' + f(x) + ' ' + f(y2 - tip)
        + ' L ' + f(x) + ' ' + f(y + rT) + ' Q ' + f(x) + ' ' + f(y) + ' ' + f(x + rT) + ' ' + f(y) + ' Z';
    }
    case 'chevron':
    case 'compass': {
      const vTop = Math.min(w * 0.22, 12);
      const vBot = Math.min(w * 0.24, 13);
      return 'M ' + f(cx) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y + vTop)
        + ' L ' + f(x2) + ' ' + f(y2 - vBot)
        + ' L ' + f(cx) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y2 - vBot)
        + ' L ' + f(x) + ' ' + f(y + vTop) + ' Z';
    }
    case 'shield': {
      const sh = Math.min(w * 0.22, 12);
      const tip = Math.min(w * 0.24, 14);
      return 'M ' + f(x + sh) + ' ' + f(y) + ' L ' + f(x2 - sh) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y + sh)
        + ' L ' + f(x2) + ' ' + f(y2 - tip)
        + ' L ' + f(cx) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y2 - tip)
        + ' L ' + f(x) + ' ' + f(y + sh) + ' Z';
    }
    case 'kufic': {
      const st = Math.min(w * 0.16, 8);
      return 'M ' + f(x + st) + ' ' + f(y) + ' L ' + f(x2 - st) + ' ' + f(y)
        + ' L ' + f(x2 - st) + ' ' + f(y + st) + ' L ' + f(x2) + ' ' + f(y + st)
        + ' L ' + f(x2) + ' ' + f(y2 - st) + ' L ' + f(x2 - st) + ' ' + f(y2 - st)
        + ' L ' + f(x2 - st) + ' ' + f(y2) + ' L ' + f(x + st) + ' ' + f(y2)
        + ' L ' + f(x + st) + ' ' + f(y2 - st) + ' L ' + f(x) + ' ' + f(y2 - st)
        + ' L ' + f(x) + ' ' + f(y + st) + ' L ' + f(x + st) + ' ' + f(y + st) + ' Z';
    }
    case 'cartouche': {
      const lobe = Math.min(w * 0.22, 12);
      const rB = Math.min(w * 0.22, 11);
      return 'M ' + f(x) + ' ' + f(y + lobe)
        + ' Q ' + f(x + w * 0.18) + ' ' + f(y + lobe * 0.45) + ' ' + f(x + w * 0.30) + ' ' + f(y + lobe * 0.25)
        + ' Q ' + f(cx) + ' ' + f(y - 3) + ' ' + f(x2 - w * 0.30) + ' ' + f(y + lobe * 0.25)
        + ' Q ' + f(x2 - w * 0.18) + ' ' + f(y + lobe * 0.45) + ' ' + f(x2) + ' ' + f(y + lobe)
        + ' L ' + f(x2) + ' ' + f(y2 - rB)
        + ' Q ' + f(x2) + ' ' + f(y2) + ' ' + f(x2 - rB) + ' ' + f(y2)
        + ' L ' + f(x + rB) + ' ' + f(y2)
        + ' Q ' + f(x) + ' ' + f(y2) + ' ' + f(x) + ' ' + f(y2 - rB) + ' Z';
    }
    case 'solar':
    case 'vault': {
      const aH = Math.min(w * 0.26, 14);
      const rB = Math.min(w * 0.16, 9);
      return 'M ' + f(x) + ' ' + f(y + aH)
        + ' Q ' + f(cx) + ' ' + f(y - 2) + ' ' + f(x2) + ' ' + f(y + aH)
        + ' L ' + f(x2) + ' ' + f(y2 - rB)
        + ' Q ' + f(x2) + ' ' + f(y2) + ' ' + f(x2 - rB) + ' ' + f(y2)
        + ' L ' + f(x + rB) + ' ' + f(y2)
        + ' Q ' + f(x) + ' ' + f(y2) + ' ' + f(x) + ' ' + f(y2 - rB) + ' Z';
    }
    case 'astrolabe': {
      const notch = Math.min(w * 0.18, 8);
      const rB = Math.min(w * 0.18, 10);
      return 'M ' + f(x) + ' ' + f(y)
        + ' L ' + f(cx - notch) + ' ' + f(y)
        + ' Q ' + f(cx) + ' ' + f(y + notch * 0.72) + ' ' + f(cx + notch) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y2 - rB)
        + ' L ' + f(x2 - rB) + ' ' + f(y2)
        + ' L ' + f(x + rB) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y2 - rB) + ' Z';
    }
    case 'aperture': {
      const cB = Math.min(w * 0.14, 7);
      return 'M ' + f(x) + ' ' + f(y) + ' L ' + f(x2) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y2 - cB) + ' L ' + f(x2 - cB) + ' ' + f(y2)
        + ' L ' + f(x + cB) + ' ' + f(y2) + ' L ' + f(x) + ' ' + f(y2 - cB) + ' Z';
    }
    case 'girih':
    case 'zellige':
    case 'octagram':
    case 'ablaq':
    default: {
      return 'M ' + f(x + chTop) + ' ' + f(y) + ' L ' + f(x2 - chTop) + ' ' + f(y)
        + ' L ' + f(x2) + ' ' + f(y + chTop) + ' L ' + f(x2) + ' ' + f(y2 - chBot)
        + ' L ' + f(x2 - chBot) + ' ' + f(y2) + ' L ' + f(x + chBot) + ' ' + f(y2)
        + ' L ' + f(x) + ' ' + f(y2 - chBot) + ' L ' + f(x) + ' ' + f(y + chTop) + ' Z';
    }
  }
}

export function appendKeyFiligree(svg, { x, y, w, h, formId, role, pal }) {
  if (w < 24 || h < 34) return;
  const form = getKeyboardArtisticForm(formId);
  const cx = x + w / 2;
  const cy = y + h * (role === 'iso' ? 0.5 : 0.36);
  const col = role === 'quarter' ? pal.micro : pal.gold;
  const op = pal.isLight ? '0.16' : '0.13';
  const g = mkSvg('g', { class: 'kb-key-filigree', stroke: col, 'stroke-opacity': op, fill: 'none', 'stroke-width': '0.85', 'pointer-events': 'none' });

  if (form.filigree === 'ablaq') {
    g.append(mkSvg('rect', { x: x + 4, y: y + 6, width: w - 8, height: Math.min(10, h * 0.08), fill: col, 'fill-opacity': '0.12', stroke: 'none' }));
  } else if (form.filigree === 'ribs') {
    const ry = y + 10;
    const rh = Math.min(h * 0.42, 62);
    g.append(
      mkSvg('line', { x1: x + 6, y1: ry, x2: x + w - 6, y2: ry + rh }),
      mkSvg('line', { x1: x + w - 6, y1: ry, x2: x + 6, y2: ry + rh })
    );
  } else if (form.filigree === 'arch') {
    const r = Math.min(w * 0.28, 15);
    g.append(mkSvg('path', { d: 'M ' + f(cx - r) + ' ' + f(y + r + 14) + ' A ' + f(r) + ' ' + f(r) + ' 0 1 1 ' + f(cx + r) + ' ' + f(y + r + 14) }));
  } else if (form.filigree === 'tulip' || form.filigree === 'lotus') {
    g.append(
      mkSvg('line', { x1: cx, y1: y + 10, x2: cx, y2: y + Math.min(h * 0.45, 76) }),
      mkSvg('circle', { cx, cy: y + 14, r: 2.5 })
    );
  } else if (form.filigree === 'aperture') {
    g.append(
      mkSvg('line', { x1: cx, y1: y + 5, x2: cx, y2: y + 22, 'stroke-opacity': '0.32', 'stroke-width': '1.2' }),
      mkSvg('circle', { cx, cy: y + 26, r: 2 })
    );
  } else if (form.filigree === 'kufic') {
    const inset = 5;
    g.append(mkSvg('rect', { x: x + inset, y: y + inset, width: w - inset * 2, height: Math.min(h - inset * 2, 42) }));
  } else if (form.filigree === 'diamond' || form.filigree === 'compass' || form.filigree === 'hexagram') {
    const r = Math.min(w * 0.24, 13);
    const pts = [cx + ',' + (cy - r), (cx + r) + ',' + cy, cx + ',' + (cy + r), (cx - r) + ',' + cy].join(' ');
    g.append(mkSvg('polygon', { points: pts }));
  } else {
    const r = Math.min(w * 0.24, 13);
    g.append(
      mkSvg('circle', { cx, cy, r, 'stroke-dasharray': form.filigree === 'astrolabe' ? '2.5 2.5' : '' }),
      mkSvg('circle', { cx, cy, r: r * 0.45 })
    );
  }

  svg.append(g);
}

export function appendOpenSculpturalBridge(svg, { leftX, rightX, bridgeY, pal, formId }) {
  const form = getKeyboardArtisticForm(formId);
  const g = mkSvg('g', { class: 'kb-open-bridge', 'data-bridge-style': form.bridge, 'pointer-events': 'none' });

  g.append(
    mkSvg('line', { x1: leftX - 4, y1: bridgeY, x2: rightX + 4, y2: bridgeY, stroke: 'url(#kbAccentLine)', 'stroke-width': '1.4' }),
    mkSvg('line', { x1: leftX + 12, y1: bridgeY + 4.5, x2: rightX - 12, y2: bridgeY + 4.5, stroke: pal.micro, 'stroke-opacity': '0.32', 'stroke-width': '0.85', 'stroke-dasharray': form.bridge === 'orbital_dots' ? '2 6' : '' })
  );

  const capR = 4;
  for (const ex of [leftX - 4, rightX + 4]) {
    if (form.family === 'kufic' || form.family === 'aperture') {
      g.append(mkSvg('rect', { x: ex - 3, y: bridgeY - 3, width: 6, height: 6, fill: pal.gold, opacity: '0.7' }));
    } else if (form.family === 'chevron' || form.family === 'compass' || form.family === 'shield') {
      const pts = ex + ',' + (bridgeY - 5) + ' ' + (ex + 5) + ',' + bridgeY + ' ' + ex + ',' + (bridgeY + 5) + ' ' + (ex - 5) + ',' + bridgeY;
      g.append(mkSvg('polygon', { points: pts, fill: pal.gold, opacity: '0.75' }));
    } else {
      g.append(mkSvg('circle', { cx: ex, cy: bridgeY, r: capR, fill: 'none', stroke: pal.gold, 'stroke-width': '1.2', opacity: '0.75' }));
    }
  }

  svg.append(g);
}
