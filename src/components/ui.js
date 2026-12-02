// Reusable UI builders shared by pages.
import { el, icon, esc, debounce } from '../core/dom.js';
import { t } from '../core/i18n.js';

export function select(list, { value, onChange, id = '', searchable = false } = {}) {
  const wrap = el('div', { class: 'field' });
  const sel = el('select', {
    class: 'select',
    id,
    onchange: (e) => onChange?.(e.target.value),
  });
  const groups = new Map();
  for (const item of list) {
    const g = item.group || item.vendor || '';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(item);
  }
  for (const [group, items] of groups) {
    const parent = group ? el('optgroup', { label: group }) : sel;
    for (const item of items) {
      const option = el('option', {
        value: item.id,
        selected: item.id === value,
        text: item.label || item.id,
      });
      parent.append(option);
    }
    if (group) sel.append(parent);
  }
  wrap.append(sel);
  return { wrap, select: sel, get: () => sel.value, set: (v) => { sel.value = v; } };
}

export function providerBadge(text) {
  return `<span class="pill">${icon('bolt')}${esc(text)}</span>`;
}

export function modelPicker({ list, value, onChange, label, id }) {
  const box = el('div', { class: 'field' });
  if (label) box.append(el('label', { class: 'label', text: label, for: id }));
  const picker = select(list, { value, onChange, id });
  box.append(picker.wrap.firstChild);
  return box;
}

export function customModelInput(value, onUse) {
  const box = el('div', { class: 'field' });
  box.innerHTML = `
    <label class="label">مدل دلخواه (هر ID از فهرست Puter)</label>
    <div style="display:flex;gap:8px">
      <input class="input" dir="ltr" placeholder="e.g. claude-opus-4-8" value="${esc(value || '')}" />
      <button class="btn btn-sm" type="button">اعمال</button>
    </div>`;
  const input = box.querySelector('input');
  box.querySelector('button').addEventListener('click', () => {
    const v = input.value.trim();
    if (v) onUse(v);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const v = input.value.trim();
      if (v) onUse(v);
    }
  });
  return box;
}

export function searchInput(placeholder, onInput) {
  const box = el('div', { class: 'search-box' });
  box.innerHTML = `${icon('search')}<input class="input" type="search" placeholder="${esc(placeholder)}" />`;
  box.querySelector('input').addEventListener('input', debounce((e) => onInput(e.target.value), 180));
  return box;
}

export function dropZone({ accept = 'image/*', label, hint, onFile, onClear, preview = true }) {
  const box = el('label', { class: 'drop' });
  box.innerHTML = `${icon('upload')}<b>${esc(label)}</b>${hint ? `<div class="hint">${esc(hint)}</div>` : ''}<input type="file" accept="${esc(accept)}" />`;
  const input = box.querySelector('input');
  let current = null;

  const showFile = (file) => {
    current = file;
    box.querySelector('b').textContent = `${file.name} · ${(file.size / 1024).toFixed(0)} KB`;
    box.classList.add('has-file');
    if (preview && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        box.querySelectorAll('img').forEach((n) => n.remove());
        const img = el('img', { src: reader.result, alt: '' });
        box.append(img);
      };
      reader.readAsDataURL(file);
    }
    onFile?.(file);
  };

  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) showFile(file);
  });
  box.addEventListener('dragover', (e) => {
    e.preventDefault();
    box.classList.add('drag');
  });
  box.addEventListener('dragleave', () => box.classList.remove('drag'));
  box.addEventListener('drop', (e) => {
    e.preventDefault();
    box.classList.remove('drag');
    const file = e.dataTransfer?.files?.[0];
    if (file) showFile(file);
  });

  box.reset = () => {
    current = null;
    input.value = '';
    box.classList.remove('has-file');
    box.querySelector('b').textContent = label;
    box.querySelectorAll('img').forEach((n) => n.remove());
    onClear?.();
  };
  box.getFile = () => current;
  return box;
}

export function statCard(iconName, num, label) {
  const box = el('div', { class: 'stat' });
  box.innerHTML = `${icon(iconName)}<div class="num">${esc(String(num))}</div><div class="lbl">${esc(label)}</div>`;
  return box;
}

export function toggle({ checked, onChange, label }) {
  const wrap = el('label', { class: 'check' });
  const input = el('input', { type: 'checkbox', checked: Boolean(checked), onchange: (e) => onChange?.(e.target.checked) });
  wrap.append(input, el('span', { text: label }));
  return wrap;
}

export function sectionHead(title, action) {
  const head = el('div', { class: 'section-title' });
  head.append(el('h2', { text: title }), el('div', { class: 'spacer' }));
  if (action) head.append(action);
  return head;
}

export function infoBanner(iconName, title, body) {
  const box = el('div', { class: 'card glass' });
  box.innerHTML = `<div class="card-head">${icon(iconName)}<h3>${esc(title)}</h3></div><p style="margin:0;color:var(--muted);font-size:12.5px">${esc(body)}</p>`;
  return box;
}

export function errorBox(err) {
  const box = el('div', { class: 'card', style: { borderColor: 'rgba(251,113,133,.4)' } });
  box.innerHTML = `<div class="card-head">${icon('x')}<h3 style="color:var(--red)">${esc(t('common.error'))}</h3></div>
    <p style="margin:0;font-size:13px;color:var(--muted)" dir="auto">${esc(err?.message || String(err))}</p>
    ${err?.code ? `<p class="hint" dir="ltr">code: ${esc(err.code)}</p>` : ''}`;
  return box;
}

export function promptChips(prompts, onPick) {
  const wrap = el('div', { class: 'chip-row' });
  for (const p of prompts) {
    wrap.append(el('button', { class: 'chip', type: 'button', text: p, onclick: () => onPick(p) }));
  }
  return wrap;
}