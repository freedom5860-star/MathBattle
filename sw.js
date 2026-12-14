/* きたえろ！コンボフォージ Service Worker (0.6.3)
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
const VERSION = '0.6.3';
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
  `assets/hero-weapons/bubble_gun-1.webp?v=${VERSION}`,
  `assets/hero-weapons/bubble_gun-2.webp?v=${VERSION}`,
  `assets/hero-weapons/bubble_gun-3.webp?v=${VERSION}`,
  `assets/hero-weapons/candy_hammer-1.webp?v=${VERSION}`,
  `assets/hero-weapons/candy_hammer-2.webp?v=${VERSION}`,
  `assets/hero-weapons/candy_hammer-3.webp?v=${VERSION}`,
  `assets/hero-weapons/crystal_bomb-1.webp?v=${VERSION}`,
  `assets/hero-weapons/crystal_bomb-2.webp?v=${VERSION}`,
  `assets/hero-weapons/crystal_bomb-3.webp?v=${VERSION}`,
  `assets/hero-weapons/dragon_claw-1.webp?v=${VERSION}`,
  `assets/hero-weapons/dragon_claw-2.webp?v=${VERSION}`,
  `assets/hero-weapons/dragon_claw-3.webp?v=${VERSION}`,
  `assets/hero-weapons/flame_sword-1.webp?v=${VERSION}`,
  `assets/hero-weapons/flame_sword-2.webp?v=${VERSION}`,
  `assets/hero-weapons/flame_sword-3.webp?v=${VERSION}`,
  `assets/hero-weapons/ice_lance-1.webp?v=${VERSION}`,
  `assets/hero-weapons/ice_lance-2.webp?v=${VERSION}`,
  `assets/hero-weapons/ice_lance-3.webp?v=${VERSION}`,
  `assets/hero-weapons/laser_blaster-1.webp?v=${VERSION}`,
  `assets/hero-weapons/laser_blaster-2.webp?v=${VERSION}`,
  `assets/hero-weapons/laser_blaster-3.webp?v=${VERSION}`,
  `assets/hero-weapons/magma_launcher-1.webp?v=${VERSION}`,
  `assets/hero-weapons/magma_launcher-2.webp?v=${VERSION}`,
  `assets/hero-weapons/magma_launcher-3.webp?v=${VERSION}`,
  `assets/hero-weapons/star_bomb-1.webp?v=${VERSION}`,
  `assets/hero-weapons/star_bomb-2.webp?v=${VERSION}`,
  `assets/hero-weapons/star_bomb-3.webp?v=${VERSION}`,
  `assets/hero-weapons/star_staff-1.webp?v=${VERSION}`,
  `assets/hero-weapons/star_staff-2.webp?v=${VERSION}`,
  `assets/hero-weapons/star_staff-3.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_bow-1.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_bow-2.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_bow-3.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_hammer-1.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_hammer-2.webp?v=${VERSION}`,
  `assets/hero-weapons/thunder_hammer-3.webp?v=${VERSION}`,
  `assets/weapons/bubble_gun-1.webp?v=${VERSION}`,
  `assets/weapons/bubble_gun-2.webp?v=${VERSION}`,
  `assets/weapons/bubble_gun-3.webp?v=${VERSION}`,
  `assets/weapons/candy_hammer-1.webp?v=${VERSION}`,
  `assets/weapons/candy_hammer-2.webp?v=${VERSION}`,
  `assets/weapons/candy_hammer-3.webp?v=${VERSION}`,
  `assets/weapons/crystal_bomb-1.webp?v=${VERSION}`,
  `assets/weapons/crystal_bomb-2.webp?v=${VERSION}`,
  `assets/weapons/crystal_bomb-3.webp?v=${VERSION}`,
  `assets/weapons/dragon_claw-1.webp?v=${VERSION}`,
  `assets/weapons/dragon_claw-2.webp?v=${VERSION}`,
  `assets/weapons/dragon_claw-3.webp?v=${VERSION}`,
  `assets/weapons/flame_sword-1.webp?v=${VERSION}`,
  `assets/weapons/flame_sword-2.webp?v=${VERSION}`,
  `assets/weapons/flame_sword-3.webp?v=${VERSION}`,
  `assets/weapons/ice_lance-1.webp?v=${VERSION}`,
  `assets/weapons/ice_lance-2.webp?v=${VERSION}`,
  `assets/weapons/ice_lance-3.webp?v=${VERSION}`,
  `assets/weapons/laser_blaster-1.webp?v=${VERSION}`,
  `assets/weapons/laser_blaster-2.webp?v=${VERSION}`,
  `assets/weapons/laser_blaster-3.webp?v=${VERSION}`,
  `assets/weapons/magma_launcher-1.webp?v=${VERSION}`,
  `assets/weapons/magma_launcher-2.webp?v=${VERSION}`,
  `assets/weapons/magma_launcher-3.webp?v=${VERSION}`,
  `assets/weapons/star_bomb-1.webp?v=${VERSION}`,
  `assets/weapons/star_bomb-2.webp?v=${VERSION}`,
  `assets/weapons/star_bomb-3.webp?v=${VERSION}`,
  `assets/weapons/star_staff-1.webp?v=${VERSION}`,
  `assets/weapons/star_staff-2.webp?v=${VERSION}`,
  `assets/weapons/star_staff-3.webp?v=${VERSION}`,
  `assets/weapons/thunder_bow-1.webp?v=${VERSION}`,
  `assets/weapons/thunder_bow-2.webp?v=${VERSION}`,
  `assets/weapons/thunder_bow-3.webp?v=${VERSION}`,
  `assets/weapons/thunder_hammer-1.webp?v=${VERSION}`,
  `assets/weapons/thunder_hammer-2.webp?v=${VERSION}`,
  `assets/weapons/thunder_hammer-3.webp?v=${VERSION}`,
  `assets/monsters/armored_goblin.webp?v=${VERSION}`,
  `assets/monsters/bat.webp?v=${VERSION}`,
  `assets/monsters/goblin.webp?v=${VERSION}`,
  `assets/monsters/golem.webp?v=${VERSION}`,
  `assets/monsters/lava_slime.webp?v=${VERSION}`,
  `assets/monsters/magma_golem.webp?v=${VERSION}`,
  `assets/monsters/mushroom.webp?v=${VERSION}`,
  `assets/monsters/slime.webp?v=${VERSION}`,
  `assets/monsters/strong_slime.webp?v=${VERSION}`,
  `assets/monsters/volcano_golem.webp?v=${VERSION}`,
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
