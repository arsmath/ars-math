/* Arsinus — service worker: приложение открывается и без интернета.
   Страница и данные (банк, прогресс, аккаунт) — сначала сеть, при её отсутствии — кэш.
   Статика и MathJax/шрифты — из кэша. Оплата, вход и ИИ — только сеть. */
const VERSION = '%%VERSION%%';
const SHELL = 'ars-shell-' + VERSION;
const RUNTIME = 'ars-runtime-v1';
const PRECACHE = ['/', '/vendor/mathjax/tex-svg.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];
const CACHED_API = ['/api/config', '/api/me', '/api/bank', '/api/progress'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ars-shell-') && k !== SHELL).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req, cacheName, key) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(key || req, res.clone());
    return res;
  } catch (e) {
    const hit = await cache.match(key || req);
    if (hit) return hit;
    throw e;
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(RUNTIME);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (/^\/(auth|admin|dev|api\/(pay|mentor|check-photo|yookassa))/.test(url.pathname)) return;
    // страницы: всегда свежая версия, без сети — последняя сохранённая
    if (req.mode === 'navigate') {
      const home = url.pathname === '/' || url.pathname === '/index.html';
      e.respondWith((home ? networkFirst(req, SHELL, '/') : fetch(req)).catch(() => caches.match('/')));
      return;
    }
    if (CACHED_API.includes(url.pathname)) { e.respondWith(networkFirst(req, RUNTIME, url.pathname)); return; }
    if (/^\/(icons\/|img\/|vendor\/|manifest)/.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
    return;
  }
  // MathJax и шрифты меняются редко — кэшируем, чтобы формулы рисовались офлайн
  if (/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) e.respondWith(cacheFirst(req));
});

/* ---- push-уведомления ---- */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'Arsinus', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Arsinus', {
    body: d.body || '', tag: d.tag || 'arsinus', renotify: true, lang: 'ru',
    icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: d.url || '/' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const win = list.find((c) => new URL(c.url).origin === location.origin);
    if (win) return win.navigate(url).then((c) => (c || win).focus()).catch(() => win.focus());
    return self.clients.openWindow(url);
  }));
});
