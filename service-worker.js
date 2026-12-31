const CACHE='cc-catalogo-v17';
const CORE_FILES=[
 './','./index.html','./admin.html','./css/catalogo.css','./css/catalogo-admin.css',
 './js/catalogo-config.js','./js/catalogo.js','./js/catalogo-admin.js','./manifest.webmanifest',
 './images/icon-192.png','./images/icon-512.png','./images/logo-cc.png','./images/fondo-albercas.jpg',
 './images/muestra/equipos-pentair.jpg','./images/muestra/sistema-pentair.jpg',
 './images/muestra/bomba-aqua-pak-silver-h.jpg','./images/muestra/bomba-aqua-pak-supra-f.jpg',
 './images/proyectos/alberca-con-jacuzzi.jpg','./images/proyectos/alberca-residencial-amplia.jpg',
 './images/proyectos/alberca-residencial-moderna.jpg','./images/proyectos/alberca-terraza.jpg',
 './music/ambiente.mp3','./proyectos/alberca-muro-verde.jpg','./proyectos/alberca-residencial-amplia.jpg',
 './proyectos/alberca-cascada-residencial.jpg'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE_FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(event.request).then(response=>{
  if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}
  return response;
 }).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('./index.html'))));
});