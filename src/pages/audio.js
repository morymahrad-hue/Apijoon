import { el, icon, esc, toast, downloadFile, fmtDate, fmtClock, setBusy } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { txt2speech, speech2txt, normalizeError } from '../core/puter.js';
import { audioHistory } from '../core/repo.js';
import { saveMedia, resolveMediaURL, deleteMedia } from '../core/media.js';
import { session } from '../core/store.js';
import { TTS_MODELS, STT_MODELS, QUICK_PROMPTS } from '../data/catalog.js';
import { dropZone, promptChips, errorBox } from '../components/ui.js';

const TTS_LANGS = [
  ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['fa-IR', 'فارسی'], ['ar-XA', 'العربیة'],
  ['tr-TR', 'Türkçe'], ['de-DE', 'Deutsch'], ['fr-FR', 'Français'], ['es-ES', 'Español'],
  ['it-IT', 'Italiano'], ['pt-BR', 'Português'], ['ru-RU', 'Русский'], ['hi-IN', 'हिन्दी'],
  ['ja-JP', '日本語'], ['ko-KR', '한국어'], ['cmn-CN', '中文'],
];

export function renderAudio() {
  const root = el('div', { class: 'grid', style: { gap: '18px' } });
  let tab = 'tts';

  const tabs = el('div', { class: 'tabs' });
  const ttsTab = el('button', { class: 'tab active', type: 'button', text: t('audio.tab.tts') });
  const sttTab = el('button', { class: 'tab', type: 'button', text: t('audio.tab.stt') });
  tabs.append(ttsTab, sttTab);
  root.append(tabs);

  const ttsView = buildTTS();
  const sttView = buildSTT();
  sttView.style.display = 'none';
  root.append(ttsView, sttView);

  ttsTab.addEventListener('click', () => {
    tab = 'tts';
    ttsTab.classList.add('active'); sttTab.classList.remove('active');
    ttsView.style.display = ''; sttView.style.display = 'none';
  });
  sttTab.addEventListener('click', () => {
    tab = 'stt';
    sttTab.classList.add('active'); ttsTab.classList.remove('active');
    sttView.style.display = ''; ttsView.style.display = 'none';
  });
  return root;
}

