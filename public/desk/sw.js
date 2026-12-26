const name="gym-desk-v1";
const assets=["index.html","desk.js","reader.js"].map(path=>new URL(path,self.registration.scope).href);
self.addEventListener("install",e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);u.search="";
 if(e.request.method==="GET"&&assets.includes(u.href))e.respondWith(caches.open(name).then(async c=>await c.match(u.href)||fetch(e.request)));
});
