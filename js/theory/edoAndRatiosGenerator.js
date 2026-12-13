// @ts-check
/**
 * edoAndRatiosGenerator.js — Gerador parametrico de escalas N-EDO e Razoes Justas -> .scl
 * (Sayr MicroLab v1.2.0).
 */

export const RATIO_PRESETS = Object.freeze({
  just_major_5limit: '1/1, 9/8, 5/4, 4/3, 3/2, 5/3, 15/8, 2/1',
  harmonic_series_8: '1/1, 9/8, 5/4, 11/8, 3/2, 13/8, 7/4, 2/1',
  pythagorean_diatonic: '1/1, 9/8, 81/64, 4/3, 3/2, 27/16, 243/128, 2/1'
});

export function buildCustomEdoSclText(divisions) {
  const n = Math.max(2, Math.min(72, Math.round(Number(divisions) || 19)));
  const lines = [
    '! custom-' + n + '-edo.scl',
    n + '-EDO Generated Scale',
    ' ' + n,
    '!'
  ];
  for (let i = 1; i <= n; i += 1) {
    const cents = (1200 * i) / n;
    lines.push(' ' + cents.toFixed(4));
  }
  return lines.join('\n') + '\n';
}

export function buildRatiosSclText(rawText, title = 'Custom Ratios Scale') {
  const tokens = String(rawText || '')
    .split(/[,;\n]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  /** @type {string[]} */
  const stepEntries = [];
  for (const tok of tokens) {
    if (/^\d+\s*\/\s*\d+$/.test(tok)) {
      const [numStr, denStr] = tok.split('/');
      const num = Number(numStr);
      const den = Number(denStr);
      if (num > 0 && den > 0) {
        if (Math.abs(num - den) < 1e-9) continue;
        stepEntries.push(' ' + num + '/' + den);
      }
    } else {
      const val = Number(tok);
      if (Number.isFinite(val) && val > 0 && val <= 2400) {
        stepEntries.push(' ' + val.toFixed(4));
      }
    }
  }

  if (!stepEntries.length) {
    stepEntries.push(' 1200.0000');
  }

  const cleanTitle = String(title || 'Custom Ratios Scale').replace(/[\r\n]+/g, ' ').slice(0, 80);
  return [
    '! custom-ratios-scale.scl',
    cleanTitle,
    ' ' + stepEntries.length,
    '!',
    ...stepEntries
  ].join('\n') + '\n';
}
