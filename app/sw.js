'use strict';
const CACHE='mystery-lab-research-shell-v2';
// Only public, non-sensitive shell assets are cached. Authenticated HTML is never stored offline.
const SHELL=['./offline.html','./manifest.json','./js/csv-import.js','./vendor/papaparse.min.js','./vendor/purify.min.js'];
const SHELL_URLS=new Map(SHELL.map(path=>{const url=new URL(path,self.registration.scope);return [url.pathname,url.href]}));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(Array.from(SHELL_URLS.values()))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mystery-lab-research-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 const cacheUrl=SHELL_URLS.get(url.pathname);
 const rootPath=new URL('./',self.registration.scope).pathname;
 const offlineFallback=SHELL_URLS.get(new URL('./offline.html',self.registration.scope).pathname);
 const offlineUrl=request.mode==='navigate'&&url.pathname===rootPath?offlineFallback:cacheUrl;
 if(!offlineUrl)return; // Authenticated Research HTML, API, and user-data responses are never cached.
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{
   if(response&&response.ok&&cacheUrl)caches.open(CACHE).then(cache=>cache.put(cacheUrl,response.clone()));
   return response;
  }).catch(()=>caches.match(offlineUrl)));
  return;
 }
 event.respondWith(caches.match(cacheUrl).then(cached=>cached||fetch(request).then(response=>{
  if(response&&response.ok&&cacheUrl)caches.open(CACHE).then(cache=>cache.put(cacheUrl,response.clone()));
  return response;
 })));
});
