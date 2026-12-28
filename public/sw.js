/**
 * Makes the installed app work offline.
 *
 * Pages come from the network when possible, so a new release shows up on the
 * next visit. Everything else is served from the cache once it was downloaded.
 */
// Change this name when an icon, sound or music file changes, so devices fetch it again
const CACHE = 'brainworkshop-v1';
const STATIC_FILES = [
  '/manifest.webmanifest',
  '/brainworkshop_logo.webp',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

/** Stores the page with the scripts and styles it needs, then drops those of older releases */
async function storePage(response) {
  const cache = await caches.open(CACHE);
  const html = await response.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);

  for (const asset of assets) {
    if (!(await cache.match(asset))) await cache.add(asset);
  }
  // Only now can the stored page be used offline
  await cache.put('/', response);

  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/assets/') && !assets.includes(pathname)) await cache.delete(request);
  }
}

async function fromCacheFirst(url) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(url);
  if (cached) return cached;
  const response = await fetch(url);
  if (response.status === 200) await cache.put(url, response.clone());
  return response;
}

/** Audio players ask for a part of the file, and Safari insists on getting just that */
async function withRange(request, response) {
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') ?? '');
  if (!range || response.status !== 200) return response;

  const body = await response.blob();
  const start = Number(range[1]);
  const end = range[2] ? Math.min(Number(range[2]), body.size - 1) : body.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.size}` } });
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${body.size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(STATIC_FILES);
      const page = await fetch('/', { cache: 'no-cache' });
      if (!page.ok) throw new Error(`Page answered ${page.status}`);
      await storePage(page);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('brainworkshop-') && name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok && url.pathname === '/') {
            event.waitUntil(storePage(response.clone()).catch(() => {}));
          }
          return response;
        } catch (error) {
          const cached = await caches.match('/');
          if (cached) return cached;
          throw error;
        }
      })()
    );
    return;
  }

  event.respondWith(
    fromCacheFirst(url.pathname).then((response) => withRange(request, response))
  );
});
