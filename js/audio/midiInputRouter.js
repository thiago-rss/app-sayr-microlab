// @ts-check
/**
 * midiInputRouter.js — Roteador Puro de Web MIDI / BLE MIDI Input + Curvas de Velocity (Sayr MicroLab v5.0.0)
 */
export const VELOCITY_CURVES = Object.freeze(['linear', 'soft', 'hard', 'fixed']);

export function applyVelocityCurve(rawVelocity0to127, curve = 'linear') {
  const norm = Math.max(0, Math.min(1, (Number(rawVelocity0to127) || 0) / 127));
  if (curve === 'fixed') return 0.82;
  if (curve === 'soft') return Number(Math.max(0.12, Math.pow(norm, 0.65)).toFixed(3));
  if (curve === 'hard') return Number(Math.max(0.12, Math.pow(norm, 1.55)).toFixed(3));
  return Number(Math.max(0.12, norm).toFixed(3));
}

export function parseRawMidiPacket(data) {
  if (!data || data.length < 2) return { type: 'other' };
  const status = Number(data[0]) & 0xf0;
  const channel = (Number(data[0]) & 0x0f) + 1;
  const d1 = Number(data[1]) & 0x7f;
  const d2 = data.length >= 3 ? (Number(data[2]) & 0x7f) : 0;

  if (status === 0x90 && d2 > 0) {
    return { type: 'note_on', channel, midi: d1, rawVelocity: d2 };
  }
  if (status === 0x80 || (status === 0x90 && d2 === 0)) {
    return { type: 'note_off', channel, midi: d1, rawVelocity: 0 };
  }
  if (status === 0xb0 && d1 === 64) {
    return { type: 'sustain', channel, down: d2 >= 64, value: d2 };
  }
  if (status === 0xe0) {
    const val14 = ((d2 << 7) | d1) - 8192;
    return { type: 'pitch_bend', channel, bendNorm: Number((val14 / 8192).toFixed(4)) };
  }
  return { type: 'other', channel, status, d1, d2 };
}
