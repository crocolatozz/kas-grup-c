/* Kas Grup C Service Worker - v1.4.2 */
const CACHE_PREFIX = 'kas-grup-c-';
const APP_VERSION = '1.4.2';
const CACHE_NAME = `${CACHE_PREFIX}v${APP_VERSION}`;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.svg',
  './favicon.ico',
  './icons/icon.svg',
  './icons/favicon-32.png',
  './icons/favicon-48.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './splash/apple-splash.png',
  './splash/apple-splash-1320x2868.png',
  './splash/apple-splash-1290x2796.png',
  './splash/apple-splash-1284x2778.png',
  './splash/apple-splash-1242x2688.png',
  './splash/apple-splash-1206x2622.png',
  './splash/apple-splash-1179x2556.png',
  './splash/apple-splash-1170x2532.png',
  './splash/apple-splash-1125x2436.png',
  './splash/apple-splash-828x1792.png',
  './splash/apple-splash-750x1334.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_ASSETS.map((assetUrl) => cache.add(assetUrl).catch(() => undefined))
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'SKIP_WAITING' || event.data.type === 'APPLY_UPDATE') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache version.json or external Firebase/Google API requests
  if (
    url.pathname.endsWith('/version.json') ||
    url.pathname.endsWith('version.json') ||
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('firebaseio.com') ||
    url.hostname.includes('gstatic.com')
  ) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  // Only handle same-origin assets
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigation, cache-first for static assets
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html').then((res) => res || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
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
