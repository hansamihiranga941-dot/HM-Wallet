const CACHE_NAME = 'money-manager-v6';
const PRECACHE_ASSETS = ['/manifest.json', '/hm-wallet-logo.jpg', '/icons/hm-wallet-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('money-manager-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // APK version metadata must always be fetched fresh on Android.
  if (url.pathname === '/app-update.json') {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }

  const isPage = request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html';
  if (isPage) {
    // Always ask Hosting for the current HTML so deploys cannot leave stale bundle URLs cached.
    event.respondWith(
      fetch(request, { cache: 'no-store' }).then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('/index.html', response.clone());
        }
        return response;
      }).catch(async () => {
        const cachedPage = await caches.match('/index.html');
        return cachedPage || new Response('Connect to the internet and reload the app.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })
    );
    return;
  }

  // Vite assets use content hashes, so a cached copy is safe to reuse.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      }))
    );
  }
});

// Push notification listener
self.addEventListener('push', (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch {}
  const data = payload.notification || payload.data || payload;
  const isSinhala = data.lang === 'si';
  const title = data.title || (isSinhala ? 'HM Wallet - හවස මතක් කිරීම' : 'HM Wallet - Evening Reminder');
  const options = {
    body: data.body || (isSinhala ? 'අද දවසේ ඔබගේ වියදම් හා ආදායම් සටහන් කළාද? දැන්ම ඇතුළත් කරන්න! 📝' : 'Did you record today’s income and expenses? Add them now! 📝'),
    icon: '/icons/hm-wallet-192.png',
    badge: '/icons/hm-wallet-192.png',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});
