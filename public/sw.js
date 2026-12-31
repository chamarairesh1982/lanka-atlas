const CACHE_NAME = 'lanka-atlas-v6-1';
const PRECACHE_URLS = [
  './',
  './index.html',
  './icon.svg',
  './manifest.webmanifest',
  './data/sri-lanka-districts.geo.json',
  './data/historical-timeline.json',
  './data/hydraulic-canals.json',
  './data/site-media.json',
  './data/rulers-index.json',
  './data/evidence-lab.json',
  './data/regional-profiles.json',
  './data/aranya-directory.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigation; stale-while-revalidate for assets & JSON shards
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      // Vite fingerprints these files. Changed content always gets a new URL.
      if (cached && /\/assets\/[^/]+-[\w-]{8}\.(js|css)$/.test(url.pathname)) return cached;
      const networkFetch = fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    }),
  );
});
