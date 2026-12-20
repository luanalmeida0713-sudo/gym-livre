const CACHE_NAME = 'gym-livre-v12';
const BASE = new URL('./', self.location.href);
const ASSETS = ['./', 'index.html', 'manifest.json', 'offline.js', "theme.css", "catalog.js", "library.js", 'sync.js', 'vendor/supabase.js', 'icon-192.png', 'icon-512.png']
  .map(path => new URL(path, BASE).href);

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(BASE.href)) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)));
        }
        return response;
      }).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(event.request)) || cache.match(new URL('index.html', BASE).href);
      })
    );
    return;
  }
  event.respondWith(caches.open(CACHE_NAME).then(async cache => {
    const cached = await cache.match(event.request);
    const net = fetch(event.request).then(r => { if (r.ok) cache.put(event.request, r.clone()); return r; }).catch(() => cached);
    return cached || net;
  }));
});

