'use strict';
const CACHE='mystery-lab-research-shell-v1';
const SHELL=['./research-intelligence.html','./manifest.json','./js/csv-import.js','./vendor/papaparse.min.js','./vendor/purify.min.js'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mystery-lab-research-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{
   if(response&&response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
   return response;
  }).catch(()=>caches.match(request).then(cached=>cached||caches.match('./research-intelligence.html'))));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>cached||fetch(request).then(response=>{
  if(response&&response.ok)caches.open(CACHE).then(cache=>cache.put(request,response.clone()));
  return response;
 })));
});
