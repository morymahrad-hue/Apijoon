import { $, $$, icon, toast, fmtDate } from './core/dom.js';
import { t, applyI18n, getLang, setLang } from './core/i18n.js';
import { settings } from './core/settings.js';
import { isPuterReady, isSignedIn, refreshUser, onAuth, signIn, signOut, currentUser } from './core/puter.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderChat } from './pages/chat.js';
import { renderImage } from './pages/image.js';
import { renderVideo } from './pages/video.js';
import { renderAudio } from './pages/audio.js';
import { renderVision } from './pages/vision.js';
import { renderModels } from './pages/models.js';
import { renderSettings } from './pages/settings.js';

const ROUTES = {
  '/': { render: renderDashboard, title: 'dash.title', sub: 'dash.sub' },
  '/chat': { render: renderChat, title: 'chat.title', sub: 'chat.sub' },
  '/image': { render: renderImage, title: 'image.title', sub: 'image.sub' },
  '/video': { render: renderVideo, title: 'video.title', sub: 'video.sub' },
  '/audio': { render: renderAudio, title: 'audio.title', sub: 'audio.sub' },
  '/vision': { render: renderVision, title: 'vision.title', sub: 'vision.sub' },
  '/models': { render: renderModels, title: 'models.title', sub: 'models.sub' },
  '/settings': { render: renderSettings, title: 'settings.title', sub: 'settings.sub' },
};

let cleanup = null;

function currentPath() {
  const hash = location.hash.replace(/^#/, '');
  return hash && ROUTES[hash] ? hash : '/';
}

function navigate() {
  const path = currentPath();
  const route = ROUTES[path];
  if (typeof cleanup === 'function') {
    try { cleanup(); } catch { /* ignore */ }
    cleanup = null;
  }
  const view = $('#view');
  view.innerHTML = '';
  view.style.animation = 'none';
  void view.offsetWidth;
  view.style.animation = '';
  try {
    const node = route.render();
    view.append(node);
    cleanup = node?.cleanup || null;
  } catch (err) {
    console.error(err);
    view.innerHTML = `<div class="card"><h3>${escSafe(t('common.error'))}</h3><p style="color:var(--muted)">${escSafe(err?.message || err)}</p></div>`;
  }
  $('#page-title').textContent = t(route.title);
  $('#page-sub').textContent = t(route.sub);
  document.title = `${t(route.title)} · Apijoon`;
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === path.slice(1) || (path === '/' && a.dataset.route === 'dashboard')));
  closeSidebar();
  window.scrollTo({ top: 0 });
}

const escSafe = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#backdrop').classList.remove('show');
}

function paintAuth(user) {
  const name = user?.username || user?.email || t('user.guest');
  $('#user-name').textContent = name;
  $('#user-avatar').textContent = (user?.username || '?').slice(0, 1).toUpperCase();
  $('#user-status').textContent = user ? (user.email || 'Puter account') : t('user.signInHint');
  $('#auth-btn').textContent = user ? t('user.signOut') : t('user.signIn');
}

function paintOnline() {
  const online = navigator.onLine && isPuterReady();
  const pill = $('#puter-state');
  pill.classList.toggle('offline', !online);
  pill.querySelector('span').textContent = online ? t('top.online') : t('top.offline');
}

function initTheme() {
  const saved = settings.get('theme') || 'dark';
  document.documentElement.dataset.theme = saved;
  $('#theme-btn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    settings.set('theme', next);
  });
}

function initLang() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  $('#lang-btn').textContent = lang === 'fa' ? 'EN' : 'فا';
  applyI18n();
  $('#lang-btn').addEventListener('click', () => {
    setLang(lang === 'fa' ? 'en' : 'fa');
    location.reload();
  });
}

function initChrome() {
  $('#menu-btn').addEventListener('click', () => {
    $('#sidebar').classList.add('open');
    $('#backdrop').classList.add('show');
  });
  $('#backdrop').addEventListener('click', closeSidebar);
  $('#auth-btn').addEventListener('click', async () => {
    if (isSignedIn()) {
      await signOut();
      paintAuth(null);
      toast('از حساب خارج شدی.', 'success', 1800);
    } else {
      await signIn();
    }
  });
  onAuth(paintAuth);
  window.addEventListener('online', paintOnline);
  window.addEventListener('offline', paintOnline);
  document.addEventListener('settings:change', (e) => {
    if (e.detail?.key === 'theme') document.documentElement.dataset.theme = e.detail.value;
  });
}

async function boot() {
  initTheme();
  initLang();
  initChrome();
  paintAuth(null);
  paintOnline();
  window.addEventListener('hashchange', navigate);
  navigate();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Puter may load a moment after the app; keep auth state + online pill fresh.
  let tries = 0;
  const timer = setInterval(async () => {
    tries += 1;
    if (isPuterReady()) {
      clearInterval(timer);
      paintOnline();
      if (isSignedIn()) await refreshUser();
    }
    if (tries > 40) clearInterval(timer);
  }, 500);
}

boot();