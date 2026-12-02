/* Kas Grup C Service Worker - v1.3.0 */
const CACHE_PREFIX = 'kas-grup-c-';
const APP_VERSION = '1.3.0';
const CACHE_NAME = `${CACHE_PREFIX}v${APP_VERSION}`;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon.svg',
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
  // Do NOT call self.skipWaiting() blindly so new SW never activates in background without user confirmation
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        CORE_ASSETS.map((assetUrl) => cache.add(assetUrl).catch(() => undefined))
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;

  if (event.data.type === 'APPLY_UPDATE') {
    event.waitUntil(
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX))
            .map((key) => caches.delete(key))
        )
      ).then(() => self.skipWaiting())
    );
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
