// Keeps a copy of the briefing on the phone.
// With signal: shows the newest version. No signal, or slower than 3 seconds: shows the saved copy.
const CACHE = 'hood-briefing-v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(key, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(key);
    if (!saved) return fresh;
    const slow = new Promise(done => setTimeout(done, 3000, saved.clone()));
    // An error page (such as a hotel wifi or server error) also falls back to the saved copy
    return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), slow]);
  })());
});
