// Keeps a copy of the app on the phone so it opens with no signal. Takes the newest version when online.
const CACHE = 'meals-shell';
const SHELL = ['./', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(key);
    // Ask the site itself, not the browser's 10-minute copy
    const fresh = fetch(e.request.mode === 'navigate' ? new Request(e.request.url, {cache: 'no-cache'}) : e.request).then(async res => {
      if (res.ok) await cache.put(key, res.clone());
      return res;
    });
    if (!saved) return fresh;
    // On a weak signal, open the saved copy rather than wait
    const late = new Promise(done => setTimeout(done, 2500, saved));
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.catch(() => saved), late]);
  })());
});
