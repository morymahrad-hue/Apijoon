import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, stripMarkdown, estimateTokens } from '../src/core/markdown.js';
import {
  CHAT_MODELS, IMAGE_MODELS, VIDEO_MODELS, TTS_MODELS, IMAGE_RATIOS,
  DEFAULT_SETTINGS, findModel,
} from '../src/data/catalog.js';

const dom = (html) => {
  const div = globalThis.document?.createElement?.('div');
  if (div) {
    div.innerHTML = html;
    return div.textContent;
  }
  // Node-only fallback: remove tags first, then decode the entities the renderer emits.
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
};

test('markdown: renders fenced code without leaking placeholders', () => {
  const html = renderMarkdown('```js\nconst x = "hi"; // note\n```');
  assert.match(html, /codeblock/);
  assert.match(html, /tok-key/);
  assert.match(html, /tok-str/);
  assert.match(html, /tok-com/);
  assert.ok(!/\*\*\*\*\*/.test(html), 'placeholder asterisks must not leak');
  assert.ok(!/apj/.test(html), 'sentinel must not leak');
});

test('markdown: does not corrupt code containing numbers, calls or strings', () => {
  const code = [
    'def fib(n):',
    '    """returns fib"""',
    '    if n < 2:',
    '        return n',
    '    return fib(n-1) + fib(n-2)',
  ].join('\n');
  const html = renderMarkdown('```python\n' + code + '\n```');
  const text = dom(html);
  assert.ok(text.includes('fib(n-1)'), 'function call text must survive highlighting');
  assert.ok(text.includes('return n'));
  assert.ok(text.includes('n < 2') || text.includes('n &lt; 2'));
  assert.ok(text.includes('tok-com') === false, 'no # comments here');
});

test('markdown: headings, lists, tables, quotes and task lists', () => {
  const src = [
    '# Title',
    '',
    '> quote line',
    '',
    '- [x] done',
    '- [ ] todo',
    '',
    '| a | b |',
    '|---|---|',
    '| 1 | 2 |',
    '',
    '1. first',
    '2. second',
    '',
    'Some **bold** and `code` and [link](https://example.com).',
  ].join('\n');
  const html = renderMarkdown(src);
  assert.match(html, /<h1>Title<\/h1>/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /taskbox done/);
  assert.match(html, /<table>/);
  assert.match(html, /<ol>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<a href="https:\/\/example.com"/);
});

test('markdown: inline code and HTML are escaped', () => {
  const html = renderMarkdown('<img src=x onerror=alert(1)> **ok**');
  assert.ok(!html.includes('<img src=x'));
  assert.match(html, /&lt;img/);
});

test('markdown: comments and strings never bleed into each other', () => {
  const code = [
    'const url = "https://example.com/a//b"; // real comment',
    'const quote = "it\'s fine";',
    '/* block // still comment */',
    'const tpl = `a // b`;',
  ].join('\n');
  const html = renderMarkdown('```js\n' + code + '\n```');
  const text = dom(html);
  assert.ok(text.includes('"https://example.com/a//b"'), 'slashes inside strings stay intact');
  assert.ok(text.includes('`a // b`'), 'template strings stay intact');
  assert.ok(text.includes('// real comment'));
  assert.ok(text.includes('/* block // still comment */'));
  assert.ok(!/apj/.test(html), 'no sentinel leak');
});

test('markdown: handles streaming partial fences', () => {
  const html = renderMarkdown('text before\n```python\nprint("hi")');
  assert.match(html, /codeblock/);
  assert.ok(!/apj/.test(html));
});

test('stripMarkdown + token estimate', () => {
  assert.equal(stripMarkdown('**hi**'), 'hi');
  assert.ok(estimateTokens('a'.repeat(360)) >= 90);
  assert.ok(estimateTokens('') >= 1);
});

test('catalog integrity', () => {
  for (const [name, list] of Object.entries({ CHAT_MODELS, IMAGE_MODELS, VIDEO_MODELS, TTS_MODELS })) {
    assert.ok(list.length > 0, `${name} must not be empty`);
    const ids = new Set();
    for (const model of list) {
      assert.ok(model.id && typeof model.id === 'string', `${name}: id required`);
      assert.ok(!ids.has(model.id), `${name}: duplicate id ${model.id}`);
      ids.add(model.id);
      assert.ok(model.label, `${name}: label required for ${model.id}`);
    }
  }
  assert.ok(findModel(IMAGE_MODELS, DEFAULT_SETTINGS.imageModel), 'default image model must exist');
  assert.ok(findModel(VIDEO_MODELS, DEFAULT_SETTINGS.videoModel), 'default video model must exist');
  assert.ok(findModel(CHAT_MODELS, DEFAULT_SETTINGS.chatModel), 'default chat model must exist');
});

test('video model options are internally consistent', () => {
  for (const model of VIDEO_MODELS) {
    for (const s of model.seconds || []) assert.ok(Number.isFinite(s) && s > 0 && s <= 60, `${model.id} bad seconds`);
    for (const size of model.sizes || []) assert.ok(/^(\d+p|\d+P|\d+x\d+|4k|2k)$/.test(size), `${model.id} bad size ${size}`);
  }
  assert.ok(IMAGE_RATIOS.every((r) => r.w > 0 && r.h > 0));
});