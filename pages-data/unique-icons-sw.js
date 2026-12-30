// Cache local images on demand and revalidate old copies in the background.
// The site itself also opens without a network, with the prices of the last visit.
// The file keeps its old name so that browsers which already registered it pick up the update.
const cacheName = 'loot-unique-icons-v1';
const appCache = 'loot-app-v1';
const scope = self.registration.scope;
// Fresh whenever the network answers; the stored copy is only for offline.
const data = ['market.json', 'let_me_in.filter'].map((name) => new URL(name, scope).href);

// Code files have a hash in their name, so a stored copy never goes stale. The build lists them
// in offline-files.json: the missing ones are fetched, the ones of older builds are dropped.
async function prepareOffline() {
  const cache = await caches.open(appCache);
  const list = await fetch(new URL('offline-files.json', scope), { cache: 'no-cache' });
  if (!list.ok)
    return;

  const files = (await list.json()).map((name) => new URL(name, scope).href);
  const stored = new Set((await cache.keys()).map((request) => request.url));
  await Promise.all(files.filter((url) => !stored.has(url)).map((url) => cache.add(url)));
  await Promise.all([scope, ...data].map((url) => cache.add(new Request(url, { cache: 'no-cache' }))));
  const wanted = new Set([scope, ...data, ...files]);
  await Promise.all([...stored].filter((url) => !wanted.has(url)).map((url) => cache.delete(url)));
}

async function networkFirst(request, key) {
  const cache = await caches.open(appCache);
  try {
    const response = await fetch(request);
    if (response.ok)
      await cache.put(key, response.clone());

    return response;
  } catch (error) {
    const cached = await cache.match(key, { ignoreVary: true });
    if (cached)
      return cached;

    throw error;
  }
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim().then(prepareOffline).catch(() => undefined));
});

self.addEventListener('message', (event) => {
  if (event.data === 'refresh-offline')
    event.waitUntil(prepareOffline());
});

function handleFetch(event) {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(scope))
    return;

  if (event.request.mode === 'navigate') {
    const page = networkFirst(event.request, scope);
    event.respondWith(page);
    // A visit after a new deploy stores that build as well.
    event.waitUntil(page.then(prepareOffline).catch(() => undefined));

    return;
  }

  const address = url.origin + url.pathname;
  if (data.includes(address)) {
    event.respondWith(networkFirst(event.request, address));

    return;
  }

  const code = url.href.startsWith(new URL('assets/', scope).href);
  const image = event.request.destination === 'image' || /\.(?:avif|bmp|gif|ico|jpe?g|png|svg|webp)$/iu.test(url.pathname);
  if (!code && !image)
    return;

  const cache = caches.open(code ? appCache : cacheName);
  const hit = cache.then((store) => store.match(event.request.url, { ignoreVary: true })).catch(() => undefined);
  // Return a hit immediately. Hashed assets never need revalidation.
  const download = hit.then((cached) => {
    if (cached) {
      const date = Date.parse(cached.headers.get('date') ?? '');
      if (code || url.href.startsWith(new URL('graphics/', scope).href) || Date.now() - date < 86400000)
        return undefined;

      return fetch(event.request, { cache: 'no-cache' });
    }

    return fetch(event.request);
  });

  // Clone before the browser consumes the body. A failed write must not break the image.
  const write = download.then((response) => {
    if (response?.status === 200 && (code || response.headers.get('content-type')?.startsWith('image/'))) {
      const copy = response.clone();

      return cache.then((store) => store.put(event.request, copy));
    }

    return undefined;
  }).catch(() => undefined);
  const response = hit.then((cached) => cached ?? download);
  event.waitUntil(write);
  event.respondWith(response);
}

self.addEventListener('fetch', handleFetch);
