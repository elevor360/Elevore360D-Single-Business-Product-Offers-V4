const CACHE='elevore360d-single-business-products-v4-3-finder';
const CORE=['./','index.html','fleetwood.html','style.css','app.js','manifest.json','elevore360d-logo.jpg','icon-192.png','icon-512.png','install.js','share-qr.png'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE && key.startsWith('elevore360d-single-business-products-')).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') { event.respondWith(fetch(event.request).catch(() => caches.match(event.request,{ignoreSearch:true}))); return; }
  if (new URL(event.request.url).origin !== self.location.origin) return;
  const url = new URL(event.request.url);
  const isSettingsData = url.pathname.endsWith('/business-settings.json');
  const isBusinessData = url.pathname.endsWith('/businesses.json') || url.pathname.endsWith('businesses.json');
  const isBusinessImage = /business\d{3}\.(jpg|jpeg|png|webp)$/i.test(url.pathname);

  // Business data and advertising pictures: always try the live GitHub Pages copy first.
  if (isSettingsData || isBusinessData || isBusinessImage) {
    event.respondWith(
      fetch(event.request, {cache:'no-store'})
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // App shell: cache first, network fallback.
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});
