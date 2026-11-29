'use strict';
const CACHE='sipilkades-v1',ASSETS=['./','./index.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
  const hit=caches.match(r),net=fetch(r).then(res=>{if(res&&res.ok)caches.open(CACHE).then(c=>c.put(r,res.clone())).catch(()=>{});return res});
  e.respondWith(hit.then(h=>h||net.catch(()=>new Response('Offline',{status:503}))));
  e.waitUntil(hit.then(h=>h?net.catch(()=>{}):0));
});