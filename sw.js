// Playbook Engine — service worker (offline λειτουργία).
// Στρατηγική: πρώτα δίκτυο (για να βλέπεις πάντα την τελευταία έκδοση),
// και αν δεν υπάρχει σύνδεση, ό,τι είναι αποθηκευμένο στη συσκευή.
// Όταν προσθέτεις νέο αρχείο σκηνής, βάλ' το και στη λίστα PRECACHE
// (και ανέβασε το CACHE, π.χ. 'pbengine-v4').
const CACHE = 'pbengine-v3';
const PRECACHE = [
  './', './index.html', './manifest.webmanifest',
  './js/i18n.js', './js/engine.js', './js/formations.js', './js/app.js', './js/pwa.js',
  './scenes/example-allagi-plevras.js',
  './scenes/example-switch-of-play.js',
  './tools/measure.html', './tools/homog-core.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('pbengine-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // Μόνο GET από το ίδιο site· όχι βίντεο / range requests (π.χ. /video του εργαλείου μέτρησης).
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range') || url.pathname === '/video') return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
