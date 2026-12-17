/* sw.js — التثبيت بس. مفيش كاش للصفحة: كل طلب بيروح للشبكة بـ no-store
   عشان أي تعديل يظهر على طول ومفيش نسخة قديمة تقف في النص. */
const CACHE = 'hub-static-v106';
const ASSETS = ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon-180.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return; /* supabase / cdn بره */
  if (/\/(icon-192|icon-512|icon-maskable-512|apple-touch-icon-180)\.png$/.test(u.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req).then((hit) => hit || Response.error())));
});
