// @ts-check
/**
 * hardwarePro.js — Curvas de Velocity e Persistencia de Bancos Oriental (Sayr MicroLab v0.5.0)
 */
import { safeParseUntrustedJson } from '../security/securityGuard.js';

export const VELOCITY_CURVES = Object.freeze(['linear', 'soft', 'hard', 'fixed']);
export const ORIENTAL_BANKS_STORAGE_KEY = 'sayr_microlab_oriental_banks_v1';
export const MAX_ORIENTAL_BANKS = 12;

export function applyVelocityCurve(rawVel, curveId = 'linear') {
  const v = Math.max(0.05, Math.min(1.0, Number(rawVel) || 0.8));
  if (curveId === 'soft') {
    return Number(Math.pow(v, 0.65).toFixed(3));
  }
  if (curveId === 'hard') {
    return Number(Math.pow(v, 1.45).toFixed(3));
  }
  if (curveId === 'fixed') {
    return 0.78;
  }
  return Number(v.toFixed(3));
}

export function sanitizeOrientalBanks(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const item of rawList) {
    if (out.length >= MAX_ORIENTAL_BANKS) break;
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rawName = typeof item.name === 'string' ? item.name.trim().slice(0, 36) : '';
    if (!rawName || !Array.isArray(item.offsets)) continue;
    const offsets = [];
    for (let i = 0; i < 12; i += 1) {
      const n = Number(item.offsets[i] ?? 0);
      offsets.push(Number.isFinite(n) ? Math.max(-100, Math.min(100, Math.round(n))) : 0);
    }
    const id = typeof item.id === 'string' && /^[a-z0-9_-]{2,32}$/i.test(item.id.trim())
      ? item.id.trim()
      : ('bank_' + (out.length + 1) + '_' + rawName.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 16));
    out.push({ id, name: rawName, offsets });
  }
  return out;
}

export function loadSavedOrientalBanks() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(ORIENTAL_BANKS_STORAGE_KEY);
    if (!raw || raw.length > 32768) return [];
    const parsed = safeParseUntrustedJson(raw, { fallback: [] });
    return sanitizeOrientalBanks(parsed);
  } catch {
    return [];
  }
}

export function saveOrientalBanksToStorage(banks) {
  const clean = sanitizeOrientalBanks(banks);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ORIENTAL_BANKS_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {}
  return clean;
}
