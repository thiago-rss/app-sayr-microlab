// @ts-check
/**
 * sisterStudioLinks.js — Fachada compatível delegada ao sayr-core SSOT (sayrUrlCodec.js v2.5.0).
 */
import { SAYR_STUDIO_URLS, buildStudioDeepLinkUrl } from './sayrUrlCodec.js';

export const SISTER_STUDIO_URLS = Object.freeze({
  oud: SAYR_STUDIO_URLS.oud,
  melograph: SAYR_STUDIO_URLS.melograph,
  fretlab: SAYR_STUDIO_URLS.fretlab,
  iqa: SAYR_STUDIO_URLS.iqa
});

/**
 * Monta URL HTTPS com payload #s=... sanitizado para um estudio irmao.
 * @param {'oud' | 'melograph' | 'fretlab' | 'iqa'} studioKey
 * @param {{ entityId?: string, temperamentId?: string, rootPc?: number, a4Hz?: number, themeId?: string, archId?: string, lang?: string }} st
 */
export function buildSisterStudioUrl(studioKey, st) {
  if (!SISTER_STUDIO_URLS[studioKey]) return '';
  return buildStudioDeepLinkUrl(studioKey, {
    src: 'microlab',
    entityId: st?.entityId || 'rast',
    temperamentId: st?.temperamentId || 'arabic_24tet',
    rootPc: st?.rootPc ?? 0,
    a4Hz: st?.a4Hz ?? 440,
    themeId: st?.themeId || 'damascus_oud',
    archId: st?.archId || 'fluid',
    lang: st?.lang || 'pt'
  });
}
