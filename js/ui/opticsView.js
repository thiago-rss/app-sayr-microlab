// @ts-check
/**
 * opticsView.js — Astrolábio Polifônico 360° e Matriz de Batimentos Acústicos (Hz)
 */
import { analyzeChordBeating } from '../theory/scalaKbm.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function mkEl(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * Renderiza o Astrolábio Polifônico 360° mostrando os graus ativos e o polígono do acorde.
 * @param {HTMLElement} slot
 * @param {Array<{ midi: number, freqHz: number, noteName: string }>} activeNotes
 * @param {number} rootFreqHz
 */
export function renderPolyphonicAstrolabe(slot, activeNotes, rootFreqHz) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 160 160');
  svg.setAttribute('width', '156');
  svg.setAttribute('height', '156');
  svg.setAttribute('aria-label', '360-degree Polyphonic Microtonal Astrolabe');

  const cx = 80;
  const cy = 80;
  const r = 60;

  const ring = document.createElementNS(SVG_NS, 'circle');
  ring.setAttribute('cx', String(cx));
  ring.setAttribute('cy', String(cy));
  ring.setAttribute('r', String(r));
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', 'var(--micro-border)');
  ring.setAttribute('stroke-width', '1.6');
  svg.append(ring);

  // 12 marcas de referência 12-TET
  for (let i = 0; i < 12; i += 1) {
    const ang = ((i * 30 - 90) * Math.PI) / 180;
    const x1 = cx + Math.cos(ang) * (r - 4);
    const y1 = cy + Math.sin(ang) * (r - 4);
    const x2 = cx + Math.cos(ang) * (r + 4);
    const y2 = cy + Math.sin(ang) * (r + 4);
    const tick = document.createElementNS(SVG_NS, 'line');
    tick.setAttribute('x1', x1.toFixed(1));
    tick.setAttribute('y1', y1.toFixed(1));
    tick.setAttribute('x2', x2.toFixed(1));
    tick.setAttribute('y2', y2.toFixed(1));
    tick.setAttribute('stroke', 'var(--micro-muted)');
    tick.setAttribute('stroke-width', i === 0 ? '2.2' : '1');
    svg.append(tick);
  }

  const pts = [];
  for (const n of activeNotes) {
    const cents = (((1200 * Math.log2(n.freqHz / rootFreqHz)) % 1200) + 1200) % 1200;
    const ang = (((cents / 1200) * 360 - 90) * Math.PI) / 180;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    pts.push({ x, y, label: n.noteName });
  }

  if (pts.length >= 2) {
    const poly = document.createElementNS(SVG_NS, 'polygon');
    poly.setAttribute('points', pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    poly.setAttribute('fill', 'var(--micro-accent)');
    poly.setAttribute('fill-opacity', '0.18');
    poly.setAttribute('stroke', 'var(--micro-accent)');
    poly.setAttribute('stroke-width', '2');
    svg.append(poly);
  }

  for (const p of pts) {
    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', p.x.toFixed(1));
    dot.setAttribute('cy', p.y.toFixed(1));
    dot.setAttribute('r', '5');
    dot.setAttribute('fill', 'var(--micro-accent)');
    svg.append(dot);
  }

  const center = document.createElementNS(SVG_NS, 'text');
  center.setAttribute('x', String(cx));
  center.setAttribute('y', String(cy + 4));
  center.setAttribute('text-anchor', 'middle');
  center.setAttribute('font-size', '11');
  center.setAttribute('font-weight', '700');
  center.setAttribute('fill', 'var(--micro-text)');
  center.textContent = activeNotes.length ? activeNotes.length + 'v' : '360°';
  svg.append(center);

  slot.replaceChildren(svg);
}

/**
 * Renderiza a Matriz de Batimentos Acústicos (Hz) para os pares ativos.
 * @param {HTMLElement} slot
 * @param {Array<{ midi: number, freqHz: number, noteName: string }>} activeNotes
 * @param {any} copy
 */
export function renderBeatingMatrix(slot, activeNotes, copy) {
  if (activeNotes.length < 2) {
    slot.replaceChildren(mkEl('p', 'micro-muted', copy.beatEmpty));
    return { maxBeatHz: 0, pairCount: 0 };
  }

  const sorted = [...activeNotes].sort((a, b) => a.freqHz - b.freqHz).slice(0, 6);
  const analysis = analyzeChordBeating(sorted.map((n) => n.freqHz));

  const table = mkEl('table', 'micro-beating-table');
  const thead = document.createElement('thead');
  const trH = document.createElement('tr');
  trH.append(
    mkEl('th', '', copy.thPair),
    mkEl('th', '', copy.thRatio),
    mkEl('th', '', copy.thCents),
    mkEl('th', '', copy.thBeat)
  );
  thead.append(trH);

  const tbody = document.createElement('tbody');
  let pairIdx = 0;
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const p = analysis.pairs[pairIdx++];
      if (!p) continue;
      const tr = document.createElement('tr');
      const cls = p.consonance === 'PURE' ? 'beat-pure' : p.consonance === 'GENTLE' ? 'beat-gentle' : 'beat-fast';
      const errStr = (p.errorCents >= 0 ? '+' : '') + p.errorCents.toFixed(1) + 'c';
      tr.append(
        mkEl('td', '', sorted[i].noteName + ' – ' + sorted[j].noteName),
        mkEl('td', '', p.ratioLabel),
        mkEl('td', '', errStr),
        mkEl('td', cls, p.beatHz.toFixed(2) + ' Hz')
      );
      tbody.append(tr);
    }
  }

  table.append(thead, tbody);
  slot.replaceChildren(table);
  return { maxBeatHz: analysis.maxBeatHz, pairCount: analysis.pairs.length };
}
