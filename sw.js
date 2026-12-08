const V="tc-v160",CORE=["./","index.html","manifest.webmanifest","icon-192-2.png","icon-512-2.png","apple-touch-icon-2.png"],LIB="https://cdnjs.cloudflare.com/ajax/libs/abcjs/6.2.3/abcjs-basic-min.js";
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all([c.addAll(CORE.map(u=>new Request(u,{cache:"reload"}))),c.add(new Request(LIB,{mode:"cors"})).catch(()=>{})])).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);
if(u.origin===location.origin){e.respondWith(fetch(r.url,{cache:"no-cache"}).then(x=>{const cp=x.clone();caches.open(V).then(c=>c.put(r,cp));return x}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match("index.html"))))}
else if(r.url===LIB||/cdn\.jsdelivr\.net\/npm\/(jsqr|qrcode-generator)@/.test(r.url)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{const cp=x.clone();caches.open(V).then(c=>c.put(r,cp));return x})))}});
