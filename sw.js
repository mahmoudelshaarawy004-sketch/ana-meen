/* انا مين !! — service worker */
const CACHE = 'ana-meen-1cdf7bea-r10';
const ASSETS = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  // fetch fresh copies so a new version never precaches a stale page from the HTTP cache
  e.waitUntil(caches.open(CACHE)
    .then((c) => Promise.all(ASSETS.map((u) =>
      fetch(new Request(u, { cache: 'reload' }))
        .then((res) => { if (res && res.ok) return c.put(u, res); })
        .catch(() => {})
    ))));
  // deliberately no skipWaiting: a new version waits, so a game in progress is never cut off
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    // network-first: a fresh page on every launch that has a connection; cache only when offline
    e.respondWith(
      fetch(new Request(req.url, { cache: 'reload' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
