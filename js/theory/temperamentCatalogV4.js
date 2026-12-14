// @ts-check
/**
 * temperamentCatalogV4.js — Catalogo estendido de temperamentos do Sayr MicroLab v4.6.0
 * Acrescenta 32-TET (37.5c/passo) preservando intacto o modulo canonico scalaKbm.js (sayr-core).
 */
import { HISTORICAL_TEMPERAMENTS, getTemperamentById } from './scalaKbm.js';

export const EXTRA_TEMPERAMENTS = Object.freeze([
  Object.freeze({
    id: 'edo_32tet',
    namePt: '32-TET (32 Notas · 37.5c)',
    nameEn: '32-TET (32 Notes · 37.5c)',
    family: 'microtonal',
    wolfInterval: null,
    edoN: 32,
    offsetsCents: Object.freeze([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  })
]);

export const MICROLAB_TEMPERAMENTS = Object.freeze([
  ...HISTORICAL_TEMPERAMENTS,
  ...EXTRA_TEMPERAMENTS
]);

export function getTemperamentMeta(id) {
  const hit = MICROLAB_TEMPERAMENTS.find((t) => t.id === id);
  return hit || getTemperamentById(id);
}

export function isMicrotonalKeyboardTemperament(id) {
  return id === 'arabic_24tet' || id === 'edo_32tet';
}
