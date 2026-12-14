/* きたえろ！コンボフォージ Service Worker (0.5.0)
 *
 * Cache strategy:
 * - Page navigations are network-first, so a newly published version is
 *   picked up immediately when online; offline, the cached page is served.
 * - Static files (CSS/JS/images/icons) are cache-first. Their URLs carry
 *   a ?v=<version> query, so a new release uses new URLs and never mixes
 *   with stale files. The cache name also contains the version and old
 *   caches are deleted on activation.
 * - Save data lives in localStorage and is never touched here.
 */
const VERSION = '0.5.0';
const CACHE_NAME = `combo-forge-${VERSION}`;

const PRECACHE_URLS = [
  './',
  'index.html',
  'manifest.webmanifest',
  `css/styles.css?v=${VERSION}`,
  `js/data.js?v=${VERSION}`,
  `js/logic.js?v=${VERSION}`,
  `js/storage.js?v=${VERSION}`,
  `js/audio.js?v=${VERSION}`,
  `js/art.js?v=${VERSION}`,
  `js/app.js?v=${VERSION}`,
  `assets/hero-e.webp?v=${VERSION}`,
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(
        names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Network-first for the page itself so updates show up right away.
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('index.html', copy));
          return response;
        })
        .catch(() => caches.match('index.html', { ignoreSearch: true })
          .then((cached) => cached || caches.match('./', { ignoreSearch: true })))
    );
    return;
  }

  // Cache-first for static files; versioned URLs keep releases separate.
  event.respondWith(
    caches.match(request, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
