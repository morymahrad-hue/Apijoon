import { el, icon, esc, toast, confirmDialog } from '../core/dom.js';
import { t, setLang, getLang } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { CHAT_MODELS, IMAGE_MODELS, VIDEO_MODELS, DEFAULT_SETTINGS, STORE_KEYS } from '../data/catalog.js';
import { readJSON, writeJSON, removeKey } from '../core/store.js';
import { conversations, gallery, audioHistory } from '../core/repo.js';
import { signIn, signOut, isSignedIn } from '../core/puter.js';

export function renderSettings() {
  const root = el('div', { class: 'grid', style: { gap: '18px', maxWidth: '860px' } });

  root.append(section(t('settings.general'), (body) => {
    body.append(
      rowSelect('زبان / Language', [
        ['fa', 'فارسی'], ['en', 'English'],
      ], getLang(), (v) => {
        setLang(v);
        toast(t('settings.saved'), 'success', 1200);
        setTimeout(() => location.reload(), 350);
      }),
      rowSelect('پوسته / Theme', [
        ['dark', 'تیره / Dark'], ['light', 'روشن / Light'],
      ], settings.get('theme'), (v) => {
        settings.set('theme', v);
        document.documentElement.dataset.theme = v;
      }),
      rowToggle('ارسال با Enter', 'با Shift+Enter خط جدید', settings.get('sendOnEnter') !== false, (v) => settings.set('sendOnEnter', v)),
      rowToggle('حالت تست (بدون مصرف اعتبار)', 'برای تست UI با خروجی نمونه Puter', settings.get('testMode'), (v) => settings.set('testMode', v)),
    );
  }));

  root.append(section(t('settings.defaults'), (body) => {
    body.append(
      rowSelect(t('chat.model'), CHAT_MODELS.map((m) => [m.id, `${m.label} · ${m.vendor}`]), settings.get('chatModel'), (v) => settings.set('chatModel', v)),
      rowSelect(t('image.model'), IMAGE_MODELS.map((m) => [m.id, `${m.label} · ${m.vendor}`]), settings.get('imageModel'), (v) => settings.set('imageModel', v)),
      rowSelect(t('video.model'), VIDEO_MODELS.map((m) => [m.id, `${m.label} · ${m.vendor}`]), settings.get('videoModel'), (v) => settings.set('videoModel', v)),
      rowText('System Prompt پیش‌فرض', settings.get('systemPrompt') || '', (v) => settings.set('systemPrompt', v), 'دستورالعمل کلی برای همه گفتگوها…'),
    );
  }));

  root.append(section(t('settings.chat'), (body) => {
    body.append(
      rowToggle('پاسخ استریم‌شده', 'نمایش زنده‌ی متن هنگام تولید', settings.get('stream') !== false, (v) => settings.set('stream', v)),
      rowSelect(t('chat.reasoning'), [
        ['', 'پیش‌فرض مدل'], ['minimal', 'minimal'], ['low', 'low'], ['medium', 'medium'], ['high', 'high'], ['max', 'max'],
      ], settings.get('reasoningEffort') || '', (v) => settings.set('reasoningEffort', v)),
    );
  }));

  root.append(section(t('settings.data'), (body) => {
    const row = el('div', { class: 'row', style: { alignItems: 'center' } });
    const exportBtn = el('button', { class: 'btn', type: 'button' });
    exportBtn.innerHTML = `${icon('download')}${esc(t('settings.export'))}`;
    exportBtn.addEventListener('click', exportAll);
    const importBtn = el('button', { class: 'btn', type: 'button' });
    importBtn.innerHTML = `${icon('upload')}${esc(t('settings.import'))}`;
    const importInput = el('input', { type: 'file', accept: 'application/json', hidden: true });
    importBtn.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', () => {
      const file = importInput.files?.[0];
      if (file) importAll(file);
    });
    const wipeBtn = el('button', { class: 'btn btn-danger', type: 'button' });
    wipeBtn.innerHTML = `${icon('trash')}${esc(t('settings.wipe'))}`;
    wipeBtn.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: t('settings.wipeConfirm.t'),
        body: t('settings.wipeConfirm.b'),
        confirmLabel: t('settings.wipe'),
        danger: true,
      });
      if (!ok) return;
      Object.values(STORE_KEYS).forEach(removeKey);
      removeKey('apijoon:audio');
      settings.reset();
      toast('پاک‌سازی انجام شد.', 'success');
      setTimeout(() => location.reload(), 600);
    });
    row.append(exportBtn, importBtn, importInput, wipeBtn);
    body.append(row);
    body.append(el('p', { class: 'hint', text: `گفتگوها: ${conversations.all().length} · رسانه‌ها: ${gallery.all().length} · صداها: ${audioHistory.all().length}` }));
  }));

  root.append(section(t('settings.about'), (body) => {
    body.innerHTML = `<div style="font-size:13px;color:var(--muted);line-height:2.2">
      <p style="margin-top:0"><b style="color:var(--text)">Apijoon v1.0.0</b> — استودیوی یکپارچه‌ی AI، ساخته‌شده با Puter.js و صفر وابستگی.</p>
      <p>${esc(t('dash.privacy.body'))}</p>
      <p style="margin-bottom:0">منبع: <a href="https://github.com/morymahrad-hue/Apijoon" target="_blank" rel="noopener" style="color:var(--accent)">github.com/morymahrad-hue/Apijoon</a> · مستندات: <a href="https://docs.puter.com" target="_blank" rel="noopener" style="color:var(--accent)">docs.puter.com</a></p>
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-sm" type="button" data-auth>${isSignedIn() ? icon('x') + esc(t('user.signOut')) : icon('check') + esc(t('common.login'))}</button>
      </div>
    </div>`;
    body.querySelector('[data-auth]').addEventListener('click', async () => {
      if (isSignedIn()) {
        await signOut();
        toast(t('user.signOut'), 'success');
      } else {
        await signIn();
      }
      setTimeout(() => location.reload(), 400);
    });
  }));

  return root;
}

