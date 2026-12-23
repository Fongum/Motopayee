// MotoPayee Service Worker — Cache app shell, network-first for API
// Bump on any change to caching behaviour: activate() deletes every other cache.
const CACHE_NAME = 'motopayee-v3';
const APP_SHELL = [
  '/',
  '/listings',
  '/hire',
  '/offline',
  '/en/offline',
];

// Install — pre-cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// Activate — clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — network-first for API + images, cache-first for app shell
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET
  if (request.method !== 'GET') return;

  // API calls — network only (no caching)
  if (url.pathname.startsWith('/api/')) return;

  // Navigation — network first, fallback to cache, then offline page
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request).then((r) => r || caches.match(/^\/en(\/|$)/.test(url.pathname) ? '/en/offline' : '/offline')))
    );
    return;
  }

  // Build assets — cache first. Only /_next/static/ is safe for this: those
  // filenames are content-hashed, so a new deploy gets new URLs. Files in
  // public/ (icons, logos, photos) keep their names across deploys and used to
  // be pinned here forever; they now fall through to network-first below.
  if (url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return response;
        });
      })
    );
    return;
  }

  // Default — network first
  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        return response;
      })
      .catch(() => caches.match(request))
  );
});
