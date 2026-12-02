import { el, icon, esc, toast, fmtNum } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { listModels, listProviders } from '../core/puter.js';
import { CHAT_MODELS, IMAGE_MODELS, VIDEO_MODELS } from '../data/catalog.js';
import { searchInput, errorBox } from '../components/ui.js';
import { settings } from '../core/settings.js';

export function renderModels() {
  const root = el('div', { class: 'grid', style: { gap: '18px' } });

  const top = el('div', { class: 'card' });
  top.innerHTML = `<div class="card-head">${icon('cpu')}<h3>${esc(t('models.title'))}</h3><div class="spacer"></div>
    <button class="btn btn-sm" type="button" data-refresh>${icon('refresh')}${esc(t('models.refresh'))}</button></div>`;
  const search = searchInput(t('models.search'), (q) => paint(q));
  top.append(search);
  const statsLine = el('p', { class: 'hint', style: { marginTop: '10px' }, text: t('common.loading') });
  top.append(statsLine);
  root.append(top);

  const curated = el('div', { class: 'card' });
  curated.innerHTML = `<div class="card-head">${icon('spark')}<h3>${esc(t('models.curated'))}</h3></div>`;
  const curatedGrid = el('div', { class: 'grid grid-3' });
  curated.append(curatedGrid);
  for (const [title, list, iconName] of [
    [t('nav.chat'), CHAT_MODELS, 'chat'],
    [t('nav.image'), IMAGE_MODELS, 'image'],
    [t('nav.video'), VIDEO_MODELS, 'video'],
  ]) {
    const box = el('div', { class: 'stat' });
    box.innerHTML = `${icon(iconName)}<div class="num">${fmtNum(list.length)}</div><div class="lbl">${esc(title)}</div>`;
    curatedGrid.append(box);
  }
  root.append(curated);

  const live = el('div', { class: 'card' });
  live.innerHTML = `<div class="card-head">${icon('bolt')}<h3>${esc(t('models.live'))}</h3><div class="spacer"></div><span class="pill" data-count></span></div>`;
  const tableWrap = el('div', { class: 'table-wrap' });
  const table = el('table', { class: 'data' });
  table.innerHTML = `<thead><tr>
    <th>مدل</th><th>ارائه‌دهنده</th><th>Context</th><th>ورودی / خروجی (¢/1M)</th><th>استفاده</th>
  </tr></thead><tbody></tbody>`;
  tableWrap.append(table);
  live.append(tableWrap);
  root.append(live);

  let models = [];
  let query = '';

  function paint(q = query) {
    query = q;
    const needle = q.trim().toLowerCase();
    const filtered = models.filter((m) =>
      !needle || m.id.toLowerCase().includes(needle) || (m.name || '').toLowerCase().includes(needle) || (m.provider || '').toLowerCase().includes(needle));
    const tbody = table.querySelector('tbody');
    tbody.innerHTML = '';
    for (const m of filtered.slice(0, 300)) {
      const tr = el('tr');
      const cost = m.cost ? `${m.cost.input ?? '—'} / ${m.cost.output ?? '—'}` : '—';
      const ctx = m.context ? fmtNum(m.context) : '—';
      tr.innerHTML = `<td><code>${esc(m.id)}</code><div style="font-size:11px;color:var(--muted)">${esc(m.name || '')}</div></td>
        <td>${esc(m.provider)}</td><td>${ctx}</td><td dir="ltr">${esc(String(cost))}</td><td></td>`;
      const useBtn = el('button', { class: 'btn btn-sm', type: 'button', text: 'انتخاب برای چت' });
      useBtn.addEventListener('click', () => {
        settings.set('chatModel', m.id);
        toast(`مدل چت روی ${m.id} تنظیم شد.`, 'success');
      });
      tr.lastElementChild.append(useBtn);
      tbody.append(tr);
    }
    live.querySelector('[data-count]').textContent = `${fmtNum(filtered.length)} ${t('models.count')}`;
  }

  async function load(force = false) {
    statsLine.textContent = t('common.loading');
    try {
      models = await listModels({ force });
      let providers = [];
      try { providers = await listProviders(); } catch { /* optional */ }
      const providerNames = (providers || []).map((p) => p?.name || p?.id || p).filter(Boolean);
      statsLine.textContent = `${fmtNum(models.length)} ${t('models.count')} · ${t('models.providers')}: ${providerNames.slice(0, 12).join('، ') || '—'}`;
      paint();
    } catch (err) {
      statsLine.textContent = t('common.failed');
      live.append(errorBox({ message: `${err?.message || err} — برای دیدن فهرست زنده وارد شو.` }));
    }
  }

  top.querySelector('[data-refresh]').addEventListener('click', () => load(true));
  load();
  return root;
}