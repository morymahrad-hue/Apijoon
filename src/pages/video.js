import { el, icon, esc, toast, downloadFile, fileToDataURL, fmtDate, fmtClock, emptyState, setBusy } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { txt2vid, normalizeError } from '../core/puter.js';
import { gallery } from '../core/repo.js';
import { saveMedia, resolveMediaURL, deleteMedia } from '../core/media.js';
import { session } from '../core/store.js';
import { VIDEO_MODELS, QUICK_PROMPTS, findModel } from '../data/catalog.js';
import { dropZone, promptChips, errorBox, toggle } from '../components/ui.js';

export function renderVideo() {
  const root = el('div', { class: 'two-col' });
  const controls = el('div', { class: 'card sticky-col' });
  const output = el('div', { class: 'grid', style: { gap: '16px' } });

  let startFrame = null;
  let busy = false;
  let ticker = null;

  controls.innerHTML = `<div class="card-head">${icon('video')}<h3>${esc(t('video.title'))}</h3></div>`;
  const promptField = el('div', { class: 'field' });
  promptField.innerHTML = `<label class="label">${esc(t('video.prompt'))}</label>`;
  const promptArea = el('textarea', { class: 'textarea', rows: 4, placeholder: t('video.prompt.ph'), style: { minHeight: '105px' } });
  promptField.append(promptArea);
  controls.append(promptField);
  const chips = promptChips(QUICK_PROMPTS.video, (p) => { promptArea.value = p; promptArea.focus(); });
  chips.style.marginBottom = '16px';
  controls.append(chips);

  const modelField = el('div', { class: 'field' });
  modelField.innerHTML = `<label class="label">${esc(t('video.model'))}</label>`;
  const modelSelect = el('select', { class: 'select' });
  const groups = new Map();
  for (const m of VIDEO_MODELS) {
    const g = m.group || m.vendor;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(m);
  }
  for (const [group, models] of groups) {
    const og = el('optgroup', { label: group });
    for (const m of models) og.append(el('option', { value: m.id, selected: m.id === settings.get('videoModel'), text: `${m.label} · ${m.vendor}` }));
    modelSelect.append(og);
  }
  modelSelect.addEventListener('change', () => {
    settings.set('videoModel', modelSelect.value);
    paintOptions();
  });
  modelField.append(modelSelect);
  controls.append(modelField);

  const row = el('div', { class: 'row' });
  const secField = el('div', { class: 'field', style: { marginBottom: 0 } });
  secField.innerHTML = `<label class="label">${esc(t('video.seconds'))}</label>`;
  const secSelect = el('select', { class: 'select' });
  secField.append(secSelect);
  const sizeField = el('div', { class: 'field', style: { marginBottom: 0 } });
  sizeField.innerHTML = `<label class="label">${esc(t('video.size'))}</label>`;
  const sizeSelect = el('select', { class: 'select' });
  sizeField.append(sizeSelect);
  row.append(secField, sizeField);
  controls.append(row);

  const audioToggle = toggle({ checked: true, label: t('video.audio') });
  audioToggle.style.margin = '12px 0';
  const audioInput = audioToggle.querySelector('input');
  controls.append(audioToggle);

  const i2vField = el('div', { class: 'field' });
  i2vField.innerHTML = `<label class="label">${esc(t('video.i2v'))}</label>`;
  const i2vDrop = dropZone({
    accept: 'image/*',
    label: t('video.i2v'),
    hint: 'PNG / JPG — برای انیمیت کردن عکس',
    onFile: async (file) => {
      if (file.size > 8 * 1024 * 1024) {
        toast('حجم تصویر باید کمتر از ۸ مگابایت باشه.', 'warn');
        i2vDrop.reset();
        return;
      }
      startFrame = await fileToDataURL(file);
    },
    onClear: () => { startFrame = null; },
  });
  i2vField.append(i2vDrop);
  controls.append(i2vField);

  const testToggle = toggle({
    checked: settings.get('testMode'),
    label: t('image.testMode'),
    onChange: (v) => settings.set('testMode', v),
  });
  testToggle.style.marginBottom = '14px';
  controls.append(testToggle);

  const genBtn = el('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button' });
  genBtn.innerHTML = `${icon('video')}${esc(t('video.generate'))}`;
  controls.append(genBtn);
  controls.append(el('p', { class: 'hint', text: t('video.note'), style: { marginTop: '10px' } }));

  const head = el('div', { class: 'card' });
  head.innerHTML = `<div class="card-head">${icon('video')}<h3>${esc(t('video.history'))}</h3><div class="spacer"></div><span class="pill">${icon('bolt')}${esc(t('foot.powered'))}</span></div>`;
  const grid = el('div', { class: 'media-grid' });
  const empty = el('div', { class: 'card' });
  empty.innerHTML = emptyState('video', t('video.empty.title'), t('video.empty.hint'));
  output.append(head, empty, grid);

  function currentModel() {
    return findModel(VIDEO_MODELS, modelSelect.value) || VIDEO_MODELS[0];
  }

  function paintOptions() {
    const m = currentModel();
    secSelect.innerHTML = '';
    const secs = m.seconds?.length ? m.seconds : [5];
    for (const s of secs) secSelect.append(el('option', { value: s, selected: Number(s) === 5, text: `${s}s` }));
    secField.style.display = m.seconds?.length ? '' : 'none';
    sizeSelect.innerHTML = '';
    for (const s of m.sizes || ['720p']) sizeSelect.append(el('option', { value: s, text: s }));
    audioToggle.style.display = m.audio ? '' : 'none';
    i2vField.style.display = m.i2v || startFrame ? '' : 'none';
  }

  function paintGallery() {
    grid.innerHTML = '';
    const items = gallery.all().filter((x) => x.kind === 'video');
    empty.style.display = items.length ? 'none' : '';
    for (const item of items) grid.append(mediaCard(item));
  }

  function mediaCard(item) {
    const card = el('div', { class: 'media-card' });
    const thumb = el('div', { class: 'thumb' });
    const video = el('video', { controls: true, preload: 'metadata', playsInline: true });
    thumb.append(video, el('span', { class: 'badge-model', text: findModel(VIDEO_MODELS, item.model)?.label || item.model }));
    let resolvedURL = '';
    resolveMediaURL(item).then((url) => {
      resolvedURL = url;
      if (url) video.src = url;
    });
    const meta = el('div', { class: 'meta' });
    meta.innerHTML = `<p>${esc(item.prompt)}</p><small>${fmtDate(item.createdAt)}${item.meta?.seconds ? ` · ${item.meta.seconds}s` : ''}</small>`;
    const actions = el('div', { class: 'media-actions' });
    const dl = el('button', { class: 'btn', type: 'button' });
    dl.innerHTML = `${icon('download')}<span>${esc(t('image.download'))}</span>`;
    dl.addEventListener('click', async () => {
      setBusy(dl, true, '…');
      try {
        await downloadFile(resolvedURL || (await resolveMediaURL(item)), `apijoon-video-${item.id}.mp4`);
        toast('دانلود شروع شد.', 'success', 1800);
      } catch {
        if (item.url) window.open(item.url, '_blank', 'noopener');
        toast('لینک موقت ویدیو در تب جدید باز شد؛ از همون‌جا ذخیره‌ش کن.', 'warn', 6000);
      } finally {
        setBusy(dl, false);
      }
    });
    const del = el('button', { class: 'btn', type: 'button' });
    del.innerHTML = icon('trash');
    del.addEventListener('click', async () => {
      await deleteMedia(item);
      paintGallery();
    });
    actions.append(dl, del);
    meta.append(actions);
    card.append(thumb, meta);
    return card;
  }

  genBtn.addEventListener('click', async () => {
    const prompt = promptArea.value.trim();
    if (!prompt) return toast('اول توصیف ویدیو رو بنویس.', 'warn');
    if (busy) return;
    busy = true;
    const m = currentModel();
    const started = Date.now();
    const holder = el('div', { class: 'card' });
    holder.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><span class="spinner"></span>
      <div style="flex:1"><b>${esc(t('video.generating'))}</b>
      <div class="hint" id="vid-progress">${esc(m.label)} · 00:00</div></div></div>`;
    output.insertBefore(holder, grid);
    ticker = setInterval(() => {
      const node = holder.querySelector('#vid-progress');
      if (node) node.textContent = `${m.label} · ${fmtClock((Date.now() - started) / 1000)}`;
    }, 1000);
    setBusy(genBtn, true, t('video.generating'));

    try {
      const opts = {
        model: m.id,
        test_mode: Boolean(settings.get('testMode')),
      };
      if (m.seconds?.length) opts.seconds = Number(secSelect.value);
      if (m.sizes?.length) opts.size = sizeSelect.value;
      if (m.audio) opts.generate_audio = audioInput.checked;
      if (startFrame) opts.input_reference = startFrame;
      const videoEl = await txt2vid(prompt, opts);
      const url = videoEl?.src || String(videoEl);
      await saveMedia({
        kind: 'video', url, prompt, model: m.id,
        meta: { seconds: m.seconds?.length ? Number(secSelect.value) : undefined, size: sizeSelect.value, test: Boolean(settings.get('testMode')) },
      });
      session.videos += 1;
      if (settings.get('testMode')) toast(t('common.demo'), 'warn');
      else toast('ویدیو آماده شد 🎬', 'success');
      paintGallery();
    } catch (err) {
      const info = normalizeError(err);
      output.insertBefore(errorBox(info), grid);
      toast(info.message, 'error', 7000);
    } finally {
      clearInterval(ticker);
      holder.remove();
      busy = false;
      setBusy(genBtn, false);
    }
  });

  paintOptions();
  paintGallery();
  root.append(controls, output);
  return root;
}