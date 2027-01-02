// Only immutable Vite assets are cacheable. Never intercept private navigation.
const cacheName = 'sav-static-v1'
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('sav-static-') && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search ||
      !['script', 'style', 'font'].includes(request.destination) ||
      !/^\/assets\/[\w.-]+-[\w-]{8,}\.(js|css|woff2)$/.test(url.pathname)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const hit = await cache.match(request)
    if (hit) return hit
    const response = await fetch(request, { credentials: 'omit', redirect: 'error' })
    if (response.ok && !/private|no-store/i.test(response.headers.get('Cache-Control') || '') &&
        /javascript|text\/css|font\/woff2/i.test(response.headers.get('Content-Type') || '')) {
      await cache.put(request, response.clone())
    }
    return response
  })())
})
