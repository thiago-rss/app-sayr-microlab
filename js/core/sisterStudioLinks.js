// @ts-check
/**
 * sisterStudioLinks.js — Gerador de links seguros (#s=...) para os estudios irmaos
 * (Oud Visualizer, Sayr Melograph e Sayr FretLab) a partir do Sayr MicroLab v1.10.1.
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
 * @param {{ entityId?: string, temperamentId?: string, rootPc?: number, a4Hz?: number, themeId?: string, archId?: string, lang?: string }} st
 */
export function buildSisterStudioUrl(studioKey, st) {
  if (studioKey === 'iqa') {
    const lang = /^(pt|en|es|fr|ar|tr)$/.test(String(st?.lang || '')) ? st.lang : 'pt';
    const payload = {
      v: 1,
      src: 'microlab',
      app: 'iqa',
      e: String(st?.entityId || 'rast').replace(/^maqam_/, ''),
      th: String(st?.themeId || 'damascus_oud'),
      arch: String(st?.archId || 'fluid'),
      l: lang,
      lang
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const rawUrl = 'https://thiago-rss.github.io/app-sayr-iqa/#s=' + b64;
    return rawUrl;
  }
  const base = SISTER_STUDIO_URLS[studioKey];
  if (!base) return '';
  const entity = String(st?.entityId || 'rast').replace(/^maqam_/, '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'rast';
  const temp = String(st?.temperamentId || 'arabic_24tet').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'arabic_24tet';
  const lang = /^(pt|en|es|fr|ar|tr)$/.test(String(st?.lang || '')) ? String(st.lang) : 'pt';
  const payload = {
    v: 1,
    src: 'microlab',
    m: 'MAQAM',
    e: studioKey === 'fretlab' ? ('maqam_' + entity) : entity,
    t: temp,
    r: (((Math.trunc(Number(st?.rootPc) || 0) % 12) + 12) % 12) * 2,
    a: Math.max(415, Math.min(446, Math.round(Number(st?.a4Hz) || 440))),
    th: String(st?.themeId || 'damascus_oud').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'damascus_oud',
    arch: String(st?.archId || 'fluid').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'fluid',
    l: lang,
    lang
  };
  return base + '#s=' + toBase64Url(JSON.stringify(payload));
}
