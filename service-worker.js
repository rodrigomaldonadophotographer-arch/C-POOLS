const CACHE = 'cc-albercas-v11';
const CORE_FILES = [
  './',
  './index.html',
  './admin.html',
  './personal.html',
  './operacion.html',
  './css/operacion.css?v=2',
  './js/operacion-demo.js?v=2',
  './css/styles.css?v=5',
  './css/admin.css',
  './js/app.js?v=5',
  './js/ambiente.js?v=4',
  './js/galeria.js?v=4',
  './manifest.webmanifest',
  './images/icon-192.png',
  './images/icon-512.png',
  './images/logo-cc.png',
  './proyectos/alberca-muro-verde.jpg',
  './proyectos/alberca-residencial-amplia.jpg',
  './proyectos/alberca-cascada-residencial.jpg',
  './images/muestra/equipos-pentair.jpg',
  './images/muestra/sistema-pentair.jpg',
  './images/muestra/bomba-aqua-pak-silver-h.jpg',
  './images/muestra/bomba-aqua-pak-supra-f.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok) caches.open(CACHE).then(cache => cache.put(event.request, response.clone()));
      return response;
    }).catch(() => caches.match('./index.html')))
  );
});
