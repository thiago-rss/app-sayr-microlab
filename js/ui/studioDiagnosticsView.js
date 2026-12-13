// @ts-check
/**
 * studioDiagnosticsView.js — Painel de Diagnostico do Estudio (DOM API pura, CSP-safe)
 * (Sayr MicroLab v1.2.0).
 */

function mkEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function renderStudioDiagnosticsView(slot, info, copy) {
  const wrap = mkEl('div', 'diag-grid');
  const items = [
    [copy.diagModulesLbl, String(info.moduleCount) + ' ESM'],
    [copy.diagAudioLbl, (info.workletCapable ? 'AudioWorklet' : 'WebAudio') + ' · FX ' + (info.masterPresetId || 'STUDIO_BALANCED') + ' · A4=' + info.a4Hz + 'Hz'],
    [copy.diagSyncLbl, info.broadcastCapable ? 'BroadcastChannel Ready' : 'Local Only'],
    [copy.diagStorageLbl, String(info.savedBanksCount) + ' banks · ' + (info.micProfileId || 'piano') + ' · ' + String(info.earTotal) + ' drills']
  ];

  for (const [k, v] of items) {
    const card = mkEl('div', 'diag-item');
    card.append(mkEl('span', 'micro-muted diag-key', k), mkEl('strong', 'diag-val', v));
    wrap.append(card);
  }
  slot.replaceChildren(wrap);
}
