/* Garde l'application sur l'appareil. Les fichiers portent leur version (?v=) : on ne retélécharge que ce qui a changé. */
const CACHE='echecs',FILES=["./","app.js?v=bc44605bf7","openings.json?v=563ab2f6fc","engine/stockfish.js?v=2278005057","engine/stockfish.wasm?v=a8fbc05ec6"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await Promise.all(FILES.map(async f=>{if(f==='./'||!await c.match(f))await c.add(f)}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE),ok=new Set(FILES.map(f=>new URL(f,location).href));
  for(const r of await c.keys())if(!ok.has(r.url))await c.delete(r);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(e.request.mode==='navigate'){
    /* Page : dernière version si le réseau répond vite, sinon celle de l'appareil */
    e.respondWith((async()=>{
      const c=await caches.open(CACHE),old=await c.match('./');
      const net=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put('./',r.clone());return r});
      if(!old)return net;
      return Promise.race([net.then(r=>r.ok?r:old).catch(()=>old),new Promise(r=>setTimeout(()=>r(old),800))]);
    })());
  }else if(u.searchParams.has('v'))e.respondWith((async()=>{
    const c=await caches.open(CACHE),h=await c.match(e.request.url);if(h)return h;
    const r=await fetch(e.request);if(r.ok)e.waitUntil(c.put(e.request.url,r.clone()));return r;
  })());
});
