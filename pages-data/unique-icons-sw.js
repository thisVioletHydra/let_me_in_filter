// Keeps item and unique icons in the browser for good. GitHub Pages sends a 10-minute max-age,
// so without this the browser revalidates the same images every few minutes.
// Only /item-icons/ and /unique-icons/ requests are touched; everything else goes straight to the network.
const cacheName = 'loot-unique-icons-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !/\/(?:item|unique)-icons\//u.test(url.pathname))
    return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(event.request);
    if (cached)
      return cached;

    const response = await fetch(event.request);
    if (response.ok)
      await cache.put(event.request, response.clone());

    return response;
  })());
});
