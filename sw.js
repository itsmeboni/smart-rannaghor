// সংস্করণ বদলালে নতুন ফাইল আসে; ছবি আলাদা ভান্ডারে থাকে
const V = 'core-e53e7c0b', CORE = ["./", "index.html", "manifest.webmanifest", "icons/192.png", "app.js", "db.js", "ingredients.js", "ingredients2.js", "nutrition.js", "photos.js", "pwa.js", "recipes.js", "recipes2.js", "recipes3.js", "rphotos.js", "rules.js", "fonts/hs400.woff2", "fonts/hs600.woff2", "fonts/ns700.woff2", "fonts/num400.woff2", "fonts/num600.woff2"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('core-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\.webp$/.test(u.pathname)) return e.respondWith(caches.open('pics').then(async c => { const h = await c.match(e.request); if (h) return h; const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }));
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
