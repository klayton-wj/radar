/* Radar · service worker mínimo: deixa instalar como app e mostra uma página amigável sem internet.
   Não guarda os arquivos do app em cache, então toda atualização no GitHub aparece na hora. */
const CACHE='radar-offline-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['offline.html','icons/icon-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate')return;e.respondWith(fetch(e.request).catch(()=>caches.match('offline.html')))});
