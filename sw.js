/* Scope-isolated, versioned offline shell. Change VERSION whenever shell files change. */
'use strict';
const VERSION='v1.1.0-dev8.2';
const PREFIX='randomiser-shell:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const FILES=['index.html','randomiser-core.js','classroom-tools.js','pwa.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png'];
const urls=FILES.map(path=>new URL(path,self.registration.scope).href);
const entry=urls[0],root=self.registration.scope;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  // Only serve the app shell; do not cache unrelated sites, repositories or requests.
  const navigation=request.mode==='navigate'&&(url.pathname===new URL(root).pathname||url.pathname===new URL(entry).pathname);
  if(!navigation&&!urls.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(navigation?entry:url.href);
    return cached||fetch(request);
  })());
});
