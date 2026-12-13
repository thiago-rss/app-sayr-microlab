// @ts-check
/**
 * sisterStudioLinks.js — Gerador de links seguros (#s=...) para os estudios irmaos
 * (Oud Visualizer, Sayr Melograph e Sayr FretLab) a partir do Sayr MicroLab v1.4.0.
 */

export const SISTER_STUDIO_URLS = Object.freeze({
  oud: 'https://thiago-rss.github.io/app-oud-visualizer/',
  melograph: 'https://thiago-rss.github.io/app-sayr-melograph/',
  fretlab: 'https://thiago-rss.github.io/app-sayr-fretlab/'
});

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Monta URL HTTPS com payload #s=... sanitizado para um estudio irmao.
 * @param {'oud' | 'melograph' | 'fretlab'} studioKey
 * @param {{ temperamentId?: string, rootPc?: number, a4Hz?: number, themeId?: string, archId?: string, lang?: string }} st
 */
export function buildSisterStudioUrl(studioKey, st) {
  const base = SISTER_STUDIO_URLS[studioKey];
  if (!base) return '';
  const payload = {
    v: 1,
    src: 'microlab',
    e: String(st?.temperamentId || 'arabic_24tet').replace(/^maqam_/, '').slice(0, 32),
    r: (((Math.trunc(Number(st?.rootPc) || 0) % 12) + 12) % 12) * 2,
    a: Math.max(415, Math.min(446, Math.round(Number(st?.a4Hz) || 440))),
    th: String(st?.themeId || 'damascus_oud').slice(0, 32),
    arch: String(st?.archId || 'fluid').slice(0, 16),
    lang: String(st?.lang || 'pt').slice(0, 4)
  };
  return base + '#s=' + toBase64Url(JSON.stringify(payload));
}
