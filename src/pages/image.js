import { el, icon, esc, toast, downloadFile, fileToDataURL, fmtDate, emptyState, setBusy } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { txt2img, normalizeError } from '../core/puter.js';
import { addMedia, gallery } from '../core/repo.js';
import { saveMedia, resolveMediaURL, deleteMedia } from '../core/media.js';
import { session } from '../core/store.js';
import { IMAGE_MODELS, IMAGE_RATIOS, QUICK_PROMPTS, findModel } from '../data/catalog.js';
import { dropZone, promptChips, errorBox, sectionHead, toggle } from '../components/ui.js';

export function renderImage() {
  const root = el('div', { class: 'two-col' });
  const controls = el('div', { class: 'card sticky-col' });
  const output = el('div', { class: 'grid', style: { gap: '16px' } });

  let reference = null;
  let busy = false;

  controls.innerHTML = `<div class="card-head">${icon('image')}<h3>${esc(t('image.title'))}</h3></div>`;

  const promptField = el('div', { class: 'field' });
  promptField.innerHTML = `<label class="label">${esc(t('image.prompt'))}</label>`;
  const promptArea = el('textarea', { class: 'textarea', rows: 4, placeholder: t('image.prompt.ph'), style: { minHeight: '110px' } });
  promptField.append(promptArea);
  controls.append(promptField);

  const chips = promptChips(QUICK_PROMPTS.image, (p) => {
    promptArea.value = p;
    promptArea.focus();
  });
  chips.style.marginBottom = '16px';
  controls.append(chips);

  const modelField = el('div', { class: 'field' });
  modelField.innerHTML = `<label class="label">${esc(t('image.model'))}</label>`;
  const modelSelect = el('select', { class: 'select' });
  const groups = new Map();
  for (const m of IMAGE_MODELS) {
    if (!groups.has(m.vendor)) groups.set(m.vendor, []);
    groups.get(m.vendor).push(m);
  }
  for (const [vendor, models] of groups) {
    const og = el('optgroup', { label: vendor });
    for (const m of models) og.append(el('option', { value: m.id, selected: m.id === settings.get('imageModel'), text: m.label }));
    modelSelect.append(og);
  }
  if (!IMAGE_MODELS.some((m) => m.id === settings.get('imageModel'))) {
    modelSelect.append(el('option', { value: settings.get('imageModel'), selected: true, text: settings.get('imageModel') }));
  }
  modelSelect.addEventListener('change', () => {
    settings.set('imageModel', modelSelect.value);
    paintModelOptions();
  });
  modelField.append(modelSelect);
  controls.append(modelField);

  const ratioField = el('div', { class: 'field' });
  ratioField.innerHTML = `<label class="label">${esc(t('image.ratio'))}</label>`;
  const ratioSeg = el('div', { class: 'chip-row' });
  let currentRatio = '1:1';
  for (const r of IMAGE_RATIOS) {
    const b = el('button', { class: `chip ${r.id === currentRatio ? 'active' : ''}`, type: 'button', text: `${r.label} · ${r.id}` });
    b.addEventListener('click', () => {
      currentRatio = r.id;
      ratioSeg.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
      b.classList.add('active');
    });
    ratioSeg.append(b);
  }
  ratioField.append(ratioSeg);
  controls.append(ratioField);

  const qualityField = el('div', { class: 'field' });
  qualityField.innerHTML = `<label class="label">${esc(t('image.quality'))}</label>`;
  const qualitySelect = el('select', { class: 'select' });
  qualityField.append(qualitySelect);
  controls.append(qualityField);

  function paintModelOptions() {
    const m = findModel(IMAGE_MODELS, modelSelect.value);
    qualitySelect.innerHTML = '';
    const list = m?.quality || [];
    qualityField.style.display = list.length ? '' : 'none';
    for (const q of list) qualitySelect.append(el('option', { value: q, text: q }));
    ratioField.style.display = m?.ratio === false ? 'none' : '';
  }

  const refField = el('div', { class: 'field' });
  refField.innerHTML = `<label class="label">${esc(t('image.input'))}</label>`;
  const refDrop = dropZone({
    accept: 'image/*',
    label: t('image.input'),
    hint: 'PNG / JPG / WebP — حداکثر ۸ مگابایت',
    onFile: async (file) => {
      if (file.size > 8 * 1024 * 1024) {
        toast('حجم تصویر باید کمتر از ۸ مگابایت باشه.', 'warn');
        refDrop.reset();
        return;
      }
      reference = await fileToDataURL(file);
    },
    onClear: () => { reference = null; },
  });
  refField.append(refDrop);
  controls.append(refField);

  const testToggle = toggle({
    checked: settings.get('testMode'),
    label: t('image.testMode'),
    onChange: (v) => settings.set('testMode', v),
  });
  testToggle.style.marginBottom = '14px';
  controls.append(testToggle);

  const genBtn = el('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button' });
  genBtn.innerHTML = `${icon('spark')}${esc(t('image.generate'))}`;
  controls.append(genBtn);
  controls.append(el('p', { class: 'hint', text: 'هر تولید با اعتبار حساب Puter خودت انجام می‌شه؛ هیچ کلیدی از سمت ما مصرف نمی‌شه.', style: { marginTop: '10px' } }));

  output.append(el('div', { class: 'card' }, el('div', { class: 'card-head' }, el('h3', { text: t('image.history') }))));
  const grid = el('div', { class: 'media-grid' });
  const empty = el('div', { class: 'card' });
  empty.innerHTML = emptyState('image', t('image.empty.title'), t('image.empty.hint'));
  output.append(empty, grid);

  function paintGallery() {
    grid.innerHTML = '';
    const items = gallery.all().filter((x) => x.kind === 'image');
    empty.style.display = items.length ? 'none' : '';
    for (const item of items) grid.append(mediaCard(item));
  }

  function mediaCard(item) {
    const card = el('div', { class: 'media-card' });
    const thumb = el('div', { class: 'thumb' });
    const img = el('img', { alt: esc(item.prompt), loading: 'lazy' });
    thumb.append(img, el('span', { class: 'badge-model', text: findModel(IMAGE_MODELS, item.model)?.label || item.model }));
    let resolvedURL = '';
    resolveMediaURL(item).then((url) => {
      resolvedURL = url;
      if (url) img.src = url;
    });
    const meta = el('div', { class: 'meta' });
    meta.innerHTML = `<p>${esc(item.prompt)}</p><small>${fmtDate(item.createdAt)}</small>`;
    const actions = el('div', { class: 'media-actions' });
    const dl = el('button', { class: 'btn', type: 'button' });
    dl.innerHTML = `${icon('download')}<span>${esc(t('image.download'))}</span>`;
    dl.addEventListener('click', async () => {
      setBusy(dl, true, '…');
      try {
        await downloadFile(resolvedURL || (await resolveMediaURL(item)), `apijoon-image-${item.id}`);
      } catch (err) {
        if (item.url) window.open(item.url, '_blank', 'noopener');
        toast('دانلود مستقیم ممکن نشد؛ لینک در تب جدید باز می‌شه.', 'warn');
      } finally {
        setBusy(dl, false);
      }
    });
    const useRef = el('button', { class: 'btn', type: 'button', title: t('image.useAsRef') });
    useRef.innerHTML = icon('paperclip');
    useRef.addEventListener('click', async () => {
      refDrop.reset();
      reference = resolvedURL || (await resolveMediaURL(item));
      refDrop.querySelector('b').textContent = 'از گالری انتخاب شد ✓';
      toast(t('image.useAsRef'), 'success', 1800);
    });
    const del = el('button', { class: 'btn', type: 'button', title: t('common.delete') });
    del.innerHTML = icon('trash');
    del.addEventListener('click', async () => {
      await deleteMedia(item);
      paintGallery();
    });
    actions.append(dl, useRef, del);
    meta.append(actions);
    card.append(thumb, meta);
    return card;
  }

  genBtn.addEventListener('click', async () => {
    const prompt = promptArea.value.trim();
    if (!prompt) return toast('اول توصیف تصویر رو بنویس.', 'warn');
    if (busy) return;
    busy = true;
    setBusy(genBtn, true, t('image.generating'));
    const holder = el('div', { class: 'card' });
    holder.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><span class="spinner"></span><div><b>${esc(t('image.generating'))}</b><div class="hint">${esc(findModel(IMAGE_MODELS, modelSelect.value)?.label || modelSelect.value)}</div></div></div>`;
    output.insertBefore(holder, grid);
    try {
      const model = findModel(IMAGE_MODELS, modelSelect.value);
      const opts = { model: modelSelect.value, test_mode: Boolean(settings.get('testMode')) };
      const ratio = IMAGE_RATIOS.find((r) => r.id === currentRatio);
      if (ratio && model?.ratio !== false) opts.ratio = { w: ratio.w, h: ratio.h };
      if (model?.quality?.length) opts.quality = qualitySelect.value || model.quality[0];
      if (reference) opts.input_image = reference;
      const url = await txt2img(prompt, opts);
      await saveMedia({
        kind: 'image', url, prompt, model: modelSelect.value,
        meta: { ratio: currentRatio, quality: qualitySelect.value || null, test: Boolean(settings.get('testMode')) },
      });
      session.images += 1;
      if (settings.get('testMode')) toast(t('common.demo'), 'warn');
      else toast('تصویر ساخته شد 🎨', 'success');
      paintGallery();
    } catch (err) {
      const info = normalizeError(err);
      output.insertBefore(errorBox(info), grid);
      toast(info.message, 'error', 6500);
    } finally {
      holder.remove();
      busy = false;
      setBusy(genBtn, false);
    }
  });

  paintModelOptions();
  paintGallery();
  root.append(controls, output);
  return root;
}