/*
  Stackd service worker.

  Responsibilities:
    1. Caching — NetworkFirst for API/navigation, CacheFirst for static assets.
    2. Web Push — daily check-in + streak-protection reminders.

  Hand-written (no Workbox dependency) so the caching strategies and push
  handlers live in one auditable file. Registered automatically by
  vite-plugin-pwa (injectRegister: 'auto').
*/

const VERSION = 'stackd-v1';
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // Don't let one missing asset abort the whole install.
      await Promise.all(
        APP_SHELL.map((url) => cache.add(url).catch(() => undefined)),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    /\.(?:js|mjs|css|woff2?|ttf|png|jpe?g|svg|webp|ico|gif)$/.test(
      url.pathname,
    ) ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/icons/')
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // NetworkFirst for API calls (Supabase REST / Auth / Functions / Realtime).
  const isApi =
    url.hostname.endsWith('.supabase.co') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/functions/');
  if (isApi) {
    event.respondWith(networkFirst(req));
    return;
  }

  // CacheFirst for same-origin static assets.
  if (url.origin === self.location.origin && isStaticAsset(url)) {
    event.respondWith(cacheFirst(req));
    return;
  }

  // App-shell navigations: NetworkFirst with offline fallback to cached index.
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, '/index.html'));
    return;
  }
});

async function networkFirst(req, fallbackPath) {
  const cache = await caches.open(RUNTIME_CACHE);
  try {
    const res = await fetch(req);
    if (res && res.status === 200 && req.url.startsWith('http')) {
      cache.put(req, res.clone());
    }
    return res;
  } catch (err) {
    const cached = await cache.match(req);
    if (cached) return cached;
    if (fallbackPath) {
      const fallback = await caches.match(fallbackPath);
      if (fallback) return fallback;
    }
    return new Response('Offline', { status: 503, statusText: 'Offline' });
  }
}

async function cacheFirst(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const cache = await caches.open(STATIC_CACHE);
  const res = await fetch(req);
  if (res && res.status === 200) cache.put(req, res.clone());
  return res;
}

// --- Web Push -----------------------------------------------------------------
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Stackd',
    body: '30 seconds is all it takes 🔥',
    url: '/home',
  };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch (err) {
    if (event.data) payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.svg',
      badge: '/icons/icon-192.svg',
      tag: payload.tag || 'stackd-reminder',
      renotify: true,
      vibrate: [40, 30, 40],
      data: { url: payload.url || '/home' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target =
    (event.notification.data && event.notification.data.url) || '/home';
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of clientList) {
        if ('focus' in client) {
          if ('navigate' in client) await client.navigate(target);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })(),
  );
});
