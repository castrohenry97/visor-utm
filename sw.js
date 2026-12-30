// UTM Total: service worker. Keeps the app itself available offline.
// It never stores map tiles or Overpass downloads; OSM data lives inside each project.
// Sube N con cada cambio publicado: así aparece el botón «Actualizar» en los equipos.
const N = 77;
const PRE = 'visor-utm-', VERSION = PRE + 'v' + N;
const APP = ['./', './index.html', './manifest.webmanifest', './r/enlace.js', './icons/lote-192.png', './icons/lote-512.png', './icons/lote-maskable-512.png', './icons/lote-monochrome-512.png', './icons/lote-apple-touch.png'];
const FONTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const own = async () => (await caches.keys()).filter(k => k.startsWith(PRE) && k !== VERSION);

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(APP.map(a => new Request(a, { cache: 'reload' })));
  // Hasta la v33 la app no tenía botón para actualizar: ese salto se hace solo.
  const old = await own();
  if (old.length && old.every(k => +k.slice(PRE.length + 1) <= 33)) self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  for (const k of await own()) {
    // Conserva las fuentes ya descargadas para que el texto se vea igual sin internet.
    try {
      const o = await caches.open(k);
      for (const r of await o.keys()) if (FONTS.includes(new URL(r.url).hostname)) await c.put(r, await o.match(r));
    } catch (_) {}
    await caches.delete(k);
  }
  await self.clients.claim();
})()));

self.addEventListener('message', e => {
  if (e.data === 'actualizar') self.skipWaiting();
  if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(N);
});

// Si falta algún archivo en la caché propia, se vuelve a bajar.
async function repair() {
  const c = await caches.open(VERSION);
  const have = new Set((await c.keys()).map(r => r.url));
  await Promise.all(APP.filter(a => !have.has(new URL(a, location.href).href))
    .map(a => c.add(new Request(a, { cache: 'reload' })).catch(() => {})));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Archivos de la app: primero la caché; la versión nueva entra con el botón «Actualizar».
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') e.waitUntil(repair());
    e.respondWith(caches.open(VERSION).then(async c => (await c.match(req, { ignoreSearch: true })) || fetch(req)));
    return;
  }

  // Google Fonts: cache first, so text looks the same offline.
  if (FONTS.includes(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(async c => (await c.match(req)) || fetch(req).then(r => {
      c.put(req, r.clone()).catch(() => {}); return r;
    })));
  }
  // Everything else (Overpass, Google Maps links) goes straight to the network.
});
