// Opens the app without a connection. Booking data never goes through here.
const V = 'berls-1', SHELL = '/index.html'
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.add(SHELL))); self.skipWaiting() })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(SHELL, c)) } return r }).catch(() => caches.match(SHELL)))
  if (/^\/assets\/|\.png$/.test(u.pathname)) e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)) } return r })))
})
