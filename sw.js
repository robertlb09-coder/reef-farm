// Keeps a copy of the game on the device so it opens without internet.
// The page itself is fetched fresh when online, so a new upload shows up on the next open.
// Change the number below if you replace a font or icon.
const CACHE = 'little-reef-farm-1';
const FILES = ['./', 'manifest.webmanifest', 'fonts/lilita-one.woff2', 'fonts/nunito.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('little-reef-farm-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function page(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match('./');
  const fresh = fetch(request).then(r => {
    if (r.ok) cache.put('./', r.clone());
    return r;
  });
  if (!saved) return fresh;
  // On a dead or very slow connection, open the saved copy after three seconds.
  const wait = new Promise(done => setTimeout(done, 3000, saved));
  return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), wait]);
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    const response = page(e.request);
    e.respondWith(response);
    e.waitUntil(response.catch(() => {}));
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});