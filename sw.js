// Generated shell list and revision. Refresh with node scripts/shell.mjs.
const REVISION = '7f26afd0879b9d7d';
const SHELL = [
  "index.html",
  "css/app.css",
  "css/fonts.css",
  "css/print.css",
  "css/utilities.css",
  "js/board.js",
  "js/booklet.js",
  "js/export.js",
  "js/main.js",
  "js/offline.js",
  "js/pagination.js",
  "js/render.js",
  "js/state.js",
  "js/typography.js",
  "js/upload.js",
  "vendor/html-to-image.js",
  "vendor/qrcode.js",
  "fonts/bebas-neue-latin-400-normal.woff2",
  "fonts/cinzel-latin-wght-normal.woff2",
  "fonts/cormorant-garamond-latin-wght-italic.woff2",
  "fonts/cormorant-garamond-latin-wght-normal.woff2",
  "fonts/crimson-pro-latin-wght-italic.woff2",
  "fonts/crimson-pro-latin-wght-normal.woff2",
  "fonts/dancing-script-latin-wght-normal.woff2",
  "fonts/eb-garamond-latin-wght-italic.woff2",
  "fonts/eb-garamond-latin-wght-normal.woff2",
  "fonts/great-vibes-latin-400-normal.woff2",
  "fonts/inter-latin-wght-normal.woff2",
  "fonts/libre-baskerville-latin-wght-italic.woff2",
  "fonts/libre-baskerville-latin-wght-normal.woff2",
  "fonts/lora-latin-wght-italic.woff2",
  "fonts/lora-latin-wght-normal.woff2",
  "fonts/merriweather-latin-wght-italic.woff2",
  "fonts/merriweather-latin-wght-normal.woff2",
  "fonts/montserrat-latin-wght-italic.woff2",
  "fonts/montserrat-latin-wght-normal.woff2",
  "fonts/nunito-sans-latin-wght-italic.woff2",
  "fonts/nunito-sans-latin-wght-normal.woff2",
  "fonts/oswald-latin-wght-normal.woff2",
  "fonts/playfair-display-latin-wght-italic.woff2",
  "fonts/playfair-display-latin-wght-normal.woff2",
  "fonts/poppins-latin-400-italic.woff2",
  "fonts/poppins-latin-400-normal.woff2",
  "fonts/poppins-latin-600-normal.woff2",
  "fonts/poppins-latin-700-normal.woff2",
  "fonts/raleway-latin-wght-italic.woff2",
  "fonts/raleway-latin-wght-normal.woff2",
  "fonts/source-sans-3-latin-wght-italic.woff2",
  "fonts/source-sans-3-latin-wght-normal.woff2",
  "fonts/work-sans-latin-wght-italic.woff2",
  "fonts/work-sans-latin-wght-normal.woff2"
];
// End of generated section.

const scope = self.registration.scope;
const prefix = 'tpb:' + scope + ':';
const cacheName = prefix + REVISION;
// Static hosts may redirect /index.html to the directory URL. Request the
// canonical directory so we can still reject login redirects on every asset.
const files = new Set(SHELL.map(path => path === 'index.html' ? scope : new URL(path, scope).href));
const index = new URL('index.html', scope).href;

self.addEventListener('install', event => {
  // Commit the new shell as a unit. Never cache an authentication redirect.
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
    [...files].map(url => new Request(url, {cache: 'reload', redirect: 'error'}))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const key = url.href === index ? scope : url.href;
  if (!files.has(key)) return;
  // Always honor HTTP responses, including access denials. Only fall back on
  // network failure. No runtime caching of show URLs, photos, or user input.
  event.respondWith(fetch(request).catch(async error => {
    const cached = await (await caches.open(cacheName)).match(key);
    if (!cached) throw error;
    return cached;
  }));
});
