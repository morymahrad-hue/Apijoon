// Tiny DOM toolkit — zero dependencies.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'for') node.htmlFor = value;
    // Properties that must be set via JS (attribute form is ignored or wrong for these).
    else if (key === 'value' || key === 'checked' || key === 'selected' || key === 'disabled' || key === 'muted' || key === 'open' || key === 'hidden' || key === 'controls' || key === 'playsInline') {
      node[key] = value;
    } else if (key in node && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const icon = (name, cls = '') =>
  `<svg class="ico ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

export const esc = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const fmtNum = (n) => new Intl.NumberFormat('fa-IR').format(n ?? 0);

export const fmtTime = (ts) =>
  new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));

export const fmtDate = (ts) =>
  new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ts));

export const fmtBytes = (bytes = 0) => {
  if (!bytes) return '۰ بایت';
  const units = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
};

export const fmtClock = (seconds) => {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export function debounce(fn, ms = 250) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el('textarea', { value: text, style: { position: 'fixed', opacity: '0' } });
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

// Cross-origin downloads need a blob; this also handles data: URIs.
export async function downloadFile(url, filename = 'apijoon-file') {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`دانلود ناموفق بود (${res.status})`);
  const blob = await res.blob();
  const ext = (blob.type.split('/')[1] || 'bin').split(';')[0].replace('jpeg', 'jpg').replace('quicktime', 'mov');
  const href = URL.createObjectURL(blob);
  const a = el('a', { href, download: filename.includes('.') ? filename : `${filename}.${ext}` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

export const fileToDataURL = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('خواندن فایل ناموفق بود'));
    reader.readAsDataURL(file);
  });

const raf = (fn) =>
  (typeof globalThis.requestAnimationFrame === 'function'
    ? globalThis.requestAnimationFrame(fn)
    : setTimeout(fn, 16));

export function toast(message, type = 'info', timeout = 4200) {
  const root = $('#toasts');
  if (!root) return;
  const node = el('div', { class: `toast toast-${type}` });
  const glyph = { success: 'check', error: 'x', info: 'spark', warn: 'bolt' }[type] || 'spark';
  node.innerHTML = `${icon(glyph)}<span>${esc(message)}</span>`;
  root.append(node);
  raf(() => node.classList.add('show'));
  const kill = () => {
    node.classList.remove('show');
    setTimeout(() => node.remove(), 300);
  };
  node.addEventListener('click', kill);
  setTimeout(kill, timeout);
}

export function confirmDialog({ title, body, confirmLabel = 'تایید', danger = false }) {
  return new Promise((resolve) => {
    const root = $('#modal-root');
    const overlay = el('div', { class: 'modal-overlay' });
    const box = el('div', { class: 'modal' });
    box.innerHTML = `
      <div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close>${icon('x')}</button></div>
      <p class="modal-body">${esc(body)}</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-cancel>انصراف</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${esc(confirmLabel)}</button>
      </div>`;
    overlay.append(box);
    root.append(overlay);
    raf(() => overlay.classList.add('show'));
    const done = (value) => {
      overlay.classList.remove('show');
      setTimeout(() => overlay.remove(), 220);
      resolve(value);
    };
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay || e.target.closest('[data-close]') || e.target.closest('[data-cancel]')) done(false);
      if (e.target.closest('[data-ok]')) done(true);
    });
  });
}

export function setBusy(button, busy, label) {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner"></span>${label ? `<span>${esc(label)}</span>` : ''}`;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.innerHTML = button.dataset.label;
  }
}

export function autoResize(textarea, max = 260) {
  textarea.style.height = 'auto';
  textarea.style.height = `${Math.min(max, textarea.scrollHeight)}px`;
}

export function emptyState(iconName, title, hint) {
  return `<div class="empty">
    <div class="empty-ico">${icon(iconName)}</div>
    <h3>${esc(title)}</h3>
    <p>${esc(hint)}</p>
  </div>`;
}

export function segmented(options, current, onPick) {
  const wrap = el('div', { class: 'seg' });
  const paint = () => {
    wrap.innerHTML = '';
    for (const opt of options) {
      const b = el('button', {
        class: `seg-btn ${opt.id === current ? 'active' : ''}`,
        type: 'button',
        onclick: () => {
          current = opt.id;
          paint();
          onPick(opt.id);
        },
      });
      b.innerHTML = `${opt.icon ? icon(opt.icon) : ''}<span>${esc(opt.label)}</span>`;
      wrap.append(b);
    }
  };
  paint();
  return wrap;
}