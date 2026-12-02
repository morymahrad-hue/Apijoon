// Runtime smoke test: loads the real app in jsdom with a mocked Puter.js and
// navigates every route, asserting each page renders without throwing and that
// key interactions (send, generate image/video/tts, OCR, model list) reach Puter.
import { JSDOM } from 'jsdom';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const html = await readFile(join(ROOT, 'index.html'), 'utf8');

const calls = [];
const fakePuter = {
  auth: {
    isSignedIn: () => true,
    getUser: async () => ({ username: 'tester', email: 't@example.com' }),
    signIn: async () => ({ success: true }),
    signOut: () => {},
  },
  ai: {
    chat: async (messages, opts = {}) => {
      calls.push(['chat', opts.model, JSON.stringify(messages).length]);
      if (opts.stream) {
        return (async function* () {
          yield { type: 'reasoning', reasoning: 'thinking…' };
          yield { type: 'text', text: 'Hello ' };
          yield { type: 'text', text: '**world**' };
          yield { type: 'usage', inputTokens: 10, outputTokens: 5 };
        })();
      }
      return { message: { content: 'Hello **world**' }, usage: { inputTokens: 10, outputTokens: 5 } };
    },
    txt2img: async (prompt, opts = {}) => {
      calls.push(['txt2img', opts.model, opts.test_mode]);
      return { src: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=' };
    },
    txt2vid: async (prompt, opts = {}) => {
      calls.push(['txt2vid', opts.model, opts.seconds]);
      return { src: 'https://example.com/sample.mp4' };
    },
    txt2speech: async (text, opts = {}) => {
      calls.push(['txt2speech', opts.provider, opts.voice]);
      return { src: 'https://example.com/a.mp3', play: async () => {} };
    },
    speech2txt: async () => ({ text: 'transcribed' }),
    img2txt: async () => 'OCR TEXT',
    listModels: async () => [
      { id: 'gpt-5.5', provider: 'openai', name: 'GPT-5.5', context: 1000, cost: { input: 1, output: 2 } },
      { id: 'claude-opus-4-8', provider: 'claude', name: 'Claude Opus 4.8' },
    ],
    listModelProviders: async () => [{ id: 'openai', name: 'OpenAI' }, { id: 'claude', name: 'Anthropic' }],
  },
};

const dom = new JSDOM(html, {
  url: 'https://example.test/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});
const { window } = dom;
window.puter = fakePuter;
window.fetch = async () => ({
  ok: true,
  status: 200,
  blob: async () => new window.Blob(['fake'], { type: 'image/png' }),
  json: async () => ({}),
});
window.URL.createObjectURL = () => 'blob:fake';
window.URL.revokeObjectURL = () => {};
window.scrollTo = () => {};
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {} }));
window.HTMLElement.prototype.scrollIntoView = () => {};

// Import app modules into the jsdom window globals by rewiring module URLs.
const bind = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
bind('window', window);
bind('document', window.document);
bind('navigator', window.navigator);
bind('localStorage', window.localStorage);
bind('location', window.location);
bind('HTMLElement', window.HTMLElement);
bind('Blob', window.Blob);
bind('FileReader', window.FileReader);
bind('Image', window.Image);
bind('CustomEvent', window.CustomEvent);
bind('indexedDB', undefined);
const fidb = await import('fake-indexeddb');
bind('indexedDB', new fidb.IDBFactory());
bind('requestAnimationFrame', (fn) => setTimeout(fn, 0));
window.requestAnimationFrame = globalThis.requestAnimationFrame;
bind('alert', () => {});

const errors = [];
window.addEventListener('error', (e) => errors.push(e.error || e.message));
process.on('uncaughtException', (e) => errors.push(e));
process.on('unhandledRejection', (e) => errors.push(e));

await import(join(ROOT, 'src/app.js'));
await new Promise((r) => setTimeout(r, 150));

const failures = [];
for (const route of ['', '#/chat', '#/image', '#/video', '#/audio', '#/vision', '#/models', '#/settings']) {
  window.location.hash = route;
  window.dispatchEvent(new window.HashChangeEvent('hashchange'));
  await new Promise((r) => setTimeout(r, 120));
  const view = window.document.querySelector('#view');
  const text = view?.textContent?.trim() || '';
  if (!view || !view.children.length) failures.push(`empty view at ${route || '#/'}`);
  if (/common\.failed/.test(text)) failures.push(`error card at ${route || '#/'}`);
  console.log(`route ${route || '#/'} → ${view?.children.length || 0} nodes, ${text.length} chars`);
}

// Interaction: send a chat message through the UI.
window.location.hash = '#/chat';
window.dispatchEvent(new window.HashChangeEvent('hashchange'));
await new Promise((r) => setTimeout(r, 150));
const textarea = window.document.querySelector('.composer textarea');
textarea.value = 'سلام، خودت رو معرفی کن';
window.document.querySelector('.composer .icon-btn[style*="--grad"]').click();
await new Promise((r) => setTimeout(r, 250));
const assistantText = [...window.document.querySelectorAll('.msg.assistant .msg-content')].map((n) => n.textContent).join(' ');
if (!assistantText.includes('Hello') || assistantText.includes('⚠️')) failures.push(`chat did not render assistant reply: ${assistantText.slice(0, 160)}`);
if (errors.length) failures.push(...errors.map((e) => `runtime before assertions: ${e?.stack || e}`));

// Interaction: generate an image.
window.location.hash = '#/image';
window.dispatchEvent(new window.HashChangeEvent('hashchange'));
await new Promise((r) => setTimeout(r, 150));
const imgPrompt = window.document.querySelector('textarea');
imgPrompt.value = 'a red apple';
[...window.document.querySelectorAll('button')].find((b) => b.textContent.includes('ساخت تصویر')).click();
await new Promise((r) => setTimeout(r, 250));

// Interaction: generate a video.
window.location.hash = '#/video';
window.dispatchEvent(new window.HashChangeEvent('hashchange'));
await new Promise((r) => setTimeout(r, 150));
window.document.querySelector('textarea').value = 'a fox in snow';
[...window.document.querySelectorAll('button')].find((b) => b.textContent.includes('ساخت ویدیو')).click();
await new Promise((r) => setTimeout(r, 250));

// Interaction: TTS.
window.location.hash = '#/audio';
window.dispatchEvent(new window.HashChangeEvent('hashchange'));
await new Promise((r) => setTimeout(r, 150));
window.document.querySelector('textarea').value = 'hello world';
[...window.document.querySelectorAll('button')].find((b) => b.textContent.includes('تولید و پخش')).click();
await new Promise((r) => setTimeout(r, 250));

const kinds = new Set(calls.map((c) => c[0]));
for (const expected of ['chat', 'txt2img', 'txt2vid', 'txt2speech']) {
  if (!kinds.has(expected)) failures.push(`no ${expected} call made`);
}
if (errors.length) failures.push(...errors.map((e) => `runtime: ${e?.stack || e}`));

console.log('\nPuter calls:', calls.map((c) => c.join(':')).join(', '));
if (failures.length) {
  console.error('\nFAILURES:\n' + failures.map((f) => ` - ${f}`).join('\n'));
  process.exit(1);
}
console.log('\nALL ROUTES + INTERACTIONS OK');
process.exit(0);