function buildTTS() {
  const wrap = el('div', { class: 'two-col' });
  const controls = el('div', { class: 'card sticky-col' });
  const output = el('div', { class: 'grid', style: { gap: '12px', alignContent: 'start' } });

  controls.innerHTML = `<div class="card-head">${icon('audio')}<h3>${esc(t('audio.tab.tts'))}</h3></div>`;
  const textField = el('div', { class: 'field' });
  textField.innerHTML = `<label class="label">${esc(t('audio.text'))}</label>`;
  const textArea = el('textarea', { class: 'textarea', rows: 5, placeholder: t('audio.text.ph'), maxlength: 3000 });
  textField.append(textArea);
  controls.append(textField);
  controls.append(promptChips(QUICK_PROMPTS.audio, (p) => { textArea.value = p; textArea.focus(); }));
  controls.append(el('div', { style: { height: '14px' } }));

  const row = el('div', { class: 'row' });
  const provField = el('div', { class: 'field', style: { marginBottom: 0 } });
  provField.innerHTML = `<label class="label">${esc(t('audio.provider'))}</label>`;
  const provSelect = el('select', { class: 'select' });
  for (const m of TTS_MODELS) provSelect.append(el('option', { value: m.id, text: m.label }));
  provField.append(provSelect);

  const voiceField = el('div', { class: 'field', style: { marginBottom: 0 } });
  voiceField.innerHTML = `<label class="label">${esc(t('audio.voice'))}</label>`;
  const voiceSelect = el('select', { class: 'select', dir: 'ltr' });
  voiceField.append(voiceSelect);
  row.append(provField, voiceField);
  controls.append(row);

  const langField = el('div', { class: 'field' });
  langField.innerHTML = `<label class="label">${esc(t('audio.language'))}</label>`;
  const langSelect = el('select', { class: 'select' });
  for (const [code, label] of TTS_LANGS) langSelect.append(el('option', { value: code, selected: code === 'en-US', text: label }));
  langField.append(langSelect);
  controls.append(langField);

  const instField = el('div', { class: 'field' });
  instField.innerHTML = `<label class="label">${esc(t('audio.instructions'))}</label>`;
  const instInput = el('input', { class: 'input', placeholder: 'مثلاً: با لحنی شاد و پرانرژی و سرعت متوسط' });
  instField.append(instInput);
  controls.append(instField);

  const testToggle = el('label', { class: 'check', style: { marginBottom: '14px' } });
  const testInput = el('input', { type: 'checkbox', checked: settings.get('testMode') });
  testInput.addEventListener('change', () => settings.set('testMode', testInput.checked));
  testToggle.append(testInput, el('span', { text: t('audio.testMode') }));
  controls.append(testToggle);

  const speakBtn = el('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button' });
  speakBtn.innerHTML = `${icon('play')}${esc(t('audio.speak'))}`;
  controls.append(speakBtn);
  controls.append(el('p', { class: 'hint', text: 'برای زبان فارسی، صدای Polly (Hala/Zeina عربی‌اند) یا ElevenLabs/OpenAI/Gemini معمولاً طبیعی‌ترن. برای فارسی از Gemini یا OpenAI TTS استفاده کن.', style: { marginTop: '10px' } }));

  const head = el('div', { class: 'card' });
  head.innerHTML = `<div class="card-head">${icon('audio')}<h3>${esc(t('audio.title'))}</h3><div class="spacer"></div><span class="pill">${TTS_MODELS.length} موتور</span></div>`;
  output.append(head);
  const list = el('div', { class: 'grid', style: { gap: '12px' } });
  output.append(list);
  const empty = el('div', { class: 'card' });
  empty.innerHTML = `<div class="empty"><div class="empty-ico">${icon('audio')}</div><h3>${esc(t('audio.empty'))}</h3></div>`;
  output.append(empty);

  function paintVoices() {
    const model = TTS_MODELS.find((m) => m.id === provSelect.value) || TTS_MODELS[0];
    voiceSelect.innerHTML = '';
    for (const v of model.voices) voiceSelect.append(el('option', { value: v, text: v }));
    instField.style.display = ['openai', 'gemini'].includes(model.id) ? '' : 'none';
  }
  provSelect.addEventListener('change', paintVoices);
  paintVoices();

  function paintList() {
    list.innerHTML = '';
    const items = audioHistory.all().filter((x) => x.kind === 'tts');
    empty.style.display = items.length ? 'none' : '';
    for (const item of items) {
      const box = el('div', { class: 'audio-item' });
      box.innerHTML = `<div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
          <b style="font-size:12.5px">${esc(item.meta?.provider || '')} · ${esc(item.meta?.voice || '')}</b>
          <small style="color:var(--faint)">${fmtDate(item.createdAt)}</small></div>
        <audio controls preload="metadata"></audio>
        <p>${esc(item.prompt)}</p>`;
      const audioEl = box.querySelector('audio');
      let resolvedURL = '';
      resolveMediaURL(item).then((url) => {
        resolvedURL = url;
        if (url) audioEl.src = url;
      });
      const actions = el('div', { class: 'media-actions' });
      const dl = el('button', { class: 'btn btn-sm', type: 'button' });
      dl.innerHTML = `${icon('download')}<span>${esc(t('image.download'))}</span>`;
      dl.addEventListener('click', async () => {
        try {
          await downloadFile(resolvedURL || (await resolveMediaURL(item)), `apijoon-tts-${item.id}`);
        } catch {
          if (item.url) window.open(item.url, '_blank', 'noopener');
        }
      });
      const del = el('button', { class: 'btn btn-sm', type: 'button' });
      del.innerHTML = icon('trash');
      del.addEventListener('click', async () => {
        await deleteMedia(item, audioHistory);
        paintList();
      });
      actions.append(dl, del);
      box.append(actions);
      list.append(box);
    }
  }

  speakBtn.addEventListener('click', async () => {
    const text = textArea.value.trim();
    if (!text) return toast('اول متنی بنویس.', 'warn');
    const provider = provSelect.value;
    const voice = voiceSelect.value;
    setBusy(speakBtn, true, 'در حال تولید صدا…');
    try {
      const opts = {
        provider,
        voice,
        language: langSelect.value,
        test_mode: Boolean(settings.get('testMode')),
      };
      if (instInput.value.trim()) opts.instructions = instInput.value.trim();
      const audioEl = await txt2speech(text, opts);
      const url = audioEl?.src || String(audioEl);
      await saveMedia({
        kind: 'tts',
        url,
        prompt: text,
        model: provider,
        collection: audioHistory,
        meta: { provider, voice, language: langSelect.value },
      });
      session.tts += 1;
      paintList();
      try { await audioEl.play?.(); } catch { /* autoplay blocked; controls available */ }
      toast(settings.get('testMode') ? t('common.demo') : 'صدا آماده شد 🔊', settings.get('testMode') ? 'warn' : 'success');
    } catch (err) {
      const info = normalizeError(err);
      output.insertBefore(errorBox(info), list);
      toast(info.message, 'error', 6500);
    } finally {
      setBusy(speakBtn, false);
    }
  });

  paintList();
  wrap.append(controls, output);
  return wrap;
}

