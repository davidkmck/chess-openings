const CACHE = 'first-move-v9';
const ASSETS = [
  './', './index.html', './styles.css', './src/app.js', './src/openings.js', './src/scoring.js', './src/variations.js',
  './src/catalog-builder.js', './src/engine.js', './src/engine-worker.js', './src/vendor/chess.js', './data/positions.json',
  './manifest.webmanifest', './icon-192.png', './icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('first-move-') && key !== CACHE).map((key) => caches.delete(key))
  )));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  const path = new URL(event.request.url).pathname;
  const scopePath = new URL(self.registration.scope).pathname;
  if (event.request.mode === 'navigate' && (path === scopePath || path === `${scopePath}index.html`)) {
    event.respondWith(caches.match('./index.html').then((response) => response || fetch(event.request)));
    return;
  }
  event.respondWith(caches.match(event.request).then((response) => response || fetch(event.request)));
});
