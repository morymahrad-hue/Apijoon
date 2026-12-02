// Media persistence: blobs in IndexedDB, metadata in localStorage.
// Provider URLs are temporary, so generated files are copied the moment they arrive.
import { idbSet, idbGet, idbDel } from './idb.js';
import { gallery, audioHistory } from './repo.js';

const urlCache = new Map();

export const isDataOrHttp = (url = '') => /^(data:|https?:|blob:)/i.test(url);

async function persistBlob(id, url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const key = `blob:${id}`;
    const ok = await idbSet(key, blob);
    return ok ? key : null;
  } catch {
    return null;
  }
}

function makeId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export async function saveMedia({ kind, url, prompt, model, meta = {}, collection = gallery }) {
  const id = makeId(kind === 'image' ? 'img' : kind === 'video' ? 'vid' : 'aud');
  const blobKey = await persistBlob(id, url);
  // Persist the blob; keep only the original URL when it is a hosted link and
  // the blob copy failed. Data URIs are never kept in localStorage (quota).
  const hosted = /^https?:/i.test(url);
  const item = {
    id,
    kind,
    url: blobKey ? '' : (hosted ? url : ''),
    blobKey: blobKey || null,
    prompt,
    model,
    meta,
    createdAt: Date.now(),
  };
  collection.add(item);
  return item;
}

export async function resolveMediaURL(item) {
  if (!item) return '';
  if (item.blobKey) {
    if (urlCache.has(item.blobKey)) return urlCache.get(item.blobKey);
    const blob = await idbGet(item.blobKey);
    if (blob) {
      const url = URL.createObjectURL(blob);
      urlCache.set(item.blobKey, url);
      return url;
    }
  }
  return item.url || '';
}

export async function deleteMedia(item, collection = gallery) {
  if (item?.blobKey) {
    const cached = urlCache.get(item.blobKey);
    if (cached) URL.revokeObjectURL(cached);
    urlCache.delete(item.blobKey);
    await idbDel(item.blobKey);
  }
  collection.remove(item.id);
}

export async function hydrateMedia(items) {
  const out = [];
  for (const item of items) {
    out.push({ item, url: await resolveMediaURL(item) });
  }
  return out;
}

// Resize user-supplied images before they hit storage / the network.
export function shrinkImage(file, { maxDim = 1280, quality = 0.86, mime = 'image/jpeg' } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('خواندن فایل ناموفق بود'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result); // fall back to original bytes
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        if (scale === 1 && file.size < 450 * 1024) {
          resolve(reader.result);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          resolve(canvas.toDataURL(mime, quality));
        } catch {
          resolve(reader.result);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}