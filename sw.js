// Apijoon service worker — app shell only. AI calls always go to the network (Puter).
const CACHE = 'apijoon-shell-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/img/favicon.svg',
  './src/app.js',
  './src/core/dom.js',
  './src/core/store.js',
  './src/core/settings.js',
  './src/core/puter.js',
  './src/core/markdown.js',
  './src/core/i18n.js',
  './src/core/idb.js',
  './src/core/media.js',
  './src/core/resolve.js',
  './src/core/repo.js',
  './src/data/catalog.js',
  './src/components/ui.js',
  './src/pages/dashboard.js',
  './src/pages/chat.js',
  './src/pages/image.js',
  './src/pages/video.js',
  './src/pages/audio.js',
  './src/pages/vision.js',
  './src/pages/models.js',
  './src/pages/settings.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return; // never cache Puter / fonts / CDNs

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached || caches.match('./index.html'));
      return cached || network;
    }),
  );
});