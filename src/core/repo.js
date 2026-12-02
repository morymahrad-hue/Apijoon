// Persistence layer: conversations, generated media gallery, audio history, usage counters.
import { collection, counter } from './store.js';
import { STORE_KEYS } from '../data/catalog.js';

export const conversations = collection(STORE_KEYS.conversations);
export const gallery = collection(STORE_KEYS.gallery);
export const usage = counter(STORE_KEYS.usage);

// Audio history is session-scoped by default (blob URLs are not persistent),
// but we still remember metadata for the dashboard.
export const audioHistory = collection(STORE_KEYS.audio);

export function newConversation(model, systemPrompt = '') {
  const now = Date.now();
  return conversations.add({
    id: `c_${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    title: 'گفتگوی جدید',
    model,
    systemPrompt,
    messages: [],
    createdAt: now,
    updatedAt: now,
  });
}

export function appendMessage(convId, message) {
  const conv = conversations.get(convId);
  if (!conv) return null;
  const messages = [...conv.messages, { id: `m_${Math.random().toString(36).slice(2, 9)}`, ts: Date.now(), ...message }];
  return conversations.update(convId, { messages, updatedAt: Date.now(), title: titleFrom(messages) });
}

export function patchMessage(convId, messageId, patch) {
  const conv = conversations.get(convId);
  if (!conv) return null;
  const messages = conv.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m));
  return conversations.update(convId, { messages, updatedAt: Date.now() });
}

export function replaceLastAssistant(convId, patch) {
  const conv = conversations.get(convId);
  if (!conv) return null;
  const messages = [...conv.messages];
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'assistant') {
      messages[i] = { ...messages[i], ...patch };
      break;
    }
  }
  return conversations.update(convId, { messages, updatedAt: Date.now(), title: titleFrom(messages) });
}

function titleFrom(messages) {
  const firstUser = messages.find((m) => m.role === 'user');
  const text = typeof firstUser?.content === 'string' ? firstUser.content : '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return 'گفتگوی جدید';
  return clean.length > 38 ? `${clean.slice(0, 38)}…` : clean;
}

export function addMedia({ kind, url, prompt, model, meta = {} }) {
  const item = {
    id: `g_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    kind,
    url,
    prompt,
    model,
    meta,
    createdAt: Date.now(),
  };
  gallery.add(item);
  return item;
}