function section(title, build) {
  const card = el('section', { class: 'card' });
  card.innerHTML = `<div class="card-head">${icon('settings')}<h3>${esc(title)}</h3></div>`;
  const body = el('div', { class: 'grid', style: { gap: '14px' } });
  build(body);
  card.append(body);
  return card;
}

function rowSelect(label, options, value, onChange) {
  const wrap = el('div', { class: 'row', style: { alignItems: 'center' } });
  wrap.append(el('label', { class: 'label', text: label, style: { flex: '1', margin: 0, minWidth: '180px' } }));
  const sel = el('select', { class: 'select', style: { maxWidth: '320px' }, onchange: (e) => onChange(e.target.value) });
  for (const [v, l] of options) sel.append(el('option', { value: v, selected: v === value, text: l }));
  wrap.append(sel);
  return wrap;
}

function rowToggle(label, hint, value, onChange) {
  const wrap = el('label', { class: 'row', style: { alignItems: 'center', cursor: 'pointer' } });
  const text = el('div', { style: { flex: 1 } });
  text.innerHTML = `<div style="font-size:13px;font-weight:600">${esc(label)}</div><div class="hint">${esc(hint)}</div>`;
  const input = el('input', { type: 'checkbox', checked: Boolean(value), onchange: (e) => onChange(e.target.checked), style: { width: '18px', height: '18px', accentColor: 'var(--primary)' } });
  wrap.append(text, input);
  return wrap;
}

function rowText(label, value, onChange, placeholder = '') {
  const wrap = el('div', { class: 'field', style: { margin: 0 } });
  wrap.innerHTML = `<label class="label">${esc(label)}</label>`;
  const ta = el('textarea', { class: 'textarea', rows: 2, placeholder, value });
  ta.addEventListener('change', () => onChange(ta.value));
  wrap.append(ta);
  return wrap;
}

function exportAll() {
  const payload = {
    app: 'apijoon',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: readJSON(STORE_KEYS.settings, DEFAULT_SETTINGS),
    conversations: readJSON(STORE_KEYS.conversations, []),
    gallery: readJSON(STORE_KEYS.gallery, []),
    audio: readJSON('apijoon:audio', []),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `apijoon-backup-${Date.now()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  toast(t('settings.export'), 'success');
}

async function importAll(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'apijoon') throw new Error('invalid');
    if (data.settings) writeJSON(STORE_KEYS.settings, { ...DEFAULT_SETTINGS, ...data.settings });
    if (Array.isArray(data.conversations)) writeJSON(STORE_KEYS.conversations, data.conversations);
    if (Array.isArray(data.gallery)) writeJSON(STORE_KEYS.gallery, data.gallery);
    if (Array.isArray(data.audio)) writeJSON('apijoon:audio', data.audio);
    toast('بازیابی انجام شد.', 'success');
    setTimeout(() => location.reload(), 700);
  } catch {
    toast('فایل پشتیبان معتبر نیست.', 'error');
  }
}