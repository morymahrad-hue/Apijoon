import { DEFAULT_SETTINGS, STORE_KEYS } from '../data/catalog.js';
import { readJSON, writeJSON } from './store.js';

class Settings {
  constructor() {
    this.value = { ...DEFAULT_SETTINGS, ...readJSON(STORE_KEYS.settings, {}) };
  }
  get(key) {
    return this.value[key];
  }
  set(key, value) {
    this.value[key] = value;
    writeJSON(STORE_KEYS.settings, this.value);
    document.dispatchEvent(new CustomEvent('settings:change', { detail: { key, value } }));
    return value;
  }
  patch(partial) {
    Object.assign(this.value, partial);
    writeJSON(STORE_KEYS.settings, this.value);
    document.dispatchEvent(new CustomEvent('settings:change', { detail: partial }));
  }
  reset() {
    this.value = { ...DEFAULT_SETTINGS };
    writeJSON(STORE_KEYS.settings, this.value);
  }
}

export const settings = new Settings();