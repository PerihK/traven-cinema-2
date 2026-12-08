// Офлайн-режим: после первой загрузки весь сайт (картинки, шрифты) лежит в кэше телефона.
const PREFIX = 'traven-';
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const res = await fetch('precache.json', { cache: 'no-store' });
    const { version, files } = await res.json();
    const cache = await caches.open(PREFIX + version);
    await Promise.allSettled(files.map((f) => cache.add(new Request(f, { cache: 'reload' }))));
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== PREFIX + version).map((k) => caches.delete(k)));
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // Видео с Range-запросами (206) отдаём напрямую браузеру, чтобы iOS/Safari всегда стримил без сбоев
  if (req.headers.has('range') || /\.mp4$/i.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    // сеть в приоритете, кэш — если интернета нет
    e.respondWith(fetch(req).catch(async () => (await caches.match(req, { ignoreSearch: true, ignoreVary: true })) || caches.match('./', { ignoreSearch: true, ignoreVary: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r.status === 200) {
      const copy = r.clone();
      caches.keys().then((k) => k.find((n) => n.startsWith(PREFIX))).then((n) => n && caches.open(n).then((c) => c.put(req, copy)));
    }
    return r;
  })));
});
