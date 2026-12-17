/* Service worker : application disponible hors ligne. Aucune donnée client ni cabinet n'est mise en cache ni transmise :
   seuls les fichiers de l'application (code public) sont stockés.
   Stratégie « réseau d'abord » : en ligne, la dernière version publiée est toujours chargée (et mise en cache) ;
   hors ligne, la copie en cache est utilisée. Aucune numérotation de version n'est nécessaire. */
const CACHE='bi-autres-dossiers';
const ASSETS=['./','./index.html','./css/app.css','./js/app.js','./manifest.webmanifest','./favicon.ico',
  './icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-192.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png','./icons/favicon-32.png','./icons/favicon-16.png'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(u=>new Request(u,{cache:'reload'}))))); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url); if(u.origin!==self.location.origin) return;
  const nav=r.mode==='navigate', key=nav?'./index.html':r;
  // Une requête de navigation ne peut pas être recopiée avec des options : elle est refaite à partir de son adresse.
  const req=nav?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):new Request(r,{cache:'no-cache'});
  e.respondWith(fetch(req).then(res=>{ if(res&&res.ok&&res.type==='basic'){ const cp=res.clone(); e.waitUntil(caches.open(CACHE).then(c=>c.put(key,cp)).catch(()=>{})); } return res; })
    .catch(()=>caches.match(key,{cacheName:CACHE,ignoreSearch:true}).then(x=>x||Response.error())));
});
