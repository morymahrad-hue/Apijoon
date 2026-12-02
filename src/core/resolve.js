// Model resolution with graceful fallback.
// Puter exposes 500+ models but a given ID can be retired or unavailable for an
// account. We cross-check the live catalog once per session and, when the
// requested model is unknown, fall back to the closest available alternative
// instead of failing the user's request.
import { listModels } from './puter.js';

let live = null;
let liveAt = 0;
let inflight = null;

export async function liveModels({ maxAgeMs = 10 * 60 * 1000 } = {}) {
  if (live && Date.now() - liveAt < maxAgeMs) return live;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      live = await listModels();
      liveAt = Date.now();
    } catch {
      live = null;
    } finally {
      inflight = null;
    }
    return live;
  })();
  return inflight;
}

const FALLBACK_ORDER = [
  'gpt-5.4-nano',
  'gpt-4o',
  'claude-sonnet-4-6',
  'gemini-2.5-flash',
  'deepseek-chat',
  'grok-3-mini',
];

export async function resolveChatModel(requested, { allowNetwork = true } = {}) {
  const models = live || (allowNetwork ? await liveModels() : null);
  if (!models?.length) return { model: requested, replaced: false, reason: 'catalog-unavailable' };
  const ids = new Set();
  for (const m of models) {
    ids.add(m.id);
    for (const alias of m.aliases || []) ids.add(alias);
  }
  if (ids.has(requested)) return { model: requested, replaced: false };
  const lower = String(requested).toLowerCase();
  if ([...ids].some((id) => id.toLowerCase() === lower)) return { model: requested, replaced: false };
  const family = String(requested).split(/[-/:]/)[0].toLowerCase();
  const sibling = models.find((m) => m.id.toLowerCase().startsWith(family));
  if (sibling) return { model: sibling.id, replaced: true, reason: 'same-family' };
  const fallback = FALLBACK_ORDER.map((id) => models.find((m) => m.id === id)).find(Boolean) || models[0];
  return { model: fallback.id, replaced: true, reason: 'fallback' };
}

export function noteLiveCatalog(models) {
  if (Array.isArray(models) && models.length) {
    live = models;
    liveAt = Date.now();
  }
}
