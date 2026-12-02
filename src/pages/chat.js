import { el, icon, esc, toast, copyText, confirmDialog, autoResize, fmtTime, emptyState } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { conversations, newConversation, appendMessage, patchMessage, usage } from '../core/repo.js';
import { chat, normalizeError, listModels } from '../core/puter.js';
import { resolveChatModel } from '../core/resolve.js';
import { shrinkImage } from '../core/media.js';
import { renderMarkdown, estimateTokens, stripMarkdown } from '../core/markdown.js';
import { session } from '../core/store.js';
import { CHAT_MODELS, QUICK_PROMPTS, findModel } from '../data/catalog.js';
import { promptChips } from '../components/ui.js';

let state = {
  convId: null,
  streaming: false,
  abort: null,
  attachment: null, // { name, dataUrl }
};

export function renderChat() {
  const root = el('div', { class: 'chat-layout' });

  // ── sidebar ──
  const side = el('aside', { class: 'chat-side' });
  const newBtn = el('button', { class: 'btn btn-primary btn-block', type: 'button' });
  newBtn.innerHTML = `${icon('plus')}${esc(t('chat.new'))}`;
  newBtn.addEventListener('click', () => {
    const conv = newConversation(settings.get('chatModel'), settings.get('systemPrompt'));
    state.convId = conv.id;
    paintConvList();
    paintMessages();
    composer.focus();
  });

  const convList = el('div', { class: 'conv-list' });
  side.append(newBtn, convList);

  // ── main ──
  const main = el('section', { class: 'chat-main' });
  const toolbar = el('div', { class: 'chat-toolbar' });
  const modelSelect = el('select', { class: 'select', 'aria-label': t('chat.model') });
  const vendorGroups = new Map();
  for (const m of CHAT_MODELS) {
    if (!vendorGroups.has(m.vendor)) vendorGroups.set(m.vendor, []);
    vendorGroups.get(m.vendor).push(m);
  }
  for (const [vendor, models] of vendorGroups) {
    const og = el('optgroup', { label: vendor });
    for (const m of models) {
      og.append(el('option', { value: m.id, selected: m.id === settings.get('chatModel'), text: `${m.label}${m.tag ? ` · ${m.tag}` : ''}` }));
    }
    modelSelect.append(og);
  }
  const currentModel = settings.get('chatModel');
  if (!CHAT_MODELS.some((m) => m.id === currentModel)) {
    modelSelect.append(el('option', { value: currentModel, selected: true, text: currentModel }));
  }
  const liveGroup = el('optgroup', { label: 'همه مدل‌های زنده (Puter)' });
  const livePlaceholder = el('option', { value: '__load_live__', text: '↻ بارگذاری فهرست ۵۰۰+ مدل…' });
  liveGroup.append(livePlaceholder);
  modelSelect.append(liveGroup);
  let liveLoaded = false;
  modelSelect.addEventListener('focus', async () => {
    if (liveLoaded) return;
    liveLoaded = true;
    try {
      const models = await listModels();
      livePlaceholder.textContent = `— ${models.length} مدل زنده —`;
      const ids = new Set(CHAT_MODELS.map((m) => m.id));
      for (const m of models) {
        if (ids.has(m.id)) continue;
        liveGroup.append(el('option', { value: m.id, text: `${m.name || m.id} · ${m.provider}` }));
      }
      if (models.length) toast(`${models.length} مدل از Puter بارگذاری شد.`, 'success', 2200);
    } catch {
      livePlaceholder.textContent = '— برای فهرست زنده وارد شو —';
    }
  });
  modelSelect.addEventListener('change', () => {
    settings.set('chatModel', modelSelect.value);
    const conv = conversations.get(state.convId);
    if (conv) conversations.update(conv.id, { model: modelSelect.value });
    toast(`${t('chat.model')}: ${modelSelect.options[modelSelect.selectedIndex].text}`, 'info', 2200);
  });

  const streamToggle = el('label', { class: 'check', title: t('chat.stream') });
  const streamInput = el('input', { type: 'checkbox', checked: settings.get('stream') !== false });
  streamInput.addEventListener('change', () => settings.set('stream', streamInput.checked));
  streamToggle.append(streamInput, el('span', { text: t('chat.stream') }));

  const tempWrap = el('label', { class: 'check', style: { gap: '6px' } });
  tempWrap.innerHTML = `<span>${esc(t('chat.temp'))}</span>`;
  const tempInput = el('input', {
    class: 'input',
    type: 'number', min: '0', max: '2', step: '0.1',
    value: settings.get('temperature'),
    style: { width: '66px', padding: '5px 8px', fontSize: '12px' },
    onchange: (e) => settings.set('temperature', Math.min(2, Math.max(0, Number(e.target.value) || 0))),
  });
  tempWrap.append(tempInput);

  const sysBtn = el('button', { class: 'btn btn-sm btn-ghost', type: 'button' });
  sysBtn.innerHTML = `${icon('settings')}${esc(t('chat.system'))}`;
  sysBtn.addEventListener('click', () => {
    sysPanel.hidden = !sysPanel.hidden;
    if (!sysPanel.hidden) sysInput.focus();
  });

  const exportBtn = el('button', { class: 'btn btn-sm btn-ghost', type: 'button' });
  exportBtn.innerHTML = `${icon('download')}${esc(t('chat.export'))}`;
  exportBtn.addEventListener('click', exportConversation);

  toolbar.append(modelSelect, streamToggle, tempWrap, sysBtn, exportBtn);

  const sysPanel = el('div', { class: 'field', style: { margin: 0, padding: '10px 14px', borderBottom: '1px solid var(--border)' }, hidden: true });
  const sysInput = el('textarea', {
    class: 'textarea', rows: 2, placeholder: t('chat.system.ph'),
    value: settings.get('systemPrompt') || '',
    style: { minHeight: '58px', fontSize: '12.5px' },
  });
  sysInput.addEventListener('change', () => {
    settings.set('systemPrompt', sysInput.value);
    const conv = conversations.get(state.convId);
    if (conv) conversations.update(conv.id, { systemPrompt: sysInput.value });
    toast(t('settings.saved'), 'success', 1600);
  });
  sysPanel.append(sysInput);

  const scroll = el('div', { class: 'chat-scroll' });
  const composerWrap = el('div', { class: 'chat-input' });
  const attachPreview = el('div');
  const composerBox = el('div', { class: 'composer' });
  const attachBtn = el('button', { class: 'icon-btn', type: 'button', title: t('chat.attach') });
  attachBtn.innerHTML = icon('paperclip');
  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  attachBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) return toast('حجم تصویر باید کمتر از ۱۲ مگابایت باشه.', 'warn');
    try {
      const dataUrl = await shrinkImage(file, { maxDim: 1600, quality: 0.9 });
      state.attachment = { name: file.name, dataUrl };
      paintAttachment();
    } catch {
      toast('خواندن تصویر ناموفق بود.', 'error');
    }
  });

  const textarea = el('textarea', { rows: 1, placeholder: t('chat.placeholder') });
  const sendBtn = el('button', { class: 'icon-btn', type: 'button', title: t('chat.send'), style: { background: 'var(--grad)', color: '#fff', border: 'none' } });
  sendBtn.innerHTML = icon('send');
  const stopBtn = el('button', { class: 'icon-btn', type: 'button', title: t('chat.stop'), hidden: true });
  stopBtn.innerHTML = icon('stop');
  stopBtn.addEventListener('click', () => state.abort?.abort());

  composerBox.append(attachBtn, textarea, fileInput, sendBtn, stopBtn);
  const usageLine = el('div', { class: 'usage-line' });
  composerWrap.append(attachPreview, composerBox, usageLine);
  main.append(toolbar, sysPanel, scroll, composerWrap);
  root.append(side, main);

  function paintAttachment() {
    attachPreview.innerHTML = '';
    if (!state.attachment) return;
    const chip = el('span', { class: 'attach-chip' });
    chip.innerHTML = `<img src="${state.attachment.dataUrl}" alt=""/><span>${esc(state.attachment.name)}</span>`;
    const rm = el('button', { class: 'icon-btn', style: { width: '22px', height: '22px' }, type: 'button', title: t('chat.removeAttach') });
    rm.innerHTML = icon('x');
    rm.addEventListener('click', () => {
      state.attachment = null;
      fileInput.value = '';
      paintAttachment();
    });
    chip.append(rm);
    attachPreview.append(chip);
  }

  function paintConvList() {
    convList.innerHTML = '';
    const items = conversations.all();
    if (!items.length) {
      convList.append(el('p', { class: 'hint', text: t('chat.noConv'), style: { padding: '6px' } }));
      return;
    }
    for (const conv of items) {
      const wrap = el('div', { class: 'conv-wrap' });
      const item = el('div', { class: `conv-item ${conv.id === state.convId ? 'active' : ''}` });
      const model = findModel(CHAT_MODELS, conv.model);
      item.innerHTML = `<b>${esc(conv.title)}</b><small>${esc(model?.label || conv.model)} · ${fmtTime(conv.updatedAt)}</small>`;
      item.addEventListener('click', () => {
        if (state.streaming) return toast('اول صبر کن تا پاسخ تموم بشه.', 'warn');
        state.convId = conv.id;
        modelSelect.value = conv.model;
        sysInput.value = conv.systemPrompt || '';
        paintConvList();
        paintMessages();
      });
      const del = el('button', { class: 'icon-btn del', type: 'button', title: t('common.delete') });
      del.innerHTML = icon('trash');
      del.addEventListener('click', async (e) => {
        e.stopPropagation();
        const ok = await confirmDialog({
          title: t('chat.deleteConfirm.t'),
          body: t('chat.deleteConfirm.b'),
          confirmLabel: t('common.delete'),
          danger: true,
        });
        if (!ok) return;
        conversations.remove(conv.id);
        if (state.convId === conv.id) state.convId = null;
        paintConvList();
        paintMessages();
      });
      wrap.append(item, del);
      convList.append(wrap);
    }
  }

  function ensureConversation() {
    let conv = conversations.get(state.convId);
    if (!conv) {
      conv = newConversation(modelSelect.value, sysInput.value);
      state.convId = conv.id;
    }
    return conv;
  }

  function messageNode(msg) {
    const row = el('div', { class: `msg ${msg.role}` });
    const avatar = el('div', { class: 'm-avatar', text: msg.role === 'user' ? 'تو' : 'AI' });
    const body = el('div', { class: 'msg-body' });
    const head = el('div', { class: 'msg-head' });
    head.innerHTML = `<b>${esc(msg.role === 'user' ? t('chat.you') : t('chat.assistant'))}</b><span>${fmtTime(msg.ts)}</span>${msg.model ? `<span class="pill" style="padding:1px 9px;font-size:10px">${esc(findModel(CHAT_MODELS, msg.model)?.label || msg.model)}</span>` : ''}`;

    const content = el('div', { class: 'msg-content' });
    if (msg.image) content.append(el('img', { class: 'msg-img', src: msg.image, alt: 'attachment' }));
    const textHolder = el('div', { class: 'md' });
    const reasoningHolder = el('div');

    if (msg.role === 'user') {
      textHolder.textContent = typeof msg.content === 'string' ? msg.content : '';
    } else if (msg.pending) {
      textHolder.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    } else {
      if (msg.reasoning) {
        reasoningHolder.append(el('details', { class: 'reasoning' },
          el('summary', { text: 'استدلال مدل', style: { cursor: 'pointer', fontWeight: 700 } }),
          el('div', { text: msg.reasoning, style: { marginTop: '6px' } })));
      }
      textHolder.innerHTML = renderMarkdown(msg.content || '');
    }

    content.append(reasoningHolder, textHolder);
    body.append(head, content);

    if (!msg.pending && msg.content) {
      const actions = el('div', { class: 'msg-actions' });
      const copyBtn = el('button', { class: 'icon-btn', type: 'button', title: t('chat.copy') });
      copyBtn.innerHTML = icon('copy');
      copyBtn.addEventListener('click', async () => {
        const ok = await copyText(msg.role === 'assistant' ? stripMarkdown(msg.content) : msg.content);
        toast(ok ? t('common.copy') : t('common.failed'), ok ? 'success' : 'error', 1500);
      });
      actions.append(copyBtn);
      if (msg.role === 'assistant') {
        const regen = el('button', { class: 'icon-btn', type: 'button', title: t('chat.regenerate') });
        regen.innerHTML = icon('refresh');
        regen.addEventListener('click', () => regenerate());
        actions.append(regen);
      }
      body.append(actions);
    }

    row.append(avatar, body);
    row._textHolder = textHolder;
    row._reasoningHolder = reasoningHolder;
    return row;
  }

  function paintMessages() {
    scroll.innerHTML = '';
    const conv = conversations.get(state.convId);
    if (!conv || !conv.messages.length) {
      const empty = el('div', { style: { maxWidth: '640px', margin: '6vh auto 0' } });
      empty.innerHTML = emptyState('spark', t('chat.empty.title'), t('chat.empty.hint'));
      const chips = promptChips(QUICK_PROMPTS.chat, (p) => {
        textarea.value = p;
        autoResize(textarea);
        textarea.focus();
      });
      chips.style.justifyContent = 'center';
      chips.style.marginTop = '18px';
      empty.append(chips);
      scroll.append(empty);
      return;
    }
    for (const msg of conv.messages) scroll.append(messageNode(msg));
    scroll.scrollTop = scroll.scrollHeight;
  }

  function buildPayload(conv) {
    const payload = [];
    const sys = (conv.systemPrompt || '').trim();
    if (sys) payload.push({ role: 'system', content: sys });
    for (const msg of conv.messages) {
      if (msg.pending || msg.error) continue;
      if (msg.role === 'user' && msg.image) {
        // Keep history as text; the actual attachment is supplied on the current
        // turn through Puter's documented media argument (data URIs work there).
        payload.push({ role: 'user', content: msg.content || 'این تصویر رو بررسی کن.' });
      } else {
        payload.push({ role: msg.role, content: msg.content });
      }
    }
    return payload;
  }

  async function send() {
    const text = textarea.value.trim();
    if ((!text && !state.attachment) || state.streaming) return;
    const conv = ensureConversation();
    const model = modelSelect.value;

    const userMsg = { role: 'user', content: text, image: state.attachment?.dataUrl || null };
    appendMessage(conv.id, userMsg);
    appendMessage(conv.id, { role: 'assistant', content: '', model, pending: true });
    textarea.value = '';
    autoResize(textarea);
    const attachment = state.attachment;
    state.attachment = null;
    fileInput.value = '';
    paintAttachment();
    paintConvList();
    paintMessages();

    state.streaming = true;
    sendBtn.hidden = true;
    stopBtn.hidden = false;
    state.abort = new AbortController();

    const started = Date.now();
    let streamed = { text: '', reasoning: '' };
    const temp = Number(settings.get('temperature'));

    try {
      const resolved = await resolveChatModel(model);
      const useModel = resolved.model;
      if (resolved.replaced) {
        toast(`مدل «${model}» در دسترس نبود؛ با «${useModel}» ادامه می‌دم.`, 'warn', 5000);
      }
      const options = {
        model: useModel,
        stream: settings.get('stream') !== false,
        ...(Number.isFinite(temp) ? { temperature: temp } : {}),
      };
      const effort = settings.get('reasoningEffort');
      if (effort) options.reasoning_effort = effort;

      const payload = buildPayload(conversations.get(conv.id));
      // Puter's messages array accepts OpenAI-style multimodal content parts.
      // The data-URI rides along as image_url (also matches the SDK's AIMessageContent type).
      if (attachment) {
        const lastUser = [...payload].reverse().find((m) => m.role === 'user');
        if (lastUser) {
          lastUser.content = [
            { type: 'text', text: text || 'این تصویر رو دقیق بررسی کن.' },
            { type: 'image_url', image_url: { url: attachment.dataUrl } },
          ];
        }
      }

      const result = await chat(payload, options, {
        signal: state.abort.signal,
        onDelta: ({ text: partial, reasoning }) => {
          streamed = { text: partial, reasoning };
          const node = scroll.lastElementChild;
          if (!node?._textHolder) return;
          if (reasoning && node._reasoningHolder && !node._reasoningHolder.firstChild) {
            node._reasoningHolder.innerHTML = '';
            node._reasoningHolder.append(el('details', { class: 'reasoning', open: true },
              el('summary', { text: 'در حال فکر کردن…', style: { cursor: 'pointer', fontWeight: 700 } }),
              el('div', { class: 'r-text', style: { marginTop: '6px' }, text: reasoning })));
          } else if (reasoning) {
            const r = node._reasoningHolder.querySelector('.r-text');
            if (r) r.textContent = reasoning;
          }
          if (partial) {
            node._textHolder.innerHTML = renderMarkdown(partial);
            scroll.scrollTop = scroll.scrollHeight;
          }
        },
        onUsage: (u) => {
          const input = u?.inputTokens ?? u?.input_tokens ?? u?.prompt_tokens;
          const output = u?.outputTokens ?? u?.output_tokens ?? u?.completion_tokens;
          if (input) session.tokensIn += Number(input);
          if (output) session.tokensOut += Number(output);
          paintUsage(input, output, started);
        },
      });

      const finalText = result.text || streamed.text;
      if (!finalText) throw new Error('پاسخ خالی از مدل برگشت.');
      const inTok = result.usage?.inputTokens ?? result.usage?.input_tokens ?? estimateTokens(JSON.stringify(payload));
      const outTok = result.usage?.outputTokens ?? result.usage?.output_tokens ?? estimateTokens(finalText);
      // A streaming usage chunk may already have credited these tokens; only
      // fall back to estimates when the provider did not report usage.
      if (!result.usage) {
        session.tokensIn += Number(inTok) || 0;
        session.tokensOut += Number(outTok) || 0;
      }
      usage.bump(1);
      session.chats += 1;

      patchMessage(conv.id, conversations.get(conv.id).messages.at(-1).id, {
        content: finalText,
        reasoning: result.reasoning || streamed.reasoning || '',
        pending: false,
        model: useModel,
        tokens: { in: inTok, out: outTok },
      });
      paintUsage(inTok, outTok, started);
      paintMessages();
    } catch (err) {
      const isAbort = err?.name === 'AbortError' || /abort/i.test(String(err?.message));
      const info = normalizeError(err);
      const last = conversations.get(conv.id)?.messages?.at(-1);
      if (last?.pending) {
        patchMessage(conv.id, last.id, {
          pending: false,
          error: true,
          content: isAbort
            ? (streamed.text || '⏹ تولید متوقف شد.')
            : `⚠️ **${t('common.failed')}**\n\n${info.message}\n\n\`${info.code}\``,
          reasoning: streamed.reasoning || '',
        });
      }
      if (!isAbort) toast(info.message, 'error', 6000);
      paintMessages();
    } finally {
      state.streaming = false;
      state.abort = null;
      sendBtn.hidden = false;
      stopBtn.hidden = true;
      paintConvList();
    }
  }

  function paintUsage(input, output, started) {
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    usageLine.textContent = input || output
      ? `${fmtNumSafe(input || 0)} توکن ورودی · ${fmtNumSafe(output || 0)} توکن خروجی · ${secs}s`
      : '';
  }

  async function regenerate() {
    if (state.streaming) return;
    const conv = conversations.get(state.convId);
    if (!conv) return;
    const messages = [...conv.messages];
    while (messages.length && messages.at(-1).role === 'assistant') messages.pop();
    if (!messages.length) return;
    conversations.update(conv.id, { messages });
    const pending = { role: 'assistant', content: '', model: modelSelect.value, pending: true };
    appendMessage(conv.id, pending);
    paintMessages();
    state.streaming = true;
    sendBtn.hidden = true;
    stopBtn.hidden = false;
    state.abort = new AbortController();
    const started = Date.now();
    const streamed = { text: '', reasoning: '' };
    try {
      // buildPayload skips the pending placeholder, so the model sees history
      // ending with the user turn it must answer.
      const payload = buildPayload(conversations.get(conv.id));
      const resolved = await resolveChatModel(modelSelect.value);
      if (resolved.replaced) toast(`با مدل موجود «${resolved.model}» ادامه می‌دم.`, 'warn', 4000);
      const result = await chat(payload, { model: resolved.model, stream: settings.get('stream') !== false },
        signal: state.abort.signal,
        onDelta: ({ text, reasoning }) => {
          streamed.text = text;
          streamed.reasoning = reasoning;
          const node = scroll.lastElementChild;
          if (node?._textHolder) node._textHolder.innerHTML = renderMarkdown(text);
          if (reasoning && node?._reasoningHolder) {
            node._reasoningHolder.innerHTML = `<details class="reasoning"><summary style="cursor:pointer;font-weight:700">استدلال مدل</summary><div style="margin-top:6px">${esc(reasoning)}</div></details>`;
          }
          scroll.scrollTop = scroll.scrollHeight;
        },
      });
      const finalText = result.text || streamed.text;
      patchMessage(conv.id, conversations.get(conv.id).messages.at(-1).id, {
        content: finalText, reasoning: result.reasoning || streamed.reasoning || '', pending: false, model: resolved.model,
      });
    } catch (err) {
      const info = normalizeError(err);
      const last = conversations.get(conv.id)?.messages?.at(-1);
      if (last?.pending) patchMessage(conv.id, last.id, { pending: false, error: true, content: `⚠️ ${info.message}` });
      if (err?.name !== 'AbortError') toast(info.message, 'error');
    } finally {
      state.streaming = false;
      sendBtn.hidden = false;
      stopBtn.hidden = true;
      paintMessages();
      paintConvList();
    }
    paintUsage(0, 0, started);
  }

  function exportConversation() {
    const conv = conversations.get(state.convId);
    if (!conv || !conv.messages.length) return toast(t('common.empty'), 'info');
    const lines = [`# ${conv.title}`, '', `model: ${conv.model}`, `date: ${new Date(conv.createdAt).toISOString()}`, ''];
    for (const msg of conv.messages) {
      lines.push(`## ${msg.role === 'user' ? 'User' : 'Assistant'}`, '', msg.content || '', '');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `apijoon-${conv.id}.md` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    toast(t('chat.export'), 'success', 1800);
  }

  sendBtn.addEventListener('click', send);
  textarea.addEventListener('input', () => autoResize(textarea));
  textarea.addEventListener('keydown', (e) => {
    const sendOnEnter = settings.get('sendOnEnter') !== false;
    if (e.key === 'Enter' && !e.shiftKey && sendOnEnter) {
      e.preventDefault();
      send();
    }
  });

  // Delegated code-block copy buttons.
  scroll.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-code]');
    if (!btn) return;
    const code = btn.closest('.codeblock')?.querySelector('code')?.innerText || '';
    const ok = await copyText(code);
    const label = btn.querySelector('span');
    if (label) {
      const old = label.textContent;
      label.textContent = ok ? 'کپی شد ✓' : 'خطا';
      setTimeout(() => { label.textContent = old; }, 1600);
    }
  });

  if (!state.convId || !conversations.get(state.convId)) {
    state.convId = conversations.all()[0]?.id || null;
  }
  paintConvList();
  paintMessages();
  setTimeout(() => textarea.focus(), 50);
  return root;
}

const fmtNumSafe = (n) => new Intl.NumberFormat('fa-IR').format(Math.round(Number(n) || 0));