/* Service worker: versioned offline shell + notification display */
const CACHE = 'asma-v116';
const CORE_ASSETS = [
  'index.html', 'land.css', 'land.js', 'boot.js', 'docs.html', 'docs.js',
  'app.html', 'style.css', 'app.js', 'dial.js', 'core.js', 'content.js',
  'rabbana.js', 'adhkar.js', 'learn-salah.js', 'learn-salah-more.js', 'learn-salah-advanced.js', 'learn-salah-advanced-2.js', 'names.js', 'games.js',
  'island.html', 'island.css', 'island.js', 'island-themes.js', 'android-bridge.js',
  'manifest.webmanifest'
];

const OPTIONAL_ASSETS = [
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/webfonts/fa-brands-400.woff2',
  'civic.html', 'civic-settings.html', 'civic.css', 'civic.js',
  'civic-review-portal-7m4q9x.html', 'civic-review-portal.css', 'civic-review-portal.js',
  'sw.js', 'version.json',
  'vendor/neon-js.js',
  'content/dict.json', 'content/medicine.json', 'content/medicine-photos.json', 'content/games.json',
  'img/med/ajwa.jpg', 'img/med/aloe.jpg', 'img/med/banana.jpg', 'img/med/black-seed.jpg',
  'img/med/camel-milk.jpg', 'img/med/camphor.png', 'img/med/coriander.jpg', 'img/med/cucumber.jpg',
  'img/med/cumin.jpg', 'img/med/fenugreek.jpg', 'img/med/fig.jpg', 'img/med/frankincense.jpg',
  'img/med/garlic.jpg', 'img/med/ginger.jpg', 'img/med/grapes.jpg', 'img/med/henna.jpg',
  'img/med/honey.jpg', 'img/med/indian-costus.jpg', 'img/med/ithmid.jpg', 'img/med/leek.jpg',
  'img/med/lentils.jpg', 'img/med/milk.jpg', 'img/med/miswak.jpg', 'img/med/mustard.jpg',
  'img/med/myrrh.jpg', 'img/med/olive-oil.jpg', 'img/med/onion.jpg', 'img/med/pomegranate.jpg',
  'img/med/pumpkin.jpg', 'img/med/rayhan.jpg', 'img/med/sannut.jpg', 'img/med/sea-costus.jpg',
  'img/med/senna.jpg', 'img/med/sidr.jpg', 'img/med/talbinah.jpg', 'img/med/truffle.png',
  'img/med/turmeric.jpg', 'img/med/vinegar.jpg', 'img/med/water.jpg', 'img/med/watermelon.jpg',
  'img/med/wheat.jpg', 'img/med/zamzam.jpg',
  'fonts/amiri-arabic-400-normal.woff2', 'fonts/amiri-arabic-700-normal.woff2',
  'audio/adhan-1.m4a', 'audio/adhan-2.m4a', 'audio/adhan-3.m4a',
  'icons/civic-logo.jpg',
  'img/acc-names.jpg', 'img/acc-prayer.jpg', 'img/acc-dua.jpg', 'img/acc-civic.jpg', 'img/acc-island.jpg'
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


self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = {}; }
  const title = String(data.title || 'Civic nearby update').slice(0, 80);
  const body = String(data.body || 'A new listing is available near you.').slice(0, 180);
  const url = typeof data.url === 'string' && data.url.startsWith('/civic') ? data.url : '/civic';
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: '/icons/civic-logo.jpg',
    badge: '/icons/civic-logo.jpg',
    tag: String(data.tag || 'civic-nearby').slice(0, 120),
    renotify: false,
    data: { url }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const action = event.action || '';
  const salah = event.notification.data && event.notification.data.salah;
  const notificationUrl = event.notification.data && event.notification.data.url;
  const civicTarget = typeof notificationUrl === 'string' && notificationUrl.startsWith('/civic') ? notificationUrl : '/civic';
  const known = /^(fajr|dhuhr|asr|maghrib|isha)$/.test(salah || '');
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    let client = null;
    for (const one of list) {
      if (one.url && one.url.indexOf('app.html') !== -1) { client = one; break; }
    }
    if (!client && list.length) client = list[0];
    if (client && 'focus' in client) {
      await client.focus();
      if (notificationUrl) { client.navigate(new URL(civicTarget, self.registration.scope).href); }
      if (known && (action === 'stop-adhan' || action === 'prayed')) {
        client.postMessage({ type: 'asma-adhan', action: action, salah: salah });
      }
      return;
    }
    const page = notificationUrl ? civicTarget : (known && (action === 'stop-adhan' || action === 'prayed')
      ? 'app.html?adhan=' + encodeURIComponent(action) + '&salah=' + encodeURIComponent(salah)
      : 'app.html');
    await self.clients.openWindow(page);
  })());
});
