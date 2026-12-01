// Keeps the /nghe shell (page, script, styles, fonts, icons) so the installed app opens without a network.
// Network first, so a new deploy shows up at once; audio, streams and the feeds are never touched here.
const CACHE = 'nghe-mx4bp4f8';
const SHELL = ['/nghe/', '/assets/listen.js', '/assets/listen.css', '/img/logo.svg', '/img/icon-192.png', '/img/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('nghe-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  if (!/^\/(nghe\/|assets\/|img\/)/.test(url.pathname)) return;
  e.respondWith(
    // ask the server every time (a cheap revalidation), fall back to the kept copy offline
    fetch(new Request(req.url, {cache: 'no-cache', credentials: 'same-origin'}))
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, {ignoreSearch: true})),
  );
});
