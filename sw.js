// sw.js: after the first visit the page loads and runs from this device, offline. Only this page's own files are kept, and this
// worker touches only caches named "git-revert-for-ai-". It tries the network first, so a recorded run is never stale.
// Nothing a visitor does on the page is ever sent to, or kept by, it.
const CACHE = 'git-revert-for-ai-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'data/published.json', 'data/run-c1.json', 'data/run-a1.json', 'data/gates.json'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('git-revert-for-ai-') && k !== CACHE).map((k) => caches.delete(k))))));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.includes('/git-revert-for-ai/')) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}); return r; }).catch(() => caches.match(e.request)));
});
