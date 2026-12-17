/* Sayt va ko'rilgan xarita internetsiz ham ochilishi uchun */
const V = 'urganchga-2', T = 'xarita-1', D = 'xarita-data', PM = '/xarita/uz.pmtiles';
const F = ['/', '/style.css', '/data.js', '/art.js', '/map.js', '/app.js', '/client.js', '/main.js', '/icon.svg', '/manifest.webmanifest', '/vendor/maplibre-gl-csp.js', '/vendor/maplibre-gl-csp-worker.js', '/vendor/maplibre-gl.css', '/vendor/pmtiles.js', '/vendor/rubik-latin-wght-normal.woff2', '/vendor/rubik-latin-ext-wght-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V && x !== T && x !== D).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
let MB = null;
const mapFile = async (req) => {
  const c = await caches.open(D), h = await c.match(PM); if (!h) return fetch(req);
  MB ||= h.blob(); const b = await MB, r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''), H = { 'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  if (!r) return new Response(b, { headers: { ...H, 'Content-Length': b.size } });
  let a = r[1] ? +r[1] : Math.max(0, b.size - +r[2]), z = r[1] && r[2] ? Math.min(+r[2], b.size - 1) : b.size - 1; if (a > z) return new Response(null, { status: 416 });
  return new Response(b.slice(a, z + 1), { status: 206, headers: { ...H, 'Content-Length': z - a + 1, 'Content-Range': `bytes ${a}-${z}/${b.size}` } });
};
self.addEventListener('message', (e) => { if (e.data === 'xarita-yangilandi') MB = null; });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (u.origin === location.origin && u.pathname === PM) { if (e.request.method === 'GET') e.respondWith(mapFile(e.request)); return; } if (e.request.method !== 'GET' || (u.origin === location.origin && (u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin')))) return;
  if (u.origin !== location.origin) { e.respondWith(caches.open(T).then(async (c) => { const h = await c.match(e.request); if (h) return h; const r = await fetch(e.request); if (r.ok || r.type === 'opaque') { c.put(e.request, r.clone()); const k = await c.keys(); if (k.length > 1500) c.delete(k[0]); } return r; })); return; }
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const x = r.clone(); caches.open(V).then((c) => c.put(e.request, x)); } return r; }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
