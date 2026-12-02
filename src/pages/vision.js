import { el, icon, esc, toast, fileToDataURL, setBusy, copyText } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { chat, img2txt, normalizeError } from '../core/puter.js';
import { session } from '../core/store.js';
import { VISION_MODELS, QUICK_PROMPTS } from '../data/catalog.js';
import { dropZone, promptChips } from '../components/ui.js';
import { renderMarkdown } from '../core/markdown.js';

export function renderVision() {
  const root = el('div', { class: 'grid', style: { gap: '18px' } });
  let mode = 'vision';
  let imageData = null;
  let busy = false;

  const tabs = el('div', { class: 'tabs' });
  const vTab = el('button', { class: 'tab active', type: 'button', text: t('vision.tab.chat') });
  const oTab = el('button', { class: 'tab', type: 'button', text: t('vision.tab.ocr') });
  tabs.append(vTab, oTab);
  root.append(tabs);

  const body = el('div', { class: 'two-col' });
  const controls = el('div', { class: 'card sticky-col' });
  const output = el('div', { class: 'card' });
  output.innerHTML = `<div class="card-head">${icon('eye')}<h3>${esc(t('vision.result'))}</h3><div class="spacer"></div>
    <button class="btn btn-sm btn-ghost" type="button" data-copy>${'<svg class="ico"><use href="#i-copy"/></svg>'}${esc(t('chat.copy'))}</button></div>
    <div class="result-box md" data-result>${esc(t('common.empty'))}</div>`;

  const drop = dropZone({
    accept: 'image/*',
    label: t('vision.drop'),
    hint: 'PNG / JPG / WebP — حداکثر ۱۰ مگابایت',
    onFile: async (file) => {
      if (file.size > 10 * 1024 * 1024) {
        toast('حجم تصویر باید کمتر از ۱۰ مگابایت باشه.', 'warn');
        drop.reset();
        return;
      }
      imageData = await fileToDataURL(file);
    },
    onClear: () => { imageData = null; },
  });
  controls.append(drop);
  controls.append(el('div', { style: { height: '14px' } }));

  const modelField = el('div', { class: 'field' });
  modelField.innerHTML = `<label class="label">${esc(t('chat.model'))}</label>`;
  const modelSelect = el('select', { class: 'select' });
  for (const m of VISION_MODELS) modelSelect.append(el('option', { value: m.id, text: `${m.label} · ${m.vendor}` }));
  modelField.append(modelSelect);
  controls.append(modelField);

  const askField = el('div', { class: 'field' });
  askField.innerHTML = `<label class="label">${esc(t('vision.ask'))}</label>`;
  const askArea = el('textarea', { class: 'textarea', rows: 3, placeholder: t('vision.ask.ph') });
  askField.append(askArea);
  controls.append(askField);
  controls.append(promptChips(QUICK_PROMPTS.vision, (p) => { askArea.value = p; askArea.focus(); }));
  controls.append(el('div', { style: { height: '14px' } }));

  const runBtn = el('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button' });
  runBtn.innerHTML = `${icon('spark')}${esc(t('vision.run'))}`;
  controls.append(runBtn);

  const ocrNote = el('p', { class: 'hint', text: 'OCR با AWS Textract / Mistral OCR انجام می‌شه و برای اسناد چندصفحه‌ای هم مناسبه.', style: { marginTop: '10px', display: 'none' } });
  controls.append(ocrNote);

  vTab.addEventListener('click', () => {
    mode = 'vision';
    vTab.classList.add('active'); oTab.classList.remove('active');
    modelField.style.display = ''; askField.style.display = ''; ocrNote.style.display = 'none';
    runBtn.innerHTML = `${icon('spark')}${esc(t('vision.run'))}`;
  });
  oTab.addEventListener('click', () => {
    mode = 'ocr';
    oTab.classList.add('active'); vTab.classList.remove('active');
    modelField.style.display = 'none'; askField.style.display = 'none'; ocrNote.style.display = '';
    runBtn.innerHTML = `${icon('eye')}${esc(t('vision.ocrRun'))}`;
  });

  runBtn.addEventListener('click', async () => {
    if (!imageData) return toast('اول یه تصویر انتخاب کن.', 'warn');
    if (busy) return;
    busy = true;
    setBusy(runBtn, true, mode === 'ocr' ? 'در حال استخراج متن…' : 'در حال تحلیل…');
    const box = output.querySelector('[data-result]');
    box.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    try {
      if (mode === 'ocr') {
        const text = await img2txt(imageData, { testMode: Boolean(settings.get('testMode')) });
        box.textContent = text || t('common.empty');
        session.ocr += 1;
      } else {
        const question = askArea.value.trim() || 'این تصویر رو کامل و دقیق توصیف کن.';
        const result = await chat([
          {
            role: 'user',
            content: [
              { type: 'text', text: question },
              { type: 'image_url', image_url: { url: imageData } },
            ],
          },
        ], { model: modelSelect.value, stream: false });
        box.innerHTML = renderMarkdown(result.text || t('common.empty'));
      }
      toast('انجام شد ✅', 'success', 1800);
    } catch (err) {
      const info = normalizeError(err);
      box.textContent = `⚠️ ${info.message}`;
      toast(info.message, 'error', 6500);
    } finally {
      busy = false;
      setBusy(runBtn, false);
    }
  });

  output.querySelector('[data-copy]').addEventListener('click', async () => {
    const text = output.querySelector('[data-result]').innerText;
    const ok = await copyText(text);
    toast(ok ? t('common.copy') : t('common.failed'), ok ? 'success' : 'error', 1500);
  });

  body.append(controls, output);
  root.append(body);
  return root;
}