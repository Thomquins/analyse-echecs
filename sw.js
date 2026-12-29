/* Garde l'application sur l'appareil. Les fichiers portent leur version (?v=) : on ne retélécharge que ce qui a changé. */
const CACHE='echecs',FILES=["./","app.js?v=b371032a23","openings.json?v=563ab2f6fc","engine/stockfish.js?v=2278005057","engine/stockfish.wasm?v=a8fbc05ec6","puzzles/backRankMate.json?v=2c4040662a","puzzles/defensiveMove.json?v=40ff237704","puzzles/discoveredAttack.json?v=06993138ed","puzzles/fork.json?v=4060bfbc7c","puzzles/hangingPiece.json?v=fb8e48c21b","puzzles/mateIn1.json?v=2e943fe0f9","puzzles/mateIn2.json?v=64eba0b4af","puzzles/opening.json?v=861fa9057e","puzzles/pawnEndgame.json?v=84d24d7533","puzzles/pin.json?v=fc3af6afe7","puzzles/rookEndgame.json?v=fd93d3b4ea","puzzles/skewer.json?v=59d5733e40","puzzles/trappedPiece.json?v=2b1f4f9e38"];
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