function buildSTT() {
  const wrap = el('div', { class: 'two-col' });
  const controls = el('div', { class: 'card sticky-col' });
  const output = el('div', { class: 'grid', style: { gap: '12px', alignContent: 'start' } });

  controls.innerHTML = `<div class="card-head">${icon('mic')}<h3>${esc(t('audio.tab.stt'))}</h3></div>`;
  let file = null;
  let busy = false;

  const drop = dropZone({
    accept: 'audio/*,video/*',
    label: t('audio.drop'),
    hint: 'MP3, WAV, M4A, WEBM, MP4 — حداکثر ۲۵ مگابایت',
    preview: false,
    onFile: (f) => {
      if (f.size > 25 * 1024 * 1024) {
        toast('حجم فایل باید کمتر از ۲۵ مگابایت باشه.', 'warn');
        drop.reset();
        return;
      }
      file = f;
    },
    onClear: () => { file = null; },
  });
  controls.append(drop);
  controls.append(el('div', { style: { height: '14px' } }));

  const modelField = el('div', { class: 'field' });
  modelField.innerHTML = `<label class="label">موتور رونویسی</label>`;
  const modelSelect = el('select', { class: 'select' });
  for (const m of STT_MODELS) modelSelect.append(el('option', { value: m.id, text: m.label }));
  modelField.append(modelSelect);
  controls.append(modelField);

  const langField = el('div', { class: 'field' });
  langField.innerHTML = `<label class="label">${esc(t('audio.language'))} (اختیاری)</label>`;
  const langInput = el('input', { class: 'input', dir: 'ltr', placeholder: 'fa / en / auto' });
  langField.append(langInput);
  controls.append(langField);

  const goBtn = el('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button' });
  goBtn.innerHTML = `${icon('mic')}${esc(t('audio.transcribe'))}`;
  controls.append(goBtn);

  const resultCard = el('div', { class: 'card' });
  resultCard.innerHTML = `<div class="card-head">${icon('chat')}<h3>${esc(t('audio.transcript'))}</h3><div class="spacer"></div>
    <button class="btn btn-sm btn-ghost" type="button" data-copy>${iconCopy()}${esc(t('chat.copy'))}</button></div>
    <div class="result-box" data-result>${esc(t('common.empty'))}</div>`;
  output.append(resultCard);

  goBtn.addEventListener('click', async () => {
    if (!file) return toast('اول یه فایل صوتی انتخاب کن.', 'warn');
    if (busy) return;
    busy = true;
    setBusy(goBtn, true, 'در حال رونویسی…');
    const box = resultCard.querySelector('[data-result]');
    box.textContent = '…';
    try {
      const opts = { provider: modelSelect.value };
      if (langInput.value.trim() && langInput.value.trim() !== 'auto') opts.language = langInput.value.trim();
      const result = await speech2txt(file, opts);
      const text = result?.text || '';
      box.textContent = text || t('common.empty');
      session.stt += 1;
      toast('رونویسی تموم شد ✅', 'success');
    } catch (err) {
      const info = normalizeError(err);
      box.textContent = `⚠️ ${info.message}`;
      toast(info.message, 'error', 6500);
    } finally {
      busy = false;
      setBusy(goBtn, false);
    }
  });

  resultCard.querySelector('[data-copy]').addEventListener('click', async () => {
    const text = resultCard.querySelector('[data-result]').textContent;
    try {
      await navigator.clipboard.writeText(text);
      toast(t('common.copy'), 'success', 1500);
    } catch {
      toast(t('common.failed'), 'error');
    }
  });

  wrap.append(controls, output);
  return wrap;
}

const iconCopy = () => '<svg class="ico"><use href="#i-copy"/></svg>';