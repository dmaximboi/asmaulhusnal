/* Service worker: versioned offline shell + notification display */
const CACHE = 'asma-v73';
const CORE_ASSETS = [
  'index.html', 'land.css', 'land.js', 'boot.js', 'docs.html', 'docs.js',
  'app.html', 'style.css', 'app.js', 'dial.js', 'core.js', 'content.js',
  'rabbana.js', 'adhkar.js', 'learn-salah.js', 'names.js', 'games.js',
  'island.html', 'island.css', 'island.js', 'island-themes.js', 'android-bridge.js',
  'manifest.webmanifest'
];

const OPTIONAL_ASSETS = [
  'civic.html', 'civic.css', 'civic.js',
  'civic-review-portal-7m4q9x.html', 'civic-review-portal.css', 'civic-review-portal.js',
  'sw.js', 'version.json',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/neon-js.js',
  'vendor/leaflet/images/marker-icon.png',
  'vendor/leaflet/images/marker-icon-2x.png',
  'vendor/leaflet/images/marker-shadow.png',
  'content/dict.json', 'content/roots.json', 'content/games.json',
  'fonts/amiri-arabic-400-normal.woff2', 'fonts/amiri-arabic-700-normal.woff2',
  'audio/adhan-1.m4a', 'audio/adhan-2.m4a', 'audio/adhan-3.m4a',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/civic-logo.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async cache => {
        // The core clock and Island shell must be cached successfully before an update activates.
        await cache.addAll(CORE_ASSETS);
        await Promise.all(OPTIONAL_ASSETS.map(asset =>
          cache.add(asset).catch(() => undefined)
        ));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('asma-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    const scopePath = new URL(self.registration.scope).pathname;
    const relativePath = requestUrl.pathname.startsWith(scopePath)
      ? requestUrl.pathname.slice(scopePath.length)
      : requestUrl.pathname.split('/').pop();
    const normalizedPath = relativePath.replace(/^\/+|\/+$/g, '');
    const prettyPage = normalizedPath === 'civic' ? 'civic.html' : (normalizedPath === 'docs' ? 'docs.html' : '');
    const cacheKey = prettyPage || (normalizedPath || 'index.html');
    const isApp = /(^|\/)app\.html$/.test(requestUrl.pathname);

    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });
        if (response && response.ok) {
          const copy = response.clone();
          const cache = await caches.open(CACHE);
          try { await cache.put(cacheKey, copy); } catch { /* keep the live response even if caching fails */ }
        }
        if (response && (response.status === 404 || response.status >= 500) && prettyPage) {
          const fileUrl = new URL(prettyPage, self.registration.scope).href;
          const file = await fetch(fileUrl, { cache: 'no-store' });
          if (file && file.ok) return file;
        }
        if (response && response.status >= 500) {
          const cached = await caches.match(cacheKey, { ignoreSearch: true });
          if (cached) return cached;
        }
        return response;
      } catch {
        const exactPage = await caches.match(cacheKey, { ignoreSearch: true });
        if (exactPage) return exactPage;
        const fallback = await caches.match(isApp ? 'app.html' : 'index.html');
        return fallback || new Response('The page is offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    const network = fetch(request).then(async response => {
      if (response && response.ok) {
        const cache = await caches.open(CACHE);
        try { await cache.put(request, response.clone()); } catch { /* keep the live response even if caching fails */ }
      }
      return response;
    }).catch(() => cached || Response.error());

    // Cached assets render immediately while a fresh copy is fetched in the background.
    return cached || network;
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow('app.html');
    })
  );
});
