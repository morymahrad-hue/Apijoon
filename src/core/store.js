// LocalStorage persistence + tiny event bus.
const listeners = new Map();

export const bus = {
  on(event, fn) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(fn);
    return () => listeners.get(event)?.delete(fn);
  },
  emit(event, payload) {
    listeners.get(event)?.forEach((fn) => {
      try { fn(payload); } catch (err) { console.error(`[bus:${event}]`, err); }
    });
  },
};

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    // Quota exceeded is the usual suspect; trim and retry once.
    console.warn('storage write failed', err);
    try {
      if (Array.isArray(value)) localStorage.setItem(key, JSON.stringify(value.slice(0, 50)));
    } catch { /* give up */ }
  }
  return value;
}

export function removeKey(key) {
  localStorage.removeItem(key);
}

// Reactive collection helper: load once, mutate, persist, notify.
export function collection(key) {
  let items = readJSON(key, []);
  if (!Array.isArray(items)) items = [];
  const save = () => {
    writeJSON(key, items);
    bus.emit(`store:${key}`, items);
  };
  return {
    all: () => items,
    get: (id) => items.find((x) => x.id === id),
    add(item) {
      items = [item, ...items];
      save();
      return item;
    },
    update(id, patch) {
      items = items.map((x) => (x.id === id ? { ...x, ...patch } : x));
      save();
      return items.find((x) => x.id === id);
    },
    remove(id) {
      items = items.filter((x) => x.id !== id);
      save();
    },
    clear() {
      items = [];
      save();
    },
    replaceAll(next) {
      items = next;
      save();
    },
  };
}

export function counter(key) {
  const state = readJSON(key, { count: 0, since: Date.now() });
  return {
    get: () => state.count,
    bump(by = 1) {
      state.count += by;
      writeJSON(key, state);
      bus.emit(`store:${key}`, state);
      return state.count;
    },
    reset() {
      state.count = 0;
      state.since = Date.now();
      writeJSON(key, state);
      bus.emit(`store:${key}`, state);
    },
  };
}

// Session-scoped stats used on the dashboard (no network).
export const session = {
  startedAt: Date.now(),
  chats: 0,
  images: 0,
  videos: 0,
  tts: 0,
  stt: 0,
  ocr: 0,
  tokensIn: 0,
  tokensOut: 0,
};