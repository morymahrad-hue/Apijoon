import { el, icon, esc, fmtNum, emptyState } from '../core/dom.js';
import { t } from '../core/i18n.js';
import { session } from '../core/store.js';
import { conversations, gallery, audioHistory } from '../core/repo.js';
import { resolveMediaURL } from '../core/media.js';
import { sectionHead, statCard } from '../components/ui.js';

export function renderDashboard() {
  const root = el('div', { class: 'grid', style: { gap: '20px' } });

  const hero = el('section', { class: 'hero' });
  hero.innerHTML = `
    <span class="pill" style="margin-bottom:14px">${icon('spark')} Apijoon Studio · v1.0</span>
    <h2>${esc(t('dash.hero.title'))}</h2>
    <p>${esc(t('dash.hero.body'))}</p>
    <div class="hero-actions">
      <a class="btn btn-primary btn-lg" href="#/chat">${icon('chat')}${esc(t('dash.hero.ctaChat'))}</a>
      <a class="btn btn-lg" href="#/image">${icon('image')}${esc(t('dash.hero.ctaImage'))}</a>
      <a class="btn btn-lg" href="#/video">${icon('video')}${esc(t('dash.hero.ctaVideo'))}</a>
    </div>
    <div class="hero-badges">
      <span class="pill">OpenAI</span><span class="pill">Anthropic</span><span class="pill">Google</span>
      <span class="pill">xAI</span><span class="pill">DeepSeek</span><span class="pill">Meta</span>
      <span class="pill">Mistral</span><span class="pill">Alibaba</span><span class="pill">FLUX</span>
      <span class="pill">Kling</span><span class="pill">Veo</span><span class="pill">Seedance</span>
    </div>`;
  root.append(hero);

  const stats = el('section', { class: 'grid grid-4' });
  const totalTokens = session.tokensIn + session.tokensOut;
  stats.append(
    statCard('chat', fmtNum(conversations.all().length), t('dash.stats.chats')),
    statCard('image', fmtNum(gallery.all().filter((x) => x.kind === 'image').length), t('dash.stats.images')),
    statCard('video', fmtNum(gallery.all().filter((x) => x.kind === 'video').length), t('dash.stats.videos')),
    statCard('bolt', fmtNum(totalTokens), t('dash.stats.tokens')),
  );
  root.append(stats);

  root.append(sectionHead(t('dash.quick.title')));
  const tools = [
    { href: '#/chat', ico: 'chat', title: t('nav.chat'), body: t('chat.sub') },
    { href: '#/image', ico: 'image', title: t('nav.image'), body: t('image.sub') },
    { href: '#/video', ico: 'video', title: t('nav.video'), body: t('video.sub') },
    { href: '#/audio', ico: 'audio', title: t('nav.audio'), body: t('audio.sub') },
    { href: '#/vision', ico: 'eye', title: t('nav.vision'), body: t('vision.sub') },
    { href: '#/models', ico: 'cpu', title: t('nav.models'), body: t('models.sub') },
  ];
  const grid = el('div', { class: 'grid grid-3' });
  for (const tool of tools) {
    const card = el('a', { class: 'tool-card', href: tool.href });
    card.innerHTML = `<div class="t-ico">${icon(tool.ico)}</div>
      <h3>${esc(tool.title)}</h3><p>${esc(tool.body)}</p>
      <span class="go">${icon('spark')}${esc(t('dash.quick.title'))}</span>`;
    grid.append(card);
  }
  root.append(grid);

  root.append(sectionHead(t('dash.how.title')));
  const steps = el('div', { class: 'steps' });
  for (let i = 1; i <= 3; i++) {
    const step = el('div', { class: 'step' });
    step.innerHTML = `<b>${esc(t(`dash.how.${i}.t`))}</b><p>${esc(t(`dash.how.${i}.b`))}</p>`;
    steps.append(step);
  }
  root.append(steps);

  const privacy = el('div', { class: 'card glass' });
  privacy.innerHTML = `<div class="card-head">${icon('bolt')}<h3>${esc(t('dash.privacy.title'))}</h3></div>
    <p style="margin:0;color:var(--muted);font-size:13px;line-height:2.1">${esc(t('dash.privacy.body'))}</p>`;
  root.append(privacy);

  const recent = gallery.all().slice(0, 4);
  if (recent.length) {
    root.append(sectionHead(t('dash.recent')));
    const mediaGrid = el('div', { class: 'media-grid' });
    for (const item of recent) {
      const card = el('div', { class: 'media-card' });
      const img = el('img', { alt: '', loading: 'lazy' });
      const thumb = el('div', { class: 'thumb' }, img);
      const meta = el('div', { class: 'meta' });
      meta.innerHTML = `<p>${esc(item.prompt)}</p><small>${esc(item.model)}</small>`;
      card.append(thumb, meta);
      // Blobs live in IndexedDB; `item.url` is empty for persisted media.
      resolveMediaURL(item).then((url) => { if (url) img.src = url; });
      mediaGrid.append(card);
    }
    root.append(mediaGrid);
  }

  const audioCount = audioHistory.all().length;
  if (audioCount) {
    root.append(el('p', { class: 'hint', text: `${t('dash.stats.audio')}: ${fmtNum(audioCount + session.tts)}` }));
  }
  return root;
}