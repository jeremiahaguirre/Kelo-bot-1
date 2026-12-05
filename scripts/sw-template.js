// Kelo-1 service worker (written into _site/ by scripts/build-site.mjs; the build fills in VERSION and
// SHELL). Web only, over https: the Windows app and the phone apps have their files on the device.
//   - pages: network first (a new build shows up), the cached page when offline;
//   - the game's files: cache first, in a cache named after the build, filled as they are used;
//     the files the first frame needs are cached at install;
//   - data (.json) and source maps: network first;
//   - other sites (the AI, Wikipedia, photo APIs): never touched.
// A new build installs in the background and waits; the page offers a reload (js/swreg.js) instead of
// swapping files under a running game.
const VERSION = '__KELO_VERSION__';
const SHELL = __KELO_SHELL__;
const CACHE = 'kelo-' + VERSION;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('kelo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'kelo-activate-update') self.skipWaiting();
  // the page lists what it loaded before this worker took over (a first visit): cache those too, one
  // by one in the background, so the next visit (or an offline one) has them
  if (e.data && e.data.kelo === 'warm' && Array.isArray(e.data.urls)) {
    e.waitUntil(caches.open(CACHE).then(c => e.data.urls.reduce((p, u) => p.then(() => c.match(u).then(hit => hit || fetch(u).then(res => { if (res && res.ok && res.type === 'basic') return c.put(u, res); }).catch(() => {}))), Promise.resolve())));
  }
});

function networkFirst(req) {
  return fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)).then(hit => hit || Response.error()));
}

function cacheFirst(req) {
  return caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  })));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' || /\.(json|map)$/.test(url.pathname) || url.pathname.endsWith('/sw.js')) { e.respondWith(networkFirst(req)); return; }
  e.respondWith(cacheFirst(req));
});
