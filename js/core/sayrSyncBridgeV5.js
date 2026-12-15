// @ts-check
/**
 * sayrSyncBridgeV5.js — Adaptador retrocompatível sobre sayr-core/hub/sayrSyncBridge.js (v2.0.0)
 */
import {
  SAYR_SYNC_CHANNEL,
  SAYR_LEGACY_SYNC_CHANNEL,
  sanitizeIncomingContext,
  sanitizeIncomingNote,
  createSayrSyncBridge as createCoreSayrSyncBridge
} from './sayrSyncBridge.js';

export { SAYR_SYNC_CHANNEL, SAYR_LEGACY_SYNC_CHANNEL, sanitizeIncomingContext, sanitizeIncomingNote };

export function createSayrSyncBridge(opts = {}) {
  return createCoreSayrSyncBridge({ appId: 'microlab', ...opts });
}
