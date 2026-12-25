/* PDF Reader service worker: makes the app installable and lets it start offline.
   - App files (index.html, manifest, icons): network first, cached copy when offline.
   - Libraries from cdn.jsdelivr.net (pinned versions, so they never change): cache first.
   KEEP the CDN list below in sync with the library URLs used in index.html.
   To publish an update, change VERSION so old caches are replaced. */
const VERSION = 'v78';
const SHELL_CACHE = 'pdfr-shell-' + VERSION;
const CDN_CACHE = 'pdfr-cdn-' + VERSION;
const SHELL = ['./', 'index.html', 'js-reader-improvements.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-48.png', 'icons/icon-256.png'];
const CDN = 'https://cdn.jsdelivr.net/npm/';
const PRECACHE_CDN = [
  CDN + 'pdfjs-dist@3.11.174/build/pdf.min.js',
  CDN + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js',
  CDN + 'pdf-lib@1.17.1/dist/pdf-lib.min.js',
  CDN + 'jszip@3.10.1/dist/jszip.min.js',
  CDN + 'docx@7.5.0/build/index.js',
  CDN + 'mammoth@1.8.0/mammoth.browser.min.js',
  CDN + 'tesseract.js@5.1.1/dist/tesseract.min.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await (await caches.open(SHELL_CACHE)).addAll(SHELL);
    const cdn = await caches.open(CDN_CACHE);
    // best effort: a failed library download must not block installation
    await Promise.allSettled(PRECACHE_CDN.map(async url => {
      const res = await fetch(url);                       // normal (CORS) request: jsDelivr allows it
      if (!res.ok) throw new Error('not cached: ' + url);   // never keep an error page as a library
      await cdn.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL_CACHE, CDN_CACHE, 'pdfr-share'];
    for (const k of await caches.keys()) if (k.startsWith('pdfr-') && !keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname.endsWith('/share-target')) { event.respondWith(handleShare(req)); return; }
  if (req.method !== 'GET') return;
  if (url.origin === self.location.origin) event.respondWith(networkFirst(req));
  else if (url.origin === 'https://cdn.jsdelivr.net') event.respondWith(cacheFirst(req));
  // anything else is not touched
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') { const page = await cache.match('index.html'); if (page) return page; }
    return Response.error();
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CDN_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) cache.put(req, res.clone());            // opaque (unknown status) responses are not kept
    return res;
  } catch (e) { return Response.error(); }
}

/* A PDF shared to the installed app from another app (Android share menu). The file is kept in a
   private cache just long enough for the page to pick it up, then the page deletes it. */
async function handleShare(req) {
  try {
    const f = (await req.formData()).get('pdf');
    if (f && typeof f !== 'string' && f.size > 0 && f.size <= 300 * 1024 * 1024) {
      const c = await caches.open('pdfr-share');
      await c.put('shared-file', new Response(f, { headers: { 'content-type': 'application/pdf', 'x-name': encodeURIComponent(f.name || 'shared.pdf') } }));
    }
  } catch (e) {}
  return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303);
}
