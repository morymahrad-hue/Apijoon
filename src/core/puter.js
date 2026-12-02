// Puter.js bridge. All AI calls run in the browser against the user's own Puter account
// (User-Pays model): no embedded API keys, no proxy server, no shared IP to throttle.
// Docs: https://docs.puter.com/AI/
import { toast } from './dom.js';
import { t } from './i18n.js';

let authCallbacks = [];

export const ai = () => window.puter?.ai || null;
export const isPuterReady = () => Boolean(window.puter?.ai);

export function isSignedIn() {
  try {
    return Boolean(window.puter?.auth?.isSignedIn?.());
  } catch {
    return false;
  }
}

export async function signIn() {
  try {
    await window.puter.auth.signIn();
    await refreshUser();
    return true;
  } catch (err) {
    if (!String(err?.message || err).includes('cancel')) {
      toast(`${t('common.failed')}: ${err?.message || err}`, 'error');
    }
    return false;
  }
}

export async function signOut() {
  try {
    window.puter.auth.signOut();
  } finally {
    currentUser = null;
    authCallbacks.forEach((fn) => fn(null));
  }
}

export let currentUser = null;

export async function refreshUser() {
  try {
    if (!isSignedIn()) {
      currentUser = null;
    } else {
      currentUser = await window.puter.auth.getUser();
    }
  } catch {
    currentUser = null;
  }
  authCallbacks.forEach((fn) => fn(currentUser));
  return currentUser;
}

export function onAuth(fn) {
  authCallbacks.push(fn);
  return () => {
    authCallbacks = authCallbacks.filter((x) => x !== fn);
  };
}

// Gate that makes sure a user is signed in before a paid call.
export async function ensureAuth() {
  if (!isPuterReady()) {
    toast('Puter.js هنوز بارگذاری نشده. اتصال اینترنت رو چک کن.', 'error');
    throw new Error('puter_not_loaded');
  }
  if (isSignedIn()) return true;
  toast(t('common.needAuth'), 'info');
  const ok = await signIn();
  if (!ok) throw new Error('auth_required');
  return true;
}

export function normalizeError(err) {
  const code = err?.code || err?.error?.code || '';
  const raw = err?.message || err?.error?.message || err?.error || String(err || 'Unknown error');
  const moderation = err?.errorCode === 'moderation_flagged' || /moderation/i.test(String(code));
  const friendly = {
    prompt_required: 'پرامپت خالی است.',
    insufficient_funds: 'اعتبار حساب Puter کافی نیست. در puter.com اعتبار رایگان بگیر یا مدل ارزان‌تری انتخاب کن.',
    upstream_timeout: 'ارائه‌دهنده خیلی طول داد. دوباره تلاش کن یا مدل/مدت سبک‌تری انتخاب کن.',
    input_too_large: 'فایل ورودی خیلی حجیمه.',
    access_denied: 'دسترسی به فایل/مسیر مجاز نیست.',
    network_error: 'اتصال شبکه قطع شد. اینترنت رو بررسی کن و دوباره تلاش کن.',
    request_timeout: 'زمان درخواست تمام شد. دوباره تلاش کن.',
  };
  return {
    code: String(code || 'error'),
    message: moderation
      ? 'فیلتر محتوا این درخواست رو رد کرد. پرامپت رو تغییر بده.'
      : friendly[code] || String(raw),
    moderation,
    raw,
  };
}

// Chat with optional streaming. `onDelta({text, reasoning})` fires per chunk.
export async function chat(messages, options = {}, handlers = {}) {
  await ensureAuth();
  const { onDelta, onUsage, onChunk, signal } = handlers;
  const opts = { ...options };
  if (signal) opts.signal = signal;

  if (opts.stream) {
    const response = await ai().chat(messages, opts);
    let text = '';
    let reasoning = '';
    let usage = null;
    for await (const part of response) {
      onChunk?.(part);
      if (part?.type === 'error') throw new Error(part.message || 'stream error');
      if (part?.type === 'reasoning' && part.reasoning) {
        reasoning += part.reasoning;
        onDelta?.({ text, reasoning, delta: part.reasoning, kind: 'reasoning' });
      } else if (part?.text) {
        text += part.text;
        onDelta?.({ text, reasoning, delta: part.text, kind: 'text' });
      } else if (part?.type === 'usage' || part?.usage) {
        usage = part.usage || part;
        onUsage?.(usage);
      }
    }
    return { text, reasoning, usage };
  }

  const response = await ai().chat(messages, { ...opts, stream: false });
  const content = response?.message?.content;
  const text = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.map((c) => c?.text || '').join('')
      : response?.text || '';
  return {
    text,
    reasoning: response?.message?.reasoning || '',
    usage: response?.usage || null,
    raw: response,
  };
}

// NOTE on the SDK: `txt2img()` only honours test mode as the second positional
// boolean (`txt2img(prompt, true)`), while `txt2vid()` also accepts
// `options.test_mode`. Keep that quirk contained in this file.
function splitTestMode(options = {}) {
  const { test_mode, testMode, ...rest } = options;
  return { testMode: Boolean(test_mode ?? testMode), rest };
}

export async function txt2img(prompt, options = {}) {
  await ensureAuth();
  const { testMode, rest } = splitTestMode(options);
  // SDK signature is txt2img(prompt, options) — the second positional `true`
  // switches to a sample image and leaves no room for options. So only pass
  // options when not in test mode (documented behavior, verified in 2.6.5).
  const image = testMode ? await ai().txt2img(prompt, true) : await ai().txt2img(prompt, rest);
  return image?.src || String(image);
}

export async function txt2vid(prompt, options = {}) {
  await ensureAuth();
  const { testMode, rest } = splitTestMode(options);
  // Video accepts test_mode inside the options object, so options survive.
  const video = await ai().txt2vid(prompt, testMode ? { ...rest, test_mode: true } : rest);
  return video;
}

export async function txt2speech(text, options = {}) {
  await ensureAuth();
  const { testMode, rest } = splitTestMode(options);
  // The SDK accepts a trailing boolean for test mode in its verbose object form.
  const audio = await ai().txt2speech(text, rest, testMode);
  return audio;
}

export async function speech2txt(source, options = {}) {
  await ensureAuth();
  const { testMode, rest } = splitTestMode(options);
  const result = await ai().speech2txt(source, rest, testMode);
  return typeof result === 'string' ? { text: result } : result;
}

export async function img2txt(source, options = {}) {
  await ensureAuth();
  return ai().img2txt(source, options);
}

let modelsCache = null;

export async function listModels({ force = false } = {}) {
  if (modelsCache && !force) return modelsCache;
  if (!isPuterReady()) throw new Error('puter_not_loaded');
  const raw = await ai().listModels();
  modelsCache = (raw || []).map((m) => ({
    id: m.id,
    name: m.name || m.id,
    provider: m.provider || 'puter',
    context: m.context,
    maxTokens: m.max_tokens,
    cost: m.cost,
    aliases: m.aliases || [],
    raw: m,
  }));
  return modelsCache;
}

export async function listProviders() {
  if (!isPuterReady()) throw new Error('puter_not_loaded');
  return ai().listModelProviders();
}

export async function listVoices(provider = 'all') {
  if (!isPuterReady()) throw new Error('puter_not_loaded');
  const voices = await ai().txt2speech.listVoices({ provider });
  return voices || [];
}

export async function listEngines(provider = 'all') {
  if (!isPuterReady()) throw new Error('puter_not_loaded');
  return (await ai().txt2speech.listEngines({ provider })) || [];
}